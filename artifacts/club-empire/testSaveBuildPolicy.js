// Build policy for "Load test save" (test builds only, owner decision D7;
// CLAUDE_REVIEW/testflight/09-load-test-save.md). Plain CommonJS: required by metro.config.js,
// app.config.js and scripts/check-test-save-build.mjs, so it must not import app code.
//
// The feature is bundled only when ALL of these hold:
//   - EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT is exactly "true";
//   - EXPO_PUBLIC_DOMAIN parses as a host name (scheme, credentials, path, query, port,
//     trailing dots, case and a leading "www." are ignored) that is neither a production
//     host (nor a subdomain of one) nor the staging placeholder;
//   - if this is an EAS build, the EAS build profile is one of TEST_SAVE_PROFILES.
// Anything else is treated as production (fail closed).
//
// Enforcement:
//   - metro.config.js calls applyTestSaveBuildGuard(process.env) before the transform workers
//     start. If the feature is not allowed it rewrites the flag to "false" and clears
//     TEST_SAVE_GUARD_VAR, so the gates in game/testSaveGate.ts and components/testSaveEntry.ts
//     constant-fold the feature out of the bundle. The gates also require TEST_SAVE_GUARD_VAR,
//     so a bundle that did not go through this guard never contains the feature.
//   - In an EAS build (EAS_BUILD / EAS_BUILD_PROFILE set), app.config.js and metro.config.js
//     throw instead, so a public/production build with the flag set fails outright.

const FLAG = 'EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT';
const DOMAIN_VAR = 'EXPO_PUBLIC_DOMAIN';
/** Internal: set only by applyTestSaveBuildGuard when the feature is allowed. */
const TEST_SAVE_GUARD_VAR = 'EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD';
const TEST_SAVE_GUARD_PASSED = 'passed';
/** API hosts of the public App Store build (same list as testtools/testSave.ts and shopSessionCore). */
const PRODUCTION_DOMAINS = Object.freeze(['club-empire.replit.app']);
/** Committed in eas.json until the owner supplies the real staging host. Never buildable. */
const STAGING_DOMAIN_PLACEHOLDER = 'SET-STAGING-DOMAIN.invalid';
/** EAS build profiles that may carry the flag (eas.json). Everything else, e.g. "production", may not. */
const TEST_SAVE_PROFILES = Object.freeze(['staging-a', 'tf-a']);

const HOST_RE = /^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

/**
 * Normalized host name of an EXPO_PUBLIC_DOMAIN value: '' when empty/unset, null when it cannot
 * be parsed as a host name (both are treated as production by the policy).
 */
function normalizeDomain(raw) {
  if (raw === undefined || raw === null) return '';
  let s = String(raw).trim().replace(/^["'`]+|["'`]+$/g, '').trim().toLowerCase();
  if (s === '') return '';
  s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//, '').replace(/^\/\//, ''); // scheme
  s = s.split(/[/?#\\]/, 1)[0]; // path, query, fragment
  s = s.replace(/^[^@]*@/, ''); // credentials
  s = s.replace(/:\d*$/, ''); // port
  s = s.replace(/\.+$/, ''); // trailing dot(s) (FQDN form)
  while (s.startsWith('www.')) s = s.slice(4);
  if (s === '') return null;
  return HOST_RE.test(s) ? s : null;
}

/** True for a production host or any subdomain of one. */
function isProductionDomain(host) {
  return PRODUCTION_DOMAINS.some(p => host === p || host.endsWith(`.${p}`));
}

function isPlaceholderDomain(host) {
  return host === STAGING_DOMAIN_PLACEHOLDER.toLowerCase() || /set-staging-domain|placeholder/.test(host);
}

/** The EAS build profile, or null outside an EAS build. */
function easProfile(env) {
  if (env.EAS_BUILD_PROFILE) return String(env.EAS_BUILD_PROFILE);
  return env.EAS_BUILD ? '(unknown EAS profile)' : null;
}

/**
 * Decision for one build environment.
 * - flagSet: the flag variable has any non-empty value (a release build must not carry it at all).
 * - enabled: the feature may be bundled.
 * - fatal: set when the flag is present but not allowed in an EAS build; the build must fail.
 */
function testSaveBuildDecision(env) {
  const raw = env[FLAG];
  const flagSet = raw !== undefined && raw !== null && String(raw) !== '';
  const requested = raw === 'true';
  const host = normalizeDomain(env[DOMAIN_VAR]);
  const profile = easProfile(env);
  let refusal = null;
  if (flagSet) {
    if (profile !== null && !TEST_SAVE_PROFILES.includes(profile)) refusal = `EAS build profile "${profile}" is not a test-save profile (${TEST_SAVE_PROFILES.join(', ')})`;
    else if (host === '') refusal = `${DOMAIN_VAR} is not set, so the build cannot be told apart from production`;
    else if (host === null) refusal = `${DOMAIN_VAR}=${JSON.stringify(String(env[DOMAIN_VAR]))} is not a host name; treated as production`;
    else if (isProductionDomain(host)) refusal = `${DOMAIN_VAR} points at the production API (${host})`;
    else if (isPlaceholderDomain(host)) refusal = `${DOMAIN_VAR} is still the staging placeholder (${env[DOMAIN_VAR]}); set the real staging host`;
    else if (!requested) refusal = `${FLAG}=${JSON.stringify(String(raw))}; only exactly "true" enables the feature`;
  }
  const enabled = requested && refusal === null;
  return { flagSet, requested, enabled, host, profile, refusal, fatal: refusal !== null && profile !== null };
}

/** Throws when a flagged build must fail (EAS context). Used by app.config.js. */
function assertTestSaveBuildAllowed(env, where = 'build') {
  const d = testSaveBuildDecision(env);
  if (d.fatal) {
    throw new Error(`[test-save guard] ${where}: ${FLAG} is set but ${d.refusal}. ` +
      'A public/production build must not carry the test-save flag (D7, CLAUDE_REVIEW/testflight/09-load-test-save.md).');
  }
  return d;
}

/**
 * Applies the decision to the bundler's environment (mutates env). Called by metro.config.js in
 * the main process, before Metro starts its transform workers (which inherit process.env).
 */
function applyTestSaveBuildGuard(env, log = console) {
  const d = assertTestSaveBuildAllowed(env, 'metro.config.js');
  if (d.enabled) {
    env[TEST_SAVE_GUARD_VAR] = TEST_SAVE_GUARD_PASSED;
    log.warn?.(`[test-save guard] TEST BUILD: "Load test save" IS bundled (API host ${d.host}${d.profile ? `, EAS profile ${d.profile}` : ''}).`);
  } else {
    delete env[TEST_SAVE_GUARD_VAR];
    if (d.flagSet) {
      env[FLAG] = 'false';
      log.warn?.(`[test-save guard] ${FLAG} ignored: ${d.refusal}. "Load test save" is NOT bundled.`);
    }
  }
  return d;
}

module.exports = {
  FLAG, DOMAIN_VAR, TEST_SAVE_GUARD_VAR, TEST_SAVE_GUARD_PASSED, PRODUCTION_DOMAINS, STAGING_DOMAIN_PLACEHOLDER, TEST_SAVE_PROFILES,
  normalizeDomain, isProductionDomain, isPlaceholderDomain, testSaveBuildDecision, assertTestSaveBuildAllowed, applyTestSaveBuildGuard,
};
