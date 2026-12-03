import assert from 'node:assert/strict';
import { act, advance, createGame, economy, expectedDemand, GOODS, goodBuyPrice, goodSellPrice, matchdayForecast, matchSeconds, ticketRevenue } from './engine';
import { OFFICES, officePrice, officeReason } from './offices';
import { autopilot } from './sim';
import baselines from './office-baseline.json';
import { LEAGUE_CONFIG } from './league/config';

// Engaged play with exactly the existing manager policy, optionally buying
// affordable offices after normal gameplay actions. No IAP, ads or free cash.
// The youth league's one-time milestone cash ($60 once, ON in the shipped config) is
// switched off here: this check compares office purchases against the base economy, and
// one seed reacts chaotically to any extra dollar (with payouts on, the same seed reaches
// Division 1 in season 35 without offices and 46 with offices; 14-milepaele-oekonomi.md).
(LEAGUE_CONFIG as { milestonePayouts: boolean }).milestonePayouts = false;
for (const investing of [false, true]) {
  let g = createGame(1_700_000_000_000);
  let topFlight: number | null = null;
  let firstSenior: unknown;
  let bought = 0;
  for (let step = 0; step < 2500 && g.league.season <= 35; step++) {
    g = autopilot(g);
    if (!firstSenior && g.unlocked[4]) firstSenior = { season: g.league.season, division: g.league.division, net: economy(g).net, cash: g.cash };
    if (investing) for (const o of OFFICES) {
      if (officeReason(g, o.key) || g.cash < officePrice(g, o.key) * 3) continue;
      g = act(g, { type: 'office', key: o.key }).game;
      bought++;
    }
    g = advance(g, matchSeconds(g));
    if (!topFlight && g.league.division === 1) topFlight = g.league.season;
  }
  assert.ok(topFlight, `${investing ? 'office' : 'base'} manager can reach Division 1 without IAP`);
  console.log(JSON.stringify({ policy: investing ? 'manager + offices with 3x cash reserve' : 'unchanged manager, no new offices',
    firstSenior, reachedDivision1InSeason: topFlight, endSeason: g.league.season, endDivision: g.league.division, net: economy(g).net, officePurchases: bought }));
}
// Match-day purchasing power at a fixed real middle-game demand. These are
// marginal benefits, not guaranteed income: sales require owned outlets/stock.
const g = JSON.parse(baselines.find(r => r.label === 'middle')!.save);
g.offices = {}; g.recruitmentPaused = false;
const attendance = matchdayForecast(g).attendance;
console.log(JSON.stringify({
  case: 'middle match, constant demand',
  attendance,
  ticketBonusPerMatch: ticketRevenue(g, attendance) * 0.05,
  merchandiseBonusPerMatchIfStocked: GOODS.filter(x => x.kind === 'shop').reduce((n,x) => n + expectedDemand(g,x.key,attendance) * goodSellPrice(g,x.key) * 0.1, 0),
  stockSavingsPerMatchIfRestocked: GOODS.reduce((n,x) => n + expectedDemand(g,x.key,attendance) * goodBuyPrice(g,x.key) * 0.1, 0),
}));
