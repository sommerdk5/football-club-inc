// Retention review: how real-life session patterns translate into progress.
// A "session" = the engine's manager autopilot acting every 10 s while the app is open.
// Between sessions the club is settled with the engine's offline path (2-hour cap, no matches).
// Usage (from repo root):
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/simulations/design-sessions.ts --bundle --platform=node --outfile=/tmp/sess.cjs && node /tmp/sess.cjs
import { createGame, advance, economy, count, leagueEligibility, reconcile, type Game } from '../../artifacts/club-empire/game/engine';
import { autopilot } from '../../artifacts/club-empire/game/sim';

type Pattern = { name: string; sessionsPerDay: number; sessionMin: number };
const patterns: Pattern[] = [
  { name: 'snacker 6x5min', sessionsPerDay: 6, sessionMin: 5 },
  { name: 'casual 3x10min', sessionsPerDay: 3, sessionMin: 10 },
  { name: 'regular 2x30min', sessionsPerDay: 2, sessionMin: 30 },
  { name: 'engaged 1x120min', sessionsPerDay: 1, sessionMin: 120 },
];
const DAYS = Number(process.argv[2] ?? 120);

for (const p of patterns) {
  let g: Game = createGame(1_700_000_000_000);
  let now = g.lastSeen;
  const marks: Record<string, string> = {};
  const mark = (k: string, day: number, s: number) => { if (!marks[k]) marks[k] = `day ${day + 1} (session ${s + 1})`; };
  const awakeGap = (16 * 3600) / p.sessionsPerDay; // sessions spread over 16 waking hours
  let offlineSamples: string[] = [];
  for (let day = 0; day < DAYS; day++) {
    for (let s = 0; s < p.sessionsPerDay; s++) {
      // offline settlement on return
      const gap = s === 0 ? (8 * 3600 + awakeGap - p.sessionMin * 60) : awakeGap - p.sessionMin * 60;
      now += gap * 1000;
      const r = reconcile(g, now);
      if ((day === 0 || day === 2 || day === 6) && s === 1) offlineSamples.push(`d${day + 1}: +$${r.amount.toFixed(0)} for ${(r.seconds / 3600).toFixed(1)}h counted of ${(r.elapsedSeconds / 3600).toFixed(1)}h away (net now $${economy(r.game).net.toFixed(1)}/min, recruits ${r.recruited})`);
      g = r.game;
      for (let t = 0; t < p.sessionMin * 60; t += 10) { g = autopilot(g); g = advance(g, 10); now += 10_000; }
      g.lastSeen = now;
      if (g.unlocked[4]) mark('Senior dept open', day, s);
      if (count(g, 4) >= 11) mark('11 seniors', day, s);
      if (leagueEligibility(g).eligible) mark('league eligible', day, s);
      if (g.league.history.length > 0) mark('first season done', day, s);
      if (g.league.history.some(h => h.promoted)) mark('first promotion', day, s);
      if (g.league.best <= 15) mark('Div 15', day, s);
      if (g.league.best <= 10) mark('Div 10', day, s);
      if (g.league.best <= 1) mark('Div 1', day, s);
    }
  }
  console.log(`\n=== ${p.name} (${p.sessionsPerDay * p.sessionMin} active min/day, ${DAYS} days) ===`);
  for (const [k, v] of Object.entries(marks)) console.log(`  ${k.padEnd(18)} ${v}`);
  console.log(`  after ${DAYS} days: div ${g.league.division} (best ${g.league.best}), season ${g.league.season}, cash $${g.cash.toFixed(0)}, net $${economy(g).net.toFixed(1)}/min, active hours ${(g.activeSeconds / 3600).toFixed(1)}`);
  console.log('  offline samples:', offlineSamples.join(' | '));
}
