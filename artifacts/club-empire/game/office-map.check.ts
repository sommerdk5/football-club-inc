import assert from 'node:assert/strict';
import { ACADEMY_PLOT, boundCamera, cameraViewport, coreBounds, fitCamera, GROUND_FACILITIES, mapSize, OFFICE_PLOTS, pitchPlot, plotBounds, pointInPolygon, prismOutline, project, SERVICE_PLOTS, visiblePitchPlots, worldBounds } from './grounds';
import { OFFICE_KEYS } from './offices';

const overlaps = (a: {x:number;y:number;w:number;d:number}, b: {x:number;y:number;w:number;d:number}) =>
  a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.d && a.y+a.d > b.y;
assert.equal(OFFICE_PLOTS.length, 10);
assert.equal(new Set(OFFICE_PLOTS.map(p=>p.key)).size, 10);
for (const office of OFFICE_PLOTS) {
  assert.ok(OFFICE_KEYS.includes(office.key));
  for (const other of OFFICE_PLOTS) if (other.key!==office.key) assert.equal(overlaps(office,other),false,'office plots do not collide');
  for (const other of [...GROUND_FACILITIES, ACADEMY_PLOT, ...SERVICE_PLOTS]) assert.equal(overlaps(office,other),false,'old facilities remain accessible');
  for (const index of [0,1,3,4,24,1000,999999]) assert.equal(overlaps(office,pitchPlot(index)),false,'fields grow outside the office quarter');
  const center = project(office.x+office.w/2,office.y+office.d/2);
  assert.ok(pointInPolygon(center,prismOutline(office.x,office.y,office.w,office.d,68)),'projected office footprint is a hit target');
}
for (const [width,height] of [[320,568],[375,667],[390,844],[430,932],[768,1024],[1024,1366],[844,390]]) {
  const {W,H}=mapSize(width,height);
  assert.ok(W<=width-28 && W>0 && H>0);
  assert.ok(H >= 280 && H<=720);
  if (width===390 && height===844) assert.equal(H,540,'tall-phone map uses extra vertical space');
  const home=fitCamera(coreBounds(11),W,H);
  if (width<height && width>=320) assert.ok(home.scale>=0.5,'home assets retain detail instead of fitting every distant field');
  for(const fields of [1,4,11,1000,1_000_000]) {
    const bounds=worldBounds(fields);
    const whole=fitCamera(bounds,W,H);
    const view=cameraViewport(whole,W,H);
    for (const p of OFFICE_PLOTS) {
      const b=plotBounds(p.x,p.y,p.w,p.d,68);
      assert.ok(b.x>=view.x && b.y>=view.y && b.x+b.width<=view.x+view.width && b.y+b.height<=view.y+view.height,'whole-club view includes every office');
      const focused=boundCamera({...home,...project(p.x+p.w/2,p.y+p.d/2)},bounds);
      assert.ok(Number.isFinite(focused.x)&&Number.isFinite(focused.y));
    }
    assert.ok(visiblePitchPlots(fields,view).length<=48,'render workload remains bounded');
  }
  console.log(`Map layout ${width}x${height}: ${W}x${H}, focused home scale ${home.scale.toFixed(3)}`);
}
console.log('Map geometry passed: 7 viewport sizes, all offices, growing fields, whole-club framing and bounded rendering. Not native gesture or frame-rate measurements.');
