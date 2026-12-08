/**
 * Stage-based isometric building art. Every stage comes from a real purchased level
 * (see visualStages in game/grounds.ts); nothing here invents facilities.
 */
import React from 'react';
import { Ellipse, G, Line, Polygon, Rect } from 'react-native-svg';
import { ENTRANCE_INSET, ENTRANCE_POST, project, type Tier } from '@/game/grounds';
import { CrestMark, NameSign } from '@/components/ClubBrand';
import { IsometricSprite, hasSprite, spriteRise } from '@/components/IsometricSprite';

export const NAVY = '#14213D', CHALK = '#FFFBF0', GOLD = '#F4C430', CORAL = '#E4482F';
const GLASS = '#8FD3F0', GLASS_DARK = '#4C8FB8', WOOD = '#B9875A', WOOD_DARK = '#7A4E2D', BRICK = '#C8644A', BRICK_ROOF = '#8E3B2C';
const CONCRETE = '#E7E1D2', STEEL = '#5B6478', HEDGE = '#3E8E4E';

export const P = (x: number, y: number, z = 0) => { const p = project(x, y); return `${p.x},${p.y - z}`; };
export const quad = (x: number, y: number, w: number, d: number, z = 0) => [P(x, y, z), P(x + w, y, z), P(x + w, y + d, z), P(x, y + d, z)].join(' ');
/** Rectangle on the front (y + d) face, spanning x. */
export const clubhouseRise = (w: number, d: number) => spriteRise('clubhouse', w, d);
const front = (y: number, u0: number, u1: number, z0: number, z1: number) => [P(u0, y, z0), P(u1, y, z0), P(u1, y, z1), P(u0, y, z1)].join(' ');
/** Rectangle on the side (x + w) face, spanning y. */
const side = (x: number, v0: number, v1: number, z0: number, z1: number) => [P(x, v0, z0), P(x, v1, z0), P(x, v1, z1), P(x, v0, z1)].join(' ');

export function Box({ x, y, w, d, h, wall, roof, z = 0, line = true }: { x: number; y: number; w: number; d: number; h: number; wall: string; roof: string; z?: number; line?: boolean }) {
  const left = front(y + d, x, x + w, z, z + h);
  const right = side(x + w, y, y + d, z, z + h);
  return (
    <>
      <Polygon points={left} fill={wall} />
      <Polygon points={left} fill={NAVY} opacity={0.1} />
      <Polygon points={right} fill={wall} />
      <Polygon points={right} fill={NAVY} opacity={0.26} />
      <Polygon points={quad(x, y, w, d, z + h)} fill={roof} stroke={line ? NAVY : 'none'} strokeOpacity={0.3} strokeWidth={0.8} />
      {line && h > 6 && <>
        {/* roof ledge: lit parapet lip and sun-facing edge highlight */}
        <Polygon points={front(y + d, x, x + w, z + h - 0.9, z + h)} fill={CHALK} opacity={0.38} />
        <Polygon points={side(x + w, y, y + d, z + h - 0.9, z + h)} fill={CHALK} opacity={0.18} />
        <Polygon points={quad(x + 0.12, y + 0.12, w - 0.24, d - 0.24, z + h)} fill="none" stroke={NAVY} strokeOpacity={0.14} strokeWidth={0.6} />
      </>}
    </>
  );
}

/** Pitched roof with ridge running along x. */
function Gable({ x, y, w, d, h, r, color }: { x: number; y: number; w: number; d: number; h: number; r: number; color: string }) {
  const m = y + d / 2;
  return (
    <>
      <Polygon points={[P(x, y, h), P(x + w, y, h), P(x + w, m, h + r), P(x, m, h + r)].join(' ')} fill={color} />
      <Polygon points={[P(x + w, y, h), P(x + w, y + d, h), P(x + w, m, h + r)].join(' ')} fill={color} />
      <Polygon points={[P(x + w, y, h), P(x + w, y + d, h), P(x + w, m, h + r)].join(' ')} fill={NAVY} opacity={0.32} />
      <Polygon points={[P(x, y + d, h), P(x + w, y + d, h), P(x + w, m, h + r), P(x, m, h + r)].join(' ')} fill={color} />
      <Polygon points={[P(x, y + d, h), P(x + w, y + d, h), P(x + w, m, h + r), P(x, m, h + r)].join(' ')} fill={CHALK} opacity={0.08} />
      <Line x1={project(x, m).x} y1={project(x, m).y - h - r} x2={project(x + w, m).x} y2={project(x + w, m).y - h - r} stroke={NAVY} strokeOpacity={0.35} strokeWidth={0.8} />
    </>
  );
}

function Windows({ x, y, w, d, z0, z1, n, glass = GLASS, onSide = true }: { x: number; y: number; w: number; d: number; z0: number; z1: number; n: number; glass?: string; onSide?: boolean }) {
  const out: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const a = x + (i + 0.2) * w / n, b = x + (i + 0.8) * w / n;
    out.push(<Polygon key={`f${i}`} points={front(y + d, a, b, z0, z1)} fill={glass} stroke={CHALK} strokeWidth={0.5} />);
  }
  if (onSide) for (let i = 0; i < Math.max(1, Math.round(n * d / w)); i++) {
    const k = Math.max(1, Math.round(n * d / w)), a = y + (i + 0.2) * d / k, b = y + (i + 0.8) * d / k;
    out.push(<Polygon key={`s${i}`} points={side(x + w, a, b, z0, z1)} fill={glass} opacity={0.85} stroke={CHALK} strokeWidth={0.5} />);
  }
  return <>{out}</>;
}

/** Rooftop plant and solar panels so large modern roofs read as detailed, not empty. */
function RoofKit({ x, y, w, d, h }: { x: number; y: number; w: number; d: number; h: number }) {
  return (
    <>
      {[0, 1].map(i => <Polygon key={`s${i}`} points={quad(x + 0.3 + i * (w * 0.32), y + 0.3, w * 0.28, d * 0.4, h + 0.4)} fill="#2D4C7A" stroke="#9DB7DA" strokeWidth={0.5} />)}
      <Box x={x + w - 1.1} y={y + d - 1.1} w={0.7} d={0.7} h={2.2} z={h} wall="#C9CFD9" roof="#AEB5C2" line={false} />
      <Box x={x + w * 0.4} y={y + d - 0.9} w={0.5} d={0.5} h={1.6} z={h} wall="#C9CFD9" roof="#AEB5C2" line={false} />
    </>
  );
}

function Door({ x, y, u, h = 7, color = NAVY }: { x: number; y: number; u: number; h?: number; color?: string }) {
  return <Polygon points={front(y, x + u, x + u + 0.5, 0, h)} fill={color} />;
}

/** Layered planting: ground shadow, two-tone crown, sunlit highlight; deterministic pink blossom variant. */
export function Bush({ x, y, r = 5, blossom }: { x: number; y: number; r?: number; blossom?: boolean }) {
  const p = project(x, y);
  const pink = blossom ?? (Math.abs(Math.round(x * 7 + y * 13)) % 4 === 0);
  const [base, mid, lit] = pink ? ['#C9578A', '#E98BB4', '#FFD1E4'] : [HEDGE, '#4FA35C', '#8BCB72'];
  return <G>
    <Ellipse cx={p.x + r * 0.35} cy={p.y + r * 0.12} rx={r * 1.05} ry={r * 0.42} fill={NAVY} opacity={0.16} />
    <Ellipse cx={p.x} cy={p.y - r * 0.4} rx={r} ry={r * 0.72} fill={base} />
    <Ellipse cx={p.x - r * 0.18} cy={p.y - r * 0.62} rx={r * 0.72} ry={r * 0.5} fill={mid} />
    <Ellipse cx={p.x - r * 0.38} cy={p.y - r * 0.82} rx={r * 0.34} ry={r * 0.22} fill={lit} opacity={0.85} />
  </G>;
}

/** Paved approach path with kerb and flower borders, in front (y + d) of a building. */
export function PlantedPath({ x, y, w, detail = true }: { x: number; y: number; w: number; detail?: boolean }) {
  return <G>
    <Polygon points={quad(x - 0.3, y, w + 0.6, 0.9)} fill="#E9DFC6" />
    <Polygon points={quad(x - 0.3, y + 0.82, w + 0.6, 0.08)} fill="#C9BB98" />
    <Polygon points={quad(x - 0.45, y + 0.12, 0.15, 0.7)} fill={HEDGE} />
    <Polygon points={quad(x + w + 0.3, y + 0.12, 0.15, 0.7)} fill={HEDGE} />
    {detail && Array.from({ length: Math.max(2, Math.round(w * 1.5)) }).map((_, i, a) => {
      const q = project(x + (i + 0.5) * w / a.length, y + 0.95);
      return <Ellipse key={i} cx={q.x} cy={q.y} rx={1.1} ry={0.6} fill={i % 3 ? '#F08CB6' : GOLD} opacity={0.9} />;
    })}
  </G>;
}

/** TF-A-02 (grounds.layoutV2): club gateway where the access road enters the land (west edge).
 *  Two posts beside the road and a sign bar above it, so the road reads as a driveway, not a cut-off. */
export function Entrance({ x, y0, y1, primary, secondary, detail }: { x: number; y0: number; y1: number; primary: string; secondary: string; detail: boolean }) {
  const t = ENTRANCE_POST, px = x + ENTRANCE_INSET;
  return (
    <G>
      <Box x={px} y={y0 - t} w={t} d={t} h={12} wall={CONCRETE} roof={primary} line={false} />
      <Box x={px} y={y1} w={t} d={t} h={12} wall={CONCRETE} roof={primary} line={false} />
      {detail && <Box x={px} y={y0 - t} w={t} d={y1 - y0 + 2 * t} h={2.4} z={10.5} wall={primary} roof={secondary} line={false} />}
    </G>
  );
}

function Lamp({ x, y, h = 16, glow }: { x: number; y: number; h?: number; glow?: boolean }) {
  const p = project(x, y);
  return (
    <G>
      <Line x1={p.x} y1={p.y} x2={p.x} y2={p.y - h} stroke={STEEL} strokeWidth={1.1} />
      <Rect x={p.x - 2} y={p.y - h - 1.5} width={4} height={1.8} rx={0.8} fill={CHALK} />
      {glow && <Ellipse cx={p.x} cy={p.y - h + 2} rx={4} ry={2} fill={GOLD} opacity={0.25} />}
    </G>
  );
}

/** Tall floodlight mast with a lamp bank. */
export function Floodlight({ x, y, h = 46, facing = 1 }: { x: number; y: number; h?: number; facing?: 1 | -1 }) {
  const p = project(x, y);
  return (
    <G>
      <Ellipse cx={p.x} cy={p.y} rx={2.4} ry={1.2} fill={NAVY} opacity={0.2} />
      <Line x1={p.x} y1={p.y} x2={p.x} y2={p.y - h} stroke={STEEL} strokeWidth={1.6} />
      <Line x1={p.x - 1.5} y1={p.y} x2={p.x} y2={p.y - h * 0.6} stroke={STEEL} strokeWidth={0.6} />
      <Rect x={p.x - 5 + facing} y={p.y - h - 5} width={10} height={5.5} rx={1} fill={NAVY} />
      {[0, 1, 2].map(i => <Rect key={i} x={p.x - 4 + facing + i * 3} y={p.y - h - 4} width={2.4} height={3.5} rx={0.5} fill="#FFF6C8" />)}
      <Ellipse cx={p.x + facing * 6} cy={p.y - h + 4} rx={7} ry={4} fill="#FFF6C8" opacity={0.22} />
    </G>
  );
}

// ---------------------------------------------------------------- clubhouse

export function ClubhouseArt({ x, y, w, d, tier, primary, secondary, detail, crest = 'shield', name = '', vectorOnly = false }: { x: number; y: number; w: number; d: number; tier: Tier; primary: string; secondary: string; detail: boolean; crest?: string; name?: string; vectorOnly?: boolean }) {
  const brand = (z: number) => {
    const c = project(x + w / 2, y + d);
    return detail && name ? <NameSign x={c.x} y={c.y - z} text={name} fs={3.4} crest={crest} primary={primary} secondary={secondary} /> : null;
  };
  // Starter: compact modern pavilion (timber cladding, glass front, flat canopy). Small, not a flagship.
  if (tier <= 1) return (
    <G>
      <Polygon points={quad(x - 0.3, y + d, w + 0.6, 0.8)} fill="#E8DDBF" />
      <Box x={x} y={y} w={w} d={d} h={10} wall={WOOD} roof="#5E6A7E" />
      {detail && Array.from({ length: 6 }).map((_, i) => { const u = x + (i + 0.5) * w / 6, a = project(u, y + d); return <Line key={i} x1={a.x} y1={a.y} x2={a.x} y2={a.y - 10} stroke={WOOD_DARK} strokeOpacity={0.3} strokeWidth={0.5} />; })}
      <Polygon points={front(y + d, x + w * 0.3, x + w - 0.25, 0.4, 7.2)} fill={GLASS} opacity={0.92} />
      <Polygon points={front(y + d, x + w * 0.3, x + w - 0.25, 3.6, 3.9)} fill={CHALK} opacity={0.7} />
      <Polygon points={side(x + w, y + 0.3, y + d - 0.3, 3, 7.5)} fill={GLASS_DARK} opacity={0.85} />
      <Polygon points={[P(x - 0.1, y + d, 10.4), P(x + w + 0.1, y + d, 10.4), P(x + w + 0.1, y + d + 0.8, 9.6), P(x - 0.1, y + d + 0.8, 9.6)].join(' ')} fill="#3F4A5E" />
      <Polygon points={front(y + d, x, x + w, 8.6, 10)} fill={primary} />
      <Door x={x} y={y + d} u={w * 0.12} h={7} color={secondary} />
      {brand(11.5)}
      {detail && <><Bush x={x + w + 0.3} y={y + d + 0.3} r={3} /><Bush x={x - 0.2} y={y + d + 0.6} r={2.4} /><Lamp x={x + w * 0.2} y={y + d + 0.7} h={10} /></>}
    </G>
  );
  if (tier === 2) return (
    <G>
      <Box x={x} y={y} w={w} d={d} h={15} wall={BRICK} roof={BRICK_ROOF} />
      <Polygon points={front(y + d, x, x + w, 0, 2)} fill="#9B4634" />
      <Gable x={x - 0.15} y={y - 0.15} w={w + 0.3} d={d + 0.3} h={15} r={8} color={BRICK_ROOF} />
      <Windows x={x} y={y} w={w} d={d} z0={5} z1={11} n={3} glass="#FFF0B8" />
      <Door x={x} y={y + d} u={w * 0.42} h={9} color={primary} />
      <Polygon points={[P(x + w * 0.3, y + d, 10), P(x + w * 0.7, y + d, 10), P(x + w * 0.7, y + d + 0.7, 9), P(x + w * 0.3, y + d + 0.7, 9)].join(' ')} fill={primary} />
      <Bush x={x + w + 0.4} y={y + d + 0.3} />
      {brand(12.5)}
      {detail && <>
        {/* chimney and roof tile courses */}
        <Box x={x + w * 0.7} y={y + 0.4} w={0.45} d={0.45} h={8} z={15} wall={BRICK} roof="#6E2E22" line={false} />
        {[0.3, 0.6].map((f, i) => <Line key={i} x1={project(x - 0.15, y + d * f * 0.5 + d * 0.5 + 0.15).x} y1={project(x - 0.15, y + d * f * 0.5 + d * 0.5 + 0.15).y - 15 - 8 * (1 - f)} x2={project(x + w + 0.15, y + d * f * 0.5 + d * 0.5 + 0.15).x} y2={project(x + w + 0.15, y + d * f * 0.5 + d * 0.5 + 0.15).y - 15 - 8 * (1 - f)} stroke={NAVY} strokeOpacity={0.2} strokeWidth={0.6} />)}
        <Bush x={x - 0.2} y={y + d + 0.4} r={2.6} />
      </>}
    </G>
  );
  if (!vectorOnly && hasSprite('clubhouse')) {
    // Later-stage glass clubhouse (tier 3+). Crest and short name stay code-drawn and crisp.
    const rise = spriteRise('clubhouse', w, d), c = project(x + w / 2, y + d);
    return (
      <G>
        <PlantedPath x={x} y={y + d} w={w} detail={detail} />
        <IsometricSprite k="clubhouse" x={x} y={y} w={w} d={d}>
          <ClubhouseArt x={x} y={y} w={w} d={d} tier={tier} primary={primary} secondary={secondary} detail={false} crest={crest} name={name} vectorOnly />
        </IsometricSprite>
        {brand(Math.min(rise * 0.45, 20))}
        {tier === 4 && <CrestMark cx={c.x} cy={c.y - rise * 0.8} r={6} crest={crest} primary={primary} secondary={secondary} />}
      </G>
    );
  }
  const h = tier === 3 ? 18 : 22;
  return (
    <G>
      <Box x={x} y={y} w={w} d={d} h={h} wall={CONCRETE} roof="#D3CCB9" />
      <Polygon points={front(y + d, x + 0.3, x + w - 0.3, 3, h - 4)} fill={GLASS} opacity={0.9} />
      <Polygon points={front(y + d, x + 0.3, x + w - 0.3, h * 0.5, h * 0.5 + 0.8)} fill={CHALK} />
      <Polygon points={side(x + w, y + 0.3, y + d - 0.3, 3, h - 4)} fill={GLASS_DARK} opacity={0.85} />
      <Polygon points={front(y + d, x, x + w, h - 3, h)} fill={primary} />
      <Polygon points={[P(x + w * 0.2, y + d, 8), P(x + w * 0.8, y + d, 8), P(x + w * 0.8, y + d + 1, 8), P(x + w * 0.2, y + d + 1, 8)].join(' ')} fill={secondary} />
      {brand(h - 3.4)}
      {tier === 3 && <RoofKit x={x} y={y} w={w} d={d} h={h} />}
      {tier === 4 && <>
        <Box x={x + 0.5} y={y + 0.3} w={w - 1.6} d={d - 0.8} h={11} z={h} wall={GLASS_DARK} roof="#E9E4D6" />
        <Polygon points={front(y + d - 0.5, x + 0.6, x + w - 1.2, h + 2, h + 9)} fill={GLASS} opacity={0.8} />
        <Polygon points={quad(x + w - 1.1, y + 0.2, 1, d - 0.4, h + 0.2)} fill="#7DBA6A" />
        {[0, 1, 2].map(i => <Ellipse key={i} cx={project(x + w - 0.6, y + 0.8 + i * 0.9).x} cy={project(x + w - 0.6, y + 0.8 + i * 0.9).y - h - 3} rx={1.8} ry={1.8} fill={i % 2 ? GOLD : CORAL} />)}
        {(() => { const c = project(x + w * 0.45, y + d); return <CrestMark cx={c.x} cy={c.y - h - 14} r={5.5} crest={crest} primary={primary} secondary={secondary} />; })()}
      </>}
      {detail && <><Bush x={x + w + 0.4} y={y + d + 0.4} /><Bush x={x - 0.2} y={y + d + 0.5} r={2.6} /></>}
    </G>
  );
}

// ---------------------------------------------------------------- changing rooms

export function LockersArt(props: { x: number; y: number; w: number; d: number; h: number; tier: Tier; primary: string }) {
  const { x, y, w, d, h, tier } = props;
  const top = tier <= 1 ? 9 : tier === 2 ? Math.min(h, 13) : Math.min(h, tier === 3 ? 15 : 18);
  return (
    <G>
      <LockersBody {...props} />
      {/* roof vents (showers) and a planter strip along the entrance side */}
      {[0.25, 0.6].map((f, i) => <Box key={i} x={x + w * f} y={y + d * 0.35} w={0.35} d={0.35} h={1.8} z={top} wall="#C9CFD9" roof="#AEB5C2" line={false} />)}
      <Polygon points={quad(x + 0.1, y + d + 0.05, w - 0.2, 0.3)} fill={HEDGE} />
      <Bush x={x + w + 0.25} y={y + d * 0.5} r={2.4} />
    </G>
  );
}

function LockersBody({ x, y, w, d, h, tier, primary }: { x: number; y: number; w: number; d: number; h: number; tier: Tier; primary: string }) {
  if (tier <= 1) return (
    <G>
      <Box x={x + 0.2} y={y + 0.2} w={w - 0.4} d={d - 0.4} h={9} wall="#9DB4C9" roof="#7D93A8" />
      {Array.from({ length: 8 }).map((_, i) => { const u = x + 0.2 + (i + 0.5) * (w - 0.4) / 8; return <Polygon key={i} points={front(y + d - 0.2, u, u + 0.05, 0, 9)} fill={NAVY} opacity={0.25} />; })}
      <Door x={x + 0.2} y={y + d - 0.2} u={(w - 0.4) * 0.7} h={6.5} />
    </G>
  );
  if (tier === 2) return (
    <G>
      <Box x={x} y={y} w={w} d={d} h={Math.min(h, 13)} wall={BRICK} roof="#B9BDB0" />
      <Windows x={x} y={y} w={w} d={d} z0={7} z1={10} n={4} glass="#FFF0B8" />
      <Door x={x} y={y + d} u={w * 0.2} h={8} color={primary} />
    </G>
  );
  const hh = Math.min(h, tier === 3 ? 15 : 18);
  return (
    <G>
      <Box x={x} y={y} w={w} d={d} h={hh} wall={CONCRETE} roof={tier === 4 ? '#7DBA6A' : '#D3CCB9'} />
      <Polygon points={front(y + d, x + 0.2, x + w - 0.2, hh - 6, hh - 2)} fill={GLASS} opacity={0.9} />
      <Polygon points={side(x + w, y + 0.2, y + d - 0.2, hh - 6, hh - 2)} fill={GLASS_DARK} opacity={0.8} />
      <Polygon points={front(y + d, x, x + w, 0, 2)} fill={primary} opacity={0.9} />
      <Door x={x} y={y + d} u={w * 0.15} h={8} />
    </G>
  );
}

// ---------------------------------------------------------------- academy

export function AcademyArt({ x, y, w, d, tier, primary, detail }: { x: number; y: number; w: number; d: number; tier: Tier; primary: string; detail: boolean }) {
  if (tier <= 1) return (
    <G>
      <Box x={x + 0.4} y={y + 0.6} w={w - 0.8} d={d - 1.2} h={13} wall="#F6EBD3" roof="#4F7CFF" />
      <Gable x={x + 0.25} y={y + 0.45} w={w - 0.5} d={d - 0.9} h={13} r={7} color="#3D63D1" />
      <Windows x={x + 0.4} y={y + 0.6} w={w - 0.8} d={d - 1.2} z0={4} z1={9} n={2} glass="#FFF0B8" />
      <Door x={x + 0.4} y={y + d - 0.6} u={(w - 0.8) * 0.4} />
      {detail && <><Bush x={x + w - 0.1} y={y + d - 0.3} r={3} /><Bush x={x + 0.2} y={y + d - 0.2} r={2.4} /></>}
    </G>
  );
  if (tier === 2) return (
    <G>
      <Box x={x} y={y} w={w} d={d} h={22} wall="#F6EBD3" roof="#4F7CFF" />
      <Windows x={x} y={y} w={w} d={d} z0={4} z1={9} n={3} />
      <Windows x={x} y={y} w={w} d={d} z0={13} z1={18} n={3} />
      <Polygon points={front(y + d, x, x + w, 19.5, 22)} fill="#4F7CFF" />
      <Door x={x} y={y + d} u={w * 0.42} h={8} color="#4F7CFF" />
      <RoofKit x={x} y={y} w={w} d={d} h={22} />
      {detail && <><Bush x={x + w + 0.4} y={y + d + 0.3} /><Bush x={x - 0.1} y={y + d + 0.4} r={2.6} /></>}
    </G>
  );
  // Talent centre (3) and elite campus (4): main block, glass atrium, indoor hall.
  return (
    <G>
      <Box x={x - 2.4} y={y + 0.4} w={2.2} d={d - 0.4} h={14} wall="#DCE6F5" roof="#B7C7E2" />
      {detail && [0.25, 0.5, 0.75].map((f, i) => <Line key={i} x1={project(x - 2.4, y + 0.4 + f * (d - 0.4)).x} y1={project(x - 2.4, y + 0.4 + f * (d - 0.4)).y - 14} x2={project(x - 0.2, y + 0.4 + f * (d - 0.4)).x} y2={project(x - 0.2, y + 0.4 + f * (d - 0.4)).y - 14} stroke={NAVY} strokeOpacity={0.25} strokeWidth={0.6} />)}
      <Box x={x} y={y} w={w} d={d} h={tier === 4 ? 32 : 26} wall="#F6EBD3" roof="#E9E4D6" />
      <Polygon points={front(y + d, x + 0.25, x + w - 0.25, 3, (tier === 4 ? 32 : 26) - 4)} fill={GLASS} opacity={0.9} />
      <Polygon points={side(x + w, y + 0.25, y + d - 0.25, 3, (tier === 4 ? 32 : 26) - 4)} fill={GLASS_DARK} opacity={0.85} />
      {[0.33, 0.66].map((f, i) => <Polygon key={i} points={front(y + d, x + 0.25, x + w - 0.25, (tier === 4 ? 32 : 26) * f, (tier === 4 ? 32 : 26) * f + 0.7)} fill={CHALK} />)}
      <Polygon points={front(y + d, x, x + w, (tier === 4 ? 32 : 26) - 3, tier === 4 ? 32 : 26)} fill="#4F7CFF" />
      <RoofKit x={x} y={y} w={tier === 4 ? w - 1.3 : w} d={d} h={tier === 4 ? 32 : 26} />
      {tier === 4 && <>
        <Box x={x + w - 1.2} y={y + 0.3} w={1} d={1} h={14} z={32} wall="#4F7CFF" roof={GOLD} />
        {(() => { const c = project(x + w - 0.7, y + 1.3); return <Ellipse cx={c.x + 4} cy={c.y - 40} rx={4} ry={4} fill={primary} stroke={GOLD} strokeWidth={1.2} />; })()}
      </>}
      {detail && <><Bush x={x + w + 0.4} y={y + d + 0.3} /><Bush x={x + 0.3} y={y + d + 0.5} r={2.4} /></>}
    </G>
  );
}

// ---------------------------------------------------------------- match-day services

function Awning({ x, y, w, z, colors }: { x: number; y: number; w: number; z: number; colors: [string, string] }) {
  const n = Math.max(3, Math.round(w * 3));
  return <>{Array.from({ length: n }).map((_, i) => (
    <Polygon key={i} points={[P(x + i * w / n, y, z), P(x + (i + 1) * w / n, y, z), P(x + (i + 1) * w / n, y + 0.6, z - 3), P(x + i * w / n, y + 0.6, z - 3)].join(' ')} fill={colors[i % 2]} />
  ))}</>;
}

export function ShopArt({ x, y, w, d, tier, primary, secondary }: { x: number; y: number; w: number; d: number; tier: Tier; primary: string; secondary: string }) {
  if (tier <= 1) return (
    <G>
      <Box x={x + 0.4} y={y + 0.8} w={w - 0.8} d={0.7} h={4} wall={WOOD} roof={WOOD_DARK} />
      {[x + 0.45, x + w - 0.45].map((u, i) => { const a = project(u, y + 1.5); return <Line key={i} x1={a.x} y1={a.y} x2={a.x} y2={a.y - 11} stroke={WOOD_DARK} strokeWidth={0.9} />; })}
      <Awning x={x + 0.3} y={y + 1} w={w - 0.6} z={12} colors={[primary, CHALK]} />
      {[0, 1, 2].map(i => { const a = project(x + 0.7 + i * 0.3, y + 1.4); return <Rect key={i} x={a.x - 1} y={a.y - 8} width={2} height={3} fill={i % 2 ? secondary : primary} />; })}
    </G>
  );
  const h = tier === 2 ? 10 : tier === 3 ? 13 : 18;
  return (
    <G>
      <Box x={x} y={y} w={w} d={d} h={h} wall={tier === 2 ? '#F6EBD3' : CONCRETE} roof={tier === 4 ? primary : '#D3CCB9'} />
      <Polygon points={front(y + d, x + 0.2, x + w - 0.2, 1, h - 4)} fill={GLASS} opacity={0.9} />
      {tier >= 3 && <Polygon points={side(x + w, y + 0.2, y + d - 0.2, 1, h - 4)} fill={GLASS_DARK} opacity={0.85} />}
      {tier >= 3 && [0, 1, 2].map(i => { const a = project(x + 0.5 + i * 0.5, y + d); return <Rect key={i} x={a.x - 1.2} y={a.y - 7} width={2.4} height={4} rx={0.6} fill={i % 2 ? secondary : primary} />; })}
      {tier === 2 ? <Awning x={x} y={y + d} w={w} z={h - 2} colors={[primary, CHALK]} />
        : <Polygon points={front(y + d, x, x + w, h - 3.5, h)} fill={primary} />}
      {tier === 4 && <Polygon points={front(y + d, x + 0.3, x + w - 0.3, h - 2.8, h - 0.7)} fill={GOLD} opacity={0.9} />}
      {tier >= 3 && <Box x={x + w - 0.8} y={y + 0.3} w={0.5} d={0.5} h={1.6} z={h} wall="#C9CFD9" roof="#AEB5C2" line={false} />}
    </G>
  );
}

export function FoodArt({ x, y, w, d, tier, primary }: { x: number; y: number; w: number; d: number; tier: Tier; primary: string }) {
  const umbrella = (u: number, v: number, c: string, k: number) => {
    const a = project(u, v);
    return <G key={k}><Line x1={a.x} y1={a.y} x2={a.x} y2={a.y - 7} stroke={NAVY} strokeWidth={0.6} /><Ellipse cx={a.x} cy={a.y - 7} rx={4} ry={1.8} fill={c} /><Ellipse cx={a.x} cy={a.y - 1} rx={2} ry={0.9} fill={CHALK} /></G>;
  };
  if (tier <= 1) return (
    <G>
      <Box x={x + 0.5} y={y + 0.7} w={1} d={0.6} h={4} wall={CHALK} roof="#FF8A3D" />
      {[0, 1].map(i => { const a = project(x + 0.7 + i * 0.6, y + 1.3); return <Ellipse key={i} cx={a.x} cy={a.y} rx={1.1} ry={1.1} fill={NAVY} />; })}
      {umbrella(x + 1, y + 1, '#FF8A3D', 0)}
    </G>
  );
  if (tier === 2) return (
    <G>
      {[0, 1].map(i => <G key={i}><Box x={x + i * 1.05} y={y + 0.4} w={0.9} d={0.9} h={7} wall={CHALK} roof={i ? primary : '#FF8A3D'} /><Awning x={x + i * 1.05} y={y + 1.3} w={0.9} z={7} colors={[i ? primary : '#FF8A3D', CHALK]} /></G>)}
    </G>
  );
  const h = tier === 3 ? 11 : 15;
  return (
    <G>
      <Box x={x} y={y} w={w} d={d - 0.6} h={h} wall={CONCRETE} roof="#D3CCB9" />
      <Polygon points={front(y + d - 0.6, x + 0.2, x + w - 0.2, 2, h - 3)} fill="#FFE0A0" />
      <Awning x={x} y={y + d - 0.6} w={w} z={h - 1} colors={['#FF8A3D', CHALK]} />
      {umbrella(x + 0.4, y + d + 0.2, CORAL, 1)}
      {umbrella(x + 1.5, y + d + 0.3, GOLD, 2)}
      {tier === 4 && umbrella(x + w + 0.3, y + d - 0.3, primary, 3)}
    </G>
  );
}

/** Parking surface and furniture. Cars are drawn by the caller from real attendance. */
export function ParkingArt({ x, y, w, d, tier, spaces }: { x: number; y: number; w: number; d: number; tier: Tier; spaces: number }) {
  const lines = Math.min(24, spaces);
  return (
    <G>
      <Polygon points={quad(x, y, w, d)} fill={tier <= 1 ? '#CDB98F' : '#4A5163'} />
      {tier <= 1 && Array.from({ length: 14 }).map((_, i) => { const a = project(x + ((i * 37) % 97) / 97 * w, y + ((i * 53) % 89) / 89 * d); return <Ellipse key={i} cx={a.x} cy={a.y} rx={0.9} ry={0.5} fill="#A99467" />; })}
      {tier >= 2 && Array.from({ length: lines }).map((_, i) => (
        <Polygon key={i} points={quad(x + 0.3 + (i % 8) * 0.9, y + 0.15 + Math.floor(i / 8) * 0.9, 0.8, 0.8)} fill="none" stroke={CHALK} strokeWidth={0.8} opacity={0.75} />
      ))}
      {tier >= 3 && <>
        <Polygon points={quad(x - 0.4, y - 0.4, w + 0.8, 0.4)} fill={HEDGE} />
        <Polygon points={quad(x - 0.4, y + d, w + 0.8, 0.4)} fill={HEDGE} />
        {[0.25, 0.75].map((f, i) => <Lamp key={i} x={x + f * w} y={y + d / 2} glow />)}
      </>}
    </G>
  );
}

/** Multi-storey deck drawn over the car park at the top stage. */
export function ParkingDeck({ x, y, w, d }: { x: number; y: number; w: number; d: number }) {
  return (
    <G>
      {[0.5, 0.95].map((f, i) => <Box key={i} x={x + f * w - 0.3} y={y + 0.2} w={0.3} d={d - 0.4} h={9} wall={CONCRETE} roof={CONCRETE} line={false} />)}
      <Box x={x + w * 0.45} y={y} w={w * 0.55} d={d} h={1.2} z={9} wall="#C9C2B1" roof="#5A6274" />
      {Array.from({ length: 4 }).map((_, i) => <Polygon key={i} points={quad(x + w * 0.5 + i * 1.05, y + 0.3, 0.8, d - 0.6, 10.2)} fill="none" stroke={CHALK} strokeWidth={0.6} opacity={0.7} />)}
      <Polygon points={[P(x + w * 0.3, y + d, 0), P(x + w * 0.45, y + d, 0), P(x + w * 0.45, y + d, 9), ].join(' ')} fill="#C9C2B1" />
    </G>
  );
}

// ---------------------------------------------------------------- training pitches

export const PITCH_TURF: Record<number, [string, string]> = { 1: ['#86A85A', '#86A85A'], 2: ['#3FA35B', '#4DB368'], 3: ['#2F9A4F', '#43B062'], 4: ['#2C9A50', '#46B867'] };

/** Pitch-stage dressing. Lives under players/labels. Stage comes from the real pitch level. */
export function PitchDressing({ x, y, tier, detail }: { x: number; y: number; tier: Tier; detail: boolean }) {
  const goal = (end: 'near' | 'far') => {
    const gy = end === 'near' ? y + 0.12 : y + 7.88;
    const backY = gy + (end === 'near' ? -0.42 : 0.42);
    const a = project(x + 2.35, gy), b = project(x + 3.65, gy);
    const c = project(x + 3.65, backY), d = project(x + 2.35, backY);
    const lift = 4.2;
    return <G key={`goal-${end}`}>
      {/* Net outline and mesh sit just behind a clear three-piece goal frame. */}
      <Polygon points={`${a.x},${a.y - 0.4} ${b.x},${b.y - 0.4} ${c.x},${c.y - 0.4} ${d.x},${d.y - 0.4}`}
        fill="#DDF4E9" fillOpacity={0.12} stroke={CHALK} strokeOpacity={0.75} strokeWidth={0.75} />
      <Line x1={a.x} y1={a.y - 0.4} x2={c.x} y2={c.y - 0.4} stroke={CHALK} strokeOpacity={0.55} strokeWidth={0.55} />
      <Line x1={b.x} y1={b.y - 0.4} x2={d.x} y2={d.y - 0.4} stroke={CHALK} strokeOpacity={0.55} strokeWidth={0.55} />
      <Line x1={a.x} y1={a.y - 2.1} x2={c.x} y2={c.y - 2.1} stroke={CHALK} strokeOpacity={0.45} strokeWidth={0.5} />
      <Line x1={b.x} y1={b.y - 2.1} x2={d.x} y2={d.y - 2.1} stroke={CHALK} strokeOpacity={0.45} strokeWidth={0.5} />
      <Line x1={a.x} y1={a.y} x2={a.x} y2={a.y - lift} stroke={CHALK} strokeWidth={1.35} />
      <Line x1={b.x} y1={b.y} x2={b.x} y2={b.y - lift} stroke={CHALK} strokeWidth={1.35} />
      <Line x1={a.x} y1={a.y - lift} x2={b.x} y2={b.y - lift} stroke={CHALK} strokeWidth={1.5} />
    </G>;
  };
  const cornerFlag = (u: number, v: number, k: number) => {
    const a = project(x + u, y + v);
    return <G key={`corner-flag-${k}`}>
      <Line x1={a.x} y1={a.y} x2={a.x} y2={a.y - 5.5} stroke={CHALK} strokeWidth={0.75} />
      <Polygon points={`${a.x},${a.y - 5.2} ${a.x + (u < 3 ? 2.8 : -2.8)},${a.y - 4.4} ${a.x},${a.y - 3.5}`} fill={k % 2 ? GOLD : CORAL} stroke={CHALK} strokeWidth={0.35} />
    </G>;
  };
  const kitStop = detail && <G>
    {/* A small training-side kit stop, outside the six-unit playable footprint. */}
    <Box x={x + 6.28} y={y + 3.25} w={0.95} d={0.28} h={2.1} wall={WOOD} roof="#D8C7A5" line={false} />
    <Line x1={project(x + 6.34, y + 3.48).x} y1={project(x + 6.34, y + 3.48).y - 2.5}
      x2={project(x + 7.16, y + 3.48).x} y2={project(x + 7.16, y + 3.48).y - 2.5} stroke={CHALK} strokeWidth={0.75} />
    {[0, 1, 2].map(i => {
      const p = project(x + 6.38 + i * 0.25, y + 2.8);
      return <Polygon key={`cone-${i}`} points={`${p.x},${p.y} ${p.x + 1.3},${p.y} ${p.x + 0.65},${p.y - 2.3}`} fill={i === 1 ? GOLD : CORAL} stroke={CHALK} strokeWidth={0.35} />;
    })}
    {[0, 1].map(i => {
      const p = project(x + 6.48 + i * 0.45, y + 3.82);
      return <Rect key={`bottle-${i}`} x={p.x - 0.55} y={p.y - 2.4} width={1.1} height={2.2} rx={0.35} fill={i ? '#4F7CFF' : '#2BB3A8'} stroke={CHALK} strokeWidth={0.3} />;
    })}
  </G>;
  if (tier <= 1) return (
    <G>
      {[[3, 0.9, 10, 5], [3, 7.1, 10, 5], [3, 4, 14, 6], [1.2, 2.5, 6, 3]].map(([u, v, rx, ry], i) => { const a = project(x + u, y + v); return <Ellipse key={i} cx={a.x} cy={a.y} rx={rx} ry={ry} fill="#B09461" opacity={0.75} />; })}
      {detail && <>{goal('near')}{goal('far')}
        <Polygon points={quad(x + 1.65, y + 0.3, 2.7, 1.25)} fill="none" stroke={CHALK} strokeWidth={1} />
        <Polygon points={quad(x + 1.65, y + 6.45, 2.7, 1.25)} fill="none" stroke={CHALK} strokeWidth={1} />
        {[[0.28, 0.28], [5.72, 0.28], [0.28, 7.72], [5.72, 7.72]].map(([u, v], i) => cornerFlag(u, v, i))}
      </>}
      {kitStop}
    </G>
  );
  return (
    <G>
      {detail && <>
        <Polygon points={quad(x + 1.65, y + 0.3, 2.7, 1.25)} fill="none" stroke={CHALK} strokeWidth={1} />
        <Polygon points={quad(x + 1.65, y + 6.45, 2.7, 1.25)} fill="none" stroke={CHALK} strokeWidth={1} />
        {goal('near')}{goal('far')}
      </>}
      {detail && [[0.28, 0.28], [5.72, 0.28], [0.28, 7.72], [5.72, 7.72]].map(([u, v], i) => cornerFlag(u, v, i))}
      {detail && [1.6, 5.2].map((v, i) => <Box key={`bn${i}`} x={x - 0.45} y={y + v} w={0.25} d={1} h={1.6} wall={WOOD} roof={WOOD_DARK} line={false} />)}
      {kitStop}
      {tier >= 3 && detail && <>
        {/* dugouts on the touchline */}
        {[2.6, 4.6].map((v, i) => <G key={i}><Box x={x + 6.1} y={y + v} w={0.5} d={1.1} h={4} wall={GLASS_DARK} roof={GLASS} /></G>)}
      </>}
    </G>
  );
}

/** Rendered after players so masts stand in front of the turf. */
export function PitchLights({ x, y }: { x: number; y: number }) {
  return <>{[[-0.4, -0.4], [6.4, -0.4], [-0.4, 8.4], [6.4, 8.4]].map(([u, v], i) => <Floodlight key={i} x={x + u} y={y + v} h={34} facing={u < 0 ? 1 : -1} />)}</>;
}

/** Fence around elite training pitches. */
export function PitchFence({ x, y }: { x: number; y: number }) {
  return <Polygon points={quad(x - 0.45, y - 0.45, 6.9, 8.9)} fill="none" stroke={STEEL} strokeOpacity={0.55} strokeWidth={1} strokeDasharray="1.5,1.5" />;
}

// ---------------------------------------------------------------- SoMe centre and small service blocks

/** SoMe centre: a media studio with a big facade screen, glass lobby and broadcast mast.
 *  Height still follows the real level; the beacon is drawn by the caller (motion). */
export function SocialArt({ x, y, w, d, h, primary, secondary, detail }: { x: number; y: number; w: number; d: number; h: number; primary: string; secondary: string; detail: boolean }) {
  const mast = project(x + w - 0.4, y + 0.4);
  return (
    <G>
      <Box x={x} y={y} w={w} d={d} h={h} wall="#2B3550" roof="#3B4766" />
      <Polygon points={front(y + d, x + 0.15, x + w - 0.15, 0.5, 6)} fill={GLASS} opacity={0.9} />
      <Polygon points={front(y + d, x + 0.2, x + w - 0.2, 8, h - 2)} fill={NAVY} />
      {[0, 1, 2].map(i => <Polygon key={i} points={front(y + d, x + 0.35 + i * (w - 0.7) / 3, x + 0.3 + (i + 1) * (w - 0.7) / 3, 9, h - 3)} fill={[primary, '#2BB3A8', secondary][i]} opacity={0.85} />)}
      <Polygon points={side(x + w, y + 0.2, y + d - 0.2, 2, h - 2)} fill="#2BB3A8" opacity={0.35} />
      <Line x1={mast.x} y1={mast.y - h} x2={mast.x} y2={mast.y - h - 16} stroke={STEEL} strokeWidth={1.1} />
      {[5, 10].map(z => <Line key={z} x1={mast.x - 2.5} y1={mast.y - h - z} x2={mast.x + 2.5} y2={mast.y - h - z} stroke={STEEL} strokeWidth={0.7} />)}
      {(() => { const p = project(x + 0.6, y + 0.6); return <Ellipse cx={p.x} cy={p.y - h - 2.5} rx={3} ry={1.8} fill={CHALK} stroke={STEEL} strokeWidth={0.6} />; })()}
      {detail && <><Bush x={x - 0.15} y={y + d + 0.35} r={2.4} /><Bush x={x + w + 0.3} y={y + d + 0.2} r={2.6} /></>}
    </G>
  );
}

/** Toilets and stewards' post: windows, door, roof vent, planting. Size from real level. */
export function ServiceBlock({ x, y, w, d, h, roof, kind, detail }: { x: number; y: number; w: number; d: number; h: number; roof: string; kind: 'toilets' | 'staff'; detail: boolean }) {
  return (
    <G>
      <Box x={x} y={y} w={w} d={d} h={h} wall={kind === 'staff' ? '#DCE6F5' : '#F6EBD3'} roof={roof} />
      <Polygon points={front(y + d, x, x + w, h - 2, h)} fill={roof} />
      {kind === 'toilets'
        ? [0.15, 0.6].map((f, i) => <Polygon key={i} points={front(y + d, x + w * f, x + w * f + 0.45, 0, Math.min(7, h - 3))} fill={i ? '#2BB3A8' : NAVY} />)
        : <Polygon points={front(y + d, x + 0.2, x + w - 0.2, h * 0.45, h - 3)} fill={GLASS} opacity={0.9} />}
      <Polygon points={side(x + w, y + d * 0.3, y + d * 0.7, h * 0.4, h - 3)} fill={GLASS_DARK} opacity={0.8} />
      <Box x={x + w * 0.4} y={y + d * 0.4} w={0.35} d={0.35} h={1.6} z={h} wall="#C9CFD9" roof="#AEB5C2" line={false} />
      {detail && <Bush x={x + w + 0.25} y={y + d + 0.2} r={2.2} />}
    </G>
  );
}
