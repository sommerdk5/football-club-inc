// Audit M-2 (CLAUDE_REVIEW/launch/indsendelse.md §3.1): the EAS `production` profile is the App Store
// build. Headless: reads eas.json, .replit and the flag registry. Nothing is built.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { FLAG_REGISTRY } from './contracts/flagRegistry';
import policy from '../testSaveBuildPolicy';

let n = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); n++; };
type Profile = { distribution?: string; credentialsSource?: string; autoIncrement?: boolean; extends?: string; env?: Record<string, string> };
const eas = JSON.parse(readFileSync(new URL('../eas.json', import.meta.url), 'utf8')) as {
  build: Record<string, Profile>; submit: Record<string, { ios?: { ascAppId?: string } }>;
};
const prod = eas.build.production;
const tfa = eas.build['tf-a'];
ok(prod && tfa, 'eas.json has the production and tf-a profiles');
const env = prod.env ?? {};

// Store build, signed like tf-a, no inheritance (every value is visible in this one block).
ok(prod.distribution === 'store' && prod.credentialsSource === 'local' && prod.credentialsSource === tfa.credentialsSource
  && prod.autoIncrement === false && !prod.extends, 'production: store distribution, local credentials like tf-a, no autoIncrement, no extends');
ok(eas.submit.production?.ios?.ascAppId === eas.submit['tf-a']?.ios?.ascAppId, 'production submits to the same App Store Connect app');

// Version 2.0.2 (owner decisions 30.12.2026): build number above tf-a's (TF-A 8, TF-B 9) and above
// 2.0.0 (10), 2.0.1 (11) and a build 12 that App Store Connect already holds (owner, 30.12.2026);
// production 13. Apple rejected 2.0.2 (13) on upload (ITMS-90186/90062: 2.0.2 is already approved),
// so the same code ships as 2.0.3 (14); 13 is not reused.
ok(env.FCI_APP_VERSION === '2.0.3', 'FCI_APP_VERSION is 2.0.3');
const build = Number(env.FCI_IOS_BUILD_NUMBER);
ok(/^\d+$/.test(env.FCI_IOS_BUILD_NUMBER ?? '') && build > Number(tfa.env?.FCI_IOS_BUILD_NUMBER) && build === 14, `build number ${env.FCI_IOS_BUILD_NUMBER} > tf-a's ${tfa.env?.FCI_IOS_BUILD_NUMBER}`);

// Production host only; never staging or a placeholder.
ok(env.EXPO_PUBLIC_DOMAIN === 'club-empire.replit.app' && policy.PRODUCTION_DOMAINS.includes(env.EXPO_PUBLIC_DOMAIN), 'domain is exactly the production host');
ok(!/staging|SET-STAGING|placeholder|localhost|\.invalid/i.test(JSON.stringify(prod)), 'no staging, placeholder or local host anywhere in the profile');

// No test save, no internal export, not a test-save profile.
ok(!(policy.FLAG in env) && !JSON.stringify(prod).includes(policy.FLAG) && !policy.TEST_SAVE_PROFILES.includes('production'), 'no test-save import (flag absent; production is not a test-save profile)');
const flags = (env.EXPO_PUBLIC_FCI_FLAGS ?? '').split(',').map(f => f.trim()).filter(Boolean);
const registry = FLAG_REGISTRY as Record<string, { internalOnly?: boolean }>;
ok(flags.length > 0 && flags.every(f => f in registry), `every flag is registered: ${flags.filter(f => !(f in registry)).join(', ')}`);
ok(!flags.includes('save.exportInternal') && flags.every(f => !registry[f].internalOnly), 'no internal-only flags (save.exportInternal)');
ok(flags.includes('settings.privacyPolicy') && flags.includes('brand.shortName'), 'privacy policy link (audit H-1) and short name ON');
// The flag list is exactly the production launch list (flagBuildPolicy.js launchFlags: register minus
// LAUNCH_EXCLUDED, owner decision D2 6.12.2026), i.e. tf-a's list plus the privacy link.
const flagPolicy = createRequire(new URL('../package.json', import.meta.url))('./game/contracts/flagBuildPolicy.js') as {
  launchFlags(profile: string): string[]; FLAG_DEPENDENCIES: Record<string, readonly string[]>;
  featureFlagBuildDecision(env: Record<string, string | undefined>): { refusal: string | null };
};
ok(JSON.stringify(flags) === JSON.stringify(flagPolicy.launchFlags('production')), 'flags = launchFlags(production), in register order');
for (const f of ['squad.directActions', 'squad.multiSelectUndo', 'ui.consequences']) ok(!flags.includes(f), `D2: ${f} not in production`);
const tfaFlags = (tfa.env?.EXPO_PUBLIC_FCI_FLAGS ?? '').split(',').filter(Boolean);
ok(JSON.stringify([...flags].sort()) === JSON.stringify([...tfaFlags, 'settings.privacyPolicy'].filter((f, i, a) => a.indexOf(f) === i).sort()),
  'flags = tf-a set + settings.privacyPolicy');
for (const f of flags) for (const p of flagPolicy.FLAG_DEPENDENCIES[f] ?? []) ok(flags.includes(p), `${f} with ${p}`);
ok(flagPolicy.featureFlagBuildDecision({ EXPO_PUBLIC_FCI_FLAGS: flags.join(','), EAS_BUILD_PROFILE: 'production', EXPO_PUBLIC_DOMAIN: env.EXPO_PUBLIC_DOMAIN }).refusal === null, 'the EAS flag guard accepts the production list');
ok(new Set(flags).size === flags.length, 'no duplicate flags');

// Ads and purchases (docs/admob-ios.md, CLAUDE_REVIEW/06-monetization.md F-01): live ads exactly "true";
// the Apple sandbox stays on so App Review and TestFlight can buy.
ok(env.EXPO_PUBLIC_ADMOB_LIVE_ADS === 'true', 'EXPO_PUBLIC_ADMOB_LIVE_ADS is exactly "true"');
ok(env.EXPO_PUBLIC_ENABLE_APPLE_SANDBOX === 'true', 'Apple sandbox not disabled');
// Sandbox/test-store keys never in production; the iOS key is the existing appl_ key.
ok(!Object.keys(env).some(k => /TEST/i.test(k)) && !/\btest_[A-Za-z0-9]/.test(JSON.stringify(prod)), 'no RevenueCat Test Store key or test variable');
const replitIosKey = readFileSync(new URL('../../../.replit', import.meta.url), 'utf8').match(/EXPO_PUBLIC_REVENUECAT_IOS_API_KEY\s*=\s*"([^"]+)"/)?.[1];
ok(/^appl_/.test(env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY ?? '') && env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY === replitIosKey
  && env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY === tfa.env?.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY, 'RevenueCat iOS key = the existing appl_ key (as tf-a)');
// Only the reviewed variables: anything new needs a review of this check.
ok(JSON.stringify(Object.keys(env).sort()) === JSON.stringify(['EXPO_PUBLIC_ADMOB_LIVE_ADS', 'EXPO_PUBLIC_DOMAIN', 'EXPO_PUBLIC_ENABLE_APPLE_SANDBOX',
  'EXPO_PUBLIC_FCI_FLAGS', 'EXPO_PUBLIC_REVENUECAT_IOS_API_KEY', 'FCI_APP_VERSION', 'FCI_IOS_BUILD_NUMBER']), 'production env has exactly the reviewed variables');
// Live ads only in production: the test profiles keep demo units.
ok(Object.entries(eas.build).every(([name, p]) => name === 'production' || p.env?.EXPO_PUBLIC_ADMOB_LIVE_ADS === undefined), 'live ads only in the production profile');

console.log(`production-profile checks passed (${n} assertions)`);
