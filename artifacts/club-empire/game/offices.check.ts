import assert from 'node:assert/strict';
import baselines from './office-baseline.json';
import { act, advance, capacities, cleaningCost, createGame, economy, emptyStock, GOODS, goodBuyPrice, goodSellPrice, matchdayForecast, matchSeconds, moneyMult, parseSave, positiveFanGain, recruitInterval, reconcile, seasonSponsorship, seniorWage, ticketRevenue, facilityPrice, type Game } from './engine';
import { OFFICES, officePrice, officeReason, ownsOffice, type OfficeKey } from './offices';
import { officePreview } from './officePreview';

const close = (a: number, b: number, label = '') => assert.ok(Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(a), Math.abs(b)), `${label}: ${a} != ${b}`);
const save = (g: Game) => JSON.stringify(g);
const restore = (g: Game) => parseSave(save(g));
const copy = (g: Game): Game => structuredClone(g);
const fixture = (name = 'middle') => parseSave(baselines.find(b => b.label === name)!.save);
const withOffice = (g: Game, key: OfficeKey) => {
  const next = copy(g);
  next.offices[key] = true;
  if (key === 'recruitment') next.facilities.recruitment = Math.max(1, next.facilities.recruitment);
  return next;
};
const allOwned = (g: Game) => OFFICES.reduce((s, o) => withOffice(s, o.key), copy(g));

// Golden values were captured from the untouched 1.0.1 engine, not recomputed
// expectations. No office: every component matches, even for a loss-making club.
// The fixtures store the pre-1.2 balance (moneyGrowth 1.4, costGrowth 1.45); loading migrates
// exactly those two keys (BALANCE_REVISION 1), so the golden comparison uses the stored values.
for (const row of baselines) {
  const g = parseSave(row.save);
  const old = JSON.parse(row.save);
  assert.equal(old.config.moneyGrowth, 1.4); assert.equal(old.config.costGrowth, 1.45);
  assert.equal(g.config.moneyGrowth, 1.3, `${row.label}: moneyGrowth migrated`); assert.equal(g.config.costGrowth, 1.35, `${row.label}: costGrowth migrated`);
  assert.deepEqual({ ...g.config, moneyGrowth: 1.4, costGrowth: 1.45 }, { ...g.config, ...old.config, prices: g.config.prices, officePrices: g.config.officePrices, officeEffects: g.config.officeEffects, goodsBuy: g.config.goodsBuy, goodsSell: g.config.goodsSell, goodsDemand: g.config.goodsDemand }, `${row.label}: no other stored setting changes`);
  const asStored = { ...g, config: { ...g.config, moneyGrowth: old.config.moneyGrowth, costGrowth: old.config.costGrowth } };
  for (const [k, value] of Object.entries(row.economy)) close(economy(asStored)[k as keyof ReturnType<typeof economy>], value, `${row.label}.${k}`);
  assert.deepEqual(restore(g), g);
  for (const k of ['cash', 'players', 'stock', 'shopReceiptIds', 'lastSeen', 'testAdClaimedAt', 'cashShopRateHistory', 'facilities']) assert.deepEqual(g[k], old[k], k);
  // Loading only marks the current season's field as set (no lift was needed for these fixtures).
  const { liftedSeason, ...league } = g.league;
  assert.deepEqual(league, old.league, 'league');
  assert.equal(liftedSeason, g.league.season);
}
const fresh = createGame(123);
assert.equal(Object.keys(fresh.offices).length, 0);
assert.equal(fresh.recruitmentPaused, false);
assert.equal(economy(fresh).net, 4.45);

// Department gates, insufficient funds, every one-time purchase, repeated taps,
// resumed save, explicit old Recruitment buy path and HQ ordering.
for (const office of OFFICES) {
  const g = createGame(123);
  g.cash = 1e9;
  if (office.department > 0) assert.match(officeReason(g, office.key), /Open/);
  g.unlocked.fill(true); g.teams.fill(1);
  if (office.key === 'headquarters') {
    assert.match(officeReason(g, office.key), /all ten/);
    for (const o of OFFICES.filter(o => o.key !== 'headquarters')) {
      const result = act(g, { type: 'office', key: o.key });
      Object.assign(g, result.game);
    }
  }
  const withoutCash = { ...g, cash: -1 };
  assert.equal(act(withoutCash, { type: 'office', key: office.key }).game, withoutCash);
  const price = officePrice(g, office.key);
  const original = save(g);
  const result = act(g, { type: 'office', key: office.key }).game;
  assert.notEqual(result, g, office.key);
  close(g.cash - result.cash, price);
  assert.equal(save(g), original, 'pure action');
  assert.ok(ownsOffice(result, office.key));
  assert.equal(act(result, { type: 'office', key: office.key }).game, result, 'duplicate tap');
  const reload = restore(result);
  assert.equal(act(reload, { type: 'office', key: office.key }).game, reload, 'duplicate after restart');
  const beforePreview = save(reload);
  assert.ok(officePreview(reload, office.key).length);
  assert.equal(save(reload), beforePreview, 'preview is read-only');
}
const oldBuy = { ...fresh, cash: 100 };
const permanent = act(oldBuy, { type: 'buy', key: 'recruitment' }).game;
assert.equal(permanent.cash, 40);
assert.equal(act(permanent, { type: 'buy', key: 'recruitment' }).game, permanent);

// Several historical levels: retain every earned speed advantage, all data,
// no compensation money minted, pause cuts optional costs without destruction.
for (const level of [1, 2, 7, 60]) {
  const old = JSON.parse(baselines[1].save);
  old.facilities.recruitment = level;
  old.shopReceiptIds = ['kept-apple-credit'];
  old.testAdClaimedAt = 1_700_000_000_000;
  const migrated = parseSave(JSON.stringify(old));
  close(recruitInterval(migrated), Math.max(1, old.config.recruitSeconds / level));
  assert.equal(migrated.cash, old.cash);
  assert.deepEqual(migrated.players, old.players);
  assert.deepEqual(migrated.shopReceiptIds, old.shopReceiptIds);
  assert.equal(migrated.testAdClaimedAt, old.testAdClaimedAt);
  assert.ok(ownsOffice(migrated, 'recruitment'));
  assert.equal(act(migrated, { type: 'office', key: 'recruitment' }).game, migrated);
  assert.deepEqual(restore(restore(migrated)), migrated, 'idempotent migration');
  const paused = act(migrated, { type: 'downsize', key: 'recruitment' }).game;
  assert.ok(paused.recruitmentPaused);
  assert.equal(paused.facilities.recruitment, level);
  assert.equal(act(paused, { type: 'downsize', key: 'recruitment' }).game, paused);
  assert.ok(economy(paused).upkeep < economy(migrated).upkeep);
  assert.equal(advance(paused, 60, true).players.length, paused.players.length);
  const resumed = act(restore(paused), { type: 'recruitment-toggle' }).game;
  assert.equal(resumed.recruitmentPaused, false);
  close(recruitInterval(resumed), recruitInterval(migrated));
  close(recruitInterval(withOffice(resumed, 'scouting')), recruitInterval(migrated) / 1.2);
}
for (const invalid of [
  { offices: null }, { offices: [] }, { offices: { hr: 1 } },
  { offices: { headquarters: true } }, { offices: { recruitment: true } },
  { recruitmentPaused: 'yes' }, { recruitmentPaused: true },
]) assert.throws(() => parseSave(save({ ...fresh, ...invalid } as Game)), /stored save has not been overwritten/);
for (const invalid of [null, 'invalid', [], { hr: -1 }]) {
  const g = copy(fresh); g.config.officePrices = invalid;
  assert.throws(() => parseSave(save(g)), /stored save has not been overwritten/);
}
// An office added by a newer build is ignored and kept, not a reason to lock the save.
assert.equal(parseSave(save({ ...fresh, offices: { other: true } } as unknown as Game)).offices.other, true);
const bad = copy(fresh); bad.config.officeEffects.headquarters = 1.01;
assert.equal(act(fresh, { type: 'config', config: bad.config }).game, fresh);

// Actual financial debits, not just labels.
const base = fixture();
base.cash = 1e9;
base.recruitmentPaused = true;
const e = economy(base);
const hr = withOffice(base, 'hr');
close(e.wages - economy(hr).wages, base.facilities.coaches * base.config.coachWage * 0.05);
for (const p of base.players) close(seniorWage(hr, p), seniorWage(base, p), 'HR excludes senior wages');
close(facilityPrice(hr, 'coaches'), facilityPrice(base, 'coaches') * 0.9);
close(hr.cash - act(hr, { type: 'buy', key: 'coaches' }).game.cash, facilityPrice(base, 'coaches') * 0.9);
close(economy(withOffice(base, 'finance')).upkeep, e.upkeep * 0.95);
close(economy(withOffice(base, 'maintenance')).maintenance, e.maintenance * 0.9);
const sponsor = withOffice(base, 'sponsorship');
close(economy(sponsor).sponsors, e.sponsors * 1.1);
close(economy(sponsor).fees, e.fees);
close(economy(sponsor).social, e.social);
close(seasonSponsorship(sponsor), seasonSponsorship(base) * 1.1);
const bonusBase = act(base, { type: 'sponsor' }).game.cash - base.cash;
close(act(sponsor, { type: 'sponsor' }).game.cash - sponsor.cash, bonusBase, 'capped free sponsor bonus unchanged');

const all = allOwned(base);
const withoutHQ = copy(all); delete withoutHQ.offices.headquarters;
for (const k of ['wages', 'seniorWages', 'maintenance', 'upkeep', 'expenses'] as const) close(economy(all)[k], economy(withoutHQ)[k] * 0.95, `HQ.${k}`);
close(cleaningCost(all, 500), cleaningCost(withoutHQ, 500) * 0.95);
for (const good of GOODS) {
  close(goodBuyPrice(all, good.key), goodBuyPrice(base, good.key) * 0.9, 'no HQ on stock');
  close(goodSellPrice(all, good.key), goodSellPrice(base, good.key) * (good.kind === 'shop' ? 1.1 : 1), 'merchandise only');
  const g = copy(all); g.stock = emptyStock();
  const result = act(g, { type: 'stock', key: good.key, amount: 1 }).game;
  close(g.cash - result.cash, goodBuyPrice(g, good.key));
  assert.equal(result.stock[good.key], 1);
}
const refill = copy(all); refill.stock = emptyStock();
const filled = act(refill, { type: 'refill' }).game;
const stockCost = GOODS.reduce((sum, good) => sum + filled.stock[good.key] * goodBuyPrice(refill, good.key), 0);
close(refill.cash - filled.cash, stockCost, 'restock uses same discounted unit prices');
close(facilityPrice(all, 'coaches'), facilityPrice(hr, 'coaches'), 'HQ no second investment discount');
close(ticketRevenue(withOffice(base, 'ticket'), 500), ticketRevenue(base, 500) * 1.05);
assert.equal(positiveFanGain(withOffice(base, 'marketing'), -10), -10);
close(positiveFanGain(withOffice(base, 'marketing'), 10), 11);
assert.equal(positiveFanGain(withOffice(base, 'marketing'), 0), 0);
assert.deepEqual(capacities(all), capacities(base));
const manuallyRecruited = copy(all);
manuallyRecruited.facilities.coaches += 1;
manuallyRecruited.facilities.balls += 5;
manuallyRecruited.facilities.equipment += 5;
manuallyRecruited.facilities.lockers += 1; manuallyRecruited.facilities.pitch += 1; manuallyRecruited.facilities.clubhouse += 1;
const joined = act(manuallyRecruited, { type: 'recruit' }).game;
assert.equal(joined.players.length, manuallyRecruited.players.length + 1);
close(manuallyRecruited.cash - joined.cash, base.config.recruitCost, 'no HQ on recruitment');

// Same match RNG/results and sales counts with non-player-growth offices.
// At season start the first fixture has no season rollover in this match.
const fullStock = copy(base); for (const good of GOODS) fullStock.stock[good.key] = 10000;
const played = advance(fullStock, matchSeconds(fullStock));
const report = played.league.reports.at(-1)!;
assert.equal(report.tickets, ticketRevenue(fullStock, report.attendance));
for (const key of ['ticket', 'commercial', 'marketing', 'sponsorship', 'hr', 'finance', 'maintenance', 'logistics'] as const) {
  const changed = withOffice(fullStock, key);
  const result = advance(changed, matchSeconds(changed));
  const r = result.league.reports.at(-1)!;
  assert.deepEqual([r.gf, r.ga, r.attendance, r.sold], [report.gf, report.ga, report.attendance, report.sold], key);
  if (key === 'ticket') close(r.tickets, report.tickets * 1.05);
  if (key === 'commercial') { close(r.shop, report.shop * 1.1); close(r.food, report.food); }
  if (key === 'sponsorship') close(result.cash - played.cash, (economy(changed).sponsors - economy(fullStock).sponsors) * matchSeconds(changed) / 60);
}
const hqPlayed = advance(allOwned(fullStock), matchSeconds(fullStock)).league.reports.at(-1)!;
close(hqPlayed.cleaning, report.cleaning * 0.95, 'actual match cleaning');
const seasonClub = copy(fullStock);
seasonClub.league.opponents.forEach(o => o.strength = 0.001);
const oldSeason = advance(seasonClub, matchSeconds(seasonClub) * seasonClub.config.matchesPerSeason);
const sponsoredSeason = advance(withOffice(seasonClub, 'sponsorship'), matchSeconds(seasonClub) * seasonClub.config.matchesPerSeason);
const oldHistory = oldSeason.league.history.at(-1)!;
const newHistory = sponsoredSeason.league.history.at(-1)!;
assert.ok(oldHistory.position <= 3, 'qualifies for actual season sponsorship');
assert.equal(newHistory.position, oldHistory.position);
const prizeOnly = seasonClub.config.prizeBase * moneyMult(seasonClub) * (seasonClub.league.table.length - oldHistory.position + 1) / seasonClub.league.table.length;
assert.equal(newHistory.prize - oldHistory.prize, Math.round(prizeOnly + seasonSponsorship(withOffice(seasonClub, 'sponsorship'))) - Math.round(prizeOnly + seasonSponsorship(seasonClub)));

// Uniform offline cap with all offices, with and without recruitment and debt.
for (const label of ['fresh', 'middle', 'late', 'loss']) {
  const g = allOwned(fixture(label));
  g.shopReceiptIds = ['permanent-credit-marker'];
  g.testAdClaimedAt = 1_700_000_000_000;
  for (const seconds of [900, 3600, 7200, 28800, 86400]) {
    const result = reconcile(g, g.lastSeen + seconds * 1000);
    assert.equal(result.seconds, Math.min(seconds, 7200));
    assert.deepEqual(result.game.league, g.league, 'offline no match/aging/season');
    assert.deepEqual(result.game.shopReceiptIds, g.shopReceiptIds);
    assert.equal(result.game.testAdClaimedAt, g.testAdClaimedAt);
    assert.deepEqual(result.game.offices, g.offices);
    const again = reconcile(restore(result.game), result.game.lastSeen);
    close(again.game.cash, result.game.cash, 'no offline replay after restart');
    close(result.amount, result.income - result.expenses - result.recruitmentCost);
  }
}
console.log('Office checks passed: golden 1.0.1 economy, 11 permanent purchases, migration, real financial effects, combined HQ, stock, match RNG and 20 offline cases.');

// Reproducible economic comparison. All-owned columns are counterfactual for
// fresh clubs (department gates prevent them from actually purchasing all).
for (const row of baselines) {
  const g = parseSave(row.save), upgraded = allOwned(g), e0 = economy(g), e1 = economy(upgraded);
  console.log(JSON.stringify({ label: row.label, season: g.league.season, division: g.league.division, cash: g.cash,
    base: e0, allOffices: e1, staticDelta: e1.net - e0.net }));
}
console.log('Individual payback on middle fixture; excludes hiring savings, fan growth, future purchases and future league/division changes.');
for (const office of OFFICES) {
  const g = fixture(), upgraded = withOffice(g, office.key);
  const passive = economy(upgraded).net - economy(g).net;
  console.log(office.key, { price: officePrice(g, office.key), deltaPerMinute: passive, passivePaybackMinutes: passive > 0 ? officePrice(g, office.key) / passive : null, preview: officePreview(g, office.key) });
}
