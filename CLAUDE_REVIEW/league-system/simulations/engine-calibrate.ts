// Calibration of the league prototype (no economy engine involved).
//  A) P(title / top-2 / bottom / bottom-2) per season as a function of r = own strength / division median.
//  B) Ladder climb with a fixed-strength team: 1 up/1 down vs 2 up/2 down.
// Run from repo root:
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/simulations/engine-calibrate.ts --bundle --platform=node --outfile=/var/tmp/cal.cjs && node /var/tmp/cal.cjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { createLeague, playMatchday, rounds, ladder, DEFAULT_LEAGUE_CONFIG, NEUTRAL_FACTORS, type LeagueConfig } from '../prototype/league';

const OUT = 'CLAUDE_REVIEW/league-system/simulations/engine-out';
mkdirSync(OUT, { recursive: true });
const md: string[] = ['# Kalibrering (engine-calibrate.ts)', ''];
const json: Record<string, unknown> = {};

// A) Position probabilities. Divisions = 1 so the team never moves; dept 0 (5v5 goal base) and dept 4 (senior goal base).
const ratios = [0.6, 0.8, 0.9, 1.0, 1.1, 1.2, 1.3, 1.4, 1.6, 1.8, 2.2];
const SEASONS = 2000;
json.positions = {};
for (const n of [6, 8, 10]) for (const dept of [0, 4]) {
  md.push(`## A) ${n} hold pr. gruppe, ${dept === 0 ? 'Children (goalBase 1,7)' : 'Senior (goalBase 1,35, uden løft)'} – ${SEASONS} sæsoner pr. celle`, '',
    '| r = styrke / divisionsmedian | P(mester) | P(top 2) | P(sidst) | P(sidste 2) | gns. placering |', '|---:|---:|---:|---:|---:|---:|');
  const rows: unknown[] = [];
  for (const r of ratios) {
    const cfg: LeagueConfig = { ...DEFAULT_LEAGUE_CONFIG, teamsPerGroup: n, divisions: [1, 1, 1, 1, 1], opponentMatch: 0, seniorGrowthCap: 1 };
    const L = createLeague(1000 + n * 10 + dept);
    L.cfg = cfg;
    const strength = r * ladder(cfg, dept, 1);
    const snap = { teams: [{ dept, index: 0, levels: [], override: strength }], factors: NEUTRAL_FACTORS, seniorLeagueOpen: true };
    const pos: number[] = [];
    for (let s = 0; s < SEASONS; s++) {
      for (let i = 0; i < rounds(cfg); i++) playMatchday(L, snap);
      const t = L.teams[`${dept}:0`]; pos.push(t.history[t.history.length - 1][2]);
      t.history.length = 0;
    }
    const p = (f: (x: number) => boolean) => pos.filter(f).length / pos.length;
    const row = { r, title: p(x => x === 1), top2: p(x => x <= 2), last: p(x => x === n), last2: p(x => x >= n - 1), avg: pos.reduce((a, b) => a + b, 0) / pos.length };
    rows.push(row);
    md.push(`| ${r.toFixed(1)} | ${(row.title * 100).toFixed(1)} % | ${(row.top2 * 100).toFixed(1)} % | ${(row.last * 100).toFixed(1)} % | ${(row.last2 * 100).toFixed(1)} % | ${row.avg.toFixed(2)} |`);
  }
  (json.positions as Record<string, unknown>)[`n${n}-d${dept}`] = rows;
  md.push('');
}

// B) Ladder climb with fixed strength in the real junior/senior ladders.
md.push('## B) Fast holdstyrke – sæsoner brugt pr. division (200 sæsoner, 8 hold/gruppe)', '');
json.climb = {};
const cases = [
  { dept: 0, label: 'Children, 5 div', strengths: [1.4, 2.0, 2.6, 3.2, 3.8] },
  { dept: 1, label: 'Youth, 10 div', strengths: [2.0, 3.0, 4.0, 4.6] },
  { dept: 4, label: 'Senior, 20 div (med engine-løft 0,6 og vækst)', strengths: [10, 30, 60, 100, 130] },
];
for (const c of cases) for (const [up, down] of [[1, 1], [2, 2]]) {
  md.push(`### ${c.label}, ${up} op / ${down} ned`, '', '| Styrke | bedste div | gns. div (sæson 51-200) | sæsoner til bedste | op/sæson | ned/sæson | mesterskaber/sæson |', '|---:|---:|---:|---:|---:|---:|---:|');
  for (const st of c.strengths) {
    const cfg: LeagueConfig = { ...DEFAULT_LEAGUE_CONFIG, promote: up, relegate: down };
    const L = createLeague(77 + st * 3 + up);
    const snap = { teams: [{ dept: c.dept, index: 0, levels: [], override: st }], factors: NEUTRAL_FACTORS, seniorLeagueOpen: true };
    const divs: number[] = [];
    let firstBest = 0, best = 99;
    for (let s = 0; s < 200; s++) {
      for (let i = 0; i < rounds(cfg); i++) playMatchday(L, snap);
      const t = L.teams[`${c.dept}:0`];
      divs.push(t.division);
      if (t.division < best) { best = t.division; firstBest = s + 1; }
    }
    const t = L.teams[`${c.dept}:0`].stats;
    const late = divs.slice(50);
    md.push(`| ${st} | ${best} | ${(late.reduce((a, b) => a + b, 0) / late.length).toFixed(1)} | ${firstBest} | ${(t.promotions / 200).toFixed(2)} | ${(t.relegations / 200).toFixed(2)} | ${(t.titles / 200).toFixed(2)} |`);
    (json.climb as Record<string, unknown>)[`${c.dept}-${up}-${st}`] = { best, firstBest, promotions: t.promotions, relegations: t.relegations, titles: t.titles, divs };
  }
  md.push('');
}
md.push('Ladder (median modstanderstyrke pr. division):', '');
for (let d = 0; d < 5; d++) md.push(`- ${['Children', 'Youth', 'Talent', 'Academy', 'Senior'][d]}: ` + Array.from({ length: DEFAULT_LEAGUE_CONFIG.divisions[d] }, (_, i) => DEFAULT_LEAGUE_CONFIG.divisions[d] - i).map(div => `D${div} ${ladder(DEFAULT_LEAGUE_CONFIG, d, div).toFixed(2)}`).join(', '));
writeFileSync(`${OUT}/calibration.md`, md.join('\n') + '\n');
writeFileSync(`${OUT}/calibration.json`, JSON.stringify(json));
console.log(md.join('\n'));
