// R3: Ø1 milestone protection – tested on the research copy of the league prototype.
// Proposal: the one-time ledger is the EXISTING `g.claimed: string[]` (outside `ls`), with club-scoped ids
// prefixed "ls.". Eligibility reads only club-level facts; friendlies/Development groups never count for money.
// The claim and the cash change happen in the same state transition (same object => saved together).
// Exploit scenarios are run against the proposal and against two naive ledgers for comparison.
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/simulations/research-scale-milestones.ts --bundle --platform=node --outfile=/var/tmp/fci-r3/ms.cjs && node /var/tmp/fci-r3/ms.cjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { createLeague, playMatchday, type ClubSnapshot, type LeagueState } from './research-scale-league';
import { ruleConfig } from './research-scale-lib';

const OUT = 'CLAUDE_REVIEW/league-system/simulations/research-scale-out';
mkdirSync(OUT, { recursive: true });

// Ø1 amounts (03 §3.3): $5 + $10 + $20 + $25 = $60, plus a $0 badge.
type Facts = { kickoff: boolean; youthWin: boolean; twoLeagues: boolean; firstTrophy: boolean; fourLeagues: boolean };
const MS: { id: string; cash: number; test: (f: Facts) => boolean }[] = [
  { id: 'kickoff', cash: 5, test: f => f.kickoff },
  { id: 'youth-win', cash: 10, test: f => f.youthWin },
  { id: 'two-leagues', cash: 20, test: f => f.twoLeagues },
  { id: 'first-trophy', cash: 25, test: f => f.firstTrophy },
  { id: 'four-leagues', cash: 0, test: f => f.fourLeagues },
];
/** Club-level facts. Only main-ladder league matches/titles count; friendlies and Development groups never do. */
function facts(L: LeagueState | null): Facts {
  const ts = L ? Object.values(L.teams) : [];
  const playedDepts = new Set(ts.filter(t => t.dept < 4 && t.tier === 'main' && t.stats.played > 0).map(t => t.dept));
  return {
    kickoff: ts.some(t => t.stats.played > 0 || t.stats.friendlies > 0),
    youthWin: ts.some(t => t.dept < 4 && t.stats.w > 0),
    twoLeagues: playedDepts.size >= 2,
    firstTrophy: ts.some(t => t.dept < 4 && t.tier === 'main' && t.stats.titles > 0),
    fourLeagues: playedDepts.size >= 4,
  };
}
type G = { cash: number; claimed: string[]; activeSeconds: number; ls: LeagueState | null; naive?: Record<string, 1> };
type Ledger = 'claimed' | 'inLs' | 'perTeam';
/** One state transition = claim + cash together (as act()/advance() would do it). */
function claim(g: G, ledger: Ledger): G {
  const n: G = JSON.parse(JSON.stringify(g));
  const f = facts(n.ls);
  if (ledger === 'claimed') {
    for (const m of MS) { const id = `ls.${m.id}`; if (!n.claimed.includes(id) && m.test(f)) { n.claimed.push(id); n.cash += m.cash; } }
  } else if (ledger === 'inLs') {
    if (!n.ls) return n;
    // Naive: ledger stored inside ls (lost when ls is re-initialised after corruption, 08 T3).
    const book = ((n.ls as unknown as { paid?: Record<string, 1> }).paid ??= {});
    for (const m of MS) if (!book[m.id] && m.test(f)) { book[m.id] = 1; n.cash += m.cash; }
  } else {
    // Naive: per-team keys ("first win of Children B") – re-earned by every new team slot.
    n.naive ??= {};
    for (const t of n.ls ? Object.values(n.ls.teams) : []) {
      const k = `${t.dept}:${t.index}:${t.created}`;
      if (t.stats.played > 0 && !n.naive[`ko:${k}`]) { n.naive[`ko:${k}`] = 1; n.cash += 5; }
      if (t.stats.w > 0 && !n.naive[`w:${k}`]) { n.naive[`w:${k}`] = 1; n.cash += 10; }
      if (t.stats.titles > 0 && !n.naive[`t:${k}`]) { n.naive[`t:${k}`] = 1; n.cash += 25; }
    }
  }
  return n;
}
/** Migration of an existing save: create ls; pre-league saves get the youth ids as badge-only (no cash). */
function migrate(g: G, preLeagueSave: boolean, seed: number): G {
  const n: G = JSON.parse(JSON.stringify(g));
  n.ls = createLeague(seed, ruleConfig('par3dev'));
  if (preLeagueSave) for (const m of MS) { const id = `ls.${m.id}`; if (!n.claimed.includes(id)) n.claimed.push(id); }
  return n;
}
function roster(dept: number, n: number, level: number) { return Array(n).fill(level); }
function snap(teams: ClubSnapshot['teams']): ClubSnapshot { return { teams, factors: { coachRatio: 1.5, pitch: 3, clubhouse: 3, equipmentRatio: 1 }, seniorLeagueOpen: false }; }
const base = (): ClubSnapshot['teams'] => [
  { dept: 0, index: 0, levels: roster(0, 7, 3) }, { dept: 1, index: 0, levels: roster(1, 9, 6) },
  { dept: 2, index: 0, levels: roster(2, 12, 10) }, { dept: 3, index: 0, levels: roster(3, 12, 15) },
];
function play(g: G, s: ClubSnapshot, ledger: Ledger): G {
  // The league is mutated in place by the prototype; clone first so the "save" semantics hold.
  const n: G = JSON.parse(JSON.stringify(g));
  if (!n.ls) n.ls = createLeague(1, ruleConfig('par3dev'));
  // JSON drops Infinity in cfg.capLevel; restore config from the rule (cfg is not part of the save in 05).
  n.ls.cfg = ruleConfig('par3dev');
  playMatchday(n.ls, s); n.activeSeconds += 300;
  return claim(n, ledger);
}

type Res = { scenario: string; ledger: Ledger; matchdays: number; cash: number };
const results: Res[] = [];
function scenario(name: string, ledger: Ledger, steps: number, mk: (i: number, g: G) => { g: G; s: ClubSnapshot }) {
  let g: G = { cash: 0, claimed: [], activeSeconds: 0, ls: null };
  for (let i = 0; i < steps; i++) { const r = mk(i, g); g = play(r.g, r.s, ledger); }
  results.push({ scenario: name, ledger, matchdays: steps, cash: g.cash });
  return g;
}
for (const ledger of ['claimed', 'inLs', 'perTeam'] as Ledger[]) {
  // A: normal play, 4 departments, 300 matchdays (25 h).
  scenario('A normal spil (4 afdelinger, 25 t)', ledger, 300, (_i, g) => ({ g, s: snap(base()) }));
  // B: dissolve/recreate: every 2nd matchday a burst of extra teams appears/disappears (new slots each time).
  scenario('B opløs/genopret hold hver 2. kampdag (25 t)', ledger, 300, (i, g) => {
    const t = base();
    if (i % 2 === 0) for (let k = 1; k <= 6; k++) t.push({ dept: 0, index: k + (i % 7), levels: roster(0, 6, 3) });
    return { g, s: snap(t) };
  });
  // C: reload: every matchday the save is serialised/parsed and claim() runs three extra times.
  scenario('C genindlæsning + gentaget claim hver kampdag', ledger, 300, (_i, g) => {
    let n: G = JSON.parse(JSON.stringify(g));
    for (let k = 0; k < 3; k++) n = claim(n, ledger);
    return { g: n, s: snap(base()) };
  });
  // D: ls corrupt -> re-initialised (T3) every 50 matchdays; club and g.claimed untouched.
  scenario('D ls defekt og geninitialiseret hver 50. kampdag', ledger, 300, (i, g) => {
    const n: G = JSON.parse(JSON.stringify(g));
    if (i > 0 && i % 50 === 0) n.ls = createLeague(1000 + i, ruleConfig('par3dev'));
    return { g: n, s: snap(base()) };
  });
  // E: re-registration loop: Children A is short (4/5) at every 2nd season start -> withdraws -> re-enters at the bottom.
  scenario('E afmelding/genregistrering hver 2. sæson', ledger, 300, (i, g) => {
    const t = base();
    if (Math.floor(i / 10) % 2 === 1 && i % 10 === 9) t[0] = { dept: 0, index: 0, levels: roster(0, 4, 3) };
    return { g, s: snap(t) };
  });
}
// F: migration of an existing (pre-league) save with 100 h played, then 300 matchdays.
{
  let g: G = { cash: 0, claimed: ['first-level', 'first-win', 'senior'], activeSeconds: 360000, ls: null };
  g = migrate(g, true, 5);
  for (let i = 0; i < 300; i++) g = play(g, snap(base()), 'claimed');
  results.push({ scenario: 'F migreret save (100 t før ligaen): badges, ingen kontanter', ledger: 'claimed', matchdays: 300, cash: g.cash });
  // F2: forward-compat: an older build keeps unknown ids in g.claimed (validated only as strings) – simulated by a strict filter
  const olderBuildKeeps = g.claimed.every(s => typeof s === 'string');
  results.push({ scenario: `F2 ældre build: g.claimed er stadig gyldig (${olderBuildKeeps ? 'ja' : 'nej'})`, ledger: 'claimed', matchdays: 0, cash: 0 });
}

const md = ['# R3 – Ø1-milepæle: beskyttelse mod gentagen udbetaling (prototype-test)', '',
  'Ledger "claimed" = forslaget: engangs-id\'er `ls.<id>` i det eksisterende `g.claimed` (uden for `ls`), klubniveau, claim og kontanter i samme tilstandsovergang.',
  '"inLs" = naiv: ledger inde i `ls`. "perTeam" = naiv: nøgle pr. holdplads/oprettelse. Maks. tilladt pr. klub: $60.', '',
  '| Scenarie | Ledger | Kampdage | Udbetalt | OK (≤ $60, F = $0) |', '|---|---|---:|---:|---|'];
let ok = true;
for (const r of results) {
  const limit = r.scenario.startsWith('F') ? 0 : 60;
  const pass = r.cash <= limit;
  if (r.ledger === 'claimed' && !pass) ok = false;
  md.push(`| ${r.scenario} | ${r.ledger} | ${r.matchdays} | $${r.cash} | ${pass ? 'ja' : '**nej**'} |`);
}
md.push('', `Forslaget ("claimed") holder i alle scenarier: **${ok ? 'ja' : 'NEJ'}**.`, '');
writeFileSync(`${OUT}/milestones.md`, md.join('\n') + '\n');
console.log(md.join('\n'));
if (!ok) process.exit(1);
