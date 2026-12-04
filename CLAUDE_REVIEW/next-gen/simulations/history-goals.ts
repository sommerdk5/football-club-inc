// Klubhistorik plan 09 §4: position-weighted goal attribution model (no engine change).
// XI levels: RC autopilot XI per season (history-run output). Team goals: Poisson(lambda).
// Same RNG-consumption as RC creditMatch: exactly one uniform draw per goal, stateless stream.
import * as fs from 'fs';
import { stream, hashInts } from '/home/user/fci-rc120/artifacts/club-empire/game/league/rng';
const files = process.argv.slice(2);
const xis: number[][] = [];
for (const f of files) for (const s of JSON.parse(fs.readFileSync(f, 'utf8')).seasons) if (s.xi.length === 11) xis.push(s.xi);
type Pos = 0 | 1 | 2 | 3; // GK DEF MID FWD
const NAME = ['GK', 'DEF', 'MID', 'FWD'];
const F442: Pos[] = [0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3];
const SHARES = [0.12, 0.32, 0.32, 0.24]; // plan/alder §7 random recruitment shares
const poisson = (r: () => number, l: number) => { let k = 0, p = Math.exp(-l), s = p, u = r(); while (u > s && k < 20) { k++; p *= l / k; s += p; } return k; };
const proxyRole = (seed: number, id: number): Pos => { const u = stream(hashInts(seed, 77, id))(); let a = 0; for (let i = 0; i < 4; i++) { a += SHARES[i]; if (u < a) return i as Pos; } return 3; };
type Variant = { name: string; f: number[]; mode: 'none' | 'proxy' | 'planned'; lvl: (l: number) => number };
const lin = (l: number) => Math.max(1, l), above = (l: number) => Math.max(1, l - 14);
const variants: Variant[] = [
  { name: 'RC i dag (kun niveau)', f: [1, 1, 1, 1], mode: 'planned', lvl: lin },
  { name: 'N5 lav: 4/2/1/0,1', f: [0.1, 1, 2, 4], mode: 'planned', lvl: lin },
  { name: 'N5 forslag: 0,1/1/2,6/10', f: [0.1, 1, 2.6, 10], mode: 'planned', lvl: lin },
  { name: 'N5 endelig: 0,03/0,9/2,4/10', f: [0.03, 0.9, 2.4, 10], mode: 'planned', lvl: lin },
  { name: 'N5 endelig + niveau^2', f: [0.03, 0.9, 2.4, 10], mode: 'planned', lvl: (l) => l * l },
  { name: 'Proxy-rolle (RC, 12/32/32/24) endelig', f: [0.03, 0.9, 2.4, 10], mode: 'proxy', lvl: lin },
];
const MATCHES_PER_SEASON = 12, LAMBDA = 1.6;
for (const v of variants) {
  const goals = [0, 0, 0, 0]; let total = 0, gkSeasons = 0;
  const tsPos = [0, 0, 0, 0]; const tsGoals: number[] = []; const xiFwd: number[] = [];
  let nextId = 1;
  for (let si = 0; si < xis.length; si++) {
    // a season: XI of 11 players with levels; positions independent of level
    const rs = stream(hashInts(42, si));
    const ids = xis[si].map(() => nextId++);
    let pos: Pos[];
    if (v.mode === 'planned') { pos = [...F442]; for (let i = 10; i > 0; i--) { const j = Math.floor(rs() * (i + 1)); [pos[i], pos[j]] = [pos[j], pos[i]]; } }
    else pos = ids.map(id => proxyRole(9, id));
    xiFwd.push(pos.filter(p => p === 3).length);
    const w = xis[si].map((l, i) => v.f[pos[i]] * v.lvl(l));
    const W = w.reduce((a, b) => a + b, 0);
    const pg = new Array(11).fill(0);
    for (let m = 0; m < MATCHES_PER_SEASON; m++) {
      const r = stream(hashInts(1, si, m));
      const gf = poisson(r, LAMBDA);
      for (let k = 0; k < gf; k++) { let x = r() * W, pick = 10; for (let i = 0; i < 11; i++) { x -= w[i]; if (x < 0) { pick = i; break; } } pg[pick]++; goals[pos[pick]]++; total++; }
    }
    let b = 0; for (let i = 1; i < 11; i++) if (pg[i] > pg[b] || (pg[i] === pg[b] && xis[si][i] > xis[si][b])) b = i;
    if (pg[b] > 0) { tsPos[pos[b]]++; tsGoals.push(pg[b]); }
    if (pg.some((n, i) => pos[i] === 0 && n > 0)) gkSeasons++;
  }
  tsGoals.sort((a, b) => a - b);
  const q = (p: number) => tsGoals[Math.floor(p * (tsGoals.length - 1))];
  const pct = (n: number, d: number) => (100 * n / d).toFixed(1);
  console.log(`| ${v.name} | ${goals.map(n => pct(n, total)).join(' | ')} | ${tsPos.map(n => pct(n, tsGoals.length)).join(' / ')} | ${q(0.1)}–${q(0.5)}–${q(0.9)} | ${pct(gkSeasons, xis.length)} | ${v.mode === 'proxy' ? (xiFwd.reduce((a, b) => a + b, 0) / xiFwd.length).toFixed(2) + ' (0 FWD: ' + pct(xiFwd.filter(n => n === 0).length, xiFwd.length) + ' %)' : '2'} |`);
}
console.log(`seasons=${xis.length} matches=${xis.length * MATCHES_PER_SEASON} lambda=${LAMBDA}`);
