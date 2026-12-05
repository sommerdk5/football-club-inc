// Workstream B (plan/11) report: reads out/ses-*.jsonl, writes out/ses-report.txt.
//   tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json CLAUDE_REVIEW/next-gen/simulations/ses-report.ts
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const OUT = 'CLAUDE_REVIEW/next-gen/simulations/out';
const load = (m: string): any[] => {
  const f = `${OUT}/${m}.jsonl`;
  const txt = (existsSync(f + '.gz') ? gunzipSync(readFileSync(f + '.gz')).toString('utf8') + '\n' : '') + (existsSync(f) ? readFileSync(f, 'utf8') : '');
  return txt.split('\n').filter(Boolean).map(l => JSON.parse(l));
};
const lines: string[] = []; const log = (s = '') => lines.push(s);
const fin = (xs: any[]) => xs.filter((x): x is number => typeof x === 'number' && Number.isFinite(x));
const med = (xs: any[]) => { const y = fin(xs).sort((a, b) => a - b); if (!y.length) return NaN; const m = Math.floor(y.length / 2); return y.length % 2 ? y[m] : (y[m - 1] + y[m]) / 2; };
const mean = (xs: any[]) => { const y = fin(xs); return y.length ? y.reduce((a, b) => a + b, 0) / y.length : NaN; };
const mx = (xs: number[]) => Math.max(...fin(xs)), mn = (xs: number[]) => Math.min(...fin(xs));
const f1 = (x: number) => Number.isFinite(x) ? x.toFixed(1) : '–';
const f2 = (x: number) => Number.isFinite(x) ? x.toFixed(2) : '–';
const pct = (x: number) => Number.isFinite(x) ? (x * 100).toFixed(1) + ' %' : '–';
const pct0 = (x: number) => Number.isFinite(x) ? (x * 100).toFixed(0) + ' %' : '–';
const big = (n: number) => { const a = Math.abs(n); return !Number.isFinite(n) ? '–' : a >= 1e9 ? (n / 1e9).toFixed(2) + ' mia' : a >= 1e6 ? (n / 1e6).toFixed(1) + ' mio' : a >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : n.toFixed(0); };
const group = (rs: any[]) => { const m = new Map<string, any[]>(); for (const r of rs) { if (!m.has(r.tag)) m.set(r.tag, []); m.get(r.tag)!.push(r); } return m; };
const cpAt = (r: any, h: number) => r.cps.find((c: any) => c.h === h) ?? null;
const rate = (rs: any[], num: (r: any) => number, den: (r: any) => number) => { const n = rs.reduce((a, r) => a + num(r), 0), d = rs.reduce((a, r) => a + den(r), 0); return d ? n / d : NaN; };
const tbl = (head: string[], rows: (string | number)[][]) => { log('| ' + head.join(' | ') + ' |'); log('|' + head.map(() => '---').join('|') + '|'); for (const r of rows) log('| ' + r.join(' | ') + ' |'); log(); };
const STG = ['1t', '10t', '40t', '100t', '250t', '500t', 'alle'];
const sg = (r: any, k: string) => r.ses.find((a: any) => a.k === k);
// Pooled session stats for a group of runs at stage k
function sess(rs: any[], k: string) {
  const A = rs.map(r => sg(r, k)).filter((a: any) => a && a.n > 0);
  const sum = (f: (a: any) => number) => A.reduce((n, a) => n + f(a), 0); const n = sum(a => a.n);
  const dry = sum(a => a.n - a.S);
  return { n, seeds: A.length, any: sum(a => a.any) / n, S: sum(a => a.S) / n, VS: sum(a => a.VS) / n, maxDryS: A.length ? mx(A.map(a => a.maxDry.S)) : NaN, medDryS: med(A.map(a => a.maxDry.S)), maxDryAny: A.length ? mx(A.map(a => a.maxDry.any)) : NaN,
    ma: sum(a => a.ma) / n, taps: sum(a => a.taps) / n, forced: sum(a => a.forced) / n, sqS: sum(a => a.sqS) / n, cupS: sum(a => a.cupS) / n, evS: sum(a => a.evS) / n, seS: sum(a => a.seS) / n,
    sqInSE: sum(a => a.sqInSE) / Math.max(1, sum(a => a.sqAll)), inc: sum(a => a.incME) / n, goal: med(A.map(a => a.goalME)), dryNothing: sum(a => a.dryNothing) / Math.max(1, dry),
    r025: sum(a => a.dryRatio[0]) / Math.max(1, dry), r05: sum(a => a.dryRatio[1]) / Math.max(1, dry), r1: sum(a => a.dryRatio[2]) / Math.max(1, dry), bid: sum(a => a.bid) / n, scout: sum(a => a.scout) / n };
}
function econ(rs: any[], h: number) {
  const at = rs.map(r => cpAt(r, h) ?? r.cps.at(-1));
  const d1 = (r: any, k: string) => r.winD1[k][0] ? r.winD1[k][1] / r.winD1[k][0] : NaN;
  return { div1: med(rs.map(r => r.firstDiv1 ?? Infinity)), titles: rate(at, c => c.titles, c => c.div1Seasons), rel: rate(rs.map(r => cpAt(r, 300) ?? r.cps.at(-1)), c => c.relegD1, c => c.div1Seasons),
    s200: med(rs.map(r => d1(r, h >= 1000 ? '200-1000' : '200-500'))), post: med(rs.map(r => d1(r, 'post'))), rings: med(at.map(c => c.rings)), S: med(at.map(c => c.Smean)), lost: rate(rs, r => r.age.lost, r => r.age.years), debt: rs.reduce((a, r) => a + r.debtSteps, 0),
    cashME: med(at.map(c => c.roi?.cashME)), sales: med(at.map(c => (c.inc.sales ?? 0) / Math.max(1, c.earned))), bidSold: med(rs.map(r => r.bidSold / Math.max(1, r.age.years))) };
}
log('# Workstream B – korte sessioner (F3) og købsværdi (F4) – ses-report.ts');
log(`Genereret ${new Date().toISOString().slice(0, 10)}. Sessioner puljet over seeds. Streng definition S: ≥ 0,25 ME investeret (ring/center/facilitet) ELLER handlingernes styrkeændring ≥ 0,3 % ELLER ≥ 1 trupbeslutning (oprykning til senior, salg, køb, bud, talentvalg). VS: ≥ 1 ME, ≥ 1 %, ≥ 2 trupbeslutninger eller et bud. "any" = plan/07-definitionen (enhver handling).`);
log();
// ---- A. baseline patterns
const base = load('ses-base');
if (base.length) {
  log('## A. Baseline N – sessionsmønstre (500 t, 8 seeds)');
  const G = group(base);
  for (const [tag, rs] of G) {
    log(`### ${tag} (${rs.length} seeds)`);
    tbl(['Stadie', 'Sess./seed', 'any', 'S', 'VS', 'Maks. tørre i træk S (maks/median)', 'Beslutn./sess.', 'Tryk/sess.', 'Tvungne/sess.', 'Sess. m. trupbeslutn.', 'Trupbeslutn. i sæsonslut-sess.', 'Sess. m. pokal/sæsonslut', 'Indtægt/sess. (ME)', 'Næste mål (ME)', 'Tørre: 0 tryk', 'Tørre: kasse < 25 % / 25–50 % / 50–100 % af mål'],
      STG.map(k => { const s = sess(rs, k); return [k, f1(s.n / Math.max(1, s.seeds)), pct0(s.any), pct0(s.S), pct0(s.VS), `${s.maxDryS} / ${f1(s.medDryS)}`, f2(s.ma), f1(s.taps), f2(s.forced), pct0(s.sqS), pct0(s.sqInSE), pct0(s.evS), f2(s.inc), f1(s.goal), pct0(s.dryNothing), `${pct0(s.r025)} / ${pct0(s.r05)} / ${pct0(s.r1)}`]; }));
  }
}
// ---- B. levers
const lev = [...load('ses-lev'), ...load('ses-lev2')]; const bshort = base.filter(r => r.tag === 'base short');
if (lev.length) {
  log('## B. Håndtag på eksisterende mekanik + F3 (short 8 × 2–5 min, 500 t, 8 seeds)');
  const G = new Map<string, any[]>([['base short', bshort], ...group(lev)]);
  tbl(['Variant', 'n', ...STG.map(k => `S ${k}`), 'Maks. tørre S (alle)', 'Median maks. tørre', 'Beslutn./sess.', 'Tryk/sess.', 'Tvungne/sess.', 'Bud/sess.', 'any (alle)'],
    [...G].map(([tag, rs]) => { const a = sess(rs, 'alle'); return [tag, rs.length, ...STG.map(k => pct0(sess(rs, k).S)), a.maxDryS, f1(a.medDryS), f2(a.ma), f1(a.taps), f2(a.forced), f2(a.bid), pct0(a.any)]; }));
  tbl(['Variant', 'Div 1 (t)', 'Titler t0–500', 'Nedrykn.', 'D1-andel t200–500', 'D1-andel post', 'Ringe t500', 'Styrke t500', 'Tabt/klubår', 'Salg/optjent', 'Budsalg/klubår', 'Gæld'],
    [...G].map(([tag, rs]) => { const e = econ(rs, 500); return [tag, f1(e.div1), pct(e.titles), pct(e.rel), pct(e.s200), pct(e.post), f1(e.rings), f1(e.S), f2(e.lost), pct(e.sales), f2(e.bidSold), e.debt]; }));
  log('Maks. tørre i træk pr. stadie (maks over seeds):');
  tbl(['Variant', ...STG], [...G].map(([tag, rs]) => [tag, ...STG.map(k => String(sess(rs, k).maxDryS))]));
}
const lp = load('ses-levpat');
if (lp.length) {
  log('## B2. Anbefalet sæt på andre mønstre (500 t, 8 seeds) mod baseline');
  const rows: any[] = [];
  for (const [tag, rs] of group(lp)) { const p = tag.split(' ')[1]; const b = base.filter(r => r.tag === `base ${p}`);
    for (const [lab, x] of [['N', b], ['REC', rs]] as [string, any[]][]) { const a = sess(x, 'alle'); rows.push([p, lab, ...STG.slice(0, 6).map(k => pct0(sess(x, k).S)), pct0(a.S), a.maxDryS, f2(a.ma), f1(a.taps), f2(a.forced)]); } }
  tbl(['Mønster', 'Sæt', ...STG.slice(0, 6), 'S alle', 'Maks. tørre', 'Beslutn./sess.', 'Tryk/sess.', 'Tvungne/sess.'], rows);
}
// ---- C. gates
const gates = load('ses-gates');
if (gates.length) {
  const G = group(gates);
  log('## C. Porte for anbefalet sæt (20 seeds; gratis regular 1.000 t, betalende 300 t) + short 500 t');
  const free = G.get('REC free') ?? [], p1 = G.get('REC paid1') ?? [], dol = G.get('REC dolphin') ?? [], wh = G.get('REC whale') ?? [];
  const t300 = (rs: any[]) => rate(rs.map(r => cpAt(r, 300) ?? r.cps.at(-1)), c => c.titles, c => c.div1Seasons);
  const r300 = (rs: any[]) => rate(rs.map(r => cpAt(r, 300) ?? r.cps.at(-1)), c => c.relegD1, c => c.div1Seasons);
  const g3 = (rs: any[]) => med(rs.map(r => { const c = cpAt(r, 60); return c ? c.packCash / Math.max(1, c.earned) : NaN; }));
  const fb = (rs: any[], k: string) => med(rs.map(r => r.firstBest[k]));
  const e = econ(free, 1000); const tf = t300(free);
  const rows: any[] = [];
  rows.push(['G1', `ligastart ${f1(fb(free, '-1'))} → ${f1(fb(p1, '-1'))} t; Div 10 ${f1(fb(free, '10'))} → ${f1(fb(p1, '10'))} t`]);
  rows.push(['G2', `Div 1 gratis ${f1(med(free.map(r => r.firstDiv1 ?? Infinity)))}; 179 kr. ${f1(med(p1.map(r => r.firstDiv1 ?? Infinity)))}; dolphin ${f1(med(dol.map(r => r.firstDiv1 ?? Infinity)))}; whale ${f1(med(wh.map(r => r.firstDiv1 ?? Infinity)))}`]);
  rows.push(['G3', `dolphin ${pct(g3(dol))}; whale ${pct(g3(wh))}`]);
  rows.push(['G4', `gratis ${f1(mn(free.map(r => r.firstDiv1 ?? NaN)))}–${f1(mx(free.map(r => r.firstDiv1 ?? NaN)))}; betalende ${f1(mn([...p1, ...dol, ...wh].map(r => r.firstDiv1 ?? NaN)))}–${f1(mx([...p1, ...dol, ...wh].map(r => r.firstDiv1 ?? NaN)))}`]);
  rows.push(['G5', `gæld ${[...free, ...p1, ...dol, ...wh].reduce((a, r) => a + r.debtSteps, 0)}; fraskrevet/optjent median ${pct(med(free.map(r => r.waived / Math.max(1, r.cps.at(-1).earned))))}`]);
  rows.push(['G6', `gratis ${pct(tf)}; 179 kr. ${pct(t300(p1))}; dolphin ${pct(t300(dol))} (${((t300(dol) - tf) * 100).toFixed(1)} pp); whale ${pct(t300(wh))} (${((t300(wh) - tf) * 100).toFixed(1)} pp)`]);
  rows.push(['G7', `gratis ${pct(r300(free))}; whale ${pct(r300(wh))}`]);
  rows.push(['E6', `Div 1 ${f1(e.div1)} t · D1-andel t200–1000 ${pct(e.s200)} · gæld ${e.debt}`]);
  rows.push(['D1', `titler ${pct(e.titles)} · post ${pct(e.post)} · nedrykn. ${pct(e.rel)}`]);
  rows.push(['Annoncer', `${f2(rate(free, r => (cpAt(r, 1000) ?? r.cps.at(-1)).adsL, r => r.hours))} interstitials/t`]);
  rows.push(['Alder', `${f2(e.lost)} tabt/klubår · multiblok ${free.reduce((a, r) => a + r.age.multiBlock, 0)}`]);
  tbl(['Port', 'REC (målt)'], rows);
  for (const t of ['N short', 'REC short']) { const rs = G.get(t) ?? []; if (!rs.length) continue; const a = sess(rs, 'alle'); const ee = econ(rs, 500);
    log(`${t} (${rs.length} seeds): S ${pct(a.S)} · any ${pct(a.any)} · maks. tørre ${a.maxDryS} (median ${f1(a.medDryS)}) · beslutn./sess. ${f2(a.ma)} · tryk/sess. ${f1(a.taps)} · tvungne/sess. ${f2(a.forced)} · ${STG.slice(0, 6).map(k => `${k} ${pct0(sess(rs, k).S)}/${sess(rs, k).maxDryS}`).join(' · ')} · Div 1 ${f1(ee.div1)} t · titler ${pct(ee.titles)} · D1 t200–500 ${pct(ee.s200)}`); }
  log();
}
// ---- D. F4 probe
const probe = load('ses-probe');
const PACK = ['Small 9 kr. (12 min)', 'Club 19 kr. (30)', 'Major 39 kr. (70)', 'Elite 79 kr. (150)', 'Empire 179 kr. (400)'];
if (probe.length) {
  log('## D. F4 – hvad hver pakke køber pr. stadie (regular, BAL, gratis, 10 seeds, medianer)');
  const labels = ['1 t', '10 t', 'Div 10', 'Div 5', '40 t', 'Div 1', '100 t', '250 t', '500 t'];
  const snapsOf = (lab: string) => probe.map(r => r.snaps.find((s: any) => s.label === lab)).filter(Boolean);
  const rows: any[] = [];
  for (const lab of labels) { const S = snapsOf(lab); if (!S.length) continue;
    rows.push([lab, S.length, f1(med(S.map(s => s.h))), f1(med(S.map(s => s.div))), big(med(S.map(s => s.ME))), f1(med(S.map(s => s.ref))), big(med(S.map(s => s.activePerMin))), pct(med(S.map(s => s.ref / Math.max(1, s.activePerMin)))), big(med(S.map(s => s.ringFull))), big(med(S.map(s => s.centreNext))), big(med(S.map(s => s.trainCost))), big(med(S.map(s => s.wageSeason))), big(med(S.map(s => s.rewarded)))]); }
  tbl(['Stadie', 'n', 'Aktiv t', 'Div', 'ME', 'Ref.-rate/min (passiv)', 'Aktiv indtægt/min', 'Passiv/aktiv', 'Næste ring', 'Næste centerniveau', '+1 niveau XI (træning)', '+1 niveau XI (løn/sæson)', 'Rewarded'], rows);
  for (const v of ['cur', 's0.05', 's0.1', 's0.1cap10', 's0.2']) {
    log(`### Pakkeværdi – ${v === 'cur' ? 'i dag (passiv reference-rate, Empire 400)' : v}`);
    const rr: any[] = [];
    for (const lab of labels) { const S = snapsOf(lab); if (!S.length) continue;
      for (let i = 0; i < 5; i++) { const amt = (s: any) => s.packs[v][i];
        rr.push([lab, PACK[i], big(med(S.map(amt))), f2(med(S.map(s => amt(s) / s.ME))), f1(med(S.map(s => amt(s) / Math.max(1, s.activePerMin)))), pct(med(S.map(s => s.ringFull ? amt(s) / s.ringFull : NaN))), pct(med(S.map(s => s.centreNext ? amt(s) / s.centreNext : NaN))), f1(med(S.map(s => amt(s) / Math.max(1, s.trainCost + s.wageSeason)))), f2(med(S.map(s => amt(s) / Math.max(1, s.rewarded))))]); } }
    tbl(['Stadie', 'Pakke', 'Club Cash', '= ME', '= min aktiv indtægt', '% af næste ring (kun info: R7)', '% af næste centerniveau (R7)', 'XI-niveauer (træning + 1 sæsons løn)', '= × rewarded'], rr);
  }
}
// ---- E. forks
const fork = [...load('ses-fork'), ...load('ses-forks01c10')];
if (fork.length) {
  log('## E. F4 – ét køb ved stadie X mod intet køb (parret seed, regular, 6 seeds)');
  const none = new Map<string, any>(); for (const r of fork) if (r.tag.startsWith('fork none')) none.set(`${r.tag.split('@')[1]}|${r.seed}`, r);
  const MS = ['promotion', 'ring', 'centre', 'title', 'cupTitle'];
  const firstAfter = (r: any, t: string, h0: number) => { const e = (r.events ?? []).find((x: any) => x.t === t && x.h > h0); return e ? e.h : r.hours; };
  const cnt = (r: any, t: string, h0: number) => (r.events ?? []).filter((x: any) => x.t === t && x.h > h0).length;
  const rows: any[] = [];
  for (const [tag, rs] of group(fork.filter(r => !r.tag.startsWith('fork none')))) {
    const at = Number(tag.split('@')[1]); const pairs = rs.map(r => [r, none.get(`${at}|${r.seed}`)]).filter(p => p[1]);
    if (!pairs.length) continue;
    const d = (t: string) => med(pairs.map(([b, n]) => firstAfter(n, t, at) - firstAfter(b, t, at)));
    const dc = (t: string) => mean(pairs.map(([b, n]) => cnt(b, t, at) - cnt(n, t, at)));
    const cpb = (r: any) => r.cps.at(-1);
    rows.push([tag, pairs.length, big(med(pairs.map(([b]) => b.packCash))), pct(med(pairs.map(([b, n]) => b.packCash / Math.max(1, cpb(n).earned - (cpAt(n, at)?.earned ?? 0))))), f2(d('promotion')), f2(d('ring')), f2(d('centre')), f2(dc('promotion')), f2(dc('title')), f2(dc('ring')), f1(mean(pairs.map(([b, n]) => cpb(b).S - cpb(n).S)))]);
  }
  rows.sort((a, b) => { const ka = a[0].split('@')[1], kb = b[0].split('@')[1]; return Number(ka) - Number(kb) || (a[0] < b[0] ? -1 : 1); });
  tbl(['Køb', 'Par', 'Club Cash', '= % af indtjening i vinduet', 'Næste oprykning tidligere (t, median)', 'Næste ring tidligere (t)', 'Næste centerniveau tidligere (t)', 'Δ oprykninger i vinduet (gns.)', 'Δ titler (gns.)', 'Δ ringe', 'Δ styrke slut'], rows);
}
// ---- F. paid scaled packs
const ps = load('ses-paidscale');
if (ps.length && gates.length) {
  log('## F. F4 – skalerede pakker for betalende profiler (regular, 300 t, 20 seeds) mod REC gratis');
  const G = group(gates); const free = G.get('REC free') ?? [];
  const t300 = (rs: any[]) => rate(rs.map(r => cpAt(r, 300) ?? r.cps.at(-1)), c => c.titles, c => c.div1Seasons);
  const r300 = (rs: any[]) => rate(rs.map(r => cpAt(r, 300) ?? r.cps.at(-1)), c => c.relegD1, c => c.div1Seasons);
  const g3 = (rs: any[]) => med(rs.map(r => { const c = cpAt(r, 60); return c ? c.packCash / Math.max(1, c.earned) : NaN; }));
  const tf = t300(free); const rows: any[] = [];
  const all = new Map<string, any[]>([...['paid1', 'dolphin', 'whale'].map(p => [`cur ${p}`, G.get(`REC ${p}`) ?? []] as [string, any[]]), ...[...group(ps)].map(([k, v]) => [k.replace('scale ', ''), v] as [string, any[]])]);
  for (const [k, rs] of all) rows.push([k, rs.length, f1(med(rs.map(r => r.firstBest['-1']))), f1(med(rs.map(r => r.firstBest['10']))), f1(med(rs.map(r => r.firstBest['5']))), f1(med(rs.map(r => r.firstDiv1 ?? Infinity))), pct(g3(rs)), pct(t300(rs)), `${((t300(rs) - tf) * 100).toFixed(1)} pp`, pct(r300(rs)), f1(med(rs.map(r => (cpAt(r, 300) ?? r.cps.at(-1)).Smean))), big(med(rs.map(r => r.packCash / Math.max(1, r.packs))))]);
  rows.unshift(['gratis (REC)', free.length, f1(med(free.map(r => r.firstBest['-1']))), f1(med(free.map(r => r.firstBest['10']))), f1(med(free.map(r => r.firstBest['5']))), f1(med(free.map(r => r.firstDiv1 ?? Infinity))), '–', pct(tf), '0', pct(r300(free)), f1(med(free.map(r => (cpAt(r, 300) ?? r.cps.at(-1)).Smean))), '–']);
  tbl(['Profil', 'n', 'Ligastart (t)', 'Div 10 (t)', 'Div 5 (t)', 'Div 1 (t)', 'Købt/tjent t60', 'Titler t0–300', 'Titelgap', 'Nedrykn.', 'Styrke t300', 'Club Cash/pakke (median)'], rows);
}
writeFileSync(`${OUT}/ses-report.txt`, lines.join('\n'));
console.log(lines.join('\n'));
