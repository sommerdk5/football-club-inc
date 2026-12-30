import { Config, DEFAULT_CONFIG } from './config';
import { CASH_SHOP_REFERENCE_RATE_FLOOR } from '@workspace/api-zod';
import { generatePlayerIdentity, identityHash, migratePlayerIdentities, NameSpaceExhaustedError, normalizePlayerName } from './playerIdentity';
import { validNationality } from './playerNames';
import { OFFICES, OFFICE_KEYS, officeBoost, officeDiscount, officePrice, officeReason, ownsOffice, runningCostFactor, type OfficeKey, type OfficeOwnership } from './offices';
// Youth league system (L1). Touch points are marked "League (L1)" below; see game/league/hook.ts.
import { LEAGUE_CONFIG } from './league/config';
import { createLeague, deptPlayers } from './league/core';
import { clkMaintainedOn, lastMatchCreditOn } from './calendarFlags';
import { baseSeniorWage, wageCurveOn, wagePhase } from './wageCurve';
import { childrenPointsPerMinute, coachPrice, coachWage, initialMgr, isStall, isStation, managerOn, MGR, MGR_STALLS, sellerPrice, stallMode, STATION_LABEL, talentMult, talentStars, validMgr, type MgrStall, type MgrStation, type MgrState } from './manager';
import { CLK_SECTION, clkAfterStep, clkCatchUp, type ClkFilled, type ClkV1 } from './save/clk';
import { cloneSharingLeague, leagueStep, leagueSyncSlots } from './league/hook';
import { settleLeagueMilestones } from './league/milestones';
import { migrateLeagueOnLoad } from './league/migrate';
import type { LeagueFields } from './league/types';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export const STADIUM_KEYS = ['north', 'south', 'east', 'west', 'vip', 'toilets', 'food', 'shop', 'parking', 'staff', 'marketing'] as const;
export type StadiumKey = typeof STADIUM_KEYS[number];
export const STANDS = ['north', 'south', 'east', 'west'] as const;

/** Seniors carry an age (from promotion) and an announced-retirement flag; juniors do not age. */
export type Player = { id: number; name: string; nationality?: string; department: number; team: number; level: number; age?: number; retiring?: boolean };
export const GOODS = [
  { key: 'water', name: 'Water', kind: 'food' }, { key: 'soda', name: 'Soda', kind: 'food' }, { key: 'beer', name: 'Lemonade', kind: 'food' },
  { key: 'hotdog', name: 'Hot dogs', kind: 'food' }, { key: 'burger', name: 'Burgers', kind: 'food' },
  { key: 'scarf', name: 'Scarves', kind: 'shop' }, { key: 'cap', name: 'Caps', kind: 'shop' }, { key: 'shirt', name: 'Club shirts', kind: 'shop' },
] as const;
export type GoodKey = typeof GOODS[number]['key'];
export type Stock = Record<GoodKey, number>;
export const emptyStock = (): Stock => ({ water: 0, soda: 0, beer: 0, hotdog: 0, burger: 0, scarf: 0, cap: 0, shirt: 0 });
export type Opponent = { name: string; color: string; strength: number };
export type Row = { name: string; color: string; club: boolean; p: number; w: number; d: number; l: number; gf: number; ga: number; pts: number };
export type YouthResult = { department: number; gf: number; ga: number };
export type MatchReport = {
  id: number; season: number; round: number; division: number; opponent: string; opponentColor: string;
  activeAt?: number;
  gf: number; ga: number; strength: number; opponentStrength: number;
  attendance: number; capacity: number; satisfaction: number;
  tickets: number; food: number; shop: number; tv: number; youthGate: number; stock: number; cleaning: number; net: number;
  fansDelta: number; youth: YouthResult[]; warnings: string[];
  /** Units sold per good (stock-era matches only). Stock cost was paid when bought. */
  sold?: Partial<Stock>; missed?: number;
};
export type SeasonRecord = { season: number; division: number; position: number; promoted: boolean; relegated: boolean; prize: number };
export type League = {
  division: number; season: number; round: number; matchTimer: number; growth: number;
  opponents: Opponent[]; table: Row[]; reports: MatchReport[]; history: SeasonRecord[]; best: number;
  /** Season whose opponent field has been set (by newSeason or the one-time legacy lift).
   *  Absent in saves written before 1.1.1; loading never lifts the same season twice. */
  liftedSeason?: number;
};
export type GameEvent = { id: number; kind: 'match' | 'season' | 'warning' | 'reward'; title: string; text: string; amount?: number };
export type CashShopRateSample = { activeSeconds: number; netCashPerMinute: number };
export type Game = {
  version: 2;
  club: { name: string; shortName: string; primary: string; secondary: string; crest: string };
  cash: number; players: Player[]; teams: number[]; unlocked: boolean[];
  facilities: { coaches: number; balls: number; equipment: number; lockers: number; pitch: number; clubhouse: number; recruitment: number; social: number };
  stadium: Record<StadiumKey, number>;
  stadiumOwned: boolean;
  fans: number; campaign: boolean; sponsorReadyAt: number; problemStreak: number;
  league: League; events: GameEvent[]; eventId: number; rng: number; identitySeed: number;
  claimed: string[]; activeSeconds: number; recruitProgress: number; lastSeen: number; nextId: number; config: Config;
  /** Wall-clock seconds that must pass before offline time is paid again after the clock
   *  was found moved backwards (see reconcile). Bounded by MAX_CLOCK_DEBT_SECONDS. */
  clockDebtSeconds: number;
  shopReceiptIds: string[]; testAdClaimedAt: number; cashShopRateHistory: CashShopRateSample[];
  stock: Stock;
  offices: OfficeOwnership;
  recruitmentPaused: boolean;
  /** activeSeconds of the last free rescue recruit (see rescueRecruitAvailable). Optional:
   *  saves written before 1.2 have no value, which means no rescue has been used yet. */
  rescueRecruitAt?: number;
  /** 2.0.2 (flag economy.wageCurveV2): league season in which the new wage curve was first seen.
   *  Optional: absent = curve never seen (old wage). See game/wageCurve.ts. */
  wageCurveFrom?: number;
  /** 2.0.2 (flag daily.reward): last claimed local day and streak day (1..7). Optional: absent = never
   *  claimed. See game/dailyReward.ts. */
  daily?: { lastDay: number; streak: number };
  /** 3.0 prototype (flag manager.prototype): manager position, Children coach, merchandise sellers and
   *  Children training points. Optional: absent = prototype never seen. See game/manager.ts. */
  mgr?: MgrState;
  /** Balance migrations applied to this save's stored config (see BALANCE_REVISION).
   *  Absent in saves written before 1.2, which means revision 0. */
  balanceRevision?: number;
  /** WP05 / A-SAV-06: club calendar and counter section (game/save/clk.ts). Written by the save
   *  framework; filled and kept up to date by advance() only while a WP05 flag is on. Any shape
   *  may be loaded: only a valid rev 1 value is ever read. */
  clk?: unknown;
} & LeagueFields; // League (L1): optional additive `ls` (league state) and `lsq` (quarantined copies).
export type Action =
  | { type: 'office'; key: OfficeKey }
  | { type: 'recruitment-toggle' }
  | { type: 'recruit' }
  | { type: 'build-stadium' }
  | { type: 'buy'; key: keyof Game['facilities'] }
  | { type: 'stadium'; key: StadiumKey }
  | { type: 'team' | 'unlock'; department: number }
  | { type: 'upgrade'; ids: number[]; amount: 1 | 5 | 10 | 'max' }
  | { type: 'promote'; ids: number[] }
  | { type: 'sell'; id: number }
  | { type: 'downsize'; key: 'coaches' | 'recruitment' | 'staff' | 'marketing' }
  | { type: 'campaign' }
  | { type: 'sponsor' }
  | { type: 'club'; club: Game['club'] }
  | { type: 'config'; config: Config }
  | { type: 'claim'; id: string }
  | { type: 'stock'; key: GoodKey; amount: number }
  | { type: 'refill' }
  // 3.0 prototype (flag manager.prototype): walk the manager, hire/upgrade the Children coach, hire a seller.
  | { type: 'mgr-move'; to: MgrStation }
  | { type: 'mgr-coach' }
  | { type: 'mgr-seller'; key: MgrStall };

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const towns = ['Riverside', 'Oakfield', 'Harbor', 'Kingsbridge', 'Millbrook', 'Ashford', 'Northgate', 'Westbury', 'Stonehill', 'Lakeside', 'Redcliff', 'Brightwater', 'Elmwood', 'Granite', 'Foxley', 'Highfield', 'Marston', 'Crownhill', 'Bayview', 'Thornton', 'Sunvale', 'Copperton', 'Wexley', 'Pinecrest'];
const suffixes = ['United', 'Rovers', 'Athletic', 'Town', 'City', 'Wanderers', 'Albion', 'FC', 'Rangers', 'Celtic'];
const kitColors = ['#D7263D', '#1B998B', '#2E86DE', '#F46036', '#6A4C93', '#E9B44C', '#3D5A80', '#8AC926', '#FF5D8F', '#0B3954', '#C1292E', '#00A6A6'];
// League (L1): `ls` is shared by reference, not deep-cloned every tick (05 §6.3); it is only
// ever replaced, never mutated, so sharing is safe.
const clone = (g: Game): Game => cloneSharingLeague(g);
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

export function rand(g: Game) {
  let t = (g.rng = (g.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function poisson(g: Game, lambda: number) {
  const limit = Math.exp(-lambda);
  let k = 0, p = 1;
  do { k++; p *= rand(g); } while (p > limit && k < 12);
  return k - 1;
}
function addEvent(g: Game, kind: GameEvent['kind'], title: string, text: string, amount?: number) {
  g.events.push({ id: ++g.eventId, kind, title, text, amount });
  if (g.events.length > 30) g.events.splice(0, g.events.length - 30);
}

// ---------------------------------------------------------------------------
// League maths
// ---------------------------------------------------------------------------
export const moneyMult = (g: Game) => Math.pow(g.config.moneyGrowth, Math.max(0, g.config.divisions - g.league.division));
export const divisionStrength = (g: Game, division = g.league.division) =>
  g.config.divisionBase * Math.pow(g.config.divisionSteepness, Math.max(0, g.config.divisions - division)) * g.league.growth;
/** Base strength for a season's opponents: the division ladder, lifted toward a club that has outgrown it. */
export const seasonStrength = (g: Game) => Math.max(divisionStrength(g), clubStrength(g) * g.config.opponentMatch);
/** Older saves can hold opponents generated before the lift; raise a grossly outmatched field once, keeping names and table.
 *  Runs at most once per season: newSeason marks its own field as set, so a reload (or an
 *  app restart after training mid-season) can never lift the same season again. */
function liftOpponents(g: Game) {
  const L = g.league;
  if (L.liftedSeason === L.season) return;
  const o = L.opponents;
  const avg = o.reduce((n, x) => n + x.strength, 0) / o.length, target = seasonStrength(g);
  if (avg > 0 && avg < target * 0.5) for (const x of o) x.strength *= target / avg;
  L.liftedSeason = L.season;
}
export function clubStrength(g: Game) {
  const levels = g.players.filter(p => p.department === 4).map(p => p.level).sort((a, b) => b - a).slice(0, 11);
  if (!levels.length) return 0.1;
  // Senior entry is the starting point, not an instant leap up the divisions.
  // Older saves can have level-100 seniors; keep their earned development
  // rather than treating them as brand-new level-15 senior entrants.
  const entry = Math.min(g.config.promotion[3], DEFAULT_CONFIG.promotion[3]);
  const avg = levels.reduce((n, l) => n + Math.max(1, l - entry + 1), 0) / levels.length;
  return Math.max(0.1, avg * Math.sqrt(levels.length / 11));
}
const expectedGoals = (a: number, b: number) => clamp(1.35 * Math.pow(a / Math.max(0.05, b), 0.9), 0.08, 6);
export function winChance(g: Game, opponent = nextOpponent(g)) {
  // Quick analytic estimate for UI (probability of not losing is more useful but
  // a plain win chance is easier to read).
  const a = expectedGoals(clubStrength(g), opponent.strength), b = expectedGoals(opponent.strength, clubStrength(g));
  return clamp(a / (a + b) * 1.1 - 0.1, 0.03, 0.95);
}
export function nextOpponent(g: Game) {
  const o = g.league.opponents;
  return o[g.league.round % o.length];
}
export function sortTable(rows: Row[]) {
  return [...rows].sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || Number(b.club) - Number(a.club));
}
function makeOpponents(g: Game): Opponent[] {
  const n = Math.max(2, g.config.teamsPerDivision) - 1;
  const used = new Set<string>([g.club.name]);
  const out: Opponent[] = [];
  const base = seasonStrength(g);
  for (let i = 0; i < n; i++) {
    let name = '';
    for (let tries = 0; tries < 30 && (!name || used.has(name)); tries++) name = `${towns[Math.floor(rand(g) * towns.length)]} ${suffixes[Math.floor(rand(g) * suffixes.length)]}`;
    used.add(name);
    out.push({ name, color: kitColors[Math.floor(rand(g) * kitColors.length)], strength: base * (0.7 + 0.6 * (n === 1 ? 0.5 : i / (n - 1))) * (0.92 + rand(g) * 0.16) });
  }
  // Shuffle fixture order so the strongest team is not always last.
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand(g) * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
const emptyRow = (name: string, color: string, club: boolean): Row => ({ name, color, club, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 });
function newSeason(g: Game) {
  g.league.opponents = makeOpponents(g);
  g.league.table = [emptyRow(g.club.name, g.club.primary, true), ...g.league.opponents.map(o => emptyRow(o.name, o.color, false))];
  g.league.round = 0;
  g.league.liftedSeason = g.league.season;
}
function record(row: Row, gf: number, ga: number) {
  row.p++; row.gf += gf; row.ga += ga;
  if (gf > ga) { row.w++; row.pts += 3; } else if (gf === ga) { row.d++; row.pts++; } else row.l++;
}

// ---------------------------------------------------------------------------
// Stadium
// ---------------------------------------------------------------------------
export const fanCeiling = (g: Game) => g.config.fanBase * moneyMult(g);
export const standLevels = (g: Game) => STANDS.reduce((n, k) => n + g.stadium[k], 0);
export const stadiumCapacity = (g: Game) => g.config.baseCapacity + standLevels(g) * g.config.standCapacity;
export function matchdayForecast(g: Game) {
  const c = g.config, s = g.stadium;
  const capacity = stadiumCapacity(g);
  const demand = Math.floor(g.fans * c.fanAttendance * (g.campaign ? 1 + c.campaignBoost : 1));
  const attendance = Math.max(0, Math.min(capacity, demand));
  const need = Math.max(1, attendance);
  const cover = {
    toilets: (c.baseService + s.toilets * c.serviceCapacity) / need,
    food: (c.baseService + s.food * c.serviceCapacity) / need,
    parking: (20 + s.parking * c.parkingPerLevel) / Math.max(1, attendance * c.parkingRatio),
    staff: (100 + s.staff * c.staffCapacity) / need,
  };
  const satisfaction = (Object.values(cover).reduce((n, v) => n + Math.min(1, v), 0)) / 4;
  const warnings: string[] = [];
  if (demand > capacity) warnings.push(`Sold out: ${demand - capacity} fans turned away. Build stands.`);
  if (cover.toilets < 0.8) warnings.push('Long toilet queues. Build toilets.');
  if (cover.food < 0.8) warnings.push('Food stalls sold out early. Add food stalls.');
  if (cover.parking < 0.8) warnings.push('Parking is full. Expand parking.');
  if (cover.staff < 0.8) warnings.push('Too few stewards. Hire staff.');
  return { capacity, demand, attendance, cover, satisfaction, warnings };
}
const stadiumPriceKey = (k: StadiumKey): keyof Config['prices'] => (STANDS as readonly string[]).includes(k) ? 'stand' : k as keyof Config['prices'];
export function stadiumPrice(g: Game, key: StadiumKey) {
  return Math.ceil(g.config.prices[stadiumPriceKey(key)] * Math.pow(g.config.costGrowth, g.stadium[key]));
}
export const campaignPrice = (g: Game) => Math.ceil(g.config.prices.campaign * moneyMult(g));

// ---------------------------------------------------------------------------
// Creation
// ---------------------------------------------------------------------------
/** Revision of DEFAULT_CONFIG balance values that existing saves are migrated to.
 *  1 (1.2): moneyGrowth 1.4 -> 1.3 and costGrowth 1.45 -> 1.35. */
export const BALANCE_REVISION = 1;
/** Values replaced by each balance revision; a stored value equal to the old default
 *  moves to the new default, anything else (a deliberate dev setting) is kept. */
const BALANCE_MIGRATIONS: { revision: number; key: 'moneyGrowth' | 'costGrowth'; from: number; to: number }[] = [
  { revision: 1, key: 'moneyGrowth', from: 1.4, to: 1.3 },
  { revision: 1, key: 'costGrowth', from: 1.45, to: 1.35 },
];
export function createGame(now = Date.now()): Game {
  const identitySeed = identityHash(`new-club:${now}`);
  const players: Player[] = [];
  const occupied = new Set<string>();
  for (let id = 1; id <= 5; id++) {
    const identity = generatePlayerIdentity(identitySeed, id, occupied);
    players.push({ id, ...identity, department: 0, team: 0, level: 1 });
    occupied.add(normalizePlayerName(identity.name));
  }
  const g: Game = {
    version: 2, club: { name: 'Evergreen FC', shortName: 'EFC', primary: '#147D50', secondary: '#FFD466', crest: 'shield' },
    cash: 25, players,
    teams: [1, 0, 0, 0, 0], unlocked: [true, false, false, false, false],
    facilities: { coaches: 1, balls: 5, equipment: 5, lockers: 1, pitch: 1, clubhouse: 1, recruitment: 0, social: 0 },
    stadium: { north: 0, south: 0, east: 0, west: 0, vip: 0, toilets: 0, food: 0, shop: 0, parking: 0, staff: 0, marketing: 0 },
    stadiumOwned: false, offices: {}, recruitmentPaused: false,
    fans: DEFAULT_CONFIG.startingFans, campaign: false, sponsorReadyAt: 0, problemStreak: 0,
    league: { division: DEFAULT_CONFIG.divisions, season: 1, round: 0, matchTimer: 0, growth: 1, opponents: [], table: [], reports: [], history: [], best: DEFAULT_CONFIG.divisions },
    events: [], eventId: 0, rng: ((now >>> 0) ^ 0x9e3779b9) >>> 0, identitySeed,
    claimed: [], activeSeconds: 0, recruitProgress: 0, lastSeen: now, clockDebtSeconds: 0, nextId: 6, balanceRevision: BALANCE_REVISION,
    shopReceiptIds: [], testAdClaimedAt: 0, cashShopRateHistory: [], stock: emptyStock(),
    config: JSON.parse(JSON.stringify(DEFAULT_CONFIG)),
  };
  newSeason(g);
  // League (L1): new clubs start the youth league; the first matchday is 5 active minutes away.
  g.ls = createLeague(g, matchSeconds(g), LEAGUE_CONFIG, false);
  return g;
}

// ---------------------------------------------------------------------------
// Squad economy
// ---------------------------------------------------------------------------
export const count = (g: Game, d?: number) => g.players.filter(p => d === undefined || p.department === d).length;
export const teamCount = (g: Game, d: number, team: number) => g.players.filter(p => p.department === d && p.team === team).length;
export const CAPACITY_KEYS = ['coaches', 'balls', 'equipment', 'lockers', 'pitch', 'clubhouse'] as const;
export type CapacityKey = typeof CAPACITY_KEYS[number];
export function capacities(g: Game) {
  const f = g.facilities;
  const values = { coaches: f.coaches * 5, balls: f.balls, equipment: f.equipment, lockers: f.lockers * 10, pitch: f.pitch * 10, clubhouse: f.clubhouse * 10 };
  // Team rosters organize players; they are not a second pool of resources or
  // a purchasable capacity ceiling. Every player uses each shared resource once.
  const teams = g.teams.reduce((n, t, d) => n + t * g.config.teamSize[d], 0);
  return { ...values, teams, total: Math.min(...Object.values(values)) };
}
export function capacityBottlenecks(g: Game): CapacityKey[] {
  const cap = capacities(g);
  return CAPACITY_KEYS.filter(key => cap[key] === cap.total);
}
export function leagueEligibility(g: Game) {
  const minimum = 11;
  const seniorCount = count(g, 4);
  const shortfall = Math.max(0, minimum - seniorCount);
  const reason = !g.unlocked[4] ? 'Open Senior and develop your first senior squad.'
    : shortfall ? `Develop ${shortfall} more senior player${shortfall === 1 ? '' : 's'} (${seniorCount}/${minimum}).`
    : count(g) > capacities(g).total ? 'Restore coaches and shared facilities for your whole squad.'
    : !g.stadiumOwned ? 'Build your Senior stadium to register for the league.'
    : '';
  return { eligible: reason === '', minimum, seniorCount, shortfall, reason };
}
/** Compact occupied teams after moves; retain already-owned empty teams. */
function organizeTeams(g: Game) {
  for (let d = 0; d < 5; d++) {
    const players = g.players.filter(p => p.department === d);
    const size = Math.min(d === 4 ? 25 : Infinity, g.config.teamSize[d]);
    const required = Math.ceil(players.length / size);
    g.teams[d] = d === 4 ? (g.unlocked[d] ? 1 : 0) : Math.max(g.teams[d], required, g.unlocked[d] ? 1 : 0);
    players.forEach((p, i) => { p.team = Math.floor(i / size); });
  }
}
export function economy(g: Game) {
  const c = g.config, f = g.facilities, s = g.stadium;
  const fees = g.players.reduce((n, p) => n + c.fees[p.department], 0);
  const sponsors = s.marketing * c.sponsorPerMarketing * moneyMult(g) * officeBoost(g, 'sponsorship', 'sponsors');
  // SoMe center: steady per-minute income that grows with its level.
  const social = f.social * c.socialIncome * moneyMult(g);
  const income = fees + sponsors + social;
  const seniorWages = g.players.reduce((n, p) => n + seniorWage(g, p), 0);
  // 3.0 prototype: the Children coach's wage (0 without the flag or without a coach).
  const managerWages = managerOn() && g.mgr ? coachWage(g.mgr.coach, moneyMult(g)) : 0;
  const wages = managerWages + (f.coaches * c.coachWage * officeDiscount(g, 'hr', 'coachWage') + s.staff * c.staffWage) * runningCostFactor(g) + seniorWages;
  const maintenance = g.players.length * c.maintenancePerPlayer * officeDiscount(g, 'maintenance', 'maintenance') * runningCostFactor(g);
  // Permanent capacity upgrades do not add unavoidable debt. Optional services
  // (recruitment, staff) can always be closed without a fee.
  const upkeep = c.facilityUpkeep * (1 + (g.recruitmentPaused ? 0 : f.recruitment)) * officeDiscount(g, 'finance', 'facilityUpkeep') * runningCostFactor(g);
  const expenses = wages + maintenance + upkeep;
  return { income, fees, sponsors, social, wages, seniorWages, managerWages, maintenance, upkeep, expenses, net: income - expenses };
}

const CASH_SHOP_RATE_WINDOW_SECONDS = 60 * 60;
const CASH_SHOP_RATE_SAMPLE_INTERVAL_SECONDS = 60;

export function cashShopReferenceRate(g: Game): number {
  const recent = (g.cashShopRateHistory ?? [])
    .filter((sample) =>
      Number.isFinite(sample.activeSeconds) &&
      Number.isFinite(sample.netCashPerMinute) &&
      sample.activeSeconds <= g.activeSeconds &&
      g.activeSeconds - sample.activeSeconds <= CASH_SHOP_RATE_WINDOW_SECONDS,
    )
    .map((sample) => sample.netCashPerMinute)
    .sort((a, b) => a - b);
  const rates = recent.length ? recent : [economy(g).net];
  const middle = Math.floor(rates.length / 2);
  const median = rates.length % 2
    ? rates[middle]
    : (rates[middle - 1] + rates[middle]) / 2;
  return Math.max(CASH_SHOP_REFERENCE_RATE_FLOOR, median);
}

function recordCashShopRateSample(g: Game) {
  const latest = g.cashShopRateHistory.at(-1);
  if (
    latest &&
    g.activeSeconds - latest.activeSeconds < CASH_SHOP_RATE_SAMPLE_INTERVAL_SECONDS
  ) {
    return;
  }
  g.cashShopRateHistory = [
    ...g.cashShopRateHistory.filter(
      (sample) => g.activeSeconds - sample.activeSeconds <= CASH_SHOP_RATE_WINDOW_SECONDS,
    ),
    { activeSeconds: g.activeSeconds, netCashPerMinute: economy(g).net },
  ].slice(-60);
}

// ---------------------------------------------------------------------------
// Senior careers
// ---------------------------------------------------------------------------
export const seniorAge = (g: Game, p: Player) => p.age ?? g.config.seniorStartAge;
/** One wage per senior: level-based wage raised once per finished senior season. */
export function seniorWage(g: Game, p: Player) {
  if (p.department !== 4) return 0;
  return seniorWageAt(g, p, p.level);
}
/** Wage the senior would earn at `level` (2.0.2: shown before training). Flag OFF = 2.0.0 formula. */
export function seniorWageAt(g: Game, p: Player, level: number) {
  const seasons = Math.max(0, seniorAge(g, p) - g.config.seniorStartAge);
  const base = wageCurveOn() ? baseSeniorWage(level, g.config.seniorWage, wagePhase(g.league.season, g.wageCurveFrom)) : level * g.config.seniorWage;
  return base * Math.pow(1 + g.config.seniorWageRaise, seasons) * runningCostFactor(g);
}
/** Extra senior wages per minute after this season ends (retiring players leave instead). */
export const upcomingWageRise = (g: Game) =>
  g.players.reduce((n, p) => n + (p.department === 4 && !p.retiring ? seniorWage(g, p) * g.config.seniorWageRaise : 0), 0);
export const retiringPlayers = (g: Game) => g.players.filter(p => p.department === 4 && p.retiring);
export function retirementChance(g: Game, age: number) {
  const r = g.config.retirementRisk, i = age - g.config.retirementFromAge;
  return i < 0 ? 0 : r[Math.min(i, r.length - 1)];
}
/** Season end, called exactly once per season: announced players retire, the rest age a year. */
function seasonCareers(g: Game) {
  for (const p of retiringPlayers(g)) addEvent(g, 'season', `${p.name} retired`, `Retired at ${seniorAge(g, p)} after ${seniorAge(g, p) - g.config.seniorStartAge + 1} senior seasons.`);
  g.players = g.players.filter(p => !(p.department === 4 && p.retiring));
  for (const p of g.players) {
    if (p.department !== 4) continue;
    p.age = seniorAge(g, p) + 1;
    if (rand(g) < retirementChance(g, p.age)) {
      p.retiring = true;
      addEvent(g, 'warning', 'Retirement announced', `${p.name} (${p.age}) will retire after this season. Develop a replacement in time.`);
    }
  }
}

// ---------------------------------------------------------------------------
// Matchday stock
// ---------------------------------------------------------------------------
export const goodKind = (k: GoodKey) => GOODS.find(x => x.key === k)!.kind;
export const stockCapacity = (g: Game, k: GoodKey) => (goodKind(k) === 'food' ? g.stadium.food : g.stadium.shop) * g.config.stockPerLevel;
export const goodBuyPrice = (g: Game, k: GoodKey) => g.config.goodsBuy[k] * moneyMult(g) * officeDiscount(g, 'logistics', 'stockBuy');
export const goodSellPrice = (g: Game, k: GoodKey) => g.config.goodsSell[k] * moneyMult(g) * (goodKind(k) === 'shop' ? officeBoost(g, 'commercial', 'merchandise') : 1);
/** Fans the stalls and shop can serve at the next matchday (outlets, then stewards). */
export function servedFans(g: Game, attendance = matchdayForecast(g).attendance) {
  const f = matchdayForecast(g), staff = Math.min(1, f.cover.staff), cap = g.config.serviceCapacity;
  return { food: Math.floor(Math.min(attendance, g.stadium.food * cap) * staff), shop: Math.floor(Math.min(attendance, g.stadium.shop * cap) * staff) };
}
export function expectedDemand(g: Game, k: GoodKey, attendance?: number) {
  const s = servedFans(g, attendance);
  return Math.round((goodKind(k) === 'food' ? s.food : s.shop) * g.config.goodsDemand[k]);
}
/** Units each good can take before storage is full. */
export const stockSpace = (g: Game, k: GoodKey) => Math.max(0, stockCapacity(g, k) - g.stock[k]);
/** Fill every store to capacity, or as far as cash allows (same share of each shortfall). */
export function refillPlan(g: Game) {
  const need = GOODS.map(x => ({ key: x.key as GoodKey, units: stockSpace(g, x.key) }));
  const full = need.reduce((n, x) => n + x.units * goodBuyPrice(g, x.key), 0);
  const share = full <= 0 ? 0 : Math.min(1, Math.max(0, g.cash) / full);
  const units = need.map(x => ({ key: x.key, units: share >= 1 ? x.units : Math.floor(x.units * share) }));
  const cost = units.reduce((n, x) => n + x.units * goodBuyPrice(g, x.key), 0);
  return { units, cost, fullCost: full, complete: share >= 1 && full > 0 };
}
const facilityPriceKey = { coaches: 'coach', balls: 'balls', equipment: 'equipment', lockers: 'locker', pitch: 'pitch', clubhouse: 'clubhouse', recruitment: 'recruitment', social: 'social' } as const;
export function price(g: Game, key: keyof Config['prices']) {
  const fkey = (Object.keys(facilityPriceKey) as (keyof Game['facilities'])[]).find(k => facilityPriceKey[k] === key);
  const level = fkey ? g.facilities[fkey] : 0;
  // Balls and kit are priced per bundle of five.
  const exponent = key === 'balls' || key === 'equipment' ? Math.max(0, level / 5 - 1) : Math.max(0, level - 1);
  return Math.ceil(g.config.prices[key] * Math.pow(g.config.costGrowth, exponent));
}
export const facilityPrice = (g: Game, key: keyof Game['facilities']) =>
  key === 'recruitment' ? officePrice(g, 'recruitment')
    : key === 'coaches' ? price(g, facilityPriceKey[key]) * officeDiscount(g, 'hr', 'coachHire')
    : price(g, facilityPriceKey[key]);
// Compatibility for old consumers; automatic teams never charge a fee.
export const teamPrice = (_g: Game, _d: number) => 0;
export const unlockPrice = (g: Game, d: number) => Math.ceil(g.config.prices.department * Math.pow(g.config.departmentGrowth, d - 1));
export const upgradeCost = (g: Game, p: Player) => {
  const entry = p.department === 0 ? 1 : g.config.promotion[p.department - 1];
  return Math.ceil(g.config.upgradeBase[p.department] * Math.pow(g.config.upgradeGrowth, Math.max(0, p.level - entry)));
};
export const saleValue = (g: Game, p: Player) => p.department === 4 ? Math.floor(p.level * g.config.transferPerLevel) : 0;
export const atCap = (g: Game, p: Player) => p.department < 4 && p.level >= g.config.promotion[p.department];
export const canPromote = (g: Game, p: Player) => p.department < 4 && g.unlocked[p.department + 1] && atCap(g, p);
function teamWithSpace(g: Game, d: number) {
  const size = Math.min(d === 4 ? 25 : Infinity, g.config.teamSize[d]);
  for (let i = 0; i < g.teams[d]; i++) if (teamCount(g, d, i) < size) return i;
  if (d !== 4 && g.unlocked[d]) return g.teams[d]++;
  return -1;
}
export function recruitReason(g: Game) {
  if (count(g) >= capacities(g).total) return 'Capacity reached. Expand the facility that limits your squad.';
  return '';
}
function addRecruit(g: Game) {
  const id = g.nextId;
  const identity = generatePlayerIdentity(g.identitySeed, id, new Set(g.players.map(p => normalizePlayerName(p.name))));
  g.players.push({ id, ...identity, department: 0, team: teamWithSpace(g, 0), level: 1 });
  g.nextId++;
}
/** Active minutes between two free rescue recruits. Active time only, so offline time cannot farm them. */
export const RESCUE_RECRUIT_COOLDOWN_SECONDS = 5 * 60;
/** Children (and other juniors) pay membership fees; Seniors do not. */
export const feePayingJuniors = (g: Game) => g.players.filter(p => p.department < 4 && g.config.fees[p.department] > 0).length;
/**
 * Free "grassroots" rescue recruit for a club that cannot climb out of debt on its own:
 * - there is room in the squad, and
 * - the club has no players at all (unchanged legacy rule, no cooldown), or
 * - it cannot afford a normal signing (cash < recruitCost) AND is stuck: in debt (purchases
 *   are blocked), or without fee-paying juniors, or losing money every minute (passive
 *   net <= 0); AND at least RESCUE_RECRUIT_COOLDOWN_SECONDS of active play have passed since
 *   the last rescue.
 * A solvent club whose fees cover its costs never qualifies, and the gift is capped at one
 * $recruitCost Child per 5 active minutes (one per match slot).
 */
export function rescueRecruitAvailable(g: Game) {
  if (recruitReason(g)) return false;
  if (g.players.length === 0) return true;
  if (g.cash >= g.config.recruitCost) return false;
  if (g.cash >= 0 && feePayingJuniors(g) > 0 && economy(g).net > 0) return false;
  return g.rescueRecruitAt === undefined || g.activeSeconds >= g.rescueRecruitAt + RESCUE_RECRUIT_COOLDOWN_SECONDS;
}
/** Price of the next manual signing: free while a rescue recruit is available. */
export const recruitPrice = (g: Game) => rescueRecruitAvailable(g) ? 0 : g.config.recruitCost;
export const recruitInterval = (g: Game) => Math.max(1, g.config.recruitSeconds / Math.max(1, g.facilities.recruitment)) / officeBoost(g, 'scouting', 'recruitSpeed');
export const positiveFanGain = (g: Game, gain: number) => gain > 0 ? gain * officeBoost(g, 'marketing', 'fans') : gain;
export const seasonSponsorship = (g: Game) => g.config.seasonSponsor * moneyMult(g) * officeBoost(g, 'sponsorship', 'sponsors');
export const cleaningCost = (g: Game, attendance: number) => attendance * g.config.cleaningPerSpectator * moneyMult(g) * runningCostFactor(g);
export const ticketRevenue = (g: Game, attendance: number) => {
  const c = g.config;
  const vipSold = Math.min(g.stadium.vip * c.vipSeats, Math.floor(g.fans * 0.05));
  return (attendance * c.ticketPrice * moneyMult(g) + vipSold * c.ticketPrice * moneyMult(g) * c.vipMultiplier) * officeBoost(g, 'ticket', 'tickets');
};
export const matchSeconds = (g: Game) => Math.max(6, g.config.matchMinutes * 60);
export const sponsorUnlocked = (g: Game) => g.league.history.length > 0;
// Capped at a few minutes of normal income so it helps without replacing play.
export const sponsorAmount = (g: Game, r = 0.5) => Math.round(Math.min(g.config.rewardMin + r * (g.config.rewardMax - g.config.rewardMin), Math.max(25, economy(g).net * g.config.rewardNetMinutes)));
export const sponsorReady = (g: Game) => sponsorUnlocked(g) && g.activeSeconds >= g.sponsorReadyAt;

// ---------------------------------------------------------------------------
// Matchday
// ---------------------------------------------------------------------------
function playMatchday(g: Game, activeAt = g.activeSeconds) {
  if (!leagueEligibility(g).eligible) return;
  const c = g.config, L = g.league;
  const opps = L.opponents;
  const oi = L.round % opps.length;
  const opp = opps[oi];
  const S = clubStrength(g);
  const gf = poisson(g, expectedGoals(S, opp.strength));
  const ga = poisson(g, expectedGoals(opp.strength, S));
  const row = (name: string) => L.table.find(r => r.name === name);
  const clubRow = L.table.find(r => r.club)!;
  clubRow.name = g.club.name; clubRow.color = g.club.primary;
  record(clubRow, gf, ga);
  const oppRow = row(opp.name); if (oppRow) record(oppRow, ga, gf);
  // Other fixtures: every team plays once per matchday.
  const rest = opps.filter((_, i) => i !== oi);
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rand(g) * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  for (let i = 0; i < rest.length; i += 2) {
    const a = rest[i], b = rest[i + 1] ?? rest[(i + 2) % rest.length];
    const ag = poisson(g, expectedGoals(a.strength, b.strength)), bg = poisson(g, expectedGoals(b.strength, a.strength));
    const ra = row(a.name); if (ra) record(ra, ag, bg);
    if (rest[i + 1]) { const rb = row(b.name); if (rb) record(rb, bg, ag); }
  }

  // Economics
  const mm = moneyMult(g);
  const f = matchdayForecast(g);
  const att = f.attendance;
  const tickets = ticketRevenue(g, att);
  // Goods sell only from stock bought in advance; limited by demand, outlets and stewards.
  let food = 0, shop = 0, wanted = 0, missed = 0;
  const sold: Partial<Stock> = {}, short: string[] = [];
  const unstaffed: string[] = [];
  for (const x of GOODS) {
    // 3.0 prototype: a merchandise stall sells only with a seller or the manager there.
    const ms = managerOn() && g.mgr && isStall(x.key) ? stallMode(g.mgr, x.key, activeAt, true) : null;
    if (ms && !ms.sells) { if (g.stock[x.key] > 0 && expectedDemand(g, x.key, att) > 0) unstaffed.push(x.name.toLowerCase()); continue; }
    const want = ms ? Math.round(expectedDemand(g, x.key, att) * ms.demand) : expectedDemand(g, x.key, att);
    const n = Math.min(g.stock[x.key], want);
    g.stock[x.key] -= n;
    if (n) sold[x.key] = n;
    if (x.kind === 'food') food += n * goodSellPrice(g, x.key); else shop += n * goodSellPrice(g, x.key) * (1 - (ms?.commission ?? 0));
    wanted += want; missed += want - n;
    if (want > n) short.push(x.name.toLowerCase());
  }
  const stock = 0;
  const satisfaction = f.satisfaction * (1 - c.stockoutPenalty * (wanted ? missed / wanted : 0));
  const cleaning = cleaningCost(g, att);
  const tv = c.tvBase * (mm - 1);
  const youth: YouthResult[] = [];
  // Kept as zero/empty fields for compatibility with historical match reports.
  const youthGate = 0;
  const net = tickets + food + shop + tv + youthGate - stock - cleaning;
  g.cash += net;

  // Fans
  const before = g.fans;
  let delta = gf > ga ? Math.max(2, g.fans * 0.03) : gf === ga ? g.fans * 0.01 : -g.fans * 0.005;
  delta += g.players.filter(p => p.department === 4 && p.level >= 50).length;
  delta += g.stadium.marketing * c.marketingFans;
  if (g.campaign) delta += Math.max(3, g.fans * 0.1);
  const warnings = [...f.warnings];
  if (short.length) warnings.push(`Sold out: ${short.join(', ')}. ${missed} sales missed. Restock in Stadium.`);
  if (unstaffed.length) warnings.push(`No one at the ${unstaffed.join(', ')} stall${unstaffed.length === 1 ? '' : 's'}: nothing sold there. Hire a seller or send your manager.`);
  if (att > 0 && satisfaction >= 0.85) delta += g.fans * 0.01;
  // Growth slows as the club approaches the natural fan ceiling of its division.
  if (delta > 0) delta *= clamp(1 - g.fans / fanCeiling(g), 0.02, 1);
  if (att > 0 && satisfaction < 0.6) { delta -= g.fans * 0.03; g.problemStreak++; } else g.problemStreak = 0;
  const fanLimit = Math.max(10, fanCeiling(g));
  delta = positiveFanGain(g, delta);
  const fanTotal = g.fans + delta;
  // Do not force existing clubs down if a future balance change lowers the
  // ceiling; simply stop growth until they naturally fall below it.
  g.fans = delta > 0
    ? Math.max(10, Math.floor(Math.min(fanTotal, Math.max(g.fans, fanLimit))))
    : Math.max(10, Math.round(fanTotal));
  if (g.problemStreak >= 3 && g.players.length > 1) {
    const leaving = [...g.players].sort((a, b) => a.level - b.level)[0];
    g.players = g.players.filter(p => p.id !== leaving.id);
    warnings.push(`${leaving.name} left the club after repeated poor matchdays.`);
    g.problemStreak = 0;
  }
  if (count(g) > capacities(g).total && g.players.length > 1) {
    const leaving = [...g.players].sort((a, b) => a.level - b.level)[0];
    g.players = g.players.filter(p => p.id !== leaving.id);
    warnings.push(`${leaving.name} left: not enough coaches or facilities for everyone.`);
  }
  g.campaign = false;

  const report: MatchReport = {
    id: g.eventId + 1, activeAt, season: L.season, round: L.round + 1, division: L.division, opponent: opp.name, opponentColor: opp.color,
    gf, ga, strength: S, opponentStrength: opp.strength, attendance: att, capacity: f.capacity, satisfaction,
    tickets, food, shop, tv, youthGate, stock, cleaning, net, fansDelta: g.fans - before, youth, warnings, sold, missed,
  };
  L.reports.push(report);
  if (L.reports.length > 12) L.reports.splice(0, L.reports.length - 12);
  addEvent(g, 'match', `${gf > ga ? 'Win' : gf === ga ? 'Draw' : 'Loss'} ${gf}–${ga} vs ${opp.name}`, `${att} fans · ${net >= 0 ? '+' : '-'}$${Math.abs(net).toFixed(0)} matchday`, net);
  for (const w of warnings) addEvent(g, 'warning', 'Matchday issue', w);
  L.round++;
  if (L.round >= c.matchesPerSeason) endSeason(g);
}
function endSeason(g: Game) {
  const c = g.config, L = g.league;
  const table = sortTable(L.table);
  const pos = table.findIndex(r => r.club) + 1;
  const teams = table.length;
  const mm = moneyMult(g);
  const prize = Math.round(c.prizeBase * mm * (teams - pos + 1) / teams + (pos <= 3 ? seasonSponsorship(g) : 0));
  g.cash += prize;
  const promoted = pos === 1 && L.division > 1;
  const relegated = pos === teams && L.division < c.divisions;
  L.history.push({ season: L.season, division: L.division, position: pos, promoted, relegated, prize });
  if (L.history.length > 120) L.history.splice(0, L.history.length - 120);
  // Opponents improve each season, but not after a bad season and never past
  // the cap, so the ladder cannot run away from a struggling club.
  if (pos <= teams - 2) L.growth = Math.min(c.opponentGrowthCap, L.growth * (1 + c.opponentGrowth));
  if (promoted) L.division--;
  if (relegated) L.division++;
  L.best = Math.min(L.best, L.division);
  addEvent(g, 'season', `Season ${L.season} finished: ${ordinal(pos)}`, promoted ? `Promoted to Division ${L.division}!` : relegated ? `Relegated to Division ${L.division}.` : `Staying in Division ${L.division}.`, prize);
  L.season++;
  seasonCareers(g);
  newSeason(g);
}
export const ordinal = (n: number) => `${n}${n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'}`;

// ---------------------------------------------------------------------------
// Time
// ---------------------------------------------------------------------------
export const MAX_OFFLINE_SECONDS = 7200;
/** waived: operating costs not charged offline because they would have pulled cash below
 *  min(0, cash when the absence started). Optional so older callers can omit it. */
export type OfflineAccounting = { income: number; expenses: number; recruitmentCost: number; recruited: number; waived?: number };
/** 3.0 prototype: a club that has not started yet (only level-1 Children, nothing else opened). */
function mgrFreshClub(g: Game) {
  return !g.unlocked[1] && g.players.every(p => p.department === 0 && p.level <= 1);
}
/** Points needed for a Children player's next level (prototype): MGR.xpScale x the old cash price. */
export const childrenPointsNeeded = (g: Game, p: Player) => MGR.xpScale * upgradeCost(g, p);
/** 3.0 prototype: Children training points for `seconds` (the coach, or the manager while active). */
function trainChildren(g: Game, seconds: number, now: number, active: boolean) {
  const m = g.mgr!;
  const rate = childrenPointsPerMinute(m, now, active);
  for (const k of Object.keys(m.xp)) if (!g.players.some(p => String(p.id) === k && p.department === 0)) delete m.xp[k];
  if (!rate || seconds <= 0 || count(g) > capacities(g).total) return;
  for (const p of g.players) {
    if (p.department !== 0 || atCap(g, p)) continue;
    let x = (m.xp[String(p.id)] ?? 0) + rate * talentMult(talentStars(g.identitySeed, p.id)) * seconds / 60;
    for (let i = 0; i < 100 && !atCap(g, p) && x + 1e-9 >= childrenPointsNeeded(g, p); i++) { x -= childrenPointsNeeded(g, p); p.level++; }
    m.xp[String(p.id)] = atCap(g, p) ? 0 : Math.max(0, x);
  }
}
export function advance(input: Game, seconds: number, offline = false, accounting?: OfflineAccounting): Game {
  const g = clone(input);
  organizeTeams(g);
  // 2.0.2 (economy.wageCurveV2): anchor the wage phase-in at the first tick that sees the curve.
  if (wageCurveOn() && g.wageCurveFrom === undefined) g.wageCurveFrom = g.league.season;
  // 3.0 prototype: first sight of the manager model (a new club starts with nothing hired).
  const mgrOn = managerOn();
  if (mgrOn && g.mgr === undefined) g.mgr = initialMgr(mgrFreshClub(g), g.stadium.shop > 0, g.activeSeconds);
  let remaining = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  if (offline) remaining = Math.min(remaining, MAX_OFFLINE_SECONDS);
  if (!offline) g.activeSeconds += remaining;
  // Debt safety net: offline settlement never pulls cash below zero, and never deepens a
  // debt the club already had. Active play may still go negative (and recovers via matches).
  const offlineFloor = Math.min(0, g.cash);
  // Event-based accounting: money accrues for the current roster until each
  // recruit or match event, which then changes the state. Matches never run offline.
  // WP05 (flags calendar.clubCalendar / fix.matchCounters): fill or catch up `clk` once, then
  // update it on every played matchday below. Flags off: `clk` is never touched (RC behaviour).
  const clkOn = clkMaintainedOn() && CLK_SECTION.valid(g.clk);
  if (clkOn) g.clk = clkCatchUp(g.clk as ClkV1, g);
  const creditXi = lastMatchCreditOn();
  let iterations = 0;
  while (remaining > 0 && iterations++ < 500000) {
    const auto = g.facilities.recruitment > 0 && !g.recruitmentPaused && !recruitReason(g);
    const interval = recruitInterval(g);
    const toRecruit = auto ? Math.max(0, interval - g.recruitProgress) : Infinity;
    const leagueActive = !offline && leagueEligibility(g).eligible;
    // No countdown, accrued matches or rewards before a senior side is ready.
    if (!offline && !leagueEligibility(g).eligible) g.league.matchTimer = 0;
    const toMatch = leagueActive ? Math.max(0, matchSeconds(g) - g.league.matchTimer) : Infinity;
    const step = Math.min(remaining, toRecruit, toMatch);
    const rate = economy(g);
    const delta = rate.net * step / 60;
    const charged = offline && delta < 0 ? Math.max(delta, Math.min(0, offlineFloor - g.cash)) : delta;
    g.cash += charged;
    if (accounting) {
      accounting.income += rate.income * step / 60;
      accounting.expenses += rate.expenses * step / 60;
      if (charged !== delta) accounting.waived = (accounting.waived ?? 0) + (charged - delta);
    }
    if (mgrOn && g.mgr) trainChildren(g, step, g.activeSeconds - remaining, !offline);
    if (auto) g.recruitProgress += step; else g.recruitProgress = 0;
    if (leagueActive) g.league.matchTimer += step;
    remaining -= step;
    if (auto && g.recruitProgress + 1e-8 >= interval) {
      g.recruitProgress = 0;
      if (g.cash >= g.config.recruitCost) {
        try {
          addRecruit(g);
          g.cash -= g.config.recruitCost;
          if (accounting) { accounting.recruitmentCost += g.config.recruitCost; accounting.recruited++; }
        } catch (error) {
          if (!(error instanceof NameSpaceExhaustedError)) throw error;
          addEvent(g, 'warning', 'Recruitment paused', error.message);
        }
      }
    }
    let seniorPlayed = false;
    let xi: Player[] | undefined;
    if (leagueActive && g.league.matchTimer + 1e-8 >= matchSeconds(g)) {
      g.league.matchTimer = 0;
      // B1/B1b (fix.lastMatchCredit): the XI as it kicks off, before retirements/departures.
      if (creditXi && g.ls) xi = deptPlayers(g, 4).slice(0, 11).map(p => ({ ...p }));
      playMatchday(g, g.activeSeconds - remaining);
      seniorPlayed = true;
    }
    // League (L1): youth matchday on the shared clock (active time only). Writes only g.ls.
    const prevLs = g.ls;
    if (!offline && g.ls) g.ls = leagueStep(g, g.activeSeconds - remaining, matchSeconds(g), leagueActive, seniorPlayed, LEAGUE_CONFIG, xi, g.activeSeconds - remaining - step);
    if (clkOn && (seniorPlayed || g.ls !== prevLs)) g.clk = clkAfterStep(g.clk as ClkFilled, prevLs, g, leagueActive);
  }
  if (!offline && seconds > 0) recordCashShopRateSample(g);
  // League (L1): identities for new team slots, Senior mirror (same object if unchanged).
  // One-time milestone flags + cash in this same transition (Ø1; off until L1-c).
  if (g.ls) { g.ls = leagueSyncSlots(g); settleLeagueMilestones(g); }
  return g;
}
/** Server Date headers have one-second resolution and short interruptions
 *  (Face ID, purchase sheets) re-read the clock within a second: a lastSeen up
 *  to this far ahead of "now" is rounding, not a clock change. */
export const CLOCK_TOLERANCE_MS = 2_000;
/** After the clock is found moved backwards, at most this much wall-clock time
 *  must be re-lived before offline time pays again. Any back-and-forth within a
 *  day of the furthest time seen still cannot replay an interval, but a single
 *  far-forward jump (a wrong device clock) no longer disables offline progress
 *  until real time catches up with it. */
export const MAX_CLOCK_DEBT_SECONDS = 24 * 3600;
export function reconcile(g: Game, now: number) {
  const finite = Number.isFinite(now);
  const clockChanged = !finite || now < g.lastSeen - CLOCK_TOLERANCE_MS;
  const safeNow = finite ? now : g.lastSeen;
  const debt = Math.max(0, g.clockDebtSeconds ?? 0);
  const elapsedSeconds = Math.max(0, (safeNow - g.lastSeen) / 1000);
  // Time owed after an earlier rollback is consumed first and never paid.
  const seconds = Math.min(Math.max(0, elapsedSeconds - debt), MAX_OFFLINE_SECONDS);
  const accounting: OfflineAccounting = { income: 0, expenses: 0, recruitmentCost: 0, recruited: 0, waived: 0 };
  const game = advance(g, seconds, true, accounting);
  if (clockChanged && finite) {
    // Rebase to the current clock without paying anything, and remember (bounded)
    // how far the clock went back so the same interval cannot be replayed by
    // winding it forward again. The per-settlement offline cap is unchanged.
    game.lastSeen = now;
    game.clockDebtSeconds = Math.min(MAX_CLOCK_DEBT_SECONDS, debt + (g.lastSeen - now) / 1000);
  } else {
    // Never move lastSeen backwards for sub-tolerance rounding.
    game.lastSeen = Math.max(g.lastSeen, safeNow);
    game.clockDebtSeconds = Math.max(0, debt - elapsedSeconds);
  }
  return {
    game, seconds, amount: game.cash - g.cash, clockChanged, ...accounting, waived: accounting.waived ?? 0,
    elapsedSeconds, discardedSeconds: elapsedSeconds - seconds,
  };
}
export type OfflineSummary = Omit<ReturnType<typeof reconcile>, 'game'>;

// ---------------------------------------------------------------------------
// Milestones and suggestions
// ---------------------------------------------------------------------------
export const MILESTONES = [
  { id: 'first-level', title: 'First steps', description: 'Train any player to level 2.', reward: 5, eligible: (g: Game) => g.players.some(p => p.level >= 2) },
  { id: 'first-win', title: 'First win', description: 'Win a league match.', reward: 10, eligible: (g: Game) => g.league.table.some(r => r.club && r.w > 0) || g.league.history.length > 0 },
  { id: 'ten-players', title: 'A proper club', description: 'Have 10 players at once.', reward: 20, eligible: (g: Game) => count(g) >= 10 },
  { id: 'fans-100', title: 'Local favourites', description: 'Reach 100 fans.', reward: 40, eligible: (g: Game) => g.fans >= 100 },
  { id: 'youth', title: 'The next generation', description: 'Open the Youth department.', reward: 30, eligible: (g: Game) => g.unlocked[1] },
  { id: 'promoted', title: 'Going up', description: 'Win promotion.', reward: 100, eligible: (g: Game) => g.league.history.some(h => h.promoted) },
  { id: 'stadium-500', title: 'Proper stadium', description: 'Reach a capacity of 500.', reward: 150, eligible: (g: Game) => stadiumCapacity(g) >= 500 },
  { id: 'academy', title: 'School of football', description: 'Open the Academy department.', reward: 250, eligible: (g: Game) => g.unlocked[3] },
  { id: 'senior', title: 'The big stage', description: 'Promote a Senior player.', reward: 500, eligible: (g: Game) => count(g, 4) > 0 },
  { id: 'div-10', title: 'Halfway up', description: 'Reach Division 10.', reward: 2000, eligible: (g: Game) => g.league.best <= 10 },
  { id: 'div-1', title: 'Top flight', description: 'Reach Division 1.', reward: 50000, eligible: (g: Game) => g.league.best <= 1 },
];
export type Suggestion = { id: string; label: string; sub: string; cost: number; action: Action };
export function suggestions(g: Game): Suggestion[] {
  const out: Suggestion[] = [];
  const ready = g.players.filter(p => canPromote(g, p));
  if (ready.length) out.push({ id: 'promote', label: `Promote ${ready.length}`, sub: 'ready', cost: 0, action: { type: 'promote', ids: ready.map(p => p.id) } });
  const m = MILESTONES.find(m => !g.claimed.includes(m.id) && m.eligible(g));
  if (m) out.push({ id: 'claim', label: m.title, sub: `+$${m.reward}`, cost: 0, action: { type: 'claim', id: m.id } });
  const next = g.unlocked.findIndex(u => !u);
  if (next > 0 && g.players.some(p => p.department === next - 1 && p.level >= g.config.promotion[next - 1])) {
    const missing = (['clubhouse', 'lockers'] as const).find(k => g.facilities[k] < next + 1);
    if (missing) out.push({ id: 'unlock-fac', label: missing === 'clubhouse' ? 'Clubhouse' : 'Lockers', sub: 'for new dept', cost: facilityPrice(g, missing), action: { type: 'buy', key: missing } });
    else if (g.facilities.pitch < next + 1) out.push({ id: 'unlock-pitch', label: 'Pitch', sub: 'for new dept', cost: facilityPrice(g, 'pitch'), action: { type: 'buy', key: 'pitch' } });
    else out.push({ id: 'unlock', label: 'Open dept', sub: 'next level', cost: unlockPrice(g, next), action: { type: 'unlock', department: next } });
  }
  const cap = capacities(g);
  if (count(g) >= cap.total) {
    const order = ['coaches', 'balls', 'equipment', 'lockers', 'clubhouse', 'pitch'] as const;
    const limit = order.reduce((a, k) => cap[k] < cap[a] ? k : a, order[0]);
    out.push({ id: 'cap', label: `+ ${limit === 'equipment' ? 'Kit' : limit[0].toUpperCase() + limit.slice(1)}`, sub: 'capacity', cost: facilityPrice(g, limit), action: { type: 'buy', key: limit } });
  } else out.push({ id: 'recruit', label: 'Sign player', sub: rescueRecruitAvailable(g) ? 'free rescue' : 'Children', cost: recruitPrice(g), action: { type: 'recruit' } });
  // 3.0 prototype: Children train at the training ground, so the quick chip skips them.
  const mgrTrain = managerOn();
  const trainable = g.players.filter(p => !atCap(g, p) && !(mgrTrain && p.department === 0)).sort((a, b) => upgradeCost(g, a) - upgradeCost(g, b))[0];
  if (trainable) out.push({ id: 'train', label: `Train ${trainable.name}`, sub: `Lv ${trainable.level + 1}`, cost: upgradeCost(g, trainable), action: { type: 'upgrade', ids: [trainable.id], amount: 1 } });
  return out.slice(0, 4);
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------
function validConfig(c: Config) {
  const check = (v: unknown, d: unknown): boolean => {
    if (Array.isArray(d)) return Array.isArray(v) && v.length === d.length && v.every(n => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1e9);
    if (typeof d === 'number') return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1e9;
    if (d && typeof d === 'object') return !!v && typeof v === 'object' && Object.keys(d).every(k => check((v as Record<string, unknown>)[k], (d as Record<string, unknown>)[k]));
    return false;
  };
  if (!check(c, DEFAULT_CONFIG)) return false;
  return c.teamSize.every(n => Number.isInteger(n) && n > 0 && n <= 1000) && c.promotion.every(n => Number.isInteger(n) && n >= 1)
    && c.upgradeGrowth >= 1 && c.costGrowth >= 1 && c.recruitSeconds >= 1 && c.offlineHours <= 4
    && Number.isInteger(c.divisions) && c.divisions >= 1 && c.divisions <= 100
    && Number.isInteger(c.teamsPerDivision) && c.teamsPerDivision >= 3 && c.teamsPerDivision <= 20
    && Number.isInteger(c.matchesPerSeason) && c.matchesPerSeason >= 1 && c.matchMinutes >= 0.1
    && c.divisionSteepness >= 1 && c.opponentGrowthCap >= 1 && c.moneyGrowth >= 1 && c.rewardMax >= c.rewardMin
    && c.retirementRisk.every(r => r <= 1) && c.retirementRisk[c.retirementRisk.length - 1] === 1 && Number.isInteger(c.seniorStartAge) && Number.isInteger(c.retirementFromAge) && c.retirementFromAge > c.seniorStartAge
    && Number.isInteger(c.stockPerLevel) && c.stockoutPenalty <= 1
    && Object.values(c.officeEffects).every(v => v <= 1);
}
export function act(input: Game, action: Action): { game: Game; message: string } {
  const g = clone(input);
  const fail = (message: string) => ({ game: input, message });
  const pay = (cost: number) => {
    if (!Number.isFinite(cost) || g.cash < 0 || g.cash < cost) return false;
    g.cash -= cost; return true;
  };
  const broke = 'Not enough cash. Purchases are blocked while in debt.';
  let message = '';
  switch (action.type) {
    case 'office': {
      const reason = officeReason(g, action.key);
      if (reason) return fail(reason);
      if (!pay(officePrice(g, action.key))) return fail(broke);
      g.offices ??= {};
      g.offices[action.key] = true;
      if (action.key === 'recruitment') { g.facilities.recruitment = Math.max(1, g.facilities.recruitment); g.recruitmentPaused = false; }
      message = `${OFFICES.find(o => o.key === action.key)!.name} permanently owned.`; break;
    }
    case 'recruitment-toggle': {
      if (!ownsOffice(g, 'recruitment')) return fail('Buy Recruitment Office first.');
      g.recruitmentPaused = !g.recruitmentPaused;
      g.recruitProgress = 0;
      message = `Automatic recruitment ${g.recruitmentPaused ? 'paused' : 'resumed'}. Your office and paid speed are retained.`; break;
    }
    case 'club': {
      const club = action.club;
      if (!club.name.trim() || !club.shortName.trim() || club.name.length > 32 || club.shortName.length > 5 || !/^#[a-f0-9]{6}$/i.test(club.primary) || !/^#[a-f0-9]{6}$/i.test(club.secondary)) return fail('Choose a club name, 1–5 letter abbreviation and colors.');
      if (g.league.opponents.some(o => o.name === club.name.trim())) return fail('A rival club already uses that name.');
      g.club = { ...club, name: club.name.trim(), shortName: club.shortName.trim().toUpperCase() };
      const row = g.league.table.find(r => r.club); if (row) { row.name = g.club.name; row.color = g.club.primary; }
      message = 'Club identity saved.'; break;
    }
    case 'recruit': {
      const reason = recruitReason(g); if (reason) return fail(reason);
      const rescue = rescueRecruitAvailable(g);
      if (!rescue && !pay(g.config.recruitCost)) return fail(broke);
      try { addRecruit(g); } catch (error) {
        if (!(error instanceof NameSpaceExhaustedError)) throw error;
        return fail(error.message);
      }
      if (rescue) g.rescueRecruitAt = g.activeSeconds;
      message = rescue ? 'Free grassroots recruit joined. Membership fees help repay debt.' : 'A level 1 player joined Children.'; break;
    }
    case 'buy': {
      if (action.key === 'recruitment') return act(input, { type: 'office', key: 'recruitment' });
      if (!(action.key in facilityPriceKey)) return fail('Unknown facility.');
      if (!pay(facilityPrice(g, action.key))) return fail(broke);
      g.facilities[action.key] += action.key === 'balls' || action.key === 'equipment' ? 5 : 1;
      message = 'Club facilities expanded.'; break;
    }
    case 'build-stadium': {
      if (g.stadiumOwned) return fail('Your stadium is already built.');
      if (!pay(g.config.prices.stadium)) return fail(broke);
      g.stadiumOwned = true;
      message = 'Senior stadium built. Buy each stand separately to add seats.';
      break;
    }
    case 'stadium': {
      if (!g.stadiumOwned && ((STANDS as readonly string[]).includes(action.key) || action.key === 'vip')) return fail('Build your Senior stadium before adding stands or VIP boxes.');
      if (!STADIUM_KEYS.includes(action.key)) return fail('Unknown stadium item.');
      if (action.key === 'vip' && standLevels(g) < 4) return fail('VIP boxes need at least 4 stand levels.');
      if (!pay(stadiumPrice(g, action.key))) return fail(broke);
      g.stadium[action.key]++;
      message = (STANDS as readonly string[]).includes(action.key) ? `Stand expanded. Capacity ${stadiumCapacity(g)}.` : 'Stadium upgraded.'; break;
    }
    case 'campaign': {
      if (g.campaign) return fail('A campaign is already running for the next match.');
      if (!pay(campaignPrice(g))) return fail(broke);
      g.campaign = true; message = 'Campaign booked: bigger crowd and more new fans next match.'; break;
    }
    case 'sponsor': {
      if (!sponsorUnlocked(g)) return fail('Sponsor bonus opens after your first full season.');
      if (!sponsorReady(g)) return fail('Sponsor bonus is cooling down.');
      const amount = sponsorAmount(g, rand(g));
      g.cash += amount; g.sponsorReadyAt = g.activeSeconds + g.config.rewardCooldownMinutes * 60;
      addEvent(g, 'reward', 'Sponsor bonus', `A local sponsor paid $${amount}.`, amount);
      message = `Sponsor bonus: +$${amount}.`; break;
    }
    case 'team': {
      return fail('Teams form automatically for free as your squad grows. Senior has one team, up to 25 players.');
    }
    case 'unlock': {
      const d = action.department;
      if (d < 1 || d > 4 || g.unlocked[d] || !g.unlocked[d - 1]) return fail('Unlock departments in order.');
      if (!g.players.some(p => p.department === d - 1 && p.level >= g.config.promotion[d - 1])) return fail(`A player at level ${g.config.promotion[d - 1]} in the previous department is required.`);
      if (g.facilities.clubhouse < d + 1 || g.facilities.lockers < d + 1 || g.facilities.pitch < d + 1) return fail(`Requires clubhouse, lockers and pitch level ${d + 1}.`);
      if (!pay(unlockPrice(g, d))) return fail(broke);
      g.unlocked[d] = true; g.teams[d] = 1; message = 'New department opened with its first team.'; break;
    }
    case 'upgrade': {
      if (![1, 5, 10, 'max'].includes(action.amount)) return fail('Invalid upgrade amount.');
      if (count(g) > capacities(g).total) return fail('Restore capacity before training.');
      // 3.0 prototype: Children train at the training ground, not for cash.
      const mgrTraining = managerOn();
      if (mgrTraining && action.ids.length && action.ids.every(id => g.players.find(p => p.id === id)?.department === 0)) return fail('Children train at the training ground: send your manager there or hire a coach.');
      const selected = new Set(action.ids);
      let levels = 0, rounds = action.amount === 'max' ? 10000 : action.amount;
      while (rounds-- > 0 && levels < 100000) {
        let changed = false;
        for (const p of g.players) {
          if (!selected.has(p.id) || atCap(g, p) || (mgrTraining && p.department === 0)) continue;
          if (pay(upgradeCost(g, p))) { p.level++; levels++; changed = true; }
        }
        if (!changed) break;
      }
      if (!levels) return fail(g.cash < 0 ? broke : 'No affordable upgrades. Players at their limit must be promoted.');
      message = `Trained ${levels} level${levels === 1 ? '' : 's'}.`; break;
    }
    case 'mgr-move': case 'mgr-coach': case 'mgr-seller': {
      if (!managerOn()) return fail('Not available in this version.');
      if (!g.mgr) g.mgr = initialMgr(mgrFreshClub(g), g.stadium.shop > 0, g.activeSeconds);
      const m = g.mgr;
      if (action.type === 'mgr-move') {
        if (!isStation(action.to)) return fail('Unknown place.');
        if (isStall(action.to) && g.stadium.shop <= 0) return fail('Build the fan shop first.');
        if (m.pos === action.to) return fail(`Your manager is already at the ${STATION_LABEL[action.to].toLowerCase()}.`);
        m.pos = action.to; m.arriveAt = g.activeSeconds + MGR.walkSeconds;
        message = `Your manager is walking to the ${STATION_LABEL[action.to].toLowerCase()}.`; break;
      }
      if (action.type === 'mgr-coach') {
        if (!pay(coachPrice(m.coach, moneyMult(g)))) return fail(broke);
        m.coach++; message = m.coach === 1 ? 'Children coach hired: Children now train on their own.' : `Children coach upgraded to level ${m.coach}.`; break;
      }
      if (!(MGR_STALLS as readonly string[]).includes(action.key)) return fail('Unknown stall.');
      if (g.stadium.shop <= 0) return fail('Build the fan shop first.');
      if (m.sellers.includes(action.key)) return fail('That stall already has a seller.');
      if (!pay(sellerPrice(moneyMult(g)))) return fail(broke);
      m.sellers = [...m.sellers, action.key]; message = `Seller hired for the ${STATION_LABEL[action.key].toLowerCase()}.`; break;
    }
    case 'promote': {
      if (count(g) > capacities(g).total) return fail('Restore shared capacity before promoting players.');
      let promoted = 0;
      const ids = new Set(action.ids);
      for (const p of g.players) {
        if (!ids.has(p.id) || !canPromote(g, p)) continue;
        const team = teamWithSpace(g, p.department + 1);
        if (team < 0) continue;
        p.department++; p.team = team; promoted++;
        if (p.department === 4) { p.age = g.config.seniorStartAge; p.retiring = false; }
      }
      if (!promoted) return fail('No eligible players with room in the next department. Senior is limited to 25 players.');
      message = `Promoted ${promoted} player${promoted === 1 ? '' : 's'}.`; break;
    }
    case 'sell': {
      const p = g.players.find(p => p.id === action.id);
      if (!p) return fail('Player not found.');
      const value = saleValue(g, p);
      g.cash += value;
      g.players = g.players.filter(player => player.id !== action.id);
      message = p.department === 4 ? `Player sold for $${value}.` : 'Player released. Juniors have no transfer value.'; break;
    }
    case 'downsize': {
      if (action.key === 'recruitment') {
        if (!ownsOffice(g, 'recruitment') || g.recruitmentPaused) return fail('Automatic recruitment is already paused.');
        return act(input, { type: 'recruitment-toggle' });
      }
      if (action.key === 'staff' || action.key === 'marketing') {
        if (g.stadium[action.key] <= 0) return fail('Nothing left to reduce.');
        g.stadium[action.key]--;
      } else {
        const min = action.key === 'coaches' ? 1 : 0;
        if (g.facilities[action.key] <= min) return fail('Already at the minimum. One coach always stays.');
        g.facilities[action.key]--;
      }
      message = 'Operating costs reduced.'; break;
    }
    case 'config': {
      if (!validConfig(action.config)) return fail('Invalid settings. Values must be finite and nonnegative; see limits in the developer notes.');
      g.config = JSON.parse(JSON.stringify(action.config));
      g.league.division = clamp(g.league.division, 1, g.config.divisions);
      message = 'Development settings applied.'; break;
    }
    case 'claim': {
      const m = MILESTONES.find(m => m.id === action.id);
      if (!m || g.claimed.includes(m.id) || !m.eligible(g)) return fail('Milestone not available.');
      g.cash += m.reward; g.claimed.push(m.id); message = `Milestone reward: $${m.reward}.`; break;
    }
    case 'stock': {
      const good = GOODS.find(x => x.key === action.key);
      if (!good || !Number.isSafeInteger(action.amount) || action.amount <= 0) return fail('Invalid stock order.');
      if (stockCapacity(g, good.key) <= 0) return fail(good.kind === 'food' ? 'Build a food stall to store food and drinks.' : 'Build a fan shop to store merchandise.');
      const units = Math.min(action.amount, stockSpace(g, good.key));
      if (units <= 0) return fail(`${good.name} storage is full.`);
      const cost = units * goodBuyPrice(g, good.key);
      if (cost > g.cash + 1e-9) return fail(`Need $${(cost - g.cash).toFixed(2)} more to buy ${units} ${good.name.toLowerCase()}.`);
      g.cash -= cost; g.stock[good.key] += units;
      message = `Bought ${units} ${good.name.toLowerCase()} for $${cost.toFixed(2)}.`; break;
    }
    case 'refill': {
      const plan = refillPlan(g);
      const units = plan.units.reduce((n, x) => n + x.units, 0);
      if (units <= 0) return fail(plan.fullCost <= 0 ? 'All storage is full.' : 'Not enough cash to restock anything.');
      g.cash -= plan.cost;
      for (const x of plan.units) g.stock[x.key] += x.units;
      message = `${plan.complete ? 'Restocked everything' : 'Restocked what cash allows'}: ${units} items for $${plan.cost.toFixed(2)}.`; break;
    }
  }
  organizeTeams(g);
  if (!leagueEligibility(g).eligible) g.league.matchTimer = 0;
  // League (L1): identities for new team slots (same object if unchanged); milestone flags.
  if (g.ls) { g.ls = leagueSyncSlots(g); settleLeagueMilestones(g); }
  return { game: g, message };
}

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------
type AnySave = Record<string, unknown> & { version?: number };
function legacyStadiumOwned(g: Partial<Game>): boolean {
  return STADIUM_KEYS.some(k => typeof g.stadium?.[k] === 'number' && g.stadium[k] > 0)
    || (g.league?.round ?? 0) > 0 || (g.league?.season ?? 1) > 1
    || (g.league?.reports?.length ?? 0) > 0 || (g.league?.history?.length ?? 0) > 0;
}
function officeConfig(c: Partial<Config>) {
  for (const k of ['officePrices', 'officeEffects'] as const) {
    const value = c[k];
    if (value !== undefined && (!value || typeof value !== 'object' || Array.isArray(value))) {
      throw new Error('Saved office settings are invalid. Your stored save has not been overwritten.');
    }
  }
  return {
    officePrices: { ...DEFAULT_CONFIG.officePrices, ...(c.officePrices ?? {}) },
    officeEffects: { ...DEFAULT_CONFIG.officeEffects, ...(c.officeEffects ?? {}) },
  };
}
function migrate(raw: AnySave): Game {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Save data is not a club save. Your stored save has not been overwritten.');
  }
  // version 1 is rebuilt into the version 2 shape here and then goes through
  // every later migration below, exactly like an old version 2 save.
  const v1 = raw.version === 1;
  let g = raw as unknown as Game;
  if (v1) {
    const old = raw as unknown as Omit<Game, 'version'> & { version: 1 };
    const oldConfig = (old.config ?? {}) as Partial<Config>;
    const config = { ...JSON.parse(JSON.stringify(DEFAULT_CONFIG)), ...oldConfig, prices: { ...DEFAULT_CONFIG.prices, ...(oldConfig.prices ?? {}) },
      ...officeConfig(oldConfig) } as Config;
    const fresh = createGame(typeof old.lastSeen === 'number' ? old.lastSeen : 0);
    g = { ...fresh, ...old, version: 2, config, stadiumOwned: old.stadiumOwned ?? legacyStadiumOwned(old as unknown as Game), stadium: fresh.stadium, fans: config.startingFans, campaign: false, sponsorReadyAt: 0, problemStreak: 0, events: [], eventId: 0, rng: fresh.rng } as Game;
    g.league = { ...fresh.league, division: config.divisions, best: config.divisions };
    // The stored v1 config predates every balance revision (fresh's marker must not skip them).
    delete g.balanceRevision;
    // League (L1): a v1 save has no league yet; parseSave creates it from the migrated club.
    if (old.ls === undefined) delete g.ls;
  }
  // Same version, newer build: fill in any settings added since the save was written.
  if (g && typeof g.config === 'object' && g.config) {
    const c = g.config as Partial<Config>;
    g.config = { ...JSON.parse(JSON.stringify(DEFAULT_CONFIG)), ...c, prices: { ...DEFAULT_CONFIG.prices, ...(c.prices ?? {}) },
      ...officeConfig(c),
      goodsBuy: { ...DEFAULT_CONFIG.goodsBuy, ...(c.goodsBuy ?? {}) }, goodsSell: { ...DEFAULT_CONFIG.goodsSell, ...(c.goodsSell ?? {}) },
      goodsDemand: { ...DEFAULT_CONFIG.goodsDemand, ...(c.goodsDemand ?? {}) } } as Config;
  }
  // Scouts were replaced by the SoMe center: owned scout levels carry over as SoMe levels.
  if (g && g.facilities && typeof g.facilities === 'object') {
    const f = g.facilities as Game['facilities'] & { scouts?: number };
    if (f.social === undefined) f.social = typeof f.scouts === 'number' ? f.scouts : 0;
    delete f.scouts;
  }
  if (g && g.config?.prices) delete (g.config.prices as Record<string, unknown>).scout;
  // Virtual food/shop spend was replaced by real stock; drop the retired tunables.
  if (g && g.config) for (const k of ['foodSpend', 'shopSpend', 'shopShare', 'stockCostShare']) delete (g.config as Record<string, unknown>)[k];
  // Stock arrived later: older saves start with empty storage (never free goods).
  if (g && (g.stock === undefined || typeof g.stock !== 'object')) g.stock = emptyStock();
  else if (g) g.stock = { ...emptyStock(), ...g.stock };
  // Existing seniors keep identity and level; they start their career clock at the entry age.
  if (g && Array.isArray(g.players)) for (const p of g.players) if (p && p.department === 4 && p.age === undefined) p.age = (g.config?.seniorStartAge ?? DEFAULT_CONFIG.seniorStartAge);
  if (g && g.shopReceiptIds === undefined) g.shopReceiptIds = [];
  if (g && g.testAdClaimedAt === undefined) g.testAdClaimedAt = 0;
  if (g && g.cashShopRateHistory === undefined) g.cashShopRateHistory = [];
  if (g && g.stadiumOwned === undefined) g.stadiumOwned = legacyStadiumOwned(g);
  if (g && g.offices === undefined) g.offices = {};
  if (g && g.recruitmentPaused === undefined) g.recruitmentPaused = false;
  if (g && g.clockDebtSeconds === undefined) g.clockDebtSeconds = 0;
  // rescueRecruitAt stays optional (absent = never used); nothing to add for older saves.
  // Balance revisions: move stored values that still equal an old default to the new
  // default, once per save. Custom (developer) values are left untouched.
  if (g && g.config && typeof g.config === 'object' && (g.balanceRevision === undefined || (Number.isSafeInteger(g.balanceRevision) && g.balanceRevision >= 0 && g.balanceRevision < BALANCE_REVISION))) {
    const from = g.balanceRevision ?? 0;
    for (const m of BALANCE_MIGRATIONS) if (m.revision > from && g.config[m.key] === m.from) g.config[m.key] = m.to;
    g.balanceRevision = BALANCE_REVISION;
  }
  // A v1 league is rebuilt from scratch once the club and squad are migrated.
  if (v1 && Array.isArray(g.players)) newSeason(g);
  return g;
}
export function parseSave(raw: string): Game {
  const g = migrate(JSON.parse(raw) as AnySave);
  const natural = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
  const bad = (m: string) => { throw new Error(`${m} Your stored save has not been overwritten.`); };
  if (!g || g.version !== 2) bad('Save data is from an unsupported version.');
  // Offices added by a newer build are kept untouched (so that build can read them
  // back) and ignored here; known offices must still be plain booleans.
  if (!g.offices || typeof g.offices !== 'object' || Array.isArray(g.offices)
    || Object.entries(g.offices).some(([k, v]) => OFFICE_KEYS.includes(k as OfficeKey) && typeof v !== 'boolean')
    || typeof g.recruitmentPaused !== 'boolean') bad('Office ownership is invalid.');
  if (!Number.isFinite(g.cash) || !Number.isFinite(g.lastSeen) || !natural(g.nextId) || !Number.isFinite(g.activeSeconds) || g.activeSeconds < 0 || !Number.isFinite(g.recruitProgress) || g.recruitProgress < 0
    || !Number.isFinite(g.clockDebtSeconds) || g.clockDebtSeconds < 0 || g.clockDebtSeconds > MAX_CLOCK_DEBT_SECONDS
    || (g.wageCurveFrom !== undefined && !natural(g.wageCurveFrom))
    || (g.daily !== undefined && (!g.daily || typeof g.daily !== 'object' || Array.isArray(g.daily) || !natural(g.daily.lastDay) || !natural(g.daily.streak) || g.daily.streak < 1 || g.daily.streak > 7))
    || !validMgr(g.mgr)
    || (g.rescueRecruitAt !== undefined && (!Number.isFinite(g.rescueRecruitAt) || g.rescueRecruitAt < 0))
    || (g.balanceRevision !== undefined && !natural(g.balanceRevision))) bad('Save numbers are invalid.');
  if (!Array.isArray(g.shopReceiptIds) || !g.shopReceiptIds.every((id) => typeof id === 'string' && id.length > 0 && id.length <= 255) || !natural(g.testAdClaimedAt)) bad('Shop history is invalid.');
  if (!Array.isArray(g.cashShopRateHistory) || g.cashShopRateHistory.length > 60 || !g.cashShopRateHistory.every((sample) => sample && Number.isFinite(sample.activeSeconds) && sample.activeSeconds >= 0 && sample.activeSeconds <= g.activeSeconds && Number.isFinite(sample.netCashPerMinute))) bad('Shop rate history is invalid.');
  if (!g.config || !validConfig(g.config)) bad('Saved settings are invalid.');
  if (!g.club || typeof g.club.name !== 'string' || typeof g.club.shortName !== 'string' || typeof g.club.crest !== 'string' || !/^#[a-f0-9]{6}$/i.test(g.club.primary) || !/^#[a-f0-9]{6}$/i.test(g.club.secondary)) bad('Club identity is invalid.');
  if (!Array.isArray(g.claimed) || !g.claimed.every(s => typeof s === 'string') || !Array.isArray(g.teams) || g.teams.length !== 5 || !g.teams.every(natural) || g.teams[0] < 1 || g.teams[4] > 1 || !Array.isArray(g.unlocked) || g.unlocked.length !== 5 || !g.unlocked.every(v => typeof v === 'boolean') || !g.unlocked[0]) bad('Departments are invalid.');
  if (!g.facilities || !Object.keys(createGame(0).facilities).every(k => natural(g.facilities[k as keyof Game['facilities']]))) bad('Facilities are invalid.');
  if ((g.offices.recruitment && g.facilities.recruitment < 1) || (g.recruitmentPaused && !ownsOffice(g, 'recruitment'))
    || (g.offices.headquarters && OFFICES.some(o => o.key !== 'headquarters' && !ownsOffice(g, o.key)))) bad('Office ownership is inconsistent.');
  if (typeof g.stadiumOwned !== 'boolean' || !g.stadium || !STADIUM_KEYS.every(k => natural(g.stadium[k])) || !natural(g.fans) || typeof g.campaign !== 'boolean' || !Number.isFinite(g.sponsorReadyAt) || !natural(g.problemStreak) || !natural(g.eventId) || !natural(g.rng) || !Array.isArray(g.events)) bad('Stadium data is invalid.');
  const L = g.league;
  if (!L || !natural(L.division) || L.division < 1 || !natural(L.season) || L.season < 1 || !natural(L.round) || !Number.isFinite(L.matchTimer) || L.matchTimer < 0 || !Number.isFinite(L.growth) || L.growth < 1 || !Array.isArray(L.opponents) || L.opponents.length < 2 || !L.opponents.every(o => typeof o.name === 'string' && Number.isFinite(o.strength) && o.strength > 0) || !Array.isArray(L.table) || L.table.length !== L.opponents.length + 1 || L.table.filter(r => r.club).length !== 1 || !Array.isArray(L.reports) || !Array.isArray(L.history) || !natural(L.best) || (L.liftedSeason !== undefined && !natural(L.liftedSeason))) bad('League data is invalid.');
  if (!Array.isArray(g.players) || !g.players.every(p => natural(p.id) && typeof p.name === 'string' && natural(p.department) && p.department < 5 && g.unlocked[p.department] && natural(p.team) && p.team < g.teams[p.department] && natural(p.level) && p.level >= 1) || new Set(g.players.map(p => p.id)).size !== g.players.length || g.players.some(p => p.id >= g.nextId)) bad('Player data is invalid.');
  if ((g.identitySeed !== undefined && !natural(g.identitySeed)) || g.players.some(p => p.nationality !== undefined && !validNationality(p.nationality))) bad('Player identity is invalid.');
  if (count(g, 4) > 25) bad('Senior roster exceeds 25 players.');
  if (!g.players.every(p => p.department !== 4 || (natural(p.age) && (p.age as number) >= 14 && (p.age as number) <= 60 && (p.retiring === undefined || typeof p.retiring === 'boolean')))) bad('Senior careers are invalid.');
  if (!g.stock || !GOODS.every(x => natural(g.stock[x.key]))) bad('Stock is invalid.');
  // Only after validation: never "repair" an invalid save into something writable.
  g.identitySeed ??= identityHash(`legacy-club:${g.club.name}:${g.club.shortName}`);
  migratePlayerIdentities(g.players, g.identitySeed);
  organizeTeams(g);
  liftOpponents(g);
  if (!leagueEligibility(g).eligible) g.league.matchTimer = 0;
  // League (L1): create / migrate / validate / repair / quarantine `ls`. Writes only g.ls and
  // g.lsq and never rejects the save (see game/league/migrate.ts).
  migrateLeagueOnLoad(g, matchSeconds(g));
  return g;
}
