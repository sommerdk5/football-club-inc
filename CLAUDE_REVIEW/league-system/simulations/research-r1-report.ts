// Builds research-out/tables.md from research-out/r1-*.json (+ 03's economy-out baseline at 1.000 t).
//   node /var/tmp/fci-research/report.cjs > CLAUDE_REVIEW/league-system/simulations/research-out/tables.md
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fmt } from './economy-league-lib';

const dir = 'CLAUDE_REVIEW/league-system/simulations/research-out';
const econ = 'CLAUDE_REVIEW/league-system/simulations/economy-out';
const runs = readdirSync(dir).filter(f => f.startsWith('r1-') && f.endsWith('.json')).map(f => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));
const get = (st: string, v: string, seed: number, hours: number, packs = 'none') => runs.find(r => r.strategy === st && r.variant === v && r.seed === seed && r.hours === hours && (r.packs ?? 'none') === packs);
const at = (r: any, h: number) => r?.checks.find((c: any) => c.hours === h);
const ORDER = ['youth', 'talent', 'elite', 'senior', 'commercial', 'balanced'];
const LABEL: Record<string, string> = { youth: 'Ungdomsfokus', talent: 'Talentfabrik', elite: 'Eliteakademi', senior: 'Seniorfokus', commercial: 'Kommerciel', balanced: 'Balanceret', farm: 'Holdfarm' };
const ABBR: Record<string, string> = { 'Emerging Club': 'EC', 'Talent Factory': 'TF', 'Academy Powerhouse': 'AP', 'Community Club': 'CC', 'Sporting Giant': 'SG', 'Commercial Powerhouse': 'CP' };
const out: string[] = []; const p = (s = '') => out.push(s);
const sum = (a: number[]) => a.reduce((n, x) => n + x, 0);
const windowAvg = (r: any, h0: number, h1: number) => { const a = at(r, h0), b = at(r, h1); return a && b ? (b.grossTotal - a.grossTotal) / (h1 - h0) : NaN; };

// ---------------------------------------------------------------------------
// 1. Income and senior division: base vs r1 vs r1b
// ---------------------------------------------------------------------------
p('## 1. Indtjening pr. aktiv time (sidste time) og senior-division · main · aktiv · seed 0'); p();
p('| Strategi | Variant | 5 t | 25 t | 100 t | 1.000 t | Gns. 50–100 t | Gns. 500–1.000 t |'); p('|---|---|---|---|---|---|---:|---:|');
for (const st of ORDER) for (const v of ['base', 'r1', 'r1b']) {
  const r100 = get(st, v, 0, 100), r1000 = get(st, v, 0, 1000);
  let e1000: any = null;
  if (v === 'base' && existsSync(`${econ}/strat-${st}-proposal-main-active-s0.json`)) e1000 = JSON.parse(readFileSync(`${econ}/strat-${st}-proposal-main-active-s0.json`, 'utf8'));
  const cell = (r: any, h: number) => { const c = at(r, h); return c ? `${fmt(c.incomePerHour)} · D${c.seniorDivision ?? '–'}` : ''; };
  const src100 = r1000 ?? r100;
  const c1000 = r1000 ? cell(r1000, 1000) : e1000 ? cell(e1000, 1000) + ' (03)' : '';
  const w1 = windowAvg(src100, 50, 100);
  const w2 = r1000 ? windowAvg(r1000, 500, 1000) : e1000 ? windowAvg(e1000, 500, 1000) : NaN;
  p(`| ${LABEL[st]} | ${v} | ${cell(src100, 5)} | ${cell(src100, 25)} | ${cell(src100, 100)} | ${c1000} | ${isNaN(w1) ? '' : fmt(w1)} | ${isNaN(w2) ? '' : fmt(w2)} |`);
}
p();

// ---------------------------------------------------------------------------
// 2. Money check: sale + sell-on share of gross
// ---------------------------------------------------------------------------
p('## 2. Salgsindtægt (salg + sell-on) som andel af samlet bruttoindtjening · seed 0'); p();
p('| Strategi | Variant | 5 t | 25 t | 100 t | 1.000 t | Solgt C/Y/T/A (slut) | Sell-on udbetalt / bortfaldet | Invitationer Y/T/A | Udstrømning (graduates released) |'); p('|---|---|---:|---:|---:|---:|---|---|---|---:|');
for (const st of ORDER) for (const v of ['r1', 'r1b']) {
  const r = get(st, v, 0, 1000) ?? get(st, v, 0, 100); if (!r) continue;
  const sh = (h: number) => { const c = at(r, h); return c ? (100 * (c.saleCash + c.sellOnCash) / Math.max(1, c.grossTotal)).toFixed(2) + ' %' : ''; };
  const last = r.checks.at(-1);
  p(`| ${LABEL[st]} | ${v} (${r.hours} t) | ${sh(5)} | ${sh(25)} | ${sh(100)} | ${sh(1000)} | ${last.sold.join('/')} | ${last.sellOnPaid} / ${last.sellOnLapsed} | ${last.invitations.slice(1).join('/')} | ${last.graduatesReleased ?? 0} |`);
}
p();

// ---------------------------------------------------------------------------
// 3. Distinctness + dominance
// ---------------------------------------------------------------------------
type Prof = Record<string, number>;
function profile(r: any, h: number, econRun = false): Prof | null {
  if (econRun) {
    const c = r.checks.find((x: any) => x.minute === h * 60); if (!c) return null;
    const aT = [0, 1, 2, 3].map(d => r.teams.filter((t: any) => t.dept === d && t.idx === 0).reduce((n: number, t: any) => n + t.titles, 0));
    return { seniorTitles: c.seniorTitles, aC: aT[0], aY: aT[1], aT: aT[2], aA: aT[3], income: windowAvg(r, h / 2, h), reputation: c.reputation, exports: 0, cups: 0, scouted: 0 };
  }
  const c = at(r, h); if (!c) return null;
  return { seniorTitles: c.seniorTitles, aC: c.aTitles[0], aY: c.aTitles[1], aT: c.aTitles[2], aA: c.aTitles[3], income: windowAvg(r, h / 2, h), reputation: c.reputation, exports: sum(c.sold), cups: sum(c.cupsWon), scouted: 1 - c.homegrownXI };
}
const DOM_AXES = ['seniorTitles', 'aC', 'aY', 'aT', 'aA', 'income', 'reputation', 'exports', 'cups'];
function distinct(profs: Record<string, Prof>, axes: string[]) {
  const names = Object.keys(profs);
  const max: Record<string, number> = {}; for (const a of axes) max[a] = Math.max(...names.map(n => profs[n][a]));
  const live = axes.filter(a => max[a] > 0 && Math.min(...names.map(n => profs[n][a])) < max[a]);
  const norm = (n: string) => live.map(a => profs[n][a] / max[a]);
  const pairs: [string, string, number][] = [];
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
    const x = norm(names[i]), y = norm(names[j]);
    pairs.push([names[i], names[j], Math.sqrt(sum(x.map((v, k) => (v - y[k]) ** 2)) / Math.max(1, live.length))]);
  }
  pairs.sort((a, b) => a[2] - b[2]);
  const meanD = sum(pairs.map(x => x[2])) / pairs.length;
  const domAx = axes.filter(a => DOM_AXES.includes(a) && live.includes(a));
  const dominated = names.filter(n => names.some(m => m !== n && domAx.every(a => profs[m][a] >= profs[n][a]) && domAx.some(a => profs[m][a] > profs[n][a])));
  const leads: Record<string, string[]> = {}; for (const n of names) leads[n] = [];
  for (const a of domAx) { const best = Math.max(...names.map(n => profs[n][a])); for (const n of names) if (profs[n][a] >= best * 0.97) leads[n].push(a); }
  const allBest = names.filter(n => domAx.every(a => leads[n].includes(a)));
  return { meanD, closest: pairs[0], live, dominated, leads, allBest };
}
function distinctBlock(title: string, profs: Record<string, Prof>, axes: string[]) {
  const d = distinct(profs, axes);
  p(`**${title}**`); p();
  p(`| Strategi | ${axes.join(' | ')} | Fører på (≥ 97 % af bedste) |`); p(`|---|${axes.map(() => '---:').join('|')}|---|`);
  for (const n of Object.keys(profs)) p(`| ${LABEL[n]} | ${axes.map(a => a === 'income' ? fmt(profs[n][a]) : a === 'scouted' ? (100 * profs[n][a]).toFixed(0) + ' %' : profs[n][a].toFixed(0)).join(' | ')} | ${d.leads[n].join(', ') || '–'} |`);
  p();
  p(`Distinctness (gns. normaliseret parafstand, 0–1): **${d.meanD.toFixed(3)}** · tætteste par: ${LABEL[d.closest[0]]}–${LABEL[d.closest[1]]} = ${d.closest[2].toFixed(3)} · Pareto-dominerede: ${d.dominated.map(n => LABEL[n]).join(', ') || 'ingen'} · bedst på alle akser: ${d.allBest.map(n => LABEL[n]).join(', ') || 'ingen'} · strategier uden egen førerakse: ${Object.keys(profs).filter(n => !d.leads[n].length).map(n => LABEL[n]).join(', ') || 'ingen'}`);
  p();
  return d;
}
p('## 3. Divergens (distinctness) og dominans'); p();
p('Akser: senior-titler, A-titler pr. afdeling (C/Y/T/A), indtjening (gns. over anden halvdel af perioden), omdømme, eksport (solgte spillere), ungdomscup-sejre, andel scoutede spillere i senior-XI (kun distinctness, ikke dominans).'); p();
const COMMON = ['seniorTitles', 'aC', 'aY', 'aT', 'aA', 'income', 'reputation'];
const FULL = [...COMMON, 'exports', 'cups', 'scouted'];
for (const h of [100, 1000]) {
  const base: Record<string, Prof> = {}, b03: Record<string, Prof> = {}, r1: Record<string, Prof> = {}, r1b: Record<string, Prof> = {};
  for (const st of ORDER) {
    const x = get(st, 'base', 0, h) ?? (h === 100 ? null : null); if (x) { const q = profile(x, h); if (q) base[st] = q; }
    if (h === 1000 && existsSync(`${econ}/strat-${st}-proposal-main-active-s0.json`)) { const q = profile(JSON.parse(readFileSync(`${econ}/strat-${st}-proposal-main-active-s0.json`, 'utf8')), h, true); if (q) b03[st] = q; }
    const y = get(st, 'r1', 0, h); if (y) { const q = profile(y, h); if (q) r1[st] = q; }
    const z = get(st, 'r1b', 0, h); if (z) { const q = profile(z, h); if (q) r1b[st] = q; }
  }
  if (Object.keys(base).length === 6) distinctBlock(`${h} t · base (03-model, ingen R1) · fælles akser`, base, COMMON);
  if (Object.keys(b03).length === 6) distinctBlock(`${h} t · base (03's egne 1.000 t-kørsler) · fælles akser`, b03, COMMON);
  if (Object.keys(r1).length === 6) distinctBlock(`${h} t · r1 (første pakke) · alle akser`, r1, FULL);
  if (Object.keys(r1b).length === 6) { distinctBlock(`${h} t · r1b (anbefalet) · fælles akser`, r1b, COMMON); distinctBlock(`${h} t · r1b (anbefalet) · alle akser`, r1b, FULL); }
}
// seed robustness at 100 h
p('**Robusthed, 100 t, seeds 0–2 (r1b): distinctness, dominerede, uden førerakse**'); p();
p('| Seed | Distinctness (alle akser) | Tætteste par | Pareto-dominerede | Uden egen førerakse |'); p('|---:|---:|---|---|---|');
for (const seed of [0, 1, 2]) {
  const pr: Record<string, Prof> = {}; for (const st of ORDER) { const r = get(st, 'r1b', seed, 100); if (r) pr[st] = profile(r, 100)!; }
  if (Object.keys(pr).length < 6) continue;
  const d = distinct(pr, FULL);
  p(`| ${seed} | ${d.meanD.toFixed(3)} | ${LABEL[d.closest[0]]}–${LABEL[d.closest[1]]} (${d.closest[2].toFixed(3)}) | ${d.dominated.map(n => LABEL[n]).join(', ') || 'ingen'} | ${ORDER.filter(n => !d.leads[n].length).map(n => LABEL[n]).join(', ') || 'ingen'} |`);
}
for (const seed of [0, 1]) {
  const pr: Record<string, Prof> = {}; for (const st of ORDER) { const r = get(st, 'base', seed, 100); if (r) pr[st] = profile(r, 100)!; }
  if (Object.keys(pr).length < 6) continue;
  const d = distinct(pr, COMMON);
  p(`| base ${seed} | ${d.meanD.toFixed(3)} (fælles akser) | ${LABEL[d.closest[0]]}–${LABEL[d.closest[1]]} (${d.closest[2].toFixed(3)}) | ${d.dominated.map(n => LABEL[n]).join(', ') || 'ingen'} | ${ORDER.filter(n => !d.leads[n].length).map(n => LABEL[n]).join(', ') || 'ingen'} |`);
}
p();

// ---------------------------------------------------------------------------
// 4. Identity distribution and stability
// ---------------------------------------------------------------------------
p('## 4. Emergent identitet (r1b): fordeling, stabilitet'); p();
p('EC = Emerging Club, TF = Talent Factory, AP = Academy Powerhouse, CC = Community Club, SG = Sporting Giant, CP = Commercial Powerhouse. Tal i parentes: identitetsscorer TF/AP/CC/SG/CP.'); p();
p('| Strategi | Seed | 5 t | 25 t | 100 t | 1.000 t | Skift i alt | Andel af sæsoner EC/TF/AP/CC/SG/CP |'); p('|---|---:|---|---|---|---|---:|---|');
for (const st of ORDER) for (const seed of [0, 1, 2]) {
  const r = get(st, 'r1b', seed, 1000) ?? get(st, 'r1b', seed, 100); if (!r) continue;
  const cell = (h: number) => { const c = at(r, h); return c ? `${ABBR[c.identity]} (${c.scores.slice(1).join('/')})` : ''; };
  const last = r.checks.at(-1); const tot = sum(last.idSeasons);
  p(`| ${LABEL[st]} | ${seed} | ${cell(5)} | ${cell(25)} | ${cell(100)} | ${cell(1000)} | ${last.idSwitches} | ${last.idSeasons.map((x: number) => (100 * x / Math.max(1, tot)).toFixed(0)).join('/')} % |`);
}
p();
p('**Perk-effekt: r1b mod r1b uden perks (100 t, seed 0)**'); p();
p('| Strategi | Identitet 100 t (perk / uden) | A-titler C/Y/T/A | Cups C/Y/T/A | Solgt | Invitationer Y/T/A | Indtj. gns. 50–100 t |'); p('|---|---|---|---|---:|---|---|');
for (const st of ORDER) {
  const a = get(st, 'r1b', 0, 1000) ?? get(st, 'r1b', 0, 100), b = get(st, 'r1bnoperk', 0, 100); if (!a || !b) continue;
  const ca = at(a, 100), cb = at(b, 100);
  p(`| ${LABEL[st]} | ${ABBR[ca.identity]} / ${ABBR[cb.identity]} | ${ca.aTitles.join('/')} vs ${cb.aTitles.join('/')} | ${ca.cupsWon.join('/')} vs ${cb.cupsWon.join('/')} | ${sum(ca.sold)} vs ${sum(cb.sold)} | ${ca.invitations.slice(1).join('/')} vs ${cb.invitations.slice(1).join('/')} | ${fmt(windowAvg(a, 50, 100))} vs ${fmt(windowAvg(b, 50, 100))} |`);
}
p();

// ---------------------------------------------------------------------------
// 5. Farm exploit (A: team weighting)
// ---------------------------------------------------------------------------
p('## 5. Holdfarm-exploit (100 t, aktiv, seed 0): vægtning pr. ekstra hold'); p();
p('| Variant | Children-hold | Omdømme | heraf ungdoms-standing (beregnet) | Children-magnet | Salgsandel af brutto | Identitet | Indtj./t 100 t | A/B+-titler |'); p('|---|---:|---:|---:|---:|---:|---|---:|---|');
for (const v of ['base', 'r1', 'wA25', 'wGeo', 'wSqrt', 'wSqrtNoCap', 'wAll', 'r1b']) {
  const r = get('farm', v, 0, 100); if (!r) continue; const c = at(r, 100);
  p(`| ${v} | ${c.teams?.[0] ?? '–'} | ${c.reputation.toFixed(0)} | – | ${c.magnet[0]} | ${(100 * (c.saleCash + c.sellOnCash) / Math.max(1, c.grossTotal)).toFixed(2)} % | ${c.identity ?? '–'} | ${fmt(c.incomePerHour)} | ${c.aTitles[0]} |`);
}
p();
p('Til sammenligning (100 t, seed 0, r1b): ' + ORDER.map(st => { const c = at(get(st, 'r1b', 0, 1000) ?? get(st, 'r1b', 0, 100), 100); return c ? `${LABEL[st]} omdømme ${c.reputation.toFixed(0)}` : ''; }).join(' · ')); p();

// ---------------------------------------------------------------------------
// 6. Pay-to-win (packs)
// ---------------------------------------------------------------------------
p('## 6. Køb (1 Empire-pakke pr. aktiv time) mod ingen køb · r1b · 50 t'); p();
p('| Strategi | Seed | Køb | Pakke-cash | Identitet 10 t / 50 t | A-titler 10 t | A-titler 50 t | Cups 50 t | Solgt 50 t | Omdømme 50 t | Senior-div 10/50 t |'); p('|---|---:|---|---:|---|---|---|---|---:|---:|---|');
for (const st of ['talent', 'balanced', 'commercial']) for (const seed of [0, 1]) for (const pk of ['none', 'hourly']) {
  const r = get(st, 'r1b', seed, 50, pk); if (!r) continue; const a = at(r, 10) ?? r.checks.find((c: any) => c.hours >= 5), b = at(r, 50);
  p(`| ${LABEL[st]} | ${seed} | ${pk} | ${fmt(b.packCash)} | ${ABBR[a?.identity] ?? '–'} / ${ABBR[b.identity]} | ${a ? sum(a.aTitles) : ''} | ${sum(b.aTitles)} | ${sum(b.cupsWon)} | ${sum(b.sold)} | ${b.reputation.toFixed(0)} | ${a?.seniorDivision ?? '–'}/${b.seniorDivision ?? '–'} |`);
}
p();
console.log(out.join('\n'));
