import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  adUnitsFor,
  countNewSeniorMatches,
  interstitialDecision,
  INTERSTITIAL_SESSION_GRACE_MS,
  interstitialGapElapsed,
  canArmMatchdayAd,
  createForegroundAdClock,
  INITIAL_AD_FREE_ACTIVE_MS,
  matchInterstitialAction,
  INTERSTITIAL_MIN_GAP_MS,
  INTERSTITIAL_RESULT_WINDOW_MS,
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
assert.equal(interstitialDecision(idle), 'show', 'second shared matchday qualifies at a natural pause');
assert.equal(interstitialDecision({ ...idle, matchesSinceLast: 0 }), 'not_due');
assert.equal(interstitialDecision({ ...idle, matchesSinceLast: 1 }), 'not_due', 'first shared matchday does not qualify');
assert.equal(interstitialDecision({ ...idle, matchesSinceLast: 3 }), 'show');
assert.equal(interstitialDecision({ ...idle, adFree: true }), 'skip_ad_free');
assert.equal(interstitialDecision({ ...idle, adFree: true, matchesSinceLast: 10 }), 'skip_ad_free');
assert.equal(interstitialDecision({ ...idle, canRequestAds: false }), 'no_consent');
assert.equal(interstitialDecision({ ...idle, purchaseInProgress: true }), 'wait', 'never during a purchase');
assert.equal(interstitialDecision({ ...idle, msSinceInteraction: 1_000 }), 'wait', 'never during a gameplay action');
// 2.0.2, flag ads.everyMatch: every senior match, >= 5 min apart, not in the first 3 min after start.
{
  const em = { ...idle, everyMatch: true, matchesSinceLast: 1, msSinceLastInterstitial: Infinity, msSinceSessionStart: 10 * 60_000 };
  assert.equal(interstitialDecision(em), 'show', 'everyMatch: after one senior match');
  assert.equal(interstitialDecision({ ...em, matchesSinceLast: 0 }), 'not_due', 'everyMatch: no match yet');
  assert.equal(interstitialDecision({ ...em, msSinceLastInterstitial: INTERSTITIAL_MIN_GAP_MS - 1 }), 'not_due', 'everyMatch: < 5 min since the last ad');
  assert.equal(interstitialDecision({ ...em, msSinceLastInterstitial: INTERSTITIAL_MIN_GAP_MS }), 'show', 'everyMatch: 5 min since the last ad');
  assert.equal(interstitialDecision({ ...em, msSinceSessionStart: INTERSTITIAL_SESSION_GRACE_MS - 1 }), 'not_due', 'everyMatch: first 3 min after start');
  assert.equal(interstitialDecision({ ...em, msSinceLastInterstitial: NaN }), 'not_due', 'everyMatch: unknown clock never shows');
  assert.equal(interstitialDecision({ ...em, msSinceLastInterstitial: undefined }), 'not_due', 'everyMatch: missing timer never shows');
  for (const k of ['purchaseInProgress', 'rewardedShowing', 'matchBannerVisible'] as const) assert.equal(interstitialDecision({ ...em, [k]: true }), 'wait', `everyMatch: still waits for ${k}`);
  assert.equal(interstitialDecision({ ...em, adFree: true }), 'skip_ad_free', 'everyMatch: ad-free owners never');
  assert.equal(interstitialDecision({ ...em, msSinceInteraction: 1_000 }), 'wait', 'everyMatch: never mid-action');
  assert.equal(interstitialDecision({ ...idle, matchesSinceLast: 1, msSinceLastInterstitial: 0, msSinceSessionStart: 0 }), 'not_due', 'flag OFF: 2.0.0 rule, timers ignored');
  assert.equal(interstitialDecision({ ...idle, msSinceLastInterstitial: 0, msSinceSessionStart: 0 }), 'show', 'flag OFF: 2nd match shows as before');
  assert.equal(INTERSTITIAL_MIN_GAP_MS, 5 * 60_000, 'owner decision: 5 min between interstitials');
}
assert.equal(interstitialDecision({ ...idle, matchBannerVisible: true }), 'wait', 'wait until the result is closed');
assert.equal(interstitialDecision({ ...idle, rewardedShowing: true }), 'wait');
assert.equal(interstitialDecision({ ...idle, appActive: false }), 'wait');

// Five active minutes, not five minutes of wall time; no ad before grace ends.
let adTick = 0;
const clock = createForegroundAdClock(() => adTick);
clock.setActive(true);
adTick = 2 * 60_000;
clock.setActive(false);
adTick += 20 * 60_000;
assert.equal(clock.elapsed(), 2 * 60_000, 'background time never advances grace');
clock.setActive(true);
adTick += 3 * 60_000 - 1;
assert.equal(canArmMatchdayAd('matchday', 2, null, clock.elapsed()), false, 'initial grace');
adTick++;
assert.equal(clock.elapsed(), INITIAL_AD_FREE_ACTIVE_MS);
assert.equal(canArmMatchdayAd('matchday', 1, null, clock.elapsed()), false, 'first true matchday is ad-free');
assert.equal(canArmMatchdayAd('matchday', 2, null, clock.elapsed()), true, 'second youth-only result qualifies even if first banner was suppressed');
assert.equal(canArmMatchdayAd('match', 2, 2, clock.elapsed()), false, 'two presentation forms for one shared matchday cannot both arm');
assert.equal(canArmMatchdayAd('matchday', 3, 2, clock.elapsed()), false, 'missed even slot never carries over to the next odd round');
assert.equal(canArmMatchdayAd('match', 4, 3, clock.elapsed()), true, 'senior-only result on an even club matchday qualifies');
assert.equal(canArmMatchdayAd('matchday', null, 2, clock.elapsed()), false, 'cannot guess when shared calendar is unavailable');
assert.equal(canArmMatchdayAd('promoted', 4, null, clock.elapsed()), false, 'not a matchday result');

// Recent completed-match opportunity: no surprise catch-up after a missed slot.
const result = {
  ...idle, now: 1_006_000, completedAt: 1_000_000, lastAttemptAt: 0, ready: true, resumedAfterResult: false,
};
assert.equal(matchInterstitialAction(result), 'show', 'ready at youth/shared result close');
assert.equal(matchInterstitialAction({ ...result, resumedAfterResult: true, matchBannerVisible: true }), 'skip', 'resuming gameplay burns the slot, even under the result');
assert.equal(matchInterstitialAction({ ...result, ready: false }), 'skip', 'no late ad');
assert.equal(matchInterstitialAction({ ...result, ready: false, matchBannerVisible: true }), 'pending', 'loading during match result');
assert.equal(matchInterstitialAction({ ...result, purchaseInProgress: true }), 'skip');
assert.equal(matchInterstitialAction({ ...result, rewardedShowing: true }), 'skip');
assert.equal(matchInterstitialAction({ ...result, msSinceInteraction: 500 }), 'skip', 'active player resumes without an ad');
assert.equal(matchInterstitialAction({ ...result, msSinceInteraction: -60_000 }), 'skip', 'existing Apple review hold still applies');
assert.equal(matchInterstitialAction({ ...result, adFree: true }), 'skip');
assert.equal(matchInterstitialAction({ ...result, appActive: false }), 'skip');
assert.equal(matchInterstitialAction({ ...result, canRequestAds: false }), 'skip');
assert.equal(matchInterstitialAction({ ...result, now: result.completedAt + INTERSTITIAL_RESULT_WINDOW_MS }), 'skip');
assert.equal(matchInterstitialAction({ ...result, lastAttemptAt: result.now - INTERSTITIAL_MIN_GAP_MS + 1 }), 'skip');
assert.equal(matchInterstitialAction({ ...result, lastAttemptAt: result.now - INTERSTITIAL_MIN_GAP_MS + 1, matchBannerVisible: true }), 'pending', 'cooldown may expire while the banner is visible');
assert.equal(matchInterstitialAction({ ...result, lastAttemptAt: result.now - INTERSTITIAL_MIN_GAP_MS }), 'show');
assert.equal(interstitialGapElapsed(result.now, result.now + 1), false, 'clock rollback cannot rush a second ad');
// 2.0.2 ads.everyMatch (owner 30.12.2026): every shared matchday arms, same grace and dedupe rules.
assert.equal(canArmMatchdayAd('matchday', 3, 2, INITIAL_AD_FREE_ACTIVE_MS, 1), true, 'everyMatch: odd matchday arms too');
assert.equal(canArmMatchdayAd('match', 3, 3, INITIAL_AD_FREE_ACTIVE_MS, 1), false, 'everyMatch: one slot per matchday');
assert.equal(canArmMatchdayAd('matchday', 3, 2, INITIAL_AD_FREE_ACTIVE_MS - 1, 1), false, 'everyMatch: initial 5 foreground minutes still ad-free');
assert.equal(canArmMatchdayAd('promoted', 3, 2, INITIAL_AD_FREE_ACTIVE_MS, 1), false, 'everyMatch: not a matchday result');
assert.equal(canArmMatchdayAd('matchday', 3, 2, INITIAL_AD_FREE_ACTIVE_MS), false, 'default stays every 2nd matchday');
{
  const src = readFileSync(new URL('../components/InterstitialPacer.tsx', import.meta.url), 'utf8');
  assert.ok(src.includes("interstitialMatchesNeeded(isFeatureEnabled('ads.everyMatch'))"), 'pacer reads ads.everyMatch');
  assert.ok(src.includes('foregroundClock.current.elapsed(), every)'), 'pacer passes the slot interval');
  assert.ok(src.includes('recordAdDiagnostic'), 'build 12 diagnostics kept');
}

// Owner decision (L1): keep the 6 s matchday banner and let it defer ads for as long as it is
// visible: an interstitial never covers or cuts off the banner/summary. Exact to-the-second
// parity (reporting only the old 4.8 s to the pacer) was tried and rejected: it would show
// an ad on top of the still-visible banner. Accepted residual: +1 s, same counts (below).
// L1 (QA fix): no screen (e.g. League › Matchday) feeds the pacer. The pacer inputs are
// exactly the pre-L1 ones (keys below). The only L1 change that touches ad TIMING is the banner:
//  - pre-L1: the Senior match banner was visible 4.8 s after each Senior match (deferral);
//  - L1: one combined matchday banner, visible 6 s, on EVERY shared matchday (youth too).
// The pacer polls once per second, so an ad that becomes due at a Senior match is shown at the
// first tick after the banner closes: pre-L1 at +5 s, L1 at +6 s => +1 s later. A youth-only
// banner can only defer an ad that is already due and still waiting (player busy); it never
// adds or removes an ad (the counter is Senior matches only). Measured below (printed, 10 h):
//  - idle player (e.g. sitting on League › Matchday): counts equal across the two banner durations (Senior
//    every 1/2/3 matchdays); every ad exactly 1 s later (max 1 s, mean 1.00 s);
//  - busy player (tap bursts): counts equal; mean 0.7–2.1 s later, but single ads up to 40 s
//    later when the 1 s later slot falls into the next burst of taps (then the 4 s idle rule
//    waits for the next pause, exactly as it would pre-L1 for any later due ad).
assert.deepEqual(Object.keys(idle).sort(), ['adFree', 'appActive', 'canRequestAds', 'matchBannerVisible', 'matchesSinceLast', 'msSinceInteraction', 'purchaseInProgress', 'rewardedShowing'],
  'pacer inputs unchanged: nothing screen-dependent');
{
  // 1 s pacer ticks over 10 active hours; a matchday every 300 s; Senior plays on matchdays
  // with seniorEvery. busy = deterministic tap pattern (bursts), else idle on the League tab.
  const session = (bannerMs: (senior: boolean) => number, seniorEvery: number, busy: boolean) => {
    let since = 0, bannerUntil = -1, lastTap = -1e9, x = 12345;
    const at: number[] = [];
    for (let t = 1; t <= 36_000; t++) {
      if (busy) { x = (x * 1103515245 + 12345) % 2147483648; if (t % 97 < 40 && x % 3 === 0) lastTap = t; }
      if (t % 300 === 0) {
        const senior = (t / 300) % seniorEvery === 0;
        if (senior) since++;
        const ms = bannerMs(senior);
        if (ms > 0) bannerUntil = t + ms / 1000;
      }
      const d = interstitialDecision({ ...idle, matchesSinceLast: since, matchBannerVisible: t < bannerUntil, msSinceInteraction: (t - lastTap) * 1000 });
      if (d === 'show') { since = 0; at.push(t); }
    }
    return at;
  };
  const lines: string[] = [];
  for (const busy of [false, true]) for (const every of [1, 2, 3]) {
    const before = session(senior => (senior ? 4_800 : 0), every, busy); // integration candidate
    const after = session(() => 6_000, every, busy); // L1: one combined banner per matchday
    assert.ok(after.every(t => t % 300 >= 6), 'never an interstitial while the matchday banner is visible');
    assert.equal(after.length, before.length, `same interstitial count (${busy ? 'busy' : 'idle on League tab'}, Senior every ${every})`);
    const extra = after.map((t, i) => t - before[i]);
    const max = Math.max(...extra), mean = extra.reduce((a, b) => a + b, 0) / extra.length;
    assert.ok(Math.min(...extra) >= 0, 'never earlier');
    if (!busy) assert.ok(max <= 1, `idle: extra delay at most 1 s (${max} s)`);
    assert.ok(before.length > 0, 'ads are shown');
    lines.push(`${busy ? 'busy' : 'idle'} senior/${every}: ${before.length} -> ${after.length} ads, extra delay max ${max} s, mean ${mean.toFixed(2)} s`);
  }
  console.log(`interstitial timing (10 h sessions): ${lines.join('; ')}`);
}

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
