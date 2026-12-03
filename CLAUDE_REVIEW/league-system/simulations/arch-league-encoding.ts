/** Arkitektur: hvor meget sparer tuple-kodning af careers/teams? (100 timer). Kør: esbuild ... --outfile=/var/tmp/arch-league-encoding.mjs && node /var/tmp/arch-league-encoding.mjs */
import { advance, createGame, matchSeconds } from '../../../artifacts/club-empire/game/engine';
import { autopilot } from '../../../artifacts/club-empire/game/sim';
import { migrateLeague, playYouthMatchday, type G } from '../prototype-migration/league-core';
let g: G = migrateLeague(createGame(1_700_000_000_000));
for (let md = 0; md < 100 * 12; md++) { g = autopilot(g) as G; g = advance(g, matchSeconds(g)) as G; g = migrateLeague(g); playYouthMatchday(g); }
const ls = g.ls!; const b = (x: unknown) => JSON.stringify(x).length;
const carT = ls.car.map(c => [c.id, c.n, c.na, c.j, c.k, c.pk, c.sg, ...c.st.flat()]);
const teamT = ls.teams.map(t => [t.id, t.d, t.s, t.c, t.cm, t.x ?? -1, t.div, t.best, t.pend ?? 0, ...t.row, t.form, ...t.tot, ...t.fo, ...t.stk, ...t.ttl, t.hist.flat(), t.top.flat()]);
console.log(`100h: careers obj ${b(ls.car)} B -> tuple ${b(carT)} B; teams obj ${b(ls.teams)} B -> tuple ${b(teamT)} B; hist-andel af teams ${b(ls.teams.map(t => t.hist))} B; teams=${ls.teams.length} careers=${ls.car.length} save=${b(g)} B`);
