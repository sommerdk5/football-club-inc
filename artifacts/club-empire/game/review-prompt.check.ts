// 2.0.1 (owner order 17.12.2026): Apple's rating prompt (flag review.prompt) and the Settings link
// (flag settings.rateApp). Headless: the pure rules in components/reviewPrompt.ts plus static source
// checks of the component, Settings and the release profile.
//  - only at a positive moment (Promoted / Champions banner), never at start, at most once per version,
//    only from the 3rd session, never during a purchase or an ad;
//  - Apple's system prompt only (expo-store-review requestReview), no own "rate us" dialog;
//  - ads, purchases and prices unchanged (an interstitial may only be delayed after an ask).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as R from '../components/reviewPrompt';
import { FLAG_REGISTRY } from './contracts/flagRegistry';
import { isFeatureEnabled } from './contracts/featureFlags';
import { launchFlags, featureFlagBuildDecision } from './contracts/flagBuildPolicy';

let n = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); n++; };
assert.ok(!process.env.EXPO_PUBLIC_FCI_FLAGS, 'unset EXPO_PUBLIC_FCI_FLAGS before running checks');
const src = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

// --- Stored record -------------------------------------------------------------------------------
ok(JSON.stringify(R.parseReviewRecord(null)) === JSON.stringify({ v: 1, sessions: 0, askedVersion: null }), 'nothing stored: fresh record');
for (const bad of ['', '{', 'null', '[]', '"x"', '{"sessions":-4}', '{"sessions":"9"}', '{"sessions":NaN}'])
  ok(R.parseReviewRecord(bad).sessions === 0 && R.parseReviewRecord(bad).askedVersion === null, `unreadable ${JSON.stringify(bad)}: fresh record (never asks early)`);
const stored = R.serializeReviewRecord({ v: 1, sessions: 4, askedVersion: '2.0.1' });
ok(JSON.stringify(R.parseReviewRecord(stored)) === JSON.stringify({ v: 1, sessions: 4, askedVersion: '2.0.1' }), 'record round-trips');
ok(R.parseReviewRecord('{"sessions":2.7,"askedVersion":""}').sessions === 2 && R.parseReviewRecord('{"askedVersion":""}').askedVersion === null, 'sessions floored, empty version ignored');
ok(R.REVIEW_STORAGE_KEY.startsWith('club-empire/') && !/save|game/i.test(R.REVIEW_STORAGE_KEY.replace('club-empire/', '')), 'own storage key, outside the game save');

// --- Sessions ------------------------------------------------------------------------------------
ok(R.countSession(R.EMPTY_RECORD).sessions === 1 && R.EMPTY_RECORD.sessions === 0, 'cold start counts one session (record not mutated)');
ok(!R.isNewSessionOnReturn(null, 1e9), 'no background time: no new session');
ok(!R.isNewSessionOnReturn(1_000, 1_000 + R.NEW_SESSION_AFTER_MS - 1), 'short break: same session');
ok(R.isNewSessionOnReturn(1_000, 1_000 + R.NEW_SESSION_AFTER_MS), '30 min break: new session');
ok(R.MIN_SESSIONS === 3 && R.NEW_SESSION_AFTER_MS === 30 * 60_000 && R.MIN_FOREGROUND_MS >= 60_000, 'owner order: at least 3 sessions; a session = cold start or 30 min break; 1 min in the foreground');

// --- Decision ------------------------------------------------------------------------------------
const base: R.ReviewInput = {
  flagOn: true, isIos: true, record: { v: 1, sessions: 3, askedVersion: null }, version: '2.0.1', bannerKind: 'promoted',
  msInForeground: 5 * 60_000, appActive: true, purchaseInProgress: false, rewardedShowing: false, interstitialShowing: false,
};
const d = (p: Partial<R.ReviewInput>) => R.reviewDecision({ ...base, ...p });
ok(d({}) === 'ask', '3rd session, promoted banner, idle in the foreground: ask');
ok(d({ bannerKind: 'champions' }) === 'ask', 'Division 1 title (Champions): ask');
for (const k of ['relegated', 'season', 'match', 'matchday', null, undefined, 'PROMOTED'])
  ok(d({ bannerKind: k as string | null | undefined }) === 'not-positive', `banner ${String(k)}: never`);
ok(d({ flagOn: false }) === 'flag-off', 'flag OFF: never');
ok(d({ isIos: false }) === 'not-ios', 'not iOS: never');
ok(d({ record: null }) === 'loading', 'record not loaded yet: never');
ok(d({ version: null }) === 'no-version' && d({ version: '' }) === 'no-version', 'unknown app version: never');
ok(d({ record: { v: 1, sessions: 2, askedVersion: null } }) === 'too-few-sessions' && d({ record: { v: 1, sessions: 0, askedVersion: null } }) === 'too-few-sessions', 'fewer than 3 sessions: never');
ok(d({ record: { v: 1, sessions: 50, askedVersion: '2.0.1' } }) === 'already-asked', 'already asked in this version: never again');
ok(d({ record: { v: 1, sessions: 50, askedVersion: '2.0.0' } }) === 'ask', 'asked in an earlier version: may ask once in the new one');
ok(d({ msInForeground: 0 }) === 'too-soon' && d({ msInForeground: R.MIN_FOREGROUND_MS - 1 }) === 'too-soon' && d({ msInForeground: NaN }) === 'too-soon', 'right after start or a return: never');
ok(d({ msInForeground: R.MIN_FOREGROUND_MS }) === 'ask', 'after a minute in the foreground: ask');
for (const k of ['appActive', 'purchaseInProgress', 'rewardedShowing', 'interstitialShowing'] as const)
  ok(d({ [k]: k === 'appActive' ? false : true }) === 'busy', `${k === 'appActive' ? 'app not active' : k}: never`);
{
  // Once per version end to end: after markAsked the same version never asks again.
  const r1 = R.markAsked(base.record!, '2.0.1');
  ok(d({ record: r1 }) === 'already-asked' && R.markAsked(r1, '2.0.2').askedVersion === '2.0.2' && r1.sessions === base.record!.sessions, 'markAsked: once per version, sessions kept');
}
// A new install with 3 sessions needs 3 cold starts: 1st and 2nd never ask.
{
  let r = R.EMPTY_RECORD;
  const seen: string[] = [];
  for (let i = 0; i < 3; i++) { r = R.countSession(r); seen.push(d({ record: r })); }
  ok(JSON.stringify(seen) === JSON.stringify(['too-few-sessions', 'too-few-sessions', 'ask']), `sessions 1-3: ${seen.join(', ')}`);
}
ok(R.APP_STORE_REVIEW_URL === 'https://apps.apple.com/app/id6840331126?action=write-review', 'Settings link: the App Store review page of app 6840331126');
ok(R.REVIEW_AD_HOLD_MS > 0 && R.REVIEW_AD_HOLD_MS <= 120_000 && R.REVIEW_DELAY_MS > 0 && R.REVIEW_DELAY_MS < 3_000, 'short delay after the banner; ads only delayed, briefly');

// --- Flags ---------------------------------------------------------------------------------------
ok('review.prompt' in FLAG_REGISTRY && 'settings.rateApp' in FLAG_REGISTRY, 'both flags registered');
ok(FLAG_REGISTRY['review.prompt'].serverMayDisable && FLAG_REGISTRY['settings.rateApp'].serverMayDisable, 'both can be switched off by the server kill switch');
ok(JSON.stringify(FLAG_REGISTRY['settings.rateApp'].requiresFlags) === JSON.stringify(['settings.support']), 'rate link lives in the Support card: needs settings.support');
ok(!isFeatureEnabled('review.prompt') && !isFeatureEnabled('settings.rateApp'), 'OFF by default');
for (const p of ['production', 'tf-a'] as const) {
  const f = launchFlags(p);
  ok(f.includes('review.prompt') && f.includes('settings.rateApp') && f.indexOf('settings.support') < f.indexOf('settings.rateApp'), `${p}: lists both flags`);
}
ok(featureFlagBuildDecision({ EXPO_PUBLIC_FCI_FLAGS: 'settings.rateApp', EAS_BUILD_PROFILE: 'production' }).fatal, 'EAS build with the rate link but without settings.support: refused');

// --- Component and Settings (static) ------------------------------------------------------------
const comp = src('components/ReviewPrompter.tsx');
ok(/import \* as StoreReview from 'expo-store-review';/.test(comp) && /StoreReview\.requestReview\(\)/.test(comp) && /StoreReview\.isAvailableAsync\(\)/.test(comp), "Apple's system prompt via expo-store-review (only when StoreKit is available)");
ok(!/Alert\.|<Modal|<Text|stars?\b/i.test(comp.replace(/\/\/.*$/gm, '')), 'no own dialog, text or star UI');
ok(/useFeatureFlag\('review\.prompt'\) && Platform\.OS === 'ios'/.test(comp) && /reviewDecision\(/.test(comp) && /markAsked\(/.test(comp), 'component: flag + iOS, decision from reviewPrompt.ts, marks the version');
ok(comp.indexOf('markAsked(') < comp.indexOf('StoreReview.requestReview()') && comp.indexOf('holdInterstitialFor(') < comp.indexOf('StoreReview.requestReview()'), 'marks the version and holds the next interstitial before asking');
ok(!/useGame\(\)|useGameActions|dispatch|SAVE_KEY|purchase\(|Purchases\./.test(comp), 'component never touches the game, the save or purchases');
const layout = src('app/_layout.tsx');
ok(/<InterstitialPacer \/>\s*<ReviewPrompter \/>/.test(layout), 'mounted next to InterstitialPacer inside GameProvider');
const settings = src('app/settings.tsx');
ok(/const rateApp = useFeatureFlag\('settings\.rateApp'\);/.test(settings) && /\{rateApp && \(\s*<Btn testID="rate-app"[^>]*label="Rate Football Club Inc"/.test(settings)
  && /Linking\.openURL\(APP_STORE_REVIEW_URL\)/.test(settings), 'Settings: "Rate Football Club Inc" opens the review page, only with settings.rateApp');
const adState = src('components/adState.ts');
ok(/export function holdInterstitialFor\(holdMs: number\) \{\s*state\.lastInteractionAt = Math\.max\(state\.lastInteractionAt, Date\.now\(\) \+ holdMs\);\s*\}/.test(adState), 'ads: the hold only moves the existing idle gate later');

// --- Release profile -----------------------------------------------------------------------------
const eas = JSON.parse(src('eas.json')) as { build: Record<string, { env?: Record<string, string> }> };
const prod = eas.build.production.env!;
ok(prod.FCI_APP_VERSION === '2.0.1' && prod.FCI_IOS_BUILD_NUMBER === '11', 'production: 2.0.1 (11)');
const pkg = JSON.parse(src('package.json')) as { dependencies: Record<string, string>; devDependencies: Record<string, string> };
ok(/^~58\.0\.\d+$/.test(pkg.devDependencies['expo-store-review'] ?? ''), 'expo-store-review pinned to the SDK 58 line');

console.log(`review-prompt checks passed (${n} assertions)`);
