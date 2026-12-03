import assert from 'node:assert/strict';
import historic from './fixtures/historic-saves.json';
import baselines from './office-baseline.json';
import { DEFAULT_CONFIG } from './config';
import { act, advance, BALANCE_REVISION, createGame, economy, matchSeconds, MAX_OFFLINE_SECONDS, parseSave, reconcile, type Game } from './engine';
import { OFFICE_KEYS } from './offices';
import { simulateSeasonsCarry } from './sim';

// Save compatibility with historic save shapes. fixtures/historic-saves.json holds
// synthetic saves written by the real engine of each commit from 1.0.0 to 1.0.1
// (regenerate with fixtures/generate-historic-saves.mjs).

type Raw = Record<string, any>;
const START = 1_700_000_000_000;
const nonFinite = (v: unknown, path = 'g', out: string[] = []): string[] => {
  if (typeof v === 'number' && !Number.isFinite(v)) out.push(path);
  else if (v === null) out.push(`${path}=null`);
  else if (Array.isArray(v)) v.forEach((x, i) => nonFinite(x, `${path}[${i}]`, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) nonFinite(x, `${path}.${k}`, out);
  return out;
};
const avg = (o: { strength: number }[]) => o.reduce((n, x) => n + x.strength, 0) / o.length;

/** Load, check nothing the player earned was lost, then play on and round-trip. */
function survives(label: string, raw: string): Game {
  let g: Game;
  try { g = parseSave(raw); } catch (error) { throw new Error(`${label}: ${(error as Error).message}`); }
  const old: Raw = JSON.parse(raw);
  assert.equal(g.cash, old.cash, `${label}: cash`);
  assert.deepEqual(g.players.map(p => [p.id, p.level, p.department]), old.players.map((p: Raw) => [p.id, p.level, p.department]), `${label}: players`);
  for (const k of Object.keys(g.facilities) as (keyof Game['facilities'])[]) {
    const was = k === 'social' && old.facilities.social === undefined ? old.facilities.scouts ?? 0 : old.facilities[k];
    assert.equal(g.facilities[k], was, `${label}: facilities.${k}`);
  }
  for (const k of Object.keys(g.stadium) as (keyof Game['stadium'])[]) assert.equal(g.stadium[k], old.stadium[k], `${label}: stadium.${k}`);
  for (const k of ['season', 'division', 'round', 'best'] as const) assert.equal(g.league[k], old.league[k], `${label}: league.${k}`);
  assert.deepEqual(g.league.table, old.league.table, `${label}: table`);
  assert.equal(g.league.history.length, old.league.history.length, `${label}: history`);
  assert.deepEqual(g.claimed, old.claimed, `${label}: claimed`);
  assert.equal(g.fans, old.fans, `${label}: fans`);
  if (typeof old.lastSeen === 'number') assert.equal(g.lastSeen, old.lastSeen, `${label}: lastSeen`);
  // Opponents may be lifted once (legacy saves); reloading never lifts again.
  assert.deepEqual(parseSave(JSON.stringify(g)).league.opponents, g.league.opponents, `${label}: lift is once`);
  const settled = reconcile(g, g.lastSeen + 3 * 3600_000);
  assert.equal(settled.seconds, MAX_OFFLINE_SECONDS, `${label}: offline cap`);
  const played = advance(settled.game, matchSeconds(settled.game) * 2 + 1);
  assert.deepEqual(nonFinite(played), [], `${label}: non-finite values`);
  const again = parseSave(JSON.stringify(played));
  assert.equal(JSON.stringify(parseSave(JSON.stringify(again))), JSON.stringify(again), `${label}: round trip is stable`);
  return g;
}

// A. Every historic save shape loads without losing progress.
assert.ok(historic.length >= 29);
for (const h of historic) survives(`${h.commit} ${h.label}`, h.save);
for (const b of baselines) survives(`office-baseline ${b.label}`, b.save);

// B. version 1 saves go through the full migration chain (scouts -> social,
// senior ages, stock, goods config, offices ...), not only the v1 rebuild.
{
  const first = (label: string) => JSON.parse(historic.find(h => h.commit === '292a67e' && h.label === label)!.save) as Raw;
  const seasons = first('20 seasons'), fresh = first('fresh');
  assert.ok(seasons.players.some((p: Raw) => p.department === 4), 'fixture: v1 squad has seniors');
  const { scouts: _scouts, ...noScouts } = fresh.facilities;
  const socialSet = { ...seasons, facilities: { ...seasons.facilities, social: seasons.facilities.scouts } };
  delete socialSet.facilities.scouts;
  const cases: [string, Raw][] = [
    ['v1 with seniors and facilities.scouts', { ...seasons, version: 1 }],
    ['v1 fresh with facilities.scouts', { ...fresh, version: 1 }],
    ['v1 without scouts/social', { ...fresh, version: 1, facilities: noScouts }],
    ['v1 seniors without age', { ...socialSet, version: 1 }],
  ];
  for (const [label, v1] of cases) {
    let g: Game;
    try { g = parseSave(JSON.stringify(v1)); } catch (error) { throw new Error(`${label}: ${(error as Error).message}`); }
    assert.equal(g.version, 2, label);
    assert.equal(g.cash, v1.cash, `${label}: cash kept`);
    assert.deepEqual(g.players.map(p => [p.id, p.level, p.department]), v1.players.map((p: Raw) => [p.id, p.level, p.department]), `${label}: players kept`);
    assert.equal(g.facilities.social, v1.facilities.social ?? v1.facilities.scouts ?? 0, `${label}: scouts carry over as SoMe`);
    assert.equal((g.facilities as Raw).scouts, undefined, label);
    assert.ok(g.players.filter(p => p.department === 4).every(p => p.age === DEFAULT_CONFIG.seniorStartAge || p.age === v1.players.find((o: Raw) => o.id === p.id).age), `${label}: senior ages`);
    assert.equal(g.league.division, g.config.divisions, `${label}: league rebuilt`);
    assert.equal(g.league.table.length, g.league.opponents.length + 1, label);
    assert.deepEqual(g.stock, { water: 0, soda: 0, beer: 0, hotdog: 0, burger: 0, scarf: 0, cap: 0, shirt: 0 }, `${label}: empty stock`);
    assert.deepEqual(g.offices, {}, label);
    assert.equal(JSON.stringify(parseSave(JSON.stringify(g))), JSON.stringify(g), `${label}: migrated save round-trips`);
    survives(`${label} (reloaded)`, JSON.stringify(g));
  }
}

// C. Corrupt or partial saves are rejected with the "not overwritten" message,
// never with a raw TypeError; numbers are still validated strictly.
const current = simulateSeasonsCarry(createGame(START), 3).game;
const good = JSON.stringify(current);
for (const [label, raw] of [
  ['empty string', ''], ['null', 'null'], ['array', '[]'], ['number', '42'], ['string', '"save"'], ['empty object', '{}'],
  ['truncated', good.slice(0, Math.floor(good.length / 2))], ['last char missing', good.slice(0, -1)],
  ['version 3', JSON.stringify({ ...current, version: 3 })],
  ['cash NaN -> null', JSON.stringify({ ...current, cash: NaN })],
  ['cash as string', JSON.stringify({ ...current, cash: '100' })],
  ['fractional fans', JSON.stringify({ ...current, fans: 20.5 })],
  ['matchTimer NaN', JSON.stringify({ ...current, league: { ...current.league, matchTimer: NaN } })],
  ['players missing', JSON.stringify({ ...current, players: undefined })],
  ['known office not boolean', JSON.stringify({ ...current, offices: { hr: 1 } })],
  ['clock debt negative', JSON.stringify({ ...current, clockDebtSeconds: -1 })],
  ['clock debt too large', JSON.stringify({ ...current, clockDebtSeconds: 1e12 })],
  ['liftedSeason invalid', JSON.stringify({ ...current, league: { ...current.league, liftedSeason: -1 } })],
] as [string, string][]) {
  assert.throws(() => parseSave(raw), (error: Error) => {
    assert.ok(!(error instanceof TypeError), `${label}: ${error.message}`);
    // JSON syntax errors come from JSON.parse; everything else names the safety guarantee.
    assert.ok(error instanceof SyntaxError || /has not been overwritten/.test(error.message), `${label}: ${error.message}`);
    return true;
  }, label);
}

// D. Forward compatibility: fields a newer build adds (same version 2) are
// tolerated where safe and kept, so that build can read them back.
{
  const rich = { ...structuredClone(current), cash: 1e9 } as Game;
  let g = rich;
  for (const key of OFFICE_KEYS) g = act(g, { type: 'office', key }).game;
  const future = JSON.parse(JSON.stringify(g)) as Raw;
  future.offices.stadiumOffice = true;
  future.offices.youthHostel = { level: 2 };
  future.futureField = { a: 1 };
  future.stadium.megastore = 3;
  future.stock.pies = 7;
  future.facilities.gym = 2;
  const loaded = parseSave(JSON.stringify(future));
  for (const key of OFFICE_KEYS) assert.equal(loaded.offices[key], true, key);
  const resaved = JSON.parse(JSON.stringify(advance(loaded, 60))) as Raw;
  assert.equal(resaved.offices.stadiumOffice, true, 'unknown office kept');
  assert.deepEqual(resaved.offices.youthHostel, { level: 2 });
  assert.deepEqual(resaved.futureField, { a: 1 });
  assert.equal(resaved.stadium.megastore, 3);
  assert.equal(resaved.stock.pies, 7);
  assert.equal(resaved.facilities.gym, 2);
  // Unknown keys have no effect in this build: results match the same club without them.
  const plain = parseSave(JSON.stringify(g));
  assert.deepEqual(economy(loaded), economy(plain), 'unknown keys do not change the economy');
  assert.equal(advance(loaded, 600).cash, advance(plain, 600).cash, 'unknown keys do not change results');
}

// E. Stored balance config (F6). A save keeps the config it was created with;
// settings added later are filled in from DEFAULT_CONFIG, and owner-approved balance
// revisions (section G) only move values that still equal the old default.
// offlineHours in old saves is ignored: the cap is always 2 h.
{
  const first = parseSave(historic.find(h => h.commit === '292a67e' && h.label === '5 seasons')!.save);
  assert.deepEqual(first.config.promotion, [10, 25, 50, 100], '1.0.0 saves keep their stored promotion thresholds');
  assert.notDeepEqual(first.config.promotion, DEFAULT_CONFIG.promotion);
  assert.deepEqual(first.config.officePrices, DEFAULT_CONFIG.officePrices, 'settings added later come from DEFAULT_CONFIG');
  const pre101 = parseSave(historic.find(h => h.commit === 'b775192' && h.label === 'fresh')!.save);
  assert.equal(pre101.config.offlineHours, 4);
  assert.equal(reconcile(pre101, pre101.lastSeen + 86400_000).seconds, MAX_OFFLINE_SECONDS, 'offlineHours is not used');
}

// F. Saves that an older 1.1.0 build already lifted are not altered further,
// and the marker is written on first load.
{
  const legacy = JSON.parse(good) as Raw;
  delete legacy.league.liftedSeason;
  const once = parseSave(JSON.stringify(legacy));
  assert.equal(once.league.liftedSeason, once.league.season);
  assert.ok(avg(once.league.opponents) >= avg(legacy.league.opponents));
}

// G. Balance revision 1 (1.2 rebalance): moneyGrowth 1.4 -> 1.3, costGrowth 1.45 -> 1.35
// for saves still on the old defaults; custom values stay; applied once per save.
{
  assert.equal(DEFAULT_CONFIG.moneyGrowth, 1.3); assert.equal(DEFAULT_CONFIG.costGrowth, 1.35);
  assert.equal(createGame(START).balanceRevision, BALANCE_REVISION, 'new clubs start on the current revision');
  for (const h of historic) {
    const old = JSON.parse(h.save) as Raw, g = parseSave(h.save);
    assert.equal(g.balanceRevision, BALANCE_REVISION, `${h.commit} ${h.label}: marker`);
    assert.equal(g.config.moneyGrowth, old.config.moneyGrowth === 1.4 ? 1.3 : old.config.moneyGrowth, `${h.commit} ${h.label}: moneyGrowth`);
    assert.equal(g.config.costGrowth, old.config.costGrowth === 1.45 ? 1.35 : old.config.costGrowth, `${h.commit} ${h.label}: costGrowth`);
    assert.equal(g.cash, old.cash, 'cash is never touched');
  }
  const pre = JSON.parse(good) as Raw;
  delete pre.balanceRevision; pre.config.moneyGrowth = 1.4; pre.config.costGrowth = 1.45;
  const migrated = parseSave(JSON.stringify(pre));
  assert.deepEqual([migrated.config.moneyGrowth, migrated.config.costGrowth], [1.3, 1.35]);
  assert.equal(JSON.stringify(parseSave(JSON.stringify(migrated))), JSON.stringify(migrated), 'migrated save round-trips');
  const custom = { ...structuredClone(pre), config: { ...pre.config, moneyGrowth: 1.5 } };
  const kept = parseSave(JSON.stringify(custom));
  assert.deepEqual([kept.config.moneyGrowth, kept.config.costGrowth], [1.5, 1.35], 'custom dev value kept, default one migrated');
  // A developer who sets 1.4 again after the migration keeps it on every later load.
  const chosen = { ...structuredClone(migrated), config: { ...migrated.config, moneyGrowth: 1.4, costGrowth: 1.45 } };
  const reloaded = parseSave(JSON.stringify(chosen));
  assert.deepEqual([reloaded.config.moneyGrowth, reloaded.config.costGrowth], [1.4, 1.45], 'migration runs once per save');
  assert.throws(() => parseSave(JSON.stringify({ ...migrated, balanceRevision: -1 })));
}

console.log(`Save compatibility checks passed: ${historic.length} historic + ${baselines.length} baseline saves, 4 v1 saves through the full migration chain, corrupt saves rejected without TypeError, newer-build keys tolerated and kept, stored config documented.`);
