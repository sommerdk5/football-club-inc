// Offline settlement correctness, caps and clock exploits; plus purchase value over time. From repo root:
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/simulations/economy-offline.ts --bundle --platform=node --outfile=CLAUDE_REVIEW/simulations/economy-out/offline.cjs --log-level=warning
//   node CLAUDE_REVIEW/simulations/economy-out/offline.cjs
import { writeFileSync } from 'node:fs';
import { run, reconcile, advance, economy, count, act, matchSeconds, cashShopReferenceRate, calculateCashShopReward, CASH_SHOP_PACKS, fmt, sponsorAmountOf, type Game } from './economy-offline-deps';

const out: string[] = [];
const log = (...a: unknown[]) => { const s = a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '); out.push(s); console.log(s); };
const clone = (g: Game): Game => JSON.parse(JSON.stringify(g));
const states: Record<number, Game> = {};
const r = run({ policy: 'manager', seed: 0, hours: 100, checkpoints: [], profile: 'active', hourlyRows: false, onHour: (h, g) => { if ([1, 3, 10, 20, 40, 100].includes(h)) states[h] = clone(g); } } as any);
void r;

log('## O1 Cap and correctness');
for (const h of [1, 10, 40]) {
  const g = clone(states[h]); g.lastSeen = 1_000_000;
  const net = economy(g).net;
  for (const hours of [0.5, 2, 3, 24, 24 * 30]) {
    const s = reconcile(g, g.lastSeen + hours * 3600_000);
    log(`hour ${h}: absent ${hours}h -> settled ${s.seconds / 3600}h, credited ${fmt(s.amount)} (net/min ${fmt(net)} x ${Math.min(hours, 2) * 60} = ${fmt(net * Math.min(hours, 2) * 60)}), recruited ${s.recruited}, discarded ${(s.discardedSeconds / 3600).toFixed(1)}h, matches played offline ${s.game.league.reports.length - g.league.reports.length}`);
  }
  // config.offlineHours is never read by reconcile:
  for (const oh of [0.5, 4]) {
    const t = clone(g); t.config.offlineHours = oh;
    log(`   config.offlineHours=${oh}: settled ${reconcile(t, t.lastSeen + 10 * 3600_000).seconds / 3600}h`);
  }
}

log('\n## O2 Device-clock forward exploit (server unreachable -> gameNow() falls back to Date.now())');
for (const h of [1, 10, 40, 100]) {
  let g = clone(states[h]); g.lastSeen = 1_000_000;
  const start = g.cash;
  let now = g.lastSeen;
  for (let i = 0; i < 12; i++) { now += 2 * 3600_000; g = reconcile(g, now).game; }
  const activeHour = advance(clone(states[h]), 3600);
  log(`hour ${h}: 12 forward jumps of 2h (seconds of real time) -> +${fmt(g.cash - start)} cash; one honest active hour earns +${fmt(activeHour.cash - states[h].cash)}; lastSeen now ${(now - 1_000_000) / 3600_000}h in the future`);
  const honest = reconcile(g, 1_000_000 + 6 * 3600_000);
  log(`   honest return 6h later (server time): settled ${honest.seconds}s, clockChanged=${honest.clockChanged} (borrowed time is repaid until real time passes lastSeen)`);
}

log('\n## O3 Offline share of income (casual 4x15 min/day profile: 1h active + 8h settled offline per day)');
for (const h of [1, 3, 10, 20, 40, 100]) {
  const g = clone(states[h]);
  const a = advance(clone(g), 3600);
  const activeHourGain = a.cash - g.cash;
  const offlineDay = economy(g).net * 8 * 60;
  log(`hour ${h} (div ${g.league.division}): active hour +${fmt(activeHourGain)}, 8h offline +${fmt(offlineDay)} -> offline share ${(100 * offlineDay / (offlineDay + activeHourGain)).toFixed(0)} %`);
}

log('\n## P1 Value of purchases relative to what the club earns (manager seed 0)');
for (const h of [1, 3, 10, 20, 40, 100]) {
  const g = clone(states[h]);
  const ref = cashShopReferenceRate(g);
  const a = advance(clone(g), 3600);
  const hourGain = a.cash - g.cash;
  const packs = CASH_SHOP_PACKS.map(p => calculateCashShopReward(p.identifier, ref)!.cashAmount);
  log(`hour ${h} div ${g.league.division}: refRate ${fmt(ref)}/min, real earnings ${fmt(hourGain / 60)}/min; packs ${packs.map(fmt).join('/')}; Empire = ${(packs[4] / (hourGain / 60)).toFixed(0)} min of real earnings; ad $20 = ${(20 / (hourGain / 60) * 60).toFixed(1)} s; sponsor bonus ~${fmt(sponsorAmountOf(g))} = ${(sponsorAmountOf(g) / (hourGain / 60)).toFixed(1)} min`);
}

writeFileSync('CLAUDE_REVIEW/simulations/economy-out/offline.txt', out.join('\n') + '\n');
