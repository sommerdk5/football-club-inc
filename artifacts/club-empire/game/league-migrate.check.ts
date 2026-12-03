import assert from 'node:assert/strict';
import historic from './fixtures/historic-saves.json';
import baselines from './office-baseline.json';
import { advance, parseSave, type Game } from './engine';
import { activeTeams, LEAGUE_CONFIG, migrateLeague, migrateLeagueOnLoad, registeredIds, validateLeague, LS_REV } from './league';
import { allFixtures, clone, invariants, json, oldBuild, PERIOD, stripLeague, withoutLeague } from './league/testSupport';

// League migration across EVERY known save shape (06 §2.1): additive, idempotent,
// reload-stable, valid, one stable team identity per slot, and readable by an older build.

const cfg = LEAGUE_CONFIG;
const fixtures = allFixtures(historic, baselines);
assert.ok(fixtures.length >= 39, `fixtures: ${fixtures.length}`);
let assertions = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); assertions++; };
const eq = (a: unknown, b: unknown, msg: string) => { assert.deepEqual(a, b, msg); assertions++; };

for (const { label, raw } of fixtures) {
  const before = raw.slice();
  const g = parseSave(raw);
  ok(raw === before, `${label}: input string untouched`);
  ok(g.ls && g.ls.rev === LS_REV, `${label}: ls created at current rev`);
  eq(validateLeague(g.ls, g, cfg), [], `${label}: valid`);
  eq(invariants(g), [], `${label}: invariants`);

  // Additive: the league step only adds ls; every other byte is what the loader produced.
  const plain = stripLeague(g);
  const migrated = migrateLeague(plain, PERIOD);
  eq(json(withoutLeague(migrated)), json(plain), `${label}: league migration is additive`);
  eq(json(plain), json(stripLeague(parseSave(json(plain)))), `${label}: nothing outside ls changes on reload`);
  eq(g.rng, plain.rng, `${label}: g.rng untouched`);

  // Idempotent and reload-stable.
  eq(json(migrateLeague(migrated, PERIOD)), json(migrated), `${label}: migrate(migrate(x)) === migrate(x)`);
  const again = parseSave(json(g));
  eq(json(again), json(g), `${label}: parse(stringify(parse(x))) === parse(x)`);
  const inPlace = clone(g);
  eq(migrateLeagueOnLoad(inPlace, PERIOD), 'ok', `${label}: second load is a no-op`);
  eq(json(inPlace), json(g), `${label}: second load leaves bytes unchanged`);

  // Team identity: one active team per slot, unique ids, youth at the bottom, Senior mirrored.
  const ls = g.ls!;
  const fromScratch = JSON.parse(raw).ls === undefined;
  for (let d = 0; d < 5; d++) eq(activeTeams(ls, d).length, g.teams[d], `${label}: dept ${d} slots`);
  ok(new Set(ls.teams.map(t => t.id)).size === ls.teams.length, `${label}: unique ids`);
  ok(ls.teams.every(t => t.id < ls.nextTeamId), `${label}: ids below nextTeamId`);
  if (fromScratch) {
    for (const t of activeTeams(ls).filter(t => t.d < 4)) eq(t.div, t.t === 1 ? 0 : cfg.divisions[t.d], `${label}: existing youth team starts at the bottom (T2) or in the Development League`);
    ok(activeTeams(ls).every(t => t.cm === -1), `${label}: pre-league teams marked cm = -1`);
  }
  const senior = activeTeams(ls, 4)[0];
  if (senior) {
    eq(senior.div, g.league.division, `${label}: Senior division mirrored`);
    if (fromScratch) eq(senior.ttl[1], g.league.history.filter(h => h.promoted).length, `${label}: Senior promotions mirrored exactly once`);
    if (fromScratch) eq(senior.hist.length, Math.min(cfg.histSeasons, g.league.history.length), `${label}: Senior seasons mirrored`);
    ok(senior.hist.length <= cfg.histSeasons, `${label}: Senior history capped`);
  }
  // Registration at league start (G7): every registered team can field its format.
  const reg = registeredIds(ls);
  for (let d = 0; d < 4; d++) {
    const n = g.players.filter(p => p.department === d).length;
    const regs = activeTeams(ls, d).filter(t => reg.has(t.id)).length;
    const ladderRegs = activeTeams(ls, d).filter(t => reg.has(t.id) && t.t !== 1).length;
    ok(ladderRegs <= cfg.maxLeagueTeamsPerDept, `${label}: dept ${d} ladder teams within maxLeagueTeamsPerDept`);
    // No cap on teams (A9 + Development League): every team that can field its format plays.
    if (fromScratch) eq(regs, Math.min(activeTeams(ls, d).length, Math.floor(n / cfg.format[d])), `${label}: dept ${d} every team with a full side registers`);
  }

  // Older build (no league code): opens the save, keeps ls byte-identical, plays exactly as without ls.
  const oldLoaded = oldBuild.parse(json(g));
  eq(json(oldLoaded.ls), json(g.ls), `${label}: older build keeps ls byte-identical`);
  const oldPlayed = oldBuild.advance(oldLoaded, 3 * 3600);
  const noLeaguePlayed = advance(stripLeague(g), 3 * 3600);
  eq(json(stripLeague(oldPlayed)), json(noLeaguePlayed), `${label}: older build plays exactly as without ls`);
  eq(json(oldPlayed.ls), json(g.ls), `${label}: older build never writes ls`);
  // ...and the next load by this build catches up exactly once.
  const back = parseSave(json(oldPlayed));
  eq(invariants(back), [], `${label}: after downgrade + upgrade`);
  ok(back.ls!.nextTeamId >= ls.nextTeamId, `${label}: team ids never re-used`);
  const s2 = activeTeams(back.ls!, 4)[0];
  if (s2) {
    const newSeasons = oldPlayed.league.history.filter(h => h.season > ls.sen);
    eq(s2.ttl[1], (senior?.ttl[1] ?? 0) + newSeasons.filter(h => h.promoted).length, `${label}: seasons an older build played are mirrored exactly once`);
    eq(json(parseSave(json(back)).ls), json(back.ls), `${label}: catch-up is idempotent`);
  }
  ok(back.ls!.cal.next >= back.activeSeconds, `${label}: no burst of catch-up matchdays after a downgrade`);
}

// A save from a NEWER build (higher ls.rev) is frozen: kept byte-identical, never played.
{
  const g = parseSave(fixtures.find(f => f.label === 'current league-rich mid-season')!.raw);
  const future = { ...clone(g), ls: { ...clone(g.ls!), rev: LS_REV + 1, futureField: [1, 2, 3] } } as unknown as Game;
  const loaded = parseSave(json(future));
  eq(json(loaded.ls), json(future.ls), 'newer revision kept byte-identical (refuse to downgrade)');
  const played = advance(loaded, 3600);
  eq(json(played.ls), json(future.ls), 'newer revision is never played or synced by this build');
  eq(played.lsq, undefined, 'newer revision is not quarantined');
}

console.log(`league-migrate: ${fixtures.length} fixtures, ${assertions} assertions passed`);
