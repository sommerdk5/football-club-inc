// Small shared ad state, readable outside React. Safe on web (no native ad code).
import AsyncStorage from '@react-native-async-storage/async-storage';

const AD_FREE_KEY = 'club-empire/ads/ad-free/v1';
const PACING_KEY = 'club-empire/ads/pacing/v1';
type AdState = {
  adFree: boolean;
  purchaseInProgress: boolean;
  rewardedShowing: boolean;
  /** 2.0.1: reported by InterstitialPacer, read by ReviewPrompter (never asks over an ad). */
  interstitialShowing: boolean;
  lastInteractionAt: number;
};

const state: AdState = {
  adFree: false,
  purchaseInProgress: false,
  rewardedShowing: false,
  interstitialShowing: false,
  lastInteractionAt: 0,
};
const listeners = new Set<() => void>();

export function getAdState(): Readonly<AdState> {
  return state;
}

export function setAdState(patch: Partial<AdState>) {
  Object.assign(state, patch);
  listeners.forEach((listener) => listener());
}

export function subscribeAdState(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** Called on every gameplay action so ads never appear mid-action. */
export function markGameplayInteraction() {
  state.lastInteractionAt = Date.now();
}

/**
 * 2.0.1 (review.prompt): right after Apple's rating prompt is requested, the next interstitial waits
 * at least holdMs (the existing "not mid-action" idle gate), so an ad never covers Apple's prompt.
 * It only delays; pacing, counts and ad units are unchanged.
 */
export function holdInterstitialFor(holdMs: number) {
  state.lastInteractionAt = Math.max(state.lastInteractionAt, Date.now() + holdMs);
}

/** Persists the last store-verified ad-free status so it applies before the shop opens. */
export async function rememberAdFree(adFree: boolean) {
  setAdState({ adFree });
  await AsyncStorage.setItem(AD_FREE_KEY, adFree ? '1' : '0').catch(() => {});
}

export async function loadRememberedAdFree() {
  const saved = await AsyncStorage.getItem(AD_FREE_KEY).catch(() => null);
  if (saved !== null) setAdState({ adFree: saved === '1' });
}

/** Senior matches since the last interstitial, kept outside the game save. */
export async function loadMatchesSinceInterstitial(): Promise<number> {
  const saved = Number(await AsyncStorage.getItem(PACING_KEY).catch(() => null));
  return Number.isFinite(saved) && saved > 0 ? Math.min(saved, 99) : 0;
}

export async function saveMatchesSinceInterstitial(count: number) {
  await AsyncStorage.setItem(PACING_KEY, String(count)).catch(() => {});
}

const LAST_INTERSTITIAL_ATTEMPT_KEY = 'club-empire/ads/last-interstitial-attempt/v1';

export async function loadLastInterstitialAttemptAt(): Promise<number> {
  const saved = Number(await AsyncStorage.getItem(LAST_INTERSTITIAL_ATTEMPT_KEY).catch(() => null));
  return Number.isFinite(saved) && saved > 0 ? Math.min(saved, Date.now()) : 0;
}

export async function saveLastInterstitialAttemptAt(at: number) {
  await AsyncStorage.setItem(LAST_INTERSTITIAL_ATTEMPT_KEY, String(at)).catch(() => {});
}
