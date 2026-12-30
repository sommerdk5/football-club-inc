import { DEPT } from '@/constants/tokens';
import React, { useContext, useEffect, useMemo, useRef } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, Ellipse, G, Line, Polygon, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { matchdayForecast, matchSeconds, nextOpponent, STANDS, type Game, type StadiumKey } from '@/game/engine';
import {
  ACADEMY_PLOT, cameraViewport, coreBounds, mapSize, fitCamera, GROUND_FACILITIES, groundsState, pitchOccupancy, plotBounds, project,
  SENIOR_ORIGIN, SERVICE_PLOTS, visiblePitchPlots, worldBounds, FIELD_COLUMNS, FIELD_STEP_X, FIELD_STEP_Y, FIELD_WIDTH,
  facilityGeometry, standGeometry, prismOutline, pointInPolygon, visualStages, academyLevel, pitchPlot,
  OFFICE_PLOTS, DISTRICT_TOP, type Bounds, type PitchPlot, type Point, type PitchGroup, trainingOrder, groupLabel, DEPT_SHORT,
  groundsLayoutV2, type Rect as WorldRect,
} from '@/game/grounds';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';
import { money } from '@/context/GameContext';
import { Arriver, Beacon, Ball, BuildPulse, Fan, Flag, Mover, Steward, TreeTop, Walker, useGroundClock } from '@/components/GroundsMotion';
import { clubhouseRise, Entrance, AcademyArt, ServiceBlock, SocialArt, Box, ClubhouseArt, Floodlight, FoodArt, LockersArt, ParkingArt, ParkingDeck, PITCH_TURF, PitchDressing, PitchFence, PitchLights, ShopArt, P, quad } from '@/components/GroundsArt';
import { OFFICES, ownsOffice, officeReason, type OfficeKey } from '@/game/offices';
import { OfficeBuilding, OfficeLot, officeHeight } from '@/components/OfficeArt';
import { GARDEN_ACCENTS, IsometricSprite } from '@/components/IsometricSprite';
import { useGroundsCamera } from '@/components/GroundsCamera';
import { AdBoards, Arch, Beams, BigScreen, CornerFill, PitchMarkings, SeatRows, StandFrontage } from '@/components/StadiumArt';
import { clampLabelX, clampLabelY, iconSize, mapFont, mapTextWidth, plotLabelSize, plotSpan, tagSize, TEXT_ASCENT, TEXT_DESCENT } from '@/components/mapLabels';
import { MapLabels } from '@/components/MapLabelContext';
import { fs as textSize, typographyOn } from '@/components/typography';
import { ManagerFigure } from '@/components/ManagerFigure';
import { MGR_STALLS } from '@/game/manager';

// A-DS-22: department colours come from the token (one place to change Talent; values = RC).
export const DEPT_COLORS: string[] = [...DEPT];

type FacKey = keyof Game['facilities'];
type StandKey = typeof STANDS[number];
type Hit = { b: Bounds; polygon: Point[]; depth: number; act: () => void };

const NAVY = '#14213D', CHALK = '#FFFBF0', GOLD = '#F4C430', CORAL = '#E4482F', TURF = '#3FA35B';
const ROOF: Record<FacKey, string> = {
  clubhouse: CORAL, lockers: '#F0705A', coaches: GOLD, balls: '#2E7F45', equipment: '#24345E', social: '#2BB3A8', recruitment: '#FF8A3D',
} as Record<FacKey, string>;
const SERVICE_ROOF: Partial<Record<StadiumKey, string>> = { food: '#FF8A3D', shop: CORAL, toilets: '#2BB3A8', staff: '#24345E', marketing: GOLD };
const CROWD = [CORAL, GOLD, CHALK, '#4F7CFF', NAVY];
const CAR_COLORS = [CORAL, '#4F7CFF', GOLD, CHALK, '#2BB3A8'];
const PLAYER_BUDGET = 48;
const DETAIL = 0.55;

function Tag({ x: x0, y: y0, text, fs: fs0, dark = true }: { x: number; y: number; text: string; fs: number; dark?: boolean }) {
  // D3 (ui.typographyV2): >= 12 pt on screen, hidden at far zoom, kept inside the map. OFF: RC.
  const L = useContext(MapLabels);
  const fs = tagSize(fs0, L.scale, L.on);
  if (fs === null) return null;
  const w = text.length * fs * 0.58 + fs * 1.2, h = fs * 1.6;
  const x = clampLabelX(x0, w, L.view, L.scale, L.on);
  const y = clampLabelY(y0, h, 0, L.view, L.scale, L.on);
  return (
    <G>
      <Rect x={x - w / 2} y={y - h} width={w} height={h} rx={h / 2} fill={dark ? NAVY : CHALK} opacity={0.92} />
      <SvgText x={x} y={y - h * 0.32} fontSize={fs} fontWeight="700" fill={dark ? CHALK : NAVY} textAnchor="middle">{text}</SvgText>
    </G>
  );
}

/** Pitch sign: who actually trains here, colour-coded by department. */
function TeamTag({ x: x0, y: y0, fs: fs0, groups, nameOf }: { x: number; y: number; fs: number; groups: PitchGroup[]; nameOf: (g: PitchGroup) => string }) {
  const L = useContext(MapLabels);
  if (!groups.length) return <Tag x={x0} y={y0} text="Open pitch" fs={fs0} dark={false} />;
  const fs = tagSize(fs0, L.scale, L.on);
  if (fs === null) return null;
  const shown = groups.slice(0, 2);
  const text = shown.map(nameOf).join(' + ') + (groups.length > 2 ? ` +${groups.length - 2}` : '');
  const dot = fs * 0.42, gap = fs * 0.35;
  const dots = shown.length * (dot * 2 + gap);
  const w = text.length * fs * 0.58 + fs * 1.4 + dots, h = fs * 1.7;
  const x = clampLabelX(x0, w, L.view, L.scale, L.on);
  const y = clampLabelY(y0, h, fs * 0.12, L.view, L.scale, L.on);
  const lead = DEPT_COLORS[shown[0].department] ?? GOLD;
  return (
    <G>
      <Rect x={x - w / 2} y={y - h + fs * 0.12} width={w} height={h} rx={h / 2} fill={NAVY} opacity={0.35} />
      <Rect x={x - w / 2} y={y - h} width={w} height={h} rx={h / 2} fill={NAVY} stroke={lead} strokeWidth={Math.max(1, fs * 0.14)} />
      {shown.map((g, i) => (
        <Ellipse key={i} cx={x - w / 2 + fs * 0.7 + dot + i * (dot * 2 + gap)} cy={y - h / 2} rx={dot} ry={dot}
          fill={DEPT_COLORS[g.department] ?? GOLD} stroke={CHALK} strokeWidth={Math.max(0.6, fs * 0.08)} />
      ))}
      <SvgText x={x + dots / 2 + fs * 0.1} y={y - h * 0.32} fontSize={fs} fontWeight="800" fill={CHALK} textAnchor="middle">{text}</SvgText>
    </G>
  );
}

/** Zoomed-out pitch marker: department colours only, sits on the pitch so markers never pile up. */
function DotBadge({ x, y, fs, groups }: { x: number; y: number; fs: number; groups: PitchGroup[] }) {
  const depts = [...new Set(groups.map(g => g.department))].slice(0, 3);
  if (!depts.length) return null;
  const r = fs * 0.42, gap = fs * 0.3, w = depts.length * r * 2 + (depts.length - 1) * gap + fs * 0.6, h = r * 2 + fs * 0.4;
  return (
    <G>
      <Rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={NAVY} opacity={0.85} />
      {depts.map((d, i) => <Ellipse key={d} cx={x - w / 2 + fs * 0.3 + r + i * (r * 2 + gap)} cy={y} rx={r} ry={r} fill={DEPT_COLORS[d]} stroke={CHALK} strokeWidth={Math.max(0.5, fs * 0.07)} />)}
    </G>
  );
}

function Plot({ x, y, w, d, fs, label }: { x: number; y: number; w: number; d: number; fs: number; label?: string }) {
  const c = project(x + w / 2, y + d / 2), s = project(x + 0.3, y + 0.3);
  // D3 (ui.typographyV2): the "+ label" at >= 12 pt if it fits the plot, else a "+" badge; kept inside the map.
  const L = useContext(MapLabels);
  const text = label ? `+ ${label}` : '';
  const size = label ? plotLabelSize(text, fs * 0.85, L.scale, L.on, plotSpan(w, d)) : null;
  const lx = size === null ? c.x : clampLabelX(c.x, text.length * size * 0.62, L.view, L.scale, L.on);
  const ly = size === null ? c.y : clampLabelY(c.y + fs * 0.35, size * TEXT_ASCENT, size * TEXT_DESCENT, L.view, L.scale, L.on);
  const r = iconSize(L.scale) / 2;
  return (
    <G>
      <Polygon points={quad(x, y, w, d)} fill={GOLD} opacity={0.18} stroke={NAVY} strokeOpacity={0.45} strokeDasharray="3,3" strokeWidth={0.8} />
      <Line x1={s.x} y1={s.y} x2={s.x} y2={s.y - 14} stroke="#FF8A3D" strokeWidth={1.4} />
      <Polygon points={`${s.x},${s.y - 14} ${s.x + 6},${s.y - 12} ${s.x},${s.y - 10}`} fill="#FF8A3D" />
      {label && size !== null && <SvgText x={lx} y={ly} fontSize={size} fontWeight="800" fill={NAVY} opacity={0.55} textAnchor="middle">{text}</SvgText>}
      {label && size === null && <G opacity={0.55}>
        <Ellipse cx={c.x} cy={c.y} rx={r} ry={r} fill={NAVY} />
        <Line x1={c.x - r * 0.5} y1={c.y} x2={c.x + r * 0.5} y2={c.y} stroke={CHALK} strokeWidth={r * 0.25} />
        <Line x1={c.x} y1={c.y - r * 0.5} x2={c.x} y2={c.y + r * 0.5} stroke={CHALK} strokeWidth={r * 0.25} />
      </G>}
    </G>
  );
}

function FloatMoney({ id, amount }: { id: number; amount: number }) {
  const p = useSharedValue(0);
  useEffect(() => { p.value = 0; p.value = withTiming(1, { duration: 2200, easing: Easing.out(Easing.quad) }); }, [id, p]);
  const st = useAnimatedStyle(() => ({ opacity: p.value < 0.1 ? p.value * 10 : 1 - p.value * p.value, transform: [{ translateY: -40 * p.value }, { scale: 0.85 + 0.15 * Math.min(1, p.value * 4) }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: '36%', alignSelf: 'center', backgroundColor: NAVY, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6, borderWidth: 1.5, borderColor: GOLD }, st]}>
      <Text style={{ color: amount >= 0 ? '#9BE5AE' : '#FFA594', fontFamily: 'Inter_700Bold', fontSize: 18 }}>{amount >= 0 ? '+' : ''}{money(amount)}</Text>
    </Animated.View>
  );
}

function CtlButton({ icon, label, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4}
      style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
      <Ionicons name={icon} size={20} color={CHALK} />
    </Pressable>
  );
}

export function Grounds({ game, onPitch, onBuilding, onStadium, onAcademy, onBuildStadium, onGestureActive, onOffice }: {
  game: Game; onPitch: () => void; onBuilding: (k: FacKey) => void; onStadium?: (key?: StadiumKey) => void;
  onAcademy?: () => void; onBuildStadium?: () => void; onGestureActive?: (active: boolean) => void; onOffice?: (key: OfficeKey) => void;
}) {
  const { width, height } = useWindowDimensions();
  const { W, H } = mapSize(width, height);
  const state = groundsState(game);
  const count = state.pitchCount;
  // TF-A-02 (grounds.layoutV2): roads and parking inside the land. OFF = the RC geometry below.
  const layoutV2 = useFeatureFlag('grounds.layoutV2');
  // 3.0 prototype (manager.prototype): the manager figure walking between stations.
  const managerProto = useFeatureFlag('manager.prototype');
  const parkingLevel = game.stadium.parking;
  const lay = useMemo(() => (layoutV2 ? groundsLayoutV2(count, parkingLevel) : null), [layoutV2, count, parkingLevel]);
  const extent = Math.max(0, Math.log2(1 + Math.max(...Object.values(game.stadium), ...Object.values(game.facilities))) - 8) * 2;
  const bounds = useMemo(() => worldBounds(count, false, extent), [count, extent]);
  const homeCam = useMemo(() => fitCamera(coreBounds(count, extent), W, H), [count, W, H, extent]);
  const minScale = Math.min(homeCam.scale, fitCamera(bounds, W, H).scale);
  const clk = useGroundClock();
  const hits = useRef<Hit[]>([]);
  const seen = useRef<Record<string, number> | null>(null);
  const pulses = useRef<{ k: string; lv: number; at: number; big: boolean }[]>([]);

  const cb = useRef({ onPitch, onBuilding, onStadium, onAcademy, onBuildStadium, onOffice });
  cb.current = { onPitch, onBuilding, onStadium, onAcademy, onBuildStadium, onOffice };

  const camera = useGroundsCamera({
    width: W, height: H, bounds, minScale, initial: homeCam, onGestureActive,
    onTap: (pt: Point) => {
      let best: Hit | undefined;
      for (const h of hits.current) {
        if (pt.x < h.b.x || pt.x > h.b.x + h.b.width || pt.y < h.b.y || pt.y > h.b.y + h.b.height) continue;
        if (!pointInPolygon(pt, h.polygon)) continue;
        if (!best || h.depth > best.depth || (h.depth === best.depth && h.b.width * h.b.height < best.b.width * best.b.height)) best = h;
      }
      best?.act();
    },
  });
  const cam = camera.committed;
  const s0 = cam.scale;
  const fs = Math.min(40, 9.5 / s0);
  const detail = s0 >= DETAIL;
  // D3 (ui.typographyV2): map labels at >= 12 pt on screen, inside the visible map. OFF = RC.
  const labelOn = typographyOn();
  const labels = useMemo(() => ({ on: labelOn, scale: s0, view: labelOn ? cameraViewport({ x: cam.x, y: cam.y, scale: s0 }, W, H) : null }),
    [labelOn, s0, cam.x, cam.y, W, H]);
  // Keep the phone overview clear; full team names return when zooming closer.
  // This only changes captions, never field ownership, actors or tap targets.
  const detailedTeamLabels = s0 >= 0.95;
  const activeTraining = s0 >= 0.22;
  const vp = cameraViewport(cam, W * 2, H * 2);
  const plots = visiblePitchPlots(count, vp, 48).sort((a, b) => {
    const pa = project(a.x + a.w / 2, a.y + a.d / 2), pb = project(b.x + b.w / 2, b.y + b.d / 2);
    return Math.hypot(pa.x - cam.x, pa.y - cam.y) - Math.hypot(pb.x - cam.x, pb.y - cam.y);
  });

  const list: Hit[] = [];
  const hit = (x: number, y: number, w: number, d: number, h: number, act: () => void) =>
    list.push({ b: plotBounds(x, y, w, d, h), polygon: prismOutline(x, y, w, d, h), depth: x + w + y + d, act });

  // ---------- pitches ----------
  let budget = PLAYER_BUDGET, balls = 0, flags = 8;
  const order = trainingOrder(game);
  const nameOf = (gr: PitchGroup) => groupLabel(gr, game.teams[gr.department] ?? 1);
  const stages = visualStages(game);
  const [turfA, turfB] = PITCH_TURF[Math.max(1, stages.pitch)];
  const pitchNodes = plots.map((pl) => {
    const key = `${pl.first}-${pl.last}`;
    if (pl.count > 1) return <District key={key} pl={pl} fs={fs} hit={hit} groups={pitchOccupancy(game, pl, order).groups} turf={[turfA, turfB]} zoomTo={(b) => {
      const f = fitCamera(b, W, H);
      camera.set({ ...f, scale: Math.max(f.scale, camera.camera().scale * 1.6) });
    }} />;
    const o = project(pl.x, pl.y);
    const occ = pitchOccupancy(game, pl, order);
    const lead = occ.groups.slice().sort((a, b) => b.count - a.count)[0];
    const tint = lead ? DEPT_COLORS[lead.department] ?? GOLD : '#B9C2B0';
    hit(pl.x, pl.y, pl.w, pl.d, 6, () => cb.current.onPitch());
    const samples = activeTraining ? occ.samples.slice(0, Math.max(0, budget)) : [];
    budget -= samples.length;
    const coaches = activeTraining ? Math.min(2, occ.coaches, Math.max(0, budget)) : 0;
    budget -= coaches;
    const withBall = samples.length > 1 && balls < 12;
    if (withBall) balls++;
    const c = project(pl.x + 3, pl.y + 4), lab = project(pl.x + 3, pl.y);
    // Caption under the pitch: floor and (review R1) clamped inside the visible map like the tags.
    const caption = occ.players ? `${occ.players} training${occ.coaches ? ` · ${Math.min(2, occ.coaches)} coach${Math.min(2, occ.coaches) > 1 ? 'es' : ''}` : ''}` : `Field ${pl.first + 1} · open for new players`;
    const capSize = mapFont(fs * 0.85, s0, labelOn);
    const capX = clampLabelX(c.x, mapTextWidth(caption, capSize), labels.view, s0, labelOn);
    const capY = clampLabelY(c.y + 30, capSize * TEXT_ASCENT, capSize * TEXT_DESCENT, labels.view, s0, labelOn);
    return (
      <G key={key}>
        <Polygon points={quad(pl.x - 0.5, pl.y - 0.5, 7, 9)} fill="#E8DDBF" />
        <Polygon points={quad(pl.x - 0.5, pl.y - 0.5, 0.35, 9)} fill={tint} opacity={0.9} />
        <Polygon points={quad(pl.x + 6.15, pl.y - 0.5, 0.35, 9)} fill={tint} opacity={0.9} />
        {detail && stages.pitch >= 2 ? Array.from({ length: 8 }).map((_, i) => <Polygon key={i} points={quad(pl.x, pl.y + i, 6, 1)} fill={i % 2 ? turfA : turfB} />)
          : <Polygon points={quad(pl.x, pl.y, 6, 8)} fill={turfA} />}
        {stages.pitch >= 4 && <PitchFence x={pl.x} y={pl.y} />}
        <Polygon points={quad(pl.x + 0.3, pl.y + 0.3, 5.4, 7.4)} fill="none" stroke={CHALK} strokeWidth={1.2} opacity={stages.pitch <= 1 ? 0.55 : 1} />
        <Line x1={project(pl.x + 0.3, pl.y + 4).x} y1={project(pl.x + 0.3, pl.y + 4).y} x2={project(pl.x + 5.7, pl.y + 4).x} y2={project(pl.x + 5.7, pl.y + 4).y} stroke={CHALK} strokeWidth={1.2} opacity={stages.pitch <= 1 ? 0.55 : 1} />
        <Ellipse cx={c.x} cy={c.y} rx={24} ry={12} fill="none" stroke={CHALK} strokeWidth={1.2} opacity={stages.pitch <= 1 ? 0.55 : 1} />
        <PitchDressing x={pl.x} y={pl.y} tier={stages.pitch} detail={detail} />
        {samples.map((p, i) => (
          <Mover key={p.id} clk={clk} i={i} id={p.id} ox={o.x} oy={o.y} r={Math.max(1.8 / s0, 2.3 + Math.min(p.level, 40) * 0.05 + p.department * 0.3)} color={DEPT_COLORS[p.department] ?? CHALK} />
        ))}
        {Array.from({ length: coaches }).map((_, i) => (
          <Mover key={`c${i}`} clk={clk} i={40 + i} id={-(pl.first * 2 + i + 1)} ox={o.x} oy={o.y} r={Math.max(2.8, 1.8 / s0)} color={NAVY} stroke={GOLD} />
        ))}
        {withBall && <Ball clk={clk} ox={o.x} oy={o.y} ids={samples.map((p) => p.id)} />}
        {stages.pitch >= 4 && s0 > 0.3 && <PitchLights x={pl.x} y={pl.y} />}
        {detail && flags > 0 && occ.groups.slice(0, (flags -= 2, 2)).map((gr, i) => {
          const pole = project(pl.x - 0.2 + i * 6.4, pl.y + 8.4);
          const col = DEPT_COLORS[gr.department] ?? GOLD;
          return <G key={`b${i}`}>
            <Line x1={pole.x} y1={pole.y} x2={pole.x} y2={pole.y - 26} stroke={NAVY} strokeWidth={1.2} />
            <Flag clk={clk} a={pole.x} top={pole.y - 26} fill={col} stroke={gr.department === 4 ? GOLD : NAVY} />
          </G>;
        })}
        {detailedTeamLabels ? <TeamTag x={lab.x} y={lab.y - 4} fs={fs} groups={occ.groups} nameOf={nameOf} />
          : <DotBadge x={c.x} y={c.y} fs={fs} groups={occ.groups} />}
        {detailedTeamLabels && <SvgText x={capX} y={capY} fontSize={capSize} fontWeight="700" fill={CHALK} textAnchor="middle">
          {caption}
        </SvgText>}
      </G>
    );
  });

  // ---------- facilities (coaches, balls and kit live on the pitches, not as boxes) ----------
  const anchors: Record<string, { x: number; y: number; h: number }> = {};
  const facNodes = GROUND_FACILITIES.map((base) => {
    const f = { ...base };
    const isRec = f.key === 'recruitment';
    const lv = isRec ? (ownsOffice(game, 'recruitment') ? Math.max(1, game.facilities.recruitment) : 0) : game.facilities[f.key] ?? 0;
    const geometry = facilityGeometry(f.key, lv, f.d);
    const h = isRec ? officeHeight('recruitment', f.w, f.d) : f.key === 'clubhouse' ? (geometry.tier >= 3 ? Math.max([0, 18, 23, 18, 33][geometry.tier], clubhouseRise(f.w, f.d)) : [0, 18, 23, 18, 33][geometry.tier]) : geometry.height;
    f.d = geometry.depth;
    if (geometry.width) f.w = geometry.width;
    hit(f.x, f.y, f.w, f.d, h + 14, () => isRec && cb.current.onOffice ? cb.current.onOffice('recruitment') : cb.current.onBuilding(f.key));
    const top = project(f.x + f.w / 2, f.y + f.d / 2);
    anchors[f.key] = { x: top.x, y: top.y, h };
    if (isRec) return { depth: f.x + f.y, node: lv
      ? <G key={f.key}><OfficeBuilding k="recruitment" crest={game.club.crest} x={f.x} y={f.y} w={f.w} d={f.d} primary={game.club.primary} secondary={game.club.secondary} detail={detail} clk={clk} active={!game.recruitmentPaused} /></G>
      : <OfficeLot key={f.key} x={f.x} y={f.y} w={f.w} d={f.d} name="Recruitment Office" ready={!officeReason(game, 'recruitment')} detail={detail} /> };
    if (!lv) return { depth: f.x + f.y, node: <Plot key={f.key} x={f.x} y={f.y} w={f.w} d={f.d} fs={fs * 0.9} label={detail ? f.label : undefined} /> };
    let art: React.ReactNode;
    if (f.key === 'clubhouse') art = <ClubhouseArt x={f.x} y={f.y} w={f.w} d={f.d} tier={geometry.tier} primary={game.club.primary} secondary={game.club.secondary} detail={detail} crest={game.club.crest} name={game.club.shortName || game.club.name} />;
    else if (f.key === 'lockers') art = <LockersArt x={f.x} y={f.y} w={f.w} d={f.d} h={h} tier={geometry.tier} primary={game.club.primary} />;
    else if (f.key === 'social') art = <>
      <SocialArt x={f.x} y={f.y} w={f.w} d={f.d} h={h} primary={game.club.primary} secondary={game.club.secondary} detail={detail} />
      {s0 > 0.3 && (() => { const m = project(f.x + f.w - 0.4, f.y + 0.4); return <Beacon clk={clk} a={m.x} b={m.y - h - 16} />; })()}
    </>;
    else {
      // Fallback for any other visible facility: modest buildings that grow with level.
      const win = Math.min(4, 1 + Math.floor(lv / 3));
      art = <>
        <Box x={f.x} y={f.y} w={f.w} d={f.d} h={h} wall="#F6EBD3" roof={ROOF[f.key]} />
        {detail && Array.from({ length: win }).map((_, i) => {
          const u = f.x + ((i + 0.5) / win) * f.w, a2 = project(u, f.y + f.d);
          return <Rect key={i} x={a2.x - 2} y={a2.y - h + 4} width={4} height={Math.max(3, h - 9)} rx={1} fill="#8FD3F0" opacity={0.85} />;
        })}
      </>;
    }
    return {
      depth: f.x + f.y,
      node: (
        <G key={f.key}>
          <Polygon points={quad(f.x - 0.3, f.y - 0.3, f.w + 0.6, f.d + 0.6)} fill={NAVY} opacity={0.12} />
          {art}
          {f.key === 'clubhouse' && <>
            <Line x1={top.x + 14} y1={top.y + 4} x2={top.x + 14} y2={top.y - h - 18} stroke={NAVY} strokeWidth={1.2} />
            <Flag clk={clk} a={top.x + 14} top={top.y - h - 18} fill={game.club.primary} stroke={game.club.secondary} />
          </>}
        </G>
      ),
    };
  });

  // ---------- office district (real ownership only; one building per office) ----------
  const officeNodes = OFFICE_PLOTS.map((o) => {
    const owned = ownsOffice(game, o.key);
    const h = owned ? officeHeight(o.key, o.w, o.d) : 2;
    hit(o.x, o.y, o.w, o.d, h + 12, () => cb.current.onOffice?.(o.key));
    const top = project(o.x + o.w / 2, o.y + o.d / 2);
    anchors[`office-${o.key}`] = { x: top.x, y: top.y, h };
    const name = OFFICES.find(x => x.key === o.key)!.name;
    return { depth: o.x + o.y, node: owned
      ? <G key={`office-${o.key}`}><OfficeBuilding k={o.key} x={o.x} y={o.y} w={o.w} d={o.d} crest={game.club.crest} primary={game.club.primary} secondary={game.club.secondary} detail={detail} clk={clk} /></G>
      : <OfficeLot key={`office-${o.key}`} x={o.x} y={o.y} w={o.w} d={o.d} name={name.replace(' Office', '').replace('Club ', '')} ready={!officeReason(game, o.key)} detail={detail} /> };
  });
  anchors['office-recruitment'] = anchors.recruitment;

  // ---------- academy (only when department unlocked; grows with its real teams) ----------
  const academyNode = state.academyBuilt ? (() => {
    const a = ACADEMY_PLOT, top = project(a.x + a.w / 2, a.y + a.d / 2);
    const ah = [0, 20, 22, 26, 46][stages.academy];
    hit(stages.academy >= 3 ? a.x - 2.4 : a.x, a.y, stages.academy >= 3 ? a.w + 2.4 : a.w, a.d, ah + 6, () => cb.current.onAcademy?.());
    anchors.academy = { x: top.x, y: top.y, h: ah };
    return {
      depth: a.x + a.y,
      node: <G key="academy"><AcademyArt x={a.x} y={a.y} w={a.w} d={a.d} tier={stages.academy} primary={game.club.primary} detail={detail} /></G>,
    };
  })() : null;

  // ---------- senior stadium ----------
  const O = SENIOR_ORIGIN, st = game.stadium;
  const opponentColor = state.phase !== 'quiet' ? nextOpponent(game).color : CHALK;
  const forecastCap = state.phase === 'arriving' ? Math.max(1, matchdayForecast(game).capacity) : 1;
  const fill = state.phase === 'quiet' ? 0 : state.report ? Math.min(1, state.report.attendance / Math.max(1, state.report.capacity)) : Math.min(1, state.attendance / forecastCap);
  const stadiumNodes: { depth: number; node: React.ReactNode }[] = [];
  if (!state.stadiumBuilt) {
    hit(O.x - 1.2, O.y - 1.2, 8.4, 10.4, 20, () => cb.current.onBuildStadium?.());
    const c = project(O.x + 3, O.y + 4);
    stadiumNodes.push({ depth: O.x + O.y, node: (
      <G key="site">
        <Polygon points={quad(O.x - 1.2, O.y - 1.2, 8.4, 10.4)} fill="#D9C99E" opacity={0.55} stroke={NAVY} strokeOpacity={0.4} strokeDasharray="5,4" />
        {[[O.x - 1.2, O.y - 1.2], [O.x + 7.2, O.y - 1.2], [O.x - 1.2, O.y + 9.2], [O.x + 7.2, O.y + 9.2]].map(([x, y], i) => {
          const s = project(x, y);
          return <G key={i}><Line x1={s.x} y1={s.y} x2={s.x} y2={s.y - 12} stroke="#FF8A3D" strokeWidth={1.6} /><Polygon points={`${s.x},${s.y - 12} ${s.x + 6},${s.y - 10} ${s.x},${s.y - 8}`} fill="#FF8A3D" /></G>;
        })}
        <Tag x={c.x} y={c.y} text="Senior ground site" fs={fs} dark={false} />
      </G>
    ) });
  } else {
    const o = project(O.x, O.y), c = project(O.x + 3, O.y + 4);
    hit(O.x, O.y, 6, 8, 4, () => cb.current.onStadium?.());
    const stand = (k: StandKey) => {
      const lv = state.stands[k];
      const horiz = k === 'north' || k === 'south';
      const growth = standGeometry(lv);
      const dep = growth.depth;
      const [x, y, w, d] = k === 'north' ? [O.x, O.y - 0.2 - dep, 6, dep] : k === 'south' ? [O.x, O.y + 8.2, 6, dep]
        : k === 'west' ? [O.x - 0.2 - dep, O.y, dep, 8] : [O.x + 6.2, O.y, dep, 8];
      if (lv <= 0) {
        hit(x, y, w, d, 6, () => cb.current.onStadium?.(k));
        return { depth: x + y + w + d, node: <Polygon key={k} points={quad(x, y, w, d)} fill="none" stroke={CHALK} strokeOpacity={0.8} strokeDasharray="4,3" strokeWidth={1} /> };
      }
      const tiers = growth.tiers, td = dep / tiers, hs = growth.tierHeight;
      // tier 0 hugs the pitch; outer tiers rise.
      const tierRect = (t: number): [number, number, number, number] => k === 'north' ? [x, y + dep - (t + 1) * td, w, td]
        : k === 'south' ? [x, y + t * td, w, td] : k === 'west' ? [x + dep - (t + 1) * td, y, td, d] : [x + t * td, y, td, d];
      const order = Array.from({ length: tiers }, (_, t) => t);
      if (k === 'north' || k === 'west') order.reverse();
      const totalH = tiers * hs;
      hit(x, y, w, d, totalH + (k === 'north' && st.vip > 0 ? 30 : 8), () => cb.current.onStadium?.(k));
      const fans: React.ReactNode[] = [];
      const nFans = Math.round(Math.min(12, 3 + lv * 2) * fill);
      for (let i = 0; i < nFans; i++) {
        const t = i % tiers, [tx, ty, tw, tdd] = tierRect(t), u = ((Math.floor(i / tiers) + 0.5) / Math.ceil(nFans / tiers)) * 0.9 + 0.05;
        const p = horiz ? project(tx + u * tw, ty + tdd / 2) : project(tx + tw / 2, ty + u * tdd);
        fans.push(<Fan key={i} clk={clk} i={i} cx={p.x} cy={p.y - (t + 1) * hs - 1.6} fill={i % 3 === 0 ? game.club.primary : CROWD[(i * 7) % CROWD.length]} />);
      }
      const lab = project(x + w / 2, y + d / 2);
      return {
        depth: x + y + w + d,
        node: (
          <G key={k}>
            {order.map((t) => { const [tx, ty, tw, tdd] = tierRect(t); return <G key={t}>
              <Box x={tx} y={ty} w={tw} d={tdd} h={(t + 1) * hs} wall="#D8CFB6" roof={t % 2 ? game.club.secondary : game.club.primary} />
              {stages.stands[k] >= 2 && detail && <SeatRows x={tx} y={ty} w={tw} d={tdd} z={(t + 1) * hs}
                horiz={horiz} color={t % 2 ? game.club.primary : CHALK} level={lv} tierIndex={t} />}
            </G>; })}
            {fans}
            {detail && stages.stands[k] >= 1 && (() => {
              const [fx, fy, fw, fd] = tierRect(0);
              return <StandFrontage x={fx} y={fy} w={fw} d={fd} z={hs} horiz={horiz} inward={k} />;
            })()}
            {stages.stands[k] >= 2 && (() => {
              const top = project(x + w / 2, y + d / 2);
              return <G><Line x1={top.x} y1={top.y - totalH} x2={top.x} y2={top.y - totalH - 20} stroke={NAVY} strokeWidth={1.1} />
                <Flag clk={clk} a={top.x} top={top.y - totalH - 20} fill={game.club.primary} stroke={game.club.secondary} /></G>;
            })()}
            {stages.stands[k] >= 3 && (() => {
              // Cantilever roof over the outer tier from stage 3 (6+ levels on this stand).
              const [rx, ry, rw, rd] = tierRect(tiers - 1);
              return <G>
                <Box x={rx - (horiz ? 0.1 : 0)} y={ry - (horiz ? 0 : 0.1)} w={rw + (horiz ? 0.2 : 0)} d={rd + (horiz ? 0 : 0.2)} h={1.2} z={totalH + 6} wall="#C9CFD9" roof={stages.stands[k] >= 4 ? '#E9EEF5' : '#C9CFD9'} />
                {detail && [0.2, 0.5, 0.8].map((f, i) => {
                  const p = horiz ? project(rx + rw * f, ry + rd / 2) : project(rx + rw / 2, ry + rd * f);
                  return <Line key={`canopy-post-${i}`} x1={p.x} y1={p.y - totalH} x2={p.x} y2={p.y - totalH - 6}
                    stroke="#5B6478" strokeWidth={0.8} />;
                })}
              </G>;
            })()}
          </G>
        ),
      };
    };
    if (st.vip > 0) {
      // VIP can be bought after four levels on ANY stand: North need not exist.
      const north = standGeometry(state.stands.north);
      const yN = O.y - 0.2 - north.depth - 0.7;
      const height = north.tiers * north.tierHeight + 8 + Math.log2(st.vip + 1) * 3;
      const p = project(O.x + 3, yN + 0.35);
      hit(O.x + 1.8, yN, 2.4, 0.7, height, () => cb.current.onStadium?.('vip'));
      list[list.length - 1].depth += 50;
      stadiumNodes.push({ depth: O.x + O.y + 60, node: <G key="vip">
        <Box x={O.x + 1.8} y={yN} w={2.4} d={0.7} h={height} wall={NAVY} roof={GOLD} />
        <Polygon points={[P(O.x + 1.9, yN + 0.7, height * 0.35), P(O.x + 4.1, yN + 0.7, height * 0.35), P(O.x + 4.1, yN + 0.7, height - 3), P(O.x + 1.9, yN + 0.7, height - 3)].join(' ')} fill="#8FD3F0" opacity={0.85} />
      </G> });
    }
    const n = stand('north'), wv = stand('west'), e = stand('east'), sv = stand('south');
    const stewards = state.phase === 'quiet' ? 0 : Math.min(6, st.staff);
    stadiumNodes.push(n, wv, { depth: O.x + O.y + 7, node: (
      <G key="senior-field">
        <Polygon points={quad(O.x - 0.6, O.y - 0.6, 7.2, 9.2)} fill="#C9D7B0" />
        {Array.from({ length: 8 }).map((_, i) => <Polygon key={i} points={quad(O.x, O.y + i, 6, 1)} fill={i % 2 ? '#2E7F45' : TURF} />)}
        <Polygon points={quad(O.x + 0.3, O.y + 0.3, 5.4, 7.4)} fill="none" stroke={CHALK} strokeWidth={1.4} />
        <Ellipse cx={c.x} cy={c.y} rx={24} ry={12} fill="none" stroke={CHALK} strokeWidth={1.4} />
        <Line x1={project(O.x + 0.3, O.y + 4).x} y1={project(O.x + 0.3, O.y + 4).y} x2={project(O.x + 5.7, O.y + 4).x} y2={project(O.x + 5.7, O.y + 4).y} stroke={CHALK} strokeWidth={1.4} />
        <PitchMarkings ox={O.x} oy={O.y} />
        <AdBoards ox={O.x} oy={O.y} primary={game.club.primary} secondary={game.club.secondary} />
        {state.phase !== 'quiet' && Array.from({ length: 10 }).map((_, i) => (
          <Mover key={`sp${i}`} clk={clk} i={i} id={-(900 + i)} ox={o.x} oy={o.y} r={2.6}
            color={i < 5 ? game.club.primary : opponentColor} stroke={i < 5 ? game.club.secondary : NAVY} />
        ))}
        {state.phase !== 'quiet' && <Ball clk={clk} ox={o.x} oy={o.y} ids={Array.from({ length: 10 }, (_, i) => -(900 + i))} />}
        {Array.from({ length: stewards }).map((_, i) => <Steward key={i} clk={clk} i={i} ox={o.x} oy={o.y} />)}
      </G>
    ) }, e, sv);
    if (stages.stadium >= 3) {
      // Corners close into a bowl where both neighbouring stands are actually built.
      const g = (k: StandKey) => ({ lv: state.stands[k], ...standGeometry(state.stands[k]) });
      const N = g('north'), S = g('south'), Ea = g('east'), Wd = g('west');
      const hOf = (a: typeof N) => a.tiers * a.tierHeight;
      const corners: [typeof N, typeof N, number, number, number, number][] = [
        [N, Wd, O.x - 0.2 - Wd.depth, O.y - 0.2 - N.depth, Wd.depth, N.depth],
        [N, Ea, O.x + 6.2, O.y - 0.2 - N.depth, Ea.depth, N.depth],
        [S, Wd, O.x - 0.2 - Wd.depth, O.y + 8.2, Wd.depth, S.depth],
        [S, Ea, O.x + 6.2, O.y + 8.2, Ea.depth, S.depth],
      ];
      corners.forEach(([a, b, x, y, w, d], i) => {
        if (a.lv <= 0 || b.lv <= 0) return;
        stadiumNodes.push({ depth: x + y + w + d - 0.01, node: <CornerFill key={`corner${i}`} x={x} y={y} w={w} d={d} h={Math.min(hOf(a), hOf(b))} primary={game.club.primary} /> });
      });
      const last = game.league.reports[game.league.reports.length - 1];
      const ne = corners[1];
      const neH = ne[0].lv > 0 && ne[1].lv > 0 ? Math.min(hOf(ne[0]), hOf(ne[1])) : 0;
      stadiumNodes.push({ depth: ne[2] + ne[3] + ne[4] + ne[5], node: <BigScreen key="screen" x={ne[2] + Math.max(0, ne[4] - 1.8) / 2} y={ne[3] + ne[5] / 2} z={neH}
        primary={game.club.primary} text={last ? `${game.club.shortName} ${last.gf}–${last.ga}` : game.club.shortName} /> });
    }
    if (stages.stadium >= 4) {
      const span = Math.max(standGeometry(state.stands.west).depth, standGeometry(state.stands.east).depth) + 1.2;
      stadiumNodes.push({ depth: O.x + O.y + 400, node: <Arch key="arch" ox={O.x} oy={O.y} span={span} height={70} /> });
    }
    anchors.stadium = { x: c.x, y: c.y, h: 30 };
    for (const k of STANDS) { const g2 = standGeometry(state.stands[k]); const m = k === 'north' ? project(O.x + 3, O.y - g2.depth / 2) : k === 'south' ? project(O.x + 3, O.y + 8.2 + g2.depth / 2) : k === 'west' ? project(O.x - g2.depth / 2, O.y + 4) : project(O.x + 6.2 + g2.depth / 2, O.y + 4); anchors[k] = { x: m.x, y: m.y, h: g2.tiers * g2.tierHeight }; }
    if (stages.floodlights) {
      const maxD = Math.max(...STANDS.map(k => standGeometry(state.stands[k]).depth)) + 0.6;
      const mast = 52 + Math.max(...STANDS.map(k => standGeometry(state.stands[k]).tiers * standGeometry(state.stands[k]).tierHeight));
      const masts = [[O.x - maxD, O.y - maxD, 1, 0], [O.x + 6 + maxD, O.y - maxD, -1, 0.5], [O.x - maxD, O.y + 8 + maxD, 1, 0.5], [O.x + 6 + maxD, O.y + 8 + maxD, -1, 9]] as const;
      masts.forEach(([fx, fy, face, dep], i) =>
        stadiumNodes.push({ depth: fx + fy + dep, node: <Floodlight key={`fl${i}`} x={fx} y={fy} h={mast} facing={face} /> }));
      if (state.phase !== 'quiet') {
        const lamps = masts.map(([fx, fy]) => { const p = project(fx, fy); return { x: p.x, y: p.y - mast }; });
        stadiumNodes.push({ depth: O.x + O.y + 7.01, node: <Beams key="beams" lamps={lamps} target={c} /> });
      }
    }
  }

  // ---------- services (only real ownership builds; empty lots are quiet build sites) ----------
  const serviceNodes: { depth: number; node: React.ReactNode }[] = [];
  for (const base of SERVICE_PLOTS) {
    const sp = { ...base };
    const lv = st[sp.key];
    if (sp.key === 'parking' && lv > 0) {
      if (lay) Object.assign(sp, lay.parking);
      else sp.d += Math.log2(lv + 1) * 0.8;
    }
    const top = project(sp.x + sp.w / 2, sp.y + sp.d / 2);
    if (sp.key === 'parking') {
      hit(sp.x, sp.y, sp.w, sp.d, stages.parking >= 4 ? 14 : 8, () => cb.current.onStadium?.('parking'));
      anchors.parking = { x: top.x, y: top.y, h: 10 };
      if (!lv) { serviceNodes.push({ depth: sp.x + sp.y, node: <Plot key="parking" x={sp.x} y={sp.y} w={sp.w} d={sp.d} fs={fs * 0.9} label={detail ? 'Parking' : undefined} /> }); continue; }
      const shown = Math.min(24, state.cars);
      serviceNodes.push({ depth: sp.x + sp.y, node: (
        <G key="parking">
          <ParkingArt x={sp.x} y={sp.y} w={sp.w} d={sp.d} tier={stages.parking} spaces={state.parkingSpaces} />
          {Array.from({ length: shown }).map((_, i) => (
            <Box key={i} x={sp.x + 0.5 + (i % 8) * 0.9} y={sp.y + 0.3 + Math.floor(i / 8) * 0.9} w={0.55} d={0.45} h={4} wall={CAR_COLORS[i % CAR_COLORS.length]} roof={CHALK} />
          ))}
          {stages.parking >= 4 && <ParkingDeck x={sp.x} y={sp.y} w={sp.w} d={sp.d} />}
        </G>
      ) });
      continue;
    }
    const tier = stages[sp.key as 'shop' | 'food'] ?? 0;
    const h = lv ? (sp.key === 'shop' ? [0, 12, 10, 13, 18][tier] : sp.key === 'food' ? [0, 9, 7, 11, 15][tier] : 8 + Math.log2(lv + 1) * 5) : 0;
    hit(sp.x, sp.y, sp.w, sp.d, h + 12, () => cb.current.onStadium?.(sp.key));
    anchors[sp.key] = { x: top.x, y: top.y, h };
    if (!lv) { serviceNodes.push({ depth: sp.x + sp.y, node: <Plot key={sp.key} x={sp.x} y={sp.y} w={sp.w} d={sp.d} fs={fs * 0.85} label={s0 > 0.7 ? sp.label : undefined} /> }); continue; }
    serviceNodes.push({ depth: sp.x + sp.y, node: (
      <G key={sp.key}>
        <Polygon points={quad(sp.x - 0.2, sp.y - 0.1, sp.w + 0.6, sp.d + 0.4)} fill={NAVY} opacity={0.12} />
        {sp.key === 'marketing' ? <>
          <Box x={sp.x + 0.4} y={sp.y + 0.9} w={0.15} d={0.15} h={h + 6} wall={NAVY} roof={NAVY} />
          <Box x={sp.x + 1.4} y={sp.y + 0.9} w={0.15} d={0.15} h={h + 6} wall={NAVY} roof={NAVY} />
          <Box x={sp.x + 0.1} y={sp.y + 0.8} w={1.8} d={0.25} h={10} z={h} wall={game.club.primary} roof={GOLD} />
        </> : sp.key === 'shop' ? <ShopArt x={sp.x} y={sp.y} w={sp.w} d={sp.d} tier={tier} primary={game.club.primary} secondary={game.club.secondary} />
          : sp.key === 'food' ? <FoodArt x={sp.x} y={sp.y} w={sp.w} d={sp.d} tier={tier} primary={game.club.primary} />
          : sp.key === 'toilets' || sp.key === 'staff' ? <ServiceBlock x={sp.x} y={sp.y} w={sp.w} d={sp.d} h={h} roof={SERVICE_ROOF[sp.key] ?? CORAL} kind={sp.key} detail={detail} />
          : <Box x={sp.x} y={sp.y} w={sp.w} d={sp.d} h={h} wall="#F6EBD3" roof={SERVICE_ROOF[sp.key] ?? CORAL} />}
      </G>
    ) });
  }

  // ---------- matchday traffic tied to real state ----------
  const moving: React.ReactNode[] = [];
  if (state.phase !== 'quiet' && state.stadiumBuilt) {
    if (state.phase === 'arriving' && state.cars > 0) {
      const n = Math.min(3, state.cars);
      for (let i = 0; i < n; i++) moving.push(lay
        ? <Arriver key={`a${i}`} clk={clk} i={i} n={n} color={CAR_COLORS[(i + 1) % CAR_COLORS.length]} x0={lay.cars.x0} x1={lay.cars.x1} y={lay.cars.lanes[i % 2]} />
        : <Arriver key={`a${i}`} clk={clk} i={i} n={n} color={CAR_COLORS[(i + 1) % CAR_COLORS.length]} x0={-26} x1={-10} y={19.2 + (i % 2) * 0.6} />);
    }
    const walkers = Math.min(8, Math.ceil(state.attendance / 60));
    const a = project(-10, 15), b = project(O.x + 3, O.y + 9);
    for (let i = 0; i < walkers; i++) moving.push(<Walker key={`w${i}`} clk={clk} i={i} color={i % 2 ? game.club.primary : CROWD[i % CROWD.length]}
      ax={state.phase === 'arriving' ? a.x : b.x} ay={state.phase === 'arriving' ? a.y : b.y} bx={state.phase === 'arriving' ? b.x : a.x} by={state.phase === 'arriving' ? b.y : a.y} />);
  }

  hits.current = list;

  // ---------- one-shot build feedback when a real level rises ----------
  const levels: Record<string, number> = {
    clubhouse: game.facilities.clubhouse, lockers: game.facilities.lockers, recruitment: game.facilities.recruitment, social: game.facilities.social,
    academy: academyLevel(game), ...Object.fromEntries(OFFICES.map(o => [`office-${o.key}`, ownsOffice(game, o.key) ? 1 : 0])), pitch: game.facilities.pitch, stadium: game.stadiumOwned ? 1 : 0,
    north: st.north, south: st.south, east: st.east, west: st.west, parking: st.parking, shop: st.shop, food: st.food, toilets: st.toilets, staff: st.staff, marketing: st.marketing,
  };
  const now = Date.now();
  if (seen.current) for (const k in levels) {
    const before = seen.current[k] ?? 0;
    if (levels[k] > before) {
      const tierChanged = Math.floor(Math.log2(levels[k] + 1)) !== Math.floor(Math.log2(before + 1)) || k === 'stadium' || k === 'pitch';
      pulses.current.push({ k, lv: levels[k], at: now, big: tierChanged });
    }
  }
  seen.current = levels;
  pulses.current = pulses.current.filter(p => now - p.at < 3000).slice(-6);
  const lastPitch = pitchPlot(Math.max(0, count - 1)), lp = project(lastPitch.x + 3, lastPitch.y + 4);
  anchors.pitch = { x: lp.x, y: lp.y, h: 6 };
  const pulseNodes = pulses.current.map(p => {
    const a = anchors[p.k];
    return a ? <BuildPulse key={`${p.k}-${p.lv}`} x={a.x} y={a.y} h={a.h} big={p.big} /> : null;
  });
  const garden = detail ? GARDEN_ACCENTS.map((t, i) => ({ depth: t.x + t.y, node: <IsometricSprite key={`garden${i}`} k={t.k} x={t.x} y={t.y} w={1} d={1} /> })) : [];
  const solids = [...garden, ...facNodes, ...officeNodes, ...(academyNode ? [academyNode] : []), ...stadiumNodes, ...serviceNodes].sort((p, q) => p.depth - q.depth);

  // ---------- ground plane ----------
  const officesOwned = OFFICE_PLOTS.filter(o => ownsOffice(game, o.key)).length;
  const cols = Math.min(FIELD_COLUMNS, Math.max(1, count)), rows = Math.max(1, Math.ceil(count / FIELD_COLUMNS));
  const landW = 20 + (cols - 1) * FIELD_STEP_X + FIELD_WIDTH + 3, landD = -DISTRICT_TOP + Math.max(20, (rows - 1) * FIELD_STEP_Y + 11);
  const trees: [number, number][] = lay ? lay.trees : [[-19, -8], [-14, -8.2], [-9.5, -8], [-2.5, -8], [11, -8], [-19.4, 13], [-19.6, 19], [-1.8, 20], [-3, 6]];

  const remaining = Math.max(0, Math.ceil(matchSeconds(game) - game.league.matchTimer));
  const status = state.phase === 'arriving' ? `Kick-off in ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`
    : state.phase === 'matchday' ? `Full time · ${state.attendance.toLocaleString()} attended` : state.stadiumBuilt ? 'Training day' : 'Grassroots ground';

  return (
    <View
      ref={camera.view as never}
      onLayout={camera.onLayout}
      accessibilityLabel={`${game.club.name} grounds. ${count} training fields, ${state.playerCount} players. Offices owned: ${OFFICES.filter(o => ownsOffice(game, o.key)).length} of ${OFFICES.length}, in the office quarter north of the clubhouse. Drag to pan, pinch to zoom, tap a building to see or buy it. Offices are also listed in Business, Training ground.`}
      style={{ width: W, height: H, borderRadius: 24, overflow: 'hidden', backgroundColor: '#BFDCC8', alignSelf: 'center' }}
    >
      <Svg pointerEvents="none" width={W} height={H} style={{ position: 'absolute' }}>
        <Defs>
          <RadialGradient id="vign" cx="50%" cy="35%" r="75%">
            <Stop offset="0" stopColor="#E9F1DC" stopOpacity={1} />
            <Stop offset="1" stopColor="#9FC4BD" stopOpacity={1} />
          </RadialGradient>
        </Defs>
        <Rect width={W} height={H} fill="url(#vign)" />
      </Svg>
      <View style={{ position: 'absolute', left: 0, top: 0, width: W, height: H }} {...camera.panHandlers}>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: -W / 2, top: -H / 2, width: W * 2, height: H * 2 }, camera.style]}>
          <Svg width={W * 2} height={H * 2} viewBox={`${vp.x} ${vp.y} ${vp.width} ${vp.height}`}>
            <MapLabels.Provider value={labels}>
            {lay ? <GroundPlaneV2 lay={lay} officesOwned={officesOwned} primary={game.club.primary} secondary={game.club.secondary} detail={detail} /> : <>
              <Polygon points={quad(-20, DISTRICT_TOP, landW, landD)} fill="#CFE3B4" />
              <Polygon points={[P(-20, DISTRICT_TOP + landD), P(-20 + landW, DISTRICT_TOP + landD), P(-20 + landW, DISTRICT_TOP + landD, -12), P(-20, DISTRICT_TOP + landD, -12)].join(' ')} fill="#8FB070" />
              <Polygon points={[P(-20 + landW, DISTRICT_TOP), P(-20 + landW, DISTRICT_TOP + landD), P(-20 + landW, DISTRICT_TOP + landD, -12), P(-20 + landW, DISTRICT_TOP, -12)].join(' ')} fill="#6E9156" />
              {/* Office quarter: paved plaza, street between rows and a link path to the clubhouse road */}
              {officesOwned > 0 && <Polygon points={quad(-19, -17.4, 30, 7.6)} fill="#DCD3BC" opacity={0.55} />}
              {officesOwned > 0 ? <Polygon points={quad(-19, -13.6, 21, 0.8)} fill="#C7BDA3" /> : <Polygon points={quad(-19, -13.6, 21, 0.8)} fill="#B9D59F" />}
              <Polygon points={quad(2.9, -17.2, 0.9, 8.2)} fill="#C7BDA3" />
              <Polygon points={quad(-2.6, -9.6, 1.4, 7.4)} fill="#E8DDBF" />
              <Polygon points={quad(-20, -2.2, landW, 1.2)} fill="#E8DDBF" />
              <Polygon points={quad(-2.6, -1, 1.4, landD - 8)} fill="#E8DDBF" />
              <Polygon points={quad(-27, 19, 26, 1.6)} fill="#4A5163" />
            </>}
            {pitchNodes}
            {s0 > 0.3 && trees.map(([x, y], i) => {
              const p = project(x, y);
              return <G key={`t${i}`}><Ellipse cx={p.x} cy={p.y} rx={5} ry={2.5} fill={NAVY} opacity={0.15} /><Rect x={p.x - 1} y={p.y - 8} width={2} height={8} fill="#6B4F2E" /><TreeTop clk={clk} i={i} a={p.x} b={p.y} /></G>;
            })}
            {solids.map((s) => s.node)}
            {moving}
            {managerProto && game.mgr && (() => {
              const m = game.mgr;
              const stall = (MGR_STALLS as readonly string[]).indexOf(m.pos);
              const a = stall >= 0 ? anchors.shop ?? anchors.pitch : anchors.pitch;
              if (!a) return null;
              const target = stall >= 0 ? { x: a.x + (stall - 1) * 12, y: a.y + 6 } : { x: a.x - 6, y: a.y + 2 };
              return <ManagerFigure target={target} color={game.club.primary} trim={game.club.secondary} working={game.activeSeconds >= m.arriveAt} />;
            })()}
            {pulseNodes}
            </MapLabels.Provider>
          </Svg>
        </Animated.View>
      </View>

      <View pointerEvents="none" style={{ position: 'absolute', top: 10, left: 10, backgroundColor: '#14213DE8', borderRadius: 12, paddingHorizontal: 11, paddingVertical: 6, maxWidth: W - 20 }}>
        <Text style={{ color: GOLD, fontFamily: 'Inter_700Bold', fontSize: textSize(9), letterSpacing: 1.4 }}>
          {count} FIELD{count === 1 ? '' : 'S'} · {state.playerCount} PLAYERS · {state.coachCount} COACHES
        </Text>
        <Text numberOfLines={1} style={{ color: '#FFF8EC', fontFamily: 'Inter_700Bold', fontSize: 13 }}>{status}</Text>
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: 10, right: 10, bottom: W < 420 ? 98 : 100, alignItems: 'flex-end' }}>
        <Text style={{ color: NAVY, fontFamily: 'Inter_600SemiBold', fontSize: textSize(11), backgroundColor: '#FFFBF0D9', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 3, overflow: 'hidden', textAlign: 'right' }}>Drag to explore · pinch to zoom · tap to upgrade</Text>
      </View>
      <View style={{ position: 'absolute', right: 8, bottom: 48, flexDirection: 'row', backgroundColor: '#14213DE8', borderRadius: 16 }}>
        <CtlButton icon="remove" label="Zoom out" onPress={() => camera.zoomBy(1 / 1.5)} />
        <CtlButton icon="add" label="Zoom in" onPress={() => camera.zoomBy(1.5)} />
        <CtlButton icon="home-outline" label="Home view" onPress={() => camera.set(homeCam)} />
        <CtlButton icon="scan-outline" label="Show whole club" onPress={() => camera.set(fitCamera(bounds, W, H))} />
      </View>
      {state.report && <FloatMoney key={state.report.id} id={state.report.id} amount={state.report.net} />}
    </View>
  );
}

/** A grouped run of real training fields (count > 1). Exact range and count, tap to zoom in. */
function District({ pl, fs, hit, zoomTo, groups, turf }: { pl: PitchPlot; groups: PitchGroup[]; turf: [string, string]; fs: number; hit: (x: number, y: number, w: number, d: number, h: number, act: () => void) => void; zoomTo: (b: Bounds) => void }) {
  const b = plotBounds(pl.x, pl.y, pl.w, pl.d);
  hit(pl.x, pl.y, pl.w, pl.d, 10, () => zoomTo(b));
  const cols = Math.min(FIELD_COLUMNS, pl.count);
  const rows = Math.ceil(pl.count / FIELD_COLUMNS);
  const fullRows = Math.floor(pl.count / FIELD_COLUMNS), rem = pl.count % FIELD_COLUMNS;
  const c = project(pl.x + pl.w / 2, pl.y + pl.d / 2);
  return (
    <G>
      <Polygon points={quad(pl.x - 0.5, pl.y - 0.5, pl.w + 1, pl.d + 1)} fill="#E8DDBF" />
      {Array.from({ length: cols }).map((_, i) => {
        const colRows = fullRows + (i < rem ? 1 : 0);
        const d = (colRows - 1) * FIELD_STEP_Y + 8;
        return <Polygon key={i} points={quad(i * FIELD_STEP_X, pl.y, FIELD_WIDTH, d)} fill={turf[i % 2]} stroke={CHALK} strokeWidth={1} />;
      })}
      {rows <= 24 && Array.from({ length: rows - 1 }).map((_, r) => (
        <Polygon key={`r${r}`} points={quad(0, pl.y + r * FIELD_STEP_Y + 8, pl.w, FIELD_STEP_Y - 8)} fill="#E8DDBF" />
      ))}
      <Tag x={c.x} y={c.y} text={districtTitle(groups)} fs={fs * 1.1} />
      <Tag x={c.x} y={c.y + fs * 2} text={`${pl.count.toLocaleString()} fields · ${groups.reduce((n, g) => n + g.count, 0).toLocaleString()} players · tap to zoom`} fs={fs * 0.9} dark={false} />
      {deptSummary(groups).map((d, i, all) => {
        const cx = c.x + (i - (all.length - 1) / 2) * fs * 2.2;
        return <Ellipse key={d} cx={cx} cy={c.y - fs * 2.4} rx={fs * 0.7} ry={fs * 0.7} fill={DEPT_COLORS[d]} stroke={CHALK} strokeWidth={1.2} />;
      })}
    </G>
  );
}

const deptSummary = (groups: PitchGroup[]) => [...new Set(groups.map(g => g.department))];
function districtTitle(groups: PitchGroup[]) {
  const d = deptSummary(groups);
  if (!d.length) return 'Open training fields';
  if (d.length === 1) return `${DEPT_SHORT[d[0]]} training ground`;
  return d.length === 2 ? `${DEPT_SHORT[d[0]]} & ${DEPT_SHORT[d[1]]} fields` : `${DEPT_SHORT[d[0]]} – ${DEPT_SHORT[d[d.length - 1]]} fields`;
}

const rq = (r: WorldRect) => quad(r.x, r.y, r.w, r.d);
/** TF-A-02 (grounds.layoutV2): the same ground plane, with every road, path and lot inside the land. */
function GroundPlaneV2({ lay, officesOwned, primary, secondary, detail }: { lay: ReturnType<typeof groundsLayoutV2>; officesOwned: number; primary: string; secondary: string; detail: boolean }) {
  const { land, road } = lay;
  const x1 = land.x + land.w, y1 = land.y + land.d;
  return (
    <G>
      <Polygon points={rq(land)} fill="#CFE3B4" />
      <Polygon points={[P(land.x, y1), P(x1, y1), P(x1, y1, -12), P(land.x, y1, -12)].join(' ')} fill="#8FB070" />
      <Polygon points={[P(x1, land.y), P(x1, y1), P(x1, y1, -12), P(x1, land.y, -12)].join(' ')} fill="#6E9156" />
      {/* Office quarter: paved plaza, street between rows and a link path to the clubhouse road */}
      {officesOwned > 0 && <Polygon points={rq(lay.plaza)} fill="#DCD3BC" opacity={0.55} />}
      <Polygon points={rq(lay.officeStreet)} fill={officesOwned > 0 ? '#C7BDA3' : '#B9D59F'} />
      <Polygon points={rq(lay.officeLink)} fill="#C7BDA3" />
      {lay.paths.map((r, i) => <Polygon key={i} points={rq(r)} fill="#E8DDBF" />)}
      {/* Access road: a driveway from the gate at the land's west edge to the promenade. */}
      <Polygon points={rq(road)} fill="#4A5163" />
      {detail && <Polygon points={quad(road.x + 0.6, road.y + road.d / 2 - 0.04, road.w - 1.2, 0.08)} fill="#E8DDBF" opacity={0.55} />}
      <Entrance x={lay.entrance.x} y0={lay.entrance.y0} y1={lay.entrance.y1} primary={primary} secondary={secondary} detail={detail} />
    </G>
  );
}
