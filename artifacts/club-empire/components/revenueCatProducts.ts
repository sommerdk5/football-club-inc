export const REVENUECAT_OFFERING_ID = 'club_empire_cash';
export const AD_FREE_PACKAGE_ID = 'ad_free';
export const AD_FREE_APPLE_PRODUCT_ID = 'dk.asstudio.footballclubinc.remove_ads';
export const AD_FREE_TEST_PRODUCT_ID = 'club_empire_remove_ads_v1';
export const AD_FREE_ENTITLEMENT_ID = 'ad_free';

type PackageLike = {
  identifier: string;
  product: { identifier: string };
};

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

/** Apple sandbox consumables cannot be credited until the server webhook supports them. */
export function cashPurchasesEnabled(useAppleStore: boolean): boolean {
  return !useAppleStore;
}
