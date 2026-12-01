// @ts-nocheck
// Extracted from native source; static browser-only environment adapter.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, type GestureResponderEvent } from '../_native';
import { useAnimatedStyle, useSharedValue } from '../_native';
import { boundCamera, zoomCamera, type Bounds, type Camera, type Point } from './_game_grounds';

/**
 * UI-only camera. Never saved. Live pan/pinch writes shared values (UI thread
 * transform); the React-rendered scene re-culls on a throttled "commit".
 */
type Opts = {
  width: number; height: number; bounds: Bounds; minScale: number; initial: Camera;
  onGestureActive?: (active: boolean) => void;
  /** Screen point relative to viewport centre, already converted to projected world. */
  onTap: (world: Point) => void;
};
const SLOP = 8;
const COMMIT_MS = 260;

export function useGroundsCamera(o: Opts) {
  const opts = useRef(o);
  opts.current = o;
  const cam = useRef<Camera>(o.initial);
  const [committed, setCommitted] = useState<Camera>(o.initial);
  const sx = useSharedValue(o.initial.x), sy = useSharedValue(o.initial.y), ss = useSharedValue(o.initial.scale);
  const bx = useSharedValue(o.initial.x), by = useSharedValue(o.initial.y), bs = useSharedValue(o.initial.scale);
  useLayoutEffect(() => { bx.value = committed.x; by.value = committed.y; bs.value = committed.scale; }, [committed, bx, by, bs]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: (bx.value - sx.value) * ss.value },
      { translateY: (by.value - sy.value) * ss.value },
      { scale: ss.value / bs.value },
    ],
  }));

  const apply = (c: Camera) => {
    const { bounds, minScale } = opts.current;
    const b = boundCamera({ ...c, scale: Math.max(minScale, c.scale) }, bounds);
    cam.current = b; sx.value = b.x; sy.value = b.y; ss.value = b.scale;
  };
  const lastCommit = useRef(0);
  const commit = () => { lastCommit.current = Date.now(); setCommitted({ ...cam.current }); };
  const set = (c: Camera) => { apply(c); commit(); };

  const view = useRef<{ measureInWindow: (cb: (x: number, y: number) => void) => void } | null>(null);
  const offset = useRef({ x: 0, y: 0 });
  const measure = () => view.current?.measureInWindow((x, y) => { offset.current = { x, y }; });
  const g = useRef({ n: 0, cx: 0, cy: 0, dist: 0, sx: 0, sy: 0, moved: false, active: false });

  const setActive = (a: boolean) => {
    if (g.current.active === a) return;
    g.current.active = a;
    opts.current.onGestureActive?.(a);
  };
  useEffect(() => () => { if (g.current.active) opts.current.onGestureActive?.(false); }, []);

  const read = (e: GestureResponderEvent) => {
    const t = e.nativeEvent.touches;
    if (t && t.length >= 2) {
      const a = t[0], b = t[1];
      return { n: 2, cx: (a.pageX + b.pageX) / 2, cy: (a.pageY + b.pageY) / 2, dist: Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY) };
    }
    const p = t && t.length === 1 ? t[0] : e.nativeEvent;
    return { n: 1, cx: p.pageX, cy: p.pageY, dist: 0 };
  };

  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onStartShouldSetPanResponderCapture: () => false,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
    onPanResponderGrant: (e) => {
      measure();
      const r = read(e);
      g.current = { ...g.current, ...r, sx: r.cx, sy: r.cy, moved: r.n > 1 };
      setActive(true);
    },
    onPanResponderMove: (e) => {
      const r = read(e), s = g.current;
      // Finger count changed: re-anchor without moving the camera (no jump).
      if (r.n !== s.n) { Object.assign(s, r); if (r.n > 1) s.moved = true; return; }
      if (!s.moved && Math.hypot(r.cx - s.sx, r.cy - s.sy) < SLOP) return;
      s.moved = true;
      let c = cam.current;
      c = { x: c.x - (r.cx - s.cx) / c.scale, y: c.y - (r.cy - s.cy) / c.scale, scale: c.scale };
      if (r.n === 2 && s.dist > 0 && r.dist > 0) {
        const { width, height, minScale } = opts.current;
        const anchor = { x: r.cx - offset.current.x - width / 2, y: r.cy - offset.current.y - height / 2 };
        c = zoomCamera(c, r.dist / s.dist, anchor, minScale);
      }
      apply(c);
      Object.assign(s, r);
      if (Date.now() - lastCommit.current > COMMIT_MS) commit();
    },
    onPanResponderRelease: (e) => {
      const s = g.current;
      if (!s.moved && s.n === 1) {
        const { width, height } = opts.current;
        const p = e.nativeEvent;
        const dx = p.pageX - offset.current.x - width / 2, dy = p.pageY - offset.current.y - height / 2;
        const c = cam.current;
        opts.current.onTap({ x: c.x + dx / c.scale, y: c.y + dy / c.scale });
      } else commit();
      setActive(false);
    },
    onPanResponderTerminate: () => { commit(); setActive(false); },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);

  return {
    view, committed, style, panHandlers: responder.panHandlers, onLayout: measure,
    camera: () => cam.current,
    set,
    zoomBy: (f: number) => set(zoomCamera(cam.current, f, { x: 0, y: 0 }, opts.current.minScale)),
  };
}
