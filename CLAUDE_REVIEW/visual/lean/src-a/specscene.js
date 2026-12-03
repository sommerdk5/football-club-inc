/* Spec-driven scene for real-state renders (timeline + close-ups). Wraps direction A's own buildScene()
 * WITHOUT changing it: level overrides (A's own override mechanism), removal of things the real club does
 * not own, and a real number of training pitches. Loaded both into A's prototype page (for A renders) and into
 * the A-lean bake page, so A and A-lean show exactly the same layout.
 * spec = { stage, identity?, overrides?, remove?: [ids], noFloodlights?, nTrain?, trainLv? } */
'use strict';
function buildSpecScene(spec, pal, clubName) {
  const S = spec.stage, sc = buildScene(S, spec.identity || 'emerging', pal, clubName, spec.overrides || {});
  const rm = new Set(spec.remove || []);
  const isFlood = o => o.kind === 'p' && /floodlight\(/.test(String(o.draw));
  let objs = sc.objs.filter(o => !(o.id && rm.has(o.id)) && !(spec.noFloodlights && isFlood(o)));
  let ground = sc.ground.filter(g => !(g.id && rm.has(g.id)));
  if (spec.nTrain != null) {
    // drop A's default training pitches (+ their lv4 floodlights) and lay out the real count in A's own slots
    const trainRects = ground.filter(g => /^train/.test(g.id || '')).map(g => [g.x, g.y]);
    ground = ground.filter(g => !/^train/.test(g.id || ''));
    const near = (o, x, y) => Math.abs(o.x - x) < 0.01 && Math.abs(o.y - y) < 0.01;
    objs = objs.filter(o => !(isFlood(o) && trainRects.some(([tx, ty]) => near(o, tx - 0.3, ty - 0.3) || near(o, tx + 5.1, ty + 4.1))));
    sc.dyn.trainingPitches = [];
    const [bx0, by0, bx1, by1] = sc.bounds;
    const slots = [[9.8, 17.5], [9.8, 22.2], [3.8, 17.5], [3.8, 22.2], [9.8, 12.9], [9.8, 8.2], [3.8, 12.9], [3.8, 8.2]]
      .filter(([x, y]) => x >= bx0 && x + 5 <= bx1 && y >= by0 && y + 4 <= by1);
    const n = Math.min(spec.nTrain, slots.length);
    for (let i = 0; i < n; i++) {
      const [tx, ty] = slots[i], lv = Math.max(1, Math.min(4, spec.trainLv || 1)), id = 'train' + i;
      ground.push({ id, cat: 'training', x: tx, y: ty, w: 5, d: 4, lv, draw: () => pitch({ x: tx, y: ty, w: 5, d: 4, lv, small: true }) });
      sc.dyn.trainingPitches.push({ x: tx, y: ty, w: 5, d: 4, lv, drill: i % 4, youth: i >= 2, seed: i * 17 + 3 });
      if (lv >= 4) {
        objs.push({ kind: 'p', x: tx - 0.3, y: ty - 0.3, w: 0.2, d: 0.2, hh: 1, draw: () => floodlight(tx - 0.2, ty - 0.2, 2.2, R.matchday) });
        objs.push({ kind: 'p', x: tx + 5.1, y: ty + 4.1, w: 0.2, d: 0.2, hh: 1, draw: () => floodlight(tx + 5.2, ty + 4.2, 2.2, R.matchday) });
      }
    }
    const rects = slots.slice(0, n);
    objs = objs.filter(o => !(/tree\(/.test(String(o.draw)) && rects.some(([tx, ty]) => o.x > tx - 0.6 && o.x < tx + 5.6 && o.y > ty - 0.6 && o.y < ty + 4.6)));
    sc.shownTrain = n;
  }
  objs.forEach(o => { delete o.order; });
  sc.objs = depthSort(objs); sc.ground = ground;
  return sc;
}
