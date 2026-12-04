// Monetization specialist (next-gen): "payment gives a head start, not success" measured on the real engine.
// Reuses CLAUDE_REVIEW/simulations/economy-lib.ts (real engine, real calculateCashShopReward). Never modifies game code.
// Run from repo root:  npx tsx CLAUDE_REVIEW/next-gen/simulations/monetization-paygap.ts [hours=60] [seeds=0,1,2]
// (or bundle with esbuild + node). Output: CLAUDE_REVIEW/next-gen/simulations/out/monetization-paygap.{json,txt}
//
// Assumption: 1 active hour ~ 1 play day for a regular player (casual profile in 03 = 4 x 15 min/day).
// Policies (all on top of managerPlus = an engaged FREE player who claims the in-game sponsor and buys offices):
//   free        : no purchases
//   adScaled    : + proposed rewarded ad scaled to 10 min of reference rate, once per active hour (=day) [proposal R1]
//   starter     : + one Club pack (30 min) at minute 30 (proxy for a one-time starter bundle)       [proposal S1]
//   empire      : + one Empire pack (340 min) at minute 0 (current biggest one-off)
//   dolphin     : + one Elite pack (150 min) every 10 active hours (~79 DKK per ~10 days)
//   whale       : + one Empire pack every active hour (economy review's whale; 179 DKK/day)
import { writeFileSync, mkdirSync } from 'node:fs';
import {
  createGame, matchSeconds, economy, clubStrength, cashShopReferenceRate, calculateCashShopReward, CASH_SHOP_PACKS,
  activeAdvance, policyStep, emptyFlows, addFlows, mulberry, type Game, type Flows, type PolicyCtx,
} from '../../simulations/economy-lib';

type Name = 'free' | 'adScaled' | 'starter' | 'empire' | 'dolphin' | 'whale';
const PRICE_DKK: Record<number, number> = { 0: 9, 1: 19, 2: 39, 3: 79, 4: 179 };

function credit(g: Game, cash: number): Game { return { ...g, cash: g.cash + cash }; }
function pack(g: Game, idx: number, st: { spentDkk: number; packCash: number; n: number }): Game {
  const r = calculateCashShopReward(CASH_SHOP_PACKS[idx].identifier, cashShopReferenceRate(g))!;
  st.spentDkk += PRICE_DKK[idx]; st.packCash += r.cashAmount; st.n++;
  return { ...credit(g, r.cashAmount), shopReceiptIds: [...g.shopReceiptIds, `pg-${st.n}`] };
}

function runOne(name: Name, seed: number, hours: number) {
  let g = createGame(seed);
  const step = matchSeconds(g);
  const stepsPerHour = 3600 / step;
  const ctx: PolicyCtx = { hour: 0, minute: 0, rng: mulberry(seed * 7919 + 13), lastPackHour: -1, packs: 0, packCash: 0 };
  const st = { spentDkk: 0, packCash: 0, n: 0, adCash: 0 };
  const total = emptyFlows();
  const firsts: Record<string, number> = {};
  const atHour: Record<number, { div: number; best: number; cash: number; strength: number; refRate: number; earnedLastHour: number }> = {};
  let lastHourDone = -1;
  for (let s = 1; s <= Math.round(hours * stepsPerHour); s++) {
    const hour = (s - 1) / stepsPerHour;
    ctx.hour = hour; ctx.minute = (s - 1) * step / 60;
    const h = Math.floor(hour);
    if (name === 'empire' && st.n === 0) g = pack(g, 4, st);
    if (name === 'starter' && st.n === 0 && ctx.minute >= 30) g = pack(g, 1, st);
    if (name === 'dolphin' && h % 10 === 0 && h !== lastHourDone) { g = pack(g, 3, st); lastHourDone = h; }
    if (name === 'whale' && h !== lastHourDone) { g = pack(g, 4, st); lastHourDone = h; }
    if (name === 'adScaled' && h !== lastHourDone) {
      const amt = Math.round(Math.max(4.45, cashShopReferenceRate(g)) * 10);
      st.adCash += amt; g = credit(g, amt); lastHourDone = h;
    }
    const f: Flows = emptyFlows();
    g = policyStep('managerPlus', g, f, ctx);
    g = activeAdvance(g, step, f);
    addFlows(total, f);
    const hh = s / stepsPerHour;
    if (!firsts.league && g.league.reports.length) firsts.league = hh;
    for (const d of [15, 10, 5, 3, 1]) if (!firsts[`div${d}`] && g.league.best <= d) firsts[`div${d}`] = hh;
    if (Number.isInteger(hh) && [5, 10, 20, 30, 40, 50, 60, 80, 100].includes(hh)) {
      atHour[hh] = { div: g.league.division, best: g.league.best, cash: Math.round(g.cash), strength: Math.round(clubStrength(g)), refRate: +cashShopReferenceRate(g).toFixed(2), earnedLastHour: 0 };
    }
  }
  const earned = total.passiveIncome + total.matchNet + total.prize + total.claims + total.sponsor;
  return { name, seed, firsts, atHour, spentDkk: st.spentDkk, packs: st.n, packCash: st.packCash, adCash: st.adCash, earned, paidShare: (st.packCash + st.adCash) / Math.max(1, earned), passiveNetEnd: economy(g).net, stepsPerHour };
}

const hours = Number(process.argv[2] ?? 60);
const seeds = (process.argv[3] ?? '0,1,2').split(',').map(Number);
const names: Name[] = ['free', 'adScaled', 'starter', 'empire', 'dolphin', 'whale'];
const results = [] as ReturnType<typeof runOne>[];
for (const n of names) for (const s of seeds) results.push(runOne(n, s, hours));

const f1 = (x?: number) => (x === undefined ? '–' : x.toFixed(1));
const med = (xs: (number | undefined)[]) => { const v = xs.map(x => x ?? Infinity).sort((a, b) => a - b); const m = v[Math.floor(v.length / 2)]; return m === Infinity ? undefined : m; };
const lines: string[] = [];
lines.push(`monetization-paygap  hours=${hours} seeds=${seeds.join(',')}  matches/hour=${results[0].stepsPerHour}`);
lines.push('policy    | seed | DKK spent | packs | league h | div15 h | div10 h | div5 h | div3 h | div1 h | div@20h | div@40h | div@' + hours + 'h | paid cash / earned');
for (const r of results) {
  lines.push(`${r.name.padEnd(9)} | ${r.seed}    | ${String(r.spentDkk).padStart(9)} | ${String(r.packs).padStart(5)} | ${f1(r.firsts.league).padStart(8)} | ${f1(r.firsts.div15).padStart(7)} | ${f1(r.firsts.div10).padStart(7)} | ${f1(r.firsts.div5).padStart(6)} | ${f1(r.firsts.div3).padStart(6)} | ${f1(r.firsts.div1).padStart(6)} | ${String(r.atHour[20]?.div ?? '–').padStart(7)} | ${String(r.atHour[40]?.div ?? '–').padStart(7)} | ${String(r.atHour[hours]?.div ?? '–').padStart(7)} | ${(r.paidShare * 100).toFixed(3)} % (${Math.round(r.packCash + r.adCash)} cash)`);
}
lines.push('');
lines.push('MEDIAN per policy (hours to first reach; – = not reached within horizon)');
for (const n of names) {
  const rs = results.filter(r => r.name === n);
  lines.push(`${n.padEnd(9)} league ${f1(med(rs.map(r => r.firsts.league)))} | div10 ${f1(med(rs.map(r => r.firsts.div10)))} | div5 ${f1(med(rs.map(r => r.firsts.div5)))} | div3 ${f1(med(rs.map(r => r.firsts.div3)))} | div1 ${f1(med(rs.map(r => r.firsts.div1)))} | DKK ${rs[0].spentDkk} | paid share ${(rs.reduce((a, r) => a + r.paidShare, 0) / rs.length * 100).toFixed(3)} %`);
}
const out = 'CLAUDE_REVIEW/next-gen/simulations/out';
mkdirSync(out, { recursive: true });
writeFileSync(`${out}/monetization-paygap.json`, JSON.stringify(results, null, 1));
writeFileSync(`${out}/monetization-paygap.txt`, lines.join('\n') + '\n');
console.log(lines.join('\n'));
