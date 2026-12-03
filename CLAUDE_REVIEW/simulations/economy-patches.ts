// Proposed (NOT applied) config changes, used only by the review simulations.
import type { Config } from './economy-lib';

export const PATCHES: Record<string, (c: Config) => void> = {
  // Flatter division money ladder: Division 1 = 1.3^19 ≈ 146x instead of 1.4^19 ≈ 595x.
  mg13: c => { c.moneyGrowth = 1.3; },
  // Same, plus cheaper growth of stadium/facility prices so stadium keeps growing longer.
  mg13cg135: c => { c.moneyGrowth = 1.3; c.costGrowth = 1.35; },
  // Softer training curve (the 86 % money sink).
  ug106: c => { c.upgradeGrowth = 1.06; },
};
