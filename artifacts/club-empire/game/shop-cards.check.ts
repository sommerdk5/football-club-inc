// Round 3 F5 (flag shop.cardsV2): professional shop cards. Headless.
//  1. Best-value rule (game/shop/bestValue.ts): cash per SHOWN store price, ties, near ties, missing
//     prices, mixed currencies, locale price formats.
//  2. Purchase regression (tests/shop/cashShopHarness.ts runs the real CashShop with recording mocks):
//     purchase, cancel, interrupted purchase, store error, quote error, pending receipt, restore,
//     existing entitlement, ad removal, init error. Flag ON calls exactly the same boundary
//     functions with the same arguments, in the same order, as flag OFF; and flag OFF is identical
//     (calls AND rendered tree) to the RC CashShop at 86b2565 (fixture game/fixtures/shop-cards-rc.json).
//  3. Store prices pass through untouched (raw Btn, Text children = the store string).
//  4. No fake discount, "% off", timer or urgency wording anywhere in the shop.
// Regenerate the fixture only from the RC file (never from a changed CashShop):
//   git show 86b2565:artifacts/club-empire/components/CashShop.tsx > artifacts/club-empire/components/CashShop.rc.tmp.tsx
//   SHOP_CARDS_WRITE_FIXTURE=components/CashShop.rc.tmp.tsx node scripts/run-checks.mjs --only=shop-cards
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { CASH_SHOP_PACKS, calculateCashShopReward } from '@workspace/api-zod';
import { cashShopReferenceRate, createGame } from './engine';
import { BEST_VALUE_MIN_LEAD, bestValuePackId, shownPriceValue, storePriceValues, type ValueCandidate } from './shop/bestValue';
import { BEST_VALUE_NOTE, PACK_VISUALS } from '../components/shopCardsModel';
import { FLAG_REGISTRY } from './contracts/flagRegistry';
import { isFeatureEnabled } from './contracts/featureFlags';
import { allStrings, bundleCashShop, findAll, runScenario, textOf, type ScenarioSetup, type Session, type Step, type StoreProduct } from '../../../tests/shop/cashShopHarness';

let n = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); n++; };
assert.ok(!process.env.EXPO_PUBLIC_FCI_FLAGS, 'unset EXPO_PUBLIC_FCI_FLAGS before running checks');
ok(!isFeatureEnabled('shop.cardsV2'), 'shop.cardsV2 OFF by default');
{
  const d = FLAG_REGISTRY['shop.cardsV2'];
  ok(d.serverMayDisable && d.requiresFlags.length === 0 && d.requiresTuning.length === 0, 'shop.cardsV2: server may disable, independent, no tuning');
}

// --- 1. Best value ---------------------------------------------------------------------------------
const eq = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-9);
for (const [s, want] of [
  ['$0.99', [0.99]], ['$19.99', [19.99]], ['US$4.99', [4.99]], ['0,99 €', [0.99]], ['19,99 €', [19.99]], ['7,00 kr.', [7]],
  ['kr 149,00', [149]], ['1.299,00 kr', [1299]], ['$1,299.00', [1299]], ['¥160', [160]], ['￥1,600', [1.6, 1600]], ['CHF 1\'299.00', [1299]],
  ['₹1,49,900.00', [149900]], ['Rp 16.000', [16, 16000]], ['1.299', [1.299, 1299]], ['12 999,00 ₽', [12999]], ['R$ 4,90', [4.9]],
  ['', []], ['Free', []], ['0,99 € (2 items)', []], ['$0.00', []], ['1.2.3', []],
] as [string, number[]][]) ok(eq(storePriceValues(s), want), `storePriceValues(${JSON.stringify(s)}) = ${JSON.stringify(want)} (got ${JSON.stringify(storePriceValues(s))})`);
ok(storePriceValues(undefined).length === 0 && storePriceValues(null).length === 0, 'no string, no value');
ok(shownPriceValue({ priceString: '1.299,00 kr', price: 1299 }) === 1299 && shownPriceValue({ priceString: '¥1,600', price: 1600 }) === 1600
  && shownPriceValue({ priceString: '1.299', price: 1.299 }) === 1.299, 'the numeric store price picks the right reading of the shown string');
ok(shownPriceValue({ priceString: '$0.99', price: 1.99 }) === null && shownPriceValue({ priceString: '$0.99', price: NaN }) === null
  && shownPriceValue({ priceString: '$0.99', price: 0 }) === null, 'shown string and numeric price must agree');
ok(shownPriceValue({ priceString: '1.299' }) === null && shownPriceValue({ priceString: '$1.29' }) === 1.29, 'without a numeric price only an unambiguous string counts');

const USD: Record<string, StoreProduct> = {
  small_investment: { identifier: '', priceString: '$0.99', currencyCode: 'USD', price: 0.99 },
  club_investment: { identifier: '', priceString: '$1.99', currencyCode: 'USD', price: 1.99 },
  major_investment: { identifier: '', priceString: '$4.99', currencyCode: 'USD', price: 4.99 },
  elite_investment: { identifier: '', priceString: '$9.99', currencyCode: 'USD', price: 9.99 },
  empire_investment: { identifier: '', priceString: '$19.99', currencyCode: 'USD', price: 19.99 },
  ad_free: { identifier: '', priceString: '$6.99', currencyCode: 'USD', price: 6.99 },
};
const DKK: Record<string, StoreProduct> = {
  small_investment: { identifier: '', priceString: '7,00 kr.', currencyCode: 'DKK', price: 7 },
  club_investment: { identifier: '', priceString: '15,00 kr.', currencyCode: 'DKK', price: 15 },
  major_investment: { identifier: '', priceString: '35,00 kr.', currencyCode: 'DKK', price: 35 },
  elite_investment: { identifier: '', priceString: '75,00 kr.', currencyCode: 'DKK', price: 75 },
  empire_investment: { identifier: '', priceString: '1.149,00 kr.', currencyCode: 'DKK', price: 1149 },
  ad_free: { identifier: '', priceString: '49,00 kr.', currencyCode: 'DKK', price: 49 },
};
const game = createGame(1_700_000_000_000);
const rate = cashShopReferenceRate(game);
const candidates = (prices: Record<string, StoreProduct | undefined>, cash = (id: string) => calculateCashShopReward(id, rate)?.cashAmount): ValueCandidate[] =>
  CASH_SHOP_PACKS.map(p => ({ id: p.identifier, cash: cash(p.identifier), priceString: prices[p.key]?.priceString, price: prices[p.key]?.price, currencyCode: prices[p.key]?.currencyCode }));
const EMPIRE = 'club_empire_cash_empire_v1';
// Today's packs and price tiers: Empire gives the most cash per dollar by > 5 % (≈ 17.0 vs 15.1 min/$).
ok(bestValuePackId(candidates(USD)) === EMPIRE, `USD tiers: Empire is best value (got ${bestValuePackId(candidates(USD))})`);
{
  const r = candidates(USD).map(c => (c.cash as number) / (c.price as number)).sort((a, b) => b - a);
  ok(r[0] / r[1] - 1 > BEST_VALUE_MIN_LEAD, `Empire leads by ${((r[0] / r[1] - 1) * 100).toFixed(1)} %`);
}
// Same ranking from the cash a richer club gets (cash scales with the rate, so the ranking does not move).
ok(bestValuePackId(candidates(USD, id => calculateCashShopReward(id, 5000)?.cashAmount)) === EMPIRE, 'ranking independent of the club income');
// A price list where Empire is expensive: the badge moves to the real leader, or disappears.
ok(bestValuePackId(candidates(DKK)) === 'club_empire_cash_elite_v1' || bestValuePackId(candidates(DKK)) === null, 'DKK: the shown prices decide, not the pack size');
{
  const flat = { ...USD, empire_investment: { ...USD.empire_investment, priceString: '$39.99', price: 39.99 } };
  const best = bestValuePackId(candidates(flat));
  const ratios = candidates(flat).map(c => ({ id: c.id, r: (c.cash as number) / (c.price as number) })).sort((a, b) => b.r - a.r);
  ok(best === (ratios[0].r >= ratios[1].r * (1 + BEST_VALUE_MIN_LEAD) ? ratios[0].id : null), 'badge = the cash-per-price leader only with a clear lead');
}
// Ties and near ties: no badge.
{
  const tie: ValueCandidate[] = [
    { id: 'a', cash: 100, priceString: '$1.00', price: 1, currencyCode: 'USD' },
    { id: 'b', cash: 200, priceString: '$2.00', price: 2, currencyCode: 'USD' },
  ];
  ok(bestValuePackId(tie) === null, 'exact tie: no badge');
  ok(bestValuePackId([tie[0], { ...tie[1], cash: 209 }]) === null, '4.5 % lead: no badge');
  ok(bestValuePackId([tie[0], { ...tie[1], cash: 210 }]) === 'b', '5 % lead: badge');
  ok(bestValuePackId([tie[0], { ...tie[1], cash: 300 }, { id: 'c', cash: 600, priceString: '$4.00', price: 4, currencyCode: 'USD' }]) === null, 'two packs share the top: no badge');
}
// Missing or unusable prices / cash: no badge.
ok(bestValuePackId(candidates({ ...USD, club_investment: undefined })) === null, 'one price missing: no badge');
ok(bestValuePackId(candidates({})) === null, 'no prices (store not loaded): no badge');
ok(bestValuePackId(candidates(USD, () => undefined)) === null, 'no cash (no game): no badge');
ok(bestValuePackId(candidates({ ...USD, small_investment: { ...USD.small_investment, currencyCode: 'EUR' } })) === null, 'mixed currencies: no badge');
ok(bestValuePackId(candidates({ ...USD, small_investment: { ...USD.small_investment, price: 1.49 } })) === null, 'shown string disagrees with the store price: no badge');
ok(bestValuePackId([{ id: 'x', cash: 5, priceString: '$1', price: 1, currencyCode: 'USD' }]) === null, 'one pack: no badge');
ok(bestValuePackId(candidates(DKK.empire_investment ? { ...DKK, empire_investment: { ...DKK.empire_investment, priceString: '1.149', price: 1149 } } : DKK)) === bestValuePackId(candidates(DKK)),
  'a 3-digit group is read through the numeric price');
// Visuals: one icon and size per pack, sizes rise with the pack.
ok(CASH_SHOP_PACKS.every((p, i) => PACK_VISUALS[p.key]?.tier === i + 1 && PACK_VISUALS[p.key].icon), 'every pack has an icon and a 1–5 size');

// --- 4. No fake discounts / urgency (source) --------------------------------------------------------
const FAKE = /%\s*off|\boff\b\s*\d|discount|\bsale\b|\bsave\s+\d|\bdeal\b|limited[- ]time|\bends? in\b|\bexpires?\b|hurry|only today|last chance|countdown|was\s*\$|\bbonus\s+\d+\s*%|\bfree\s+\d|\d+\s*%\s*(more|extra|bonus)/i;
const literals = (code: string): string[] => {
  const noComments = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
  return [...noComments.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)].map(m => m[1] ?? m[2] ?? m[3] ?? '');
};
const SHOP_FILES = ['components/CashShop.tsx', 'components/ShopCards.tsx', 'components/shopCardsModel.ts', 'game/shop/bestValue.ts'];
for (const f of SHOP_FILES) {
  const bad = literals(readFileSync(f, 'utf8')).filter(s => FAKE.test(s));
  ok(bad.length === 0, `${f}: no discount / urgency wording (${bad.join(' | ')})`);
}
const JSX_TEXT = (code: string) => [...code.replace(/\{[^{}]*\}/g, ' ').matchAll(/>([^<>{}]+)</g)].map(m => m[1].trim()).filter(Boolean);
ok(JSX_TEXT(readFileSync('components/ShopCards.tsx', 'utf8')).every(t => !FAKE.test(t)), 'ShopCards JSX text: no discount / urgency wording');
ok(!FAKE.test(BEST_VALUE_NOTE) && /most club cash for its store price/.test(BEST_VALUE_NOTE), 'the best-value note explains the rule, nothing more');
{
  const cards = readFileSync('components/ShopCards.tsx', 'utf8');
  ok(!/sig4Text|moneySig4|formatMoney|money\(/.test(cards), 'ShopCards never reformats an amount (store prices stay raw)');
  ok(!/setTimeout|setInterval|Animated|withTiming/.test(cards), 'ShopCards has no timers or animation');
  ok(!/shopApi|react-native-purchases|Purchases\.|createCashShopQuote|verifyCashShopQuote/.test(cards + readFileSync('game/shop/bestValue.ts', 'utf8')),
    'ShopCards and bestValue never call the store or the server');
}

// --- 2./3. Purchase regression through the real component -------------------------------------------
const TFB_SHOP = { 'shop.minutesOfIncome': true, 'shop.passiveIncomeText': true, 'shop.playerMessages': true };
const FLAGSETS: Record<string, Record<string, boolean>> = { allOff: {}, tfbShop: TFB_SHOP };
const cancelled = Object.assign(new Error('Purchase was cancelled.'), { userCancelled: true });
const buy = (key: string): Step[] => [
  s => s.press({ testID: `buy-cash-${key}` }), s => s.checkpoint('review'),
  s => s.press({ testID: 'confirm-sandbox-purchase' }), s => s.checkpoint('after'),
];
type Scenario = { products?: Record<string, StoreProduct>; behave?: ScenarioSetup['behave']; adFreeAtStart?: boolean; steps: Step[] };
const SCENARIOS: Record<string, Scenario> = {
  purchase: { steps: buy('small_investment') },
  purchaseDkk: { products: DKK, steps: buy('empire_investment') },
  cancelReview: { steps: [s => s.press({ testID: 'buy-cash-major_investment' }), s => s.press({ label: 'Cancel' }), s => s.checkpoint('after')] },
  interrupted: { behave: { 'Purchases.purchasePackage': () => { throw cancelled; } }, steps: buy('club_investment') },
  storeError: { behave: { 'Purchases.purchasePackage': () => { throw new Error('Store connection lost.'); } }, steps: buy('elite_investment') },
  verifyLost: { behave: { verifyCashShopQuote: () => { throw new Error('Network request failed'); } }, steps: buy('elite_investment') },
  quoteError: { behave: { createCashShopQuote: () => { throw new Error('The locked quote service is unavailable'); } },
    steps: [s => s.press({ testID: 'buy-cash-small_investment' }), s => s.checkpoint('after')] },
  pendingReceipt: { behave: { getPendingCashShopAttempts: () => ({ cashPurchasesReady: true, quotes: [{ productId: 'club_empire_cash_club_v1' }] }) },
    steps: [s => s.press({ testID: 'buy-cash-club_investment' }), s => s.press({ label: 'Check secure receipt' }), s => s.checkpoint('after')] },
  webhookPaused: { behave: { getPendingCashShopAttempts: () => ({ cashPurchasesReady: false, quotes: [] }) },
    steps: [s => s.press({ testID: 'buy-cash-small_investment' }), s => s.checkpoint('after')] },
  restore: { steps: [s => s.press({ testID: 'restore-purchases' }), s => s.checkpoint('after')] },
  restoreError: { behave: { 'Purchases.restorePurchases': () => { throw new Error('Purchases could not be restored.'); } },
    steps: [s => s.press({ testID: 'restore-purchases' }), s => s.checkpoint('after')] },
  existingEntitlement: { adFreeAtStart: true, steps: [s => s.press({ testID: 'restore-purchases' }), s => s.checkpoint('after')] },
  adRemoval: { steps: [s => s.press({ testID: 'review-ad-removal' }), s => s.checkpoint('review'), s => s.press({ testID: 'confirm-sandbox-purchase' }), s => s.checkpoint('after')] },
  initError: { behave: { getVerifiedShopSession: () => { throw new Error('The shop is temporarily unavailable.'); } }, steps: [] },
  pricesMissing: { products: { ad_free: USD.ad_free, small_investment: USD.small_investment }, steps: [s => s.press({ testID: 'buy-cash-club_investment' }), s => s.checkpoint('after')] },
};

async function runAll(sourcePath: string, cardsV2: boolean) {
  const bundle = await bundleCashShop(sourcePath);
  const out: Record<string, { log: unknown; checkpoints: Record<string, string>; sessions?: Session }> = {};
  try {
    for (const [fs, flags] of Object.entries(FLAGSETS)) for (const [name, sc] of Object.entries(SCENARIOS)) {
      const s = await runScenario(bundle.url, {
        flags: { ...flags, 'shop.cardsV2': cardsV2 }, game, products: sc.products ?? USD, behave: sc.behave, adFreeAtStart: sc.adFreeAtStart,
      }, sc.steps, `${fs}-${name}-${cardsV2}`);
      out[`${fs}/${name}`] = { log: JSON.parse(JSON.stringify(s.h.log)), checkpoints: s.checkpoints, sessions: s };
    }
  } finally { bundle.dispose(); }
  return out;
}

const FIXTURE = 'game/fixtures/shop-cards-rc.json';
if (process.env.SHOP_CARDS_WRITE_FIXTURE) {
  const rc = await runAll(process.env.SHOP_CARDS_WRITE_FIXTURE, false);
  writeFileSync(FIXTURE, `${JSON.stringify({ source: 'artifacts/club-empire/components/CashShop.tsx @ 86b2565 (RC shop before shop.cardsV2)',
    scenarios: Object.fromEntries(Object.entries(rc).map(([k, v]) => [k, { log: v.log, checkpoints: v.checkpoints }])) }, null, 1)}\n`);
  console.log(`wrote ${FIXTURE}`);
  process.exit(0);
}

const fixture = JSON.parse(readFileSync(FIXTURE, 'utf8')) as { scenarios: Record<string, { log: unknown; checkpoints: Record<string, string> }> };
const off = await runAll('components/CashShop.tsx', false);
const on = await runAll('components/CashShop.tsx', true);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
ok(Object.keys(fixture.scenarios).length === Object.keys(off).length, 'fixture covers every scenario');
for (const key of Object.keys(off)) {
  const rc = fixture.scenarios[key];
  ok(rc && same(off[key].log, rc.log), `${key}: flag OFF makes exactly the RC calls`);
  ok(rc && same(off[key].checkpoints, rc.checkpoints), `${key}: flag OFF renders exactly the RC tree (${JSON.stringify(off[key].checkpoints)})`);
  ok(same(on[key].log, off[key].log), `${key}: flag ON makes exactly the flag-OFF calls (same functions, arguments, order)`);
}
// The paths really ran (guards against a harness that silently does nothing).
const calls = (key: string) => (off[key].log as [string, unknown][]).map(e => e[0]);
const argsOf = (key: string, name: string) => (on[key].log as [string, unknown[]][]).filter(e => e[0] === name).map(e => e[1]);
ok(calls('allOff/purchase').includes('Purchases.purchasePackage') && calls('allOff/purchase').includes('verifyCashShopQuote') && calls('allOff/purchase').includes('createCashShopQuote'), 'purchase path ran');
ok(calls('allOff/interrupted').includes('resetCashShopQuoteAttempt'), 'interrupted purchase resets the quote');
ok(calls('allOff/cancelReview').includes('cancelCashShopQuote') && !calls('allOff/cancelReview').includes('Purchases.purchasePackage'), 'cancel releases the quote, no purchase');
ok(calls('allOff/restore').includes('Purchases.restorePurchases'), 'restore path ran');
ok(!calls('allOff/pendingReceipt').includes('createCashShopQuote') && calls('allOff/pendingReceipt').filter(c => c === 'syncVerifiedCredits').length >= 2, 'pending receipt blocks a new quote and re-syncs');
ok(!calls('allOff/webhookPaused').includes('createCashShopQuote'), 'paused cash packs start nothing');
ok(same(argsOf('allOff/purchaseDkk', 'Purchases.purchasePackage'), [[{ identifier: 'empire_investment', product: 'club_empire_cash_empire_v1', priceString: '1.149,00 kr.' }]]), 'the DKK pack is bought as itself');

// 3. Raw price passthrough (flag ON).
for (const [key, prices] of [['tfbShop/purchase', USD], ['tfbShop/purchaseDkk', DKK]] as const) {
  const s = on[key].sessions!;
  const init = s.trees.init;
  for (const p of CASH_SHOP_PACKS) {
    const priceText = findAll(init, h => h.props.testID === `cash-pack-${p.key}-price`);
    ok(priceText.length === 1 && same(priceText[0].children, [prices[p.key].priceString]), `${key}: ${p.key} shows the store string ${prices[p.key].priceString} untouched`);
    const btn = findAll(init, h => h.type === 'Btn' && h.props.testID === `buy-cash-${p.key}`);
    ok(btn.length === 1 && btn[0].props.raw === true, `${key}: ${p.key} Review button is raw`);
  }
  const review = s.trees.review;
  const confirm = findAll(review, h => h.type === 'Btn' && h.props.testID === 'confirm-sandbox-purchase');
  const packKey = key.endsWith('Dkk') ? 'empire_investment' : 'small_investment';
  ok(confirm.length === 1 && confirm[0].props.raw === true && confirm[0].props.label === `Confirm test purchase · ${prices[packKey].priceString}`, `${key}: confirm button carries the raw store price`);
  ok(textOf(review).includes(`Apple Sandbox price: ${prices[packKey].priceString}`), `${key}: confirm sheet shows the raw store price`);
  const ad = findAll(init, h => h.props.testID === 'ad-removal-price');
  ok(ad.length === 1 && same(ad[0].children, [prices.ad_free.priceString]), `${key}: ad removal price untouched`);
}
// Badge in the rendered shop: exactly one, on the leader, only when the rule gives one.
{
  const init = on['tfbShop/purchase'].sessions!.trees.init;
  const badges = findAll(init, h => h.props.testID === 'best-value-badge');
  const empireCard = findAll(init, h => h.props.testID === 'cash-pack-empire_investment')[0];
  ok(badges.length === 1 && findAll(empireCard.children, h => h.props.testID === 'best-value-badge').length === 1, 'USD: one Best value badge, on Empire');
  ok(findAll(on['tfbShop/pricesMissing'].sessions!.trees.init, h => h.props.testID === 'best-value-badge').length === 0, 'prices missing: no badge');
  ok(findAll(on['tfbShop/initError'].sessions!.trees.init, h => h.props.testID === 'best-value-badge').length === 0, 'store error: no badge');
  ok(findAll(off['tfbShop/purchase'].sessions!.trees.init, h => h.props.testID === 'best-value-badge').length === 0, 'flag OFF: no badge');
  const income = findAll(init, h => h.props.testID === 'cash-pack-small_investment-income');
  ok(income.length === 1 && /^≈ 12 min .+ · ≈ \$\d+$/.test(textOf(income[0].children)), `pack contents keep the "≈ N min …" line (${textOf(income[0]?.children ?? [])})`);
}
// Terms: reachable (one toggle), collapsed by default, nothing removed.
{
  const s = on['tfbShop/restore'].sessions!;
  const before = allStrings(s.tree);
  ok(findAll(s.tree, h => h.props.testID === 'shop-terms-toggle').length === 1 && findAll(s.tree, h => h.props.testID === 'shop-terms').length === 0, 'terms toggle present, collapsed');
  await s.press({ testID: 'shop-terms-toggle' });
  const after = allStrings(s.tree).join('\n');
  const offText = allStrings(off['tfbShop/restore'].sessions!.tree);
  const missing = offText.filter(t => t.length > 25 && !after.includes(t));
  ok(missing.length === 0, `every RC shop text is still reachable with the terms open (${missing.join(' | ')})`);
  ok(after.includes(BEST_VALUE_NOTE) && !before.join('\n').includes(BEST_VALUE_NOTE), 'the best-value rule is explained in the terms');
  // No fake discount or urgency in anything rendered (all scenarios, ON).
  const rendered = Object.values(on).flatMap(v => Object.values(v.sessions!.trees).flatMap(t => allStrings(t)));
  ok(rendered.length > 100 && rendered.every(t => !FAKE.test(t)), 'no discount / urgency wording in any rendered shop');
}

console.log(`shop-cards checks passed (${n} assertions)`);
