// @ts-nocheck
// Extracted from native source; static browser-only environment adapter.
/** Original SVG club-brand pieces for buildings: crest shape from game.club.crest and a discreet name sign. */
import React from 'react';
import { G, Path, Rect, Text as SvgText } from '../_svg';

const CHALK = '#FFFBF0', NAVY = '#14213D';

/** Crest centred at (cx, cy), size r. Shapes mirror ui.tsx Crest (round / diamond / shield). */
export function CrestMark({ cx, cy, r, crest, primary, secondary }: { cx: number; cy: number; r: number; crest: string; primary: string; secondary: string }) {
  const k = r / 50;
  const t = (d: string) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, a, b) => `${cx + (Number(a) - 50) * k} ${cy + (Number(b) - 50) * k}`);
  const d = crest === 'round' ? t('M50 6 C74 6 94 26 94 50 C94 74 74 94 50 94 C26 94 6 74 6 50 C6 26 26 6 50 6 Z')
    : crest === 'diamond' ? t('M50 4 L96 50 L50 96 L4 50 Z')
    : t('M10 8 L90 8 L90 48 C90 74 70 88 50 96 C30 88 10 74 10 48 Z');
  return (
    <G>
      <Path d={d} fill={NAVY} opacity={0.25} transform={`translate(${r * 0.08},${r * 0.1})`} />
      <Path d={d} fill={primary} stroke={secondary} strokeWidth={Math.max(0.6, r * 0.14)} strokeLinejoin="round" />
      <Rect x={cx - r * 0.55} y={cy - r * 0.08} width={r * 1.1} height={r * 0.14} fill={secondary} opacity={0.55} />
    </G>
  );
}

/** Small fascia sign: crest plus club short name. */
export function NameSign({ x, y, text, fs, crest, primary, secondary }: { x: number; y: number; text: string; fs: number; crest: string; primary: string; secondary: string }) {
  const label = text.slice(0, 14).toUpperCase();
  const w = label.length * fs * 0.62 + fs * 2.6, h = fs * 1.7;
  return (
    <G>
      <Rect x={x - w / 2} y={y - h} width={w} height={h} rx={h * 0.25} fill={NAVY} stroke={secondary} strokeWidth={0.5} />
      <CrestMark cx={x - w / 2 + fs * 1.05} cy={y - h / 2} r={fs * 0.62} crest={crest} primary={primary} secondary={secondary} />
      <SvgText x={x + fs * 0.55} y={y - h * 0.3} fontSize={fs} fontWeight="800" fill={CHALK} textAnchor="middle">{label}</SvgText>
    </G>
  );
}
