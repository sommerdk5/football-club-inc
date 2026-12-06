// Player-facing shop messages (product review 2.0.0 issue 7 / D4). Pure, no React Native, so
// game/shop-error-text.check.ts tests it headlessly. Display only: it rewrites the TEXT the Shop
// shows; which state the Shop is in, and every purchase path, are unchanged. Behind its own flag
// shop.playerMessages (review R3: independent of shop.minutesOfIncome); OFF returns the RC 1.2.0 text.
// Messages reach the screen from CashShop's own strings and from thrown errors (cause.message),
// which include api-server responses such as the RevenueCat-webhook gate in routes/shop.ts.

/** Developer terms a player must never see in a Shop message. */
export const DEVELOPER_TERMS: readonly string[] = Object.freeze([
  'RevenueCat', 'webhook', 'quote service', 'locked quote', 'locked cash quote', 'locked reward quote',
  // Review R2: the Review button's disabled reasons.
  'locked reward service', 'Test Store',
]);
const NOT_NOW = 'Cash packs are not available right now.';

const GENERIC = 'The shop is temporarily unavailable. Please try again later.';

/** Exact RC messages with developer details -> plain English with the same meaning. */
export const PLAYER_TEXT: Readonly<Record<string, string>> = Object.freeze({
  'Cash purchases are paused until the RevenueCat webhook is secured.': 'Cash purchases are paused for now. Please check back later.',
  'The locked quote service is unavailable; cash purchases stay paused.': 'The shop is temporarily unavailable, so cash purchases are paused.',
  'The cash quote service is not available.': GENERIC,
  'The locked cash quote could not be verified.': 'The cash reward could not be confirmed. Please try again.',
  'A locked reward quote could not be prepared.': 'The cash reward could not be prepared. Please try again.',
  // Disabled-button reasons and the paused-packs line (review R2).
  'The locked reward service is not ready': NOT_NOW,
  'Cash packs are limited to Test Store and Apple sandbox': NOT_NOW,
  'Cash packs are available only in Test Store, Apple sandbox, or separately approved App Store mode.': NOT_NOW,
});

const TERMS_RE = new RegExp(DEVELOPER_TERMS.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'i');

/** The Shop message a player sees. OFF: `text` unchanged (RC). */
export function playerShopText(text: string, on: boolean): string {
  if (!on) return text;
  const known = PLAYER_TEXT[text];
  if (known !== undefined) return known;
  if (/RevenueCat/i.test(text) && /offering/i.test(text)) return 'The shop could not load its products. Please try again later.';
  return TERMS_RE.test(text) ? GENERIC : text;
}
