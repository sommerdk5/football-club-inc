import { Config, DEFAULT_CONFIG } from './config';

export type Player = { id: number; name: string; department: number; team: number; level: number };
export type Game = {
  version: 1;
  club: { name: string; shortName: string; primary: string; secondary: string; crest: string };
  cash: number; players: Player[]; teams: number[]; unlocked: boolean[];
  facilities: { coaches: number; balls: number; equipment: number; lockers: number; pitch: number; clubhouse: number; recruitment: number; scouts: number };
  claimed: string[]; activeSeconds: number; recruitProgress: number; lastSeen: number; nextId: number; config: Config;
};
export type Action =
  | { type: 'recruit' }
  | { type: 'buy'; key: keyof Game['facilities'] }
  | { type: 'team' | 'unlock'; department: number }
  | { type: 'upgrade'; ids: number[]; amount: 1 | 5 | 10 | 'max' }
  | { type: 'promote'; ids: number[] }
  | { type: 'sell'; id: number }
  | { type: 'downsize'; key: 'coaches' | 'scouts' | 'recruitment' }
  | { type: 'club'; club: Game['club'] }
  | { type: 'config'; config: Config }
  | { type: 'claim'; id: string };
const names = ['Alex', 'Jamie', 'Morgan', 'Charlie', 'Sam', 'Taylor', 'Jordan', 'Riley', 'Casey', 'Robin', 'Avery', 'Drew', 'Ellis', 'Frankie', 'Kai'];
const clone = (g: Game): Game => JSON.parse(JSON.stringify(g));
export function createGame(now = Date.now()): Game {
  return {
    version: 1, club: { name: 'Evergreen FC', shortName: 'EFC', primary: '#147D50', secondary: '#FFD466', crest: 'shield' },
    cash: 25, players: Array.from({ length: 5 }, (_, i) => ({ id: i + 1, name: names[i], department: 0, team: 0, level: 1 })),
    teams: [1, 0, 0, 0, 0], unlocked: [true, false, false, false, false],
    facilities: { coaches: 1, balls: 5, equipment: 5, lockers: 1, pitch: 1, clubhouse: 1, recruitment: 0, scouts: 0 },
    claimed: [], activeSeconds: 0, recruitProgress: 0, lastSeen: now, nextId: 6,
    config: JSON.parse(JSON.stringify(DEFAULT_CONFIG)),
  };
}
export const count = (g: Game, d?: number) => g.players.filter(p => d === undefined || p.department === d).length;
export const teamCount = (g: Game, d: number, team: number) => g.players.filter(p => p.department === d && p.team === team).length;
export function capacities(g: Game) {
  const f = g.facilities;
  const values = { coaches: f.coaches * 5, balls: f.balls, equipment: f.equipment, lockers: f.lockers * 10, pitch: f.pitch * 10, clubhouse: f.clubhouse * 10 };
  return { ...values, total: Math.min(...Object.values(values), g.teams.reduce((n, t, d) => n + t * g.config.teamSize[d], 0)) };
}
export function economy(g: Game) {
  const c = g.config, f = g.facilities;
  const income = g.players.reduce((n, p) => n + c.fees[p.department], 0);
  const wages = f.coaches * c.coachWage + g.players.reduce((n, p) => n + (p.department === 4 ? p.level * c.seniorWage : 0), 0);
  const maintenance = g.players.length * c.maintenancePerPlayer;
  // Permanent capacity upgrades do not add unavoidable debt traps. Optional
  // recruitment services can always be closed without paying a fee.
  const upkeep = c.facilityUpkeep * (1 + f.recruitment + f.scouts);
  const expenses = wages + maintenance + upkeep;
  return { income, wages, maintenance, upkeep, expenses, net: income - expenses };
}
const facilityPriceKey = { coaches: 'coach', balls: 'balls', equipment: 'equipment', lockers: 'locker', pitch: 'pitch', clubhouse: 'clubhouse', recruitment: 'recruitment', scouts: 'scout' } as const;
export function price(g: Game, key: keyof Config['prices']) {
  const fkey = (Object.keys(facilityPriceKey) as (keyof Game['facilities'])[]).find(k => facilityPriceKey[k] === key);
  const level = fkey ? g.facilities[fkey] : 0;
  // Balls and equipment are individually priced, with bundles of five.
  const exponent = key === 'balls' || key === 'equipment' ? Math.max(0, level / 5 - 1) : Math.max(0, level - 1);
  return Math.ceil(g.config.prices[key] * Math.pow(g.config.costGrowth, exponent));
}
export const upgradeCost = (g: Game, p: Player) => Math.ceil(g.config.upgradeBase[p.department] * Math.pow(g.config.upgradeGrowth, p.level - 1));
export const saleValue = (g: Game, p: Player) => p.department === 4 ? Math.floor(p.level * g.config.transferPerLevel) : 0;
function teamWithSpace(g: Game, d: number) {
  for (let i = 0; i < g.teams[d]; i++) if (teamCount(g, d, i) < g.config.teamSize[d]) return i;
  return -1;
}
function recruitReason(g: Game) {
  if (count(g) >= capacities(g).total) return 'Capacity reached. Expand coaches, balls, equipment, changing rooms, pitch or clubhouse.';
  if (teamWithSpace(g, 0) < 0) return 'Children teams are full. Add another team.';
  return '';
}
function addRecruit(g: Game) {
  const id = g.nextId++;
  g.players.push({ id, name: `${names[(id - 1) % names.length]} ${Math.floor((id - 1) / names.length) + 1}`, department: 0, team: teamWithSpace(g, 0), level: 1 });
}
export const recruitInterval = (g: Game) => Math.max(1, g.config.recruitSeconds / Math.max(1, g.facilities.recruitment + g.facilities.scouts));
export function advance(input: Game, seconds: number, offline = false): Game {
  const g = clone(input);
  let remaining = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  if (offline) remaining = Math.min(remaining, Math.min(4, g.config.offlineHours) * 3600);
  if (!offline) g.activeSeconds += remaining;
  // Event-based accounting charges the old roster until the instant a recruit
  // arrives. Offline recruitment also consumes fees and obeys every capacity.
  let iterations = 0;
  while (remaining > 0 && iterations++ < 20000) {
    const auto = g.facilities.recruitment > 0 && !recruitReason(g);
    const interval = recruitInterval(g);
    const step = auto ? Math.min(remaining, Math.max(0, interval - g.recruitProgress)) : remaining;
    g.cash += economy(g).net * step / 60;
    if (auto) g.recruitProgress += step;
    remaining -= step;
    if (auto && g.recruitProgress + 1e-8 >= interval) {
      g.recruitProgress = 0;
      if (g.cash >= g.config.recruitCost && g.cash >= 0) { g.cash -= g.config.recruitCost; addRecruit(g); }
    }
    if (!auto) g.recruitProgress = 0;
  }
  return g;
}
export function reconcile(g: Game, now: number) {
  const clockChanged = now < g.lastSeen;
  const seconds = Math.min(Math.max(0, (now - g.lastSeen) / 1000), Math.min(4, g.config.offlineHours) * 3600);
  const game = advance(g, seconds, true);
  // Never move the high-water mark backwards: moving the wall clock back and
  // restoring it cannot replay an already paid offline interval.
  game.lastSeen = Math.max(g.lastSeen, now);
  return { game, seconds, amount: game.cash - g.cash, clockChanged };
}
export const MILESTONES = [
  { id: 'first-level', title: 'First steps', description: 'Train any player to level 2.', reward: 5, eligible: (g: Game) => g.players.some(p => p.level >= 2) },
  { id: 'ten-players', title: 'A proper club', description: 'Have 10 players at once.', reward: 20, eligible: (g: Game) => count(g) >= 10 },
  { id: 'youth', title: 'The next generation', description: 'Open the Youth department.', reward: 30, eligible: (g: Game) => g.unlocked[1] },
  { id: 'academy', title: 'School of football', description: 'Open the Academy department.', reward: 100, eligible: (g: Game) => g.unlocked[3] },
  { id: 'senior', title: 'The big stage', description: 'Promote a Senior player.', reward: 200, eligible: (g: Game) => count(g, 4) > 0 },
];
function validConfig(c: Config) {
  const defaults = DEFAULT_CONFIG;
  for (const key of Object.keys(defaults) as (keyof Config)[]) {
    const v = c[key], original = defaults[key];
    if (Array.isArray(original)) {
      if (!Array.isArray(v) || v.length !== original.length || !v.every(n => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1e9)) return false;
    } else if (typeof original === 'number') {
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1e9) return false;
    } else if (!v || typeof v !== 'object' || Object.keys(defaults.prices).some(k => !Number.isFinite((v as Config['prices'])[k as keyof Config['prices']]) || (v as Config['prices'])[k as keyof Config['prices']] < 0)) return false;
  }
  return c.teamSize.every(n => Number.isInteger(n) && n > 0 && n <= 1000) && c.promotion.every(n => Number.isInteger(n) && n >= 1) && c.upgradeGrowth >= 1 && c.costGrowth >= 1 && c.recruitSeconds >= 1 && c.offlineHours <= 4;
}
export function act(input: Game, action: Action): { game: Game; message: string } {
  const g = clone(input);
  const fail = (message: string) => ({ game: input, message });
  const pay = (cost: number) => {
    if (!Number.isFinite(cost) || g.cash < 0 || g.cash < cost) return false;
    g.cash -= cost; return true;
  };
  let message = '';
  switch (action.type) {
    case 'club': {
      const club = action.club;
      if (!club.name.trim() || !club.shortName.trim() || club.name.length > 32 || club.shortName.length > 5 || !/^#[a-f0-9]{6}$/i.test(club.primary) || !/^#[a-f0-9]{6}$/i.test(club.secondary)) return fail('Choose a club name, 1–5 letter abbreviation and colors.');
      g.club = { ...club, name: club.name.trim(), shortName: club.shortName.trim().toUpperCase() }; message = 'Club identity saved.'; break;
    }
    case 'recruit': {
      const reason = recruitReason(g); if (reason) return fail(reason);
      // A free grassroots restart is not a purchase and works in debt.
      const rescue = g.players.length === 0;
      if (!rescue && !pay(g.config.recruitCost)) return fail('Not enough cash. Purchases are blocked while in debt.');
      addRecruit(g); message = rescue ? 'Free grassroots recruit joined. Membership income helps repay debt.' : 'A level 1 player joined Children.'; break;
    }
    case 'buy': {
      if (!(action.key in facilityPriceKey)) return fail('Unknown facility.');
      if (action.key === 'scouts' && !g.facilities.recruitment) return fail('Build a recruitment center first.');
      const cost = price(g, facilityPriceKey[action.key]);
      if (!pay(cost)) return fail('Not enough cash. Purchases are blocked while in debt.');
      g.facilities[action.key] += action.key === 'balls' || action.key === 'equipment' ? 5 : 1;
      message = 'Club facilities expanded.'; break;
    }
    case 'team': {
      const d = action.department;
      if (!g.unlocked[d]) return fail('Open this department first.');
      if (d === 4) return fail('Only one Senior team is allowed.');
      if (g.teams.reduce((n, t) => n + t, 0) >= g.facilities.pitch) return fail('Upgrade the pitch to support another team.');
      if (!pay(Math.ceil(g.config.prices.team * Math.pow(g.config.costGrowth, g.teams[d] - 1)))) return fail('Not enough cash.');
      g.teams[d]++; message = 'New team created.'; break;
    }
    case 'unlock': {
      const d = action.department;
      if (d < 1 || d > 4 || g.unlocked[d] || !g.unlocked[d - 1]) return fail('Unlock departments in order.');
      if (!g.players.some(p => p.department === d - 1 && p.level >= g.config.promotion[d - 1])) return fail(`A player at level ${g.config.promotion[d - 1]} in the previous department is required.`);
      const usedTeams = g.teams.reduce((n, t) => n + t, 0);
      if (g.facilities.clubhouse < d + 1 || g.facilities.lockers < d + 1 || g.facilities.pitch <= usedTeams) return fail(`Requires clubhouse and changing rooms level ${d + 1}, plus one free pitch team slot.`);
      if (!pay(Math.ceil(g.config.prices.department * Math.pow(4, d - 1)))) return fail('Not enough cash.');
      g.unlocked[d] = true; g.teams[d] = 1; message = 'New department opened with its first team.'; break;
    }
    case 'upgrade': {
      if (count(g) > capacities(g).total) return fail('Restore capacity before training.');
      const selected = new Set(action.ids);
      let levels = 0, rounds = action.amount === 'max' ? 10000 : action.amount;
      if (![1, 5, 10, 'max'].includes(action.amount)) return fail('Invalid upgrade amount.');
      while (rounds-- > 0 && levels < 10000) {
        let changed = false;
        for (const p of g.players) {
          if (!selected.has(p.id) || (p.department < 4 && p.level >= g.config.promotion[p.department])) continue;
          if (pay(upgradeCost(g, p))) { p.level++; levels++; changed = true; }
        }
        if (!changed) break;
      }
      if (!levels) return fail('No affordable upgrades. Players at the department limit must be promoted.');
      message = `Trained ${levels} player level${levels === 1 ? '' : 's'}.`; break;
    }
    case 'promote': {
      let promoted = 0;
      const ids = new Set(action.ids);
      for (const p of g.players) {
        const d = p.department + 1;
        if (!ids.has(p.id) || d > 4 || !g.unlocked[d] || p.level < g.config.promotion[d - 1]) continue;
        const team = teamWithSpace(g, d);
        if (team < 0 || count(g) > capacities(g).total) continue;
        p.department = d; p.team = team; promoted++;
      }
      if (!promoted) return fail('No eligible players with room in an unlocked next department.');
      message = `Promoted ${promoted} player${promoted === 1 ? '' : 's'}.`; break;
    }
    case 'sell': {
      const p = g.players.find(p => p.id === action.id);
      if (!p) return fail('Player not found.');
      const value = saleValue(g, p);
      g.cash += value;
      g.players = g.players.filter(player => player.id !== action.id);
      message = p.department === 4 ? `Player sold for $${value}.` : 'Player released. No transfer income for juniors.'; break;
    }
    case 'downsize': {
      const min = action.key === 'coaches' ? 1 : 0;
      if (g.facilities[action.key] <= min) return fail('Already at the minimum. One coach is retained for grassroots recovery.');
      if (action.key === 'recruitment' && g.facilities.scouts > 0) return fail('Release scouts before closing recruitment.');
      g.facilities[action.key]--; message = 'Operating costs reduced. Existing players stay; capacity may block training and recruitment.'; break;
    }
    case 'config': {
      if (!validConfig(action.config)) return fail('Invalid settings. Use finite, nonnegative values; positive team sizes, recruitment interval, and growth ≥ 1. Offline cap ≤ 4 hours.');
      g.config = clone({ ...g, config: action.config }).config; message = 'Development settings applied.'; break;
    }
    case 'claim': {
      const m = MILESTONES.find(m => m.id === action.id);
      if (!m || g.claimed.includes(m.id) || !m.eligible(g)) return fail('Milestone not available.');
      g.cash += m.reward; g.claimed.push(m.id); message = `Milestone reward: $${m.reward}.`; break;
    }
  }
  return { game: g, message };
}
export function simulate(g: Game, minutes: number) {
  const result = advance(g, Math.min(60 * 24 * 365, Math.max(0, minutes)) * 60);
  return { cash: result.cash, net: economy(result).net, players: count(result) };
}
export function parseSave(raw: string): Game {
  const g = JSON.parse(raw) as Game;
  const natural = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
  if (!g || g.version !== 1 || !Number.isFinite(g.cash) || !Number.isFinite(g.lastSeen) || !natural(g.nextId) || !Number.isFinite(g.activeSeconds) || g.activeSeconds < 0 || !Number.isFinite(g.recruitProgress) || g.recruitProgress < 0 || !g.config || !validConfig(g.config) || !g.club || typeof g.club.name !== 'string' || typeof g.club.shortName !== 'string' || typeof g.club.crest !== 'string' || !/^#[a-f0-9]{6}$/i.test(g.club.primary) || !/^#[a-f0-9]{6}$/i.test(g.club.secondary) || !Array.isArray(g.players) || !Array.isArray(g.claimed) || !g.claimed.every(s => typeof s === 'string') || !Array.isArray(g.teams) || g.teams.length !== 5 || !g.teams.every(natural) || g.teams[0] < 1 || g.teams[4] > 1 || !Array.isArray(g.unlocked) || g.unlocked.length !== 5 || !g.unlocked.every(v => typeof v === 'boolean') || !g.unlocked[0] || !g.facilities || !Object.keys(createGame(0).facilities).every(k => natural(g.facilities[k as keyof Game['facilities']]))) throw new Error('Save data is invalid or from an unsupported version. Your stored save has not been overwritten.');
  if (!g.players.every(p => natural(p.id) && typeof p.name === 'string' && natural(p.department) && p.department < 5 && g.unlocked[p.department] && natural(p.team) && p.team < g.teams[p.department] && natural(p.level) && p.level >= 1) || new Set(g.players.map(p => p.id)).size !== g.players.length || g.players.some(p => p.id >= g.nextId)) throw new Error('Invalid player data. Original save retained.');
  return g;
}
