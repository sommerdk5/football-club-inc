import React from 'react';
import { useWindowDimensions } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Polygon, Text as SvgText } from 'react-native-svg';
import type { Game } from '@/game/engine';

const TW = 34; // tile width
const TH = 17; // tile height
export const DEPT_COLORS = ['#F4C430', '#FF8A3D', '#E4482F', '#4F7CFF', '#14213D'];

type FacKey = keyof Game['facilities'];

const PLOTS: { key: FacKey; x: number; y: number; w: number; d: number; color: string; label: string }[] = [
  { key: 'clubhouse', x: -3.4, y: -0.2, w: 2.4, d: 2.2, color: '#E4482F', label: 'Clubhouse' },
  { key: 'lockers', x: -3.4, y: 2.6, w: 2.4, d: 1.6, color: '#4F7CFF', label: 'Lockers' },
  { key: 'equipment', x: -3.4, y: 4.8, w: 2.4, d: 1.6, color: '#8C5CF0', label: 'Kit' },
  { key: 'coaches', x: 0.2, y: -2.6, w: 1.8, d: 1.6, color: '#F4C430', label: 'Coaches' },
  { key: 'balls', x: 2.6, y: -2.6, w: 1.6, d: 1.6, color: '#FFFBF0', label: 'Balls' },
  { key: 'scouts', x: 4.8, y: -2.6, w: 1.6, d: 1.6, color: '#2BB3A8', label: 'Scouts' },
  { key: 'recruitment', x: 7.4, y: 0.4, w: 1.8, d: 2.0, color: '#FF8A3D', label: 'Recruits' },
];

export function Grounds({ game, onPitch, onBuilding }: { game: Game; onPitch: () => void; onBuilding: (k: FacKey) => void }) {
  const { width } = useWindowDimensions();
  const W = Math.min(width - 32, 520);
  const ox = 175, oy = 70;
  const iso = (x: number, y: number) => [(x - y) * (TW / 2) + ox, (x + y) * (TH / 2) + oy] as const;
  const pts = (arr: (readonly [number, number])[]) => arr.map((p) => `${p[0]},${p[1]}`).join(' ');
  const quad = (x: number, y: number, w: number, d: number, z = 0) =>
    [iso(x, y), iso(x + w, y), iso(x + w, y + d), iso(x, y + d)].map(([a, b]) => [a, b - z] as const);

  const box = (x: number, y: number, w: number, d: number, h: number, color: string) => {
    const top = quad(x, y, w, d, h);
    const base = quad(x, y, w, d, 0);
    const left = [base[3], base[2], top[2], top[3]];
    const right = [base[1], base[2], top[2], top[1]];
    return (
      <>
        <Polygon points={pts(left)} fill={color} opacity={0.78} />
        <Polygon points={pts(right)} fill={color} opacity={0.6} />
        <Polygon points={pts(top)} fill={color} stroke="#14213D" strokeOpacity={0.25} strokeWidth={1} />
        <Polygon points={pts(left)} fill="#14213D" opacity={0.12} />
        <Polygon points={pts(right)} fill="#14213D" opacity={0.28} />
      </>
    );
  };

  const pitchLevel = game.facilities.pitch;
  const PW = 6, PD = 8;
  const t = game.activeSeconds;
  const players = game.players.slice(0, 60);

  return (
    <Svg width={W} height={W * (300 / 350)} viewBox="0 0 350 300">
      {/* ground slab */}
      <Polygon points={pts(quad(-4, -3.2, 14, 13.6))} fill="#CFE3B4" />
      <Polygon points={pts([iso(-4, 10.4), iso(10, 10.4), [iso(10, 10.4)[0], iso(10, 10.4)[1] + 10], [iso(-4, 10.4)[0], iso(-4, 10.4)[1] + 10]])} fill="#8FB070" />
      <Polygon points={pts([iso(10, -3.2), iso(10, 10.4), [iso(10, 10.4)[0], iso(10, 10.4)[1] + 10], [iso(10, -3.2)[0], iso(10, -3.2)[1] + 10]])} fill="#6E9156" />
      {/* pitch */}
      <G onPress={onPitch}>
        {Array.from({ length: PD }).map((_, i) => (
          <Polygon key={i} points={pts(quad(0, i, PW, 1))} fill={i % 2 ? '#3FA35B' : '#4DB368'} />
        ))}
        <Polygon points={pts(quad(0.3, 0.3, PW - 0.6, PD - 0.6))} fill="none" stroke="#FFFBF0" strokeWidth={1.4} />
        <Line x1={iso(0.3, PD / 2)[0]} y1={iso(0.3, PD / 2)[1]} x2={iso(PW - 0.3, PD / 2)[0]} y2={iso(PW - 0.3, PD / 2)[1]} stroke="#FFFBF0" strokeWidth={1.4} />
        <Ellipse cx={iso(PW / 2, PD / 2)[0]} cy={iso(PW / 2, PD / 2)[1]} rx={22} ry={11} fill="none" stroke="#FFFBF0" strokeWidth={1.4} />
        <Polygon points={pts(quad(1.8, 0.3, 2.4, 1.2))} fill="none" stroke="#FFFBF0" strokeWidth={1.2} />
        <Polygon points={pts(quad(1.8, PD - 1.5, 2.4, 1.2))} fill="none" stroke="#FFFBF0" strokeWidth={1.2} />
        {/* floodlights grow with pitch level */}
        {pitchLevel > 0 && [[-0.2, -0.2], [PW + 0.2, -0.2], [-0.2, PD + 0.2], [PW + 0.2, PD + 0.2]].slice(0, Math.min(4, pitchLevel + 1)).map(([x, y], i) => {
          const [a, b] = iso(x, y);
          const h = 26 + Math.min(pitchLevel, 10) * 2;
          return (
            <G key={i}>
              <Line x1={a} y1={b} x2={a} y2={b - h} stroke="#14213D" strokeWidth={2} />
              <Polygon points={`${a - 5},${b - h - 4} ${a + 5},${b - h - 4} ${a + 5},${b - h + 2} ${a - 5},${b - h + 2}`} fill="#F4C430" />
            </G>
          );
        })}
        {players.map((p, i) => {
          const gx = 0.6 + ((i * 37) % 50) / 50 * (PW - 1.2) + Math.sin(t * 0.6 + p.id) * 0.25;
          const gy = 0.6 + ((i * 53) % 70) / 70 * (PD - 1.2) + Math.cos(t * 0.5 + p.id * 1.7) * 0.25;
          const [a, b] = iso(gx, gy);
          const r = 2.6 + Math.min(p.level, 40) * 0.06 + p.department * 0.35;
          return (
            <G key={p.id}>
              <Ellipse cx={a} cy={b + 1} rx={r} ry={r / 2} fill="#14213D" opacity={0.25} />
              <Circle cx={a} cy={b - r} r={r} fill={DEPT_COLORS[p.department] ?? '#fff'} stroke="#14213D" strokeWidth={0.8} />
            </G>
          );
        })}
      </G>
      {/* facilities */}
      {PLOTS.map((pl) => {
        const n = game.facilities[pl.key] ?? 0;
        const [lx, ly] = iso(pl.x + pl.w / 2, pl.y + pl.d / 2);
        return (
          <G key={pl.key} onPress={() => onBuilding(pl.key)}>
            {n === 0 ? (
              <Polygon points={pts(quad(pl.x, pl.y, pl.w, pl.d))} fill="#FFFBF0" opacity={0.5} stroke="#14213D" strokeOpacity={0.4} strokeDasharray="3,3" />
            ) : box(pl.x, pl.y, pl.w, pl.d, 8 + Math.min(n, 12) * 3, pl.color)}
            <SvgText x={lx} y={ly - (n ? 14 + Math.min(n, 12) * 3 : 2)} fontSize={8} fontWeight="700" fill="#14213D" textAnchor="middle">
              {n ? `${pl.label} ${n}` : `+ ${pl.label}`}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}
