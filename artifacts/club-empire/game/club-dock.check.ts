// WP15b: Club dock (A-DS-03) and the 12 pt floor on the Club/stadium files (A-DS-13). Headless.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const src = (p: string) => readFileSync(p, 'utf8');
let n = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); n++; };
assert.ok(!process.env.EXPO_PUBLIC_FCI_FLAGS, 'unset EXPO_PUBLIC_FCI_FLAGS before running checks');
const D = await import('../components/dockLayout');
const { isFeatureEnabled } = await import('./contracts/featureFlags');

// A-DS-03: banner above the dock's top edge (never over its buttons), at most 72 pt above it.
ok(D.bannerBottom(80, null, false) === 80 && D.bannerBottom(80, 200, false) === 80, 'no dock: RC banner position');
ok(D.DOCK_BANNER_GAP > 0 && D.DOCK_BANNER_GAP <= D.DOCK_BANNER_MAX_GAP && D.DOCK_BANNER_MAX_GAP === 72, 'gap within 72 pt');
let fine = true;
for (let base = 0; base <= 140; base += 7) for (let h = 1; h <= 400; h += 3) {
  const b = D.bannerBottom(base, h, true);
  if (b < Math.max(base, h) || b - Math.max(base, h) > D.DOCK_BANNER_MAX_GAP) fine = false;
}
ok(fine, 'banner bottom ≥ dock top and ≤ 72 pt above it for all measured dock heights');
ok(D.bannerBottom(80, null, true) === 80 + D.DOCK_ESTIMATE + D.DOCK_BANNER_GAP && D.bannerBottom(80, Number.NaN, true) === D.bannerBottom(80, null, true), 'unmeasured dock: conservative estimate');
ok(D.toastBottom(80, false) === 80 && D.toastBottom(80, true) === 176, 'toast offsets as in RC');

const ui = src('components/ui.tsx');
ok(/const bannerAt = bannerBottom\(bottom, dockHeight, dock !== undefined\);/.test(ui) && /<MatchBanner banner=\{banner\} bottom=\{bannerAt\} \/>/.test(ui), 'Screen: banner position via the dock rule');
// Round 3: the bottom numbers come from dockLayout.bottomSpace; with ui.hudUnified OFF they are the RC constants.
ok(/paddingBottom: dock !== undefined \? space\.scrollDocked : space\.scroll/.test(ui) && /const bottom = space\.base;/.test(ui), 'Screen: scroll padding and banner base from bottomSpace');
for (const web of [false, true]) for (const inset of [0, 20, 34]) {
  const rc = (web ? 84 : inset + 56) + 12;
  const sp = D.bottomSpace(false, { kind: 'classic', web, insetBottom: inset, measured: 83 });
  ok(sp.base === rc && sp.scroll === rc + 40 && sp.scrollDocked === 24 && sp.dock === rc, `flag OFF: RC bottom numbers (web ${web}, inset ${inset})`);
}
ok(/\{dock !== undefined && \(\n\s+<View testID="screen-dock"[^\n]*\n\s+style=\{\{ paddingHorizontal: 14, paddingTop: 10, paddingBottom: space\.dock,/.test(ui) && !/screen-dock[\s\S]{0,300}position: 'absolute'/.test(ui), 'dock in normal flow above the tab bar (no overlay)');
// Only the Club screen V2 (club.stadiumCard) passes a dock: A-DS-03 "the dock exists only on Club".
const walk = (dir: string): string[] => readdirSync(dir).flatMap(f => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(f) ? [p] : [];
});
const users = [...walk('app'), ...walk('components')].filter(f => /<Screen[^>]*\bdock=\{/.test(src(f)));
assert.deepEqual(users, [join('components', 'club', 'ClubScreenV2.tsx')]); n++;
ok(!isFeatureEnabled('club.stadiumCard') && /\{card \? <ClubScreenV2 \/> : <ClubScreen \/>\}|<ClubScreen \/>/.test(src('app/(tabs)/index.tsx')), 'flag OFF: the RC Club screen (no dock)');
const v2 = src('components/club/ClubScreenV2.tsx');
ok(/const dock = \(\n\s+<View testID="club-dock"/.test(v2) && /testID="recruit"/.test(v2.slice(v2.indexOf('const dock'), v2.indexOf('return ('))) && /testID="upgrade-grounds"/.test(v2.slice(v2.indexOf('const dock'), v2.indexOf('return ('))), 'dock holds the existing Sign / Upgrade buttons');
ok((v2.match(/testID="recruit"/g) ?? []).length === 1, 'buttons not duplicated in the scroll content');

// A-DS-13: 12 pt floor on the Club/stadium files (flag ui.typographyV2 via fs()). Grounds*.tsx stays
// unchanged (A-UX-36), the native tab bar is exempt.
const files = ['app/(tabs)/index.tsx', 'app/stadium.tsx', 'components/Stadium.tsx', 'components/StockCard.tsx', 'components/FirstSteps.tsx', 'components/GroundUpgrade.tsx', ...walk(join('components', 'club'))];
const raw = files.filter(f => /fontSize: (9|10|11)\b/.test(src(f)));
assert.deepEqual(raw, [], `raw text below 12 pt in ${raw.join(', ')}`); n++;
for (const f of files.filter(f => /fontSize: fs\(/.test(src(f)))) ok(src(f).includes("import { fs } from '@/components/typography';"), `${f} imports fs`);
const { fs } = await import('../components/typography');
ok(fs(11) === 11 && fs(11, true) === 12, 'fs: RC size with ui.typographyV2 OFF, 12 with it ON');

console.log(`club-dock checks passed (${n} assertions)`);
