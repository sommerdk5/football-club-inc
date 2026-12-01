export const REVENUECAT_OFFERING_ID = 'club_empire_cash';
export const AD_FREE_PACKAGE_ID = 'ad_free';
export const AD_FREE_APPLE_PRODUCT_ID = 'dk.asstudio.footballclubinc.remove_ads';
export const AD_FREE_TEST_PRODUCT_ID = 'club_empire_remove_ads_v1';
export const AD_FREE_ENTITLEMENT_ID = 'ad_free';

export const CASH_SHOP_PRODUCT_MAPPINGS = {
  small_investment: {
    packageId: 'small_investment',
    appleProductId: 'club_empire_cash_small_v1',
    testStoreProductId: 'club_empire_cash_small_v1',
  },
  club_investment: {
    packageId: 'club_investment',
    appleProductId: 'club_empire_cash_club_v1',
    testStoreProductId: 'club_empire_cash_club_v1',
  },
  major_investment: {
    packageId: 'major_investment',
    appleProductId: 'club_empire_cash_major_v1',
    testStoreProductId: 'club_empire_cash_major_v1',
  },
  elite_investment: {
    packageId: 'elite_investment',
    appleProductId: 'club_empire_cash_elite_v1',
    testStoreProductId: 'club_empire_cash_elite_v1',
  },
  empire_investment: {
    packageId: 'empire_investment',
    appleProductId: 'club_empire_cash_empire_v1',
    testStoreProductId: 'club_empire_cash_empire_v1',
  },
} as const;

export type RevenueCatStoreMode =
  | 'apple_sandbox'
  | 'apple_read_only'
  | 'apple_live'
  | 'test_store'
  | 'disabled';

export type AppleStoreEnvironment = 'sandbox' | 'production' | 'unknown';

export function selectApplePurchaseMode(
  environment: AppleStoreEnvironment,
  sandboxEnabled: boolean,
  productionEnabled: boolean,
): RevenueCatStoreMode {
  if (environment === 'sandbox' && sandboxEnabled) return 'apple_sandbox';
  if (environment === 'production') return productionEnabled ? 'apple_live' : 'apple_read_only';
  return 'disabled';
}

type PackageLike = {
  identifier: string;
  product: { identifier: string };
};

/** Display the exact store-provided amount in any storefront currency. */
export function localizedStorePrice(product: {
  priceString: string;
  currencyCode: string;
  price: number;
} | undefined): string | undefined {
  if (!product || !product.priceString.trim() || !product.currencyCode.trim() ||
      !Number.isFinite(product.price) || product.price <= 0) return undefined;
  return product.priceString;
}

/**
 * The package is stable across stores; its product is store-specific.
 * This keeps the existing Test Store mapping while requiring the Apple
 * non-consumable in TestFlight.
 */
export function findAdFreePackage<T extends PackageLike>(
  packages: readonly T[],
  useAppleStore: boolean,
): T | undefined {
  const expectedProduct = useAppleStore
    ? AD_FREE_APPLE_PRODUCT_ID
    : AD_FREE_TEST_PRODUCT_ID;
  return packages.find(
    (item) =>
      item.identifier === AD_FREE_PACKAGE_ID &&
      item.product.identifier === expectedProduct,
  );
}

export function findCashShopPackage<T extends PackageLike>(
  packages: readonly T[],
  packKey: keyof typeof CASH_SHOP_PRODUCT_MAPPINGS,
  useAppleStore: boolean,
): T | undefined {
  const mapping = CASH_SHOP_PRODUCT_MAPPINGS[packKey];
  const productId = useAppleStore ? mapping.appleProductId : mapping.testStoreProductId;
  return packages.find(
    (item) => item.identifier === mapping.packageId && item.product.identifier === productId,
  );
}

/** apple_live is selected only after the server's production gate approves it. */
export function cashPurchasesEnabled(mode: RevenueCatStoreMode): boolean {
  return mode === 'test_store' || mode === 'apple_sandbox' || mode === 'apple_live';
}
