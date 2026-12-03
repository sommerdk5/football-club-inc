import assert from 'node:assert/strict';
import { advance, parseSave, type Game } from './engine';
import {
  discardQuarantinedLeague, LEAGUE_CONFIG, LS_REV, migrateLeagueOnLoad, migrateRevision, restoreQuarantinedLeague,
  validateLeague, type LsMigration,
} from './league';
import { clone, clubWith, invariants, json, oldBuild, PERIOD, playActive, stripLeague } from './league/testSupport';
import { BACKUP_KEY, LEAGUE_QUARANTINE_PREFIX, loadSave, preserveLeagueCopies, PRE_LEAGUE_KEY, SAVE_KEY, type SaveStorage } from './savePersistence';

// Defective league data (T3): validate -> field-level repair -> only if irreparable,
// quarantine the defective copy (in the save and under its own storage key) and
// re-initialise. Club, cash, players, purchases and offices are never touched, the save is
// never rejected because of `ls`, and a quarantined copy can be restored.

const cfg = LEAGUE_CONFIG;
const base = playActive(clubWith(31, [50, 60, 30, 30, 12]), 23); // dept 0/1 have Development teams
base.shopReceiptIds = ['receipt-1', 'receipt-2'];
base.cashShopRateHistory = [{ activeSeconds: 1, netCashPerMinute: 3 }];
base.claimed = ['first-level', 'league:first-match'];
base.offices = { hr: true };
const good = parseSave(json(base));
assert.deepEqual(invariants(good), []);
const outside = json(stripLeague(good));

type Case = { label: string; mutate: (ls: any) => unknown; expect: 'repaired' | 'quarantined' };
const firstTeam = (ls: any) => ls.teams.find((t: any) => t.d === 0);
const cases: Case[] = [
  { label: 'ls is a string', mutate: () => 'garbage', expect: 'quarantined' },
  { label: 'ls is an array', mutate: () => [1, 2, 3], expect: 'quarantined' },
  { label: 'ls is null', mutate: () => null, expect: 'quarantined' },
  { label: 'rev 0', mutate: ls => ({ ...ls, rev: 0 }), expect: 'quarantined' },
  { label: 'rev as string', mutate: ls => ({ ...ls, rev: '1' }), expect: 'quarantined' },
  { label: 'teams missing', mutate: ls => ({ ...ls, teams: undefined }), expect: 'quarantined' },
  { label: 'teams is an object', mutate: ls => ({ ...ls, teams: {} }), expect: 'quarantined' },
  { label: 'NaN (null) in totals', mutate: ls => { firstTeam(ls).tot[3] = null; return ls; }, expect: 'repaired' },
  { label: 'invalid form characters', mutate: ls => { firstTeam(ls).form = 'W?L'; return ls; }, expect: 'repaired' },
  { label: 'history over the cap', mutate: ls => { const t = firstTeam(ls); t.hist = Array.from({ length: cfg.histSeasons + 5 }, (_, i) => [i + 1, 5, 3, 1, 1, 1, 3, 3, 0]); return ls; }, expect: 'repaired' },
  { label: 'division out of range', mutate: ls => { firstTeam(ls).div = 99; return ls; }, expect: 'repaired' },
  { label: 'duplicate team id', mutate: ls => { ls.teams.push({ ...clone(firstTeam(ls)), s: 7 }); return ls; }, expect: 'repaired' },
  { label: 'duplicate active slot', mutate: ls => { ls.teams.push({ ...clone(firstTeam(ls)), id: ls.nextTeamId++ }); return ls; }, expect: 'repaired' },
  { label: 'group with unknown member', mutate: ls => { ls.divs[0].m[0] = 9999; return ls; }, expect: 'repaired' },
  { label: 'group rows wrong length', mutate: ls => { ls.divs[1].r.pop(); return ls; }, expect: 'repaired' },
  { label: 'calendar round past season', mutate: ls => { ls.cal.round = 99; return ls; }, expect: 'repaired' },
  { label: 'calendar deadline NaN', mutate: ls => { ls.cal.next = null; return ls; }, expect: 'repaired' },
  { label: 'nextTeamId too low', mutate: ls => { ls.nextTeamId = 1; return ls; }, expect: 'repaired' },
  { label: 'seed invalid', mutate: ls => { ls.seed = -5; return ls; }, expect: 'repaired' },
  { label: 'pool version unknown', mutate: ls => { ls.pv = 99; return ls; }, expect: 'repaired' },
  { label: 'recent ring malformed', mutate: ls => { ls.recent = [[1, 2], 'x']; return ls; }, expect: 'repaired' },
  { label: 'records malformed', mutate: ls => { ls.rec = 'none'; return ls; }, expect: 'repaired' },
  { label: 'archive malformed', mutate: ls => { ls.arc.tro.push(['x']); ls.arc.best = 3; return ls; }, expect: 'repaired' },
  { label: 'milestones malformed', mutate: ls => { ls.ms = { 'first-match': -1, ok: 3 }; return ls; }, expect: 'repaired' },
  { label: 'senior mirror cursor invalid', mutate: ls => { ls.sen = 'x'; return ls; }, expect: 'repaired' },
  { label: 'own teams sharing a division', mutate: ls => { const ds = ls.divs.filter((D: any) => D.d === 1); for (const D of ds) { D.div = 1; D.grp = ds.indexOf(D); delete D.ref; } for (const t of ls.teams) if (t.d === 1) { t.div = 1; delete t.t; } return ls; }, expect: 'repaired' },
  { label: 'Development team outside division 0', mutate: ls => { const t = ls.teams.find((x: any) => x.t === 1); t.div = 4; return ls; }, expect: 'repaired' },
  { label: 'Development group without reference strength', mutate: ls => { delete ls.divs.find((D: any) => D.div === 0).ref; return ls; }, expect: 'repaired' },
  { label: 'ladder group with reference strength', mutate: ls => { ls.divs.find((D: any) => D.div > 0).ref = 5; return ls; }, expect: 'repaired' },
  { label: 'tier flag on Senior', mutate: ls => { ls.teams.find((x: any) => x.d === 4).t = 1; return ls; }, expect: 'repaired' },
  { label: 'group wins invalid', mutate: ls => { firstTeam(ls).dw = -1; return ls; }, expect: 'repaired' },
  { label: 'careers malformed', mutate: ls => { ls.car[0].st = 'x'; ls.car.push(clone(ls.car[1])); return ls; }, expect: 'repaired' },
  { label: 'alumni / top scorers / events malformed', mutate: ls => { ls.alu = [['x']]; ls.tsc = 5; ls.sev = [[1, 2]]; ls.alg = [-1]; return ls; }, expect: 'repaired' },
  { label: 'development summaries malformed', mutate: ls => { ls.dsm = [[1, 9, 0, 0, 0, 0]]; return ls; }, expect: 'repaired' },
  { label: 'playoff cooldown invalid', mutate: ls => { firstTeam(ls).cd = 'soon'; return ls; }, expect: 'repaired' },
  { label: 'playoffs / development results malformed', mutate: ls => { ls.po = [[1, 0, 1, 2, 0, 0, 5, 1], 'x']; ls.dr = [[1, 2]]; return ls; }, expect: 'repaired' },
];

let quarantined = 0, repaired = 0;
for (const c of cases) {
  const raw = clone(good) as any;
  raw.ls = c.mutate(clone(good.ls));
  const defect = json(raw.ls);
  let g: Game;
  try { g = parseSave(json(raw)); } catch (e) { throw new Error(`${c.label}: save rejected (${(e as Error).message})`); }
  assert.deepEqual(invariants(g), [], `${c.label}: valid after load`);
  assert.equal(json(stripLeague(g)), outside, `${c.label}: club, cash, players, purchases and offices untouched`);
  if (c.expect === 'quarantined') {
    quarantined++;
    assert.equal(g.lsq?.length, 1, `${c.label}: defective copy quarantined`);
    assert.equal(json(g.lsq![0].ls), defect, `${c.label}: quarantined copy is the exact defective value`);
    assert.equal(g.lsq![0].at, good.lastSeen, `${c.label}: quarantine time stamp`);
    assert.ok(g.lsq![0].errors.length > 0, `${c.label}: reasons recorded`);
    assert.equal(g.ls!.ms['first-match'] !== undefined, typeof raw.ls === 'object' && raw.ls?.ms?.['first-match'] !== undefined, `${c.label}: milestones salvaged when readable`);
    const r = restoreQuarantinedLeague(g, PERIOD);
    assert.equal(r.ok, false, `${c.label}: an irreparable copy cannot be restored`);
    assert.equal(r.game, g, `${c.label}: failed restore changes nothing`);
  } else {
    repaired++;
    assert.equal(g.lsq, undefined, `${c.label}: repaired in place, nothing quarantined`);
    const kept = good.ls!.teams.filter(t => t.d === 4)[0];
    if (kept) assert.deepEqual(g.ls!.teams.find(t => t.id === kept.id)?.hist, kept.hist, `${c.label}: unrelated history kept`);
  }
  assert.equal(json(parseSave(json(g))), json(g), `${c.label}: stable after the fix`);
  assert.deepEqual(invariants(playActive(g, 12)), [], `${c.label}: plays on`);
}

// Restore: a valid copy in quarantine (e.g. a later build fixed a validator bug) comes back,
// and the replaced state is quarantined in its place, so the restore can be undone.
{
  const g = clone(good);
  const reinit = parseSave(json({ ...clone(good), ls: 'garbage' }));
  const withValidCopy = { ...reinit, lsq: [{ at: 1, errors: ['test'], ls: clone(g.ls) }] } as Game;
  const r = restoreQuarantinedLeague(withValidCopy, PERIOD);
  assert.ok(r.ok, 'valid quarantined copy restores');
  assert.equal(json(r.game.ls), json(g.ls), 'restored exactly');
  assert.equal(json(r.game.lsq![0].ls), json(reinit.ls), 'replaced state kept for undo');
  assert.equal(json(stripLeague(r.game)), json(stripLeague(withValidCopy)), 'restore touches only ls/lsq');
  assert.equal(discardQuarantinedLeague(r.game).lsq, undefined);
}

// Newer revision: frozen, untouched (never quarantined, never "repaired" downwards).
{
  const raw = { ...clone(good), ls: { ...clone(good.ls), rev: LS_REV + 3, teams: 'new shape' } };
  const g = parseSave(json(raw));
  assert.equal(json(g.ls), json(raw.ls));
  assert.equal(g.lsq, undefined);
  assert.equal(json(advance(g, 1800).ls), json(raw.ls), 'frozen league is not played');
}

// Forward migrations run rev by rev; a missing step is irreparable (quarantine, never a crash).
{
  const migrations: LsMigration[] = [
    { from: 1, to: 2, up: ls => ({ ...ls, added2: [] }) },
    { from: 2, to: 3, up: ls => ({ ...ls, added3: (ls.added2 as unknown[]).length }) },
  ];
  const up = migrateRevision(clone(good.ls) as any, good, 3, migrations);
  assert.equal(up.rev, 3); assert.deepEqual(up.added2, []); assert.equal(up.added3, 0);
  assert.deepEqual(migrateRevision(clone(good.ls) as any, good, 3, migrations), up, 'deterministic');
  assert.throws(() => migrateRevision(clone(good.ls) as any, good, 3, migrations.slice(1)), /no league migration/);
  const g = clone(good);
  (g.ls as any).rev = 0;
  assert.equal(migrateLeagueOnLoad(g, PERIOD), 'quarantined');
}

// Storage: the loader keeps quarantined copies under their own keys (idempotent) and the
// first league load keeps the raw pre-league save once.
class FakeStorage implements SaveStorage {
  data = new Map<string, string>();
  writes: string[] = [];
  async getItem(key: string) { return this.data.get(key) ?? null; }
  async setItem(key: string, value: string) { this.writes.push(key); this.data.set(key, value); }
}
async function storage() {
  const s = new FakeStorage();
  const broken = json({ ...clone(good), ls: 'garbage' });
  s.data.set(SAVE_KEY, broken);
  const r = await loadSave(s, 0);
  assert.equal(r.kind, 'loaded');
  const key = `${LEAGUE_QUARANTINE_PREFIX}${good.lastSeen}`;
  assert.ok(s.data.has(key), 'quarantine copy written to its own key');
  assert.equal(JSON.parse(s.data.get(key)!).ls, 'garbage');
  const writes = s.writes.filter(k => k === key).length;
  await loadSave(s, 0);
  assert.equal(s.writes.filter(k => k === key).length, writes, 'quarantine copy written once');
  assert.ok(!s.data.has(PRE_LEAGUE_KEY), 'a league save is not a pre-league save');

  const p = new FakeStorage();
  const pre = json(stripLeague(good));
  p.data.set(SAVE_KEY, pre);
  await loadSave(p, 0);
  assert.equal(p.data.get(PRE_LEAGUE_KEY), pre, 'pre-league save kept');
  p.data.set(SAVE_KEY, json(good));
  await loadSave(p, 0);
  assert.equal(p.data.get(PRE_LEAGUE_KEY), pre, 'pre-league copy never overwritten');

  // Junk in lsq (QA): non-objects are dropped on load; valid copies keep their own keys.
  const junk = new FakeStorage();
  const entry = { at: 77, errors: ['old'], ls: 'old garbage' };
  junk.data.set(SAVE_KEY, json({ ...clone(good), lsq: [1, null, 'x', [], entry] }));
  const jr = await loadSave(junk, 0);
  assert.equal(jr.kind, 'loaded');
  if (jr.kind === 'loaded') {
    assert.ok(jr.game.lsq!.every(q => q && typeof q === 'object' && !Array.isArray(q)), 'lsq holds objects only');
    assert.equal(json(jr.game.lsq![0]), json(entry), 'valid older copy kept');
  }
  assert.equal(junk.data.get(`${LEAGUE_QUARANTINE_PREFIX}77`), json(entry), 'older valid copy written to its key');
  const g2 = parseSave(json({ ...clone(good), lsq: [null, 3, entry] }));
  assert.deepEqual(g2.lsq, [entry], 'parse drops junk lsq elements');
  // preserveLeagueCopies alone skips invalid entries instead of stopping at them.
  const direct = new FakeStorage();
  const warned: string[] = [];
  await preserveLeagueCopies(direct, json(good), { ...good, lsq: [null, 5, { ...entry, at: 88 }] as any }, (m) => warned.push(m));
  assert.ok(direct.data.has(`${LEAGUE_QUARANTINE_PREFIX}88`), 'valid entry after null still copied');
  assert.deepEqual(warned, [], 'invalid entries are skipped silently');
  // Object junk in lsq (QA l1-qa-final L6): {} and {at:"x",ls:5} used to be kept in the save,
  // written to league-quarantine:0 and never trimmed. Now only valid copies are kept (newest
  // quarantineKeep), junk is never written, and no valid copy is lost: one that is trimmed
  // from the save still gets its own storage key (read from the raw save text).
  {
    const keep = LEAGUE_CONFIG.quarantineKeep;
    const v1 = { at: 70, errors: ['older'], ls: { rev: 1 } }, v2 = { at: 71, errors: ['newer'], ls: null };
    const st = new FakeStorage();
    st.data.set(SAVE_KEY, json({ ...clone(good), lsq: [{}, v1, { at: 'x', ls: 5 }, { foo: 1 }, { at: 5, errors: [1], ls: 1 }, v2, { at: 6, errors: [] }] }));
    const r = await loadSave(st, 0);
    assert.equal(r.kind, 'loaded');
    const lsq = (r as { game: Game }).game.lsq!;
    assert.ok(lsq.length <= keep && lsq.every(q => typeof q.at === 'number' && Array.isArray(q.errors) && 'ls' in q), `lsq trimmed to ${keep} valid copies (${json(lsq)})`);
    assert.equal(json(lsq.at(-1)), json(v2), 'newest valid copy kept in the save');
    assert.equal(st.data.get(`${LEAGUE_QUARANTINE_PREFIX}70`), json(v1), 'trimmed valid copy still has its own key');
    assert.equal(st.data.get(`${LEAGUE_QUARANTINE_PREFIX}71`), json(v2), 'kept valid copy has its own key');
    const qkeys = [...st.data.keys()].filter(k => k.startsWith(LEAGUE_QUARANTINE_PREFIX)).sort();
    assert.deepEqual(qkeys, [`${LEAGUE_QUARANTINE_PREFIX}70`, `${LEAGUE_QUARANTINE_PREFIX}71`], 'junk is never written (no league-quarantine:0 / :5 / :6)');
    const n = st.writes.length;
    st.data.set(SAVE_KEY, json((r as { game: Game }).game));
    await loadSave(st, 0);
    assert.deepEqual(st.writes.slice(n).filter(k => k.startsWith(LEAGUE_QUARANTINE_PREFIX)), [], 'reload writes no quarantine key again');
    // A fresh quarantine with junk around a valid copy: the valid copy and the new one survive.
    const q = new FakeStorage();
    q.data.set(SAVE_KEY, json({ ...clone(good), ls: 'garbage', lsq: [{}, v1, { at: 'x', ls: 5 }] }));
    const qr = await loadSave(q, 0);
    const ql = (qr as { game: Game }).game.lsq!;
    assert.ok(ql.length <= keep && ql.at(-1)!.ls === 'garbage', 'new quarantine copy is the newest entry');
    assert.equal(q.data.get(`${LEAGUE_QUARANTINE_PREFIX}70`), json(v1), 'older valid copy kept in storage');
    assert.ok(q.data.has(`${LEAGUE_QUARANTINE_PREFIX}${good.lastSeen}`), 'new copy in storage');
    // Same time stamp, different copy: never overwrites the stored one.
    const c = new FakeStorage();
    const other = { at: 70, errors: ['other'], ls: 'different' };
    c.data.set(`${LEAGUE_QUARANTINE_PREFIX}70`, json(other));
    c.data.set(SAVE_KEY, json({ ...clone(good), lsq: [v1] }));
    await loadSave(c, 0);
    assert.equal(c.data.get(`${LEAGUE_QUARANTINE_PREFIX}70`), json(other), 'existing copy with the same time stamp untouched');
    assert.ok([...c.data.entries()].some(([k, v]) => k.startsWith(`${LEAGUE_QUARANTINE_PREFIX}70-`) && v === json(v1)), 'second copy under its own key');
  }
  // An OLDER build (the base before the league: same SAVE_KEY / BACKUP_KEY, no PRE_LEAGUE_KEY)
  // opens the league save, writes its backup, plays 3 h and saves. Nothing may lose league
  // data: ls/lsq and the 'ls.*' claimed flags stay byte-identical in the primary and in the
  // backup, the pre-league copy is untouched, and this build then catches up once.
  // (The real 1.0.1 / 1.1.0 / base engines were run on the same scenario: 09 §4.1.)
  {
    const o = new FakeStorage();
    const leagueSave = json(advance(playActive(clubWith(31, [30, 45, 45, 60, 20], { senior: true }), 12), 1));
    o.data.set(SAVE_KEY, leagueSave);
    o.data.set(PRE_LEAGUE_KEY, pre);
    o.data.set(BACKUP_KEY, leagueSave);
    const raw = o.data.get(SAVE_KEY)!;
    const oldGame = oldBuild.parse(raw);
    o.data.set(BACKUP_KEY, raw); // the old build's loadSave: backup = the raw primary
    o.data.set(SAVE_KEY, json(oldBuild.advance(oldGame, 3 * 3600)));
    const before = JSON.parse(leagueSave) as Game, after = JSON.parse(o.data.get(SAVE_KEY)!) as Game;
    assert.equal(json(after.ls), json(before.ls), 'old build: ls byte-identical in the primary');
    assert.equal(json(after.lsq), json(before.lsq), 'old build: lsq byte-identical');
    assert.deepEqual(after.claimed.filter(k => k.startsWith('ls.')), before.claimed.filter(k => k.startsWith('ls.')), 'old build: league milestone flags kept');
    assert.equal(json((JSON.parse(o.data.get(BACKUP_KEY)!) as Game).ls), json(before.ls), 'old build: backup still holds ls');
    assert.equal(o.data.get(PRE_LEAGUE_KEY), pre, 'old build: pre-league copy untouched');
    const r = await loadSave(o, 0);
    assert.equal(r.kind, 'loaded');
    const back = (r as { game: Game }).game;
    assert.deepEqual(invariants(back), [], 'new build catches up after the old build');
    assert.ok(back.ls!.sen >= before.ls!.sen && back.ls!.nextTeamId >= before.ls!.nextTeamId, 'Senior seasons mirrored, ids never re-used');
    assert.equal(o.data.get(PRE_LEAGUE_KEY), pre, 'pre-league copy still untouched');
    assert.equal(json((JSON.parse(o.data.get(BACKUP_KEY)!) as Game).ls), json(after.ls), 'new backup holds the league data');
    const again = parseSave(json(back));
    assert.equal(json(again.ls), json(back.ls), 'catch-up happens once (next load is a no-op)');
  }
}

storage().then(() => {
  assert.ok(validateLeague('x', good).length > 0 && validateLeague(good.ls, good).length === 0);
  console.log(`league-corrupt: ${cases.length} corruptions (${repaired} repaired field by field, ${quarantined} quarantined), restore and storage checks passed`);
}).catch(e => { console.error(e); process.exit(1); });
