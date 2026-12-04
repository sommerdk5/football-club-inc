// Launch package simulator – report: reads out/launch-*.jsonl and writes out/launch-report.txt.
//   tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json CLAUDE_REVIEW/next-gen/simulations/launch-report.ts
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const OUT = 'CLAUDE_REVIEW/next-gen/simulations/out';
const load = (m: string): any[] => {
  const f = `${OUT}/launch-${m}.jsonl`;
  // Committed outputs are gzipped; new runs append to a plain .jsonl next to it – read both.
  const txt = (existsSync(f + '.gz') ? gunzipSync(readFileSync(f + '.gz')).toString('utf8') + '\n' : '') + (existsSync(f) ? readFileSync(f, 'utf8') : '');
  return txt.split('\n').filter(Boolean).map(l => JSON.parse(l));
};
const lines: string[] = []; const log = (s = '') => { lines.push(s); };
const med = (xs: (number | null | undefined)[]) => { const y = xs.filter((x): x is number => typeof x === 'number' && Number.isFinite(x)).sort((a, b) => a - b); if (!y.length) return NaN; const m = Math.floor(y.length / 2); return y.length % 2 ? y[m] : (y[m - 1] + y[m]) / 2; };
const qt = (xs: (number | null | undefined)[], p: number) => { const y = xs.filter((x): x is number => typeof x === 'number' && Number.isFinite(x)).sort((a, b) => a - b); if (!y.length) return NaN; return y[Math.min(y.length - 1, Math.round(p * (y.length - 1)))]; };
const mn = (xs: number[]) => Math.min(...xs), mx = (xs: number[]) => Math.max(...xs);
const f1 = (x: number) => Number.isFinite(x) ? x.toFixed(1) : '–';
const f2 = (x: number) => Number.isFinite(x) ? x.toFixed(2) : '–';
const pct = (x: number) => Number.isFinite(x) ? (x * 100).toFixed(1) + ' %' : '–';
const big = (n: number) => { const a = Math.abs(n); return !Number.isFinite(n) ? '–' : a >= 1e9 ? (n / 1e9).toFixed(2) + ' mia' : a >= 1e6 ? (n / 1e6).toFixed(1) + ' mio' : a >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : n.toFixed(0); };
const group = (rs: any[]) => { const m = new Map<string, any[]>(); for (const r of rs) { const k = r.tag; if (!m.has(k)) m.set(k, []); m.get(k)!.push(r); } return m; };
const cpAt = (r: any, h: number) => r.cps.find((c: any) => c.h === h) ?? null;
const rate = (rs: any[], num: (r: any) => number, den: (r: any) => number) => { const n = rs.reduce((a, r) => a + num(r), 0), d = rs.reduce((a, r) => a + den(r), 0); return d ? n / d : NaN; };
const range = (xs: number[]) => { const y = xs.filter(Number.isFinite); return y.length ? `${f1(mn(y))}–${f1(mx(y))}` : '–'; };
const d1share = (r: any, k: string) => r.winD1[k][0] ? r.winD1[k][1] / r.winD1[k][0] : NaN;
const tbl = (head: string[], rows: (string | number)[][]) => { log('| ' + head.join(' | ') + ' |'); log('|' + head.map(() => '---').join('|') + '|'); for (const r of rows) log('| ' + r.join(' | ') + ' |'); log(); };

// Shared summary row for a group of runs.
function summary(rs: any[], h: number) {
  const at = rs.map(r => cpAt(r, h) ?? r.cps.at(-1));
  const titles = rate(at, c => c.titles, c => c.div1Seasons);
  const rel = rate(at, c => c.relegD1, c => c.div1Seasons);
  return {
    n: rs.length, div1: med(rs.map(r => r.firstDiv1 ?? Infinity)), div1Range: range(rs.map(r => r.firstDiv1 ?? NaN)), never: rs.filter(r => r.firstDiv1 === null).length,
    titles, rel, post: med(rs.map(r => d1share(r, 'post'))), s200: med(rs.map(r => d1share(r, h >= 1000 ? '200-1000' : '200-500'))),
    S: med(at.map(c => c.Smean)), rings: med(at.map(c => c.rings)), ring12: med(rs.map(r => r.funX && r.rings >= 12 ? NaN : NaN)),
    wait: med(rs.map(r => r.fun.waitShare)), capped: med(rs.map(r => r.fun.waitCapped)), save: med(rs.map(r => r.fun.waitSave)), maxWait: med(rs.map(r => r.fun.maxWaitMin)),
    sessAct: med(rs.map(r => r.funX.sessWithAct / Math.max(1, r.funX.sessions - 1))), maxSessDry: mx(rs.map(r => r.funX.maxSessDry)),
    cash: med(at.map(c => c.cash + c.jar)), earnedPerH: med(at.map(c => c.earnedPerH)), debt: rs.reduce((a, r) => a + r.debtSteps, 0), lost: med(rs.map(r => r.age.lost / Math.max(1, r.age.years))),
    cupT: rate(rs, r => r.cup.titles, r => r.cup.seasons), decPerH: med(rs.map(r => r.fun.decisions / r.hours)), titlesFirst: med(rs.map(r => (r.events ?? []).find((e: any) => e.t === 'title')?.h ?? NaN)),
  };
}

// ======================================================================================================
log('# Lanceringspakken – samlet økonomisimulering (launch-report.ts)');
log(`Genereret ${new Date().toISOString().slice(0, 10)}. Alle tal er medianer over seeds, medmindre andet står. "Div1-andel post" = andel af timer i Div 1 efter første Div 1. Titler/nedrykning = puljet pr. Div 1-sæson.`);
log();

// ---------------- Sweep
const sweep = [...load('sweep'), ...load('sweep2')];
if (sweep.length) {
  log('## S. Kalibrering: ringe (effekt × prisvækst), lønbudget og byggefond (BAL, gratis, regular, 500 t, 5 seeds)');
  const rows: any[] = [];
  for (const [tag, rs] of group(sweep)) {
    const s = summary(rs, 500);
    const r12 = med(rs.map(r => { const c = r.cps.find((c: any) => c.rings >= 12); return c ? c.h : NaN; }));
    rows.push([tag, s.n, f1(s.div1) + ` (${s.div1Range})`, pct(s.titles), pct(s.rel), pct(s.post), pct(s.s200), f1(s.S), f1(s.rings), pct(s.wait), pct(s.capped), f1(s.maxWait), pct(s.sessAct), big(s.cash), s.debt]);
  }
  tbl(['Variant', 'n', 'Div 1 (t)', 'Titler/D1-sæson', 'Nedrykn./D1-sæson', 'D1-andel post', 'D1-andel t200–500', 'Styrke t500', 'Ringe t500', 'Venteandel', 'heraf lønloft', 'Længste venten (min)', 'Sessioner m. handling', 'Kasse t500', 'Gældstrin'], rows);
}

// ---------------- Gates
const gates = [...load('gates'), ...load('gatesB')];
// MAIN = the configuration whose free 1.000 t runs feed the economy, cup and fun sections (env MAIN, default L).
const MAIN = process.env.MAIN ?? 'L';
if (gates.length) {
  const G = group(gates);
  log('## G. Frigivelsesporte G1–G7, E6, D1 (20 seeds; free 1.000 t, betalende 300 t, RC+V2 500 t; regular-profil, Balanceret)');
  const base = G.get('gate RCV2 free') ?? [];
  const baseRel = rate(base.map(r => cpAt(r, 300) ?? r.cps.at(-1)), c => c.relegD1, c => c.div1Seasons);
  const baseTitles = rate(base.map(r => cpAt(r, 500) ?? r.cps.at(-1)), c => c.titles, c => c.div1Seasons);
  log(`Reference RC + V2 (gratis, 500 t, ${base.length} seeds): Div 1 ${f1(med(base.map(r => r.firstDiv1 ?? Infinity)))} t, titler ${pct(baseTitles)}, nedrykning ${pct(baseRel)} (t0–300), D1-andel post ${pct(med(base.map(r => d1share(r, 'post'))))}.`);
  log();
  const LABEL: Record<string, string> = { L: 'A: ringe til, +10 %, pris ×2,2, maks. 12', LB10: 'B: ringe til, +10 %, pris ×2,5, maks. 10', LB9: 'B9: ringe til, +10 %, pris ×2,5, maks. 9', Lnr: 'ringe FRA' };
  for (const cfg of ['L', 'LB10', 'LB9', 'Lnr']) {
    const free = G.get(`gate ${cfg} free`) ?? [], p1 = G.get(`gate ${cfg} paid1`) ?? [], dol = G.get(`gate ${cfg} dolphin`) ?? [], wh = G.get(`gate ${cfg} whale`) ?? [];
    if (!free.length) continue;
    if (!p1.length) {
      const at = free.map(r => cpAt(r, 1000) ?? r.cps.at(-1));
      log(`### Konfiguration ${LABEL[cfg]} – kun gratis (${free.length} seeds, 1.000 t)`);
      log(`Div 1 ${f1(med(free.map(r => r.firstDiv1 ?? Infinity)))} t · titler ${pct(rate(at, c => c.titles, c => c.div1Seasons))} (t0–1000) · nedrykning ${pct(rate(free.map(r => cpAt(r, 300) ?? r.cps.at(-1)), c => c.relegD1, c => c.div1Seasons))} (t0–300) · D1-andel post ${pct(med(free.map(r => d1share(r, 'post'))))} · t200–1000 ${pct(med(free.map(r => d1share(r, '200-1000'))))} · styrke t1000 ${f1(med(at.map(c => c.Smean)))} · ringe t1000 ${f1(med(at.map(c => c.rings)))} · gæld ${free.reduce((a, r) => a + r.debtSteps, 0)} · venteandel ${pct(med(free.map(r => r.fun.waitShare)))}.`);
      log();
      continue;
    }
    log(`### Konfiguration ${LABEL[cfg]} – ${free.length}/${p1.length}/${dol.length}/${wh.length} seeds (free/179 kr./dolphin/whale)`);
    const lg = (rs: any[]) => med(rs.map(r => r.firstBest['-1'])), d10 = (rs: any[]) => med(rs.map(r => r.firstBest['10'])), d1 = (rs: any[]) => med(rs.map(r => r.firstDiv1 ?? Infinity));
    const t300 = (rs: any[]) => rate(rs.map(r => cpAt(r, 300) ?? r.cps.at(-1)), c => c.titles, c => c.div1Seasons);
    const r300 = (rs: any[]) => rate(rs.map(r => cpAt(r, 300) ?? r.cps.at(-1)), c => c.relegD1, c => c.div1Seasons);
    const s300 = (rs: any[]) => med(rs.map(r => (cpAt(r, 300) ?? r.cps.at(-1)).Smean));
    const g3 = (rs: any[]) => med(rs.map(r => { const c = cpAt(r, 60); return c ? c.packCash / Math.max(1, c.earned) : NaN; }));
    const perSeed = (rs: any[], f: (r: any) => number) => rs.map(f);
    const titleSeed = (rs: any[]) => perSeed(rs, r => { const c = cpAt(r, 300) ?? r.cps.at(-1); return c.div1Seasons ? c.titles / c.div1Seasons : NaN; });
    const freeAll = free.map(r => cpAt(r, 1000) ?? r.cps.at(-1));
    const rows: any[] = [];
    const ok = (b: boolean) => b ? '✅' : '❌';
    const g1a = 1 - lg(p1) / lg(free), g1b = 1 - d10(p1) / d10(free);
    rows.push(['G1', 'Engangskøb 179 kr. fremrykker ligastart ≤ 50 % / Div 10 ≤ 20 %', `ligastart ${f1(lg(free))} → ${f1(lg(p1))} t (${pct(g1a)}); Div 10 ${f1(d10(free))} → ${f1(d10(p1))} t (${pct(g1b)})`, ok(g1a <= 0.5 && g1b <= 0.2)]);
    const g2d = 1 - d1(dol) / d1(free), g2w = 1 - d1(wh) / d1(free);
    rows.push(['G2', 'Div 1-median betalende ≤ 10 % før gratis', `gratis ${f1(d1(free))} t; dolphin ${f1(d1(dol))} t (${pct(g2d)} før); whale ${f1(d1(wh))} t (${pct(g2w)} før)`, ok(g2d <= 0.1 && g2w <= 0.1)]);
    rows.push(['G3', 'Købt/tjent cash t60 ≤ 1 % (dolphin) / ≤ 10 % (whale)', `dolphin ${pct(g3(dol))}; whale ${pct(g3(wh))}; 179 kr. ${pct(g3(p1))}`, ok(g3(dol) <= 0.01 && g3(wh) <= 0.1)]);
    const fr = free.map(r => r.firstDiv1 ?? Infinity).filter(Number.isFinite), pr = [...dol, ...wh].map(r => r.firstDiv1 ?? Infinity).filter(Number.isFinite);
    rows.push(['G4', 'Gratis seed-spænd til Div 1 overlapper betalende', `gratis ${f1(mn(fr))}–${f1(mx(fr))} t; betalende ${f1(mn(pr))}–${f1(mx(pr))} t`, ok(mn(fr) <= mx(pr) && mn(pr) <= mx(fr))]);
    const debtFree = free.reduce((a, r) => a + r.debtSteps, 0);
    rows.push(['G5', 'Ingen gældsfælde (gratis aldrig i gæld, ingen softlock)', `${debtFree} gældstrin i ${free.length} gratis-kørsler; min. kasse ${big(mn(free.map(r => r.minCash)))}; se også stresstest`, ok(debtFree === 0)]);
    const tf = t300(free), td = t300(dol), tw = t300(wh);
    const ts = titleSeed(free).filter(Number.isFinite), tws = titleSeed(wh).filter(Number.isFinite);
    rows.push(['G6', 'Titel-gap ≤ +1 pp (dolphin) / ≤ +3 pp (whale), overlappende spænd (t0–300)', `gratis ${pct(tf)}; dolphin ${pct(td)} (${((td - tf) * 100).toFixed(1)} pp); whale ${pct(tw)} (${((tw - tf) * 100).toFixed(1)} pp); spænd gratis ${pct(mn(ts))}–${pct(mx(ts))}, whale ${pct(mn(tws))}–${pct(mx(tws))}`, ok(td - tf <= 0.01 && tw - tf <= 0.03)]);
    const rf = r300(free), rw = r300(wh);
    rows.push(['G7', 'Whale-nedrykning ≥ gratis − 3 pp (t0–300)', `gratis ${pct(rf)}; whale ${pct(rw)}`, ok(rw >= rf - 0.03)]);
    const e6share = med(free.map(r => d1share(r, '200-1000'))), sw = s300(wh), sf = s300(free);
    rows.push(['E6', 'Div 1-median 28–45 t · D1-andel t200–1000 ≤ 70 % · whale-styrke ≤ +5 % · 0 gældstrin', `Div 1 ${f1(d1(free))} t; andel ${pct(e6share)}; styrke whale ${f1(sw)} mod ${f1(sf)} (${pct(sw / sf - 1)}); gæld ${debtFree}`, ok(d1(free) >= 28 && d1(free) <= 45 && e6share <= 0.7 && sw / sf - 1 <= 0.05 && debtFree === 0)]);
    const tAll = rate(freeAll, c => c.titles, c => c.div1Seasons), rAll = rate(freeAll.map((c, i) => cpAt(free[i], 300) ?? c), c => c.relegD1, c => c.div1Seasons), post = med(free.map(r => d1share(r, 'post')));
    rows.push(['D1', 'Gratis titel 8–15 % · D1-andel post ≥ 55 % · nedrykning ≤ RC+V2 + 2 pp', `titler ${pct(tAll)} (t0–1000); andel post ${pct(post)}; nedrykning ${pct(rAll)} mod ${pct(baseRel)}`, ok(tAll >= 0.08 && tAll <= 0.15 && post >= 0.55 && rAll <= baseRel + 0.02)]);
    const adsL = rate(free, r => r.ads.launch, r => r.hours), adsRC = rate(free, r => r.ads.rc, r => r.hours);
    rows.push(['Annoncer', 'Interstitials pr. aktiv time ≤ RC 1.2.0 (inkl. pokal/playoff)', `lancering ${f2(adsL)}/t mod RC-regel ${f2(adsRC)}/t`, ok(adsL <= adsRC)]);
    const lostY = rate(free, r => r.age.lost, r => r.age.years), mb = free.reduce((a, r) => a + r.age.multiBlock, 0);
    rows.push(['Alder', 'Tabt uden værdi ≤ 0,5/klubår · 0 klubår med ≥ 2 blokerede afd.', `${f2(lostY)}/klubår; multiblok ${mb}`, ok(lostY <= 0.5 && mb === 0)]);
    tbl(['Gate', 'Krav', 'Målt', 'Status'], rows);
    // per-seed spread
    log(`Spredning (gratis, ${free.length} seeds): Div 1 ${range(free.map(r => r.firstDiv1 ?? NaN))} t · titler pr. seed ${pct(qt(titleSeed(free), 0))}–${pct(qt(titleSeed(free), 1))} (t0–300) · styrke t1000 ${range(freeAll.map(c => c.Smean))}.`);
    log();
  }
  // R7 and Empire 400
  log('### R7 og Empire 340 → 400 (whale, 300 t)');
  const rows: any[] = [];
  for (const tag of ['gate L free', 'gate L whale', 'gate LB10 free', 'gate LB10 whale', 'gate L whale E400', 'gate L paid1', 'gate L paid1 E400', 'gate Lr7off free', 'gate Lr7off whale']) {
    const rs = G.get(tag); if (!rs) continue;
    const at = rs.map(r => cpAt(r, 300) ?? r.cps.at(-1));
    rows.push([tag, rs.length, f1(med(rs.map(r => r.firstBest['-1']))), f1(med(rs.map(r => r.firstBest['10']))), f1(med(rs.map(r => r.firstDiv1 ?? Infinity))), f1(med(at.map(c => c.Smean))), f1(med(at.map(c => c.rings))), pct(rate(at, c => c.titles, c => c.div1Seasons)), pct(med(rs.map(r => { const c = cpAt(r, 60); return c ? c.packCash / Math.max(1, c.earned) : NaN; }))), f1(med(at.map(c => c.dkk)))]);
  }
  tbl(['Gruppe', 'n', 'Ligastart (t)', 'Div 10 (t)', 'Div 1 (t)', 'Styrke t300', 'Ringe t300', 'Titler t0–300', 'Købt/tjent t60', 'DKK brugt'], rows);
}

// ---------------- Economics (free L 1000h)
if (gates.length) {
  const free = group(gates).get(`gate ${MAIN} free`) ?? [];
  if (free.length) {
    log(`## Ø. Økonomi – gratis, Balanceret, regular, konfiguration ${MAIN} (20 seeds)`);
    log('### Ø1. Indtægter og udgifter efter kategori (kumuleret, median-andel af optjent indtægt)');
    const cats = ['matchNet', 'e4', 'cupPrize', 'cupGate', 'offline', 'passive', 'prize', 'rewarded', 'sales'];
    const ecats = ['wagesE1', 'rings', 'upkeep', 'centre', 'cupCost', 'training', 'stands', 'services', 'vip', 'marketing', 'capacity', 'coaches', 'stock', 'passiveExp'];
    const rows: any[] = [];
    for (const h of [25, 100, 250, 1000]) {
      const at = free.map(r => cpAt(r, h)).filter(Boolean);
      const tot = (c: any) => cats.reduce((a, k) => a + (k === 'sales' ? 0 : (c.inc[k] ?? 0)), 0);
      rows.push([`t${h}`, big(med(at.map(tot))), ...cats.map(k => pct(med(at.map(c => (c.inc[k] ?? 0) / Math.max(1, tot(c)))))), ...ecats.map(k => pct(med(at.map(c => (c.exp[k] ?? 0) / Math.max(1, tot(c))))))]);
    }
    tbl(['t', 'Optjent i alt', ...cats.map(k => '+' + k), ...ecats.map(k => '−' + k)], rows);
    log('### Ø2. Kassekurve, indtægt pr. time, kapacitet, styrke, lønsum/ME (median)');
    const rows2: any[] = [];
    for (const h of [5, 10, 25, 50, 100, 250, 500, 1000]) {
      const at = free.map(r => cpAt(r, h)).filter(Boolean); if (!at.length) continue;
      rows2.push([`t${h}`, f1(med(at.map(c => c.div))), big(med(at.map(c => c.cash + c.jar))), big(qt(at.map(c => c.cash + c.jar), 0)), big(med(at.map(c => c.earnedPerH))), big(med(at.map(c => c.ME))), f1(med(at.map(c => c.cap))), f1(med(at.map(c => c.rings))), f1(med(at.map(c => c.centre))), f1(med(at.map(c => c.Smean))), f2(med(at.map(c => c.wageBillME))), pct(med(at.map(c => c.blockedShare)))]);
    }
    tbl(['t', 'Division', 'Kasse+fond', 'Min. kasse (seed)', 'Optjent/t', 'ME', 'Kapacitet', 'Ringe', 'Center', 'Styrke', 'Lønsum/ME', 'Træning blokeret'], rows2);
    log(`Gæld: ${free.reduce((a, r) => a + r.debtSteps, 0)} trin i alt; fraskrevne kampdagsomkostninger (sikkerhedsregel a): median ${big(med(free.map(r => r.waived)))}.`);
    log();
    log('### Ø3. Tid pr. division (bedste division nået, aktive timer, median og 10–90 %)');
    const rows3: any[] = [];
    for (const d of [20, 18, 16, 15, 13, 11, 10, 8, 6, 5, 4, 3, 2, 1]) rows3.push([`Div ${d}`, f1(med(free.map(r => r.firstBest[String(d)]))), `${f1(qt(free.map(r => r.firstBest[String(d)]), 0.1))}–${f1(qt(free.map(r => r.firstBest[String(d)]), 0.9))}`]);
    tbl(['Division', 'Median (t)', '10–90 %'], rows3);
    log(`Div 1-andel efter første Div 1: ${pct(med(free.map(r => d1share(r, 'post'))))}; titler (t0–1000): ${pct(rate(free.map(r => r.cps.at(-1)), c => c.titles, c => c.div1Seasons))} pr. Div 1-sæson; median titler pr. seed: ${f1(med(free.map(r => r.titles)))}; spillere tabt uden værdi: ${f1(med(free.map(r => r.age.lost)))} (${f2(rate(free, r => r.age.lost, r => r.age.years))}/klubår), heraf 4–5 stj. ${f1(med(free.map(r => r.age.lostValuable)))}; transferandel af optjent t1000: ${pct(med(free.map(r => { const c = r.cps.at(-1); return c.inc.sales / Math.max(1, c.earned); })))}.`);
    log();
  }
}

// ---------------- Cup (from gates free L + extra)
const extra = load('extra');
if (gates.length) {
  const free = group(gates).get(`gate ${MAIN} free`) ?? [];
  if (free.length) {
    log(`## P. Seniorpokalen (båndet lodtrækning) – fra ${MAIN} gratis 1.000 t, 20 seeds`);
    const bandName = ['Div 20–16', 'Div 15–11', 'Div 10–6', 'Div 5–2', 'Div 1'];
    const rows: any[] = [];
    for (let b = 0; b < 5; b++) {
      const agg = free.reduce((a, r) => { const x = r.cup.byBand[b]; a.s += x.seasons; a.t += x.ties; a.w += x.wins; a.f += x.finals; a.ti += x.titles; a.k += x.kills; return a; }, { s: 0, t: 0, w: 0, f: 0, ti: 0, k: 0 });
      rows.push([bandName[b], agg.s, pct(agg.w / Math.max(1, agg.t)), pct(agg.f / Math.max(1, agg.s)), pct(agg.ti / Math.max(1, agg.s)), f2(agg.k / Math.max(1, agg.s))]);
    }
    tbl(['Spillerens bånd', 'Pokalsæsoner', 'Sejr pr. kamp', 'Finale pr. sæson', 'Titel pr. sæson', 'Sensationer (sejr over højere bånd) pr. sæson'], rows);
    const gap: Record<string, [number, number]> = {}; for (const r of free) for (const [k, v] of Object.entries(r.cup.gap) as any) { gap[k] = gap[k] ?? [0, 0]; gap[k][0] += v[0]; gap[k][1] += v[1]; }
    tbl(['Divisionsforskel', 'Kampe (alle, inkl. AI)', 'Underdog vinder'], ['1-3', '4-7', '8-11', '12+'].map(k => [k, gap[k]?.[0] ?? 0, pct((gap[k]?.[1] ?? 0) / Math.max(1, gap[k]?.[0] ?? 0))]));
    const wb = [0, 0, 0, 0, 0]; for (const r of free) r.cup.winnerBand.forEach((x: number, i: number) => wb[i] += x);
    const wt = wb.reduce((a, b) => a + b, 0);
    log(`Vinderens bånd (Div 1–4 / 5–8 / 9–12 / 13–16 / 17–20): ${wb.map(x => pct(x / wt)).join(' / ')}. Pokalindtægt (præmie + gate + bonus − kampdagsomkostning) af optjent t1000: ${pct(med(free.map(r => { const c = r.cps.at(-1); return ((c.inc.cupPrize ?? 0) + (c.inc.cupGate ?? 0) + (c.inc.cupGiant ?? 0) - (c.exp.cupCost ?? 0)) / Math.max(1, c.earned); })))}; t0–100: ${pct(med(free.map(r => { const c = cpAt(r, 100); return ((c.inc.cupPrize ?? 0) + (c.inc.cupGate ?? 0) - (c.exp.cupCost ?? 0)) / Math.max(1, c.earned); })))}.`);
    log();
    const E = group(extra);
    const rowsE: any[] = [];
    for (const tag of ['cup giant0.5', 'cup gamma0.5', 'cup gamma0.25', 'nocup', 'noe1']) {
      const rs = E.get(tag); if (!rs) continue; const s = summary(rs, 500);
      rowsE.push([tag, rs.length, f1(s.div1), pct(s.titles), pct(s.post), f1(s.S), pct(s.cupT), f2(med(rs.map(r => r.cup.bandKills / Math.max(1, r.cup.seasons)))), pct(med(rs.map(r => { const c = r.cps.at(-1); return ((c.inc.cupPrize ?? 0) + (c.inc.cupGate ?? 0) + (c.inc.cupGiant ?? 0) - (c.exp.cupCost ?? 0)) / Math.max(1, c.earned); })))]);
    }
    if (rowsE.length) tbl(['Variant (6 seeds, 500 t)', 'n', 'Div 1 (t)', 'Titler', 'D1-andel post', 'Styrke', 'Pokaltitel/sæson', 'Sensationer/sæson', 'Pokalandel af optjent'], rowsE);
  }
}

// ---------------- Strategies & buying
const strat = load('strat');
if (strat.length || gates.length) {
  log('## T. Strategier (L*, gratis, regular, 500 t, 10 seeds; BAL fra porte-kørslerne, første 10 seeds)');
  const S = group(strat);
  const balRuns = (group(gates).get('gate L free') ?? []).filter(r => r.seed <= 10);
  const rows: any[] = [];
  const add = (name: string, rs: any[]) => {
    if (!rs?.length) return; const s = summary(rs, 500);
    const at = rs.map(r => cpAt(r, 500) ?? r.cps.at(-1));
    rows.push([name, rs.length, f1(s.div1) + ` (${s.div1Range})`, s.never, pct(s.titles), pct(s.post), f1(s.S), pct(med(at.map(c => c.inc.sales / Math.max(1, c.earned)))), f2(rate(rs, r => r.age.lost, r => r.age.years)), f1(med(rs.map(r => r.age.sold + r.age.soldPot))), f1(med(rs.map(r => r.age.bought))), pct(s.cupT), pct(s.wait), f2(s.decPerH), s.debt, big(med(at.map(c => c.cash + c.jar)))]);
  };
  add('Balanceret (BAL)', balRuns);
  for (const st of ['AUTO', 'TF', 'SK', 'HK', 'NAIVE']) add({ AUTO: 'Auto (ingen salg)', TF: 'Talentfabrik', SK: 'Storklub', HK: 'Handelsklub', NAIVE: 'Naiv/fejlbehæftet' }[st]!, S.get(`strat ${st}`)!);
  for (const st of ['BAL', 'TF', 'SK', 'HK']) add(`+ begrænset køb: ${st}`, S.get(`buy ${st}`)!);
  tbl(['Strategi', 'n', 'Div 1 (t)', 'Aldrig Div 1', 'Titler/D1-sæson', 'D1-andel post', 'Styrke t500', 'Transferandel', 'Tabt/klubår', 'Solgt', 'Købt', 'Pokaltitel/sæson', 'Venteandel', 'Beslutn./t', 'Gæld', 'Kasse t500'], rows);
  const bw = S.get('buy BAL whale');
  if (bw) log(`Begrænset køb, whale (300 t, ${bw.length} seeds): køb i alt ${f1(med(bw.map(r => r.age.bought)))} pr. kørsel; styrke t300 ${f1(med(bw.map(r => (cpAt(r, 300) ?? r.cps.at(-1)).Smean)))}; titler ${pct(rate(bw.map(r => cpAt(r, 300) ?? r.cps.at(-1)), c => c.titles, c => c.div1Seasons))}.`);
  log();
}

// ---------------- Profiles
const prof = load('profiles');
if (prof.length) {
  log('## B. Spillerprofiler (L*, BAL, 500 aktive timer, 10 seeds; regular fra porte-kørslerne)');
  const P = group(prof);
  const daysPerH: Record<string, number> = { casual: 4, regular: 1, active: 1 / 3, weekend: 7 * 60 / 290, lapsed: 1, nonstop: 1 / 24 };
  const rows: any[] = [];
  const reg = (group(gates).get('gate L free') ?? []).filter(r => r.seed <= 10);
  const add = (name: string, key: string, rs: any[]) => {
    if (!rs?.length) return; const s = summary(rs, 500);
    const at = rs.map(r => cpAt(r, 250) ?? r.cps.at(-1));
    const days = (h: number) => key === 'lapsed' ? (h <= 14 ? h : h + 30) : h * daysPerH[key];
    rows.push([name, rs.length, f1(s.div1), f1(days(s.div1)), pct(s.titles), pct(s.post), pct(med(at.map(c => c.inc.offline / Math.max(1, c.earned)))), pct(med(at.map(c => c.rewardedCash / Math.max(1, c.earned)))), f2(rate(rs, r => r.ads.launch, r => r.hours)), f2(rate(rs, r => r.ads.rc, r => r.hours)), pct(s.wait), f1(s.maxWait), pct(s.sessAct), s.maxSessDry, f2(s.decPerH)]);
  };
  add('Regular (3×20 min/dag)', 'regular', reg);
  for (const k of ['casual', 'active', 'weekend', 'lapsed', 'nonstop']) add({ casual: 'Casual (3×5 min/dag)', active: 'Meget aktiv (2×90 min/dag)', weekend: 'Weekend (10 min hverdag, 2×60 min weekend)', lapsed: 'Pause og comeback (30 dages pause efter dag 14)', nonstop: 'Nonstop (ingen offline, som tidligere sims)' }[k]!, k, P.get(`prof ${k}`)!);
  tbl(['Profil', 'n', 'Div 1 (aktive t)', 'Div 1 (kalenderdage)', 'Titler', 'D1-andel post', 'Offline-andel af optjent t250', 'Rewarded-andel t250', 'Interstitials/t (lancering)', 'RC-regel/t', 'Venteandel', 'Længste venten (min)', 'Sessioner m. handling', 'Max tørre sessioner i træk', 'Beslutn./t'], rows);
  const rowsP: any[] = [];
  for (const k of ['casual', 'active']) for (const pay of ['dolphin', 'whale']) { const rs = P.get(`prof ${k} ${pay}`); if (!rs) continue; const at = rs.map(r => cpAt(r, 250) ?? r.cps.at(-1)); rowsP.push([`${k} ${pay}`, rs.length, f1(med(rs.map(r => r.firstDiv1 ?? Infinity))), f1(med(at.map(c => c.Smean))), pct(rate(at, c => c.titles, c => c.div1Seasons)), pct(med(at.map(c => c.packCash / Math.max(1, c.earned)))), f1(med(at.map(c => c.dkk)))]); }
  if (rowsP.length) tbl(['Profil + betaling (250 t, 6 seeds)', 'n', 'Div 1 (t)', 'Styrke t250', 'Titler', 'Købt/tjent', 'DKK'], rowsP);
}

// ---------------- Fun metrics per band
if (gates.length) {
  const free = group(gates).get(`gate ${MAIN} free`) ?? [];
  const nr = group(gates).get('gate Lnr free') ?? [];
  for (const [name, rs] of [[`${MAIN} ringe til`, free], ['L* ringe fra', nr]] as [string, any[]][]) {
    if (!rs.length) continue;
    log(`## F. Sjov/kvalitet pr. divisionsbånd – ${name} (gratis, regular, 1.000 t, ${rs.length} seeds)`);
    const bandName = ['Div 20–16', 'Div 15–11', 'Div 10–6', 'Div 5–2', 'Div 1'];
    const rows: any[] = [];
    for (let b = 0; b < 5; b++) {
      const hours = rs.map(r => r.funX.bands[b].hours);
      rows.push([bandName[b], f1(med(hours)), f2(med(rs.map(r => r.funX.bands[b].ms / Math.max(1, r.funX.bands[b].hours)))), f1(med(rs.map(r => r.funX.bands[b].maxGap))), pct(med(rs.map(r => r.fun.waitByBand[b] / Math.max(1, r.fun.stepsByBand[b])))), f2(med(rs.map(r => r.fun.decByBand[b] / Math.max(1, r.fun.stepsByBand[b] / 12)))),
        [...new Set(rs.flatMap(r => r.funX.bands[b].newTypes))].filter(t => rs.filter(r => r.funX.bands[b].newTypes.includes(t)).length >= rs.length / 2).join(', ')]);
    }
    tbl(['Bånd', 'Timer i båndet', 'Milepæle/t', 'Længste milepælshul (t)', 'Venteandel', 'Beslutninger/t (køb, ring, center, sæsonafslutning)', 'Nye begivenhedstyper (≥ halvdelen af seeds)'], rows);
    const j = rs.map(r => r.funX);
    log(`Milepælshuller hele rejsen (Div 20 → første Div 1): median ${f2(med(j.map(x => x.gapJourney.median)))} t, p90 ${f2(med(j.map(x => x.gapJourney.p90)))} t, max ${f2(med(j.map(x => x.gapJourney.max)))} t (værste seed ${f2(mx(j.map(x => x.gapJourney.max)))} t). Efter Div 1: median ${f2(med(j.map(x => x.gapPost?.median)))}, max ${f2(med(j.map(x => x.gapPost?.max)))} t (værste ${f2(mx(j.map(x => x.gapPost?.max ?? 0)))} t).`);
    log(`Variation: entropi pr. 10 t ${f2(med(j.map(x => x.entropyMean)))} bit (første 100 t ${f2(med(j.map(x => x.entropyFirst100)))}, efter 200 t ${f2(med(j.map(x => x.entropyAfter200)))}); forskellige begivenhedstyper pr. 10 t ${f1(med(j.map(x => x.distinctMean)))}.`);
    log(`Følt fremgang (indtægt/t-vækst): ${['10-25', '25-50', '50-100', '100-250', '250-500', '500-1000'].map(k => `${k} t ×${f2(med(j.map(x => x.incomeGrowth[k])))}`).join(', ')}.`);
    log(`Modgang: nedrykninger ${f1(med(rs.map(r => r.relegations)))} pr. kørsel, genopretning median ${f1(med(j.map(x => x.relegRecovery.median)))} t (max ${f1(mx(j.map(x => x.relegRecovery.max ?? 0)))} t); indtægtsdyk (> 30 %) ${f1(med(j.map(x => x.dips.n)))} pr. kørsel, genopretning median ${f1(med(j.map(x => x.dips.median)))} t (max ${f1(mx(j.map(x => x.dips.max ?? 0)))} t); pokalexit i 1/8-finalen ${f1(med(rs.map(r => r.cup.exitsR16)))} pr. kørsel.`);
    log(`Ventetid: andel ${pct(med(rs.map(r => r.fun.waitShare)))} (heraf lønloft ${pct(med(rs.map(r => r.fun.waitCapped)))}, opsparing til synligt mål ${pct(med(rs.map(r => r.fun.waitSave)))}), længste stræk ${f1(med(rs.map(r => r.fun.maxWaitMin)))} min (værste ${mx(rs.map(r => r.fun.maxWaitMin))} min); sessioner med mindst én meningsfuld handling ${pct(med(rs.map(r => r.funX.sessWithAct / Math.max(1, r.funX.sessions - 1))))}, med en begivenhed ${pct(med(rs.map(r => r.funX.sessWithEv / Math.max(1, r.funX.sessions - 1))))}; flest tørre sessioner i træk ${mx(rs.map(r => r.funX.maxSessDry))}.`);
    const rc = group(gates).get('gate RCV2 free') ?? [];
    if (rc.length) log(`Sammenligning RC 1.2.0 + V2 (uden alder/E1/ringe, 500 t, ${rc.length} seeds): venteandel ${pct(med(rc.map(r => r.fun.waitShare)))}, længste stræk ${f1(med(rc.map(r => r.fun.maxWaitMin)))} min, sessioner med handling ${pct(med(rc.map(r => r.funX.sessWithAct / Math.max(1, r.funX.sessions - 1))))}, beslutninger ${f2(med(rc.map(r => r.fun.decisions / r.hours)))}/t, entropi ${f2(med(rc.map(r => r.funX.entropyMean)))} bit.`);
    log(`Administration: påkrævede handlinger (genopfyldning, claims, sæsonafslutning) ${f2(med(rs.map(r => r.fun.required / r.hours)))}/t; beslutninger i alt ${f2(med(rs.map(r => r.fun.decisions / r.hours)))}/t; træningstrin ${f2(med(rs.map(r => r.fun.trainSteps / r.hours)))}/t.`);
    log();
  }
}

// ---------------- Stress
const stress = load('stress');
if (stress.length) {
  log('## D. Stresstest og blindgyder (L*, BAL, gratis, 10 seeds; chok ved t30 ≈ Div 5–10 og t120 ≈ Div 1)');
  const rows: any[] = [];
  for (const [tag, rs] of group(stress)) {
    const si = rs.map(r => r.shockInfo).filter(Boolean);
    rows.push([tag, rs.length, f1(med(si.map(x => x.pre.div))), f1(med(si.map(x => x.worstDiv))), `${f1(med(si.map(x => x.recoveredDiv ?? NaN)))} / max ${f1(mx(si.map(x => x.recoveredDiv ?? 0)))} (${si.filter(x => x.recoveredDiv === null).length} ikke)`, `${f1(med(si.map(x => x.recoveredIncome ?? NaN)))} (${si.filter(x => x.recoveredIncome === null).length} ikke)`, f1(med(si.map(x => x.ineligibleSteps * 5 / 60))), si.reduce((a, x) => a + x.debtAfter, 0), f1(med(si.map(x => x.maxWaitAfter * 5)))]);
  }
  tbl(['Scenarie', 'n', 'Division før', 'Værste division efter', 'Tilbage i division efter bund (t), median / max', 'Indtægt ≥ 90 % (t)', 'Uden liga (t)', 'Gældstrin', 'Længste venten efter (min)'], rows);
}

// ---------------- Migration
const mig = load('migration');
if (mig.length) {
  log('## M. Kombineret migration (RC 1.2.0-save → lancering: alder A_mig + E1-indfasning), 3 seeds, 60 t efter');
  const rows: any[] = [];
  for (const [tag, rs] of group(mig)) {
    const m = rs.map(r => r.migInfo).filter(Boolean);
    rows.push([tag, rs.length, f1(med(m.map(x => x.div))), f1(med(m.map(x => x.S))), f2(med(m.map(x => x.billOverME))), f2(med(m.map(x => x.after.maxWageShare))), f1(med(m.map(x => x.after.lost))) + ` (${f1(mx(m.map(x => x.after.lost)))})`, f1(med(m.map(x => x.after.div))), f1(med(m.map(x => x.after.S))), rs.reduce((a, r) => a + r.debtSteps, 0), big(med(rs.map(r => r.waived)))]);
  }
  tbl(['Punkt / variant', 'n', 'Division før', 'Styrke før', 'Fuld lønsum/ME ved migration', 'Max opkrævet løn/ME (3 sæsoner)', 'Tabt u. værdi (max)', 'Division efter 60 t', 'Styrke efter', 'Gældstrin', 'Fraskrevet'], rows);
}

// ---------------- Extra variants: cup format, no cup, no E1
if (extra.length) {
  const E = group(extra);
  const rows: any[] = [];
  const add = (name: string, rs: any[] | undefined) => {
    if (!rs?.length) return; const s = summary(rs, 500); const at = rs.map(r => cpAt(r, 500) ?? r.cps.at(-1));
    const gap = (k: string) => rate(rs, r => r.cup.gap?.[k]?.[1] ?? 0, r => r.cup.gap?.[k]?.[0] ?? 0);
    rows.push([name, rs.length, f1(s.div1), pct(s.titles), pct(s.rel), pct(s.post), f1(s.S), pct(s.cupT), pct(med(at.map(c => ((c.inc.cupPrize ?? 0) + (c.inc.cupGate ?? 0) + (c.inc.cupGiant ?? 0) - (c.exp.cupCost ?? 0)) / Math.max(1, c.earned)))), ['1-3', '4-7', '8-11', '12+'].map(k => pct(gap(k))).join(' / '), pct(s.wait), big(s.cash)]);
  };
  add('Reference: konfiguration A (gates, seeds 1–6)', (group(gates).get('gate L free') ?? []).filter(r => r.seed <= 6));
  for (const t of ['cup gamma0.25', 'cup gamma0.5', 'cup giant0.5', 'nocup', 'noe1']) add({ 'cup gamma0.25': 'Pokal γ 0,25 (flere sensationer)', 'cup gamma0.5': 'Pokal γ 0,5 (færre sensationer)', 'cup giant0.5': 'Pokal + sensationsbonus 0,5 ME × båndforskel', nocup: 'Uden pokal', noe1: 'Uden E1-lønbudget' }[t]!, E.get(t));
  if (rows.length) { log('## X. Varianter: pokalformat, uden pokal, uden E1 (BAL, gratis, 500 t, 6 seeds)'); tbl(['Variant', 'n', 'Div 1 (t)', 'Titler', 'Nedrykn.', 'D1-andel post', 'Styrke t500', 'Pokaltitel/sæson', 'Pokal netto/optjent', 'Underdog vinder ved forskel 1–3 / 4–7 / 8–11 / 12+', 'Venteandel', 'Kasse t500'], rows); }
}

// ---------------- Rewarded
if (extra.length) {
  const E = group(extra);
  const rows: any[] = [];
  for (const tag of ['rewarded me0.5 casual', 'rewarded me0.5 regular', 'rewarded me2 casual', 'rewarded me2 regular']) {
    const rs = E.get(tag); if (!rs) continue; const at = rs.map(r => cpAt(r, 250) ?? r.cps.at(-1));
    rows.push([tag, rs.length, f1(med(rs.map(r => r.firstDiv1 ?? Infinity))), pct(med(at.map(c => c.rewardedCash / Math.max(1, c.earned)))), f1(med(at.map(c => c.Smean))), pct(rate(at, c => c.titles, c => c.div1Seasons))]);
  }
  const P = group(prof);
  for (const [tag, rs] of [['ref10 (10 min reference-rate) casual', P.get('prof casual')], ['ref10 regular', (group(gates).get('gate L free') ?? []).filter(r => r.seed <= 6)]] as [string, any[]][]) {
    if (!rs?.length) continue; const at = rs.map(r => cpAt(r, 250) ?? r.cps.at(-1));
    rows.push([tag, rs.length, f1(med(rs.map(r => r.firstDiv1 ?? Infinity))), pct(med(at.map(c => c.rewardedCash / Math.max(1, c.earned)))), f1(med(at.map(c => c.Smean))), pct(rate(at, c => c.titles, c => c.div1Seasons))]);
  }
  if (rows.length) { log('## R. Rewarded-definition (1 pr. rullende 24 t)'); tbl(['Definition / profil', 'n', 'Div 1 (t)', 'Rewarded-andel af optjent t250', 'Styrke t250', 'Titler'], rows); }
}
writeFileSync(`${OUT}/launch-report.txt`, lines.join('\n') + '\n');
console.log(lines.join('\n'));
