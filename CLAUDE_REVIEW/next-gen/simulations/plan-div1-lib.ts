// Plan 02 (klubrejse og Division 1): shared model for the "winnable Division 1" variants.
// Pure analysis. Never modifies game code, config or saves. The variants are applied as an OVERLAY
// on top of the unchanged RC 1.2.0 engine:
//   - B0  baseline: nothing changed.
//   - V1  "loft-tuning": config only, opponentGrowthCap 1.6 -> 1.35 (global, affects every division).
//   - V2  "navngivne rivaler + titelvinduer": Division 1 opponents are a persistent pool of 7 named
//         clubs with lifecycles (normal -> storhed -> forfald, med kølevindue). Only the opponents' STRENGTH and
//         NAME are replaced at the start of a Division 1 season; the match engine, prize, money,
//         offline settlement and g.rng are untouched (the pool uses its own mulberry stream).
//         Plus a promotion PLAYOFF (rule in plan-div1-runs.ts): no. 2 in Division 2 meets no. 6 in Division 1
//         in one match (own RNG, engine match formula); the player's own Division 1 no. 6 must defend its place.
//   - V3  "rivaler, hård": V2 with a stronger field (dial to show the range).
// The overlay touches g.league.opponents/table only when a NEW Division 1 season starts (round 0),
// i.e. inside active play. reconcile() (offline) never plays matches, so offline is unchanged.
import { divisionStrength, type Game } from '../../../artifacts/club-empire/game/engine';

export type VariantKey = 'B0' | 'V1' | 'V2' | 'V3';
export type RivalParams = {
  /** Stature of each of the 7 clubs (index 0 = ærkerival), relative to the Division 1 ladder strength B1.
   *  Each club's quality mean-reverts toward its stature, so the pecking order is stable but not fixed. */
  stature: number[];
  /** Mean reversion per season and season-to-season noise (sd) on quality. */
  revert: number; sd: number;
  /** Golden age ("storhed"): quality band and duration in seasons. At most one club at a time. */
  peakLow: number; peakHigh: number; peakMin: number; peakMax: number;
  /** After a golden age ends: seasons without any new golden age (= guaranteed title window). */
  coolMin: number; coolMax: number;
  /** Chance per season that a golden age starts when none is running and the cooldown is over. */
  peakChance: number;
  /** After a player title: chance that the best rival starts a golden age next season (the challenger rises),
   *  overriding the cooldown. Makes title defences and dynasties harder than first titles. */
  challenger: number;
  /** In-season noise on each rival's strength (uniform +-). */
  noise: number;
};
export type Variant = { key: VariantKey; label: string; configPatch?: { opponentGrowthCap?: number; opponentMatch?: number }; rivals?: RivalParams };

export const RIVALS_V2: RivalParams = { stature: [0.92, 0.96, 0.86, 0.80, 0.74, 0.69, 0.65], revert: 0.35, sd: 0.035, peakLow: 1.12, peakHigh: 1.22, peakMin: 3, peakMax: 5, coolMin: 2, coolMax: 5, peakChance: 0.45, challenger: 0.5, noise: 0.05 };
export const RIVALS_V3: RivalParams = { stature: [0.98, 1.02, 0.94, 0.90, 0.86, 0.82, 0.78], revert: 0.35, sd: 0.035, peakLow: 1.15, peakHigh: 1.28, peakMin: 3, peakMax: 6, coolMin: 1, coolMax: 4, peakChance: 0.55, challenger: 0.7, noise: 0.05 };

export const VARIANTS: Record<VariantKey, Variant> = {
  B0: { key: 'B0', label: 'Baseline RC 1.2.0' },
  V1: { key: 'V1', label: 'Loft-tuning: opponentGrowthCap 1.6 -> 1.35 (kun config)', configPatch: { opponentGrowthCap: 1.35 } },
  V2: { key: 'V2', label: 'Navngivne Div 1-rivaler m. livscyklus + titelvinduer', rivals: RIVALS_V2 },
  V3: { key: 'V3', label: 'Rivaler, hård indstilling (dial)', rivals: RIVALS_V3 },
};

export function mulberry(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Fictitious names in the engine's own town/suffix style (no real clubs). Index 0 = ærkerival.
export const RIVAL_NAMES = ['Kingsbridge Albion', 'Harbor Rovers', 'Redcliff City', 'Oakfield United', 'Northgate Athletic', 'Bayview Wanderers', 'Crownhill Rangers'];
export const RIVAL_COLORS = ['#D7263D', '#2E86DE', '#C1292E', '#1B998B', '#6A4C93', '#00A6A6', '#E9B44C'];

export type Phase = 'normal' | 'storhed' | 'forfald';
export type Rival = { name: string; color: string; stature: number; q: number; phase: Phase; left: number; inDiv1: boolean; titles: number };
export type PoolEvent = { kind: 'peak-start' | 'peak-end' | 'challenger' | 'window-open' | 'rival-down' | 'rival-up'; name: string };

/** Persistent rival pool. 7 clubs, 6 in Division 1; most seasons the weakest drops to "Division 2" and the
 *  7th comes back, so rivals have careers (rise, golden age, decline, relegation, comeback). */
export class RivalPool {
  rivals: Rival[];
  rng: () => number;
  cool: number;
  constructor(public p: RivalParams, seed: number) {
    this.rng = mulberry(seed ^ 0x51ed270b);
    this.rivals = RIVAL_NAMES.map((name, i) => ({ name, color: RIVAL_COLORS[i], stature: p.stature[i], q: p.stature[i], phase: 'normal' as Phase, left: 0, inDiv1: i < 6, titles: 0 }));
    this.cool = 1 + Math.floor(this.rng() * 3);
  }
  u(a: number, b: number) { return a + (b - a) * this.rng(); }
  gauss() { return Math.sqrt(-2 * Math.log(1 - this.rng())) * Math.cos(2 * Math.PI * this.rng()); }
  get peakActive() { return this.rivals.some(r => r.phase === 'storhed'); }
  get peakClub() { return this.rivals.find(r => r.phase === 'storhed'); }
  private startPeak(r: Rival, len?: number) {
    r.phase = 'storhed'; r.q = this.u(this.p.peakLow, this.p.peakHigh);
    r.left = len ?? this.p.peakMin + Math.floor(this.rng() * (this.p.peakMax - this.p.peakMin + 1));
    if (!r.inDiv1) { const w = this.rivals.filter(x => x.inDiv1).sort((a, b) => a.q - b.q)[0]; w.inDiv1 = false; r.inDiv1 = true; }
  }
  /** Advance one season. `playerTitle` = the player won the previous Division 1 title. */
  step(playerTitle: boolean, rivalChampion?: string): PoolEvent[] {
    const ev: PoolEvent[] = [];
    const p = this.p;
    const hadPeak = this.peakActive;
    for (const r of this.rivals) {
      if (r.phase === 'storhed') {
        r.q *= this.u(0.98, 1.02);
        if (--r.left <= 0) { r.phase = 'forfald'; r.left = 2; r.q = r.stature + 0.08; ev.push({ kind: 'peak-end', name: r.name }); this.cool = p.coolMin + Math.floor(this.rng() * (p.coolMax - p.coolMin + 1)); }
      } else {
        const target = r.phase === 'forfald' ? r.stature - 0.08 : r.stature;
        r.q = r.q + p.revert * (target - r.q) + p.sd * this.gauss();
        if (r.phase === 'forfald' && --r.left <= 0) r.phase = 'normal';
      }
    }
    if (!this.peakActive) {
      if (playerTitle && this.rng() < p.challenger) {
        const c = [...this.rivals].filter(r => r.phase === 'normal').sort((a, b) => b.q - a.q)[0];
        if (c) { this.startPeak(c, p.peakMin); ev.push({ kind: 'challenger', name: c.name }); }
      } else if (this.cool > 0) this.cool--;
      else if (this.rng() < p.peakChance) {
        // Usually one of the big clubs, sometimes an outsider.
        const cand = [...this.rivals].filter(r => r.phase === 'normal').sort((a, b) => b.q - a.q);
        const c = cand[this.rng() < 0.7 ? Math.floor(this.rng() * Math.min(3, cand.length)) : Math.floor(this.rng() * cand.length)];
        if (c) { this.startPeak(c); ev.push({ kind: 'peak-start', name: c.name }); }
      }
    }
    if (hadPeak && !this.peakActive) ev.push({ kind: 'window-open', name: '' });
    if (rivalChampion) { const r = this.rivals.find(x => x.name === rivalChampion); if (r) r.titles++; }
    // Promotion/relegation among the rivals: weakest Div 1 rival down, the one outside comes back.
    const inn = this.rivals.filter(r => r.inDiv1 && r.phase !== 'storhed').sort((a, b) => a.q - b.q)[0];
    const out = this.rivals.find(r => !r.inDiv1);
    if (inn && out && this.rng() < 0.5) { inn.inDiv1 = false; out.inDiv1 = true; ev.push({ kind: 'rival-down', name: inn.name }, { kind: 'rival-up', name: out.name }); }
    return ev;
  }
  /** The 6 Division 1 rivals as engine opponents for this season. */
  opponents(B1: number) {
    return this.rivals.filter(r => r.inDiv1).map(r => ({ name: r.name, color: r.color, strength: B1 * r.q * this.u(1 - this.p.noise, 1 + this.p.noise) }));
  }
}

export const emptyRow = (name: string, color: string, club: boolean) => ({ name, color, club, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 });

/** Replace the opponents of a freshly started Division 1 season. Returns a new Game (input untouched). */
export function applyRivals(g: Game, pool: RivalPool): Game {
  const B1 = divisionStrength(g, 1);
  const opps = pool.opponents(B1);
  // Fixture order shuffled with the pool's own RNG.
  for (let i = opps.length - 1; i > 0; i--) { const j = Math.floor(pool.rng() * (i + 1)); [opps[i], opps[j]] = [opps[j], opps[i]]; }
  const table = [emptyRow(g.club.name, g.club.primary, true), ...opps.map(o => emptyRow(o.name, o.color, false))];
  return { ...g, league: { ...g.league, opponents: opps, table } } as Game;
}

// ---------------------------------------------------------------------------
// Fast season model (Part A curve). The two formulas are COPIED from engine.ts
// (expectedGoals is not exported); keep in sync: engine.ts `expectedGoals`, `poisson`, `sortTable`.
// ---------------------------------------------------------------------------
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
export const expectedGoals = (a: number, b: number) => clamp(1.35 * Math.pow(a / Math.max(0.05, b), 0.9), 0.08, 6);
function poisson(r: () => number, lambda: number) { const limit = Math.exp(-lambda); let k = 0, p = 1; do { k++; p *= r(); } while (p > limit && k < 12); return k - 1; }
type R = { club: boolean; name: string; pts: number; gf: number; ga: number };
/** One 12-round season like engine.playMatchday. Returns the player's position (1..7) and table. */
export function quickSeason(S: number, opps: { name: string; strength: number }[], r: () => number) {
  const rows: R[] = [{ club: true, name: 'YOU', pts: 0, gf: 0, ga: 0 }, ...opps.map(o => ({ club: false, name: o.name, pts: 0, gf: 0, ga: 0 }))];
  const rec = (row: R, f: number, a: number) => { row.gf += f; row.ga += a; row.pts += f > a ? 3 : f === a ? 1 : 0; };
  for (let round = 0; round < 12; round++) {
    const oi = round % opps.length, opp = opps[oi];
    const gf = poisson(r, expectedGoals(S, opp.strength)), ga = poisson(r, expectedGoals(opp.strength, S));
    rec(rows[0], gf, ga); rec(rows[oi + 1], ga, gf);
    const rest = opps.map((o, i) => ({ o, i })).filter(x => x.i !== oi);
    for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    for (let i = 0; i < rest.length; i += 2) {
      const a = rest[i], b = rest[i + 1] ?? rest[(i + 2) % rest.length];
      const ag = poisson(r, expectedGoals(a.o.strength, b.o.strength)), bg = poisson(r, expectedGoals(b.o.strength, a.o.strength));
      rec(rows[a.i + 1], ag, bg);
      if (rest[i + 1]) rec(rows[b.i + 1], bg, ag);
    }
  }
  const sorted = [...rows].sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || Number(b.club) - Number(a.club));
  return { pos: sorted.findIndex(x => x.club) + 1, winner: sorted[0].name };
}
/** Baseline Division 1 field exactly as engine.makeOpponents (base = max(B1, 0.6 S)). */
export function baselineField(B1: number, S: number, r: () => number, opponentMatch = 0.6) {
  const base = Math.max(B1, S * opponentMatch), n = 6;
  return Array.from({ length: n }, (_, i) => ({ name: `O${i}`, strength: base * (0.7 + 0.6 * (i / (n - 1))) * (0.92 + r() * 0.16) }));
}
