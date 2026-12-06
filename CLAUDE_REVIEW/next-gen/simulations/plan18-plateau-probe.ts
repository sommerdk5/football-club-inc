// Plan 18 plateau probe: RC 1.2.0 engine (= 2.0.0 engine) + sim.ts manager autopilot; one JSON line per senior season.
//   tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json CLAUDE_REVIEW/next-gen/simulations/plan18-plateau-probe.ts <seed> <seasons> > out.jsonl
// Plan 18 used seeds 1-4, 220 seasons (about 20 s per seed).
import { createGame, advance, economy, clubStrength, divisionStrength, seasonStrength, matchdayForecast, fanCeiling, stadiumPrice, standLevels, moneyMult, upgradeCost, matchSeconds, STANDS, count, facilityPrice, type Game } from '../../../artifacts/club-empire/game/engine';
import { autopilot } from '../../../artifacts/club-empire/game/sim';
const seed = Number(process.argv[2] ?? 1), seasons = Number(process.argv[3] ?? 200);
let g: Game = createGame(1_700_000_000_000 + seed * 7919);
const step = matchSeconds(g);
let guard = 0;
let spent = 0;
while (g.league.season <= seasons && guard++ < 400000) {
  const before = g; 
  g = autopilot(g);
  spent += Math.max(0, before.cash - g.cash);
  const s0 = g.league.season;
  g = advance(g, step);
  if (g.league.season !== s0 && g.league.history.length) {
    const h = g.league.history.at(-1)!; const e = economy(g); const f = matchdayForecast(g);
    const sen = g.players.filter(p=>p.department===4).sort((a,b)=>b.level-a.level).slice(0,11);
    const xiTrain = sen.reduce((n,p)=>n+upgradeCost(g,p),0);
    const md = g.league.reports.reduce((n,r)=>n+r.net,0);
    const nextStand = Math.min(...STANDS.map(k=>stadiumPrice(g,k)));
    const row = ({ s: h.season, hrs: +(g.activeSeconds/3600).toFixed(1), div: h.division, pos: h.position, up: h.promoted?1:0, dn: h.relegated?1:0,
      S: +clubStrength(g).toFixed(1), divS: +divisionStrength(g).toFixed(1), oppBase: +seasonStrength(g).toFixed(1),
      xiAvg: Math.round(sen.reduce((n,p)=>n+p.level,0)/Math.max(1,sen.length)), xiTrain: Math.round(xiTrain),
      passive: Math.round(e.net), wages: Math.round(e.seniorWages), mdSeason: Math.round(md), cash: Math.round(g.cash), spentSeason: Math.round(spent),
      stands: standLevels(g), cap: f.capacity, demand: Math.round(f.demand), fans: g.fans, fanCeil: Math.round(fanCeiling(g)), nextStand, mm: +moneyMult(g).toFixed(1),
      seniors: count(g,4), players: g.players.length, social: g.facilities.social, socialPrice: facilityPrice(g,'social'), offices: Object.keys(g.offices??{}).length });
    console.log(JSON.stringify({seed, ...row, wall: Math.round(process.uptime())})); spent = 0;
  }
}

