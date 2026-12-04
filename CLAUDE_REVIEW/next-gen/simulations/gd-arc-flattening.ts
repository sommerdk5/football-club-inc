// Next-gen game design (01-game-designer.md): where does the current arc flatten?
// Read-only use of the RC engine (d33e6e6). Never modifies game source or saves.
//
// Part A "arc": active-time run with the engine's own manager autopilot (sim.ts). Autopilot every
//   10 s until league-eligible, then once per matchday step (like simulateSeasonsCarry). Per
//   5-hour bucket: "novelty events" (senior promotions/titles, new best division, milestones
//   claimed incl. ls.*, youth trophies), decisions (actions that are NOT plain training), net/min,
//   cash hoard (minutes of net income in the bank). After Division 1: title share, relegations.
// Part B "journeys": calendar session patterns with the engine's offline path (reconcile, 2 h cap,
//   no matches offline). Snapshots at 10 active min, day 1, 7, 30, 90.
//
// Run from repo root:
//   npx tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json CLAUDE_REVIEW/next-gen/simulations/gd-arc-flattening.ts [arc|journeys|all] [seeds] [hours] [days]
// Output is printed; the run used in the report is saved in out/gd-arc-flattening.txt.
import { createGame, advance, reconcile, economy, count, clubStrength, leagueEligibility, matchSeconds, MILESTONES, stadiumPrice, facilityPrice, type Game } from '../../../artifacts/club-empire/game/engine';
import { autopilot } from '../../../artifacts/club-empire/game/sim';
import { OFFICES, officePrice, ownsOffice } from '../../../artifacts/club-empire/game/offices';

const [mode = 'all', seedsArg = '1,2,3,4', hoursArg = '150', daysArg = '90'] = process.argv.slice(2);
const SEEDS = seedsArg.split(',').map(Number);
const HOURS = Number(hoursArg);
const DAYS = Number(daysArg);

const youthTrophies = (g: Game) => (g.ls?.arc?.tro ?? []).filter(t => t[1] === 0 || t[1] === 1).reduce((n, t) => n + t[4], 0);
const youthTitles = (g: Game) => (g.ls?.arc?.tro ?? []).filter(t => t[1] === 0 && t[2] < 4).reduce((n, t) => n + t[4], 0);
const bestYouthDiv = (g: Game) => {
  const out: (number | '-')[] = [];
  for (let d = 0; d < 4; d++) { const b = (g.ls?.teams ?? []).filter(t => t.d === d && t.div >= 1).map(t => t.best); out.push(b.length ? Math.min(...b) : '-'); }
  return out.join('/');
};
// Structural fingerprint: anything other than player levels and cash. A change = a "decision".
const shape = (g: Game) => JSON.stringify([g.facilities, g.stadium, g.unlocked, g.players.length, g.players.map(p => p.department).join(''), (g as any).offices ?? null, g.claimed.length]);

function pilotCounted(g: Game, max = 40): { g: Game; train: number; other: number } {
  let train = 0, other = 0;
  for (let i = 0; i < max; i++) {
    const n = autopilot(g, 1);
    if (n === g) break;
    if (shape(n) === shape(g)) train++; else other++;
    g = n;
  }
  return { g, train, other };
}

function cheapestWant(g: Game) {
  const offLeft = OFFICES.filter(o => !ownsOffice(g, o.key)).map(o => officePrice(g, o.key));
  const stand = Math.min(...(['north', 'south', 'east', 'west'] as const).map(k => stadiumPrice(g, k)));
  return { offLeft: offLeft.length, stand, coach: facilityPrice(g, 'coaches') };
}

type Bucket = { h: number; novelty: number; decisions: number; train: number; net: number; hoard: number; div: number; seasons: number; titles: number; ytro: number };

function arc(seed: number) {
  let g = createGame(seed);
  let t = 0;
  const marks: Record<string, number> = {};
  const mark = (k: string) => { if (marks[k] === undefined) marks[k] = +(t / 3600).toFixed(2); };
  const buckets: Bucket[] = [];
  let b: Bucket = { h: 0, novelty: 0, decisions: 0, train: 0, net: 0, hoard: 0, div: 20, seasons: 0, titles: 0, ytro: 0 };
  const BUCKET = 5 * 3600;
  let prev = { claimed: g.claimed.length, best: g.league.best, season: g.league.season, ytro: 0 };
  // g.league.history is a ring of 120 seasons: count seasons via g.league.season and keep our own log.
  const log: { division: number; position: number; promoted: boolean; relegated: boolean }[] = [];
  let longestQuiet = 0, quietStart = 0, quietAfterD1 = 0, quietStartD1 = -1;
  while (t < HOURS * 3600) {
    const eligible = leagueEligibility(g).eligible;
    const step = eligible ? matchSeconds(g) : 10;
    const r = pilotCounted(g);
    g = r.g; b.train += r.train; b.decisions += r.other;
    g = advance(g, step); t += step;
    if (t >= 600) mark('10min');
    if (g.unlocked[4]) mark('senior-dept');
    if (eligible) mark('league-eligible');
    if (g.league.best <= 15) mark('div15');
    if (g.league.best <= 10) mark('div10');
    if (g.league.best <= 5) mark('div5');
    if (g.league.best <= 1) mark('div1');
    // novelty
    let nov = 0;
    if (g.claimed.length > prev.claimed) nov += g.claimed.length - prev.claimed;
    if (g.league.best < prev.best) nov++;
    const H = g.league.history;
    if (g.league.season > prev.season) {
      for (const s of H.slice(-(g.league.season - prev.season))) { log.push(s); b.seasons++; if (s.position === 1) { b.titles++; nov++; } if (s.promoted) nov++; }
    }
    const yt = youthTrophies(g);
    if (yt > prev.ytro) { b.ytro += yt - prev.ytro; nov += yt - prev.ytro; }
    b.novelty += nov;
    if (nov > 0) { longestQuiet = Math.max(longestQuiet, t - quietStart); quietStart = t; if (marks.div1 !== undefined) { if (quietStartD1 >= 0) quietAfterD1 = Math.max(quietAfterD1, t - quietStartD1); quietStartD1 = t; } }
    prev = { claimed: g.claimed.length, best: g.league.best, season: g.league.season, ytro: yt };
    if (t >= (buckets.length + 1) * BUCKET) {
      const e = economy(g);
      b.net = e.net; b.hoard = g.cash / Math.max(1, e.net); b.div = g.league.division; b.h = (buckets.length + 1) * 5;
      buckets.push(b);
      b = { h: 0, novelty: 0, decisions: 0, train: 0, net: 0, hoard: 0, div: 20, seasons: 0, titles: 0, ytro: 0 };
    }
  }
  const d1 = log.filter(s => s.division === 1);
  const d1Titles = d1.filter(s => s.position === 1).length;
  const d1Releg = d1.filter(s => s.relegated).length;
  const d1Pos = d1.length ? d1.reduce((n, s) => n + s.position, 0) / d1.length : NaN;
  return { seed, marks, buckets, g, d1Seasons: d1.length, d1Titles, d1Releg, d1Pos, longestQuiet, quietAfterD1, want: cheapestWant(g), ytitles: youthTitles(g) };
}

function runArc() {
  console.log(`# Part A: active-time arc, manager autopilot, ${HOURS} active hours, seeds ${SEEDS.join(',')}`);
  const all = SEEDS.map(arc);
  for (const r of all) {
    console.log(`\n== seed ${r.seed} ==`);
    console.log('marks (active hours):', JSON.stringify(r.marks));
    console.log(' hrs  div  seasons titles  novelty  decisions  train-actions  youthTro   net/min      hoard(min)');
    for (const b of r.buckets) console.log(`${String(b.h).padStart(4)} ${String(b.div).padStart(4)} ${String(b.seasons).padStart(8)} ${String(b.titles).padStart(6)} ${String(b.novelty).padStart(8)} ${String(b.decisions).padStart(10)} ${String(b.train).padStart(14)} ${String(b.ytro).padStart(9)} ${b.net.toFixed(0).padStart(10)} ${b.hoard.toFixed(0).padStart(14)}`);
    const e = economy(r.g);
    console.log(`Div1 seasons ${r.d1Seasons}, Div1 titles ${r.d1Titles}, relegated from Div1 ${r.d1Releg}, avg Div1 pos ${r.d1Pos.toFixed(2)}; youth titles ${r.ytitles}; youth best div (C/Y/T/A) ${bestYouthDiv(r.g)}`);
    console.log(`longest gap without a novelty event: ${(r.longestQuiet / 3600).toFixed(1)} h overall, ${(r.quietAfterD1 / 3600).toFixed(1)} h after Div 1`);
    console.log(`end: cash $${r.g.cash.toExponential(2)}, net $${e.net.toExponential(2)}/min, str ${clubStrength(r.g).toFixed(1)}, seniors ${count(r.g, 4)}, players ${count(r.g)}, offices left ${r.want.offLeft}, next stand $${r.want.stand.toExponential(2)} (= ${(r.want.stand / Math.max(1, e.net)).toFixed(1)} min of net), milestones ${r.g.claimed.filter(c => !c.startsWith('ls.')).length}/${MILESTONES.length} + ls ${r.g.claimed.filter(c => c.startsWith('ls.')).length}`);
  }
  // Aggregate pre/post Division 1 per-hour rates
  console.log('\n## Aggregate: per active hour, before vs. after Division 1 (all seeds)');
  for (const r of all) {
    const d1 = r.marks.div1;
    const pre = r.buckets.filter(b => d1 === undefined || b.h <= d1);
    const post = d1 === undefined ? [] : r.buckets.filter(b => b.h - 5 >= d1);
    const rate = (xs: Bucket[], f: (b: Bucket) => number) => xs.length ? (xs.reduce((n, b) => n + f(b), 0) / (xs.length * 5)).toFixed(2) : '-';
    console.log(`seed ${r.seed}: Div1 at ${d1 ?? 'never'} h | novelty/h pre ${rate(pre, b => b.novelty)} post ${rate(post, b => b.novelty)} | decisions/h pre ${rate(pre, b => b.decisions)} post ${rate(post, b => b.decisions)} | senior titles/h pre ${rate(pre, b => b.titles)} post ${rate(post, b => b.titles)} | youth trophies/h pre ${rate(pre, b => b.ytro)} post ${rate(post, b => b.ytro)}`);
  }
}

type Pattern = { name: string; sessionsPerDay: number; sessionMin: number };
const PATTERNS: Pattern[] = [
  { name: 'casual 3x10min', sessionsPerDay: 3, sessionMin: 10 },
  { name: 'regular 2x30min', sessionsPerDay: 2, sessionMin: 30 },
  { name: 'engaged 1x90min', sessionsPerDay: 1, sessionMin: 90 },
];

function journeys() {
  console.log(`\n# Part B: calendar journeys (offline via reconcile, 2 h cap, no matches offline), seed ${SEEDS[0]}, ${DAYS} days`);
  const snapDays = new Set([1, 7, 30, 90].filter(d => d <= DAYS));
  for (const p of PATTERNS) {
    let g = createGame(SEEDS[0]);
    let now = g.lastSeen;
    const awakeGap = (16 * 3600) / p.sessionsPerDay;
    console.log(`\n== ${p.name} (${p.sessionsPerDay * p.sessionMin} active min/day) ==`);
    console.log(' day  activeH  div best  seasons  seniors  players  youthTro  youthBest(C/Y/T/A)  claimed   net/min      cash');
    let printed10 = false;
    for (let day = 1; day <= DAYS; day++) {
      for (let s = 0; s < p.sessionsPerDay; s++) {
        const gap = s === 0 ? (8 * 3600 + awakeGap - p.sessionMin * 60) : awakeGap - p.sessionMin * 60;
        // The very first session starts at install: no offline time before it.
        if (day > 1 || s > 0) { now += gap * 1000; g = reconcile(g, now).game; }
        for (let tt = 0; tt < p.sessionMin * 60;) {
          const st = leagueEligibility(g).eligible ? 30 : 10;
          g = autopilot(g); g = advance(g, st); now += st * 1000; tt += st;
          if (!printed10 && g.activeSeconds >= 600) {
            printed10 = true;
            console.log(`  [10 active min] players ${count(g)}, depts open ${g.unlocked.filter(Boolean).length}, net $${economy(g).net.toFixed(2)}/min, cash $${g.cash.toFixed(0)}, claimed ${g.claimed.join(',')}`);
          }
        }
        g.lastSeen = now;
      }
      if (snapDays.has(day)) {
        const e = economy(g);
        console.log(`${String(day).padStart(4)} ${(g.activeSeconds / 3600).toFixed(1).padStart(8)} ${String(g.league.division).padStart(4)} ${String(g.league.best).padStart(4)} ${String(g.league.history.length).padStart(8)} ${String(count(g, 4)).padStart(8)} ${String(count(g)).padStart(8)} ${String(youthTrophies(g)).padStart(9)} ${bestYouthDiv(g).padStart(19)} ${String(g.claimed.length).padStart(8)} ${e.net.toExponential(2).padStart(10)} ${g.cash.toExponential(2).padStart(10)}`);
      }
    }
  }
}

const t0 = Date.now();
if (mode === 'arc' || mode === 'all') runArc();
if (mode === 'journeys' || mode === 'all') journeys();
console.log(`\nwall ${(Date.now() - t0) / 1000}s`);
