// Stress tests: (1) sudden loss of the best 11 seniors in mid/late game (forced relegation run),
// comparing B (scaled upkeep + guards), Bfixed (upkeep fixed in dollars) and Bnaive (first draft, no guards);
// (2) offline settlement of identical states with/without the overlay (offline is engine-only).
// Usage (repo root): npx tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.json CLAUDE_REVIEW/next-gen/simulations/ng-stress.ts
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ngRun, DESIGNS } from './ng-econ-lib';
import { reconcile, economy, type Game } from '../../../artifacts/club-empire/game/engine';

const here = dirname(fileURLToPath(import.meta.url));
const lines: string[] = [];
const log = (s: string) => { console.log(s); lines.push(s); };
log('# Stress: tab af de 11 bedste seniorer (B-varianter, manager)');
log('| Design | Seed | Chok ved (t) | Div før | Laveste div efter | Min. kasse+fond | 5-min-trin med kasse<0 | Fraskrevne omkostninger | Timer til div før | Div efter 150 t |');
log('|---|---|---|---|---|---|---|---|---|---|');
for (const design of ['B', 'Bfixed', 'Bnaive']) for (const seed of [0, 1]) for (const at of [150]) {
  const pre = ngRun({ design, strategy: 'manager', seed, hours: at, profile: 'active', checkpoints: [] });
  const g: Game = JSON.parse(JSON.stringify(pre.game));
  const divBefore = g.league.division;
  const top = g.players.filter(p => p.department === 4).sort((a, b) => b.level - a.level).slice(0, 11).map(p => p.id);
  g.players = g.players.filter(p => !top.includes(p.id));
  let worst = divBefore, back = NaN;
  const post = ngRun({ design, strategy: 'manager', seed, hours: 150, profile: 'active', checkpoints: [], start: g, startOverlay: pre.overlay,
    onStep: (x, _st, h) => { worst = Math.max(worst, x.league.division); if (Number.isNaN(back) && worst > divBefore && x.league.division <= divBefore) back = h; return x; } });
  log(`| ${design} | ${seed} | ${at} | ${divBefore} | ${worst} | ${Math.round(post.minCash).toLocaleString('da-DK')} | ${post.negSteps} | ${Math.round(post.overlay.spend.waived ?? 0).toLocaleString('da-DK')} | ${Number.isNaN(back) ? (worst === divBefore ? '0' : '>150') : back.toFixed(1)} | ${post.game.league.division} |`);
}
log('');
log('# Offline: samme tilstand afregnet 2 t offline (reconcile) – overlay-tilstand påvirker kun via stande/spillere');
log('| Design | Seed | Time | Passiv netto/min | Offline 2 t (kr.) | Base-design samme time: netto/min | Base offline 2 t |');
log('|---|---|---|---|---|---|---|');
for (const seed of [0]) for (const h of [25, 100]) {
  const b = ngRun({ design: 'base', strategy: 'manager', seed, hours: h, profile: 'active', checkpoints: [] }).game;
  for (const design of ['A', 'B', 'C']) {
    const x = ngRun({ design, strategy: 'manager', seed, hours: h, profile: 'active', checkpoints: [] }).game;
    const off = (g: Game) => reconcile({ ...g, lastSeen: 1e12 }, 1e12 + 3 * 3600 * 1000).amount;
    log(`| ${design} | ${seed} | ${h} | ${economy(x).net.toFixed(0)} | ${Math.round(off(x))} | ${economy(b).net.toFixed(0)} | ${Math.round(off(b))} |`);
  }
}
mkdirSync(join(here, 'out'), { recursive: true });
writeFileSync(join(here, 'out', 'stress.md'), lines.join('\n') + '\n');
