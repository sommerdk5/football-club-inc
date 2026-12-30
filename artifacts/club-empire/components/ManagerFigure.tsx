// 3.0 prototype (flag manager.prototype): the manager on the grounds map. Walks (eases) from where it
// stood to the new station over the walk time; bobs while working. SVG, map coordinates.
import React, { useEffect, useRef, useState } from 'react';
import { Circle, Ellipse, G, Rect } from 'react-native-svg';
import { MGR } from '@/game/manager';

type Pt = { x: number; y: number };
const FIGURE_SCALE = 2.6;

export function ManagerFigure({ target, color, trim, working }: { target: Pt; color: string; trim: string; working: boolean }) {
  const [pos, setPos] = useState<Pt>(target);
  const [t, setT] = useState(0);
  const from = useRef<Pt>(target);
  const posRef = useRef<Pt>(target);
  posRef.current = pos;
  useEffect(() => {
    from.current = posRef.current;
    const start = Date.now(), ms = MGR.walkSeconds * 1000;
    let raf = 0;
    const step = () => {
      const k = Math.min(1, (Date.now() - start) / ms);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      setPos({ x: from.current.x + (target.x - from.current.x) * e, y: from.current.y + (target.y - from.current.y) * e });
      setT(Date.now());
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target.x, target.y]);
  // Gentle bob while working (re-rendered by the map's own clock / the walk loop).
  const bob = working ? Math.sin((t || Date.now()) / 180) * 0.6 : Math.sin((t || 0) / 90) * 0.9;
  // Drawn around (0,0) and scaled up so the manager reads clearly next to the players' dots.
  const x = 0, y = 0;
  return (
    <G pointerEvents="none" transform={`translate(${pos.x} ${pos.y}) scale(${FIGURE_SCALE})`}>
      <Ellipse cx={x} cy={y} rx={3.2} ry={1.4} fill="#14213D" opacity={0.25} />
      <Rect x={x - 1.6} y={y - 5 + bob} width={1.2} height={3.4} rx={0.5} fill="#14213D" />
      <Rect x={x + 0.4} y={y - 5 - bob} width={1.2} height={3.4} rx={0.5} fill="#14213D" />
      <Rect x={x - 2.2} y={y - 10.5} width={4.4} height={6} rx={1.4} fill={color} stroke={trim} strokeWidth={0.5} />
      <Circle cx={x} cy={y - 12.6} r={2.1} fill="#F2C9A0" />
      <Rect x={x - 2.3} y={y - 15} width={4.6} height={1.2} rx={0.6} fill={trim} />
      <Rect x={x - 3.6} y={y - 21.5} width={7.2} height={4.6} rx={2.3} fill="#FFFBF0" stroke="#14213D" strokeWidth={0.4} />
      {/* Badge: a whistle-gold dot while working, three dots while walking (no map text). */}
      {working ? <Circle cx={x} cy={y - 19.2} r={1.4} fill="#F4C430" stroke="#14213D" strokeWidth={0.3} />
        : [-2, 0, 2].map(d => <Circle key={d} cx={x + d} cy={y - 19.2} r={0.6} fill="#14213D" />)}
    </G>
  );
}
