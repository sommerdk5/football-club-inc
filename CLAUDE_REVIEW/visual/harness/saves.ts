// Synthetic, fictional saves for 4 visual stages + matchday variants. Dev-only research harness.
import { createGame, parseSave, matchSeconds, type Game, type Player } from '../../../artifacts/club-empire/game/engine';
import { OFFICE_KEYS } from '../../../artifacts/club-empire/game/offices';

type Spec = { key: string; division: number; fans: number; unlocked: number; teams: number[]; perTeam: number[]; seniors: number;
  fac: Partial<Game['facilities']>; stadium?: Partial<Game['stadium']>; offices: string[]; primary: string; secondary: string; name: string; short: string; crest: string };
function build(s: Spec, matchday = false): Game {
  const g = createGame(1_700_000_000_000);
  g.club = { name: s.name, shortName: s.short, primary: s.primary, secondary: s.secondary, crest: s.crest };
  g.unlocked = [0, 1, 2, 3, 4].map(d => d < s.unlocked);
  g.teams = [0, 1, 2, 3, 4].map(d => (d < s.unlocked ? (d === 4 ? 1 : s.teams[d] ?? 1) : 0));
  const players: Player[] = [];
  let id = 1;
  for (let d = 0; d < 4; d++) if (g.unlocked[d]) for (let t = 0; t < g.teams[d]; t++) for (let i = 0; i < (s.perTeam[d] ?? 5); i++)
    players.push({ id, name: `Player ${id}`, nationality: 'ZZ', department: d, team: t, level: 1 + d * 3, ...(id++, {}) });
  if (g.unlocked[4]) for (let i = 0; i < s.seniors; i++) players.push({ id, name: `Senior ${id}`, nationality: 'ZZ', department: 4, team: 0, level: 20, age: 22, ...(id++, {}) });
  g.players = players; g.nextId = id;
  g.facilities = { ...g.facilities, coaches: Math.ceil(players.length / 5) + 1, balls: players.length + 5, equipment: players.length + 5, ...s.fac };
  const need = Math.ceil(players.length / 10) + 1;
  g.facilities.lockers = Math.max(g.facilities.lockers, need); g.facilities.pitch = Math.max(g.facilities.pitch, need); g.facilities.clubhouse = Math.max(g.facilities.clubhouse, need);
  if (s.stadium) { g.stadiumOwned = true; g.stadium = { ...g.stadium, ...s.stadium }; }
  g.offices = Object.fromEntries(s.offices.map(k => [k, true]));
  g.fans = s.fans; g.cash = 1e6; g.league.division = s.division; g.league.best = s.division;
  if (matchday) g.league.matchTimer = matchSeconds(g) - 20;
  return parseSave(JSON.stringify(g)); // validated by the real engine
}
const specs: Spec[] = [
  { key: '1-grassroots', division: 20, fans: 20, unlocked: 1, teams: [1], perTeam: [7], seniors: 0, fac: { pitch: 1, clubhouse: 1, lockers: 1 }, offices: [], name: 'Harbourside FC', short: 'HAR', primary: '#4F7CFF', secondary: '#FFFBF0', crest: 'shield' },
  { key: '2-regional', division: 14, fans: 1800, unlocked: 5, teams: [2, 1, 1, 1], perTeam: [8, 8, 6, 6], seniors: 14, fac: { pitch: 6, clubhouse: 3, lockers: 4, recruitment: 1, social: 1 },
    stadium: { north: 2, south: 2, east: 1, west: 1, toilets: 1, food: 1, shop: 1, parking: 2, staff: 1 }, offices: ['recruitment', 'hr', 'finance'], name: 'Harbourside FC', short: 'HAR', primary: '#4F7CFF', secondary: '#FFFBF0', crest: 'shield' },
  { key: '3-national', division: 7, fans: 45000, unlocked: 5, teams: [3, 3, 2, 3], perTeam: [9, 12, 12, 15], seniors: 22, fac: { pitch: 14, clubhouse: 7, lockers: 8, recruitment: 4, social: 5 },
    stadium: { north: 7, south: 6, east: 6, west: 6, vip: 2, toilets: 4, food: 4, shop: 5, parking: 6, staff: 4, marketing: 3 }, offices: ['recruitment', 'hr', 'finance', 'scouting', 'maintenance', 'marketing', 'sponsorship'], name: 'Harbourside FC', short: 'HAR', primary: '#4F7CFF', secondary: '#FFFBF0', crest: 'shield' },
  { key: '4-international', division: 1, fans: 280000, unlocked: 5, teams: [8, 8, 6, 8], perTeam: [10, 15, 15, 20], seniors: 25, fac: { pitch: 60, clubhouse: 16, lockers: 20, recruitment: 10, social: 14 },
    stadium: { north: 16, south: 14, east: 14, west: 14, vip: 8, toilets: 10, food: 12, shop: 14, parking: 14, staff: 10, marketing: 10 }, offices: [...OFFICE_KEYS], name: 'Harbourside FC', short: 'HAR', primary: '#4F7CFF', secondary: '#FFFBF0', crest: 'shield' },
];
const out = specs.map(s => ({ key: s.key, save: JSON.stringify(build(s)) }));
out.push({ key: '3-national-matchday', save: JSON.stringify(build(specs[2], true)) });
out.push({ key: '4-international-redclub', save: JSON.stringify(build({ ...specs[3], name: 'Crownhill Athletic', short: 'CRA', primary: '#E4482F', secondary: '#14213D', crest: 'round' })) });
console.log(JSON.stringify(out));
