// Builds research-out/tables-r2.md from research-out/r2-*.json (+ r1-*.json r1b and 03's economy-out baseline).
//   node /var/tmp/fci-research/report2.cjs > CLAUDE_REVIEW/league-system/simulations/research-out/tables-r2.md
// Everything here is MODEL output (03 economy-league model + R1/R2 research layers), not the real engine.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fmt } from './economy-league-lib';

const dir = 'CLAUDE_REVIEW/league-system/simulations/research-out';
const econ = 'CLAUDE_REVIEW/league-system/simulations/economy-out';
const load = (pre: string) => readdirSync(dir).filter(f => f.startsWith(pre) && f.endsWith('.json')).map(f => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));
const R2 = load('r2-'), R1 = load('r1-');
const get = (st: string, v: string, seed: number, hours: number, packs = 'none', set = R2) => set.find(r => r.strategy === st && r.variant === v && r.seed === seed && r.hours === hours && (r.packs ?? 'none') === packs);
const g2 = (st: string, v: string, seed: number, h: number) => get(st, v, seed, 1000) ?? get(st, v, seed, 500) ?? get(st, v, seed, h);
const b03 = (st: string) => existsSync(`${econ}/strat-${st}-proposal-main-active-s0.json`) ? JSON.parse(readFileSync(`${econ}/strat-${st}-proposal-main-active-s0.json`, 'utf8')) : null;
const at = (r: any, h: number) => r?.checks.find((c: any) => c.minute === h * 60);
const ORDER = ['youth', 'talent', 'elite', 'senior', 'commercial', 'balanced'];
const LABEL: Record<string, string> = { youth: 'Ungdomsfokus', talent: 'Talentfabrik', elite: 'Eliteakademi', senior: 'Seniorfokus', commercial: 'Kommerciel', balanced: 'Balanceret', farm: 'Holdfarm' };
const ABBR: Record<string, string> = { 'Emerging Club': 'EC', 'Talent Factory': 'TF', 'Academy Powerhouse': 'AP', 'Community Club': 'CC', 'Sporting Giant': 'SG', 'Commercial Powerhouse': 'CP' };
const out: string[] = []; const p = (s = '') => out.push(s);
const sum = (a: number[]) => a.reduce((n, x) => n + x, 0);
const win = (r: any, h0: number, h1: number) => { const a = h0 === 0 ? { grossTotal: 0 } : at(r, h0), b = at(r, h1); return a && b ? (b.grossTotal - a.grossTotal) / (h1 - h0) : NaN; };
const pct = (a: number, b: number) => isFinite(a) && isFinite(b) && b ? `${a >= b ? '+' : ''}${(100 * (a / b - 1)).toFixed(1)} %` : '';

// 1. income
p('## 1. Indtjening (gns. pr. aktiv time i vinduet) · 03-base vs r1b vs r2 · seed 0'); p();
p('| Strategi | Variant | 0–5 t | 5–25 t | 25–100 t | 100–500 t | 500–1.000 t | 500–1.000 t mod 03 | Senior-div 1.000 t |'); p('|---|---|---:|---:|---:|---:|---:|---:|---|');
for (const st of ORDER) {
  const base = b03(st), r1b = get(st, 'r1b', 0, 1000, 'none', R1), r2 = get(st, 'r2', 0, 1000);
  const w = (r: any) => [win(r, 0, 5), win(r, 5, 25), win(r, 25, 100), win(r, 100, 500), win(r, 500, 1000)];
  const wb = w(base);
  for (const [v, r] of [['03 base', base], ['r1b', r1b], ['r2', r2]] as const) { if (!r) continue; const x = w(r);
    p(`| ${LABEL[st]} | ${v} | ${x.slice(0, 5).map(fmt).join(' | ')} | ${v === '03 base' ? '–' : pct(x[4], wb[4])} | D${at(r, 1000)?.seniorDivision ?? '–'} |`); }
}
p();

// 2. Talent Factory economics
p('## 2. Salgsøkonomi pr. strategi (r2, seed 0): andel af brutto, salg mod udviklingsomkostning, likviditet'); p();
p('| Strategi | Salgsandel 5 / 25 / 100 / 1.000 t (kumulativ) | Salgsandel vindue 500–1.000 t | Salg+sell-on 1.000 t | Udviklingsomk. (træning+rekruttering) | Salg / udv.omk. | Solgt C/Y/T/A | Released (eget valg) | Cap ramt / blokerede tilbud | minCash |'); p('|---|---|---:|---:|---:|---:|---|---:|---|---:|');
const shr = (c: any) => c ? (100 * (c.saleCash + c.sellOnCash) / Math.max(1, c.grossTotal)).toFixed(2) + ' %' : '–';
for (const [st, v, h] of [...ORDER.map(s => [s, 'r2', 1000]), ['talent', 'r2nosale', 500], ['talent', 'r2nocapsale', 100], ['talent', 'r2idle', 100], ['senior', 'r2idle', 100]] as [string, string, number][]) {
  const r = get(st, v, 0, h); if (!r) continue; const L = r.checks.at(-1);
  const a5 = at(r, 500), a10 = at(r, 1000);
  const ws = a5 && a10 ? (100 * ((a10.saleCash + a10.sellOnCash) - (a5.saleCash + a5.sellOnCash)) / Math.max(1, a10.grossTotal - a5.grossTotal)).toFixed(2) + ' %' : '–';
  const dev = L.devCost + L.recruitCost;
  p(`| ${LABEL[st]} ${v !== 'r2' ? `(${v}, ${h} t)` : ''} | ${[5, 25, 100, 1000].map(x => shr(at(r, x))).join(' / ')} | ${ws} | ${fmt(L.saleCash + L.sellOnCash)} | ${fmt(dev)} | ${(((L.saleCash + L.sellOnCash) / Math.max(1, dev))).toFixed(2)} | ${L.sold.join('/')} | ${L.released} | ${L.capHits} / ${L.capBlocked} | ${fmt(L.minCash)} |`);
}
p();
p('**Talentfabrik tidligt: r2 vs uden salg vs ingen sæson-cap vs idle (passiv: afslår alt, frigiver intet)**'); p();
p('| Variant | Indtj. 0–5 t | 5–25 t | 25–100 t | Salgsandel 100 t | Senior-div 100 t | A-titler C/Y/T/A 100 t | Akademi-spillere 100 t | Kapacitet 100 t | Released |'); p('|---|---:|---:|---:|---:|---|---|---:|---:|---:|');
for (const v of ['r2', 'r2nosale', 'r2nocapsale', 'r2idle']) { const r = v === 'r2' ? get('talent', v, 0, 1000) : get('talent', v, 0, v === 'r2nosale' ? 500 : 100); if (!r) continue; const c = at(r, 100);
  p(`| ${v} | ${fmt(win(r, 0, 5))} | ${fmt(win(r, 5, 25))} | ${fmt(win(r, 25, 100))} | ${shr(c)} | D${c.seniorDivision} | ${c.aTitles.join('/')} | ${c.dept[3]} | ${c.capacity} | ${c.released} |`); }
const rb = get('talent', 'base', 0, 100, 'none', R1) ?? get('talent', 'base', 0, 1000, 'none', R1);
if (rb) p(`\nTil sammenligning 03-model (r1-base, talent, seed 0): 0–5 t ${fmt(win(rb, 0, 5))} · 5–25 t ${fmt(win(rb, 5, 25))} · 25–100 t ${fmt(win(rb, 25, 100))}.`);
p();
p('**Senior uden handling (idle) — "hvad sker der hvis spilleren ikke gør noget"**'); p();
for (const st of ['senior', 'talent']) { const r = get(st, 'r2idle', 0, 100), q = st === 'senior' ? get(st, 'r2', 0, 1000) : get(st, 'r2', 0, 1000); if (!r || !q) continue; const c = at(r, 100), d = at(q, 100);
  p(`- ${LABEL[st]} idle 100 t: indtj. 25–100 t ${fmt(win(r, 25, 100))} (r2: ${fmt(win(q, 25, 100))}), afdelinger C/Y/T/A/S ${c.dept.join('/')} (r2: ${d.dept.join('/')}), kapacitet ${c.capacity}, A-titler ${c.aTitles.join('/')} (r2: ${d.aTitles.join('/')}), walkovers ${c.forfeits} (r2: ${d.forfeits}), identitet ${ABBR[c.identity]} (r2: ${ABBR[d.identity]}).`); }
p();

// 3. dominance
type Prof = Record<string, number>;
function profile(r: any, h: number): Prof | null {
  const c = at(r, h); if (!c) return null;
  return { seniorTitles: c.seniorTitles, aC: c.aTitles[0], aY: c.aTitles[1], aT: c.aTitles[2], aA: c.aTitles[3], income: win(r, h / 2, h), reputation: c.reputation, exports: sum(c.sold), cups: sum(c.cupsWon), scouted: 1 - c.homegrownXI };
}
const DOM = ['seniorTitles', 'aC', 'aY', 'aT', 'aA', 'income', 'reputation', 'exports', 'cups'];
const FULL = [...DOM, 'scouted'];
function analyse(profs: Record<string, Prof>) {
  const n = Object.keys(profs);
  const max: Record<string, number> = {}; for (const a of FULL) max[a] = Math.max(...n.map(k => profs[k][a]));
  const live = FULL.filter(a => max[a] > 0 && Math.min(...n.map(k => profs[k][a])) < max[a]);
  const pairs: number[] = []; let closest: [string, string, number] = ['', '', 9];
  for (let i = 0; i < n.length; i++) for (let j = i + 1; j < n.length; j++) { const d = Math.sqrt(sum(live.map(a => (profs[n[i]][a] / max[a] - profs[n[j]][a] / max[a]) ** 2)) / Math.max(1, live.length)); pairs.push(d); if (d < closest[2]) closest = [n[i], n[j], d]; }
  const dom = DOM.filter(a => live.includes(a));
  const leads: Record<string, string[]> = {}; for (const k of n) leads[k] = dom.filter(a => profs[k][a] >= 0.97 * max[a]);
  const dominated = n.filter(k => n.some(m => m !== k && dom.every(a => profs[m][a] >= profs[k][a]) && dom.some(a => profs[m][a] > profs[k][a])));
  return { meanD: sum(pairs) / pairs.length, closest, leads, dominated, dom };
}
function block(title: string, profs: Record<string, Prof>, matrix = false) {
  const d = analyse(profs); p(`**${title}**`); p();
  p(`| Strategi | ${FULL.join(' | ')} | Fører på (≥ 97 %) |`); p(`|---|${FULL.map(() => '---:').join('|')}|---|`);
  for (const k of Object.keys(profs)) p(`| ${LABEL[k]} | ${FULL.map(a => a === 'income' ? fmt(profs[k][a]) : a === 'scouted' ? (100 * profs[k][a]).toFixed(0) + ' %' : profs[k][a].toFixed(0)).join(' | ')} | ${d.leads[k].join(', ') || '–'} (${d.leads[k].length}) |`);
  p(); p(`Distinctness ${d.meanD.toFixed(3)} · tætteste par ${LABEL[d.closest[0]]}–${LABEL[d.closest[1]]} ${d.closest[2].toFixed(3)} · Pareto-dominerede: ${d.dominated.map(k => LABEL[k]).join(', ') || 'ingen'} · uden førerakse: ${Object.keys(profs).filter(k => !d.leads[k].length).map(k => LABEL[k]).join(', ') || 'ingen'}`); p();
  if (matrix) {
    p('Dominansmatrix: celle = antal af de ' + d.dom.length + ' dominansakser hvor RÆKKEN er strengt bedre end KOLONNEN (rækken dominerer kun hvis kolonnens tal i samme par er 0 og ingen akser er lige).'); p();
    const n = Object.keys(profs); p(`| | ${n.map(k => LABEL[k]).join(' | ')} |`); p(`|---|${n.map(() => '---:').join('|')}|`);
    for (const a of n) p(`| ${LABEL[a]} | ${n.map(b => a === b ? '–' : String(d.dom.filter(x => profs[a][x] > profs[b][x]).length)).join(' | ')} |`);
    p();
  }
  return d;
}
p('## 3. Divergens og dominans'); p();
p('Akser: senior-titler, A-titler C/Y/T/A, indtjening (gns. anden halvdel), omdømme, eksport (solgte), cup-sejre (dominansakser) + andel scoutede i senior-XI (kun distinctness).'); p();
for (const [v, h, set] of [['r1b', 1000, R1], ['r2', 1000, R2], ['r1b', 100, R1], ['r2', 100, R2]] as [string, number, any[]][]) {
  const pr: Record<string, Prof> = {}; for (const st of ORDER) { const r = get(st, v, 0, 1000, 'none', set) ?? get(st, v, 0, 100, 'none', set); const q = r && profile(r, h); if (q) pr[st] = q; }
  if (Object.keys(pr).length === 6) block(`${v} · ${h} t · seed 0`, pr, h === 1000);
}
p('**Robusthed og håndtag (100 t): antal førerakser pr. strategi, dominerede, distinctness** (r2+rel = Senior/Kommerciel bruger også Release)'); p();
p('| Variant | Seed | Førerakser pr. strategi (Ung/Tal/Eli/Sen/Kom/Bal) | Pareto-dominerede | Distinctness | Tætteste par |'); p('|---|---:|---|---|---:|---|');
for (const [v, seed, set] of [['r1b', 0, R1], ['r1b', 1, R1], ['r1b', 2, R1], ['r2', 0, R2], ['r2', 1, R2], ['r2', 2, R2], ['r2nolever', 0, R2], ['r2noatt', 0, R2], ['r2nocap', 0, R2], ['r2+rel', 0, R2], ['r2+rel', 1, R2]] as [string, number, any[]][]) {
  const pr: Record<string, Prof> = {}; for (const st of ORDER) { const vv = v === 'r2+rel' ? (st === 'senior' || st === 'commercial' ? 'r2rel' : 'r2') : v; const r = get(st, vv, seed, 1000, 'none', set) ?? get(st, vv, seed, 100, 'none', set); const q = r && profile(r, 100); if (q) pr[st] = q; }
  if (Object.keys(pr).length < 6) continue; const d = analyse(pr);
  p(`| ${v} | ${seed} | ${ORDER.map(k => d.leads[k].length).join('/')} | ${d.dominated.map(k => LABEL[k]).join(', ') || 'ingen'} | ${d.meanD.toFixed(3)} | ${LABEL[d.closest[0]]}–${LABEL[d.closest[1]]} |`);
}
p();

// 4. identity
p('## 4. Identitet (r2: Sporting Giant v2 som almindelig specialisering, Talent Network-cap, fokus-bonus)'); p();
p('| Strategi | Seed | 5 t | 25 t | 100 t | 1.000 t | Skift | Andel sæsoner EC/TF/AP/CC/SG/CP |'); p('|---|---:|---|---|---|---|---:|---|');
for (const st of ORDER) for (const seed of [0, 1, 2]) { const r = get(st, 'r2', seed, 1000) ?? get(st, 'r2', seed, 100); if (!r) continue;
  const cell = (h: number) => { const c = at(r, h); return c ? `${ABBR[c.identity]} (${c.scores.slice(1).map((x: number) => Math.round(x)).join('/')})` : ''; };
  const L = r.checks.at(-1), tot = sum(L.idSeasons);
  p(`| ${LABEL[st]} | ${seed} | ${cell(5)} | ${cell(25)} | ${cell(100)} | ${cell(1000)} | ${L.idSwitches} | ${L.idSeasons.map((x: number) => (100 * x / Math.max(1, tot)).toFixed(0)).join('/')} % |`); }
p();

// 5. decomposition
p('## 5. Dekomponering af sen indtjening (500–1.000 t), base (03-regler i r2-lib) vs r1b'); p();
p('| Strategi | Variant | Brutto/t | Minutter-andel pr. senior-div (D1/D2/D3/D4/≥D5) | Brutto/t pr. div (D1/D2/D3) | Kampdag | Præmie | Passiv | Salg | Andet |'); p('|---|---|---:|---|---|---:|---:|---:|---:|---:|');
const decs: Record<string, any> = {};
for (const st of ['balanced', 'youth']) for (const v of ['base', 'r1b']) {
  const r = get(st, v, 0, 1000); if (!r?.dec) continue; const D = r.dec; decs[st + v] = D;
  const tm = sum(Object.values(D.min) as number[]) / 60; // D.min is in minutes of game time -> hours
  const sh = (k: number) => ((D.min[k] ?? 0) / 60 / tm * 100).toFixed(1);
  const rest = Object.keys(D.min).filter(k => +k >= 5).reduce((n, k) => n + D.min[k], 0) / 60 / tm * 100;
  const rate = (k: number) => D.min[k] ? fmt(60 * D.gross[k] / D.min[k]) : '–';
  const c = (x: number) => (100 * x / D.total).toFixed(1) + ' %';
  p(`| ${LABEL[st]} | ${v} | ${fmt(D.total / tm)} | ${sh(1)}/${sh(2)}/${sh(3)}/${sh(4)}/${rest.toFixed(1)} % | ${rate(1)}/${rate(2)}/${rate(3)} | ${c(D.matchday)} | ${c(D.prize)} | ${c(D.passive)} | ${c(D.sales)} | ${c(D.other)} |`);
}
p();
for (const st of ['balanced', 'youth']) {
  const A = decs[st + 'base'], B = decs[st + 'r1b']; if (!A || !B) continue;
  const tA = sum(Object.values(A.min) as number[]) / 60, tB = sum(Object.values(B.min) as number[]) / 60;
  const divs = [...new Set([...Object.keys(A.min), ...Object.keys(B.min)])];
  let mix = 0, rateE = 0, unmatched = 0;
  for (const k of divs) {
    const sA = (A.min[k] ?? 0) / 60 / tA, sB = (B.min[k] ?? 0) / 60 / tB;
    const rA = A.min[k] ? 60 * A.gross[k] / A.min[k] : NaN, rB = B.min[k] ? 60 * B.gross[k] / B.min[k] : NaN;
    if (isFinite(rA)) mix += (sB - sA) * rA; else unmatched += sB * rB;
    if (isFinite(rA) && isFinite(rB)) rateE += sB * (rB - rA);
  }
  const total = B.total / tB - A.total / tA;
  p(`- ${LABEL[st]}: forskel ${fmt(total)}/t (${pct(B.total / tB, A.total / tA)}). Mix-effekt (mere tid i bedre senior-division, base-satser) ${fmt(mix)}/t; sats-effekt (samme division, højere indtjening pr. time) ${fmt(rateE)}/t; divisioner kun nået i r1b ${fmt(unmatched)}/t; rest (interaktion/afrunding) ${fmt(total - mix - rateE - unmatched)}/t. Salg i r1b: ${fmt(B.sales / tB)}/t.`);
}
p();

// 6. farm + packs
p('## 6. Holdfarm (100 t) og køb (r2, 50 t)'); p();
{ const r = get('farm', 'r2', 0, 100); const r1 = get('farm', 'r1b', 0, 100, 'none', R1); if (r) { const c = at(r, 100), c1 = r1 && at(r1, 100); p(`Holdfarm r2: omdømme ${c.reputation.toFixed(0)} (r1b ${c1?.reputation.toFixed(0) ?? '–'}), magneter ${c.magnet.join('/')}, Children-hold ${c.teams[0]}, identitet ${c.identity}. Rigtige strategier 100 t r2: ${ORDER.map(st => { const q = at(get(st, 'r2', 0, 1000), 100); return q ? `${LABEL[st]} ${q.reputation.toFixed(0)}` : ''; }).join(' · ')}.`); p(); } }
p('| Strategi | Seed | Køb | Pakke-cash | Identitet 10/50 t | A-titler 50 t | Cups 50 t | Solgt 50 t | Omdømme 50 t | Senior-div 10/50 t |'); p('|---|---:|---|---:|---|---:|---:|---:|---:|---|');
for (const st of ['talent', 'balanced']) for (const seed of [0, 1]) for (const pk of ['none', 'hourly']) { const r = get(st, 'r2', seed, 50, pk); if (!r) continue; const a = at(r, 10), b = at(r, 50);
  p(`| ${LABEL[st]} | ${seed} | ${pk} | ${fmt(b.packCash)} | ${ABBR[a.identity]}/${ABBR[b.identity]} | ${sum(b.aTitles)} | ${sum(b.cupsWon)} | ${sum(b.sold)} | ${b.reputation.toFixed(0)} | ${a.seniorDivision}/${b.seniorDivision} |`); }
p();
console.log(out.join('\n'));
