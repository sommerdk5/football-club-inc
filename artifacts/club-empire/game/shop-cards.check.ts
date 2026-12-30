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
import { BEST_VALUE_NOTE, PACK_CARD, PACK_VISUALS, packCardWidths, textWidth } from '../components/shopCardsModel';
import { FLAG_REGISTRY } from './contracts/flagRegistry';
import { isFeatureEnabled } from './contracts/featureFlags';
import { allStrings, bundleCashShop, findAll, hashTree, runScenario, textOf, type ScenarioSetup, type Session, type Step, type StoreProduct, type TreeNode } from '../../../tests/shop/cashShopHarness';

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

// USD ladder: HYPOTHETICAL test prices (not the app's price tiers); it exercises a ladder where one pack leads.
const USD: Record<string, StoreProduct> = {
  small_investment: { identifier: '', priceString: '$0.99', currencyCode: 'USD', price: 0.99 },
  club_investment: { identifier: '', priceString: '$1.99', currencyCode: 'USD', price: 1.99 },
  major_investment: { identifier: '', priceString: '$4.99', currencyCode: 'USD', price: 4.99 },
  elite_investment: { identifier: '', priceString: '$9.99', currencyCode: 'USD', price: 9.99 },
  empire_investment: { identifier: '', priceString: '$19.99', currencyCode: 'USD', price: 19.99 },
  ad_free: { identifier: '', priceString: '$6.99', currencyCode: 'USD', price: 6.99 },
};
// DKK: hypothetical locale-format case ("1.149,00 kr." has a thousands separator).
const DKK: Record<string, StoreProduct> = {
  small_investment: { identifier: '', priceString: '7,00 kr.', currencyCode: 'DKK', price: 7 },
  club_investment: { identifier: '', priceString: '15,00 kr.', currencyCode: 'DKK', price: 15 },
  major_investment: { identifier: '', priceString: '35,00 kr.', currencyCode: 'DKK', price: 35 },
  elite_investment: { identifier: '', priceString: '75,00 kr.', currencyCode: 'DKK', price: 75 },
  empire_investment: { identifier: '', priceString: '1.149,00 kr.', currencyCode: 'DKK', price: 1149 },
  ad_free: { identifier: '', priceString: '49,00 kr.', currencyCode: 'DKK', price: 49 },
};
// The real Danish price ladder (review R4): 9/19/39/79/179 kr.
const dkkReal = (n: number): StoreProduct => ({ identifier: '', priceString: `${n},00 kr.`, currencyCode: 'DKK', price: n });
const DKK_REAL: Record<string, StoreProduct> = {
  small_investment: dkkReal(9), club_investment: dkkReal(19), major_investment: dkkReal(39),
  elite_investment: dkkReal(79), empire_investment: dkkReal(179), ad_free: dkkReal(49),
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
// Real DKK ladder: Elite and Empire give the same cash per krone (8.456 vs 8.453 at the floor rate): no badge.
for (const r of [rate, 37.3, 1234.5, 98765])
  ok(bestValuePackId(candidates(DKK_REAL, id => calculateCashShopReward(id, r)?.cashAmount)) === null, `real DKK ladder 9/19/39/79/179 at rate ${r}: no badge (Elite and Empire tie)`);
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
  dkkReal: { products: DKK_REAL, steps: buy('club_investment') },
  appleLive: { behave: { getAppleStoreEnvironment: () => 'production',
    getShopPurchaseStatus: () => ({ schemaReady: true, webhookConfigured: true, appleProductionPurchasesEnabled: true, sandboxTestEconomy: true }) }, steps: buy('major_investment') },
  appleLiveRestore: { behave: { getAppleStoreEnvironment: () => 'production',
    getShopPurchaseStatus: () => ({ schemaReady: true, webhookConfigured: true, appleProductionPurchasesEnabled: true, sandboxTestEconomy: true }) },
    steps: [s => s.press({ testID: 'restore-purchases' }), s => s.checkpoint('after')] },
  appleReadOnly: { behave: { getAppleStoreEnvironment: () => 'production',
    getShopPurchaseStatus: () => ({ schemaReady: true, webhookConfigured: true, appleProductionPurchasesEnabled: false, productionPurchasesBlockedReason: 'not_activated', sandboxTestEconomy: true }) },
    steps: [s => s.press({ testID: 'buy-cash-small_investment' }), s => s.press({ testID: 'review-ad-removal' }), s => s.press({ testID: 'restore-purchases' }), s => s.checkpoint('after')] },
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
// The one approved copy change must render; normalize only that leaf for the frozen RC oracle.
const oldAdCopy = 'Removes the ads shown after every second senior match. Sponsor messages are then collected without watching an ad. No club cash, facilities or sporting progress are included.';
const newAdCopy = 'Removes the ads shown at natural breaks after every second club matchday. Sponsor messages are then collected without watching an ad. No club cash, facilities or sporting progress are included.';
const normalizeAdCopy = (tree: TreeNode[]): TreeNode[] => tree.map(n =>
  typeof n === 'string' ? (n === newAdCopy ? oldAdCopy : n) : { ...n, children: normalizeAdCopy(n.children) });
ok(allStrings(off['allOff/purchase'].sessions!.trees.init).includes(newAdCopy), 'flag OFF shows updated ad timing');
ok(allStrings(on['allOff/purchase'].sessions!.trees.init).includes(newAdCopy), 'flag ON shows updated ad timing');
ok(Object.keys(fixture.scenarios).length === Object.keys(off).length, 'fixture covers every scenario');
for (const key of Object.keys(off)) {
  const rc = fixture.scenarios[key];
  ok(rc && same(off[key].log, rc.log), `${key}: flag OFF makes exactly the RC calls`);
  const normalizedCheckpoints = Object.fromEntries(Object.entries(off[key].sessions!.trees).map(([name, tree]) => [name, hashTree(normalizeAdCopy(tree))]));
  ok(rc && same(normalizedCheckpoints, rc.checkpoints), `${key}: flag OFF renders exactly the RC tree (${JSON.stringify(off[key].checkpoints)})`);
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
// Terms: reachable (one toggle), collapsed by default, nothing removed: in EVERY scenario and flag set
// (review R3), every RC text of the final screen is on the ON screen with the terms open, and the
// sponsor message is there with the same props.
for (const key of Object.keys(on)) {
  const s = on[key].sessions!;
  const toggles = findAll(s.tree, h => h.props.testID === 'shop-terms-toggle');
  const before = allStrings(s.tree);
  if (toggles.length) {
    ok(findAll(s.tree, h => h.props.testID === 'shop-terms').length === 0, `${key}: terms collapsed by default`);
    await s.press({ testID: 'shop-terms-toggle' });
  }
  const after = allStrings(s.tree).join('\n');
  const afterLower = after.toLowerCase(); // Card kickers (OFF) are shown upper-case in the ON headers
  const offTree = off[key].sessions!.tree;
  const missing = allStrings(offTree).filter(t => t.trim().length > 8 && !afterLower.includes(t.toLowerCase()));
  ok(missing.length === 0, `${key}: every RC shop text is reachable with the terms open (${missing.join(' | ')})`);
  const sponsor = (t: typeof offTree) => JSON.stringify(findAll(t, h => h.type === 'SponsorMessage').map(h => h.props));
  ok(sponsor(offTree) !== '[]' && sponsor(s.tree) === sponsor(offTree), `${key}: the sponsor message is shown, with the same props (${sponsor(s.tree)})`);
  if (findAll(s.tree, h => h.props.testID === 'best-value-badge').length)
    ok(after.includes(BEST_VALUE_NOTE) && !before.join('\n').includes(BEST_VALUE_NOTE), `${key}: the best-value rule is explained in the terms`);
}
{
  const ro = allStrings(on['tfbShop/appleReadOnly'].sessions!.trees.init).join('\n');
  ok(ro.includes('Live purchases are paused. Existing App Store purchases can still be restored.') && ro.includes('Live Apple purchases are paused; no purchase can be started from this build.'),
    'App Store read-only: the paused texts are visible without opening the terms');
  ok(allStrings(on['allOff/webhookPaused'].sessions!.trees.init).some(t => /Cash packs are available only in|locked quote service/.test(t)), 'paused cash packs: the reason is visible without opening the terms');
  ok(calls('allOff/appleLive').includes('Purchases.purchasePackage') && same(argsOf('allOff/appleLive', 'getVerifiedShopSession'), [['production']]), 'App Store live: purchase runs on the production wallet');
  ok(!calls('allOff/appleReadOnly').includes('createCashShopQuote') && !calls('allOff/appleReadOnly').includes('Purchases.purchasePackage') && calls('allOff/appleReadOnly').includes('Purchases.restorePurchases'),
    'App Store read-only: nothing can be bought, restore works');
  ok(textOf(on['tfbShop/appleLive'].sessions!.trees.review).includes('App Store price: $4.99') && textOf(on['tfbShop/appleLive'].sessions!.trees.review).includes('This Apple App Store purchase uses live billing.'), 'App Store live: confirm sheet shows the live price and billing text');
  ok(findAll(on['tfbShop/dkkReal'].sessions!.trees.init, h => h.props.testID === 'best-value-badge').length === 0, 'real DKK ladder rendered: no badge');
  // No fake discount or urgency in anything rendered (all scenarios, ON).
  const rendered = Object.values(on).flatMap(v => Object.values(v.sessions!.trees).flatMap(t => allStrings(t)));
  ok(rendered.length > 100 && rendered.every(t => !FAKE.test(t)), 'no discount / urgency wording in any rendered shop');
}

// --- R2: one VoiceOver label per card with name, contents and price; "BEST VALUE" read once. --------
for (const [key, prices] of [['tfbShop/purchase', USD], ['tfbShop/dkkReal', DKK_REAL], ['tfbShop/pricesMissing', { small_investment: USD.small_investment }]] as const) {
  const init = on[key].sessions!.trees.init;
  for (const p of CASH_SHOP_PACKS) {
    const info = findAll(init, h => h.props.testID === `cash-pack-${p.key}-info`)[0];
    const label = String(info?.props.accessibilityLabel ?? '');
    const price = (prices as Record<string, StoreProduct | undefined>)[p.key]?.priceString;
    const income = textOf(findAll(init, h => h.props.testID === `cash-pack-${p.key}-income`)[0]?.children ?? []);
    ok(info?.props.accessible === true && label.startsWith(p.name) && label.includes(price ? `Price ${price}.` : 'Price unavailable.') && (label.includes(income) || label.includes('About ')),
      `${key}: ${p.key} label has name, contents and price (${label})`);
    ok((label.match(/best value/gi) ?? []).length <= 1, `${key}: ${p.key} says "best value" at most once`);
    const priceText = findAll(init, h => h.props.testID === `cash-pack-${p.key}-price`)[0];
    ok(priceText?.props.accessibilityElementsHidden === true && priceText.props.importantForAccessibility === 'no', `${key}: ${p.key} price is not read twice`);
  }
  for (const b of findAll(init, h => h.props.testID === 'best-value-badge'))
    ok(b.props.accessibilityElementsHidden === true && b.props.importantForAccessibility === 'no-hide-descendants', `${key}: the BEST VALUE badge text is hidden from VoiceOver (the card label says it)`);
}

// --- R1: layout at 320/375/390 pt × Dynamic Type 1.0/1.3 (geometry from components/shopCardsModel). --
{
  const init = on['tfbShop/purchase'].sessions!.trees.init;
  // Structure: name/contents row and price/button row are separate; the buy row wraps; names never truncate.
  for (const p of CASH_SHOP_PACKS) {
    const card = findAll(init, h => h.props.testID === `cash-pack-${p.key}`)[0];
    const info = findAll(card.children, h => h.props.testID === `cash-pack-${p.key}-info`)[0];
    const row = findAll(card.children, h => h.props.testID === `cash-pack-${p.key}-buy-row`)[0];
    ok(info && row && findAll(info.children, h => h.props.testID === `cash-pack-${p.key}-price`).length === 0
      && findAll(row.children, h => h.props.testID === `cash-pack-${p.key}-price`).length === 1 && findAll(row.children, h => h.props.testID === `buy-cash-${p.key}`).length === 1,
      `${p.key}: price and button on their own row under the name`);
    ok((row.props.style as { flexWrap?: string }).flexWrap === 'wrap', `${p.key}: the price/button row wraps when narrow`);
    ok(findAll(info.children, h => h.type === 'Text').every(t => t.props.numberOfLines === undefined), `${p.key}: name and contents never truncate`);
  }
  const cards = readFileSync('components/ShopCards.tsx', 'utf8');
  ok(/PACK_CARD\.padding/.test(cards) && /size=\{PACK_CARD\.icon\}/.test(cards) && /gap: PACK_CARD\.gap/.test(cards), 'ShopCards uses the geometry the layout check measures');
  const names = CASH_SHOP_PACKS.map(p => p.name);
  const contents = Object.values(on).flatMap(v => Object.values(v.sessions!.trees).flatMap(t => CASH_SHOP_PACKS.flatMap(p => findAll(t, h => h.props.testID === `cash-pack-${p.key}-income`).map(h => textOf(h.children)))));
  const prices = [USD, DKK, DKK_REAL].flatMap(l => Object.values(l).map(p => p.priceString)).concat(['Price unavailable']);
  const labels = ['Checking receipt…', 'Quoting…', 'Working…', 'Review', 'Paused'];
  ok(contents.length > 20, `contents lines collected (${contents.length})`);
  for (const w of [320, 375, 390]) for (const sc of [1, 1.3]) {
    const { inner, text } = packCardWidths(w);
    const word = (t: string, size: number, bold: boolean) => Math.max(...t.split(/\s+/).map(x => textWidth(x, size, sc, bold)));
    ok(names.every(t => word(t, 15, true) <= text && textWidth(t, 15, sc, true) <= 2 * text), `${w} pt × ${sc}: every pack name fits in ≤ 2 lines without breaking a word (${text.toFixed(0)} pt)`);
    ok(contents.every(t => word(t, 13, false) <= text && textWidth(t, 13, sc, false) <= 3 * text), `${w} pt × ${sc}: contents fit in ≤ 3 lines without breaking a word`);
    ok(prices.every(t => textWidth(t, 17, sc, true) <= inner), `${w} pt × ${sc}: every price fits on one line (${inner.toFixed(0)} pt)`);
    ok(labels.every(t => textWidth(t, 13, sc, true) + 24 <= inner), `${w} pt × ${sc}: every button label fits on one line`);
    ok(text >= 120, `${w} pt × ${sc}: the name column keeps ≥ 120 pt`);
  }
}

console.log(`shop-cards checks passed (${n} assertions)`);
