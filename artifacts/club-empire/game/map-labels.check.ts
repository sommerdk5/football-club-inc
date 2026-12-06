// Review 2.0.0 D3: grounds map labels (components/mapLabels.ts). With ui.typographyV2 ON no map
// label is drawn below the 12 pt floor on screen: it grows to the floor, or (inside a plot that
// is too small) becomes a padlock / "+" icon, or (floating tag at far zoom) is hidden; labels are
// kept inside the visible map. OFF: the RC sizes and positions. Headless math + source checks.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

let n = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); n++; };
assert.ok(!process.env.EXPO_PUBLIC_FCI_FLAGS, 'unset EXPO_PUBLIC_FCI_FLAGS before running checks');
const src = (p: string) => readFileSync(p, 'utf8');

const M = await import('../components/mapLabels');
const { TEXT_FLOOR } = await import('../constants/tokens');
const { OFFICE_PLOTS, SERVICE_PLOTS, GROUND_FACILITIES } = await import('./grounds');
const { OFFICES } = await import('./offices');
const { isFeatureEnabled } = await import('./contracts/featureFlags');
ok(!isFeatureEnabled('ui.typographyV2'), 'ui.typographyV2 OFF by default');

// --- 1. Math: never below the floor when ON; RC values when OFF. -------------------------------------
const scales = Array.from({ length: 60 }, (_, i) => 0.05 + i * 0.05); // 0.05 .. 3.0
const plots = [
  ...OFFICE_PLOTS.map(o => ({ text: OFFICES.find(x => x.key === o.key)!.name.replace(' Office', '').replace('Club ', ''), base: 5.2, w: o.w, d: o.d })),
  ...SERVICE_PLOTS.map(p => ({ text: `+ ${p.label}`, base: Math.min(40, 9.5) * 0.85 * 0.85, w: p.w, d: p.d })),
  ...GROUND_FACILITIES.map(f => ({ text: `+ ${(f as { label?: string }).label ?? f.key}`, base: 9.5 * 0.9 * 0.85, w: f.w, d: f.d })),
];
let floorOk = true, offOk = true, fitOk = true;
for (const k of scales) {
  const fs = Math.min(40, 9.5 / k);
  for (const mult of [1, 1.1, 0.9, 0.85]) {
    const t = M.tagSize(fs * mult, k, true);
    if (t !== null && t * k < TEXT_FLOOR - 1e-9) floorOk = false;
    if (M.tagSize(fs * mult, k, false) !== fs * mult || M.mapFont(fs * mult, k, false) !== fs * mult) offOk = false;
    if (M.mapFont(fs * mult, k, true) * k < TEXT_FLOOR - 1e-9) floorOk = false;
  }
  for (const p of plots) {
    const base = p.base === 5.2 ? 5.2 : p.base / k;
    const size = M.plotLabelSize(p.text, base, k, true, M.plotSpan(p.w, p.d));
    if (size !== null && size * k < TEXT_FLOOR - 1e-9) floorOk = false;
    if (size !== null && M.mapTextWidth(p.text, size) > M.plotSpan(p.w, p.d) * M.PLOT_LABEL_ROOM) fitOk = false;
    if (M.plotLabelSize(p.text, base, k, false, M.plotSpan(p.w, p.d)) !== base) offOk = false;
  }
}
ok(floorOk, `ON: every map label >= ${TEXT_FLOOR} pt on screen at camera scale 0.05-3.0 (or replaced/hidden)`);
ok(fitOk, 'ON: a label shown in a plot fits the plot');
ok(offOk, 'OFF: RC sizes everywhere');
ok(M.tagSize(10, 0.2, true) === null && M.tagSize(40, 0.2, false) === 40 && M.tagSize(9.5 / 0.9, 0.9, true)! * 0.9 >= TEXT_FLOOR, 'tags: hidden only at far zoom (floor > 48 units), else at the floor');

// The review's view (office lots at ~4.7 pt, camera scale ~0.9): short names now read at 12 pt,
// long ones become a padlock; at closer zoom (2.0) all names fit at the floor or larger.
{
  const at = (k: number) => OFFICE_PLOTS.map(o => {
    const name = OFFICES.find(x => x.key === o.key)!.name.replace(' Office', '').replace('Club ', '');
    const size = M.plotLabelSize(name, 5.2, k, true, M.plotSpan(o.w, o.d));
    return `${name}:${size === null ? 'icon' : (size * k).toFixed(1)}`;
  });
  const home = at(0.9), close = at(2.5);
  console.log(`office lots at scale 0.9: ${home.join(', ')}\noffice lots at scale 2.5: ${close.join(', ')}`);
  ok(5.2 * 0.9 < 5 && home.some(s => s.endsWith(':icon')) && home.some(s => s.startsWith('HR:12.0')), 'scale 0.9: "HR" at 12 pt, long names as icon (was ~4.7 pt)');
  ok(close.every(s => !s.endsWith(':icon')), 'scale 2.5: every office name as text');
}

// --- 2. Clamping inside the visible map. -----------------------------------------------------------
{
  const view = { x: 0, y: 0, width: 300, height: 400 };
  const k = 1;
  ok(M.clampLabelX(5, 60, view, k, true) === 34 && M.clampLabelX(295, 60, view, k, true) === 266 && M.clampLabelX(150, 60, view, k, true) === 150, 'labels moved inside the map edge (4 pt margin)');
  ok(M.clampLabelX(5, 60, view, k, false) === 5 && M.clampLabelX(5, 60, null, k, true) === 5, 'OFF / no view: RC position');
  ok(M.clampLabelX(5, 400, view, k, true) === 150, 'label wider than the map: centred');
  // Vertical (review R1): a tag spans [y - 30, y]; a caption [y - 10, y + 3].
  ok(M.clampLabelY(10, 30, 0, view, k, true) === 34 && M.clampLabelY(399, 10, 3, view, k, true) === 393 && M.clampLabelY(200, 30, 0, view, k, true) === 200, 'labels moved inside the top and bottom edges (4 pt margin)');
  ok(M.clampLabelY(10, 30, 0, view, k, false) === 10 && M.clampLabelY(10, 30, 0, null, k, true) === 10, 'vertical: OFF / no view = RC position');
  ok(M.clampLabelY(10, 500, 0, view, k, true) === 200 + 250, 'label taller than the map: centred');
  let inside = true;
  for (const sc of [0.3, 0.9, 2.5]) for (let y = -500; y <= 900; y += 37) {
    const v = { x: 0, y: 0, width: 300 / sc, height: 400 / sc }, hgt = 20 / sc;
    const ny = M.clampLabelY(y, hgt, hgt * 0.1, v, sc, true);
    if (ny - hgt < v.y - 1e-9 || ny + hgt * 0.1 > v.y + v.height + 1e-9) inside = false;
  }
  ok(inside, 'vertical clamp keeps the whole label inside at scales 0.3/0.9/2.5');
}

// --- 3. Source: every map label goes through the helpers; decorative signs are listed. -----------
const grounds = src('components/Grounds.tsx'), office = src('components/OfficeArt.tsx');
const sizes = (s: string) => (s.match(/<SvgText [^>]*fontSize=\{([^}]+)\}/g) ?? []).map(m => m.match(/fontSize=\{([^}]+)\}/)![1]).sort();
ok(sizes(grounds).join('|') === ['capSize', 'fs', 'fs', 'size'].sort().join('|') && /const capSize = mapFont\(fs \* 0\.85, s0, labelOn\);/.test(grounds), `Grounds.tsx SvgText sizes: ${sizes(grounds).join(', ')}`);
ok(/function Tag\([^)]*\) \{\n[^\n]*\n  const L = useContext\(MapLabels\);\n  const fs = tagSize\(fs0, L\.scale, L\.on\);\n  if \(fs === null\) return null;/.test(grounds)
  && /const fs = tagSize\(fs0, L\.scale, L\.on\);\n  if \(fs === null\) return null;\n  const shown = groups\.slice\(0, 2\);/.test(grounds), 'Tag and TeamTag: size from tagSize (floor / hide)');
ok(/const size = label \? plotLabelSize\(text, fs \* 0\.85, L\.scale, L\.on, plotSpan\(w, d\)\) : null;/.test(grounds), 'Plot: plotLabelSize, else a "+" badge');
ok(/const size = plotLabelSize\(name, 5\.2, L\.scale, L\.on, plotSpan\(w, d\)\);/.test(office) && /\{detail && size === null && !ready && <G opacity=\{0\.6\}>/.test(office), 'OfficeLot: plotLabelSize, else a padlock on locked lots');
ok((grounds.match(/clampLabelX\(/g) ?? []).length === 4 && (office.match(/clampLabelX\(/g) ?? []).length === 1, 'Tag, TeamTag, Plot, pitch caption and OfficeLot: clamped left/right');
// Review R1: also top/bottom, for the same five labels.
ok((grounds.match(/clampLabelY\(/g) ?? []).length === 4 && (office.match(/clampLabelY\(/g) ?? []).length === 1
  && /const y = clampLabelY\(y0, h, 0, L\.view, L\.scale, L\.on\);/.test(grounds) && /const y = clampLabelY\(y0, h, fs \* 0\.12, L\.view, L\.scale, L\.on\);/.test(grounds)
  && /<SvgText x=\{capX\} y=\{capY\} fontSize=\{capSize\}/.test(grounds) && /<SvgText x=\{lx\} y=\{ly\} fontSize=\{size\}/.test(grounds) && /<SvgText x=\{lx\} y=\{ly\} fontSize=\{size\}/.test(office),
  'Tag, TeamTag, Plot, pitch caption and OfficeLot: clamped top/bottom');
ok(/const labelOn = typographyOn\(\);/.test(grounds) && /<MapLabels\.Provider value=\{labels\}>/.test(grounds)
  && /createContext<MapLabelState>\(\{ on: false, scale: 1, view: null \}\)/.test(src('components/MapLabelContext.ts')), 'floor only with ui.typographyV2; default context = OFF');
ok(!/fontSize: (9|10|11)\b/.test(grounds) && /fontSize: textSize\(9\)/.test(grounds) && /fontSize: textSize\(11\)/.test(grounds), 'map overlay text on fs() (12 pt floor with the flag)');
// Decorative signage drawn into the art (facade plates, club fascia, big screen) is artwork, not a
// label: it scales with the building and is not read as information. Listed so a new one is noticed.
const svgTextFiles = ['components/ClubBrand.tsx', 'components/Grounds.tsx', 'components/OfficeArt.tsx', 'components/StadiumArt.tsx'];
const decorative = { 'components/ClubBrand.tsx': ['fs'], 'components/OfficeArt.tsx': ['fs', 'size'], 'components/StadiumArt.tsx': ['7'] } as Record<string, string[]>;
for (const [f, want] of Object.entries(decorative)) ok(sizes(src(f)).join('|') === [...want].sort().join('|'), `${f}: only the listed SvgText (${sizes(src(f)).join(', ')})`);
const { readdirSync, statSync } = await import('node:fs');
const walk = (dir: string): string[] => readdirSync(dir).flatMap(f => { const p = `${dir}/${f}`; return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(f) ? [p] : []; });
ok([...walk('components'), ...walk('app')].filter(f => /SvgText/.test(src(f))).sort().join() === svgTextFiles.join(), 'no other file draws SVG text');

// --- 4. The grey bar under "Sign a player" (Club V2 dock, club.stadiumCard): the auto-signing
//        progress. RC showed it at 0 forever once the squad was full (the engine pauses auto-signing at
//        capacity); V2 shows it only while it can move, with a visible label. RC screen unchanged.
{
  const v2 = src('components/club/ClubScreenV2.tsx'), rc = src('app/(tabs)/index.tsx');
  ok(/\{auto && !full \? \(\n\s+<View testID="auto-signing" accessible accessibilityLabel="Automatic signing progress"[^>]*>\n\s+<Text [^>]*>Auto-signing<\/Text>\n\s+<View style=\{\{ flex: 1 \}\}><RecruitProgress \/><\/View>/.test(v2), 'V2 dock: labelled bar, hidden at capacity');
  ok(/const full = total >= cap\.total;/.test(v2) && /if \(count\(g\) >= capacities\(g\)\.total\) return 'Capacity reached/.test(src('game/engine.ts')), 'full = the engine\'s own auto-signing stop (recruitReason)');
  ok(/\{auto \? <RecruitProgress \/> : null\}/.test(rc), 'RC Club screen: unchanged');
}

console.log(`map-labels checks passed (${n} assertions)`);
