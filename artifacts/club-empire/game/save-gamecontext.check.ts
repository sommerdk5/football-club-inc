import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { advance, createGame, parseSave, type Game } from './engine';
import { BACKUP_KEY, loadSave, newClub, NewerSaveError, SAVE_KEY, startNewClub, type SaveStorage } from './savePersistence';
import { CURRENT_SCHEMA, SCHEMA_KEY } from './save';
import { classifyLoadError, createClub, loadClub, saveOptions } from '../context/clubLoad';
import { isFeatureEnabled } from '../context/featureFlagAdapter';
import { applySquadPreTick, flushSquadQueue } from '../context/squadQueueAdapter';

// WP02 GameContext integration (wp02-integration.md #3): flag save.partASections OFF = the RC
// load/save path byte for byte; NewerSaveError path; first start via newClub. Headless: the
// storage part of GameContext lives in context/clubLoad.ts; the rest is checked by source scan.

type Write = [string, string];
const memory = (init: Record<string, string> = {}) => {
  const data = new Map(Object.entries(init));
  const writes: Write[] = [];
  const storage: SaveStorage = {
    getItem: async (k) => (data.has(k) ? data.get(k)! : null),
    setItem: async (k, v) => { writes.push([k, v]); data.set(k, v); },
  };
  return { storage, writes, data };
};
const json = (v: unknown) => JSON.stringify(v);
const NOW = 1_800_000_000_000;
const off = () => saveOptions(() => false);
const on = () => saveOptions(() => true);

// Storage states the loader can meet.
const rc = json(advance(createGame(NOW - 3_600_000), 600));
const rc2 = json(advance(createGame(NOW - 7_200_000), 1200));
const newer = json({ ...JSON.parse(rc), [SCHEMA_KEY]: { id: 'TF9', n: 9, min: 9 } });
const STATES: [string, Record<string, string>][] = [
  ['empty', {}],
  ['rc save', { [SAVE_KEY]: rc }],
  ['rc save + backup', { [SAVE_KEY]: rc, [BACKUP_KEY]: rc2 }],
  ['corrupt + good backup', { [SAVE_KEY]: '{"version":2,"cash":', [BACKUP_KEY]: rc2 }],
  ['corrupt, no backup', { [SAVE_KEY]: 'garbage{' }],
  ['corrupt + corrupt backup', { [SAVE_KEY]: 'garbage{', [BACKUP_KEY]: '[]' }],
];

/** What RC 1.2.0's GameContext did: loadSave without options, createGame / startNewClub. */
async function rcPath(storage: SaveStorage, fresh: boolean): Promise<unknown> {
  if (fresh) return (await startNewClub(storage, NOW)).game;
  const loaded = await loadSave(storage, NOW, () => {});
  return loaded.kind === 'loaded' ? loaded.game : createGame(NOW);
}
/** The integrated path (same calls GameContext makes). */
async function newPath(storage: SaveStorage, fresh: boolean, options = off()): Promise<unknown> {
  const loaded = await loadClub(storage, fresh, NOW, () => {}, options);
  if (loaded?.kind === 'loaded') return loaded.game;
  return (await createClub(storage, fresh, NOW, options)).game;
}
const settle = async (p: Promise<unknown>) => { try { return { ok: json(await p) }; } catch (e) { return { err: classifyLoadError(e) }; } };

async function main() {
  // 0. Flag default OFF through the adapter (same name/signature as WP04's isFeatureEnabled).
  //    Only meaningful without a build flag list (review N1: checks may run with TF-A's env).
  if (!process.env.EXPO_PUBLIC_FCI_FLAGS) {
    assert.equal(isFeatureEnabled('save.partASections'), false);
    assert.deepEqual(saveOptions(), { framework: false });
  }
  assert.deepEqual(saveOptions(name => name === 'save.partASections'), { framework: true }, 'the flag reaches the loader');
  // Review R2: once WP04 / WP16 are combined in, the adapters must be the documented one-liners
  // (source compare; no dynamic import, which would fail at bundling on this base).
  const body = (f: string) => readFileSync(f, 'utf8').replace(/^\s*\/\/.*$/gm, '').trim();
  if (existsSync('game/contracts/featureFlags.ts')) {
    assert.equal(body('context/featureFlagAdapter.ts'), "export { isFeatureEnabled } from '@/game/contracts';", 'featureFlagAdapter is still the stub although WP04 is present');
  }
  if (existsSync('game/squad/preTick.ts')) {
    assert.equal(body('context/squadQueueAdapter.ts'), "export { applySquadPreTick, flushSquadQueue } from '@/game/squad/preTick';", 'squadQueueAdapter is still the identity although WP16 is present');
  }

  // 1. Flag OFF = RC: same writes (keys, values, order) and the same game or error, every state.
  for (const [name, init] of STATES) {
    for (const fresh of [false, true]) {
      const a = memory(init), b = memory(init);
      const ra = await settle(rcPath(a.storage, fresh));
      const rb = await settle(newPath(b.storage, fresh));
      assert.deepEqual(rb, ra, `${name}${fresh ? ' (new club)' : ''}: same result`);
      assert.deepEqual(b.writes, a.writes, `${name}${fresh ? ' (new club)' : ''}: byte-identical writes`);
    }
  }

  // 2. NewerSaveError (A-SAV-05): flag on or off, nothing is written, no "Start new club".
  for (const options of [off(), on()]) {
    const m = memory({ [SAVE_KEY]: newer, [BACKUP_KEY]: rc2 });
    const r = await settle(newPath(m.storage, false, options));
    assert.ok('err' in r && r.err, 'refused');
    assert.equal(r.err.kind, 'newer'); assert.equal(r.err.canStartNewClub, false); assert.equal(r.err.schemaId, 'TF9');
    assert.equal(m.writes.length, 0, 'nothing written');
  }
  assert.equal(classifyLoadError(new NewerSaveError('TF9')).kind, 'newer');
  const unreadable = await settle(newPath(memory({ [SAVE_KEY]: 'garbage{' }).storage, false));
  assert.ok('err' in unreadable && unreadable.err?.kind === 'unreadable' && unreadable.err?.canStartNewClub, 'unreadable keeps "Start new club"');

  // 3. First start (R3): flag OFF = createGame exactly; flag ON = current schema (sch + clk).
  assert.equal(json(newClub(NOW, off())), json(createGame(NOW)));
  const fresh = memory();
  const started = await newPath(fresh.storage, false, on()) as Game & Record<string, unknown>;
  assert.deepEqual(started[SCHEMA_KEY], { id: CURRENT_SCHEMA.id, n: CURRENT_SCHEMA.n, min: CURRENT_SCHEMA.min });
  assert.deepEqual(started.clk, { rev: 1 });
  assert.equal(json(parseSave(json(started))), json(started), 'a framework club passes parseSave unchanged');
  assert.equal(fresh.writes.length, 0, 'creating writes nothing (GameContext persists it afterwards)');

  // 4. WP16 call points are the identity until combined (flag-off identity of the tick/background).
  const g = createGame(NOW);
  assert.equal(applySquadPreTick(g, 5), g); assert.equal(flushSquadQueue(g), g);

  // 5. GameContext wiring (source scan): every WP02 call goes through clubLoad with saveOptions;
  //    no direct createGame / loadSave left; NewerSaveError screen has no "Start new club"; the
  //    background handler flushes then saves at once; pre-tick before both advance calls.
  const ctx = readFileSync('context/GameContext.tsx', 'utf8');
  assert.ok(!/\bcreateGame\(|\bloadSave\(|startNewClubSlot/.test(ctx), 'no RC-only calls left');
  assert.ok(/const options = saveOptions\(\);/.test(ctx) && /loadClub\(saveStorage\.current, fresh, Date\.now\(\), warn, options\)/.test(ctx));
  assert.equal((ctx.match(/createClub\(saveStorage\.current, (true|false), gameNow\(\), options\)/g) ?? []).length, 2);
  assert.ok(/newClub\(gameNow\(\), saveOptions\(\)\)/.test(ctx), 'reset starts a club the same way');
  assert.ok(/flushSquadQueue\(g\)[\s\S]{0,120}commit\(flushed, false\);\s*save\(\);/.test(ctx), 'background: flush, then save at once');
  assert.equal((ctx.match(/advance\(applySquadPreTick\(g, (dt \* speed|seconds)\), (dt \* speed|seconds)\)/g) ?? []).length, 2);
  assert.ok(!/\badvance\(g,/.test(ctx), 'no advance without the pre-tick');
  assert.ok(/status === 'error' && newerSave \? <NewerSaveScreen/.test(ctx));
  const screen = readFileSync('components/NewerSaveScreen.tsx', 'utf8');
  assert.ok(!/new club/i.test(screen.replace(/^\/\/.*$/gm, '')), 'no "Start new club" on the newer-save screen');
  // Import wiring: base storage as deviceStorage; transfer.ts only behind the D7 build gate.
  const imp = readFileSync('context/saveImport.ts', 'utf8');
  assert.ok(/deviceStorage: base/.test(imp) && /gameSaveStorage\(base\)/.test(imp) && !imp.includes('test' + 'tools'));
  const gate = "process.env.EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT === 'true' && process.env.EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD === 'passed' && process.env.EXPO_PUBLIC_DOMAIN !== 'club-empire.replit.app'";
  assert.ok(imp.includes(gate) && readFileSync('game/testSaveGate.ts', 'utf8').includes(gate), 'same constant-folded gate as testSaveGate.ts');
  assert.ok(imp.indexOf("require('../game/save/transfer')") > imp.indexOf(gate), 'transfer.ts required only inside the gate');
  assert.ok(!/from '[^']*save\/transfer'/.test(imp + ctx), 'no static import of transfer.ts');

  console.log('save-gamecontext: flag off = RC writes byte for byte (6 states x 2), newer save refused without writes, first start newClub, WP16 call points, wiring ok');
}

main().catch((e) => { console.error(e); process.exit(1); });
