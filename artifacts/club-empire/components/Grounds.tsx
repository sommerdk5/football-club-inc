import React, { useEffect, useRef } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import { STANDS, type Game } from '@/game/engine';
import { money } from '@/context/GameContext';

const TW = 34; // tile width
const TH = 17; // tile height
export const DEPT_COLORS = ['#F4C430', '#FF8A3D', '#E4482F', '#4F7CFF', '#14213D'];

type FacKey = keyof Game['facilities'];

const PLOTS: { key: FacKey; x: number; y: number; w: number; d: number; color: string; label: string }[] = [
  { key: 'clubhouse', x: -3.6, y: -0.2, w: 2.2, d: 2.2, color: '#E4482F', label: 'Clubhouse' },
  { key: 'lockers', x: -3.6, y: 2.6, w: 2.2, d: 1.6, color: '#4F7CFF', label: 'Lockers' },
  { key: 'equipment', x: -3.6, y: 4.8, w: 2.2, d: 1.6, color: '#8C5CF0', label: 'Kit' },
  { key: 'coaches', x: 0.2, y: -3.0, w: 1.8, d: 1.5, color: '#F4C430', label: 'Coaches' },
  { key: 'balls', x: 2.6, y: -3.0, w: 1.6, d: 1.5, color: '#FFFBF0', label: 'Balls' },
  { key: 'scouts', x: 4.8, y: -3.0, w: 1.6, d: 1.5, color: '#2BB3A8', label: 'Scouts' },
  { key: 'recruitment', x: 7.7, y: -0.4, w: 1.8, d: 2.0, color: '#FF8A3D', label: 'Recruits' },
];
const KIOSKS: { key: 'toilets' | 'food' | 'shop'; x: number; y: number; color: string; label: string }[] = [
  { key: 'toilets', x: 7.8, y: 2.4, color: '#2BB3A8', label: 'WC' },
  { key: 'food', x: 7.8, y: 4.2, color: '#FF8A3D', label: 'Food' },
  { key: 'shop', x: 7.8, y: 6.0, color: '#E4482F', label: 'Shop' },
];
const CROWD = ['#E4482F', '#F4C430', '#FFFBF0', '#4F7CFF', '#14213D'];
const PW = 6, PD = 8;
// Stand footprints hug the pitch. Back stands draw before the pitch, front after.
const STAND_GEO = { north: [0, -1.0, PW, 0.8], west: [-1.0, 0, 0.8, PD], east: [PW + 0.2, 0, 0.8, PD], south: [0, PD + 0.2, PW, 0.8] } as const;

function FloatMoney({ id, amount }: { id: number; amount: number }) {
  const p = useSharedValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    p.value = 0;
    p.value = withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) });
  }, [id, p]);
  const st = useAnimatedStyle(() => ({ opacity: p.value < 0.1 ? p.value * 10 : 1 - p.value, transform: [{ translateY: -50 * p.value }, { scale: 0.8 + 0.4 * Math.min(1, p.value * 4) }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: '38%', alignSelf: 'center', backgroundColor: '#14213D', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 }, st]}>
      <Text style={{ color: amount >= 0 ? '#9BE5AE' : '#FFA594', fontFamily: 'Inter_700Bold', fontSize: 18 }}>{amount >= 0 ? '+' : ''}{money(amount)}</Text>
    </Animated.View>
  );
}

export function Grounds({ game, onPitch, onBuilding, onStadium }: { game: Game; onPitch: () => void; onBuilding: (k: FacKey) => void; onStadium?: () => void }) {
  const { width } = useWindowDimensions();
  const W = Math.min(width - 32, 520);
  const ox = 182, oy = 84;
  const iso = (x: number, y: number) => [(x - y) * (TW / 2) + ox, (x + y) * (TH / 2) + oy] as const;
  const pts = (arr: (readonly [number, number])[]) => arr.map((p) => `${p[0]},${p[1]}`).join(' ');
  const quad = (x: number, y: number, w: number, d: number, z = 0) =>
    [iso(x, y), iso(x + w, y), iso(x + w, y + d), iso(x, y + d)].map(([a, b]) => [a, b - z] as const);

  const box = (x: number, y: number, w: number, d: number, h: number, color: string, top?: string, zb = 0) => {
    const tp = quad(x, y, w, d, zb + h);
    const base = quad(x, y, w, d, zb);
    const left = [base[3], base[2], tp[2], tp[3]];
    const right = [base[1], base[2], tp[2], tp[1]];
    return (
      <>
        <Polygon points={pts(left)} fill={color} />
        <Polygon points={pts(right)} fill={color} />
        <Polygon points={pts(left)} fill="#14213D" opacity={0.14} />
        <Polygon points={pts(right)} fill="#14213D" opacity={0.3} />
        <Polygon points={pts(tp)} fill={top ?? color} stroke="#14213D" strokeOpacity={0.25} strokeWidth={1} />
      </>
    );
  };

  const st = game.stadium;
  const pitchLevel = game.facilities.pitch;
  const t = game.activeSeconds;
  const players = game.players.slice(0, 50);
  const last = game.league.reports[game.league.reports.length - 1];
  const fillFrac = last ? Math.min(1, last.attendance / Math.max(1, last.capacity)) : 0.25;

  const stand = (k: typeof STANDS[number]) => {
    const [x, y, w, d] = STAND_GEO[k];
    const lv = st[k];
    const h = lv === 0 ? 2 : 4 + Math.min(lv, 12) * 2.2;
    const long = Math.max(w, d);
    const slots = Math.min(32, 8 + lv * 6);
    const n = Math.round(slots * fillFrac);
    const cols = Math.ceil(slots / 2);
    const dots = [];
    for (let i = 0; i < n; i++) {
      const u = ((i % cols) + 0.5) / cols * long;
      const v = (Math.floor(i / cols) + 0.5) / 2 * 0.8;
      const [px, py] = w > d ? iso(x + u, y + v) : iso(x + v, y + u);
      const bob = Math.sin(t * 3 + i * 1.3) > 0.7 ? 1.2 : 0;
      dots.push(<Circle key={i} cx={px} cy={py - h - 1.6 - bob} r={1.5} fill={i % 3 === 0 ? game.club.primary : CROWD[(i * 7) % CROWD.length]} />);
    }
    return (
      <G key={k} onPress={onStadium}>
        {lv === 0 ? <Polygon points={pts(quad(x, y, w, d, 2))} fill="#A9CF8A" stroke="#6E9156" strokeWidth={0.8} />
          : box(x, y, w, d, h, '#D8CFB6', game.club.primary)}
        {lv > 0 && <Polygon points={pts(quad(x + (w > d ? 0 : 0.3), y + (w > d ? 0.3 : 0), w > d ? w : 0.15, w > d ? 0.15 : d, h))} fill={game.club.secondary} opacity={0.6} />}
        {dots}
        {k === 'north' && st.vip > 0 && (
          <G>{box(2.0, -1.1, 2.0, 0.6, 6 + Math.min(st.vip, 6), '#14213D', '#F4C430', h)}</G>
        )}
      </G>
    );
  };

  const cars = Math.min(14, st.parking * 2 + 1);
  const stewards = Math.min(12, st.staff * 2);
  const carColors = ['#E4482F', '#4F7CFF', '#F4C430', '#FFFBF0', '#2BB3A8'];

  return (
    <View>
      <Svg width={W} height={W * (330 / 360)} viewBox="0 0 360 330">
        {/* ground slab */}
        <Polygon points={pts(quad(-4, -3.4, 14, 14.2))} fill="#CFE3B4" />
        <Polygon points={pts([iso(-4, 10.8), iso(10, 10.8), [iso(10, 10.8)[0], iso(10, 10.8)[1] + 10], [iso(-4, 10.8)[0], iso(-4, 10.8)[1] + 10]])} fill="#8FB070" />
        <Polygon points={pts([iso(10, -3.4), iso(10, 10.8), [iso(10, 10.8)[0], iso(10, 10.8)[1] + 10], [iso(10, -3.4)[0], iso(10, -3.4)[1] + 10]])} fill="#6E9156" />
        {/* paths */}
        <Polygon points={pts(quad(-1.3, -1.3, PW + 2.6, PD + 2.6))} fill="#E8DDBF" />

        {/* parking lot */}
        <G onPress={onStadium}>
          <Polygon points={pts(quad(0, 9.4, PW, 1.2))} fill={st.parking ? '#5B6272' : '#B9C9A0'} />
          {st.parking > 0 && Array.from({ length: 7 }).map((_, i) => {
            const [a, b] = iso(0.4 + i * 0.85, 9.4); const [a2, b2] = iso(0.4 + i * 0.85, 10.6);
            return <Line key={i} x1={a} y1={b} x2={a2} y2={b2} stroke="#FFFBF0" strokeWidth={0.6} opacity={0.6} />;
          })}
          {Array.from({ length: cars }).map((_, i) => (
            <G key={i}>{box(0.1 + (i % 7) * 0.85, 9.5 + Math.floor(i / 7) * 0.55, 0.5, 0.4, 3, carColors[i % carColors.length])}</G>
          ))}
        </G>

        {/* facilities behind */}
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

        {stand('north')}
        {stand('west')}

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
          {players.map((p, i) => {
            const gx = 0.6 + ((i * 37) % 50) / 50 * (PW - 1.2) + Math.sin(t * 0.6 + p.id) * 0.25;
            const gy = 0.6 + ((i * 53) % 70) / 70 * (PD - 1.2) + Math.cos(t * 0.5 + p.id * 1.7) * 0.25;
            const [a, b] = iso(gx, gy);
            const r = 2.6 + Math.min(p.level, 40) * 0.06 + p.department * 0.35;
            return (
              <G key={p.id}>
                <Ellipse cx={a} cy={b + 1} rx={r} ry={r / 2} fill="#14213D" opacity={0.25} />
                <Circle cx={a} cy={b - r} r={r} fill={DEPT_COLORS[p.department] ?? '#FFFBF0'} stroke="#14213D" strokeWidth={0.8} />
              </G>
            );
          })}
          {/* stewards walk the touchline */}
          {Array.from({ length: stewards }).map((_, i) => {
            const side = i % 2;
            const u = ((i * 0.37 + t * 0.02) % 1) * PD;
            const [a, b] = side ? iso(PW + 0.05, u) : iso(u * PW / PD, PD + 0.05);
            return <Rect key={`s${i}`} x={a - 1.3} y={b - 4} width={2.6} height={4} rx={1} fill="#FF8A3D" />;
          })}
        </G>

        {stand('east')}
        {stand('south')}

        {/* floodlights grow with pitch level */}
        {pitchLevel > 0 && [[-1.2, -1.2], [PW + 1.2, -1.2], [-1.2, PD + 1.2], [PW + 1.2, PD + 1.2]].slice(0, Math.min(4, pitchLevel + 1)).map(([x, y], i) => {
          const [a, b] = iso(x, y);
          const h = 34 + Math.min(pitchLevel, 10) * 2;
          return (
            <G key={i}>
              <Line x1={a} y1={b} x2={a} y2={b - h} stroke="#14213D" strokeWidth={2} />
              <Polygon points={`${a - 5},${b - h - 4} ${a + 5},${b - h - 4} ${a + 5},${b - h + 2} ${a - 5},${b - h + 2}`} fill="#F4C430" />
            </G>
          );
        })}

        {/* kiosks */}
        {KIOSKS.map((k) => {
          const n = st[k.key];
          const [lx, ly] = iso(k.x + 0.6, k.y + 0.6);
          return (
            <G key={k.key} onPress={onStadium}>
              {n === 0 ? <Polygon points={pts(quad(k.x, k.y, 1.2, 1.2))} fill="#FFFBF0" opacity={0.5} stroke="#14213D" strokeOpacity={0.4} strokeDasharray="3,3" />
                : box(k.x, k.y, 1.2, 1.2, 6 + Math.min(n, 8) * 2, k.color, '#FFFBF0')}
              <SvgText x={lx} y={ly - (n ? 10 + Math.min(n, 8) * 2 : 1)} fontSize={7} fontWeight="700" fill="#14213D" textAnchor="middle">{n ? `${k.label} ${n}` : `+ ${k.label}`}</SvgText>
            </G>
          );
        })}
      </Svg>
      {last && <FloatMoney id={last.id} amount={last.net} />}
    </View>
  );
}
