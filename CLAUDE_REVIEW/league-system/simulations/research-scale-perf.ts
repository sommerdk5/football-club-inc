// R3: synthetic scale test at 10 / 25 / 41 / 60 club teams for every structure option.
// Fixed rosters (no economy), so it isolates the league structure: titles per team-season, blocked promotions,
// matchday list length (raw vs collapsed), µs per matchday and state size. Node only – no iPhone measured.
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/simulations/research-scale-perf.ts --bundle --platform=node --outfile=/var/tmp/fci-r3/perf.cjs && node /var/tmp/fci-r3/perf.cjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { createLeague, playMatchday, rounds, serializedSize, type ClubSnapshot, type LeagueState } from './research-scale-league';
import { ruleConfig, collapsedRows } from './research-scale-lib';

const OUT = 'CLAUDE_REVIEW/league-system/simulations/research-scale-out';
mkdirSync(OUT, { recursive: true });
const SIZES = [10, 25, 41, 60];
const RULESET = ['cap3', 'nocap', 'par', 'div2', 'devbottom', 'dev', 'dev2ff', 'par3dev', 'par3devt1'];
const SEASONS = 120; // = 100 active hours with 6-team groups (10 matchdays x 5 min)
const LONG = 1200;   // = 1.000 active hours
const CAPLVL = [3, 6, 10, 15], ENTRY = [1, 3, 6, 10];

function clubTeams(n: number): ClubSnapshot['teams'] {
  // Senior + (n-1) junior teams; the remainder goes to Academy first (the real overflow department).
  const per = [0, 0, 0, 0], order = [3, 0, 1, 2];
  for (let k = 0; k < n - 1; k++) per[order[k % 4]]++;
  const teams: ClubSnapshot['teams'] = [];
  const fmt = [5, 8, 11, 11];
  for (let d = 0; d < 4; d++) for (let i = 0; i < per[d]; i++) {
    // A: all capped; later teams a little weaker (one level per two teams, never below entry).
    const top = Math.max(ENTRY[d], CAPLVL[d] - Math.floor(i / 2));
    teams.push({ dept: d, index: i, levels: Array.from({ length: fmt[d] + 3 }, (_, j) => Math.max(ENTRY[d], top - (j % 2))) });
  }
  teams.push({ dept: 4, index: 0, levels: Array(18).fill(60) });
  return teams;
}

// Approximate `ls` bytes for teams + groups using the field set of 05 (league-schema.ts): what a team/group costs.
function lsEstimate(L: LeagueState) {
  const teams = Object.values(L.teams).map((t, k) => ({
    id: k + 1, d: t.dept, s: t.index, c: 1, cm: t.created, div: t.division, best: t.stats.best,
    row: [0, 0, 0, 0, 0], form: 'WWDLW', tot: [t.stats.w, t.stats.d, t.stats.l, t.stats.gf, t.stats.ga], fo: [t.stats.forfeits, 0],
    stk: [t.stats.streak, t.stats.unbeaten, t.stats.bestStreak, t.stats.bestUnbeaten], ttl: [t.stats.titles, t.stats.promotions, t.stats.relegations],
    hist: t.history.slice(-20).map(h => [h[0], h[1], h[2], 5, 2, 3, h[4], h[5], h[6]]), top: t.history.slice(0, 3).map(h => [h[0], h[1], h[2], 5, 2, 3, h[4], h[5], h[6]]),
  }));
  const divs = L.groups.map(g => ({ d: g.dept, div: g.division, grp: g.index, m: g.slots.map((s, i) => (s.teamId ? 1 : -(i + 1))), r: g.slots.flatMap(s => [s.row.w, s.row.d, s.row.l, s.row.gf, s.row.ga]) }));
  return { teams: JSON.stringify(teams).length, divs: JSON.stringify(divs).length };
}

type Row = Record<string, number | string>;
const rows: Row[] = [];
const md: string[] = ['# R3 – syntetisk skalatest (faste trupper, ingen økonomi)', '',
  `Node ${process.version}, container med 4 vCPU (V8 JIT). **Ingen iPhone er målt.** Hold fordelt Senior 1 + juniorer jævnt, rest til Academy først.`,
  `Titler/holdsæson og blokeringer er målt over ${SEASONS} sæsoner (= 100 aktive timer med 6-holdsgrupper) efter 5 sæsoners opvarmning. Størrelser efter ${LONG} sæsoner (= 1.000 t).`, '',
  '| Hold | Regel | Spiller i liga (stige/dev) | Grupper | Kampe simuleret/kampdag | µs/kampdag | µs sæsonskifte | maks µs | Titler/holdsæson stige | Titler/holdsæson dev | A-titler/100 t | B+-titler i stigen/100 t | Dev-titler/100 t | Blokeret/100 t | Rækker rå (gns/maks) | Rækker sammenfoldet (gns/maks) | State JSON 100 t | State JSON 1.000 t | ls-estimat hold+grupper 1.000 t |',
  '|---:|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|---:|---:|---:|'];
for (const n of SIZES) for (const rule of RULESET) {
  const cfg = ruleConfig(rule);
  const snap: ClubSnapshot = { teams: clubTeams(n), factors: { coachRatio: 1.5, pitch: 3, clubhouse: 3, equipmentRatio: 1 }, seniorLeagueOpen: true };
  const L = createLeague(7, cfg);
  const R = rounds(cfg);
  const seen = new Set<string>();
  for (let i = 0; i < R * 5; i++) for (const l of playMatchday(L, snap)) seen.add(l.teamId); // warm-up: debuts happen here
  const c0 = { ...L.counters };
  const normal: number[] = [], boundary: number[] = [];
  let rawSum = 0, rawMax = 0, colSum = 0, colMax = 0, k = 0;
  for (let s = 0; s < SEASONS; s++) for (let r = 0; r < R; r++) {
    const a = process.hrtime.bigint();
    const lines = playMatchday(L, snap);
    const us = Number(process.hrtime.bigint() - a) / 1000;
    (r === R - 1 ? boundary : normal).push(us);
    const c = collapsedRows(L, lines, seen);
    rawSum += lines.length; rawMax = Math.max(rawMax, lines.length); colSum += c.rows; colMax = Math.max(colMax, c.rows); k++;
  }
  const c1 = { ...L.counters }, d = (key: keyof typeof c1) => c1[key] - c0[key];
  const bytes100 = serializedSize(L);
  for (let i = 0; i < R * (LONG - SEASONS - 5); i++) playMatchday(L, snap);
  const bytes1000 = serializedSize(L), est = lsEstimate(L);
  const avg = (x: number[]) => x.reduce((p, c) => p + c, 0) / x.length;
  const reg = Object.values(L.teams).filter(t => t.registered);
  const row: Row = {
    teams: n, rule, main: reg.filter(t => t.tier === 'main').length, dev: reg.filter(t => t.tier === 'dev').length, groups: L.groups.length,
    matches: L.groups.length * cfg.teamsPerGroup / 2, us: +avg(normal).toFixed(1), usBoundary: +avg(boundary).toFixed(1), usMax: Math.round(Math.max(...normal, ...boundary)),
    tpsMain: +(d('titles') - d('titlesDev')) / Math.max(1, d('mainTeamSeasons')), tpsDev: d('devTeamSeasons') ? d('titlesDev') / d('devTeamSeasons') : 0,
    titlesA: d('titlesA'), titlesBC: d('titlesBC'), titlesDev: d('titlesDev'), blocked: d('blocked'), noPromotion: d('noPromotion'),
    rawAvg: +(rawSum / k).toFixed(1), rawMax, colAvg: +(colSum / k).toFixed(1), colMax, bytes100, bytes1000, lsTeams: est.teams, lsDivs: est.divs,
  };
  rows.push(row);
  md.push(`| ${n} | ${rule} | ${row.main}/${row.dev} | ${row.groups} | ${row.matches} | ${row.us} | ${row.usBoundary} | ${row.usMax} | ${(row.tpsMain as number).toFixed(2)} | ${row.dev ? (row.tpsDev as number).toFixed(2) : '–'} | ${row.titlesA} | ${row.titlesBC} | ${row.titlesDev} | ${row.blocked} | ${row.rawAvg} / ${rawMax} | ${row.colAvg} / ${colMax} | ${(bytes100 / 1024).toFixed(1)} KB | ${(bytes1000 / 1024).toFixed(1)} KB | ${((est.teams + est.divs) / 1024).toFixed(1)} KB |`);
}
md.push('', 'Note: "State JSON" er prototypens hele LeagueState (inkl. config, 60 events og sidste kampdags linjer), ikke `ls`-skemaet fra 05. "ls-estimat" serialiserer kun hold (05-felter, højst 20 sæsoners historik for stigehold som i 05, 10 for Development-hold) og aktuelle grupper; karrierer/alumner/HoF skalerer med spillere, ikke hold, og er udeladt.', '');
writeFileSync(`${OUT}/perf.md`, md.join('\n') + '\n');
writeFileSync(`${OUT}/perf.json`, JSON.stringify(rows));
console.log(md.join('\n'));
