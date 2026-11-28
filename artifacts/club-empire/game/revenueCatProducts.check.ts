import assert from 'node:assert/strict';
import {
  AD_FREE_APPLE_PRODUCT_ID,
  AD_FREE_TEST_PRODUCT_ID,
  cashPurchasesEnabled,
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
assert.equal(cashPurchasesEnabled(false), true, 'Test Store cash packs remain enabled');
assert.equal(cashPurchasesEnabled(true), false, 'Apple sandbox cash packs stay paused until server crediting is verified');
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

console.log('RevenueCat product mapping checks passed');
