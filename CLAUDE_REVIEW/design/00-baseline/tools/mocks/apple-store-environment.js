// Baseline capture only: stands in for @workspace/apple-store-environment as seen from
// components/CashShop.tsx. Pretends to be a TestFlight (StoreKit sandbox) install while
// globalThis.__FCI_MOCK_IOS_SHOP__ is set.
exports.getAppleStoreEnvironment = async () => (globalThis.__FCI_MOCK_IOS_SHOP__ ? 'sandbox' : 'unknown');
