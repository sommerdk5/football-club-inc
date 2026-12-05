// G · season-end overflow + F1 career profiles – data layer on top of the canonical F-samlet dataset.
// REAL (via F-samlet/src/data.js): senior names, levels, ages, flags, homegrown at 1000 h (Season 999).
// ILLUSTRATIVE: positions, ★, profiles, graduates (names invented), values, wages.
// Rules used (plan/07 §5.1–5.2, decisions 34/36/37):
//   profile: early peak 25 % / normal 50 % / late bloomer 25 %, d = 2 -> decline from 29/31/33, stop window 31–38 / 33–40 / 35–42
//   value  : F-samlet value() (level² × age factor) × 2 for 4–5★ ≤ 27 y (decision 36); auto-sale pays the same fair value (never below leaving fee)
//   wage   : linear through the two real wages in data.js (Lv 45 = $1.78, Lv 135 = $4.85 per min)
const { S, SENIOR_1000, value } = require('../../F-samlet/src/data');

const PROFILES = {
  E: { key: 'E', name: 'Early peak', decline: 29, win: [31, 38] },
  N: { key: 'N', name: 'Normal', decline: 31, win: [33, 40] },
  L: { key: 'L', name: 'Late bloomer', decline: 33, win: [35, 42] },
};
// one profile per senior (7 early / 12 normal / 6 late ≈ 25/50/25 %)
const PROF = {
  'Paul Schneider': 'N', 'Noé Dupont': 'L', 'Paul Braun': 'N', 'António Santos': 'N', 'Ben Klein': 'E', 'Afonso Rocha': 'L',
  'Nathan Harris': 'N', 'Freddie Harris': 'E', 'Thomas Jones': 'N', 'Sato Keita': 'L', 'Adeola Ogundele': 'N', 'Suzuki Hayato': 'E',
  'Eduardo Almeida': 'N', 'Adeola Adebisi': 'E', 'Malthe Thomsen': 'N', 'Tomás Costa': 'L', 'George Thompson': 'E', 'August Johansen': 'N',
  'Alfie Robinson': 'E', 'Ismael Cano Romero': 'N', 'Philipp Wagner': 'L', 'Gonçalo Vieira': 'N', 'Gabriel Silva': 'N', 'Francisco Sanz Cruz': 'E',
  'Julian Meyer': 'L',
};
const SEN = SENIOR_1000.map(p => ({ ...p, prof: PROFILES[PROF[p.name]] }));
// phase for a given age: s = strong, d = declining, w = in stop window (may retire; announced one season ahead), x = leaving (announced)
function phase(p, age) {
  if (p.name === 'Paul Schneider') return age === 36 ? 'x' : 'g';
  if (age >= p.prof.win[0]) return 'w';
  if (age >= p.prof.decline) return 'd';
  return 's';
}
const wage = (lv) => '$' + (1.78 + (lv - 45) * (3.07 / 90)).toFixed(2);
const val = (p) => { // value() from data.js, ×2 for 4–5★ ≤ 27
  const base = value(p); if (!(p.st >= 4 && p.age <= 27)) return base;
  const n = parseFloat(base.slice(1)) * 2; return n >= 100 ? `$${Math.round(n)}K` : `$${n.toFixed(1)}K`;
};
const num = (s) => parseFloat(s.replace(/[$K]/g, ''));

// Graduates at the end of Season 999 (age 19 in Season 1000). Engine order = level (line order).
// 1 takes Paul Schneider's Senior slot, 6 fit in the transition group, 3 are over capacity (plan/07 §5.2: avg 3).
const G = (name, cc, pos, st, lv) => ({ name, cc, pos, st, lv, age: 19, hg: true });
const DEBUT = G('Mathis Laurent', 'FR', 'MID', 4, 24);
const WAIT = [
  G('Emil Sørensen', 'DK', 'DEF', 3, 23), G('Lucas Ferreira', 'BR', 'FWD', 4, 21), G('Oliver Bennett', 'GB', 'MID', 3, 20),
  G('Yuto Mori', 'JP', 'DEF', 3, 20), G('Noah Fischer', 'DE', 'MID', 3, 19), G('Diego Navarro', 'ES', 'GK', 2, 19),
  G('Kofi Mensah', 'GH', 'FWD', 5, 18), G('Tiago Nunes', 'PT', 'DEF', 3, 17), G('Ryo Tanaka', 'JP', 'GK', 2, 15),
].map((p, i) => ({ ...p, line: i + 1, over: i >= 6, v: val(p), w: wage(p.lv) }));
const ALFIE = { ...SEN.find(p => p.name === 'Alfie Robinson') }; ALFIE.age34 = 34; ALFIE.v = value({ lv: ALFIE.lv, age: 34 }); ALFIE.w = wage(ALFIE.lv);

// Suggestion: promote Kofi (5★ FWD; FWD loses Schneider) into Alfie Robinson's slot (34, early peak, in stop window),
// sell the two 2★ goalkeepers (GK line already has 3), keep the other 6 waiting -> group back to 6/6.
const SUG = { promote: ['Kofi Mensah'], sell: ['Diego Navarro', 'Ryo Tanaka'], sellSenior: ['Alfie Robinson'] };
const sumK = (arr) => arr.reduce((a, b) => a + b, 0);
const sugCash = sumK([num(ALFIE.v), ...WAIT.filter(p => SUG.sell.includes(p.name)).map(p => num(p.v))]);
const sugWage = -(num(ALFIE.w)) + num(WAIT.find(p => p.name === 'Kofi Mensah').w);
const allAuto = sumK(WAIT.map(p => num(p.v)));
const k = (n) => `$${n.toFixed(1)}K`;

// Season 1000 HUD states (1000 h canonical: MD 12001 = S999 round 1, 12 matchdays per season, 5 min each)
const ST = {
  review: { ...S.h1000, kicker: 'Div 2 · Season 999', md: '12013' },
  s1000: { ...S.h1000, kicker: 'Div 2 · Season 1000', md: '12016', cash: '$733.0K', mdTime: '3:12', mdFrac: .36 }, // +3 × 5 min × $2071
  after: { ...S.h1000, kicker: 'Div 2 · Season 1000', md: '12019', cash: '$823.2K', mdTime: '4:40', mdFrac: .07 }, // +6 × 5 × 2071 + $59.2K auto-sales
};

module.exports = { S, SEN, PROFILES, phase, wage, val, num, DEBUT, WAIT, ALFIE, SUG, sugCash, sugWage, allAuto, k, ST };
