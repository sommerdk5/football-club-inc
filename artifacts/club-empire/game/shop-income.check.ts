import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CASH_SHOP_PACKS, CASH_SHOP_REFERENCE_RATE_FLOOR, calculateCashShopReward } from '@workspace/api-zod';
import { advance, cashShopReferenceRate, createGame, type Game } from './engine';
import { applyShopCredit } from './shopCredit';
import { isFeatureEnabled } from './contracts';
import { getTuning } from './contracts/tuning';
import { minutesWording, moneySig4, packIncomeEstimate, packIncomeEstimates } from './shop/incomeEstimate';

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

// 5. plan/17 A3 (flag shop.passiveIncomeText, needs shop.minutesOfIncome): "≈ N min of passive income",
//    floored "≈ N min at min. passive rate" (review R6). Wording only; OFF strings and every amount unchanged.
{
  assert.equal(isFeatureEnabled('shop.passiveIncomeText'), false, 'shop.passiveIncomeText compiled OFF');
  assert.deepEqual(minutesWording(12, false, false), { text: '≈ 12 min of income', a11y: 'About 12 minutes of income' });
  assert.deepEqual(minutesWording(12, true, false), { text: '≈ 12 min at minimum rate', a11y: 'About 12 minutes of income' });
  assert.deepEqual(minutesWording(12, false, true), { text: '≈ 12 min of passive income', a11y: 'About 12 minutes of passive income' });
  assert.deepEqual(minutesWording(340, true, true), { text: '≈ 340 min at min. passive rate', a11y: 'About 340 minutes of passive income' });
  // Real estimates for the largest pack (longest string): zero recent income is at the floor, a rich club is not.
  const largest = [...CASH_SHOP_PACKS].sort((a, b) => b.rewardMinutes - a.rewardMinutes)[0].identifier;
  const base = createGame(1_700_000_000_000);
  const poor: Game = { ...base, cashShopRateHistory: [{ activeSeconds: base.activeSeconds, netCashPerMinute: 0 }] };
  const fl = packIncomeEstimate(poor, largest)!;
  assert.ok(fl.floored, 'zero income is at the floor');
  const flOn = packIncomeEstimate(poor, largest, { passive: true })!;
  assert.equal(flOn.minutesText, `≈ ${fl.rewardMinutes} min at min. passive rate`);
  assert.equal(flOn.a11y, `About ${fl.rewardMinutes} minutes of passive income, ${fl.exactText}, at the minimum rate.`);
  assert.equal(fl.minutesText, `≈ ${fl.rewardMinutes} min at minimum rate`, 'OFF floored string unchanged');
  assert.equal(fl.a11y, `About ${fl.rewardMinutes} minutes of income, ${fl.exactText}, at the minimum rate.`, 'OFF a11y unchanged');
  assert.equal(flOn.cashAmount, fl.cashAmount, 'wording never changes the amount');
  const rich: Game = { ...poor, cashShopRateHistory: [{ activeSeconds: poor.activeSeconds, netCashPerMinute: 1e5 }] };
  const r = packIncomeEstimate(rich, largest, { passive: true })!;
  assert.ok(!r.floored);
  assert.equal(r.minutesText, `≈ ${r.rewardMinutes} min of passive income`);
  assert.equal(packIncomeEstimate(rich, largest)!.minutesText, `≈ ${r.rewardMinutes} min of income`, 'OFF string unchanged');
  // 320 pt (iPhone SE 1st gen): the pack line is a Muted text without numberOfLines, so it wraps and is
  // never truncated. Inter 13 pt ≈ 6.9 pt per char in a ≈ 160 pt column = ≈ 23 chars per line: both
  // variants (largest pack, $ amount) fit 2 lines (review R6 shortened the floored one from 3).
  const shop = readFileSync('components/CashShop.tsx', 'utf8');
  assert.ok(/<Muted>\{`\$\{est\.minutesText\} · \$\{est\.amountText\}`\}<\/Muted>/.test(shop), 'pack line is a plain Muted (wraps, no truncation)');
  const muted = readFileSync('components/ui.tsx', 'utf8').match(/export function Muted[\s\S]*?\n\}/)![0];
  assert.ok(!/numberOfLines/.test(muted), 'Muted never truncates');
  assert.ok(/packIncomeEstimate\(game, pack\.identifier, \{ passive: passiveText \}\)/.test(shop) && shop.includes("useFeatureFlag('shop.passiveIncomeText')"), 'CashShop wires the flag');
  const longest = `${minutesWording(340, true, true).text} · ≈ $999.9M`;
  assert.ok(Math.ceil(longest.length / 23) <= 2, `floored pack line fits 2 lines at 320 pt (${longest.length} chars)`);
  assert.ok(Math.ceil(`${minutesWording(340, false, true).text} · ≈ $999.9M`.length / 23) <= 2, 'unfloored line fits 2 lines at 320 pt');
}
console.log('shop-income: shown = quoted = credited (300 states x 5 packs), 4 significant digits, flag off ok, A3 passive wording incl. floor ok');
