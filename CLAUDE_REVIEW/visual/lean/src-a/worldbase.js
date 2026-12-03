function drawWorldBase() {
  const [x0, y0, x1, y1] = scene.bounds;
  // island slab
  const T = 0.6;
  poly([P3(0, 44, 0), P3(44, 44, 0), P3(44, 44, -T), P3(0, 44, -T)], '#B7CF98'); poly([P3(44, 0, 0), P3(44, 44, 0), P3(44, 44, -T), P3(44, 0, -T)], '#9FBB80');
  poly([P3(0, 44, -T), P3(44, 44, -T), P3(44, 44, -T - 0.5), P3(0, 44, -T - 0.5)], '#CDB58A'); poly([P3(44, 0, -T), P3(44, 44, -T), P3(44, 44, -T - 0.5), P3(44, 0, -T - 0.5)], '#B89E72');
  quad(0, 0, 44, 44, 0, C.locked);
  for (let i = 2; i < 44; i += 2) { line(P3(i, 0, 0), P3(i, 44, 0), C.lockedLine, 0.6); line(P3(0, i, 0), P3(44, i, 0), C.lockedLine, 0.6); }
  // owned land
  quad(x0 - 0.15, y0 - 0.15, x1 - x0 + 0.3, y1 - y0 + 0.3, 0, '#6FAE58');
  quad(x0, y0, x1 - x0, y1 - y0, 0, C.grass);
  const r = rng(7); for (let i = 0; i < (x1 - x0) * (y1 - y0) / 6; i++) ellipseG(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 0.3, 0.2, 0, 'rgba(255,255,255,0.06)');
  // next expansion
  if (scene.stage < 4) {
    const nb = STAGES[scene.stage + 1].bounds, c = R.ctx; c.save(); c.setLineDash([8, 6]);
    quad(nb[0], nb[1], nb[2] - nb[0], nb[3] - nb[1], 0, 'rgba(255,255,255,0.18)', 'rgba(70,90,60,0.55)', 1.4); c.restore();
    for (const [sx, sy] of [[(nb[0] + x0) / 2, (y0 + y1) / 2], [(x0 + x1) / 2, (nb[1] + y0) / 2], [(x1 + nb[2]) / 2, (y0 + y1) / 2 - 6]]) saleSign(sx, sy);
  }
}
function saleSign(x, y) { at(x, y, 0, c => { c.fillStyle = 'rgba(20,30,60,.2)'; c.beginPath(); c.ellipse(4, 0, 8, 3, 0, 0, 7); c.fill(); c.fillStyle = '#8a6a48'; c.fillRect(-1, -20, 2, 20); c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(-15, -34, 30, 15, 3); c.fill(); c.strokeStyle = '#E86A50'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#E86A50'; c.font = '800 6px system-ui'; c.textAlign = 'center'; c.fillText('EXPAND', 0, -27.5); c.fillStyle = '#333'; c.font = '600 5px system-ui'; c.fillText('PLOT', 0, -21.5); }); }
