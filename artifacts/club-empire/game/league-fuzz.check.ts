import assert from 'node:assert/strict';
import historic from './fixtures/historic-saves.json';
import baselines from './office-baseline.json';
import { act, advance, matchSeconds, parseSave, type Game } from './engine';
import { hashInts, playMatchdays, stream } from './league';
import { autopilot } from './sim';
import { allFixtures, invariants, json, oldBuild } from './league/testSupport';

// Property / fuzz test (06 §2.2): random fixture + 12 random operations, 300 sequences in CI
// (LEAGUE_FUZZ=<n> for more; LEAGUE_FUZZ_SEED to vary the generator). After EVERY operation:
// the state is valid, loading it again is a byte-identical no-op, team ids are monotonic,
// active teams = team slots, and nothing outside ls/lsq is changed by league code.

const sequences = Number(process.env.LEAGUE_FUZZ ?? 300);
const seed = Number(process.env.LEAGUE_FUZZ_SEED ?? 0xf00d);
const fixtures = allFixtures(historic, baselines).map(f => ({ label: f.label, game: parseSave(f.raw) }));
const ops = ['advance', 'old-build', 'autopilot', 'matchdays', 'reload', 'promote', 'sell', 'recruit', 'tick'] as const;
let steps = 0;
const t0 = Date.now();
function runSequence(seed: number, s: number) {
  const r = stream(hashInts(seed, s));
  const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
  const fx = pick(fixtures);
  let g: Game = fx.game;
  let lastNext = g.ls!.nextTeamId;
  const trail: string[] = [];
  for (let k = 0; k < 12; k++) {
    const op = pick(ops);
    trail.push(op);
    const before = g;
    switch (op) {
      case 'advance': g = advance(g, 60 + Math.floor(r() * 1200)); break;
      case 'old-build': g = parseSave(json(oldBuild.advance(oldBuild.parse(json(g)), 300 + Math.floor(r() * 3600)))); break;
      case 'autopilot': g = autopilot(g, 10); break;
      case 'matchdays': {
        const outside = json({ ...g, ls: undefined });
        g = { ...g, ls: playMatchdays(g, 1 + Math.floor(r() * 20)) };
        assert.equal(json({ ...g, ls: undefined }), outside, 'matchdays touch only ls');
        break;
      }
      case 'reload': g = parseSave(json(g)); break;
      case 'promote': g = act(g, { type: 'promote', ids: g.players.map(p => p.id) }).game; break;
      case 'sell': if (g.players.length > 1) g = act(g, { type: 'sell', id: pick(g.players).id }).game; break;
      case 'recruit': g = act({ ...g, cash: Math.max(g.cash, 100) }, { type: 'recruit' }).game; break;
      case 'tick': for (let i = 0; i < 5; i++) g = advance(g, 1); break;
    }
    steps++;
    const where = `sequence ${s} (${fx.label}): ${trail.join(' > ')}`;
    assert.deepEqual(invariants(g), [], where);
    const reloaded = parseSave(json(g));
    assert.equal(json(parseSave(json(reloaded))), json(reloaded), `${where}: load is idempotent`);
    assert.equal(json(reloaded.ls), json(g.ls), `${where}: loading a save written by this build is a no-op`);
    assert.ok(g.ls!.nextTeamId >= lastNext, `${where}: team ids monotonic`);
    lastNext = g.ls!.nextTeamId;
    // ...or the deadline was more than one period stale (hook.ts staleDeadline, analyse-cal-next §4):
    // then ONLY cal.next may change, and only forwards (review R1: no free pass for other changes).
    const strip = (l: NonNullable<Game['ls']>) => json({ ...l, cal: { ...l.cal, next: 0 } });
    const staleOnly = before.ls!.cal.next < g.activeSeconds - matchSeconds(g) && strip(g.ls!) === strip(before.ls!) && g.ls!.cal.next > before.ls!.cal.next;
    if (op === 'tick' || op === 'advance') assert.ok(before.ls === g.ls || before.ls!.cal.md < g.ls!.cal.md || before.ls!.teams.length < g.ls!.teams.length || staleOnly, `${where}: ls only changes on matchdays, team changes or a stale deadline moved forward`);
  }
}
// Regression fixture (analyse-cal-next): seed 15838, sequence 1300 (9f88976 5 seasons:
// old-build > reload > old-build > tick > recruit > old-build > tick) - reload after the tick
// used to move ls.cal.next. Always run, whatever LEAGUE_FUZZ / LEAGUE_FUZZ_SEED say.
runSequence(15838, 1300);
for (let s = 0; s < sequences; s++) runSequence(seed, s);
console.log(`league-fuzz: ${sequences} sequences, ${steps} operations, all valid and idempotent (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
