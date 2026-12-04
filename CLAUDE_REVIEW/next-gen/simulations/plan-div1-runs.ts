// Plan 02, Part B: full-engine runs of the Division 1 variants (B0/V1/V2/V3) for free and paying
// profiles over several seeds. Reuses the unchanged RC 1.2.0 engine via CLAUDE_REVIEW/simulations/economy-lib.ts.
// Variants are applied as an overlay (see plan-div1-lib.ts). Offline settlement is the engine's own reconcile().
//
// One job:   tsx ... plan-div1-runs.ts job <variant> <profile> <seed> <hours>   (appends one JSON line to out/plan-div1-runs.jsonl)
// Batch:     node CLAUDE_REVIEW/next-gen/simulations/plan-div1-batch.mjs            (runs the full matrix, 4 in parallel)
// Report:    tsx ... plan-div1-report.ts > out/plan-div1-report.txt   (raw lines are stored gzipped: gunzip -k out/plan-div1-runs.jsonl.gz first)
// Profiles:
//   free    = managerPlus (engaged free player: autopilot + in-game sponsor + offices), active play
//   dolphin = free + 1 Elite pack (150 min, 79 DKK) every 10 active hours
//   whale   = free + 1 Empire pack (340 min, 179 DKK) every active hour
//   casual  = free play pattern, 4 x 15 min sessions per day with offline settlement between (1 active hour = 1 day)
import { appendFileSync, mkdirSync } from 'node:fs';
import {
  act, advance, createGame, economy, clubStrength, count, matchSeconds, leagueEligibility, stadiumCapacity, autopilot,
  offlineSettle, activeAdvance, emptyFlows, cashShopReferenceRate, calculateCashShopReward, CASH_SHOP_PACKS, OFFICES, ownsOffice,
  type Game, type Flows,
} from '../../simulations/economy-lib';
import { officeReason, officePrice } from '../../../artifacts/club-empire/game/offices';
import { sponsorReady } from '../../../artifacts/club-empire/game/engine';
import { divisionStrength } from '../../../artifacts/club-empire/game/engine';
import { VARIANTS, RivalPool, applyRivals, RIVAL_NAMES, expectedGoals, baselineField, emptyRow, type VariantKey, type PoolEvent } from './plan-div1-lib';

export type Profile = 'free' | 'dolphin' | 'whale' | 'casual';
const PRICE_DKK: Record<number, number> = { 0: 9, 1: 19, 2: 39, 3: 79, 4: 179 };

const youthTrophies = (g: Game) => (g.ls?.arc?.tro ?? []).filter(t => t[1] === 0 || t[1] === 1).reduce((n, t) => n + t[4], 0);
const shape = (g: Game) => JSON.stringify([g.facilities, g.stadium, g.unlocked, g.players.length, g.players.map(p => p.department).join(''), (g as any).offices ?? null, g.claimed.length]);

function managerPlusCounted(g: Game) {
  let decisions = 0, train = 0;
  if (sponsorReady(g)) { const r = act(g, { type: 'sponsor' }); if (r.game !== g) { g = r.game; decisions++; } }
  for (const o of OFFICES) {
    if (ownsOffice(g, o.key) || officeReason(g, o.key)) continue;
    if (g.cash >= officePrice(g, o.key) * 3) { const r = act(g, { type: 'office', key: o.key }); if (r.game !== g) { g = r.game; decisions++; } }
  }
  for (let i = 0; i < 40; i++) {
    const n = autopilot(g, 1);
    if (n === g) break;
    if (shape(n) === shape(g)) train++; else decisions++;
    g = n;
  }
  return { g, decisions, train };
}

export type SeasonRec = { h: number; season: number; division: number; position: number; promoted: boolean; relegated: boolean; window: boolean | null; pts: number; S: number; playoff?: 'op' | 'tabt-op' | 'holdt' | 'ned' };
export type HourSnap = [number, number, number, number, number, number, number, number, number]; // h, div, best, fans, capacity, strength, depts, stadium(0/1), youthTro
export type Bucket = { decisions: number; train: number; titles: number; top2: number; promotions: number; relegations: number; derbyWins: number; records: number; rivalEvents: number; legends: number; youthTro: number; matches: number };
const emptyBucket = (): Bucket => ({ decisions: 0, train: 0, titles: 0, top2: 0, promotions: 0, relegations: 0, derbyWins: 0, records: 0, rivalEvents: 0, legends: 0, youthTro: 0, matches: 0 });

export function runJob(variant: VariantKey, profile: Profile, seed: number, hours: number) {
  const V = VARIANTS[variant];
  let g = createGame(seed);
  if (V.configPatch) g = { ...g, config: { ...g.config, ...V.configPatch } };
  const pool = V.rivals ? new RivalPool(V.rivals, seed * 7919 + 17) : null;
  const step = matchSeconds(g);
  const stepsPerHour = 3600 / step;
  const clock = { now: seed };
  const f: Flows = emptyFlows();
  const seasons: SeasonRec[] = [];
  const hourly: HourSnap[] = [];
  const buckets: Bucket[] = [];
  let b = emptyBucket();
  const firsts: Record<string, number> = {};
  let spent = 0, packCash = 0, packs = 0, lastPackHour = -1, overlaySkipped = 0, overlayApplied = 0;
  let prevSeason = g.league.season, prevYT = 0, lastReportId = -1;
  // Records (senior league): best season points, biggest win margin, longest win streak.
  const rec = { pts: 0, margin: 0, streak: 0 };
  let streak = 0, seasonPts = 0;
  let windowNow: boolean | null = null;
  const poolEvents: Record<string, number> = {};
  for (let s = 1; s <= Math.round(hours * stepsPerHour); s++) {
    const hour = (s - 1) / stepsPerHour, h = Math.floor(hour);
    if (profile === 'dolphin' && h % 10 === 0 && h !== lastPackHour) { g = buy(g, 3); lastPackHour = h; }
    if (profile === 'whale' && h !== lastPackHour) { g = buy(g, 4); lastPackHour = h; }
    const r = managerPlusCounted(g); g = r.g; b.decisions += r.decisions; b.train += r.train;
    const retiring = new Set(g.players.filter(p => p.department === 4 && p.retiring).map(p => p.id));
    g = activeAdvance(g, step, f);
    if (profile === 'casual' && s % 3 === 0) g = offlineSettle(g, clock, 5.75 * 3600, f).game; else clock.now += step * 1000;
    // Match reports: derby wins and records.
    for (const rep of g.league.reports) {
      if (rep.id <= lastReportId) continue;
      lastReportId = rep.id; b.matches++;
      const won = rep.gf > rep.ga;
      seasonPts += won ? 3 : rep.gf === rep.ga ? 1 : 0;
      streak = won ? streak + 1 : 0;
      if (pool && rep.division === 1 && rep.opponent === RIVAL_NAMES[0] && won) b.derbyWins++;
      if (hour >= 10) {
        if (won && rep.gf - rep.ga > rec.margin) { rec.margin = rep.gf - rep.ga; b.records++; }
        if (streak > rec.streak) { rec.streak = streak; if (streak >= 5) b.records++; }
      } else { rec.margin = Math.max(rec.margin, won ? rep.gf - rep.ga : 0); rec.streak = Math.max(rec.streak, streak); }
    }
    for (const p of retiring) if (!g.players.some(x => x.id === p)) b.legends++;
    if (g.league.season > prevSeason) {
      const newOnes = g.league.history.slice(-(g.league.season - prevSeason));
      for (const hs of newOnes) {
        const title = hs.position === 1;
        seasons.push({ h: +(s / stepsPerHour).toFixed(2), season: hs.season, division: hs.division, position: hs.position, promoted: hs.promoted, relegated: hs.relegated, window: hs.division === 1 ? windowNow : null, pts: seasonPts, S: +clubStrength(g).toFixed(1) });
        if (hour >= 10 && seasonPts > rec.pts) { rec.pts = seasonPts; b.records++; } else if (hour < 10) rec.pts = Math.max(rec.pts, seasonPts);
        seasonPts = 0;
        if (hs.division === 1 && title) { b.titles++; if (firsts.title === undefined) firsts.title = +(s / stepsPerHour).toFixed(2); }
        if (hs.division === 1 && hs.position <= 2) b.top2++;
        if (hs.promoted) b.promotions++;
        if (hs.relegated) b.relegations++;
        if (pool) {
          const ev: PoolEvent[] = pool.step(hs.division === 1 && title);
          for (const e of ev) { poolEvents[e.kind] = (poolEvents[e.kind] ?? 0) + 1; if (g.league.division <= 2) b.rivalEvents++; }
          // Promotion playoff (V2/V3 rule): no. 2 in Division 2 meets no. 6 in Division 1 in one match.
          // The player's own Division 1 no. 6 must defend the place against Division 2's no. 2.
          const S = clubStrength(g);
          if (hs.division === 2 && hs.position === 2 && g.league.division === 2) {
            const div1 = pool.rivals.filter(x => x.inDiv1).sort((a, c) => a.q - c.q);
            const opp = divisionStrength(g, 1) * div1[1].q;
            const won = playoff(S, opp, pool.rng);
            seasons[seasons.length - 1].playoff = won ? 'op' : 'tabt-op';
            if (won) { g = setDivision(g, 1); b.promotions++; }
          } else if (hs.division === 1 && hs.position === 6) {
            const opp = divisionStrength(g, 2) * (0.9 + 0.2 * pool.rng()); // Div 2 no. 2, away at the Div 1 club (home edge ~ -10 %)
            const won = playoff(S, opp, pool.rng);
            seasons[seasons.length - 1].playoff = won ? 'holdt' : 'ned';
            if (!won) { g = setDivision(g, 2); b.relegations++; }
          }
        }
      }
      prevSeason = g.league.season;
      if (pool && g.league.division === 1) {
        if (g.league.round === 0) { g = applyRivals(g, pool); overlayApplied++; windowNow = !pool.peakActive; } else overlaySkipped++;
      }
    }
    const yt = youthTrophies(g); if (yt > prevYT) { b.youthTro += yt - prevYT; prevYT = yt; }
    const hh = s / stepsPerHour;
    if (!firsts.league && g.league.reports.length) firsts.league = +hh.toFixed(2);
    for (const d of [15, 10, 5, 2, 1]) if (firsts[`div${d}`] === undefined && g.league.best <= d) firsts[`div${d}`] = +hh.toFixed(2);
    if (Number.isInteger(hh)) {
      hourly.push([hh, g.league.division, g.league.best, Math.round(g.fans), stadiumCapacity(g), +clubStrength(g).toFixed(1), g.unlocked.filter(Boolean).length, g.stadiumOwned ? 1 : 0, yt]);
      buckets.push(b); b = emptyBucket();
    }
  }
  function playoff(S: number, opp: number, rng: () => number) {
    const pg = (l: number) => { const lim = Math.exp(-l); let k = 0, p = 1; do { k++; p *= rng(); } while (p > lim && k < 12); return k - 1; };
    const gf = pg(expectedGoals(S, opp)), ga = pg(expectedGoals(opp, S));
    if (gf !== ga) return gf > ga;
    return rng() < Math.max(0.4, Math.min(0.6, 0.5 + 0.1 * (S - opp) / Math.max(S, opp))); // penalties
  }
  function setDivision(x: Game, d: number): Game {
    // Rebuild a fresh field for the new division exactly like engine.makeOpponents (ladder field);
    // a Division 1 field is replaced by the rival pool right after this.
    const L = { ...x.league, division: d, best: Math.min(x.league.best, d) };
    const y = { ...x, league: L } as Game;
    const field = baselineField(divisionStrength(y, d), clubStrength(y), pool!.rng, y.config.opponentMatch).map((o, i) => ({ name: x.league.opponents[i]?.name ?? o.name, color: x.league.opponents[i]?.color ?? '#888888', strength: o.strength }));
    return { ...y, league: { ...L, opponents: field, table: [emptyRow(y.club.name, y.club.primary, true), ...field.map(o => emptyRow(o.name, o.color, false))] } } as Game;
  }
  function buy(x: Game, idx: number): Game {
    const rw = calculateCashShopReward(CASH_SHOP_PACKS[idx].identifier, cashShopReferenceRate(x))!;
    spent += PRICE_DKK[idx]; packCash += rw.cashAmount; packs++;
    return { ...x, cash: x.cash + rw.cashAmount, shopReceiptIds: [...x.shopReceiptIds, `plan-${packs}`] };
  }
  const earned = f.passiveIncome + f.matchNet + f.prize + f.claims + f.sponsor;
  return { variant, profile, seed, hours, firsts, seasons, hourly, buckets, spent, packs, packCash, paidShare: packCash / Math.max(1, earned), overlayApplied, overlaySkipped, poolEvents, endStrength: clubStrength(g), seniors: count(g, 4), netEnd: economy(g).net };
}

if (process.argv[2] === 'job') {
  const [, , , variant, profile, seed, hours] = process.argv;
  const t0 = Date.now();
  const r = runJob(variant as VariantKey, profile as Profile, Number(seed), Number(hours));
  const out = 'CLAUDE_REVIEW/next-gen/simulations/out';
  mkdirSync(out, { recursive: true });
  appendFileSync(`${out}/plan-div1-runs.jsonl`, JSON.stringify({ ...r, wall: (Date.now() - t0) / 1000 }) + '\n');
  const d1 = r.seasons.filter(x => x.division === 1);
  console.log(`${variant} ${profile} seed ${seed}: div1@${r.firsts.div1 ?? '-'}h, Div1 seasons ${d1.length}, titles ${d1.filter(x => x.position === 1).length}, releg ${d1.filter(x => x.relegated).length}, S_end ${r.endStrength.toFixed(1)}, overlay ${r.overlayApplied}/${r.overlaySkipped} skipped, wall ${(Date.now() - t0) / 1000}s`);
}
