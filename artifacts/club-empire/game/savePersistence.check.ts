import assert from 'node:assert/strict';
import { createGame } from './engine';
import {
  BACKUP_KEY, loadSave, SAVE_KEY, startNewClub, UNREADABLE_LATEST_KEY, UNREADABLE_PREFIX, UnreadableSaveError, type SaveStorage,
} from './savePersistence';

// Load-path recovery with a fake AsyncStorage: unreadable saves never lock the
// game for good, and are never deleted or overwritten without a preserved copy.

class FakeStorage implements SaveStorage {
  data = new Map<string, string>();
  failWrites = new Set<string>();
  writes: string[] = [];
  async getItem(key: string) { return this.data.has(key) ? this.data.get(key)! : null; }
  async setItem(key: string, value: string) {
    if ([...this.failWrites].some(prefix => key.startsWith(prefix))) throw new Error(`disk full (${key})`);
    this.writes.push(key);
    this.data.set(key, value);
  }
}
const START = 1_700_000_000_000;
const good = JSON.stringify(createGame(START));
const older = JSON.stringify({ ...createGame(START - 1000), cash: 12.5 });
const unreadableKeys = (s: FakeStorage) => [...s.data.keys()].filter(k => k.startsWith(UNREADABLE_PREFIX));

async function main() {
  // No save at all, and a truly empty value, start a new club.
  for (const value of [null, '']) {
    const s = new FakeStorage();
    if (value !== null) s.data.set(SAVE_KEY, value);
    assert.deepEqual(await loadSave(s, START), { kind: 'new' });
    assert.deepEqual(unreadableKeys(s), []);
  }

  // A readable save loads and becomes the last-known-good backup.
  {
    const s = new FakeStorage();
    s.data.set(SAVE_KEY, good);
    const r = await loadSave(s, START);
    assert.equal(r.kind === 'loaded' && r.source, 'primary');
    assert.equal(s.data.get(BACKUP_KEY), good);
    // A failing backup write does not block loading.
    const t = new FakeStorage();
    t.data.set(SAVE_KEY, good);
    t.failWrites.add(BACKUP_KEY);
    const warnings: string[] = [];
    assert.equal((await loadSave(t, START, (m) => warnings.push(m))).kind, 'loaded');
    assert.equal(warnings.length, 1);
  }

  // Unreadable primary + valid backup: the primary is preserved first, then the backup loads.
  for (const broken of ['null', '   ', '{"version":2', JSON.stringify({ ...JSON.parse(good), cash: 'lots' }), JSON.stringify({ ...JSON.parse(good), version: 3 })]) {
    const s = new FakeStorage();
    s.data.set(SAVE_KEY, broken);
    s.data.set(BACKUP_KEY, older);
    const r = await loadSave(s, START);
    assert.ok(r.kind === 'loaded' && r.source === 'backup', broken);
    assert.equal(r.game.cash, 12.5);
    assert.ok(r.preservedKey?.startsWith(UNREADABLE_PREFIX));
    assert.ok(r.primaryError && /not been overwritten|JSON|Unexpected|Expected/.test(r.primaryError), r.primaryError ?? '');
    assert.equal(s.data.get(r.preservedKey!), broken, 'the unreadable save is kept byte for byte');
    assert.equal(s.data.get(SAVE_KEY), broken, 'loading itself never overwrites the primary');
    assert.ok(s.writes.indexOf(r.preservedKey!) >= 0);
  }

  // Missing primary but a backup: restore the backup (nothing to preserve).
  {
    const s = new FakeStorage();
    s.data.set(BACKUP_KEY, older);
    const r = await loadSave(s, START);
    assert.ok(r.kind === 'loaded' && r.source === 'backup' && r.preservedKey === null);
  }

  // Unreadable primary and no usable backup: error (Gate), primary untouched, a copy preserved.
  {
    const s = new FakeStorage();
    s.data.set(SAVE_KEY, 'null');
    s.data.set(BACKUP_KEY, '{broken');
    await assert.rejects(loadSave(s, START), (e: unknown) => {
      assert.ok(e instanceof UnreadableSaveError);
      assert.match(e.message, /not a club save/);
      assert.ok(e.preservedKey && s.data.get(e.preservedKey) === 'null');
      return true;
    });
    assert.equal(s.data.get(SAVE_KEY), 'null');
    // "Try again" does not pile up duplicate copies.
    await assert.rejects(loadSave(s, START + 5000));
    assert.equal(unreadableKeys(s).length, 1);
    // A different unreadable save gets its own copy.
    s.data.set(SAVE_KEY, '[]');
    await assert.rejects(loadSave(s, START + 6000));
    assert.equal(unreadableKeys(s).length, 2);
    assert.equal(s.data.get(UNREADABLE_LATEST_KEY), `${UNREADABLE_PREFIX}${START + 6000}`);

    // Explicit "start a new club" keeps the old save and returns a fresh club.
    const fresh = await startNewClub(s, START + 7000);
    assert.equal(fresh.preservedKey, `${UNREADABLE_PREFIX}${START + 6000}`, 'already preserved copy is reused');
    assert.equal(fresh.game.cash, createGame(START).cash);
    assert.equal(s.data.get(SAVE_KEY), '[]', 'startNewClub itself writes nothing to the primary');
  }

  // If the unreadable save cannot be preserved, nothing goes on: no backup restore that would overwrite it.
  {
    const s = new FakeStorage();
    s.data.set(SAVE_KEY, '{broken');
    s.data.set(BACKUP_KEY, older);
    s.failWrites.add(UNREADABLE_PREFIX);
    await assert.rejects(loadSave(s, START), (e: unknown) => e instanceof UnreadableSaveError && e.preservedKey === null);
    await assert.rejects(startNewClub(s, START));
    assert.equal(s.data.get(SAVE_KEY), '{broken');
  }

  console.log('Save persistence checks passed: empty/no save, backup on load, unreadable primary preserved then backup restored, no duplicate copies, explicit new club keeps the old save, preserve failure blocks overwrite.');
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
