// WP06b: HUD v2, design tokens v1.1 and typography (MASTER-del-A §5.2–5.4). Headless: pure rules plus
// source checks. Every change is behind ui.hudV2 / ui.typographyV2 / ui.designTokensV2 (OFF = RC).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { advance, createGame } from './engine';
import { formatMoney } from './money';

const src = (p: string) => readFileSync(p, 'utf8');
let n = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); n++; };
assert.ok(!process.env.EXPO_PUBLIC_FCI_FLAGS, 'unset EXPO_PUBLIC_FCI_FLAGS before running checks');

const run = () => JSON.stringify(advance(createGame(77_077), 1_800));
const before = run();
const T = await import('../constants/tokens');
const typo = await import('../components/typography');
const hud = await import('../components/hudShell');
const { FLAG_REGISTRY } = await import('./contracts/flagRegistry');
const { isFeatureEnabled } = await import('./contracts/featureFlags');
const colors = (await import('../constants/colors')).default.light;
ok(run() === before, 'engine output byte-identical after importing the design modules');

for (const f of ['ui.hudV2', 'ui.typographyV2', 'ui.designTokensV2'] as const) {
  ok(FLAG_REGISTRY[f].defaultValue === false && !isFeatureEnabled(f) && FLAG_REGISTRY[f].owner === 'WP06', `${f}: OFF by default, WP06`);
}

// --- Tokens (A-DS-14, A-DS-20–24) ---------------------------------------------------------------------
ok(Object.values(T.TYPE).map(t => t.size).join() === '12,13,15,17,20,24,32', 'A-DS-14: seven text sizes');
ok(Object.values(T.DISPLAY_SIZES).join() === '22,30,44,64', 'A-DS-14: four display numeral sizes');
const base: [string, string][] = [['secondary', '#14213D'], ['navySoft', '#24345E'], ['accent', '#F4C430'], ['goldSoft', '#FFF0BF'], ['primary', '#1B7A43'],
  ['primaryEdge', '#12592F'], ['turf', '#3FA35B'], ['primarySoft', '#DDF2E3'], ['mint', '#9BE5AE'], ['rose', '#FFA594'], ['card', '#FFFBF0'],
  ['primaryForeground', '#FFF8EC'], ['background', '#EEF1E2'], ['muted', '#E3E3CF'], ['border', '#D6D6BE'], ['mutedForeground', '#5E6253'],
  ['alert', '#E4482F'], ['destructive', '#B3261E'], ['positive', '#2E7F45']];
ok(base.every(([k, v]) => (colors as Record<string, string>)[k] === v), 'A-DS-20: base palette in colors.ts unchanged (positive stays RC; v1.1 change is behind the flag)');
ok(T.contrastRatio(T.SEMANTIC.positive, colors.background) >= 4.5 && T.contrastRatio(T.SEMANTIC.positive, colors.card) >= 4.5, 'A-DS-21: positive #1B7A43 ≥ 4.5:1 on background and card');
ok(T.contrastRatio(colors.positive, colors.background) < 4.5, 'why it changes: RC positive is below 4.5:1 on the background');
ok(T.contrastRatio(T.SEMANTIC.negative, colors.card) >= 4.5 && T.contrastRatio(T.SEMANTIC.alert, colors.background) < 4.5, 'A-DS-21: negative text passes; alert is fill-only');
ok(T.contrastRatio(T.SEMANTIC.navy300, colors.secondary) >= 4.5 && T.contrastRatio(colors.mint, colors.secondary) >= 4.5 && T.contrastRatio(colors.rose, colors.secondary) >= 4.5, 'text on navy ≥ 4.5:1');
ok(T.DEPT.join() === '#F4C430,#FF8A3D,#E4482F,#4F7CFF,#14213D' && T.DEPT[2] !== T.TALENT_PROPOSAL.fill, 'A-DS-22: department tokens = RC; Talent unchanged until approved');
ok(/export const DEPT_COLORS: string\[\] = \[\.\.\.DEPT\];/.test(src('components/Grounds.tsx')), 'A-DS-22: DEPT_COLORS reads the token (one place)');
ok(T.PART_B.transition === '#5B3FA8' && T.PART_B.farewell === '#2B2141', 'A-DS-24: transition/farewell defined');
ok(T.TAP_MIN === 44 && T.MIN_TEXT_CONTRAST === 4.5, 'A-DS-23 constants');
const useColorsSrc = src('hooks/useColors.ts');
ok(useColorsSrc.includes("tokensV2 ? { ...palette, positive: SEMANTIC.positive, radius: colors.radius } : { ...palette, radius: colors.radius }"), 'useColors: RC object when ui.designTokensV2 is OFF');

// --- Typography (A-DS-10–13) ------------------------------------------------------------------------
let same = true;
for (let s = 1; s <= 64; s++) if (typo.fs(s, false) !== s || typo.numFont(s, 'Inter_700Bold', false) !== 'Inter_700Bold') same = false;
ok(same && typo.fs(11) === 11 && typo.numFont(24, 'X') === 'X', 'OFF: sizes and fonts unchanged');
ok([9, 10, 11].every(s => typo.fs(s, true) === 12) && typo.fs(12, true) === 12 && typo.fs(13, true) === 13, 'A-DS-13: 12 pt floor');
ok(typo.numFont(14, 'I', true) === 'I' && typo.numFont(15, 'I', true) === typo.DISPLAY_FONT && typo.numFont(64, 'I', true) === typo.DISPLAY_FONT, 'A-DS-11: Big Shoulders from 15 pt');
const sig = (t: string) => (t.replace(/[^0-9]/g, '').replace(/^0+/, '').length);
const parse = (t: string) => {
  const m = t.match(/^(-?)\$([\d.]+)(Qa|[KMBT])?$/); if (!m) return NaN;
  return (m[1] ? -1 : 1) * Number(m[2]) * ({ K: 1e3, M: 1e6, B: 1e9, T: 1e12, Qa: 1e15 } as Record<string, number>)[m[3] ?? ''] ?? 1;
};
let sigOk = true; let closeOk = true; let bad = '';
let seed = 7;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
for (let i = 0; i < 20_000; i++) {
  const v = Math.floor(10 ** (rnd() * 18)) * (i % 7 === 0 ? -1 : 1);
  const t = typo.moneySig4(v);
  if (Math.abs(v) < 1e18 && sig(t) > 4) { sigOk = false; bad ||= `${v} -> ${t}`; }
  const back = Math.abs(parse(t) || 0) || Number(t.replace(/[^0-9.]/g, ''));
  if (Math.abs(v) >= 1e4 && Math.abs(v) < 1e18 && Math.abs(back - Math.abs(v)) / Math.abs(v) > 5e-4) { closeOk = false; bad ||= `close ${v} -> ${t}`; }
}
for (const edge of [9_999, 10_000, 999_950, 999_999, 1e6, 123_456_789, 999_999_999_999_999, 1e18]) if (typo.moneySig4(edge).replace(/[^0-9]/g, '').replace(/^0+/, '').length > 4 && edge < 1e18) { sigOk = false; bad ||= `edge ${edge} -> ${typo.moneySig4(edge)}`; }
ok(sigOk, `A-DS-11: at most 4 significant digits ${bad}`);
ok(closeOk, `moneySig4 stays within 0.05 % of the value ${bad}`);
ok(typo.moneySig4(999_960) === '$1.000M' && typo.moneySig4(123_456_789) === '$123.5M' && typo.moneySig4(4_560) === '$4560' && typo.moneySig4(12.344) === '$12.34', 'examples');
let textOk = true;
for (let i = 0; i < 5_000; i++) {
  const v = Math.floor(10 ** (rnd() * 17.9));
  const t = `Build ${formatMoney(v)} · ${formatMoney(v * 3)}`;
  if (typo.sig4Text(t, false) !== t) textOk = false;
  for (const m of typo.sig4Text(t, true).match(/\$[\d.]+(Qa|[KMBT])?/g) ?? []) if (sig(m) > 4 && !/e/.test(m)) textOk = false;
}
ok(textOk, 'sig4Text: OFF identity, ON ≤ 4 significant digits on button captions');

// Font file and licence (A-DS-10: SIL OFL 1.1, bundled, no network).
const font = 'assets/fonts/BigShoulders-Bold.ttf';
ok(existsSync(font) && createHash('sha256').update(readFileSync(font)).digest('hex') === 'b43bcd198b9fdf717dd42aa61a34dba32e01aceaeae659d689afd0ca52c37ea2', 'font file = design-team Big Shoulders Bold');
ok(/SIL OPEN FONT LICENSE Version 1\.1/.test(src('assets/fonts/BigShoulders-OFL.txt')), 'OFL licence next to the font');
const layout = src('app/_layout.tsx');
ok(/\.\.\.\(typographyOn\(\) \? \{ \[DISPLAY_FONT\]: require\('\.\.\/assets\/fonts\/BigShoulders-Bold\.ttf'\) \} : \{\}\)/.test(layout) && !/https?:\/\/[^'"\s]*\.(ttf|otf|woff)/.test(layout), 'font loaded only with ui.typographyV2, from the bundle');
ok(/Inter_400Regular,\n  Inter_500Medium,\n  Inter_600SemiBold,\n  Inter_700Bold,/.test(layout), 'RC fonts unchanged');

// 12 pt floor ratchet: raw sizes < 12 remain only in exempt or not-owned files.
const walk = (dir: string): string[] => readdirSync(dir).flatMap(f => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(f) ? [p] : [];
});
const raw = [...walk('app'), ...walk('components')].filter(f => /fontSize: (9|10|11)\b/.test(src(f))).sort();
const EXEMPT = ['app/(tabs)/_layout.tsx', 'app/(tabs)/index.tsx', 'components/FirstSteps.tsx', 'components/GroundUpgrade.tsx', 'components/Grounds.tsx', 'components/Stadium.tsx', 'components/StockCard.tsx'];
assert.deepEqual(raw, EXEMPT, `text below 12 pt outside the exempt list: ${raw.filter(f => !EXEMPT.includes(f)).join(', ')}`); n++;

// --- HUD v2 (A-DS-01) -------------------------------------------------------------------------------
ok(hud.hudVariantFor(false, '/') === 'rc' && hud.hudVariantFor(false, '/squad') === 'rc', 'OFF: RC HUD everywhere');
ok(hud.hudVariantFor(true, '/') === 'club' && ['/squad', '/league', '/business', '/more', '/settings', '/team/3'].every(p => hud.hudVariantFor(true, p) === 'compact'), 'ON: Club full, everything else compact');
ok(hud.ringOffset(0, 18) === 2 * Math.PI * 18 && hud.ringOffset(1, 18) === 0 && hud.ringOffset(Number.NaN, 18) === 2 * Math.PI * 18 && hud.ringOffset(2, 18) === 0, 'ring offset bounds');
const ui = src('components/ui.tsx');
ok(/const variant = hudVariantFor\(useFeatureFlag\('ui\.hudV2'\), usePathname\(\)\);\n  const header = variant === 'compact' \?/.test(ui), 'Screen picks the variant from the flag');
ok(/\) : \(\n    <View style=\{\[s\.header, \{ paddingTop: top \+ 6, backgroundColor: c\.secondary \}\]\}>[\s\S]*?<Hud \/>\n    <\/View>\n  \);/.test(ui), 'RC header (with the full HUD) is the non-compact branch');
ok(/testID="hud-league"[\s\S]*accessibilityLabel=\{a11y\}[\s\S]*s\.ring/.test(ui) && /ring: \{ width: 44, height: 44/.test(ui), 'compact ring: 44 pt, labelled');
ok(/const hudMoney = \(n: number\): string => \(typographyOn\(\) \? moneySig4\(n\) : money\(n\)\);/.test(ui), 'HUD money: RC money() when OFF');

console.log(`wp06b-design checks passed (${n} assertions)`);
