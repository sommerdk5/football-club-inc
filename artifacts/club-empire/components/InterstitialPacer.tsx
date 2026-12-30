import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { usePathname } from 'expo-router';
import { recordAdDiagnostic } from '@/components/adDiagnostics';
import { useGame } from '@/context/GameContext';
import { usableLeague } from '@/game/league/views';
import { canArmMatchdayAd, createForegroundAdClock, interstitialGapElapsed, interstitialMatchesNeeded, INITIAL_AD_FREE_ACTIVE_MS, INTERSTITIAL_RESULT_WINDOW_MS, matchInterstitialAction } from '@/components/adPolicy';
import { isFeatureEnabled } from '@/game/contracts/featureFlags';
import {
  getAdState,
  loadLastInterstitialAttemptAt,
  loadRememberedAdFree,
  saveLastInterstitialAttemptAt,
  setAdState,
} from '@/components/adState';
import {
  AD_REQUEST_OPTIONS,
  ADS_SUPPORTED,
  getAdConfiguration,
  getAdsConsentState,
  loadAdsModule,
  prepareAds,
  subscribeAdsConsent,
} from '@/components/ads';

type InterstitialInstance = import('react-native-google-mobile-ads').InterstitialAd;
const PLAY_ROUTES = /^\/(?:league|squad|stadium|team\/[^/]+)?$/;
const PRELOAD_MAX_AGE_MS = 15 * 60_000;
type Preload = { targetDay: number; at: number };

/**
 * One slot on every second shared matchday, if that result is visible (including youth-only).
 * 2.0.2 flag ads.everyMatch (owner decision 30.12.2026): a slot on every shared matchday instead;
 * the five-minute spacing and the five foreground minutes without ads still apply.
 * No late ads, no accumulation of missed matches, and a five-minute minimum spacing.
 * Renders nothing.
 */
export function InterstitialPacer() {
  const { game, status, onboarded, banner } = useGame();
  const pathname = usePathname();
  const path = useRef(pathname);
  path.current = pathname;
  const playable = useRef(false);
  playable.current = status === 'ready' && onboarded;
  const foregroundClock = useRef(createForegroundAdClock(() => performance.now()));
  const lastResultKey = useRef<number | null>(null);
  const lastMatchday = useRef<number | null>(null);
  const matchday = useRef<number | null>(null);
  matchday.current = banner?.summary?.md ?? (game ? usableLeague(game)?.cal.md ?? null : null);
  const opportunity = useRef<{ completedAt: number; key: number; path: string } | null>(null);
  const preloadPlan = useRef<Preload | null>(null);
  const lastRequestedDay = useRef<number | null>(null);
  const lastAttemptAt = useRef(0);
  const loaded = useRef(false);
  const retryAfter = useRef(0);
  const canRequest = useRef(false);
  const ad = useRef<{ instance: InterstitialInstance; ready: boolean; showing: boolean; cleanup: () => void } | null>(null);
  const currentBannerKey = useRef<number | null>(null);
  currentBannerKey.current = banner?.key ?? null;

  // Restore pacing, ad-free status and consent once.
  useEffect(() => {
    if (!ADS_SUPPORTED) return;
    const unsubscribeConsent = subscribeAdsConsent(() => {
      canRequest.current = getAdsConsentState().canRequestAds;
      if (!canRequest.current) {
        opportunity.current = null;
        preloadPlan.current = null;
        if (ad.current && !ad.current.showing) { ad.current.cleanup(); ad.current = null; }
      }
    });
    void (async () => {
      await loadRememberedAdFree();
      lastAttemptAt.current = await loadLastInterstitialAttemptAt();
      loaded.current = true;
      try {
        canRequest.current = await prepareAds();
      } catch {
        canRequest.current = false;
      }
    })();
    return () => {
      loaded.current = false;
      unsubscribeConsent();
      ad.current?.cleanup();
      ad.current = null;
    };
  }, []);

  useEffect(() => {
    if (!ADS_SUPPORTED) return;
    foregroundClock.current.setActive(playable.current && AppState.currentState === 'active');
  }, [status, onboarded]);

  const resultKey = banner?.key ?? null;
  const resultKind = banner?.kind;
  const resultAt = banner?.at;
  useEffect(() => {
    if (!ADS_SUPPORTED || resultKey === null || !resultKind || resultKey === lastResultKey.current) return;
    const day = matchday.current;
    const every = interstitialMatchesNeeded(isFeatureEnabled('ads.everyMatch'));
    const canArm = canArmMatchdayAd(resultKind, day, lastMatchday.current, foregroundClock.current.elapsed(), every);
    lastResultKey.current = resultKey;
    if (day !== null && (resultKind === 'match' || resultKind === 'matchday')) lastMatchday.current = day;
    if (ad.current?.showing) return;
    opportunity.current = null;
    const now = Date.now();
    const state = getAdState();
    const allowed = loaded.current && playable.current && PLAY_ROUTES.test(path.current) &&
      AppState.currentState === 'active' && !state.adFree && canRequest.current &&
      !state.purchaseInProgress && !state.rewardedShowing && now >= retryAfter.current;
    const warmDay = day !== null && (day + 1) % every === 0 && (resultKind === 'match' || resultKind === 'matchday') &&
      foregroundClock.current.elapsed() >= INITIAL_AD_FREE_ACTIVE_MS ? day + 1 : null;
    // ads.everyMatch: a slot blocked by the five-minute spacing warms (or keeps) one ad for the next
    // matchday instead of dropping it, so the next eligible result can show without a fresh load.
    // With the 2-matchday rule (flag off) this is exactly the build 12 behaviour.
    let armed = canArm;
    if (every === 1 && canArm && !interstitialGapElapsed(now + INTERSTITIAL_RESULT_WINDOW_MS, lastAttemptAt.current)) {
      armed = false;
      const kept = preloadPlan.current;
      if (allowed && kept && ad.current && warmDay !== null && now - kept.at < PRELOAD_MAX_AGE_MS) kept.targetDay = warmDay;
    }
    const targetDay = allowed ? (armed ? day : warmDay) : null;
    const prior = preloadPlan.current;
    const reusable = !!prior && targetDay !== null && prior.targetDay === targetDay && now - prior.at < PRELOAD_MAX_AGE_MS;
    if (!reusable) {
      preloadPlan.current = null;
      if (ad.current) { ad.current.cleanup(); ad.current = null; }
    }
    if (!allowed || targetDay === null) return;
    if (armed) {
      if (!interstitialGapElapsed(now + INTERSTITIAL_RESULT_WINDOW_MS, lastAttemptAt.current)) {
        preloadPlan.current = null;
        if (ad.current) { ad.current.cleanup(); ad.current = null; }
        return;
      }
      opportunity.current = { completedAt: resultAt ?? now, key: resultKey, path: path.current };
    }
    if (!reusable && targetDay !== lastRequestedDay.current) {
      // Warm once on the odd result for the following even one, or load on the even result
      // if no request was possible earlier. A warm load is never itself a show opportunity.
      const plan = { targetDay, at: now };
      preloadPlan.current = plan;
      void preload(plan);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resultKey, resultKind, resultAt]);

  useEffect(() => {
    if (!ADS_SUPPORTED) return;
    const expire = () => {
      opportunity.current = null;
      preloadPlan.current = null;
      const current = ad.current;
      if (current && !current.showing) {
        current.cleanup();
        ad.current = null;
      }
    };
    const activity = AppState.addEventListener('change', (phase) => {
      foregroundClock.current.setActive(playable.current && phase === 'active');
      if (phase !== 'active') expire();
    });
    const id = setInterval(() => {
      const result = opportunity.current;
      if (!result) return;
      if (path.current !== result.path || !playable.current ||
          (currentBannerKey.current !== null && currentBannerKey.current !== result.key)) {
        expire();
        return;
      }
      const state = getAdState();
      const current = ad.current;
      if (current?.showing) return;
      const now = Date.now();
      const decision = matchInterstitialAction({
        matchesSinceLast: 2,
        now,
        completedAt: result.completedAt,
        lastAttemptAt: lastAttemptAt.current,
        ready: !!current?.ready,
        adFree: state.adFree,
        canRequestAds: canRequest.current,
        appActive: AppState.currentState === 'active',
        matchBannerVisible: currentBannerKey.current === result.key,
        purchaseInProgress: state.purchaseInProgress,
        rewardedShowing: state.rewardedShowing,
        msSinceInteraction: now - state.lastInteractionAt,
        resumedAfterResult: state.lastInteractionAt > result.completedAt,
      });
      if (decision === 'skip') {
        recordAdDiagnostic(current?.ready ? 'Ready interstitial skipped at matchday boundary.' : 'Interstitial unavailable at matchday boundary.');
        expire();
        return;
      }
      if (decision === 'show' && current?.ready) {
        opportunity.current = null;
        // A failed show attempt is also throttled, avoiding rapid repeated SDK calls.
        lastAttemptAt.current = now;
        void saveLastInterstitialAttemptAt(now);
        current.showing = true;
        setAdState({ interstitialShowing: true });
        current.instance.show().catch((error) => {
          recordAdDiagnostic('Interstitial show failed:', error?.code ?? 'unknown');
          setAdState({ interstitialShowing: false });
          current.cleanup();
          ad.current = null;
        });
      }
    }, 1_000);
    return () => { clearInterval(id); activity.remove(); foregroundClock.current.setActive(false); expire(); };
  }, []);

  async function preload(plan: Preload) {
    if (ad.current) return;
    try {
      const ads = await loadAdsModule();
      if (ad.current) return;
      const configuration = await getAdConfiguration();
      if (preloadPlan.current !== plan) return;
      const state = getAdState();
      if (!configuration || ad.current || !canRequest.current || state.adFree || state.purchaseInProgress ||
          state.rewardedShowing || !PLAY_ROUTES.test(path.current) || !playable.current || AppState.currentState !== 'active') {
        preloadPlan.current = null;
        return;
      }
      const { units } = configuration;
      const instance = ads.InterstitialAd.createForAdRequest(units.interstitial, AD_REQUEST_OPTIONS);
      const removers: (() => void)[] = [];
      const entry = {
        instance,
        ready: false,
        showing: false,
        cleanup: () => { removers.forEach((remove) => remove()); removers.length = 0; },
      };
      ad.current = entry;
      removers.push(
        instance.addAdEventListener(ads.AdEventType.LOADED, () => {
          entry.ready = true;
          recordAdDiagnostic('Interstitial loaded.');
        }),
        instance.addAdEventListener(ads.AdEventType.OPENED, () => recordAdDiagnostic('Interstitial opened (not a reported impression).')),
        instance.addAdEventListener(ads.AdEventType.IMPRESSION, () => recordAdDiagnostic('Interstitial impression callback received from SDK.')),
        instance.addAdEventListener(ads.AdEventType.PAID, () => recordAdDiagnostic('Interstitial paid callback.')),
        instance.addAdEventListener(ads.AdEventType.ERROR, (error) => {
          recordAdDiagnostic('Interstitial load or SDK event failed:', error?.code ?? 'unknown');
          // This match opportunity is spent; allow a later match, not a same-slot retry.
          if (preloadPlan.current === plan) { preloadPlan.current = null; opportunity.current = null; }
          if (entry.showing) setAdState({ interstitialShowing: false });
          retryAfter.current = Date.now() + 60_000;
          entry.cleanup();
          if (ad.current === entry) ad.current = null;
        }),
        instance.addAdEventListener(ads.AdEventType.CLOSED, () => {
          recordAdDiagnostic('Interstitial closed.');
          if (preloadPlan.current === plan) preloadPlan.current = null;
          setAdState({ interstitialShowing: false });
          entry.cleanup();
          if (ad.current === entry) ad.current = null;
        }),
      );
      lastRequestedDay.current = plan.targetDay;
      recordAdDiagnostic(`Interstitial request: ${configuration.live ? 'live' : 'demo'}, unit ${units.interstitial.split('/').pop()}.`);
      instance.load();
    } catch {
      if (preloadPlan.current !== plan) return;
      preloadPlan.current = null;
      opportunity.current = null;
      ad.current?.cleanup();
      ad.current = null;
      retryAfter.current = Date.now() + 60_000;
    }
  }

  return null;
}
