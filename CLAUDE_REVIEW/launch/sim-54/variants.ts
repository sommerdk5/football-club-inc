import { run, type Params } from './model';
const base: Params = { label: '', commission: 0.2, sellerHire: 10, gateHire: 10, coachHire: 8, coachGrowth: 1.45, coachPower: 1.35, coachWage: 0.05, managerWorks: true, unstaffedStops: true, talent: true, keepSeniors: 16, coachBudget: 0.5, wageCap: 0.5 };
const only = process.env.ONLY;
const variants: Params[] = [
  { ...base, label: 'I DAG (2.0.2, alt kører af sig selv; autopilot betaler træning)', unstaffedStops: false, managerWorks: false },
  { ...base, label: 'MODEL v0: står stille uden ansat, manager arbejder, trænere' },
  { ...base, label: 'MODEL v0, ingen manager (kun ansatte)', managerWorks: false },
  { ...base, label: 'MODEL v0, 15 min spil / 2 t væk', sessions: { activeMin: 15, offlineMin: 120 } },
];
const marks = [10, 30, 60, 120, 240, 480, 960, 1920, 3600];
// today's run measured with the same columns
for (const v of variants) {
  if (only && !v.label.includes(only)) continue;
  console.log(`\n== ${v.label}`);
  for (const l of run(v, 3600, marks)) console.log(l);
}
