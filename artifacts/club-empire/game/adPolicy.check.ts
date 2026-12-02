import assert from 'node:assert/strict';
import {
  adUnitsFor,
  countNewSeniorMatches,
  interstitialDecision,
  liveAdsApproved,
  PRODUCTION_AD_UNITS,
  rewardSourceAllowed,
  SPONSOR_MESSAGE_COOLDOWN_MS,
  sponsorMessageMode,
  TEST_AD_UNITS,
  type InterstitialState,
} from '../components/adPolicy';

// Live ads require explicit approval and a verified App Store production receipt.
assert.equal(liveAdsApproved(true, 'true', 'production'), false, 'development never uses live ads');
assert.equal(liveAdsApproved(false, undefined, 'production'), false, 'approval is required');
assert.equal(liveAdsApproved(false, 'false', 'production'), false);
assert.equal(liveAdsApproved(false, '1', 'production'), false);
assert.equal(liveAdsApproved(false, 'true', 'sandbox'), false, 'TestFlight remains on demo ads');
assert.equal(liveAdsApproved(false, 'true', 'unknown'), false, 'unknown StoreKit state fails closed');
assert.equal(liveAdsApproved(false, 'true', 'production'), true, 'only an approved App Store install may use live units');
assert.deepEqual(adUnitsFor(false), TEST_AD_UNITS);
assert.deepEqual(adUnitsFor(true), PRODUCTION_AD_UNITS);
assert.deepEqual(adUnitsFor(liveAdsApproved(false, 'true', 'sandbox')), TEST_AD_UNITS);
assert.deepEqual(adUnitsFor(liveAdsApproved(false, 'true', 'production')), PRODUCTION_AD_UNITS);
assert.ok(TEST_AD_UNITS.rewarded.startsWith('ca-app-pub-3940256099942544/'));
assert.ok(TEST_AD_UNITS.interstitial.startsWith('ca-app-pub-3940256099942544/'));

// Only match reports newer than the last seen id count.
const events = [
  { id: 1, kind: 'match' }, { id: 2, kind: 'reward' }, { id: 3, kind: 'match' },
  { id: 4, kind: 'season' }, { id: 5, kind: 'warning' }, { id: 6, kind: 'match' },
];
assert.equal(countNewSeniorMatches(events, 0), 3);
assert.equal(countNewSeniorMatches(events, 3), 1);
assert.equal(countNewSeniorMatches(events, 6), 0);

const idle: InterstitialState = {
  matchesSinceLast: 2,
  adFree: false,
  canRequestAds: true,
  appActive: true,
  matchBannerVisible: false,
  purchaseInProgress: false,
  rewardedShowing: false,
  msSinceInteraction: 10_000,
};
assert.equal(interstitialDecision(idle), 'show', 'second senior match at a natural pause');
assert.equal(interstitialDecision({ ...idle, matchesSinceLast: 0 }), 'not_due');
assert.equal(interstitialDecision({ ...idle, matchesSinceLast: 1 }), 'not_due', 'never after the first match');
assert.equal(interstitialDecision({ ...idle, matchesSinceLast: 3 }), 'show');
assert.equal(interstitialDecision({ ...idle, adFree: true }), 'skip_ad_free');
assert.equal(interstitialDecision({ ...idle, adFree: true, matchesSinceLast: 10 }), 'skip_ad_free');
assert.equal(interstitialDecision({ ...idle, canRequestAds: false }), 'no_consent');
assert.equal(interstitialDecision({ ...idle, purchaseInProgress: true }), 'wait', 'never during a purchase');
assert.equal(interstitialDecision({ ...idle, msSinceInteraction: 1_000 }), 'wait', 'never during a gameplay action');
assert.equal(interstitialDecision({ ...idle, matchBannerVisible: true }), 'wait', 'wait until the result is closed');
assert.equal(interstitialDecision({ ...idle, rewardedShowing: true }), 'wait');
assert.equal(interstitialDecision({ ...idle, appActive: false }), 'wait');

// Sponsor message: same cooldown for ad viewers and ad-free owners.
const now = 10 * SPONSOR_MESSAGE_COOLDOWN_MS;
assert.equal(sponsorMessageMode(false, 0, now), 'watch_ad');
assert.equal(sponsorMessageMode(true, 0, now), 'collect_ad_free');
assert.equal(sponsorMessageMode(false, now - 1_000, now), 'cooling_down');
assert.equal(sponsorMessageMode(true, now - 1_000, now), 'cooling_down', 'ad-free owners share the cooldown');
assert.equal(sponsorMessageMode(true, now - SPONSOR_MESSAGE_COOLDOWN_MS, now), 'collect_ad_free');

// Reward grants.
assert.equal(rewardSourceAllowed('server_verified', true, false), true);
assert.equal(rewardSourceAllowed('test_sdk_earned', true, false), false, 'live ads need the verified server callback');
assert.equal(rewardSourceAllowed('test_sdk_earned', false, false), true);
assert.equal(rewardSourceAllowed('ad_free', false, false), false, 'direct claims require ad removal');
assert.equal(rewardSourceAllowed('ad_free', true, true), true);

console.log('adPolicy checks passed');
