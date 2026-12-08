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
ok((ui.match(/maxFontSizeMultiplier=\{scale\}/g) ?? []).length === 13 && ui.includes("maxFontSizeMultiplier={ringTextScale(scale)}") && (ui.match(/const scale = useHudFontScale\(\);/g) ?? []).length === 7, 'every HUD text (RC, compact and the round-3 QuickChips split out of Hud) carries the cap');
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
ok(/testID="hud-net" accessibilityLabel=\{`Net income \$\{moneyA11y\(net\)\} per minute`\}/.test(ui), 'net/min line read as a sentence');
const tier = src('components/WinChanceTier.tsx');
ok(/accessible=\{!grouped\} accessibilityLabel=\{grouped \? undefined : t\.a11y\}/.test(tier), 'win tier: one VoiceOver element with the tier word');

// --- Review round (REVIEW-wp18-a9cf4ae) ----------------------------------------------------------------
// R1: contrast with opacity, on the real backgrounds (alpha-blended), for every HUD text pair.
{
  const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const alphaOf = (h: string) => (h.length === 9 ? parseInt(h.slice(7, 9), 16) / 255 : 1);
  const toHex = (rgb: number[]) => `#${rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
  /** Colour `fg` (optionally #RRGGBBAA) with extra opacity, composited over `bg`. */
  const over = (fg: string, bg: string, opacity = 1) => {
    const a = alphaOf(fg) * opacity; const f = hex(fg.slice(0, 7)); const b = hex(bg.slice(0, 7));
    return toHex(f.map((v, i) => v * a + b[i] * (1 - a)));
  };
  const chipUnaffordable = over('#FFF8EC24', c.secondary);
  const RC_OPACITY = 0.85;
  const cases: [string, string, string, number][] = [
    // [what, text colour, background, text opacity with ui.designTokensV2 ON]
    ['chip price on turf (affordable)', c.secondaryForeground, c.primary, 1],
    ['chip price on gold (free)', c.secondary, c.accent, 1],
    ['chip price on unaffordable chip', c.secondaryForeground, chipUnaffordable, 1],
    ['chip title on turf', c.secondaryForeground, c.primary, 1],
    ['NET label gold on navySoft', c.accent, c.navySoft, 1],
    ['NET value mint on navySoft', c.mint, c.navySoft, 1],
    ['NET value rose on navySoft', c.rose, c.navySoft, 1],
    ['waiting matchday label on navySoft', '#FFF8ECB8', c.navySoft, 1],
    ['matchday value on navySoft', c.secondaryForeground, c.navySoft, 1],
  ];
  for (const [what, fg, bg, op] of cases) {
    const ratio = T.contrastRatio(over(fg, bg, op), bg);
    ok(ratio >= 4.5, `${what}: ${ratio.toFixed(2)}:1 with opacity`);
  }
  // The RC value is why the flag changes it (documents the RC defect without changing RC).
  ok(T.contrastRatio(over(c.secondaryForeground, c.primary, RC_OPACITY), c.primary) < 4.5, 'RC chip price (0.85 on turf) is below 4.5:1');
  ok(/chipS: \{ fontFamily: F\.m, fontSize: fs\(11\), opacity: 0\.85 \}/.test(ui) && /const chipPriceOpacity = useFeatureFlag\('ui\.designTokensV2'\) \? 1 : undefined;/.test(ui)
    && /\[s\.chipS, \{ color: q\.cost === 0 \? c\.secondary : c\.secondaryForeground \}, chipPriceOpacity !== undefined && \{ opacity: chipPriceOpacity \}\]/.test(ui), 'chip price: full opacity only with ui.designTokensV2, RC otherwise');
}
// R2: the hooks cannot bypass the pure rules; chip height and pill slop are locked.
{
  const hooks = src('hooks/useA11y.ts');
  ok(/export const useHudFontScale = \(\): number \| undefined => hudFontScale\(useFeatureFlag\('a11y\.dynamicType'\)\);/.test(hooks), 'useHudFontScale reads a11y.dynamicType through hudFontScale');
  ok(/const flag = useFeatureFlag\('a11y\.reduceMotion'\);\n\s+const os = useReducedMotion\(\);\n\s+return reduceMotion\(flag, os\);/.test(hooks), 'useReduceMotion = reduceMotion(flag, system)');
  ok(!/return os;|return flag;|\|\|/.test(hooks.slice(hooks.indexOf('export function useReduceMotion'))), 'no shortcut around the flag');
  const chip = ui.match(/chip: \{[^}]*\}/)?.[0] ?? '';
  ok(/minHeight: 44/.test(chip), 'quick chips ≥ 44 pt high');
  const pill = ui.match(/hudPill: \{[^}]*\}/)?.[0] ?? '';
  const padV = Number(pill.match(/paddingVertical: (\d+)/)?.[1]);
  ok(/testID="hud-league" onPress=\{\(\) => \{ tap\(\); router\.push\('\/league'\); \}\} accessibilityRole="button" hitSlop=\{\{ top: 7, bottom: 7 \}\}/.test(ui)
    && padV * 2 + 16 + 7 + 7 >= 44, 'matchday pill: 2×7 padding + 16 pt line + 2×7 slop ≥ 44 pt');
}
// N1: ring clock fits the 44 pt ring at the cap; cash stays on one line in the compact HUD (SE).
{
  ok(A.ringTextScale(undefined) === undefined && A.ringTextScale(1.3) === 1.1 && A.RING_MAX_FONT_SCALE === 1.1, 'ring text cap 1.1× (RC: none)');
  const interDigitEm = 1385 / 2048; const interColonEm = 0.3; // widest digit + generous colon
  ok((4 * interDigitEm + interColonEm) * 12 * A.RING_MAX_FONT_SCALE < 44, '"59:59" at 12 pt × 1.1 fits 44 pt');
  ok(/<Text maxFontSizeMultiplier=\{ringTextScale\(scale\)\} adjustsFontSizeToFit=\{scale !== undefined\}/.test(ui), 'ring clock also shrinks to fit');
  ok(/<Text maxFontSizeMultiplier=\{scale\} numberOfLines=\{scale !== undefined \? 1 : undefined\} adjustsFontSizeToFit=\{scale !== undefined\} minimumFontScale=\{scale !== undefined \? 0\.6 : undefined\}\n\s+style=\{\[s\.cash/.test(ui), 'cash: one line, shrink to fit with Dynamic Type; RC props when OFF');
}

console.log(`wp18-a11y checks passed (${n} assertions)`);
