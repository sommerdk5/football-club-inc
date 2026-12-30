import { run, type Params } from './model';
const base: Params = { label: '', commission: 0.2, sellerHire: 10, gateHire: 10, coachHire: 8, coachGrowth: 1.45, coachPower: 1.35, coachWage: 0.05, managerWorks: true, unstaffedStops: true, talent: true, keepSeniors: 16, coachBudget: 0.5, wageCap: 0.5, xpScale: 1 };
const C = { xpScale: 3, sellerHire: 40, gateHire: 40, coachHire: 32, coachGrowth: 1.35, wageCap: 0.7 };
const V: [string, Partial<Params>][] = [
  ['E xp x2, trænerkraft 1.4, trænervækst 1.30', { ...C, xpScale: 2, coachPower: 1.4, coachGrowth: 1.30 }],
  ['F som E, 15 min spil / 2 t væk', { ...C, xpScale: 2, coachPower: 1.4, coachGrowth: 1.30, sessions: { activeMin: 15, offlineMin: 120 } }],
  ['G som E uden talent (alle 3 stjerner)', { ...C, xpScale: 2, coachPower: 1.4, coachGrowth: 1.30, talent: false }],
];
const marks = [60, 180, 480, 960, 1920, 3600];
for (const [label, v] of V) { console.log(`\n== ${label}`); for (const l of run({ ...base, ...v, label }, 3600, marks)) console.log(l); }
