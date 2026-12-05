// WP06 hooks: WP05 season text in the UI (kontrakter/wp05-ui.md S1-S6, S9) and WP15's Club entry.
// Flags OFF must give the RC 1.2.0 text; ON uses WP05's formatters. Needs the WP05 and WP15 branches.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGame } from './engine';
import { leagueHold } from './leagueStatus';
import { withWp05Flags } from './calendarFlags';
import { seasonAbbr, seasonCaps, seasonWord } from '../components/seasonText';

const src = (p: string) => readFileSync(p, 'utf8');
let n = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); n++; };
assert.ok(!process.env.EXPO_PUBLIC_FCI_FLAGS, 'unset EXPO_PUBLIC_FCI_FLAGS before running checks');

// Season formatters: OFF = RC text for every season, ON = "Pre-season" for 0.
let same = true;
for (let s = 0; s <= 500; s++) {
  if (seasonWord(false, s) !== `Season ${s}` || seasonCaps(false, s) !== `SEASON ${s}` || seasonAbbr(false, s) !== `S${s}`) same = false;
  if (s > 0 && (seasonWord(true, s) !== `Season ${s}` || seasonCaps(true, s) !== `SEASON ${s}` || seasonAbbr(true, s) !== `S${s}`)) same = false;
}
ok(same, 'OFF: RC text for seasons 0-500; ON: same text from season 1');
ok(seasonWord(true, 0) === 'Pre-season' && seasonCaps(true, 0) === 'PRE-SEASON' && seasonAbbr(true, 0) === 'Pre', 'ON: season 0 is Pre-season / Pre');

// S3: leagueHold before the first senior match.
const preSeasonPaused = () => {
  const g = createGame(4242);
  (g.league.reports as unknown[]).push({});
  return g;
};
{
  const off = withWp05Flags('none', () => leagueHold(preSeasonPaused()));
  ok(off.paused && /^LEAGUE PAUSED · DIV \d+ · SEASON 1 · ROUND 1\/\d+$/.test(off.kicker), 'OFF: RC kicker "SEASON 1 · ROUND 1/…"');
  const on = withWp05Flags(['calendar.clubCalendar'], () => leagueHold(preSeasonPaused()));
  ok(on.kicker === 'LEAGUE PAUSED · PRE-SEASON' && on.detail.startsWith('Season 1 starts when your senior team is ready'), 'ON: Pre-season kicker and detail');
  ok(on.title === off.title && on.fix === off.fix && on.action === off.action, 'ON: only kicker and detail change');
  const fresh = createGame(4242);
  ok(JSON.stringify(withWp05Flags('all', () => leagueHold(fresh))) === JSON.stringify(withWp05Flags('none', () => leagueHold(fresh))), 'unregistered club: same copy with flags on');
}

// Source wiring: the RC text is still the OFF branch, selected only by the flag.
const league = src('app/(tabs)/league.tsx');
ok(league.includes("(cal ? ` · ${hubSeasonLabel(game).toUpperCase()}` : ` · SEASON ${ls.cal.season} · ROUND ${Math.min(ls.cal.round + 1, total)}/${total}`)"), 'S1: hub header per flag');
ok(league.includes("${(cal && playoffSeasonText(game)) || `Season ${(ls?.cal.season ?? 1) - 1}`} · season end"), 'S2: playoff kicker per flag, RC fallback');
ok((league.match(/cal\.season/g) ?? []).length === 2, 'ls.cal.season only in the two RC (flag OFF) branches');
ok(/v\.seasonText !== undefined \? v\.seasonText\.toUpperCase\(\) : <>SEASON \{v\.season\}<\/>/.test(src('components/DepartmentLeague.tsx')), 'S4: seasonText only when WP05 sets it');
const team = src('app/team/[id].tsx');
ok(!/>S\{|Season \$\{[a-z]\.season\}|SEASON \{t\.season\}/.test(team), 'S5/S6: team screen uses the season formatters');
ok(/walkovers && t\.totals\.walkovers !== undefined/.test(team), 'A-FIX-12: walkovers only with fix.matchCounters');
ok(src('components/league.tsx').includes('seasonCaps(cal, last.season)') && src('app/(tabs)/squad.tsx').includes('seasonWord(cal, st.from)'), 'S6/S9 wired');
for (const f of ['app/(tabs)/league.tsx', 'app/team/[id].tsx', 'components/league.tsx', 'app/(tabs)/squad.tsx']) ok(src(f).includes("useFeatureFlag('calendar.clubCalendar')"), `${f} reads calendar.clubCalendar`);

// WP15 entry: RC ClubScreen unless club.stadiumCard.
const club = src('app/(tabs)/index.tsx');
ok(club.includes('{card ? <ClubScreenV2 /> : <ClubScreen />}') && /const \{ card \} = useClubFlags\(\);/.test(club), 'ClubRoute: V2 only behind club.stadiumCard');

console.log(`wp06-hooks checks passed (${n} assertions)`);
