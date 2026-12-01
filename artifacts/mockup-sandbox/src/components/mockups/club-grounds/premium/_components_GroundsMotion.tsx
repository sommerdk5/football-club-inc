// @ts-nocheck
// Extracted from native source; static browser-only environment adapter.
import React, { useCallback, useEffect, useState } from 'react';
import { AppState } from '../_native';
import { useFocusEffect } from '../_native';
import { Circle, Ellipse, Polygon, Rect } from '../_svg';
import Animated, { Easing, useAnimatedProps, useFrameCallback, useReducedMotion, useSharedValue, withTiming, type SharedValue } from '../_native';

/**
 * One shared UI-thread clock for every moving object in the grounds.
 * Runs only while the screen is focused, the app is in the foreground and
 * reduced motion is off. No React state changes per frame.
 */
export function useGroundClock() {
  const clk = useSharedValue(0);
  const reduced = useReducedMotion();
  const [focused, setFocused] = useState(true);
  const [fg, setFg] = useState(AppState.currentState === 'active');
  useFocusEffect(useCallback(() => { setFocused(true); return () => setFocused(false); }, []));
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setFg(s === 'active'));
    return () => sub.remove();
  }, []);
  const frame = useFrameCallback((f) => {
    const dt = Math.min(0.1, (f.timeSincePreviousFrame ?? 16) / 1000);
    clk.value = (clk.value + dt) % 100000;
  }, false);
  const active = focused && fg && !reduced;
  useEffect(() => { frame.setActive(active); }, [active, frame]);
  return clk;
}

type Clk = SharedValue<number>;
const AC = Animated.createAnimatedComponent(Circle);
const AE = Animated.createAnimatedComponent(Ellipse);
const AR = Animated.createAnimatedComponent(Rect);
const AP = Animated.createAnimatedComponent(Polygon);

/** Local field coords are projected relative to an origin (ox, oy) = project(plot.x, plot.y). */
const HW = 17, HH = 8.5;
function isoX(x: number, y: number, o: number) { 'worklet'; return (x - y) * HW + o; }
function isoY(x: number, y: number, o: number) { 'worklet'; return (x + y) * HH + o; }

export const PW = 6, PD = 8;
function playerPos(t: number, i: number, id: number) {
  'worklet';
  const identity = Math.abs(id);
  return [
    0.6 + ((i * 37 + identity * 11) % 50) / 50 * (PW - 1.2) + Math.sin(t * 0.6 + id) * 0.3,
    0.6 + ((i * 53 + identity * 7) % 70) / 70 * (PD - 1.2) + Math.cos(t * 0.5 + id * 1.7) * 0.3,
  ];
}

type O = { ox: number; oy: number };

export function Mover({ clk, i, id, r, color, ox, oy, stroke = '#14213D' }: { clk: Clk; i: number; id: number; r: number; color: string; stroke?: string } & O) {
  const sh = useAnimatedProps(() => { const [x, y] = playerPos(clk.value, i, id); return { cx: isoX(x, y, ox), cy: isoY(x, y, oy) + 1 }; });
  const bd = useAnimatedProps(() => {
    const [x, y] = playerPos(clk.value, i, id);
    const bob = Math.abs(Math.sin(clk.value * 4 + id)) * 0.8;
    return { cx: isoX(x, y, ox), cy: isoY(x, y, oy) - r - bob };
  });
  return (
    <>
      <AE animatedProps={sh} rx={r} ry={r / 2} fill="#14213D" opacity={0.25} />
      <AC animatedProps={bd} r={r} fill={color} stroke={stroke} strokeWidth={0.8} />
    </>
  );
}

export function Ball({ clk, ids, ox, oy }: { clk: Clk; ids: number[] } & O) {
  const n = ids.length;
  const calc = (t: number) => {
    'worklet';
    const k = Math.floor(t / 2.5);
    const a = k % n, b = (k * 7 + 3) % n === a ? (a + 1) % n : (k * 7 + 3) % n;
    const p1 = playerPos(t, a, ids[a]), p2 = playerPos(t, b, ids[b]);
    const f = (t % 2.5) / 2.5;
    const e = f * f * (3 - 2 * f);
    const x = p1[0] + (p2[0] - p1[0]) * e, y = p1[1] + (p2[1] - p1[1]) * e;
    return [isoX(x, y, ox), isoY(x, y, oy), Math.sin(f * Math.PI) * 6];
  };
  const sh = useAnimatedProps(() => { const [x, y] = calc(clk.value); return { cx: x, cy: y + 1 }; });
  const bl = useAnimatedProps(() => { const [x, y, h] = calc(clk.value); return { cx: x, cy: y - 2 - h }; });
  return (
    <>
      <AE animatedProps={sh} rx={2} ry={1} fill="#14213D" opacity={0.25} />
      <AC animatedProps={bl} r={1.9} fill="#FFFBF0" stroke="#14213D" strokeWidth={0.6} />
    </>
  );
}

/** Steward walking the touchline of a 6x8 field at origin. */
export function Steward({ clk, i, ox, oy }: { clk: Clk; i: number } & O) {
  const ap = useAnimatedProps(() => {
    const side = i % 2;
    const u = ((i * 0.37 + clk.value * 0.02) % 1) * PD;
    const x = side ? PW + 0.05 : u * PW / PD, y = side ? u : PD + 0.05;
    return { x: isoX(x, y, ox) - 1.3, y: isoY(x, y, oy) - 4 };
  });
  return <AR animatedProps={ap} width={2.6} height={4} rx={1} fill="#FF8A3D" />;
}

/** Supporter walking a projected segment a -> b, looping. */
export function Walker({ clk, i, color, ax, ay, bx, by }: { clk: Clk; i: number; color: string; ax: number; ay: number; bx: number; by: number }) {
  const pos = (t: number) => {
    'worklet';
    const f = (t * 0.06 + i * 0.137) % 1;
    const jitter = ((i * 7) % 5 - 2) * 1.4;
    return [ax + (bx - ax) * f + jitter, ay + (by - ay) * f - Math.abs(Math.sin(t * 6 + i)) * 0.8, f];
  };
  const body = useAnimatedProps(() => { const [a, b, f] = pos(clk.value); return { x: a - 1.2, y: b - 5, opacity: Math.min(1, Math.min(f, 1 - f) * 8) }; });
  const head = useAnimatedProps(() => { const [a, b, f] = pos(clk.value); return { cx: a, cy: b - 6.2, opacity: Math.min(1, Math.min(f, 1 - f) * 8) }; });
  return (
    <>
      <AR animatedProps={body} width={2.4} height={3.6} rx={1} fill={color} />
      <AC animatedProps={head} r={1.2} fill="#F2C9A0" />
    </>
  );
}

/** Car driving a world-plane segment (x0,y)->(x1,y) then fading into the car park. */
export function Arriver({ clk, i, n, color, x0, x1, y }: { clk: Clk; i: number; n: number; color: string; x0: number; x1: number; y: number }) {
  const geom = (t: number, z: number) => {
    'worklet';
    const u = x0 + ((t * 0.07 + i / n) % 1) * (x1 - x0);
    const w = 0.9, d = 0.5;
    const P = [[u, y], [u + w, y], [u + w, y + d], [u, y + d]];
    return P.map((p) => `${isoX(p[0], p[1], 0)},${isoY(p[0], p[1], 0) - z}`).join(' ');
  };
  const side = useAnimatedProps(() => {
    const top = geom(clk.value, 4).split(' '), base = geom(clk.value, 0).split(' ');
    return { points: `${base[3]} ${base[2]} ${base[1]} ${top[1]} ${top[2]} ${top[3]}` };
  });
  const top = useAnimatedProps(() => ({ points: geom(clk.value, 4) }));
  return (
    <>
      <AP animatedProps={side} fill={color} />
      <AP animatedProps={side} fill="#14213D" opacity={0.25} />
      <AP animatedProps={top} fill="#FFFBF0" stroke="#14213D" strokeOpacity={0.25} strokeWidth={1} />
    </>
  );
}

export function TreeTop({ clk, i, a, b }: { clk: Clk; i: number; a: number; b: number }) {
  const big = useAnimatedProps(() => ({ cx: a + Math.sin(clk.value * 0.8 + i) * 0.6 }));
  const hi = useAnimatedProps(() => ({ cx: a - 2 + Math.sin(clk.value * 0.8 + i) * 0.8 }));
  return (
    <>
      <AC animatedProps={big} cy={b - 12} r={6.5} fill={i % 2 ? '#2E7F45' : '#3FA35B'} />
      <AC animatedProps={hi} cy={b - 14} r={2.6} fill="#7CC98E" opacity={0.7} />
    </>
  );
}

export function Glow({ clk, i, a, b }: { clk: Clk; i: number; a: number; b: number }) {
  const ap = useAnimatedProps(() => ({ opacity: 0.6 + 0.4 * Math.abs(Math.sin(clk.value * 0.7 + i)) }));
  return <AE animatedProps={ap} cx={a} cy={b} rx={16} ry={12} fill="url(#glow)" />;
}

/** Small on-air beacon. Opacity only, on the shared bounded clock. */
export function Beacon({ clk, a, b, color = '#E4482F' }: { clk: Clk; a: number; b: number; color?: string }) {
  const ap = useAnimatedProps(() => ({ opacity: 0.35 + 0.65 * Math.max(0, Math.sin(clk.value * 1.6)) }));
  return <AC animatedProps={ap} cx={a} cy={b} r={1.6} fill={color} />;
}

export function Flag({ clk, a, top, fill, stroke }: { clk: Clk; a: number; top: number; fill: string; stroke: string }) {
  const ap = useAnimatedProps(() => {
    const w = Math.sin(clk.value * 2) * 2;
    return { points: `${a},${top} ${a + 7},${top + 1.5 - w * 0.5} ${a + 14},${top + 3 + w} ${a + 7},${top + 6.5 - w * 0.5} ${a},${top + 8}` };
  });
  return <AP animatedProps={ap} fill={fill} stroke={stroke} strokeWidth={0.8} />;
}

export function Fan({ clk, i, cx, cy, fill }: { clk: Clk; i: number; cx: number; cy: number; fill: string }) {
  const ap = useAnimatedProps(() => ({ cy: cy - Math.max(0, Math.sin(clk.value * 3 + i * 1.3) - 0.6) * 3 }));
  return <AC animatedProps={ap} cx={cx} r={1.5} fill={fill} />;
}

/**
 * One-shot construction feedback after a real upgrade: dust ring, rising sparkles
 * and a short scaffold flash. Plays once per mount (the caller keys it by level).
 */
export function BuildPulse({ x, y, h, big }: { x: number; y: number; h: number; big?: boolean }) {
  const t = useSharedValue(0);
  const reduced = useReducedMotion();
  useEffect(() => { if (!reduced) t.value = withTiming(1, { duration: big ? 2200 : 1500, easing: Easing.out(Easing.cubic) }); }, [t, reduced, big]);
  const R = big ? 34 : 22;
  const ring = useAnimatedProps(() => ({ rx: 4 + t.value * R, ry: 2 + t.value * R * 0.5, opacity: t.value >= 1 ? 0 : 0.55 * (1 - t.value) }));
  const scaffold = useAnimatedProps(() => ({ opacity: t.value >= 1 ? 0 : Math.max(0, 0.7 - t.value * 1.4) }));
  if (reduced) return null;
  return (
    <>
      <AE animatedProps={ring} cx={x} cy={y} fill="none" stroke="#F4C430" strokeWidth={2} />
      <AR animatedProps={scaffold} x={x - 9} y={y - h - 4} width={18} height={h + 4} fill="none" stroke="#FF8A3D" strokeWidth={1} strokeDasharray="2,2" />
      {[0, 1, 2, 3, 4, 5].map(i => <Spark key={i} t={t} i={i} x={x} y={y} h={h} spread={big ? 22 : 14} />)}
    </>
  );
}

function Spark({ t, i, x, y, h, spread }: { t: SharedValue<number>; i: number; x: number; y: number; h: number; spread: number }) {
  const ap = useAnimatedProps(() => {
    const a = i * 1.047 + 0.3, r = 6 + t.value * spread;
    return { cx: x + Math.cos(a) * r, cy: y - h * 0.5 - t.value * (h * 0.6 + 14) + Math.sin(a) * r * 0.4, opacity: t.value >= 1 ? 0 : 1 - t.value };
  });
  return <AC animatedProps={ap} r={i % 2 ? 1.6 : 2.2} fill={i % 3 ? '#F4C430' : '#FFFBF0'} />;
}
