import assert from 'node:assert/strict';
import { advance, parseSave, type Game } from './engine';
import {
  applyResult, createLeague, emptyArchive, LEAGUE_CONFIG, pendingLeagueMilestones, RESULT_FLAGS, settleLeagueMilestones,
} from './league';
import { clone, clubWith, json, PERIOD } from './league/testSupport';

// Ø1 (R3 §10): one-time club milestones. The flag lives in the EXISTING g.claimed (never in
// `ls`) and is set in the same transition as the cash. Exploit scenarios must pay exactly the
// configured total ($60) or less, never more, and a league created on an old save pays $0.
//
// Payouts are ON (owner decision at the L1 finish, 14-milepaele-oekonomi.md). Scenarios run
// each case with payouts on and off so the paid amount is the exact cash difference.

const cfg = LEAGUE_CONFIG;
const KEYS = cfg.milestones.map(m => m.key);
const TOTAL = cfg.milestones.reduce((s, m) => s + m.reward, 0);
assert.equal(TOTAL, 60, 'Ø1 total is $60');
assert.deepEqual(KEYS, ['ls.kickoff', 'ls.youth-win', 'ls.two-leagues', 'ls.first-trophy', 'ls.four-leagues']);
assert.equal(cfg.milestonePayouts, true, 'payouts are on (owner decision, re-baselined goldens)');
const DEFAULT = cfg.milestonePayouts;

/** A club whose league started with the club (a "new game"), not on an old save. */
function newClub(seed: number): Game {
  const g = clubWith(seed, [30, 45, 45, 60, 0]);
  g.ls = createLeague(g, PERIOD, cfg, false);
  return parseSave(json(g));
}

type Step = (g: Game, md: number) => Game;
/** Plays `n` matchdays twice (payouts on and off) and returns the paid amount and flags. */
function scenario(start: Game, n: number, step: Step = g => g): { paid: number; claimed: string[]; g: Game } {
  const run = (on: boolean) => {
    cfg.milestonePayouts = on;
    let g = clone(start);
    for (let md = 0; md < n; md++) g = advance(step(g, md), PERIOD);
    cfg.milestonePayouts = DEFAULT;
    return g;
  };
  const on = run(true), off = run(false);
  return { paid: Math.round((on.cash - off.cash) * 1e6) / 1e6, claimed: on.claimed.filter(k => k.startsWith('ls.')), g: on };
}

const once = (claimed: string[], label: string) => {
  assert.equal(new Set(claimed).size, claimed.length, `${label}: every key at most once`);
  for (const k of claimed) assert.ok(KEYS.includes(k), `${label}: unknown key ${k}`);
};

const report: string[] = [];

// A. Normal play: every milestone once, $60.
const A = scenario(newClub(1), 300);
once(A.claimed, 'A');
assert.deepEqual([...A.claimed].sort(), [...KEYS].sort(), 'A: all five reached in 300 matchdays');
assert.equal(A.paid, TOTAL, 'A: exactly $60');
for (const k of KEYS) assert.ok(!(k in A.g.ls!.ms), 'flags never live inside ls');
report.push(`A normal $${A.paid}`);

// B. Dissolve and recreate a department's teams every second matchday.
const dropDept = (g: Game, d: number): Game => {
  const x = clone(g);
  x.players = x.players.filter(p => p.department !== d);
  x.teams = x.teams.map((n, i) => (i === d ? (d === 0 ? 1 : 0) : n));
  return { ...x, ls: g.ls };
};
const fullB = newClub(2);
const B = scenario(fullB, 300, (g, md) => {
  if (md % 2 === 0) return dropDept(g, 1);
  const x = clone(g);
  const back = fullB.players.filter(p => p.department === 1 && !x.players.some(q => q.id === p.id));
  x.players = [...x.players, ...back];
  x.teams = x.teams.map((n, i) => (i === 1 ? fullB.teams[1] : n));
  return { ...x, ls: g.ls };
});
once(B.claimed, 'B');
assert.ok(B.paid <= TOTAL, `B: dissolve/recreate never pays more ($${B.paid})`);
assert.equal(B.paid, cfg.milestones.filter(m => B.claimed.includes(m.key)).reduce((s, m) => s + m.reward, 0), 'B: paid = sum of flags');
report.push(`B dissolve/recreate $${B.paid}`);

// C. Reload every matchday and settle again by hand (repeated claim).
const C = scenario(newClub(3), 300, g => {
  const x = parseSave(json(g));
  cfg.milestonePayouts && settleLeagueMilestones(x, cfg);
  return x;
});
once(C.claimed, 'C');
assert.equal(C.paid, TOTAL, 'C: reload + repeated settle = exactly $60');
report.push(`C reload+claim $${C.paid}`);

// D. `ls` corrupted and re-initialised (quarantine) every 50th matchday.
const D = scenario(newClub(4), 300, (g, md) => {
  if (md === 0 || md % 50 !== 0) return g;
  const broken = JSON.parse(json(g));
  broken.ls.teams = 'broken';
  const x = parseSave(json(broken));
  assert.ok(x.lsq && x.lsq.length >= 1, 'D: quarantined');
  return x;
});
once(D.claimed, 'D');
assert.ok(D.paid <= TOTAL, `D: re-initialisation never re-pays ($${D.paid})`);
report.push(`D reinit/50 $${D.paid}`);

// E. Withdraw / re-register: a department loses its players for two seasons, every 4 seasons.
const fullE = newClub(5);
const E = scenario(fullE, 300, (g, md) => {
  const phase = Math.floor(md / 20) % 4;
  if (phase >= 2) return dropDept(g, 2);
  if (g.players.some(p => p.department === 2)) return g;
  const x = clone(g);
  x.players = [...x.players, ...fullE.players.filter(p => p.department === 2)];
  x.teams = x.teams.map((n, i) => (i === 2 ? fullE.teams[2] : n));
  return { ...x, ls: g.ls };
});
once(E.claimed, 'E');
assert.ok(E.paid <= TOTAL, `E: withdraw/re-register never pays more ($${E.paid})`);
report.push(`E withdraw/re-register $${E.paid}`);

// F. A league created on an old save: all five as badges, no cash.
const F = scenario(clubWith(6, [30, 45, 45, 60, 0]), 300);
assert.deepEqual([...F.claimed].sort(), [...KEYS].sort(), 'F: badges written');
assert.equal(F.paid, 0, 'F: migrated save gets $0');
report.push(`F migrated $${F.paid}`);

// F2. Older build: g.claimed with unknown 'ls.*' ids still loads (parseSave only checks strings).
const reloaded = parseSave(json(A.g));
assert.deepEqual(reloaded.claimed, A.g.claimed);

// G. Conditions (R3 §10.3).
{
  const g = newClub(7);
  const ls = clone(g.ls!);
  ls.ms = {};
  const t = ls.teams.find(x => x.d === 0)!;
  applyResult(ls, t, cfg.forfeitGoals, 0, -1, RESULT_FLAGS.walkoverWin, cfg);
  assert.ok(!('first-win' in ls.ms), 'G: a walkover win is not a youth win');
  assert.ok('first-match' in ls.ms, 'G: kickoff may come from any match');
  applyResult(ls, t, 2, 1, -1, 0, cfg);
  assert.ok('first-win' in ls.ms, 'G: a real win is');
  // Only one department with a ladder team: no two-leagues ever.
  cfg.milestonePayouts = true;
  let one = clubWith(8, [30, 0, 0, 0, 0]);
  one.ls = createLeague(one, PERIOD, cfg, false);
  for (let i = 0; i < 60; i++) one = advance(one, PERIOD);
  cfg.milestonePayouts = DEFAULT;
  assert.ok(!one.claimed.includes('ls.two-leagues') && !one.claimed.includes('ls.four-leagues'), 'G: one department is not two leagues');
  assert.ok(one.claimed.includes('ls.kickoff'));
  // Friendlies alone (team never registered) give the kickoff and nothing else.
  const fr = clone(one);
  fr.ls = { ...clone(one.ls!), ms: { 'first-match': 1 }, arc: emptyArchive() };
  fr.claimed = fr.claimed.filter(k => !k.startsWith('ls.'));
  assert.deepEqual(pendingLeagueMilestones(fr, cfg).map(m => m.key), ['ls.kickoff']);
}

// H. Settle is idempotent and a no-op while payouts are off.
{
  const g = clone(A.g);
  const before = json(g);
  const pending = clone(A.g);
  pending.claimed = pending.claimed.filter(k => !k.startsWith('ls.'));
  assert.equal(settleLeagueMilestones(pending, { ...cfg, milestonePayouts: false }), 0, 'off: nothing paid');
  assert.ok(!pending.claimed.some(k => k.startsWith('ls.')), 'off: nothing flagged');
  assert.equal(settleLeagueMilestones(g, cfg), 0);
  cfg.milestonePayouts = true;
  assert.equal(settleLeagueMilestones(g, cfg), 0, 'nothing left to pay');
  cfg.milestonePayouts = DEFAULT;
  assert.equal(json(g), before);
}

// I. A frozen newer-revision league (unknown shape) is never read for milestones.
{
  const g = clone(A.g);
  g.claimed = g.claimed.filter(k => !k.startsWith('ls.'));
  const future = parseSave(json({ ...g, ls: { rev: 99, teams: 'unknown', ms: { 'first-match': 1 } } }));
  cfg.milestonePayouts = true;
  const after = advance(future, 3 * PERIOD);
  cfg.milestonePayouts = DEFAULT;
  assert.deepEqual(after.claimed, g.claimed, 'no flags from a frozen league');
  assert.deepEqual(after.ls, future.ls);
}

console.log(`league-milestones: ${report.join(', ')} (max $${TOTAL}); conditions and idempotency ok`);
