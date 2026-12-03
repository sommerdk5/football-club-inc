// Real-progression timeline for the visual work (dev-only research harness, not app code).
// Plays ONE club with the real engine + the real "manager" autopilot from game/sim.ts (the same policy the
// balance checks use), fixed seed, and snapshots the state after 10 min, 1 h, 10 h and 100 h of play time.
// Run (from repo root, node_modules available):  tsx CLAUDE_REVIEW/visual/harness/timeline/timeline.ts
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, advance, matchSeconds, parseSave, count, fanCeiling, economy, type Game } from '../../../../artifacts/club-empire/game/engine';
import { autopilot } from '../../../../artifacts/club-empire/game/sim';
import { OFFICE_KEYS, ownsOffice } from '../../../../artifacts/club-empire/game/offices';
import { visualStages, academyLevel } from '../../../../artifacts/club-empire/game/grounds';

const here = dirname(fileURLToPath(import.meta.url));
const SEED = 7;                     // same seed as engine.check.ts' 100-season run
const POINTS: [string, number][] = [['10min', 600], ['1h', 3600], ['10h', 36000], ['100h', 360000]];

const standLevels = (g: Game) => g.stadium.north + g.stadium.south + g.stadium.east + g.stadium.west;
const officesOwned = (g: Game) => OFFICE_KEYS.filter(k => k !== 'headquarters' && ownsOffice(g, k));

/** Stage rules exactly as proposed in 00-brief-og-trin.md §2.1 (monotone: permanent purchases + league.best). */
function clubStage(g: Game) {
  const sl = standLevels(g), offices = officesOwned(g).length;
  const s2 = { talentUnlocked: g.unlocked[2], stadiumOwned: g.stadiumOwned, pitchesGte4: g.facilities.pitch >= 4 };
  const s3 = { stadiumOwned: g.stadiumOwned, seniorUnlocked: g.unlocked[4], standLevelsGte16: sl >= 16, bestDivLte12OrOffices5: g.league.best <= 12 || offices >= 5 };
  const s4 = { bestDivLte4OrHQ: g.league.best <= 4 || ownsOffice(g, 'headquarters'), standLevelsGte40: sl >= 40 };
  const is2 = Object.values(s2).some(Boolean), is3 = Object.values(s3).every(Boolean), is4 = is3 && Object.values(s4).every(Boolean);
  return { stage: is4 ? 4 : is3 ? 3 : is2 ? 2 : 1, conditions: { stage2_anyOf: s2, stage3_allOf: s3, stage4_allOf: s4 } };
}

function snapshot(label: string, played: number, g: Game) {
  const vs = visualStages(g), st = clubStage(g);
  const depts = ['Children', 'Youth', 'Talent', 'Academy', 'Senior'];
  return {
    label, playedSeconds: Math.round(played), playedHours: +(played / 3600).toFixed(2), seed: SEED, policy: 'manager (game/sim.ts autopilot, acts every match interval)',
    stage: st.stage, stageConditions: st.conditions,
    league: { season: g.league.season, division: g.league.division, best: g.league.best, seasonsPlayed: g.league.history.length },
    fans: Math.round(g.fans), fanCeiling: Math.round(fanCeiling(g)), cash: Math.round(g.cash), netPerSecond: +economy(g).net.toFixed(2),
    players: count(g), departments: depts.map((name, d) => ({ name, unlocked: g.unlocked[d], teams: g.teams[d], players: count(g, d) })),
    facilities: g.facilities, stadiumOwned: g.stadiumOwned, stadium: g.stadium, standLevels: standLevels(g),
    offices: { owned: officesOwned(g), count: officesOwned(g).length, headquarters: ownsOffice(g, 'headquarters') },
    academyLevel: academyLevel(g),
    visualStages: vs, // per-building visual tier 0..4 from the app's own game/grounds.ts (TIER_STEPS 1/3/6/12)
    save: JSON.stringify(g),
  };
}

let g = createGame(SEED);
g = parseSave(JSON.stringify(g));
let played = 0, i = 0;
const t0 = Date.now();
const events: { atHours: number; event: string }[] = [];
let lastStage = 1, lastDiv = g.league.best, hadStadium = false;
const note = (e: string) => events.push({ atHours: +(played / 3600).toFixed(2), event: e });
for (const [label, target] of POINTS) {
  while (played < target) {
    g = autopilot(g);
    const step = Math.min(matchSeconds(g), target - played);
    g = advance(g, step); played += step; i++;
    const st = clubStage(g).stage; if (st !== lastStage) { note(`stage ${lastStage} -> ${st}`); lastStage = st; }
    if (!hadStadium && g.stadiumOwned) { hadStadium = true; note('stadium built'); }
    if (g.league.best < lastDiv && [16, 12, 8, 4, 1].some(d => g.league.best <= d && lastDiv > d)) note(`best division ${g.league.best}`);
    lastDiv = g.league.best;
  }
  const snap = snapshot(label, played, parseSave(JSON.stringify(g))); // round-trip through the real save validator
  writeFileSync(join(here, `state-${label}.json`), JSON.stringify(snap, null, 1));
  const { save, ...rest } = snap;
  console.log(label, JSON.stringify({ stage: rest.stage, league: rest.league, fans: rest.fans, players: rest.players, facilities: rest.facilities, stadiumOwned: rest.stadiumOwned, standLevels: rest.standLevels, offices: rest.offices.count, hq: rest.offices.headquarters, vs: rest.visualStages, saveKB: Math.round(save.length / 1024) }), `${((Date.now() - t0) / 1000).toFixed(1)}s`);
}
writeFileSync(join(here, 'events.json'), JSON.stringify({ seed: SEED, policy: 'manager', events }, null, 1));
console.log(JSON.stringify(events));
