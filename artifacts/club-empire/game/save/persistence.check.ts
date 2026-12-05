// @ts-nocheck -- Node-only check (node:assert, Buffer); like game/*.check.ts it is excluded from the app typecheck (tsconfig "exclude").
import assert from 'node:assert/strict';
import { advance, createGame, matchSeconds, parseSave, type Game } from '../engine';
import { simulateSeasonsCarry } from '../sim';
import {
  BACKUP_KEY, loadSave, MIGRATION_STAGING_KEY, NewerSaveError, PRE_SCHEMA_PREFIX, SAVE_KEY, UnreadableSaveError, type SaveStorage,
} from '../savePersistence';
import { migrateSave, saveHash } from './index';

// WP02 internal checks of the loader integration: framework OFF = RC 1.2.0, write-then-swap,
// pre-migration copy, kill at every write, newer-save refusal, round trip through 1.2.0.
type Raw = Record<string, unknown>;
class Killed extends Error {}

class FakeStorage implements SaveStorage {
  writes: string[] = [];
  failWrites = new Set<string>();
  /** Simulated process kill: the n-th setItem (0-based) never happens and nothing runs after it. */
  killAt = -1;
  dead = false;
  constructor(readonly data = new Map<string, string>()) {}
  async getItem(key: string) {
    if (this.dead) throw new Killed('dead');
    return this.data.has(key) ? this.data.get(key)! : null;
  }
  async setItem(key: string, value: string) {
    if (this.dead) throw new Killed('dead');
    if (this.writes.length === this.killAt) { this.dead = true; throw new Killed(`killed before writing ${key}`); }
    if ([...this.failWrites].some(p => key === p || (p.endsWith(':') && key.startsWith(p)))) throw new Error(`disk full (${key})`);
    this.writes.push(key);
    this.data.set(key, value);
  }
}

const START = 1_700_000_000_000;
const rcText = JSON.stringify(simulateSeasonsCarry(createGame(START), 3).game);
const ON = { framework: true } as const;
const strip = (g: Game) => { const o = { ...(g as Game & Raw) }; delete o.sch; delete o.clk; return o; };

async function main() {
  // 1. Framework OFF (default) = RC 1.2.0: same game, no new keys, primary never written.
  {
    const s = new FakeStorage(); s.data.set(SAVE_KEY, rcText);
    const r = await loadSave(s, START);
    assert.ok(r.kind === 'loaded' && r.source === 'primary' && !('migration' in r));
    assert.equal(JSON.stringify(r.game), JSON.stringify(parseSave(rcText)));
    assert.ok(!s.writes.includes(SAVE_KEY) && !s.writes.some(k => k.startsWith(PRE_SCHEMA_PREFIX) || k === MIGRATION_STAGING_KEY), s.writes.join());
    const s2 = new FakeStorage(); s2.data.set(SAVE_KEY, rcText);
    const r2 = await loadSave(s2, START, undefined, { framework: false });
    assert.equal(JSON.stringify(r2.kind === 'loaded' && r2.game), JSON.stringify(r.kind === 'loaded' && r.game));
    assert.deepEqual(s2.writes, s.writes);
    // Kill-switch (A-TEK-24): a TF1 save loaded with the framework OFF keeps its sections.
    const tf1 = JSON.stringify(migrateSave(JSON.parse(rcText)).save);
    const s3 = new FakeStorage(); s3.data.set(SAVE_KEY, tf1);
    const r3 = await loadSave(s3, START);
    assert.equal(r3.kind === 'loaded' && JSON.stringify(r3.game), JSON.stringify(parseSave(tf1)));
    assert.deepEqual([(r3 as { game: Raw }).game.clk, (r3 as { game: Raw }).game.sch], [{ rev: 1 }, { id: 'TF1', n: 1, min: 0 }]);
    // OFF never refuses a "newer" save (RC behaviour).
    const s4 = new FakeStorage(); s4.data.set(SAVE_KEY, JSON.stringify({ ...JSON.parse(rcText), sch: { id: 'TF9', n: 9, min: 9 } }));
    assert.equal((await loadSave(s4, START)).kind, 'loaded');
  }

  // 2. Framework ON: RC save -> TF1 with pre-migration copy, staging, swap, staging cleared.
  let referenceHash = '';
  {
    const s = new FakeStorage(); s.data.set(SAVE_KEY, rcText);
    const r = await loadSave(s, START, undefined, ON);
    assert.ok(r.kind === 'loaded' && r.source === 'primary');
    assert.deepEqual(r.migration, { from: 'RC1.2.0', to: 'TF1', applied: ['rc120-to-tf1'], swapped: true });
    const g = r.game as Game & Raw;
    assert.deepEqual([g.clk, g.sch], [{ rev: 1 }, { id: 'TF1', n: 1, min: 0 }]);
    assert.equal(JSON.stringify(strip(r.game)), JSON.stringify(parseSave(rcText)), 'nothing else changed');
    assert.equal(s.data.get(`${PRE_SCHEMA_PREFIX}RC1.2.0`), rcText, 'pre-migration copy = raw save');
    assert.equal(s.data.get(SAVE_KEY), JSON.stringify(r.game), 'primary holds the migrated save');
    assert.equal(s.data.get(MIGRATION_STAGING_KEY), '', 'staging cleared');
    assert.equal(s.data.get(BACKUP_KEY), rcText, 'backup = last good raw (RC rule)');
    const order = s.writes.filter(k => k === SAVE_KEY || k === MIGRATION_STAGING_KEY || k.startsWith(PRE_SCHEMA_PREFIX));
    assert.deepEqual(order, [`${PRE_SCHEMA_PREFIX}RC1.2.0`, MIGRATION_STAGING_KEY, SAVE_KEY, MIGRATION_STAGING_KEY], 'write-then-swap order');
    referenceHash = saveHash(r.game);
    // Second start: no migration, no writes of the primary, same game.
    const before = s.writes.length;
    const again = await loadSave(s, START, undefined, ON);
    assert.ok(again.kind === 'loaded' && !again.migration);
    assert.equal(saveHash((again as { game: Game }).game), referenceHash, 'idempotent across starts');
    assert.ok(!s.writes.slice(before).includes(SAVE_KEY));
    // The pre-migration copy is never overwritten.
    s.data.set(SAVE_KEY, rcText);
    s.data.set(`${PRE_SCHEMA_PREFIX}RC1.2.0`, 'older copy');
    await loadSave(s, START, undefined, ON);
    assert.equal(s.data.get(`${PRE_SCHEMA_PREFIX}RC1.2.0`), 'older copy');
  }

  // 3. Kill at every write (A-SAV-12): the primary always loads (old or fully migrated) and a
  //    restart ends with the same save (same hash).
  {
    const probe = new FakeStorage(); probe.data.set(SAVE_KEY, rcText);
    await loadSave(probe, START, undefined, ON);
    const total = probe.writes.length;
    assert.ok(total >= 4);
    for (let k = 0; k <= total; k++) {
      const data = new Map([[SAVE_KEY, rcText]]);
      const s = new FakeStorage(data); s.killAt = k;
      try { await loadSave(s, START, undefined, ON); } catch (error) { if (!(error instanceof Killed)) throw error; }
      const primary = data.get(SAVE_KEY)!;
      assert.ok(primary === rcText || saveHash(parseSave(primary)) === referenceHash, `kill at write ${k}: primary is old or complete`);
      parseSave(primary);
      const restart = new FakeStorage(data);
      const r = await loadSave(restart, START, undefined, ON);
      assert.ok(r.kind === 'loaded' && r.source === 'primary', `kill at write ${k}: restart loads the primary`);
      assert.equal(saveHash(r.game), referenceHash, `kill at write ${k}: same result after restart`);
      assert.equal(data.get(SAVE_KEY), JSON.stringify(r.game), `kill at write ${k}: primary migrated after restart`);
      assert.equal(data.get(`${PRE_SCHEMA_PREFIX}RC1.2.0`), rcText);
      assert.ok(!data.get(MIGRATION_STAGING_KEY), `kill at write ${k}: no stale staging copy after restart`);
    }
  }

  // 4. Failing writes: the save loads unmigrated (RC behaviour) and the primary is untouched.
  for (const failing of [PRE_SCHEMA_PREFIX, MIGRATION_STAGING_KEY, SAVE_KEY]) {
    const s = new FakeStorage(); s.data.set(SAVE_KEY, rcText); s.failWrites.add(failing);
    const warnings: string[] = [];
    const r = await loadSave(s, START, (m) => warnings.push(m), ON);
    assert.ok(r.kind === 'loaded' && r.source === 'primary' && !r.migration, failing);
    assert.equal(JSON.stringify(r.game), JSON.stringify(parseSave(rcText)), `${failing}: unmigrated game`);
    assert.equal(s.data.get(SAVE_KEY), rcText, `${failing}: primary untouched`);
    assert.equal(warnings.length, 1, `${failing}: one warning`);
    // Next start with working storage migrates.
    s.failWrites.clear();
    const next = await loadSave(s, START, undefined, ON);
    assert.equal(saveHash((next as { game: Game }).game), referenceHash, `${failing}: retry succeeds`);
  }

  // 5. Newer save (A-SAV-05): refused before anything is written; the backup is never used.
  {
    const newer = JSON.stringify({ ...JSON.parse(rcText), sch: { id: 'TF4', n: 4, min: 2 } });
    const s = new FakeStorage(); s.data.set(SAVE_KEY, newer); s.data.set(BACKUP_KEY, rcText);
    await assert.rejects(loadSave(s, START, undefined, ON), (e: Error) => e instanceof NewerSaveError && e.schemaId === 'TF4' && /not been overwritten/.test(e.message));
    assert.deepEqual(s.writes, []);
    // Primary unreadable and the backup is newer: refused too (never load older data over it).
    const s2 = new FakeStorage(); s2.data.set(SAVE_KEY, '{broken'); s2.data.set(BACKUP_KEY, newer);
    await assert.rejects(loadSave(s2, START, undefined, ON), NewerSaveError);
    assert.equal(s2.data.get(BACKUP_KEY), newer);
    // A newer save whose min this build meets is played; marker and unknown sections are kept.
    const playable = JSON.stringify({ ...JSON.parse(rcText), sch: { id: 'TF4', n: 4, min: 0 }, clk: { rev: 3, z: 1 }, cup: { rev: 1 } });
    const s3 = new FakeStorage(); s3.data.set(SAVE_KEY, playable);
    const r3 = await loadSave(s3, START, undefined, ON);
    assert.ok(r3.kind === 'loaded' && !r3.migration);
    const g3 = (r3 as { game: Raw }).game;
    assert.deepEqual([g3.sch, g3.clk, g3.cup], [{ id: 'TF4', n: 4, min: 0 }, { rev: 3, z: 1 }, { rev: 1 }]);
    // Unreadable primary still follows the RC path (preserved, error) with the framework on.
    const s4 = new FakeStorage(); s4.data.set(SAVE_KEY, '{broken');
    await assert.rejects(loadSave(s4, START, undefined, ON), UnreadableSaveError);
  }

  // 6. Backup path: migrated in memory only; the caller writes it (as in RC).
  {
    const s = new FakeStorage(); s.data.set(SAVE_KEY, '{broken'); s.data.set(BACKUP_KEY, rcText);
    const r = await loadSave(s, START, undefined, ON);
    assert.ok(r.kind === 'loaded' && r.source === 'backup');
    assert.deepEqual(r.migration, { from: 'RC1.2.0', to: 'TF1', applied: ['rc120-to-tf1'], swapped: false });
    assert.equal(saveHash(r.game), referenceHash);
    assert.equal(s.data.get(SAVE_KEY), '{broken', 'primary not written by the backup path');
    assert.equal(s.data.get(`${PRE_SCHEMA_PREFIX}RC1.2.0`), rcText);
  }

  // 7. Round trip TF1 -> RC 1.2.0 (framework OFF loader + play + save) -> TF1.
  {
    const s = new FakeStorage(); s.data.set(SAVE_KEY, rcText);
    const tf1 = await loadSave(s, START, undefined, ON);
    const rc = await loadSave(s, START);               // 1.2.0 load path
    const g = (rc as { game: Game }).game;
    const played = advance(g, matchSeconds(g) * 4 + 1);
    s.data.set(SAVE_KEY, JSON.stringify(played));       // 1.2.0 writes the whole save
    const back = await loadSave(s, START, undefined, ON);
    assert.ok(back.kind === 'loaded' && !back.migration, 'no re-migration after 1.2.0');
    const bg = back.game as Game & Raw, tg = (tf1 as { game: Raw }).game;
    assert.deepEqual([bg.clk, bg.sch], [tg.clk, tg.sch], 'sections survive 1.2.0');
    assert.equal(bg.league.round !== (tg as unknown as Game).league.round || bg.league.season !== (tg as unknown as Game).league.season, true, 'progress made in 1.2.0 kept');
    assert.equal(s.data.get(SAVE_KEY), JSON.stringify(played), 'no rewrite needed');
  }

  console.log('Save loader framework checks passed: OFF = RC, write-then-swap, pre-migration copy, kill at every write, failing writes, newer-save refusal, backup path, 1.2.0 round trip.');
}

main().catch((error) => { console.error(error); process.exit(1); });
