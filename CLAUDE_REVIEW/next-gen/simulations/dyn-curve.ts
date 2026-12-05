// plan/10: title probability vs club strength relative to Division 1 field (fast season model of plan-div1-lib, engine formulas).
// Field = 6 V2 rivals at normal stature (no peak) or with one rival in peak (q 1.17).
import { quickSeason, mulberry, RIVALS_V2 } from './plan-div1-lib';
const r = mulberry(12345);
const st = RIVALS_V2.stature.slice(0, 6);
for (const peak of [false, true]) for (const x of [0.8, 0.85, 0.88, 0.9, 0.95, 1.0, 1.05, 1.1, 1.15, 1.2, 1.3, 1.4]) {
  let t = 0, pos = 0; const N = 20000;
  for (let i = 0; i < N; i++) {
    const opps = st.map((q, k) => ({ name: 'R' + k, strength: (peak && k === 1 ? 1.17 : q) * (0.95 + 0.1 * r()) }));
    const s = quickSeason(x, opps, r); if (s.pos === 1) t++; pos += s.pos;
  }
  console.log(`peak=${peak} S/B1=${x.toFixed(2)} title=${(t / N * 100).toFixed(1)}% pos=${(pos / N).toFixed(2)}`);
}
