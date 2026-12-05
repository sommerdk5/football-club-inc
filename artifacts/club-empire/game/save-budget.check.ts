// WP03 independent save test: size and performance budgets (MASTER-del-A §4.5) and corpus (A-SAV-15).
//   A-SAV-31  save size: hard limit <= 400 KB (counted as 400,000 bytes of UTF-8); the 250 KB plan
//             target at 1,000 h is reported, not enforced (§15 nr. 5: evaluated in del B)
//   A-SAV-32  del A's own sections are small and bounded by caps, not by play time
//   A-SAV-30  Node perf proxy: club-year change < 50 ms, save write (serialisation) < 16 ms.
//             Enforced in T2 (nightly, SAVE_TIER=T2). In T1 the numbers are printed and only a
//             gross regression (> 10x budget) fails, so a busy shared runner cannot flake a PR.
//   A-SAV-15  corpus: Build A saves, synthetic small/large/extreme saves, historic shapes
import * as rc from './fixtures/rc120/game/engine';
import * as cur from './engine';
import { autopilot } from './sim';
import { corpus, rc120Saves } from '../../../tests/save/corpus';
import { assert, START, Suite, TIER, utf8Bytes } from '../../../tests/save/harness';

const suite = new Suite('save-budget');
const HARD_LIMIT = 400_000;
const PLAN_TARGET_1000H = 250_000;
const PERF = { yearChangeMs: 50, saveWriteMs: 16 };
const enforcePerf = TIER === 'T2' || process.env.SAVE_PERF_ENFORCE === '1';
const RC_KEYS = new Set([...Object.keys(rc.createGame(START)), 'ls', 'lsq', 'rescueRecruitAt', 'balanceRevision']);
const kb = (n: number) => `${(n / 1000).toFixed(1)} KB`;
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const newBuildWrites = (raw: string) => JSON.stringify(cur.parseSave(raw));

async function main() {
  const saves = corpus();

  await suite.test('A-SAV-15', 'corpus covers Build A, historic, frozen-1.2.0 and new-build saves, small to extreme', () => {
    const origins = new Set(saves.map(s => s.origin));
    for (const o of ['buildA', 'historic', 'rc120-sim', 'new-sim', 'synthetic']) assert.ok(origins.has(o as never), `corpus lacks ${o}`);
    const sizes = saves.map(s => utf8Bytes(s.raw));
    assert.ok(Math.min(...sizes) < 10_000 && Math.max(...sizes) > 300_000, 'corpus spans small (< 10 KB) to extreme (> 300 KB) saves');
    assert.ok(saves.some(s => s.id === 'buildA/late-1000h'), 'corpus includes a 1,000 h save');
  });

  await suite.test('A-SAV-31', `every corpus save, as written by the new build, is <= ${kb(HARD_LIMIT)}`, () => {
    const rows = saves.map(s => ({ id: s.id, bytes: utf8Bytes(newBuildWrites(s.raw)) })).sort((a, b) => b.bytes - a.bytes);
    for (const r of rows.slice(0, 5)) console.log(`          ${kb(r.bytes).padStart(9)}  ${r.id}`);
    for (const r of rows) assert.ok(r.bytes <= HARD_LIMIT, `${r.id}: ${kb(r.bytes)} > ${kb(HARD_LIMIT)}`);
    const at1000 = rows.filter(r => /1000h/.test(r.id));
    for (const r of at1000) console.log(`          plan target (info, §15 nr. 5): ${r.id} ${kb(r.bytes)} vs ${kb(PLAN_TARGET_1000H)} -> ${r.bytes <= PLAN_TARGET_1000H ? 'within' : 'OVER'}`);
  });

  await suite.test('A-SAV-32', 'sections the new build adds are < 1 KB each and do not grow with play time', () => {
    const grown: Record<string, number[]> = {};
    for (const s of saves) {
      const n = JSON.parse(newBuildWrites(s.raw)) as Record<string, unknown>;
      const before = JSON.parse(s.raw) as Record<string, unknown>;
      for (const k of Object.keys(n).filter(k => !RC_KEYS.has(k) && !(k in before))) {
        const bytes = utf8Bytes(JSON.stringify(n[k]));
        assert.ok(bytes < 1000, `${s.id}: added section "${k}" is ${bytes} bytes (>= 1 KB)`);
        (grown[k] ??= []).push(bytes);
      }
    }
    for (const [k, xs] of Object.entries(grown)) assert.ok(Math.max(...xs) - Math.min(...xs) < 512, `section "${k}" size varies ${Math.min(...xs)}..${Math.max(...xs)} bytes across 5 h..1,000 h saves`);
    console.log(`          added sections today: ${Object.keys(grown).length ? Object.keys(grown).join(', ') : 'none (WP02 not landed)'}`);
  });

  await suite.test('A-SAV-30', `perf proxy: save write < ${PERF.saveWriteMs} ms, club-year change < ${PERF.yearChangeMs} ms (${enforcePerf ? 'enforced' : 'reported; fails only > 10x'})`, () => {
    // Save write = serialising the largest corpus save (the app writes the whole save every ~5 s).
    const largest = saves.map(s => cur.parseSave(s.raw)).sort((a, b) => JSON.stringify(b).length - JSON.stringify(a).length)[0];
    for (let i = 0; i < 20; i++) JSON.stringify(largest); // warm-up
    const writeMs = median(Array.from({ length: 31 }, () => { const t = performance.now(); JSON.stringify(largest); return performance.now() - t; }));
    // Club-year change = the advance() step in which the senior season rolls over, on a 100 h club.
    let g = cur.parseSave(rc120Saves([100])[0].raw);
    const yearMs: number[] = [];
    for (let guard = 0; yearMs.length < 5 && guard < 5000; guard++) {
      const season = g.league.season;
      const step = cur.matchSeconds(g);
      const t = performance.now();
      const next = cur.advance(g, step);
      const ms = performance.now() - t;
      if (next.league.season !== season) yearMs.push(ms);
      g = guard % 10 === 0 ? autopilot(next, 5) : next;
    }
    assert.ok(yearMs.length >= 3, 'could not observe 3 season changes');
    const yearChange = median(yearMs);
    console.log(`          save write ${writeMs.toFixed(2)} ms (${kb(JSON.stringify(largest).length)}), club-year change median ${yearChange.toFixed(2)} ms of [${yearMs.map(x => x.toFixed(1)).join(', ')}]`);
    const factor = enforcePerf ? 1 : 10;
    assert.ok(writeMs < PERF.saveWriteMs * factor, `save write ${writeMs.toFixed(2)} ms >= ${PERF.saveWriteMs * factor} ms`);
    assert.ok(yearChange < PERF.yearChangeMs * factor, `club-year change ${yearChange.toFixed(2)} ms >= ${PERF.yearChangeMs * factor} ms`);
  });

  await suite.pending('A-SAV-30', 'club-year change measured on the WP05 club calendar (clk) instead of the senior season rollover',
    'WP02 clk section + WP05 club calendar (proxy uses the senior season rollover until then)', () => {
      assert.ok((cur.createGame(START) as Record<string, unknown>).clk, 'no clk section yet');
      assert.fail('clk exists: switch the year-change proxy to the club calendar');
    });
  await suite.pending('A-SAV-40/31', 'export envelope (format, schemaVersion, appVersion, bundleVariant, createdAt, sha256) <= 400 KB, no identifiers',
    'WP02 test-build export/import API (A-SAV-40-45)');

  suite.finish();
}
main().catch((error) => { console.error(error); process.exit(1); });
