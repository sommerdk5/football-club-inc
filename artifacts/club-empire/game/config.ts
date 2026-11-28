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
    coach: 8, balls: 3, equipment: 3, locker: 10, pitch: 25, clubhouse: 20, recruitment: 60, scout: 40, department: 25, team: 25,
    stadium: 150, stand: 30, vip: 150, toilets: 15, food: 20, shop: 60, parking: 12, staff: 18, marketing: 70, campaign: 12,
  },
  costGrowth: 1.45,
  coachWage: 0.25,
  maintenancePerPlayer: 0.04,
  facilityUpkeep: 0.1,
  seniorWage: 0.02,
  transferPerLevel: 0.5,
  recruitSeconds: 45,
  recruitCost: 2,
  offlineHours: 4,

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
  moneyGrowth: 1.4,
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
  foodSpend: 0.6,
  shopSpend: 2,
  shopShare: 0.15,
  stockCostShare: 0.55,
  cleaningPerSpectator: 0.05,
  staffWage: 0.3,
  sponsorPerMarketing: 0.5,
  marketingFans: 2,
  campaignBoost: 0.4,
  youthGate: 0.3,

  // Rewards (ads and IAP are not live yet)
  adIntervalMinutes: 10,
  rewardMin: 500,
  rewardMax: 1000,
  rewardCooldownMinutes: 60,
  rewardNetMinutes: 10,
};
export type Config = typeof DEFAULT_CONFIG;
