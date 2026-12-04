// Design baseline: game states for capture. Bundled with esbuild and run by capture.mjs.
// Uses the committed test-save fixtures (artifacts/club-empire/testtools/fixtures) where they
// exist and builds the missing ~1 h and ~100 h states with the SAME method as
// artifacts/club-empire/scripts/test-saves/saves.ts (greedy autopilot, fixed seeds).
// Prints JSON { states: { id: rawSave | null } } to stdout.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { advance, createGame, matchSeconds, parseSave, type Game } from '../../../../artifacts/club-empire/game/engine';
import { autopilot } from '../../../../artifacts/club-empire/game/sim';

const T0 = 1_700_000_000_000;
const fixtures = join(process.cwd(), 'testtools/fixtures');
const club = (g: Game, name: string, shortName: string, primary: string, secondary: string): Game =>
  ({ ...g, club: { ...g.club, name, shortName, primary, secondary } });
function played(g: Game, seconds: number, step = 60): Game {
  let x = g;
  for (let t = 0; t < seconds; t += step) x = advance(autopilot(x), Math.min(step, seconds - t));
  return x;
}
const clean = (g: Game): Game => ({ ...g, shopReceiptIds: [], testAdClaimedAt: 0, lastSeen: T0 + Math.round(g.activeSeconds * 1000), clockDebtSeconds: 0 });
const fixture = (id: string) => JSON.stringify(parseSave(readFileSync(join(fixtures, `${id}.json`), 'utf8')));

const states: Record<string, string | null> = {
  fresh: null,
  'early-10min': fixture('early-10min'),
  'h1': JSON.stringify(clean(played(club(createGame(T0 + 3), 'Testbridge Rovers', 'TBR', '#2E5EAA', '#FFFFFF'), 3600, 60))),
  'mid-10h': fixture('mid-10h'),
  'h100': JSON.stringify(clean(played(club(createGame(T0 + 4), 'Testbridge Rovers', 'TBR', '#1F6E8C', '#FFFFFF'), 100 * 3600, 300))),
  'late-1000h': fixture('late-1000h'),
  'teams-60': fixture('teams-60'),
};
/** Same as scripts/screenshot-harness/saves.ts matchdaySoon: next shared matchday `sec` s ahead (banner). */
function matchdaySoon(raw: string, sec: number): string {
  const x = JSON.parse(raw) as Game;
  if (x.stadiumOwned && x.players.filter(p => p.department === 4).length >= 11) x.league.matchTimer = matchSeconds(x) - sec;
  if (x.ls) x.ls.cal.next = x.activeSeconds + sec;
  return JSON.stringify(x);
}
states['mid-10h-matchday'] = matchdaySoon(states['mid-10h']!, 3);
states['early-10min-matchday'] = matchdaySoon(states['early-10min']!, 3);
process.stdout.write(JSON.stringify({ states }));
