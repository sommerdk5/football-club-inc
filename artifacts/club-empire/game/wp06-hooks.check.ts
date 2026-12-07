// WP06 hooks: WP05 season text in the UI (kontrakter/wp05-ui.md S1-S6, S9) and WP15's Club entry.
// Flags OFF must give the RC 1.2.0 text; ON uses WP05's formatters. Needs the WP05 and WP15 branches.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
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
// Round 3 D5 review R2: the flag-ON branch goes through the season kicker fit (full or short label).
ok(league.includes("{ls && cal ? (") && league.includes("{kicker.text(`MATCHDAY ${nextMd} · `, hubSeasonLabels(game), [''])}")
  && league.includes("MATCHDAY {nextMd}{ls ? ` · SEASON ${ls.cal.season} · ROUND ${Math.min(ls.cal.round + 1, total)}/${total}` : ''}"), 'S1: hub header per flag, RC text in the OFF branch');
ok(league.includes("${(cal && playoffSeasonText(game)) || `Season ${(ls?.cal.season ?? 1) - 1}`} · season end"), 'S2: playoff kicker per flag, RC fallback');
ok((league.match(/cal\.season/g) ?? []).length === 2, 'ls.cal.season only in the two RC (flag OFF) branches');
{
  const dl = src('components/DepartmentLeague.tsx');
  ok(dl.includes('{v.seasonText !== undefined ? (') && dl.includes('{kicker.text(`${v.league.toUpperCase()} · ${v.format} · `, { full: v.seasonText, short: v.seasonTextShort ?? v.seasonText }, [`${v.league.toUpperCase()} · `, \'\'])}')
    && /: <Text [^>]*>\{v\.league\.toUpperCase\(\)\} · \{v\.format\} · <>SEASON \{v\.season\}<\/><\/Text>\}/.test(dl), 'S4: seasonText only when WP05 sets it, RC text otherwise');
}
const team = src('app/team/[id].tsx');
ok(!/>S\{|Season \$\{[a-z]\.season\}|SEASON \{t\.season\}/.test(team), 'S5/S6: team screen uses the season formatters');
ok(/walkovers && t\.totals\.walkovers !== undefined/.test(team), 'A-FIX-12: walkovers only with fix.matchCounters');
ok(src('components/league.tsx').includes('seasonCaps(cal, last.season)') && src('app/(tabs)/squad.tsx').includes('seasonWord(cal, st.from)'), 'S6/S9 wired');
for (const f of ['app/(tabs)/league.tsx', 'app/team/[id].tsx', 'components/league.tsx', 'app/(tabs)/squad.tsx']) ok(src(f).includes("useFeatureFlag('calendar.clubCalendar')"), `${f} reads calendar.clubCalendar`);

// WP15 entry: RC ClubScreen unless club.stadiumCard.
const club = src('app/(tabs)/index.tsx');
ok(club.includes('{card ? <ClubScreenV2 /> : <ClubScreen />}') && /const \{ card \} = useClubFlags\(\);/.test(club), 'ClubRoute: V2 only behind club.stadiumCard');

// WP14a History hub entry (kontrakter/wp14a-entry.md): history.hub ON shows the hub in the History
// slot, links to it from the RC More screen, and removes the duplicates (Milestones card, Trophies).
{
  const nav = await import('../components/navShell');
  ok(!nav.historySlotShowsHub(false, false) && !nav.historySlotShowsHub(false, true) && !nav.historySlotShowsHub(true, false) && nav.historySlotShowsHub(true, true), 'hub in the slot only with nav.tabsV2 + history.hub');
  for (const privacyPolicy of [false, true]) {
    const off = nav.sectionsFor('rcMore', { privacyPolicy });
    ok(nav.sectionsFor('rcMore', { privacyPolicy, historyHub: false }).join() === off.join(), 'history.hub OFF: RC More sections');
    const on = nav.sectionsFor('rcMore', { privacyPolicy, historyHub: true });
    ok(!on.includes('milestones') && on.join() === off.join().replace('milestones', 'historyLink'), 'history.hub ON: More links to History instead of the Milestones card');
    ok(nav.sectionsFor('settings', { privacyPolicy, historyHub: true }).join() === nav.sectionsFor('settings', { privacyPolicy }).join(), 'Settings unchanged');
  }
  ok(nav.leagueViewsFor(false).join() === 'matchday,trophies' && nav.leagueViewsFor(true).join() === 'matchday', 'League: Trophies segment only without the hub');
  ok(nav.HISTORY_ROUTE === '/history', 'WP14a route');
  const more = src('app/(tabs)/more.tsx');
  ok(/if \(historySlotShowsHub\(tabsV2, historyHub\)\) return <PauseWhenBlurred><HistoryScreen \/><\/PauseWhenBlurred>;\n  return <PauseWhenBlurred><MoreScreen screen=\{moreSlotFor\(tabsV2\)\} \/><\/PauseWhenBlurred>;/.test(more), 'More route: RC/History slot unless both flags');
  ok(more.includes("sections.includes('historyLink')") && more.includes('router.push(HISTORY_ROUTE)'), 'More: History link card');
  const leagueSrc = src('app/(tabs)/league.tsx');
  ok(leagueSrc.includes("if (!leagueViewsFor(historyHub).includes('trophies')) return") && leagueSrc.includes("labels={['Matchday', 'Trophies']}"), 'League: RC segments kept for OFF');
  ok(!src('app/(tabs)/_layout.tsx').includes('history') && !readdirSync('app/(tabs)').includes('history.tsx'), 'no history tab file: flag-OFF tab bar stays RC');
}

// Shop "≈ N min of income" (shop-income-entry.md): display only, RC text with the flag OFF.
{
  const shop = src('components/CashShop.tsx');
  ok(shop.includes("const est = minutesOn && game ? packIncomeEstimate(game, pack.identifier, { passive: passiveText }) : null;") && shop.includes("const minutesOn = useFeatureFlag('shop.minutesOfIncome');"), 'estimate only with shop.minutesOfIncome');
  ok(/\) : \(\n\s*<Muted>\n\s*Income-based cash · exact reward shown before purchase\n\s*<\/Muted>\n\s*\)\}/.test(shop), 'flag OFF: the RC pack line');
  // Round 3 C1 (shop.cardsV2) places the same estimate in a card too, so the uses are checked one by one
  // instead of counted: outside comments, `est` is only declared, tested, or read for its display texts.
  const code = shop.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
  const uses = [...code.matchAll(/\best\b[\s\S]{0,60}/g)].map(m => m[0]);
  const DISPLAY_USE = /^est( = minutesOn && game \? packIncomeEstimate\(| \? |\?\.a11y\b|\.(minutesText|amountText|a11y)\b)/;
  ok(uses.length >= 5 && uses.every(u => DISPLAY_USE.test(u)) && !/\best\??\.(cashAmount|rewardMinutes|referenceRate|exactText|identifier|key)\b/.test(code),
    `estimate is shown, never fed into a purchase path (${uses.filter(u => !DISPLAY_USE.test(u)).join(' | ') || `${uses.length} display uses`})`);
  ok(!/(reviewCashPack|createCashShopQuote|verifyCashShopQuote|setPendingPurchase|purchasePackage)\([^)]*\best\b/.test(code), 'no purchase call takes the estimate');
}

console.log(`wp06-hooks checks passed (${n} assertions)`);
