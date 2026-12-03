// Pure AdMob policy: no React Native imports, so it can be checked in Node.
// Live ad units are only used when the owner has explicitly approved live ads
// for a release build. Development and TestFlight builds use Google test units.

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

export function adUnitsFor(live: boolean): AdUnits {
  return live ? PRODUCTION_AD_UNITS : TEST_AD_UNITS;
}

// ---------- Interstitial pacing ----------

export const INTERSTITIAL_EVERY_SENIOR_MATCHES = 2;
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
  /** The matchday results (banner or League › Matchday) are on screen: no ad between results.
   *  Only defers the interstitial; the senior-only match counter is unchanged. */
  matchdaySummaryVisible?: boolean;
  purchaseInProgress: boolean;
  rewardedShowing: boolean;
  msSinceInteraction: number;
};

export type InterstitialDecision = 'skip_ad_free' | 'no_consent' | 'not_due' | 'wait' | 'show';

export function interstitialDecision(s: InterstitialState): InterstitialDecision {
  if (s.adFree) return 'skip_ad_free';
  if (!s.canRequestAds) return 'no_consent';
  if (s.matchesSinceLast < INTERSTITIAL_EVERY_SENIOR_MATCHES) return 'not_due';
  // Natural pause: the result has been shown and closed, nothing else is happening.
  if (
    !s.appActive ||
    s.matchBannerVisible ||
    s.matchdaySummaryVisible ||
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
