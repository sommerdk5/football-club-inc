// QA (l1-qa-final): hashes the whole game (incl. ls) after long deterministic runs, to prove a
// refactor did not change core outputs. Run on two worktrees and diff.
//   node scripts/qa/run-ts.mjs <wt> scripts/qa/ls-hash.ts
import { advance, createGame, parseSave, type Game, type Player } from '../game/engine';
import { autopilot } from '../game/sim';
const json = (v: unknown) => JSON.stringify(v);
function fnv(t: string) { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193) >>> 0; return h.toString(16).padStart(8, '0'); }
function big(per: number, seed: number) { const g = createGame(1_700_000_000_000 + seed); const size = g.config.teamSize, pr = g.config.promotion;
  const counts = [size[0] * per, size[1] * per, size[2] * per, size[3] * per, 25]; const players: Player[] = []; let id = 1;
  counts.forEach((n, d) => { for (let i = 0; i < n; i++) { const e = d === 0 ? 1 : pr[d - 1], c = d < 4 ? pr[d] : pr[3] + 10; players.push({ id, name: `P${id}`, nationality: 'ZZ', department: d, team: Math.floor(i / size[d]), level: e + ((i * 7 + seed) % Math.max(1, c - e + 1)), ...(d === 4 ? { age: 20 } : {}) }); id++; } });
  g.players = players; g.nextId = id; g.unlocked = [true, true, true, true, true]; g.teams = counts.map((n, d) => (d === 4 ? 1 : Math.ceil(n / size[d])));
  const c5 = players.length; g.facilities = { ...g.facilities, coaches: Math.ceil(c5 / 5), balls: c5, equipment: c5, lockers: Math.ceil(c5 / 10), pitch: Math.ceil(c5 / 10), clubhouse: Math.ceil(c5 / 10) };
  g.cash = 5000; g.stadiumOwned = true; delete (g as any).ls; return parseSave(json(g)); }
const runs: [string, Game, number, boolean][] = [['seed1 autopilot 300h', createGame(1), 3600, true], ['seed2 autopilot 300h', createGame(2), 3600, true], ['big40 idle 200h', big(10, 3), 2400, false], ['big60 idle 200h', big(15, 4), 2400, false]];
for (const [label, g0, steps, pilot] of runs) { let g = g0; let po = 0; for (let i = 0; i < steps; i++) { if (pilot) g = autopilot(g); g = advance(g, 300); }
  console.log(json({ label, md: g.ls?.cal.md, po: g.ls?.po?.length, lsHash: fnv(json(g.ls)), gameHash: fnv(json(g)) })); }
