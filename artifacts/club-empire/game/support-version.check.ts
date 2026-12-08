// Round 3 F7 (flag settings.support): "Contact support" and the version/build in Settings. Headless.
//  - ONE support address (supportContact.js) = kontakt@as-studio.dk (owner decision 6 Dec 2026), mailto with the
//    subject "Football Club Inc. – Support" (en dash) and at most one editable body line "App version 2.0.0 (10)"
//    from expo-constants; no other data, no attachment;
//  - the production EAS profile is refused if the address is not the owner-approved one or not verified (app.config.js);
//  - version and build come from expo-constants (the binary), never a hardcoded value;
//  - flag OFF: Settings unchanged.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { appVersionInfo, supportBodyLine } from '../components/appVersion';
import { FLAG_REGISTRY } from './contracts/flagRegistry';
import { isFeatureEnabled } from './contracts/featureFlags';

let n = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); n++; };
assert.ok(!process.env.EXPO_PUBLIC_FCI_FLAGS, 'unset EXPO_PUBLIC_FCI_FLAGS before running checks');
const appDir = process.cwd();
const req = createRequire(join(appDir, 'package.json'));
const S = req('./supportContact.js') as {
  SUPPORT_EMAIL: string; OWNER_APPROVED_SUPPORT_EMAIL: string; SUPPORT_EMAIL_VERIFIED: boolean; SUPPORT_SUBJECT: string; SUPPORT_FLAG: string;
  supportMailto(email?: string, subject?: string, bodyLine?: string | null): string;
  supportBuildDecision(env: Record<string, string | undefined>, verified?: boolean, email?: string): { refusal: string | null; fatal: boolean };
};
const src = (p: string) => readFileSync(join(appDir, p), 'utf8');

// Flag.
ok(!isFeatureEnabled('settings.support'), 'settings.support OFF by default');
ok(FLAG_REGISTRY['settings.support'].serverMayDisable && FLAG_REGISTRY['settings.support'].requiresFlags.length === 0, 'settings.support: server may disable, independent');
ok(S.SUPPORT_FLAG === 'settings.support', 'guard watches settings.support');

// One constant, the agreed address, no other address anywhere in the app.
// The owner's decision (6 Dec 2026) is pinned here: changing the address needs this line changed too.
const APPROVED = 'kontakt@as-studio.dk';
ok(S.SUPPORT_EMAIL === APPROVED && S.OWNER_APPROVED_SUPPORT_EMAIL === APPROVED, `support address is ${APPROVED} (owner decision F7)`);
ok(S.SUPPORT_EMAIL_VERIFIED === true, 'the owner verified the address (existing, in use)');
ok((src('supportContact.js').match(/^const SUPPORT_EMAIL = /gm) ?? []).length === 1, 'the address is defined once');
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;
const walk = (d: string): string[] => readdirSync(join(appDir, d)).flatMap(f => {
  const p = `${d}/${f}`;
  if (f === 'node_modules' || f === 'fixtures' || f.startsWith('.')) return [];
  return statSync(join(appDir, p)).isDirectory() ? walk(p) : /\.(tsx?|js|json)$/.test(f) && !f.endsWith('.check.ts') ? [p] : [];
});
const files = ['app', 'components', 'context', 'hooks', 'constants', 'game'].flatMap(walk).concat(['app.json', 'app.config.js', 'eas.json', 'supportContact.js']);
const hits = files.flatMap(f => (src(f).match(EMAIL) ?? []).filter(e => !/^[\w.-]+@(?:\d|[a-z]+\.(?:tsx?|js)$)/.test(e)).map(e => `${f}: ${e}`)).filter((h, i, all) => all.indexOf(h) === i);
ok(hits.length === 1 && hits[0] === `supportContact.js: ${APPROVED}`, `the only e-mail address in the app is the support constant (${hits.join('; ')})`);

// mailto: subject (en dash, URL-encoded) and an optional version line as the body.
const url = S.supportMailto();
ok(S.SUPPORT_SUBJECT === 'Football Club Inc. \u2013 Support' && S.SUPPORT_SUBJECT.includes('\u2013') && !S.SUPPORT_SUBJECT.includes(' - '), 'subject uses an en dash');
ok(url === 'mailto:kontakt@as-studio.dk?subject=Football%20Club%20Inc.%20%E2%80%93%20Support', `mailto is address + encoded subject only (${url})`);
ok(decodeURIComponent(url.split('?subject=')[1]) === S.SUPPORT_SUBJECT && new URL(url).searchParams.get('subject') === S.SUPPORT_SUBJECT, 'the subject round-trips through URL decoding');
ok(!/body=|attach|cc=|bcc=|&/i.test(url), 'without a version line: no body, attachment or extra recipient');
{
  const withBody = S.supportMailto(S.SUPPORT_EMAIL, S.SUPPORT_SUBJECT, 'App version 2.0.0 (10)');
  ok(withBody === 'mailto:kontakt@as-studio.dk?subject=Football%20Club%20Inc.%20%E2%80%93%20Support&body=App%20version%202.0.0%20(10)', `mailto with the version body line (${withBody})`);
  const q = new URL(withBody).searchParams;
  ok([...q.keys()].join(',') === 'subject,body' && q.get('subject') === S.SUPPORT_SUBJECT && q.get('body') === 'App version 2.0.0 (10)', 'only subject and body; both decode exactly');
  ok(S.supportMailto(S.SUPPORT_EMAIL, S.SUPPORT_SUBJECT, null) === url && S.supportMailto(S.SUPPORT_EMAIL, S.SUPPORT_SUBJECT, '  ') === url, 'unknown version: no body at all');
  ok(new URL(S.supportMailto(S.SUPPORT_EMAIL, S.SUPPORT_SUBJECT, 'a&b=c#d')).searchParams.get('body') === 'a&b=c#d', 'the body line is encoded, it cannot add parameters');
  ok(supportBodyLine(appVersionInfo({ expoConfig: { version: '2.0.0' }, platform: { ios: { buildNumber: '10' } } })) === 'App version 2.0.0 (10)'
    && supportBodyLine(appVersionInfo({ expoConfig: { version: '2.0.0' } })) === 'App version 2.0.0' && supportBodyLine(appVersionInfo(null)) === null,
    'body line = "App version <version> (<build>)" from expo-constants, nothing when unknown');
}
const settings = src('app/settings.tsx');
ok(/Linking\.openURL\(supportMailto\(SUPPORT_EMAIL, SUPPORT_SUBJECT, supportBodyLine\(version\)\)\)/.test(settings) && /const version = appVersionInfo\(Constants\);/.test(settings)
  && !/useGame|useGameSelector|AsyncStorage|SAVE_KEY|exportSave|Share|Clipboard|body=|Device|Platform\.|deviceName|osVersion/.test(settings),
  'Settings opens supportMailto() with only the version line and reads no club, save or device data');
ok(/which you can edit or delete/.test(settings), 'Settings tells the player the version line is editable');
ok(!/as-studio\.dk/.test(settings), 'Settings uses the constant, never its own copy of the address');

// Production guard: the EAS production profile with the support link is refused for an unapproved or unverified address.
const eas = JSON.parse(src('eas.json')) as { build: Record<string, { env?: Record<string, string> }> };
const prodEnv: Record<string, string> = { ...eas.build.production.env, EAS_BUILD_PROFILE: 'production' };
const tfaEnv: Record<string, string> = { ...eas.build['tf-a'].env, EAS_BUILD_PROFILE: 'tf-a' };
ok(prodEnv.EXPO_PUBLIC_FCI_FLAGS.split(',').includes('settings.support'), 'production lists settings.support');
ok(S.supportBuildDecision(prodEnv, false).fatal && /not verified/.test(S.supportBuildDecision(prodEnv, false).refusal ?? ''), 'production + unverified address: refused');
ok(!S.supportBuildDecision(prodEnv, true).fatal && !S.supportBuildDecision(prodEnv).fatal, 'production + approved, verified address: builds');
for (const other of ['other@as-studio.dk', 'Kontakt@as-studio.dk', 'kontakt@as-studio.dk ', 'someone@gmail.com', ''])
  ok(S.supportBuildDecision(prodEnv, true, other).fatal, `production + another address ${JSON.stringify(other)}: refused`);
ok(!S.supportBuildDecision(tfaEnv, false).fatal, 'tf-a (TF-B) + unverified address: builds');
ok(!S.supportBuildDecision({ ...prodEnv, EXPO_PUBLIC_FCI_FLAGS: 'ui.hudV2' }, false).fatal, 'production without the support link: not affected');
ok(!S.supportBuildDecision({ EXPO_PUBLIC_FCI_FLAGS: 'settings.support' }, false).fatal, 'local (non-EAS) builds: not affected');
{
  const appConfig = req('./app.config.js') as (ctx: { config: Record<string, unknown> }) => unknown;
  const saved = { ...process.env };
  const run = (env: Record<string, string>) => {
    process.env = { ...saved, ...env };
    for (const k of Object.keys(process.env)) if (k.startsWith('EAS_') && !(k in env)) delete process.env[k];
    try { appConfig({ config: { name: 'x', version: '1.2.0', ios: { buildNumber: '7' } } }); return 'ok'; } catch (e) { return String((e as Error).message); } finally { process.env = saved; }
  };
  const prod = run(prodEnv);
  ok(prod === 'ok', `app.config.js with the production profile builds with the approved, verified address (${prod})`);
  ok(run(tfaEnv) === 'ok', 'app.config.js with the tf-a profile: builds');
  const cfg = src('app.config.js');
  ok(cfg.indexOf('assertFeatureFlagBuildAllowed(process.env') < cfg.indexOf('assertSupportBuildAllowed(process.env')
    && cfg.indexOf('assertSupportBuildAllowed(process.env') < cfg.indexOf('return releaseVersion(process.env, config)'), 'app.config.js: flags -> support guard -> releaseVersion');
}

// Version and build: read from the binary through expo-constants.
ok(appVersionInfo({ expoConfig: { version: '2.0.0', ios: { buildNumber: '9' } }, platform: { ios: { buildNumber: '10' } } }).text === 'Version 2.0.0 (build 10)', 'native CFBundleVersion wins over the embedded config');
ok(appVersionInfo({ expoConfig: { version: '2.0.0', ios: { buildNumber: '9' } }, platform: { ios: { buildNumber: null } } }).text === 'Version 2.0.0 (build 9)', 'falls back to the embedded build number');
ok(appVersionInfo({ expoConfig: { version: '2.0.0' } }).text === 'Version 2.0.0', 'no build number (Expo Go / web): version only');
ok(appVersionInfo({ expoConfig: { version: '  ' } }).text === 'Version unavailable' && appVersionInfo(null).text === 'Version unavailable' && appVersionInfo({ expoConfig: null }).version === null,
  'nothing known: "Version unavailable", never an invented number');
ok(/import Constants from 'expo-constants';/.test(settings) && /appVersionInfo\(Constants\)/.test(settings), 'Settings reads the version from expo-constants');
const pkg = JSON.parse(src('package.json')) as { dependencies: Record<string, string>; devDependencies?: Record<string, string> };
ok(('expo-constants' in (pkg.devDependencies ?? {}) || 'expo-constants' in pkg.dependencies) && !('expo-application' in pkg.dependencies) && !('expo-application' in (pkg.devDependencies ?? {})), 'expo-constants is the existing dependency (no new package)');
ok(![settings, src('components/appVersion.ts')].some(t => /['"`]\d+\.\d+\.\d+['"`]|build \d/.test(t)), 'no hardcoded version or build in Settings / appVersion');
// The values the release profiles put into the binary (app.config.js releaseVersion) are what Constants reports.
{
  const { releaseVersion } = req('./app.config.js') as { releaseVersion(env: Record<string, string>, c: Record<string, unknown>): { version: string; ios: { buildNumber: string } } };
  const app = JSON.parse(src('app.json')).expo;
  const tfb = releaseVersion(eas.build['tf-a'].env as Record<string, string>, app);
  ok(appVersionInfo({ expoConfig: tfb }).text === `Version ${eas.build['tf-a'].env!.FCI_APP_VERSION} (build ${eas.build['tf-a'].env!.FCI_IOS_BUILD_NUMBER})`, `TF-B shows ${appVersionInfo({ expoConfig: tfb }).text}`);
}

// Flag OFF: Settings renders exactly the RC screen (no Support card; MoreScreen's slot is empty).
ok(/beforeDanger=\{support \? <SupportCard \/> : undefined\}/.test(settings) && /const support = useFeatureFlag\('settings\.support'\);/.test(settings), 'Support card only with settings.support');
const more = src('app/(tabs)/more.tsx');
ok((more.match(/\{beforeDanger\}/g) ?? []).length === 1 && /MoreScreen screen=\{moreSlotFor\(tabsV2\)\}/.test(more), 'More: one optional slot, the RC More tab passes none');

console.log(`support-version checks passed (${n} assertions)`);
