// Review 2.0.0 D1: header identity fit (components/headerFit.ts). Headless layout math: at 320 and
// 390 pt, Club and compact HUD, font scale 1 and 1.3, club names up to the form's 28 characters
// are shown in full (>= 12 pt, at most 2 lines), beside the controls or on their own row.
// Flags OFF: the RC kicker text and one-line name are untouched (source checks).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

let n = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); n++; };
assert.ok(!process.env.EXPO_PUBLIC_FCI_FLAGS, 'unset EXPO_PUBLIC_FCI_FLAGS before running checks');

const H = await import('../components/headerFit');
const { TEXT_FLOOR } = await import('../constants/tokens');
const TD = await import('../components/tabularDigits');
const ui = readFileSync('components/ui.tsx', 'utf8');

// --- 1. The advance table is the bundled Inter Bold file (cmap format 4 + hmtx). ---------------------
{
  const d = readFileSync(join('node_modules', '@expo-google-fonts', 'inter', '700Bold', 'Inter_700Bold.ttf'));
  const u16 = (o: number) => d.readUInt16BE(o); const i16 = (o: number) => d.readInt16BE(o); const u32 = (o: number) => d.readUInt32BE(o);
  const tables = new Map<string, number>();
  for (let i = 0; i < u16(4); i++) tables.set(d.toString('latin1', 12 + 16 * i, 16 + 16 * i), u32(20 + 16 * i));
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
  const fromFile = Array.from({ length: 95 }, (_, i) => adv(glyph!(32 + i)));
  ok(u16(tables.get('head')! + 18) === H.INTER_BOLD_UPEM && fromFile.join() === H.INTER_BOLD_ADVANCE.join(), 'Inter Bold advance table = the font file');
}

// --- 2. Geometry mirrors ui.tsx (so the math cannot drift from the layout). ------------------------
{
  const num = (re: RegExp) => { const m = ui.match(re); assert.ok(m, `layout value ${re}`); return Number(m![1]); };
  const G = H.HEADER_GEOMETRY;
  ok(num(/header: \{ paddingHorizontal: (\d+)/) === G.padX && num(/row: \{ flexDirection: 'row', alignItems: 'center', gap: (\d+) \}/) === G.gap
    && num(/ring: \{ width: (\d+)/) === G.ring && num(/gear: \{ width: (\d+)/) === G.gear, 'padding, gap, ring and gear = ui.tsx');
  ok(num(/label=\{club\.shortName\} size=\{(\d+)\} \/>\n\s+<View style=\{\{ flex: 1, marginLeft: \d+, minWidth: 0 \}\}/) === G.compact.crest
    && num(/<View style=\{\{ flex: 1, marginLeft: (\d+), minWidth: 0 \}\} onLayout=\{onIdentity\}>/) === G.compact.margin
    && num(/clubCompact: \{ fontFamily: F\.b, fontSize: (\d+) \}/) === G.compact.name, 'compact crest, margin, name size = ui.tsx');
  ok(num(/label=\{club\.shortName\} size=\{(\d+)\} \/>\n\s+<View style=\{\{ flex: 1, marginLeft: \d+ \}\}/) === G.club.crest
    && num(/<View style=\{\{ flex: 1, marginLeft: (\d+) \}\} onLayout=\{onIdentity\}>/) === G.club.margin
    && num(/  club: \{ fontFamily: F\.b, fontSize: (\d+) \}/) === G.club.name, 'Club/RC crest, margin, name size = ui.tsx');
  ok(num(/kicker: \{ fontFamily: F\.b, fontSize: fs\(11\), letterSpacing: ([\d.]+) \}/) === H.KICKER_LETTER_SPACING, 'kicker letter spacing = ui.tsx');
  ok(/shopPlus: \{ width: 22,/.test(ui) && /style=\{\(\{ pressed \}\) => \[s\.row, \{ gap: 6, opacity/.test(ui) && /plus: shopPlus \? 28 : 0/.test(ui), 'shop "+" (22) and its gap (6) = 28 pt in the column estimate');
}

// Review I4: the room formula itself (a stacked room overstated by 60 pt used to pass).
{
  const G = H.HEADER_GEOMETRY;
  for (const variant of ['club', 'compact'] as const) for (const gear of [true, false]) for (const width of [320, 390]) {
    const v = variant === 'compact' ? G.compact : G.club;
    const stacked = width - 2 * G.padX - v.crest - G.gap - v.margin;
    const controls = (variant === 'compact' ? G.ring + G.gap : 0) + (gear ? G.gear + G.gap : 0) + 90 + G.gap;
    ok(H.identityRoom({ width, variant, gear, column: 90 }, true) === stacked && H.identityRoom({ width, variant, gear, column: 90 }, false) === stacked - controls,
      `identityRoom ${variant}/${gear ? 'gear' : 'no gear'}/${width}: stacked ${stacked}, beside the controls ${stacked - controls}`);
  }
}

// --- 3. Layout math at 320 and 390 pt. ------------------------------------------------------------
const names = [
  'Testbridge Rovers', // the review's save (17)
  'Northbridge Wanderers FC', // 24
  'Meadowcross Athletic Club', // 25
  'Royal Kingsbridge United', // 24
  'Saint Wolverhampton Wands', // 25, long words
  'Riverside Rovers Football C', // 27
  'Clubname Of Twenty-Eight Chr', // 28 = the ClubForm cap
];
const rows: string[] = [];
let allFull = true;
for (const width of [320, 390]) {
  for (const variant of ['club', 'compact'] as const) {
    for (const scale of [1, 1.3]) {
      const cell = TD.digitCell('BigShoulders_700Bold', 24, scale)!;
      // Widest realistic HUD cash ("-$999.9Qa", 9 chars) and net line.
      const column = H.cashColumnEstimate({ cashChars: 9, cashCell: cell, plus: 28, ...(variant === 'compact' ? { net: '-$999.9Qa/min', netSize: TEXT_FLOOR * scale } : {}) });
      for (const name of names) {
        const f = H.headerFit({ width, variant, gear: true, column, scale, kickerSize: TEXT_FLOOR, title: 'Club grounds', kicker: 'DIV 15', name });
        const room = f.room;
        const lines = f.nameLines === 1 ? 1 : H.linesNeeded(name, f.nameSize * scale, room);
        if (!(f.fitsFully && f.nameSize >= TEXT_FLOOR && lines <= 2)) { allFull = false; console.log(`does not fit: ${width}/${variant}/${scale}/"${name}" room ${room.toFixed(0)} ${JSON.stringify(f)}`); }
        if (f.nameSize < TEXT_FLOOR) allFull = false;
        if (scale === 1 && (name.length >= 24 || name === names[0])) rows.push(`${width}/${variant}/"${name}": ${f.stacked ? 'stacked' : 'row'} ${f.nameSize}pt×${f.nameLines} kicker "${f.kicker}"`);
      }
    }
  }
}
ok(allFull, 'every name up to 28 characters fits in full at >= 12 pt on <= 2 lines (320/390 pt, Club/compact, scale 1/1.3)');
console.log(rows.join('\n'));

// The review's screenshots (390 pt, "Testbridge Rovers", "$2599"/"$2636"): no ellipsis, title dropped only if needed.
{
  const col = (v: 'club' | 'compact') => H.cashColumnEstimate({ cashChars: 5, cashCell: TD.digitCell('BigShoulders_700Bold', 24, 1)!, plus: 28, ...(v === 'compact' ? { net: '+$91.83/min', netSize: 12 } : {}) });
  const club = H.headerFit({ width: 390, variant: 'club', gear: true, column: col('club'), scale: 1, kickerSize: 12, title: 'Club grounds', kicker: 'DIV 15', name: 'Testbridge Rovers' });
  const squad = H.headerFit({ width: 390, variant: 'compact', gear: true, column: col('compact'), scale: 1, kickerSize: 12, title: 'Squad', kicker: 'DIV 15', name: 'Testbridge Rovers' });
  ok(club.fitsFully && !club.stacked && squad.fitsFully && !squad.stacked, `390 pt screenshots: Club ${club.nameSize}pt×${club.nameLines} "${club.kicker}", Squad ${squad.nameSize}pt×${squad.nameLines} "${squad.kicker}"`);
  ok(['DIV 15', 'CLUB GROUNDS  ·  DIV 15'].includes(club.kicker) && ['DIV 15', 'SQUAD  ·  DIV 15'].includes(squad.kicker), 'kicker keeps the division');
}
// One 26-letter word (no wrap point): in full at font scale 1 everywhere; at 1.3 on 320 pt only the floor holds.
{
  let full = true;
  for (const width of [320, 390]) for (const variant of ['club', 'compact'] as const) {
    const column = H.cashColumnEstimate({ cashChars: 9, cashCell: TD.digitCell('BigShoulders_700Bold', 24, 1)!, plus: 28, ...(variant === 'compact' ? { net: '-$999.9Qa/min', netSize: 12 } : {}) });
    const f = H.headerFit({ width, variant, gear: true, column, scale: 1, kickerSize: 12, title: 'History', kicker: 'DIV 15', name: 'Abcdefghijklmnopqrstuvwxyz AB' });
    if (!f.fitsFully || f.nameSize < TEXT_FLOOR) full = false;
  }
  ok(full, 'one long 26-letter word: in full at font scale 1');
}
// A name that cannot fit (one 28-character word of W) still never goes below the floor.
{
  const f = H.headerFit({ width: 320, variant: 'compact', gear: true, column: 120, scale: 1.3, kickerSize: 12, title: 'Squad', kicker: 'DIV 2 · FROSTWICK BEACONS', name: 'W'.repeat(28) });
  ok(f.stacked && f.nameSize >= TEXT_FLOOR, 'pathological name: stacked, still >= 12 pt (ellipsis only then)');
}
ok(H.linesNeeded('Testbridge Rovers', 15, 1000) === 1 && H.linesNeeded('Testbridge Rovers', 15, 90) === 2 && H.linesNeeded('Testbridge', 15, 20) === Infinity, 'word wrap');
ok(H.textWidth('é', 10) === H.textWidth('W', 10) && H.textWidth('ab', 10, 2) === H.textWidth('ab', 10) + 4, 'non-ASCII counts as the widest glyph; letter spacing per character');

// --- 4. Wiring: flags OFF = RC header. -----------------------------------------------------------
ok(H.fullKicker('Club grounds', 'DIV 15') === 'CLUB GROUNDS  ·  DIV 15' && H.fullKicker('Squad', '') === 'SQUAD', 'fullKicker = the RC kicker text');
ok(/const fitOn = variant !== 'rc' \|\| unified \|\| tabsV2 \|\| shopPlus \|\| cashFitOn;/.test(ui) && /if \(!fitOn\) return null;/.test(ui)
  && /const kickerText = fit \? fit\.kicker : fullKicker\(title, kicker\);/.test(ui), 'fit only with a Part A header flag; OFF = RC kicker text');
ok((ui.match(/numberOfLines=\{fit \? fit\.nameLines : 1\}/g) ?? []).length === 2 && (ui.match(/, fit && \{ fontSize: fit\.nameSize \}\]/g) ?? []).length === 2, 'name: RC size and one line when OFF');
ok(/function IdentityGroup\(\{ on, stacked, children \}[^)]*\) \{\n  if \(!on\) return <>\{children\}<\/>;/.test(ui) && (ui.match(/<IdentityGroup on=\{fitOn\} stacked=\{stacked\}>/g) ?? []).length === 2, 'OFF: no wrapper view (RC tree)');
ok((ui.match(/<View style=\{stacked \? \[s\.row, s\.rowStacked\] : s\.row\}>/g) ?? []).length === 2, 'row style is the RC s.row unless stacked');

console.log(`header-fit checks passed (${n} assertions)`);
