import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { advance, matchSeconds, type Game, type GameEvent } from './engine';
import { isFeatureEnabled } from './contracts';
import { clubWith } from './league/testSupport';
import {
  isChampions, pickSeasonEvent, prizeIsSmall, retiredText, seasonBannerMotion, seasonBannerView, seasonHaptic, SMALL_PRIZE_SHARE,
} from '../components/seasonBanner';

// Season-end banner (plan/17 A1, A2, A4; flag ui.seasonBanner; A3 is in shop-income.check.ts).
// Display only: the engine, its events and their order are untouched.
// Headless: the selection and view model are pure; the React wiring is checked by source scans.

const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
let nextId = 100;
const ev = (kind: GameEvent['kind'], title: string, text: string, amount?: number): GameEvent => ({ id: ++nextId, kind, title, text, amount });
// Exactly the engine's strings (engine.ts endSeason / seasonCareers / playMatchday).
const match = (net: number) => ev('match', 'Win 2–1 vs Rovers', `5000 fans · +$${net} matchday`, net);
const finished = (season: number, pos: string, text: string, prize: number) => ev('season', `Season ${season} finished: ${pos}`, text, prize);
const retired = (name: string) => ev('season', `${name} retired`, 'Retired at 35 after 18 senior seasons.');
const warning = (name: string) => ev('warning', 'Retirement announced', `${name} (34) will retire after this season. Develop a replacement in time.`);

/** RC 1.2.0 selection, copied verbatim from GameContext before this change. */
function rcSelection(fresh: GameEvent[]) {
  const rev = [...fresh].reverse();
  const season = rev.find((e) => e.kind === 'season');
  if (!season) return null;
  const kind = season.text.startsWith('Promoted') ? 'promoted' : season.text.startsWith('Relegated') ? 'relegated' : 'season';
  return { event: season, kind };
}
/** RC haptic for a season banner (GameContext before this change). */
const rcHaptic = (kind: string) => (kind === 'promoted' ? 'success' : kind === 'relegated' ? 'warning' : 'light');

// --- Scenarios (engine event order: match, season finished, retirements, new warnings) ----------
const scenarios: Record<string, { fresh: GameEvent[]; on: { kind: string; title: RegExp; retired: number } }> = {
  'promotion + retirement': {
    fresh: [match(80_000), finished(7, '1st', 'Promoted to Division 4!', 5_000), retired('Ann Berg'), warning('Bo Dahl')],
    on: { kind: 'promoted', title: /^Season 7 finished: 1st$/, retired: 1 },
  },
  'relegation + two retirements': {
    fresh: [match(-2_000), finished(9, '12th', 'Relegated to Division 6.', 800), retired('Ann Berg'), retired('Cy Ek')],
    on: { kind: 'relegated', title: /^Season 9 finished: 12th$/, retired: 2 },
  },
  'Division 1 title + three retirements': {
    fresh: [match(1_100_000), finished(40, '1st', 'Staying in Division 1.', 10_000), retired('Ann Berg'), retired('Cy Ek'), retired('Di Fo')],
    on: { kind: 'champions', title: /^Season 40 finished: 1st$/, retired: 3 },
  },
  'Division 1 title, nobody retires': {
    fresh: [match(1_100_000), finished(41, '1st', 'Staying in Division 1.', 10_000)],
    on: { kind: 'champions', title: /^Season 41 finished: 1st$/, retired: 0 },
  },
  'promotion, nobody retires': {
    fresh: [match(9_000), finished(3, '1st', 'Promoted to Division 19!', 2_000)],
    on: { kind: 'promoted', title: /^Season 3 finished: 1st$/, retired: 0 },
  },
  'nothing special + retirement': {
    fresh: [match(5_000), finished(12, '5th', 'Staying in Division 8.', 1_500), retired('Ann Berg')],
    on: { kind: 'season', title: /^Season 12 finished: 5th$/, retired: 1 },
  },
  'nothing special': {
    fresh: [match(5_000), finished(13, '4th', 'Staying in Division 8.', 1_600)],
    on: { kind: 'season', title: /^Season 13 finished: 4th$/, retired: 0 },
  },
  // 1st in the bottom division is promoted; last in Division 1 is relegated; 2nd in Division 1 is not a title.
  'runner-up in Division 1': {
    fresh: [match(900_000), finished(50, '2nd', 'Staying in Division 1.', 9_000), retired('Ann Berg')],
    on: { kind: 'season', title: /^Season 50 finished: 2nd$/, retired: 1 },
  },
};

// 1. Event selection with the flag ON: the season result outranks "X retired"; retirements kept.
for (const [name, s] of Object.entries(scenarios)) {
  const before = JSON.stringify(s.fresh);
  const p = pickSeasonEvent(s.fresh, true)!;
  assert.equal(JSON.stringify(s.fresh), before, `${name}: pure`);
  assert.ok(p, `${name}: picked`);
  assert.equal(p.kind, s.on.kind, `${name}: kind`);
  assert.match(p.event.title, s.on.title, `${name}: the season-finished event is shown`);
  assert.equal(p.retired.length, s.on.retired, `${name}: every retirement kept`);
  assert.ok(p.retired.every(e => / retired$/.test(e.title)), `${name}: only retirements on the extra line`);
  const last = s.fresh.find(e => e.kind === 'match');
  const v = seasonBannerView(p, last, money);
  // R5: the final match score stays on the banner (muted line), right after a muted prize.
  assert.ok(v.muted!.includes(`Last match: ${last!.title}`) && v.a11y.includes(`Last match: ${last!.title}`), `${name}: last match shown and announced`);
  // R1: the prize leads whichever line carries it, so a line clamp never cuts it.
  if (p.event.amount) assert.ok((v.prizeMuted ? v.muted! : v.detail).startsWith(`Prize ${money(p.event.amount)}`), `${name}: prize first on its line`);
  if (s.on.retired) {
    assert.ok(v.muted && /retired/.test(v.muted), `${name}: retirements visible`);
    assert.ok(/retired/.test(v.a11y), `${name}: retirements announced`);
  }
  assert.ok(v.a11y.startsWith(s.on.kind === 'champions' ? 'Champions.' : s.on.kind === 'promoted' ? 'Promoted.' : s.on.kind === 'relegated' ? 'Season over.' : 'Season complete.'), `${name}: VoiceOver states the outcome first`);
  assert.ok(v.a11y.includes(p.event.title), `${name}: VoiceOver has the position`);
  assert.equal(seasonHaptic(p.kind), s.on.kind === 'champions' || s.on.kind === 'promoted' ? 'success' : s.on.kind === 'relegated' ? 'warning' : 'light', `${name}: haptic`);
}
// The RC bug this fixes: OFF, a retirement replaces PROMOTED.
assert.equal(rcSelection(scenarios['promotion + retirement'].fresh)!.kind, 'season');
assert.equal(pickSeasonEvent(scenarios['promotion + retirement'].fresh, true)!.kind, 'promoted');
// Champions view.
{
  const p = pickSeasonEvent(scenarios['Division 1 title + three retirements'].fresh, true)!;
  const v = seasonBannerView(p, match(1_100_000), money);
  assert.equal(v.kicker, 'CHAMPIONS');
  assert.equal(v.headline, 'Division 1 champions!');
  assert.equal(v.icon, 'award');
  assert.ok(v.muted!.includes('3 players retired'));
  assert.ok(isChampions(p.event) && !isChampions(scenarios['runner-up in Division 1'].fresh[1]) && !isChampions(scenarios['promotion, nobody retires'].fresh[1]));
  // A player called "Season 3 finished: 1st"-like names cannot occur, but a retirement never counts as a title.
  assert.ok(!isChampions(ev('season', 'Season 3 finished: 1st retired', 'Staying in Division 1.')));
}
assert.equal(retiredText([]), null);
assert.equal(retiredText([retired('Ann Berg')]), 'Ann Berg retired');
assert.equal(retiredText([retired('Ann Berg'), retired('Cy Ek')]), 'Ann Berg and Cy Ek retired');
// No season event: no season banner; a batch with only retirements (cannot happen) falls back to RC.
assert.equal(pickSeasonEvent([match(1)], true), null);
{
  const only = [retired('Ann Berg')];
  assert.deepEqual(pickSeasonEvent(only, true), { event: only[0], kind: 'season', retired: [] });
}
// Two season ends in one batch: the newest season result, its own retirements only.
{
  const fresh = [finished(5, '1st', 'Promoted to Division 9!', 1), retired('Old Guy'), match(1), finished(6, '3rd', 'Staying in Division 9.', 1), retired('New Guy')];
  const p = pickSeasonEvent(fresh, true)!;
  assert.equal(p.event.title, 'Season 6 finished: 3rd');
  assert.deepEqual(p.retired.map(e => e.title), ['New Guy retired']);
}

// 1b. The real engine: a Division 1 title and a promotion with retiring seniors, events as produced.
function seasonEnd(division: number, top: boolean): GameEvent[] {
  let g: Game = clubWith(7, [0, 0, 0, 0, 14], { level: () => 60, senior: true });
  const L = g.league;
  assert.ok(L.table.length > 2, 'league table exists');
  L.division = division;
  L.round = g.config.matchesPerSeason - 1;
  for (const r of L.table) r.pts = r.club ? (top ? 999 : 0) : 30;
  const seniors = g.players.filter(p => p.department === 4);
  seniors[0].retiring = true; seniors[1].retiring = true;
  const seen = g.eventId;
  g = advance(g, matchSeconds(g) + 1);
  return g.events.filter(e => e.id > seen);
}
{
  const fresh = seasonEnd(1, true);
  const titles = fresh.map(e => e.title);
  assert.ok(titles.some(t => /^Season \d+ finished: 1st$/.test(t)), `engine: season finished (${titles.join(' | ')})`);
  assert.equal(fresh.filter(e => / retired$/.test(e.title)).length, 2, 'engine: two retirements');
  assert.equal(rcSelection(fresh)!.kind, 'season', 'engine: OFF shows the newest event (a retirement), as RC');
  assert.ok(/ retired$/.test(rcSelection(fresh)!.event.title));
  const p = pickSeasonEvent(fresh, true)!;
  assert.equal(p.kind, 'champions', 'engine: ON = CHAMPIONS');
  assert.equal(p.retired.length, 2);
  const promo = pickSeasonEvent(seasonEnd(5, true), true)!;
  assert.equal(promo.kind, 'promoted', 'engine: promotion outranks retirements');
  assert.equal(promo.event.text, 'Promoted to Division 4!');
  const releg = pickSeasonEvent(seasonEnd(5, false), true)!;
  assert.equal(releg.kind, 'relegated', 'engine: relegation outranks retirements');
  assert.equal(releg.retired.length, 2);
}

// 2. Flag OFF = RC: default OFF, identical selection, kinds and haptics, no retired payload.
assert.equal(isFeatureEnabled('ui.seasonBanner'), false, 'ui.seasonBanner compiled OFF');
for (const [name, s] of Object.entries(scenarios)) {
  const rc = rcSelection(s.fresh)!;
  const off = pickSeasonEvent(s.fresh, false)!;
  assert.equal(off.event, rc.event, `${name}: OFF picks the RC event`);
  assert.equal(off.kind, rc.kind, `${name}: OFF kind = RC`);
  assert.deepEqual(off.retired, [], `${name}: OFF carries no retirements`);
  assert.equal(seasonHaptic(off.kind), rcHaptic(rc.kind), `${name}: OFF haptic = RC`);
}
assert.equal(pickSeasonEvent([match(1)], false), null);
{
  // Round 3 (F2): the selection moved verbatim from GameContext into components/matchdayBanner.ts
  // selectBanner() (OFF/ON parity with the previous inline code: game/matchday-banner.check.ts).
  const ctx = readFileSync('components/matchdayBanner.ts', 'utf8');
  const gc = readFileSync('context/GameContext.tsx', 'utf8');
  assert.ok(/const seasonV2 = isFeatureEnabled\('ui\.seasonBanner'\);\s*const spec = selectBanner\(game, fresh, md, newMatchday, seasonV2\);/.test(gc), 'GameContext selects through selectBanner(…, ui.seasonBanner)');
  assert.ok(/const pick = pickSeasonEvent\(fresh, seasonV2\);/.test(ctx), 'selectBanner selects through pickSeasonEvent(fresh, flag)');
  assert.ok(/\.\.\.\(seasonV2 && pick\?\.retired\.length \? \{ retired: pick\.retired \} : \{\}\)/.test(ctx), 'retired is only attached with the flag ON');
  // R2 (G): the haptic comes from seasonHaptic (CHAMPIONS = success), not the RC kind test.
  assert.ok(ctx.includes('const seasonFeel = pick && !combined ? seasonHaptic(pick.kind) : null;'), 'haptic from seasonHaptic(pick.kind)');
  assert.ok(ctx.includes("seasonFeel === 'success' || ((kind === 'match' || kind === 'matchday') && won) ? 'success' : seasonFeel === 'warning' ? 'warning' : 'light'"), 'success / warning / light haptic mapping');
  assert.ok(/if \(spec\.haptic === 'success'\) Haptics\.notificationAsync\(Haptics\.NotificationFeedbackType\.Success\)/.test(gc), 'success haptic');
  assert.ok(/else if \(spec\.haptic === 'warning'\) Haptics\.notificationAsync\(Haptics\.NotificationFeedbackType\.Warning\)/.test(gc), 'warning haptic');
  assert.ok(!/kind === 'promoted' \|\| \(\(kind === 'match'/.test(ctx + gc), 'RC kind-based haptic is gone');
  assert.ok(ctx.includes('durationMs: season ? 7000 : combined ? 6000 : 4800'), 'banner timer unchanged (ad pacing reads only the banner)');
  assert.ok(gc.includes('bannerTimer.current = setTimeout(() => { setBanner(null); bannerNow.current = null; }, u.timerMs);') && readFileSync('components/matchdayBanner.ts', 'utf8').includes('timerMs: spec.durationMs'), 'GameContext uses the selected timer');
  const ui = readFileSync('components/ui.tsx', 'utf8');
  const mb = ui.slice(ui.indexOf('export function MatchBanner('), ui.indexOf('function MatchdayBanner('));
  assert.ok(/if \(seasonV2 && banner\.kind !== 'match'\) return <SeasonBanner/.test(mb), 'SeasonBanner only with the flag ON');
  assert.ok(/return <SingleBanner banner=\{banner\} bottom=\{bottom\} \/>;\s*\}/.test(mb), 'flag OFF falls through to the RC SingleBanner');
  const single = ui.slice(ui.indexOf('function SingleBanner('), ui.indexOf('\n}\n', ui.indexOf('function SingleBanner(')));
  // RC SingleBanner untouched: kinds, prize text and spring as before.
  for (const needle of [
    "banner.kind === 'promoted' ? 'PROMOTED' : banner.kind === 'relegated' ? 'SEASON OVER' : big ? 'SEASON COMPLETE' : 'FULL TIME'",
    "`${e.title}${e.amount ? ` · prize ${money(e.amount)}` : ''}${banner.kind === 'relegated' ? ' · regroup and bounce back' : ''}`",
    'withSpring(1, { damping: 7, stiffness: 160 })',
  ]) assert.ok(single.includes(needle), `RC SingleBanner keeps: ${needle.slice(0, 50)}`);
  assert.ok(!/seasonBanner|retired|champions/i.test(single), 'RC SingleBanner has no new behaviour');
}

// 3. A4: a small prize is muted, never hidden; a normal prize stays on the detail line.
{
  const p = pickSeasonEvent(scenarios['Division 1 title, nobody retires'].fresh, true)!; // $10,000 vs $1.1M net
  assert.ok(prizeIsSmall(10_000, 1_100_000) && !prizeIsSmall(20_000, 1_100_000) && !prizeIsSmall(10_000, undefined) && !prizeIsSmall(10_000, -5) && !prizeIsSmall(0, 1e9));
  assert.equal(SMALL_PRIZE_SHARE, 0.01);
  const final = match(1_100_000);
  const v = seasonBannerView(p, final, money);
  assert.ok(v.prizeMuted, 'small prize muted');
  assert.equal(v.muted, 'Prize $10,000 · Last match: Win 2–1 vs Rovers', 'small prize still shown, first');
  assert.ok(!/prize/i.test(v.detail), 'not duplicated on the detail line');
  assert.ok(v.a11y.includes('prize $10,000'), 'small prize announced');
  const normal = seasonBannerView(pickSeasonEvent(scenarios['nothing special'].fresh, true)!, match(5_000), money);
  assert.ok(!normal.prizeMuted && normal.detail === 'Prize $1,600 · Season 13 finished: 4th' && normal.muted === 'Last match: Win 2–1 vs Rovers', 'normal prize first on the detail line');
  const releg = seasonBannerView(pickSeasonEvent(scenarios['relegation + two retirements'].fresh, true)!, match(-2_000), money);
  assert.equal(releg.detail, 'Prize $800 · Season 9 finished: 12th · regroup and bounce back', 'relegation: prize first (R1)');
  assert.ok(!releg.prizeMuted, 'negative net: never muted');
  const unknownNet = seasonBannerView(p, undefined, money);
  assert.ok(!unknownNet.prizeMuted && unknownNet.detail.startsWith('Prize $10,000') && unknownNet.muted === null, 'no final match: prize shown normally');
  const both = seasonBannerView(pickSeasonEvent(scenarios['Division 1 title + three retirements'].fresh, true)!, final, money);
  assert.equal(both.muted, 'Prize $10,000 · Last match: Win 2–1 vs Rovers · 3 players retired');
  // Muted style exists only in SeasonBanner (flag ON): smaller/lower-opacity line; OFF prize sits in the RC line.
  const ui = readFileSync('components/ui.tsx', 'utf8');
  const sb = ui.slice(ui.indexOf('function SeasonBanner('), ui.indexOf('function MatchdayBanner('));
  assert.ok(/testID="banner-season-muted" maxFontSizeMultiplier=\{textCap\} style=\{\{ fontFamily: F\.r, fontSize: fs\(12\), color: fg, opacity: 0\.7 \}\}/.test(sb), 'muted line style (ON only)');
  assert.ok(/numberOfLines=\{3\}>\{v\.muted\}/.test(sb) && /numberOfLines=\{3\}>\{v\.detail\}/.test(sb), 'prize lines wrap to three lines');
  // R1: Dynamic Type capped at 1.3× (WP06b's HUD cap) on every banner text.
  assert.ok(sb.includes('const textCap = HUD_MAX_FONT_SCALE;'), 'textCap = HUD_MAX_FONT_SCALE');
  const texts = sb.match(/<Text\b[^>]*>/g) ?? [];
  assert.equal(texts.length, 4, 'four banner texts');
  assert.ok(texts.every(t => t.includes('maxFontSizeMultiplier={textCap}')), 'every banner text capped');
  // R2 (H): the app passes the final match (its net) into the view model; without it nothing is muted.
  assert.ok(sb.includes('seasonBannerView({ event: banner.event, kind, retired: banner.retired ?? [] }, banner.match, money)'), 'ui passes banner.match to the view');
  assert.ok(/accessibilityLabel=\{v\.a11y\}/.test(sb) && /useAnnounce\('banner', v\.a11y, String\(banner\.key\)\)/.test(sb), 'VoiceOver label and announcement');
}

// 4. Reduce Motion: fade only (≤ 120 ms), no spring, bounce or pop. Honoured from the OS setting
//    for this banner whether or not a11y.reduceMotion is ON.
{
  assert.deepEqual(seasonBannerMotion(true, 120), { entering: 'fade', pop: 'none', fadeMs: 120 });
  assert.deepEqual(seasonBannerMotion(false, 120), { entering: 'springUp', pop: 'spring', fadeMs: 120 });
  const ui = readFileSync('components/ui.tsx', 'utf8');
  const sb = ui.slice(ui.indexOf('function SeasonBanner('), ui.indexOf('function MatchdayBanner('));
  assert.ok(sb.includes('const motion = seasonBannerMotion(useReducedMotion(), REDUCED_FADE_MS);'), 'OS Reduce Motion read directly');
  assert.ok(sb.includes("entering={motion.entering === 'fade' ? FadeIn.duration(motion.fadeMs) : FadeInDown.springify().damping(14)}"), 'calm entering = fade');
  assert.ok(sb.includes("exiting={motion.entering === 'fade' ? FadeOut.duration(motion.fadeMs) : FadeOutDown.duration(220)}"), 'calm exiting = fade');
  assert.ok(sb.includes("if (motion.pop === 'none') { pop.value = 1; return; }"), 'calm: no pop spring');
  assert.ok(sb.includes("useSharedValue(motion.pop === 'spring' ? 0.6 : 1)"), 'calm: icon starts at full size');
  // Every spring in the component sits behind the non-calm branch.
  assert.equal((sb.match(/springify|withSpring|withSequence|withRepeat/g) ?? []).length, 2, 'exactly the two guarded springs');
}

console.log('season-banner: A1 selection (8 scenarios + engine), flag OFF = RC, A4 muted prize visible and first, last match kept, 1.3x cap, haptic/view wiring, Reduce Motion fade-only ok');
