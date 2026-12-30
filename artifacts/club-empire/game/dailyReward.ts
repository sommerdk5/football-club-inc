// 2.0.2 (owner decision 13/30.12.2026; flag daily.reward): a daily reward for coming back, in a 7-day
// streak. Pure; GameContext commits the claim and saves at once.
//  - one claim per local calendar day;
//  - claiming on the day after the last claim continues the streak (day 7 is followed by day 1);
//    a missed day starts again at day 1;
//  - the reward is DAILY_MINUTES[day - 1] minutes of the club's income (cash-shop reference rate,
//    floored), never less than $20; in-game cash only, no ad, no purchase needed;
//  - a clock moved back before the last claim pays nothing until that day has really passed.
//    A clock moved forward can claim early (cash lives in the local save, as everything else).
// Flag OFF: nothing shown, nothing stored.
import { CASH_SHOP_MAX_REWARD } from '@workspace/api-zod';
import { cashShopReferenceRate, type Game } from './engine';
import { isFeatureEnabled } from './contracts/featureFlags';

export const DAILY_MINUTES = Object.freeze([5, 10, 15, 20, 30, 45, 60]);
export const DAILY_STREAK_DAYS = DAILY_MINUTES.length;
export const DAILY_MIN_CASH = 20;

export type DailyRewardState = { lastDay: number; streak: number };

export function dailyRewardOn(): boolean {
  try { return isFeatureEnabled('daily.reward') === true; } catch { return false; }
}

/** Local calendar day number (days since 1970-01-01 in the device's time zone). */
export function localDay(now: number): number {
  const d = new Date(now);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}

export type DailyStatus =
  | { available: true; day: number; minutes: number; cash: number }
  | { available: false; reason: 'claimed' | 'clock'; nextDay: number };

export function dailyRewardCash(g: Game, minutes: number): number {
  const amount = Math.round(minutes * cashShopReferenceRate(g));
  return Number.isSafeInteger(amount) ? Math.min(CASH_SHOP_MAX_REWARD, Math.max(DAILY_MIN_CASH, amount)) : DAILY_MIN_CASH;
}

export function dailyStatus(g: Game, now: number): DailyStatus {
  const today = localDay(now);
  const s = g.daily;
  if (s && today === s.lastDay) return { available: false, reason: 'claimed', nextDay: (s.streak % DAILY_STREAK_DAYS) + 1 };
  if (s && today < s.lastDay) return { available: false, reason: 'clock', nextDay: 1 };
  const day = s && today === s.lastDay + 1 ? (s.streak % DAILY_STREAK_DAYS) + 1 : 1;
  const minutes = DAILY_MINUTES[day - 1];
  return { available: true, day, minutes, cash: dailyRewardCash(g, minutes) };
}

/** The game after today's claim, or null when nothing can be claimed now. */
export function claimDailyReward(g: Game, now: number): { game: Game; day: number; cash: number } | null {
  const st = dailyStatus(g, now);
  if (!st.available || !Number.isFinite(g.cash + st.cash)) return null;
  return { game: { ...g, cash: g.cash + st.cash, daily: { lastDay: localDay(now), streak: st.day } }, day: st.day, cash: st.cash };
}
