// Builds specs.json: real-state timeline layouts (from ../harness/timeline/state-*.json, mapping in its README §3)
// and building close-ups (L1-L4 per building) on top of the 100 h club. Used by bake/run-bake.mjs and shoot-real.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const tl = ['10min', '1h', '10h', '100h'].map(k => JSON.parse(readFileSync(join(here, '../harness/timeline', `state-${k}.json`), 'utf8')));
function specFor(st) {
  const v = st.visualStages, oc = st.offices.count;
  const offLv = oc >= 7 ? 3 : oc >= 4 ? 2 : oc >= 1 ? 1 : 0;
  const ov = { clubhouse: v.clubhouse || 1, lockers: v.lockers || 1, pitch: v.pitch || 1, academy: v.academy || 1, food: v.food || 1, shop: v.shop || 1, lot: v.parking || 1,
    standN: v.stands.north || 1, standS: v.stands.south || 1, standE: v.stands.east || 1, standW: v.stands.west || 1, offices: offLv || 1 };
  const remove = [];
  if (!v.academy) remove.push('academy'); if (!v.food) remove.push('food'); if (!v.shop) remove.push('shop');
  for (const [id, k] of [['standN', 'north'], ['standS', 'south'], ['standE', 'east'], ['standW', 'west']]) if (!v.stands[k]) remove.push(id);
  if (!offLv) remove.push('offices'); if (!st.offices.headquarters) remove.push('hq');
  return { real: true, stage: st.stage, md: false, identity: 'emerging', overrides: ov, remove, noFloodlights: !v.floodlights, nTrain: Math.max(0, st.facilities.pitch - 1), trainLv: v.pitch || 1 };
}
const specs = tl.map(st => ({ name: 'tl-' + st.label, ...specFor(st) }));
const base = specFor(tl[3]);
const close = [['clubhouse', 'clubhouse', 4, 1.7], ['academy', 'academy', 4, 1.7], ['shop', 'shop', 4, 1.7], ['food', 'food', 4, 1.9], ['offices', 'offices', 4, 1.5], ['stand', 'standS', 3, 1.1]];
for (const [b, focus, stage, zoom] of close) for (let lv = 1; lv <= 4; lv++) {
  const ov = { ...base.overrides };
  if (b === 'stand') for (const s of ['standN', 'standS', 'standE', 'standW']) ov[s] = lv; else ov[b] = lv;
  specs.push({ ...base, name: `cu-${b}-L${lv}`, stage, overrides: ov, remove: base.remove.filter(r => r !== focus && !(b === 'stand' && r.startsWith('stand'))), focus, zoom, scale: 4, noFloodlights: false });
}
writeFileSync(join(here, 'specs.json'), JSON.stringify(specs, null, 1));
console.log(specs.map(s => `${s.name} stage${s.stage} train${s.nTrain} remove=${s.remove.join(',')} ov=${JSON.stringify(s.overrides)}`).slice(0, 4).join('\n'), '\n', specs.length, 'specs');
