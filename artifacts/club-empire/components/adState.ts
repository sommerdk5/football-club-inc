// Small shared ad state, readable outside React. Safe on web (no native ad code).
import AsyncStorage from '@react-native-async-storage/async-storage';

const AD_FREE_KEY = 'club-empire/ads/ad-free/v1';
const PACING_KEY = 'club-empire/ads/pacing/v1';
type AdState = {
  adFree: boolean;
  purchaseInProgress: boolean;
  rewardedShowing: boolean;
  lastInteractionAt: number;
  /** League › Matchday results are on screen (L1-b): counts as "banner visible" (07 §6, R3). */
  matchdaySummaryOpen: boolean;
};

const state: AdState = {
  adFree: false,
  purchaseInProgress: false,
  rewardedShowing: false,
  lastInteractionAt: 0,
  matchdaySummaryOpen: false,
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
