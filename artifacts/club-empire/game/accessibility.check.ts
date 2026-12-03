import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import colors from '../constants/colors';

// Static guard for the accessibility basics of shared UI components. It reads
// source text (no React Native in Node), so it proves wiring, not VoiceOver output.
const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const ui = read('../components/ui.tsx');
const block = (src: string, start: string) => {
  const i = src.indexOf(start);
  assert(i >= 0, `${start} exists`);
  const next = src.indexOf('\nexport function', i + start.length);
  return src.slice(i, next < 0 ? undefined : next);
};

const btn = block(ui, 'export function Btn(');
for (const needle of ['accessibilityRole="button"', 'accessibilityState={{ disabled: !!disabled }}', 'accessibilityLabel=', 'accessibilityHint={disabled ? reason', 'hitSlop=']) {
  assert(btn.includes(needle), `Btn sets ${needle}`);
}
const seg = block(ui, 'export function Seg');
for (const needle of ['accessibilityRole="tablist"', 'accessibilityRole="tab"', 'accessibilityState={{ selected: o === value }}', 'hitSlop=']) {
  assert(seg.includes(needle), `Seg sets ${needle}`);
}
assert(block(ui, 'export function Screen(').includes("useAnnounce('toast', message)"), 'toasts are announced to screen readers');
assert(block(ui, 'export function MatchBanner(').includes("useAnnounce('banner'"), 'match banner is announced');
assert(ui.includes('AccessibilityInfo.announceForAccessibility('), 'announcements use AccessibilityInfo');

const form = read('../components/ClubForm.tsx');
assert.equal((form.match(/accessibilityRole="radio"/g) ?? []).length, 2, 'colour swatches and crests are radios');
assert(form.includes('accessibilityLabel="Club name"') && form.includes('accessibilityLabel="Short name"'), 'text inputs are labelled');

const squad = read('../app/(tabs)/squad.tsx');
assert(/kind="danger" testID="sell-player"/.test(squad), 'Sell/Release uses the destructive style');
assert(/testID="sell-player"[\s\S]{0,400}confirmDestructive\(/.test(squad), 'Sell/Release asks for confirmation');
assert(/testID=\{`downsize-\$\{f\.key\}`\}[\s\S]{0,300}confirmDestructive\(/.test(read('../app/(tabs)/business.tsx')), '"Let one go" asks for confirmation');
assert(/testID=\{`downsize-\$\{k\}`\}[\s\S]{0,300}confirmDestructive\(/.test(read('../components/Stadium.tsx')), '"Reduce one" asks for confirmation');

// WCAG 2.x contrast for the text pairs these fixes rely on.
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const c = colors.light;
const pairs: [string, string, string][] = [
  ['destructive text on card', c.destructive, c.card],
  ['destructive text on background', c.destructive, c.background],
  ['positive text on card', c.positive, c.card],
  ['cream on win score box (turfDark)', c.primaryForeground, c.turfDark],
  ['cream on loss score box (destructive)', c.primaryForeground, c.destructive],
  ['disabled button text', c.unavailableForeground, c.unavailable],
];
for (const [name, fg, bg] of pairs) assert(ratio(fg, bg) >= 4.5, `${name}: ${ratio(fg, bg).toFixed(2)}:1 >= 4.5:1`);

console.log(`Accessibility wiring passed: Btn/Seg roles+states, announcements, ClubForm radios, destructive confirmations, ${pairs.length} text contrast pairs >= 4.5:1. Static source check, not a VoiceOver test.`);
