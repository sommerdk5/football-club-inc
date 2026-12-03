// QA (l1-qa-final): save/migration control. Run: node scripts/qa/run-ts.mjs . scripts/qa/migrate-final.ts <fixtures.json> <out.json>
// fixtures.json = [{label, raw}] (43 saves from the l1-qa run: 29 historic, 4 office baselines, 4 v1, 6 IC-written).
// Compares QA parse vs IC parse (IC engine imported by absolute path), synthetic QA saves (early,
// 10 h, 1000 h, 60/100 teams) incl. IC round trip and milestone re-pay checks, and corruption incl.
// lsq junk and malformed ls.po / ls.dr / ClubTeam.cd.
import { readFileSync, writeFileSync } from 'node:fs';
import { advance, createGame, parseSave, matchSeconds, act, type Game, type Player } from '../game/engine';
import { autopilot } from '../game/sim';
import { loadSave, LEAGUE_QUARANTINE_PREFIX, SAVE_KEY, BACKUP_KEY, PRE_LEAGUE_KEY, type SaveStorage } from '../game/savePersistence';
import { restoreQuarantinedLeague } from '../game/league/migrate';
import { clubWith, invariants, playActive, withoutLeague } from '../game/league/testSupport';
import { LEAGUE_CONFIG } from '../game/league/config';
import { LS_REV } from '../game/league/types';
import { applyShopCredit } from '../game/shopCredit';
// @ts-ignore
import * as IC from '/home/user/fci-integration/artifacts/club-empire/game/engine';

const [fixPath, outPath] = process.argv.slice(2);
const json = (v: unknown) => JSON.stringify(v);
const fixtures = JSON.parse(readFileSync(fixPath, 'utf8')) as { label: string; raw: string }[];
class Mem implements SaveStorage { m = new Map<string, string>(); async getItem(k: string) { return this.m.get(k) ?? null; } async setItem(k: string, v: string) { this.m.set(k, v); } async removeItem(k: string) { this.m.delete(k); } }
const problems: string[] = []; const P = (s: string) => { problems.push(s); };
const lsKeys = (g: Game) => g.claimed.filter(k => k.startsWith('ls.'));
const reward = (k: string) => LEAGUE_CONFIG.milestones.find(m => m.key === k)?.reward ?? 0;

(async () => {
  // 1. fixtures
  const fx: any = { n: fixtures.length, rejectQA: 0, rejectIC: 0, identical: 0, idempotent: 0, inv0: 0, preLeague: 0, onlyLsAdded: 0 };
  for (const f of fixtures) {
    let q: Game, c: Game;
    try { q = parseSave(f.raw); } catch (e) { fx.rejectQA++; P(`${f.label}: QA reject ${(e as Error).message}`); continue; }
    try { c = IC.parseSave(f.raw); } catch (e) { fx.rejectIC++; continue; }
    if (json(withoutLeague(q)) === json(c)) fx.identical++; else P(`${f.label}: QA != IC outside ls: ${Object.keys(q).filter(k => json((q as any)[k]) !== json((c as any)[k]))}`);
    if (Object.keys(q).filter(k => !(k in c)).every(k => k === 'ls' || k === 'lsq')) fx.onlyLsAdded++;
    if (json(parseSave(json(q))) === json(q)) fx.idempotent++; else P(`${f.label}: not idempotent`);
    if (!invariants(q).length) fx.inv0++; else P(`${f.label}: invariants ${invariants(q).slice(0, 2)}`);
    if (lsKeys(q).length) { const a = advance(q, 1); if (a.cash - q.cash > 5 && lsKeys(a).some(k => !q.claimed.includes(k) && reward(k) > 0)) P(`${f.label}: migrated save PAID milestone cash`); }
    const a1 = advance(q, 600); const paid = lsKeys(a1).filter(k => !q.claimed.includes(k)).reduce((n, k) => n + reward(k), 0);
    if (paid > 0 && JSON.parse(f.raw).ls === undefined) { // pre-league save: badges only, cash must equal IC
      const ic1 = IC.advance(c, 600); if (Math.abs(a1.cash - ic1.cash) > 1e-9) P(`${f.label}: migrated save cash differs from IC after 600 s (${a1.cash - ic1.cash})`);
    }
    if (JSON.parse(f.raw).ls === undefined) { const ic1 = IC.advance(c, 600); if (Math.abs(a1.cash - ic1.cash) > 1e-9) P(`${f.label}: pre-league save: QA cash != IC cash after 600 s active (${(a1.cash - ic1.cash).toFixed(4)})`); else fx.cashEqIC600 = (fx.cashEqIC600 ?? 0) + 1; }
    const st = new Mem(); st.m.set(SAVE_KEY, f.raw); const r1 = await loadSave(st as any, 1);
    if (r1.kind === 'loaded' && st.m.get(PRE_LEAGUE_KEY) === f.raw) fx.preLeague++;
  }
  // 2. synthetic QA saves
  const START = 1_700_000_000_000;
  const big = (perDept: number, seed: number) => { const g = createGame(START + seed); const size = g.config.teamSize, pr = g.config.promotion;
    const counts = [size[0] * perDept, size[1] * perDept, size[2] * perDept, size[3] * perDept, 25]; const players: Player[] = []; let id = 1;
    counts.forEach((n, d) => { for (let i = 0; i < n; i++) { const e = d === 0 ? 1 : pr[d - 1], cap = d < 4 ? pr[d] : pr[3] + 10; players.push({ id, name: `QA Player ${id}`, nationality: 'ZZ', department: d, team: Math.floor(i / size[d]), level: e + ((i * 7 + seed) % Math.max(1, cap - e + 1)), ...(d === 4 ? { age: 20 } : {}) }); id++; } });
    g.players = players; g.nextId = id; g.unlocked = [true, true, true, true, true]; g.teams = counts.map((n, d) => (d === 4 ? 1 : Math.ceil(n / size[d])));
    const c5 = players.length; g.facilities = { ...g.facilities, coaches: Math.ceil(c5 / 5), balls: c5, equipment: c5, lockers: Math.ceil(c5 / 10), pitch: Math.ceil(c5 / 10), clubhouse: Math.ceil(c5 / 10) };
    g.cash = 5000; g.stadiumOwned = true; return g; };
  const run = (g: Game, hours: number, pilot: boolean) => { let x = g; for (let a = 0; a < hours * 3600; a += 300) { if (pilot) x = autopilot(x); x = advance(x, 300); } return x; };
  const early = run(createGame(START + 1), 10 / 60, true);
  const h10 = run(createGame(START + 2), 10, true);
  let h1000 = run(createGame(START + 3), 1000, true);
  h1000 = applyShopCredit(h1000, 'txn-qa-final-1', 'club_empire_cash_small_v1', 50, START + 99)!;
  const t60 = run(big(15, 4), 100, false), t100 = run(big(25, 5), 100, false);
  const syn: [string, Game][] = [['early 10 min', early], ['10 h autopilot', h10], ['1000 h autopilot + shop receipt', h1000], ['60 teams 100 h', t60], ['100 teams 100 h', t100]];
  const synRows: any[] = [];
  for (const [label, g] of syn) {
    const raw = json(g); const r = parseSave(raw);
    const row: any = { label, kb: +(raw.length / 1024).toFixed(1), lsKb: +(json(g.ls).length / 1024).toFixed(1), teams: g.teams, players: g.players.length, keys: lsKeys(g), reloadNoop: json(r) === raw, inv: invariants(r).length,
      po: g.ls?.po?.length ?? 0, dr: g.ls?.dr?.length ?? 0, cd: g.ls?.teams.filter(t => t.cd !== undefined).length ?? 0 };
    // IC round trip: open, 3 h active, save; QA loads again
    let old: any = IC.parseSave(raw); old = IC.advance(old, 3 * 3600); old = IC.act(old, { type: 'recruit' }).game;
    const back = parseSave(json(old));
    row.icKeepsLs = json(old.ls) === json(g.ls) && json(old.lsq) === json(g.lsq);
    row.icKeepsClaimed = lsKeys(g).every(k => old.claimed.includes(k));
    row.icKeepsReceipts = json(old.shopReceiptIds) === json(g.shopReceiptIds) && json(old.offices) === json(g.offices);
    const next = advance(back, 600);
    const newPaid = lsKeys(next).filter(k => !lsKeys(g).includes(k)).reduce((n, k) => n + reward(k), 0);
    row.repaidAfterRoundTrip = lsKeys(g).filter(k => lsKeys(next).filter(x => x === k).length !== 1).length; // duplicates
    row.newPaidAfterRoundTrip = newPaid; row.backInv = invariants(back).length;
    // backup / primary storage round trip
    const st = new Mem(); st.m.set(SAVE_KEY, raw); st.m.set(BACKUP_KEY, raw); const l = await loadSave(st as any, 1);
    row.loadSaveOk = l.kind === 'loaded' && json((l as any).game) === raw;
    if (!row.reloadNoop || row.inv || !row.icKeepsLs || !row.icKeepsClaimed || !row.icKeepsReceipts || row.repaidAfterRoundTrip || row.backInv || !row.loadSaveOk) P(`synthetic ${label}: ${json(row)}`);
    synRows.push(row);
  }
  // 3. corruption
  const baseRich = playActive(clubWith(7, [30, 45, 45, 60, 20], { senior: true }), 200);
  const bases: [string, Game][] = [['league-rich 200md', baseRich], ['1000 h autopilot', h1000]];
  const corruptRows: any[] = [];
  for (const [bname, base] of bases) {
    const baseRaw = json(base); const clean = parseSave(baseRaw); const cleanClub = json(withoutLeague(clean));
    const L: any = base.ls; const tWithCd = L.teams.findIndex((t: any) => t.cd !== undefined);
    const cases: [string, (l: any, g: any) => void][] = [
      ['ls=null', (_l, g) => { g.ls = null; }], ['ls="x"', (_l, g) => { g.ls = 'x'; }], ['ls=[]', (_l, g) => { g.ls = []; }], ['ls={}', (_l, g) => { g.ls = {}; }],
      ['rev=0', l => { l.rev = 0; }], ['rev="1"', l => { l.rev = '1'; }], ['rev=999', l => { l.rev = 999; }],
      ['lsq="x"', (_l, g) => { g.lsq = 'x'; }], ['lsq=[1,null]', (_l, g) => { g.lsq = [1, null]; }], ['lsq=[{}]', (_l, g) => { g.lsq = [{}]; }],
      ['lsq=[{at:"x",ls:5}]', (_l, g) => { g.lsq = [{ at: 'x', errors: 3, ls: 5 }]; }], ['lsq=[null, valid copy]', (_l, g) => { g.lsq = [null, { at: 123, errors: ['e'], ls: { rev: 1, junk: 1 } }]; }],
      ['lsq 50 junk', (_l, g) => { g.lsq = Array.from({ length: 50 }, (_, i) => (i % 2 ? 'junk' : { at: i })); }],
      ['po="x"', l => { l.po = 'x'; }], ['po=[[1]]', l => { l.po = [[1]]; }], ['po=[null]', l => { l.po = [null]; }], ['po row strings', l => { l.po = [['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']]; }],
      ['po 1000 rows', l => { l.po = Array.from({ length: 1000 }, () => (l.po?.[0] ?? [1, 1, 1, 2, 1, 0, 0, 1])); }], ['po row NaN-ish', l => { if (l.po?.[0]) l.po[0][4] = -3; else l.po = [[1, 1, 1, 2, -3, 0, 0, 1]]; }],
      ['po unknown team', l => { l.po = [[1, 0, 99999, 99998, 1, 0, 0, 99999]]; }],
      ['dr="x"', l => { l.dr = 'x'; }], ['dr=[[1,2]]', l => { l.dr = [[1, 2]]; }], ['dr=[null]', l => { l.dr = [null]; }], ['dr 1000 rows', l => { l.dr = Array.from({ length: 1000 }, () => (l.dr?.[0] ?? [1, 1, 1, 0, 1, 0])); }],
      ['dr negative goals', l => { if (l.dr?.[0]) l.dr[0][2] = -1; else l.dr = [[1, 1, -1, 0, 1, 0]]; }], ['dr unknown team', l => { l.dr = [[1, 99999, 1, 0, 1, 0]]; }],
      ['cd="x"', l => { l.teams[Math.max(0, tWithCd)].cd = 'x'; }], ['cd=-5', l => { l.teams[Math.max(0, tWithCd)].cd = -5; }], ['cd=1e12', l => { l.teams[Math.max(0, tWithCd)].cd = 1e12; }],
      ['cd=null', l => { l.teams[Math.max(0, tWithCd)].cd = null; }], ['cd=1.5', l => { l.teams[Math.max(0, tWithCd)].cd = 1.5; }], ['cd on senior', l => { const s = l.teams.find((t: any) => t.d === 4); if (s) s.cd = 3; }],
      ['ms="x"', l => { l.ms = 'x'; }], ['ms={first-match:"x"}', l => { l.ms = { 'first-match': 'x' }; }],
      ['claimed ls.* removed', (_l, g) => { g.claimed = g.claimed.filter((k: string) => !k.startsWith('ls.')); }],
    ];
    for (const k of Object.keys(L)) { cases.push([`delete ls.${k}`, l => { delete l[k]; }]); cases.push([`ls.${k}="garbage"`, l => { l[k] = 'garbage'; }]); cases.push([`ls.${k}=null`, l => { l[k] = null; }]); }
    let seed = 777; const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32);
    const leaves = (o: any, path: (string | number)[] = [], acc: (string | number)[][] = []) => { if (o && typeof o === 'object') for (const k of Object.keys(o)) leaves(o[k], [...path, Array.isArray(o) ? Number(k) : k], acc); else acc.push(path); return acc; };
    const all = leaves(L); const vals = [null, -1, 1e15, 'x', [], {}, true, 0.5, -0.5, 2 ** 53];
    for (let n = 0; n < 200; n++) { const p = all[Math.floor(rnd() * all.length)]; const v = vals[Math.floor(rnd() * vals.length)];
      cases.push([`fuzz#${n} ${p.slice(0, 4).join('.')}=${json(v)}`, l => { let o = l; for (const s of p.slice(0, -1)) o = o[s]; o[p[p.length - 1]] = v; }]); }
    const tally: Record<string, number> = { cases: cases.length };
    for (const [name, mut] of cases) {
      const g: any = JSON.parse(baseRaw); mut(g.ls, g); const corruptLs = json(g.ls); const raw = json(g);
      let out: Game; try { out = parseSave(raw); } catch (e) { P(`${bname} ${name}: parseSave threw ${(e as Error).message}`); tally.threw = (tally.threw ?? 0) + 1; continue; }
      const claimedCase = name.startsWith('claimed');
      if (!claimedCase && json(withoutLeague(out)) !== cleanClub) { P(`${bname} ${name}: CLUB DATA CHANGED`); tally.clubChanged = (tally.clubChanged ?? 0) + 1; }
      const lastQ = out.lsq?.[out.lsq.length - 1] as any;
      const quarantined = !name.startsWith('lsq') && lastQ && json(lastQ.ls) === corruptLs;
      const status = (out.ls as any)?.rev > LS_REV ? 'frozen' : quarantined ? 'quarantined' : json(out.ls) === json(clean.ls) ? 'ok' : 'repaired';
      tally[status] = (tally[status] ?? 0) + 1;
      if (status !== 'frozen' && invariants(out).length) P(`${bname} ${name}: invariants ${invariants(out).slice(0, 2)}`);
      if (json(parseSave(json(out))) !== json(out)) P(`${bname} ${name}: second load not idempotent`);
      if (name.startsWith('lsq') && json(out.lsq) !== json((clean as any).lsq ?? []) ) tally.lsqJunkKept = (tally.lsqJunkKept ?? 0) + 1;
      // milestone re-pay after corruption/repair/quarantine
      const after = advance(out, 3600); const before = lsKeys(base);
      const paidNew = lsKeys(after).filter(k => !before.includes(k)).reduce((n, k) => n + reward(k), 0);
      const dup = lsKeys(after).length !== new Set(lsKeys(after)).size;
      if (dup || (!claimedCase && paidNew > 0 && before.length === 5)) P(`${bname} ${name}: milestone re-paid (${paidNew}, dup ${dup})`);
      if (claimedCase) tally.claimedRemovedRepaid = paidNew;
      // storage keys for quarantine copies (incl. lsq junk)
      const st = new Mem(); st.m.set(SAVE_KEY, raw); let warned = 0; const l = await loadSave(st as any, 1);
      const qKeys = [...st.m.keys()].filter(k => k.startsWith(LEAGUE_QUARANTINE_PREFIX));
      const validCopies = (l.kind === 'loaded' ? ((l as any).game.lsq ?? []) : []).filter((x: any) => x && typeof x === 'object' && 'ls' in x).length;
      if (qKeys.length < validCopies) { P(`${bname} ${name}: quarantine storage keys ${qKeys.length} < valid copies ${validCopies}`); tally.qKeyMissing = (tally.qKeyMissing ?? 0) + 1; }
      if (quarantined) {
        const fixed = JSON.parse(json(out)); fixed.lsq[fixed.lsq.length - 1].ls = JSON.parse(baseRaw).ls;
        const r2 = restoreQuarantinedLeague(fixed, matchSeconds(fixed));
        if (r2.ok && json(r2.game.ls) === json(clean.ls) && json(withoutLeague(r2.game)) === cleanClub) tally.restoreExact = (tally.restoreExact ?? 0) + 1; else P(`${bname} ${name}: restore not exact`);
      }
    }
    corruptRows.push({ base: bname, ...tally });
  }
  writeFileSync(outPath, json({ fx, synRows, corruptRows, problems }));
  console.log(json({ fx, synRows, corruptRows, problems: problems.length }));
  for (const p of problems.slice(0, 60)) console.log('PROBLEM', p);
})();
