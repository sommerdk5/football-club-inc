// First 30 minutes / first 6 hours: does youth-match income change pacing? And ad exposure before Senior.
//   node /var/tmp/fci-econ/early.cjs -> economy-out/early.json + early.md
import { writeFileSync, mkdirSync } from 'node:fs';
import { runStrategy, STRATEGIES, RULES, fmt, type Variant } from './economy-league-lib';

const out = 'CLAUDE_REVIEW/league-system/simulations/economy-out';
mkdirSync(out, { recursive: true });
const cps = [5, 10, 15, 30, 60, 120, 180, 360];
const variants: { label: string; rule: string; youth: boolean }[] = [
  { label: 'I dag (ingen ungdomsligaer)', rule: 'none', youth: false },
  { label: 'Ligaer, ingen præmier/milepæle', rule: 'none', youth: true },
  { label: 'Forslag (milepæle, ingen kampindtægt)', rule: 'proposal', youth: true },
  { label: 'Forslag + udviklingstilskud', rule: 'proposalGrant', youth: true },
  { label: 'Naiv: $2 pr. ungdomssejr pr. hold', rule: 'naiveWin', youth: true },
  { label: 'Naiv: ungdoms-gate (10 % af fans × 0,3 × billetpris)', rule: 'naiveGate', youth: true },
];
const rows: any[] = [];
for (const variant of ['main', 'rebalance'] as Variant[]) for (const st of ['senior', 'balanced', 'youth']) for (const seed of [0, 1, 2]) for (const v of variants) {
  const r = runStrategy({ strategy: STRATEGIES[st], rule: RULES[v.rule], variant, profile: 'active', seed, minutes: 360, checkpoints: cps, safetyNet: variant === 'rebalance', youthLeagues: v.youth });
  rows.push({ variant, strategy: st, seed, label: v.label, rule: v.rule, youth: v.youth, firsts: r.firsts,
    checks: r.checks.map(c => ({ minute: c.minute, cash: c.cash, gross: c.cash + c.spentTotal, players: c.players, dept: c.dept, leagueCash: c.leagueCash, milestoneCash: c.milestoneCash, youthResults: c.youthResults, seniorMatches: c.seniorMatches, adsSeniorRule: c.adsSeniorRule, adsPerResultRule: c.adsPerResultRule, adsPerMatchdayRule: c.adsPerMatchdayRule, adsBeforeSeniorPerResult: c.adsBeforeSeniorPerResult, passiveNet: c.passiveNet, refRate: c.refRate })) });
}
writeFileSync(`${out}/early.json`, JSON.stringify(rows, null, 1));
// Table: mean over seeds
const md: string[] = ['| Variant | Strategi | Regel | Brutto-indtjening 5/15/30/60 min | Brutto 6 t | Liga+milepæle-kontanter 60 min | Første seniorkamp (min, gns. 3 seeds) | Ungdomsresultater før seniorliga | Interstitials før seniorliga: nuv. regel / pr. resultat / pr. kampdag |', '|---|---|---|---|---:|---:|---:|---:|---|'];
const key = (r: any) => `${r.variant}|${r.strategy}|${r.label}`;
const groups = new Map<string, any[]>();
for (const r of rows) { const k = key(r); groups.set(k, [...(groups.get(k) ?? []), r]); }
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
for (const [, rs] of groups) {
  const at = (m: number, f: (c: any) => number) => mean(rs.map(r => f(r.checks.find((c: any) => c.minute === m))));
  const gross = [5, 15, 30, 60].map(m => fmt(at(m, c => c.gross - 25))).join(' / ');
  const fs = rs.map(r => r.firsts.seniorMatch).filter((x: any) => x !== undefined);
  const firstSenior = fs.length ? mean(fs) : NaN;
  // ads before the first senior match: take checkpoint just before
  const before = (f: (c: any) => number) => mean(rs.map(r => { const lim = r.firsts.seniorMatch ?? 1e9; const cs = r.checks.filter((c: any) => c.minute < lim); return cs.length ? f(cs[cs.length - 1]) : 0; }));
  md.push(`| ${rs[0].variant} | ${rs[0].strategy} | ${rs[0].label} | ${gross} | ${fmt(at(360, c => c.gross - 25))} | ${fmt(at(60, c => c.leagueCash + c.milestoneCash))} | ${isNaN(firstSenior) ? '> 360' : firstSenior.toFixed(0)}${fs.length < rs.length ? ` (${fs.length}/${rs.length})` : ''} | ${before(c => c.youthResults).toFixed(0)} | ${before(c => c.adsSeniorRule).toFixed(0)} / ${mean(rs.map(r => r.checks.at(-1).adsBeforeSeniorPerResult)).toFixed(0)} / ${before(c => c.adsPerMatchdayRule).toFixed(0)} |`);
}
writeFileSync(`${out}/early.md`, md.join('\n') + '\n');
console.log(md.join('\n'));
