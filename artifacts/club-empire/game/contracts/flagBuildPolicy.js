// Build-time policy for Part A feature flags (MASTER-del-A §2.3; WP04). Plain CommonJS: required
// by app.config.js, so it must not import app code. Keep KNOWN_FLAGS / INTERNAL_ONLY_FLAGS equal
// to flagRegistry.ts (game/contracts-flags.check.ts compares them).
//
// EXPO_PUBLIC_FCI_FLAGS="a,b" turns flags ON for one build. In an EAS build (EAS_BUILD or
// EAS_BUILD_PROFILE set) the build FAILS when the variable names an unknown flag, a flag without
// the flags it requires, or an internal-only flag in a build that did not pass the D7 test-save guard (fail closed).
// Outside EAS nothing throws; the runtime (featureFlags.ts) ignores such names.
// Unset/empty variable = every flag OFF = RC 1.2.0 behaviour.

const { testSaveBuildDecision } = require('../../testSaveBuildPolicy');

const FLAGS_ENV_VAR = 'EXPO_PUBLIC_FCI_FLAGS';

const KNOWN_FLAGS = Object.freeze([
  'save.partASections', 'save.exportInternal', 'calendar.clubCalendar', 'fix.matchCounters', 'fix.lastMatchCredit',
  'nav.shopFromBalance', 'brand.shortName', 'settings.privacyPolicy',
  'nav.tabsV2', 'ui.hudV2', 'ui.typographyV2', 'ui.designTokensV2', 'ui.winChanceTiers', 'shop.minutesOfIncome',
  'a11y.reduceMotion', 'a11y.dynamicType', 'club.stadiumCard', 'club.stadiumStages', 'history.hub',
  'squad.directActions', 'squad.multiSelectUndo', 'ui.consequences', 'ui.seasonBanner', 'shop.passiveIncomeText', 'shop.playerMessages',
  'history.trophyRoomV2', 'history.div1Records', 'badges.extended',
]);
/** requiresFlags from the register: child → parents. A build that lists a child without its parents fails in EAS. */
const FLAG_DEPENDENCIES = Object.freeze({
  'club.stadiumStages': Object.freeze(['club.stadiumCard']),
  'squad.multiSelectUndo': Object.freeze(['squad.directActions']),
  'shop.passiveIncomeText': Object.freeze(['shop.minutesOfIncome']),
  'history.trophyRoomV2': Object.freeze(['history.hub']),
  'history.div1Records': Object.freeze(['history.hub']),
});
/** Flags allowed only in builds that pass the D7 test-save guard (A-SAV-43). */
const INTERNAL_ONLY_FLAGS = Object.freeze(['save.exportInternal']);

function parseFlagList(raw) {
  if (raw === undefined || raw === null) return [];
  return String(raw).split(/[\s,]+/).map(s => s.trim()).filter(Boolean);
}

function featureFlagBuildDecision(env) {
  const requested = parseFlagList(env[FLAGS_ENV_VAR]);
  const unknown = requested.filter(n => !KNOWN_FLAGS.includes(n));
  const internal = requested.filter(n => INTERNAL_ONLY_FLAGS.includes(n));
  const d7 = testSaveBuildDecision(env);
  const isEas = Boolean(env.EAS_BUILD_PROFILE || env.EAS_BUILD);
  const missingParents = requested.flatMap(n => (Object.prototype.hasOwnProperty.call(FLAG_DEPENDENCIES, n) ? FLAG_DEPENDENCIES[n] : []).filter(p => !requested.includes(p)).map(p => `${n} needs ${p}`));
  let refusal = null;
  if (unknown.length) refusal = `unknown flag(s): ${unknown.join(', ')}`;
  else if (missingParents.length) refusal = `flag(s) without required flags: ${missingParents.join('; ')}`;
  else if (internal.length && !d7.enabled) refusal = `internal-only flag(s) ${internal.join(', ')} need a build that passes the test-save guard (${d7.refusal ?? 'test-save import not enabled'})`;
  return { requested, unknown, internal, refusal, fatal: refusal !== null && isEas };
}

function assertFeatureFlagBuildAllowed(env, where = 'build') {
  const d = featureFlagBuildDecision(env);
  if (d.fatal) throw new Error(`[feature-flag guard] ${where}: ${FLAGS_ENV_VAR} ${d.refusal}. Fix the flag list (game/contracts/flagRegistry.ts).`);
  return d;
}

module.exports = { FLAGS_ENV_VAR, KNOWN_FLAGS, INTERNAL_ONLY_FLAGS, FLAG_DEPENDENCIES, parseFlagList, featureFlagBuildDecision, assertFeatureFlagBuildAllowed };
