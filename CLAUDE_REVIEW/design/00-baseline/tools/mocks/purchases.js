// Baseline capture only: offline stand-in for react-native-purchases (RevenueCat) as seen from
// components/CashShop.tsx. PRICES ARE PLACEHOLDERS (USD), not the App Store Connect tiers.
const PRICES = {
  club_empire_cash_small_v1: 0.99,
  club_empire_cash_club_v1: 2.99,
  club_empire_cash_major_v1: 4.99,
  club_empire_cash_elite_v1: 9.99,
  club_empire_cash_empire_v1: 19.99,
  'dk.asstudio.footballclubinc.remove_ads': 3.99,
};
const PACKAGE = {
  club_empire_cash_small_v1: 'small_investment',
  club_empire_cash_club_v1: 'club_investment',
  club_empire_cash_major_v1: 'major_investment',
  club_empire_cash_elite_v1: 'elite_investment',
  club_empire_cash_empire_v1: 'empire_investment',
  'dk.asstudio.footballclubinc.remove_ads': 'ad_free',
};
const packages = Object.entries(PRICES).map(([id, price]) => ({
  identifier: PACKAGE[id],
  packageType: 'CUSTOM',
  product: { identifier: id, price, priceString: `$${price.toFixed(2)}`, currencyCode: 'USD', title: id, description: '' },
}));
const Purchases = {
  configure() {},
  async logIn() {},
  async getOfferings() { return { current: { identifier: 'club_empire_cash', availablePackages: packages } }; },
  async getCustomerInfo() { return { entitlements: { active: globalThis.__FCI_MOCK_AD_FREE__ ? { ad_free: {} } : {} } }; },
  async purchasePackage() { throw new Error('Baseline capture: purchases are never executed.'); },
  async restorePurchases() { return { entitlements: { active: {} } }; },
};
module.exports = Purchases;
module.exports.default = Purchases;
