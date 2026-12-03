/**
 * V0 SPIKE (branch claude/visual-grounds only, never in normal navigation): Skia renderer for the baked A + C
 * catalog. Real timeline saves -> buildLayout() -> exact K/P/S recolour (RuntimeEffect, one pre-tint per palette)
 * -> one recorded Picture for the static world + one Atlas for flags and figures -> pan/pinch (RNGH 3.3, UI thread).
 * Read-only: the save fixtures are parsed with parseSave() and never written anywhere.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import {
  Atlas, BlendMode, Canvas, FilterMode, Group, MipmapMode, Picture, Skia, TileMode, createPicture, loadData,
  useRSXformBuffer, useRectBuffer, type SkCanvas, type SkFont, type SkImage, type SkPicture, type SkRect,
} from '@shopify/react-native-skia';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useLocalSearchParams } from 'expo-router';
import { useDerivedValue, useFrameCallback, useSharedValue, runOnJS } from 'react-native-reanimated';
import { parseSave, type Game } from '@/game/engine';
import { project } from '@/game/grounds';
import { SPRITE_SOURCES } from '@/components/grounds-v2/spriteSources';
import { MANIFEST, buildLayout, type ActorEntry, type FlagEntry, type Layout, type SpriteEntry, type Vec } from '@/components/grounds-v2/layout';
import s10m from '@/components/grounds-v2/fixtures/state-10min.json';
import s1h from '@/components/grounds-v2/fixtures/state-1h.json';
import s10h from '@/components/grounds-v2/fixtures/state-10h.json';
import s100h from '@/components/grounds-v2/fixtures/state-100h.json';

const FIXTURES = { '10min': s10m, '1h': s1h, '10h': s10h, '100h': s100h } as const;
type FixtureKey = keyof typeof FIXTURES;
const NAVY = '#14213D', CHALK = '#FFFBF0', GOLD = '#F4C430';
const DEPT = ['#F4C430', '#FF8A3D', '#E4482F', '#4F7CFF', '#14213D'];

/* ---------- exact recolour: out = K + p*(P-K) + s*(S-K) (premultiplied) ---------- */
const TINT_SKSL = `
uniform shader K; uniform shader P; uniform shader S; uniform float3 pc; uniform float3 sc;
half4 main(float2 xy) {
  half4 k = K.eval(xy); half4 p = P.eval(xy); half4 s = S.eval(xy);
  half3 c = k.rgb + half3(pc) * (p.rgb - k.rgb) + half3(sc) * (s.rgb - k.rgb);
  return half4(clamp(c, half3(0), half3(k.a)), k.a);
}`;
const hex3 = (h: string) => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
function triCol(c: string | string[] | null | undefined, p: string, s: string): string {
  if (!c) return '#000000';
  if (typeof c === 'string') return c;
  const K = hex3(c[0]), P = hex3(c[1]), S = hex3(c[2]), pp = hex3(p), ss = hex3(s);
  return '#' + [0, 1, 2].map(i => Math.round(Math.max(0, Math.min(1, K[i] + pp[i] * (P[i] - K[i]) + ss[i] * (S[i] - K[i]))) * 255).toString(16).padStart(2, '0')).join('');
}

type Assets = { images: Record<string, SkImage>; font: SkFont | null; loadMs: number; bytes: number };
async function loadAssets(files: string[]): Promise<Assets> {
  const t0 = Date.now(), images: Record<string, SkImage> = {};
  await Promise.all(files.map(async f => { const img = await loadData(SPRITE_SOURCES[f], d => Skia.Image.MakeImageFromEncoded(d)); if (img) images[f] = img; }));
  const tf = await loadData(require('@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf'), d => Skia.Typeface.MakeFreeTypeFaceFromData(d));
  return { images, font: tf ? Skia.Font(tf, 24) : null, loadMs: Date.now() - t0, bytes: 0 };
}

const effect = () => Skia.RuntimeEffect.Make(TINT_SKSL);
function tintInto(c: SkCanvas, K: SkImage, P: SkImage | undefined, S: SkImage | undefined, p: string, s: string, dx: number, dy: number) {
  const eff = effect(); if (!eff) { c.drawImage(K, dx, dy); return; }
  const m = Skia.Matrix(); m.translate(dx, dy);
  const sh = (img: SkImage) => img.makeShaderOptions(TileMode.Decal, TileMode.Decal, FilterMode.Nearest, MipmapMode.None, m);
  const paint = Skia.Paint();
  paint.setShader(eff.makeShaderWithChildren([...hex3(p), ...hex3(s)], [sh(K), sh(P ?? K), sh(S ?? K)]));
  c.drawRect(Skia.XYWHRect(dx, dy, K.width(), K.height()), paint);
}
/** One pre-tint per palette into an offscreen surface (shared across threads via makeNonTextureImage). */
/* Native: GPU offscreen. Web: CPU raster (every CanvasKit offscreen would open its own WebGL context). */
const offscreen = (w: number, h: number) => (Platform.OS === 'web' ? Skia.Surface.Make(w, h) : Skia.Surface.MakeOffscreen(w, h));
function tintImage(K: SkImage, P: SkImage | undefined, S: SkImage | undefined, p: string, s: string): SkImage {
  const surf = offscreen(K.width(), K.height());
  if (!surf) return K;
  tintInto(surf.getCanvas(), K, P, S, p, s, 0, 0);
  surf.flush();
  return surf.makeImageSnapshot().makeNonTextureImage() ?? K;
}

/* ---------- vector parts (crest, text) ---------- */
function crestPath(shape: string, cx: number, cy: number, r: number) {
  const p = Skia.PathBuilder.Make();
  if (shape === 'round') p.addCircle(cx, cy, r);
  else if (shape === 'diamond') { p.moveTo(cx, cy - r); p.lineTo(cx + r, cy); p.lineTo(cx, cy + r); p.lineTo(cx - r, cy); p.close(); }
  else { p.moveTo(cx - r * 0.82, cy - r * 0.9); p.lineTo(cx + r * 0.82, cy - r * 0.9); p.lineTo(cx + r * 0.82, cy - r * 0.05); p.quadTo(cx + r * 0.8, cy + r * 0.7, cx, cy + r); p.quadTo(cx - r * 0.8, cy + r * 0.7, cx - r * 0.82, cy - r * 0.05); p.close(); }
  return p.build();
}
function drawVec(c: SkCanvas, v: Vec, gx: number, gy: number, club: { primary: string; secondary: string; crest: string; short: string }, font: SkFont | null) {
  if (v.k === 'flag') return;
  const [a, b, cc, d, e, f] = v.m;
  c.save(); c.translate(gx, gy); c.concat(Skia.Matrix([a, cc, e, b, d, f, 0, 0, 1]));
  if (v.k === 'crest') {
    const path = crestPath(club.crest, v.cx, v.cy, v.r), fill = Skia.Paint(); fill.setColor(Skia.Color(club.primary)); fill.setAntiAlias(true);
    c.drawPath(path, fill);
    const st = Skia.Paint(); st.setColor(Skia.Color(club.secondary)); st.setStyle(1); st.setStrokeWidth(v.r * 0.16); st.setAntiAlias(true); c.drawPath(path, st);
    c.save(); c.clipPath(path, 1, true);
    const sec = Skia.Paint(); sec.setColor(Skia.Color(club.secondary)); c.drawRect(Skia.XYWHRect(v.cx - v.r, v.cy - v.r * 0.12, v.r * 2, v.r * 0.26), sec); c.drawCircle(v.cx, v.cy - v.r * 0.42, v.r * 0.2, sec);
    c.restore();
  } else if (font) {
    const txt = v.txt === '{club}' ? club.short.toUpperCase() : v.txt, size = v.size;
    c.scale(1 / 24, 1 / 24);
    const w = font.getTextWidth(txt) * size, paint = Skia.Paint(); paint.setColor(Skia.Color(triCol(v.col, club.primary, club.secondary))); paint.setAntiAlias(true);
    c.scale(size, size);
    const x = v.align === 'center' ? v.u * 24 / size - w / size / 2 : v.u * 24 / size;
    c.drawText(txt, x, v.v * 24 / size + 8.5, paint, font);
  }
  c.restore();
}

/* ---------- atlas for flags + figures ---------- */
type AtlasCell = { rect: SkRect; ox: number; oy: number; s: number };
function buildAtlas(entries: { K: SkImage; P?: SkImage; S?: SkImage; p: string; s: string; ox: number; oy: number; scale: number }[]) {
  const W = 2048; let x = 0, y = 0, row = 0; const cells: AtlasCell[] = [];
  const pos = entries.map(e => { const w = e.K.width(), h = e.K.height(); if (x + w > W) { x = 0; y += row + 2; row = 0; } const r = { x, y }; x += w + 2; row = Math.max(row, h); return r; });
  const H = y + row + 2;
  const surf = offscreen(W, Math.max(1, H));
  if (!surf) return null;
  entries.forEach((e, i) => { tintInto(surf.getCanvas(), e.K, e.P, e.S, e.p, e.s, pos[i].x, pos[i].y); cells.push({ rect: Skia.XYWHRect(pos[i].x, pos[i].y, e.K.width(), e.K.height()), ox: e.ox, oy: e.oy, s: 1 / e.scale }); });
  surf.flush();
  return { image: surf.makeImageSnapshot().makeNonTextureImage(), cells, bytes: W * H * 4 };
}

type Scene = {
  picture: SkPicture; atlas: SkImage | null;
  /** per atlas instance: [cellBase, frames, kind, px, py, a, b, c, d] packed as plain numbers for the worklet */
  inst: number[][]; cells: number[][]; stats: { sprites: number; tintMs: number; decodedMB: number; atlasMB: number; flags: number; figures: number };
};

function buildScene(layout: Layout, A: Assets, club: { primary: string; secondary: string; crest: string; short: string }, figures: number, matchday: boolean): Scene {
  const t0 = Date.now(), tinted: Record<string, SkImage> = {};
  let decoded = 0;
  for (const it of layout.items) {
    if (tinted[it.key]) continue;
    const m = MANIFEST[it.key] as SpriteEntry, I = A.images;
    tinted[it.key] = tintImage(I[m.layers.K], m.layers.P ? I[m.layers.P] : undefined, m.layers.S ? I[m.layers.S] : undefined, club.primary, club.secondary);
    decoded += m.width * m.height * 4;
  }
  const picture = createPicture(c => {
    const paint = Skia.Paint(); paint.setAntiAlias(true);
    for (const gp of layout.ground) { const p = Skia.PathBuilder.Make(); gp.pts.forEach(([x, y, z], i) => { const q = project(x, y); if (i) p.lineTo(q.x, q.y - z); else p.moveTo(q.x, q.y - z); }); p.close(); paint.setColor(Skia.Color(gp.fill)); c.drawPath(p.build(), paint); }
    const ip = Skia.Paint(); ip.setAntiAlias(true);
    for (const it of layout.items) {
      const m = MANIFEST[it.key] as SpriteEntry, o = m.origin || [0, 0], g = project(it.x - o[0], it.y - o[1]), img = tinted[it.key];
      c.drawImageRectOptions(img, Skia.XYWHRect(0, 0, img.width(), img.height()), Skia.XYWHRect(g.x + m.ox, g.y + m.oy, m.width / m.scale, m.height / m.scale), FilterMode.Linear, MipmapMode.Linear, ip);
      for (const v of m.vec) drawVec(c, v, g.x, g.y, club, A.font);
    }
  }, Skia.XYWHRect(layout.bounds.x0 - 200, layout.bounds.y0 - 300, layout.bounds.x1 - layout.bounds.x0 + 400, layout.bounds.y1 - layout.bounds.y0 + 500));
  // atlas: flag frames + figure variants, pre-tinted
  const entries: Parameters<typeof buildAtlas>[0] = [], cellKey: Record<string, number> = {};
  const addCell = (id: string, e: Parameters<typeof buildAtlas>[0][number]) => { if (!(id in cellKey)) { cellKey[id] = entries.length; entries.push(e); } return cellKey[id]; };
  const I = A.images, inst: number[][] = [];
  for (const it of layout.items) {
    const m = MANIFEST[it.key] as SpriteEntry, o = m.origin || [0, 0];
    for (const v of m.vec) if (v.k === 'flag') {
      const f = MANIFEST[v.sprite] as FlagEntry, ca = triCol(v.colA, club.primary, club.secondary), cb = triCol(v.colB, club.primary, club.secondary);
      let base = -1;
      f.frames.forEach((fr, i) => { const id = addCell(`${v.sprite}|${ca}|${cb}|${i}`, { K: I[fr.K], P: fr.A ? I[fr.A] : undefined, S: fr.B ? I[fr.B] : undefined, p: ca, s: cb, ox: f.ox, oy: f.oy, scale: f.scale }); if (i === 0) base = id; });
      const g = project(it.x - o[0] + v.x, it.y - o[1] + v.y);
      inst.push([base, 6, 0, g.x, g.y, 0, 0, 0, 0]);
    }
  }
  const nFlags = inst.length;
  const person = (shirt: string, shorts: string, skin: number) => { const b = [0, 1, 2].map(f => { const a = MANIFEST[`actor.person_${f}_${skin}`] as ActorEntry; return addCell(`p${f}|${skin}|${shirt}|${shorts}`, { K: I[a.layers.K], P: I[a.layers.shirt], S: I[a.layers.shorts], p: shirt, s: shorts, ox: a.ox, oy: a.oy, scale: a.scale }); }); return b[0]; };
  // figures: deterministic params, motion computed on the UI thread
  let rnd = 7; const R = () => ((rnd = (rnd * 1664525 + 1013904223) >>> 0) / 4294967296);
  const pitches = layout.pitches, sen = layout.senior;
  for (let i = 0; i < figures; i++) {
    const r = R();
    if (matchday && sen && i % 3 !== 0) {            // supporters walking parking -> stadium (and milling round the ground)
      const a = project(-12 + R() * 6, 14 + R() * 4), b = project(sen.x - 1 + R() * 8, sen.y + 9 + R() * 1.5);
      const cell = person(R() < 0.6 ? club.primary : DEPT[(i * 7) % 5], R() < 0.5 ? club.secondary : NAVY, i % 5);
      inst.push([cell, 3, 1, a.x, a.y, b.x, b.y, 0.03 + R() * 0.05, R()]);
    } else if (matchday && sen && i % 3 === 0 && i < 66) { // 22 players on the senior pitch
      const c = project(sen.x + 0.6 + R() * 4.8, sen.y + 0.6 + R() * 6.8);
      inst.push([person(i % 2 ? club.primary : '#E4482F', i % 2 ? club.secondary : CHALK, i % 5), 3, 2, c.x, c.y, 14 + R() * 24, 6 + R() * 10, 0.4 + R() * 0.6, R() * 6.28]);
    } else if (pitches.length) {                      // training: players wander on their pitch
      const p = pitches[i % pitches.length], c = project(p.x + 0.8 + r * 4.4, p.y + 0.8 + R() * 6.4);
      inst.push([person(DEPT[(i + Math.floor(i / 10)) % 5], NAVY, i % 5), 3, 2, c.x, c.y, 10 + R() * 30, 5 + R() * 14, 0.3 + R() * 0.7, R() * 6.28]);
    }
  }
  const atlas = entries.length ? buildAtlas(entries) : null;
  return {
    picture, atlas: atlas?.image ?? null, inst,
    cells: (atlas?.cells ?? []).map(c => [c.rect.x, c.rect.y, c.rect.width, c.rect.height, c.ox, c.oy, c.s]),
    stats: { sprites: layout.items.length, tintMs: Date.now() - t0, decodedMB: +(decoded / 1048576).toFixed(1), atlasMB: +((atlas?.bytes ?? 0) / 1048576).toFixed(1), flags: nFlags, figures: inst.length - nFlags },
  };
}

/* ---------- screen ---------- */
export default function SkiaSpike() {
  const { width, height } = useWindowDimensions();
  // optional URL params (web screenshots): ?fx=10h&md=0&sc=0&fig=150&z=1.5&cx=-12&cy=6
  const q = useLocalSearchParams<{ fx?: string; md?: string; sc?: string; fig?: string; z?: string; cx?: string; cy?: string }>();
  const [fx, setFx] = useState<FixtureKey>(q.fx && q.fx in FIXTURES ? q.fx as FixtureKey : '100h');
  const [matchday, setMatchday] = useState(q.md !== '0');
  const [showcase, setShowcase] = useState(q.sc !== '0');
  const [figures, setFigures] = useState(q.fig ? Number(q.fig) : 300);
  const [assets, setAssets] = useState<Assets | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const game: Game = useMemo(() => parseSave(FIXTURES[fx].save), [fx]);
  const layout = useMemo(() => buildLayout(game, { matchday, showcase }), [game, matchday, showcase]);
  const club = useMemo(() => ({ primary: game.club.primary, secondary: game.club.secondary, crest: game.club.crest, short: game.club.shortName || game.club.name }), [game]);

  useEffect(() => { // load every layer once (all fixtures share the catalog)
    const files = Object.keys(SPRITE_SOURCES);
    loadAssets(files).then(setAssets).catch(e => setErr(String(e)));
  }, []);
  const scene = useMemo(() => { try { return assets ? buildScene(layout, assets, club, figures, matchday) : null; } catch (e) { setErr(String(e)); return null; } }, [assets, layout, club, figures, matchday]);

  // camera on the UI thread
  const H = height, W = width;
  const b = layout.bounds, fit = Math.min(W / (b.x1 - b.x0), H / (b.y1 - b.y0));
  const scale = useSharedValue(Math.max(fit, 0.55)), tx = useSharedValue(0), ty = useSharedValue(0);
  useEffect(() => { const s = q.z ? Number(q.z) : Math.max(fit, 0.55), c = project(q.cx ? Number(q.cx) : -15, q.cy ? Number(q.cy) : 6); scale.value = s; tx.value = W / 2 - c.x * s; ty.value = H / 2 - (c.y - 30) * s; }, [fx, fit, W, H, scale, tx, ty, q.z, q.cx, q.cy]);
  const savedS = useSharedValue(1), savedX = useSharedValue(0), savedY = useSharedValue(0);
  const pan = Gesture.Pan().averageTouches(true).onStart(() => { savedX.value = tx.value; savedY.value = ty.value; })
    .onUpdate(e => { tx.value = savedX.value + e.translationX; ty.value = savedY.value + e.translationY; });
  const pinch = Gesture.Pinch().onStart(() => { savedS.value = scale.value; savedX.value = tx.value; savedY.value = ty.value; })
    .onUpdate(e => { const s = Math.min(4, Math.max(0.15, savedS.value * e.scale)), k = s / savedS.value; scale.value = s; tx.value = e.focalX - (e.focalX - savedX.value) * k; ty.value = e.focalY - (e.focalY - savedY.value) * k; });
  const gesture = Gesture.Simultaneous(pan, pinch);
  const transform = useDerivedValue(() => [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }]);

  // clock + FPS (UI thread)
  const t = useSharedValue(0), frames = useSharedValue(0), worst = useSharedValue(0), acc = useSharedValue(0);
  const [fps, setFps] = useState({ ui: 0, worst: 0, js: 0 });
  const report = (ui: number, w: number) => setFps(p => ({ ...p, ui, worst: w }));
  useFrameCallback(fi => {
    'worklet';
    const dt = fi.timeSincePreviousFrame ?? 16;
    t.value += dt / 1000; frames.value += 1; acc.value += dt; worst.value = Math.max(worst.value, dt);
    if (acc.value >= 1000) { runOnJS(report)(Math.round(frames.value * 1000 / acc.value), Math.round(worst.value)); frames.value = 0; acc.value = 0; worst.value = 0; }
  });
  useEffect(() => { let n = 0, t0 = Date.now(), raf = 0; const loop = () => { n++; const now = Date.now(); if (now - t0 >= 1000) { const js = Math.round(n * 1000 / (now - t0)); setFps(p => ({ ...p, js })); n = 0; t0 = now; } raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf); }, []);

  const inst = scene?.inst ?? [], cells = scene?.cells ?? [], N = Math.max(1, inst.length);
  const sprites = useRectBuffer(N, (r, i) => {
    'worklet';
    const it = inst[i]; if (!it) { r.setXYWH(0, 0, 0, 0); return; }
    const f = it[1] > 1 ? Math.floor(t.value * (it[2] === 0 ? 6 * 0.67 : 6)) % it[1] : 0, c = cells[it[0] + f];
    if (c) r.setXYWH(c[0], c[1], c[2], c[3]); else r.setXYWH(0, 0, 0, 0);
  });
  const transforms = useRSXformBuffer(N, (x, i) => {
    'worklet';
    const it = inst[i]; if (!it) { x.set(0, 0, -9999, -9999); return; }
    const c = cells[it[0]]; if (!c) { x.set(0, 0, -9999, -9999); return; }
    let px = it[3], py = it[4];
    if (it[2] === 1) { const u = (t.value * it[7] + it[8]) % 1; px = it[3] + (it[5] - it[3]) * u; py = it[4] + (it[6] - it[4]) * u; }
    else if (it[2] === 2) { const a = t.value * it[7] + it[8]; px = it[3] + Math.cos(a) * it[5]; py = it[4] + Math.sin(a * 1.3) * it[6]; }
    x.set(c[6], 0, px + c[4], py + c[5]);
  });

  const btn = (label: string, on: boolean, onPress: () => void) => (
    <Pressable key={label} onPress={onPress} style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 999, backgroundColor: on ? GOLD : '#24345E', marginRight: 6 }}>
      <Text style={{ color: on ? NAVY : CHALK, fontWeight: '700', fontSize: 12 }}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={{ flex: 1, backgroundColor: '#BFDCC8' }}>
      <GestureDetector gesture={gesture}>
        <View style={{ width: W, height: H }} collapsable={false}>
          <Canvas style={{ width: W, height: H }}>
            <Group transform={transform}>
              {scene && <Picture picture={scene.picture} />}
              {scene?.atlas && inst.length > 0 && <Atlas image={scene.atlas} sprites={sprites} transforms={transforms} />}
            </Group>
          </Canvas>
        </View>
      </GestureDetector>
      <View pointerEvents="none" style={{ position: 'absolute', top: 8, left: 8, backgroundColor: '#14213DE8', borderRadius: 10, padding: 8 }}>
        <Text style={{ color: fps.ui >= 55 ? '#9BE5AE' : fps.ui >= 40 ? GOLD : '#FFA594', fontWeight: '800', fontSize: 15 }} testID="fps">UI {fps.ui} fps · worst {fps.worst} ms · JS {fps.js} fps</Text>
        <Text style={{ color: CHALK, fontSize: 11 }}>
          {scene ? `${scene.stats.sprites} sprites · ${scene.stats.flags} flags · ${scene.stats.figures} figures · tint ${scene.stats.tintMs} ms · tinted ${scene.stats.decodedMB} MB + atlas ${scene.stats.atlasMB} MB` : err ?? 'loading catalog…'}
          {assets ? ` · load ${assets.loadMs} ms` : ''}
        </Text>
        <Text style={{ color: '#C9D3E6', fontSize: 10 }}>{`${FIXTURES[fx].label} · trin ${FIXTURES[fx].stage} · ${Platform.OS} · Skia V0 spike (dev only)`}</Text>
      </View>
      <ScrollView horizontal style={{ position: 'absolute', bottom: 8, left: 0, right: 0, paddingHorizontal: 8, maxHeight: 120 }} contentContainerStyle={{ alignItems: 'center' }}>
        {(Object.keys(FIXTURES) as FixtureKey[]).map(k => btn(k, fx === k, () => setFx(k)))}
        {btn('Kampdag', matchday, () => setMatchday(v => !v))}
        {btn('Showcase', showcase, () => setShowcase(v => !v))}
        {[0, 150, 300, 600].map(n => btn(`${n} fig.`, figures === n, () => setFigures(n)))}
      </ScrollView>
    </View>
  );
}
