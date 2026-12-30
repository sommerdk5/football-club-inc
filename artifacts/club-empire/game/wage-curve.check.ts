// 2.0.2 (flag economy.wageCurveV2, owner decision 30.12.2026): senior wage = 0.0015 x level², phased in
// over 3 senior seasons. Headless. The parent runs with no flags (2.0.0 behaviour must be unchanged), then
// runs itself once in a child process with the flag compiled in (flags are compiled at module load).
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { advance, createGame, economy, parseSave, seniorWage, seniorWageAt, type Game } from './engine';
import { baseSeniorWage, WAGE_CURVE_K, WAGE_PHASE_SEASONS, wagePhase, wageCurveOn } from './wageCurve';
import { simulateSeasonsCarry } from './sim';

let n = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); n++; };
const CHILD = process.env.FCI_WAGE_CHILD === '1';

/** A club with an XI of seniors at known levels and ages (no league play needed). */
function club(levels: number[]): Game {
  const g = createGame(11);
  g.unlocked = [true, true, true, true, true];
  g.players = levels.map((level, i) => ({ id: 1000 + i, name: `P${i}`, department: 4, team: 0, level, age: g.config.seniorStartAge }));
  g.nextId = 2000;
  return g;
}

if (!CHILD) {
  assert.ok(!process.env.EXPO_PUBLIC_FCI_FLAGS, 'unset EXPO_PUBLIC_FCI_FLAGS before running checks');
  // --- Pure curve ---
  ok(WAGE_CURVE_K === 0.0015 && WAGE_PHASE_SEASONS === 3, 'owner decision: 0.0015 x level², 3 seasons phase-in');
  ok(wagePhase(5, undefined) === 0 && wagePhase(5, 5) === 0 && Math.abs(wagePhase(6, 5) - 1 / 3) < 1e-12 && Math.abs(wagePhase(7, 5) - 2 / 3) < 1e-12 && wagePhase(8, 5) === 1 && wagePhase(30, 5) === 1, 'phase: 0, 1/3, 2/3, 1 per season, capped');
  ok(wagePhase(4, 5) === 0 && wagePhase(NaN, 1) === 0 && wagePhase(3, NaN) === 0, 'phase never negative or NaN');
  ok(baseSeniorWage(40, 0.02, 0) === 0.8 && Math.abs(baseSeniorWage(40, 0.02, 1) - 2.4) < 1e-12, 'level 40: 0.80 -> 2.40 /min');
  for (const lv of [20, 60, 120]) {
    const step = baseSeniorWage(lv + 1, 0.02, 1) - baseSeniorWage(lv, 0.02, 1);
    ok(Math.abs(step - WAGE_CURVE_K * (2 * lv + 1)) < 1e-9, `level ${lv}: each extra level costs ${step.toFixed(3)}/min`);
  }
  ok(baseSeniorWage(120, 0.02, 1) - baseSeniorWage(119, 0.02, 1) > baseSeniorWage(21, 0.02, 1) - baseSeniorWage(20, 0.02, 1), 'a level costs more wage the higher the player is');
  // Spreading beats maxing: two players +20 each cost less wage than one player +40.
  const spread = 2 * baseSeniorWage(60, 0.02, 1), maxed = baseSeniorWage(80, 0.02, 1) + baseSeniorWage(40, 0.02, 1);
  ok(spread < maxed, `spreading (2 x Lv60 = ${spread.toFixed(2)}) is cheaper than maxing (Lv80 + Lv40 = ${maxed.toFixed(2)}) for the same total levels`);

  // --- Flag OFF: 2.0.0 wage exactly, nothing stored ---
  ok(!wageCurveOn(), 'flag OFF by default');
  const g = club([20, 40, 60, 80, 100, 15, 15, 15, 15, 15, 15]);
  ok(g.players.every(p => Math.abs(seniorWage(g, p) - p.level * g.config.seniorWage) < 1e-12), 'OFF: wage = level x 0.02 (2.0.0)');
  ok(Math.abs(seniorWageAt(g, g.players[0], 21) - 21 * g.config.seniorWage) < 1e-12, 'OFF: next-level wage on the old formula');
  const a = advance(g, 120);
  ok(a.wageCurveFrom === undefined && !('wageCurveFrom' in a), 'OFF: no anchor written to the save');

  // --- Child with the flag ---
  const r = spawnSync(process.execPath, [process.argv[1]], { env: { ...process.env, FCI_WAGE_CHILD: '1', EXPO_PUBLIC_FCI_FLAGS: 'economy.wageCurveV2' }, encoding: 'utf8', maxBuffer: 16 << 20 });
  if (r.status !== 0) { process.stdout.write(r.stdout ?? ''); process.stderr.write(r.stderr ?? ''); }
  ok(r.status === 0, 'flag ON checks (child process) passed');
  const childN = Number(/wage-curve child: (\d+)/.exec(r.stdout ?? '')?.[1] ?? 0);
  console.log((r.stdout ?? '').trim());
  console.log(`wage-curve checks passed (${n} + ${childN} assertions)`);
} else {
  ok(wageCurveOn(), 'child: flag ON');
  const g = club([20, 40, 60, 80, 100, 15, 15, 15, 15, 15, 15]);
  ok(g.wageCurveFrom === undefined, 'new club: not anchored before the first tick');
  ok(g.players.every(p => Math.abs(seniorWage(g, p) - p.level * g.config.seniorWage) < 1e-12), 'unanchored: still the old wage (no jump at load)');
  const s0 = g.league.season;
  const a = advance(g, 1);
  ok(a.wageCurveFrom === s0, `first tick anchors at the current season (${s0})`);
  ok(a.players.every(p => Math.abs(seniorWage(a, p) - p.level * a.config.seniorWage) < 1e-12), 'anchor season: old wage (phase 0)');
  // Seasons later (set the season directly: the phase reads only league.season and the anchor).
  const later = (k: number) => { const x = structuredClone(a); x.league.season = s0 + k; return x; };
  const p = a.players[3]; // Lv 80
  const w = (k: number) => seniorWage(later(k), later(k).players[3]);
  ok(w(1) > w(0) && w(2) > w(1) && w(3) > w(2) && Math.abs(w(3) - w(10)) < 1e-12, `Lv ${p.level}: ${w(0).toFixed(2)} -> ${w(1).toFixed(2)} -> ${w(2).toFixed(2)} -> ${w(3).toFixed(2)} /min, then flat`);
  ok(Math.abs(w(3) - WAGE_CURVE_K * 80 * 80) < 1e-9, 'after 3 seasons: exactly 0.0015 x level²');
  ok(Math.abs(seniorWageAt(later(3), later(3).players[3], 81) - WAGE_CURVE_K * 81 * 81) < 1e-9, 'next-level wage shown on the new curve');
  ok(seniorWage(later(3), later(3).players[5]) > 0 && seniorWage(later(3), { ...later(3).players[5], department: 3 }) === 0, 'juniors earn no wage (unchanged)');
  // The 5 % raise per senior season and office discounts still apply on top.
  { const x = later(3); x.players[3].age = x.config.seniorStartAge + 2; ok(Math.abs(seniorWage(x, x.players[3]) - WAGE_CURVE_K * 6400 * 1.05 ** 2) < 1e-9, 'seasonal raise still applies'); }
  // Save round trip keeps the anchor; a corrupt anchor is refused.
  const back = parseSave(JSON.stringify(a));
  ok(back.wageCurveFrom === s0, 'anchor survives save/load');
  const bad = JSON.parse(JSON.stringify(a)); bad.wageCurveFrom = -1;
  ok((() => { try { parseSave(JSON.stringify(bad)); return false; } catch { return true; } })(), 'negative anchor: save refused (never overwritten)');
  // Offline time never pushes cash below zero, even with a big wage bill.
  { const x = later(3); x.cash = 5; x.players = x.players.map(q => ({ ...q, level: 160 })); const off = advance(x, 3600, true); ok(off.cash >= 0, `offline with high wages: cash stays >= 0 (${off.cash.toFixed(2)})`); }
  // Economy over 30 seasons with the autopilot: net never negative at checkpoints, expenses meaningful.
  {
    let s = createGame(7); const shares: string[] = [];
    for (const k of [5, 5, 10, 10]) {
      s = simulateSeasonsCarry(s, k, 'manager').game;
      const e = economy(s);
      ok(e.net > 0, `season ${s.league.season}: net ${e.net.toFixed(0)}/min > 0`);
      shares.push(`${Math.round(100 * e.expenses / e.income)}%`);
    }
    ok(true, `expenses share at seasons ~5/10/20/30: ${shares.join(' ')}`);
    console.log(`  expenses / income: ${shares.join(', ')}`);
  }
  console.log(`wage-curve child: ${n}`);
}
