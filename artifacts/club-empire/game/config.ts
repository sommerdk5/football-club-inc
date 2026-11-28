export const DEPARTMENTS = ['Children', 'Youth', 'Talent', 'Academy', 'Senior'] as const;
export type Department = typeof DEPARTMENTS[number];
export const DEFAULT_CONFIG = {
  fees: [1, 3, 2, 0.5, 0],
  teamSize: [10, 15, 15, 20, 25],
  promotion: [10, 25, 50, 100],
  upgradeBase: [2, 6, 15, 35, 70],
  upgradeGrowth: 1.075,
  prices: { coach: 8, balls: 3, equipment: 3, locker: 10, pitch: 25, clubhouse: 20, recruitment: 60, scout: 40, department: 25, team: 25 },
  costGrowth: 1.45,
  coachWage: 0.25,
  maintenancePerPlayer: 0.04,
  facilityUpkeep: 0.1,
  seniorWage: 0.02,
  transferPerLevel: 0.5,
  recruitSeconds: 45,
  recruitCost: 2,
  offlineHours: 4,
  matchMinutes: 5,
  matchesPerSeason: 12,
  divisions: 20,
  opponentGrowth: 0.05,
  adIntervalMinutes: 10,
  parkingRatio: 0.4,
  rewardMin: 500,
  rewardMax: 1000,
  rewardCooldownMinutes: 60,
};
export type Config = typeof DEFAULT_CONFIG;
