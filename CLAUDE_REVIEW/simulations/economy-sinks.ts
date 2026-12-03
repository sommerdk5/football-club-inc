// Marginal payback of every purchasable item at manager checkpoints (dead upgrades / dominant buys). From repo root:
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/simulations/economy-sinks.ts --bundle --platform=node --outfile=CLAUDE_REVIEW/simulations/economy-out/sinks.cjs --log-level=warning
//   node CLAUDE_REVIEW/simulations/economy-out/sinks.cjs
import { writeFileSync } from 'node:fs';
import { run, act, advance, fmt, OFFICES, type Game, type Action } from './economy-lib';
import { GOODS, goodBuyPrice } from '../../artifacts/club-empire/game/engine';
// Unsold inventory is valued at its purchase price so stock capital is not counted as a loss.
const worth = (g: Game) => g.cash + GOODS.reduce((n, x) => n + g.stock[x.key] * goodBuyPrice(g, x.key), 0);

const out: string[] = [];
const log = (s: string) => { out.push(s); console.log(s); };
const clone = (g: Game): Game => JSON.parse(JSON.stringify(g));
const states: Record<number, Game> = {};
run({ policy: 'manager', seed: 0, hours: 100, checkpoints: [], profile: 'active', onHour: (h, g) => { if ([5, 10, 25, 50, 100].includes(h)) states[h] = clone(g); } });

const items: [string, Action][] = [
  ['stand (north)', { type: 'stadium', key: 'north' }], ['VIP box', { type: 'stadium', key: 'vip' }], ['food stall', { type: 'stadium', key: 'food' }],
  ['fan shop', { type: 'stadium', key: 'shop' }], ['toilets', { type: 'stadium', key: 'toilets' }], ['parking', { type: 'stadium', key: 'parking' }],
  ['stewards', { type: 'stadium', key: 'staff' }], ['marketing', { type: 'stadium', key: 'marketing' }], ['SoMe center', { type: 'buy', key: 'social' }],
  ['coach', { type: 'buy', key: 'coaches' }], ['campaign', { type: 'campaign' }],
  ...OFFICES.filter(o => o.key !== 'recruitment').map(o => [`office: ${o.key}`, { type: 'office', key: o.key }] as [string, Action]),
];
// Gain measured over 10 active hours with the same stock top-up for both branches (refill every match step).
function play(g: Game, hours: number) {
  for (let s = 0; s < hours * 12; s++) { g = act(g, { type: 'refill' }).game; g = advance(g, 300); }
  return g;
}
for (const h of [5, 10, 25, 50, 100]) {
  const g = clone(states[h]); g.cash += 1e12; // remove the cash constraint, measure pure economics
  const baseEnd = play(clone(g), 10);
  const baseGain = worth(baseEnd) - worth(g);
  log(`\n### Time ${h} (div ${g.league.division}), base earnings ${fmt(baseGain / 10)}/h incl. stock refill`);
  log('| Item | Price | Extra cash per hour | Payback (active hours) |');
  log('|---|---:|---:|---:|');
  for (const [name, a] of items) {
    const r = act(g, a);
    if (r.game === g) { log(`| ${name} | – | – | not buyable: ${r.message} |`); continue; }
    const price = g.cash - r.game.cash;
    const end = play(r.game, 10);
    const extra = (worth(end) - worth(r.game) - baseGain) / 10;
    log(`| ${name} | ${fmt(price)} | ${fmt(extra)} | ${extra > 0 ? (price / extra).toFixed(2) : 'never (≤0)'} |`);
  }
}
writeFileSync('CLAUDE_REVIEW/simulations/economy-out/sinks.txt', out.join('\n') + '\n');
