// MIG2 (plan/14, copy of final-gates.ts): gate report (G1-G7, E6, D1, ads, age) for out/mig2-<matrix>.jsonl; copy of dyn-gates.ts with spread lines.
//   tsx ... mig2-gates.ts <matrix> <tagPrefix>   (tags "<prefix> free|paid1|dolphin|whale")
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
const M = process.argv[2], P = process.argv[3];
const gates = load('mig2-' + M).map(r => ({ ...r, tag: r.tag.startsWith(P + ' ') ? 'N ' + r.tag.slice(P.length + 1) : 'x' }));
const OG = group([...load('launch-gates'), ...load('launch-gatesB')]);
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
  { const tA = rate(freeAll, c => c.titles, c => c.div1Seasons);
    log(`**Marginer:** Div 1 ${f1(45 - d1(free))} t under 45 t (og ${f1(d1(free) - 28)} t over 28) · D1-andel ${f1((0.7 - e6share) * 100)} pp under 70 % · titler ${f1((0.15 - tA) * 100)} pp under 15 % · D1-nedrykning ${f1((baseRel + 0.02 - rAll) * 100)} pp under grænsen` + (wh.length ? ` · whale-styrke ${f1((0.05 - (sw / sf - 1)) * 100)} pp under +5 %` : '') + (p1.length ? ` · G2 dolphin/whale ${f1((0.1 - (1 - d1(dol) / d1(free))) * 100)}/${f1((0.1 - (1 - d1(wh) / d1(free))) * 100)} pp · G6 ${f1((0.01 - (t300(dol) - t300(free))) * 100)}/${f1((0.03 - (t300(wh) - t300(free))) * 100)} pp · G7 ${f1((r300(wh) - r300(free) + 0.03) * 100)} pp` : '') + '.');
    log(); }
  log(`Spredning gratis (${free.length} seeds): Div 1 ${range(free.map(r => r.firstDiv1 ?? NaN))} t · titler pr. seed (t0–1000) ${pct(qt(free.map(r => r.titles / Math.max(1, r.div1Seasons)), 0))}–${pct(qt(free.map(r => r.titles / Math.max(1, r.div1Seasons)), 1))} · styrke t1000 ${range(freeAll.map(c => c.Smean))}.`);
  const sp = (xs: number[], k = 1, d = 1) => { const y = fin(xs).map(x => x * k); if (!y.length) return '–'; const m = mean(y), sd = Math.sqrt(mean(y.map(x => (x - m) ** 2))); return `${m.toFixed(d)} (sd ${sd.toFixed(d)}; p10–p90 ${qt(y, 0.1).toFixed(d)}–${qt(y, 0.9).toFixed(d)}; min–max ${mn(y).toFixed(d)}–${mx(y).toFixed(d)})`; };
  const worst = (rs: any[], f: (r: any) => number, hi = true) => { const y = rs.filter(r => Number.isFinite(f(r))).sort((a, b) => hi ? f(b) - f(a) : f(a) - f(b))[0]; return y ? `s${y.seed}` : '–'; };
  log('| Mål (gratis, per seed) | gennemsnit (sd; p10–p90; min–max) | værste seed |'); log('|---|---|---|');
  log(`| Div 1 (t) | ${sp(free.map(r => r.firstDiv1 ?? NaN))} | ${worst(free, r => r.firstDiv1 ?? NaN)} |`);
  log(`| D1-andel t200–1000 % | ${sp(free.map(r => d1share(r, '200-1000')), 100)} | ${worst(free, r => d1share(r, '200-1000'))} |`);
  log(`| titler/Div 1-sæson % | ${sp(free.map(r => r.titles / Math.max(1, r.div1Seasons)), 100)} | ${worst(free, r => r.titles / Math.max(1, r.div1Seasons))} |`);
  log(`| nedrykning Div 1 % | ${sp(free.map(r => r.relegD1 / Math.max(1, r.div1Seasons)), 100)} | ${worst(free, r => r.relegD1 / Math.max(1, r.div1Seasons))} |`);
  log(`| fraskrevet løn % af optjent | ${sp(free.map(r => r.waived / Math.max(1, r.cps.at(-1).earned)), 100)} | ${worst(free, r => r.waived / Math.max(1, r.cps.at(-1).earned))} |`);
  log(`| intet køb muligt % af skridt | ${sp(free.map(r => r.fun.noOption), 100)} | ${worst(free, r => r.fun.noOption)} |`);
  log(`| ringe t1000 | ${sp(free.map(r => r.rings), 1, 1)} | ${worst(free, r => -r.rings)} |`);
  log(`| tabt/klubår | ${sp(free.map(r => r.age.lost / Math.max(1, r.age.years)), 1, 2)} | ${worst(free, r => r.age.lost / Math.max(1, r.age.years))} |`);
  log();
  log();
  // Comparison table RC / PB / N
}
console.log(lines.join('\n'));