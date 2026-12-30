// 3.0 design round: station/manager model simulated on top of the real 2.0.2 engine (wage curve on).
// Not game code. Assumptions are parameters (P) so variants can be compared.
import { act, economy, advance, atCap, capacities, count, GOODS, goodSellPrice, moneyMult, STANDS, type Game, type Player } from '/home/user/fci-201/artifacts/club-empire/game/engine';
import { autopilot } from '/home/user/fci-201/artifacts/club-empire/game/sim';

export type Params = {
  label: string;
  commission: number;          // seller share of a staffed stall's sales
  sellerHire: number;          // one-off hire price x money level
  gateHire: number;
  coachHire: number;           // first coach in a department x money level
  coachGrowth: number;         // coach upgrade price growth per level
  coachPower: number;          // XP/min growth per coach level
  coachWage: number;           // per min x level^1.5 x money level
  managerWorks: boolean;       // manager counts as one worker (coach lvl 1 / seller) where they stand
  unstaffedStops: boolean;     // false = today's game (everything runs by itself)
  talent: boolean;
  sessions?: { activeMin: number; offlineMin: number }; // undefined = always active
  keepSeniors: number;         // sort: sell the weakest seniors beyond this squad size (0 = never)
  coachBudget: number;         // share of cash per minute that may go to coach upgrades
  wageCap: number;
  xpScale: number;             // XP needed per level = xpScale x today's dollar price of that level             // coach upgrades only while (coach+player wages) <= wageCap x income incl. matchdays
};

const TALENT_MULT = [0.6, 0.8, 1.0, 1.3, 1.7];
const talentOf = (p: Player) => { const h = (p.id * 2654435761) >>> 0; const r = (h % 1000) / 1000; return r < 0.2 ? 0 : r < 0.5 ? 1 : r < 0.8 ? 2 : r < 0.95 ? 3 : 4; };
const STALLS = GOODS.map(x => x.key);
const gateKeys = (g: Game) => ['main', ...STANDS.filter(k => g.stadium[k] > 0), ...(g.stadium.vip > 0 ? ['vip'] : [])];
const need = (g: Game, p: Player, sc = 1) => sc * needBase(g, p);
const needBase = (g: Game, p: Player) => { const entry = p.department === 0 ? 1 : g.config.promotion[p.department - 1]; return g.config.upgradeBase[p.department] * Math.pow(g.config.upgradeGrowth, Math.max(0, p.level - entry)); };

export function run(P: Params, minutes: number, report: number[]) {
  (globalThis as any).__noTrain = P.unstaffedStops;
  let g: Game = autopilot((require('/home/user/fci-201/artifacts/club-empire/game/engine') as any).createGame(7));
  const coach = [0, 0, 0, 0, 0];
  const staffed = new Set<string>();
  const xp = new Map<number, number>();
  let lastReport = 0, wagesPaid = 0, commissionPaid = 0, hires = 0, coachSpend = 0, lostSales = 0, sales = 0;
  const out: string[] = [];
  let t = 0, stuckMinutes = 0; let mdAvg = 0; let xiAt = 0;
  const power = (k: number) => (k <= 0 ? 0 : Math.pow(P.coachPower, k - 1));
  const coachPrice = (k: number) => P.coachHire * moneyMult(g) * Math.pow(P.coachGrowth, k);
  for (t = 1; t <= minutes; t++) {
    const active = !P.sessions || (t % (P.sessions.activeMin + P.sessions.offlineMin)) < P.sessions.activeMin;
    // Manager position this minute (active play only): the best unstaffed job.
    let mgr: string | null = null;
    if (P.managerWorks && active) {
      const nextMatchSoon = g.league.matchTimer >= g.config.matchMinutes * 60 - 60;
      const stallJobs = STALLS.filter(k => !staffed.has('stall:' + k) && g.stock[k] > 0).map(k => 'stall:' + k);
      const gateJobs = gateKeys(g).filter(k => !staffed.has('gate:' + k)).map(k => 'gate:' + k);
      const trainJobs = [4, 3, 2, 1, 0].filter(d => coach[d] === 0 && g.players.some(p => p.department === d && !atCap(g, p))).map(d => 'train:' + d);
      mgr = (nextMatchSoon ? [...gateJobs, ...stallJobs, ...trainJobs] : [...trainJobs, ...gateJobs, ...stallJobs])[0] ?? null;
    }
    const before = g; const cash0 = g.cash;
    g = advance(g, 60, !active);
    // Station effects on the matchday that just happened.
    const rep = g.league.reports.at(-1);
    if (rep && rep.id !== lastReport && before.league.reports.at(-1)?.id !== rep.id) {
      lastReport = rep.id;
      mdAvg = 0.8 * mdAvg + 0.2 * (rep.net / g.config.matchMinutes);
      if (P.unstaffedStops) {
        for (const k of STALLS) {
          const n = rep.sold[k] ?? 0; if (!n) continue;
          const rev = n * goodSellPrice(g, k); sales += rev;
          const on = staffed.has('stall:' + k) || mgr === 'stall:' + k;
          if (!on) { g.cash -= rev; g.stock[k] += n; lostSales += rev; }
          else if (staffed.has('stall:' + k)) { g.cash -= rev * P.commission; commissionPaid += rev * P.commission; }
        }
        const cap = g.config.baseCapacity + STANDS.reduce((n, k) => n + g.stadium[k] * g.config.standCapacity, 0);
        const share = (k: string) => k === 'main' ? g.config.baseCapacity / cap : k === 'vip' ? 0 : g.stadium[k as 'north'] * g.config.standCapacity / cap;
        for (const k of gateKeys(g)) {
          const rev = rep.tickets * share(k); sales += rev;
          const on = staffed.has('gate:' + k) || mgr === 'gate:' + k;
          if (!on) { g.cash -= rev; lostSales += rev; } else if (staffed.has('gate:' + k)) { g.cash -= rev * P.commission; commissionPaid += rev * P.commission; }
        }
      }
    }
    // Training: XP per minute from the department coach (or the manager standing there).
    if (P.unstaffedStops && count(g) <= capacities(g).total) {
      for (const p of g.players) {
        if (atCap(g, p)) continue;
        const k = Math.max(coach[p.department], mgr === 'train:' + p.department ? 1 : 0);
        if (!k) continue;
        let x = (xp.get(p.id) ?? 0) + power(k) * (P.talent ? TALENT_MULT[talentOf(p)] : 0.94);
        while (x >= need(g, p, P.xpScale) && !atCap(g, p)) { x -= need(g, p, P.xpScale); p.level++; }
        xp.set(p.id, x);
      }
      const w = coach.reduce((n, k) => n + (k ? P.coachWage * Math.pow(k, 1.5) * moneyMult(g) : 0), 0);
      g.cash -= w; wagesPaid += w;
    }
    if (g.cash < 0) stuckMinutes++;
    if (active) {
      g = autopilot(g);
      if (P.unstaffedStops) {
        // Hire: coaches for departments with trainable players, sellers/gates when cheap.
        for (const d of [0, 1, 2, 3, 4]) if (!coach[d] && g.players.some(p => p.department === d) && g.cash >= coachPrice(0)) { g.cash -= coachPrice(0); coachSpend += coachPrice(0); coach[d] = 1; hires++; }
        for (const k of gateKeys(g)) if (!staffed.has('gate:' + k) && g.cash >= P.gateHire * moneyMult(g) * 2) { g.cash -= P.gateHire * moneyMult(g); staffed.add('gate:' + k); hires++; }
        for (const k of STALLS) if (!staffed.has('stall:' + k) && g.stock[k] > 0 && g.cash >= P.sellerHire * moneyMult(g) * 2) { g.cash -= P.sellerHire * moneyMult(g); staffed.add('stall:' + k); hires++; }
        // Sorting: sell the weakest seniors beyond the squad size (their wage goes with them).
        if (P.keepSeniors) { const sen = g.players.filter(p => p.department === 4).sort((a, b) => b.level - a.level);
          for (const p of sen.slice(P.keepSeniors)) g = act(g, { type: 'sell', id: p.id }).game; }
        // Coach upgrades (replaces paying per player level): from a share of cash, while wages stay affordable.
        let budget = Math.max(0, g.cash) * P.coachBudget;
        const coachWages = () => coach.reduce((n, k) => n + (k ? P.coachWage * Math.pow(k, 1.5) * moneyMult(g) : 0), 0);
        for (let i = 0; i < 50; i++) {
          const e = economy(g); const inc = e.income + Math.max(0, mdAvg);
          if (coachWages() + e.seniorWages > P.wageCap * inc) break;
          const ds = [0, 1, 2, 3, 4].filter(d => coach[d] > 0 && g.players.some(p => p.department === d && !atCap(g, p)));
          if (!ds.length) break;
          const slow = (d: number) => { const ps = g.players.filter(p => p.department === d && !atCap(g, p)); return power(coach[d]) / (ps.reduce((n, p) => n + need(g, p), 0) / ps.length); };
          const d = ds.sort((a, b) => slow(a) - slow(b))[0];
          const price = coachPrice(coach[d]);
          if (budget < price) break;
          budget -= price; g.cash -= price; coachSpend += price; coach[d]++;
        }
      }
    }
    if (!xiAt && g.players.filter(p => p.department === 4).length >= 11) xiAt = t;
    if (report.includes(t)) {
      const sen = g.players.filter(p => p.department === 4).map(p => p.level).sort((a, b) => b - a).slice(0, 11);
      const xiAvg = sen.length ? Math.round(sen.reduce((a, b) => a + b, 0) / sen.length) : 0;
      out.push(`${String(Math.round(t / 60 * 10) / 10).padStart(5)} t | sæson ${String(g.league.season).padStart(2)} div ${String(g.league.division).padStart(2)} | kasse ${String(Math.round(g.cash)).padStart(9)} | senior-XI snit ${String(xiAvg).padStart(3)} (${sen.length}) | trænere ${coach.join('/')} | ansatte ${staffed.size} | tabt salg ${lostSales > 0 ? Math.round(100 * lostSales / Math.max(1, sales)) + '%' : '-'} | løn+prov. ${Math.round((wagesPaid + commissionPaid) / t)}/min | i minus ${stuckMinutes} min | seniorer ${g.players.filter(p => p.department === 4).length} | netto ${Math.round(economy(g).net + mdAvg)}/min`);
    }
  }
  out.push(`fuldt senior-hold efter ${Math.round(xiAt)} min; tabt salg i alt ${Math.round(100 * lostSales / Math.max(1, sales))}%`);
  return out;
}
