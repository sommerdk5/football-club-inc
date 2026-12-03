// QA (l1-qa-final): 09 §4.1 with a NEW club whose milestones were PAID (not badges): real older
// engines (extracted from git into CLAUDE_REVIEW/league-system/simulations-core/old/<sha>, see
// old-builds.ts) open the save, play 3 h, save; this build loads again and plays 1 h.
// Checks: ls/lsq byte-identical, ls.* kept, no key duplicated and no second payout.
// Run: node scripts/qa/run-ts.mjs . scripts/qa/old-builds-paid.ts
import * as e101 from '/home/user/fci-qa-final/CLAUDE_REVIEW/league-system/simulations-core/old/97927a4/artifacts/club-empire/game/engine';
import * as e110 from '/home/user/fci-qa-final/CLAUDE_REVIEW/league-system/simulations-core/old/08434d0/artifacts/club-empire/game/engine';
import * as eBase from '/home/user/fci-qa-final/CLAUDE_REVIEW/league-system/simulations-core/old/cff952c/artifacts/club-empire/game/engine';
import * as e100 from '/home/user/fci-qa-final/CLAUDE_REVIEW/league-system/simulations-core/old/292a67e/artifacts/club-empire/game/engine';
import { advance, createGame, parseSave, type Game } from '../game/engine';
import { autopilot } from '../game/sim';
import { LEAGUE_CONFIG } from '../game/league/config';
const json = (v: unknown) => JSON.stringify(v);
const keys = (g: Game) => g.claimed.filter(k => k.startsWith('ls.'));
const reward = (k: string) => LEAGUE_CONFIG.milestones.find(m => m.key === k)?.reward ?? 0;
let g = createGame(1_700_000_000_000 + 11);
for (let a = 0; a < 12 * 3600; a += 300) { g = autopilot(g); g = advance(g, 300); }
console.log('save: keys', keys(g), 'paid', keys(g).reduce((n, k) => n + reward(k), 0), 'cm=-1 teams', g.ls!.teams.filter(t => t.cm === -1).length);
for (const [label, eng] of [['1.0.0', e100], ['1.0.1', e101], ['1.1.0', e110], ['main base', eBase]] as [string, any][]) {
  let old: any;
  try { old = eng.parseSave(json(g)); } catch (e) { console.log(label, 'REFUSED', (e as Error).message.slice(0, 60)); continue; }
  old = eng.advance(old, 3 * 3600);
  const back = parseSave(json(old));
  const later = advance(back, 3600);
  const dup = keys(later).length !== new Set(keys(later)).size;
  const newKeys = keys(later).filter(k => !keys(g).includes(k));
  console.log(label, json({ lsSame: json(old.ls) === json(g.ls), lsqSame: json(old.lsq) === json(g.lsq), keysKept: keys(g).every(k => old.claimed.includes(k)), dup, newKeys, newPaid: newKeys.reduce((n, k) => n + reward(k), 0) }));
}
