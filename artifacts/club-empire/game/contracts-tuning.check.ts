// WP04: TUNING configuration table, providers and registers (MASTER-del-A §3; A-CFG-01..20).
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { CASH_SHOP_PACKS } from '@workspace/api-zod';
import { DEFAULT_CONFIG } from './config';
import { advance, canPromote, capacities, createGame, saleValue as rcSaleValue, seniorWage, type Game } from './engine';

const appDir = process.cwd();
let n = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); n++; };

// --- Flag OFF / no feature: importing the config layer changes nothing in the engine (A-TEK-22) ----
const run = () => {
  const g = createGame(424_242);
  const a = advance(g, 3_600);
  return JSON.stringify({ a, rng: a.rng, cfg: DEFAULT_CONFIG });
};
const baseline = run();
const cfg = await import('./contracts/index');
ok(run() === baseline, 'importing game/contracts leaves engine output and g.rng byte-identical');

const { TUNING_SCHEMA, TUNING_KEYS, getTuning, requireTuning, isTuningSet, tuningDef, validateTuningSchema, validateTuningValues, unsetTuningKeys } = cfg;
const { TUNING_VALUES } = await import('./contracts/tuningValues');
const { ACTIVE_TUNING } = await import('./contracts/tuning');

// --- A-CFG-05: every key complete; unknown keys and missing units rejected ----------------------------
assert.deepEqual(validateTuningSchema(), [], 'schema complete'); n++;
ok(validateTuningSchema({ 'ui.noUnit': { ...TUNING_SCHEMA['ui.undoWindowSeconds'], unit: undefined } } as never).some(i => i.problem === 'missing unit'), 'missing unit rejected');
ok(validateTuningSchema({ 'ui.badUnit': { ...TUNING_SCHEMA['ui.undoWindowSeconds'], unit: 'parsecs' } } as never).some(i => /unknown unit/.test(i.problem)), 'unknown unit rejected');
ok(validateTuningSchema({ 'ui.noOwner': { ...TUNING_SCHEMA['ui.undoWindowSeconds'], owner: '' } } as never).some(i => i.problem === 'missing owner'), 'missing owner rejected');
ok(validateTuningSchema({ 'ui.noStatus': { ...TUNING_SCHEMA['ui.undoWindowSeconds'], status: 'draft' } } as never).some(i => /bad status/.test(i.problem)), 'bad status rejected');
assert.deepEqual(validateTuningValues(TUNING_VALUES as Record<string, unknown>), [], 'stored values valid'); n++;
assert.deepEqual(validateTuningValues(ACTIVE_TUNING as Record<string, unknown>), [], 'active values valid'); n++;
ok(validateTuningValues({ 'ui.typoKey': 1 }).some(i => i.problem === 'unknown TUNING key'), 'unknown key rejected');
ok(validateTuningValues(JSON.parse('{"__proto__": 1, "constructor": 1}')).length === 2, 'prototype names are rejected as unknown keys');
ok(!cfg.isTuningKey('constructor') && !cfg.isTuningKey('__proto__') && !cfg.isTuningKey('toString'), 'prototype names are not keys');
assert.throws(() => getTuning('ui.typoKey' as never), /Unknown TUNING key/); n++;
assert.throws(() => tuningDef('nope' as never), /Unknown TUNING key/); n++;

// Range/unit validation
const bad: [string, unknown][] = [
  ['ui.winChanceBands', { thresholds: [25, 40, 60, 75], labels: ['a', 'b', 'c', 'd', 'e'] }],
  ['ui.winChanceBands', { thresholds: [75, 60, 60, 25], labels: ['a', 'b', 'c', 'd', 'e'] }],
  ['ui.winChanceBands', { thresholds: [175, 60, 40, 25], labels: ['a', 'b', 'c', 'd', 'e'] }],
  ['ui.winChanceBands', { thresholds: [0.75, 0.6, 0.4, 0], labels: ['a', 'b', 'c', 'd', 'e'] }],
  ['ui.winChanceBands', { thresholds: [75, 60, 40, 25], labels: ['a', 'b', 'c', 'd'] }],
  ['ui.winChanceBands', { thresholds: [75, 60, 40], labels: ['a', 'b', 'c', 'd', 'e'] }],
  ['ui.winChanceBands', 75],
  ['stadium.visualStageRules', []],
  ['stadium.visualStageRules', (TUNING_VALUES['stadium.visualStageRules'] ?? []).map(r => (r.stage === 3 ? { stage: 3, when: { kind: 'visualStadiumAtLeast', level: 1 } } : r))],
  ['stadium.visualStageRules', (TUNING_VALUES['stadium.visualStageRules'] ?? []).map(r => (r.stage === 6 ? { stage: 6, when: { kind: 'stadiumNotOwned' } } : r))],
  ['stadium.visualStageRules', (TUNING_VALUES['stadium.visualStageRules'] ?? []).map(r => (r.stage === 5 ? { stage: 5, when: { kind: 'unreachable' } } : r.stage === 6 ? { stage: 6, when: { kind: 'visualStadiumAtLeast', level: 4 } } : r))],
  ['ui.undoWindowSeconds', 0], ['ui.undoWindowSeconds', 5.5], ['ui.undoWindowSeconds', '5'], ['ui.undoWindowSeconds', Infinity],
  ['save.maxBytes', -1], ['save.maxBytes', NaN], ['perf.saveWriteMs', 0], ['perf.clubYearRolloverMs', 1e9],
  ['shop.rewardMinutes', [{ identifier: 'x', rewardMinutes: 0 }]],
  ['economy.wageBudget', null],
];
for (const [k, v] of bad) ok(validateTuningValues({ [k]: v }).length === 1, `invalid ${k}=${JSON.stringify(v)} rejected`);

// --- A-CFG-03: economic keys have no value in Part A ------------------------------------------------
const economic = TUNING_KEYS.filter(k => TUNING_SCHEMA[k].category === 'economic');
ok(economic.length >= 3, 'economic keys are declared (reserved for Part B)');
for (const k of economic) {
  ok(!(k in TUNING_VALUES), `${k}: no value stored in Part A`);
  ok(!isTuningSet(k) && getTuning(k) === undefined, `${k}: unset at runtime`);
  assert.throws(() => requireTuning(k), /has no value in this build/); n++;
  ok(TUNING_SCHEMA[k].status === 'provisional', `${k}: not locked`);
}
ok(JSON.stringify(unsetTuningKeys().sort()) === JSON.stringify([...economic].sort()), 'only economic keys are unset');
// A-CFG-04: values only for non-economic keys; display values are provisional.
for (const k of Object.keys(TUNING_VALUES) as (keyof typeof TUNING_VALUES)[]) {
  const d = TUNING_SCHEMA[k];
  ok(['display', 'fixed', 'budget'].includes(d.category), `${k}: Part A value only for display/fixed/budget keys`);
  if (d.category === 'display') ok(d.status === 'provisional', `${k}: display value is provisional`);
}
ok(getTuning('ui.undoWindowSeconds') === 5 && tuningDef('ui.undoWindowSeconds').status === 'locked', 'Undo window 5 s, locked (A-CFG-12)');
assert.deepEqual(getTuning('ui.winChanceBands')?.thresholds, [75, 60, 40, 25], 'A-CFG-10 provisional bands (DH pkt. 5)'); n++;
ok(getTuning('stadium.visualStageRules')?.[5].when.kind === 'unreachable', 'stage 6 unreachable before Part B');

// Economic keys unused in Part A code paths: no source outside game/contracts names them.
const roots = ['app', 'components', 'context', 'game', 'hooks', 'constants', 'lib'].map(d => join(appDir, d));
const files: string[] = [];
const walk = (d: string) => {
  let entries: string[] = [];
  try { entries = readdirSync(d); } catch { return; }
  for (const e of entries) {
    const p = join(d, e);
    if (e === 'node_modules' || e.startsWith('.')) continue;
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(ts|tsx|js|mjs)$/.test(e)) files.push(p);
  }
};
roots.forEach(walk);
ok(files.length > 50, 'source files scanned');
const scanned = new Set<string>();
for (const f of files) {
  const rel = relative(appDir, f);
  // Skip only the contracts layer itself (with separator) and its own checks; RC's game/config.ts IS scanned (R4).
  if (rel.startsWith(join('game', 'contracts') + sep) || /^game[\\/]contracts-[^\\/]*\.check\.ts$/.test(rel)) continue;
  const src = readFileSync(f, 'utf8');
  for (const k of economic) ok(![`'${k}'`, `"${k}"`, `\`${k}\``].some(q => src.includes(q)), `${rel} must not use economic key ${k} in Part A`);
  ok(!/[`'"]economy\.(?:\$\{|['"]\s*\+)/.test(src), `${rel} must not build economic key names dynamically`);
  scanned.add(rel);
}

ok(scanned.has(join('game', 'config.ts')) && scanned.has(join('game', 'engine.ts')), 'RC game/config.ts and engine.ts are scanned (R4)');
ok(![...scanned].some(r => r.startsWith(join('game', 'contracts') + sep)), 'only the contracts layer is skipped');

// --- A-CFG-19: pack data read live, never copied ----------------------------------------------------
assert.deepEqual(getTuning('shop.rewardMinutes')?.map(p => [p.identifier, p.rewardMinutes]), CASH_SHOP_PACKS.map(p => [p.identifier, p.rewardMinutes])); n++;
{
  const src = readFileSync(join(appDir, 'game/contracts/tuningValues.ts'), 'utf8');
  ok(!/rewardMinutes'?\s*:|club_empire_cash|\b(?:12|30|70|150|340)\b/.test(src.replace(/\/\/.*$/gm, '')), 'tuningValues.ts holds no copy of pack data');
}

// --- A-CFG-02: table is code, not save ------------------------------------------------------------------
{
  const g = JSON.stringify(createGame(7));
  for (const k of TUNING_KEYS) ok(!g.includes(k) && !g.includes(k.split('.')[1]), `${k} is not in the save / g.config`);
  ok(!JSON.stringify(DEFAULT_CONFIG).includes('winChanceBands'), 'DEFAULT_CONFIG untouched');
}
// Frozen
ok(Object.isFrozen(ACTIVE_TUNING) && Object.isFrozen(ACTIVE_TUNING['ui.winChanceBands']) && Object.isFrozen(ACTIVE_TUNING['ui.winChanceBands']?.thresholds), 'TUNING deep-frozen');
assert.throws(() => { (ACTIVE_TUNING as { 'ui.undoWindowSeconds': number })['ui.undoWindowSeconds'] = 9; }); n++;

// --- Providers = RC formulas in Part A (A-CFG-13..16) ------------------------------------------------
function squadGame(seed: number): Game {
  const g = createGame(seed);
  g.unlocked = [true, true, true, true, true];
  g.teams = [2, 1, 1, 1, 1];
  g.facilities = { ...g.facilities, coaches: 10, balls: 60, equipment: 60, lockers: 6, pitch: 6, clubhouse: 6 };
  g.players = Array.from({ length: 40 }, (_, i) => ({
    id: i + 1, name: `P${i}`, nationality: 'ZZ', department: i % 5, team: 0,
    level: 1 + ((i * 7 + seed) % (g.config.promotion[Math.min(3, i % 5)] + 2)),
    ...(i % 5 === 4 ? { age: g.config.seniorStartAge + (i % 4) } : {}),
  }));
  g.nextId = 41;
  return g;
}
for (const seed of [1, 2, 3]) {
  const g = squadGame(seed);
  const before = JSON.stringify(g);
  for (const p of g.players) {
    ok(cfg.saleValue(g, p) === rcSaleValue(g, p), `saleValue = RC (seed ${seed}, player ${p.id})`);
    ok(cfg.wagePerMin(g, p) === seniorWage(g, p), `wagePerMin = RC (seed ${seed}, player ${p.id})`);
  }
  for (let d = 0; d < 5; d++) {
    const c = cfg.capacity(g, d);
    ok(c.total === capacities(g).total && c.used === g.players.length, `capacity = RC capacities(g) (dept ${d})`);
    const s = cfg.promoteSuggestion(g, d);
    const eligible = g.players.filter(p => p.department === d && canPromote(g, p));
    ok(s.playerIds.length === eligible.length && s.playerIds.every(id => eligible.some(p => p.id === id)), `promoteSuggestion lists exactly the promotable players (dept ${d})`);
    const levels = s.playerIds.map(id => g.players.find(p => p.id === id)!.level);
    ok(levels.every((l, i) => i === 0 || levels[i - 1] >= l), `promoteSuggestion: highest level first (dept ${d})`);
    ok(s.explanation.length > 0, 'explanation present');
  }
  ok(JSON.stringify(g) === before, 'providers do not mutate the game');
}
cfg.installProviders({ saleValue: () => 123 });
ok(cfg.saleValue(createGame(1), createGame(1).players[0]) === 123, 'Part B can install a provider');
ok(cfg.wagePerMin(createGame(1), createGame(1).players[0]) === 0, 'other providers stay RC');
cfg.resetProviders();
ok(cfg.saleValue(squadGame(1), squadGame(1).players[4]) === rcSaleValue(squadGame(1), squadGame(1).players[4]), 'reset restores RC');

// --- Registers (A-CFG-17/18) ------------------------------------------------------------------------------
assert.deepEqual(cfg.CALENDAR_EVENT_TYPES.map(e => e.id), ['seniorMatchday', 'youthRound', 'seasonStart', 'seasonEnd']); n++;
assert.deepEqual(cfg.CONSEQUENCE_KINDS.map(e => e.id), ['cash', 'wagePerMin', 'capacity']); n++;
for (const reg of [cfg.CALENDAR_EVENT_TYPES, cfg.CONSEQUENCE_KINDS]) {
  ok(new Set(reg.map(e => e.id)).size === reg.length && reg.every(e => e.label.trim() !== ''), 'register ids unique, labels set');
}

console.log(`contracts-tuning checks passed (${n} assertions)`);
