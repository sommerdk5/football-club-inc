// Launch package simulator v2 – report: reads out/launch2-*.jsonl(.gz) and writes out/launch2-report.txt.
//   tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json CLAUDE_REVIEW/next-gen/simulations/launch2-report.ts
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const OUT = 'CLAUDE_REVIEW/next-gen/simulations/out';
const load = (m: string): any[] => {
  const f = `${OUT}/${m}.jsonl`;
  const txt = (existsSync(f + '.gz') ? gunzipSync(readFileSync(f + '.gz')).toString('utf8') + '\n' : '') + (existsSync(f) ? readFileSync(f, 'utf8') : '');
  return txt.split('\n').filter(Boolean).map(l => JSON.parse(l));
};
const lines: string[] = []; const log = (s = '') => { lines.push(s); };
const fin = (xs: any[]) => xs.filter((x): x is number => typeof x === 'number' && Number.isFinite(x));
const med = (xs: any[]) => { const y = fin(xs).sort((a, b) => a - b); if (!y.length) return NaN; const m = Math.floor(y.length / 2); return y.length % 2 ? y[m] : (y[m - 1] + y[m]) / 2; };
const qt = (xs: any[], p: number) => { const y = fin(xs).sort((a, b) => a - b); if (!y.length) return NaN; return y[Math.min(y.length - 1, Math.round(p * (y.length - 1)))]; };
const mean = (xs: any[]) => { const y = fin(xs); return y.length ? y.reduce((a, b) => a + b, 0) / y.length : NaN; };
const mn = (xs: number[]) => Math.min(...fin(xs)), mx = (xs: number[]) => Math.max(...fin(xs));
const f1 = (x: number) => Number.isFinite(x) ? x.toFixed(1) : '–';
const f2 = (x: number) => Number.isFinite(x) ? x.toFixed(2) : '–';
const pct = (x: number) => Number.isFinite(x) ? (x * 100).toFixed(1) + ' %' : '–';
const big = (n: number) => { const a = Math.abs(n); return !Number.isFinite(n) ? '–' : a >= 1e9 ? (n / 1e9).toFixed(2) + ' mia' : a >= 1e6 ? (n / 1e6).toFixed(1) + ' mio' : a >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : n.toFixed(0); };
const group = (rs: any[]) => { const m = new Map<string, any[]>(); for (const r of rs) { const k = r.tag; if (!m.has(k)) m.set(k, []); m.get(k)!.push(r); } return m; };
const cpAt = (r: any, h: number) => r.cps.find((c: any) => c.h === h) ?? null;
const rate = (rs: any[], num: (r: any) => number, den: (r: any) => number) => { const n = rs.reduce((a, r) => a + num(r), 0), d = rs.reduce((a, r) => a + den(r), 0); return d ? n / d : NaN; };
const range = (xs: number[]) => { const y = fin(xs); return y.length ? `${f1(mn(y))}–${f1(mx(y))}` : '–'; };
const d1share = (r: any, k: string) => r.winD1[k][0] ? r.winD1[k][1] / r.winD1[k][0] : NaN;
const tbl = (head: string[], rows: (string | number)[][]) => { log('| ' + head.join(' | ') + ' |'); log('|' + head.map(() => '---').join('|') + '|'); for (const r of rows) log('| ' + r.join(' | ') + ' |'); log(); };
const earnedAt = (c: any) => Math.max(1, c.earned);

// ---------------------------------------------------------------------------------------------------------------
// Dynasty / runaway analysis on the per-season log ([h, div, pos, S, S/B1, best rival q, ME])
// ---------------------------------------------------------------------------------------------------------------
function dyn(r: any, from = 0, to = Infinity) {
  const L: number[][] = r.seasonLog ?? [];
  const f1st = r.firstDiv1 ?? Infinity;
  const all = L.filter(x => x[0] >= f1st);
  const idx0 = all.findIndex(() => true);
  const sea = all.map((x, i) => ({ i, h: x[0], div: x[1], pos: x[2], S: x[3], rel: x[4], q: x[5], ME: x[6] })).filter(x => x.i >= from && x.i < to);
  const d1 = sea.filter(x => x.div === 1);
  const titles = d1.filter(x => x.pos === 1).length;
  // streaks of consecutive titles
  let cur = 0, maxStreak = 0; const streaks: number[] = [];
  for (const x of sea) { if (x.div === 1 && x.pos === 1) cur++; else { if (cur) streaks.push(cur); cur = 0; } maxStreak = Math.max(maxStreak, cur); }
  if (cur) streaks.push(cur);
  // conditional title probabilities and failed defences
  let tt = 0, tn = 0, nt = 0, nn = 0, dipAfterTitle = 0, titleN = 0;
  for (let i = 1; i < sea.length; i++) {
    const a = sea[i - 1], b = sea[i]; if (a.div !== 1 || b.div !== 1) continue;
    const ta = a.pos === 1, tb = b.pos === 1;
    if (ta && tb) tt++; else if (ta) tn++; else if (tb) nt++; else nn++;
  }
  for (let i = 0; i < sea.length; i++) if (sea[i].div === 1 && sea[i].pos === 1) { titleN++; if (sea.slice(i + 1, i + 6).some(x => x.div > 1 || x.pos >= 4)) dipAfterTitle++; }
  // lag-1 autocorrelation of league position (Div 1 consecutive pairs)
  const pairs: [number, number][] = []; for (let i = 1; i < sea.length; i++) if (sea[i - 1].div === 1 && sea[i].div === 1) pairs.push([sea[i - 1].pos, sea[i].pos]);
  const ac = (() => { if (pairs.length < 5) return NaN; const ma = mean(pairs.map(p => p[0])), mb = mean(pairs.map(p => p[1])); let c = 0, va = 0, vb = 0; for (const [a, b] of pairs) { c += (a - ma) * (b - mb); va += (a - ma) ** 2; vb += (b - mb) ** 2; } return va && vb ? c / Math.sqrt(va * vb) : NaN; })();
  // relegation from Div 1 after >= 10 consecutive Div 1 seasons (dynasty fall), relegations per 100 seasons
  let run = 0, falls = 0, releg = 0;
  for (let i = 0; i < sea.length; i++) { if (sea[i].div === 1) run++; if (i > 0 && sea[i - 1].div === 1 && sea[i].div > 1) { releg++; if (run >= 10) falls++; run = 0; } }
  // ageing cliffs: strength drop >= 8 % within 3 seasons while in Div 1
  let cliffs = 0; for (let i = 3; i < sea.length; i++) if (sea[i].div === 1 && sea[i].S < 0.92 * Math.max(sea[i - 1].S, sea[i - 2].S, sea[i - 3].S)) { cliffs++; i += 2; }
  // dip seasons: Div 1 position >= 4 or outside Div 1
  const dips = sea.filter(x => x.div > 1 || x.pos >= 4).length;
  return {
    n: sea.length, d1: d1.length, titles, titleShare: d1.length ? titles / d1.length : NaN, maxStreak, streaks, pTT: tt + tn ? tt / (tt + tn) : NaN, pNT: nt + nn ? nt / (nt + nn) : NaN,
    failedDefence: tt + tn ? tn / (tt + tn) : NaN, dipAfterTitle: titleN ? dipAfterTitle / titleN : NaN, ac, falls, releg, cliffs, dips, rel: med(sea.map(x => x.rel)), relTop: med(sea.map(x => x.rel / x.q)), idx0,
  };
}
function dynRows(rs: any[], from = 0, to = Infinity) {
  const ds = rs.map(r => dyn(r, from, to)).filter(d => d.n > 0);
  const n = ds.reduce((a, d) => a + d.n, 0), d1 = ds.reduce((a, d) => a + d.d1, 0), t = ds.reduce((a, d) => a + d.titles, 0);
  const streakAll = ds.flatMap(d => d.streaks);
  return {
    seeds: ds.length, seasons: n, d1share: n ? d1 / n : NaN, titles: d1 ? t / d1 : NaN, maxStreak: ds.length ? mx(ds.map(d => d.maxStreak)) : NaN, medMaxStreak: med(ds.map(d => d.maxStreak)),
    meanStreak: mean(streakAll), streak3: streakAll.filter(x => x >= 3).length / Math.max(1, n) * 100, pTT: med(ds.map(d => d.pTT)), pNT: med(ds.map(d => d.pNT)), failed: med(ds.map(d => d.failedDefence)),
    dipAfter: med(ds.map(d => d.dipAfterTitle)), ac: med(ds.map(d => d.ac)), releg100: ds.reduce((a, d) => a + d.releg, 0) / Math.max(1, n) * 100, falls: ds.reduce((a, d) => a + d.falls, 0),
    cliffs100: ds.reduce((a, d) => a + d.cliffs, 0) / Math.max(1, n) * 100, dips: ds.reduce((a, d) => a + d.dips, 0) / Math.max(1, n), rel: med(ds.map(d => d.rel)), relTop: med(ds.map(d => d.relTop)),
  };
}
// hourlyLite: [earned, div, S, cap, wait, noOpt, act, cash]
const win = (r: any, a: number, b: number, k: number) => { const H = (r.hourlyLite ?? []).slice(a, b); return H.length ? H.reduce((n: number, x: number[]) => n + (x[k] ?? 0), 0) / H.length : NaN; };
function summary(rs: any[], h: number) {
  const at = rs.map(r => cpAt(r, h) ?? r.cps.at(-1));
  return {
    n: rs.length, div1: med(rs.map(r => r.firstDiv1 ?? Infinity)), div1Range: range(rs.map(r => r.firstDiv1 ?? NaN)), never: rs.filter(r => r.firstDiv1 === null).length,
    titles: rate(at, c => c.titles, c => c.div1Seasons), rel: rate(rs.map(r => cpAt(r, 300) ?? r.cps.at(-1)), c => c.relegD1, c => c.div1Seasons), post: med(rs.map(r => d1share(r, 'post'))),
    s200: med(rs.map(r => d1share(r, h >= 1000 ? '200-1000' : '200-500'))), S: med(at.map(c => c.Smean)), rings: med(at.map(c => c.rings)),
    wait: med(rs.map(r => r.fun.waitShare)), noOpt: med(rs.map(r => r.fun.noOption)), chose: med(rs.map(r => r.fun.choseWait)),
    noOptLate: med(rs.map(r => { const b = r.fun.noOptByBand, s = r.fun.stepsByBand; if (!b) return NaN; return (b[3] + b[4]) / Math.max(1, s[3] + s[4]); })),
    sessAct: med(rs.map(r => !r.funX ? NaN : r.funX.sessWithAct / Math.max(1, r.funX.sessions - 1))), maxSessDry: mx(rs.map(r => r.funX.maxSessDry)),
    cash: med(at.map(c => c.cash + c.jar)), cashME: med(at.map(c => c.roi?.cashME)), debt: rs.reduce((a, r) => a + r.debtSteps, 0), lost: rate(rs, r => r.age.lost, r => r.age.years),
    tax: med(at.map(c => (c.roi?.taxCharged ?? 0) / earnedAt(c))), wb: med(at.map(c => c.wageBillME)), waived: med(rs.map(r => r.waived)),
    sales: med(at.map(c => (c.inc.sales ?? 0) / earnedAt(c))), dec: med(rs.map(r => r.fun.decisions / r.hours)), act: med(rs.map(r => 1 - r.fun.waitShare)),
  };
}

// ======================================================================================================
log('# Lanceringspakke v2 – fornyet simulering (launch2-report.ts)');
log(`Genereret ${new Date().toISOString().slice(0, 10)}. Medianer over seeds, medmindre andet står. Titler/nedrykning puljet pr. Div 1-sæson. "Intet køb muligt" = aktive 5-min-skridt, hvor intet forbedrende kan betales; "valgt opsparing" = skridt hvor en mulighed fandtes, men autopiloten sparede op.`);
log();

const softRs = [...load('launch2-soft'), ...load('launch2-soft2')];
if (softRs.length) {
  log('## S. Blødt lønloft – kalibrering (BAL, gratis, regular, 500 t, 5 seeds)');
  const rows: any[] = [];
  for (const [tag, rs] of group(softRs)) {
    const s = summary(rs, 500); const d = dynRows(rs);
    rows.push([tag, s.n, f1(s.div1), pct(s.titles), pct(s.rel), pct(s.post), pct(s.s200), f1(s.S), f1(s.rings), pct(s.wait), pct(s.noOpt), pct(s.noOptLate), pct(s.sessAct), f1(s.cashME), f2(s.wb), pct(s.tax), d.maxStreak, f2(d.ac), s.debt, big(s.waived)]);
  }
  tbl(['Variant', 'n', 'Div 1 (t)', 'Titler', 'Nedrykn.', 'D1-andel post', 'D1-andel t200–500', 'Styrke t500', 'Ringe', 'Venteandel', 'Intet køb muligt', 'heraf Div 5–1', 'Sess. m. handling', 'Kasse/ME t500', 'Lønsum/ME', 'Luksusskat/optjent', 'Længste titelstime', 'Autokorr. placering', 'Gæld', 'Fraskrevet'], rows);
}

// ---------------- Gates
const gates = load('launch2-gates');
const ref = load('launch2-ref');
const RG = group(ref);
const oldGates = [...load('launch-gates'), ...load('launch-gatesB')];
const OG = group(oldGates);
if (gates.length) {
  const G = group(gates);
  const base = OG.get('gate RCV2 free') ?? [];
  const baseRel = rate(base.map(r => cpAt(r, 300) ?? r.cps.at(-1)), c => c.relegD1, c => c.div1Seasons);
  log('## G. Frigivelsesporte for ny baseline N (20 seeds; gratis 1.000 t, betalende 300 t; regular, Balanceret)');
  log(`Reference RC 1.2.0 + V2 fra plan/05 (20 seeds, 500 t): nedrykning ${pct(baseRel)} (t0–300).`);
  const free = G.get('N free') ?? [], p1 = G.get('N paid1') ?? [], dol = G.get('N dolphin') ?? [], wh = G.get('N whale') ?? [];
  const lg = (rs: any[]) => med(rs.map(r => r.firstBest['-1'])), d10 = (rs: any[]) => med(rs.map(r => r.firstBest['10'])), d1 = (rs: any[]) => med(rs.map(r => r.firstDiv1 ?? Infinity));
  const t300 = (rs: any[]) => rate(rs.map(r => cpAt(r, 300) ?? r.cps.at(-1)), c => c.titles, c => c.div1Seasons);
  const r300 = (rs: any[]) => rate(rs.map(r => cpAt(r, 300) ?? r.cps.at(-1)), c => c.relegD1, c => c.div1Seasons);
  const s300 = (rs: any[]) => med(rs.map(r => (cpAt(r, 300) ?? r.cps.at(-1)).Smean));
  const g3 = (rs: any[]) => med(rs.map(r => { const c = cpAt(r, 60); return c ? c.packCash / Math.max(1, c.earned) : NaN; }));
  const titleSeed = (rs: any[]) => rs.map(r => { const c = cpAt(r, 300) ?? r.cps.at(-1); return c.div1Seasons ? c.titles / c.div1Seasons : NaN; });
  const freeAll = free.map(r => cpAt(r, 1000) ?? r.cps.at(-1));
  const ok = (b: boolean) => b ? '✅' : '❌';
  const rows: any[] = [];
  if (p1.length) {
    const g1a = 1 - lg(p1) / lg(free), g1b = 1 - d10(p1) / d10(free);
    rows.push(['G1', '179 kr. fremrykker ligastart ≤ 50 % / Div 10 ≤ 20 %', `ligastart ${f1(lg(free))} → ${f1(lg(p1))} t (${pct(g1a)}); Div 10 ${f1(d10(free))} → ${f1(d10(p1))} t (${pct(g1b)})`, ok(g1a <= 0.5 && g1b <= 0.2)]);
    const g2d = 1 - d1(dol) / d1(free), g2w = 1 - d1(wh) / d1(free);
    rows.push(['G2', 'Div 1 betalende ≤ 10 % før gratis', `gratis ${f1(d1(free))}; 179 kr. ${f1(d1(p1))}; dolphin ${f1(d1(dol))} (${pct(g2d)}); whale ${f1(d1(wh))} t (${pct(g2w)})`, ok(g2d <= 0.1 && g2w <= 0.1)]);
    rows.push(['G3', 'Købt/tjent t60 ≤ 1 % / ≤ 10 %', `dolphin ${pct(g3(dol))}; whale ${pct(g3(wh))}`, ok(g3(dol) <= 0.01 && g3(wh) <= 0.1)]);
    const fr = fin(free.map(r => r.firstDiv1 ?? NaN)), pr = fin([...dol, ...wh].map(r => r.firstDiv1 ?? NaN));
    rows.push(['G4', 'Seed-spænd overlapper', `gratis ${f1(mn(fr))}–${f1(mx(fr))}; betalende ${f1(mn(pr))}–${f1(mx(pr))} t`, ok(mn(fr) <= mx(pr) && mn(pr) <= mx(fr))]);
  }
  const debtFree = free.reduce((a, r) => a + r.debtSteps, 0);
  rows.push(['G5', 'Ingen gældsfælde', `${debtFree} gældstrin; fraskrevet løn/vedl. median ${big(med(free.map(r => r.waived)))}`, ok(debtFree === 0)]);
  if (p1.length) {
    const tf = t300(free), td = t300(dol), tw = t300(wh), tp = t300(p1);
    rows.push(['G6', 'Titelgap ≤ +1 pp / ≤ +3 pp (t0–300)', `gratis ${pct(tf)}; 179 kr. ${pct(tp)}; dolphin ${pct(td)} (${((td - tf) * 100).toFixed(1)} pp); whale ${pct(tw)} (${((tw - tf) * 100).toFixed(1)} pp)`, ok(td - tf <= 0.01 && tw - tf <= 0.03)]);
    rows.push(['G7', 'Whale-nedrykning ≥ gratis − 3 pp', `gratis ${pct(r300(free))}; whale ${pct(r300(wh))}`, ok(r300(wh) >= r300(free) - 0.03)]);
  }
  const e6share = med(free.map(r => d1share(r, '200-1000'))), sw = s300(wh), sf = s300(free);
  rows.push(['E6', 'Div 1 28–45 t · D1-andel t200–1000 ≤ 70 % · whale-styrke ≤ +5 % · 0 gæld', `Div 1 ${f1(d1(free))} t; andel ${pct(e6share)}; whale ${f1(sw)} mod ${f1(sf)} (${pct(sw / sf - 1)})`, ok(d1(free) >= 28 && d1(free) <= 45 && e6share <= 0.7 && (!wh.length || sw / sf - 1 <= 0.05) && debtFree === 0)]);
  const tAll = rate(freeAll, c => c.titles, c => c.div1Seasons), rAll = r300(free), post = med(free.map(r => d1share(r, 'post')));
  rows.push(['D1', 'Titler 8–15 % · andel post ≥ 55 % · nedrykning ≤ RC + 2 pp', `titler ${pct(tAll)}; post ${pct(post)}; nedrykning ${pct(rAll)} mod ${pct(baseRel)}`, ok(tAll >= 0.08 && tAll <= 0.15 && post >= 0.55 && rAll <= baseRel + 0.02)]);
  const adsL = rate(free, r => r.ads.launch, r => r.hours), adsRC = rate(free, r => r.ads.rc, r => r.hours);
  rows.push(['Annoncer', 'Interstitials/aktiv t ≤ RC', `${f2(adsL)} mod ${f2(adsRC)}/t; rewarded ${f2(rate(free, r => r.ads.rewardedN, r => r.hours))}/t`, ok(adsL <= adsRC)]);
  const lostY = rate(free, r => r.age.lost, r => r.age.years), mb = free.reduce((a, r) => a + r.age.multiBlock, 0);
  rows.push(['Alder', '≤ 0,5 tabt/klubår · 0 multiblok', `${f2(lostY)}/klubår; multiblok ${mb}`, ok(lostY <= 0.5 && mb === 0)]);
  tbl(['Port', 'Krav', 'Målt', 'Status'], rows);
  log(`Spredning gratis (${free.length} seeds): Div 1 ${range(free.map(r => r.firstDiv1 ?? NaN))} t · titler pr. seed (t0–1000) ${pct(qt(free.map(r => r.titles / Math.max(1, r.div1Seasons)), 0))}–${pct(qt(free.map(r => r.titles / Math.max(1, r.div1Seasons)), 1))} · styrke t1000 ${range(freeAll.map(c => c.Smean))}.`);
  log();
  // Comparison table RC / PB / N
  log('### G2. Sammenligning RC 1.2.0 + V2 · tidligere pakke (plan/05 B) · ny baseline N (gratis, BAL, regular, 1.000 t)');
  const cmp: [string, any[]][] = [['RC 1.2.0 + V2 (ref, 10 seeds)', RG.get('RCV2 free') ?? []], ['Tidl. pakke B (ref, 10 seeds)', RG.get('PB free') ?? []], ['Tidl. pakke B (plan/05, 20 seeds)', OG.get('gate LB10 free') ?? []], ['Ny baseline N (20 seeds)', free]];
  const rowsC: any[] = [];
  for (const [name, rs] of cmp) {
    if (!rs.length) continue; const s = summary(rs, 1000);
    rowsC.push([name, rs.length, f1(s.div1), pct(s.titles), pct(s.rel), pct(s.post), pct(s.s200), f1(s.S), f1(s.rings), pct(s.wait), Number.isFinite(s.noOpt) ? pct(s.noOpt) : '–', pct(s.sessAct), big(s.cash), Number.isFinite(s.cashME) ? f1(s.cashME) : '–', f2(s.dec)]);
  }
  tbl(['Konfiguration', 'n', 'Div 1 (t)', 'Titler', 'Nedrykn. t0–300', 'D1-andel post', 'D1-andel t200–1000', 'Styrke t1000', 'Ringe', 'Venteandel', 'Intet køb muligt', 'Sess. m. handling', 'Kasse t1000', 'Kasse/ME', 'Beslutn./t'], rowsC);
}

// ---------------- Q1/Q2/Q9 dynasty analysis
{
  const sets: [string, any[]][] = [['RC 1.2.0 + V2', RG.get('RCV2 free') ?? []], ['Tidl. pakke B', RG.get('PB free') ?? []], ['Ny baseline N', group(gates).get('N free') ?? []], ['N lang (2.000 t)', group(load('launch2-long')).get('long N') ?? []]];
  if (sets.some(s => s[1].length)) {
    log('## D. Dynasti, selvforstærkning og modgang (sæsoner efter første Div 1; 1 sæson ≈ 1 aktiv time)');
    const rows: any[] = [];
    for (const [name, rs] of sets) {
      if (!rs.length) continue; const d = dynRows(rs);
      rows.push([name, rs.length, d.seasons, pct(d.d1share), pct(d.titles), d.maxStreak, f1(d.medMaxStreak), f2(d.meanStreak), f2(d.streak3), pct(d.pTT), pct(d.pNT), pct(d.failed), pct(d.dipAfter), f2(d.ac), f1(d.releg100), d.falls, f2(d.cliffs100), f2(d.rel), f2(d.relTop)]);
    }
    tbl(['Konfiguration', 'seeds', 'Sæsoner', 'Div 1-andel', 'Titler/D1-sæson', 'Længste titelstime (maks)', 'Længste (median seed)', 'Gns. stime', 'Stimer ≥3 pr. 100 sæs.', 'P(titel | titel)', 'P(titel | ej titel)', 'Mislykket titelforsvar', 'Dyk (≤ plads 4/nedrykn.) ≤5 sæs. efter titel', 'Autokorr. placering', 'Nedrykn. pr. 100 sæs.', 'Fald efter ≥10 D1-sæs.', 'Styrkeklipper (−8 %/3 sæs.) pr. 100', 'S/B1', 'S/(B1·bedste rival)'], rows);
    log('### D2. Æraer: vinduer i sæsoner efter første Div 1');
    const rows2: any[] = [];
    for (const [name, rs] of sets) {
      if (!rs.length) continue;
      for (const [a, b] of [[0, 50], [50, 100], [100, 200], [200, 500], [500, 1000], [1000, 2000]] as [number, number][]) {
        const d = dynRows(rs, a, b); if (!d.seasons) continue;
        rows2.push([name, `${a}–${b}`, d.seeds, pct(d.d1share), pct(d.titles), d.maxStreak, pct(d.failed), f1(d.releg100), f2(d.cliffs100), f2(d.dips), f2(d.rel)]);
      }
    }
    tbl(['Konfiguration', 'Sæsoner efter 1. Div 1', 'seeds', 'Div 1-andel', 'Titler', 'Længste stime', 'Mislykket forsvar', 'Nedrykn./100', 'Klipper/100', 'Andel dyk-sæsoner', 'S/B1'], rows2);
  }
}

// ---------------- Q8 late-game decisions
{
  const free = group(gates).get('N free') ?? [], pb = RG.get('PB free') ?? [], long = group(load('launch2-long')).get('long N') ?? [];
  if (free.length) {
    log('## B. Beslutninger og investeringer ved 40/100/250/500/1.000 t (gratis, BAL)');
    const rows: any[] = [];
    for (const [name, rs] of [['Tidl. pakke B', pb], ['Ny baseline N', free], ['N lang', long]] as [string, any[]][]) {
      for (const h of [40, 100, 250, 500, 1000, 2000]) {
        const at = rs.map(r => cpAt(r, h)).filter(Boolean); if (!at.length) continue;
        const a = Math.max(0, h - 10), b = h + 10;
        rows.push([name, h, pct(med(rs.map(r => win(r, a, b, 6) / 12))), pct(med(rs.map(r => win(r, a, b, 5) / 12))), f1(med(at.map(c => c.roi?.cashME))), f1(med(at.map(c => c.roi?.ringME))), f1(med(at.map(c => c.roi?.ringPayback))), f1(med(at.map(c => c.rings))), f2(med(at.map(c => c.roi?.centreME))), f1(med(at.map(c => c.centre))), f2(med(at.map(c => c.roi?.xiLevelSeasonCostME))), f2(med(at.map(c => c.wageBillME))), big(med(at.map(c => c.ME)))]);
      }
    }
    tbl(['Konfiguration', 't', 'Skridt m. handling (±10 t)', 'Intet køb muligt (±10 t)', 'Kasse/ME', 'Næste ring (ME)', 'Ring tilbagebetaling (sæsoner)', 'Ringe', 'Næste centerniveau (ME)', 'Center', '+1 niveau hele XI (ME/sæson)', 'Lønsum/ME', 'ME'], rows);
  }
}

// ---------------- Economy of N
{
  const free = group(gates).get('N free') ?? [];
  if (free.length) {
    log('## Ø. Økonomi – ny baseline N (gratis, BAL, regular, 20 seeds)');
    const cats = ['matchNet', 'e4', 'cupPrize', 'cupGate', 'cupGiant', 'offline', 'passive', 'prize', 'rewarded', 'sales'];
    const ecats = ['wagesE1', 'overcapTrain', 'rings', 'upkeep', 'centre', 'cupCost'];
    const rows: any[] = [];
    for (const h of [25, 100, 250, 1000]) {
      const at = free.map(r => cpAt(r, h)).filter(Boolean);
      const tot = (c: any) => cats.reduce((a, k) => a + (k === 'sales' ? 0 : (c.inc[k] ?? 0)), 0);
      rows.push([`t${h}`, big(med(at.map(tot))), ...cats.map(k => pct(med(at.map(c => (c.inc[k] ?? 0) / Math.max(1, tot(c)))))), ...ecats.map(k => pct(med(at.map(c => (c.exp[k] ?? 0) / Math.max(1, tot(c)))))), pct(med(at.map(c => (c.roi?.taxCharged ?? 0) / Math.max(1, tot(c)))))]);
    }
    tbl(['t', 'Optjent', ...cats.map(k => '+' + k), ...ecats.map(k => '−' + k), 'heraf luksusskat'], rows);
    const rows2: any[] = [];
    for (const h of [10, 25, 50, 100, 250, 500, 1000]) {
      const at = free.map(r => cpAt(r, h)).filter(Boolean); if (!at.length) continue;
      rows2.push([`t${h}`, f1(med(at.map(c => c.div))), big(med(at.map(c => c.cash + c.jar))), f1(med(at.map(c => c.roi?.cashME))), big(med(at.map(c => c.earnedPerH))), big(med(at.map(c => c.ME))), f1(med(at.map(c => c.rings))), f1(med(at.map(c => c.centre))), f1(med(at.map(c => c.Smean))), f2(med(at.map(c => c.wageBillME)))]);
    }
    tbl(['t', 'Division', 'Kasse', 'Kasse/ME', 'Optjent/t', 'ME', 'Ringe', 'Center', 'Styrke', 'Lønsum/ME'], rows2);
    const cupS = free.reduce((a, r) => a + r.cup.seasons, 0), bigU = free.reduce((a, r) => a + (r.cup.bigUpsets ?? 0), 0), kills = free.reduce((a, r) => a + r.cup.bandKills, 0);
    log(`Pokal: titler ${pct(rate(free, r => r.cup.titles, r => r.cup.seasons))} pr. sæson; sensationer (sejr over højere bånd) ${f2(kills / cupS)} pr. pokalsæson; store sensationer (≥ 2 bånd) ${bigU} i alt = ${f2(bigU / free.length)} pr. klub over 1.000 t (alle i klubhistorikken). Pokalnetto af optjent t1000: ${pct(med(free.map(r => { const c = r.cps.at(-1); return ((c.inc.cupPrize ?? 0) + (c.inc.cupGate ?? 0) + (c.inc.cupGiant ?? 0) - (c.exp.cupCost ?? 0)) / earnedAt(c); })))}.`);
    log();
  }
}

// ---------------- Strategies
const strat = load('launch2-strat');
if (strat.length) {
  log('## T. Strategier (N, gratis, regular, 500 t, 10 seeds; BAL = porte-kørslernes seeds 1–10 ved t500)');
  const S = group(strat);
  const bal = (group(gates).get('N free') ?? []).filter(r => r.seed <= 10);
  const rows: any[] = [];
  for (const [tag, rs] of [['strat BAL', bal] as [string, any[]], ...[...S.entries()]]) {
    if (!rs.length) continue; const s = summary(rs, 500);
    rows.push([tag, rs.length, `${f1(s.div1)} (${s.div1Range})`, pct(s.titles), pct(s.post), f1(s.S), pct(s.sales), f2(s.lost), f2(med(rs.map(r => r.prem.n / Math.max(1, r.age.years)))), pct(s.wait), pct(s.noOpt), f2(s.dec), f1(s.cashME), s.debt]);
  }
  tbl(['Strategi', 'n', 'Div 1 (t)', 'Titler', 'D1-andel post', 'Styrke t500', 'Transferandel', 'Tabt/klubår', 'Præmiesalg/klubår', 'Venteandel', 'Intet køb muligt', 'Beslutn./t', 'Kasse/ME', 'Gæld'], rows);
  const old = group(load('launch-strat'));
  const rowsO: any[] = [];
  for (const tag of ['strat TF', 'strat HK', 'strat SK', 'strat AUTO', 'strat NAIVE']) { const rs = old.get(tag); if (!rs) continue; const s = summary(rs.map(r => ({ ...r, fun: { ...r.fun, noOption: NaN }, cps: r.cps.map((c: any) => ({ ...c, roi: {} })) })), 500); rowsO.push([tag + ' (plan/05)', rs.length, f1(s.div1), pct(s.titles), pct(s.post), f1(s.S), pct(s.sales), f2(s.lost)]); }
  if (rowsO.length) tbl(['Strategi, tidl. pakke A', 'n', 'Div 1 (t)', 'Titler', 'D1-andel post', 'Styrke t500', 'Transferandel', 'Tabt/klubår'], rowsO);
}

// ---------------- Profiles, ads, sessions
const prof = load('launch2-profiles');
if (prof.length) {
  log('## P. Profiler, korte sessioner og rewarded (N, BAL, gratis)');
  const P = group(prof);
  const reg = (group(gates).get('N free') ?? []).filter(r => r.seed <= 10);
  const rows: any[] = [];
  const perDay: Record<string, number> = { regular: 60, casual: 15, short: 28, active: 180, weekend: 40.7, lapsed: 60, nonstop: 1440 };
  for (const [tag, rs] of [['prof regular', reg] as [string, any[]], ...[...P.entries()].filter(([t]) => t.startsWith('prof') && !/paid1|whale/.test(t))]) {
    if (!rs.length) continue; const s = summary(rs, Math.min(500, rs[0].hours)); const pname = tag.split(' ')[1];
    const sp = rs.map(r => r.funX.sessProg ?? {});
    const offl = med(rs.map(r => { const c = r.cps.at(-1); return (c.inc.offline ?? 0) / earnedAt(c); }));
    const rw = med(rs.map(r => { const c = r.cps.at(-1); return (c.inc.rewarded ?? 0) / earnedAt(c); }));
    rows.push([pname, rs.length, f1(s.div1), f1(s.div1 * 60 / (perDay[pname] ?? 60)), pct(s.titles), pct(offl), pct(rw), f2(rate(rs, r => r.ads.launch, r => r.hours)), pct(s.sessAct), s.maxSessDry, pct(med(sp.map((x: any) => x.share5))), f2(med(sp.map((x: any) => x.median))), pct(s.noOpt), f2(s.dec)]);
  }
  tbl(['Profil', 'n', 'Div 1 (aktive t)', 'Div 1 (dage ca.)', 'Titler', 'Offline-andel', 'Rewarded-andel', 'Interstitials/t', 'Sessioner m. handling', 'Maks. tørre i træk', 'Sessioner m. ≥ 5 % mod næste mål', 'Median fremskridt/session (andel af næste mål)', 'Intet køb muligt', 'Beslutn./t'], rows);
  log('### P2. Rewarded 0,5 ME: ser altid / ser aldrig / Remove Ads (250 t, 10 seeds)');
  const rows2: any[] = [];
  for (const profile of ['casual', 'short', 'regular']) {
    const watch = profile === 'regular' ? reg : (P.get(`prof ${profile}`) ?? []);
    for (const [lab, rs] of [['ser altid', watch], ['ser aldrig', P.get(`ads never ${profile}`) ?? []], ['Remove Ads', P.get(`ads removeAds ${profile}`) ?? []]] as [string, any[]][]) {
      if (!rs.length) continue; const at = rs.map(r => cpAt(r, 250) ?? r.cps.at(-1));
      rows2.push([profile, lab, rs.length, f1(med(rs.map(r => r.firstDiv1 ?? Infinity))), f1(med(rs.map(r => r.firstBest['10']))), pct(rate(at, c => c.titles, c => c.div1Seasons)), f1(med(at.map(c => c.Smean))), f1(med(at.map(c => c.rings))), pct(med(at.map(c => (c.inc.rewarded ?? 0) / earnedAt(c)))), f2(rate(rs, r => (cpAt(r, 250) ?? r.cps.at(-1)).adsL, r => Math.min(250, r.hours))), f2(rate(rs, r => (cpAt(r, 250) ?? r.cps.at(-1)).rewardedN, r => Math.min(250, r.hours)))]);
    }
  }
  tbl(['Profil', 'Adfærd', 'n', 'Div 1 (t)', 'Div 10 (t)', 'Titler t0–250', 'Styrke t250', 'Ringe t250', 'Rewarded-andel af optjent', 'Interstitials/t', 'Rewarded/t'], rows2);
  const rows3: any[] = [];
  for (const tag of ['prof casual paid1', 'prof casual whale', 'prof short paid1', 'prof short whale']) {
    const rs = P.get(tag); if (!rs) continue; const at = rs.map(r => cpAt(r, 250) ?? r.cps.at(-1));
    rows3.push([tag, rs.length, f1(med(rs.map(r => r.firstBest['-1']))), f1(med(rs.map(r => r.firstBest['10']))), f1(med(rs.map(r => r.firstDiv1 ?? Infinity))), pct(rate(at, c => c.titles, c => c.div1Seasons)), f1(med(at.map(c => c.Smean))), pct(med(rs.map(r => { const c = cpAt(r, 60); return c ? c.packCash / earnedAt(c) : NaN; })))]);
  }
  if (rows3.length) tbl(['Profil + betaling (250 t, 6 seeds)', 'n', 'Ligastart', 'Div 10', 'Div 1', 'Titler', 'Styrke t250', 'Købt/tjent t60'], rows3);
}

// ---------------- Stress + migration
const stress = load('launch2-stress');
if (stress.length) {
  log('## X. Stresstest og migration (N, 5/3 seeds)');
  const S = group(stress); const rows: any[] = [];
  for (const [tag, rs] of S) {
    if (tag.startsWith('stress')) rows.push([tag, rs.length, f1(med(rs.map(r => r.shockInfo?.pre.div))), f1(mx(rs.map(r => r.shockInfo?.worstDiv))), `${f1(med(rs.map(r => r.shockInfo?.recoveredDiv)))} / ${f1(mx(rs.map(r => r.shockInfo?.recoveredDiv ?? 999)))}`, rs.reduce((a, r) => a + r.debtSteps, 0), big(med(rs.map(r => r.waived)))]);
  }
  tbl(['Scenarie', 'n', 'Div før', 'Værste div efter', 'Tilbage (t) median / maks', 'Gæld', 'Fraskrevet'], rows);
  const rowsM: any[] = [];
  for (const [tag, rs] of S) if (tag.startsWith('mig')) rowsM.push([tag, rs.length, f2(med(rs.map(r => r.migInfo?.billOverME))), f2(mx(rs.map(r => r.migInfo?.after.maxWageShare))), f1(med(rs.map(r => r.migInfo?.after.S))), f1(med(rs.map(r => r.migInfo?.after.div))), rs.reduce((a, r) => a + r.debtSteps, 0), big(med(rs.map(r => r.waived)))]);
  if (rowsM.length) tbl(['Migration', 'n', 'Lønsum/ME ved migration', 'Maks. opkrævet løn/ME (3 sæs.)', 'Styrke efter 60 t', 'Division efter', 'Gæld', 'Fraskrevet'], rowsM);
}

// ---------------- Long-term stability
const long = load('launch2-long');
if (long.length) {
  log('## L. Langtidsstabilitet (N, 2.000 t ≈ 2.000 sæsoner, 6 seeds)');
  const bad = long.filter(r => JSON.stringify(r.cps).match(/null|NaN|Infinity/) && false);
  const rows: any[] = [];
  for (const r of long) {
    const c = r.cps.at(-1); const H = r.hourlyLite;
    const finite = H.every((x: number[]) => x.every(v => Number.isFinite(v)));
    rows.push([r.seed, f1(r.firstDiv1), c.div, f1(c.S), big(c.cash), f1(c.roi?.cashME), big(c.ME), c.rings, c.centre, f2(c.wageBillME), r.titles, r.div1Seasons, r.debtSteps, finite ? 'ja' : 'NEJ', big(mx(H.map((x: number[]) => x[7])))]);
  }
  tbl(['Seed', 'Div 1 (t)', 'Div t2000', 'Styrke', 'Kasse', 'Kasse/ME', 'ME', 'Ringe', 'Center', 'Lønsum/ME', 'Titler', 'D1-sæsoner', 'Gæld', 'Alle tal endelige', 'Maks. kasse'], rows);
  void bad;
}

// ---------------- Owner question A: career profiles
const car = load('launch2-career');
if (car.length) {
  log('## C. Karriereprofiler (tidlig top / normal / sen blomstring; 25/50/25 %; forskydning af tilbagegang og karrierestop; N, BAL, 500 t, 8 seeds)');
  const C = group(car); const rows: any[] = []; const rowsR: any[] = [];
  for (const [tag, rs] of C) {
    const s = summary(rs, 500); const d = dynRows(rs);
    rows.push([tag, rs.length, f1(s.div1), pct(s.titles), pct(s.rel), pct(s.post), pct(s.s200), f1(s.S), f2(s.lost), d.maxStreak, pct(d.failed), pct(d.dipAfter), f2(d.cliffs100), f1(d.releg100), s.debt]);
    const ret = rs.flatMap(r => r.career?.ret ?? []), dec = rs.flatMap(r => r.career?.declStart ?? []);
    for (const prof of [-2, -1, 0, 1, 2]) {
      const rr = ret.filter((x: number[]) => x[1] === prof), dd = dec.filter((x: number[]) => x[1] === prof);
      if (!rr.length && !dd.length) continue;
      rowsR.push([tag, prof === 0 ? 'normal' : prof < 0 ? `tidlig (${prof})` : `sen (+${prof})`, rr.length, f1(mean(rr.map((x: number[]) => x[0]))), `${qt(rr.map((x: number[]) => x[0]), 0.1)}–${qt(rr.map((x: number[]) => x[0]), 0.9)}`, pct(rr.filter((x: number[]) => x[0] < 33).length / Math.max(1, rr.length)), pct(rr.filter((x: number[]) => x[0] > 37).length / Math.max(1, rr.length)), dd.length, f1(mean(dd.map((x: number[]) => x[0]))), pct(dd.filter((x: number[]) => x[0] < 31).length / Math.max(1, dd.length))]);
    }
  }
  tbl(['Variant', 'n', 'Div 1 (t)', 'Titler', 'Nedrykn.', 'D1-andel post', 'D1-andel t200–500', 'Styrke t500', 'Tabt/klubår', 'Længste titelstime', 'Mislykket forsvar', 'Dyk ≤5 sæs. efter titel', 'Styrkeklipper/100 sæs.', 'Nedrykn./100 sæs.', 'Gæld'], rows);
  tbl(['Variant', 'Profil', 'Karrierestop (n)', 'Gns. alder', '10–90 %', 'Stop før 33 (uforudset hvis skjult)', 'Stop efter 37', 'Tilbagegang startet (n)', 'Gns. startalder', 'Start før 31 (uforudset hvis skjult)'], rowsR);
}

// ---------------- Owner question B: transition-group overflow
{
  const sets: [string, any[]][] = [];
  for (const [tag, rs] of group(load('launch2-tg'))) sets.push([tag, rs]);
  const gN = group(load('launch2-gates')).get('N free'); if (gN) sets.push(['N free BAL (porte, 1.000 t)', gN]);
  for (const [tag, rs] of group(load('launch2-strat'))) if (/TF|HK/.test(tag)) sets.push([tag, rs]);
  for (const [tag, rs] of group(load('launch2-stress'))) if (tag.startsWith('mig')) sets.push([tag + ' (migreret save)', rs]);
  if (sets.length) {
    log('## O. Overgangsgruppe-overløb (gruppen fuld, flere U19 bliver for gamle på én gang)');
    const rows: any[] = [];
    for (const [tag, rs] of sets) {
      const yrs = rs.reduce((a, r) => a + r.age.years, 0); const c = (k: string) => rs.reduce((a, r) => a + (r.career?.[k] ?? 0), 0);
      rows.push([tag, rs.length, yrs, f1(c('overflowYears') / Math.max(1, yrs) * 100), f2(c('overflowN') / Math.max(1, c('overflowYears'))), mx(rs.map(r => r.career?.maxOverflow ?? 0)), pct(c('overflowLost') / Math.max(1, c('overflowN'))), f1(c('tgFullYears') / Math.max(1, yrs) * 100), f2(c('tgExpiry') / Math.max(1, yrs)), f2(c('tgExpiryLost') / Math.max(1, yrs)), f2(c('autoLog') / Math.max(1, yrs)), f2(rate(rs, r => r.age.lost, r => r.age.years)), c('fairPaid'), rs.reduce((a, r) => a + r.age.multiBlock, 0)]);
    }
    tbl(['Gruppe', 'n', 'Klubår', 'År med overløb pr. 100', 'Gns. overløb (spillere)', 'Maks. overløb ét år', 'Overløb solgt uden værdi', 'År med fuld gruppe pr. 100', 'Udløbssalg/klubår', 'heraf uden værdi', 'Auto-salg til klubhistorik/klubår', 'Tabt u. værdi/klubår', 'Fair-salg betalt', 'Multiblok'], rows);
  }
}

writeFileSync(`${OUT}/launch2-report.txt`, lines.join('\n') + '\n');
console.log(lines.join('\n'));
