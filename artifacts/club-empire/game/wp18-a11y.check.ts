// WP18: accessibility pass on the Part A UI from WP06/WP06b (A-DS-23, A-DS-40/41). Headless: pure
// rules, contrast of the new colour pairs and source checks. Flags a11y.* OFF = RC behaviour.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = (p: string) => readFileSync(p, 'utf8');
let n = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); n++; };
assert.ok(!process.env.EXPO_PUBLIC_FCI_FLAGS, 'unset EXPO_PUBLIC_FCI_FLAGS before running checks');

const A = await import('../components/a11yShell');
const T = await import('../constants/tokens');
const { FLAG_REGISTRY } = await import('./contracts/flagRegistry');
const { isFeatureEnabled } = await import('./contracts/featureFlags');
const c = (await import('../constants/colors')).default.light;

for (const f of ['a11y.dynamicType', 'a11y.reduceMotion'] as const) ok(FLAG_REGISTRY[f].defaultValue === false && !isFeatureEnabled(f) && FLAG_REGISTRY[f].owner === 'WP18', `${f}: OFF, WP18`);

// A-DS-41 Dynamic Type: HUD capped at 1.3×, no cap (RC) with the flag OFF.
ok(A.hudFontScale(false) === undefined && A.hudFontScale(true) === 1.3, 'HUD font scale cap 1.3× only with the flag');
const ui = src('components/ui.tsx');
ok((ui.match(/maxFontSizeMultiplier=\{scale\}/g) ?? []).length === 14 && (ui.match(/const scale = useHudFontScale\(\);/g) ?? []).length === 6, 'every HUD text (RC and compact) carries the cap');
ok(/numberOfLines=\{wrap \? undefined : 1\}/.test(src('components/WinChanceTier.tsx')), 'tier word wraps with Dynamic Type');

// A-DS-40 Reduce Motion: fades ≤ 120 ms, no scale/spring/slide; needs flag AND the system setting.
ok(A.REDUCED_FADE_MS <= 120 && !A.reduceMotion(false, true) && !A.reduceMotion(true, false) && A.reduceMotion(true, true), 'reduce motion = flag ∧ system');
ok((ui.match(/entering=\{reduce \? FadeIn\.duration\(REDUCED_FADE_MS\) : FadeInDown\.springify\(\)\.damping\(14\)\} exiting=\{reduce \? FadeOut\.duration\(REDUCED_FADE_MS\) : FadeOutDown\.duration\(220\)\}/g) ?? []).length === 2, 'banners: fade only with reduced motion, RC animation otherwise');
ok((ui.match(/if \(reduce\) \{ pop\.value = 1; return; \}/g) ?? []).length === 2, 'banners: no pop');
ok(/if \(reduce && \(d > [^\n]+\n[^\n]+\n\s+flash\.value = 0\.6;\n\s+flash\.value = withTiming\(0, \{ duration: REDUCED_FADE_MS \}\);\n\s+\} else if/.test(ui), 'cash: one ≤ 120 ms fade, no bounce');

// A-DS-23 contrast ≥ 4.5:1 for the text colour pairs the new UI uses.
const pairs: [string, string, string][] = [
  ['HUD kicker gold on navy', c.accent, c.secondary], ['HUD cash cream on navy', c.secondaryForeground, c.secondary],
  ['net/min mint on navy', c.mint, c.secondary], ['net/min rose on navy', c.rose, c.secondary],
  ['ring value cream on navy', c.secondaryForeground, c.secondary], ['shop "+" navy on gold', c.secondary, c.accent],
  ['win tier on card', c.turfDark, c.card], ['muted text on card', c.mutedForeground, c.card],
  ['tokens v2 positive on background', T.SEMANTIC.positive, c.background], ['tokens v2 positive on card', T.SEMANTIC.positive, c.card],
];
for (const [what, fg, bg] of pairs) ok(T.contrastRatio(fg, bg) >= 4.5, `${what}: ${T.contrastRatio(fg, bg).toFixed(2)}:1`);

// A-DS-23 touch targets ≥ 44 pt and VoiceOver labels on every new control.
ok(/gear: \{ width: 44, height: 44/.test(ui) && /ring: \{ width: 44, height: 44/.test(ui), 'gear and matchday ring are 44 × 44');
ok(/testID="hud-shop"[^\n]*accessibilityRole="button"\n\s+accessibilityLabel=\{shopFromBalanceLabel\([^\n]*hitSlop=\{\{ top: 8, bottom: 8, left: 8, right: 8 \}\}/.test(ui), 'balance: button, labelled, enlarged hit area (24 pt text + 16 pt slop)');
ok(/testID="hud-settings"[^\n]*accessibilityRole="button" accessibilityLabel="Settings" accessibilityHint="Opens club settings"/.test(ui), 'gear: labelled with a hint');
ok(/testID="hud-league" onPress=\{\(\) => \{ tap\(\); router\.push\('\/league'\); \}\} accessibilityRole="button"\n\s+accessibilityLabel=\{a11y\} accessibilityHint="Opens the matchday results"/.test(ui), 'ring: labelled with a hint');
ok(/testID="hud-net" accessibilityLabel=\{`Net income \$\{hudMoney\(net\)\} per minute`\}/.test(ui), 'net/min line read as a sentence');
const tier = src('components/WinChanceTier.tsx');
ok(/accessible=\{!grouped\} accessibilityLabel=\{grouped \? undefined : t\.a11y\}/.test(tier), 'win tier: one VoiceOver element with the tier word');

console.log(`wp18-a11y checks passed (${n} assertions)`);
