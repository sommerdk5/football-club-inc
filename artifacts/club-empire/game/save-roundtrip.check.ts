// WP03 independent save test: round trip with the FROZEN RC 1.2.0 oracle (MASTER-del-A §4.4).
//   A-SAV-20  new -> 1.2.0 -> new, against the frozen RC 1.2.0 parseSave in fixtures/rc120 (T1)
//   A-SAV-21  1.2.0 loads a save from any del A build, plays on and saves again without losing
//             del A sections; the new build then reads it correctly
//   A-SAV-01  new data only in new top-level sections with their own rev; ls/config never change form
//   A-SAV-14  receipts (shopReceiptIds) are never lost or changed on the way
//   A-SAV-22  compatibility matrix {1.2.0, new} x {load, play, save} per corpus save
//   A-TEK-22  framework/flag OFF: the load path is byte-identical to RC 1.2.0
// Every round-trip case runs for each way the new build can write a save: "flag-off" (default
// loader) and, once WP02 is in the build, "framework" (loadSave(..., { framework: true }), contract
// wp02-save-api v1). Written from the spec and the contract, not from the WP02 implementation.
import * as rc from './fixtures/rc120/game/engine';
import * as rcPersist from './fixtures/rc120/game/savePersistence';
import { autopilot as rcAutopilot } from './fixtures/rc120/game/sim';
import { LS_REV as RC_LS_REV } from './fixtures/rc120/game/league/types';
import { DEFAULT_CONFIG as RC_DEFAULT_CONFIG } from './fixtures/rc120/game/config';
import * as cur from './engine';
import * as curPersist from './savePersistence';
import { corpus, type CorpusSave } from '../../../tests/save/corpus';
import { assert, canonical, FakeStorage, hashOf, isObject, START, Suite, utf8Bytes } from '../../../tests/save/harness';
import { frameworkWrites, NOT_IN_BUILD, persist, save as api, watermark, WATERMARK_PRESENT, WP02_PRESENT } from '../../../tests/save/wp02';

type Raw = Record<string, any>;
const suite = new Suite('save-roundtrip');

/** Top-level keys RC 1.2.0 knows (createGame + optional fields documented in its Game type). */
const RC_KEYS = new Set([...Object.keys(rc.createGame(START)), 'ls', 'lsq', 'rescueRecruitAt', 'balanceRevision']);
const unknownTo120 = (o: Raw) => Object.keys(o).filter(k => !RC_KEYS.has(k));

/** "Play" in 1.2.0: 3 h away (offline cap), one autopilot decision round, two matchdays. */
function playIn120(g: rc.Game): rc.Game {
  const settled = rc.reconcile(g, g.lastSeen + 3 * 3600_000).game;
  return rc.advance(rcAutopilot(settled, 10), rc.matchSeconds(settled) * 2 + 1);
}
const writtenBy120 = (c: CorpusSave) => c.origin === 'buildA' || c.origin === 'rc120-sim' || c.origin === 'synthetic';

/** How the new build turns a stored save into what it writes back after one start. */
type Variant = { mode: 'flag-off' | 'framework'; writes: Map<string, string>; load(raw: string): Promise<cur.Game> };

async function main() {
  const saves = corpus();
  console.log(`corpus: ${saves.length} saves (${[...new Set(saves.map(s => s.origin))].map(o => `${o} ${saves.filter(s => s.origin === o).length}`).join(', ')}); WP02 framework in build: ${WP02_PRESENT}`);

  const variants: Variant[] = [{ mode: 'flag-off', writes: new Map(), load: async raw => cur.parseSave(raw) }];
  if (WP02_PRESENT) variants.push({ mode: 'framework', writes: new Map(), load: async raw => cur.parseSave(await frameworkWrites(raw, START)) });
  for (const v of variants) for (const c of saves) v.writes.set(c.id, JSON.stringify(await v.load(c.raw)));
  const each = (fn: (v: Variant, c: CorpusSave, S: string, label: string) => void | Promise<void>) => async () => {
    for (const v of variants) for (const c of saves) await fn(v, c, v.writes.get(c.id)!, `${v.mode} ${c.id}`);
  };

  await suite.test('A-SAV-20', 'oracle sanity: frozen 1.2.0 parseSave accepts every corpus save', () => {
    for (const c of saves) assert.doesNotThrow(() => rc.parseSave(c.raw), c.id);
  });

  await suite.test('A-SAV-20/21', 'new -> 1.2.0 (load, save) -> new: nothing lost', each(async (v, _c, S, label) => {
    let g12: rc.Game;
    try { g12 = rc.parseSave(S); } catch (e) { assert.fail(`${label}: 1.2.0 cannot read the new build's save: ${(e as Error).message}`); }
    const T = JSON.stringify(g12);
    assert.equal(canonical(await v.load(T)), canonical(await v.load(S)), `${label}: 1.2.0 load+save changed the save as the new build sees it`);
    const before = JSON.parse(S) as Raw, after = JSON.parse(T) as Raw;
    for (const k of Object.keys(before)) assert.ok(k in after, `${label}: 1.2.0 dropped top-level key "${k}"`);
    for (const k of unknownTo120(before)) assert.equal(canonical(after[k]), canonical(before[k]), `${label}: section "${k}" changed by 1.2.0`);
  }));

  await suite.test('A-SAV-21/14', 'new -> 1.2.0 (load, PLAY, save) -> new: sections and receipts survive, new build loads', each(async (v, _c, S, label) => {
    const before = JSON.parse(S) as Raw;
    const P = JSON.stringify(playIn120(rc.parseSave(S)));
    const after = JSON.parse(P) as Raw;
    let back: cur.Game;
    try { back = await v.load(P); } catch (e) { assert.fail(`${label}: new build cannot read the save after 1.2.0 played: ${(e as Error).message}`); }
    for (const k of Object.keys(before)) assert.ok(k in after, `${label}: 1.2.0 dropped "${k}" while playing`);
    for (const k of unknownTo120(before)) assert.equal(canonical(after[k]), canonical(before[k]), `${label}: section "${k}" changed while 1.2.0 played`);
    for (const k of unknownTo120(before)) assert.ok(k in back, `${label}: new build lost section "${k}" after 1.2.0 played`);
    assert.deepEqual(back.shopReceiptIds, before.shopReceiptIds, `${label}: receipts`);
    for (const m of before.claimed) assert.ok(back.claimed.includes(m), `${label}: claimed milestone ${m} lost`);
    assert.ok(Number.isFinite(back.cash) && back.activeSeconds >= before.activeSeconds, `${label}: progress`);
  }));

  await suite.test('A-SAV-21/22', 'storage path: 1.2.0 loadSave reads the new build\'s primary (never falls back), and back', each(async (v, _c, S, label) => {
    const disk = new FakeStorage([[rcPersist.SAVE_KEY, S]]);
    const r12 = await rcPersist.loadSave(disk, START);
    assert.ok(r12.kind === 'loaded' && r12.source === 'primary', `${label}: 1.2.0 did not load the primary (${r12.kind})`);
    // 1.2.0 plays and writes the whole save (as GameContext does every ~5 s).
    const played = JSON.stringify(playIn120(r12.game));
    await disk.setItem(rcPersist.SAVE_KEY, played);
    const rNew = v.mode === 'framework' ? await persist.loadSave(disk.restart(), START, undefined, { framework: true }) : await curPersist.loadSave(disk.restart(), START);
    assert.ok(rNew.kind === 'loaded' && rNew.source === 'primary', `${label}: new build did not load the primary written by 1.2.0`);
    assert.equal(hashOf(rNew.game), hashOf(await v.load(played)), `${label}: storage path differs from the variant's loader`);
  }));

  await suite.test('A-SAV-21/01', '1.2.0 -> new -> 1.2.0 (upgrade, downgrade): 1.2.0 sees exactly what it saw before', each((_v, c, N, label) => {
    if (!writtenBy120(c)) return;
    const ref = rc.parseSave(c.raw);
    const back = rc.parseSave(N) as unknown as Raw;
    const refKeys = Object.keys(ref);
    assert.equal(canonical(Object.fromEntries(refKeys.map(k => [k, back[k]]))), canonical(ref), `${label}: data 1.2.0 knows changed across the upgrade`);
    // Anything the new build adds must be a new top-level section (A-SAV-01): an object.
    // Sections carry an integer rev >= 1; the schema marker (contract: 'sch') carries id/n/min.
    for (const k of Object.keys(JSON.parse(N)).filter(k => !refKeys.includes(k) && !RC_KEYS.has(k))) {
      const section = JSON.parse(N)[k];
      const isMarker = WP02_PRESENT && k === api.SCHEMA_KEY;
      assert.ok(isObject(section) && (isMarker ? typeof section.id === 'string' && Number.isSafeInteger(section.n) : Number.isSafeInteger(section.rev) && (section.rev as number) >= 1),
        `${label}: new key "${k}" is not a section with an integer rev >= 1`);
    }
  }));

  await suite.test('A-SAV-01', 'dangerous changes from §4.1 are absent: ls.rev, config array lengths, version', each((_v, _c, S, label) => {
    const N = JSON.parse(S) as Raw;
    assert.equal(N.version, 2, `${label}: Game.version must stay 2 (1.2.0 rejects anything else)`);
    if (N.ls) assert.ok(N.ls.rev <= RC_LS_REV, `${label}: ls.rev ${N.ls.rev} > 1.2.0 LS_REV ${RC_LS_REV} would freeze the youth league in 1.2.0`);
    for (const [k, val] of Object.entries(RC_DEFAULT_CONFIG)) {
      if (Array.isArray(val)) assert.equal((N.config[k] as unknown[]).length, val.length, `${label}: config.${k} length (1.2.0 validConfig rejects it)`);
    }
  }));

  await suite.test('A-SAV-20', 'round trip is deterministic (same input -> same bytes twice)', async () => {
    for (const v of variants) for (const c of saves.slice(0, 12)) {
      const once = JSON.stringify(playIn120(rc.parseSave(JSON.stringify(await v.load(c.raw)))));
      const twice = JSON.stringify(playIn120(rc.parseSave(JSON.stringify(await v.load(c.raw)))));
      assert.equal(once, twice, `${v.mode} ${c.id}`);
    }
  });

  await suite.test('A-TEK-22', 'flag OFF: default loadSave writes exactly what RC 1.2.0 loadSave writes and loads the same game', async () => {
    for (const c of saves) {
      const a = new FakeStorage([[curPersist.SAVE_KEY, c.raw]]), b = new FakeStorage([[rcPersist.SAVE_KEY, c.raw]]);
      const rNew = await curPersist.loadSave(a, START), rOld = await rcPersist.loadSave(b, START);
      assert.equal(rNew.kind, rOld.kind, c.id);
      assert.deepEqual(a.writes, b.writes, `${c.id}: different storage writes`);
      assert.deepEqual([...a.data.entries()].sort(), [...b.data.entries()].sort(), `${c.id}: different storage contents`);
      if (rNew.kind === 'loaded' && rOld.kind === 'loaded') {
        assert.equal(JSON.stringify(rNew.game), JSON.stringify(rOld.game), `${c.id}: loaded game differs from RC 1.2.0 (bytes)`);
        assert.equal(rNew.game.rng, rOld.game.rng, `${c.id}: g.rng`);
      }
    }
  });

  // ---- WP02 contract cases (active once WP02 is in the build) -------------------------------
  await suite.gated('A-SAV-03/06/21/32', 'framework: saves carry sch TF1 (min 0) and clk rev 1 (< 1 KB); both survive 1.2.0 load/play/save byte-identical',
    WP02_PRESENT, NOT_IN_BUILD, async () => {
      for (const c of saves) {
        const S = JSON.parse(variants[1].writes.get(c.id)!) as Raw;
        const sch = S[api.SCHEMA_KEY], clk = S.clk;
        assert.deepEqual({ id: sch?.id, n: sch?.n, min: sch?.min }, { id: api.CURRENT_SCHEMA.id, n: api.CURRENT_SCHEMA.n, min: 0 }, `${c.id}: schema marker`);
        assert.equal(api.CURRENT_SCHEMA.id, 'TF1', 'this build is TF1');
        assert.ok(isObject(clk) && clk.rev === 1, `${c.id}: clk rev 1`);
        assert.ok(utf8Bytes(JSON.stringify(clk)) < 1000, `${c.id}: clk must be < 1 KB`);
        const P = JSON.parse(JSON.stringify(playIn120(rc.parseSave(JSON.stringify(S))))) as Raw;
        assert.equal(canonical(P[api.SCHEMA_KEY]), canonical(sch), `${c.id}: 1.2.0 changed sch`);
        assert.equal(canonical(P.clk), canonical(clk), `${c.id}: 1.2.0 changed clk`);
      }
    });
  await suite.gated('A-SAV-03/21', 'a save written by a NEWER build that 1.2.0 may play (min 0) keeps its marker through this build',
    WP02_PRESENT, NOT_IN_BUILD, async () => {
      const base = JSON.parse(variants[1].writes.get('buildA/mid-10h')!) as Raw;
      const future = { ...base, [api.SCHEMA_KEY]: { id: 'TF2', n: api.CURRENT_SCHEMA.n + 1, min: 0 }, zzTf2Section: { rev: 1, x: 1 } };
      const g = JSON.parse(await frameworkWrites(JSON.stringify(future), START)) as Raw;
      assert.deepEqual(g[api.SCHEMA_KEY], future[api.SCHEMA_KEY], 'a newer marker must never be migrated down');
      assert.deepEqual(g.zzTf2Section, future.zzTf2Section, 'newer section kept untouched');
    });
  await suite.gated('A-SAV-07', 'watermark (contract v1.1): unchanged after a 1.2.0 load/save, "ahead" after 1.2.0 played matchdays, "unknown" when missing/invalid',
    WATERMARK_PRESENT, 'game/save/watermark.ts (contract wp02-save-api v1.1) not in this build yet', () => {
      for (const c of saves.filter(writtenBy120)) {
        const S = JSON.parse(variants[variants.length - 1].writes.get(c.id)!) as Raw;
        const stored = watermark.currentWatermark(S);
        assert.ok(watermark.validWatermark(stored), `${c.id}: watermark of a valid save is valid`);
        const resaved = JSON.parse(JSON.stringify(rc.parseSave(JSON.stringify(S))));
        assert.equal(watermark.compareWatermark(stored, watermark.currentWatermark(resaved)), 'same', `${c.id}: 1.2.0 load+save moved the watermark`);
        const played = playIn120(rc.parseSave(JSON.stringify(S)));
        if (played.league.season !== S.league.season || played.league.round !== S.league.round) {
          assert.equal(watermark.compareWatermark(stored, watermark.currentWatermark(played)), 'ahead', `${c.id}: matchdays played in 1.2.0 not detected`);
        }
        // md -1 is a legal value (no league yet); -2, fractions and missing fields are not.
        for (const bad of [undefined, null, {}, { md: -2, season: 1, round: 0 }, { md: 0, season: 1.5, round: 0 }, 'x']) assert.equal(watermark.compareWatermark(bad, stored), 'unknown', `${c.id}: invalid stored watermark ${JSON.stringify(bad)} must be "unknown", never invented`);
        // A save that went backwards (stored mark is ahead of the save) is never treated as played on.
        const later = watermark.currentWatermark(played);
        if (later.season !== stored.season || later.round !== stored.round) assert.equal(watermark.compareWatermark(later, stored), 'unknown', `${c.id}: backwards must be "unknown"`);
      }
    });
  await suite.pending('A-SAV-07', 'clk stores the watermark and the new build recreates 1.2.0-played events only when exact (else marks them unknown)', 'WP05',
    'WP05: watermark fields in clk rev 1 and the calendar that uses them');
  await suite.pending('A-SAV-22', 'compat matrix with TF1 as a second frozen oracle ({1.2.0, TF1} x {load, play, save})', 'TF1',
    'a released TF1 build to vendor as a frozen oracle (after TF1 approval)');

  suite.finish();
}
main().catch((error) => { console.error(error); process.exit(1); });
