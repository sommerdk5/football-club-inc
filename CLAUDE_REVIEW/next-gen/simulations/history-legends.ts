// Klubhistorik plan 09 §2: legend score (N8) + tiers, calibrated on RC autopilot former players.
// Input: history-run *.recs.json (uncapped alumni + per-player senior record kept by the harness).
import * as fs from 'fs';
// Points, all integers and explainable in "How legends are ranked ›".
export const P = { app: 1, goal: 2, season: 4, champPromo: 10, promo: 8, d1title: 40, cup: 25, ts: 15, homegrown: 30, fullPath: 20, retiredHere: 20, climbCap: 60 };
export const T = { servant: { seasons: 12, apps: 150 }, legend: 430, icon: 600, oneClub: { seasons: 15, apps: 150 } };
export const score = (x: any) => x.sApps * P.app + x.sGoals * P.goal + x.seasons * P.season
  + Math.min(P.climbCap, (x.titles - x.d1titles) * P.champPromo + Math.max(0, x.promos - (x.titles - x.d1titles)) * P.promo) + x.d1titles * P.d1title
  + (x.cups ?? 0) * P.cup + x.tsAwards * P.ts + (x.homegrown ? P.homegrown : 0) + (x.fullPath ? P.fullPath : 0) + (x.retired ? P.retiredHere : 0);
const rows: string[] = [];
for (const f of process.argv.slice(2)) {
  const d = JSON.parse(fs.readFileSync(f, 'utf8'));
  const recs = new Map<number, any>(d.recs.map((r: any) => [r.id, r]));
  const N = d.snap.season;
  const xs = d.alu.filter((a: any) => (a[7] & 16) && recs.has(a[0])).map((a: any) => {
    const r = recs.get(a[0]);
    return { sApps: a[10], sGoals: a[11], seasons: r.seasons, titles: r.titles, d1titles: r.d1titles, promos: r.promos, tsAwards: r.tsAwards, homegrown: a[5] === 0 && a[12] !== 1, fullPath: a[7] === 31, retired: r.ageOut !== undefined, last: r.lastSenior };
  }).map((x: any) => ({ ...x, sc: score(x) }));
  const n = xs.length;
  const sorted = xs.map((x: any) => x.sc).sort((a: number, b: number) => a - b);
  const q = (p: number) => sorted[Math.floor(p * (n - 1))];
  const servant = xs.filter((x: any) => x.seasons >= T.servant.seasons && x.sApps >= T.servant.apps);
  const legend = xs.filter((x: any) => x.sc >= T.legend);
  const oneClub = legend.filter((x: any) => x.homegrown && x.retired && x.seasons >= T.oneClub.seasons && x.sApps >= T.oneClub.apps);
  const major = (x: any) => x.d1titles >= 1 || (x.cups ?? 0) >= 1 || x.tsAwards >= 3;
  const icon = legend.filter((x: any) => x.sc >= T.icon && major(x));
  const late = (arr: any[]) => arr.filter((x: any) => x.last > 60).length; // after the founding climb
  const lateN = late(xs);
  const pc = (k: number, d: number) => `${k} (${(100 * k / Math.max(1, d)).toFixed(1)} %)`;
  console.log(`${f}: score p50/p75/p90/p95/p99 = ${[0.5, 0.75, 0.9, 0.95, 0.99].map(q).join('/')}`);
  const per100 = (k: number) => N > 60 ? (100 * k / (N - 60)).toFixed(1) : '–';
  rows.push(`| ${N} | ${n} | ${pc(servant.length, n)} | ${pc(legend.length, n)} | ${pc(oneClub.length, n)} | ${pc(icon.length, n)} | ${per100(late(servant))} / ${per100(late(legend))} / ${per100(late(icon))} |`);
}
console.log('| Sæsoner | Tidl. seniorer | Club servant | Club legend | One-club legend | Icon | Pr. 100 sæsoner efter sæson 60: servant / legend / icon |');
console.log(rows.join('\n'));
