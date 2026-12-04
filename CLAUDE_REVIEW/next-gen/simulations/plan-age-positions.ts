// Plan alder – positions (GK/DEF/MID/FWD): ablation of the position-weighted strength and engine recovery replays.
//   tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json CLAUDE_REVIEW/next-gen/simulations/plan-age-positions.ts
// Writes out/plan-age-positions.txt.
// Part A: synthetic 25-man senior squads, auto-picked XI (1 GK, 4 DEF, 4 MID, 2 FWD) with out-of-position fallback,
//         win/draw/loss vs an equal opponent (engine expectedGoals + Poisson, 100k matches) and V2 title chance.
// Part B: full engine from a 100-hour save (A, Balanceret): remove every goalkeeper / leave only 2 defenders and measure
//         recovery with auto-balance recruitment, random recruitment and targeted fixes.
import { writeFileSync } from 'node:fs';
import { runAge, MODELS, pickXI, posStrength, POS, R, ME, type AgeState, type Model, type Pos } from './plan-age-lib';
import { RivalPool, RIVALS_V2, quickSeason, expectedGoals, mulberry } from './plan-div1-lib';
import { clubStrength, createGame, type Game } from '../../simulations/economy-lib';
import { divisionStrength } from '../../../artifacts/club-empire/game/engine';

const out: string[] = []; const log = (s = '') => { out.push(s); console.log(s); };
const base = createGame(1);
function squad(counts: number[], seed = 7): { g: Game; st: AgeState } {
  const r = mulberry(seed); const players: any[] = []; const meta = new Map();
  let id = 1;
  // Same level distribution in every scenario: 25 levels 150 -> 102, assigned to positions in a fixed shuffled order.
  const levels = Array.from({ length: 25 }, (_, i) => 150 - 2 * i);
  const pos: Pos[] = []; counts.forEach((n, p) => { for (let i = 0; i < n; i++) pos.push(p as Pos); });
  for (let i = pos.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pos[i], pos[j]] = [pos[j], pos[i]]; }
  for (let i = 0; i < 25; i++) { players.push({ id, name: `P${id}`, department: 4, team: 0, level: levels[i], age: 25 }); meta.set(id, { age: 25, pos: pos[i], stars: 3, joined: 0 }); id++; }
  return { g: { ...base, players } as Game, st: { meta } as unknown as AgeState };
}
function poisson(r: () => number, l: number) { const lim = Math.exp(-l); let k = 0, p = 1; do { k++; p *= r(); } while (p > lim && k < 12); return k - 1; }
function wdl(S: number, opp: number, n = 100000) {
  const r = mulberry(99); let w = 0, d = 0;
  for (let i = 0; i < n; i++) { const a = poisson(r, expectedGoals(S, opp)), b = poisson(r, expectedGoals(opp, S)); if (a > b) w++; else if (a === b) d++; }
  return { w: w / n, d: d / n };
}
function titleRate(S: number, seasons = 3000) {
  const pool = new RivalPool(RIVALS_V2, 4242); const r = mulberry(17); let t = 0;
  const g = createGame(1); const B1 = divisionStrength({ ...g, league: { ...g.league, growth: 1.6 } } as Game, 1);
  for (let i = 0; i < seasons; i++) { const res = quickSeason(S, pool.opponents(B1), r); if (res.pos === 1) t++; pool.step(res.pos === 1); }
  return t / seasons;
}
const SCEN: [string, number[]][] = [
  ['Balanceret 3/8/8/6', [3, 8, 8, 6]], ['Tilfældig (typisk) 2/9/7/7', [2, 9, 7, 7]], ['1 GK 1/8/9/7', [1, 8, 9, 7]], ['Ingen GK 0/9/9/7', [0, 9, 9, 7]],
  ['Kun 2 DEF ("for mange FWD") 3/2/9/11', [3, 2, 9, 11]], ['Ingen MID 3/11/0/11', [3, 11, 0, 11]], ['Ekstrem: 25 FWD', [0, 0, 0, 25]],
];
log('# Plan alder – positioner: ablation og genopretning (plan-age-positions.ts)');
log('\n## A1 Positionsvægtet styrke (anbefalet: udespiller uden for position x0,85, udespiller i mål / GK i marken x0,55, GK-vægt 1,5)');
log('Samme 25 niveauer (150 -> 102) i alle scenarier. Modstander = holdets RC-styrke (top 11 niveauer), dvs. en 50/50-kamp i dag. Titel = V2-felt i Div 1.');
log('scenarie | RC-styrke | positionsstyrke | forhold | huller i XI | sejr % | uafgjort % | titelchance V2 (styrke 125 x forhold)');
const M = MODELS.A;
for (const [name, c] of SCEN) {
  const { g, st } = squad(c);
  const Se = clubStrength(g), ps = posStrength(g, st, M);
  const r = wdl(ps.S, Se), tr = titleRate(125 * ps.S / Se);
  log(`${name} | ${Se.toFixed(1)} | ${ps.S.toFixed(1)} | ${(ps.S / Se).toFixed(3)} | ${ps.holes} | ${(r.w * 100).toFixed(1)} | ${(r.d * 100).toFixed(1)} | ${(tr * 100).toFixed(1)} %`);
}
log('\n## A2 Følsomhed (forhold positionsstyrke/RC-styrke og sejr % vs lige modstander)');
log('straf ude | straf mål | GK-vægt | balanceret | ingen GK | kun 2 DEF | 25 FWD');
for (const out_ of [0.75, 0.85, 0.95]) for (const gk of [0.4, 0.55, 0.7]) for (const w of [1, 1.5, 2]) {
  if (!((out_ === 0.85 && gk === 0.55) || (w === 1.5))) continue;
  const m: Model = { ...M, posPenalty: { out: out_, gk }, gkWeight: w };
  const cells = [[3, 8, 8, 6], [0, 9, 9, 7], [3, 2, 9, 11], [0, 0, 0, 25]].map(c => { const { g, st } = squad(c); const Se = clubStrength(g), S = posStrength(g, st, m).S; return `${(S / Se).toFixed(3)} / ${(wdl(S, Se, 40000).w * 100).toFixed(1)} %`; });
  log(`${out_} | ${gk} | ${w} | ${cells.join(' | ')}`);
}

// ---------------------------------------------------------------------------------------------------------------
log('\n## B Genopretning i motoren (fra 100-timers save, A Balanceret gratis seed 1; 20 aktive timer)');
const save = runAge({ model: 'A', strategy: 'BAL', profile: 'free', seed: 1, hours: 100 });
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const cloneSt = (st: AgeState): AgeState => ({ ...st, meta: new Map([...st.meta].map(([k, v]) => [k, { ...v }])), c: { ...st.c } });
type Fix = 'none' | 'scout' | 'buy';
function scenario(label: string, model: string, damage: (g: Game, st: AgeState) => void, fix: Fix) {
  const g = clone(save.g); const st = cloneSt(save.st); damage(g, st);
  const rows: string[] = []; let firstOk: number | null = null; let w = 0, n = 0;
  const S0 = posStrength(g, st, MODELS[model]).S / clubStrength(g);
  runAge({ model, strategy: 'BAL', profile: 'free', seed: 1, hours: 20, start: { g, st }, onYear: (gg, ss, h) => {
    const ps = posStrength(gg, ss, MODELS[model]); const ratio = ps.S / clubStrength(gg);
    const reps = gg.league.reports; const wins = reps.filter(x => x.gf > x.ga).length; w += wins; n += reps.length;
    if (firstOk === null && ps.holes === 0) firstOk = h;
    rows.push(`${h.toFixed(0)}t:${ps.holes}h/${ratio.toFixed(2)}`);
    // Targeted fixes (Tillæg: målrettet rekruttering): once per club year when the XI has holes.
    if (fix !== 'none' && ps.holes > 0) {
      const need = ([0, 1, 2, 3] as Pos[]).find(p => pickXI(gg, ss, MODELS[model]).some(x => x.out && x.slot === p))!;
      const id = gg.nextId; gg.nextId++; ss.knownNext = gg.nextId;
      if (fix === 'scout') { // 17-year-old into Academy at level 12, price 0.05 ME (min $50); must still be trained and promoted
        const price = Math.max(50, 0.05 * ME(gg)); if (gg.cash < price) return; gg.cash -= price;
        gg.players.push({ id, name: `Scout ${id}`, department: 3, team: 0, level: 12 } as any); ss.meta.set(id, { age: 17, pos: need, stars: 3, joined: ss.year });
      } else { // targeted purchase of a senior at 90 % of XI level (market price formula, 1.15 R(L) A T + 0.05 ME)
        const xi = gg.players.filter(p => p.department === 4).map(p => p.level).sort((a, b) => b - a).slice(0, 11);
        const L = Math.round(0.9 * xi.reduce((a, b) => a + b, 0) / xi.length); const price = 1.15 * R(gg, L) + 0.05 * ME(gg);
        if (gg.cash < price || gg.players.filter(p => p.department === 4).length >= 25) {
          // make room: sell the weakest non-XI senior first
          const xiIds = new Set(pickXI(gg, ss, MODELS[model]).map(x => x.id)); const weak = gg.players.filter(p => p.department === 4 && !xiIds.has(p.id)).sort((a, b) => a.level - b.level)[0];
          if (weak) { gg.players = gg.players.filter(p => p.id !== weak.id); ss.meta.delete(weak.id); }
        }
        if (gg.cash < price) return; gg.cash -= price;
        gg.players.push({ id, name: `Signing ${id}`, department: 4, team: 0, level: L, age: 24 } as any); ss.meta.set(id, { age: 24, pos: need, stars: 3, joined: ss.year, se: 24, snr: 0, bought: price, boughtYear: ss.year });
      }
    }
  } });
  log(`- ${label}: forhold ved skade ${S0.toFixed(2)}; første klubår uden huller: ${firstOk === null ? 'ikke inden 20 t' : 'efter ' + (firstOk as number).toFixed(0) + ' t'}; sejr % i perioden ${(w / Math.max(1, n) * 100).toFixed(1)} (normalt ${(base0.w * 100).toFixed(1)}); forløb ${rows.slice(0, 10).join(' ')}`);
}
const killGK = (g: Game, st: AgeState) => { const gk = new Set(g.players.filter(p => p.department >= 3 && st.meta.get(p.id)?.pos === 0).map(p => p.id)); g.players = g.players.filter(p => !gk.has(p.id)); for (const id of gk) st.meta.delete(id); };
const twoDef = (g: Game, st: AgeState) => { let keep = 2; for (const p of g.players.filter(p => p.department === 4 && st.meta.get(p.id)?.pos === 1).sort((a, b) => b.level - a.level)) { if (keep-- > 0) continue; st.meta.get(p.id)!.pos = 3; } for (const p of g.players.filter(p => p.department === 3 && st.meta.get(p.id)?.pos === 1)) st.meta.get(p.id)!.pos = 3; };
// Reference win rate: unchanged save, 20 h.
const base0 = (() => { let w = 0, n = 0; runAge({ model: 'A', strategy: 'BAL', profile: 'free', seed: 1, hours: 20, start: { g: clone(save.g), st: cloneSt(save.st) }, onYear: gg => { const reps = gg.league.reports; w += reps.filter(x => x.gf > x.ga).length; n += reps.length; } }); return { w: w / Math.max(1, n) }; })();
log('Format i forløb: <time>t:<huller i XI>h/<positionsstyrke/RC-styrke>.');
scenario('Ingen målmand (senior+akademi), auto-balance, kun reserve-løsning', 'A', killGK, 'none');
scenario('Ingen målmand, tilfældig rekruttering', 'A_random', killGK, 'none');
scenario('Ingen målmand, auto-balance + målrettet akademi-scouting (0,05 ME)', 'A', killGK, 'scout');
scenario('Ingen målmand, auto-balance + målrettet køb', 'A', killGK, 'buy');
scenario('Kun 2 forsvarere (resten FWD), auto-balance', 'A', twoDef, 'none');
scenario('Kun 2 forsvarere, auto-balance + målrettet køb', 'A', twoDef, 'buy');
writeFileSync('CLAUDE_REVIEW/next-gen/simulations/out/plan-age-positions.txt', out.join('\n') + '\n');
