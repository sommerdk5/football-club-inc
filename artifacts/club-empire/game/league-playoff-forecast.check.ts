// Ladder Playoff forecast ("if the season ended now", views.ladderPlayoffView) vs the real
// playoff core plays at season end (core ladderPlayoff, stored in ls.po).
// Two measurements over many seeds / squads / Development strengths / seasons:
//   - final tables: the forecast on the FINAL tables of a season (the last matchday played
//     without ending the season) must name exactly the challenger and holder core picks.
//     This isolates the selection rules (tie-breaks, end-of-season divisions): must be 100 %.
//   - last round: the forecast one matchday before the season ends (what the player sees);
//     differs only where the final matchday changes the tables. Reported, loosely bounded.
import assert from 'node:assert/strict';
import type { Game } from './engine';
import { LEAGUE_CONFIG } from './league/config';
import { createLeague, playMatchdays } from './league';
import { clubWith, PERIOD } from './league/testSupport';
import { pickChallenger, pickHolder } from './league/core';
import { ladderPlayoffView } from './league/views';

// The shared selection helpers (core ladderPlayoff and the forecast both call them).
{
  const w = (id: number, row: [number, number, number, number, number], ref: number, extra: object = {}) => ({ t: { id, t: 1 as const, c: 1, ...extra }, row, ref });
  const tie: [number, number, number, number, number] = [6, 2, 2, 20, 10];
  assert.equal(pickChallenger([w(3, tie, 0.9), w(7, tie, 1.1)], 5)!.t.id, 7, 'equal rows: higher strength reference before lower id');
  assert.equal(pickChallenger([w(3, tie, 1), w(7, tie, 1)], 5)!.t.id, 3, 'then lowest id');
  assert.equal(pickChallenger([w(3, [9, 0, 1, 30, 5], 0.5, { cd: 5 }), w(7, tie, 1)], 5)!.t.id, 7, 'cooldown not eligible');
  assert.equal(pickChallenger([w(3, [9, 0, 1, 30, 5], 0.5, { x: 4 }), w(7, tie, 1)], 5)!.t.id, 7, 'dissolved team not eligible');
  assert.equal(pickChallenger([w(3, tie, 1, { c: 5 })], 5), undefined, 'first season not eligible');
  assert.equal(pickHolder([{ t: { id: 1, div: 4 }, pos: 6 }, { t: { id: 2, div: 5 }, pos: 2 }, { t: { id: 3, div: 5 }, pos: 2 }])!.t.id, 3, 'holder: lowest division (after moves), worst position, highest id');
}

const R = 2 * (LEAGUE_CONFIG.teamsPerGroup - 1);
// Same rules, one more round per season: the final matchday is played but the season does
// not end (pairings depend on the group size only, so the results are identical).
const noEnd = { ...LEAGUE_CONFIG, teamsPerGroup: LEAGUE_CONFIG.teamsPerGroup + 1 };

type Tally = { n: number; ch: number; ho: number; both: number };
const tally = (): Tally => ({ n: 0, ch: 0, ho: 0, both: 0 });
const final = tally(), last = tally();
let missing = 0, extra = 0, played = 0;
const mismatches: string[] = [];

const squads: number[][] = [[40, 0, 0, 0, 0], [50, 0, 0, 0, 0], [60, 0, 0, 0, 0], [45, 60, 0, 0, 0], [70, 75, 60, 0, 0], [55, 90, 75, 80, 0]];
for (const devMatch of [0.4, 0.6, 1.0]) {
  const cfg = { ...LEAGUE_CONFIG, devMatch };
  const noEndCfg = { ...noEnd, devMatch };
  for (let si = 0; si < squads.length; si++) {
    for (let seed = 1; seed <= 8; seed++) {
      const g = clubWith(900 + seed * 13 + si, squads[si], { level: (d, i) => 2 + d * 3 + ((i * 7 + seed) % 4) });
      g.ls = createLeague(g, PERIOD, cfg, false);
      let ls = g.ls;
      for (let season = 1; season <= 4; season++) {
        const pre = playMatchdays({ ...g, ls } as Game, R - 1, cfg)!;
        const at = (x: typeof pre) => ({ ...g, ls: x } as Game);
        const fin = playMatchdays(at(pre), 1, noEndCfg)!;
        const post = playMatchdays(at(pre), 1, cfg)!;
        assert.equal(post.cal.season, pre.cal.season + 1, 'the last matchday ends the season');
        for (let d = 0; d < 4; d++) {
          const real = (post.po ?? []).find(p => p[0] === pre.cal.season && p[1] === d) ?? null;
          const fF = ladderPlayoffView(at(fin), d)?.fixture ?? null;
          const fL = ladderPlayoffView(at(pre), d)?.fixture ?? null;
          if (real) played++;
          if (!real) { if (fF) extra++; continue; }
          if (!fF) missing++;
          for (const [t, f] of [[final, fF], [last, fL]] as const) {
            t.n++;
            const c = f?.challengerId === real[2], h = f?.holderId === real[3];
            if (c) t.ch++;
            if (h) t.ho++;
            if (c && h) t.both++;
          }
          if (fF && (fF.challengerId !== real[2] || fF.holderId !== real[3]) && mismatches.length < 5) mismatches.push(`devMatch ${devMatch} squad ${si} seed ${seed} s${pre.cal.season} d${d}: forecast ${fF.challengerId}/${fF.holderId}, real ${real[2]}/${real[3]}`);
        }
        ls = post;
      }
    }
  }
}

const pct = (a: number, n: number) => `${n ? ((100 * a) / n).toFixed(1) : '–'} %`;
const line = (name: string, t: Tally) => `${name}: challenger ${pct(t.ch, t.n)}, holder ${pct(t.ho, t.n)}, both ${pct(t.both, t.n)} (n=${t.n})`;
console.log(`playoffs played: ${played}`);
console.log(line('final tables', final));
console.log(line('last round  ', last));
if (mismatches.length) console.log(mismatches.join('\n'));
assert.ok(played >= 50, `enough playoffs to measure (${played})`);
assert.equal(missing, 0, 'every real playoff was forecast on the final tables');
assert.equal(extra, 0, 'no forecast without a real playoff on the final tables');
assert.equal(final.both, final.n, 'final tables: forecast = real playoff (challenger and holder)');
assert.ok(last.both / last.n >= 0.6, 'last round: forecast mostly right');
console.log('league-playoff-forecast checks passed');
