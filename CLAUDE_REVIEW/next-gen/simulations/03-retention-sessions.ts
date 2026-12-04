// Next-gen retention (03-player-retention.md): what does a player experience on day 1/7/30/90
// under realistic session patterns, and where are the "dead zones" without anything notable?
// Reuses the unchanged engine (advance/reconcile) and the sim.ts manager autopilot.
// Run from repo root:  npx tsx CLAUDE_REVIEW/next-gen/simulations/03-retention-sessions.ts [days=90]
// Output: CLAUDE_REVIEW/next-gen/simulations/out/03-retention-sessions.json (+ console summary)
import { writeFileSync, mkdirSync } from 'node:fs';
import { createGame, advance, reconcile, economy, count, leagueEligibility, MILESTONES, type Game } from '../../../artifacts/club-empire/game/engine';
import { autopilot } from '../../../artifacts/club-empire/game/sim';

type Session = { hour: number; min: number };
type Pattern = { key: string; name: string; plan: (day: number) => Session[] };
const weekend = (day: number) => day % 7 === 5 || day % 7 === 6; // day 0 = Monday
const PATTERNS: Pattern[] = [
  { key: 'casual', name: 'Casual 3x5 min/dag', plan: () => [{ hour: 8, min: 5 }, { hour: 13, min: 5 }, { hour: 21, min: 5 }] },
  { key: 'active', name: 'Aktiv 4x15 min/dag', plan: () => [{ hour: 8, min: 15 }, { hour: 12, min: 15 }, { hour: 17, min: 15 }, { hour: 21, min: 15 }] },
  { key: 'weekend', name: 'Weekend (hverdag 1x5, weekend 3x30)', plan: d => weekend(d) ? [{ hour: 10, min: 30 }, { hour: 15, min: 30 }, { hour: 20, min: 30 }] : [{ hour: 21, min: 5 }] },
  { key: 'lapsed', name: 'Bortfald dag 11-31, retur 2x10', plan: d => d < 10 ? [{ hour: 8, min: 5 }, { hour: 13, min: 5 }, { hour: 21, min: 5 }] : d < 31 ? [] : [{ hour: 12, min: 10 }, { hour: 21, min: 10 }] },
];
const DAYS = Number(process.argv[2] ?? 90);
const STEP = 10; // autopilot cadence in seconds while the app is open
const DAY_MS = 86_400_000;
const T0 = Date.UTC(2026, 0, 5, 0, 0, 0); // a Monday

type Big = string; // notable, "news-worthy" event shown to the player
function trophies(g: Game) { return (g.ls?.arc.tro ?? []).filter(t => t[1] === 0).reduce((n, t) => n + t[4], 0); }
function youthPromos(g: Game) { return (g.ls?.arc.tro ?? []).filter(t => t[1] === 1).reduce((n, t) => n + t[4], 0); }
function youthBest(g: Game) { return (g.ls?.teams ?? []).filter(t => t.x === undefined && t.d < 4 && !t.t).map(t => `${'CYTA'[t.d]}${t.s ? String.fromCharCode(65 + t.s) : ''}:${t.div}`).join(' '); }
function recordsKey(g: Game) { return JSON.stringify(g.ls?.rec ?? []); }

function diff(prev: Game, g: Game): { big: Big[]; small: string[] } {
  const big: Big[] = [], small: string[] = [];
  for (const m of MILESTONES) if (g.claimed.includes(m.id) && !prev.claimed.includes(m.id)) big.push(`milestone:${m.id}`);
  for (const k of g.claimed) if (k.startsWith('ls.') && !prev.claimed.includes(k)) big.push(`league-ms:${k}`);
  for (const id of Object.keys(g.ls?.ms ?? {})) if (!Object.prototype.hasOwnProperty.call(prev.ls?.ms ?? {}, id)) small.push(`first:${id}`);
  g.unlocked.forEach((u, i) => { if (u && !prev.unlocked[i]) big.push(`dept-open:${['Children', 'Youth', 'Talent', 'Academy', 'Senior'][i]}`); });
  if (g.stadiumOwned && !prev.stadiumOwned) big.push('stadium-built');
  if (!leagueEligibility(prev).eligible && leagueEligibility(g).eligible) big.push('senior-league-start');
  const newHist = g.league.history.slice(prev.league.history.length);
  for (const h of newHist) {
    if (h.promoted) big.push(`senior-promoted:div${g.league.division}`);
    else if (h.relegated) big.push(`senior-relegated`);
    else small.push(`senior-season-end:pos${h.position}`);
  }
  if (g.league.best < prev.league.best && [15, 10, 5, 1].includes(g.league.best)) big.push(`senior-best:div${g.league.best}`);
  if (trophies(g) > trophies(prev)) big.push(`youth-title x${trophies(g) - trophies(prev)}`);
  if (youthPromos(g) > youthPromos(prev)) small.push(`youth-promotion x${youthPromos(g) - youthPromos(prev)}`);
  if (recordsKey(g) !== recordsKey(prev)) small.push('club-record');
  for (const e of g.events) if (e.id > prev.eventId && e.title.includes('retired')) small.push('retirement');
  for (const e of g.events) if (e.id > prev.eventId && e.title === 'Retirement announced') small.push('retirement-announced');
  if ((g.ls?.tsc?.length ?? 0) > (prev.ls?.tsc?.length ?? 0)) small.push('top-scorer-crowned');
  return { big, small };
}

function snapshot(g: Game) {
  const car = (g.ls?.car ?? []).filter(c => g.players.some(p => p.id === c.id && p.department === 4))
    .map(c => ({ n: c.n, apps: c.st.reduce((a, s) => a + s[3], 0), goals: c.st.reduce((a, s) => a + s[4], 0), homegrown: !c.o && c.k === 0 }))
    .sort((a, b) => b.apps - a.apps);
  const nextMs = MILESTONES.find(m => !g.claimed.includes(m.id));
  return {
    seniorDiv: g.league.division, seniorBest: g.league.best, seniorSeasons: g.league.history.length, cash: Math.round(g.cash), netPerMin: +economy(g).net.toFixed(1),
    players: count(g), seniors: count(g, 4), youthLadder: youthBest(g), youthTitles: trophies(g), youthPromotions: youthPromos(g),
    youthSeasons: g.ls?.arc.seasons ?? 0, alumni: g.ls?.alu?.length ?? 0, topScorers: g.ls?.tsc?.length ?? 0,
    longestServingSenior: car[0] ?? null, homegrownSeniors: car.filter(c => c.homegrown).length, nextMilestone: nextMs ? `${nextMs.title} (+$${nextMs.reward})` : 'ingen',
    activeHours: +(g.activeSeconds / 3600).toFixed(2),
  };
}

const report: any = { days: DAYS, step: STEP, patterns: [] };
for (const p of PATTERNS) {
  let g = createGame(T0);
  let now = T0;
  const days: any[] = [];
  const checkpoints: Record<string, any> = {};
  const offline: { day: number; awayH: number; credited: number; minutesOfNet: number; capped: boolean }[] = [];
  let matches = 0, sessionsTotal = 0, sessionsWithBig = 0, sessionsWithSmallOnly = 0;
  for (let day = 0; day < DAYS; day++) {
    const sessions = p.plan(day);
    const dayBig: string[] = [], daySmall: string[] = [];
    let dayMatches = 0, dayMin = 0;
    for (const s of sessions) {
      const bigBefore = dayBig.length, smallBefore = daySmall.length;
      const start = T0 + day * DAY_MS + s.hour * 3_600_000;
      if (start > now) {
        const before = g;
        const r = reconcile(g, start);
        g = r.game; now = start;
        if (before.activeSeconds > 0) {
          const net = economy(before).net;
          offline.push({ day: day + 1, awayH: +(r.elapsedSeconds / 3600).toFixed(1), credited: Math.round(r.amount), minutesOfNet: net > 0 ? +(r.amount / net).toFixed(0) : 0, capped: r.elapsedSeconds > r.seconds + 1 });
        }
      }
      for (let t = 0; t < s.min * 60; t += STEP) {
        const prev = g;
        g = autopilot(g);
        g = advance(g, STEP);
        now += STEP * 1000;
        const d = diff(prev, g);
        dayBig.push(...d.big); daySmall.push(...d.small);
        const played = g.league.reports.length !== prev.league.reports.length || (g.ls?.cal.md ?? 0) !== (prev.ls?.cal.md ?? 0);
        if (played) { dayMatches++; matches++; }
      }
      g = { ...g, lastSeen: now };
      dayMin += s.min;
      sessionsTotal++;
      if (dayBig.length > bigBefore) sessionsWithBig++;
      else if (daySmall.length > smallBefore) sessionsWithSmallOnly++;
    }
    days.push({ day: day + 1, min: dayMin, sessions: sessions.length, matchdays: dayMatches, big: dayBig, small: daySmall, seniorDiv: g.league.division, cash: Math.round(g.cash), net: +economy(g).net.toFixed(1) });
    if ([1, 7, 30, 90].includes(day + 1) || day + 1 === DAYS) checkpoints[`D${day + 1}`] = snapshot(g);
  }
  // Dead zones: consecutive PLAY days (min > 0) with no "big" event.
  const zones: { from: number; to: number; playDays: number; activeMin: number }[] = [];
  let cur: typeof zones[number] | null = null;
  for (const d of days) {
    if (d.min === 0) continue;
    if (d.big.length === 0) { if (!cur) cur = { from: d.day, to: d.day, playDays: 0, activeMin: 0 }; cur.to = d.day; cur.playDays++; cur.activeMin += d.min; }
    else { if (cur) zones.push(cur); cur = null; }
  }
  if (cur) zones.push(cur);
  zones.sort((a, b) => b.playDays - a.playDays);
  const firstOf = (re: RegExp) => days.find(d => d.big.some((b: string) => re.test(b)))?.day ?? null;
  const firsts = {
    seniorDept: firstOf(/dept-open:Senior/), seniorLeague: firstOf(/senior-league-start/), firstSeniorPromotion: firstOf(/senior-promoted/),
    youthTitle: firstOf(/youth-title/), div15: firstOf(/senior-best:div15/), div10: firstOf(/senior-best:div10/), div5: firstOf(/senior-best:div5/), div1: firstOf(/senior-best:div1$/),
  };
  const bigPerWeek = Array.from({ length: Math.ceil(DAYS / 7) }, (_, w) => days.slice(w * 7, w * 7 + 7).reduce((n, d) => n + d.big.length, 0));
  const smallPerWeek = Array.from({ length: Math.ceil(DAYS / 7) }, (_, w) => days.slice(w * 7, w * 7 + 7).reduce((n, d) => n + d.small.length, 0));
  const off = (from: number, to: number) => offline.filter(o => o.day >= from && o.day <= to);
  const avg = (xs: number[]) => xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0;
  const offlineSummary = [[1, 1], [2, 7], [8, 30], [31, 90]].map(([a, b]) => ({ days: `${a}-${b}`, avgCredited: avg(off(a, b).map(o => o.credited)), avgMinutesOfNet: avg(off(a, b).map(o => o.minutesOfNet)), cappedShare: off(a, b).length ? +(off(a, b).filter(o => o.capped).length / off(a, b).length).toFixed(2) : 0 }));
  const tally: Record<string, number> = {};
  for (const d of days) for (const e of [...d.big, ...d.small]) { const k = e.split(':')[0].replace(/ x\d+/, ''); tally[k] = (tally[k] ?? 0) + 1; }
  const sessionShare = { sessions: sessionsTotal, withBig: +(sessionsWithBig / sessionsTotal).toFixed(2), smallOnly: +(sessionsWithSmallOnly / sessionsTotal).toFixed(2), nothing: +((sessionsTotal - sessionsWithBig - sessionsWithSmallOnly) / sessionsTotal).toFixed(2) };
  const entry = { key: p.key, tally, sessionShare, name: p.name, totalActiveMin: days.reduce((n, d) => n + d.min, 0), matchdays: matches, firsts, checkpoints, bigPerWeek, smallPerWeek, deadZones: zones.slice(0, 5), offlineSummary, longestOffline: offline.reduce((a, o) => o.awayH > a.awayH ? o : a, offline[0]), days };
  report.patterns.push(entry);
  console.log(`\n=== ${p.name}: ${entry.totalActiveMin} aktive min, ${matches} kampdage-ticks ===`);
  console.log('  firsts (dag):', JSON.stringify(firsts));
  console.log('  store events/uge:', bigPerWeek.join(' '));
  console.log('  små events/uge:  ', smallPerWeek.join(' '));
  console.log('  sessioner:', JSON.stringify(sessionShare), ' tally:', JSON.stringify(tally));
  console.log('  døde zoner (spilledage uden stort event):', zones.slice(0, 3).map(z => `d${z.from}-${z.to} (${z.playDays} dage, ${z.activeMin} min)`).join(' | '));
  console.log('  offline:', offlineSummary.map(o => `${o.days}: $${o.avgCredited} (~${o.avgMinutesOfNet} min netto, loft ${Math.round(o.cappedShare * 100)}%)`).join(' | '));
  for (const [k, v] of Object.entries(checkpoints)) console.log(`  ${k}:`, JSON.stringify(v));
}
mkdirSync('CLAUDE_REVIEW/next-gen/simulations/out', { recursive: true });
writeFileSync('CLAUDE_REVIEW/next-gen/simulations/out/03-retention-sessions.json', JSON.stringify(report, null, 1));
console.log('\nwrote CLAUDE_REVIEW/next-gen/simulations/out/03-retention-sessions.json');
