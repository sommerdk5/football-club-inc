// Direction C – real-time low-poly 3D club world (three.js). Prototype runtime.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PALETTES, CRESTS, makeMaterials, applyPalette, personGeometry, carGeometry, peopleMaterial, flagMaterial } from './kit.js';
import { STAGES, IDENTITIES, CATALOGUE, PLOTS, ROAD_Z, buildWorld, buildOne, levelsFor, stateLevels, mulberry } from './world.js';
import { TIMELINE } from './timeline.js';

const Q = new URLSearchParams(location.search);
const num = (k, d) => (Q.has(k) ? Number(Q.get(k)) : d);
const S = {
  stage: num('stage', 1), match: Q.get('match') === '1', time: Q.get('time') || 'day', pal: num('pal', 0), crest: num('crest', 0),
  identity: Q.get('id') || 'balanced', reduced: Q.get('reduced') === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches,
  stats: Q.get('stats') !== '0', batch: Q.get('batch') !== '0', rot: num('rot', 0), override: null, shadows: Q.get('shadows') !== '0',
};
if (Q.get('ui') === '0') document.body.classList.add('noui');
if (Q.get('ui') === 'top') document.body.classList.add('topui'); // header + timeline only (for portrait timeline renders)
// ?state=10min|1h|10h|100h -> the SAME club as produced by the real engine (src/timeline.js); ?closeup=<building>&lvl=1..4 -> one building.
S.tl = null; const CU = Q.get('closeup') ? { key: Q.get('closeup'), lvl: num('lvl', 1) } : null;
function setTimeline(k) { S.tl = k && TIMELINE[k] ? k : null; if (!S.tl) return; const ts = TIMELINE[S.tl]; S.stage = ts.stage; S.identity = 'balanced'; S.pal = 4; S.crest = 0; S.override = null; }
setTimeline(Q.get('state'));
if (CU) { document.body.classList.add('noui', 'closeup'); S.pal = Q.has('pal') ? S.pal : 4; }
const curLevels = () => (S.tl ? stateLevels(TIMELINE[S.tl]) : null);

// ---------- renderer / scene ----------
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = S.shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.info.autoReset = false; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
const hemi = new THREE.HemisphereLight('#cfe6ff', '#6b8f4a', 1.2); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff1dc', 2.8); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; scene.add(sun, sun.target);
const spots = [0, 1, 2, 3].map(() => { const s = new THREE.SpotLight('#fff4d6', 0, 0, 0.5, 0.6, 0); scene.add(s, s.target); return s; });
const M = makeMaterials();

const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -600, 1200);
const cam = { target: new THREE.Vector3(), zoom: 1, az: Math.PI / 4 + S.rot * Math.PI / 2, el: THREE.MathUtils.degToRad(35.26) };
const want = { target: new THREE.Vector3(), zoom: 1, az: cam.az };
let fitZoom = 1;
const HALF = 60;

// ---------- world (re)build ----------
let staticRoot = null, dyn = new THREE.Group(), world = null, life = null, selected = null;
scene.add(dyn);
const peopleMat = peopleMaterial(), crowdMat = peopleMaterial(), walkerMat = peopleMaterial();
const flagMat = flagMaterial(M.crestTex);
const coneMat = new THREE.MeshBasicMaterial({ color: '#fff1c2', transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const carMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
const GEO = {
  person: personGeometry(false), fan: personGeometry(true), fanLod: (() => { const g = new THREE.BoxGeometry(0.42, 1.0, 0.3).translate(0, 0.5, 0).toNonIndexed(); g.deleteAttribute('uv'); g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); return g; })(),
  car: carGeometry(false), bus: carGeometry(true), ball: new THREE.IcosahedronGeometry(0.32, 0),
  flag: new THREE.PlaneGeometry(1.6, 1, 8, 2).translate(0.8, 0.5, 0),
  cone: new THREE.ConeGeometry(1, 1, 14, 1, true).translate(0, -0.5, 0),
  trunk: new THREE.CylinderGeometry(0.22, 0.32, 1.4, 5).translate(0, 0.7, 0),
  leafCone: new THREE.ConeGeometry(1.5, 3.4, 6).translate(0, 2.9, 0), leafRound: new THREE.IcosahedronGeometry(1.5, 0).translate(0, 2.6, 0),
};
const ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe066', transparent: true, depthWrite: false }));
const marker = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.8, 4).rotateX(Math.PI), new THREE.MeshLambertMaterial({ color: '#ffe066', emissive: '#665000', flatShading: true }));
ring.renderOrder = 5; scene.add(ring, marker); ring.visible = marker.visible = false;

function disposeTree(o) { o.traverse(c => { if (c.isMesh && c.userData.own) c.geometry.dispose(); }); }

function rebuild() {
  if (staticRoot) { scene.remove(staticRoot); disposeTree(staticRoot); }
  dyn.children.slice().forEach(c => { dyn.remove(c); if (c.isInstancedMesh) c.dispose(); });
  const pal = PALETTES[S.pal];
  applyPalette(M, pal, CRESTS[S.crest], IDENTITIES[S.identity].slogan || pal.name.toUpperCase());
  world = CU ? buildOne(M, CU.key, CU.lvl) : buildWorld(M, S.stage, S.identity, S.override, curLevels());
  world.root.updateMatrixWorld(true);
  staticRoot = S.batch ? batchStatic(world.root) : world.root;
  if (!S.batch) world.root.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  scene.add(staticRoot);
  life = buildLife(world.ctx);
  fitShadow();
  applyTime();
  updateUI();
}

/** Static batching: merge every static mesh that shares a material into one draw call. */
function batchStatic(root) {
  const groups = new Map();
  root.traverse(o => {
    if (!o.isMesh) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
    if (!o.material.map) g.deleteAttribute('uv'); else if (!g.attributes.uv) return;
    g.morphAttributes = {}; g.clearGroups();
    (groups.get(o.material) || groups.set(o.material, []).get(o.material)).push(g);
  });
  const out = new THREE.Group();
  for (const [mat, geos] of groups) {
    const merged = mergeGeometries(geos, false); geos.forEach(g => g.dispose());
    if (!merged) continue;
    const m = new THREE.Mesh(merged, mat); m.userData.own = true; m.castShadow = !mat.userData.noCast; m.receiveShadow = true; out.add(m);
  }
  return out;
}

// ---------- living layer: players, crowds, walkers, cars, buses, flags, lights, trees ----------
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(1, 1, 1), tmpP = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
const worldPt = (obj, x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(obj.matrixWorld);
const worldYaw = (obj) => { const e = new THREE.Euler().setFromQuaternion(obj.getWorldQuaternion(new THREE.Quaternion()), 'YXZ'); return e.y; };
function inst(geo, mat, n, shadow = true) { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); m.count = n; m.castShadow = shadow; m.receiveShadow = false; m.frustumCulled = false; dyn.add(m); return m; }
function setInst(m, i, x, y, z, yaw = 0, s = 1) { tmpQ.setFromAxisAngle(UP, yaw); tmpS.set(s, s, s); tmpP.set(x, y, z); tmpM.compose(tmpP, tmpQ, tmpS); m.setMatrixAt(i, tmpM); }
const col = new THREE.Color();

function buildLife(ctx) {
  const rnd = mulberry(1234 + S.stage * 7), pal = PALETTES[S.pal], st = S.stage;
  const L = { players: [], drills: [], walkers: [], movers: [], t0: 0 };
  const byKind = k => ctx.markers.filter(m => m.kind === k);
  const away = new THREE.Color(pal.secondary.toLowerCase() === '#ffffff' ? '#24303f' : '#f3f3f3');

  // trees
  const T = ctx.trees; const nCone = T.filter(t => t[3] < 0.55).length;
  const trunks = inst(GEO.trunk, M.woodDark, T.length), cones = inst(GEO.leafCone, M.hedge, nCone), rounds = inst(GEO.leafRound, M.hedge, T.length - nCone);
  let ci = 0, ri = 0;
  T.forEach(([x, z, s, k], i) => {
    setInst(trunks, i, x, 0, z, k * 6, s);
    const tgt = k < 0.55 ? cones : rounds, j = k < 0.55 ? ci++ : ri++;
    setInst(tgt, j, x, 0, z, k * 6, s);
    tgt.setColorAt(j, col.setHSL(0.26 + k * 0.08, 0.45, 0.32 + k * 0.12));
  });
  [trunks, cones, rounds].forEach(m => { m.frustumCulled = true; m.computeBoundingSphere(); });

  // flags
  const flags = byKind('flag'); const fm = inst(GEO.flag, flagMat, flags.length, false);
  flags.forEach((f, i) => { const p = worldPt(f.obj, 0, 0, 0); setInst(fm, i, p.x, p.y, p.z, -0.35, 1); });

  // floodlights: emissive heads are static; add glow cones and up to 4 real spotlights on the main pitch.
  const floods = byKind('flood'); const main = byKind('mainPitch')[0];
  const pitchC = main ? worldPt(main.obj, 0, 0, 0) : new THREE.Vector3();
  const coneList = floods.filter(f => !f.street);
  const cm = inst(GEO.cone, coneMat, coneList.length, false); cm.renderOrder = 3;
  coneList.forEach((f, i) => {
    const p = worldPt(f.obj, 0, 0, 0);
    const tgt = f.small ? worldPt(f.obj.parent, 0, 0, 0) : pitchC.clone().add(new THREE.Vector3((p.x - pitchC.x) * 0.25, 0, (p.z - pitchC.z) * 0.25));
    const dir = tgt.clone().sub(p); const len = dir.length(); dir.normalize();
    tmpQ.setFromUnitVectors(DOWN, dir); const r = f.small ? len * 0.35 : len * 0.42;
    tmpM.compose(p, tmpQ, tmpS.set(r, len, r)); cm.setMatrixAt(i, tmpM);
  });
  L.cones = cm;
  const big = floods.filter(f => f.big).map(f => worldPt(f.obj, 0, 0, 0));
  spots.forEach((s, i) => { const p = big[Math.floor(i * big.length / 4)]; s.userData.on = !!p; if (p) { s.position.copy(p); s.target.position.copy(pitchC); } });

  // parked cars + buses + road traffic
  const carSlots = byKind('cars').flatMap(m => m.slots.map(([x, y, z, ry]) => ({ p: worldPt(m.obj, x, y, z), yaw: worldYaw(m.obj) + ry })));
  const busSlots = byKind('buses').flatMap(m => m.slots.map(([x, y, z, ry]) => ({ p: worldPt(m.obj, x, y, z), yaw: worldYaw(m.obj) + ry })));
  const fill = S.match ? 0.93 : [0.35, 0.22, 0.18, 0.15][st - 1];
  const parked = carSlots.filter(() => rnd() < fill);
  const nRoad = S.match ? 8 + st * 4 : 4 + st * 2;
  const cars = inst(GEO.car, carMat, parked.length + nRoad);
  const carCols = ['#e9e9e9', '#2b2f36', '#b8c0c8', '#c0392b', '#2e6bc6', '#f2f2f2', '#6c7a89', '#1e824c', '#e67e22'];
  parked.forEach((s, i) => { setInst(cars, i, s.p.x, s.p.y, s.p.z, s.yaw); cars.setColorAt(i, col.set(carCols[Math.floor(rnd() * carCols.length)])); });
  for (let i = 0; i < nRoad; i++) { const lane = i % 2; L.movers.push({ mesh: cars, i: parked.length + i, x: -170 + rnd() * 340, z: ROAD_Z + (lane ? 2 : -2), v: (lane ? -1 : 1) * (9 + rnd() * 5) }); cars.setColorAt(parked.length + i, col.set(carCols[Math.floor(rnd() * carCols.length)])); }
  const nBusPark = S.match ? busSlots.length : 0, nBusRoad = st >= 2 ? (S.match ? 2 : 1) : 0;
  const buses = inst(GEO.bus, carMat, nBusPark + nBusRoad);
  busSlots.slice(0, nBusPark).forEach((s, i) => { setInst(buses, i, s.p.x, 0, s.p.z, s.yaw); buses.setColorAt(i, col.set(i === 0 ? pal.primary : '#f4f4f4')); });
  for (let i = 0; i < nBusRoad; i++) { L.movers.push({ mesh: buses, i: nBusPark + i, x: -120 + i * 150, z: ROAD_Z + (i % 2 ? 2 : -2), v: (i % 2 ? -1 : 1) * 8 }); buses.setColorAt(nBusPark + i, col.set(pal.primary)); }
  if (buses.instanceColor) buses.instanceColor.needsUpdate = true;

  // crowd in stands
  const seats = byKind('seats').flatMap(m => { const yaw = worldYaw(m.obj); return m.slots.map(([x, y, z]) => ({ p: worldPt(m.obj, x, y, z), yaw })); });
  const occ = S.match ? [0.75, 0.85, 0.93, 0.97][st - 1] : 0.0;
  const fans = seats.filter(() => rnd() < occ);
  const crowd = inst(GEO.fan, crowdMat, fans.length, false);
  const fanCols = [pal.primary, pal.primary, pal.primary, pal.secondary, pal.primary, '#2b2f36', '#e6e6e6'];
  fans.forEach((f, i) => { setInst(crowd, i, f.p.x, f.p.y, f.p.z, f.yaw, 0.95); crowd.setColorAt(i, col.set(fanCols[Math.floor(rnd() * fanCols.length)])); });
  L.crowd = crowd;

  // training drills + match
  const drills = ctx.drills.map(d => ({ ...d, c: worldPt(d.obj, 0, 0, 0), yaw: worldYaw(d.obj) }));
  let nP = 0; const plan = [];
  for (const d of drills) {
    let roster;
    if (d.kind === 'main') roster = S.match ? 23 : 12;
    else if (d.kind === 'cage') roster = 6 + Math.floor(rnd() * 3);
    else roster = 8 + Math.floor(rnd() * 3);
    plan.push({ d, n: roster, off: nP }); nP += roster;
  }
  const players = inst(GEO.person, peopleMat, nP); const balls = inst(GEO.ball, M.white, plan.length);
  L.players = players; L.balls = balls; L.plan = plan;
  const kidCols = ['#e74c3c', '#3498db', '#f1c40f', '#9b59b6', '#1abc9c', '#e67e22'];
  for (const { d, n, off } of plan) {
    d.seed = rnd() * 100; d.ps = [];
    for (let k = 0; k < n; k++) {
      let c = pal.primary;
      if (d.kind === 'main' && S.match) c = k === 22 ? '#111111' : k >= 11 ? '#' + away.getHexString() : pal.primary;
      else if (d.kind === 'main') c = k % 2 ? '#f08a24' : pal.primary;
      else if (d.kind === 'cage') c = kidCols[k % kidCols.length];
      else if (d.youth) c = pal.secondary;
      if ((d.kind === 'shoot' || (d.kind === 'main' && S.match)) && (k === 0 || k === 11)) c = '#2ecc71';
      players.setColorAt(off + k, col.set(c));
      d.ps.push({ ph: rnd() * Math.PI * 2, r: rnd(), last: new THREE.Vector3(), yaw: 0, s: (d.kind === 'cage' || d.youth ? 0.8 : 1) * 1.35 });
    }
  }

  // walkers: fans heading to gates on matchday; families & staff otherwise
  const gates = byKind('gate').flatMap(m => m.pts.map(([x, z]) => worldPt(m.obj, x, 0, z)));
  const centers = ctx.pick.filter(p => p.key !== 'expansion').map(p => p.center.clone().setY(0));
  const plot = PLOTS[st - 1];
  const entry = new THREE.Vector3(4, 0, plot[3] - 1);
  const nW = S.match ? [30, 90, 220, 380][st - 1] : [10, 16, 26, 40][st - 1] * (S.identity === 'community' ? 2 : 1);
  const walkers = inst(GEO.person, walkerMat, nW);
  const sources = [entry, ...parked.map(c => c.p), ...busSlots.slice(0, nBusPark).map(b => b.p)];
  for (let i = 0; i < nW; i++) {
    const w = { u: rnd(), v: 0.04 + rnd() * 0.05, s: (rnd() < 0.2 ? 0.75 : 1) * 1.25 };
    const pick = () => {
      if (S.match && gates.length) { w.a = sources[Math.floor(rnd() * sources.length)].clone(); w.b = gates[Math.floor(rnd() * gates.length)].clone(); }
      else { w.a = centers[Math.floor(rnd() * centers.length)].clone(); w.b = centers[Math.floor(rnd() * centers.length)].clone(); }
      w.a.x += (rnd() - 0.5) * 3; w.a.z += (rnd() - 0.5) * 3; w.b.x += (rnd() - 0.5) * 3; w.b.z += (rnd() - 0.5) * 3;
      w.v = (2.2 + rnd()) / Math.max(4, w.a.distanceTo(w.b));
    };
    pick(); w.pick = pick; L.walkers.push(w);
    walkers.setColorAt(i, col.set(S.match ? fanCols[Math.floor(rnd() * 5)] : ['#e8e2d0', '#4a6fa5', '#c0392b', '#2c3e50', '#16a085', pal.primary][Math.floor(rnd() * 6)]));
  }
  L.walkerMesh = walkers;
  const crane = byKind('crane')[0]; if (crane) { dyn.add(crane.obj); L.crane = crane.obj; }
  for (const m of dyn.children) if (m.isInstancedMesh) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  return L;
}

// ---------- per-frame animation ----------
let simT = num('t', 8), goalT = -99, nextGoal = simT + 9;
function animate(dt) {
  if (!life) return;
  const L = life, t = simT;
  const still = S.reduced;
  // crowd
  const cu = crowdMat.userData.u; cu.uTime.value = t;
  if (S.match && !still) {
    if (t > nextGoal) { goalT = t; nextGoal = t + 16 + Math.random() * 10; toast('GOAL!'); }
    const g = t - goalT < 3.5 ? 1 : 0.18; cu.uAmp.value += (g - cu.uAmp.value) * Math.min(1, dt * 4);
    const wcyc = (t % 34); cu.uWave.value = wcyc < 9 ? Math.min(1, wcyc) * Math.min(1, 9 - wcyc) : 0; cu.uWavePhase.value = t * 1.4;
  } else { cu.uAmp.value = 0; cu.uWave.value = 0; }
  flagMat.userData.u.uTime.value = t; flagMat.userData.u.uAmp.value = still ? 0 : 1;
  if (L.crane && !still) L.crane.rotation.y = Math.sin(t * 0.15) * 1.3;
  // road traffic
  for (const m of L.movers) { if (!still) m.x += m.v * dt; if (m.x > 175) m.x = -175; if (m.x < -175) m.x = 175; setInst(m.mesh, m.i, m.x, 0, m.z, m.v > 0 ? Math.PI / 2 : -Math.PI / 2); }
  if (L.movers.length) { L.movers.forEach(m => m.mesh.instanceMatrix.needsUpdate = true); }
  // players
  const P = L.players, B = L.balls;
  L.plan.forEach(({ d, n, off }, di) => {
    const tt = t + d.seed, cx = d.c.x, cz = d.c.z, hw = d.w / 2, hd = d.d / 2;
    const ca = Math.cos(d.yaw), sa = Math.sin(d.yaw);
    const W = (lx, lz) => [cx + lx * ca + lz * sa, cz - lx * sa + lz * ca];
    let ball = [0, 0];
    const pos = [];
    if (d.kind === 'main' && S.match) {
      ball = [Math.sin(tt * 0.31) * hw * 0.8 + Math.sin(tt * 0.9) * 2, Math.sin(tt * 0.47 + 1) * hd * 0.7];
      const form = [[-0.95, 0], [-0.6, -0.6], [-0.65, -0.2], [-0.65, 0.2], [-0.6, 0.6], [-0.25, -0.5], [-0.3, 0], [-0.25, 0.5], [0.1, -0.6], [0.15, 0], [0.1, 0.6]];
      for (let k = 0; k < 22; k++) {
        const f = form[k % 11], side = k < 11 ? 1 : -1, p = d.ps[k];
        let lx = f[0] * side * hw + ball[0] * 0.35, lz = f[1] * hd + ball[1] * 0.25;
        if (k % 11 !== 0) { const chase = (k % 11 === 9 || k % 11 === 6) ? 0.55 : 0.12; lx += (ball[0] - lx) * chase; lz += (ball[1] - lz) * chase; }
        else lz = ball[1] * 0.2;
        lx += Math.sin(tt * 0.8 + p.ph) * 0.8; lz += Math.cos(tt * 0.7 + p.ph) * 0.8; pos.push([lx, lz]);
      }
      pos.push([ball[0] - 3, ball[1] + 3]);
    } else if (d.kind === 'main' || d.kind === 'cage') {
      ball = [Math.sin(tt * 0.5) * hw * 0.6, Math.sin(tt * 0.73) * hd * 0.6];
      for (let k = 0; k < n; k++) { const p = d.ps[k]; const a = p.ph + tt * 0.3; pos.push([ball[0] + Math.cos(a) * (2 + p.r * hw * 0.5) + Math.sin(tt * 1.3 + p.ph), ball[1] + Math.sin(a) * (1.5 + p.r * hd * 0.5)]); }
    } else if (d.kind === 'rondo') {
      const ring = n - 2, step = Math.floor(tt / 0.8), fr = (tt / 0.8) % 1;
      for (let k = 0; k < n; k++) { if (k < ring) { const a = k / ring * Math.PI * 2; pos.push([Math.cos(a) * 3.4, Math.sin(a) * 3.4]); } else pos.push([Math.sin(tt * 1.7 + k) * 1.3, Math.cos(tt * 1.3 + k) * 1.3]); }
      const a = pos[(step * 3) % ring], b = pos[((step + 1) * 3) % ring]; ball = [a[0] + (b[0] - a[0]) * fr, a[1] + (b[1] - a[1]) * fr];
    } else if (d.kind === 'lines') {
      for (let k = 0; k < n; k++) { const p = d.ps[k], row = k % 4; const u = 0.5 - 0.5 * Math.cos(tt * 1.1 + Math.floor(k / 4) * 0.9); pos.push([-hw * 0.8 + u * hw * 1.6, -hd * 0.6 + row * hd * 0.4]); }
      ball = [-hw * 0.9, hd * 0.8];
    } else if (d.kind === 'pairs') {
      const np = Math.floor(n / 2), fr = (tt * 0.9) % 2;
      for (let k = 0; k < n; k++) { const pr = Math.floor(k / 2) % np, sd = k % 2 ? 1 : -1; pos.push([sd * 3, -hd * 0.75 + pr * (hd * 1.5 / Math.max(1, np - 1)) + Math.sin(tt + k) * 0.2]); }
      const u = fr < 1 ? fr : 2 - fr; ball = [-3 + 6 * u, pos[0][1]];
    } else { // shooting
      const cyc = (tt % 3) / 3, shooter = Math.floor(tt / 3) % (n - 1) + 1;
      pos.push([hw - 0.6, Math.sin(tt * 2) * 1.0]);
      for (let k = 1; k < n; k++) { if (k === shooter) pos.push([-1 + cyc * (hw - 4), Math.sin(k) * 1.5]); else pos.push([-3 - ((k - shooter + n) % n) * 0.9, -2 + Math.sin(k) * 0.4]); }
      ball = [-0.5 + Math.min(1, cyc * 1.25) * (hw - 3) + Math.max(0, cyc - 0.8) * 15, Math.sin(shooter) * 1.5 * (1 - cyc)];
    }
    for (let k = 0; k < n; k++) {
      const p = d.ps[k], [wx, wz] = W(pos[k][0], pos[k][1]);
      const dx = wx - p.last.x, dz = wz - p.last.z, sp = Math.hypot(dx, dz) / Math.max(dt, 1e-3);
      if (sp > 0.3) p.yaw = Math.atan2(dx, dz); p.last.set(wx, 0, wz);
      const hop = still ? 0 : Math.min(1, sp / 3) * Math.abs(Math.sin(t * 11 + p.ph)) * 0.09;
      setInst(P, off + k, wx, hop, wz, p.yaw, p.s);
    }
    const [bx, bz] = W(ball[0], ball[1]); setInst(B, di, bx, 0.32, bz, t);
  });
  P.instanceMatrix.needsUpdate = true; B.instanceMatrix.needsUpdate = true;
  // walkers
  const WM = L.walkerMesh;
  L.walkers.forEach((w, i) => {
    if (!still) w.u += w.v * dt; if (w.u > 1) { w.u = 0; w.pick(); }
    const x = w.a.x + (w.b.x - w.a.x) * w.u, z = w.a.z + (w.b.z - w.a.z) * w.u;
    setInst(WM, i, x, still ? 0 : Math.abs(Math.sin(t * 9 + i)) * 0.06, z, Math.atan2(w.b.x - w.a.x, w.b.z - w.a.z), w.s);
  });
  WM.instanceMatrix.needsUpdate = true;
  // crowd LOD: simpler fan mesh when zoomed far out
  L.crowd.geometry = cam.zoom < fitZoom * 1.6 ? GEO.fanLod : GEO.fan;
  // selection marker
  if (selected) { const s = 1 + (still ? 0 : Math.sin(t * 4) * 0.04); ring.scale.set(selected.r * s, 1, selected.r * s); marker.position.y = selected.h + 3 + (still ? 0 : Math.sin(t * 3) * 0.6); marker.rotation.y = still ? 0 : t; }
}

// ---------- time of day & lights ----------
function applyTime() {
  const T = S.time, lightsOn = T !== 'day' && (S.match || T === 'night');
  const P = {
    day: { sun: '#fff1dc', si: 2.9, dir: [-0.5, 1, 0.3], sky: '#d6ebff', gnd: '#6b8f4a', hi: 1.25, bg: '#9fd0ef', glass: '#000000', exp: 1.05 },
    dusk: { sun: '#ffc796', si: 2.1, dir: [-0.85, 0.55, -0.15], sky: '#b9b4e0', gnd: '#5b6a46', hi: 1.0, bg: '#c99ab8', glass: '#7a4f12', exp: 1.05 },
    night: { sun: '#8ea6ff', si: 0.55, dir: [-0.4, 1, 0.5], sky: '#2e3d6b', gnd: '#141c12', hi: 0.6, bg: '#141c33', glass: '#c98a2a', exp: 1.2 },
  }[T];
  sun.color.set(P.sun); sun.intensity = P.si; sun.userData.dir = new THREE.Vector3(...P.dir).normalize();
  hemi.color.set(P.sky); hemi.groundColor.set(P.gnd); hemi.intensity = P.hi; scene.background = new THREE.Color(P.bg);
  renderer.toneMappingExposure = P.exp;
  M.glass.emissive.set(P.glass);
  M.lamp.emissive.set(T === 'day' ? '#000000' : '#fff4cf'); M.lamp.emissiveIntensity = 1.4;
  M.led.emissive.set(T === 'day' && !S.match ? '#000000' : PALETTES[S.pal].primary); M.led.emissiveIntensity = T === 'day' ? 0.5 : 1.2;
  M.sign.emissive.set(T === 'day' ? '#000000' : '#555555'); M.board.emissive.set(T === 'day' ? '#000000' : '#666666');
  spots.forEach(s => { s.intensity = lightsOn && s.userData.on ? (T === 'night' ? 3.2 : 2.6) : 0; });
  if (life) life.cones.visible = lightsOn;
  fitShadow();
}
function fitShadow() {
  const [x0, x1, z0, z1] = CU && world ? [world.box.min.x, world.box.max.x, world.box.min.z, world.box.max.z] : PLOTS[S.stage - 1]; const c = new THREE.Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const r = Math.hypot(x1 - x0, z1 - z0) / 2 + 10; const d = sun.userData.dir || new THREE.Vector3(-0.5, 1, 0.3);
  sun.target.position.copy(c); sun.position.copy(c).addScaledVector(d, 200);
  const sc = sun.shadow.camera; sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 10; sc.far = 450; sc.updateProjectionMatrix();
}

// ---------- camera & input ----------
function placeCamera(c = cam) {
  const w = canvas.clientWidth, h = canvas.clientHeight, a = w / h;
  camera.left = -HALF * a; camera.right = HALF * a; camera.top = HALF; camera.bottom = -HALF; camera.zoom = c.zoom;
  camera.position.set(c.target.x + Math.cos(c.el) * Math.sin(c.az) * 400, c.target.y + Math.sin(c.el) * 400, c.target.z + Math.cos(c.el) * Math.cos(c.az) * 400);
  camera.lookAt(c.target); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
}
function computeFit() {
  const [x0, x1, z0, z1] = PLOTS[S.stage - 1]; const z = cam.zoom; cam.zoom = 1; placeCamera();
  let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9;
  for (const x of [x0, x1]) for (const zz of [z0, z1]) { const v = new THREE.Vector3(x, 0, zz).applyMatrix4(camera.matrixWorldInverse); mnx = Math.min(mnx, v.x); mxx = Math.max(mxx, v.x); mny = Math.min(mny, v.y); mxy = Math.max(mxy, v.y); }
  cam.zoom = z; const a = canvas.clientWidth / canvas.clientHeight;
  fitZoom = Math.min(2 * HALF * a / (mxx - mnx), 2 * HALF / (mxy - mny));
  return new THREE.Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2);
}
function frameCloseup() {
  const b = world.box, c = b.getCenter(new THREE.Vector3()); cam.target.copy(c); cam.zoom = 1; placeCamera();
  let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9;
  for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { const v = new THREE.Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse); mnx = Math.min(mnx, v.x); mxx = Math.max(mxx, v.x); mny = Math.min(mny, v.y); mxy = Math.max(mxy, v.y); }
  const a = canvas.clientWidth / canvas.clientHeight, top = 70 / canvas.clientHeight;
  fitZoom = Math.min(2 * HALF * a / (mxx - mnx), 2 * HALF * (1 - top) / (mxy - mny)) * 0.94;
  const mid = new THREE.Vector3((mnx + mxx) / 2, (mny + mxy) / 2 + HALF * top / fitZoom, 0).applyMatrix4(camera.matrixWorld);
  const back = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion); cam.target.copy(mid).addScaledVector(back, -mid.clone().sub(c).dot(back));
  cam.zoom = fitZoom; want.target.copy(cam.target); want.zoom = cam.zoom;
}
function frameStage(instant) {
  if (CU) { frameCloseup(); return; }
  const c = computeFit(); const portrait = canvas.clientHeight > canvas.clientWidth;
  want.target.copy(c); want.zoom = fitZoom * num('zoom', portrait ? [1.9, 1.7, 1.6, 1.6][S.stage - 1] : 1.0);
  if (Q.has('tx')) want.target.set(num('tx', 0), 0, num('tz', 0));
  if (instant || S.reduced) { cam.target.copy(want.target); cam.zoom = want.zoom; }
}
const ray = new THREE.Raycaster(), ground = new THREE.Plane(UP, 0);
function groundAt(px, py) { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((px - r.left) / r.width * 2 - 1, -(py - r.top) / r.height * 2 + 1), camera); return ray.ray.intersectPlane(ground, new THREE.Vector3()) || new THREE.Vector3(); }
function clampTarget(v) { const [x0, x1, z0, z1] = PLOTS[S.stage - 1]; v.x = THREE.MathUtils.clamp(v.x, x0 - 10, x1 + 10); v.z = THREE.MathUtils.clamp(v.z, z0 - 10, z1 + 16); return v; }
const ptrs = new Map(); let drag = null, pinch = null;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, t: performance.now(), g: groundAt(e.clientX, e.clientY), moved: 0 }; else { drag = null; pinch = pinchState(); } });
canvas.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && ptrs.size >= 2) { const n = pinchState(); zoomAt(n.cx, n.cy, n.d / pinch.d); pinch = n; return; }
  if (drag) { drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x, e.clientY - drag.y)); if (drag.moved < 4) return; placeCamera(); const g = groundAt(e.clientX, e.clientY); cam.target.add(drag.g.clone().sub(g)); clampTarget(cam.target); want.target.copy(cam.target); placeCamera(); }
});
const endPtr = e => { const d = drag; ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (d && ptrs.size === 0 && d.moved < 8 && performance.now() - d.t < 600) tap(e.clientX, e.clientY); if (ptrs.size === 0) drag = null; };
canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
canvas.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
function pinchState() { const [a, b] = [...ptrs.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; }
function zoomAt(px, py, f) { placeCamera(); const g0 = groundAt(px, py); cam.zoom = THREE.MathUtils.clamp(cam.zoom * f, fitZoom * 0.8, fitZoom * 9); placeCamera(); const g1 = groundAt(px, py); cam.target.add(g0.sub(g1)); clampTarget(cam.target); want.target.copy(cam.target); want.zoom = cam.zoom; }
function tap(px, py) {
  placeCamera(); const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((px - r.left) / r.width * 2 - 1, -(py - r.top) / r.height * 2 + 1), camera);
  let best = null, bd = 1e9; const hit = new THREE.Vector3();
  for (const p of world.ctx.pick) { const b = new THREE.Box3().setFromCenterAndSize(p.center, p.size); if (ray.ray.intersectBox(b, hit)) { const d = hit.distanceTo(ray.ray.origin) + p.size.length() * 0.02; if (d < bd) { bd = d; best = p; } } }
  select(best);
}
function select(p, focus = true) {
  if (!p) { selected = null; ring.visible = marker.visible = false; S.override = null; panel(null); return; }
  selected = { ...p, r: Math.max(p.size.x, p.size.z) * 0.62, h: p.size.y };
  ring.position.set(p.center.x, 0.12, p.center.z); marker.position.set(p.center.x, p.size.y + 3, p.center.z); ring.visible = marker.visible = true;
  ring.material.color.set(S.override ? '#6dff8a' : '#ffe066'); marker.material.color.set(S.override ? '#6dff8a' : '#ffe066');
  if (focus) { want.target.set(p.center.x, Math.min(p.size.y * 0.35, 12), p.center.z); const a = Math.min(1, canvas.clientWidth / canvas.clientHeight); want.zoom = THREE.MathUtils.clamp(2 * HALF * a / (Math.max(p.size.x, p.size.z, p.size.y * 0.75, 14) * 2.1), fitZoom * 1.5, fitZoom * 7); const sh = 0.2 * (2 * HALF / want.zoom) / Math.sin(cam.el); want.target.x += Math.sin(want.az) * sh; want.target.z += Math.cos(want.az) * sh; if (S.reduced) { cam.target.copy(want.target); cam.zoom = want.zoom; } }
  panel(p);
}

// ---------- UI ----------
const $ = id => document.getElementById(id);
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show'); }
function panel(p) {
  const el = $('panel'); if (!p) { el.classList.remove('open'); return; }
  if (p.key === 'expansion') {
    el.innerHTML = `<div class="ph"><b>Next expansion plot</b><button id="pclose">✕</button></div><div class="lv">Under construction</div><p>Reach the next club stage to annex this land. New facilities will rise here.</p><button class="cta" id="pnext">Jump to stage ${Math.min(4, S.stage + 1)} →</button>`;
  } else {
    const c = CATALOGUE[p.key], lv = p.level, base = (curLevels() || levelsFor(S.stage, S.identity))[p.key];
    const pips = [1, 2, 3, 4].map(i => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('');
    const pv = !!S.override;
    el.innerHTML = `<div class="ph"><b>${c.name}</b><button id="pclose">✕</button></div>
      <div class="lv"><span class="pips">${pips}</span> Lv ${lv}/4 · ${c.levels[lv - 1]}${pv ? ' <em>PREVIEW</em>' : ''}</div>
      <p>${c.desc}</p>
      ${base < 4 || pv ? `<div class="nx">${pv ? `Current: ${c.levels[base - 1]}` : `Next: <b>${c.levels[lv]}</b> · ${(lv + 1) * 25}k`}</div><button class="cta" id="ppre">${pv ? 'Back to current' : 'Preview upgrade'}</button>` : '<div class="nx">Max level reached</div>'}`;
  }
  el.classList.add('open');
  $('pclose').onclick = () => { if (S.override) { S.override = null; rebuild(); } select(null); };
  if ($('ppre')) $('ppre').onclick = () => { const key = p.key, c = p.center.clone(); S.override = S.override ? null : { key, level: Math.min(4, p.level + 1) }; rebuild(); const np = world.ctx.pick.filter(q => q.key === key).sort((a, b) => a.center.distanceTo(c) - b.center.distanceTo(c))[0]; select(np, true); };
  if ($('pnext')) $('pnext').onclick = () => setStage(Math.min(4, S.stage + 1));
}
function setStage(s) { S.tl = null; S.stage = s; S.override = null; select(null); rebuild(); frameStage(false); }
function updateUI() {
  const pal = PALETTES[S.pal];
  const ts = S.tl && TIMELINE[S.tl];
  $('club').textContent = pal.name; $('stage').textContent = ts ? `${ts.label.replace('min', ' min').replace(/(\d)h$/, '$1 h')} played · Stage ${S.stage} · Div ${ts.league.division} · ${ts.fans.toLocaleString('en-GB')} fans` : `Stage ${S.stage} · ${STAGES[S.stage - 1]}`;
  document.querySelectorAll('[data-tl]').forEach(b => b.classList.toggle('on', (b.dataset.tl || null) === S.tl));
  if (CU) { const c = CATALOGUE[CU.key]; $('cuT').textContent = c.name; $('cuL').textContent = `Level ${CU.lvl} · ${c.levels[CU.lvl - 1]}`; }
  document.documentElement.style.setProperty('--p', pal.primary); document.documentElement.style.setProperty('--s', pal.secondary);
  document.querySelectorAll('[data-stage]').forEach(b => b.classList.toggle('on', +b.dataset.stage === S.stage));
  $('bMatch').classList.toggle('on', S.match); $('bTime').textContent = { day: '☀ Day', dusk: '◐ Dusk', night: '☾ Night' }[S.time];
  $('bMotion').classList.toggle('on', S.reduced); $('bStats').classList.toggle('on', S.stats); $('stats').style.display = S.stats ? '' : 'none';
  $('idSel').value = S.identity; $('idTag').textContent = IDENTITIES[S.identity].label;
  const cv = $('crestIcon'), ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(M.crestTex.image, 0, 0, cv.width, cv.height);
}
$('idSel').innerHTML = Object.entries(IDENTITIES).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('');
document.querySelectorAll('[data-stage]').forEach(b => b.onclick = () => setStage(+b.dataset.stage));
document.querySelectorAll('[data-tl]').forEach(b => b.onclick = () => { setTimeline(b.dataset.tl || null); select(null); rebuild(); frameStage(false); });
$('bMatch').onclick = () => { S.match = !S.match; if (S.match && S.time === 'day' && !Q.has('time')) S.time = 'dusk'; rebuild(); if (S.match) toast('MATCHDAY'); };
$('bTime').onclick = () => { S.time = { day: 'dusk', dusk: 'night', night: 'day' }[S.time]; applyTime(); updateUI(); };
$('bPal').onclick = () => { S.pal = (S.pal + 1) % PALETTES.length; rebuild(); };
$('bCrest').onclick = () => { S.crest = (S.crest + 1) % CRESTS.length; rebuild(); };
$('idSel').onchange = e => { S.tl = null; S.identity = e.target.value; S.override = null; select(null); rebuild(); };
$('bL').onclick = () => { want.az -= Math.PI / 2; if (S.reduced) cam.az = want.az; };
$('bR').onclick = () => { want.az += Math.PI / 2; if (S.reduced) cam.az = want.az; };
$('bMotion').onclick = () => { S.reduced = !S.reduced; updateUI(); };
$('bStats').onclick = () => { S.stats = !S.stats; updateUI(); };
$('bHome').onclick = () => { select(null); frameStage(false); };

// ---------- loop & stats ----------
let last = performance.now(), fpsAcc = 0, fpsN = 0, fps = 0, frame = 0;
const fixedDt = Q.has('t') ? 1 / 30 : 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!S.reduced) simT += fixedDt || dt;
  const k = S.reduced ? 1 : 1 - Math.pow(0.0015, fixedDt || dt);
  cam.target.lerp(want.target, k); cam.zoom += (want.zoom - cam.zoom) * k; cam.az += (want.az - cam.az) * k;
  placeCamera();
  animate(fixedDt || dt);
  renderer.info.reset(); renderer.render(scene, camera); // manual reset so the shadow-map pass is counted too
  frame++; fpsAcc += dt; fpsN++;
  if (fpsAcc > 0.5) { fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; }
  if (S.stats && frame % 10 === 0) { const i = info(); $('stats').innerHTML = `${fps.toFixed(0)} fps (headless≠device)<br>${i.calls} draws · ${(i.tris / 1000).toFixed(0)}k tris<br>${i.instances} instances`; }
  requestAnimationFrame(loop);
}
function info() {
  const r = renderer.info.render; let instances = 0; dyn.traverse(o => { if (o.isInstancedMesh && o.visible) instances += o.count; });
  return { calls: r.calls, tris: r.triangles, instances, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, shadows: S.shadows, batch: S.batch, stage: S.stage, match: S.match, fps };
}
window.__info = info;
window.__picks = () => ({ keys: world.ctx.pick.map(p => p.key), L: world.ctx.L });
window.__select = key => { const p = world.ctx.pick.find(q => q.key === key); select(p); };
window.__preview = () => { const b = document.getElementById('ppre'); if (b) b.click(); };
window.addEventListener('resize', () => { renderer.setSize(canvas.clientWidth, canvas.clientHeight, false); if (CU) frameCloseup(); else computeFit(); });

renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
rebuild(); frameStage(true);
if (Q.get('sel')) { window.__select(Q.get('sel')); if (Q.get('preview') === '1') window.__preview(); cam.target.copy(want.target); cam.zoom = want.zoom; }
requestAnimationFrame(t => { last = t; requestAnimationFrame(loop); });
setTimeout(() => { window.__ready = true; }, 50);
