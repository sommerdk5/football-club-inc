// Pure AdMob policy: no React Native imports, so it can be checked in Node.
// Live ad units are only used when the owner has explicitly approved live ads
// for a release build. Development and TestFlight builds use Google test units.

import { LEGACY_SHOP_SESSION_ORIGINS, normalizeShopOrigin } from '../game/shopSessionCore';

export const ADMOB_PUBLISHER_ID = 'pub-9821583598062006';
export const ADMOB_IOS_APP_ID = 'ca-app-pub-9821583598062006~3746399116';

export const PRODUCTION_AD_UNITS = {
  interstitial: 'ca-app-pub-9821583598062006/6180990767',
  rewarded: 'ca-app-pub-9821583598062006/1942362858',
} as const;

// Google's official iOS demo ad units. They always serve test ads.
export const TEST_AD_UNITS = {
  interstitial: 'ca-app-pub-3940256099942544/4411468910',
  rewarded: 'ca-app-pub-3940256099942544/1712485313',
} as const;

export type AdUnits = { interstitial: string; rewarded: string };

export type StoreKitEnvironment = 'sandbox' | 'production' | 'unknown';

/** Live ads require explicit approval and a verified App Store production receipt. */
export function liveAdsApproved(
  isDev: boolean,
  approvalFlag: string | undefined,
  storeEnvironment: StoreKitEnvironment,
): boolean {
  return !isDev && approvalFlag === 'true' && storeEnvironment === 'production';
}

/**
 * A production build is an App Store release build: it is either approved for live ads
 * (EXPO_PUBLIC_ADMOB_LIVE_ADS === 'true') or points at the production API host (the same host
 * list that adopts the legacy shop session). Inputs are build-time values, so the answer is fixed
 * per binary; it does not depend on the StoreKit environment (App Review runs in sandbox).
 */
export function isProductionBuild(approvalFlag: string | undefined, apiDomain: string | undefined): boolean {
  if (approvalFlag === 'true') return true;
  const origin = normalizeShopOrigin(apiDomain);
  return !!origin && LEGACY_SHOP_SESSION_ORIGINS.some((o) => normalizeShopOrigin(o) === origin);
}

/** The "Test ads only" notice is for test builds only; a production build never shows it. */
export function showTestAdsNotice(s: {
  productionBuild: boolean;
  adsSupported: boolean;
  liveAds: boolean;
  adFree: boolean;
}): boolean {
  return !s.productionBuild && s.adsSupported && !s.liveAds && !s.adFree;
}

export function adUnitsFor(live: boolean): AdUnits {
  return live ? PRODUCTION_AD_UNITS : TEST_AD_UNITS;
}

// ---------- Interstitial pacing ----------

export const INTERSTITIAL_EVERY_SENIOR_MATCHES = 2;
/** 2.0.2 (flag ads.everyMatch, owner decision 30.12.2026): due after every senior match ... */
export const INTERSTITIAL_EVERY_MATCH = 1;
/** ... but at least this long after the previous interstitial ... */
export const INTERSTITIAL_MIN_GAP_MS = 5 * 60_000;
/** ... and never in the first minutes after the app was opened (interstitialDecision only; the
 * matchday pacer uses INITIAL_AD_FREE_ACTIVE_MS = 5 foreground minutes, which is stricter). */
export const INTERSTITIAL_SESSION_GRACE_MS = 3 * 60_000;
export const INTERSTITIAL_RESULT_WINDOW_MS = 20_000;
export const INITIAL_AD_FREE_ACTIVE_MS = 5 * 60_000;

export function createForegroundAdClock(now: () => number) {
  let total = 0;
  let activeSince: number | null = null;
  return {
    setActive(active: boolean) {
      if (active && activeSince === null) activeSince = now();
      if (!active && activeSince !== null) {
        total += Math.max(0, now() - activeSince);
        activeSince = null;
      }
    },
    elapsed() { return total + (activeSince === null ? 0 : Math.max(0, now() - activeSince)); },
  };
}

/** For mounted result banners, one stable key represents one actual shared result. */
/** `every` = shared matchdays per slot: 2 (2.0.2 build 12 rule) or 1 with flag ads.everyMatch (owner, 30.12.2026). */
export function canArmMatchdayAd(kind: string, matchday: number | null, lastMatchday: number | null, activeMs: number,
  every: number = INTERSTITIAL_EVERY_SENIOR_MATCHES): boolean {
  return (kind === 'match' || kind === 'matchday') &&
    matchday !== null && Number.isSafeInteger(matchday) && matchday > 0 &&
    matchday !== lastMatchday && matchday % every === 0 &&
    activeMs >= INITIAL_AD_FREE_ACTIVE_MS;
}

export function interstitialGapElapsed(now: number, lastAttemptAt: number): boolean {
  return lastAttemptAt <= 0 || now - lastAttemptAt >= INTERSTITIAL_MIN_GAP_MS;
}

/** One decision at the first natural boundary after a match's result, with no deferred backlog. */
export function matchInterstitialAction(s: InterstitialState & {
  now: number;
  completedAt: number;
  lastAttemptAt: number;
  ready: boolean;
  resumedAfterResult: boolean;
}): 'pending' | 'skip' | 'show' {
  if (
    !s.appActive || s.adFree || !s.canRequestAds || s.resumedAfterResult ||
    s.now < s.completedAt ||
    s.now - s.completedAt >= INTERSTITIAL_RESULT_WINDOW_MS
  ) return 'skip';
  if (s.matchBannerVisible) return 'pending';
  if (!interstitialGapElapsed(s.now, s.lastAttemptAt)) return 'skip';
  return s.ready && interstitialDecision(s) === 'show' ? 'show' : 'skip';
}
/** A gameplay tap within this window means the player is mid-action. */
export const INTERSTITIAL_IDLE_MS = 4_000;

type EventLike = { id: number; kind: string };

/** Counts league match reports newer than `lastSeenId` (only seniors play matches). */
export function countNewSeniorMatches(events: readonly EventLike[], lastSeenId: number): number {
  return events.filter((e) => e.kind === 'match' && e.id > lastSeenId).length;
}

export type InterstitialState = {
  matchesSinceLast: number;
  adFree: boolean;
  canRequestAds: boolean;
  appActive: boolean;
  matchBannerVisible: boolean;
  purchaseInProgress: boolean;
  rewardedShowing: boolean;
  msSinceInteraction: number;
  /** 2.0.2, flag ads.everyMatch. Absent/false = the 2.0.0 rule (every 2nd senior match), unchanged. */
  everyMatch?: boolean;
  /** Since the last interstitial closed (Infinity when none yet). Only read with everyMatch. */
  msSinceLastInterstitial?: number;
  /** Since the app was opened. Only read with everyMatch. */
  msSinceSessionStart?: number;
};

/** Senior matches needed before an interstitial is due. */
export const interstitialMatchesNeeded = (everyMatch: boolean | undefined) =>
  everyMatch ? INTERSTITIAL_EVERY_MATCH : INTERSTITIAL_EVERY_SENIOR_MATCHES;

export type InterstitialDecision = 'skip_ad_free' | 'no_consent' | 'not_due' | 'wait' | 'show';

export function interstitialDecision(s: InterstitialState): InterstitialDecision {
  if (s.adFree) return 'skip_ad_free';
  if (!s.canRequestAds) return 'no_consent';
  if (s.matchesSinceLast < interstitialMatchesNeeded(s.everyMatch)) return 'not_due';
  if (s.everyMatch) {
    // NaN / missing timers count as "too soon": never an ad because a clock is unknown.
    if (!((s.msSinceLastInterstitial ?? 0) >= INTERSTITIAL_MIN_GAP_MS)) return 'not_due';
    if (!((s.msSinceSessionStart ?? 0) >= INTERSTITIAL_SESSION_GRACE_MS)) return 'not_due';
  }
  // Natural pause: the result has been shown and closed, nothing else is happening.
  if (
    !s.appActive ||
    s.matchBannerVisible ||
    s.purchaseInProgress ||
    s.rewardedShowing ||
    s.msSinceInteraction < INTERSTITIAL_IDLE_MS
  ) {
    return 'wait';
  }
  return 'show';
}

// ---------- Rewarded sponsor message ----------

export const SPONSOR_MESSAGE_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export type SponsorMessageMode = 'cooling_down' | 'collect_ad_free' | 'watch_ad';

export function sponsorMessageMode(adFree: boolean, lastClaimedAt: number, now: number): SponsorMessageMode {
  if (now - lastClaimedAt < SPONSOR_MESSAGE_COOLDOWN_MS) return 'cooling_down';
  return adFree ? 'collect_ad_free' : 'watch_ad';
}

/**
 * Which reward signal may grant the sponsor cash:
 * - live ads: only the server-verified AdMob SSV callback;
 * - test ads: the SDK's earned-reward callback (Google demo units cannot call our server);
 * - ad-free owners: a direct claim, on the same cooldown.
 */
export type RewardSource = 'server_verified' | 'test_sdk_earned' | 'ad_free';

export function rewardSourceAllowed(source: RewardSource, live: boolean, adFree: boolean): boolean {
  if (source === 'server_verified') return true;
  if (source === 'ad_free') return adFree;
  return !live;
}
