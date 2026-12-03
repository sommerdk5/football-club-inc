// Synthetic saves for the screenshot harness (dev only). Fictional clubs; deterministic.
// Bundled and run by run.mjs; prints JSON { scenarios: [...] } to stdout.
import { advance, createGame, matchSeconds, type Game, type Player } from '../../game/engine';
import { clubWith, playActive } from '../../game/league/testSupport';

type Shot = { name: string; route: string; note: string; wait?: number; fullPage?: boolean };
type Scenario = { key: string; save: Game; shots: Shot[] };
const out: Scenario[] = [];
const club = (g: Game, name: string, shortName: string, primary: string, secondary: string): Game => ({ ...g, club: { ...g.club, name, shortName, primary, secondary } });
const idOf = (g: Game, d: number, s: number) => g.ls!.teams.find(t => t.d === d && t.s === s && t.x === undefined)!.id;
/** Puts the next shared matchday `sec` seconds ahead so the harness catches the live banner. */
function matchdaySoon(g: Game, sec: number): Game {
  const x = JSON.parse(JSON.stringify(g)) as Game;
  if (x.stadiumOwned && x.players.filter(p => p.department === 4).length >= 11) x.league.matchTimer = matchSeconds(x) - sec;
  x.ls!.cal.next = x.activeSeconds + sec;
  return x;
}

// 1. Early game: a new club, only Children A (7 players), three matchdays played.
{
  let g = club(createGame(1_700_000_000_000), 'Harbourside FC', 'HAR', '#2E5EAA', '#FFFFFF');
  const more: Player[] = [6, 7].map(id => ({ id, name: id === 6 ? 'Ola Westgaard' : 'Theo Brannick', nationality: 'ZZ', department: 0, team: 0, level: 2 }));
  g = { ...g, players: [...g.players, ...more], nextId: 8, cash: 84 };
  g = playActive(g, 3);
  out.push({ key: 'early', save: g, shots: [
    { name: '01-early-matchday-hub', route: '/league', note: 'Early game: only Children A, no chips/grouping, Grow the matchday' },
    { name: '02-early-club-hud', route: '/', note: 'Club tab: HUD pill MATCHDAY n · m:ss, kicker CHILDREN A · DIV 5' },
  ] });
  out.push({ key: 'early-banner', save: matchdaySoon(g, 3), shots: [
    { name: '03-early-banner', route: '/', note: 'Matchday banner with a single result', wait: 6000 },
  ] });
}

// 2. Mid game (~10 h of matchdays): Senior + 3 ladder teams per youth department.
{
  let g = club(clubWith(9, [26, 40, 34, 52, 20], { senior: true }), 'Harbourside FC', 'HAR', '#2E5EAA', '#FFFFFF');
  for (let i = 0; i < 116; i++) g = advance(g, 300);
  g = { ...g, cash: Math.max(g.cash, 48_600) };
  out.push({ key: 'mid', save: g, shots: [
    { name: '04-mid-matchday-hub', route: '/league', note: 'Mid game (~10 h): all results, collapsed per department' },
    { name: '06-mid-trophies', route: '/league?view=trophies', note: 'Trophy cabinet + record book' },
    { name: '07-mid-department-youth', route: '/squad?department=1', note: 'Squad › Youth: League card, tables, next match' },
    { name: '08-mid-team-youth-a', route: `/team/${idOf(g, 1, 0)}`, note: 'Team page Youth A' },
    { name: '09-mid-team-senior', route: `/team/${idOf(g, 4, 0)}`, note: 'Team page Senior' },
  ] });
  out.push({ key: 'mid-banner', save: matchdaySoon(g, 3), shots: [
    { name: '05-mid-matchday-banner', route: '/', note: 'One banner per matchday: W/D/L, headline, consequence, Senior money only', wait: 6000 },
  ] });
}

// 3. Walkover risk: Youth B short after two players moved up.
{
  const promo = createGame(1).config.promotion;
  let g = club(clubWith(21, [12, 23, 8, 0, 0], { level: (d, i) => (d === 1 ? (i < 2 ? promo[1] : promo[0] + 1) : d === 2 ? promo[1] + 1 : 2 + (i % 2)) }), 'Harbourside FC', 'HAR', '#2E5EAA', '#FFFFFF');
  g = { ...g, unlocked: [true, true, true, false, false] };
  g = playActive(g, 4);
  const ready = g.players.filter(p => p.department === 1 && p.level >= promo[1]).map(p => p.id);
  g = { ...g, players: g.players.map(p => (ready.includes(p.id) ? { ...p, department: 2 } : p)) };
  out.push({ key: 'walkover', save: g, shots: [
    { name: '10-walkover-department-youth', route: '/squad?department=1', note: 'Walkover risk card on Squad › Youth (Youth B 6/8)' },
  ] });
}

// 4. Large club: 60+ teams (A7 at scale).
{
  let g = club(clubWith(33, [150, 240, 240, 300, 22], { senior: true }), 'Harbourside FC', 'HAR', '#2E5EAA', '#FFFFFF');
  for (let i = 0; i < 24; i++) g = advance(g, 300);
  g = { ...g, cash: Math.max(g.cash, 2_400_000) };
  out.push({ key: 'large', save: g, shots: [
    { name: '11-large-matchday-hub', route: '/league', note: `Large club (${g.ls!.teams.filter(t => t.x === undefined).length} teams): collapsed list <= 12 rows` },
    { name: '12-large-department-academy', route: '/squad?department=3', note: 'Department card with many teams' },
  ] });
}

process.stdout.write(JSON.stringify(out.map(s => ({ key: s.key, save: JSON.stringify(s.save), shots: s.shots }))));
