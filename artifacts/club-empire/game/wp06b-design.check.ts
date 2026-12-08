// WP06b: HUD v2, design tokens v1.1 and typography (MASTER-del-A §5.2–5.4). Headless: pure rules plus
// source checks. Every change is behind ui.hudV2 / ui.typographyV2 / ui.designTokensV2 (OFF = RC).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { advance, createGame } from './engine';
import { formatMoney } from './money';

const src = (p: string) => readFileSync(p, 'utf8');
const walk = (dir: string): string[] => readdirSync(dir).flatMap(f => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(f) ? [p] : [];
});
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
ok(T.DEPT.join() === '#F4C430,#FF8A3D,#E4482F,#4F7CFF,#14213D' && (T.DEPT[2] as string) !== T.TALENT_PROPOSAL.fill, 'A-DS-22: department tokens = RC; Talent unchanged until approved');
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
  return (m[1] ? -1 : 1) * Number(m[2]) * (({ K: 1e3, M: 1e6, B: 1e9, T: 1e12, Qa: 1e15 } as Record<string, number>)[m[3] ?? ''] ?? 1);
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
// Review R2: rounding carries into the next unit; never 5 digits, also with decimals.
const EDGES: [number, string][] = [[999_950_000, '$1.000B'], [999_950, '$1.000M'], [9_999.5, '$10.00K'], [99.995, '$100'], [999.95e9, '$1.000T'],
  [999.95e12, '$1.000Qa'], [99_995, '$100.0K'], [9_999_500, '$10.00M'], [-999_950, '-$1.000M'], [9_999.49, '$9999'], [99.994, '$99.99']];
const edgeBad = EDGES.filter(([v, t]) => typo.moneySig4(v) !== t).map(([v, t]) => `${v}: ${typo.moneySig4(v)} ≠ ${t}`);
ok(edgeBad.length === 0, `R2 carry edge cases ${edgeBad.join('; ')}`);
// Fuzz with decimals (incl. values just below every unit boundary), straight and through the RC text.
let decOk = true; let decBad = '';
for (let i = 0; i < 40_000; i++) {
  const e = i % 4 === 0 ? Math.floor(rnd() * 6) * 3 + 2 + rnd() * 1e-3 : rnd() * 17.9;
  const v = (i % 4 === 0 ? 10 ** Math.ceil(e) * (1 - rnd() * 1e-4) : 10 ** e) * (i % 5 === 0 ? -1 : 1);
  for (const t of [typo.moneySig4(v), typo.sig4Text(formatMoney(v), true)]) {
    if (Math.abs(v) < 1e18 && (t.endsWith('$1.00e+18') ? Math.abs(v) < 9.999e17 : sig(t) > 4 || !/^-?\$\d+(\.\d+)?(Qa|[KMBT])?$/.test(t))) { decOk = false; decBad ||= `${v} -> ${t}`; }
  }
}
ok(decOk, `R2 decimal fuzz: ≤ 4 significant digits, one well-formed amount ${decBad}`);
// HUD and buttons: the same amount is the same text (both go through sig4Text over the RC text).
let sameOk = true;
for (let i = 0; i < 5_000; i++) { const v = 10 ** (rnd() * 17.9); if (typo.sig4Text(`Buy ${formatMoney(v)}`, true) !== `Buy ${typo.sig4Text(formatMoney(v), true)}`) sameOk = false; }
ok(sameOk && typo.sig4Text('$9999 · $10000 · $4.35e+21', true) === '$9999 · $10.00K · $4.35e+21', 'R2: one formatter for HUD and buttons; scientific text untouched');
// Review-2 N2: only the exact formatMoney shapes are reformatted; store prices (any locale) pass through.
const STORE = ['$0.99', '$149.99', '$1,299.00', '$4.900', '9,00 kr.', '€1.234,56', '¥1,200', 'US$149.99', '$1.299,00', 'CA$12.50', '£4.99', '$12.345', '1.234,56 $'];
const storeBad = STORE.flatMap(p => [p, `Confirm purchase · ${p}`, `Confirm test purchase · ${p}`, `${p}.`]).filter(t => typo.sig4Text(t, true) !== t);
ok(storeBad.length === 0, `N2: store prices unchanged with ui.typographyV2 ${storeBad.join(' | ')}`);
// N3: an amount at the end of a sentence keeps its unit.
ok(typo.sig4Text('Raises $123.45M.', true) === 'Raises $123.5M.' && typo.sig4Text('$12.35K, then $1.24M; ok', true) === '$12.35K, then $1.240M; ok' && typo.sig4Text('($123.45M)', true) === '($123.5M)', 'N3: punctuation after an amount');
// Every formatMoney output shape is still recognised (else the 4-digit rule silently stops working).
let shapeOk = true;
for (let i = 0; i < 5_000; i++) { const v = 10 ** (rnd() * 17.9) * (i % 3 ? 1 : -1); const t = formatMoney(v); if (typo.sig4Text(`x ${t} y`, true) !== `x ${typo.moneySig4(parse(t))} y`) shapeOk = false; }
ok(shapeOk, 'every formatMoney shape is matched');
// Review M3: left-hand guard. A formatMoney-like amount glued to a letter, digit, "$", "." or "," is not ours.
const LEFT = ['US$123.45M', 'A$12.3K', '1$123.45M', '.$123.45M', ',$123.45M', '$$123.45M', 'x-$123.45M', 'NZ$4560.5'];
ok(LEFT.every(t => typo.sig4Text(t, true) === t) && typo.sig4Text(' $123.45M', true) === ' $123.5M' && typo.sig4Text('·$123.45M', true) === '·$123.5M'
  && typo.sig4Text('(-$123.45M)', true) === '(-$123.5M)', 'left-hand guard: only free-standing amounts are reformatted');
{
  // Every Btn in the shop shows its caption raw (store prices come from RevenueCat/App Store).
  // Review M3: every screen file that shows a store price: *Shop*.tsx, files importing revenueCatProducts
  // and files using RevenueCat price fields (priceString / product.price).
  const shopFiles = [...walk('app'), ...walk('components')].filter(f => /\.tsx$/.test(f)
    && (/Shop[^/]*\.tsx$/.test(f) || /from '@\/components\/revenueCatProducts'|from '\.\/revenueCatProducts'|priceString|product\.price\b/.test(src(f)))).sort();
  ok(shopFiles.includes('components/CashShop.tsx') && shopFiles.every(f => !/business\.tsx$/.test(f)), `store-price files found: ${shopFiles.join(', ')}`);
  const btns = shopFiles.flatMap(f => src(f).match(/<Btn\b[\s\S]*?\/>/g) ?? []);
  ok(btns.length >= 6 && btns.every(b => /\braw\b/.test(b)) && !shopFiles.some(f => /<CostBtn\b/.test(src(f))), `shop: all ${btns.length} buttons use raw (no A-DS-11 rounding of store prices)`);
  const uiSrc = src('components/ui.tsx');
  ok(/const shown = \(t: string\) => \(raw \? t : sig4Text\(t\)\);/.test(uiSrc) && /\{shown\(label\)\}<\/Text>/.test(uiSrc) && /\{shown\(sub\)\}<\/Text>/.test(uiSrc) && !/\{sig4Text\((label|sub)\)\}/.test(uiSrc), 'Btn: raw opts out of sig4Text');
}

// Font file and licence (A-DS-10: SIL OFL 1.1, bundled, no network).
const font = 'assets/fonts/BigShoulders-Bold.ttf';
ok(existsSync(font) && createHash('sha256').update(readFileSync(font)).digest('hex') === 'b43bcd198b9fdf717dd42aa61a34dba32e01aceaeae659d689afd0ca52c37ea2', 'font file = design-team Big Shoulders Bold');
ok(/SIL OPEN FONT LICENSE Version 1\.1/.test(src('assets/fonts/BigShoulders-OFL.txt')), 'OFL licence next to the font');
const layout = src('app/_layout.tsx');
ok(/\.\.\.\(typographyOn\(\) \? \{ \[DISPLAY_FONT\]: require\('\.\.\/assets\/fonts\/BigShoulders-Bold\.ttf'\) \} : \{\}\)/.test(layout) && !/https?:\/\/[^'"\s]*\.(ttf|otf|woff)/.test(layout), 'font loaded only with ui.typographyV2, from the bundle');
ok(/Inter_400Regular,\n  Inter_500Medium,\n  Inter_600SemiBold,\n  Inter_700Bold,/.test(layout), 'RC fonts unchanged');

// 12 pt floor ratchet: raw sizes < 12 remain only in exempt or not-owned files.
const raw = [...walk('app'), ...walk('components')].filter(f => /fontSize: (9|10|11)\b/.test(src(f))).sort();
// Permanent exemption: the native tab bar (A-DS-13). Grounds.tsx left the list with review 2.0.0 D3
// (its overlay text is on fs(); map labels: game/map-labels.check.ts).
const EXEMPT = ['app/(tabs)/_layout.tsx'];
// Club/stadium files (WP15b, combined here) are on fs(): no pending list any more.
const outside = raw.filter(f => !EXEMPT.includes(f));
assert.deepEqual(outside, [], `text below 12 pt outside the exempt list: ${outside.join(', ')}`); n++;
ok(['app/(tabs)/index.tsx', 'components/FirstSteps.tsx', 'components/GroundUpgrade.tsx', 'components/Stadium.tsx', 'components/StockCard.tsx'].every(f => src(f).includes("from '@/components/typography'")), 'Club/stadium files use fs() (WP15b)');

// --- HUD v2 (A-DS-01) -------------------------------------------------------------------------------
ok(hud.hudVariantFor(false, '/') === 'rc' && hud.hudVariantFor(false, '/squad') === 'rc', 'OFF: RC HUD everywhere');
ok(hud.hudVariantFor(true, '/') === 'club' && ['/squad', '/league', '/business', '/more', '/settings', '/team/3'].every(p => hud.hudVariantFor(true, p) === 'compact'), 'ON: Club full, everything else compact');
ok(hud.ringOffset(0, 18) === 2 * Math.PI * 18 && hud.ringOffset(1, 18) === 0 && hud.ringOffset(Number.NaN, 18) === 2 * Math.PI * 18 && hud.ringOffset(2, 18) === 0, 'ring offset bounds');
const ui = src('components/ui.tsx');
ok(/const pathname = usePathname\(\);\n\s+const variant = hudVariantFor\(useFeatureFlag\('ui\.hudV2'\), pathname\);\n\s+const \{ width: winW, height: winH, fontScale \} = useWindowDimensions\(\);\n\s+const rows = hudRows\(variant, unified, pathname, winH\);\n[\s\S]*?\n  const header = rows\.shell !== 'rc' \?/.test(ui), 'Screen picks the variant from the flag (round 3: rows from hudRows)');
// Round 3 (ui.hudUnified OFF): hudRows gives exactly the ui.hudV2 / RC rows.
ok(JSON.stringify(hud.hudRows('compact', false, '/squad')) === JSON.stringify({ shell: 'compact', ring: true, netUnderCash: true, pills: false, strip: false, quick: false })
  && ['rc', 'club'].every(v => JSON.stringify(hud.hudRows(v as 'rc' | 'club', false, '/squad')) === JSON.stringify({ shell: 'rc', ring: false, netUnderCash: false, pills: true, strip: false, quick: true })), 'unified OFF: RC and ui.hudV2 rows unchanged');
ok(/\) : \(\n    <View style=\{\[s\.header, \{ paddingTop: top \+ 6, backgroundColor: c\.secondary \}\]\}>[\s\S]*?<Hud \/>\n    <\/View>\n  \);/.test(ui), 'RC header (with the full HUD) is the non-compact branch');
ok(/testID="hud-league"[\s\S]*accessibilityLabel=\{a11y\}[\s\S]*s\.ring/.test(ui) && /ring: \{ width: 44, height: 44/.test(ui), 'compact ring: 44 pt, labelled');
ok(/const hudMoney = \(n: number\): string => \(typographyOn\(\) \? sig4Text\(money\(n\), true\) : money\(n\)\);/.test(ui), 'HUD money: RC money() when OFF, else the button formatter');
// Review R1: VoiceOver reads exact amounts (cash, NET, net/min, quick chips, buttons).
ok(/const moneyA11y = \(n: number\): string => \{\n\s+const exact = typographyOn\(\) \? exactMoneyText\(n\) : null;\n\s+return exact \? `\$\{hudMoney\(n\)\}, exactly \$\{exact\}` : hudMoney\(n\);/.test(ui), 'moneyA11y: ", exactly …" only with ui.typographyV2');
ok((ui.match(/Net income \$\{moneyA11y\((eco\.)?net\)\} per minute/g) ?? []).length === 3 && !/Net income \$\{hudMoney/.test(ui), 'NET pill and net/min: exact amount for VoiceOver');
ok(/accessibilityLabel=\{`\$\{q\.label\}, \$\{q\.cost \? moneyA11y\(q\.cost\) : q\.sub\}`\}/.test(ui), 'quick chips: exact amount for VoiceOver');
ok(/accessibilityLabel=\{`\$\{sub \? `\$\{label\}, \$\{sub\}` : label\}\$\{exactText \? `, exactly \$\{exactText\}` : ''\}`\}/.test(ui)
  && /const exactText = exact !== undefined && typographyOn\(\) \? exactMoneyText\(exact\) : null;/.test(ui)
  && /return <Btn exact=\{cost\} \{\.\.\.rest\}/.test(ui), 'buttons: VoiceOver reads the RC caption (not the rounded one) plus the exact price');
// Review N1: the HUD (RC and Club variant) renders the quick chips, labelled.
{
  const hudFn = ui.slice(ui.indexOf('function Hud() {'), ui.indexOf('function NetLine() {'));
  ok(/const all = suggestions\(game\);\n\s+const sug = max === undefined \? all : all\.slice\(0, max\);/.test(hudFn) && /\{sug\.length > 0 && \([\s\S]*\{sug\.map\(\(q\) => \{[\s\S]*testID=\{`quick-\$\{q\.id\}`\}[\s\S]*\{q\.cost \? hudMoney\(q\.cost\) : q\.sub\}/.test(hudFn), 'N1: Hud renders the quick chips');
}

// --- Tabular figures (A-DS-10, coordinator decision): fixed-width digit cells -----------------------
{
  const TD = await import('../components/tabularDigits');
  // Widest digit advance / unitsPerEm, read from the font files (cmap format 4 + hmtx).
  const widestDigitEm = (file: string): number => {
    const d = readFileSync(file);
    const u16 = (o: number) => d.readUInt16BE(o); const i16 = (o: number) => d.readInt16BE(o); const u32 = (o: number) => d.readUInt32BE(o);
    const tables = new Map<string, number>();
    for (let i = 0; i < u16(4); i++) tables.set(d.toString('latin1', 12 + 16 * i, 16 + 16 * i), u32(20 + 16 * i));
    const upem = u16(tables.get('head')! + 18);
    const cmap = tables.get('cmap')!;
    let glyph: ((c: number) => number) | null = null;
    for (let i = 0; i < u16(cmap + 2) && !glyph; i++) {
      const so = cmap + u32(cmap + 8 + 8 * i);
      if (u16(so) !== 4) continue;
      const segX2 = u16(so + 6), ends = so + 14, starts = ends + segX2 + 2, deltas = starts + segX2, ranges = deltas + segX2;
      glyph = (c: number) => {
        for (let k = 0; k < segX2 / 2; k++) {
          if (u16(starts + 2 * k) > c || c > u16(ends + 2 * k)) continue;
          const ro = u16(ranges + 2 * k);
          if (ro === 0) return (c + i16(deltas + 2 * k)) & 0xffff;
          const g = u16(ranges + 2 * k + ro + 2 * (c - u16(starts + 2 * k)));
          return g ? (g + i16(deltas + 2 * k)) & 0xffff : 0;
        }
        return 0;
      };
    }
    const nh = u16(tables.get('hhea')! + 34), hmtx = tables.get('hmtx')!;
    const adv = (g: number) => u16(hmtx + 4 * Math.min(g, nh - 1));
    return Math.max(...'0123456789'.split('').map(ch => adv(glyph!(ch.charCodeAt(0))))) / upem;
  };
  const interFile = join('node_modules', '@expo-google-fonts', 'inter', '700Bold', 'Inter_700Bold.ttf');
  ok(Math.abs(TD.DIGIT_EM.BigShoulders_700Bold - widestDigitEm(font)) < 1e-9, 'Big Shoulders: cell = widest digit of the bundled file');
  ok(existsSync(interFile) && Math.abs(TD.DIGIT_EM.Inter_700Bold - widestDigitEm(interFile)) < 1e-9, 'Inter Bold: cell = widest digit of the font file');
  ok(TD.digitCell('BigShoulders_700Bold', 24)! >= 24 * 986 / 2000 && TD.digitCell('BigShoulders_700Bold', 24, 1.3)! > TD.digitCell('BigShoulders_700Bold', 24)! && TD.digitCell('Nope', 24) === null && TD.digitCell('Inter_700Bold', 0) === null, 'cell width scales with size and Dynamic Type; unknown font = plain text');
  const segs = TD.splitDigits('+$1.235M/min');
  ok(segs.map(x => (x.digit ? `[${x.ch}]` : x.text)).join('') === '+$[1].[2][3][5]M/min' && segs.filter(x => x.digit).length === 4, 'digits as cells, separators/suffix as text');
  ok(TD.splitDigits('12:05').map(x => (x.digit ? x.ch : `(${x.text})`)).join('') === '12(:)05' && TD.splitDigits('').length === 0, 'clock and empty text');
  // Same number of cells whatever the digits: a ticking amount keeps its width.
  const width = (t: string) => TD.splitDigits(t).filter(x => x.digit).length * TD.digitCell('BigShoulders_700Bold', 24)!;
  ok(width('$1.111M') === width('$4.444M') && width('$1.111M') === width('$8.080M'), 'width independent of the digits shown');
  // Wiring: every ticking HUD number uses cells only with ui.typographyV2; one VoiceOver label for the cash.
  ok((ui.match(/\{typographyOn\(\)\n\s+\? <TabNum /g) ?? []).length === 4 && /if \(typographyOn\(\)\) \{\n\s+return <TabNum testID="hud-net" label=/.test(ui), 'cash, NET pill, matchday clock, ring and net/min use cells only with the flag');
  ok(/<TabNum testID="cash"[^>]*\n\s+label=\{`Cash \$\{moneyA11y\(cash\)\}`\} \/>/.test(ui), 'cash: one label with the exact amount (N1: ", exactly" locked via moneyA11y)');
  ok(/accessible: true, accessibilityLabel: label \}\n\s+: \{ accessible: false, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const \}/.test(ui), 'digit cells are never read one by one');
  ok(/: <Text [^\n]*\n?\s*style=\{\[s\.cash, \{ color: c\.secondaryForeground \}\]\} testID="cash" accessibilityLabel=\{`Cash \$\{money\(cash\)\}`\}>\{money\(cash\)\}<\/Text>\}/.test(ui), 'flag OFF: the RC cash text');
  // Combined with WP18: digit cells and their text follow the 1.3× HUD cap (cells measured at the capped scale).
  // Review M2: digit cells only exist with ui.typographyV2, and then the cap applies even with a11y.dynamicType OFF.
  ok(/const cap = maxScale \?\? HUD_MAX_FONT_SCALE;\n\s+const scaled = Math\.min\(fontScale, cap\);\n\s+const raw = digitCell\(font, size, scaled\);/.test(ui)
    && (ui.match(/<Text (key=\{i\} |testID=\{testID\} )?maxFontSizeMultiplier=\{cap\}/g) ?? []).length === 3, 'TabNum: cell width and text use the HUD cap, also with a11y.dynamicType OFF');
  ok((ui.match(/<TabNum /g) ?? []).length === 5 && (ui.match(/ maxScale=\{scale\}/g) ?? []).length === 4 && / maxScale=\{ringTextScale\(scale \?\? HUD_MAX_FONT_SCALE\)\} fit=\{RING_DIGITS_FIT\} \/>/.test(ui), 'every TabNum in the HUD carries the cap; the ring also fits');
  // HUD cash on one line with digit cells (TF-A, ui.typographyV2), review M1: on 320 pt (SE 2/3 and mini
  // with Display Zoom) and 375 pt, compact header (crest, title ≥ HEADER_TITLE_MIN, ring, gear, cash + shop
  // "+", net/min under the cash), the widest 4-significant-digit amount stays ≥ 12 pt at every font scale.
  // Layout numbers are read from ui.tsx so they cannot drift.
  {
    const num = (re: RegExp) => { const m = ui.match(re); assert.ok(m, `layout value ${re}`); return Number(m![1]); };
    const padX = num(/header: \{ paddingHorizontal: (\d+)/); const gap = num(/row: \{ flexDirection: 'row', alignItems: 'center', gap: (\d+) \}/);
    const ring = num(/ring: \{ width: (\d+)/); const gear = num(/gear: \{ width: (\d+)/); const plus = num(/shopPlus: \{ width: (\d+)/);
    const plusGap = num(/style=\{\(\{ pressed \}\) => \[s\.row, \{ gap: (\d+), opacity/);
    const crest = num(/label=\{club\.shortName\} size=\{(\d+)\} \/>\n\s+<View style=\{\{ flex: 1, marginLeft: \d+, minWidth: 0 \}\}/);
    const titleMargin = num(/<View style=\{\{ flex: 1, marginLeft: (\d+), minWidth: 0 \}\} onLayout=\{onIdentity\}>/);
    const children = 5; // crest, title, ring, gear, cash column
    const amounts = [999.9e15, -999.9e15, 999.9e12, 9_999, -9_999, 99.99, 1.235e6].map(v => typo.sig4Text(formatMoney(v), true));
    const widest = amounts.reduce((w, t) => ([...t].length > [...w].length ? t : w));
    ok(widest === '-$999.9Qa', 'widest 4-significant-digit amount');
    const lines: string[] = []; let fitOk = true;
    for (const W of [320, 375]) {
      const titlePlusColumn = W - 2 * padX - crest - titleMargin - ring - gear - (children - 1) * gap;
      // The room must not depend on what makes the column wide (cash line or the net/min line).
      const rooms = [40, 120].map(net => {
        const cashNow = 60; const line = cashNow + plusGap + plus; const column = Math.max(line, net);
        return hud.cashRoom({ title: titlePlusColumn - column, cash: cashNow, line, column });
      });
      const room = rooms[0];
      if (rooms[0] !== rooms[1]) fitOk = false;
      for (const fontScale of [0.82, 1, 1.3, 2, 3.1]) {
        const scaled = Math.min(fontScale, 1.3);
        const cell = TD.digitCell('BigShoulders_700Bold', 24, scaled)!;
        const k = TD.fitScale(cell, [...widest].length, room);
        const pt = 24 * scaled * k;
        if (!(pt >= 12 && [...widest].length * cell * k <= room + 1e-9)) fitOk = false;
        if (fontScale === 1.3) lines.push(`${W} pt: room ${room} pt, ${pt.toFixed(1)} pt`);
      }
    }
    ok(fitOk, `M1: "${widest}" on one line and ≥ 12 pt at 320 and 375 pt, font scale 0.82–3.1 (${lines.join('; ')})`);
    ok(hud.HEADER_TITLE_MIN === 44 && hud.cashRoom({ title: 100, cash: 50 }) === 100 - 44 + 50 && hud.cashRoom({ title: 10, cash: 10 }) === 0
      && hud.cashRoom({ title: 100, cash: 50, line: 78, column: 90 }) === 100 + 90 - 44 - 28, 'cashRoom: title gives up width down to 44 pt; slot width counts, the shop "+" does not');
    // Floor: the cash never renders below 12 pt; if the room is smaller still, the title gives up the rest.
    ok(/const floor = Math\.min\(1, TEXT_FLOOR \/ \(size \* scaled\)\);/.test(ui) && /fitText === undefined \? 1 : Math\.max\(floor, fitScale\(raw, \[\.\.\.text\]\.length, fitText\)\)/.test(ui), 'cash: 12 pt floor on the fit');
    ok(/maxScale=\{scale\} fitText=\{fit\.room\}/.test(ui) && (ui.match(/onLayout=\{onIdentity\}/g) ?? []).length === 2 && (ui.match(/\{stacked && <View style=\{\{ flex: 1 \}\} onLayout=\{onTitle\} \/>\}/g) ?? []).length === 2 && /const onIdentity = stacked \? undefined : onTitle;/.test(ui)
      && /<View style=\{\{ alignItems: 'flex-end' \}\} onLayout=\{onColumn\}>\n\s+<HeaderCash \/>\n\s+<NetLine \/>/.test(ui)
      && /onLayout=\{fit\.onCash && \(\(e\) => fit\.onCash\?\.\(e\.nativeEvent\.layout\.width\)\)\}/.test(ui)
      && /onLayout=\{fit\.onLine && \(\(e\) => fit\.onLine\?\.\(e\.nativeEvent\.layout\.width\)\)\}/.test(ui)
      && /room: titleW !== null && cashW !== null \? cashRoom\(\{ title: titleW, cash: cashW, line: lineW \?\? undefined, column: columnW \?\? undefined \}\) : undefined,/.test(ui)
      && /const cashFit = React\.useMemo\(\(\) => \(cashFitOn\n/.test(ui) && /\n\s+: \{\}\), \[cashFitOn, /.test(ui)
      && /const cashFitOn = typographyOn\(\);/.test(ui) && /const onTitle = cashFitOn \?/.test(ui) && /const onColumn = cashFitOn \?/.test(ui),
      'cash fit wired: measured by onLayout, only with ui.typographyV2');
  }
  ok(TD.fitScale(10, 4, 36) === 0.9 && TD.fitScale(8, 4, 36) === 1 && TD.fitScale(10, 0, 36) === 1, 'fitScale shrinks only when needed');
}

console.log(`wp06b-design checks passed (${n} assertions)`);
