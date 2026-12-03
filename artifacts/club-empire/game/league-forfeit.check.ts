import assert from 'node:assert/strict';
import { act, type Game } from './engine';
import { activeTeams, applyResult, LEAGUE_CONFIG, PLAYOFF_HOW, playMatchdays, registeredIds, RESULT_FLAGS, SEASON_EVENT, SEASON_FLAGS, startSeason, teamLetter, validateLeague } from './league';
import { playoffResult, teamEvents } from './league/views';
import { clubWith, clone, playActive } from './league/testSupport';

// Walkover / forfeit (G8, 06 §2.5): a registered team that cannot field its format on a
// matchday loses 0-3. It counts in the table and totals, but never in records or streaks,
// there are no fines (no money at all), and a team that is short at season start withdraws
// instead of playing a season of 0-3.

const cfg = LEAGUE_CONFIG;
const childrenA = (g: Game) => activeTeams(g.ls!, 0)[0];

// A. Mid-season walkover.
let g = clubWith(21, [5, 0, 0, 0, 0], { level: () => 3 });
assert.ok(registeredIds(g.ls!).has(childrenA(g).id), 'Children A registered with 5 players');
g = playActive(g, 4); // build some form first
const before = clone(childrenA(g));
const recBefore = clone(g.ls!.rec[0]);
const cash = g.cash;
const leaving = g.players.find(p => p.department === 0)!;
g = act(g, { type: 'sell', id: leaving.id }).game;
assert.equal(g.players.filter(p => p.department === 0).length, 4);
const ls1 = playMatchdays(g, 1)!;
const t = ls1.teams.find(x => x.id === before.id)!;
assert.equal(t.form.at(-1), 'F', 'form shows F');
assert.equal(t.fo[0], before.fo[0] + 1, 'walkover counted separately');
assert.deepEqual([t.tot[2] - before.tot[2], t.tot[3] - before.tot[3], t.tot[4] - before.tot[4]], [1, 0, cfg.forfeitGoals], '0-3 defeat in totals');
assert.deepEqual([t.stk[0], t.stk[1]], [0, 0], 'a conceded walkover ends the streaks');
assert.deepEqual([t.stk[2], t.stk[3]], [before.stk[2], before.stk[3]], 'best streaks unchanged');
assert.deepEqual(ls1.rec[0], recBefore, 'records ignore walkovers');
const last = ls1.recent.at(-1)!;
assert.deepEqual([last[1], last[2], last[3], last[5] & RESULT_FLAGS.forfeitLoss], [t.id, 0, cfg.forfeitGoals, RESULT_FLAGS.forfeitLoss], 'recent result flagged as walkover');
const D = ls1.divs.find(x => x.m.includes(t.id))!;
const i = D.m.indexOf(t.id);
assert.ok(D.r[i * 5 + 4] >= cfg.forfeitGoals, 'table row includes the 0-3');
assert.equal(g.cash, cash, 'no fine: the league never touches cash');

// B. Walkover winner: X, counted separately, no streak extension, no records (direct rule test).
{
  const ls = clone(ls1);
  const w = ls.teams.find(x => x.id === t.id)!;
  w.stk = [3, 3, 3, 3];
  const rec = clone(ls.rec[0]);
  applyResult(ls, w, cfg.forfeitGoals, 0, -1, RESULT_FLAGS.walkoverWin, cfg);
  assert.equal(w.form.at(-1), 'X');
  assert.equal(w.fo[1], t.fo[1] + 1);
  assert.deepEqual(w.stk, [3, 3, 3, 3], 'a walkover win does not extend streaks');
  assert.deepEqual(ls.rec[0], rec, 'a walkover win sets no record');
}

// C. Double walkover: both sides 0-3 defeats.
{
  let two = clubWith(22, [9, 0, 0, 0, 0], { level: () => 3 });
  const ls = clone(two.ls!);
  const [A] = activeTeams(ls, 0);
  // Synthetic group with two club teams (cannot happen in a league: own teams never meet).
  const Bt = { ...clone(A), id: ls.nextTeamId++, s: 1 };
  ls.teams.push(Bt);
  const grp = ls.divs[0];
  grp.m[grp.m.findIndex(x => x < 0)] = Bt.id;
  two = { ...two, players: two.players.slice(0, 2), teams: [2, 0, 0, 0, 0], ls };
  // Find a round where A and B meet.
  const out = playMatchdays(two, 10)!;
  const a = out.teams.find(x => x.id === A.id)!, b = out.teams.find(x => x.id === Bt.id)!;
  assert.ok(a.form.split('').every(c => c === 'F') && b.form.split('').every(c => c === 'F'), 'both short: only walkover defeats');
  assert.equal(a.tot[0] + b.tot[0], 0, 'nobody wins a double walkover');
  const meeting = out.recent.filter(r => (r[1] === A.id && r[4] === Bt.id) || (r[1] === Bt.id && r[4] === A.id));
  assert.equal(meeting.length, 4, 'they met twice (one line per side)');
  assert.ok(meeting.every(r => r[2] === 0 && r[3] === cfg.forfeitGoals && (r[5] & RESULT_FLAGS.forfeitLoss)), 'double walkover = 0-3 defeat for both');
}

// D. Short at season start: withdraws (no 0-3 season), re-enters later at the bottom.
{
  let s = clubWith(23, [5, 0, 0, 0, 0], { level: () => 3 });
  const id = childrenA(s).id;
  s = act(s, { type: 'sell', id: s.players[0].id }).game;
  s = playActive(s, 10); // finish season 1 with walkovers
  assert.equal(s.ls!.cal.season, 2);
  assert.ok(!registeredIds(s.ls!).has(id), 'team short at season start is withdrawn');
  assert.equal(childrenA(s).div, cfg.divisions[0], 'withdrawn team re-enters at the bottom');
  const md = s.ls!.recent.length;
  s = playActive(s, 3);
  assert.equal(s.ls!.recent.length, md, 'a withdrawn short team plays nothing (not even a walkover)');
  s = act(s, { type: 'recruit' }).game;
  s = playActive(s, 1);
  assert.equal(s.ls!.recent.at(-1)![5] & RESULT_FLAGS.friendly, RESULT_FLAGS.friendly, 'back to full format: friendlies until the next season start');
  s = playActive(s, 10);
  assert.ok(registeredIds(s.ls!).has(id), 're-registered at the next season start');
}

// E. Ladder Playoff when NEITHER side can field its format (QA l1-qa-final L2). It used to be
// stored as "0-0, decided on penalties" with the holder winning without a coin toss. Now it
// is an honest "not played": no score, no penalties, no coin, the holder keeps its place,
// and every text says so.
{
  const R = 2 * (cfg.teamsPerGroup - 1);
  let found = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const g = clubWith(300 + seed, [44, 0, 0, 0, 0], { level: (_d, i) => 2 + ((i * 7 + seed) % 4) });
    const pre = playMatchdays(g, 2 * R - 1)!;
    // Every Children player leaves before the last matchday of season 2: nobody can field 5v5.
    const g2 = { ...g, ls: pre, players: g.players.filter(p => p.department !== 0) } as Game;
    const out = playMatchdays(g2, 1)!;
    const po = (out.po ?? []).filter(p => p[0] === 2);
    if (!po.length) continue; // no eligible Development group winner this time
    found++;
    const [, , ch, ho, cg, hg, how, win] = po[0];
    assert.equal(how, PLAYOFF_HOW.noShow, 'double walkover recorded as not played (never as penalties)');
    assert.deepEqual([cg, hg, win], [0, 0, ho], 'no score; the holder keeps its place');
    const H = out.teams.find(t => t.id === ho)!, C = out.teams.find(t => t.id === ch)!;
    assert.ok(H.t !== 1 && H.cd === undefined, 'holder stays on the ladder, no cooldown');
    assert.equal(C.t, 1, 'challenger stays in the Development League');
    assert.equal((C.hist.at(-1)![8] & SEASON_FLAGS.enteredLadder) | (H.hist.at(-1)![8] & SEASON_FLAGS.droppedToDevelopment), 0, 'no ladder swap flags');
    const ev = (out.sev ?? []).find(e => e[0] === 2 && e[1] === SEASON_EVENT.playoff && e[2] === ch)!;
    assert.equal(ev[4], 2, 'season event: playoff not played');
    const r = playoffResult(out, po[0]);
    assert.equal(r.how, 'not-played');
    assert.equal(r.pens, false);
    assert.ok(/not played: neither .* could field 5v5/.test(r.text) && !/penalt/i.test(r.text) && !/0–0/.test(r.text), `result text is honest (${r.text})`);
    assert.ok(teamEvents({ ...g2, ls: out } as Game, ch).some(e => /^Ladder Playoff against .* not played: neither side could field 5v5$/.test(e.text)), 'team event text');
    assert.deepEqual(validateLeague(out, g2), [], 'the new encoding validates');
  }
  assert.ok(found >= 2, `double-walkover playoffs found (${found})`);
  // Texts for every stored encoding (0/1 are the original values; 2/3 new).
  const base = clubWith(303, [44, 0, 0, 0, 0]);
  const l = base.ls!;
  const [a, b] = activeTeams(l, 0);
  const text = (how: number, cg: number, hg: number, win: number) => playoffResult(l, [5, 0, a.id, b.id, cg, hg, how, win]).text;
  assert.match(text(PLAYOFF_HOW.played, 2, 1, a.id), / beat .* 2–1 and take the ladder place$/);
  assert.match(text(PLAYOFF_HOW.penalties, 1, 1, b.id), / on penalties after 1–1 and keep the ladder place$/);
  assert.match(text(PLAYOFF_HOW.walkover, cfg.forfeitGoals, 0, a.id), / on a walkover \(.* could not field 5v5\) and take the ladder place$/);
  assert.match(text(PLAYOFF_HOW.walkover, 0, cfg.forfeitGoals, b.id), / on a walkover \(.* could not field 5v5\) and keep the ladder place$/);
  assert.ok(!/[0-9]–[0-9]/.test(text(PLAYOFF_HOW.walkover, cfg.forfeitGoals, 0, a.id)), 'a walkover shows no match score');
}

// F. Letters after a withdrawal (QA l1-qa-final L3; repro autopilot seed 1, season 176,
// Children). Letters used to be settled BEFORE the short-team withdrawal, so a team that
// withdrew kept its letter (B) ahead of a registered team in a higher division (C). Now the
// final letters are set after registration: registered ladder teams by division, then
// waiting ladder teams (the withdrawn one), then Development teams. One event per change.
{
  const g = clubWith(41, [30, 0, 0, 0, 0], { level: () => 3 });
  const size = g.config.teamSize[0];
  assert.equal(g.teams[0], Math.ceil(30 / size));
  const l = clone(g.ls!);
  const lad = activeTeams(l, 0).filter(t => t.t !== 1).sort((a, b) => a.s - b.s);
  assert.equal(lad.length, 3, 'three ladder teams');
  // A in Division 3; B and C in Division 4 with B holding the higher id (best-first deals C
  // first inside a division, so B is the one left short).
  const [A, B, C] = lad;
  A.div = 3; B.div = 4; C.div = 4;
  [B.id, C.id] = [Math.max(B.id, C.id), Math.min(B.id, C.id)];
  const prev = new Set(lad.map(t => t.id));
  // One player short of three sides: the third team in league order (B) cannot field 5v5.
  const F = cfg.format[0], n = cfg.allocation === 'format-first' ? 3 * F - 1 : 2 * size + F - 1;
  const keep = g.players.filter(p => p.department === 0).sort((a, b) => b.level - a.level || a.id - b.id).slice(0, n);
  const short = { ...g, players: keep } as Game;
  l.sev = [];
  startSeason(short, l, cfg, prev, new Map());
  const reg = registeredIds(l);
  const byId = (id: number) => l.teams.find(t => t.id === id)!;
  assert.ok(reg.has(A.id) && reg.has(C.id) && !reg.has(B.id), 'B withdrew, A and C registered');
  assert.deepEqual([byId(A.id).s, byId(C.id).s, byId(B.id).s], [0, 1, 2], 'letters: A (Div 3), then C (Div 4) becomes B, the withdrawn team becomes C');
  assert.equal(byId(B.id).div, cfg.divisions[0], 'withdrawn team waits at the bottom');
  const rel = (l.sev ?? []).filter(e => e[1] === SEASON_EVENT.relabel);
  assert.deepEqual(rel.map(e => [e[2], teamLetter(e[4]), teamLetter(e[5])]).sort((a, b) => Number(a[0]) - Number(b[0])),
    [[C.id, 'C', 'B'], [B.id, 'B', 'C']].sort((a, b) => Number(a[0]) - Number(b[0])), 'one relabel event per net change');
  assert.ok((l.sev ?? []).some(e => e[1] === SEASON_EVENT.withdrew && e[2] === B.id), 'withdrawal event kept');
}

console.log('league-forfeit checks passed');
