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
  careerLine, careerOf, formerLetter, squadTeams, teamEvents, topScorerRace, topScorers, TOP_SCORER_RULE, teamOverview, teamIdentity,
  ladderPlayoffView, milestonePayoutToast, playoffResult,
} from './league/views';
import { allocate, leagueOrder, teamAmbition } from './league/core';
import { SEASON_EVENT } from './league/types';
import { teamIdentityFullName, teamIdentityName } from './league/names';
import { createLeague, playMatchdays } from './league';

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
  for (const gr of dv.groups) eq([gr.dev, gr.summary?.teams, gr.summary?.dev], [null, 43, 40], 'collapsed: Development teams fold into the department summary line');
  eq(dv.visibleRows, 8, 'still best + one summary line per department');
  eq(dv.counts, q.counts, 'W/D/L counts ignore the Development League (A7)');
  const dvDept = hubView(dev, { md: 3, filter: 'all', expanded: new Set([2]), activeTeams: 200 });
  eq([dvDept.groups.find(x => x.d === 2)!.dev?.teams, dvDept.groups.find(x => x.d === 2)!.dev?.rows.length], [40, 0], 'expanded department: one compact Development League row');
  const dvOpen = hubView(dev, { md: 3, filter: 'all', expanded: new Set([2, devKey(2)]), activeTeams: 200 });
  eq(dvOpen.groups.find(x => x.d === 2)!.dev!.rows.length, 40, 'one more tap expands the Development League section');
  const dvChip = hubView(dev, { md: 3, filter: 2, expanded: new Set(), activeTeams: 200 });
  eq([dvChip.groups[0].dev?.teams, dvChip.groups[0].rows.length], [40, 4], 'department chip: ladder rows + compact Development row');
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
  let g = clubWith(21, [10, 16, 0, 0, 0], { level: (d, i) => (d === 1 ? (i < 2 ? promo[1] : promo[0] + 1) : 2) });
  g = { ...g, unlocked: [true, true, true, false, false] };
  const ls = g.ls!;
  const youth = activeTeams(ls, 1).filter(t => registeredIds(ls).has(t.id));
  eq(youth.length, 2, 'two Youth teams registered');
  eq(walkoverRisks(g).length, 0, 'no risk with full sides');
  const ready = g.players.filter(p => p.department === 1 && p.level >= promo[1]).map(p => p.id);
  eq(ready.length, 2, 'two players ready for Talent');
  const w = promotionWarning(g, ready);
  const yb = youth.find(t => t.s === 1)!;
  const ybName = teamIdentityFullName(ls, yb)!;
  ok(/^[A-Z][a-z]+( [A-Z][a-z]+)? Youth [A-Z][a-z]+$/.test(ybName), `permanent full name (${ybName})`);
  eq(teamIdentity(ls, yb), { name: teamIdentityName(ls, yb), full: ybName, role: 'B', slot: 'Youth B' }, 'teamIdentity: permanent name + role chip');
  eq(w, `${ybName} will have 6/8 players – next match is a walkover`, 'Promote warns before the damage');
  eq(promotionWarning(g, []), null, 'no warning without promotion');
  const after = { ...g, players: g.players.map(p => (ready.includes(p.id) ? { ...p, department: 2 } : p)) };
  const risks = walkoverRisks(after);
  eq(risks.map(r => [r.name, r.have, r.need]), [[ybName, 6, 8]], 'risk card data');
  const dept = departmentLeague(after, 1)!;
  eq(dept.format, '8v8', 'format label');
  eq(dept.warnings.length, 1, 'department card shows the warning');
  ok(hudMatchday(after).warn, 'HUD pill flags the risk');
  // Walkover result after the matchday.
  const played = playActive(after, 1);
  const rows = matchdayResults(played);
  const wo = rows.find(r => r.name === ybName)!;
  eq([wo.display, wo.role], [teamIdentityName(ls, yb), 'B'], 'row: short permanent name + role chip');
  eq([wo.gf, wo.ga, wo.walkover, wo.news], [0, 3, 'conceded', 'walkover'], 'walkover row 0–3');
  eq(wo.short, { have: 6, need: 8 }, 'only 6 of 8 players');
  ok(/walkover/.test(wo.a11y) && /only 6 of 8 players/.test(wo.a11y), 'walkover sentence for VoiceOver');
  const sum = matchdaySummary(rows, played.ls!.cal.md)!;
  ok(sum.consequence?.includes(`${ybName} walkover`) || sum.headline.includes(ybName), 'banner mentions the walkover by permanent name');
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
  eq(headerKicker(g), `DIV ${g.league.division}`, 'kicker = Senior division (U6)');
  // Without Senior, the kicker is the best-placed team.
  const y = playActive(clubWith(32, [20, 20, 0, 0, 0]), 2);
  const yA = activeTeams(y.ls!, 1).filter(t => registeredIds(y.ls!).has(t.id) && t.t !== 1);
  ok(yA.some(t => headerKicker(y) === `DIV ${t.div} · ${teamIdentityName(y.ls!, t)!.toUpperCase()}`), `kicker = best team by permanent name (${headerKicker(y)})`);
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
  // One source of truth (QA): department card, team page and core teamAmbition agree.
  for (let d = 0; d < 4; d++) for (const t of departmentLeague(old, d)?.teams ?? []) {
    eq(teamDetail(old, t.id)!.ambition, t.ambition, `same ambition on card and team page (${t.name})`);
    const tm = old.ls!.teams.find(x => x.id === t.id)!;
    eq(teamAmbition(old.ls!, tm, LEAGUE_CONFIG, registeredIds(old.ls!), { pos: t.pos, n: t.n }).text, t.ambition, 'from core teamAmbition');
    if (t.zone === 'down' && !t.development) ok(/drop zone/.test(t.ambition), 'standing-aware: drop zone wording');
  }
}

// --- 9. Core L1 additions: Development League rows, careers (C1), top scorer (C4), A2 letters
{
  // A7 at scale: 40-60 teams playing incl. the Development League.
  let g = clubWith(33, [150, 240, 240, 300, 22], { senior: true });
  g = playActive(g, 3);
  const ls = g.ls!;
  const playing = registeredIds(ls).size;
  ok(playing >= 40 && playing <= 70, `40-60+ youth teams in competition (${playing})`);
  const rows = matchdayResults(g);
  const dev = rows.filter(r => r.development);
  const lastMd = ls.cal.md - 1;
  const dsm = (ls.dsm ?? []).filter(x => x[0] === lastMd).reduce((n, x) => n + x[2] + x[3] + x[4], 0);
  ok(dsm > 20, `Development results summarised by core (${dsm})`);
  eq(dev.length, dsm, 'one Development row per Development result');
  const dr = (ls.dr ?? []).filter(x => x[0] === lastMd);
  eq(dev.length, dr.length, 'Development rows come from ls.dr (with the score)');
  for (const r of dev) {
    const x = dr.find(y => y[1] === r.teamId)!;
    ok(r.scored && r.gf === x[2] && r.ga === x[3] && r.role === 'Dev', `Development row ${r.display}: score ${r.gf}–${r.ga} from core, Dev chip`);
  }
  const dsmGoals = (ls.dsm ?? []).filter(x => x[0] === lastMd).reduce((a, x) => [a[0] + (x[6] ?? 0), a[1] + (x[7] ?? 0)], [0, 0]);
  eq([dev.reduce((n, r) => n + r.gf, 0), dev.reduce((n, r) => n + r.ga, 0)], dsmGoals, 'Development goals equal the core summary (dsm)');
  // Older save without ls.dr: rows fall back to the form, without a score (never invented).
  const oldSave = { ...g, ls: { ...ls, dr: undefined } } as Game;
  const oldDev = matchdayResults(oldSave).filter(r => r.development);
  eq(oldDev.length, dsm, 'fallback: one row per Development result');
  ok(oldDev.every(r => !r.scored && !/ to /.test(r.a11y)), 'fallback rows never invent a score');
  const counts = { w: dev.filter(r => r.res === 'W').length, d: dev.filter(r => r.res === 'D').length, l: dev.filter(r => r.res === 'L').length };
  const sums = (ls.dsm ?? []).filter(x => x[0] === lastMd).reduce((a, x) => ({ w: a.w + x[2], d: a.d + x[3], l: a.l + x[4] }), { w: 0, d: 0, l: 0 });
  eq(counts, sums, 'Development W/D/L equals the core summary');
  const hub = hubForGame(g, 'all', new Set()).view;
  const visible = hub.groups.reduce((n, gr) => n + gr.rows.length + (gr.hidden > 0 ? 1 : 0) + (gr.dev ? 1 + gr.dev.rows.length : 0), 0);
  ok(visible <= MAX_COLLAPSED_ROWS, `hub stays <= 12 rows with ${rows.length} results (${visible})`);
  const t0 = performance.now();
  for (let i = 0; i < 20; i++) { matchdayResults(g); departmentLeague(g, 3); }
  ok((performance.now() - t0) / 20 < 15, 'results + a big department card < 15 ms');
  const sum = matchdaySummary(rows, ls.cal.md)!;
  eq(sum.results, rows.filter(r => !r.friendly && !r.development).length, 'banner counts ladder teams + Senior only');

  // Squad team view = the league allocation (open point 5).
  const before = JSON.stringify(g.players);
  for (let d = 0; d < 4; d++) {
    const sq = squadTeams(g).get(d)!;
    const alloc = allocate(g, d, leagueOrder(ls, d), LEAGUE_CONFIG.allocation, LEAGUE_CONFIG.format[d]);
    eq(sq.teams.map(t => t.players.map(p => p.id)), leagueOrder(ls, d).map(t => (alloc.get(t.id) ?? []).map(p => p.id)), `squad teams = league allocation (dept ${d})`);
    const ids = [...sq.teams.flatMap(t => t.players), ...sq.spare].map(p => p.id);
    eq(new Set(ids).size, g.players.filter(p => p.department === d).length, `every player listed once (dept ${d})`);
    ok(g.players.filter(p => p.department === d).every(p => sq.label.has(p.id)), `every player has a team label (dept ${d})`);
  }
  eq(JSON.stringify(g.players), before, 'squad view never writes engine p.team');
  ok(squadTeams(g) === squadTeams({ ...g, activeSeconds: g.activeSeconds + 1 }), 'squad teams memoised across ticks');

  // C1: careers. Pre-league players are "Tracked from …"; a new Children recruit is homegrown.
  const anyOld = g.players.find(p => p.department === 2)!;
  const co = careerOf(g, anyOld.id)!;
  ok(co && !co.fullPath && co.trail.startsWith('Tracked from Talent') && !co.homegrown, 'pre-league player: tracked from, never homegrown');
  let h = playActive(clubWith(51, [12, 0, 0, 0, 0]), 1);
  const kid: Player = { id: h.nextId, name: 'Ola Westgaard', nationality: 'ZZ', department: 0, team: 0, level: 6 };
  h = { ...h, players: [...h.players, kid], nextId: h.nextId + 1 };
  eq(careerOf(h, kid.id), null, 'no career before the league has seen the player');
  h = playActive(h, 2);
  const kc = careerOf(h, kid.id)!;
  ok(kc.homegrown && kc.fullPath && kc.trail === 'Children', 'new Children recruit is HOMEGROWN');
  h = { ...h, unlocked: [true, true, false, false, false], players: h.players.map(p => (p.id === kid.id ? { ...p, department: 1 } : p)) };
  h = playActive(h, 1);
  const kc2 = careerOf(h, kid.id)!;
  eq(kc2.trail, 'Children → Youth', 'career trail follows the departments');
  ok(kc2.homegrown && kc2.stints.length === 2, 'still homegrown, two spells');
  ok(/HOMEGROWN|Children → Youth/.test(careerLine(h, kid.id)!.text + (careerLine(h, kid.id)!.homegrown ? 'HOMEGROWN' : '')), 'row line');

  // C4: Top Scorer of the Season with the criterion.
  const race = topScorerRace(g, 3);
  ok(race && /^\d+ goals? in \d+ match(es)?$/.test(race.text), `race text "${race?.text}"`);
  const old = playActive(clubWith(41, [25, 30, 30, 45, 0]), 24);
  const ts = topScorers(old)!;
  ok(ts.winners.length >= 4, 'Top Scorer of the Season per department after a finished season');
  ok(ts.winners.every(w => /^\d+ goals? in \d+ match(es)?$/.test(w.text) && w.name.length > 0), 'winner lines "12 goals in 10 matches"');
  eq(ts.rule, TOP_SCORER_RULE, 'criterion shown');
  ok(trophyCabinet(old)!.records.some(r => r.key.startsWith('scorer:')), 'scorer record in the record book');

  // A2: letters follow the standing; the team page keeps the id and says what changed.
  let swap: Game | null = null;
  for (let seed = 60; seed < 90 && !swap; seed++) {
    let x = clubWith(seed, [10, 30, 0, 0, 0]);
    for (let i = 0; i < 6 && !swap; i++) {
      x = playActive(x, 10);
      if ((x.ls!.sev ?? []).some(e => e[1] === SEASON_EVENT.relabel && e[3] === 1 && e[0] === x.ls!.cal.season)) swap = x;
    }
  }
  ok(swap, 'found an A/B letter change');
  if (swap) {
    const e = swap.ls!.sev!.filter(x => x[1] === SEASON_EVENT.relabel && x[3] === 1).pop()!;
    const t = swap.ls!.teams.find(x => x.id === e[2])!;
    eq(t.s, e[5], 'team now carries the new letter');
    const det = teamDetail(swap, t.id)!;
    ok(det.formerly && /^Was Youth [A-Z] last season$/.test(det.formerly), `former letter shown (${det.formerly})`);
    ok(teamEvents(swap, t.id).some(x => /letters follow the standing/.test(x.text)), 'season change listed');
    eq(formerLetter(swap, t.id), det.formerly, 'same text everywhere');
  }
}

// --- 10. Scalable team overview (Squad › Team view): 5 / 20 / 40 / 60 / 100 teams ----------
const OVERVIEW_SIZES: Record<number, number[]> = { 5: [1, 1, 1, 1], 20: [5, 5, 5, 4], 40: [10, 10, 10, 9], 60: [15, 15, 15, 14], 100: [25, 25, 25, 24] };
for (const [total, per] of Object.entries(OVERVIEW_SIZES)) {
  const size = createGame(1).config.teamSize;
  const g = playActive(clubWith(80 + Number(total), [...per.map((k, d) => k * size[d]), 16], { senior: true }), 1);
  const t0 = performance.now();
  const ov = teamOverview(g);
  const ms = performance.now() - t0;
  eq(ov.map(d => d.label), ['Children', 'Youth', 'Talent', 'Academy', 'Senior'], `${total}: five department sections`);
  eq(ov.reduce((n, d) => n + d.teams, 0), Number(total), `${total} teams in the overview`);
  per.forEach((k, d) => {
    const dep = ov[d];
    eq(dep.players, k * size[d], `${total}: dept ${d} player count`);
    eq(dep.ladder.map(t => t.role), ['A', 'B', 'C'].slice(0, Math.min(3, k)), `${total}: dept ${d} A–C ladder first, in role order`);
    ok(dep.ladder.every(t => !t.development), `${total}: ladder teams are not Development teams`);
    eq(dep.dev?.count ?? 0, Math.max(0, k - 3), `${total}: dept ${d} the rest in the Development League`);
    ok((dep.dev?.teams ?? []).every(t => t.development && t.role === 'Dev'), `${total}: Development teams carry the Dev role chip (no ladder letter)`);
    eq(new Set([...dep.ladder, ...(dep.dev?.teams ?? [])].map(t => t.id)).size, k, `${total}: every team once`);
    const listed = [...dep.ladder, ...(dep.dev?.teams ?? [])].reduce((n, t) => n + t.players, 0) + dep.spareIds.length;
    eq(listed, dep.players, `${total}: dept ${d} every player in exactly one team or the training squad`);
  });
  eq([ov[4].teams, ov[4].ladder[0]?.name], [1, 'Senior'], `${total}: Senior section`);
  // "Train <team>" (pre-L1 per-team training) is reachable on every team with players: the
  // expanded team row gets exactly that team's players (= the matchday allocation).
  per.forEach((_, d) => {
    const sq = squadTeams(g).get(d)!;
    for (const t of [...ov[d].ladder, ...(ov[d].dev?.teams ?? [])]) {
      eq(t.playerIds, sq.teams.find(x => x.id === t.id)!.players.map(p => p.id), `${total}: Train ${t.name} targets its players`);
      ok(t.players === 0 || t.playerIds.length === t.players, `${total}: Train ${t.name} reachable`);
    }
  });
  ok(teamOverview(g) === ov && teamOverview({ ...g, activeSeconds: g.activeSeconds + 1, cash: g.cash + 1 }) === ov, `${total}: memoised across ticks (stable reference)`);
  ok(ms < 60, `${total}: overview built in ${ms.toFixed(1)} ms`);
}

// --- 11. Integration with core L1 finish: permanent names, Ladder Playoff, honours, payouts --
{
  // Permanent names everywhere, role chip separate: every youth row/tile/page uses teamIdentity.
  let g = clubWith(9, [26, 40, 34, 52, 0]);
  g = playActive(g, 4);
  const ls = g.ls!;
  for (const t of ls.teams.filter(x => x.x === undefined && x.d < 4)) {
    const id = teamIdentity(ls, t);
    eq(id.name, teamIdentityName(ls, t), 'short name from core names.ts');
    eq(id.full, teamIdentityFullName(ls, t), 'full name from core names.ts');
    const det = teamDetail(g, t.id)!;
    eq([det.name, det.display, det.role], [id.full, id.name, id.role], `team page identity (${id.full})`);
    ok(!/^(Children|Youth|Talent|Academy) [A-Z]$/.test(det.name), 'no slot label as the team name');
  }
  for (const r of matchdayResults(g).filter(x => !x.senior)) ok(r.display.length > 0 && r.role !== null && r.name.startsWith(r.display.split(' ')[0]), `result row ${r.name}: name + role chip`);
  for (let d = 0; d < 4; d++) for (const t of departmentLeague(g, d)?.teams ?? []) eq(t.display, teamIdentityName(ls, ls.teams.find(x => x.id === t.id)!), 'department tile name');

  // Ladder Playoff: result, fixture (if the season ended now), cooldown; hub + banner note.
  const pc = { ...LEAGUE_CONFIG, devMatch: 0.4 };
  const base = clubWith(704, [50, 0, 0, 0, 0], { level: () => 4 });
  base.ls = createLeague(base, PERIOD, pc, false);
  const s2 = playMatchdays({ ...base, ls: playMatchdays(base, 10, pc)! }, 10, pc)!;
  const po = s2.po!.find(p => p[7] === p[2])!;
  const end = { ...base, ls: s2 } as Game;
  const mom = matchdayMoments(end);
  eq(mom.playoffs!.length, s2.po!.filter(p => p[0] === s2.cal.season - 1).length, 'playoff shown on the matchday that ended the season');
  const pr = playoffResult(s2, po);
  ok(pr.challengerWon && pr.text.startsWith(`Ladder Playoff: ${teamIdentityFullName(s2, s2.teams.find(t => t.id === po[2])!)} beat`) && pr.text.includes(`${po[4]}–${po[5]}`), `playoff result sentence with score (${pr.text})`);
  const sum = matchdaySummary(matchdayResults(end), s2.cal.md, mom)!;
  ok(!!sum.consequence?.includes('Ladder Playoff') || sum.headline.includes('Ladder Playoff'), 'season summary mentions the playoff');
  const s3 = playMatchdays({ ...base, ls: s2 }, 6, pc)!;
  const mid = { ...base, ls: s3 } as Game;
  const pv = ladderPlayoffView(mid, 0)!;
  ok(pv.last?.key === pr.key, 'department: latest playoff result');
  ok(pv.fixture !== null && pv.fixture.challengerId !== po[3], `department: fixture if the season ended now (${pv.fixture?.text})`);
  eq(pv.cooldowns.map(x => [x.id, x.text]), [[po[3], 'Can challenge again in 2 seasons']], 'cooldown of the team that lost its place');
  const holder = teamDetail(mid, po[3])!;
  eq(holder.playoff?.cooldown, 'Can challenge again in 2 seasons', 'team page: cooldown');
  ok(holder.playoff?.result?.key === pr.key, 'team page: playoff result');
  ok(holder.honours.some(h => h.text === 'Lost the Ladder Playoff' && h.tone === 'down'), 'team page: honour Lost the Ladder Playoff');
  ok(holder.events.some(e => /took its ladder place/.test(e.text)), 'season change names who took the place');
  eq(departmentLeague(mid, 0)!.teams.find(t => t.id === po[3])!.cooldown, 'Can challenge again in 2 seasons', 'department card: cooldown per team');
  const winner = teamDetail(mid, po[2])!;
  ok(winner.honours.some(h => h.text === 'Won the Ladder Playoff') && winner.events.some(e => /^Won the Ladder Playoff against/.test(e.text)), 'winner honours + events');
  const later = { ...base, ls: playMatchdays(mid, 4, pc)! } as Game;
  eq(teamDetail(later, po[3])!.playoff?.cooldown ?? null, 'Can challenge again in 1 season', 'cooldown counts down');
  // Development results with scores on the team page and the department card.
  const devId = s3.teams.find(t => t.t === 1 && (s3.dr ?? []).some(r => r[1] === t.id))!.id;
  const devRecent = teamDetail(mid, devId)!.recent;
  ok(devRecent.length > 0 && devRecent.every(r => /^\d+–\d+$/.test(r.score)), 'Development team page: results with scores');
  ok(departmentLeague(mid, 0)!.teams.filter(t => t.development).every(t => t.latest !== null && /^\d+–\d+$/.test(t.latest.score)), 'department card: latest Development score');

  // "Champions – promotion blocked" honour on the team page.
  const bg = clubWith(77, [30, 0, 0, 0, 0], { level: () => 3 });
  const bls = JSON.parse(JSON.stringify(bg.ls!)) as NonNullable<Game['ls']>;
  const [A, B, C] = activeTeams(bls, 0).sort((x, y) => x.s - y.s);
  const DA = bls.divs.find(D => D.m.includes(A.id))!, DB = bls.divs.find(D => D.m.includes(B.id))!, DC = bls.divs.find(D => D.m.includes(C.id))!;
  A.div = DA.div = 2; B.div = DB.div = 2; DA.grp = 0; DB.grp = 1; C.div = DC.div = LEAGUE_CONFIG.divisions[0];
  DA.r = DA.m.flatMap(x => (x > 0 ? [8, 1, 0, 30, 5] : [3, 0, 6, 10, 20]));
  DB.r = DB.m.flatMap(x => (x > 0 ? [9, 0, 0, 40, 0] : [3, 0, 6, 10, 20]));
  DC.r = DC.m.flatMap(x => (x > 0 ? [0, 0, 9, 0, 30] : [5, 0, 4, 20, 10]));
  bls.cal.round = 9;
  const blocked = { ...bg, ls: playMatchdays({ ...bg, ls: bls } as Game, 1)! } as Game;
  const bd = teamDetail(blocked, A.id)!;
  ok(bd.honours.some(h => h.text === 'Champions – promotion blocked' && h.tone === 'blocked'), 'honour: Champions – promotion blocked');
  ok(bd.history[0].text.endsWith('promotion blocked') && bd.history[0].tag === 'CHAMPIONS', 'history row: champions, promotion blocked');

  // Milestone payout toast: new paid flags only, cash only, never for an old-save league.
  const fresh = createGame(1_700_000_000_000);
  let m = { ...fresh, players: [...fresh.players, ...[6, 7].map(id => ({ id, name: `P${id}`, nationality: 'ZZ', department: 0, team: 0, level: 2 }))], nextId: 8 } as Game;
  m = advance(m, 1);
  const beforeFlags = [...m.claimed], cash0 = m.cash;
  const m2 = advance(m, PERIOD);
  const paid = LEAGUE_CONFIG.milestones.filter(x => x.reward > 0 && m2.claimed.includes(x.key) && !beforeFlags.includes(x.key)).reduce((n, x) => n + x.reward, 0);
  const toast = milestonePayoutToast(beforeFlags, m2.claimed, m2);
  ok(toast !== null && /^League milestone: first match/.test(toast) && toast.endsWith(`. $${paid} added to your cash`), `milestone toast (${toast})`);
  // QA L8: never a second "+$" next to the HUD's claimable milestone chip ("First steps +$5").
  ok(!toast!.includes('+$'), 'milestone toast shows no "+$" amount (already paid, not a chip)');
  ok(m2.cash >= cash0, 'cash paid by core, not by the UI');
  eq(milestonePayoutToast(m2.claimed, m2.claimed, m2), null, 'no toast without a new payout');
  const oldClub = clubWith(1, [20, 30, 30, 40, 0]);
  eq(milestonePayoutToast([], LEAGUE_CONFIG.milestones.map(x => x.key), oldClub), null, 'league created on an old save: badges, no cash toast');
}

console.log(`league-ui-data checks passed (${checks} assertions)`);
