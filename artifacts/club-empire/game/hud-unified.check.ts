// Round 3, track A1 (owner master order 6.12.2026): F3 unified HUD (ui.hudUnified), TF-A-03 status
// bar (ui.statusBarLight), TF-A-04 Club dock space and TF-A-05 bottom spacing (ui.hudUnified). Headless:
// layout math, padding table, status bar mapping, and source wiring. Both flags compile OFF (= RC).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { BottomInput } from '../components/dockLayout';

let n = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); n++; };
assert.ok(!process.env.EXPO_PUBLIC_FCI_FLAGS, 'unset EXPO_PUBLIC_FCI_FLAGS before running checks');
const src = (p: string) => readFileSync(p, 'utf8');

const H = await import('../components/hudShell');
const F = await import('../components/headerFit');
const D = await import('../components/dockLayout');
const S = await import('../components/statusBarShell');
const T = await import('../constants/tokens');
const { default: colors } = await import('../constants/colors');
const { isFeatureEnabled } = await import('./contracts/featureFlags');
const { FLAG_REGISTRY } = await import('./contracts/flagRegistry');

ok(!isFeatureEnabled('ui.hudUnified') && !isFeatureEnabled('ui.statusBarLight'), 'both flags compiled OFF');
ok(FLAG_REGISTRY['ui.hudUnified'].serverMayDisable && FLAG_REGISTRY['ui.statusBarLight'].serverMayDisable, 'both flags can be killed by the server');

// --- F3: HUD positions across tabs ----------------------------------------------------------------
const TABS = ['/', '/squad', '/league', '/business', '/more'];
const SUBS = ['/history', '/settings', '/team/3', '/stadium'];
const slotsFor = (hudV2: boolean, unified: boolean, path: string, stackedRow = 0) =>
  H.hudSlots(H.hudRows(H.hudVariantFor(hudV2, path), unified, path), stackedRow);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
for (const hudV2 of [false, true]) for (const stackedRow of [0, 22]) {
  const club = slotsFor(hudV2, true, '/', stackedRow);
  for (const p of [...TABS, ...SUBS]) {
    const o = slotsFor(hudV2, true, p, stackedRow);
    ok(same(o.economy, club.economy) && same(o.matchday, club.matchday), `unified (hudV2 ${hudV2}, stacked ${stackedRow}): economy and matchday at the Club position on ${p}`);
    ok(o.matchday.kind === 'strip' && o.matchday.top >= o.economy.top + o.economy.height, `${p}: matchday strip is row 2, under the economy row`);
    ok(p === '/' ? o.quick !== null : o.quick === null, `${p}: quick actions only on Club`);
  }
  ok(club.quick !== null && club.quick.top >= club.matchday.top + club.matchday.height, 'Club: quick actions BELOW the shared rows (nothing above them moves)');
  ok(slotsFor(hudV2, true, '/squad', stackedRow).height === club.height - H.HUD_V.gap - H.HUD_V.quick, 'other tabs: Club height minus exactly the quick row');
}
// Today (ui.hudV2 ON, unified OFF) the matchday readout moves between tabs: the bug F3 fixes.
ok(!same(slotsFor(true, false, '/').matchday, slotsFor(true, false, '/squad').matchday), 'baseline ui.hudV2: Club pill vs compact ring differ (product review issue 4)');
ok(same(slotsFor(false, false, '/').matchday, slotsFor(false, false, '/squad').matchday), 'baseline RC (all OFF): already the same everywhere');

// Review C2: with ui.nameFit at 1.3× a quick chip wraps to 2 lines (~56 pt at 1.0×). The model follows the
// chip geometry in ui.tsx, the shared rows do not move, and the taller row only pushes content down.
{
  const ui0 = src('components/ui.tsx');
  ok(/chip: \{ borderRadius: 14, paddingHorizontal: 12, paddingVertical: (\d+), minWidth: 74, minHeight: (\d+),/.exec(ui0)?.slice(1).map(Number).join() === `${H.HUD_V.chipPad},${H.HUD_V.quick}`
    && /chipT: \{ fontFamily: F\.b, fontSize: 12,/.test(ui0) && /chipS: \{ fontFamily: F\.m, fontSize: fs\(11\),/.test(ui0), 'chip model = ui.tsx chip geometry (padding 6, minHeight 44, title 12, price fs(11) ≤ 12)');
  ok(H.quickRowHeight(1, 1) === 44 && H.quickRowHeight(2, 1) === 56 && H.quickRowHeight(2, 1.3) > 56 && H.quickRowHeight(2, 2) === H.quickRowHeight(2, 1.3), '2-line chip: 56 pt at 1.0×, taller at the 1.3× cap, never beyond it');
  for (const [lines, scale] of [[1, 1], [2, 1], [1, 1.3], [2, 1.3]] as const) {
    const q = H.quickRowHeight(lines, scale);
    const rows = H.hudRows('rc', true, '/');
    const a = H.hudSlots(rows, 0, q), b = H.hudSlots(rows, 0);
    ok(same(a.economy, b.economy) && same(a.matchday, b.matchday) && a.quick!.top === b.quick!.top && a.quick!.height === q && a.height === b.height + (q - H.HUD_V.quick),
      `quick row ${lines} line(s) ×${scale}: ${q} pt, shared rows fixed, header grows by ${q - H.HUD_V.quick} pt`);
  }
  ok(/<CashFit\.Provider value=\{cashFit\}>\{header\}<\/CashFit\.Provider>\n\s+\{scroll \? \(/.test(ui0) && !/header: \{[^}]*position/.test(ui0) && !/hud-quick[^\n]*position: 'absolute'/.test(ui0),
    'header (with the quick row) is in normal flow above the content: a taller chip cannot overlap it');
}
const uiR = src('components/ui.tsx');
// Visual check I-3 (320×568, iPhone SE 1st gen): enough room between HUD and dock on Club. The dock is in
// normal flow, so the scroll content always ends above it (bottom inset = dock height); the viewport must
// still hold a next-goal card with its button. Model: top inset 20, no home indicator, classic bar 49,
// stacked identity (+40), dock = DOCK_ESTIMATE + bottomSpace.dock.
{
  ok(H.hudRows('rc', true, '/', 568).quick === false && H.hudRows('rc', true, '/', 667).quick === true && H.hudRows('rc', true, '/', 844).quick === true
    && H.hudRows('rc', true, '/', Number.NaN).quick === true && H.hudRows('rc', false, '/', 568).quick === true, 'quick row dropped only below 600 pt tall, only with ui.hudUnified');
  const viewport = (h: number, top: number, home: number, stacked: number, winH: number) => {
    const hud = H.hudSlots(H.hudRows('rc', true, '/', winH), stacked).height;
    const dock = D.DOCK_ESTIMATE + D.bottomSpace(true, { kind: 'classic', web: false, insetBottom: home, homeIndicator: home, measured: home + 49 }).dock;
    return h - top - hud - dock;
  };
  const se = viewport(568, 20, 0, 40, 568);
  ok(se >= 260, `320×568 Club: ${se} pt between HUD and dock (≥ 260: next-goal card with its button)`);
  ok(viewport(568, 20, 0, 40, 9999) < 260, 'without the I-3 rule the same screen would be below 260 pt (the observed defect)');
  ok(viewport(667, 20, 0, 40, 667) >= 300 && viewport(844, 59, 34, 0, 844) >= 400, 'SE 2/3 and 390×844 keep the quick row with room to spare');
  ok(/<View testID="screen-dock"[^\n]*\n[^\n]*\n\s+<DockLine\.Provider value=\{unified\}>\{dock\}<\/DockLine\.Provider>/.test(uiR)
    && /<Text numberOfLines=\{dockLine \? 1 : undefined\} style=\{\{ color: fg, fontFamily: F\.m, fontSize: fs\(11\)/.test(uiR), 'dock button subtitles: one line with ui.hudUnified (VoiceOver keeps the full text), RC otherwise');
  ok(/const rows = hudRows\(variant, unified, pathname, winH\);/.test(uiR), 'Screen passes the window height');
}
// Delta review N1 (owner rule "price visible before every purchase"): in the one-line dock subtitle the price
// is its own first segment that never truncates, at 320/375/390/430 pt × 1.0/1.3 (Inter Bold estimate, wider
// than the Medium font used; sig4 amounts as shown on the buttons).
{
  const { sig4Text } = await import('../components/typography');
  const subs = ['+ Coaches $11.00 · 10/10', '+ Clubhouse $12.34M · 250/250', '+ Coaches $968.5K · 200/200', '+ Lockers $1,234,567.89 · 999/999', '$2.00 · 105/105', 'Free rescue · 5/5'];
  for (const raw of subs) for (const t of [raw, sig4Text(raw, true)]) {
    const p = D.priceFirst(t);
    if (!/\$/.test(t)) { ok(p === null, `"${t}": no price, RC one line`); continue; }
    ok(p !== null && t.includes(p.price) && !p.rest.includes('$') && !/^·|·$|  /.test(p.rest), `"${t}" → "${p?.price}" + "${p?.rest}"`);
    for (const w of [320, 375, 390, 430]) for (const scale of [1, 1.3]) {
      const need = F.textWidth(p!.price, 12 * scale) * 1.05 + 2;
      ok(need <= D.dockSignTextWidth(w), `w${w} ×${scale}: price "${p!.price}" (${need.toFixed(0)} pt) fits the dock button (${D.dockSignTextWidth(w).toFixed(0)} pt) uncut`);
    }
  }
  const uiN = src('components/ui.tsx');
  ok(/const dockSub = dockLine && sub \? priceFirst\(shown\(sub\)\) : null;/.test(uiN)
    && /<Text style=\{\{ color: fg, fontFamily: F\.m, fontSize: fs\(11\), opacity: disabled \? 1 : 0\.85, flexShrink: 0 \}\}>\{dockSub\.price\}<\/Text>/.test(uiN)
    && /<Text numberOfLines=\{1\} [^\n]*flexShrink: 1 \}\}>\{` · \$\{dockSub\.rest\}`\}<\/Text>/.test(uiN), 'dock subtitle: price segment without numberOfLines, only the rest truncates');
  ok(!/\{dockSub\.price\}[^\n]*numberOfLines|numberOfLines[^\n]*\{dockSub\.price\}/.test(uiN), 'price segment never has numberOfLines');
}
// Visual check I-4: at most 2 chips below 360 pt, in a fixed flex row (no chip cut at the edge).
{
  ok(H.quickChipLimit(320) === 2 && H.quickChipLimit(359) === 2 && H.quickChipLimit(375) === undefined && H.quickChipLimit(430) === undefined, 'chip limit only below 360 pt');
  ok(/\{rows\.quick && <QuickChips style=\{\{ marginTop: 8 \}\} max=\{quickChipLimit\(winW\)\} \/>\}/.test(uiR) && /max !== undefined && \{ flex: 1, minWidth: 0 \}/.test(uiR)
    && /const Row: [^\n]*= max === undefined \? ScrollView : View;/.test(uiR) && /\n      <QuickChips \/>\n/.test(uiR), 'unified Club row limited and flexed; RC Hud keeps the unlimited scroller');
}
// Visual check I-1: with ui.hudUnified the kicker never cuts the team name: "DIV n · TEAM" or "DIV n".
{
  for (const width of [320, 375, 390, 430]) for (const team of ['WHEATLEY CROSS CHILDREN LAPWINGS', 'YEWBANK CHILDREN COMETS', 'SAND']) for (const scale of [1, 1.3]) {
    const i = { width, variant: 'unified' as const, gear: true, column: 110, scale, kickerSize: 12, title: 'Club grounds', kicker: `DIV 5 · ${team}`, name: 'Testbridge Rovers' };
    const f = F.headerFit({ ...i, shortKicker: true });
    const ok1 = F.textWidth(f.kicker, 12 * scale, F.KICKER_LETTER_SPACING) * 1.05 + 2 <= f.room;
    ok(ok1 && f.kicker.startsWith('DIV 5'), `w${width} ×${scale} "${team}": kicker "${f.kicker}" fits whole`);
    ok(F.headerFit(i).kicker === F.headerFit({ ...i, shortKicker: false }).kicker, 'without shortKicker: earlier rule unchanged');
  }
  ok(/name: club\.name, shortKicker: unified \}\);/.test(uiR), 'Screen: short kicker only with ui.hudUnified');
}

// Review C3: with ui.hudUnified the League hero ring (same clock as the HUD strip) is hidden; OFF unchanged.
{
  const lg = src('app/(tabs)/league.tsx');
  const fn = lg.slice(lg.indexOf('function MatchdayRing() {'), lg.indexOf('function ClockText()'));
  ok(/const unified = useFeatureFlag\('ui\.hudUnified'\);\n\s+const \{ frac, value, waiting, a11y \} = useGameSelector\(hudMatchday, shallowEqual\);\n\s+if \(unified\) return null;\n\s+return \(\n\s+<View accessible accessibilityLabel=\{a11y\}>\n\s+<Ring frac=\{frac\} label=\{value\} sub=\{waiting \? 'PLAYERS' : 'KICK-OFF'\} \/>/.test(fn), 'League ring: hidden only with ui.hudUnified, RC ring otherwise');
}

// Header identity fit: identical on every tab at one width (stacking does not depend on the tab title).
const NAMES = ['Testbridge Rovers', 'FC United', 'Felipe Rodríguez Medina Athletic', 'Real Sociedad de Futbol Ciudad Grande'];
const TITLES = ['Club grounds', 'Squad', 'League', 'Business', 'History'];
for (const width of [320, 375, 390, 430]) for (const scale of [1, 1.3]) for (const name of NAMES) for (const gear of [true, false]) {
  const fits = TITLES.map(title => F.headerFit({ width, variant: 'unified', gear, column: 120, scale, kickerSize: 12, title, kicker: 'DIV 15', name }));
  ok(fits.every(f => f.stacked === fits[0].stacked && f.nameSize === fits[0].nameSize && f.nameLines === fits[0].nameLines), `w${width} ×${scale} "${name}": same identity layout on every tab`);
  ok(fits.every(f => f.nameSize >= T.TEXT_FLOOR), `w${width} ×${scale} "${name}": name ≥ 12 pt`);
}
{
  const G = F.HEADER_GEOMETRY;
  const i = { width: 390, gear: true, column: 110 };
  ok(F.identityRoom({ ...i, variant: 'unified' }, false) === F.identityRoom({ ...i, variant: 'compact' }, false) + G.ring + G.gap
    && F.identityRoom({ ...i, variant: 'unified' }, true) === F.identityRoom({ ...i, variant: 'compact' }, true), 'unified = compact row without the ring (more room for the club name)');
}

// --- TF-A-04 / TF-A-05: bottom spacing table --------------------------------------------------------
// Widths 320 (SE 1st gen / small zoom), 375 (SE 2/3, mini), 390 (15/16), 430 (Pro Max); home indicator 0 or 34.
// Native tabs: UIKit may report the tab bar inside the tab's own safe area (inset 83) or not (34): both covered.
const rows: string[] = [];
for (const width of [320, 375, 390, 430]) for (const home of [0, 34]) {
  const cases: [string, BottomInput, number][] = [
    ['classic', { kind: 'classic', web: false, insetBottom: home, homeIndicator: home, measured: home + 49 }, home + 49],
    ['classic (unmeasured)', { kind: 'classic', web: false, insetBottom: home, homeIndicator: home, measured: undefined }, home + 49],
    ['native (inset = home)', { kind: 'native', web: false, insetBottom: home, homeIndicator: home }, home + 49],
    ['native (inset incl. bar)', { kind: 'native', web: false, insetBottom: home + 49, homeIndicator: home }, home + 49],
    ['stack screen', { kind: 'none', web: false, insetBottom: home, homeIndicator: home }, home],
  ];
  for (const [what, input, bar] of cases) {
    const on = D.bottomSpace(true, input), off = D.bottomSpace(false, input);
    ok(D.tabBarClearance(input) === bar, `${width}/${home} ${what}: clearance = the bar (${bar})`);
    ok(on.scroll >= bar + D.SCROLL_TAIL && on.scroll <= bar + 40, `${width}/${home} ${what}: last row ${D.SCROLL_TAIL} pt above the bar, not more than 40`);
    ok(on.dock === bar + D.DOCK_TAB_GAP && on.dock - bar <= 8, `${width}/${home} ${what}: dock buttons 8 pt above the bar (TF-A-04)`);
    ok(on.base >= bar + 12 && on.scrollDocked === 24, `${width}/${home} ${what}: banner above the bar; docked scroll as RC`);
    ok(off.base === input.insetBottom + 56 + 12 && off.scroll === off.base + 40 && off.dock === off.base, `${width}/${home} ${what}: flag OFF = RC constants`);
    if (width === 390) rows.push(`${what.padEnd(26)} home ${String(home).padStart(2)}: bar ${bar}, scroll ${off.scroll}→${on.scroll}, dock ${off.dock}→${on.dock}`);
  }
}
ok(D.tabBarClearance({ kind: 'classic', web: true, insetBottom: 0, measured: null }) === D.WEB_TAB_BAR && D.tabBarClearance({ kind: 'classic', web: true, insetBottom: 0, measured: 84 }) === 84, 'web: the 84 pt classic bar');
ok(D.tabBarClearance({ kind: 'native', web: false, insetBottom: Number.NaN, homeIndicator: null }) === 49, 'garbage insets: still a full bar');
// TF-A-04 at 390 with a home indicator: RC leaves 102 − 83 = 19 pt under the dock buttons; unified 8.
{
  const i: BottomInput = { kind: 'classic', web: false, insetBottom: 34, homeIndicator: 34, measured: 83 };
  ok(D.bottomSpace(false, i).dock - 83 === 19 && D.bottomSpace(true, i).dock - 83 === 8, 'Club dock: empty band 19 → 8 pt (11 pt back to the grounds map)');
}

// --- TF-A-03: status bar style per surface -----------------------------------------------------------
const c = colors.light;
const UNDER: Record<string, string> = { navyHeader: c.secondary, navyPage: c.secondary, dimmedModal: c.secondary, pageSheet: '#000000', creamPage: c.background, lightHeader: '#FFFFFF' };
for (const [surface, style] of Object.entries(S.STATUS_BAR_STYLE)) {
  const fg = style === 'light' ? '#FFFFFF' : '#000000';
  const ratio = T.contrastRatio(fg, UNDER[surface]);
  ok(ratio >= 4.5, `${surface}: ${style} status bar ${ratio.toFixed(1)}:1`);
  const other = T.contrastRatio(style === 'light' ? '#000000' : '#FFFFFF', UNDER[surface]);
  ok(ratio > other, `${surface}: ${style} beats the opposite style (${other.toFixed(1)}:1)`);
}
for (const [screen, surface] of Object.entries(S.SCREEN_SURFACES)) ok(S.statusBarStyleFor(surface) === (surface === 'creamPage' || surface === 'lightHeader' ? 'dark' : 'light'), `${screen}: ${S.statusBarStyleFor(surface)}`);
ok(/<SurfaceStatusBar surface="lightHeader" \/><HistoryScreen \/>/.test(src('app/history.tsx')) && /<SurfaceStatusBar surface="lightHeader" \/>/.test(src('app/+not-found.tsx')), 'review R3: light-header stack routes set dark text');

// --- Wiring ----------------------------------------------------------------------------------------
const ui = src('components/ui.tsx');
ok(/const space = bottomSpace\(unified, \{\n\s+kind: React\.useContext\(TabBarKindContext\), web: Platform\.OS === 'web', insetBottom: insets\.bottom,\n\s+homeIndicator: initialWindowMetrics\?\.insets\.bottom, measured: React\.useContext\(BottomTabBarHeightContext\),/.test(ui), 'Screen: one bottom rule from the real tab bar');
ok(/\{rows\.strip && <View style=\{\[s\.row, \{ marginTop: 8 \}\]\}><MatchdayPill \/><\/View>\}/.test(ui) && /\{rows\.quick && <QuickChips style=\{\{ marginTop: 8 \}\} max=\{quickChipLimit\(winW\)\} \/>\}/.test(ui) && /\{rows\.ring && <MatchdayRingHud \/>\}/.test(ui), 'unified rows: strip (row 2), quick chips (Club, row 3); ring only on compact');
// Review R1: flag OFF (RC Hud) still renders the quick actions.
{
  const hudFn = ui.slice(ui.indexOf('function Hud() {'), ui.indexOf('/** Quick-action chips'));
  ok(/\n      <\/View>\n      <QuickChips \/>\n    <\/View>\n  \);\n\}/.test(hudFn), 'RC Hud: pills row, then <QuickChips /> (quick actions kept with ui.hudUnified OFF)');
  ok(/\) : \(\n    <View style=\{\[s\.header,[\s\S]*?<Hud \/>\n    <\/View>\n  \);/.test(ui), 'RC header renders <Hud />');
}
ok(/function QuickChips[\s\S]*?const scale = useHudFontScale\(\);/.test(ui) && /function MatchdayPill[\s\S]*?const scale = useHudFontScale\(\);/.test(ui), 'strip and chips carry the 1.3× HUD cap (reused components)');
const tabs = src('app/(tabs)/_layout.tsx');
ok(/<TabBarKindContext\.Provider value="native"><NativeTabLayout \/>/.test(tabs) && /<TabBarKindContext\.Provider value="classic"><ClassicTabLayout \/>/.test(tabs), 'tab layout says which bar covers the screens');
const root = src('app/_layout.tsx');
ok(root.indexOf('<ErrorBoundary>') < root.indexOf('<SurfaceStatusBar surface="navyHeader" />') && root.indexOf('<SurfaceStatusBar') < root.indexOf('</ErrorBoundary>'), 'root status bar inside the ErrorBoundary (the cream fallback sets its own)');
ok(/<SurfaceStatusBar surface="creamPage" \/>/.test(src('components/ErrorFallback.tsx')), 'ErrorFallback: dark');
ok(/const on = useFeatureFlag\('ui\.statusBarLight'\);\n\s+if \(!on\) return null;/.test(src('components/SurfaceStatusBar.tsx')), 'flag OFF: no StatusBar anywhere (RC)');
// Every product modal sets its own style (ErrorFallback's __DEV__-only details modal excepted).
const walk = (dir: string): string[] => readdirSync(dir).flatMap(f => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : /\.tsx$/.test(f) ? [p] : [];
});
for (const f of [...walk('app'), ...walk('components')].filter(f => f !== join('components', 'ErrorFallback.tsx'))) {
  const s = src(f);
  const modals = (s.match(/<Modal\b/g) ?? []).length;
  if (!modals) continue;
  // The first element inside each <Modal …> is its SurfaceStatusBar (before any other child).
  const own = [...s.matchAll(/<Modal\b/g)].filter(m => {
    const rest = s.slice(m.index!);
    const sb = rest.search(/<SurfaceStatusBar surface="(dimmedModal|pageSheet)" \/>/);
    const close = rest.indexOf('</Modal>');
    const firstChild = rest.slice(1).search(/\n\s*<(?!\/)/) + 1;
    return sb > 0 && sb < close && rest.slice(firstChild, sb).trim() === '';
  }).length;
  ok(own === modals, `${f}: ${own}/${modals} modals set their status bar`);
}

console.log(rows.join('\n'));
console.log(`hud-unified checks passed (${n} assertions)`);
