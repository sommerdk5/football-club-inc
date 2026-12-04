// Plan alder: probe of the unchanged RC 1.2.0 engine (baseline numbers the age model must fit into).
// tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json CLAUDE_REVIEW/next-gen/simulations/plan-age-probe.ts [seed] [hours]
import { act, createGame, autopilot, activeAdvance, emptyFlows, matchSeconds, OFFICES, ownsOffice, capacities, type Game } from '../../simulations/economy-lib';
import { officeReason, officePrice } from '../../../artifacts/club-empire/game/offices';
import { sponsorReady, clubStrength } from '../../../artifacts/club-empire/game/engine';
const seed = Number(process.argv[2] ?? 1), hours = Number(process.argv[3] ?? 100);
let g: Game = createGame(seed);
const f = emptyFlows(); const step = matchSeconds(g);
let retired = 0, promotedS = 0;
const t0 = Date.now();
for (let s = 1; s <= hours * 12; s++) {
  if (sponsorReady(g)) { const r = act(g, { type: 'sponsor' }); g = r.game; }
  for (const o of OFFICES) if (!ownsOffice(g, o.key) && !officeReason(g, o.key) && g.cash >= officePrice(g, o.key) * 3) g = act(g, { type: 'office', key: o.key }).game;
  const before = new Set(g.players.filter(p => p.department === 4).map(p => p.id));
  for (let i = 0; i < 40; i++) { const n = autopilot(g, 1); if (n === g) break; g = n; }
  promotedS += g.players.filter(p => p.department === 4 && !before.has(p.id)).length;
  const sen = new Set(g.players.filter(p => p.department === 4).map(p => p.id));
  g = activeAdvance(g, step, f);
  for (const id of sen) if (!g.players.some(p => p.id === id)) retired++;
  if (s % 12 === 0 && [1,2,3,4,5,8,10,15,20,25,30,40,50,75,100,150,200,250,300,400,500,750,1000].includes(s / 12)) {
    const byD = [0,1,2,3,4].map(d => g.players.filter(p => p.department === d).length);
    const capD = [0,1,2,3].map(d => g.players.filter(p => p.department === d && p.level >= g.config.promotion[d]).length);
    const sen = g.players.filter(p => p.department === 4);
    const ages = sen.map(p => p.age ?? 18).sort((a, b) => a - b);
    const lv = sen.map(p => p.level).sort((a, b) => b - a).slice(0, 11);
    const r = g.league.reports; const me = r.length ? r.reduce((n, x) => n + x.net, 0) / r.length : 0;
    console.log(`h${s/12} div${g.league.division} seasonS ${g.league.season} youthS ${g.ls?.cal.season} md ${g.ls?.cal.md} depts ${byD.join('/')} atCap ${capD.join('/')} capTot ${capacities(g).total} teams ${g.teams.join('/')} S ${clubStrength(g).toFixed(1)} XI ${lv[0]}..${lv[lv.length-1]} ages ${ages.join(',')} ME ${me.toFixed(0)} cash ${g.cash.toFixed(0)} retired ${retired} promS ${promotedS} train ${(f.spend.training??0).toFixed(0)} purch ${f.purchases.toFixed(0)} matchNet ${f.matchNet.toFixed(0)} passive ${f.passiveIncome.toFixed(0)}`);
  }
}
console.error('wall', (Date.now() - t0) / 1000);
