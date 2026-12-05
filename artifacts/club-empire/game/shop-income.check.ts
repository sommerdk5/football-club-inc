import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CASH_SHOP_PACKS, CASH_SHOP_REFERENCE_RATE_FLOOR, calculateCashShopReward } from '@workspace/api-zod';
import { advance, cashShopReferenceRate, createGame, type Game } from './engine';
import { applyShopCredit } from './shopCredit';
import { isFeatureEnabled } from './contracts';
import { getTuning } from './contracts/tuning';
import { moneySig4, packIncomeEstimate, packIncomeEstimates } from './shop/incomeEstimate';

// "≈ N min of income" (A-NAV-12, A-CFG-19). The shown amount must be exactly what the purchase
// credits: client rate cashShopReferenceRate(game) -> server calculateCashShopReward -> client
// applyShopCredit. Headless; shop integration (DB) is not part of this check.

const json = (v: unknown) => JSON.stringify(v);
let seed = 99;
const rnd = (n: number) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed % n; };

// 1. The purchase path still has the shape this helper relies on (source scans).
{
  const server = readFileSync('../api-server/src/routes/shop.ts', 'utf8');
  assert.ok(/const reward = calculateCashShopReward\(productId, referenceRate\);/.test(server), 'server credits calculateCashShopReward(productId, referenceRate)');
  assert.ok(/req\.body\?\.referenceRate/.test(server), 'server takes the client reference rate');
  const ui = readFileSync('components/CashShop.tsx', 'utf8');
  assert.ok(/createCashShopQuote\(\s*session,\s*packId,\s*cashShopReferenceRate\(game\),/.test(ui), 'client quotes with cashShopReferenceRate(game)');
}

// The quote lines of api-server routes/shop.ts (productId / referenceRate parsing + reward), run as
// they are: a change there (e.g. a cap on the rate) changes this function and fails the check.
const serverQuote = (() => {
  const src = readFileSync('../api-server/src/routes/shop.ts', 'utf8');
  const start = src.indexOf("  const productId = typeof req.body?.productId === 'string'");
  const end = src.indexOf('  if (!reward) {', start);
  assert.ok(start > 0 && end > start, 'quote lines found');
  const body = src.slice(start, end);
  assert.ok(/const reward = calculateCashShopReward\(productId, referenceRate\);\s*$/.test(body), 'the quote ends in calculateCashShopReward');
  assert.ok(/cashAmount: reward\.cashAmount,/.test(src.slice(end)), 'the stored quote is reward.cashAmount');
  const fn = new Function('req', 'calculateCashShopReward', `${body}\nreturn reward;`) as (req: unknown, f: typeof calculateCashShopReward) => ReturnType<typeof calculateCashShopReward>;
  return (body: Record<string, unknown>) => fn({ body: JSON.parse(JSON.stringify(body)) }, calculateCashShopReward);
})();

// 2. Many states: estimate === quote === credited amount, for every pack.
{
  const states: Game[] = [];
  let g = createGame(1_700_000_000_000);
  for (let i = 0; i < 300; i++) {
    g = advance(g, 1 + rnd(900));
    if (i % 3 === 0) g = { ...g, cashShopRateHistory: g.cashShopRateHistory.map(s => ({ ...s, netCashPerMinute: s.netCashPerMinute * (1 + rnd(5000)) - rnd(50) })) };
    if (i % 7 === 0) g = { ...g, cashShopRateHistory: [] };
    if (i % 11 === 0) g = { ...g, cashShopRateHistory: [{ activeSeconds: g.activeSeconds, netCashPerMinute: 10 ** rnd(9) + rnd(1000) / 7 }] };
    states.push(g);
  }
  let floored = 0, big = 0;
  for (const s of states) {
    const before = json(s);
    const all = packIncomeEstimates(s);
    assert.equal(json(s), before, 'pure');
    for (const pack of CASH_SHOP_PACKS) {
      const e = packIncomeEstimate(s, pack.identifier);
      const quote = calculateCashShopReward(pack.identifier, cashShopReferenceRate(s));
      if (!quote) { assert.equal(e, null); continue; }
      assert.ok(e);
      assert.equal(e.cashAmount, quote.cashAmount, 'shown = quoted');
      assert.equal(e.rewardMinutes, pack.rewardMinutes);
      const credited = applyShopCredit(s, `tx-${pack.key}`, pack.identifier, quote.cashAmount, 0)!;
      assert.equal(credited.cash, s.cash + e.cashAmount, 'shown = credited');
      assert.equal(e.minutesText, e.floored ? `≈ ${pack.rewardMinutes} min at minimum rate` : `≈ ${pack.rewardMinutes} min of income`);
      // Review R2: the server's OWN quote code, executed: what the client sends -> what is credited.
      const server = serverQuote({ productId: pack.identifier, referenceRate: cashShopReferenceRate(s) });
      assert.equal(server?.cashAmount, e.cashAmount, 'shown = server quote (runtime)');
      assert.equal(e.exactText, `$${e.cashAmount.toLocaleString('en-US')}`);
      assert.equal(e.floored, quote.referenceRate === CASH_SHOP_REFERENCE_RATE_FLOOR);
      if (e.floored) floored++;
      if (e.cashAmount >= 1e6) big++;
      assert.ok(all.some(x => json(x) === json(e)));
    }
  }
  assert.ok(floored > 0 && big > 0, `covers the floor (${floored}) and large amounts (${big})`);
  // rewardMinutes is pack data read live (TUNING shop.rewardMinutes is the same list).
  assert.deepEqual(getTuning('shop.rewardMinutes')?.map(r => r.rewardMinutes), CASH_SHOP_PACKS.map(p => p.rewardMinutes));
  assert.equal(packIncomeEstimate(createGame(1), 'unknown_pack'), null);
}

// 3. At most 4 significant digits; the exact value is available separately.
{
  const cases: [number, string][] = [[53, '$53'], [950, '$950'], [4560, '$4560'], [9999, '$9999'], [12345, '$12.35K'], [123456, '$123.5K'],
    [999_950, '$1M'], [1_234_567, '$1.235M'], [123_456_789, '$123.5M'], [2_000_000_000, '$2B'], [1_999_999_999, '$2B'], [4.2e15, '$4.2Qa']];
  for (const [n, s] of cases) assert.equal(moneySig4(n), s, String(n));
  const significant = (text: string) => {
    const d = text.replace(/[^0-9]/g, '');
    let a = 0, b = d.length;
    while (a < b && d[a] === '0') a++;
    while (b > a && d[b - 1] === '0') b--;
    return b - a;
  };
  for (let i = 0; i < 5000; i++) {
    const n = Math.floor(10 ** (rnd(10000) / 1000));
    assert.ok(significant(moneySig4(n)) <= 4, `${n} -> ${moneySig4(n)}`);
  }
}

// 4. Flag off = RC: shop.minutesOfIncome (WP04) is OFF by default; nothing outside the helper and
//    this check imports it, so the Shop renders exactly as in RC until Dev-2 wires the entry.
{
  assert.equal(isFeatureEnabled('shop.minutesOfIncome'), false);
  const walk = (dir: string): string[] => readdirSync(dir).flatMap(f => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(f) ? [p] : [];
  });
  for (const file of [...walk('app'), ...walk('components'), ...walk('context'), ...walk('game')]) {
    if (file.startsWith(join('game', 'shop')) || file === join('game', 'shop-income.check.ts') || file === join('components', 'CashShop.tsx')) continue;
    assert.ok(!/shop\/incomeEstimate/.test(readFileSync(file, 'utf8')), `${file} must not import the helper yet (entry: shop-income-entry.md)`);
  }
}

console.log('shop-income: shown = quoted = credited (300 states x 5 packs), 4 significant digits, flag off ok');
