// Plan 02: aggregates out/plan-div1-runs.jsonl (from plan-div1-batch.mjs) into out/plan-div1-report.txt.
// Run from repo root:
//   /home/user/fci-rc120/scripts/node_modules/.bin/tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json \
//     CLAUDE_REVIEW/next-gen/simulations/plan-div1-report.ts > CLAUDE_REVIEW/next-gen/simulations/out/plan-div1-report.txt
import { readFileSync } from 'node:fs';
import type { SeasonRec, HourSnap, Bucket } from './plan-div1-runs';

type Run = { variant: string; profile: string; seed: number; hours: number; firsts: Record<string, number>; seasons: SeasonRec[]; hourly: HourSnap[]; buckets: Bucket[]; spent: number; packs: number; paidShare: number; endStrength: number; poolEvents: Record<string, number>; overlaySkipped: number };
const runs: Run[] = readFileSync('CLAUDE_REVIEW/next-gen/simulations/out/plan-div1-runs.jsonl', 'utf8').trim().split('\n').map(l => JSON.parse(l));
const VAR = ['B0', 'V1', 'V2', 'V3'];
const PROF = ['free', 'dolphin', 'whale', 'casual'];
const sel = (v: string, p: string) => runs.filter(r => r.variant === v && r.profile === p).sort((a, b) => a.seed - b.seed);
const med = (xs: number[]) => { const v = [...xs].sort((a, b) => a - b); if (!v.length) return NaN; const m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
const medInf = (xs: (number | undefined)[]) => { const v = xs.map(x => x ?? Infinity).sort((a, b) => a - b); if (!v.length) return NaN; const m = v.length >> 1; const r = v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; return r; };
const f1 = (x: number) => !isFinite(x) ? (isNaN(x) ? '–' : '>H') : x.toFixed(1);
const pct = (x: number) => isNaN(x) ? '–' : (x * 100).toFixed(1) + '%';
const L: string[] = [];
const p = (s = '') => L.push(s);

function div1Stats(r: Run) {
  const first = r.firsts.div1;
  const after = first === undefined ? [] : r.seasons.filter(s => s.h > first + 1e-9 || (s.division === 1));
  const d1 = r.seasons.filter(s => s.division === 1);
  const titles = d1.filter(s => s.position === 1);
  const firstTitle = titles[0];
  const seasonsToTitle = firstTitle ? d1.indexOf(firstTitle) + 1 : undefined;
  let streak = 0, maxStreak = 0; for (const s of d1) { streak = s.position === 1 ? streak + 1 : 0; maxStreak = Math.max(maxStreak, streak); }
  const down = d1.filter(s => s.relegated || s.playoff === 'ned').length;
  const win = d1.filter(s => s.window === true), peak = d1.filter(s => s.window === false);
  return {
    d1n: d1.length, titles: titles.length, top2: d1.filter(s => s.position <= 2).length, down, pos: d1.length ? d1.reduce((n, s) => n + s.position, 0) / d1.length : NaN,
    stay: after.length ? d1.length / after.length : NaN, afterN: after.length, seasonsToTitle, hoursToTitle: firstTitle && first !== undefined ? firstTitle.h - first : undefined,
    maxStreak, winN: win.length, winT: win.filter(s => s.position === 1).length, peakN: peak.length, peakT: peak.filter(s => s.position === 1).length,
    playoffUp: r.seasons.filter(s => s.playoff === 'op').length, playoffTry: r.seasons.filter(s => s.playoff === 'op' || s.playoff === 'tabt-op').length,
    sMed: med(d1.map(s => s.S)),
  };
}

p(`# plan-div1-report  (${runs.length} runs, horizon ${runs[0]?.hours} active hours; casual = 4x15 min/day with offline settlement, 1 active hour = 1 day)`);
p('# B0 baseline · V1 opponentGrowthCap 1.35 (config) · V2 named rivals + title windows + promotion playoff · V3 = V2 hard dial');
p(`# overlay applications skipped (match already played when a Div1 season began): ${runs.reduce((n, r) => n + r.overlaySkipped, 0)}`);
p();
p('## T1 Division 1: title frequency, first title, stay share, relegation (pooled over seeds; first-title medians over seeds, >H = not within horizon)');
p('var profile seeds | div1 h (med) | Div1 seasons | titles | title/season | top-2/season | down/season | avg pos | Div1 stay share | seeds w/ title | first title: seasons in Div1 (med) | h after Div1 (med) | max title streak | S in Div1 (med)');
const t1: Record<string, ReturnType<typeof agg>> = {};
function agg(v: string, pr: string) {
  const rs = sel(v, pr); const st = rs.map(div1Stats);
  const sum = (f: (x: ReturnType<typeof div1Stats>) => number) => st.reduce((n, x) => n + f(x), 0);
  return {
    n: rs.length, div1h: medInf(rs.map(r => r.firsts.div1)), d1n: sum(x => x.d1n), titles: sum(x => x.titles), top2: sum(x => x.top2), down: sum(x => x.down),
    pos: sum(x => x.pos * x.d1n) / Math.max(1, sum(x => x.d1n)), stay: sum(x => x.d1n) / Math.max(1, sum(x => x.afterN)), withTitle: st.filter(x => x.titles > 0).length,
    sToT: medInf(st.map(x => x.seasonsToTitle)), hToT: medInf(st.map(x => x.hoursToTitle)), maxStreak: Math.max(...st.map(x => x.maxStreak)),
    winN: sum(x => x.winN), winT: sum(x => x.winT), peakN: sum(x => x.peakN), peakT: sum(x => x.peakT), playoffUp: sum(x => x.playoffUp), playoffTry: sum(x => x.playoffTry),
    perSeedRate: st.map(x => x.d1n ? x.titles / x.d1n : 0), sMed: med(st.map(x => x.sMed).filter(x => !isNaN(x))), paidShare: rs.reduce((n, r) => n + r.paidShare, 0) / Math.max(1, rs.length), spent: rs[0]?.spent ?? 0,
  };
}
for (const v of VAR) for (const pr of PROF) {
  const a = agg(v, pr); t1[`${v}/${pr}`] = a; if (!a.n) continue;
  p(`${v}  ${pr.padEnd(7)} ${a.n} | ${f1(a.div1h).padStart(6)} | ${String(a.d1n).padStart(5)} | ${String(a.titles).padStart(4)} | ${pct(a.titles / a.d1n).padStart(6)} | ${pct(a.top2 / a.d1n).padStart(6)} | ${pct(a.down / a.d1n).padStart(6)} | ${a.pos.toFixed(2)} | ${pct(a.stay).padStart(6)} | ${a.withTitle}/${a.n} | ${f1(a.sToT).padStart(5)} | ${f1(a.hToT).padStart(6)} | ${a.maxStreak} | ${a.sMed.toFixed(1)}`);
}
p();
p('## T2 Title windows (V2/V3): title rate in seasons with NO rival golden age (window) vs with one (peak); promotion playoff');
for (const v of ['V2', 'V3']) for (const pr of ['free', 'casual']) {
  const a = t1[`${v}/${pr}`]; if (!a?.n) continue;
  p(`${v} ${pr.padEnd(7)} window seasons ${a.winN} (${pct(a.winN / Math.max(1, a.winN + a.peakN))}) title ${pct(a.winT / Math.max(1, a.winN))} | peak seasons ${a.peakN} title ${pct(a.peakT / Math.max(1, a.peakN))} | playoff wins ${a.playoffUp}/${a.playoffTry}`);
}
p();
p('## T3 Pay gap: paid vs free (same seeds). Gap = paid title/season − free title/season (pp). Head start allowed, guarantee not.');
p('var profile | DKK over horizon | paid cash/earned | div1 h med (free→paid) | title/season free→paid | gap pp | per-seed title rate paid (min–max) | seeds w/ title free→paid | first title h after Div1 free→paid');
for (const v of VAR) for (const pr of ['dolphin', 'whale']) {
  const a = t1[`${v}/${pr}`], fr = t1[`${v}/free`]; if (!a?.n) continue;
  const rf = fr.titles / Math.max(1, fr.d1n), rp = a.titles / Math.max(1, a.d1n);
  p(`${v} ${pr.padEnd(7)} | ${String(a.spent).padStart(6)} | ${pct(a.paidShare).padStart(6)} | ${f1(fr.div1h)} → ${f1(a.div1h)} | ${pct(rf)} → ${pct(rp)} | ${((rp - rf) * 100).toFixed(1).padStart(5)} | ${pct(Math.min(...a.perSeedRate))}–${pct(Math.max(...a.perSeedRate))} (free ${pct(Math.min(...fr.perSeedRate))}–${pct(Math.max(...fr.perSeedRate))}) | ${fr.withTitle}/${fr.n} → ${a.withTitle}/${a.n} | ${f1(fr.hToT)} → ${f1(a.hToT)}`);
}
p();

// ---------------------------------------------------------------------------
// Eras (club journey). Criteria use only earned state (division, fans, capacity, trophies, Div 1 results).
// ---------------------------------------------------------------------------
const ERAS = [
  { key: 'E2 Talentklub', test: (h: HourSnap, ss: SeasonRec[]) => h[6] >= 5 && ss.length >= 1 },
  { key: 'E3 Professionel klub', test: (h: HourSnap) => h[2] <= 10 && h[4] >= 1000 && h[3] >= 1000 && h[8] >= 25 },
  { key: 'E4 National storklub', test: (h: HourSnap, ss: SeasonRec[]) => h[2] <= 1 && h[3] >= 25000 && ss.filter(s => s.division === 1).length >= 3 },
  { key: 'E5 Internationalt imperium', test: (h: HourSnap, ss: SeasonRec[]) => h[3] >= 50000 && ss.some(s => s.division === 1 && s.position === 1) && ss.filter(s => s.division === 1 && s.position <= 2).length >= 3 },
];
function eraHours(r: Run) {
  return ERAS.map(e => { for (const h of r.hourly) { const ss = r.seasons.filter(s => s.h <= h[0] + 1e-9); if (e.test(h, ss)) return h[0]; } return undefined; });
}
p('## T4 Era entry (median active hours; casual: days at 4x15 min). Criteria: E2 all 5 depts + 1 senior season · E3 best div ≤10, capacity ≥1,000, fans ≥1,000, ≥25 youth trophies · E4 Div 1 reached, fans ≥25,000, ≥3 Div 1 seasons · E5 ≥1 Div 1 title, ≥3 top-2 in Div 1, fans ≥50,000');
p('var profile | ' + ERAS.map(e => e.key).join(' | ') + ' | seeds reaching E5');
for (const v of VAR) for (const pr of ['free', 'whale', 'casual']) {
  const rs = sel(v, pr); if (!rs.length) continue;
  const eh = rs.map(eraHours);
  p(`${v} ${pr.padEnd(7)} | ` + ERAS.map((_, i) => `${f1(medInf(eh.map(x => x[i])))} (${f1(Math.min(...eh.map(x => x[i] ?? Infinity)))}–${f1(Math.max(...eh.map(x => x[i] ?? Infinity)))})`).join(' | ') + ` | ${eh.filter(x => x[3] !== undefined).length}/${rs.length}`);
}
p();

// ---------------------------------------------------------------------------
// Hours 40-150: what does the player get per hour?
// ---------------------------------------------------------------------------
p('## T5 Active hours 40–150 (free, per active hour, mean over seeds). story = Div1 titles+top2+promotions+relegations+derby wins+records+rival events (youth trophies and senior retirements excluded; retirements = possible legend farewells, shown separately)');
p('var | decisions/h | train/h | Div1 titles/h | top-2/h | promotions/h | relegations/h | derby wins/h | records/h | rival events/h | senior retirements/h | youth trophies/h | story/h | longest gap w/o story (h, med) | seasons/h');
for (const v of VAR) {
  const rs = sel(v, 'free'); if (!rs.length) continue;
  const win = rs.map(r => r.buckets.slice(40, 150));
  const mean = (f: (b: Bucket) => number) => win.reduce((n, bs) => n + bs.reduce((m, b) => m + f(b), 0) / bs.length, 0) / win.length;
  const story = (b: Bucket) => b.titles + b.top2 + b.promotions + b.relegations + b.derbyWins + b.records + b.rivalEvents;
  const gaps = win.map(bs => { let g = 0, mx = 0; for (const b of bs) { g = story(b) ? 0 : g + 1; mx = Math.max(mx, g); } return mx; });
  const seasonsH = rs.reduce((n, r) => n + r.seasons.filter(s => s.h > 40 && s.h <= 150).length / 110, 0) / rs.length;
  p(`${v} | ${mean(b => b.decisions).toFixed(1)} | ${mean(b => b.train).toFixed(1)} | ${mean(b => b.titles).toFixed(3)} | ${mean(b => b.top2).toFixed(3)} | ${mean(b => b.promotions).toFixed(3)} | ${mean(b => b.relegations).toFixed(3)} | ${mean(b => b.derbyWins).toFixed(3)} | ${mean(b => b.records).toFixed(3)} | ${mean(b => b.rivalEvents).toFixed(3)} | ${mean(b => b.legends).toFixed(3)} | ${mean(b => b.youthTro).toFixed(2)} | ${mean(story).toFixed(2)} | ${med(gaps)} | ${seasonsH.toFixed(2)}`);
}
p();
p('## T6 Rival pool events over the horizon (V2/V3 free, mean per run)');
for (const v of ['V2', 'V3']) {
  const rs = sel(v, 'free'); if (!rs.length) continue;
  const keys = [...new Set(rs.flatMap(r => Object.keys(r.poolEvents)))];
  p(`${v}: ` + keys.map(k => `${k} ${(rs.reduce((n, r) => n + (r.poolEvents[k] ?? 0), 0) / rs.length).toFixed(1)}`).join(' · '));
}
console.log(L.join('\n'));
