// Canonical demo dataset (K-kritik I). REAL = read from the 1.2.0 baseline renders of the same save
// (00-baseline/screens + full). ILLUSTRATIVE = launch feature not in 1.2.0, derived within engine limits:
//   senior matches <= 12 x senior seasons; senior seasons <= age - 18; season ~ senior-league season
//   (baseline team page: 10 h = Season 8, 1000 h = Season 999; the app's hub also shows a 10-round
//   "club season" counter – 13 / 1201 – which the prototype does NOT use, see README open points).
const CLUB = 'Testbridge Rovers';
const S = {
  // early-10min (REAL: nav-01, sq-01, lg-01)
  m10: { c1: '#2E5EAA', c2: '#FFFFFF', short: 'TBR', club: CLUB, cash: '$26.57', net: '+$15.30', md: '3', mdTime: '4:59', kicker: 'Season 1 · Senior locked', div: 'Senior locked' },
  // h1 (REAL: nav-02, ob-06 for "since you left": $51.23/min, 3 h away, 2 h counted)
  h1: { c1: '#2E5EAA', c2: '#FFFFFF', short: 'TBR', club: CLUB, cash: '$6201', net: '+$51.23', md: '13', mdTime: '4:58', kicker: 'Div 20 · Season 1', div: 'Div 20' },
  // mid-10h (REAL: nav-03, lg-03, lg-08, lg-10, sq-02..07, bz-02, bz-05, sh-02)
  h10: { c1: '#7A2E8E', c2: '#F4C430', short: 'TBR', club: CLUB, cash: '$2587', net: '+$91.83', md: '121', mdTime: '4:58', kicker: 'Div 15 · Season 8', div: 'Div 15', season: 8 },
  // h100 (REAL: nav-04, lg-04)
  h100: { c1: '#1F6E8C', c2: '#FFFFFF', short: 'TBR', club: CLUB, cash: '$701.0K', net: '+$1879', md: '1201', mdTime: '4:58', kicker: 'Div 2 · Season 98', div: 'Div 2', season: 98 },
  // late-1000h (REAL: nav-05, lg-05, lg-09, lg-12, sq-13, sq-14, bz-03)
  h1000: { c1: '#B3261E', c2: '#FFFFFF', short: 'TBR', club: CLUB, cash: '$701.9K', net: '+$2071', md: '12001', mdTime: '4:58', kicker: 'Div 2 · Season 999', div: 'Div 2', season: 999 },
  // teams-60 (REAL: lg-06, sq-15, sq-16)
  t60: { c1: '#1B7A43', c2: '#F4C430', short: 'TBR', club: CLUB, cash: '$2.50M', net: '+$1331', md: '25', mdTime: '4:58', kicker: 'Div 20 · Season 3', div: 'Div 20' },
  // fresh club (FTUE; S2 numbers: +$4.45/min, verified by K)
  fresh: { c1: '#3FA35B', c2: '#F4C430', short: 'EFC', club: 'Evergreen FC', cash: '$25.22', net: '+$4.45', md: '1', mdTime: '4:57', kicker: 'Season 1 · Local League' },
};

// Senior squad at 1000 h – names, levels, ages, homegrown, flags REAL (full/sq-14).
// Position, potential (★) and sale value are ILLUSTRATIVE (launch features).
// Senior apps are recomputed with the FIXED counter (decision 7): baseline shows 950/938/… = all departments.
const SENIOR_1000 = [
  ['Paul Schneider', 160, 36, 'DE', 1, 'FWD', 4], ['Noé Dupont', 145, 34, 'FR', 1, 'FWD', 4], ['Paul Braun', 138, 33, 'DE', 1, 'DEF', 4],
  ['António Santos', 135, 30, 'PT', 1, 'MID', 4], ['Ben Klein', 127, 29, 'DE', 1, 'DEF', 4], ['Afonso Rocha', 122, 29, 'PT', 1, 'MID', 3],
  ['Nathan Harris', 110, 27, 'GB', 1, 'GK', 3], ['Freddie Harris', 105, 26, 'GB', 0, 'DEF', 3], ['Thomas Jones', 98, 25, 'GB', 0, 'MID', 3],
  ['Sato Keita', 91, 24, 'JP', 0, 'FWD', 3], ['Adeola Ogundele', 87, 24, 'NG', 0, 'DEF', 3], ['Suzuki Hayato', 78, 24, 'JP', 0, 'MID', 3],
  ['Eduardo Almeida', 77, 29, 'BR', 1, 'DEF', 2], ['Adeola Adebisi', 76, 28, 'NG', 1, 'MID', 2], ['Malthe Thomsen', 73, 24, 'DK', 1, 'FWD', 3],
  ['Tomás Costa', 63, 27, 'PT', 1, 'GK', 2], ['George Thompson', 62, 31, 'GB', 0, 'DEF', 2], ['August Johansen', 60, 22, 'DK', 0, 'MID', 3],
  ['Alfie Robinson', 58, 33, 'GB', 1, 'MID', 2], ['Ismael Cano Romero', 58, 30, 'ES', 0, 'DEF', 2], ['Philipp Wagner', 53, 21, 'DE', 0, 'FWD', 3],
  ['Gonçalo Vieira', 45, 32, 'PT', 0, 'DEF', 2], ['Gabriel Silva', 40, 20, 'PT', 1, 'MID', 4], ['Francisco Sanz Cruz', 33, 19, 'ES', 1, 'GK', 3],
  ['Julian Meyer', 15, 18, 'DE', 1, 'DEF', 3],
].map(([name, lv, age, cc, hg, pos, st]) => ({ name, lv, age, cc, hg: !!hg, pos, st }));
// illustrative fixed-price sale value: level and age (prime 24–30 keeps value), in $K
const value = (p) => { const k = p.lv * p.lv * 0.018 * (p.age > 30 ? 0.6 : p.age < 23 ? 0.8 : 1); return k >= 100 ? `$${Math.round(k)}K` : `$${k.toFixed(1)}K`; };

module.exports = { S, SENIOR_1000, value };
