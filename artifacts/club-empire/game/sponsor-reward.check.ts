// 2.0.2 (flag sponsor.incomeReward, owner decision 30.12.2026): one verified sponsor claim gives 10 minutes
// of income instead of $20. Headless: pure amount, the credit path, and that the server contract
// (TEST_AD_REWARD_CASH from the server) is unchanged.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CASH_SHOP_REFERENCE_RATE_FLOOR, TEST_AD_CREDIT_ID, TEST_AD_REWARD_CASH } from '@workspace/api-zod';
import { cashShopReferenceRate, createGame, type Game } from './engine';
import { applyShopCredit } from './shopCredit';
import { SPONSOR_INCOME_MINUTES, sponsorIncomeRewardOn, sponsorRewardCash } from './sponsorReward';

let n = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); n++; };
assert.ok(!process.env.EXPO_PUBLIC_FCI_FLAGS, 'unset EXPO_PUBLIC_FCI_FLAGS before running checks');
const src = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

const withRate = (rate: number): Game => {
  const g = createGame(3);
  g.activeSeconds = 3600;
  g.cashShopRateHistory = [{ activeSeconds: 3600, netCashPerMinute: rate }];
  return g;
};

ok(SPONSOR_INCOME_MINUTES === 10 && TEST_AD_REWARD_CASH === 20, 'owner decision: 10 min of income; server still reports $20');
ok(!sponsorIncomeRewardOn(), 'flag OFF by default');
// Amount.
ok(sponsorRewardCash(withRate(500), false) === 20 && sponsorRewardCash(null, true) === 20, 'OFF (or no club): $20 as in 2.0.0');
ok(cashShopReferenceRate(withRate(500)) === 500 && sponsorRewardCash(withRate(500), true) === 5000, '$500/min income: $5,000');
ok(sponsorRewardCash(withRate(67.24), true) === 672, '$67.24/min: rounded to $672');
ok(sponsorRewardCash(withRate(0), true) === Math.round(CASH_SHOP_REFERENCE_RATE_FLOOR * 10) && sponsorRewardCash(withRate(-50), true) === Math.round(CASH_SHOP_REFERENCE_RATE_FLOOR * 10) && Math.round(CASH_SHOP_REFERENCE_RATE_FLOOR * 10) >= 20, `no or negative income: floor rate ${CASH_SHOP_REFERENCE_RATE_FLOOR}/min x 10 = $${Math.round(CASH_SHOP_REFERENCE_RATE_FLOOR * 10)}, never below $20`);
ok(sponsorRewardCash(withRate(1e30), true) <= 2_000_000_000, 'capped at the shop maximum');
// Credit path: the server-verified $20 claim becomes 10 min of income only with the flag.
{
  const g = withRate(500); g.cash = 100;
  const off = applyShopCredit(g, 'ad_tx_1', TEST_AD_CREDIT_ID, TEST_AD_REWARD_CASH, 1_000)!;
  ok(off.cash === 120 && off.shopReceiptIds.includes('ad_tx_1') && off.testAdClaimedAt === 1_000, 'OFF: verified claim adds $20 (2.0.0)');
  const on = applyShopCredit(g, 'ad_tx_1', TEST_AD_CREDIT_ID, TEST_AD_REWARD_CASH, 1_000, true)!;
  ok(on.cash === 5_100 && on.testAdClaimedAt === 1_000, 'ON: verified claim adds 10 min of income ($5,000)');
  ok(applyShopCredit(on, 'ad_tx_1', TEST_AD_CREDIT_ID, TEST_AD_REWARD_CASH, 2_000, true) === on, 'ON: a replayed claim is never paid twice');
  ok(applyShopCredit(g, 'ad_tx_2', TEST_AD_CREDIT_ID, 5_000, 1_000, true) === null, 'ON: the server amount must still be exactly $20 (a forged amount is refused)');
  const pack = applyShopCredit(g, 'pack_tx', 'cash_pack_small', 777, 1_000, true);
  ok(pack === null || pack.cash === 877, 'cash packs: amount unchanged by the flag');
}
// Wiring.
const ctx = src('context/GameContext.tsx'), sm = src('components/SponsorMessage.tsx');
ok(/applyShopCredit\(current, transactionId, productId, amount, Date\.now\(\), sponsorIncomeRewardOn\(\)\)/.test(ctx), 'verified credits apply the flag');
ok(/const reward = sponsorRewardCash\(current, sponsorIncomeRewardOn\(\)\);/.test(ctx), 'test-ad claim uses the same amount');
ok(/useFeatureFlag\('sponsor\.incomeReward'\)/.test(sm) && !/TEST_AD_REWARD_CASH/.test(sm) && /min of income/.test(sm), 'Sponsor card shows the real amount ("10 min of income")');
ok(!/TEST_AD_REWARD_CASH\s*=/.test(src('game/sponsorReward.ts')), 'the server contract value is not redefined in the app');

console.log(`sponsor-reward checks passed (${n} assertions)`);
