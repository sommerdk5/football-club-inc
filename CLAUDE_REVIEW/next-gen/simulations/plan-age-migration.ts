// Plan alder – migration of existing (RC 1.2.0) saves into the age model.
//   tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json CLAUDE_REVIEW/next-gen/simulations/plan-age-migration.ts
// Writes out/plan-age-migration.txt.
// Synthetic old saves = the RC model (BASE, unchanged squad rules) played to 5 / 40 / 100 / 400 / 1000 active hours.
// Each save is migrated deterministically (plan-age-lib migrateMeta: age from department band + level progress + id hash,
// position balanced by hash, stars by hash; seniors keep their stored age) and played 30 more active hours with:
//   A      : grace 3 club years for migrated juniors, then every overage junior is handled at once;
//   A_mig  : recommended phase-in: grace 2, then at most 8 migrated overage juniors per club year, and every migrated
//            player who must leave gets the graduate fee (no player leaves for nothing).
// The save is also serialised and parsed by the real engine (parseSave) after migration to prove the existing
// validator accepts it (juniors keep no `age` field in the RC shape; the new data lives in a separate section).
import { writeFileSync } from 'node:fs';
import { runAge, MODELS, migrateMeta, newAgeState, BANDS_OWNER, type AgeState } from './plan-age-lib';
import { economy, clubStrength, type Game } from '../../simulations/economy-lib';
import { parseSave } from '../../../artifacts/club-empire/game/engine';

MODELS.A_mig = { ...MODELS.A, key: 'A_mig', grace: 2, migWave: 8 };
const out: string[] = []; const log = (s = '') => { out.push(s); console.log(s); };
log('# Plan alder – migration af eksisterende saves (plan-age-migration.ts)');
log('Gamle saves = RC-modellen spillet til 5/40/100/400/1000 aktive timer (seed 1–2; 1000 t kun seed 1). Derefter migreret og spillet 30 aktive timer.');
log('Kolonner: punkt | spillere pr. afd. (C/Y/T/A/S) | juniorer over aldersbånd ved første klubår uden udfasning | model | tabt uden værdi (heraf 4–5 stj.) | afgangsgebyrer | seniorløn/min før -> efter 1 klubår | styrke før -> efter 30 t | division før -> efter | RC 1.2.0 parseSave');
const points: [number, number][] = [[5, 1], [5, 2], [40, 1], [40, 2], [100, 1], [100, 2], [400, 1], [400, 2], [1000, 1]];
for (const [h, seed] of points) {
  const old = runAge({ model: 'BASE', strategy: 'BASE', profile: 'free', seed, hours: h }).g;
  const byD = [0, 1, 2, 3, 4].map(d => old.players.filter(p => p.department === d).length);
  // Overage count if every migrated junior were checked at the first club year (age + 1 > band max).
  const probe = newAgeState(old, MODELS.A, seed);
  const over = old.players.filter(p => p.department < 4 && migrateMeta(old, p, MODELS.A, probe, true).age + 1 > BANDS_OWNER[p.department][1]).length;
  // Wage before (RC formula on stored senior ages).
  const wage0 = economy(old).seniorWages;
  for (const model of ['A', 'A_mig']) {
    let wage1 = NaN;
    const r = runAge({ model, strategy: 'AUTO', profile: 'free', seed, hours: 30, start: { g: JSON.parse(JSON.stringify(old)), migrate: true }, onYear: (g, _st, hh) => { if (Number.isNaN(wage1)) wage1 = economy(g).seniorWages; } });
    const c = r.cps.at(-1).c;
    // (1) as simulated: the retirement table to 40 is stored in g.config (8 values) -> RC validator rejects it;
    // (2) with the RC config arrays restored (retirement table kept in the age section instead) -> accepted?
    let ok = 'ja';
    try { parseSave(JSON.stringify(r.g)); } catch (e) { ok = 'NEJ (config i save)'; }
    try { parseSave(JSON.stringify({ ...r.g, config: { ...r.g.config, retirementFromAge: 33, retirementRisk: [0.1, 0.2, 0.35, 0.6, 1] } })); ok += ' / ja (tabel i egen sektion)'; } catch (e) { ok += ' / NEJ: ' + (e as Error).message.slice(0, 50); }
    log(`${h} t s${seed} | ${byD.join('/')} | ${over} | ${model} | ${c.lost} (${c.lostValuable}) | ${c.grads} | ${wage0.toFixed(1)} -> ${wage1.toFixed(1)} | ${clubStrength(old).toFixed(1)} -> ${clubStrength(r.g).toFixed(1)} | D${old.league.division} -> D${r.g.league.division} | ${ok}`);
  }
}
writeFileSync('CLAUDE_REVIEW/next-gen/simulations/out/plan-age-migration.txt', out.join('\n') + '\n');
