// FROZEN ORACLE - NEVER EDIT THIS FILE.
// Verbatim copy of artifacts/club-empire/game/sim.ts from RC 1.2.0 (commit 390eac2, Build A), vendored by tests/rc120/vendor-rc120.mjs.
// Everything below the end marker is byte-identical to the original; game/rc120-oracle.check.ts fails on any edit.
// @rc120-oracle-end-header
import { act, advance, moneyMult, expectedDemand, GOODS, capacities, count, economy, facilityPrice, matchSeconds, matchdayForecast, stadiumPrice, clubStrength, sortTable, STANDS, MILESTONES, leagueEligibility, type Action, type Game, type StadiumKey } from './engine';

// Headless balance tooling. "manager" is a simple greedy autopilot that plays the
// way an engaged player would; "idle" never taps anything.
export type SimPolicy = 'idle' | 'manager';
export type SimRow = { season: number; division: number; position: number; cash: number; net: number; players: number; fans: number; strength: number; capacity: number; minutes: number };

function tryAct(g: Game, a: Action): Game | null {
  const r = act(g, a);
  return r.game !== g ? r.game : null;
}

export function autopilot(input: Game, maxActions = 40): Game {
  let g = input;
  for (let i = 0; i < maxActions; i++) {
    const next = choose(g);
    if (!next) break;
    g = next;
  }
  return g;
}

function choose(g: Game): Game | null {
  if (g.cash < 0) return null;
  const all = g.players.map(p => p.id);
  const attempts: Action[] = [{ type: 'promote', ids: all }];
  for (const milestone of MILESTONES) if (!g.claimed.includes(milestone.id) && milestone.eligible(g)) attempts.push({ type: 'claim', id: milestone.id });
  const next = g.unlocked.findIndex(u => !u);
  if (next > 0) {
    if (g.players.some(p => p.department === next - 1 && p.level >= g.config.promotion[next - 1])) {
      // Save toward the next visible goal rather than repeatedly spending its
      // budget on unrelated expansion. Mirrors an engaged, goal-led player.
      for (const k of ['clubhouse', 'lockers', 'pitch'] as const) {
        if (g.facilities[k] < next + 1) return tryAct(g, { type: 'buy', key: k });
      }
      return tryAct(g, { type: 'unlock', department: next });
    }
  }
  if (!g.stadiumOwned && count(g, 4) >= 11) return tryAct(g, { type: 'build-stadium' });
  const cap = capacities(g);
  if (count(g) >= cap.total) {
    const order = ['coaches', 'balls', 'equipment', 'lockers', 'clubhouse', 'pitch'] as const;
    const limit = order.reduce((a, k) => cap[k] < cap[a] ? k : a, order[0]);
    attempts.push({ type: 'buy', key: limit });
  } else attempts.push({ type: 'recruit' });
  if (g.facilities.recruitment === 0 && g.cash > facilityPrice(g, 'recruitment') * 2) attempts.push({ type: 'buy', key: 'recruitment' });
  // SoMe center when it pays back within about an hour of play.
  if (facilityPrice(g, 'social') < g.cash * 0.3 && facilityPrice(g, 'social') < g.config.socialIncome * moneyMult(g) * 60) attempts.push({ type: 'buy', key: 'social' });

  // Stadium: fix the worst matchday problem when it is cheap relative to cash.
  const f = matchdayForecast(g);
  const fixes: StadiumKey[] = [];
  if (leagueEligibility(g).eligible && f.demand > f.capacity) fixes.push(STANDS.reduce((a, k) => g.stadium[k] < g.stadium[a] ? k : a, STANDS[0]));
  if (f.cover.toilets < 1) fixes.push('toilets');
  if (f.cover.food < 1) fixes.push('food');
  if (f.cover.parking < 1) fixes.push('parking');
  if (f.cover.staff < 1) fixes.push('staff');
  if (g.stadium.shop < g.stadium.food / 2) fixes.push('shop');
  if (g.stadium.marketing < 1 + g.league.history.length / 4) fixes.push('marketing');
  // Keep roughly two matchdays of goods in stock before each kick-off.
  if (leagueEligibility(g).eligible && GOODS.some(x => g.stock[x.key] < expectedDemand(g, x.key) * 2)) attempts.push({ type: 'refill' });
  for (const k of fixes) if (leagueEligibility(g).eligible && stadiumPrice(g, k) < g.cash * 0.5) attempts.push({ type: 'stadium', key: k });

  for (const a of attempts) { const r = tryAct(g, a); if (r) return r; }
  // Spend the rest on training the strongest department first (keeps 11 best strong).
  const leadCount = count(g, 4) === 0 ? 1 : 11;
  // Seniors who are not retiring come first; once the XI ages, successors are developed too.
  // Seniors who are not retiring come first; once the XI ages, successors are developed too.
  const lead = [...g.players].filter(p => (p.department === 4 && !p.retiring) || (p.department < 4 && p.level < g.config.promotion[p.department]))
    .sort((a, b) => b.department - a.department || b.level - a.level).slice(0, leadCount);
  const ageing = lead.some(p => p.department === 4 && (p.age ?? 18) >= g.config.retirementFromAge - 4);
  const successors = ageing ? g.players.filter(p => p.department === 4 && !p.retiring && !lead.includes(p)).sort((a, b) => (a.age ?? 18) - (b.age ?? 18)).slice(0, 6) : [];
  const trainable = [...lead, ...successors].map(p => p.id);
  return tryAct(g, { type: 'upgrade', ids: trainable, amount: 1 }) ?? tryAct(g, { type: 'upgrade', ids: all, amount: 1 });
}

export function simulateSeasons(start: Game, seasons: number, policy: SimPolicy = 'manager'): SimRow[] {
  return simulateSeasonsCarry(start, seasons, policy).rows;
}

// Same as simulateSeasons but also returns the final state so long runs can be chunked.
export function simulateSeasonsCarry(start: Game, seasons: number, policy: SimPolicy = 'manager'): { game: Game; rows: SimRow[] } {
  let g = start;
  const rows: SimRow[] = [];
  const startSeason = g.league.season;
  const step = matchSeconds(g);
  let minutes = 0;
  let guard = 0;
  const limit = Math.max(1, seasons) * Math.max(1, g.config.matchesPerSeason) + 2000;
  if (policy === 'idle' && !leagueEligibility(g).eligible) return { game: advance(g, seasons * step * g.config.matchesPerSeason), rows };
  while (g.league.season - startSeason < seasons && guard++ < limit) {
    if (policy === 'manager') g = autopilot(g);
    const season = g.league.season;
    g = advance(g, step);
    minutes += step / 60;
    if (g.league.season !== season) {
      const h = g.league.history[g.league.history.length - 1];
      rows.push({ season: h.season, division: h.division, position: h.position, cash: g.cash, net: economy(g).net, players: count(g), fans: g.fans, strength: clubStrength(g), capacity: matchdayForecast(g).capacity, minutes });
    }
  }
  return { game: g, rows };
}

export function simulate(g: Game, minutes: number) {
  const result = advance(g, Math.min(60 * 24 * 365, Math.max(0, minutes)) * 60);
  return { cash: result.cash, net: economy(result).net, players: count(result) };
}
export { sortTable };
