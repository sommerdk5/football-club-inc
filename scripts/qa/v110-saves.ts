// QA (rc-1.2.0): saves WRITTEN by the 1.1.0 engines (08434d0 = 1.1.0 tag source, 420e210 = build-6
// candidate) load in the RC: no rejection, only `ls`/`lsq` added, everything else byte-identical to
// the pre-league RC point (IC e526567, engine-identical), idempotent, invariants 0, migrated club
// gets milestone badges but $0, and the RC-written save opens again in 1.1.0 with ls kept.
// Needs the old engines extracted (see CLAUDE_REVIEW/league-system/simulations-core/old-builds.ts, + 420e210).
// Run: node scripts/qa/run-ts.mjs . scripts/qa/v110-saves.ts
import { advance, parseSave, type Game } from '../game/engine';
import { invariants, withoutLeague } from '../game/league/testSupport';
import { LEAGUE_CONFIG } from '../game/league/config';
// @ts-ignore
import * as IC from '/home/user/fci-integration/artifacts/club-empire/game/engine';
// @ts-ignore
import * as e110 from '/home/user/fci-rc120/CLAUDE_REVIEW/league-system/simulations-core/old/08434d0/artifacts/club-empire/game/engine';
// @ts-ignore
import * as s110 from '/home/user/fci-rc120/CLAUDE_REVIEW/league-system/simulations-core/old/08434d0/artifacts/club-empire/game/sim';
// @ts-ignore
import * as e6 from '/home/user/fci-rc120/CLAUDE_REVIEW/league-system/simulations-core/old/420e210/artifacts/club-empire/game/engine';
// @ts-ignore
import * as s6 from '/home/user/fci-rc120/CLAUDE_REVIEW/league-system/simulations-core/old/420e210/artifacts/club-empire/game/sim';

const json = (v: unknown) => JSON.stringify(v);
const reward = (k: string) => LEAGUE_CONFIG.milestones.find(m => m.key === k)?.reward ?? 0;
const problems: string[] = [];
const rows: unknown[] = [];
for (const [label, eng, sim] of [['1.1.0 (08434d0)', e110, s110], ['build 6 (420e210)', e6, s6]] as const) {
  const saves: [string, any][] = [];
  let g = eng.createGame(1_700_000_000_000 + 11);
  saves.push(['fresh', g]);
  for (let t = 0; t < 600; t += 60) { g = sim.autopilot(g); g = eng.advance(g, 60); }
  saves.push(['10 min', g]);
  for (let t = 0; t < 10 * 3600; t += 300) { g = sim.autopilot(g); g = eng.advance(g, 300); }
  saves.push(['10 h', g]);
  for (let t = 0; t < 100 * 3600; t += 300) { g = sim.autopilot(g); g = eng.advance(g, 300); }
  saves.push(['110 h', g]);
  saves.push(['110 h + 8 h offline', eng.advance(g, 8 * 3600, true)]);
  for (const [sl, game] of saves) {
    const raw = json(game);
    let q: Game;
    try { q = parseSave(raw); } catch (e) { problems.push(`${label} ${sl}: RC rejects (${(e as Error).message})`); continue; }
    const c = IC.parseSave(raw);
    const added = Object.keys(q).filter(k => !(k in c));
    const identical = json(withoutLeague(q)) === json(c);
    const idem = json(parseSave(json(q))) === json(q);
    const inv = invariants(q).length;
    const a = advance(q, 600), ic = IC.advance(c, 600);
    const newKeys = a.claimed.filter(k => k.startsWith('ls.') && !q.claimed.includes(k));
    const cashEq = Math.abs(a.cash - ic.cash) < 1e-6;
    // Back into the old build: RC-written save -> 1.1.0 parse/advance/serialize -> RC parse.
    let backOk = false, lsKept = false;
    try {
      const old = eng.advance(eng.parseSave(json(a)), 3600);
      const again = parseSave(json(old));
      backOk = true; lsKept = json(again.ls) === json(a.ls) || json((old as any).ls) === json(a.ls);
    } catch (e) { problems.push(`${label} ${sl}: back into old build failed ${(e as Error).message}`); }
    if (!identical) problems.push(`${label} ${sl}: differs from IC outside ls`);
    if (!added.every(k => k === 'ls' || k === 'lsq')) problems.push(`${label} ${sl}: added ${added}`);
    if (!idem) problems.push(`${label} ${sl}: not idempotent`);
    if (inv) problems.push(`${label} ${sl}: invariants ${inv}`);
    if (!cashEq) problems.push(`${label} ${sl}: migrated save cash != IC after 600 s (${a.cash - ic.cash})`);
    if (!lsKept) problems.push(`${label} ${sl}: old build dropped ls`);
    rows.push({ build: label, save: sl, kb: +(raw.length / 1024).toFixed(1), added, identicalOutsideLs: identical, idempotent: idem, inv,
      newBadges: newKeys, paidCash: newKeys.reduce((n, k) => n + reward(k), 0) && !cashEq ? 'PAID' : 0, backIntoOldBuild: backOk, lsKeptByOldBuild: lsKept });
  }
}
for (const r of rows) console.log(json(r));
console.log(json({ saves: rows.length, problems }));
if (problems.length) process.exit(1);
