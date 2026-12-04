// Plan alder – report over the age-model matrices (reads out/plan-age-*.jsonl; gunzip -k out/plan-age-runs.jsonl.gz first
// if only the archive is present). Writes out/plan-age-report.txt.
//   tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json CLAUDE_REVIEW/next-gen/simulations/plan-age-report.ts
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
const DIR = 'CLAUDE_REVIEW/next-gen/simulations/out';
const load = (f: string) => existsSync(`${DIR}/${f}`) ? readFileSync(`${DIR}/${f}`, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
const out: string[] = []; const log = (s = '') => { out.push(s); };
const med = (xs: number[]) => { const a = xs.filter(x => Number.isFinite(x)).sort((p, q) => p - q); if (!a.length) return NaN; const m = Math.floor(a.length / 2); return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
const rng = (xs: number[]) => { const a = xs.filter(Number.isFinite); return a.length ? `${Math.min(...a).toFixed(1)}–${Math.max(...a).toFixed(1)}` : '-'; };
const f1 = (n: number) => Number.isFinite(n) ? n.toFixed(1) : '-';
const pct = (n: number) => Number.isFinite(n) ? (n * 100).toFixed(1) + ' %' : '-';
const mio = (n: number) => Number.isFinite(n) ? (Math.abs(n) >= 1e6 ? (n / 1e6).toFixed(2) + 'm' : Math.abs(n) >= 1e3 ? (n / 1e3).toFixed(0) + 'k' : n.toFixed(0)) : '-';
const cp = (r: any, h: number) => r.cps.find((c: any) => c.h === h);
const NAMES: Record<string, string> = { BASE: 'Baseline RC (ingen alder)', AUTO: 'Alder, kun auto (casual-standard)', TF: 'Talentfabrikken', SK: 'Storklubben', HK: 'Handelsklubben', BAL: 'Balanceret' };

const main = load('plan-age-main.jsonl');
log('# Plan alder – rapport (plan-age-report.ts)');
log(`Kørsler: main ${main.length}, ablation ${load('plan-age-ablation.jsonl').length}, e1 ${load('plan-age-e1.jsonl').length}, centre ${load('plan-age-centre.jsonl').length}. Alle med V2-rivaler + playoff (plan 02). Median over seeds; spænd i parentes.`);

// T1: per strategy and profile over horizons.
const H = [10, 25, 50, 100, 250, 500, 1000];
for (const prof of ['free', 'casual', 'dolphin', 'whale']) {
  log(`\n## T1 ${prof}: kasse, division, styrke, titler pr. horisont`);
  log('strategi | ' + H.map(h => `${h}t kasse / div / S`).join(' | '));
  for (const s of ['BASE', 'AUTO', 'TF', 'SK', 'HK', 'BAL']) {
    const rs = main.filter(r => r.strategy === s && r.profile === prof); if (!rs.length) continue;
    log(`${NAMES[s]} | ` + H.map(h => { const cs = rs.map(r => cp(r, h)).filter(Boolean); return `${mio(med(cs.map(c => c.cash)))} / D${f1(med(cs.map(c => c.div)))} / ${f1(med(cs.map(c => c.S)))}`; }).join(' | '));
  }
}
log('\n## T2 Gratis aktiv, 1000 t: sport, økonomi, flaskehalse, beslutninger (median over seeds; pr. aktiv time hvor angivet)');
log('strategi | Div 1 nået (t) | titler/Div1-sæson | Div1-sæsoner | ned fra Div1 | S 250t / 1000t | transferandel af indtægt | gældstrin | flaskehals-år / str. (maks) | tabt u. værdi (4-5 stj.) | pensioneret | hjemmeavlede seniorer | auto-beslutn./t | krævede/t | valgfri/t | senioralder');
const T2 = (rs: any[], label: string) => {
  const c = rs.map(r => cp(r, 1000) ?? r.cps.at(-1)); const c250 = rs.map(r => cp(r, 250));
  const rate = c.map(x => x.titles / Math.max(1, x.div1Seasons));
  log(`${label} | ${f1(med(rs.map(r => r.firstDiv1 ?? NaN)))} (${rng(rs.map(r => r.firstDiv1 ?? NaN))}) | ${pct(med(rate))} (${rng(rate.map(x => x * 100))}) | ${f1(med(c.map(x => x.div1Seasons)))} | ${pct(med(c.map(x => x.relegD1 / Math.max(1, x.div1Seasons))))} | ${f1(med(c250.map(x => x?.S)))} / ${f1(med(c.map(x => x.S)))} | ${pct(med(c.map(x => x.transferShare)))} | ${f1(med(c.map(x => x.c.debtSteps)))} | ${pct(med(c.map(x => x.c.bottleneckYears / Math.max(1, x.c.years))))} / ${f1(med(c.map(x => x.c.bottleneckSize / Math.max(1, x.c.bottleneckYears))))} (${f1(med(c.map(x => x.c.maxBottleneck)))}) | ${f1(med(c.map(x => x.c.lost)))} (${f1(med(c.map(x => x.c.lostValuable)))}) | ${f1(med(c.map(x => x.c.retired)))} | ${f1(med(c.map(x => x.c.homegrownS)))} | ${f1(med(c.map(x => x.dec.auto / x.h)))} | ${f1(med(c.map(x => x.dec.req / x.h)))} | ${f1(med(c.map(x => x.dec.opt / x.h)))} | ${f1(med(c.map(x => x.seniorAgeMean)))}`);
};
for (const s of ['BASE', 'AUTO', 'TF', 'SK', 'HK', 'BAL']) { const rs = main.filter(r => r.strategy === s && r.profile === 'free'); if (rs.length) T2(rs, NAMES[s]); }
log('\n## T2b Casual (4 x 15 min/dag; 1 aktiv time = 1 dag), 1000 t');
for (const s of ['BASE', 'AUTO', 'TF', 'SK', 'HK', 'BAL']) { const rs = main.filter(r => r.strategy === s && r.profile === 'casual'); if (rs.length) T2(rs, NAMES[s]); }

log('\n## T3 Pareto (gratis aktiv): ingen strategi skal dominere på alle akser');
log('strategi | titler/Div1-sæson | kasse 1000t | transferindtægt i alt | valgfri beslutninger/t | pensionerede (legendekandidater) | hjemmeavlede');
const par: any[] = [];
for (const s of ['AUTO', 'TF', 'SK', 'HK', 'BAL']) {
  const rs = main.filter(r => r.strategy === s && r.profile === 'free'); if (!rs.length) continue;
  const c = rs.map(r => cp(r, 1000) ?? r.cps.at(-1));
  const row = { s, title: med(c.map(x => x.titles / Math.max(1, x.div1Seasons))), cash: med(c.map(x => x.cash)), tr: med(c.map(x => x.transfers)), opt: med(c.map(x => x.dec.opt / x.h)), ret: med(c.map(x => x.c.retired)), home: med(c.map(x => x.c.homegrownS)) };
  par.push(row);
  log(`${NAMES[s]} | ${pct(row.title)} | ${mio(row.cash)} | ${mio(row.tr)} | ${f1(row.opt)} | ${f1(row.ret)} | ${f1(row.home)}`);
}
for (const a of par) {
  const dom = par.filter(b => b !== a && b.title >= a.title && b.cash >= a.cash && b.opt <= a.opt && b.ret >= a.ret && (b.title > a.title || b.cash > a.cash || b.opt < a.opt || b.ret > a.ret));
  log(`- ${NAMES[a.s]}: ${dom.length ? 'domineres af ' + dom.map(d => NAMES[d.s]).join(', ') : 'ikke domineret (titler, kasse, færre beslutninger, legender)'}`);
}

log('\n## T4 Betaling: forspring, ikke garanti (gate G2/G3/G6/G7 pr. strategi, 250 t som plan 02)');
log('strategi | profil | DKK | købt cash / optjent | Div 1 nået gratis -> betalt | titel/Div1-sæson gratis -> betalt (gap pp) | ned fra Div1 gratis -> betalt | betalt seed-spænd titel (gratis)');
for (const s of ['BASE', 'AUTO', 'TF', 'SK', 'HK', 'BAL']) for (const prof of ['dolphin', 'whale']) {
  const fr = main.filter(r => r.strategy === s && r.profile === 'free'), pr = main.filter(r => r.strategy === s && r.profile === prof);
  if (!fr.length || !pr.length) continue;
  const cf = fr.map(r => cp(r, 250)), cpp = pr.map(r => cp(r, 250));
  const tf = cf.map(x => x.titles / Math.max(1, x.div1Seasons)), tp = cpp.map(x => x.titles / Math.max(1, x.div1Seasons));
  const rf = cf.map(x => x.relegD1 / Math.max(1, x.div1Seasons)), rp = cpp.map(x => x.relegD1 / Math.max(1, x.div1Seasons));
  if (cf.some(x => !x) || cpp.some(x => !x)) continue;
  log(`${NAMES[s]} | ${prof} | ${med(cpp.map(x => x.spent))} | ${pct(med(cpp.map(x => x.packCash / Math.max(1, x.earned))))} | ${f1(med(fr.map(r => r.firstDiv1)))} -> ${f1(med(pr.map(r => r.firstDiv1)))} | ${pct(med(tf))} -> ${pct(med(tp))} (${((med(tp) - med(tf)) * 100).toFixed(1)}) | ${pct(med(rf))} -> ${pct(med(rp))} | ${rng(tp.map(x => x * 100))} (${rng(tf.map(x => x * 100))})`);
}

log('\n## T8 Positioner i generationsskiftet (gratis aktiv, 1000 t; auto-balance-rekruttering)');
log('strategi | klubår med positionshul i XI | gns. huller når hul | kampdage uden naturlig GK | S/S_pos 1000t');
for (const s of ['AUTO', 'TF', 'SK', 'HK', 'BAL']) {
  const rs = main.filter(r => r.strategy === s && r.profile === 'free'); if (!rs.length) continue;
  const c = rs.map(r => cp(r, 1000) ?? r.cps.at(-1));
  log(`${NAMES[s]} | ${pct(med(c.map(x => x.c.posHoleYears / Math.max(1, x.c.years))))} | ${f1(med(c.map(x => x.c.posHoles / Math.max(1, x.c.posHoleYears))))} | ${pct(med(c.map(x => x.c.noGkMatchdays / Math.max(1, x.c.matchdays))))} | ${f1(med(c.map(x => x.S)))}/${f1(med(c.map(x => x.Spos)))}`);
}
const abl = load('plan-age-ablation.jsonl');
if (abl.length) {
  log('\n## T5 Ablation (Auto-strategi, gratis, 250 t, 4 seeds): hvad hver regel gør');
  log('model | Div 1 nået | S 100t / 250t | titler/Div1-sæson | flaskehals-år | tabt u. værdi (4-5 stj.) | overgangsgruppe ind / auto-salg | transferandel | juniorer 250t (C/Y/T/A)');
  const order = ['BASE', 'A_min', 'A_nostars', 'A_gen', 'A', 'A_nopos', 'A_nodecl', 'A_rc37', 'A_notg', 'A_strict', 'A_random', 'A_noneed', 'A_nocentre', 'A_nograd'];
  for (const m of order) {
    const rs = abl.filter(r => r.model === m); if (!rs.length) continue;
    const c = rs.map(r => cp(r, 250) ?? r.cps.at(-1)), c100 = rs.map(r => cp(r, 100));
    log(`${m} | ${f1(med(rs.map(r => r.firstDiv1 ?? NaN)))} | ${f1(med(c100.map(x => x?.S)))} / ${f1(med(c.map(x => x.S)))} | ${pct(med(c.map(x => x.titles / Math.max(1, x.div1Seasons))))} | ${pct(med(c.map(x => x.c.bottleneckYears / Math.max(1, x.c.years))))} | ${f1(med(c.map(x => x.c.lost)))} (${f1(med(c.map(x => x.c.lostValuable)))}) | ${f1(med(c.map(x => x.c.tgEntries)))} / ${f1(med(c.map(x => x.c.tgAuto)))} | ${pct(med(c.map(x => x.transferShare)))} | ${[0, 1, 2, 3].map(d => f1(med(c.map(x => x.byD[d])))).join('/')}`);
  }
}
const e1 = load('plan-age-e1.jsonl');
if (e1.length) {
  log('\n## T6 Med E1 (markedsløn + lønbudget 40 % ME, 02) – 250 t, gratis');
  log('model/strategi | S 250t | titler/Div1-sæson | løn betalt / optjent | træning refunderet af lønloft | transferandel | gældstrin | min. kasse');
  for (const r0 of [...new Set(e1.map(r => `${r.model}|${r.strategy}`))]) {
    const [m, s] = r0.split('|'); const rs = e1.filter(r => r.model === m && r.strategy === s);
    const c = rs.map(r => cp(r, 250) ?? r.cps.at(-1));
    log(`${m} ${NAMES[s]} | ${f1(med(c.map(x => x.S)))} | ${pct(med(c.map(x => x.titles / Math.max(1, x.div1Seasons))))} | ${pct(med(c.map(x => x.c.wages / Math.max(1, x.earned))))} | ${mio(med(c.map(x => x.c.wageRefund)))} | ${pct(med(c.map(x => x.transferShare)))} | ${f1(med(c.map(x => x.c.debtSteps)))} | ${mio(med(c.map(x => x.minCash)))}`);
  }
}
const ce = load('plan-age-centre.jsonl');
if (ce.length) {
  log('\n## T7 Rekrutteringscenter (Tillæg 2) – investeringsstrategier, 250 t');
  log('strategi | profil | centerplan | centerniveau | centerudgift | S 100t / 250t | titler/Div1-sæson | stjernerabat (netto) | transferindtægt | Δ titel-pp mod "ingen" pr. 1 mio centerudgift');
  const ref = ce.filter(r => r.strategy === 'BAL' && r.profile === 'free' && r.centrePlan === 'none' && r.model === 'A').map(r => cp(r, 250));
  const refT = med(ref.map(x => x.titles / Math.max(1, x.div1Seasons)));
  for (const key of [...new Set(ce.map(r => `${r.model}|${r.strategy}|${r.profile}|${r.centrePlan}`))]) {
    const [m, s, p, c0] = key.split('|'); const rs = ce.filter(r => r.model === m && r.strategy === s && r.profile === p && r.centrePlan === c0);
    const c = rs.map(r => cp(r, 250) ?? r.cps.at(-1)), c100 = rs.map(r => cp(r, 100));
    const t = med(c.map(x => x.titles / Math.max(1, x.div1Seasons))), spend = med(c.map(x => x.c.spendCentre));
    log(`${m === 'A_coach' ? 'Balanceret + legendetrænere' : NAMES[s]} | ${p} | ${c0} | ${f1(med(c.map(x => x.centre)))} | ${mio(spend)} | ${f1(med(c100.map(x => x?.S)))} / ${f1(med(c.map(x => x.S)))} | ${pct(t)} | ${mio(med(c.map(x => x.c.starRefund)))} | ${mio(med(c.map(x => x.transfers)))} | ${spend > 0 ? ((t - refT) * 100 / (spend / 1e6)).toFixed(2) : '-'}`);
  }
}
writeFileSync(`${DIR}/plan-age-report.txt`, out.join('\n') + '\n');
console.log(out.join('\n'));
