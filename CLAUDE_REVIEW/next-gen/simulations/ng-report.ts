// Aggregates out/runs/*.json into out/summary.md.
// Usage (repo root): npx tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.json CLAUDE_REVIEW/next-gen/simulations/ng-report.ts
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const dir = join(here, 'out', 'runs');
const load = (d: string, s: string, p: string, seed: number, h: number) => {
  const f = join(dir, `${d}-${s}-${p}-s${seed}-h${h}.json`);
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null;
};
const L: string[] = []; const out = (s = '') => L.push(s);
const med = (xs: number[]) => { const a = xs.filter(x => Number.isFinite(x)).sort((x, y) => x - y); if (!a.length) return NaN; const m = Math.floor(a.length / 2); return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
const f = (n: number, dec = 0) => !Number.isFinite(n) ? '–' : Math.abs(n) >= 1e9 ? (n / 1e9).toFixed(2) + ' mia' : Math.abs(n) >= 1e6 ? (n / 1e6).toFixed(1) + ' mio' : Math.abs(n) >= 1e4 ? (n / 1e3).toFixed(0) + 'k' : n.toFixed(dec);
const rng = (xs: number[], dec = 1) => { const a = xs.filter(Number.isFinite); return a.length ? `${med(a).toFixed(dec)} (${Math.min(...a).toFixed(dec)}–${Math.max(...a).toFixed(dec)})` : '–'; };
const D = ['base', 'A', 'B', 'C', 'Btc'];
const names: Record<string, string> = { base: 'Baseline RC 1.2.0', A: 'A: kun nye kilder', B: 'B: byg klubben (+dræn, lønbudget, FFP)', C: 'C: B uden FFP/lønloft', Btc: 'B + træningscenter' };
const row = (r: any, h: number) => r?.rows.find((x: any) => x.hour === h);
const hourlyAvg = (r: any, a: number, b: number) => { const xs = r.hourly.filter((x: any) => x.hour > a && x.hour <= b).map((x: any) => x.income); return xs.reduce((n: number, x: number) => n + x, 0) / Math.max(1, xs.length); };
const costAvg = (r: any, a: number, b: number) => { const xs = r.hourly.filter((x: any) => x.hour > a && x.hour <= b).map((x: any) => x.costs ?? 0); return xs.reduce((n: number, x: number) => n + x, 0) / Math.max(1, xs.length); };
const div1Share = (r: any, a: number, b: number) => { const xs = r.hourly.filter((x: any) => x.hour > a && x.hour <= b); return xs.filter((x: any) => x.division === 1).length / Math.max(1, xs.length); };
const winPct = (r: any, a: number, b: number) => { const ws = r.windows.filter((w: any) => w.from >= a && w.to <= b); const m = ws.reduce((n: number, w: any) => n + w.matches, 0); return m ? ws.reduce((n: number, w: any) => n + w.wins, 0) / m : NaN; };

out('# Next-gen økonomi – samlede simuleringstabeller');
out('Genereret af `ng-report.ts` fra `out/runs/*.json`. Indtægt = brutto pr. aktiv time (kampdag + præmier + passiv netto + nye kilder), før nye omkostninger (løn, vedligehold).');
out();
out('## T1 Progression, manager, aktiv profil, seeds 0–2 (median, spænd)');
out('| Design | Liga (t) | Div 10 (t) | Div 1 (t) | Indtægt/t t5 | t25 | t100 | t500 | t1000 | Disponibel/t t100 / t1000 (brutto − nye løbende omk.) | Inflation t100/t10 | t1000/t100 | Andel Div 1 t50–200 | t200–1000 | Sejr % t100–1000 | Kapacitet t100 / t1000 | Styrke t100 / t1000 | Min. kasse |');
out('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const d of D) {
  const rs = [0, 1, 2].map(s => load(d, 'manager', 'active', s, 1000)).filter(Boolean);
  if (!rs.length) continue;
  const inc = (h: number) => med(rs.map(r => hourlyAvg(r, h - 1, h + 1 > 1000 ? 1000 : h + 1)));
  const smooth = (h: number) => med(rs.map(r => hourlyAvg(r, Math.max(0, h - 5), h + 5)));
  out(`| ${names[d]} | ${rng(rs.map(r => r.firsts.league ?? NaN))} | ${rng(rs.map(r => r.firsts.div10 ?? NaN))} | ${rng(rs.map(r => r.firsts.div1 ?? NaN))} | ${f(inc(5))} | ${f(smooth(25))} | ${f(smooth(100))} | ${f(smooth(500))} | ${f(med(rs.map(r => hourlyAvg(r, 990, 1000))))} | ${f(med(rs.map(r => hourlyAvg(r, 95, 105) - costAvg(r, 95, 105))))} / ${f(med(rs.map(r => hourlyAvg(r, 990, 1000) - costAvg(r, 990, 1000))))} | ${(smooth(100) / smooth(10)).toFixed(0)}× | ${(med(rs.map(r => hourlyAvg(r, 990, 1000))) / smooth(100)).toFixed(2)}× | ${(100 * med(rs.map(r => div1Share(r, 50, 200)))).toFixed(0)} % | ${(100 * med(rs.map(r => div1Share(r, 200, 1000)))).toFixed(0)} % | ${(100 * med(rs.map(r => winPct(r, 100, 1000)))).toFixed(0)} % | ${f(med(rs.map(r => row(r, 100).capacity)))} / ${f(med(rs.map(r => row(r, 1000).capacity)))} | ${med(rs.map(r => row(r, 100).strength)).toFixed(0)} / ${med(rs.map(r => row(r, 1000).strength)).toFixed(0)} | ${f(Math.min(...rs.map(r => r.minCash)))} |`);
}
out();
out('## T2 Nye systemers pengestrømme, manager seed 0, hele 1.000 t (andel af brutto-indtægt)');
for (const d of ['A', 'B', 'C']) {
  const r = load(d, 'manager', 'active', 0, 1000); if (!r) continue;
  const gross = r.hourly.reduce((n: number, x: any) => n + x.income, 0);
  const inc = Object.entries(r.overlay.income).map(([k, v]: any) => `${k} ${(100 * v / gross).toFixed(1)} %`).join(', ');
  const sp = Object.entries(r.overlay.spend).map(([k, v]: any) => `${k} ${(100 * v / gross).toFixed(1)} %`).join(', ');
  out(`- **${names[d]}** – brutto ${f(gross)}. Kilder: ${inc}. Dræn: ${sp}. Træning (motor): ${(100 * r.total.spend.training / gross).toFixed(1)} %. Ringe ${r.overlay.rings}, signings ${r.overlay.signings}, pokaltitler ${r.overlay.cupTrophies}, fraskrevne omk. (sikkerhedsregel) ${f(r.overlay.spend.waived ?? 0)}.`);
}
out();
out('## T3 Strategier og profiler (1.000 t; casual = 4×15 min/dag, 1 aktiv time = 1 dag)');
out('| Design | Strategi | Profil | Seeds | Div 1 (t) | Indtægt/t t100 | t1000 | Andel Div 1 t200–1000 | Offline pr. dag t25 / t100 / t500 | Min. kasse |');
out('|---|---|---|---|---|---|---|---|---|---|');
for (const d of ['base', 'A', 'B', 'C']) for (const [s, p, seeds] of [['manager', 'active', [0, 1, 2]], ['expert', 'active', [0, 1]], ['manager', 'casual', [0, 1]], ['idle', 'active', [0]], ['idle', 'casual', [0]], ['whale', 'active', [0]]] as const) {
  const rs = (seeds as readonly number[]).map(x => load(d, s, p, x, 1000)).filter(Boolean);
  if (!rs.length) continue;
  const offAt = (h: number) => med(rs.map(r => r.offlineByHour?.find((x: any) => x.hour === h)?.credited ?? NaN));
  out(`| ${d} | ${s} | ${p} | ${rs.length} | ${rng(rs.map(r => r.firsts.div1 ?? NaN))} | ${f(med(rs.map(r => hourlyAvg(r, 95, 105))))} | ${f(med(rs.map(r => hourlyAvg(r, 990, 1000))))} | ${(100 * med(rs.map(r => div1Share(r, 200, 1000)))).toFixed(0)} % | ${p === 'casual' ? `${f(offAt(25))} / ${f(offAt(100))} / ${f(offAt(500))}` : '–'} | ${f(Math.min(...rs.map(r => r.minCash)))} |`);
}
out();
out('## T4 Betalt vs. gratis (200 aktive timer, 6 seeds, Empire-pakke = 179 kr.)');
out('| Design | Strategi | Pakker (kr.) | Liga (t) | Div 10 (t) | Div 1 (t, median af dem der når) | Når Div 1 ≤200 t | Δ Div 1 vs gratis (median pr. seed) | Andel Div 1 t50–200 | Sejr % t0–50 | Sejr % t50–200 | Signings betalt med Club Cash |');
out('|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const d of ['base', 'B', 'C']) {
  const free = [0, 1, 2, 3, 4, 5].map(s => load(d, 'manager', 'active', s, 200));
  for (const s of ['manager', 'paid1', 'paid10', 'whale', 'whaleGross']) {
    const rs = [0, 1, 2, 3, 4, 5].map(x => load(d, s, 'active', x, 200));
    if (rs.some(r => !r)) continue;
    const delta = rs.map((r, i) => (r.firsts.div1 ?? 200) - (free[i]?.firsts.div1 ?? 200));
    out(`| ${d} | ${s} | ${med(rs.map(r => r.packs))} (${(med(rs.map(r => r.packs)) * 179).toLocaleString('da-DK')} kr.) | ${rng(rs.map(r => r.firsts.league ?? NaN))} | ${rng(rs.map(r => r.firsts.div10 ?? NaN))} | ${rng(rs.map(r => r.firsts.div1 ?? NaN))} | ${rs.filter(r => r.firsts.div1).length}/6 | ${med(delta).toFixed(1)} t | ${(100 * med(rs.map(r => div1Share(r, 50, 200)))).toFixed(0)} % | ${(100 * med(rs.map(r => winPct(r, 0, 50)))).toFixed(0)} % | ${(100 * med(rs.map(r => winPct(r, 50, 200)))).toFixed(0)} % | ${med(rs.map(r => r.overlay.signingsPaidFunded))} |`);
  }
}
out();
out('## T5 Bnaive (første B-udkast uden sikkerhedsregler), manager, 500 t');
for (const s of [0, 1, 2]) { const r = load('Bnaive', 'manager', 'active', s, 500); if (!r) continue;
  const lastD = r.hourly[r.hourly.length - 1].division; const minDiv1After = r.hourly.filter((x: any) => x.hour > 100).reduce((m: number, x: any) => Math.max(m, x.division), 0);
  out(`- seed ${s}: Div 1 efter ${r.firsts.div1?.toFixed(1) ?? '–'} t; laveste division efter t100: ${minDiv1After}; division ved t500: ${lastD}; min. kasse ${f(r.minCash)}; 5-min-trin med kasse < 0: ${r.negSteps}.`); }
writeFileSync(join(here, 'out', 'summary.md'), L.join('\n') + '\n');
console.log(L.join('\n'));
