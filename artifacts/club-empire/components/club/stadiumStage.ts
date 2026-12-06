// WP15: six visual stadium stages (Master spec A §6.5, A-UX-40-43, A-CFG-11). Pure: no React,
// no writes, no economy values. The stage is looked up in the TUNING table
// `stadium.visualStageRules` (WP04), which in Part A maps onto EXISTING state only:
//   1 Grass pitch      stadium not owned
//   2-5                visualStages(g).stadium (average stand level -> 1..4) at least 1..4
//   6 Iconic arena     unreachable until Part B (stadium rings)
// Part B changes only the table content, never this module (A-UX-42).
import { TIER_STEPS, visualStages } from '../../game/grounds';
import type { Game } from '../../game/engine';
import { getTuning } from '../../game/contracts/tuning';
import type { StadiumStageCondition, StadiumStageRule } from '../../game/contracts/tuningSchema';

export type StadiumStageNumber = 1 | 2 | 3 | 4 | 5 | 6;
export const STAGE_COUNT = 6;

/** Stage names (P13 §8.5). */
export const STADIUM_STAGE_NAMES: Readonly<Record<StadiumStageNumber, string>> = Object.freeze({
  1: 'Grass pitch', 2: 'First stand', 3: 'Enclosed stadium', 4: 'Big stadium', 5: 'Arena', 6: 'Iconic arena',
});

export type StadiumStageView = {
  stage: StadiumStageNumber;
  name: string;
  /** The next stage and what reaches it, or null at the highest reachable stage. */
  next: { stage: StadiumStageNumber; name: string; hint: string; reachable: boolean } | null;
  /** Highest stage the current table can reach (5 in Part A). */
  reachable: StadiumStageNumber;
};

type StageInput = Game;

const standTotal = (g: StageInput) => g.stadium.north + g.stadium.south + g.stadium.east + g.stadium.west;
/** RC visualStages(g).stadium: 0 not built, 1..4 from the average stand level (grounds.ts). */
const visualStadium = (g: StageInput) => visualStages(g).stadium;

export function conditionMet(g: StageInput, when: StadiumStageCondition): boolean {
  if (when.kind === 'stadiumNotOwned') return true; // the base stage: every club has at least this
  if (when.kind === 'unreachable') return false;
  return g.stadiumOwned && visualStadium(g) >= when.level;
}

function hintFor(g: StageInput, when: StadiumStageCondition): { hint: string; reachable: boolean } {
  if (when.kind === 'unreachable') return { hint: 'Arrives in a later update.', reachable: false };
  if (when.kind === 'stadiumNotOwned') return { hint: '', reachable: true };
  if (!g.stadiumOwned) return { hint: 'Build your Senior stadium.', reachable: true };
  const need = TIER_STEPS[when.level - 1];
  const avg = Math.floor(standTotal(g) / 4);
  return { hint: `Raise the average stand level to ${need} (now ${avg}).`, reachable: true };
}

/** Rules from TUNING; null when the key has no valid value (the flag then stays off, A-CFG-03). */
export function stageRules(): readonly StadiumStageRule[] | null {
  const rules = getTuning('stadium.visualStageRules');
  return rules && rules.length === STAGE_COUNT ? rules : null;
}

/**
 * Stadium stage of a game (A-UX-40). The highest stage whose condition holds, scanning upwards and
 * stopping at the first unmet one (the table is monotone, A-UX-43). `floor` keeps a stage the
 * player has already seen: a stage never goes back on screen.
 */
export function stadiumStage(g: StageInput, rules: readonly StadiumStageRule[] | null = stageRules(), floor = 1): StadiumStageView {
  const table = rules ?? [];
  let stage = 1 as StadiumStageNumber;
  for (const r of table) { if (r.stage === 1) continue; if (conditionMet(g, r.when)) stage = r.stage; else break; }
  stage = Math.max(stage, Math.min(STAGE_COUNT, Math.max(1, Math.floor(floor)))) as StadiumStageNumber;
  let reachable = 1 as StadiumStageNumber;
  for (const r of table) if (r.when.kind !== 'unreachable') reachable = Math.max(reachable, r.stage) as StadiumStageNumber;
  const nextRule = table.find(r => r.stage === stage + 1);
  const next = nextRule ? { stage: nextRule.stage, name: STADIUM_STAGE_NAMES[nextRule.stage], ...hintFor(g, nextRule.when) } : null;
  return { stage, name: STADIUM_STAGE_NAMES[stage], next, reachable };
}

/** A-UX-43 floor ("never back" within an app session), keyed to the club's identity
 *  (g.identitySeed): a reset / new club starts again at stage 1 (review R1). */
export type StageFloor = { readonly club: number; readonly stage: number };
export const floorFor = (f: StageFloor | null, club: number): number => (f && f.club === club ? f.stage : 1);
export const raiseFloor = (f: StageFloor | null, club: number, stage: number): StageFloor => ({ club, stage: Math.max(floorFor(f, club), stage) });

/** A stage change worth a sheet: only upwards (A-UX-43). */
export const stageRaised = (before: number | null, after: number) => before !== null && after > before;

/** One render of the stage hook as a pure step (review N1). `seen` is the stage last shown for a
 *  club in this mount, `floor` the session floor; both are keyed by club, so after Reset / a new
 *  club the first stage shown opens no sheet and the first rise above it does. */
export type StageState = { readonly seen: StageFloor | null; readonly floor: StageFloor | null };
export function nextStageState(prev: StageState, club: number, stage: number): StageState & { sheet: boolean } {
  const before = prev.seen && prev.seen.club === club ? prev.seen.stage : null;
  return { seen: { club, stage }, floor: raiseFloor(prev.floor, club, stage), sheet: stageRaised(before, stage) };
}
