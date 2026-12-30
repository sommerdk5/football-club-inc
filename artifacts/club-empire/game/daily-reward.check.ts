// 2.0.2 (flag daily.reward): 7-day daily reward streak. Headless: rules, save field, wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createGame, parseSave, type Game } from './engine';
import { claimDailyReward, DAILY_MINUTES, DAILY_MIN_CASH, dailyRewardOn, dailyStatus, localDay } from './dailyReward';

let n = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); n++; };
assert.ok(!process.env.EXPO_PUBLIC_FCI_FLAGS, 'unset EXPO_PUBLIC_FCI_FLAGS before running checks');
const src = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

const club = (rate: number): Game => { const g = createGame(5); g.activeSeconds = 3600; g.cashShopRateHistory = [{ activeSeconds: 3600, netCashPerMinute: rate }]; g.cash = 0; return g; };
// Local noon on consecutive days (noon avoids any DST edge).
const day = (k: number) => new Date(2027, 0, 1 + k, 12, 0, 0).getTime();

ok(JSON.stringify(DAILY_MINUTES) === JSON.stringify([5, 10, 15, 20, 30, 45, 60]), 'streak rewards: 5, 10, 15, 20, 30, 45, 60 min of income');
ok(!dailyRewardOn(), 'flag OFF by default');
ok(localDay(day(1)) === localDay(day(0)) + 1 && localDay(new Date(2027, 0, 1, 0, 0, 1).getTime()) === localDay(new Date(2027, 0, 1, 23, 59, 59).getTime()), 'local calendar day');

// A full streak, then it starts over at day 1.
{
  let g = club(100); const got: string[] = [];
  for (let k = 0; k < 8; k++) {
    const st = dailyStatus(g, day(k));
    ok(st.available, `day ${k + 1}: available`);
    const r = claimDailyReward(g, day(k))!;
    got.push(`${r.day}:${r.cash}`);
    ok(dailyStatus(r.game, day(k) + 3_600_000).available === false, `day ${k + 1}: only once per day`);
    ok(claimDailyReward(r.game, day(k) + 60_000) === null, `day ${k + 1}: a second claim the same day pays nothing`);
    g = r.game;
  }
  ok(got.join(' ') === '1:500 2:1000 3:1500 4:2000 5:3000 6:4500 7:6000 1:500', `streak at $100/min: ${got.join(' ')}`);
  ok(g.cash === 500 + 1000 + 1500 + 2000 + 3000 + 4500 + 6000 + 500, 'cash added exactly');
}
// A missed day starts again at day 1.
{
  let g = club(100);
  g = claimDailyReward(g, day(0))!.game; g = claimDailyReward(g, day(1))!.game;
  const st = dailyStatus(g, day(3));
  ok(st.available && st.day === 1, 'missed a day: back to day 1');
}
// Clock moved back: nothing until the claimed day has really passed.
{
  const g = claimDailyReward(club(100), day(5))!.game;
  const st = dailyStatus(g, day(3));
  ok(!st.available && st.reason === 'clock', 'clock moved back: no reward');
  ok(dailyStatus(g, day(6)).available, 'next real day: available again');
}
// Minimum and low income.
ok(dailyStatus(club(0), day(0)).available && (dailyStatus(club(0), day(0)) as { cash: number }).cash >= DAILY_MIN_CASH, 'no income: still at least $20');
// Save field.
{
  const g = claimDailyReward(club(100), day(2))!.game;
  const back = parseSave(JSON.stringify(g));
  ok(JSON.stringify(back.daily) === JSON.stringify(g.daily) && back.daily!.streak === 1, 'Game.daily survives save/load');
  ok(parseSave(JSON.stringify(club(100))).daily === undefined, 'never claimed: no field');
  for (const bad of [{ lastDay: -1, streak: 1 }, { lastDay: 5, streak: 0 }, { lastDay: 5, streak: 8 }, { lastDay: 1.5, streak: 1 }, [], null, 'x']) {
    const raw = JSON.parse(JSON.stringify(g)); raw.daily = bad;
    ok((() => { try { parseSave(JSON.stringify(raw)); return false; } catch { return true; } })(), `corrupt daily ${JSON.stringify(bad)}: refused`);
  }
}
// Wiring: only with the flag, card only while available, claim saves at once.
const ctx = src('context/GameContext.tsx'), card = src('components/DailyRewardCard.tsx'), club2 = src('components/club/ClubScreenV2.tsx');
ok(/if \(settling\.current \|\| !dailyRewardOn\(\)\) return false;/.test(ctx) && /const saved = await saveImmediately\(\);\s*if \(saved\) notify\(`Daily reward/.test(ctx), 'claim: flag checked, saved immediately');
ok(/useFeatureFlag\('daily\.reward'\)/.test(card) && /if \(!status\.available\) return null;/.test(card), 'card: flag + only while available');
ok(/\{onboarded && <DailyRewardCard \/>\}/.test(club2), 'card on the Club screen after onboarding');
ok(!/Purchases|showAd|RewardedAd/.test(card), 'no ad or purchase needed');

console.log(`daily-reward checks passed (${n} assertions)`);
