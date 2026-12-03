// Exploit analysis: "many teams only to farm rewards". From repo root (after bundling to /var/tmp):
//   node /var/tmp/fci-econ/farm.cjs  -> economy-out/farm.json + farm.md
import { writeFileSync, mkdirSync } from 'node:fs';
import { runStrategy, STRATEGIES, RULES, fmt, type Variant } from './economy-league-lib';

const out = 'CLAUDE_REVIEW/league-system/simulations/economy-out';
mkdirSync(out, { recursive: true });
const rules = ['none', 'proposal', 'proposalGrant', 'repUncapped', 'naiveWin', 'naiveGate', 'naivePrize'];
const strategies = ['farm', 'senior', 'talent'];
const rows: any[] = [];
for (const variant of ['main', 'rebalance'] as Variant[]) for (const st of strategies) for (const rule of rules) {
  const hours = 100;
  const r = runStrategy({ strategy: STRATEGIES[st], rule: RULES[rule], variant, profile: 'active', seed: 0, minutes: hours * 60, checkpoints: [600, 3000, 6000], safetyNet: variant === 'rebalance' });
  const L = r.league;
  for (const c of r.checks) {
    rows.push({ variant, strategy: st, rule, hours: c.hours, cash: c.cash, incomePerHour: c.incomePerHour, leagueCash: c.leagueCash, milestoneCash: c.milestoneCash,
      reputation: c.reputation, repParts: c.repParts, teams: c.teams, children: c.dept[0], youthTitles: c.youthTitles, bTitles: c.bTitles, forfeits: c.forfeits,
      seniorDivision: c.seniorDivision, grossTotal: c.cash + c.spentTotal });
  }
  void L;
}
writeFileSync(`${out}/farm.json`, JSON.stringify(rows, null, 1));
const lines = ['| Variant | Strategi | Regel | t | Children-spillere | Children-hold | Ungdomstitler (heraf B+) | Forfeits | Liga-kontanter i alt | Andel af samlet indtjening | Omdømme | Senior-div |', '|---|---|---|---:|---:|---:|---|---:|---:|---:|---:|---|'];
for (const r of rows) lines.push(`| ${r.variant} | ${r.strategy} | ${r.rule} | ${r.hours} | ${r.children} | ${r.teams[0]} | ${r.youthTitles} (${r.bTitles}) | ${r.forfeits} | ${fmt(r.leagueCash)} | ${(100 * r.leagueCash / Math.max(1, r.grossTotal)).toFixed(2)} % | ${r.reputation.toFixed(0)} | ${r.seniorDivision ?? '–'} |`);
writeFileSync(`${out}/farm.md`, lines.join('\n') + '\n');
console.log(lines.join('\n'));
