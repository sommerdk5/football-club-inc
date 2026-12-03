// League-system design (01-game-design.md): division size / season length / ladder steepness.
// Standalone: re-uses the CURRENT engine's goal model (expectedGoals = clamp(1.35*(a/b)^0.9, 0.08, 6),
// Poisson goals) and its opponent spread (base * 0.7..1.3 * 0.92..1.08), nothing else.
// Usage (from repo root):
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/simulations/design-league-format.ts \
//     --bundle --platform=node --outfile=/tmp/lf.cjs --log-level=warning && node /tmp/lf.cjs
let seed = 12345;
const rnd = () => { let t = (seed = (seed + 0x6d2b79f5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const xg = (a: number, b: number) => clamp(1.35 * Math.pow(a / Math.max(0.05, b), 0.9), 0.08, 6);
function poisson(l: number) { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= rnd(); } while (p > L && k < 12); return k - 1; }

/** Opponents like engine.makeOpponents: evenly spread 0.7..1.3 of base, +-8% noise. */
function opponents(n: number, base: number) { return Array.from({ length: n }, (_, i) => base * (0.7 + 0.6 * (n === 1 ? 0.5 : i / (n - 1))) * (0.92 + rnd() * 0.16)); }

/** Double round robin (circle method). Returns final rank (1-based) of team 0. */
function season(str: number[]): number {
  const n = str.length, pts = new Array(n).fill(0), gd = new Array(n).fill(0), gf = new Array(n).fill(0);
  const ids = str.map((_, i) => i);
  for (let leg = 0; leg < 2; leg++) for (let r = 0; r < n - 1; r++) {
    for (let i = 0; i < n / 2; i++) {
      const a = ids[i], b = ids[n - 1 - i];
      const ga = poisson(xg(str[a], str[b])), gb = poisson(xg(str[b], str[a]));
      gf[a] += ga; gf[b] += gb; gd[a] += ga - gb; gd[b] += gb - ga;
      if (ga > gb) pts[a] += 3; else if (ga < gb) pts[b] += 3; else { pts[a]++; pts[b]++; }
    }
    ids.splice(1, 0, ids.pop()!);
  }
  const order = ids.slice().sort((x, y) => pts[y] - pts[x] || gd[y] - gd[x] || gf[y] - gf[x] || rnd() - 0.5);
  return order.indexOf(0) + 1;
}

// ---- A: title / bottom probability by division size, for own strength r x division base ----
console.log('A) P(1st) / P(top-2) / P(last) for own team, by format and strength vs division base (4000 seasons each)');
const ratios = [0.8, 1.0, 1.1, 1.2, 1.3, 1.5];
for (const n of [6, 8, 10]) {
  const cells = ratios.map(r => {
    let p1 = 0, p2 = 0, pl = 0; const N = 4000;
    for (let k = 0; k < N; k++) { const pos = season([r, ...opponents(n - 1, 1)]); if (pos === 1) p1++; if (pos <= 2) p2++; if (pos === n) pl++; }
    return `r${r}: ${(p1 / N * 100).toFixed(0)}/${(p2 / N * 100).toFixed(0)}/${(pl / N * 100).toFixed(0)}%`;
  });
  console.log(`  ${n} teams, ${2 * (n - 1)} matchdays (${2 * (n - 1) * 5} min): ${cells.join('  ')}`);
}

// ---- B: bounded-strength ladder. A junior team whose strength is capped settles where it belongs. ----
// ladder base(d) = k^(D-d); team strength S fixed (in units of the bottom division base).
console.log('\nB) Fixed-strength team on a ladder (6 teams/div, 1 up 1 down unless noted), 400 runs x 40 seasons');
function ladder(D: number, k: number, S: number, up = 1, seasons = 40, runs = 400) {
  let promos = 0, seasonsCount = 0, reachTop = 0, firstTop = 0, backToBack = 0, endDiv = 0;
  for (let run = 0; run < runs; run++) {
    let d = D, prevPromoted = false, topSeen = false;
    for (let s = 1; s <= seasons; s++) {
      const base = Math.pow(k, D - d);
      const pos = season([S, ...opponents(5, base)]);
      seasonsCount++;
      const promoted = pos <= up && d > 1, relegated = pos === 6 && d < D;
      if (promoted) { promos++; if (prevPromoted) backToBack++; d--; }
      if (relegated) d++;
      prevPromoted = promoted;
      if (d === 1 && !topSeen) { topSeen = true; reachTop++; firstTop += s; }
    }
    endDiv += d;
  }
  return { promoRate: promos / seasonsCount, b2b: backToBack / Math.max(1, promos), top: reachTop / runs, firstTop: reachTop ? firstTop / reachTop : NaN, endDiv: endDiv / runs };
}
for (const [D, k] of [[5, 1.15], [5, 1.25], [10, 1.10], [10, 1.15], [8, 1.15], [20, 1.25]] as const) {
  const top = Math.pow(k, D - 1);
  const cells = [0.6, 0.8, 1.0, 1.2].map(f => { const S = top * f; const r = ladder(D, k, S); return `S=${f}xTop: end div ${r.endDiv.toFixed(1)}, reach D1 ${(r.top * 100).toFixed(0)}% (avg season ${isNaN(r.firstTop) ? '-' : r.firstTop.toFixed(1)}), promo/season ${(r.promoRate * 100).toFixed(0)}%`; });
  console.log(`  ${D} divs, step ${k} (top base ${top.toFixed(2)}x bottom):\n    ${cells.join('\n    ')}`);
}

// ---- C: a growing team (strength +g per season from S0, capped) - how often does it promote every season? ----
console.log('\nC) Growing team: S0 = bottom base, +g/season, capped at 1.1x top base; 10 divisions step 1.15; 400 runs x 20 seasons');
for (const g of [0.05, 0.10, 0.20, 0.35]) {
  let streak = 0, runsAll = 0, maxStreakSum = 0;
  for (let run = 0; run < 400; run++) {
    const D = 10, k = 1.15, cap = 1.1 * Math.pow(k, D - 1);
    let d = D, S = 1, cur = 0, best = 0, allUp = true;
    for (let s = 1; s <= 9; s++) {
      const pos = season([S, ...opponents(5, Math.pow(k, D - d))]);
      if (pos === 1 && d > 1) { d--; cur++; best = Math.max(best, cur); } else { cur = 0; allUp = false; if (pos === 6 && d < D) d++; }
      S = Math.min(cap, S * (1 + g));
    }
    if (allUp) streak++; runsAll++; maxStreakSum += best;
  }
  console.log(`  growth ${(g * 100).toFixed(0)}%/season: promoted 9 seasons in a row ${(streak / runsAll * 100).toFixed(1)}% · avg longest promotion streak ${(maxStreakSum / runsAll).toFixed(1)}`);
}
