// L3 age profile (round 3, flag squad.ageProfile). Pure, no React Native: game/league-squad-r3.check.ts
// tests it headlessly against the engine. Display only, computed from existing save data.
//
// Engine rules (game/engine.ts seasonCareers, called once at every SENIOR season end):
//  1. seniors with `retiring` (announced) leave;
//  2. every other senior turns one year older and announces retirement with
//     retirementChance(age) (config.retirementRisk from config.retirementFromAge; the last value
//     is 1). An announced senior plays one more season and leaves at the next season end.
// So, counted in senior season ends from now (k = 1 is the end of the current season):
//  - an announced senior leaves at k = 1 (certain);
//  - anyone else can leave at the earliest at k = 2, and leaves by k with probability
//    1 - Π_{j=1..k-1} (1 - retirementChance(age + j));
//  - "certain" when that product is 0 (an age with chance 1 is reached in time), "possible" when > 0.
// Only the CURRENT seniors are counted (no promotions, sales or releases are assumed).
import { retirementChance, seniorAge, type Game, type Player } from '@/game/engine';

export const AGE_HORIZONS = [1, 3, 5] as const;
export type AgeHorizon = (typeof AGE_HORIZONS)[number];

export type HorizonRow = {
  seasons: AgeHorizon;
  /** Leave by then for sure: announced, or an age with retirement chance 1 is reached in time. */
  certain: number;
  /** Mean number leaving by then (certain + sum of the other probabilities). */
  expected: number;
  /** Everyone who can leave by then (certain + chance > 0). */
  possible: number;
};

export type AgeProfile = {
  seniors: number;
  announced: number;
  /** Seniors below / from the age at which retirement becomes possible, and the oldest age. */
  under: number; veterans: number; oldest: number | null;
  /** config.retirementFromAge and the first age with chance 1 (announce, then one last season). */
  fromAge: number; lastAge: number;
  rows: HorizonRow[];
};

/** Probability that senior `p` has left the club after `k` more senior season ends (engine rules above). */
export function leaveProbability(g: Game, p: Player, k: number): number {
  if (p.department !== 4 || k < 1) return 0;
  if (p.retiring) return 1;
  const age = seniorAge(g, p);
  let stay = 1;
  for (let j = 1; j <= k - 1; j++) stay *= 1 - retirementChance(g, age + j);
  return 1 - stay;
}

/** First age at which the engine's retirement chance is 1. */
export function certainAge(g: Game): number {
  const risk = g.config.retirementRisk;
  const i = risk.findIndex((r) => r >= 1);
  return g.config.retirementFromAge + (i < 0 ? risk.length - 1 : i);
}

export function ageProfile(g: Game): AgeProfile {
  const seniors = g.players.filter((p) => p.department === 4);
  const fromAge = g.config.retirementFromAge;
  const rows = AGE_HORIZONS.map((k): HorizonRow => {
    let certain = 0, expected = 0, possible = 0;
    for (const p of seniors) {
      const q = leaveProbability(g, p, k);
      // Floating products of (1 - 1) are exactly 0, so q === 1 is exact for "certain".
      if (q >= 1) certain++;
      if (q > 0) possible++;
      expected += q;
    }
    return { seasons: k, certain, expected, possible };
  });
  const ages = seniors.map((p) => seniorAge(g, p));
  return {
    seniors: seniors.length,
    announced: seniors.filter((p) => p.retiring).length,
    under: ages.filter((a) => a < fromAge).length,
    veterans: ages.filter((a) => a >= fromAge).length,
    oldest: ages.length ? Math.max(...ages) : null,
    fromAge, lastAge: certainAge(g), rows,
  };
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const horizonLabel = (k: number) => (k === 1 ? 'After this season' : `Within ${k} seasons`);

/** Expected value as shown: whole number with "≈", never below the certain count. */
export function expectedText(r: HorizonRow): string {
  const extra = r.expected - r.certain;
  if (extra < 0.05) return String(r.certain);
  return `≈ ${Math.max(r.certain, Math.round(r.expected))}`;
}

/** One-line summary for the collapsed header. */
export function ageSummary(a: AgeProfile): string {
  if (a.seniors === 0) return 'No seniors yet';
  const [r1, r3, r5] = a.rows;
  return `Retiring: ${r1.certain} after this season · ${expectedText(r3)} within 3 seasons · ${expectedText(r5)} within 5`;
}

/** The summary for VoiceOver: "about 4" instead of "≈ 4" (read as "almost equal to"). */
export const ageSummaryA11y = (a: AgeProfile) => ageSummary(a).replace(/≈ /g, 'about ').replace(/ · /g, ', ');

/** Row detail: certain / expected / possible, honest about chance. */
export function rowText(r: HorizonRow): string {
  const extra = r.possible - r.certain;
  if (extra === 0) return `${plural(r.certain, 'senior')} certain`;
  return `${r.certain} certain · ${expectedText(r)} expected · up to ${r.possible}`;
}

export function rowA11y(r: HorizonRow): string {
  const extra = r.possible - r.certain;
  return `${horizonLabel(r.seasons)}: ${plural(r.certain, 'senior')} certain to retire${extra ? `, about ${Math.max(r.certain, Math.round(r.expected))} expected, at most ${r.possible}` : ''}.`;
}

/** The rule in one line, from the engine config (never hard-coded ages). */
export const ruleText = (a: AgeProfile) =>
  `From age ${a.fromAge} a senior may announce retirement at season end; at ${a.lastAge} it is certain. They play one more season, then leave. Certain = already announced or reaching ${a.lastAge} in time. Expected = average from the game's odds; the real number can differ. Counts your current seniors over Senior seasons.`;
