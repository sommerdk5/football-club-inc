// WP06: navigation shell decisions that can be tested without a renderer (MASTER-del-A §5.1).
// Flag OFF must give RC 1.2.0 (A-TEK-22); flag ON must match the approved Part A layout.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { advance, createGame } from './engine';

const appDir = process.cwd();
const req = createRequire(join(appDir, 'package.json'));
const src = (p: string) => readFileSync(join(appDir, p), 'utf8');
let n = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); n++; };
assert.ok(!process.env.EXPO_PUBLIC_FCI_FLAGS, 'unset EXPO_PUBLIC_FCI_FLAGS before running checks');

// Importing the shell modules changes nothing in the engine (A-TEK-22).
const run = () => JSON.stringify(advance(createGame(606_060), 1_800));
const before = run();
const nav = await import('../components/navShell');
const { isFeatureEnabled } = await import('./contracts/featureFlags');
const { FLAG_REGISTRY } = await import('./contracts/flagRegistry');
ok(run() === before, 'engine output and g.rng byte-identical after importing the nav shell');

// --- A-NAV-01/02: tab bar ---------------------------------------------------------------------------
// RC 1.2.0 tab bar (app/(tabs)/_layout.tsx at 390eac2), copied literally.
const RC = [
  { name: 'index', title: 'Club', sf: 'sportscourt', sfOn: 'sportscourt.fill', feather: 'home' },
  { name: 'squad', title: 'Squad', sf: 'person.3', sfOn: 'person.3.fill', feather: 'users' },
  { name: 'league', title: 'League', sf: 'trophy', sfOn: 'trophy.fill', feather: 'award' },
  { name: 'business', title: 'Business', sf: 'building.2', sfOn: 'building.2.fill', feather: 'briefcase' },
  { name: 'more', title: 'More', sf: 'ellipsis.circle', sfOn: 'ellipsis.circle.fill', feather: 'more-horizontal' },
];
assert.deepEqual(JSON.parse(JSON.stringify(nav.tabsFor(false))), RC, 'flag OFF: RC tab bar'); n++;
ok(nav.tabsFor(false) === nav.RC_TABS, 'flag OFF returns the RC table itself');
const v2 = nav.tabsFor(true);
ok(v2.map(t => t.title).join() === 'Club,Squad,League,Business,History', 'A-NAV-01: Club · Squad · League · Business · History');
ok(v2.map(t => t.name).join() === RC.map(t => t.name).join(), 'same routes, same order (no new tab route file)');
const league = v2.find(t => t.name === 'league')!;
ok(league.sf === 'list.number' && !/trophy/.test(league.sf + league.sfOn + league.feather), 'A-NAV-02: League icon is a table, not a trophy');
ok(v2.filter(t => t.name !== 'league' && t.name !== 'more').every((t, i) => t === nav.RC_TABS.filter(r => r.name !== 'league' && r.name !== 'more')[i]), 'other tabs unchanged');
ok(Object.isFrozen(nav.RC_TABS) && nav.RC_TABS.every(Object.isFrozen) && Object.isFrozen(nav.PART_A_TABS), 'tab tables frozen');
const layout = src('app/(tabs)/_layout.tsx');
ok(/tabsFor\(useFeatureFlag\('nav\.tabsV2'\)\)/.test(layout) && !/const TABS:/.test(layout), 'layout reads tabs from navShell via the flag');
ok(!/history\.tsx|settings\.tsx/.test(layout), 'no extra tab routes');

// --- A-NAV-04/05, table 5.1.1: where the More content goes -------------------------------------------
const rcOrder = ['identity', 'milestones', 'developer', 'testSave', 'danger'];
ok(nav.sectionsFor('rcMore', { privacyPolicy: false }).join() === rcOrder.join(), 'flag OFF: RC More sections in RC order');
ok(nav.moreSlotFor(false) === 'rcMore' && nav.moreSlotFor(true) === 'history', 'fifth slot: More (OFF) / History (ON)');
for (const privacyPolicy of [false, true]) {
  const settings = nav.sectionsFor('settings', { privacyPolicy });
  const history = nav.sectionsFor('history', { privacyPolicy });
  const more = nav.sectionsFor('rcMore', { privacyPolicy });
  ok(more.every(sec => settings.includes(sec) || history.includes(sec)), 'A-BEV-01: every More section is still reachable with tabsV2 ON');
  ok(!settings.includes('milestones') && history.join() === 'milestones', '§15 nr. 8: Milestones in History, not Settings');
  ok(settings.includes('privacy') === privacyPolicy && more.includes('privacy') === privacyPolicy, 'privacy link only with settings.privacyPolicy (TF1: More, TF2: Settings)');
  ok(settings[settings.length - 1] === 'danger' && more[more.length - 1] === 'danger', 'danger zone last');
}
const more = src('app/(tabs)/more.tsx');
for (const sec of rcOrder) ok(more.includes(`sections.includes('${sec}')`), `More screen gates section ${sec}`);
ok(/moreSlotFor\(tabsV2\)/.test(more) && /PRIVACY_POLICY_URL/.test(more), 'More route uses the slot decision and the WP04 privacy URL');
const settingsRoute = src('app/settings.tsx');
ok(/if \(!tabsV2\) return <Redirect href="\/" \/>/.test(settingsRoute), '/settings only reachable with nav.tabsV2 ON');
ok(nav.SETTINGS_ROUTE === '/settings', 'settings route');

// --- A-NAV-10/13: Shop from balance --------------------------------------------------------------
ok(nav.SHOP_ROUTE.pathname === '/business' && nav.SHOP_ROUTE.params.tab === 'shop', 'balance opens the existing Club shop tab');
ok(/params\.tab === 'shop' \? 'shop'/.test(src('app/(tabs)/business.tsx')), 'Business still accepts tab=shop (A-NAV-13 entry kept)');
ok(nav.shopFromBalanceLabel('$1.20M') === 'Cash $1.20M. Opens the Shop', 'balance reads as a Shop entry for VoiceOver');
// A-DS-15: exact amount on demand, via VoiceOver on the HUD balance (flag ON only).
ok(nav.shopFromBalanceLabel('$1.20M', '$1,203,456') === 'Cash $1.20M, exactly $1,203,456. Opens the Shop', 'exact amount spoken after the short form');
ok(nav.exactMoneyText(1_203_456.4) === '$1,203,456' && nav.exactMoneyText(-12_345) === '-$12,345' && nav.exactMoneyText(10_000) === '$10,000', 'exact amount grouped by thousands');
ok(nav.exactMoneyText(9_999) === null && nav.exactMoneyText(0) === null, 'nothing extra when formatMoney shows the whole value');
ok(nav.exactMoneyText(1e20) === null && nav.exactMoneyText(Infinity) === null && nav.exactMoneyText(NaN) === null, 'no fake precision beyond safe integers');
ok(/shopFromBalanceLabel\(hudMoney\(cash\), exactMoneyText\(cash\)\)/.test(src('components/ui.tsx')), 'HUD balance label uses the exact amount');
const ui = src('components/ui.tsx');
ok(/if \(!shopFromBalance\) return <CashTicker cash=\{cash\} \/>;/.test(ui), 'flag OFF: the RC cash readout');
ok(/useFeatureFlag\('nav\.shopFromBalance'\)/.test(ui) && /router\.push\(SHOP_ROUTE\)/.test(ui), 'flag ON: navigation to the Shop only');
ok(!/CashShop|shopApi|purchase/i.test(src('components/navShell.ts')), 'nav shell has no purchase logic');
ok(/\{tabsV2 && <SettingsGear \/>\}/.test(ui), 'gear only with nav.tabsV2');

// Flags used here are registered, OFF by default, and owned by WP06 where they are WP06's.
for (const f of ['nav.shopFromBalance', 'nav.tabsV2', 'brand.shortName'] as const) {
  ok(FLAG_REGISTRY[f].defaultValue === false && !isFeatureEnabled(f), `${f} OFF by default`);
  ok(FLAG_REGISTRY[f].owner === 'WP06', `${f} owned by WP06`);
}
ok(FLAG_REGISTRY['brand.shortName'].serverMayDisable === false && FLAG_REGISTRY['brand.shortName'].enableInTF === 'TF1', 'brand.shortName: build-time, TF1');

// --- A-NAV-20: "FC Inc." under the icon ---------------------------------------------------------------
const brand = req('./appDisplayName.js');
const appJson = JSON.parse(src('app.json')).expo;
ok(appJson.name === 'Football Club Inc' && !JSON.stringify(appJson).includes('FC Inc.'), 'app.json unchanged (full name stays)');
{
  const base = JSON.parse(JSON.stringify(appJson));
  const frozen = JSON.stringify(base);
  ok(brand.applyAppDisplayName(base, {}) === base, 'no flag: same config object');
  ok(brand.applyAppDisplayName(base, { EXPO_PUBLIC_FCI_FLAGS: 'nav.tabsV2' }) === base, 'other flags: same config object');
  const on = brand.applyAppDisplayName(base, { EXPO_PUBLIC_FCI_FLAGS: 'nav.shopFromBalance brand.shortName' });
  ok(on.ios.infoPlist.CFBundleDisplayName === 'FC Inc.', 'flag: CFBundleDisplayName = "FC Inc."');
  ok(on.name === base.name && on.slug === base.slug && on.ios.bundleIdentifier === base.ios.bundleIdentifier && on.ios.buildNumber === base.ios.buildNumber && on.version === base.version, 'name, slug, bundle id, version, build number unchanged');
  assert.deepEqual(on.ios.privacyManifests, base.ios.privacyManifests); n++;
  ok(JSON.stringify(base) === frozen, 'input config not mutated');
  const withPlist = brand.applyAppDisplayName({ ios: { infoPlist: { X: 1 } } }, { EXPO_PUBLIC_FCI_FLAGS: 'brand.shortName' });
  ok(withPlist.ios.infoPlist.X === 1, 'existing infoPlist keys kept');
  ok(brand.applyAppDisplayName(base, { EXPO_PUBLIC_FCI_FLAGS: 'Brand.ShortName' }) === base, 'flag name is exact');
}
{
  const appConfig = req('./app.config.js');
  const saved = { ...process.env };
  const call = (env: Record<string, string>) => { process.env = { ...saved, ...env }; try { return appConfig({ config: { name: 'x', ios: {} } }); } finally { process.env = saved; } };
  ok(call({}).ios.infoPlist === undefined, 'app.config.js: no flag → no display name');
  ok(call({ EXPO_PUBLIC_FCI_FLAGS: 'brand.shortName', EAS_BUILD_PROFILE: 'production' }).ios.infoPlist.CFBundleDisplayName === 'FC Inc.', 'app.config.js: EAS production with brand.shortName → "FC Inc."');
}

// --- A-DS-30/31: win chance as five tiers --------------------------------------------------------------
{
  const { winChanceTier } = await import('../components/winChanceTiers');
  const { requireTuning } = await import('./contracts/tuning');
  const bands = requireTuning('ui.winChanceBands');
  const label = (p: number) => winChanceTier(p, bands).label;
  ok(label(0.75) === 'Strong favourite' && label(0.749) === 'Strong favourite' && label(0.744) === 'Favourite', 'bounds use the RC rounding (74.9% shows 75%)');
  ok(label(0.6) === 'Favourite' && label(0.594) === 'Even' && label(0.4) === 'Even' && label(0.394) === 'Underdog', 'middle bounds inclusive');
  ok(label(0.25) === 'Underdog' && label(0.244) === 'Big underdog' && label(0) === 'Big underdog' && label(1) === 'Strong favourite', 'outer tiers');
  ok(label(Number.NaN) === 'Big underdog' && label(-1) === 'Big underdog' && label(2) === 'Strong favourite', 'out-of-range input clamped');
  let last = -1; let monotone = true;
  for (let i = 100; i >= 0; i--) { const t = winChanceTier(i / 100, bands); if (t.index < last) monotone = false; last = t.index; if (t.pips !== 5 - t.index) monotone = false; }
  ok(monotone, 'tiers never improve as the chance falls; pips = 5 − tier');
  ok(winChanceTier(0.5, bands).a11y === 'Win chance: Even' && !/\d/.test(winChanceTier(0.5, bands).a11y), 'VoiceOver says the tier word, no number');
  const custom = winChanceTier(0.5, { thresholds: [90, 80, 70, 60], labels: ['A', 'B', 'C', 'D', 'E'] });
  ok(custom.label === 'E', 'bands come from TUNING, not hardcoded');
  ok(!/\b(75|60|40|25)\b/.test(src('components/winChanceTiers.ts')) && !/Favourite|underdog/i.test(src('components/winChanceTiers.ts').replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '')), 'no bounds or labels in the tier code');
  ok(FLAG_REGISTRY['ui.winChanceTiers'].defaultValue === false && !isFeatureEnabled('ui.winChanceTiers') && FLAG_REGISTRY['ui.winChanceTiers'].owner === 'WP06', 'ui.winChanceTiers OFF by default, owned by WP06');
  // Flag OFF: the RC percentage text and a11y labels are still there, selected only by the flag.
  const team = src('app/team/[id].tsx');
  ok(/tiers \? <WinChanceTier p=\{t\.next\.winPct\} \/> : <Text accessibilityLabel=\{`Win chance \$\{Math\.round\(t\.next\.winPct \* 100\)\} percent`\}/.test(team), 'team screen: RC percent when OFF, tiers when ON');
  const dept = src('components/DepartmentLeague.tsx');
  ok(/tiers \? `, win chance \$\{winChanceTierText\(table\.next\.winPct\)\}` : `, win chance \$\{Math\.round\(table\.next\.winPct \* 100\)\} percent`/.test(dept), 'department next match: a11y label per flag');
  ok(/\{tiers && !table\.next\.walkover && table\.next\.winPct !== null \? <WinChanceTier/.test(dept) && dept.includes("`${Math.round(table.next.winPct * 100)}%`"), 'department next match: RC percent kept for OFF and walkover');
  for (const [f, text] of [['team/[id].tsx', team], ['DepartmentLeague.tsx', dept]]) ok(/useFeatureFlag\('ui\.winChanceTiers'\)/.test(text), `${f} reads ui.winChanceTiers`);
}

console.log(`wp06-nav checks passed (${n} assertions)`);
