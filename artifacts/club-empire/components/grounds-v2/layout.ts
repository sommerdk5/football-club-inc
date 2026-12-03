/**
 * V0 spike (claude/visual-grounds): pure layout from real game state to baked sprite placements.
 * Read-only: nothing here mutates a save, RNG or economy. Positions mirror components/Grounds.tsx.
 */
import {
  ACADEMY_PLOT, DISTRICT_TOP, FIELD_COLUMNS, FIELD_STEP_X, FIELD_STEP_Y, FIELD_WIDTH, GROUND_FACILITIES, OFFICE_PLOTS,
  SENIOR_ORIGIN, SERVICE_PLOTS, pitchPlot, project, standGeometry, visualStages, visualTier,
} from '@/game/grounds';
import { ownsOffice } from '@/game/offices';
import type { Game } from '@/game/engine';
import manifest from '@/assets/grounds-v2/sprite-manifest.json';

export type Vec =
  | { k: 'crest'; m: number[]; cx: number; cy: number; r: number }
  | { k: 'text'; txt: string; m: number[]; u: number; v: number; size: number; col: string | string[]; align: string; weight: number }
  | { k: 'flag'; x: number; y: number; h: number; scale: number; stripes: string; colA: string | string[]; colB: string | string[]; colC: string | string[]; sprite: string };
export type SpriteEntry = {
  kind: 'building'; key: string; tier: number; plot: { w: number; d: number }; origin: number[]; ground: boolean;
  width: number; height: number; scale: number; ox: number; oy: number; rise: number; bytes: number;
  layers: { K: string; P?: string; S?: string }; vec: Vec[]; label: string; isNew: boolean;
};
export type FlagEntry = { kind: 'flag'; width: number; height: number; scale: number; ox: number; oy: number; frames: Record<string, string>[] };
export type ActorEntry = { kind: 'actor'; width: number; height: number; scale: number; ox: number; oy: number; layers: Record<string, string>; slots: string[] };
export const MANIFEST = manifest as unknown as Record<string, SpriteEntry | FlagEntry | ActorEntry> & { _meta: unknown };
export const sprite = (k: string) => MANIFEST[k] as SpriteEntry | undefined;

export type Placement = { id: string; key: string; x: number; y: number; w: number; d: number; ground: boolean };
export type GroundPoly = { pts: [number, number, number][]; fill: string };
export type Layout = { ground: GroundPoly[]; items: Placement[]; pitches: { x: number; y: number }[]; senior: { x: number; y: number } | null; bounds: { x0: number; y0: number; x1: number; y1: number } };

const has = (k: string) => !!MANIFEST[k];
const q = (x: number, y: number, w: number, d: number, fill: string): GroundPoly => ({ pts: [[x, y, 0], [x + w, y, 0], [x + w, y + d, 0], [x, y + d, 0]], fill });

/** Painter's order on footprints (A's behind()/depthSort, topological with x+y fallback). */
function behind(a: Placement, b: Placement) {
  const ax = a.x + a.w <= b.x + 0.001, ay = a.y + a.d <= b.y + 0.001, bx = b.x + b.w <= a.x + 0.001, by = b.y + b.d <= a.y + 0.001;
  if ((ax && by) || (ay && bx)) return a.x + a.y + a.w + a.d < b.x + b.y + b.w + b.d;
  return ax || ay;
}
export function depthSort<T extends Placement>(list: T[]): T[] {
  const n = list.length, out: T[] = [], state = new Uint8Array(n);
  const order = list.map((_, i) => i).sort((i, j) => list[i].x + list[i].y - (list[j].x + list[j].y));
  const visit = (i: number) => {
    if (state[i]) return; state[i] = 1;
    for (const j of order) if (j !== i && state[j] !== 2 && behind(list[j], list[i])) visit(j);
    state[i] = 2; out.push(list[i]);
  };
  for (const i of order) visit(i);
  return out;
}

export type LayoutOptions = { matchday?: boolean; maxPitches?: number; showcase?: boolean };

export function buildLayout(g: Game, opt: LayoutOptions = {}): Layout {
  const st = visualStages(g), md = !!opt.matchday, items: Placement[] = [];
  const put = (id: string, key: string, x: number, y: number) => {
    const s = sprite(key); if (!s) return;
    const o = s.origin || [0, 0];
    items.push({ id, key, x: x + o[0], y: y + o[1], w: s.plot.w, d: s.plot.d, ground: s.ground });
  };
  // facilities
  for (const f of GROUND_FACILITIES) {
    if (f.key === 'recruitment') { put('recruitment', ownsOffice(g, 'recruitment') ? 'office-recruitment.t1' : 'office-lot-3x2.t0', f.x, f.y); continue; }
    const lv = g.facilities[f.key] ?? 0, t = visualTier(lv);
    if (t) put(f.key, `${f.key}.t${t}`, f.x, f.y);
  }
  // offices
  for (const o of OFFICE_PLOTS) {
    const owned = opt.showcase || ownsOffice(g, o.key);
    put(`office-${o.key}`, owned ? `office-${o.key}.t1` : `office-lot-${o.w}x${o.d}.t0`, o.x, o.y);
  }
  if (st.academy) put('academy', `academy.t${st.academy}`, ACADEMY_PLOT.x, ACADEMY_PLOT.y);
  // services
  for (const sp of SERVICE_PLOTS) {
    const lv = g.stadium[sp.key] ?? 0, t = visualTier(lv);
    if (t) put(sp.key, `${sp.key}.t${t}`, sp.x, sp.y);
  }
  // pitches (ground sprites)
  const n = Math.min(g.facilities.pitch, opt.maxPitches ?? 16), pitches: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) { const p = pitchPlot(i); pitches.push({ x: p.x, y: p.y }); if (st.pitch) put(`pitch-${i}`, `pitch.t${st.pitch}`, p.x, p.y); }
  // stadium
  const O = SENIOR_ORIGIN; let senior: Layout['senior'] = null;
  if (g.stadiumOwned) {
    senior = O; put('senior-field', 'senior-field.t0', O.x, O.y);
    const dep: Record<string, number> = {};
    for (const k of ['north', 'south', 'west', 'east'] as const) {
      const t = st.stands[k]; if (!t) continue;
      const key = `stand-${k}${md ? '-md' : ''}.t${t}`, s = sprite(key)!; dep[k] = k === 'north' || k === 'south' ? s.plot.d : s.plot.w;
      const [x, y] = k === 'north' ? [O.x, O.y - 0.2 - dep[k]] : k === 'south' ? [O.x, O.y + 8.2] : k === 'west' ? [O.x - 0.2 - dep[k], O.y] : [O.x + 6.2, O.y];
      put(`stand-${k}`, key, x, y);
    }
    if (st.stadium >= 3) {
      const ck = `stadium-corner.t${st.stadium >= 4 ? 4 : 3}`, c = sprite(ck)!.plot.w;
      const corners: [string, string, number, number][] = [['north', 'west', O.x - 0.2 - c, O.y - 0.2 - c], ['north', 'east', O.x + 6.2, O.y - 0.2 - c], ['south', 'west', O.x - 0.2 - c, O.y + 8.2], ['south', 'east', O.x + 6.2, O.y + 8.2]];
      corners.forEach(([a, b, x, y], i) => { if (dep[a] && dep[b]) put(`corner-${i}`, ck, x, y); });
      if (dep.north && dep.east) put('big-screen', 'big-screen.t3', O.x + 6.4, O.y - 0.6 - c);
    }
    if (st.stadium >= 4) put('arch', 'arch.t4', O.x, O.y);
    if (st.floodlights) {
      const m = Math.max(1.3, ...Object.values(dep)) + 0.6;
      [[O.x - m, O.y - m], [O.x + 6 + m, O.y - m], [O.x - m, O.y + 8 + m], [O.x + 6 + m, O.y + 8 + m]].forEach(([x, y], i) => put(`flood-${i}`, md ? 'floodlight-on.t0' : 'floodlight.t0', x, y));
    }
    const vipLv = opt.showcase ? Math.max(12, g.stadium.vip) : g.stadium.vip;
    if (vipLv > 0) { const nd = dep.north ?? standGeometry(0).depth; put('vip', `vip.t${visualTier(vipLv)}`, O.x + 1.8, O.y - 0.2 - nd - 0.75); }
  }
  // garden trees outside plots (Grounds' GARDEN_ACCENTS + the road trees)
  const trees: [string, number, number][] = [['tree', -20.4, -19.4], ['blossom', -11.4, -19.4], ['tree', -2.2, -19.4], ['conifer', 10.8, -19], ['blossom', -21.4, -8.4], ['tree', -21.4, -3], ['blossom', -1.4, -6.4], ['conifer', 11.6, -9.6], ['tree', -19, -8], ['tree', -14, -8.2], ['conifer', -9.5, -8], ['tree', -19.4, 13], ['tree', -19.6, 19], ['tree', -1.8, 20]];
  trees.forEach(([k, x, y], i) => has(`${k}.t0`) && put(`tree-${i}`, `${k}.t0`, x - 0.5, y - 0.5));
  // ground plane (same rectangles as Grounds.tsx)
  const cols = Math.min(FIELD_COLUMNS, Math.max(1, g.facilities.pitch)), rows = Math.max(1, Math.ceil(n / FIELD_COLUMNS));
  const landW = 20 + (cols - 1) * FIELD_STEP_X + FIELD_WIDTH + 3, landD = -DISTRICT_TOP + Math.max(20, (rows - 1) * FIELD_STEP_Y + 11);
  const officesOwned = OFFICE_PLOTS.some(o => opt.showcase || ownsOffice(g, o.key));
  const ground: GroundPoly[] = [
    q(-20, DISTRICT_TOP, landW, landD, '#CFE3B4'),
    ...(officesOwned ? [q(-19, -17.4, 30, 7.6, '#E1DCC6'), q(-19, -13.6, 21, 0.8, '#C7BDA3')] : [q(-19, -13.6, 21, 0.8, '#B9D59F')]),
    q(2.9, -17.2, 0.9, 8.2, '#C7BDA3'), q(-2.6, -9.6, 1.4, 7.4, '#E8DDBF'), q(-20, -2.2, landW, 1.2, '#E8DDBF'),
    q(-2.6, -1, 1.4, landD - 8, '#E8DDBF'), q(-27, 19, 26, 1.6, '#4A5163'),
    ...pitches.map(p => q(p.x - 0.5, p.y - 0.5, 7, 9, '#E8DDBF')),
  ];
  const sorted = [...items.filter(i => i.ground), ...depthSort(items.filter(i => !i.ground))];
  const c = [project(-20, DISTRICT_TOP), project(-20 + landW, DISTRICT_TOP), project(-20, DISTRICT_TOP + landD), project(-20 + landW, DISTRICT_TOP + landD)];
  return { ground, items: sorted, pitches, senior, bounds: { x0: Math.min(...c.map(p => p.x)), x1: Math.max(...c.map(p => p.x)), y0: Math.min(...c.map(p => p.y)) - 120, y1: Math.max(...c.map(p => p.y)) } };
}
