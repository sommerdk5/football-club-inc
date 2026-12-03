// QA (l1-qa-final): permanent team names. Uniqueness of ids 1..1200 per seed, determinism, wrap
// at 1201, longest names, and how far nextTeamId climbs in long runs.
// Run: node scripts/qa/run-ts.mjs . scripts/qa/names-final.ts
import { REPLACED_WORDS, teamIdentityFullName, teamIdentityName, teamNameParts } from '../game/league/names';
import { advance, createGame } from '../game/engine';
import { autopilot } from '../game/sim';
let dupSeeds = 0, wrapSame = 0; const seeds = 2000;
// rc-1.2.0: no replaced (D12) word may survive in any generated name (2000 seeds x 1200 ids x d 0..3).
const oldWords = new Set(REPLACED_WORDS.map(([o]) => o.toLowerCase()));
let leftovers = 0; const leftoverEx: string[] = []; let namesScanned = 0;
for (let s = 0; s < seeds; s++) { const seed = (s * 2654435761) >>> 0;
  for (let id = 1; id <= 1200; id++) for (let d = 0; d < 4; d++) { const n = teamIdentityFullName({ seed }, { id, d }); if (!n) continue; namesScanned++;
    for (const w of n.toLowerCase().split(/[^a-z']+/)) if (oldWords.has(w)) { leftovers++; if (leftoverEx.length < 5) leftoverEx.push(n); } } }
console.log(JSON.stringify({ replacedWords: REPLACED_WORDS.length, namesScanned, leftovers, leftoverEx }));
for (let s = 0; s < seeds; s++) {
  const seed = (s * 2654435761) >>> 0;
  const set = new Set<string>();
  for (let id = 1; id <= 1200; id++) set.add(teamIdentityName({ seed }, { id, d: 0 })!);
  if (set.size !== 1200) dupSeeds++;
  if (teamIdentityName({ seed }, { id: 1201, d: 0 }) === teamIdentityName({ seed }, { id: 1, d: 0 })) wrapSame++;
  if (json(teamNameParts(seed, 7)) !== json(teamNameParts(seed, 7))) dupSeeds += 1000;
}
function json(v: unknown) { return JSON.stringify(v); }
let longest = ''; for (let id = 1; id <= 1200; id++) for (let d = 0; d < 4; d++) { const n = teamIdentityFullName({ seed: 12345 }, { id, d })!; if (n.length > longest.length) longest = n; }
console.log(json({ seeds, dupSeeds, wrapSameAt1201: wrapSame, longestFull: longest, longestLen: longest.length, seniorName: teamIdentityName({ seed: 1 }, { id: 3, d: 4 }) }));
for (const seed of [1, 2]) { let g = createGame(1_700_000_000_000 + seed); for (let a = 0; a < 300 * 3600; a += 300) { g = autopilot(g); g = advance(g, 300); }
  console.log(json({ seed, hours: 300, nextTeamId: g.ls!.nextTeamId, activeTeams: g.ls!.teams.filter(t => t.x === undefined).length, teams: g.teams })); }
