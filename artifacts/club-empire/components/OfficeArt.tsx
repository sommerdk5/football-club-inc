/**
 * Original procedural isometric office buildings (see ART_LICENSE.md).
 * Each office has its own silhouette and street-level signals; nothing here
 * reads or writes game state beyond the props it is given.
 */
import React, { useContext } from 'react';
import { Ellipse, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { clampLabelX, clampLabelY, iconSize, plotLabelSize, plotSpan, TEXT_ASCENT, TEXT_DESCENT } from '@/components/mapLabels';
import { MapLabels } from '@/components/MapLabelContext';
import { project } from '@/game/grounds';
import type { OfficeKey } from '@/game/offices';
import { Box, Bush, P, PlantedPath, quad } from '@/components/GroundsArt';
import { Flag } from '@/components/GroundsMotion';
import { CrestMark } from '@/components/ClubBrand';
import { IsometricSprite, hasSprite, spriteRise, type SpriteKey } from '@/components/IsometricSprite';

const NAVY = '#14213D', CHALK = '#FFFBF0', GOLD = '#F4C430', CORAL = '#E4482F';
const GLASS = '#8FD3F0', GLASS_DARK = '#4C8FB8', STEEL = '#5B6478';

const front = (y: number, u0: number, u1: number, z0: number, z1: number) => [P(u0, y, z0), P(u1, y, z0), P(u1, y, z1), P(u0, y, z1)].join(' ');
const side = (x: number, v0: number, v1: number, z0: number, z1: number) => [P(x, v0, z0), P(x, v1, z0), P(x, v1, z1), P(x, v0, z1)].join(' ');

type Style = { wall: string; roof: string; h: number; band: string; sign: string };
const STYLE: Record<OfficeKey, Style> = {
  recruitment: { wall: '#F6EBD3', roof: '#FF8A3D', h: 16, band: '#FF8A3D', sign: 'RECRUITMENT' },
  hr: { wall: '#F3DCC8', roof: '#2BB3A8', h: 15, band: '#2BB3A8', sign: 'HR' },
  finance: { wall: '#DCE6F5', roof: '#24345E', h: 22, band: '#24345E', sign: 'FINANCE' },
  scouting: { wall: '#E9E1C8', roof: '#2E7F45', h: 14, band: '#2E7F45', sign: 'SCOUTING' },
  maintenance: { wall: '#C9CFD9', roof: STEEL, h: 12, band: GOLD, sign: 'MAINTENANCE' },
  marketing: { wall: '#FFF0D6', roof: GOLD, h: 14, band: CORAL, sign: 'MARKETING' },
  sponsorship: { wall: '#F6EBD3', roof: CORAL, h: 18, band: NAVY, sign: 'SPONSORS' },
  ticket: { wall: '#F6EBD3', roof: '#4F7CFF', h: 11, band: '#4F7CFF', sign: 'TICKETS' },
  commercial: { wall: '#FBE3D9', roof: '#B9875A', h: 13, band: CORAL, sign: 'COMMERCIAL' },
  logistics: { wall: '#D8CFB6', roof: '#7A4E2D', h: 12, band: '#FF8A3D', sign: 'LOGISTICS' },
  headquarters: { wall: '#EDE6D6', roof: '#E9E4D6', h: 40, band: NAVY, sign: 'HQ' },
};
const spriteKey = (k: OfficeKey): SpriteKey => (k === 'headquarters' ? 'headquarters' : `office-${k}` as SpriteKey);
const baseHeight = (key: OfficeKey) => STYLE[key].h + (key === 'headquarters' ? 14 : key === 'scouting' || key === 'marketing' ? 10 : 0);
/** Visual height used for hit areas: covers sprites that rise above the procedural massing. */
export const officeHeight = (key: OfficeKey, w = 3, d = 2.6) => Math.max(baseHeight(key), spriteRise(spriteKey(key), w, d));

function Shrub({ x, y, r = 3.2 }: { x: number; y: number; r?: number }) {
  return <Bush x={x} y={y} r={r} />;
}

function WindowGrid({ x, y, w, d, h, floors, glass, detail }: { x: number; y: number; w: number; d: number; h: number; floors: number; glass: string; detail: boolean }) {
  const out: React.ReactNode[] = [];
  const fh = (h - 3) / floors;
  const nf = Math.max(2, Math.round(w * 1.2)), ns = Math.max(1, Math.round(d * 1.2));
  for (let f = 0; f < floors; f++) {
    const z0 = 2.5 + f * fh + fh * 0.25, z1 = 2.5 + f * fh + fh * 0.8;
    if (f === 0 && !detail) continue;
    for (let i = 0; i < nf; i++) {
      const a = x + (i + 0.22) * w / nf, b = x + (i + 0.78) * w / nf;
      out.push(<Polygon key={`f${f}-${i}`} points={front(y + d, a, b, z0, z1)} fill={glass} stroke={CHALK} strokeWidth={0.4} />);
    }
    for (let i = 0; i < ns; i++) {
      const a = y + (i + 0.22) * d / ns, b = y + (i + 0.78) * d / ns;
      out.push(<Polygon key={`s${f}-${i}`} points={side(x + w, a, b, z0, z1)} fill={GLASS_DARK} opacity={0.85} />);
    }
  }
  return <>{out}</>;
}

/** Front-facing name plate on the facade. A real sign, not a floating level label. */
function Sign({ x, y, w, d, z, text, color }: { x: number; y: number; w: number; d: number; z: number; text: string; color: string }) {
  const c = project(x + w / 2, y + d);
  const fs = 4.2, tw = text.length * fs * 0.62 + 5;
  return <G>
    <Rect x={c.x - tw / 2} y={c.y - z - fs - 2} width={tw} height={fs + 3} rx={1.2} fill={color} stroke={CHALK} strokeWidth={0.5} />
    <SvgText x={c.x} y={c.y - z - 1.6} fontSize={fs} fontWeight="800" fill={CHALK} textAnchor="middle">{text}</SvgText>
  </G>;
}

export function OfficeBuilding({ k, x, y, w, d, primary, secondary, detail, clk, active = true, crest = 'shield', vectorOnly = false }: {
  k: OfficeKey; x: number; y: number; w: number; d: number; primary: string; secondary: string; detail: boolean;
  clk: React.ComponentProps<typeof Flag>['clk']; active?: boolean; crest?: string; vectorOnly?: boolean;
}) {
  const s = STYLE[k];
  const sk = spriteKey(k);
  if (!vectorOnly && hasSprite(sk)) {
    const rise = spriteRise(sk, w, d);
    const t = project(x + w - 0.4, y + 0.4), c = project(x + w / 2, y + d);
    return (
      <G>
        <Polygon points={quad(x - 0.3, y - 0.2, w + 0.9, d + 0.7)} fill={NAVY} opacity={0.13} />
        <PlantedPath x={x} y={y + d} w={w} detail={detail} />
        <IsometricSprite k={sk} x={x} y={y} w={w} d={d}>
          {/* Real SVG fallback until the PNG reports onLoad; its own sign is suppressed (detail off) since the overlay sign below is drawn. */}
          <OfficeBuilding k={k} x={x} y={y} w={w} d={d} primary={primary} secondary={secondary} detail={false} clk={clk} active={false} crest={crest} vectorOnly />
        </IsometricSprite>
        {k === 'headquarters' && <CrestMark cx={c.x} cy={c.y - rise * 0.62} r={6} crest={crest} primary={primary} secondary={secondary} />}
        {k === 'recruitment' && active && <G><Line x1={t.x} y1={t.y - rise * 0.55} x2={t.x} y2={t.y - rise * 0.55 - 12} stroke={NAVY} strokeWidth={1} />
          <Flag clk={clk} a={t.x} top={t.y - rise * 0.55 - 12} fill={primary} stroke={secondary} /></G>}
        {detail && <Sign x={x} y={y} w={w} d={d} z={Math.min(rise * 0.4, 18)} text={k === 'headquarters' ? 'CLUB HEADQUARTERS' : s.sign} color={s.band === GOLD ? NAVY : s.band} />}
      </G>
    );
  }
  const roof = k === 'commercial' ? primary : s.roof;
  if (k === 'headquarters') return <Headquarters x={x} y={y} w={w} d={d} primary={primary} secondary={secondary} detail={detail} clk={clk} />;
  const h = s.h, floors = Math.max(1, Math.round(h / 8));
  const door = project(x + w * 0.5, y + d);
  return (
    <G>
      <Polygon points={quad(x - 0.3, y - 0.2, w + 0.9, d + 0.7)} fill={NAVY} opacity={0.13} />
      <PlantedPath x={x} y={y + d} w={w} detail={detail} />
      <Box x={x} y={y} w={w} d={d} h={h} wall={s.wall} roof={roof} />
      <Polygon points={front(y + d, x, x + w, 0, 1.6)} fill={NAVY} opacity={0.18} />
      <WindowGrid x={x} y={y} w={w} d={d} h={h} floors={floors} glass={k === 'finance' ? GLASS : '#FFF0B8'} detail={detail} />
      <Polygon points={front(y + d, x + 0.15, x + w - 0.15, 0.4, 6.2)} fill="#FFD98A" opacity={0.55} />
      <Polygon points={front(y + d, x + w * 0.42, x + w * 0.58, 0, 6.5)} fill={NAVY} />
      <Polygon points={[P(x - 0.05, y + d, 7), P(x + w + 0.05, y + d, 7), P(x + w + 0.05, y + d + 0.5, 6.4), P(x - 0.05, y + d + 0.5, 6.4)].join(' ')} fill="#3F4A5E" />
      {detail && <Box x={x + w * 0.62} y={y + 0.4} w={0.7} d={0.6} h={1.8} z={h} wall="#C9CFD9" roof="#AEB5C2" line={false} />}
      <Polygon points={front(y + d, x, x + w, h - 2.2, h)} fill={s.band} />
      {/* Per-office character */}
      {k === 'finance' && <Polygon points={side(x + w, y + 0.2, y + d - 0.2, 3, h - 3)} fill={GLASS} opacity={0.55} />}
      {k === 'scouting' && <>
        {(() => { const m = project(x + w - 0.6, y + 0.6); return <G>
          <Line x1={m.x} y1={m.y - h} x2={m.x} y2={m.y - h - 9} stroke={STEEL} strokeWidth={1} />
          <Ellipse cx={m.x - 2} cy={m.y - h - 9} rx={4} ry={2.4} fill={CHALK} stroke={STEEL} strokeWidth={0.6} />
        </G>; })()}
        <Box x={x + 0.3} y={y + 0.3} w={1} d={1} h={3} z={h} wall="#C9CFD9" roof="#AEB5C2" line={false} />
      </>}
      {k === 'maintenance' && <>
        <Polygon points={front(y + d, x + 0.2, x + w * 0.38, 0, 7)} fill="#AEB5C2" />
        {[1.5, 3, 4.5].map(z => <Line key={z} x1={project(x + 0.2, y + d).x} y1={project(x + 0.2, y + d).y - z} x2={project(x + w * 0.38, y + d).x} y2={project(x + w * 0.38, y + d).y - z} stroke={STEEL} strokeWidth={0.5} />)}
        <Box x={x + w + 0.2} y={y + 0.4} w={0.8} d={1.2} h={4} wall="#3E8E4E" roof="#5FB06A" />
      </>}
      {k === 'marketing' && <>
        {[0.5, w - 0.5].map((u, i) => <Box key={i} x={x + u - 0.08} y={y + 1} w={0.16} d={0.16} h={5} z={h} wall={NAVY} roof={NAVY} line={false} />)}
        <Box x={x + 0.1} y={y + 0.9} w={w - 0.2} d={0.25} h={8} z={h + 4} wall={primary} roof={GOLD} />
        <Polygon points={front(y + 1.15, x + 0.4, x + w * 0.55, h + 6, h + 10)} fill={secondary} />
      </>}
      {k === 'sponsorship' && [0.6, 1.5, 2.4].map((u, i) => {
        const p = project(x + u, y + d + 0.6);
        return <G key={i}><Line x1={p.x} y1={p.y} x2={p.x} y2={p.y - 18} stroke={STEEL} strokeWidth={0.8} />
          <Rect x={p.x} y={p.y - 18} width={5} height={7} fill={[CORAL, GOLD, primary][i]} /></G>;
      })}
      {k === 'ticket' && [0, 1, 2].map(i => {
        const a = x + 0.2 + i * (w - 0.4) / 3;
        return <G key={i}>
          <Polygon points={front(y + d, a + 0.1, a + (w - 0.4) / 3 - 0.1, 3, 7)} fill={GLASS} stroke={CHALK} strokeWidth={0.5} />
          <Polygon points={[P(a, y + d, 8.5), P(a + (w - 0.4) / 3, y + d, 8.5), P(a + (w - 0.4) / 3, y + d + 0.5, 7), P(a, y + d + 0.5, 7)].join(' ')} fill={i % 2 ? CHALK : '#4F7CFF'} />
        </G>;
      })}
      {k === 'commercial' && Array.from({ length: 6 }).map((_, i) => (
        <Polygon key={i} points={[P(x + i * w / 6, y + d, h - 3), P(x + (i + 1) * w / 6, y + d, h - 3), P(x + (i + 1) * w / 6, y + d + 0.6, h - 6), P(x + i * w / 6, y + d + 0.6, h - 6)].join(' ')} fill={i % 2 ? CHALK : secondary} />
      ))}
      {k === 'logistics' && <>
        <Polygon points={front(y + d, x + w * 0.65, x + w - 0.2, 0, 7)} fill="#8E7A5A" />
        <Polygon points={quad(x + w * 0.62, y + d, w * 0.38, 0.6, 1.4)} fill="#B3A27F" />
        {[0, 1, 2].map(i => <Box key={i} x={x + w + 0.15} y={y + 0.4 + i * 0.6} w={0.5} d={0.5} h={3 + (i % 2) * 2.5} wall="#B9875A" roof="#D9AE7E" line={false} />)}
      </>}
      {k === 'hr' && <Polygon points={quad(x + 0.3, y + 0.3, w - 0.6, d - 0.6, h + 0.3)} fill="#7DBA6A" opacity={0.9} />}
      {k === 'recruitment' && active && (() => {
        const t = project(x + w - 0.4, y + 0.4);
        return <G><Line x1={t.x} y1={t.y - h} x2={t.x} y2={t.y - h - 12} stroke={NAVY} strokeWidth={1} />
          <Flag clk={clk} a={t.x} top={t.y - h - 12} fill={primary} stroke={secondary} /></G>;
      })()}
      {detail && <>
        <Sign x={x} y={y} w={w} d={d} z={h * 0.62} text={s.sign} color={s.band === GOLD ? NAVY : s.band} />
        <Shrub x={x - 0.2} y={y + d + 0.5} />
        <Shrub x={x + w + 0.3} y={y + d + 0.4} r={2.6} />
        <Ellipse cx={door.x} cy={door.y + 1.5} rx={3} ry={1.2} fill="#D2C29A" />
      </>}
    </G>
  );
}

function Headquarters({ x, y, w, d, primary, secondary, detail, clk }: { x: number; y: number; w: number; d: number; primary: string; secondary: string; detail: boolean; clk: React.ComponentProps<typeof Flag>['clk'] }) {
  const podium = 12, tower = 40;
  const tx = x + 0.8, ty = y + 0.6, tw = w - 2, td = d - 2.2;
  const crest = project(tx + tw / 2, ty + td);
  return (
    <G>
      <Polygon points={quad(x - 0.4, y - 0.3, w + 1.4, d + 1.1)} fill={NAVY} opacity={0.14} />
      <Polygon points={quad(x - 0.6, y + d, w + 1.2, 1.2)} fill="#E8DDBF" />
      <Box x={x} y={y} w={w} d={d} h={podium} wall="#EDE6D6" roof="#D3CCB9" />
      <Polygon points={front(y + d, x + 0.3, x + w - 0.3, 2, podium - 2.5)} fill={GLASS} opacity={0.9} />
      <Polygon points={side(x + w, y + 0.3, y + d - 0.3, 2, podium - 2.5)} fill={GLASS_DARK} opacity={0.8} />
      <Polygon points={front(y + d, x, x + w, podium - 2, podium)} fill={primary} />
      <Box x={tx} y={ty} w={tw} d={td} h={tower} z={podium} wall={GLASS_DARK} roof="#E9E4D6" />
      {Array.from({ length: 6 }).map((_, i) => {
        const z = podium + 4 + i * 6;
        return <G key={i}>
          <Polygon points={front(ty + td, tx + 0.15, tx + tw - 0.15, z, z + 3.6)} fill={GLASS} opacity={0.85} />
          <Polygon points={side(tx + tw, ty + 0.15, ty + td - 0.15, z, z + 3.6)} fill={GLASS} opacity={0.45} />
        </G>;
      })}
      <Polygon points={front(ty + td, tx, tx + tw, podium + tower - 3, podium + tower)} fill={NAVY} />
      <Polygon points={quad(x + w - 1.2, y + 0.2, 1, d - 0.4, podium + 0.2)} fill="#7DBA6A" />
      <Ellipse cx={crest.x} cy={crest.y - podium - tower + 8} rx={5.5} ry={5.5} fill={primary} stroke={GOLD} strokeWidth={1.3} />
      <Ellipse cx={crest.x} cy={crest.y - podium - tower + 8} rx={2.2} ry={2.2} fill={secondary} />
      {[0.4, 1.4, 2.4].map((u, i) => {
        const p = project(x + u, y + d + 0.9);
        return <G key={i}><Line x1={p.x} y1={p.y} x2={p.x} y2={p.y - 22} stroke={STEEL} strokeWidth={0.9} />
          {i === 1 ? <Flag clk={clk} a={p.x} top={p.y - 22} fill={primary} stroke={secondary} /> : <Rect x={p.x} y={p.y - 22} width={6} height={4} fill={i ? GOLD : secondary} />}</G>;
      })}
      {detail && <>
        <Sign x={x} y={y} w={w} d={d} z={podium + 1.5} text="CLUB HEADQUARTERS" color={NAVY} />
        <Shrub x={x + w + 0.3} y={y + d + 0.3} /><Shrub x={x + w - 0.6} y={y + d + 1} r={2.6} /><Shrub x={x - 0.3} y={y + d + 0.6} r={2.8} />
      </>}
    </G>
  );
}

/** Empty office lot: grey when locked (department closed / HQ prerequisites), warm when buildable. */
export function OfficeLot({ x, y, w, d, name, ready, detail }: { x: number; y: number; w: number; d: number; name: string; ready: boolean; detail: boolean }) {
  const c = project(x + w / 2, y + d / 2), s = project(x + 0.3, y + 0.3);
  // D3 (ui.typographyV2): the RC 5.2-unit name (~4-5 pt) is shown at >= 12 pt when it fits the lot,
  // else a locked lot shows a padlock (a buildable lot keeps its orange flag); kept inside the map.
  const L = useContext(MapLabels);
  const size = plotLabelSize(name, 5.2, L.scale, L.on, plotSpan(w, d));
  const lx = size === null ? c.x : clampLabelX(c.x, name.length * size * 0.62, L.view, L.scale, L.on);
  const ly = size === null ? c.y + 2 : clampLabelY(c.y + 2, size * TEXT_ASCENT, size * TEXT_DESCENT, L.view, L.scale, L.on);
  const k = iconSize(L.scale);
  return (
    <G>
      <Polygon points={quad(x, y, w, d)} fill={ready ? GOLD : '#CDD0C4'} opacity={ready ? 0.22 : 0.45} stroke={NAVY} strokeOpacity={0.4} strokeDasharray="3,3" strokeWidth={0.8} />
      <Line x1={s.x} y1={s.y} x2={s.x} y2={s.y - 12} stroke={ready ? '#FF8A3D' : STEEL} strokeWidth={1.2} />
      <Rect x={s.x} y={s.y - 12} width={7} height={4.5} fill={ready ? '#FF8A3D' : '#B3B7A8'} />
      {detail && size !== null && <SvgText x={lx} y={ly} fontSize={size} fontWeight="800" fill={NAVY} opacity={ready ? 0.7 : 0.45} textAnchor="middle">{name}</SvgText>}
      {detail && size === null && !ready && <G opacity={0.6}>
        <Path d={`M ${c.x - k * 0.28} ${c.y - k * 0.05} V ${c.y - k * 0.3} A ${k * 0.28} ${k * 0.28} 0 0 1 ${c.x + k * 0.28} ${c.y - k * 0.3} V ${c.y - k * 0.05}`} fill="none" stroke={NAVY} strokeWidth={k * 0.12} />
        <Rect x={c.x - k * 0.42} y={c.y - k * 0.08} width={k * 0.84} height={k * 0.62} rx={k * 0.1} fill={NAVY} />
      </G>}
    </G>
  );
}
