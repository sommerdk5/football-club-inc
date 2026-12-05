// FINAL (plan/13) item 5: individual birthdays - rule check (no economy). Birthday matchday bd(id) = 1 + h(seed,id) mod 12,
// counted in PLAYED shared-clock matchdays of the club year (matches/youth matchdays never run offline). Club year = 12
// shared matchdays before a Senior side exists; = Senior season afterwards (the year in which the Senior league starts
// lasts until its first season end). Checks: exactly one ageing per club year, no double ageing at migration, gaps.
//   tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json CLAUDE_REVIEW/next-gen/simulations/final-birthdays.ts
const h32 = (a: number, b: number) => { let x = (Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x27d4eb2f, 0xc2b2ae35)) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d) >>> 0; x ^= x >>> 12; return (x >>> 0) / 4294967296; };
const bd = (seed: number, id: number) => 1 + Math.floor(h32(seed * 7 + 3, id) * 12);
function mulberry(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
type Rule = 'naive' | 'skipMigYear' | 'oldSeasonEnd';
// One save: youth-only years (12 md), Senior league starts after `youthMd` matchdays (mid-year), migration (old rule ->
// birthdays) after `migMd` matchdays (or never), players join/leave over time. Returns per-player ageing log.
function simulate(seed: number, rule: Rule, youthMd: number, migMd: number | null, totalMd: number) {
  const rng = mulberry(seed * 977 + 1);
  type P = { id: number; joinMd: number; leaveMd: number; ages: number[] };
  const ps: P[] = []; let nextId = 1;
  for (let i = 0; i < 40; i++) ps.push({ id: nextId++, joinMd: 0, leaveMd: Infinity, ages: [] });
  let yearStart = 0, yearIdx = 0; const yearBounds: [number, number][] = [];
  let seniorStart: number | null = null;
  const isNew = (md: number) => migMd === null || md > migMd; // the new version runs from matchday migMd+1
  let migYear = -1;
  for (let md = 1; md <= totalMd; md++) {
    if (seniorStart === null && md > youthMd) seniorStart = md - 1;
    // joins / leaves (recruits and departures through the year)
    if (rng() < 0.25) ps.push({ id: nextId++, joinMd: md, leaveMd: Infinity, ages: [] });
    for (const p of ps) if (p.leaveMd === Infinity && p.joinMd < md && rng() < 0.004) p.leaveMd = md;
    const i = md - yearStart; // index of this matchday in the club year (1..)
    if (migMd !== null && md === migMd + 1) migYear = yearIdx;
    const birthdays = isNew(md) && rule !== 'oldSeasonEnd' && !(rule === 'skipMigYear' && yearIdx === migYear);
    if (birthdays) for (const p of ps) if (p.joinMd < md && md <= p.leaveMd && i === bd(seed, p.id)) p.ages.push(md);
    // club-year end
    const seniorOn = seniorStart !== null;
    const yearEnds = seniorOn ? (md - seniorStart!) % 12 === 0 : i === 12;
    if (yearEnds) {
      // old rule (before migration, or rule oldSeasonEnd): everyone present ages at the season end
      if (!isNew(md) || rule === 'oldSeasonEnd') for (const p of ps) if (p.joinMd < md && md <= p.leaveMd) p.ages.push(md);
      yearBounds.push([yearStart, md]); yearStart = md; yearIdx++;
    }
  }
  return { ps, yearBounds, migYear };
}
const rows: string[] = [];
const S = (seed: number, rule: Rule, youthMd: number, migMd: number | null) => {
  const { ps, yearBounds } = simulate(seed, rule, youthMd, migMd, 12 * 60);
  let double = 0, zero = 0, years = 0, minGap = Infinity, maxGap = 0, ages = 0, short = 0; const hist = Array(13).fill(0);
  for (const p of ps) {
    for (const [a, b] of yearBounds) { if (p.joinMd > a || p.leaveMd <= b) continue; years++; const n = p.ages.filter(x => x > a && x <= b).length; if (n >= 2) double++; if (n === 0) zero++; }
    for (let k = 1; k < p.ages.length; k++) { const gap = p.ages[k] - p.ages[k - 1]; if (gap < 12) short++; minGap = Math.min(minGap, gap); maxGap = Math.max(maxGap, gap); }
    ages += p.ages.length; hist[bd(seed, p.id)]++;
  }
  const longest = Math.max(...yearBounds.map(([a, b]) => b - a));
  return { double, zero, years, minGap, maxGap, longest, hist, short };
};
const fmt = (x: number) => Number.isFinite(x) ? x.toFixed(1) : '–';
console.log('| Scenarie | regel | spillerår (fuldt år i klubben) | år med 2 aldringer | dobbeltaldring (< 12 kampdage mellem to aldringer) | år uden aldring (migrationsåret) | korteste / længste interval mellem aldringer (kampdage) | længste klubår (kampdage) |');
console.log('|---|---|---|---|---|---|---|---|');
const scen: [string, number, number | null][] = [['ny save: 30 ungdomskampdage, så senior midt i året', 30, null], ['ny save: senior efter 7 kampdage', 7, null], ['ny save: senior efter 54 kampdage', 54, null],
  ['migration midt i seniorsæson (md 5 af 12)', 0, 12 * 20 + 5], ['migration lige før sæsonslut (md 11)', 0, 12 * 20 + 11], ['migration lige efter sæsonslut (md 0)', 0, 12 * 20], ['migration af ungdomssave (ingen senior)', 1e9, 12 * 3 + 7]];
for (const [lab, y, m] of scen) for (const rule of (m === null ? ['naive'] : ['naive', 'skipMigYear']) as Rule[]) {
  const agg = { double: 0, zero: 0, years: 0, minGap: Infinity, maxGap: 0, longest: 0, short: 0 };
  for (let seed = 1; seed <= 20; seed++) { const r = S(seed, rule, y, m); agg.double += r.double; agg.short += r.short; agg.zero += r.zero; agg.years += r.years; agg.minGap = Math.min(agg.minGap, r.minGap); agg.maxGap = Math.max(agg.maxGap, r.maxGap); agg.longest = Math.max(agg.longest, r.longest); }
  console.log(`| ${lab} | ${m === null ? 'fødselsdage fra start' : rule === 'naive' ? 'fødselsdage straks ved migration' : 'migrationsåret tæller som ældet (fødselsdage fra næste klubår)'} | ${agg.years} | ${agg.double} | ${agg.short} | ${agg.zero} | ${fmt(agg.minGap)} / ${fmt(agg.maxGap)} | ${agg.longest} |`);
}
// birthday spread for sequential ids (uniformity over the 12 matchdays)
const hist = Array(13).fill(0); for (let seed = 1; seed <= 20; seed++) for (let id = 1; id <= 3000; id++) hist[bd(seed, id)]++;
const tot = hist.reduce((a, b) => a + b, 0); console.log(`\nFødselsdagsfordeling (20 seeds x 3.000 fortløbende id'er): ${hist.slice(1).map(x => (x / tot * 100).toFixed(1) + ' %').join(' / ')}`);
