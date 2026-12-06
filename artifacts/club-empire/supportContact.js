// Support contact (round 3 F7, flag settings.support). Plain CommonJS: required by app.config.js
// (build guard) and imported by the app (app/settings.tsx) and game/support-version.check.ts.
//
// THE ONLY place the support address is written. The owner's private address is never used.
//
// Owner decision (6 Dec 2026): Football Club Inc. uses the existing, owner-run address
// kontakt@as-studio.dk. The owner confirmed it exists and is in use, so it is marked verified.
//
// Release guard: an EAS `production` build that turns on settings.support FAILS in app.config.js
// ([support contact guard]) unless SUPPORT_EMAIL is exactly OWNER_APPROVED_SUPPORT_EMAIL and
// SUPPORT_EMAIL_VERIFIED is true. TF-A/TF-B and local builds are not affected.
//
// How the owner changes the address later (one commit, nothing else changes):
//   1. Make sure the new mailbox exists and receives a test mail.
//   2. Set SUPPORT_EMAIL and OWNER_APPROVED_SUPPORT_EMAIL to the new address, and
//      SUPPORT_EMAIL_VERIFIED_NOTE to who verified it and when. If it is not verified yet, set
//      SUPPORT_EMAIL_VERIFIED = false: production builds are then refused until it is true.
//   3. Update the expected address in game/support-version.check.ts (it pins the approved address),
//      then run `node scripts/run-checks.mjs --only=support-version`.

const SUPPORT_EMAIL = 'kontakt@as-studio.dk';
/** The address the owner approved for production. Any other SUPPORT_EMAIL refuses the production build. */
const OWNER_APPROVED_SUPPORT_EMAIL = 'kontakt@as-studio.dk';
const SUPPORT_EMAIL_VERIFIED = true;
const SUPPORT_EMAIL_VERIFIED_NOTE = 'verified by the owner on 6 Dec 2026 (existing address, in use)';
/**
 * Subject (en dash). The body holds at most one line with the app version and build ("App version 2.0.0 (10)",
 * from expo-constants), which the player sees and can edit or delete in the mail app before sending.
 * Nothing else: no save, club, device or user data, and no attachment (owner decision F7).
 */
const SUPPORT_SUBJECT = 'Football Club Inc. – Support';
const SUPPORT_FLAG = 'settings.support';

/**
 * @param {string} [email]
 * @param {string} [subject]
 * @param {string | null} [bodyLine] the optional, editable version line
 * @returns {string}
 */
function supportMailto(email = SUPPORT_EMAIL, subject = SUPPORT_SUBJECT, bodyLine = null) {
  const body = typeof bodyLine === 'string' && bodyLine.trim() ? `&body=${encodeURIComponent(bodyLine.trim())}` : '';
  return `mailto:${email}?subject=${encodeURIComponent(subject)}${body}`;
}

/** EAS production + settings.support + (an unapproved or unverified address) = refused. Everything else builds. */
function supportBuildDecision(env, verified = SUPPORT_EMAIL_VERIFIED, email = SUPPORT_EMAIL) {
  const flags = String(env.EXPO_PUBLIC_FCI_FLAGS ?? '').split(/[\s,]+/).filter(Boolean);
  const production = env.EAS_BUILD_PROFILE === 'production';
  let refusal = null;
  if (production && flags.includes(SUPPORT_FLAG)) {
    if (email !== OWNER_APPROVED_SUPPORT_EMAIL) refusal = `${SUPPORT_FLAG} shows ${email}, which is not the owner-approved address ${OWNER_APPROVED_SUPPORT_EMAIL}`;
    else if (verified !== true) refusal = `${SUPPORT_FLAG} shows ${email}, which is not verified (SUPPORT_EMAIL_VERIFIED in supportContact.js)`;
  }
  return { refusal, fatal: refusal !== null };
}

function assertSupportBuildAllowed(env, where = 'build') {
  const d = supportBuildDecision(env);
  if (d.fatal) throw new Error(`[support contact guard] ${where}: ${d.refusal}. See supportContact.js for how the owner approves an address.`);
  return d;
}

module.exports = {
  SUPPORT_EMAIL, OWNER_APPROVED_SUPPORT_EMAIL, SUPPORT_EMAIL_VERIFIED, SUPPORT_EMAIL_VERIFIED_NOTE, SUPPORT_SUBJECT, SUPPORT_FLAG,
  supportMailto, supportBuildDecision, assertSupportBuildAllowed,
};
