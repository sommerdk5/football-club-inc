import assert from 'node:assert/strict';
import { advance, createGame, matchSeconds, parseSave, type Game } from './engine';
import { simulateSeasonsCarry } from './sim';
import {
  BACKUP_KEY, loadSave, MIGRATION_STAGING_KEY, NewerSaveError, newClub, PRE_SCHEMA_PREFIX, SAVE_KEY, SECTION_QUARANTINE_PREFIX,
  startNewClub, UnreadableSaveError, type SaveStorage,
} from './savePersistence';
import { COPIES_INDEX_KEY, MIGRATION_STEPS, migrateSave, preSchemaContentMatches, preSchemaKey, quarantineKey, recordCopy, saveHash, type MigrationStep } from './save';

// WP02 internal checks of the loader integration: framework OFF = RC 1.2.0, newer-save refusal
// with the flag on and off, write-then-swap, per-save pre-migration copy, copy clean-up, section
// quarantine, kill at every write, lying storage, protected-data invariant, 1.2.0 round trip.
type Raw = Record<string, unknown>;
class Killed extends Error {}

class FakeStorage implements SaveStorage {
  writes: string[] = [];
  failWrites = new Set<string>();
  /** Keys whose writes "succeed" but store a truncated value (a lying disk). */
  lie = new Set<string>();
  /** Simulated process kill: the n-th setItem (0-based) never happens and nothing runs after it. */
  killAt = -1;
  dead = false;
  constructor(readonly data = new Map<string, string>()) {}
  private match(set: Set<string>, key: string) { return [...set].some(p => key === p || (p.endsWith(':') && key.startsWith(p))); }
  async getItem(key: string) {
    if (this.dead) throw new Killed('dead');
    return this.data.has(key) ? this.data.get(key)! : null;
  }
  async setItem(key: string, value: string) {
    if (this.dead) throw new Killed('dead');
    if (this.writes.length === this.killAt) { this.dead = true; throw new Killed(`killed before writing ${key}`); }
    if (this.match(this.failWrites, key)) throw new Error(`disk full (${key})`);
    this.writes.push(key);
    this.data.set(key, this.match(this.lie, key) ? value.slice(0, Math.floor(value.length / 2)) : value);
  }
}

const START = 1_700_000_000_000;
const rcText = JSON.stringify(simulateSeasonsCarry(createGame(START), 3).game);
const rcGame = parseSave(rcText);
const PRE = preSchemaKey('RC1.2.0', rcGame, rcText);
const ON = { framework: true } as const;
const strip = (g: Game) => { const o = { ...(g as Game & Raw) }; delete o.sch; delete o.clk; return o; };
const gameOf = (r: Awaited<ReturnType<typeof loadSave>>) => { assert.equal(r.kind, 'loaded'); return (r as { game: Game & Raw }).game; };

async function main() {
  assert.ok(PRE.startsWith(`${PRE_SCHEMA_PREFIX}RC1.2.0:${rcGame.identitySeed}:`) && /:[0-9a-f]{12}$/.test(PRE), PRE);

  // 1. Framework OFF (default) = RC 1.2.0: same game, no new keys, primary never written.
  {
    const s = new FakeStorage(); s.data.set(SAVE_KEY, rcText);
    const r = await loadSave(s, START);
    assert.ok(r.kind === 'loaded' && r.source === 'primary' && !('migration' in r));
    assert.equal(JSON.stringify(r.game), JSON.stringify(rcGame));
    assert.deepEqual(s.writes, [BACKUP_KEY], 'OFF writes exactly what RC writes (backup only)');
    const s2 = new FakeStorage(); s2.data.set(SAVE_KEY, rcText);
    const r2 = await loadSave(s2, START, undefined, { framework: false });
    assert.equal(JSON.stringify(gameOf(r2)), JSON.stringify(r.game));
    assert.deepEqual(s2.writes, s.writes);
    // Kill-switch (A-TEK-24): a TF1 save loaded with the framework OFF keeps its sections.
    const tf1 = JSON.stringify(migrateSave(JSON.parse(rcText)).save);
    const s3 = new FakeStorage(); s3.data.set(SAVE_KEY, tf1);
    const g3 = gameOf(await loadSave(s3, START));
    assert.equal(JSON.stringify(g3), JSON.stringify(parseSave(tf1)));
    assert.deepEqual([g3.clk, g3.sch], [{ rev: 1 }, { id: 'TF1', n: 1, min: 0 }]);
    // Unreadable primary -> backup, OFF: same writes as RC (unreadable copy, then nothing else).
    const s5 = new FakeStorage(); s5.data.set(SAVE_KEY, '{broken'); s5.data.set(BACKUP_KEY, rcText);
    const r5 = await loadSave(s5, START);
    assert.ok(r5.kind === 'loaded' && r5.source === 'backup' && !r5.migration);
    assert.equal(JSON.stringify(r5.game), JSON.stringify(rcGame));
    assert.ok(s5.writes.every(k => k.startsWith('club-empire/save/v1:unreadable')), s5.writes.join());
  }

  // 2. R2: the newer-save refusal runs with the flag OFF too, before any write.
  for (const options of [{}, { framework: false }, ON]) {
    const newer = JSON.stringify({ ...JSON.parse(rcText), sch: { id: 'TF9', n: 9, min: 9 } });
    const s = new FakeStorage(); s.data.set(SAVE_KEY, newer); s.data.set(BACKUP_KEY, rcText);
    await assert.rejects(loadSave(s, START, undefined, options), (e: Error) => e instanceof NewerSaveError && e.schemaId === 'TF9' && /not been overwritten/.test(e.message));
    assert.deepEqual(s.writes, [], `${JSON.stringify(options)}: nothing written`);
    // R10: unreadable primary + newer backup: refused before the unreadable copy is written.
    const s2 = new FakeStorage(); s2.data.set(SAVE_KEY, '{broken'); s2.data.set(BACKUP_KEY, newer);
    await assert.rejects(loadSave(s2, START, undefined, options), NewerSaveError);
    assert.deepEqual(s2.writes, [], `${JSON.stringify(options)}: backup path writes nothing`);
    // Missing primary + newer backup.
    const s3 = new FakeStorage(); s3.data.set(BACKUP_KEY, newer);
    await assert.rejects(loadSave(s3, START, undefined, options), NewerSaveError);
    assert.deepEqual(s3.writes, []);
  }

  // 3. Framework ON: RC save -> TF1 with per-save pre-migration copy, staging, swap, clean-up.
  let referenceHash = '';
  {
    const s = new FakeStorage(); s.data.set(SAVE_KEY, rcText);
    const r = await loadSave(s, START, undefined, ON);
    assert.ok(r.kind === 'loaded' && r.source === 'primary');
    assert.deepEqual(r.migration, { from: 'RC1.2.0', to: 'TF1', applied: ['rc120-to-tf1'], swapped: true });
    const g = gameOf(r);
    assert.deepEqual([g.clk, g.sch], [{ rev: 1 }, { id: 'TF1', n: 1, min: 0 }]);
    assert.equal(JSON.stringify(strip(g)), JSON.stringify(rcGame), 'nothing else changed');
    assert.equal(s.data.get(PRE), rcText, 'pre-migration copy = raw save');
    assert.deepEqual(JSON.parse(s.data.get(COPIES_INDEX_KEY)!), { v: 1, preSchema: [PRE], preImport: [], quarantine: [] });
    assert.equal(s.data.get(SAVE_KEY), JSON.stringify(g), 'primary holds the migrated save');
    assert.equal(s.data.get(MIGRATION_STAGING_KEY), '', 'staging cleared');
    assert.equal(s.data.get(BACKUP_KEY), rcText, 'backup = unmigrated raw (the real torn-write protection)');
    const order = s.writes.filter(k => k !== BACKUP_KEY && !k.includes('league'));
    assert.deepEqual(order, [PRE, COPIES_INDEX_KEY, MIGRATION_STAGING_KEY, SAVE_KEY, MIGRATION_STAGING_KEY], 'write-then-swap order');
    referenceHash = saveHash(g);
    // Second start: no migration, no writes of the primary, same game.
    const before = s.writes.length;
    const again = await loadSave(s, START, undefined, ON);
    assert.ok(again.kind === 'loaded' && !again.migration);
    assert.equal(saveHash(gameOf(again)), referenceHash, 'idempotent across starts');
    assert.deepEqual(s.writes.slice(before), [BACKUP_KEY]);
    // v2.1: a value under this save's pre-migration key that does not hash to the key is garbage:
    // replaced by the verified copy, then the migration proceeds (was: refused forever in v2).
    // A value that does hash to the key is never overwritten (5b, preSchemaContentMatches).
    const c = new FakeStorage(); c.data.set(SAVE_KEY, rcText); c.data.set(PRE, 'other copy');
    const warnings: string[] = [];
    const rc = await loadSave(c, START, (m) => warnings.push(m), ON);
    assert.ok(rc.kind === 'loaded' && rc.migration?.swapped);
    assert.equal(c.data.get(PRE), rcText); assert.equal(saveHash(gameOf(rc)), referenceHash); assert.equal(warnings.length, 0);
  }

  // 4. Kill at every write (A-SAV-12): the primary always loads (old or fully migrated) and a
  //    restart ends with the same save (same hash) and no stale staging copy.
  {
    const probe = new FakeStorage(); probe.data.set(SAVE_KEY, rcText);
    await loadSave(probe, START, undefined, ON);
    const total = probe.writes.length;
    assert.ok(total >= 6, `${total}`);
    for (let k = 0; k <= total; k++) {
      const data = new Map([[SAVE_KEY, rcText]]);
      const s = new FakeStorage(data); s.killAt = k;
      try { await loadSave(s, START, undefined, ON); } catch (error) { if (!(error instanceof Killed)) throw error; }
      const primary = data.get(SAVE_KEY)!;
      assert.ok(primary === rcText || saveHash(parseSave(primary)) === referenceHash, `kill at write ${k}: primary is old or complete`);
      const r = await loadSave(new FakeStorage(data), START, undefined, ON);
      assert.ok(r.kind === 'loaded' && r.source === 'primary', `kill at write ${k}: restart loads the primary`);
      assert.equal(saveHash(r.game), referenceHash, `kill at write ${k}: same result after restart`);
      assert.equal(data.get(SAVE_KEY), JSON.stringify(r.game), `kill at write ${k}: primary migrated after restart`);
      assert.equal(data.get(PRE), rcText);
      assert.ok(!data.get(MIGRATION_STAGING_KEY), `kill at write ${k}: no stale staging copy after restart`);
    }
  }

  // 5. Failing writes and a lying disk (R8): the save loads unmigrated, the primary is untouched.
  const failCases: [string, (s: FakeStorage) => void][] = [
    ['pre-schema fails', s => s.failWrites.add(PRE_SCHEMA_PREFIX)],
    ['staging fails', s => s.failWrites.add(MIGRATION_STAGING_KEY)],
    ['primary fails', s => s.failWrites.add(SAVE_KEY)],
    ['pre-schema read-back differs', s => s.lie.add(PRE_SCHEMA_PREFIX)],
    ['staging read-back differs', s => s.lie.add(MIGRATION_STAGING_KEY)],
  ];
  for (const [label, setup] of failCases) {
    const s = new FakeStorage(); s.data.set(SAVE_KEY, rcText); setup(s);
    const warnings: string[] = [];
    const r = await loadSave(s, START, (m) => warnings.push(m), ON);
    assert.ok(r.kind === 'loaded' && r.source === 'primary' && !r.migration, label);
    assert.equal(JSON.stringify(r.game), JSON.stringify(rcGame), `${label}: unmigrated game`);
    assert.equal(s.data.get(SAVE_KEY), rcText, `${label}: primary untouched`);
    assert.equal(warnings.length, 1, `${label}: one warning (${warnings})`);
    s.failWrites.clear(); s.lie.clear();
    // v2.1: junk a lying disk left under the pre-schema key is replaced on the retry (no manual clean-up).
    const next = await loadSave(s, START, undefined, ON);
    assert.equal(saveHash(gameOf(next)), referenceHash, `${label}: retry succeeds`);
    assert.equal(s.data.get(PRE), rcText, `${label}: verified copy under the key`);
  }

  // 5b. v2.1 (test agent finding): garbage under the save's own sha-named pre-schema key (torn
  //     write, lying disk) is provably not the copy: it is overwritten with the verified copy and
  //     the migration proceeds. A value that hashes to the key's sha is never overwritten, and the
  //     primary is not touched until the copy reads back.
  assert.equal(preSchemaContentMatches(PRE, rcText), true, 'the real copy matches its key');
  for (const junk of [rcText.slice(0, Math.floor(rcText.length / 2)), 'x', rcText + ' ', '\u0000'.repeat(8)]) {
    assert.equal(preSchemaContentMatches(PRE, junk), false);
    const s = new FakeStorage(); s.data.set(SAVE_KEY, rcText); s.data.set(PRE, junk);
    const r = await loadSave(s, START, undefined, ON);
    assert.ok(r.kind === 'loaded' && r.migration?.swapped, `junk ${junk.length}: migrates`);
    assert.equal(s.data.get(PRE), rcText, 'junk replaced by the verified copy');
    assert.equal(saveHash(gameOf(r)), referenceHash);
    // Still lying: the copy never verifies, so the primary stays the RC save.
    const l = new FakeStorage(); l.data.set(SAVE_KEY, rcText); l.data.set(PRE, junk); l.lie.add(PRE_SCHEMA_PREFIX);
    const rl = await loadSave(l, START, () => {}, ON);
    assert.ok(rl.kind === 'loaded' && !rl.migration); assert.equal(l.data.get(SAVE_KEY), rcText, 'primary untouched while unverified');
  }
  {
    // A value whose content hashes to the key's sha is a real copy: never overwritten. (A true
    // collision cannot be built; the guard is shown with a key named after a different text.)
    const other = JSON.stringify({ ...JSON.parse(rcText), cash: 1 });
    const key = preSchemaKey('RC1.2.0', rcGame, other);
    assert.equal(preSchemaContentMatches(key, other), true);
    assert.equal(preSchemaContentMatches(key, rcText), false);
  }

  // 6. R8: the loader's own invariant rejects a step that changes protected data.
  for (const [label, change] of [
    ['cash', (g: Raw) => ({ ...g, cash: (g.cash as number) + 1 })],
    ['receipts', (g: Raw) => ({ ...g, shopReceiptIds: [] })],
    ['ad claim', (g: Raw) => ({ ...g, testAdClaimedAt: 123 })],
  ] as [string, (g: Raw) => Raw][]) {
    const bad: MigrationStep = { ...MIGRATION_STEPS[0], apply: <T extends Record<string, unknown>>(save: T) => change(MIGRATION_STEPS[0].apply(save)) as T };
    const shop = { ...JSON.parse(rcText), shopReceiptIds: ['tx-1', 'refund_' + 'a'.repeat(40) + '=5'], testAdClaimedAt: 7 };
    const s = new FakeStorage(); s.data.set(SAVE_KEY, JSON.stringify(shop));
    const warnings: string[] = [];
    const r = await loadSave(s, START, (m) => warnings.push(m), { ...ON, migrationSteps: [bad] });
    assert.ok(r.kind === 'loaded' && !r.migration, label);
    assert.equal(s.data.get(SAVE_KEY), JSON.stringify(shop), `${label}: primary untouched`);
    assert.deepEqual([gameOf(r).cash, gameOf(r).shopReceiptIds, gameOf(r).testAdClaimedAt], [shop.cash, shop.shopReceiptIds, 7], label);
    assert.ok(warnings.some(w => /validation/.test(w)), label);
    assert.ok(![...s.data.keys()].some(k => k.startsWith(PRE_SCHEMA_PREFIX)), `${label}: nothing copied before validation`);
  }

  // 7. R4: an invalid section is quarantined (verified) before it is recreated.
  {
    const tf1 = migrateSave(JSON.parse(rcText)).save as Raw;
    const value = { rev: 'one', counters: [1, 2, 3] };
    const s = new FakeStorage(); s.data.set(SAVE_KEY, JSON.stringify({ ...tf1, clk: value }));
    const r = await loadSave(s, START, undefined, ON);
    assert.ok(r.kind === 'loaded' && r.migration);
    assert.deepEqual(r.migration!.applied, ['repair:clk']);
    assert.deepEqual(gameOf(r).clk, { rev: 1 });
    const qk = quarantineKey('clk', value);
    assert.ok(qk.startsWith(`${SECTION_QUARANTINE_PREFIX}clk:`));
    assert.equal(s.data.get(qk), JSON.stringify(value));
    assert.ok(s.writes.indexOf(qk) < s.writes.indexOf(SAVE_KEY), 'quarantine before swap');
    assert.ok(!s.writes.some(k => k.startsWith(PRE_SCHEMA_PREFIX)), 'repair is not a schema change');
    // Quarantine write fails: no repair, nothing lost.
    const f = new FakeStorage(); const text = JSON.stringify({ ...tf1, clk: value }); f.data.set(SAVE_KEY, text); f.failWrites.add(SECTION_QUARANTINE_PREFIX);
    const rf = await loadSave(f, START, undefined, ON);
    assert.ok(rf.kind === 'loaded' && !rf.migration); assert.deepEqual(gameOf(rf).clk, value); assert.equal(f.data.get(SAVE_KEY), text);
    // At most the 5 newest quarantine copies are kept (same index and rules as R11).
    const q = new FakeStorage();
    const qkeys: string[] = [];
    for (let i = 0; i < 7; i++) {
      const v = { rev: 'bad', i };
      q.data.set(SAVE_KEY, JSON.stringify({ ...tf1, clk: v }));
      const rq = await loadSave(q, START, undefined, ON);
      assert.ok(rq.kind === 'loaded' && rq.migration, `quarantine ${i}`);
      qkeys.push(quarantineKey('clk', v));
    }
    assert.deepEqual(JSON.parse(q.data.get(COPIES_INDEX_KEY)!).quarantine, qkeys.slice(2), 'index holds the 5 newest');
    assert.deepEqual(qkeys.map(k => q.data.get(k)), ['', '', ...qkeys.slice(2).map((_, i) => JSON.stringify({ rev: 'bad', i: i + 2 }))], 'two oldest deleted');
    assert.ok(!q.writes.some(k => k === SAVE_KEY && q.data.get(SAVE_KEY) === ''), 'save never blanked');
    // A tampered quarantine index can only delete quarantine copies.
    const t = new FakeStorage();
    t.data.set(COPIES_INDEX_KEY, JSON.stringify({ v: 1, preSchema: [], preImport: [], quarantine: [SAVE_KEY, BACKUP_KEY, PRE, 'a', 'b', 'c', 'd', 'e'] }));
    assert.deepEqual(await recordCopy(t, 'quarantine', `${SECTION_QUARANTINE_PREFIX}clk:x`), []);
    assert.ok(!t.writes.includes(SAVE_KEY) && !t.writes.includes(BACKUP_KEY) && !t.writes.includes(PRE));
    await assert.rejects(recordCopy(t, 'quarantine', PRE));
  }

  // 8. R11: at most 2 pre-migration copies + the active club's; never another key.
  {
    const s = new FakeStorage();
    const clubs = [START, START + 1, START + 2].map(t => JSON.stringify(createGame(t)));
    const keys: string[] = [];
    for (const text of clubs) {
      s.data.set(SAVE_KEY, text);
      await loadSave(s, START, undefined, ON);
      keys.push(preSchemaKey('RC1.2.0', parseSave(text), text));
    }
    assert.equal(new Set(keys).size, 3, 'one key per save');
    assert.equal(s.data.get(keys[0]), '', 'oldest copy deleted');
    assert.equal(s.data.get(keys[1]), clubs[1]); assert.equal(s.data.get(keys[2]), clubs[2]);
    assert.deepEqual(JSON.parse(s.data.get(COPIES_INDEX_KEY)!).preSchema, [keys[1], keys[2]]);
    // The active club's older copies are protected even when they are not among the newest 2.
    const t = new FakeStorage();
    const own = `${PRE_SCHEMA_PREFIX}RC1.2.0:42:aaaaaaaaaaaa`;
    t.data.set(COPIES_INDEX_KEY, JSON.stringify({ v: 1, preSchema: [own, `${PRE_SCHEMA_PREFIX}RC1.2.0:1:b`, `${PRE_SCHEMA_PREFIX}RC1.2.0:2:c`, SAVE_KEY], preImport: [] }));
    const removed = await recordCopy(t, 'preSchema', `${PRE_SCHEMA_PREFIX}TF1:42:dddddddddddd`, k => k.includes(':42:'));
    assert.deepEqual(removed, [`${PRE_SCHEMA_PREFIX}RC1.2.0:1:b`]);
    assert.ok(!t.writes.includes(SAVE_KEY), 'a tampered index never deletes the save');
    await assert.rejects(recordCopy(t, 'preSchema', SAVE_KEY));
  }

  // 9. R3: a new club starts on TF1 when the flag is on; nothing to migrate or copy later.
  {
    assert.equal(JSON.stringify(newClub(START)), JSON.stringify(createGame(START)), 'flag off: RC new club');
    const g = newClub(START, ON) as Game & Raw;
    assert.deepEqual([g.sch, g.clk], [{ id: 'TF1', n: 1, min: 0 }, { rev: 1 }]);
    const s = new FakeStorage(); s.data.set(SAVE_KEY, JSON.stringify(g));
    const r = await loadSave(s, START, undefined, ON);
    assert.ok(r.kind === 'loaded' && !r.migration);
    assert.ok(!s.writes.some(k => k.startsWith(PRE_SCHEMA_PREFIX)));
    const fresh = new FakeStorage(); fresh.data.set(SAVE_KEY, '{broken');
    const started = await startNewClub(fresh, START, ON);
    assert.deepEqual((started.game as Game & Raw).sch, { id: 'TF1', n: 1, min: 0 });
    assert.ok(started.preservedKey);
    assert.equal(((await startNewClub(new FakeStorage(), START)).game as Game & Raw).sch, undefined, 'flag off: RC new club');
  }

  // 10. Unreadable primary still follows the RC path; backup path migrates in memory only.
  {
    const s4 = new FakeStorage(); s4.data.set(SAVE_KEY, '{broken');
    await assert.rejects(loadSave(s4, START, undefined, ON), UnreadableSaveError);
    const s = new FakeStorage(); s.data.set(SAVE_KEY, '{broken'); s.data.set(BACKUP_KEY, rcText);
    const r = await loadSave(s, START, undefined, ON);
    assert.ok(r.kind === 'loaded' && r.source === 'backup');
    assert.deepEqual(r.migration, { from: 'RC1.2.0', to: 'TF1', applied: ['rc120-to-tf1'], swapped: false });
    assert.equal(saveHash(r.game), referenceHash);
    assert.equal(s.data.get(SAVE_KEY), '{broken', 'primary not written by the backup path');
    assert.equal(s.data.get(PRE), rcText);
    // A playable newer save (min met) keeps its marker and unknown sections.
    const playable = JSON.stringify({ ...JSON.parse(rcText), sch: { id: 'TF4', n: 4, min: 0 }, clk: { rev: 3, z: 1 }, cup: { rev: 1 } });
    const s3 = new FakeStorage(); s3.data.set(SAVE_KEY, playable);
    const r3 = await loadSave(s3, START, undefined, ON);
    assert.ok(r3.kind === 'loaded' && !r3.migration);
    assert.deepEqual([gameOf(r3).sch, gameOf(r3).clk, gameOf(r3).cup], [{ id: 'TF4', n: 4, min: 0 }, { rev: 3, z: 1 }, { rev: 1 }]);
  }

  // 11. Round trip TF1 -> RC 1.2.0 (framework OFF loader + play + save) -> TF1.
  {
    const s = new FakeStorage(); s.data.set(SAVE_KEY, rcText);
    const tg = gameOf(await loadSave(s, START, undefined, ON));
    const g = gameOf(await loadSave(s, START));   // 1.2.0 load path
    const played = advance(g, matchSeconds(g) * 4 + 1);
    s.data.set(SAVE_KEY, JSON.stringify(played));  // 1.2.0 writes the whole save
    const back = await loadSave(s, START, undefined, ON);
    assert.ok(back.kind === 'loaded' && !back.migration, 'no re-migration after 1.2.0');
    const bg = gameOf(back);
    assert.deepEqual([bg.clk, bg.sch], [tg.clk, tg.sch], 'sections survive 1.2.0');
    assert.ok(bg.league.round !== tg.league.round || bg.league.season !== tg.league.season, 'progress made in 1.2.0 kept');
    assert.equal(s.data.get(SAVE_KEY), JSON.stringify(played), 'no rewrite needed');
  }

  console.log('Save loader framework checks passed: OFF = RC, newer-save refusal (flag on/off, backup path, 0 writes), write-then-swap, per-save copy + clean-up, quarantine, kill at every write, lying disk, protected-data invariant, new clubs on TF1, 1.2.0 round trip.');
}

main().catch((error) => { console.error(error); process.exit(1); });
