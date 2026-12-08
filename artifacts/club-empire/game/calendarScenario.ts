// WP05 check support (not imported by the app): one deterministic play-through per seed whose
// hashes are compared with RC 1.2.0. game/fixtures/wp05-rc120-golden.json holds the hashes this
// same file produced when bundled against the frozen RC 1.2.0 sources (commit 390eac2, see
// game/calendar-flags-off.check.ts); with every WP05 flag off this build must reproduce them.
// Only APIs that exist unchanged in RC 1.2.0 may be used here.
import { advance, parseSave, type Game } from './engine';
import { clubWith, fnv, json, PERIOD } from './league/testSupport';
import { careerOf, departmentLeague, teamDetail, topScorers, trophyCabinet } from './league/views';

export const WP05_SCENARIO_SEEDS = [1, 2, 3, 4, 5] as const;

/** Every view model WP05 touches, for one game. */
export function wp05Views(g: Game) {
  return {
    trophy: trophyCabinet(g),
    dept: [0, 1, 2, 3].map(d => departmentLeague(g, d)),
    teams: (g.ls?.teams ?? []).map(t => teamDetail(g, t.id)),
    scorers: topScorers(g),
    careers: g.players.slice(0, 25).map(p => careerOf(g, p.id)),
  };
}

/** Plays a club through pre-season youth matchdays, a senior start, three senior seasons with
 *  offline gaps and reloads, a senior pause (squad below 11) and a restart. */
export function wp05Play(seed: number): { game: Game; checkpoints: Game[] } {
  let g = clubWith(seed, [20, 25, 25, 30, 14 + seed], { senior: true });
  const checkpoints: Game[] = [];
  // Pre-season: no stadium yet, youth matchdays on their own timer.
  g = parseSave(json({ ...g, stadiumOwned: false }));
  for (let i = 0; i < 7; i++) g = advance(g, PERIOD);
  checkpoints.push(g);
  g = parseSave(json({ ...g, stadiumOwned: true }));
  for (let i = 0; i < 30; i++) {
    g = advance(g, PERIOD);
    if (i % 7 === 3) g = advance(g, 1800, true);
    if (i % 5 === 4) g = parseSave(json(g));
  }
  checkpoints.push(g);
  // Pause: the senior squad drops below 11 (players leave), youth play on alone.
  const seniors = g.players.filter(p => p.department === 4).map(p => p.id);
  const gone = new Set(seniors.slice(0, Math.max(0, seniors.length - 10)));
  g = parseSave(json({ ...g, players: g.players.filter(p => !gone.has(p.id)) }));
  for (let i = 0; i < 9; i++) g = advance(g, PERIOD);
  checkpoints.push(g);
  // Restart with the players back.
  const back = g.players.concat(checkpoints[1].players.filter(p => gone.has(p.id)));
  g = parseSave(json({ ...g, players: back }));
  for (let i = 0; i < 20; i++) g = advance(g, PERIOD);
  checkpoints.push(g);
  return { game: g, checkpoints };
}

export function wp05ScenarioHashes(seed: number): Record<string, string> {
  const { game, checkpoints } = wp05Play(seed);
  const out: Record<string, string> = {};
  checkpoints.forEach((c, i) => { out[`game ${i}`] = fnv(json(c)); out[`views ${i}`] = fnv(json(wp05Views(c))); });
  out.final = fnv(json(game));
  return out;
}
