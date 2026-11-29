import assert from 'node:assert/strict';
import {
  AD_FREE_APPLE_PRODUCT_ID,
  AD_FREE_TEST_PRODUCT_ID,
  CASH_SHOP_PRODUCT_MAPPINGS,
  cashPurchasesEnabled,
  findCashShopPackage,
  findAdFreePackage,
  REVENUECAT_OFFERING_ID,
} from '../components/revenueCatProducts';

const packages = [
  { identifier: 'ad_free', product: { identifier: AD_FREE_APPLE_PRODUCT_ID } },
  { identifier: 'ad_free', product: { identifier: AD_FREE_TEST_PRODUCT_ID } },
  { identifier: 'small_investment', product: { identifier: 'club_empire_cash_small_v1' } },
  { identifier: 'club_investment', product: { identifier: 'club_empire_cash_club_v1' } },
];

assert.equal(REVENUECAT_OFFERING_ID, 'club_empire_cash');
assert.equal(findAdFreePackage(packages, true), packages[0], 'Apple mode picks the permanent Apple product');
assert.equal(findAdFreePackage(packages, false), packages[1], 'Test Store mode preserves the legacy test product');
assert.equal(cashPurchasesEnabled('test_store'), true, 'Test Store cash packs remain enabled');
assert.equal(cashPurchasesEnabled('apple_sandbox'), false, 'Apple cash packs stay disabled until dynamic rewards are finalized');
assert.equal(cashPurchasesEnabled('disabled'), false, 'unknown store environments do not expose purchases');
assert.equal(cashPurchasesEnabled('apple_live'), true, 'live packages require the separate explicit approval gate');
assert.equal(
  findAdFreePackage([packages[1]], true),
  undefined,
  'Apple mode must not silently fall back to the Test Store product',
);
assert.equal(
  findAdFreePackage([packages[0]], false),
  undefined,
  'Test Store mode must not silently purchase the Apple product',
);

const investmentPackages = Object.entries(CASH_SHOP_PRODUCT_MAPPINGS).map(([key, mapping]) => ({
  key: key as keyof typeof CASH_SHOP_PRODUCT_MAPPINGS,
  apple: { identifier: mapping.packageId, product: { identifier: mapping.appleProductId } },
  test: { identifier: mapping.packageId, product: { identifier: mapping.testStoreProductId } },
}));
for (const item of investmentPackages) {
  assert.equal(
    findCashShopPackage([item.apple], item.key, true),
    item.apple,
    `${item.key} selects its existing Apple product/package`,
  );
  assert.equal(
    findCashShopPackage([item.test], item.key, false),
    item.test,
    `${item.key} keeps the Test Store mapping`,
  );
  assert.equal(CASH_SHOP_PRODUCT_MAPPINGS[item.key].appleProductId, item.apple.product.identifier);
  assert.equal(CASH_SHOP_PRODUCT_MAPPINGS[item.key].testStoreProductId, item.test.product.identifier);
}
assert.deepEqual(
  Object.values(CASH_SHOP_PRODUCT_MAPPINGS).map((item) => item.appleProductId),
  [
    'club_empire_cash_small_v1',
    'club_empire_cash_club_v1',
    'club_empire_cash_major_v1',
    'club_empire_cash_elite_v1',
    'club_empire_cash_empire_v1',
  ],
);

console.log('RevenueCat product mapping checks passed');
