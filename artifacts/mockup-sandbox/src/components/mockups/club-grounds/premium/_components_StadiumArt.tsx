// @ts-nocheck
/**
 * Senior stadium dressing. Every piece is gated by the real stadium stage
 * (visualStages(g).stadium, from owned stand levels); nothing here changes gameplay.
 */
import React from 'react';
import { Ellipse, G, Line, Path, Polygon, Text as SvgText } from '../_svg';
import { project } from './_game_grounds';
import { Box, CHALK, GOLD, NAVY, P, quad } from './_components_GroundsArt';

const STEEL = '#5B6478', ARCH = '#F2F5FA';

type Pt = { x: number; y: number };
const line = (a: Pt, b: Pt, key: string, w = 1.1, color = CHALK, opacity = 1) =>
  <Line key={key} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={w} strokeOpacity={opacity} />;

/** Full markings and goals on the 6 x 8 Senior pitch. */
export function PitchMarkings({ ox, oy }: { ox: number; oy: number }) {
  const box = (y0: number, y1: number, inset: number) => <Polygon points={quad(ox + inset, y0, 6 - inset * 2, y1 - y0)} fill="none" stroke={CHALK} strokeWidth={1.1} />;
  const spot = project(ox + 3, oy + 4);
  return (
    <G>
      {box(oy + 0.3, oy + 1.55, 1.4)}{box(oy + 6.45, oy + 7.7, 1.4)}
      {box(oy + 0.3, oy + 0.8, 2.2)}{box(oy + 7.2, oy + 7.7, 2.2)}
      <Ellipse cx={spot.x} cy={spot.y} rx={1.6} ry={0.9} fill={CHALK} />
      <Box x={ox + 2.5} y={oy + 0.12} w={1} d={0.14} h={3.2} wall={CHALK} roof={CHALK} line={false} />
      <Box x={ox + 2.5} y={oy + 7.74} w={1} d={0.14} h={3.2} wall={CHALK} roof={CHALK} line={false} />
    </G>
  );
}

/** Pitch-side advertising boards in club colours, all four sides. */
export function AdBoards({ ox, oy, primary, secondary }: { ox: number; oy: number; primary: string; secondary: string }) {
  const cols = [primary, GOLD, secondary, NAVY];
  const out: React.ReactNode[] = [];
  for (let i = 0; i < 4; i++) {
    const u = ox - 0.3 + i * 1.65;
    out.push(<Box key={`n${i}`} x={u} y={oy - 0.45} w={1.55} d={0.1} h={2.2} wall={cols[i % 4]} roof={CHALK} line={false} />);
    out.push(<Box key={`s${i}`} x={u} y={oy + 8.35} w={1.55} d={0.1} h={2.2} wall={cols[(i + 2) % 4]} roof={CHALK} line={false} />);
  }
  for (let i = 0; i < 5; i++) {
    const v = oy - 0.3 + i * 1.72;
    out.push(<Box key={`w${i}`} x={ox - 0.45} y={v} w={0.1} d={1.62} h={2.2} wall={cols[(i + 1) % 4]} roof={CHALK} line={false} />);
    out.push(<Box key={`e${i}`} x={ox + 6.35} y={v} w={0.1} d={1.62} h={2.2} wall={cols[(i + 3) % 4]} roof={CHALK} line={false} />);
  }
  return <G>{out}</G>;
}

/** Dense, readable seating bands on one genuinely-owned stand tier. */
export function SeatRows({ x, y, w, d, z, horiz, color, level = 2, tierIndex = 0 }: {
  x: number; y: number; w: number; d: number; z: number; horiz: boolean; color: string; level?: number; tierIndex?: number;
}) {
  const rows = Math.min(5, 2 + Math.ceil(level / 2));
  const seats = ['#E4482F', '#F4C430', '#FFFBF0', color, '#E4482F', '#F4C430'];
  return (
    <G>
      {Array.from({ length: rows }, (_, row) => {
        const f = (row + 0.65) / (rows + 0.25);
        const segments = 6;
        return Array.from({ length: segments }, (_, section) => {
          const start = section / segments + 0.035, end = (section + 1) / segments - 0.035;
          const a = horiz ? { x: x + w * start, y: y + d * f } : { x: x + w * f, y: y + d * start };
          const b = horiz ? { x: x + w * end, y: y + d * f } : { x: x + w * f, y: y + d * end };
          const pa = project(a.x, a.y), pb = project(b.x, b.y);
          return line({ x: pa.x, y: pa.y - z }, { x: pb.x, y: pb.y - z }, `r${tierIndex}-${row}-${section}`, 1.15, seats[(section + row + tierIndex) % seats.length], 0.9);
        });
      })}
      {/* two stairway aisles across the rows */}
      {[0.33, 0.67].map((f, i) => {
        const a = horiz ? project(x + w * f, y + 0.05) : project(x + 0.05, y + d * f);
        const b = horiz ? project(x + w * f, y + d - 0.05) : project(x + w - 0.05, y + d * f);
        return line({ x: a.x, y: a.y - z }, { x: b.x, y: b.y - z }, `a${tierIndex}-${i}`, 1.6, NAVY, 0.48);
      })}
      {[0.08, 0.92].map((f, i) => {
        const a = horiz ? project(x + 0.04, y + d * f) : project(x + w * f, y + 0.04);
        const b = horiz ? project(x + w - 0.04, y + d * f) : project(x + w * f, y + d - 0.04);
        return line({ x: a.x, y: a.y - z }, { x: b.x, y: b.y - z }, `rail-${tierIndex}-${i}`, 0.85, CHALK, 0.62);
      })}
    </G>
  );
}

/** Pitch-facing portal and fascia strip; dimensions follow the stand rectangle. */
export function StandFrontage({ x, y, w, d, z, horiz, inward }: {
  x: number; y: number; w: number; d: number; z: number; horiz: boolean; inward: 'north' | 'south' | 'east' | 'west';
}) {
  const portalW = Math.min(0.9, (horiz ? w : d) * 0.22);
  const portalH = Math.min(4.2, Math.max(2.7, z * 0.58));
  const center = horiz ? x + w / 2 : y + d / 2;
  const points = horiz
    ? [P(center - portalW / 2, inward === 'north' ? y + d : y, 0), P(center + portalW / 2, inward === 'north' ? y + d : y, 0),
      P(center + portalW / 2, inward === 'north' ? y + d : y, portalH), P(center - portalW / 2, inward === 'north' ? y + d : y, portalH)].join(' ')
    : [P(inward === 'west' ? x + w : x, center - portalW / 2, 0), P(inward === 'west' ? x + w : x, center + portalW / 2, 0),
      P(inward === 'west' ? x + w : x, center + portalW / 2, portalH), P(inward === 'west' ? x + w : x, center - portalW / 2, portalH)].join(' ');
  const fasciaA = horiz ? project(x + 0.08, inward === 'north' ? y + d : y) : project(inward === 'west' ? x + w : x, y + 0.08);
  const fasciaB = horiz ? project(x + w - 0.08, inward === 'north' ? y + d : y) : project(inward === 'west' ? x + w : x, y + d - 0.08);
  return <G>
    <Line x1={fasciaA.x} y1={fasciaA.y - Math.min(2.1, z * 0.32)} x2={fasciaB.x} y2={fasciaB.y - Math.min(2.1, z * 0.32)}
      stroke="#F4C430" strokeWidth={1.15} strokeOpacity={0.9} />
    <Polygon points={points} fill="#14213D" stroke="#FFFBF0" strokeWidth={0.7} />
    <Line x1={fasciaA.x} y1={fasciaA.y} x2={fasciaB.x} y2={fasciaB.y} stroke={STEEL} strokeWidth={0.8} strokeOpacity={0.85} />
  </G>;
}

/** Closed corner block joining two neighbouring stands into a bowl. */
export function CornerFill({ x, y, w, d, h, primary }: { x: number; y: number; w: number; d: number; h: number; primary: string }) {
  return <G><Box x={x} y={y} w={w} d={d} h={h} wall="#D8CFB6" roof={primary} /><SeatRows x={x} y={y} w={w} d={d} z={h} horiz color={CHALK} /></G>;
}

/** Big screen on a stadium corner. Shows the latest real score when one exists. */
export function BigScreen({ x, y, z, primary, text }: { x: number; y: number; z: number; primary: string; text: string }) {
  const w = 1.8, h = 11, legH = z + 4;
  const face = [P(x, y, legH), P(x + w, y, legH), P(x + w, y, legH + h), P(x, y, legH + h)].join(' ');
  const inner = [P(x + 0.12, y, legH + 1.2), P(x + w - 0.12, y, legH + 1.2), P(x + w - 0.12, y, legH + h - 1.2), P(x + 0.12, y, legH + h - 1.2)].join(' ');
  const mid = project(x + w / 2, y);
  return (
    <G>
      <Box x={x + 0.3} y={y - 0.15} w={0.12} d={0.12} h={legH} wall={STEEL} roof={STEEL} line={false} />
      <Box x={x + w - 0.4} y={y - 0.15} w={0.12} d={0.12} h={legH} wall={STEEL} roof={STEEL} line={false} />
      <Box x={x} y={y - 0.25} w={w} d={0.25} h={h} z={legH} wall={NAVY} roof={primary} />
      <Polygon points={face} fill={NAVY} />
      <Polygon points={inner} fill="#0B1428" stroke={primary} strokeWidth={0.8} />
      <SvgText x={mid.x} y={mid.y - legH - h / 2 + 2.6} fontSize={7} fontWeight="800" fill={GOLD} textAnchor="middle">{text}</SvgText>
    </G>
  );
}

/** Landmark arch over the whole ground (top stage only). */
export function Arch({ ox, oy, span, height }: { ox: number; oy: number; span: number; height: number }) {
  const a = project(ox - span, oy + 4), b = project(ox + 6 + span, oy + 4);
  const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2 - height * 2;
  const d = `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`;
  const cables = [0.2, 0.35, 0.5, 0.65, 0.8].map((t, i) => {
    const px = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * cx + t * t * b.x;
    const py = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * cy + t * t * b.y;
    const r = project(ox + t * 6, oy - 0.6);
    return line({ x: px, y: py }, { x: r.x, y: r.y - 20 }, `c${i}`, 0.5, STEEL, 0.6);
  });
  return (
    <G>
      {cables}
      <Path d={d} fill="none" stroke={NAVY} strokeOpacity={0.25} strokeWidth={5} />
      <Path d={d} fill="none" stroke={ARCH} strokeWidth={3.4} strokeLinecap="round" />
      <Path d={d} fill="none" stroke={STEEL} strokeWidth={0.8} strokeDasharray="2,3" />
    </G>
  );
}

/** Soft light beams from floodlight lamps onto the pitch, matchdays only. */
export function Beams({ lamps, target }: { lamps: Pt[]; target: Pt }) {
  return (
    <G>
      {lamps.map((l, i) => <Polygon key={i} points={`${l.x - 3},${l.y} ${l.x + 3},${l.y} ${target.x + 26},${target.y} ${target.x - 26},${target.y}`} fill="#FFF6C8" opacity={0.09} />)}
      <Ellipse cx={target.x} cy={target.y} rx={58} ry={30} fill="#FFF6C8" opacity={0.12} />
    </G>
  );
}
