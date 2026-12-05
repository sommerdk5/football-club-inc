// Privacy (MASTER-del-A §2.4, A-TEK-30..32; WP04).
//
// A-TEK-30: the settings screen (A-NAV-04, WP06) shows a link to the privacy policy behind the
//   flag 'settings.privacyPolicy'. The URL below is the policy the owner hosts
//   (artifacts/club-empire/docs/admob-ios.md "User-provided website checks"). As of 5.12.2026 that
//   page still labels itself "Draft for review before publication"; the flag must stay OFF until
//   the owner has published the final wording (CLAUDE_REVIEW/impl/wp04-privatliv.md).
// A-TEK-31: ad consent / "privacy options" (components/SponsorMessage.tsx) and the app privacy
//   manifest (app.json ios.privacyManifests) are unchanged; game/contracts-flags.check.ts pins the
//   manifest to its RC 1.2.0 content.
// A-TEK-32: no Part A feature collects or sends personal data. Save export (A-SAV-40/41) must omit
//   the fields listed in SAVE_EXPORT_FORBIDDEN_FIELDS.

export const PRIVACY_POLICY_URL = 'https://as-studio.dk/footballclubinc/privacy.html';

/**
 * Identifiers that must never appear in a save export (A-SAV-41, A-TEK-32). Dev-1 (WP02) owns the
 * export; this list is the WP04 privacy input to it. Matching is by key name, case-insensitive.
 */
export const SAVE_EXPORT_FORBIDDEN_FIELDS = Object.freeze([
  'shopSessionToken', 'sessionToken', 'token', 'walletId', 'appUserId', 'revenueCatAppUserId', 'originalAppUserId',
  'clawbackLedger', 'purchaseLedger', 'deviceId', 'idfa', 'idfv', 'email',
]);

/** Paths (dotted) of forbidden identifier keys found anywhere in a JSON-like value. */
export function findForbiddenIdentifiers(value: unknown, path = ''): string[] {
  const forbidden = new Set(SAVE_EXPORT_FORBIDDEN_FIELDS.map(f => f.toLowerCase()));
  const out: string[] = [];
  const walk = (v: unknown, p: string) => {
    if (Array.isArray(v)) { v.forEach((x, i) => walk(x, `${p}[${i}]`)); return; }
    if (!v || typeof v !== 'object') return;
    for (const [k, x] of Object.entries(v)) {
      const kp = p ? `${p}.${k}` : k;
      if (forbidden.has(k.toLowerCase())) out.push(kp);
      walk(x, kp);
    }
  };
  walk(value, path);
  return out;
}
