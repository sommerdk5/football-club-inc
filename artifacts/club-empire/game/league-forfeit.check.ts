import assert from 'node:assert/strict';
import { act, type Game } from './engine';
import { activeTeams, applyResult, LEAGUE_CONFIG, playMatchdays, registeredIds, RESULT_FLAGS } from './league';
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

console.log('league-forfeit checks passed');
