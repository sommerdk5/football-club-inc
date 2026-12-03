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
import { advance, leagueEligibility, type Game } from './engine';
import { clubWith } from './league/testSupport';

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
// L1-b: the matchday summary (banner or the League › Matchday results) counts as banner visible.
assert.equal(interstitialDecision({ ...idle, matchdaySummaryVisible: true }), 'wait', 'no ad between matchday results');
assert.equal(interstitialDecision({ ...idle, matchdaySummaryVisible: false }), 'show');
assert.equal(interstitialDecision({ ...idle, matchesSinceLast: 1, matchdaySummaryVisible: true }), 'not_due', 'the summary never makes an ad due');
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

// Youth leagues (07 §6, R1-R3): youth results are never 'match' events, the interstitial
// counter only sees Senior matches (at most +1 per shared matchday), and more youth teams
// never mean more ads.
{
  const matchdays = (g: Game, n: number) => {
    let x = g, seen = x.eventId, youth = x.ls!.cal.md, senior = 0;
    for (let i = 0; i < n; i++) {
      const before = x.eventId;
      x = advance(x, 300);
      const c = countNewSeniorMatches(x.events, before);
      assert.ok(c <= 1, 'at most +1 per matchday');
      senior += c;
      seen = x.eventId;
    }
    return { senior, youth: x.ls!.cal.md - youth, seen };
  };
  const withSenior = clubWith(71, [10, 15, 15, 20, 20], { senior: true });
  assert.ok(leagueEligibility(withSenior).eligible, 'senior league active');
  const a = matchdays(withSenior, 20);
  assert.equal(a.youth, 20, 'a youth matchday on every shared matchday');
  assert.equal(a.senior, 20, 'senior + youth matchday = +1 match event');
  const noSenior = matchdays(clubWith(72, [30, 45, 45, 60, 0]), 20);
  assert.equal(noSenior.youth, 20);
  assert.equal(noSenior.senior, 0, 'youth matchdays alone never count');
  const more = matchdays(clubWith(71, [40, 60, 60, 80, 20], { senior: true }), 20);
  assert.equal(more.youth, 20);
  assert.ok(more.senior <= a.senior, 'more youth teams never give more ads');
  // 07 §6 test case: 1 Senior + 12 youth results on one matchday => +1; no Senior => +0.
  const big = clubWith(73, [60, 90, 90, 120, 20], { senior: true });
  const before = big.eventId, md0 = big.ls!.cal.md;
  const after = advance(big, 300);
  const youthResults = after.ls!.recent.filter(r => r[0] === md0).length;
  assert.ok(youthResults >= 12, `>= 12 youth results on the matchday (${youthResults})`);
  assert.equal(countNewSeniorMatches(after.events, before), 1, '1 Senior + 12 youth results => +1');
  const youthOnly = clubWith(74, [60, 90, 90, 120, 0]);
  const yb = youthOnly.eventId, ya = advance(youthOnly, 300);
  assert.ok(ya.ls!.cal.md === youthOnly.ls!.cal.md + 1, 'youth matchday played');
  assert.equal(countNewSeniorMatches(ya.events, yb), 0, 'no Senior => +0');
  const huge = matchdays(clubWith(71, [150, 225, 225, 300, 20], { senior: true }), 20); // 60 youth teams, 45 in the Development League
  assert.equal(huge.youth, 20);
  assert.ok(huge.senior <= a.senior, '60 youth teams never give more ads');
}

console.log('adPolicy checks passed');
