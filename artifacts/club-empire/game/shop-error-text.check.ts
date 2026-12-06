// Review 2.0.0 D4: no developer terms ("RevenueCat", "webhook", "locked quote service", ...) in Shop
// messages a player can see (components/shopErrorText.ts, flag shop.playerMessages). Scans every
// string that can reach the Shop's message lines: CashShop's own literals, errors thrown in
// shopApi.ts (shown via cause.message) and the api-server's JSON `error` texts (shown the same way).
// Flag OFF: the RC text unchanged. Display only: no purchase path is touched (source checks).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

let n = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); n++; };
assert.ok(!process.env.EXPO_PUBLIC_FCI_FLAGS, 'unset EXPO_PUBLIC_FCI_FLAGS before running checks');
const src = (p: string) => readFileSync(p, 'utf8');

const T = await import('../components/shopErrorText');
const { isFeatureEnabled } = await import('./contracts/featureFlags');
ok(!isFeatureEnabled('shop.playerMessages'), 'shop.playerMessages OFF by default');
{
  const { FLAG_REGISTRY } = await import('./contracts/flagRegistry');
  const d = FLAG_REGISTRY['shop.playerMessages'];
  ok(d.owner === 'WP17' && d.serverMayDisable && d.enableInTF === 'TF2' && d.requiresFlags.length === 0 && d.requiresTuning.length === 0, 'shop.playerMessages: WP17, server may disable, TF2, independent');
}

const forbidden = (s: string) => T.DEVELOPER_TERMS.filter(t => s.toLowerCase().includes(t.toLowerCase()));
ok(T.DEVELOPER_TERMS.includes('RevenueCat') && T.DEVELOPER_TERMS.includes('webhook') && T.DEVELOPER_TERMS.includes('locked quote'), 'the review\'s terms are on the list');

// String literals ('...', "...", `...` with ${} replaced) outside comments.
const literals = (code: string): string[] => {
  const noComments = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
  return [...noComments.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)]
    .map(m => (m[1] ?? m[2] ?? m[3] ?? '').replace(/\$\{[^}]*\}/g, 'X'));
};
const shop = src('components/CashShop.tsx'), api = src('components/shopApi.ts'), server = src('../api-server/src/routes/shop.ts');

// 1. Every message with a developer term that can reach the screen is rewritten when ON.
const shopMsgs = literals(shop).filter(s => / /.test(s) && forbidden(s).length);
const apiMsgs = [...api.matchAll(/throw new Error\('([^']+)'\)/g)].map(m => m[1]);
const serverMsgs = [...server.matchAll(/error: '([^']+)'/g)].map(m => m[1]);
// Reachable only in the Test Store mode (__DEV__ with a test key), never in an App Store / TestFlight build.
const TEST_STORE_ONLY = [
  'Test Store prices come directly from RevenueCat. Final iOS prices will use Apple’s localized store listing.',
  'Test Store purchases are simulated and never charge real money.',
  'Simulated Test Store transaction. It will not charge real money.',
];
const seen: string[] = [];
for (const m of [...shopMsgs, ...apiMsgs, ...serverMsgs]) {
  if (TEST_STORE_ONLY.includes(m) || !forbidden(m).length) continue;
  const out = T.playerShopText(m, true);
  seen.push(m);
  ok(!forbidden(out).length && out.length > 10 && /^[A-Z].*\.$/.test(out), `ON: "${m}" -> "${out}"`);
  ok(T.playerShopText(m, false) === m, `OFF: "${m}" unchanged`);
}
ok(seen.includes('Cash purchases are paused until the RevenueCat webhook is secured.') && seen.includes('The locked quote service is unavailable; cash purchases stay paused.')
  && seen.some(s => s.startsWith('RevenueCat returned')), `the review's strings and the offering error are covered (${seen.length} messages)`);
// Review R2: the Review button's disabled reasons are rewritten too.
ok(seen.includes('The locked reward service is not ready') && seen.includes('Cash packs are limited to Test Store and Apple sandbox')
  && T.playerShopText('The locked reward service is not ready', true) === 'Cash packs are not available right now.'
  && T.playerShopText('Cash packs are limited to Test Store and Apple sandbox', true) === 'Cash packs are not available right now.', 'R2: button reasons in player wording');
ok(/reason=\{shown\(\n\s+!cashQuoteApiReady\n\s+\? 'The locked reward service is not ready'/.test(shop) && /: 'This pack is not available in the store',\n\s+\)\}/.test(shop), 'R2: the Review button reason goes through shown()');
ok(serverMsgs.length > 20 && serverMsgs.includes('Cash purchases are paused until the RevenueCat webhook is secured.'), `server error texts scanned (${serverMsgs.length})`);
for (const [from, to] of Object.entries(T.PLAYER_TEXT)) ok(!forbidden(to).length && forbidden(from).length > 0, `mapping "${from}" is needed and clean`);
ok(T.playerShopText('Purchases could not be restored.', true) === 'Purchases could not be restored.', 'plain messages pass through');

// 2. Wiring: every message line goes through playerShopText; nothing else changes.
ok(/const shown = \(text: string\) => playerShopText\(text, playerMessages\);/.test(shop) && /const playerMessages = useFeatureFlag\('shop\.playerMessages'\);/.test(shop)
  && !/playerShopText\([^)]*minutesOn/.test(shop), 'shown() = playerShopText with its own flag (not shop.minutesOfIncome)');
ok((shop.match(/<Muted>\{shown\(error\)\}<\/Muted>/g) ?? []).length === 3 && !/<Muted>\{error\}<\/Muted>/.test(shop), 'all three error lines use shown()');
ok(/\{shown\(storeMode === 'apple_read_only'\n/.test(shop) && /: 'The locked quote service is unavailable; cash purchases stay paused\.'\)\}/.test(shop), 'paused-packs line uses shown()');
ok((shop.match(/setError\(/g) ?? []).length >= 10 && !/setError\(shown|setError\(playerShopText/.test(shop), 'setError still stores the original message (state and logic unchanged)');
ok((shop.match(/shown\(/g) ?? []).length === 5 && (shop.match(/playerShopText\(/g) ?? []).length === 1, 'shown() is used only for display');

console.log(`shop-error-text checks passed (${n} assertions)`);
