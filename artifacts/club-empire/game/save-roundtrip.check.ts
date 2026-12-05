// WP03 independent save test: round trip with the FROZEN RC 1.2.0 oracle (MASTER-del-A §4.4).
//   A-SAV-20  new -> 1.2.0 -> new, against the frozen RC 1.2.0 parseSave in fixtures/rc120 (T1)
//   A-SAV-21  1.2.0 loads a save from any del A build, plays on and saves again without losing
//             del A sections; the new build then reads it correctly
//   A-SAV-01  new data only in new top-level sections with their own rev; ls/config never change form
//   A-SAV-14  receipts (shopReceiptIds) are never lost or changed on the way
//   A-SAV-22  compatibility matrix {1.2.0, new} x {load, play, save} per corpus save
// Written from the spec, not from the WP02 implementation. See tests/save/harness.ts for PENDING.
import * as rc from './fixtures/rc120/game/engine';
import * as rcPersist from './fixtures/rc120/game/savePersistence';
import { autopilot as rcAutopilot } from './fixtures/rc120/game/sim';
import { LS_REV as RC_LS_REV } from './fixtures/rc120/game/league/types';
import { DEFAULT_CONFIG as RC_DEFAULT_CONFIG } from './fixtures/rc120/game/config';
import * as cur from './engine';
import * as curPersist from './savePersistence';
import { corpus, type CorpusSave } from '../../../tests/save/corpus';
import { assert, canonical, FakeStorage, hashOf, isObject, START, Suite, utf8Bytes } from '../../../tests/save/harness';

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
/** What the new build writes after loading `raw`. */
const newBuildWrites = (raw: string) => JSON.stringify(cur.parseSave(raw));
const writtenBy120 = (c: CorpusSave) => c.origin === 'buildA' || c.origin === 'rc120-sim' || c.origin === 'synthetic';

async function main() {
  const saves = corpus();
  console.log(`corpus: ${saves.length} saves (${[...new Set(saves.map(s => s.origin))].map(o => `${o} ${saves.filter(s => s.origin === o).length}`).join(', ')})`);

  await suite.test('A-SAV-20', 'oracle sanity: frozen 1.2.0 parseSave accepts every corpus save', () => {
    for (const c of saves) assert.doesNotThrow(() => rc.parseSave(c.raw), c.id);
  });

  await suite.test('A-SAV-20/21', 'new -> 1.2.0 (load, save) -> new: nothing lost', () => {
    for (const c of saves) {
      const S = newBuildWrites(c.raw);
      let g12: rc.Game;
      try { g12 = rc.parseSave(S); } catch (e) { assert.fail(`${c.id}: 1.2.0 cannot read the new build's save: ${(e as Error).message}`); }
      const T = JSON.stringify(g12);
      assert.equal(canonical(cur.parseSave(T)), canonical(cur.parseSave(S)), `${c.id}: 1.2.0 load+save changed the save as the new build sees it`);
      const before = JSON.parse(S) as Raw, after = JSON.parse(T) as Raw;
      for (const k of Object.keys(before)) assert.ok(k in after, `${c.id}: 1.2.0 dropped top-level key "${k}"`);
      for (const k of unknownTo120(before)) assert.equal(canonical(after[k]), canonical(before[k]), `${c.id}: section "${k}" changed by 1.2.0`);
    }
  });

  await suite.test('A-SAV-21/14', 'new -> 1.2.0 (load, PLAY, save) -> new: sections and receipts survive, new build loads', () => {
    for (const c of saves) {
      const S = newBuildWrites(c.raw);
      const before = JSON.parse(S) as Raw;
      const P = JSON.stringify(playIn120(rc.parseSave(S)));
      const after = JSON.parse(P) as Raw;
      let back: cur.Game;
      try { back = cur.parseSave(P); } catch (e) { assert.fail(`${c.id}: new build cannot read the save after 1.2.0 played: ${(e as Error).message}`); }
      for (const k of Object.keys(before)) assert.ok(k in after, `${c.id}: 1.2.0 dropped "${k}" while playing`);
      for (const k of unknownTo120(before)) assert.equal(canonical(after[k]), canonical(before[k]), `${c.id}: section "${k}" changed while 1.2.0 played`);
      assert.deepEqual(back.shopReceiptIds, before.shopReceiptIds, `${c.id}: receipts`);
      for (const m of before.claimed) assert.ok(back.claimed.includes(m), `${c.id}: claimed milestone ${m} lost`);
      assert.ok(Number.isFinite(back.cash) && back.activeSeconds >= before.activeSeconds, `${c.id}: progress`);
    }
  });

  await suite.test('A-SAV-21/22', 'storage path: 1.2.0 loadSave reads the new build\'s primary (never falls back), and back', async () => {
    for (const c of saves) {
      const S = newBuildWrites(c.raw);
      const disk = new FakeStorage([[rcPersist.SAVE_KEY, S]]);
      const r12 = await rcPersist.loadSave(disk, START);
      assert.ok(r12.kind === 'loaded' && r12.source === 'primary', `${c.id}: 1.2.0 did not load the primary (${r12.kind})`);
      // 1.2.0 plays and writes the whole save (as GameContext does every ~5 s).
      const played = playIn120(r12.game);
      await disk.setItem(rcPersist.SAVE_KEY, JSON.stringify(played));
      const rNew = await curPersist.loadSave(disk.restart(), START);
      assert.ok(rNew.kind === 'loaded' && rNew.source === 'primary', `${c.id}: new build did not load the primary written by 1.2.0`);
      assert.equal(hashOf(rNew.game), hashOf(cur.parseSave(JSON.stringify(played))), `${c.id}: storage path differs from parseSave`);
    }
  });

  await suite.test('A-SAV-21/01', '1.2.0 -> new -> 1.2.0 (upgrade, downgrade): 1.2.0 sees exactly what it saw before', () => {
    for (const c of saves.filter(writtenBy120)) {
      const ref = rc.parseSave(c.raw);
      const N = newBuildWrites(c.raw);
      const back = rc.parseSave(N) as unknown as Raw;
      const refKeys = Object.keys(ref);
      const picked = Object.fromEntries(refKeys.map(k => [k, back[k]]));
      assert.equal(canonical(picked), canonical(ref), `${c.id}: data 1.2.0 knows changed across the upgrade`);
      // Anything the new build adds must be a new top-level section with its own rev (A-SAV-01).
      for (const k of Object.keys(JSON.parse(N)).filter(k => !refKeys.includes(k) && !RC_KEYS.has(k))) {
        const section = JSON.parse(N)[k];
        assert.ok(isObject(section) && Number.isSafeInteger(section.rev) && section.rev >= 1, `${c.id}: new key "${k}" is not a section with an integer rev >= 1`);
      }
    }
  });

  await suite.test('A-SAV-01', 'dangerous changes from §4.1 are absent: ls.rev, config array lengths, version', () => {
    for (const c of saves) {
      const N = JSON.parse(newBuildWrites(c.raw)) as Raw;
      assert.equal(N.version, 2, `${c.id}: Game.version must stay 2 (1.2.0 rejects anything else)`);
      if (N.ls) assert.ok(N.ls.rev <= RC_LS_REV, `${c.id}: ls.rev ${N.ls.rev} > 1.2.0 LS_REV ${RC_LS_REV} would freeze the youth league in 1.2.0`);
      for (const [k, v] of Object.entries(RC_DEFAULT_CONFIG)) {
        if (Array.isArray(v)) assert.equal((N.config[k] as unknown[]).length, v.length, `${c.id}: config.${k} length (1.2.0 validConfig rejects it)`);
      }
    }
  });

  await suite.test('A-SAV-20', 'round trip is deterministic (same input -> same bytes twice)', () => {
    for (const c of saves.slice(0, 12)) {
      const once = JSON.stringify(playIn120(rc.parseSave(newBuildWrites(c.raw))));
      const twice = JSON.stringify(playIn120(rc.parseSave(newBuildWrites(c.raw))));
      assert.equal(once, twice, c.id);
    }
  });

  // ---- Pending until WP02 ------------------------------------------------------------------
  const clkOf = (g: unknown) => (g as Raw).clk as Raw | undefined;
  await suite.pending('A-SAV-06/21/32', 'new build writes the del A section clk rev 1, < 1 KB, and it survives 1.2.0 load/play/save',
    'WP02 clk rev 1 section (§15 nr. 7: calendar checkpoints + youth counter in clk rev 1)', () => {
      const S = JSON.stringify(cur.createGame(START));
      const clk = clkOf(JSON.parse(S));
      assert.ok(isObject(clk) && clk.rev === 1, 'new game has no clk section with rev 1');
      assert.ok(utf8Bytes(JSON.stringify(clk)) < 1024, 'clk section must be < 1 KB');
      const P = JSON.stringify(playIn120(rc.parseSave(S)));
      assert.equal(canonical(clkOf(JSON.parse(P))), canonical(clk), '1.2.0 changed clk');
      assert.ok(isObject(clkOf(cur.parseSave(P))), 'new build lost clk after 1.2.0 played');
    });
  await suite.pending('A-SAV-07', 'watermark: matchdays played in 1.2.0 are recognised by the new build and nothing is invented',
    'WP02 contract for the clk watermark (fields not specified yet)');
  await suite.pending('A-SAV-22', 'compat matrix with TF1 as a second frozen oracle ({1.2.0, TF1} x {load, play, save})',
    'TF1 schema version id (A-SAV-03) and a frozen TF1 build to vendor');

  suite.finish();
}
main().catch((error) => { console.error(error); process.exit(1); });
