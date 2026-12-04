// Baseline capture only: offline stand-in for components/shopApi.ts as seen from
// components/CashShop.tsx. No network. Placeholder answers so the iOS sandbox shop can render.
const { calculateCashShopReward } = require('@workspace/api-zod');

const session = { appUserId: 'baseline-capture', token: 'baseline', expiresAt: Date.now() + 864e5 };
exports.getVerifiedShopSession = async () => session;
exports.getShopPurchaseStatus = async () => ({ schemaReady: true, webhookConfigured: true, appleProductionPurchasesEnabled: false, sandboxTestEconomy: true });
exports.getPendingCashShopAttempts = async () => ({ quotes: [], cashPurchasesReady: true });
exports.syncVerifiedCredits = async () => [];
exports.syncShopAdjustments = async () => {};
exports.createCashShopQuote = async (_session, productId, rate) => ({
  quoteId: 'baseline-quote',
  productId,
  cashAmount: (calculateCashShopReward(productId, rate) || {}).cashAmount || 1000,
  attemptedAt: null,
});
exports.cancelCashShopQuote = async () => {};
exports.resetCashShopQuoteAttempt = async () => {};
exports.verifyCashShopQuote = async () => { throw new Error('Baseline capture: purchases are never executed.'); };
