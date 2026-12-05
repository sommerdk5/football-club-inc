// FROZEN ORACLE - NEVER EDIT THIS FILE.
// Verbatim copy of artifacts/club-empire/game/config.ts from RC 1.2.0 (commit 390eac2, Build A), vendored by tests/rc120/vendor-rc120.mjs.
// Everything below the end marker is byte-identical to the original; game/rc120-oracle.check.ts fails on any edit.
// @rc120-oracle-end-header
export const DEPARTMENTS = ['Children', 'Youth', 'Talent', 'Academy', 'Senior'] as const;
export type Department = typeof DEPARTMENTS[number];

// Every economic and competition number lives here so it can be tuned from
// the developer panel. None of these values are final.
export const DEFAULT_CONFIG = {
  // Club and squad
  fees: [1, 3, 2, 0.5, 0],
  teamSize: [10, 15, 15, 20, 25],
  // Short early development stages; a whole senior XI still needs investment.
  promotion: [3, 6, 10, 15],
  upgradeBase: [2, 4, 7, 10, 18],
  upgradeGrowth: 1.075,
  departmentGrowth: 2.2,
  prices: {
    coach: 8, balls: 3, equipment: 3, locker: 10, pitch: 25, clubhouse: 20, recruitment: 60, social: 45, department: 25, team: 25,
    stadium: 150, stand: 30, vip: 150, toilets: 15, food: 20, shop: 60, parking: 12, staff: 18, marketing: 70, campaign: 12,
  },
  // 1.2 rebalance (owner-approved): was 1.45. Existing saves are migrated, see engine.ts BALANCE_REVISION.
  costGrowth: 1.35,
  // One-time game-dollar investments. Recruitment retains its existing base price.
  officePrices: {
    hr: 35, finance: 1, scouting: 90, maintenance: 45, marketing: 120,
    sponsorship: 150, ticket: 180, commercial: 220, logistics: 140, headquarters: 750,
  },
  officeEffects: {
    coachHire: 0.1, coachWage: 0.05, facilityUpkeep: 0.05, recruitSpeed: 0.2,
    maintenance: 0.1, fans: 0.1, sponsors: 0.1, tickets: 0.05,
    merchandise: 0.1, stockBuy: 0.1, headquarters: 0.05,
  },
  coachWage: 0.25,
  maintenancePerPlayer: 0.04,
  facilityUpkeep: 0.1,
  seniorWage: 0.02,
  /** SoMe center: game cash per minute for each level, scaled by the division money level. */
  socialIncome: 0.25,
  transferPerLevel: 0.5,

  // Senior careers. Seniors join at seniorStartAge and age one year per finished season.
  // Wage = level x seniorWage x (1 + seniorWageRaise)^(seasons as a senior), one charge.
  seniorStartAge: 18,
  seniorWageRaise: 0.05,
  retirementFromAge: 33,
  /** Chance a senior announces retirement at season end, by age from retirementFromAge.
   *  They play one more season, then retire. The last value must be 1 (no one plays past 38). */
  retirementRisk: [0.1, 0.2, 0.35, 0.6, 1],
  recruitSeconds: 45,
  recruitCost: 2,
  offlineHours: 2,

  // League
  matchMinutes: 5,
  matchesPerSeason: 12,
  divisions: 20,
  teamsPerDivision: 7,
  divisionBase: 1.2,
  divisionSteepness: 1.25,
  opponentGrowth: 0.05,
  opponentGrowthCap: 1.6,
  /** New-season opponents are at least this share of your Senior strength, so a strong club still meets real resistance. */
  opponentMatch: 0.6,
  // 1.2 rebalance (owner-approved): was 1.4 (Division 1 = 1.4^19 ≈ 595x Division 20; now 1.3^19 ≈ 146x).
  moneyGrowth: 1.3,
  prizeBase: 40,
  seasonSponsor: 30,
  tvBase: 2,

  // Matchday and stadium
  startingFans: 20,
  fanBase: 500,
  fanAttendance: 0.6,
  ticketPrice: 0.5,
  baseCapacity: 40,
  standCapacity: 60,
  vipSeats: 10,
  vipMultiplier: 8,
  baseService: 50,
  serviceCapacity: 150,
  staffCapacity: 200,
  parkingRatio: 0.4,
  parkingPerLevel: 40,
  cleaningPerSpectator: 0.05,
  staffWage: 0.3,
  sponsorPerMarketing: 0.5,
  marketingFans: 2,
  campaignBoost: 0.4,
  youthGate: 0.3,

  // Matchday stock. Base USD prices at Division 20; like tickets they scale with the division
  // price level. Demand is units per served fan. Nothing sells without stock bought in advance.
  goodsBuy: { water: 0.5, soda: 1, beer: 2, hotdog: 2, burger: 3, scarf: 4, cap: 5, shirt: 10 },
  goodsSell: { water: 2, soda: 3, beer: 5, hotdog: 6, burger: 8, scarf: 12, cap: 15, shirt: 30 },
  goodsDemand: { water: 0.04, soda: 0.035, beer: 0.03, hotdog: 0.0125, burger: 0.008, scarf: 0.006, cap: 0.004, shirt: 0.0025 },
  /** Storage per item for each food-stall or fan-shop level. */
  stockPerLevel: 100,
  /** Satisfaction lost when every wanted sale is missed (scaled by the missed share). */
  stockoutPenalty: 0.15,

  // Rewards (ads and IAP are not live yet)
  adIntervalMinutes: 10,
  rewardMin: 500,
  rewardMax: 1000,
  rewardCooldownMinutes: 60,
  rewardNetMinutes: 10,
};
export type Config = typeof DEFAULT_CONFIG;
