// Synthetic test saves for "Load test save" (test builds only; see
// CLAUDE_REVIEW/testflight/09-load-test-save.md). Dev-only: bundled and run by generate.mjs,
// never imported by the app. Fixed seeds and fictional club/player names; deterministic, so
// re-running produces byte-identical fixtures. Prints JSON { fixtures: [...] } to stdout.
import { advance, createGame, parseSave, type Game } from '../../game/engine';
import { autopilot } from '../../game/sim';
import { playMatchdays } from '../../game/league/hook';
import { clubWith, PERIOD } from '../../game/league/testSupport';

/** Fixed wall clock for every fixture (the loader re-stamps lastSeen on import). */
const T0 = 1_700_000_000_000;
type Fixture = { id: string; label: string; save: Game };
const out: Fixture[] = [];
const club = (g: Game, name: string, shortName: string, primary: string, secondary: string): Game =>
  ({ ...g, club: { ...g.club, name, shortName, primary, secondary } });
/** Plays `seconds` of active time in 60 s ticks with the greedy autopilot (an engaged player). */
function played(g: Game, seconds: number, step = 60): Game {
  let x = g;
  for (let t = 0; t < seconds; t += step) x = advance(autopilot(x), Math.min(step, seconds - t));
  return x;
}
/** Purchases never travel in a fixture (the loader strips them again anyway). */
const clean = (g: Game): Game => ({ ...g, shopReceiptIds: [], testAdClaimedAt: 0, lastSeen: T0 + Math.round(g.activeSeconds * 1000), clockDebtSeconds: 0 });

// 1. Early: a new club after 10 minutes of active play.
out.push({ id: 'early-10min', label: 'Early game (10 min)', save: clean(played(club(createGame(T0), 'Testbridge Rovers', 'TBR', '#2E5EAA', '#FFFFFF'), 600)) });

// 2. 10 hours of active play with the autopilot.
out.push({ id: 'mid-10h', label: 'Mid game (10 h)', save: clean(played(club(createGame(T0 + 1), 'Testbridge Rovers', 'TBR', '#7A2E8E', '#FFD466'), 10 * 3600, 300)) });

// 3. 1,000 hours of active play (12,000 matchday periods of 300 s).
out.push({ id: 'late-1000h', label: 'Late game (1,000 h)', save: clean(played(club(createGame(T0 + 2), 'Testbridge Rovers', 'TBR', '#B23A3A', '#F2F2F2'), 1000 * 3600, 300)) });

// 4./5. Large clubs: 60 and 100 youth teams (15 / 25 per youth department) + Senior,
// as in the QA stress runs, with a season and a half of league matchdays played.
for (const [teams, seed] of [[60, 160], [100, 200]] as const) {
  const per = teams / 4;
  let g = club(clubWith(seed, [10 * per, 15 * per, 15 * per, 20 * per, 25], { senior: true }), 'Testbridge Rovers', 'TBR', '#147D50', '#FFD466');
  g = { ...g, ls: playMatchdays(g, 18) };
  for (let i = 0; i < 6; i++) g = advance(g, PERIOD);
  g = { ...g, cash: Math.max(g.cash, 2_500_000) };
  out.push({ id: `teams-${teams}`, label: `${teams} youth teams + Senior`, save: clean(g) });
}

// Every fixture must survive the real loader (migrations + validation) unchanged.
for (const f of out) {
  const raw = JSON.stringify(f.save);
  const again = JSON.stringify(parseSave(raw));
  if (again !== raw) throw new Error(`${f.id}: parseSave round trip changed the save`);
}
process.stdout.write(JSON.stringify({ fixtures: out.map(f => ({ id: f.id, label: f.label, raw: JSON.stringify(f.save) })) }));
