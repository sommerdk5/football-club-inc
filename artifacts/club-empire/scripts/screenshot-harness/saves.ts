// Synthetic saves for the screenshot harness (dev only). Fictional clubs; deterministic.
// Bundled and run by run.mjs; prints JSON { scenarios: [...] } to stdout.
import { advance, createGame, matchSeconds, type Game, type Player } from '../../game/engine';
import { clubWith, PERIOD, playActive } from '../../game/league/testSupport';
import { SEASON_EVENT, type DivState } from '../../game/league/types';
import { activeTeams, createLeague, LEAGUE_CONFIG, playMatchdays, settleLeagueMilestones } from '../../game/league';
import { teamIdentityFullName } from '../../game/league/names';

type Shot = { name: string; route: string; note: string; wait?: number; fullPage?: boolean; clicks?: ({ testId: string } | { text: string })[]; focus?: string; focusBefore?: string; measureRenders?: boolean };
type Scenario = { key: string; save: Game; shots: Shot[] };
const out: Scenario[] = [];
const club = (g: Game, name: string, shortName: string, primary: string, secondary: string): Game => ({ ...g, club: { ...g.club, name, shortName, primary, secondary } });
const idOf = (g: Game, d: number, s: number) => g.ls!.teams.find(t => t.d === d && t.s === s && t.x === undefined)!.id;
/** Puts the next shared matchday `sec` seconds ahead so the harness catches the live banner. */
function matchdaySoon(g: Game, sec: number): Game {
  const x = JSON.parse(JSON.stringify(g)) as Game;
  if (x.stadiumOwned && x.players.filter(p => p.department === 4).length >= 11) x.league.matchTimer = matchSeconds(x) - sec;
  x.ls!.cal.next = x.activeSeconds + sec;
  return x;
}

// 1. Early game: a new club, only Children A (7 players), three matchdays played.
{
  let g = club(createGame(1_700_000_000_000), 'Harbourside FC', 'HAR', '#2E5EAA', '#FFFFFF');
  const more: Player[] = [6, 7].map(id => ({ id, name: id === 6 ? 'Ola Westgaard' : 'Theo Brannick', nationality: 'ZZ', department: 0, team: 0, level: 2 }));
  g = { ...g, players: [...g.players, ...more], nextId: 8, cash: 84 };
  g = playActive(g, 3);
  out.push({ key: 'early', save: g, shots: [
    { name: '01-early-matchday-hub', route: '/league', note: 'Early game: only Children A, no chips/grouping, Grow the matchday' },
    { name: '02-early-club-hud', route: '/', note: 'Club tab: HUD pill MATCHDAY n · m:ss, kicker CHILDREN A · DIV 5' },
  ] });
  out.push({ key: 'early-banner', save: matchdaySoon(g, 3), shots: [
    { name: '03-early-banner', route: '/', note: 'Matchday banner with a single result', wait: 6000 },
  ] });
}

// 2. Mid game (~10 h of matchdays): Senior + 3 ladder teams per youth department.
{
  let g = club(clubWith(9, [26, 40, 34, 52, 20], { senior: true }), 'Harbourside FC', 'HAR', '#2E5EAA', '#FFFFFF');
  for (let i = 0; i < 116; i++) g = advance(g, 300);
  g = { ...g, cash: Math.max(g.cash, 48_600) };
  out.push({ key: 'mid', save: g, shots: [
    { name: '04-mid-matchday-hub', route: '/league', note: 'Mid game (~10 h): all results, collapsed per department' },
    { name: '06-mid-trophies', route: '/league?view=trophies', note: 'Trophy cabinet + record book' },
    { name: '07-mid-department-youth', route: '/squad?department=1', note: 'Squad › Youth: League card, tables, next match' },
    { name: '08-mid-team-youth-a', route: `/team/${idOf(g, 1, 0)}`, note: 'Team page Youth A' },
    { name: '09-mid-team-senior', route: `/team/${idOf(g, 4, 0)}`, note: 'Team page Senior' },
    { name: '22-mid-team-view-player-card', route: '/squad?department=1&view=team', note: 'Team view: Talent opened from Youth, Talent A expanded, a player tapped: the card opens under the row (department follows)', focusBefore: 'overview-dept-0',
      clicks: [{ testId: 'overview-dept-2' }, { testId: `overview-team-${idOf(g, 2, 0)}` }, { testId: `player-${[...g.players].filter(p => p.department === 2).sort((a, b) => b.level - a.level || a.id - b.id)[0].id}` }], focus: 'player-career' },
    { name: '16-mid-squad-team-view', route: '/squad?department=1&view=team', note: 'Squad › Team view: overview, Youth A opened = the league allocation (starter/bench) with career lines', focusBefore: 'overview-dept-0', clicks: [{ testId: `overview-team-${idOf(g, 1, 0)}` }], focus: `upgrade-team-${idOf(g, 1, 0)}` },
  ] });
  out.push({ key: 'mid-banner', save: matchdaySoon(g, 3), shots: [
    { name: '05-mid-matchday-banner', route: '/', note: 'One banner per matchday: W/D/L, headline, consequence, Senior money only', wait: 6000 },
  ] });
}

// 3. Walkover risk: Youth B short after two players moved up.
{
  const promo = createGame(1).config.promotion;
  let g = club(clubWith(21, [12, 16, 8, 0, 0], { level: (d, i) => (d === 1 ? (i < 2 ? promo[1] : promo[0] + 1) : d === 2 ? promo[1] + 1 : 2 + (i % 2)) }), 'Harbourside FC', 'HAR', '#2E5EAA', '#FFFFFF');
  g = { ...g, unlocked: [true, true, true, false, false] };
  g = playActive(g, 4);
  const ready = g.players.filter(p => p.department === 1 && p.level >= promo[1]).map(p => p.id);
  g = { ...g, players: g.players.map(p => (ready.includes(p.id) ? { ...p, department: 2 } : p)) };
  out.push({ key: 'walkover', save: g, shots: [
    { name: '10-walkover-department-youth', route: '/squad?department=1', note: 'Walkover risk card on Squad › Youth (Youth B 6/8)' },
  ] });
}

// 4. Large club: 40-60 teams playing, most of them in the Development League (A7 at scale).
{
  let g = club(clubWith(33, [120, 210, 210, 260, 22], { senior: true }), 'Harbourside FC', 'HAR', '#2E5EAA', '#FFFFFF');
  for (let i = 0; i < 24; i++) g = advance(g, 300);
  g = { ...g, cash: Math.max(g.cash, 2_400_000) };
  out.push({ key: 'large', save: g, shots: [
    { name: '11-large-matchday-hub', route: '/league', note: `Large club (${new Set(g.ls!.divs.map(D => D.m.find(x => x > 0))).size} youth teams playing, ${g.ls!.teams.filter(t => t.x === undefined && t.t === 1).length} in the Development League, + Senior): collapsed list <= 12 rows` },
    { name: '12-large-department-academy', route: '/squad?department=3', note: 'Department card with many teams + Development League section' },
    { name: '17-large-hub-academy-expanded', route: '/league', note: 'Academy expanded (tap on its summary line), then its Development League row opened', focusBefore: 'summary-3', clicks: [{ testId: 'summary-3' }, { testId: 'summary-3' }] },
  ] });
}

// 5. A2: letters follow the standing. Find a season start where Youth A and B swapped.
{
  let swap: Game | null = null, id = 0;
  for (let seed = 60; seed < 90 && !swap; seed++) {
    let x = clubWith(seed, [10, 30, 0, 0, 0]);
    for (let i = 0; i < 6 && !swap; i++) {
      x = playActive(x, 10);
      const e = (x.ls!.sev ?? []).find(v => v[1] === SEASON_EVENT.relabel && v[3] === 1 && v[0] === x.ls!.cal.season && v[5] === 0);
      if (e) { swap = playActive(x, 2); id = e[2]; }
    }
  }
  if (!swap) throw new Error('no A/B swap found');
  const g = club(swap, 'Harbourside FC', 'HAR', '#2E5EAA', '#FFFFFF');
  out.push({ key: 'swap', save: g, shots: [
    { name: '13-swap-team-page', route: `/team/${id}`, note: 'Team page right after B became A (same id, "Was Youth B last season")' },
    { name: '14-swap-team-history', route: `/team/${id}`, note: 'History tab: season changes listed with the reason', clicks: [{ text: 'History' }] },
  ] });
}

// 6. C1 careers: Children recruits signed after the league started, promoted to Youth.
{
  let g = club(clubWith(5, [20, 16, 0, 0, 0]), 'Harbourside FC', 'HAR', '#2E5EAA', '#FFFFFF');
  g = playActive(g, 1);
  const promo = g.config.promotion[0];
  const names = ['Ola Westgaard', 'Theo Brannick', 'Milo Ferreira', 'Jonas Akerlund'];
  const kids: Player[] = names.map((name, i) => ({ id: g.nextId + i, name, nationality: 'ZZ', department: 0, team: 0, level: promo }));
  g = { ...g, players: [...g.players, ...kids], nextId: g.nextId + kids.length, unlocked: [true, true, false, false, false] };
  g = playActive(g, 8);
  g = { ...g, players: g.players.map(p => (kids.some(k => k.id === p.id) ? { ...p, department: 1, level: promo } : p)) };
  g = playActive(g, 7);
  const star = kids[0].id;
  out.push({ key: 'career', save: g, shots: [
    { name: '15-career-player-rows', route: '/squad?department=1', note: 'Youth rows: HOMEGROWN chip + career trail (Children → Youth); older players say "Tracked from Youth"', focus: `player-${star}` },
    { name: '18-career-player-card', route: '/squad?department=1', note: 'Selected player: career trail per department, this season\'s goals', clicks: [{ testId: `player-${star}` }], focus: 'player-career' },
  ] });
}

// 7. Scalable team overview (Squad › Team view) at 5 / 20 / 40 / 60 / 100 teams (incl. Senior).
{
  const sizes: [number, number[]][] = [[5, [1, 1, 1, 1]], [20, [5, 5, 5, 4]], [40, [10, 10, 10, 9]], [60, [15, 15, 15, 14]], [100, [25, 25, 25, 24]]];
  const teamSize = createGame(1).config.teamSize;
  for (const [total, per] of sizes) {
    let g = club(clubWith(80 + total, [...per.map((k, d) => k * teamSize[d]), 16], { senior: true }), 'Harbourside FC', 'HAR', '#2E5EAA', '#FFFFFF');
    g = playActive(g, 3);
    g = { ...g, cash: Math.max(g.cash, 250_000) };
    const n = String(total).padStart(3, '0');
    const shots: Shot[] = [
      { name: `20-overview-${n}-teams`, route: '/squad?department=1&view=team', note: `Team overview, ${total} teams: departments collapsed except Youth (A–C + collapsed Development League)`, focusBefore: 'overview-dept-0', measureRenders: true },
    ];
    if (total === 100) shots.push({ name: `21-overview-${n}-dev-open`, route: '/squad?department=1&view=team', note: '100 teams: Youth Development League opened (first 20, then "Show more")', focusBefore: 'overview-dept-0', clicks: [{ testId: 'overview-dev-1' }] });
    out.push({ key: `overview-${total}`, save: g, shots });
  }
}

/** A save built with playMatchdays (league only): put the next matchday a little ahead and
 *  settle the one-time milestones the way advance() would have (no toast on load). */
const synced = (g: Game, ahead = 150): Game => {
  const x = { ...g, claimed: [...g.claimed], activeSeconds: g.ls!.cal.next - ahead };
  settleLeagueMilestones(x);
  return x;
};

// 8. Permanent names: the team with the longest full name in the mid-game club.
{
  let g = club(clubWith(9, [26, 40, 34, 52, 20], { senior: true }), 'Harbourside FC', 'HAR', '#2E5EAA', '#FFFFFF');
  for (let i = 0; i < 116; i++) g = advance(g, 300);
  const youth = g.ls!.teams.filter(t => t.x === undefined && t.d < 4);
  const longest = [...youth].sort((a, b) => teamIdentityFullName(g.ls!, b)!.length - teamIdentityFullName(g.ls!, a)!.length)[0];
  out.push({ key: 'names', save: g, shots: [
    { name: '23-names-longest-team-page', route: `/team/${longest.id}`, note: `Permanent names: longest full name in this club ("${teamIdentityFullName(g.ls!, longest)}") on the team page at 390 pt, role chip + slot below` },
    { name: '23-names-department-tiles', route: `/squad?department=${longest.d}`, note: 'Permanent names on the department tiles (role chip + division above the name)' },
  ] });
}

// 9. Development League results with scores (core ls.dr): department card + team page.
{
  let g = club(clubWith(33, [120, 210, 210, 260, 22], { senior: true }), 'Harbourside FC', 'HAR', '#2E5EAA', '#FFFFFF');
  for (let i = 0; i < 24; i++) g = advance(g, 300);
  g = { ...g, cash: Math.max(g.cash, 2_400_000) };
  const dev = g.ls!.teams.find(t => t.d === 3 && t.t === 1 && t.x === undefined && (g.ls!.dr ?? []).some(r => r[1] === t.id))!;
  out.push({ key: 'dev-scores', save: g, shots: [
    { name: '24-dev-results-department', route: '/squad?department=3', note: 'Academy › Development League opened: every team with its latest score (core ls.dr), Dev chip', focusBefore: `dept-dev-3`, clicks: [{ testId: 'dept-dev-3' }], focus: `dept-dev-team-${dev.id}` },
    { name: '25-dev-team-results', route: `/team/${dev.id}`, note: 'Development team page › Results: scores instead of form-only rows', clicks: [{ text: 'Results' }] },
  ] });
}

// 10. Ladder Playoff (owner-approved R3b). Synthetic like league-careers.check.ts §7:
//     devMatch 0.4 while BUILDING the save makes Development group wins common; the app then
//     plays on with the default config. 50 Children players = A–C ladder + 2 Development teams.
{
  const pc = { ...LEAGUE_CONFIG, devMatch: 0.4 };
  const base = club(clubWith(704, [50, 0, 0, 0, 0], { level: () => 4 }), 'Harbourside FC', 'HAR', '#2E5EAA', '#FFFFFF');
  base.ls = createLeague(base, PERIOD, pc, false);
  const s1 = playMatchdays(base, 10, pc)!;
  const s2 = playMatchdays({ ...base, ls: s1 }, 10, pc)!;
  const po = (s2.po ?? []).find(p => p[7] === p[2]);
  if (!po) throw new Error('no playoff won by a challenger');
  const [, , ch, ho] = po;
  const end = synced({ ...base, ls: s2 });
  const s3 = playMatchdays({ ...base, ls: s2 }, 6, pc)!;
  const mid = synced({ ...base, ls: s3 });
  out.push({ key: 'playoff-end', save: end, shots: [
    { name: '26-playoff-hub-season-end', route: '/league', note: 'Matchday hub on the matchday that ended Season 2: Ladder Playoff result card (challenger won 3–1)', focus: 'hub-playoff-0' },
  ] });
  out.push({ key: 'playoff-mid', save: mid, shots: [
    { name: '27-playoff-department', route: '/squad?department=0', note: 'Children department card: Ladder Playoff fixture (if the season ended now), Season 2 result, cooldown "can challenge again in 2 seasons"', focus: 'dept-playoff-0' },
    { name: '28-playoff-team-winner', route: `/team/${ch}`, note: 'Team page of the playoff winner (now a ladder team): result card, fixture if it is the lowest ladder team' },
    { name: '29-playoff-team-cooldown', route: `/team/${ho}`, note: 'Team page of the team that lost its ladder place: cooldown line in the header, playoff result' },
    { name: '29b-playoff-team-cooldown-history', route: `/team/${ho}`, note: 'Same team, History: honour "Lost the Ladder Playoff", season change with the reason', clicks: [{ text: 'History' }] },
  ] });
}

// 11. "Champions – promotion blocked" (core seasonHonours): two own Children teams win parallel
//     Division 2 groups; only one can go up (league-table.check.ts §5c, unavoidable block).
{
  const g = club(clubWith(77, [30, 0, 0, 0, 0], { level: () => 3 }), 'Harbourside FC', 'HAR', '#2E5EAA', '#FFFFFF');
  const ls = JSON.parse(JSON.stringify(g.ls!)) as NonNullable<Game['ls']>;
  const [A, B, C] = activeTeams(ls, 0).sort((x, y) => x.s - y.s);
  const DA = ls.divs.find(D => D.m.includes(A.id))!, DB = ls.divs.find(D => D.m.includes(B.id))!, DC = ls.divs.find(D => D.m.includes(C.id))!;
  A.div = DA.div = 2; B.div = DB.div = 2; DA.grp = 0; DB.grp = 1; C.div = DC.div = LEAGUE_CONFIG.divisions[0];
  const rows = (D: DivState, own: number[], other: number[]) => { D.r = D.m.flatMap(x => (x > 0 ? own : other)); };
  rows(DA, [8, 1, 0, 30, 5], [3, 0, 6, 10, 20]);
  rows(DB, [9, 0, 0, 40, 0], [3, 0, 6, 10, 20]);
  rows(DC, [0, 0, 9, 0, 30], [5, 0, 4, 20, 10]);
  ls.cal.round = 9;
  const after = playMatchdays({ ...g, ls } as Game, 1)!;
  const save = synced({ ...g, ls: after });
  out.push({ key: 'blocked', save, shots: [
    { name: '30-blocked-honour-history', route: `/team/${A.id}`, note: 'History tab: honour "Champions – promotion blocked" + the season change naming the team that took the place', clicks: [{ text: 'History' }] },
  ] });
}

// 12. One-time milestone payout toast ($5 first match): a new club, first matchday 2 s ahead.
{
  let g = club(createGame(1_700_000_000_000), 'Harbourside FC', 'HAR', '#2E5EAA', '#FFFFFF');
  const more: Player[] = [6, 7].map(id => ({ id, name: id === 6 ? 'Ola Westgaard' : 'Theo Brannick', nationality: 'ZZ', department: 0, team: 0, level: 2 }));
  g = { ...g, players: [...g.players, ...more], nextId: 8, cash: 84 };
  g = advance(g, 1);
  out.push({ key: 'milestone', save: matchdaySoon(g, 2), shots: [
    { name: '31-milestone-toast', route: '/', note: 'First matchday: one-time league milestone toast ("$5 added to your cash", no second "+$5" next to the HUD chip) above the matchday banner; non-blocking, no ad, banner timing unchanged', wait: 4200 },
  ] });
}

process.stdout.write(JSON.stringify(out.map(s => ({ key: s.key, save: JSON.stringify(s.save), shots: s.shots }))));
