import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useIsFocused } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, advance, reconcile, type Game, type GameEvent, type OfflineSummary } from '@/game/engine';
import { formatMoney } from '@/game/money';
import { persistSettlement, saveCheckpoint } from '@/game/saveCheckpoint';
import { newClub, SAVE_KEY, type SaveStorage } from '@/game/savePersistence';
import { classifyLoadError, createClub, loadClub, saveOptions } from '@/context/clubLoad';
import { applySquadPreTick, flushSquadQueue } from '@/context/squadQueueAdapter';
import { NewerSaveScreen } from '@/components/NewerSaveScreen';
import { gameSaveStorage } from '@/game/testSaveGate';
import { gameNow, refreshGameClock } from '@/components/gameClock';
import { applyShopClawback, applyShopCredit, applyShopRestore, type ShopLedgerKind } from '@/game/shopCredit';
import { rewardSourceAllowed, SPONSOR_MESSAGE_COOLDOWN_MS } from '@/components/adPolicy';
import { getAdState, markGameplayInteraction } from '@/components/adState';
import { getLiveAdsEnabled } from '@/components/ads';
import { createSelection, createStore, shareStructure, type Equality, type Store } from '@/game/gameStore';
import { milestonePayoutToast, usableLeague, type MatchdaySummary } from '@/game/league/views';
import { isFeatureEnabled } from '@/game/contracts/featureFlags';
import { bannerUpdate, selectBanner } from '@/components/matchdayBanner';
import { sponsorIncomeRewardOn, sponsorRewardCash } from '@/game/sponsorReward';
import { claimDailyReward as claimDailyReward_, dailyRewardOn } from '@/game/dailyReward';
import { managerOn } from '@/game/manager';
import { managerTestJump } from '@/game/managerJump';

const ONBOARD_KEY = 'club-empire/onboarded/v1';

type Action = Parameters<typeof act>[1];
type Status = 'loading' | 'ready' | 'error';
/** 'matchday' (L1-b, U2): ONE banner for a whole shared matchday (youth + Senior).
 *  'champions' and `retired` only with flag ui.seasonBanner (components/seasonBanner.ts, plan/17 A1/A2). */
export type Banner = { key: number; event: GameEvent; match?: GameEvent; kind: 'match' | 'promoted' | 'relegated' | 'season' | 'champions' | 'matchday'; summary?: MatchdaySummary; retired?: GameEvent[];
  /** Flag ui.matchdayBanner only: wall-clock time the banner was raised (stale results are never shown). */
  at?: number };

/** Stable for the provider's lifetime: callbacks and the live game store. */
interface GameActions {
  store: Store<Game | null>;
  startNewClub: () => void;
  dismissRecoveryNotice: () => void;
  setSpeed: (s: number) => void;
  dispatch: (a: Action) => string;
  setOnboarded: () => void;
  devAdvance: (seconds: number) => void;
  reset: () => void;
  retry: () => void;
  notify: (m: string) => void;
  /** kind 'clawback' / 'restore': a server-verified refund adjustment (id = adjustmentId). */
  applyVerifiedShopCredit: (transactionId: string, productId: string, cashAmount: number, kind?: ShopLedgerKind) => Promise<boolean>;
  claimSponsorMessage: (source: 'test_sdk_earned') => Promise<boolean>;
  /** 2.0.2 (flag daily.reward): claims today's reward; false when nothing can be claimed or saved. */
  claimDailyReward: () => Promise<boolean>;
  /** 3.0 prototype (flag manager.prototype): test jump to stadium + fan shop. */
  mgrTestJump: () => Promise<boolean>;
  dismissBanner: () => void;
  dismissOfflineSummary: () => void;
}

/** App state that changes on user-visible events, never on the 1 s tick. */
interface GameUiState {
  status: Status;
  error: string | null;
  canStartNewClub: boolean;
  /** A-SAV-05: the save needs a newer app version (nothing was written; no "Start new club"). */
  newerSave: boolean;
  recoveryNotice: string | null;
  onboarded: boolean;
  message: string | null;
  speed: number;
  banner: Banner | null;
  offlineSummary: OfflineSummary | null;
  offlineTimeSource: 'server' | 'device';
}

interface GameCtx {
  status: Status;
  error: string | null;
  /** True when the error is an unreadable save (it has been preserved), so a new club may be started. */
  canStartNewClub: boolean;
  /** Start a new club from the error screen. The unreadable save stays preserved on the device. */
  startNewClub: () => void;
  /** Shown once after the save was restored from its backup or a new club replaced an unreadable save. */
  recoveryNotice: string | null;
  dismissRecoveryNotice: () => void;
  game: Game | null;
  onboarded: boolean;
  message: string | null;
  speed: number;
  setSpeed: (s: number) => void;
  dispatch: (a: Action) => string;
  setOnboarded: () => void;
  devAdvance: (seconds: number) => void;
  reset: () => void;
  retry: () => void;
  notify: (m: string) => void;
  /** kind 'clawback' / 'restore': a server-verified refund adjustment (id = adjustmentId). */
  applyVerifiedShopCredit: (transactionId: string, productId: string, cashAmount: number, kind?: ShopLedgerKind) => Promise<boolean>;
  /** Grants the sponsor-message cash for a test-ad SDK reward or an ad-free direct claim. */
  claimSponsorMessage: (source: 'test_sdk_earned') => Promise<boolean>;
  /** 2.0.2 (flag daily.reward): claims today's reward; false when nothing can be claimed or saved. */
  claimDailyReward: () => Promise<boolean>;
  /** 3.0 prototype (flag manager.prototype): test jump to stadium + fan shop. */
  mgrTestJump: () => Promise<boolean>;
  sponsorMessageClaimedAt: number;
  banner: Banner | null;
  dismissBanner: () => void;
  offlineSummary: OfflineSummary | null;
  dismissOfflineSummary: () => void;
  offlineTimeSource: 'server' | 'device';
}

const ActionsCtx = createContext<GameActions | null>(null);
const UiStateCtx = createContext<GameUiState | null>(null);
/** True while the enclosing tab is not focused: selectors hold their last value instead of following the tick. */
const PausedCtx = createContext(false);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState<string | null>(null);
  const [canStartNewClub, setCanStartNewClub] = useState(false);
  const [newerSave, setNewerSave] = useState(false);
  const [recoveryNotice, setRecoveryNotice] = useState<string | null>(null);
  const dismissRecoveryNotice = useCallback(() => setRecoveryNotice(null), []);
  const freshClubRequested = useRef(false);
  const saveFailures = useRef(0);
  // The live game lives in an external store so the 1 s tick only re-renders
  // components whose selected slice changed (see useGameSelector).
  const [store] = useState(() => createStore<Game | null>(null));
  const game = useSyncExternalStore(store.subscribe, store.getState, store.getState);
  const [onboarded, setOnb] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [speed, setSpeed] = useState(1);
  const gameRef = useRef<Game | null>(null);
  const writeChain = useRef<Promise<void>>(Promise.resolve());
  /** Storage for the save keys: AsyncStorage, or the test slot in test builds (game/testSaveGate.ts). */
  const saveStorage = useRef<SaveStorage>(AsyncStorage);
  const lastTick = useRef(0);
  const lastSave = useRef(0);
  const active = useRef(AppState.currentState === 'active');
  const msgTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [loadNonce, setLoadNonce] = useState(0);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [offlineSummary, setOfflineSummary] = useState<OfflineSummary | null>(null);
  const [offlineTimeSource, setOfflineTimeSource] = useState<'server' | 'device'>('device');
  const dismissOfflineSummary = useCallback(() => setOfflineSummary(null), []);
  const settling = useRef(false);
  const resumeGeneration = useRef(0);
  const seenRef = useRef(-1);
  /** Last youth-league matchday counter seen (ls.cal.md); -1 = not initialised. */
  const seenMdRef = useRef(-1);
  /** g.claimed seen last (milestone payout toast); null until the save is loaded. */
  const claimedRef = useRef<readonly string[] | null>(null);
  const warnShownFor = useRef<Game | null>(null);
  const bannerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Banner showing now (kind + when), for the season-first rule of ui.matchdayBanner. */
  const bannerNow = useRef<{ kind: Banner['kind']; at: number } | null>(null);
  const dismissBanner = useCallback(() => { setBanner(null); bannerNow.current = null; if (bannerTimer.current) clearTimeout(bannerTimer.current); }, []);

  const notify = useCallback((m: string) => {
    setMessage(m);
    if (msgTimer.current) clearTimeout(msgTimer.current);
    msgTimer.current = setTimeout(() => setMessage(null), 2600);
  }, []);

  // Serialized write queue: each write serializes the LATEST state at execution time,
  // so a slow earlier write can never overwrite newer progress.
  const save = useCallback(() => {
    if (!gameRef.current) return;
    gameRef.current = saveCheckpoint(gameRef.current, gameNow());
    lastSave.current = performance.now();
    writeChain.current = writeChain.current
      .then(async () => {
        const g = gameRef.current;
        if (!g) return;
        await saveStorage.current.setItem(SAVE_KEY, JSON.stringify(g));
        saveFailures.current = 0;
      })
      .catch((cause) => {
        // Keep playing (the next write retries with the latest state), but never fail silently.
        saveFailures.current++;
        console.warn('Game save failed', cause);
        if (saveFailures.current === 1) notify('Progress could not be saved. Free some storage space; saving will retry.');
      });
  }, [notify]);

  const saveImmediately = useCallback(async () => {
    if (!gameRef.current) return false;
    gameRef.current = saveCheckpoint(gameRef.current, gameNow());
    lastSave.current = performance.now();
    const write = writeChain.current.then(async () => {
      const current = gameRef.current;
      if (!current) throw new Error('Game save is unavailable.');
      await saveStorage.current.setItem(SAVE_KEY, JSON.stringify(current));
    });
    writeChain.current = write.catch(() => {});
    try {
      await write;
      return true;
    } catch {
      return false;
    }
  }, []);

  const commit = useCallback((g: Game, persist: boolean) => {
    // Reuse unchanged subtrees of the published game (same values, so saves are
    // byte-identical) so selectors can detect "unchanged" by reference.
    const shared = shareStructure(store.getState(), g) as Game;
    gameRef.current = shared;
    store.setState(shared);
    if (persist) save();
  }, [save, store]);

  // Load
  useEffect(() => {
    let cancelled = false;
    settling.current = true;
    setStatus('loading');
    setError(null);
    setCanStartNewClub(false);
    setNewerSave(false);
    const warn = (what: string, cause: unknown) => console.warn(what, cause);
    (async () => {
      try {
        await writeChain.current;
        saveStorage.current = await gameSaveStorage(AsyncStorage);
        const fresh = freshClubRequested.current;
        freshClubRequested.current = false;
        // save.partASections (WP04, via the adapter): OFF = the RC calls exactly.
        const options = saveOptions();
        const [loaded, onb, timeSource] = await Promise.all([
          loadClub(saveStorage.current, fresh, Date.now(), warn, options), AsyncStorage.getItem(ONBOARD_KEY), refreshGameClock(),
        ]);
        let g: Game;
        let summary: OfflineSummary | null = null;
        let notice: string | null = null;
        if (loaded?.kind === 'loaded') {
          const r = reconcile(loaded.game, gameNow());
          g = r.game;
          const { game: _settledGame, ...details } = r;
          if (r.clockChanged || r.seconds >= 60) summary = details;
          if (loaded.source === 'backup') {
            notice = loaded.primaryError
              ? `Your latest save could not be read, so the backup from your last successful start was restored. The unreadable save is kept on this device. (${loaded.primaryError.replace(/\s*Your stored save has not been overwritten\.?/, '')})`
              : 'Your save was missing, so the backup from your last successful start was restored.';
          }
        } else if (fresh) {
          // Explicit choice on the error screen: the unreadable save is preserved first.
          const started = await createClub(saveStorage.current, true, gameNow(), options);
          g = started.game;
          if (started.preservedKey) notice = 'A new club was started. Your unreadable save is kept on this device and was not deleted.';
        } else {
          // First start (R3): newClub, so a framework club starts on the current schema.
          g = (await createClub(saveStorage.current, false, gameNow(), options)).game;
        }
        if (cancelled) return;
        await persistSettlement(g, (snapshot) => saveStorage.current.setItem(SAVE_KEY, snapshot));
        if (cancelled) return;
        lastTick.current = performance.now();
        lastSave.current = performance.now();
        active.current = AppState.currentState === 'active';
        setOnb(!fresh && (onb === '1' || loaded?.kind === 'loaded'));
        if (fresh) AsyncStorage.removeItem(ONBOARD_KEY).catch(() => {});
        commit(g, false);
        setRecoveryNotice(notice);
        setOfflineSummary(summary);
        setOfflineTimeSource(timeSource);
        settling.current = false;
        setStatus('ready');
      } catch (e) {
        if (cancelled) return;
        // Never overwrite an unreadable save. A new club is only offered once
        // the unreadable save has been preserved under its own key.
        const failure = classifyLoadError(e);
        setError(failure.message);
        setCanStartNewClub(failure.canStartNewClub);
        setNewerSave(failure.kind === 'newer');
        setStatus('error');
      }
    })();
    return () => { cancelled = true; };
  }, [loadNonce, commit, notify]);

  // Foreground tick (monotonic clock, only while active)
  useEffect(() => {
    if (status !== 'ready') return;
    lastTick.current = performance.now();
    const id = setInterval(() => {
      const g = gameRef.current;
      if (!g || !active.current || settling.current) return;
      const now = performance.now();
      const dt = Math.min(5, Math.max(0, (now - lastTick.current) / 1000));
      lastTick.current = now;
      // WP16: staged squad actions are committed before a matchday tick (identity until combined).
      const next = advance(applySquadPreTick(g, dt * speed), dt * speed);
      const due = performance.now() - lastSave.current > 5000;
      commit(next, due);
    }, 1000);
    return () => clearInterval(id);
  }, [status, speed, commit]);

  // AppState: snapshot on background, settle once on resume
  useEffect(() => {
    if (status !== 'ready') return;
    const sub = AppState.addEventListener('change', (s) => {
      const wasActive = active.current;
      active.current = s === 'active';
      if (!active.current && wasActive) {
        resumeGeneration.current++;
        if (!settling.current) {
          // WP16: commit staged squad actions, then save at once (identity until combined).
          const g = gameRef.current;
          const flushed = g ? flushSquadQueue(g) : g;
          if (flushed && flushed !== g) commit(flushed, false);
          save();
        }
      } else if (active.current && !wasActive) {
        const generation = ++resumeGeneration.current;
        settling.current = true;
        void (async () => {
          try {
            await writeChain.current;
            const timeSource = await refreshGameClock();
            if (generation !== resumeGeneration.current || !active.current) return;
            const g = gameRef.current;
            if (!g) return;
            const r = reconcile(g, gameNow());
            const write = writeChain.current.then(async () => {
              await persistSettlement(r.game, (snapshot) => saveStorage.current.setItem(SAVE_KEY, snapshot));
              // Keep settlement and publication in the same serialized write.
              commit(r.game, false);
            });
            writeChain.current = write.catch(() => {});
            await write;
            const { game: _settledGame, ...details } = r;
            if (r.clockChanged || r.seconds >= 60) setOfflineSummary(details);
            setOfflineTimeSource(timeSource);
            lastSave.current = performance.now();
          } catch (cause) {
            setError(cause instanceof Error ? cause.message : 'Offline progress could not be saved. Your previous save is intact.');
            setStatus('error');
          } finally {
            if (generation === resumeGeneration.current) {
              settling.current = false;
              lastTick.current = performance.now();
            }
          }
        })();
      }
    });
    return () => sub.remove();
  }, [status, save, commit, notify]);

  // Matchday feedback: watch the event stream and the league matchday counter, surface the
  // newest matchday or season once. One banner per shared matchday (U2): youth results never
  // become events (no ad counting), they arrive through ls.cal.md.
  useEffect(() => {
    if (!game) return;
    const ls = usableLeague(game);
    const md = ls ? ls.cal.md : -1;
    const mdBefore = seenMdRef.current;
    seenMdRef.current = md;
    if (seenRef.current < 0 || game.eventId < seenRef.current) { seenRef.current = game.eventId; return; }
    const newMatchday = mdBefore >= 0 && md > mdBefore;
    if (game.eventId === seenRef.current && !newMatchday) return;
    const fresh = game.events.filter((e) => e.id > seenRef.current);
    seenRef.current = game.eventId;
    const warns = fresh.filter((e) => e.kind === 'warning');
    // Selection (components/matchdayBanner.ts, unchanged): ui.seasonBanner OFF = the newest season
    // event (RC); ON = the season-finished event outranks "X retired" (A1). Same events, same timer.
    const seasonV2 = isFeatureEnabled('ui.seasonBanner');
    const spec = selectBanner(game, fresh, md, newMatchday, seasonV2);
    // ui.matchdayBanner (F2): a result never replaces a season banner that is still showing, and
    // the banner carries its wall-clock time so a stale result is never shown. OFF: as before.
    const strip = isFeatureEnabled('ui.matchdayBanner');
    const now = Date.now();
    if (spec) {
      // Flag OFF: always shown (as before). ON: a result arriving while a season banner shows is
      // dropped from view, but the timer restarts exactly as before (ad pacing = RC, review m1).
      const u = bannerUpdate(bannerNow.current, spec, now, strip);
      bannerNow.current = u.current;
      if (u.show) {
        setBanner(strip ? { ...spec.banner, at: now } : spec.banner);
        if (Platform.OS !== 'web') {
          if (spec.haptic === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          else if (spec.haptic === 'warning') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
          else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }
      }
      if (bannerTimer.current) clearTimeout(bannerTimer.current);
      bannerTimer.current = setTimeout(() => { setBanner(null); bannerNow.current = null; }, u.timerMs);
    }
    if (warns.length) {
      notify(warns[warns.length - 1].text + (warns.length > 1 ? ` (+${warns.length - 1} more)` : ''));
      warnShownFor.current = game;
    }
  }, [game, notify]);

  // One-time league milestone payouts (core pays them in advance()/act(), flag + cash in the
  // same transition): a short toast on the existing non-blocking toast channel. It never
  // touches the banner, its timing or ad pacing (InterstitialPacer reads only `banner`).
  // Claims that already existed when the save loaded are never announced.
  useEffect(() => {
    if (!game) return;
    const prev = claimedRef.current;
    claimedRef.current = game.claimed;
    if (!prev || prev === game.claimed || prev.length === game.claimed.length) return;
    const text = milestonePayoutToast(prev, game.claimed, game);
    if (!text) return;
    // A walkover warning from the same update keeps its toast; the milestone follows it.
    if (warnShownFor.current === game) setTimeout(() => notify(text), 2700);
    else notify(text);
  }, [game, notify]);

  const dispatch = useCallback((a: Action) => {
    if (settling.current) return 'Saving offline progress. Please wait.';
    const g = gameRef.current;
    if (!g) return '';
    markGameplayInteraction();
    const r = act(g, a);
    commit(r.game, true);
    if (r.message) notify(r.message);
    return r.message;
  }, [commit, notify]);

  const devAdvance = useCallback((seconds: number) => {
    if (settling.current) return;
    const g = gameRef.current;
    if (!g) return;
    commit(advance(applySquadPreTick(g, seconds), seconds), true);
    notify(`Advanced ${fmtDuration(seconds)}`);
  }, [commit, notify]);

  const reset = useCallback(() => {
    if (settling.current) return;
    const previous = gameRef.current;
    const fresh = newClub(gameNow(), saveOptions());
    fresh.shopReceiptIds = previous?.shopReceiptIds ?? [];
    fresh.testAdClaimedAt = previous?.testAdClaimedAt ?? 0;
    commit(fresh, true);
    setOfflineSummary(null);
    setOnb(false);
    AsyncStorage.removeItem(ONBOARD_KEY).catch(() => {});
    notify('New club started');
  }, [commit, notify]);

  const applyVerifiedShopCredit = useCallback(async (
    transactionId: string,
    productId: string,
    amount: number,
    kind: ShopLedgerKind = 'credit',
  ) => {
    if (settling.current) return false;
    const current = gameRef.current;
    if (!current) return false;
    const credited = kind === 'clawback' ? applyShopClawback(current, transactionId, productId, amount)
      : kind === 'restore' ? applyShopRestore(current, transactionId, productId, amount)
      : applyShopCredit(current, transactionId, productId, amount, Date.now(), sponsorIncomeRewardOn());
    if (!credited) return false;
    if (credited !== current) commit(credited, false);
    return saveImmediately();
  }, [commit, saveImmediately]);

  const claimSponsorMessage = useCallback(async (source: 'test_sdk_earned') => {
    if (settling.current) return false;
    const liveAds = await getLiveAdsEnabled();
    if (!rewardSourceAllowed(source, liveAds, getAdState().adFree)) return false;
    const current = gameRef.current;
    const now = Date.now();
    if (!current || now - current.testAdClaimedAt < SPONSOR_MESSAGE_COOLDOWN_MS) return false;
    const reward = sponsorRewardCash(current, sponsorIncomeRewardOn());
    commit({
      ...current,
      cash: current.cash + reward,
      testAdClaimedAt: now,
    }, false);
    const saved = await saveImmediately();
    if (saved) notify(`Sponsor message: +$${reward}.`);
    return saved;
  }, [commit, notify, saveImmediately]);

  const mgrTestJump = useCallback(async () => {
    if (settling.current || !managerOn()) return false;
    const current = gameRef.current;
    if (!current) return false;
    commit(managerTestJump(current), false);
    const saved = await saveImmediately();
    if (saved) notify('Test jump: stadium, fan shop and stock are ready.');
    return saved;
  }, [commit, notify, saveImmediately]);

  const claimDailyReward = useCallback(async () => {
    if (settling.current || !dailyRewardOn()) return false;
    const current = gameRef.current;
    if (!current) return false;
    const r = claimDailyReward_(current, Date.now());
    if (!r) return false;
    commit(r.game, false);
    const saved = await saveImmediately();
    if (saved) notify(`Daily reward, day ${r.day}: +${formatMoney(r.cash)}.`);
    return saved;
  }, [commit, notify, saveImmediately]);

  const setOnboarded = useCallback(() => {
    setOnb(true);
    AsyncStorage.setItem(ONBOARD_KEY, '1').catch(() => {});
  }, []);

  const retry = useCallback(() => setLoadNonce((n) => n + 1), []);
  const startNewClub = useCallback(() => {
    freshClubRequested.current = true;
    setLoadNonce((n) => n + 1);
  }, []);

  // Neither value depends on `game`: the per-second tick re-renders this provider
  // (for the matchday effect above) but not its consumers.
  const actions = useMemo<GameActions>(() => ({
    store, startNewClub, dismissRecoveryNotice, setSpeed, dispatch, setOnboarded, devAdvance, reset, retry, notify,
    applyVerifiedShopCredit, claimSponsorMessage, claimDailyReward, mgrTestJump, dismissBanner, dismissOfflineSummary,
  }), [store, startNewClub, dismissRecoveryNotice, dispatch, setOnboarded, devAdvance, reset, retry, notify, applyVerifiedShopCredit, claimSponsorMessage, claimDailyReward, mgrTestJump, dismissBanner, dismissOfflineSummary]);
  const ui = useMemo<GameUiState>(() => ({
    status, error, canStartNewClub, newerSave, recoveryNotice, onboarded, message, speed, banner, offlineSummary, offlineTimeSource,
  }), [status, error, canStartNewClub, newerSave, recoveryNotice, onboarded, message, speed, banner, offlineSummary, offlineTimeSource]);

  return (
    <ActionsCtx.Provider value={actions}>
      <UiStateCtx.Provider value={ui}>{status === 'error' && newerSave ? <NewerSaveScreen message={error} onRetry={retry} /> : children}</UiStateCtx.Provider>
    </ActionsCtx.Provider>
  );
}

/** Stable callbacks (dispatch, notify, ...). Never re-renders on the tick. */
export function useGameActions(): GameActions {
  const c = useContext(ActionsCtx);
  if (!c) throw new Error('useGameActions must be inside GameProvider');
  return c;
}

/** Load status, toasts, banners, offline summary, speed. Never re-renders on the tick. */
export function useGameUi(): GameUiState {
  const c = useContext(UiStateCtx);
  if (!c) throw new Error('useGameUi must be inside GameProvider');
  return c;
}

const noSubscription = () => () => {};

function useStoreSelector<T>(selector: (g: Game | null) => T, isEqual?: Equality<T>): T {
  const { store } = useGameActions();
  const paused = useContext(PausedCtx);
  const [selection] = useState(() => createSelection<Game | null, T>(isEqual));
  // While paused (tab in the background) keep rendering from the last state seen.
  const getSnapshot = () => selection.get(paused ? (selection.lastState() ?? store.getState()) : store.getState(), selector);
  return useSyncExternalStore(paused ? noSubscription : store.subscribe, getSnapshot, getSnapshot);
}

/**
 * Subscribe to a slice of the live game. The component re-renders only when the
 * selected value changes (`isEqual`, default Object.is). Unchanged parts of the
 * game keep their identity across ticks, so selecting e.g. `g => g.players` is
 * stable until the roster really changes. Only use below the loading Gate.
 */
export function useGameSelector<T>(selector: (g: Game) => T, isEqual?: Equality<T>): T {
  return useStoreSelector((g) => {
    if (!g) throw new Error('useGameSelector used before the game was loaded');
    return selector(g);
  }, isEqual);
}

/** Read the live game outside render (event handlers), e.g. the exact cash at press time. */
export function useGameSnapshot(): () => Game {
  const { store } = useGameActions();
  return useCallback(() => {
    const g = store.getState();
    if (!g) throw new Error('Game is not loaded');
    return g;
  }, [store]);
}

/**
 * Holds game selectors in this subtree still while its tab is not focused, so
 * hidden tabs do not re-render every second. They catch up on focus.
 */
export function PauseWhenBlurred({ children }: { children: React.ReactNode }) {
  const focused = useIsFocused();
  return <PausedCtx.Provider value={!focused}>{children}</PausedCtx.Provider>;
}

/**
 * Compatibility API: everything in one object. Re-renders on every tick (it
 * returns the whole game), so prefer useGameSelector + useGameActions in views.
 */
export function useGame(): GameCtx {
  const actions = useGameActions();
  const ui = useGameUi();
  const game = useStoreSelector(identity);
  return useMemo(() => ({
    ...actions, ...ui, game, sponsorMessageClaimedAt: game?.testAdClaimedAt ?? 0,
  }), [actions, ui, game]);
}
const identity = <T,>(g: T) => g;

/** Money text (pure helper in game/money.ts, covered by game/money.check.ts). */
export const money = formatMoney;

export function fmtDuration(sec: number): string {
  if (sec < 60) return `${Math.round(sec)}s`;
  if (sec < 3600) return `${Math.round(sec / 60)}m`;
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return m ? `${h}h ${m}m` : `${h}h`;
}

export function clock(sec: number): string {
  const t = Math.max(0, Math.ceil(sec));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}
