import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { advance, createGame, matchSeconds, reconcile, type Game, type GameEvent } from './engine';
import { isFeatureEnabled } from './contracts';
import { clubWith } from './league/testSupport';
import { matchdayMoments, matchdayResults, matchdaySummary, usableLeague } from './league/views';
import { pickSeasonEvent, seasonHaptic } from '../components/seasonBanner';
import {
  bannerUpdate, isResultBanner, matchdayStripMotion, matchdayStripView, mayReplace, MATCHDAY_STRIP_MAX_AGE_MS, MATCHDAY_STRIP_VISIBLE_MS,
  SEASON_BANNER_MS, selectBanner, stripVisible, type BannerData, type BannerKind,
} from '../components/matchdayBanner';
import { REDUCED_FADE_MS } from '../components/a11yShell';

// F2 (round 3, flag ui.matchdayBanner): matchday result banner. Headless: the selection (moved
// verbatim out of GameContext), the season-first and no-queue rules, the strip view model and its
// Reduce Motion path are pure; the React wiring is checked by source scans.

let passed = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); passed++; };
const eq = <T>(a: T, b: T, msg: string) => { assert.deepEqual(a, b, msg); passed++; };
const money = (n: number) => `$${Math.abs(n) >= 1000 ? `${(Math.abs(n) / 1000).toFixed(1)}K` : Math.abs(n).toFixed(2)}`.replace(/^\$/, n < 0 ? '-$' : '$');

ok(!isFeatureEnabled('ui.matchdayBanner') && !isFeatureEnabled('onboarding.roadFirst'), 'both round-3 track B flags are compiled OFF');

/** GameContext's banner selection BEFORE this change, copied verbatim (banner object, haptic, timer). */
function rcSelect(game: Game, fresh: GameEvent[], md: number, newMatchday: boolean, seasonV2: boolean) {
  const rev = [...fresh].reverse();
  const pick = pickSeasonEvent(fresh, seasonV2);
  const season = pick?.event;
  const match = rev.find((e) => e.kind === 'match');
  const summary = newMatchday && !season ? matchdaySummary(matchdayResults(game), md, matchdayMoments(game)) : null;
  const combined = summary && (summary.results > 1 || !match) ? summary : null;
  const main = season ?? match;
  if (combined || main) {
    const kind: BannerKind = combined ? 'matchday' : !pick ? 'match' : pick.kind;
    const event: GameEvent = combined ? (match ?? { id: -md, kind: 'match', title: combined.headline, text: combined.consequence ?? '' }) : main!;
    const banner = { key: combined ? 1e9 + md : main!.id, event, match: season ? match : undefined, kind, summary: combined ?? undefined, ...(seasonV2 && pick?.retired.length ? { retired: pick.retired } : {}) };
    const won = combined ? combined.w > combined.l : match?.title.startsWith('Win');
    const seasonFeel = pick && !combined ? seasonHaptic(pick.kind) : null;
    const haptic = seasonFeel === 'success' || ((kind === 'match' || kind === 'matchday') && won) ? 'success' : seasonFeel === 'warning' ? 'warning' : 'light';
    return { banner, haptic: haptic as 'success' | 'warning' | 'light', durationMs: season ? 7000 : combined ? 6000 : 4800 };
  }
  return null;
}

/** GameContext's bookkeeping around the selection (seen event id, seen youth matchday). */
function watcher() {
  let seen = -1, seenMd = -1;
  return (game: Game): { fresh: GameEvent[]; md: number; newMatchday: boolean } | null => {
    const ls = usableLeague(game);
    const md = ls ? ls.cal.md : -1;
    const mdBefore = seenMd;
    seenMd = md;
    if (seen < 0 || game.eventId < seen) { seen = game.eventId; return null; }
    const newMatchday = mdBefore >= 0 && md > mdBefore;
    if (game.eventId === seen && !newMatchday) return null;
    const fresh = game.events.filter((e) => e.id > seen);
    seen = game.eventId;
    return { fresh, md, newMatchday };
  };
}

// 1. selectBanner = the previous inline code, flag OFF and ON (ui.seasonBanner both ways), on real
//    engine streams: a new club (youth matchdays only) and a Senior club across season ends.
const kinds = new Set<string>();
let compared = 0;
function stream(start: Game, seconds: number, step: number, tweak?: (g: Game, t: number) => void) {
  for (const seasonV2 of [false, true]) {
    let g = start;
    const w = watcher();
    w(g);
    for (let t = step; t <= seconds; t += step) {
      g = advance(g, step);
      tweak?.(g, t);
      const u = w(g);
      if (!u) continue;
      const a = selectBanner(g, u.fresh, u.md, u.newMatchday, seasonV2);
      const b = rcSelect(g, u.fresh, u.md, u.newMatchday, seasonV2);
      eq(a && { banner: a.banner, haptic: a.haptic, durationMs: a.durationMs }, b, `selection parity at t=${t}s (seasonV2 ${seasonV2})`);
      if (a) { kinds.add(a.banner.kind); ok(a.season === !isResultBanner(a.banner.kind), 'season flag matches kind'); }
      compared++;
    }
  }
}
stream(createGame(1_700_000_000_000), 3600, 5);
{
  const senior = clubWith(11, [6, 10, 10, 10, 14], { level: (d) => (d === 4 ? 40 : 3 + d), senior: true });
  // Two seasons with retirements announced near the end of each, so season banners appear.
  stream(senior, 2 * 12 * matchSeconds(senior) + 30, 5, (g) => {
    if (g.league.round === g.config.matchesPerSeason - 1) for (const p of g.players.filter((x) => x.department === 4).slice(0, 2)) p.retiring = true;
  });
}
// A Senior-only club: single-match banners (no youth matchday to combine with).
{
  const solo = clubWith(13, [0, 0, 0, 0, 14], { level: () => 40, senior: true });
  stream(solo, 12 * matchSeconds(solo) + 30, 5);
}
ok(compared > 50 && kinds.has('matchday') && kinds.has('match') && [...kinds].some((k) => !isResultBanner(k as BannerKind)), `streams cover matchday, match and season banners (${[...kinds].join(', ')})`);

// 2. No queue after an absence: a long jump (devAdvance) yields ONE banner, the newest result.
{
  const g0 = clubWith(12, [0, 0, 0, 0, 14], { level: () => 40, senior: true });
  const w = watcher();
  w(g0);
  const g1 = advance(g0, 4 * matchSeconds(g0) + 5);
  const u = w(g1)!;
  const matches = u.fresh.filter((e) => e.kind === 'match');
  ok(matches.length >= 3, `jump played several matches (${matches.length})`);
  const s = selectBanner(g1, u.fresh, u.md, u.newMatchday, true)!;
  ok(s && s.banner.event.id === matches[matches.length - 1].id, 'only the newest result is selected, older ones are dropped');
  // Offline settlement never plays matches: after 2 h away nothing is selected.
  const back = reconcile(g1, g1.lastSeen + 2 * 3600_000).game;
  ok(back.eventId === g1.eventId || back.events.every((e) => e.id <= g1.eventId || e.kind !== 'match'), 'offline time plays no matches');
  ok(usableLeague(back)?.cal.md === usableLeague(g1)?.cal.md, 'offline time plays no youth matchday');
  const u2 = w(back);
  ok(!u2 || selectBanner(back, u2.fresh, u2.md, u2.newMatchday, true) === null, 'after an absence nothing is shown');
}

// 3. Season banner wins; results replace results (newest only); stale strips never show.
{
  const now = 1_000_000;
  ok(!mayReplace({ kind: 'promoted', at: now - 1000 }, { kind: 'match' }, now), 'a result never replaces a showing season banner');
  ok(!mayReplace({ kind: 'champions', at: now - SEASON_BANNER_MS + 1 }, { kind: 'matchday' }, now), 'not even a combined matchday');
  ok(mayReplace({ kind: 'season', at: now - SEASON_BANNER_MS }, { kind: 'match' }, now), 'after the season banner time a result may show');
  ok(mayReplace({ kind: 'match', at: now - 10 }, { kind: 'season' }, now), 'a season banner replaces a result at once');
  ok(mayReplace({ kind: 'match', at: now - 10 }, { kind: 'matchday' }, now), 'a newer result replaces an older one (no queue)');
  ok(mayReplace(null, { kind: 'match' }, now), 'nothing showing: show');
  ok(stripVisible(now, now) && stripVisible(now, now + MATCHDAY_STRIP_VISIBLE_MS - 1), 'strip shows while fresh');
  ok(!stripVisible(now, now + MATCHDAY_STRIP_VISIBLE_MS), 'strip is short-lived');
  ok(!stripVisible(now, now + MATCHDAY_STRIP_MAX_AGE_MS + 3600_000), 'a stale result (back after an hour) is never shown');
  ok(!stripVisible(undefined, now) && !stripVisible(now + 5000, now), 'unstamped or future-stamped: hidden');
  ok(MATCHDAY_STRIP_VISIBLE_MS < 4800 && MATCHDAY_STRIP_VISIBLE_MS <= MATCHDAY_STRIP_MAX_AGE_MS, 'strip leaves before the banner state timer (ads unchanged)');
}

// 3b. Final review m1: ad pacing reads only "banner state set"; ON must give the same on/off times as OFF.
{
  type Arrival = { t: number; kind: BannerKind; durationMs: number };
  /** Banner-state timeline as GameContext drives it (bannerUpdate + setTimeout(null, timerMs)). */
  const timeline = (strip: boolean, arrivals: Arrival[]) => {
    let cur: { kind: BannerKind; at: number } | null = null, set = false, endsAt = -1;
    const shown: string[] = [];
    for (const a of arrivals) {
      if (endsAt >= 0 && a.t >= endsAt) { set = false; cur = null; }
      const u = bannerUpdate(cur, { banner: { kind: a.kind } as BannerData, durationMs: a.durationMs }, a.t, strip);
      cur = u.current;
      if (u.show) { set = true; shown.push(`${a.t}:${a.kind}`); }
      endsAt = a.t + u.timerMs;
    }
    const visible = (t: number) => set && t < endsAt && arrivals.some((a) => a.t <= t);
    return { endsAt, shown, gate: Array.from({ length: 400 }, (_, i) => visible(i * 100)) };
  };
  const scenarios: Arrival[][] = [
    [{ t: 0, kind: 'promoted', durationMs: 7000 }, { t: 1000, kind: 'match', durationMs: 4800 }],
    [{ t: 0, kind: 'season', durationMs: 7000 }, { t: 6500, kind: 'matchday', durationMs: 6000 }],
    [{ t: 0, kind: 'champions', durationMs: 7000 }, { t: 200, kind: 'match', durationMs: 4800 }, { t: 3000, kind: 'matchday', durationMs: 6000 }],
    [{ t: 0, kind: 'match', durationMs: 4800 }, { t: 2000, kind: 'relegated', durationMs: 7000 }, { t: 9500, kind: 'match', durationMs: 4800 }],
  ];
  for (const sc of scenarios) {
    const off = timeline(false, sc), on = timeline(true, sc);
    eq(on.endsAt, off.endsAt, `banner state ends at the same time ON and OFF (${sc.map((a) => a.kind).join(' → ')})`);
    eq(on.gate, off.gate, 'ad gate (banner set) identical ON and OFF at every 100 ms');
  }
  const drop = timeline(true, scenarios[0]);
  eq(drop.shown, ['0:promoted'], 'ON: the result behind the season banner is not shown');
  eq(timeline(false, scenarios[0]).shown, ['0:promoted', '1000:match'], 'OFF: shown as before');
  eq(drop.endsAt, 5800, 'and the state ends at result + 4.8 s, exactly as RC');
}

// 4. Win / draw / loss variants and the matchday income (the engine's own net figure).
{
  const ev = (title: string, amount?: number): GameEvent => ({ id: 1, kind: 'match', title, text: `120 fans · +$${amount} matchday`, amount });
  const one = (title: string, amount?: number): BannerData => ({ key: 1, event: ev(title, amount), kind: 'match' });
  const w = matchdayStripView(one('Win 3–1 vs Harbor Rovers', 42.5), money)!;
  eq([w.tone, w.score, w.label, w.line, w.income, w.incomeUp, w.kicker], ['win', '3–1', 'WIN', 'vs Harbor Rovers', '+$42.50', true, 'FULL TIME'], 'win variant');
  const d = matchdayStripView(one('Draw 1–1 at Oakfield FC', 0), money)!;
  eq([d.tone, d.score, d.label, d.line, d.income], ['draw', '1–1', 'DRAW', 'at Oakfield FC', '+$0.00'], 'draw variant');
  const l = matchdayStripView(one('Loss 0–2 vs Kingsbridge City', -3.25), money)!;
  eq([l.tone, l.score, l.label, l.income, l.incomeUp], ['loss', '0–2', 'LOSS', '-$3.25', false], 'loss variant, negative net in red');
  ok(new Set([w.tone, d.tone, l.tone]).size === 3 && new Set([w.label, d.label, l.label]).size === 3, 'win/draw/loss differ in colour AND in text');
  ok(w.a11y.includes('Matchday income +$42.50'), 'VoiceOver text carries the income');
  const sum = (w_: number, d_: number, l_: number, single: null | { gf: number; ga: number; res: 'W' | 'D' | 'L' }, senior: number | null): BannerData => ({
    key: 1e9 + 4, kind: 'matchday', event: { id: -4, kind: 'match', title: 'x', text: '' },
    summary: { md: 4, results: w_ + d_ + l_, w: w_, d: d_, l: l_, headline: 'Children A won 3–0', consequence: null, seniorAmount: senior, single, a11y: 'Matchday 4 full time.' },
  });
  const many = matchdayStripView(sum(2, 1, 0, null, null), money)!;
  eq([many.tone, many.score, many.label, many.income, many.kicker], ['win', null, '2W 1D 0L', null, 'MATCHDAY 4'], 'several youth results: W/D/L counts, no money (youth never shows money)');
  eq(matchdayStripView(sum(1, 0, 2, null, 12), money)!.tone, 'loss', 'more losses: loss tone');
  eq(matchdayStripView(sum(1, 1, 1, null, 12), money)!.tone, 'draw', 'level: draw tone');
  const single = matchdayStripView(sum(0, 0, 1, { gf: 0, ga: 1, res: 'L' }, null), money)!;
  eq([single.tone, single.score, single.label], ['loss', '0–1', 'LOSS'], 'one youth result: score chip');
  eq(matchdayStripView(sum(1, 0, 0, null, 88), money)!.income, '+$88.00', 'Senior amount of a combined matchday');
  for (const k of ['promoted', 'relegated', 'season', 'champions'] as const) {
    ok(matchdayStripView({ key: 1, event: ev('Season 3 finished: 1st'), kind: k }, money) === null, `${k}: no strip (season banner keeps its view)`);
  }
}

// 5. Reduce Motion: fade only.
eq(matchdayStripMotion(true, REDUCED_FADE_MS), { kind: 'fade', ms: REDUCED_FADE_MS }, 'Reduce Motion: fade only');
eq(matchdayStripMotion(false, REDUCED_FADE_MS).kind, 'slide', 'otherwise a short slide-fade');

// 6. Wiring (source scans): flag OFF = previous behaviour; ON = non-blocking strip.
{
  const gc = readFileSync('context/GameContext.tsx', 'utf8');
  ok(gc.includes("const strip = isFeatureEnabled('ui.matchdayBanner');"), 'GameContext reads the flag');
  ok(gc.includes('const u = bannerUpdate(bannerNow.current, spec, now, strip);') && gc.includes('if (u.show) {'), 'banner decision goes through bannerUpdate');
  // m1: the timer restart is NOT inside the show branch (a dropped result still restarts it, as RC).
  const block = gc.slice(gc.indexOf('const u = bannerUpdate('), gc.indexOf('if (warns.length) {'));
  const showEnd = block.indexOf('\n      }\n', block.indexOf('if (u.show) {'));
  ok(showEnd > 0 && block.indexOf('bannerTimer.current = setTimeout(') > showEnd && block.includes('}, u.timerMs);'), 'timer restarts for every selected banner, shown or dropped');
  ok(gc.includes('setBanner(strip ? { ...spec.banner, at: now } : spec.banner);'), 'OFF: banner object unchanged (no timestamp)');
  ok(!/matchdaySummary\(|pickSeasonEvent\(/.test(gc), 'selection lives only in selectBanner');
  const ui = readFileSync('components/ui.tsx', 'utf8');
  const mb = ui.slice(ui.indexOf('export function MatchBanner('), ui.indexOf('function SeasonBanner('));
  ok(/const strip = useFeatureFlag\('ui\.matchdayBanner'\);\s*if \(strip && isResultBanner\(banner\.kind\)\) return <MatchdayStrip/.test(mb), 'strip only with the flag ON, only for results');
  const strip = readFileSync('components/MatchdayStrip.tsx', 'utf8');
  ok(strip.includes('pointerEvents="none"'), 'strip never takes taps');
  ok(/motion\.kind === 'fade' \? FadeIn\.duration\(motion\.ms\)/.test(strip) && /motion\.kind === 'fade' \? FadeOut\.duration\(motion\.ms\)/.test(strip), 'Reduce Motion path uses fades');
  ok(strip.includes('matchdayStripMotion(useReducedMotion(), REDUCED_FADE_MS)'), 'OS Reduce Motion setting is honoured');
  ok(strip.includes("AppState.addEventListener('change'"), 're-checks staleness on return to the foreground');
  ok(!/setBanner|dismissBanner/.test(strip), 'the strip never changes the banner state (ad pacing reads it)');
}

console.log(`matchday-banner: selection parity on ${compared} updates (kinds: ${[...kinds].join(', ')}), season first, no queue, offline silent, W/D/L, Reduce Motion — ${passed} assertions ok`);
