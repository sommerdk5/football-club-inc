import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isProductionBuild, showTestAdsNotice } from '../components/adPolicy';

// "Test ads only. No live ads are enabled in this build." must never appear in a production
// (App Store release) build, also not when that build runs in the sandbox (App Review/TestFlight)
// and therefore uses Google's test units (CLAUDE_REVIEW/09-app-store.md F-04).

// Production build signal: live-ads approval flag or the production API host (any spelling).
assert.equal(isProductionBuild('true', 'fci-staging.replit.app'), true, 'live-ads flag = production build');
for (const d of ['club-empire.replit.app', 'https://club-empire.replit.app/', ' CLUB-EMPIRE.replit.app ']) {
  assert.equal(isProductionBuild(undefined, d), true, `production host ${JSON.stringify(d)}`);
}
for (const d of [undefined, '', 'fci-staging.replit.app', 'localhost:8080', 'club-empire.replit.app.evil.test']) {
  assert.equal(isProductionBuild(undefined, d), false, `not production: ${JSON.stringify(d)}`);
}
assert.equal(isProductionBuild('false', 'fci-staging.replit.app'), false);

// Notice only in non-production builds with ads supported, not live, not ad-free.
const base = { productionBuild: false, adsSupported: true, liveAds: false, adFree: false };
assert.equal(showTestAdsNotice(base), true, 'test build with test ads shows the notice');
assert.equal(showTestAdsNotice({ ...base, productionBuild: true }), false, 'production build with ads not live shows nothing');
assert.equal(showTestAdsNotice({ ...base, liveAds: true }), false);
assert.equal(showTestAdsNotice({ ...base, adFree: true }), false);
assert.equal(showTestAdsNotice({ ...base, adsSupported: false }), false);

// Wiring: the only place the text appears is gated by showTestAdsNotice with the build constant.
const src = readFileSync(new URL('../components/SponsorMessage.tsx', import.meta.url), 'utf8');
const lines = src.split('\n').filter((l) => l.includes('Test ads only'));
assert.equal(lines.length, 1, 'notice text appears once');
assert(lines[0].includes('showTestAdsNotice({ productionBuild: PRODUCTION_BUILD'), 'notice is gated by showTestAdsNotice');
assert(src.includes('const PRODUCTION_BUILD = isProductionBuild(process.env.EXPO_PUBLIC_ADMOB_LIVE_ADS, process.env.EXPO_PUBLIC_DOMAIN);'),
  'PRODUCTION_BUILD uses the build-time flag and API domain');

console.log('testAdsNotice: OK');
