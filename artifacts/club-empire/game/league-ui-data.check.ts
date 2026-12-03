// L1-b UI data: the pure view models behind the league screens (game/league/views.ts).
// Covers: the latest-matchday results (incl. exact "places moved" reconstruction), the A7
// collapse rule (<= 12 rows), early-game mode, walkover warnings (department card, Promote
// button, HUD), one banner summary per matchday (W/D/L, Senior money only), header kicker,
// tables/zones, the trophy cabinet, and that the views stay O(teams) and tick-stable.
import assert from 'node:assert/strict';
import { advance, createGame, leagueEligibility, type Game, type Player } from './engine';
import { LEAGUE_CONFIG } from './league/config';
import { activeTeams, registeredIds, standings } from './league/core';
import { clubWith, playActive, PERIOD } from './league/testSupport';
import {
  departmentLeague, growTheMatchday, headerKicker, headerKickerCached, hubForGame, hubView, hudMatchday, matchdayResults, matchdaySummary,
  MAX_COLLAPSED_ROWS, devKey, matchdayMoments, promotionWarning, tableWindow, teamDetail, trophyCabinet, walkoverRisks, walkoverRisksCached, zoneOf, type ResultRow,
} from './league/views';

let checks = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); checks++; };
const eq = <T>(a: T, b: T, msg: string) => { assert.deepEqual(a, b, msg); checks++; };

// --- 1. Results of the latest matchday, places moved reconstructed exactly ---------------
{
  let g = clubWith(11, [25, 40, 30, 45, 0]);
  g = playActive(g, 3);
  let exact = 0;
  for (let step = 0; step < 25; step++) {
    const ls = g.ls!;
    const before = new Map<number, number>();
    const midSeason = ls.cal.round < 9; // the next matchday is not a season finale
    for (const D of ls.divs) {
      const id = D.m.find(x => x > 0)!;
      before.set(id, standings(ls, D, g.club.name).findIndex(i => D.m[i] === id) + 1);
    }
    g = playActive(g, 1);
    const rows = matchdayResults(g);
    const ladder = rows.filter(r => !r.friendly);
    eq(ladder.length, g.ls!.divs.length || ladder.length, 'one ladder row per registered team');
    for (const r of rows) ok(r.a11y.length > 20 && r.a11y.includes(r.name), 'every row has one VoiceOver sentence');
    if (midSeason) {
      for (const r of ladder) {
        ok(r.pos !== null, 'mid-season rows know their position');
        if (r.move !== null && before.has(r.teamId) && g.ls!.cal.round > 1) { eq(r.pos! + r.move, before.get(r.teamId)!, `exact previous position for ${r.name}`); exact++; }
      }
    } else {
      for (const r of ladder) eq(r.news === 'final' || r.news === 'walkover', true, 'season finale rows are news');
    }
  }
  ok(exact >= 30, `previous positions verified (${exact})`);
}

// --- 2. Collapse rule (A7): never more than 12 rows when collapsed; one tap expands -------
const fake = (d: number, s: number, news: ResultRow['news'] = null, res: 'W' | 'D' | 'L' = 'W'): ResultRow => ({
  key: `${d}:${s}`, teamId: d * 100 + s + 1, d, s, name: `T${d}${s}`, div: 3 + s, opponent: 'X', home: true, gf: res === 'L' ? 0 : 2, ga: res === 'W' ? 0 : res === 'D' ? 2 : 1,
  res, walkover: news === 'walkover' ? 'conceded' : null, friendly: false, development: false, pos: 1, move: 0, zone: null, tag: null, news, short: null, senior: d === 4, amount: d === 4 ? 100 : null, a11y: 'x',
});
{
  // 60 teams, every one with news: the worst case.
  const rows: ResultRow[] = [];
  for (const d of [4, 3, 2, 1, 0]) for (let s = 0; s < (d === 4 ? 1 : 15); s++) rows.push(fake(d, s, s % 3 === 0 ? 'walkover' : s % 3 === 1 ? 'final' : 'debut'));
  const v = hubView(rows, { md: 9, filter: 'all', expanded: new Set(), activeTeams: 61 });
  ok(v.collapsed, 'collapses above 8 rows');
  ok(v.visibleRows <= MAX_COLLAPSED_ROWS, `hard cap 12 (got ${v.visibleRows})`);
  for (const gr of v.groups) eq(gr.rows[0].s, 0, `best team of ${gr.label} always shown`);
  const total = v.groups.reduce((n, gr) => n + gr.rows.length + (gr.summary?.teams ?? 0), 0);
  eq(total, rows.length, 'nothing is lost: shown + summarised = all results');
  const ex = hubView(rows, { md: 9, filter: 'all', expanded: new Set([1]), activeTeams: 61 });
  eq(ex.groups.find(x => x.d === 1)!.rows.length, 15, 'one tap expands the department');
  const f = hubView(rows, { md: 9, filter: 2, expanded: new Set(), activeTeams: 61 });
  eq(f.groups.length, 1, 'filter chip shows one department');
  eq(f.groups[0].rows.length, 15, 'filtered department is never folded');
  eq(v.chips.length, 6, 'All + 5 department chips');
  // Quiet matchday, 15 teams: best team per department + summary line.
  const quiet: ResultRow[] = [];
  for (const d of [3, 2, 1, 0]) for (let s = 0; s < 4; s++) quiet.push(fake(d, s, null, s === 1 ? 'L' : 'W'));
  const q = hubView(quiet, { md: 2, filter: 'all', expanded: new Set(), activeTeams: 16 });
  eq(q.visibleRows, 8, '4 departments x (best + summary)');
  eq(q.groups[0].summary, { teams: 3, w: 2, d: 0, l: 1 }, 'summary row counts W/D/L');
  // Development League (unbounded teams): one compact row per department, one tap expands.
  const dev: ResultRow[] = [...quiet];
  for (const d of [3, 2, 1, 0]) for (let s = 0; s < 40; s++) dev.push({ ...fake(d, 10 + s, s % 4 === 0 ? 'walkover' : null, s % 3 === 0 ? 'L' : 'W'), div: 0, development: true });
  const dv = hubView(dev, { md: 3, filter: 'all', expanded: new Set(), activeTeams: 200 });
  ok(dv.visibleRows <= MAX_COLLAPSED_ROWS, `160 development teams still <= 12 rows (${dv.visibleRows})`);
  for (const gr of dv.groups) eq([gr.dev?.teams, gr.dev?.rows.length], [40, 0], 'compact Development League row');
  eq(dv.counts, q.counts, 'W/D/L counts ignore the Development League (A7)');
  const dvOpen = hubView(dev, { md: 3, filter: 'all', expanded: new Set([devKey(2)]), activeTeams: 200 });
  eq(dvOpen.groups.find(x => x.d === 2)!.dev!.rows.length, 40, 'one tap expands the Development League section');
  const dvSum = matchdaySummary(dev, 3)!;
  eq(dvSum.results, quiet.length, 'banner counts ladder teams only');
  // 8 rows or fewer: full list.
  const small = hubView(quiet.slice(0, 8), { md: 2, filter: 'all', expanded: new Set(), activeTeams: 8 });
  ok(!small.collapsed && small.visibleRows === 8, 'no folding at 8 rows');
}

// --- 3. Early game: only Children A ------------------------------------------------------
{
  let g = createGame(1_700_000_000_000);
  const kids: Player[] = Array.from({ length: 6 }, (_, i) => ({ id: 100 + i, name: `Kid ${i}`, nationality: 'ZZ', department: 0, team: 0, level: 1 + (i % 3) }));
  g = { ...g, players: kids, nextId: 200 };
  const h0 = hudMatchday(g);
  ok(h0.label.startsWith('MATCHDAY'), `HUD shows the matchday from the start (${h0.label})`);
  ok(!h0.label.includes('SENIOR'), 'no SENIOR XI lock state');
  g = playActive(g, 2);
  const { view, results } = hubForGame(g, 'all', new Set());
  ok(results.length >= 1, 'Children A plays (friendly or league)');
  ok(view.early && !view.showChips, 'early mode hides filters and grouping');
  ok(growTheMatchday(g).length >= 1, 'Grow the matchday card has a next step');
  const s = matchdaySummary(results, g.ls!.cal.md)!;
  ok(s.single !== null && s.seniorAmount === null, 'single result banner, no money for youth');
  const empty = clubWith(5, [0, 0, 0, 0, 0]);
  eq(empty.ls!.divs.length, 0, 'nobody registered without players');
  const h = hudMatchday(empty);
  eq(h.label, 'LOCAL LEAGUE', 'no players: pill counts players to the first team');
  eq(h.value, '0/5', 'LOCAL LEAGUE 0/5');
  eq(headerKicker(empty), 'LOCAL LEAGUE', 'kicker without a team');
}

// --- 4. Walkover warnings: department card, Promote button, HUD ---------------------------
{
  // Youth: 23 players = Youth A 15 (team size) + Youth B 8 (format): two registered teams.
  const promo = createGame(1).config.promotion;
  let g = clubWith(21, [10, 23, 0, 0, 0], { level: (d, i) => (d === 1 ? (i < 2 ? promo[1] : promo[0] + 1) : 2) });
  g = { ...g, unlocked: [true, true, true, false, false] };
  const ls = g.ls!;
  const youth = activeTeams(ls, 1).filter(t => registeredIds(ls).has(t.id));
  eq(youth.length, 2, 'two Youth teams registered');
  eq(walkoverRisks(g).length, 0, 'no risk with full sides');
  const ready = g.players.filter(p => p.department === 1 && p.level >= promo[1]).map(p => p.id);
  eq(ready.length, 2, 'two players ready for Talent');
  const w = promotionWarning(g, ready);
  eq(w, 'Youth B will have 6/8 players – next match is a walkover', 'Promote warns before the damage');
  eq(promotionWarning(g, []), null, 'no warning without promotion');
  const after = { ...g, players: g.players.map(p => (ready.includes(p.id) ? { ...p, department: 2 } : p)) };
  const risks = walkoverRisks(after);
  eq(risks.map(r => [r.name, r.have, r.need]), [['Youth B', 6, 8]], 'risk card data');
  const dept = departmentLeague(after, 1)!;
  eq(dept.format, '8v8', 'format label');
  eq(dept.warnings.length, 1, 'department card shows the warning');
  ok(hudMatchday(after).warn, 'HUD pill flags the risk');
  // Walkover result after the matchday.
  const played = playActive(after, 1);
  const rows = matchdayResults(played);
  const wo = rows.find(r => r.name === 'Youth B')!;
  eq([wo.gf, wo.ga, wo.walkover, wo.news], [0, 3, 'conceded', 'walkover'], 'walkover row 0–3');
  eq(wo.short, { have: 6, need: 8 }, 'only 6 of 8 players');
  ok(/walkover/.test(wo.a11y) && /only 6 of 8 players/.test(wo.a11y), 'walkover sentence for VoiceOver');
  const sum = matchdaySummary(rows, played.ls!.cal.md)!;
  ok(sum.consequence?.includes('Youth B walkover') || sum.headline.includes('Youth B'), 'banner mentions the walkover');
}

// --- 5. One banner per matchday: counts ladder teams + Senior; Senior money only ----------
{
  let g = clubWith(31, [20, 30, 30, 40, 20], { senior: true });
  ok(leagueEligibility(g).eligible, 'senior active');
  g = advance(g, PERIOD);
  const rows = matchdayResults(g);
  const senior = rows.find(r => r.senior);
  ok(senior && senior.amount !== null, 'Senior row with its matchday income');
  eq(rows[0].senior, true, 'Senior first');
  for (const r of rows) if (!r.senior) eq(r.amount, null, 'youth rows never show money');
  const s = matchdaySummary(rows, g.ls!.cal.md)!;
  eq(s.w + s.d + s.l, rows.filter(r => !r.friendly).length, 'W/D/L counts ladder teams and Senior');
  eq(s.seniorAmount, senior!.amount, 'banner money = Senior income');
  ok(s.a11y.startsWith(`Matchday ${g.ls!.cal.md} full time.`), 'banner sentence');
  eq(headerKicker(g), `SENIOR DIV ${g.league.division}`, 'kicker = Senior division (U6)');
  // Without Senior, the kicker is the best-placed team.
  const y = playActive(clubWith(32, [20, 20, 0, 0, 0]), 2);
  ok(/^YOUTH [A-Z] · DIV \d+$/.test(headerKicker(y)), `kicker = best team (${headerKicker(y)})`);
}

// --- 6. Tables, zones, team page, trophies ------------------------------------------------
{
  eq(zoneOf(0, 5, 2, 6), 'up', 'bottom division promotes two');
  eq(zoneOf(0, 5, 6, 6), null, 'nobody goes down from the bottom');
  eq(zoneOf(1, 1, 1, 6), null, 'Division 1 winner is champion, no promotion');
  eq(zoneOf(1, 4, 6, 6), 'down', 'last place relegated');
  let g = playActive(clubWith(41, [25, 30, 30, 45, 0]), 34);
  const dept = departmentLeague(g, 0)!;
  ok(dept.tables.length >= 1, 'Children tables');
  const t = dept.tables[0];
  eq(t.rows.length, LEAGUE_CONFIG.teamsPerGroup, 'full group table');
  eq(t.rows.filter(r => r.own).length, 1, 'own teams never meet');
  const win = tableWindow(t.rows, 5);
  ok(win.length === 5 && win.some(r => r.own), 'mini table window contains the team');
  const d = teamDetail(g, t.teamId)!;
  ok(d.strength !== null && d.divAvg !== null, 'Strength x · Division avg y');
  ok(d.history.length >= 3, 'season history');
  ok(d.next === null || (d.next.winPct === null || (d.next.winPct >= 0 && d.next.winPct <= 1)), 'win chance');
  const tro = trophyCabinet(g)!;
  ok(tro.seasons >= 3, 'cabinet reads the permanent archive');
  ok(tro.shelves.every(s => s.items.length > 0), 'no empty shelves (U8: no future tournaments)');
  ok(tro.shelves.flatMap(s => s.items).every(i => !/cup|coming/i.test(i.title)), 'no locked future tournaments');
}

// --- 7. Performance and tick stability ----------------------------------------------------
{
  // A large club: 3 ladder teams per youth department + friendlies + Senior.
  let g = clubWith(51, [60, 90, 90, 120, 22], { senior: true });
  g = playActive(g, 4);
  const t0 = performance.now();
  const N = 200;
  for (let i = 0; i < N; i++) { const r = matchdayResults(g); hubView(r, { md: 1, filter: 'all', expanded: new Set(), activeTeams: 30 }); matchdaySummary(r, 1); }
  const per = (performance.now() - t0) / N;
  ok(per < 5, `results + hub + summary in ${per.toFixed(2)} ms (< 5 ms)`);
  // HUD memo: the walkover allocation is not redone on a tick that changes nothing structural.
  const a = walkoverRisksCached(g);
  const ticked = { ...g, cash: g.cash + 1, activeSeconds: g.activeSeconds + 1 } as Game;
  ok(walkoverRisksCached(ticked) === a, 'HUD risk check is memoised across ticks');
  ok(headerKickerCached(ticked) === headerKickerCached(g), 'kicker stable across ticks');
  const t1 = performance.now();
  for (let i = 0; i < 1000; i++) hudMatchday({ ...ticked, activeSeconds: ticked.activeSeconds + i } as Game);
  const hud = (performance.now() - t1) / 1000;
  ok(hud < 0.5, `HUD pill per tick ${hud.toFixed(3)} ms`);
  // ls is untouched by views.
  const before = JSON.stringify(g.ls);
  matchdayResults(g); departmentLeague(g, 1); teamDetail(g, g.ls!.teams[0].id); trophyCabinet(g); promotionWarning(g, g.players.map(p => p.id));
  eq(JSON.stringify(g.ls), before, 'views never write ls');
}

// --- 8. Club feel: CLUB FIRST, record breaks, headline rules, goals, badges, ambition -----
{
  // A new club: the first league win on some matchday is a CLUB FIRST on exactly that matchday.
  let g = clubWith(61, [12, 0, 0, 0, 0]);
  let seen = 0, firstWinMd = -1;
  for (let i = 0; i < 40; i++) {
    g = playActive(g, 1);
    const m = matchdayMoments(g);
    if (m.firsts.includes('first league win')) { seen++; firstWinMd = g.ls!.cal.md; }
  }
  eq(seen, 1, 'CLUB FIRST: first league win is reported exactly once');
  eq(g.ls!.ms['first-win'] + 1, firstWinMd, 'on the matchday it happened');
  // Headline rules: title > CLUB FIRST > promotion > record > Senior > biggest win.
  const base = [fake(4, 0, null, 'L'), fake(1, 0, null, 'W')];
  eq(matchdaySummary(base, 5)!.headline, 'T40 lost 0–1', 'Senior result leads without news');
  eq(matchdaySummary(base, 5, { firsts: ['first league title'], records: [] })!.headline, 'CLUB FIRST: first league title', 'CLUB FIRST beats Senior');
  eq(matchdaySummary(base, 5, { firsts: [], records: ['Youth League record: biggest win · Youth A 7–0'] })!.headline, 'Youth League record: biggest win · Youth A 7–0', 'record beats Senior');
  const champ = [{ ...fake(1, 0), tag: 'CHAMPIONS', news: 'final' as const }, fake(4, 0)];
  const cs = matchdaySummary(champ, 10, { firsts: ['first league title'], records: [] })!;
  eq(cs.headline, 'T10 are champions!', 'a title beats a CLUB FIRST');
  ok(cs.consequence?.includes('CLUB FIRST: first league title'), 'the CLUB FIRST moves to the consequence line');
  // Goals and badges from the archive; ambition on the team page.
  const old = playActive(clubWith(41, [25, 30, 30, 45, 0]), 46);
  const tro = trophyCabinet(old)!;
  eq(tro.goals.map(x => x.key), ['double', 'treble', 'crown'], 'locked Junior Double/Treble/Crown goals');
  ok(tro.goals.every(x => x.progress.length > 0), 'goal progress text');
  ok(tro.badges.length === 4 && tro.badges.every(b => b.tier >= 0 && b.tier <= b.tiers), 'badge ladders');
  ok(tro.badges.find(b => b.key === 'seasons')!.tier >= 0, 'season badge');
  const ya = old.ls!.teams.find(t => t.d === 1 && t.s === 0)!;
  ok((teamDetail(old, ya.id)!.ambition ?? '').length > 10, 'Next ambition on the team page');
  ok(departmentLeague(old, 1)!.teams.every(t => t.ambition.length > 10), 'Next ambition per team on the department card');
}

console.log(`league-ui-data checks passed (${checks} assertions)`);
