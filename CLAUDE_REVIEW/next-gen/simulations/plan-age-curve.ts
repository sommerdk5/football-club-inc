// Plan alder – value curve and recruitment-centre tables (pure functions, no engine time).
//   tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json CLAUDE_REVIEW/next-gen/simulations/plan-age-curve.ts > CLAUDE_REVIEW/next-gen/simulations/out/plan-age-curve.txt
import { R, ageFactor, STAR_VALUE, VALUE_K, VALUE_CAP, centreS, centrePrice, STAR_P0, STAR_P10, MODELS } from './plan-age-lib';
import { createGame } from '../../simulations/economy-lib';
const g = createGame(1);
const f = (n: number) => n >= 1e6 ? (n / 1e6).toFixed(2) + 'm' : n >= 1e3 ? (n / 1e3).toFixed(0) + 'k' : n.toFixed(0);
const V = (L: number, a: number, s = 3) => Math.max(Math.floor(L * 0.5), Math.min(VALUE_CAP * R(g, L), VALUE_K * R(g, L) * ageFactor(a) * STAR_VALUE[s - 1]));
console.log('# Værdikurve (3 stjerner, ingen markedsmætning). V = max(RC-gulv, min(0,6 R(L), 0,45 R(L) A(alder) T))');
const ages = [19, 21, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 38, 40];
console.log('niveau | R(L) | ' + ages.join(' | '));
for (const L of [40, 70, 100, 115, 130, 145, 160, 180]) console.log(`${L} | ${f(R(g, L))} | ` + ages.map(a => f(V(L, a))).join(' | '));
console.log('\n# Karrierekurve: hjemmeavlet 3-stjernet spiller, 19 år/L15, trænes +19 niveauer pr. sæson til 25 år (L129 ≈ Div 1-XI), derefter holdes niveauet; fra 31 år tilbagegang 0,5/1/2 %');
let L = 15; const row: string[] = [];
for (let a = 19; a <= 38; a++) { if (a > 19 && a <= 25) L += 19; if (a >= 31) L = Math.max(15, L - Math.max(1, Math.round(L * (a >= 35 ? 0.02 : a >= 33 ? 0.01 : 0.005)))); row.push(`${a}: L${L} ${f(V(L, a))}`); }
console.log(row.join(' · '));
console.log('\n# Rekrutteringscenter: startniveau (median) pr. afdeling og stjernefordeling');
console.log('center | s(k) | pris næste | Children 1–3 | Youth 3–6 | Talent 6–10 | Academy 10–15 | P(4–5 stj.)');
for (const k of [1, 2, 3, 4, 5, 6, 8, 10]) {
  const s = centreS(k); const lv = [[1, 3], [3, 6], [6, 10], [10, 15]].map(([e, c]) => { const r = c - e; return `${Math.round(Math.min(e + 0.6 * r, e + 0.45 * r * s))} (${e}–${Math.round(Math.min(e + 0.6 * r, e + 0.45 * r * s + 0.2 * r))})`; });
  const p = STAR_P0.map((x, i) => x + (STAR_P10[i] - x) * s);
  console.log(`${k} | ${s.toFixed(2)} | ${f(centrePrice(k))} | ${lv.join(' | ')} | ${((p[3] + p[4]) * 100).toFixed(0)} %`);
}
console.log(`\nStjerner: træningspris x ${MODELS.A.starCost.join('/')} (1–5 stj.), værdifaktor ${STAR_VALUE.join('/')}.`);
