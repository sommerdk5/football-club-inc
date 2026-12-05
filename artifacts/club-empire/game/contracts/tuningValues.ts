// TUNING values (MASTER-del-A §3). Structure: tuningSchema.ts.
//
// Part A rules (checked by game/contracts-tuning.check.ts):
//  - Economic keys have NO value here (A-CFG-03). Part B fills them; features that need them stay
//    OFF until then.
//  - Display keys may carry a provisional design value (A-CFG-04); Part B may overwrite them here
//    without any UI change.
//  - packData keys (shop.rewardMinutes) are read live from lib/api-zod and never copied here
//    (A-CFG-19).
//  - When a value changes, update `status`/`lastChangedIn` of the key in tuningSchema.ts.

import type { TuningValueMap } from './tuningSchema';

type StoredKey = Exclude<keyof TuningValueMap, 'shop.rewardMinutes'>;

export const TUNING_VALUES: Partial<{ readonly [K in StoredKey]: TuningValueMap[K] }> = {
  // Provisional (A-CFG-10, DH pkt. 5): ≥75 / 60–74 / 40–59 / 25–39 / <25.
  'ui.winChanceBands': {
    thresholds: [75, 60, 40, 25],
    labels: ['Strong favourite', 'Favourite', 'Even', 'Underdog', 'Big underdog'],
  },
  // Provisional (A-CFG-11, table 6.5.1, §15 nr. 2): existing state only; stage 6 needs Part B.
  'stadium.visualStageRules': [
    { stage: 1, when: { kind: 'stadiumNotOwned' } },
    { stage: 2, when: { kind: 'visualStadiumAtLeast', level: 1 } },
    { stage: 3, when: { kind: 'visualStadiumAtLeast', level: 2 } },
    { stage: 4, when: { kind: 'visualStadiumAtLeast', level: 3 } },
    { stage: 5, when: { kind: 'visualStadiumAtLeast', level: 4 } },
    { stage: 6, when: { kind: 'unreachable' } },
  ],
  // Fixed by the owner (A-CFG-12, BL gruppe 2 pkt. 8).
  'ui.undoWindowSeconds': 5,
  // Part A budgets (A-CFG-20, A-SAV-30/31, §15 nr. 5).
  'save.maxBytes': 400_000,
  'perf.clubYearRolloverMs': 50,
  'perf.saveWriteMs': 16,
  // economy.saleValueCurve, economy.wageBudget, economy.squadCapacityRules: Part B. Intentionally unset.
};
