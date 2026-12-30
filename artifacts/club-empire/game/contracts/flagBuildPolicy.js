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
  // --- Round 3 (2.0.0, owner master order 6.12.2026): append new flags below, in integration order ---
  'calendar.youthSeasonLabel',
  'club.stadiumGoal', 'grounds.layoutV2',
  'shop.cardsV2', 'settings.support',
  'history.trophyRoomV2', 'history.div1Records', 'badges.extended',
  'ui.hudUnified', 'ui.statusBarLight',
  'onboarding.roadFirst', 'ui.matchdayBanner',
  'league.simplified', 'squad.youthCollapse', 'ui.nameFit', 'squad.ageProfile',
  // --- 2.0.1 (owner order 17.12.2026): App Store rating prompt + Settings link; nothing else changes ---
  'review.prompt', 'settings.rateApp',
  // --- 2.0.2 (owner decisions 30.12.2026) ---
  'ads.everyMatch', 'economy.wageCurveV2', 'sponsor.incomeReward', 'daily.reward',
  // --- 3.0 prototype (owner decisions 30.12.2026, files 53/54): TestFlight prototype only ---
  'manager.prototype',
]);
/** requiresFlags from the register: child → parents. A build that lists a child without its parents fails in EAS. */
const FLAG_DEPENDENCIES = Object.freeze({
  'club.stadiumStages': Object.freeze(['club.stadiumCard']),
  'squad.multiSelectUndo': Object.freeze(['squad.directActions']),
  'shop.passiveIncomeText': Object.freeze(['shop.minutesOfIncome']),
  'calendar.youthSeasonLabel': Object.freeze(['calendar.clubCalendar']),
  'history.trophyRoomV2': Object.freeze(['history.hub']),
  'history.div1Records': Object.freeze(['history.hub']),
  'badges.extended': Object.freeze(['history.hub']),
  'settings.rateApp': Object.freeze(['settings.support']),
});
/** Flags allowed only in builds that pass the D7 test-save guard (A-SAV-43). */
const INTERNAL_ONLY_FLAGS = Object.freeze(['save.exportInternal']);

// --- Launch lists (round 3, owner decision D2, 6.12.2026) -------------------------------------------
// The EAS profiles in LAUNCH_PROFILES (`tf-a` = TF-B build 9, `production` = App Store build 10) must
// set EXPO_PUBLIC_FCI_FLAGS to EXACTLY launchFlags(profile):
//     KNOWN_FLAGS  minus  LAUNCH_EXCLUDED  minus  PROFILE_EXCLUDED[profile],  in KNOWN_FLAGS order.
// Checked by game/contracts-flags.check.ts, game/tfa-profile.check.ts and game/production-profile.check.ts;
// game/flag-consumers.check.ts fails when a listed flag has no consumer in app code.
// Consequences for anyone adding a flag:
//  - A new flag appended to KNOWN_FLAGS is REQUIRED (appended last) in both the tf-a and the
//    production list, unless it is added to LAUNCH_EXCLUDED (or PROFILE_EXCLUDED) with a reason.
//    Excluding a user-visible feature from launch is an owner decision: name it in the reason.
//  - A flag listed although excluded, a flag missing from a list, an unknown flag, a duplicate, a
//    different order, or a child flag without its required flags fails the checks.
//  - Every INTERNAL_ONLY flag must be in LAUNCH_EXCLUDED (production never carries one; the D7
//    test-save guard and the EAS build guard above are unchanged).
//  - An excluded flag stays in the register and its code stays; it is simply not switched on.
//  - A flag whose required flag is excluded must be excluded too.
/** Flags kept OFF in every launch profile, each with the reason. */
const LAUNCH_EXCLUDED = Object.freeze({
  'save.exportInternal': 'Internal-only save export (A-SAV-43). Owner decision D2 (6.12.2026): not in TF-B or production; never production anyway.',
  'squad.directActions': 'Owner decision D2 (6.12.2026): direct Train/Sell/Promote on the player row is not part of 2.0.0 and is not announced. Code kept.',
  'squad.multiSelectUndo': 'Owner decision D2 (6.12.2026): multi-select with Undo is not part of 2.0.0 (also needs squad.directActions). Code kept.',
  'ui.consequences': 'Owner decision D2 (6.12.2026): the generic consequence view is not part of 2.0.0 and is not announced. Code kept.',
  'manager.prototype': 'Owner decision 30.12.2026 (files 53/54): the 3.0 manager-model prototype goes only into a separate TestFlight build (3.0.0 (1)), never into a 2.0.x build or the App Store without owner approval.',
});
/** Extra exclusions for one launch profile only, each with the reason. */
const PROFILE_EXCLUDED = Object.freeze({
  'tf-a': Object.freeze({
    'settings.privacyPolicy': 'OFF in TestFlight until the owner publishes the final privacy policy (coordination 5.12.2026); ON in production (App Review, audit H-1).',
  }),
  production: Object.freeze({}),
});
const LAUNCH_PROFILES = Object.freeze(['tf-a', 'production']);
/** Build-time flags: read by app.config.js (or a file it requires) instead of isFeatureEnabled. */
const BUILD_TIME_FLAGS = Object.freeze(['brand.shortName']);

/** The exact flag list a launch profile must carry (KNOWN_FLAGS order). */
function launchFlags(profile) {
  if (!LAUNCH_PROFILES.includes(profile)) throw new Error(`not a launch profile: ${profile}`);
  const own = PROFILE_EXCLUDED[profile];
  return KNOWN_FLAGS.filter(f => !Object.prototype.hasOwnProperty.call(LAUNCH_EXCLUDED, f) && !Object.prototype.hasOwnProperty.call(own, f));
}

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

module.exports = {
  FLAGS_ENV_VAR, KNOWN_FLAGS, INTERNAL_ONLY_FLAGS, FLAG_DEPENDENCIES,
  LAUNCH_EXCLUDED, PROFILE_EXCLUDED, LAUNCH_PROFILES, BUILD_TIME_FLAGS, launchFlags, parseFlagList, featureFlagBuildDecision, assertFeatureFlagBuildAllowed };
