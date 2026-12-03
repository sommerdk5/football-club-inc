// QA (l1-qa-final): independent invariants of Ladder Playoff, Division 1 cap ('merit'), blocked
// honour, Development scores vs tables, letters. Run: node scripts/qa/run-ts.mjs . scripts/qa/league-props.ts
import { advance, createGame, parseSave, type Game, type Player } from '../game/engine';
import { autopilot } from '../game/sim';
import { LEAGUE_CONFIG, SEASON_FLAGS as F, type LeagueState } from '../game/league';
const json = (v: unknown) => JSON.stringify(v);
const cfg = LEAGUE_CONFIG;
function big(per: number, seed: number) { const g = createGame(1_700_000_000_000 + seed); const size = g.config.teamSize, pr = g.config.promotion;
  const counts = [size[0] * per, size[1] * per, size[2] * per, size[3] * per, 25]; const players: Player[] = []; let id = 1;
  counts.forEach((n, d) => { for (let i = 0; i < n; i++) { const e = d === 0 ? 1 : pr[d - 1], c = d < 4 ? pr[d] : pr[3] + 10; players.push({ id, name: `P${id}`, nationality: 'ZZ', department: d, team: Math.floor(i / size[d]), level: e + ((i * 13 + seed * 3) % Math.max(1, c - e + 1)), ...(d === 4 ? { age: 20 } : {}) }); id++; } });
  g.players = players; g.nextId = id; g.unlocked = [true, true, true, true, true]; g.teams = counts.map((n, d) => (d === 4 ? 1 : Math.ceil(n / size[d])));
  const c5 = players.length; g.facilities = { ...g.facilities, coaches: Math.ceil(c5 / 5), balls: c5, equipment: c5, lockers: Math.ceil(c5 / 10), pitch: Math.ceil(c5 / 10), clubhouse: Math.ceil(c5 / 10) };
  g.cash = 5000; g.stadiumOwned = true; return g; }
const stats: Record<string, number> = {}; const inc = (k: string, n = 1) => { stats[k] = (stats[k] ?? 0) + n; };
const bad: string[] = []; const B = (s: string) => { inc('VIOLATIONS'); if (bad.length < 40) bad.push(s); };
const hist = (ls: LeagueState, id: number, s: number) => ls.teams.find(t => t.id === id)?.hist.find(h => h[0] === s);

function devRow(ls: LeagueState, id: number) { for (const D of ls.divs) { if (D.div !== 0) continue; const i = D.m.indexOf(id); if (i >= 0) return { key: `${D.d}/${D.grp}`, r: D.r.slice(i * 5, i * 5 + 5) }; } return null; }

function run(label: string, g0: Game, steps: number, pilot: boolean) {
  let g = g0; let prev = g.ls!; const poSeen = new Set<string>();
  for (let i = 0; i < steps; i++) {
    if (pilot) g = autopilot(g);
    g = advance(g, 300);
    const ls = g.ls!;
    if (ls === prev) continue;
    // Development score vs table, per matchday (same season only)
    if (ls.cal.season === prev.cal.season) {
      const newDr = (ls.dr ?? []).filter(r => r[0] >= prev.cal.md);
      for (const r of newDr) {
        const a = devRow(prev, r[1]), b = devRow(ls, r[1]);
        if (!a || !b || a.key !== b.key) { inc('drNoGroup'); continue; }
        const dW = b.r[0] - a.r[0], dD = b.r[1] - a.r[1], dL = b.r[2] - a.r[2], gf = b.r[3] - a.r[3], ga = b.r[4] - a.r[4];
        const exp = r[2] > r[3] ? [1, 0, 0] : r[2] === r[3] ? [0, 1, 0] : [0, 0, 1];
        if (gf !== r[2] || ga !== r[3] || dW !== exp[0] || dD !== exp[1] || dL !== exp[2]) B(`${label} md ${r[0]} team ${r[1]}: dr ${r.slice(2, 4)} vs table delta W${dW} D${dD} L${dL} ${gf}-${ga}`); else inc('drRowsMatched');
      }
      // dsm goals (8-number lines) = sum of the dr rows of that dept/matchday
      for (const s of (ls.dsm ?? []).filter(x => x[0] >= prev.cal.md && x.length >= 8)) {
        const rows = newDr.filter(r => r[0] === s[0] && ls.teams.find(t => t.id === r[1])?.d === s[1]);
        const gf = rows.reduce((n, r) => n + r[2], 0), ga = rows.reduce((n, r) => n + r[3], 0);
        if (rows.length && (gf !== s[6] || ga !== s[7])) B(`${label} dsm ${json(s)} vs dr goals ${gf}-${ga}`); else inc('dsmChecked');
      }
    }
    if (ls.cal.season !== prev.cal.season) {
      const S = prev.cal.season; inc('seasons');
      // cap: at most maxClubTeamsTopDivision own ladder teams in Division 1 per department
      for (let d = 0; d < 4; d++) { const n = ls.teams.filter(t => t.d === d && t.x === undefined && t.t !== 1 && t.div === 1).length; if (n > cfg.maxClubTeamsTopDivision) B(`${label} S${S + 1} dept ${d}: ${n} own teams in Division 1`); }
      // letters: slots are a permutation 0..n-1 and A = highest placed ladder team
      for (let d = 0; d < 4; d++) { const act = ls.teams.filter(t => t.d === d && t.x === undefined); const s = act.map(t => t.s).sort((a, b) => a - b);
        if (s.some((v, k) => v !== k)) B(`${label} S${S + 1} dept ${d}: slots ${s}`);
        const lad = act.filter(t => t.t !== 1).sort((a, b) => a.s - b.s); for (let k = 1; k < lad.length; k++) if (lad[k].div < lad[k - 1].div) B(`${label} S${S + 1} dept ${d}: letter order vs division ${json(lad.map(t => [t.id, t.s, t.div]))}`);
        if (act.some(t => t.t === 1 && lad.some(l => l.s > t.s))) B(`${label} S${S + 1} dept ${d}: Development team lettered before a ladder team`); }
      for (const t of ls.teams) {
        const h = t.hist.find(x => x[0] === S); if (!h) continue;
        if (h[8] & F.blocked) { inc('blocked'); if (h[8] & F.champion) inc('blockedChampions');
          const sib = ls.teams.filter(u => u.id !== t.id && u.d === t.d).map(u => u.hist.find(x => x[0] === S)).filter(x => x && (x[8] & F.promoted) && x[1] === h[1]);
          if (!sib.length) B(`${label} S${S}: team ${t.id} blocked in div ${h[1]} but no sibling promoted from the same division`); }
        if (h[8] & F.movedDown) { inc('movedDown');
          const sib = ls.teams.filter(u => u.id !== t.id && u.d === t.d).map(u => u.hist.find(x => x[0] === S)).filter(x => x && (x[8] & F.promoted) && x[1] === h[1] + 1);
          if (!sib.length) B(`${label} S${S}: team ${t.id} movedDown from div ${h[1]} but no sibling promoted into it`); }
      }
      // Ladder Playoff of season S
      const pos = (ls.po ?? []).filter(p => p[0] === S);
      for (let d = 0; d < 4; d++) if (pos.filter(p => p[1] === d).length > 1) B(`${label} S${S} dept ${d}: >1 playoff`);
      for (const p of pos) {
        const key = json(p); if (poSeen.has(key)) continue; poSeen.add(key); inc('playoffs');
        const [, d, ch, ho, cg, hg, pens, win] = p;
        const hc = hist(ls, ch, S), hh = hist(ls, ho, S);
        if (!hc || hc[1] !== 0 || !(hc[8] & F.devGroupWin)) B(`${label} S${S} po ${key}: challenger not a Development group winner`);
        const cT = ls.teams.find(t => t.id === ch); if (cT && cT.c >= S) B(`${label} S${S}: challenger created in S${cT.c}`);
        for (const s2 of [S - 1, S - 2]) { const x = hist(ls, ch, s2); if (x && x[8] & F.droppedToDevelopment) B(`${label} S${S}: challenger ${ch} lost its ladder place in S${s2} (cooldown)`); }
        if (!hh || hh[1] === 0) B(`${label} S${S} po ${key}: holder not a ladder team`);
        if ((pens === 1) !== (cg === hg)) B(`${label} S${S} po ${key}: penalties flag vs score`);
        if (cg > hg && win !== ch) B(`${label} S${S} po ${key}: challenger scored more but lost`);
        if (hg > cg && win !== ho) B(`${label} S${S} po ${key}: holder scored more but lost`);
        if (pens === 1) inc('penalties');
        if (cg === 0 && hg === 0 && pens === 1) inc('penalties0-0');
        if (win === ch) { inc('challengerWins');
          if (!(hc![8] & F.enteredLadder) || !(hh![8] & F.droppedToDevelopment)) B(`${label} S${S} po ${key}: flags 256/512 missing`);
          const hT = ls.teams.find(t => t.id === ho); if (hT && hT.x === undefined && (hT.t !== 1 || hT.cd !== S + cfg.devSwapCooldown)) B(`${label} S${S}: loser holder t=${hT.t} cd=${hT.cd}`);
          if (cT && cT.x === undefined && cT.t === 1) B(`${label} S${S}: winner still Development`); }
        if (d !== ls.teams.find(t => t.id === ch)?.d) B(`${label} S${S}: dept mismatch`);
      }
    }
    prev = ls;
  }
}
run('seed1 autopilot 200h', createGame(1_700_000_000_000 + 1), 2400, true);
run('seed2 autopilot 200h', createGame(1_700_000_000_000 + 2), 2400, true);
run('big new 40 idle 150h', big(10, 3), 1800, false);
run('big new 60 idle 150h', big(15, 4), 1800, false);
run('big migrated 40 idle 150h', parseSave(json({ ...big(10, 5), ls: undefined })), 1800, false);
console.log(json({ stats, bad }));
