// Builds markdown tables from economy-out/strat-*.json. node /var/tmp/fci-econ/report.cjs > economy-out/tables.md
import { readFileSync, readdirSync } from 'node:fs';
import { STRATEGIES, fmt, hlabel } from './economy-league-lib';

const dir = 'CLAUDE_REVIEW/league-system/simulations/economy-out';
const files = readdirSync(dir).filter(f => f.startsWith('strat-') && f.endsWith('.json'));
const runs = files.map(f => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));
const find = (st: string, rule: string, variant: string, profile: string, seed = 0, youth = true) =>
  runs.find(r => r.strategy === st && r.rule === rule && r.variant === variant && r.profile === profile && r.seed === seed && r.youth === youth);
const order = ['youth', 'talent', 'elite', 'senior', 'commercial', 'balanced'];
const CP = [5, 15, 30, 60, 300, 600, 1500, 3000, 6000, 30000, 60000];
const out: string[] = [];
const p = (s = '') => out.push(s);

for (const variant of ['main', 'rebalance']) for (const profile of ['active', 'sporadic']) {
  p(`### ${variant === 'main' ? 'Nuværende main' : 'Med rebalancering (1,3/1,35) + gældssikkerhedsnet'} · ${profile === 'active' ? 'aktiv' : 'sporadisk (4×15 min/dag, 2 t offline-loft)'} · regel = forslag · seed 0`);
  p();
  for (const metric of ['div', 'income', 'cash', 'rep', 'trophies'] as const) {
    const title = { div: 'Senior-division (– = ingen seniorliga endnu)', income: 'Indtjening pr. aktiv time (brutto, sidste time)', cash: 'Kasse', rep: 'Club Reputation (0–1000)', trophies: 'Trofæer: senior-titler / ungdomstitler A-hold (B+-hold)' }[metric];
    p(`**${title}**`); p();
    p(`| Strategi | ${CP.map(hlabel).join(' | ')} |`);
    p(`|---|${CP.map(() => '---:').join('|')}|`);
    for (const st of order) {
      const r = find(st, 'proposal', variant, profile);
      if (!r) { p(`| ${STRATEGIES[st].label} | (mangler) |`); continue; }
      const cells = CP.map(m => {
        const c = r.checks.find((x: any) => x.minute === m);
        if (!c) return '';
        switch (metric) {
          case 'div': return c.seniorDivision ?? '–';
          case 'income': return fmt(c.incomePerHour);
          case 'cash': return fmt(c.cash);
          case 'rep': return c.reputation.toFixed(0);
          case 'trophies': return `${c.seniorTitles} / ${c.youthTitlesA} (${c.bTitles})`;
        }
      });
      p(`| ${STRATEGIES[st].label} | ${cells.join(' | ')} |`);
    }
    p();
  }
  // Divergence summary
  p('**Spredning mellem strategier (maks/min af indtjening pr. time)**'); p();
  p(`| | ${CP.map(hlabel).join(' | ')} |`); p(`|---|${CP.map(() => '---:').join('|')}|`);
  const sp = CP.map(m => { const v = order.map(st => find(st, 'proposal', variant, profile)?.checks.find((x: any) => x.minute === m)?.incomePerHour).filter((x: any) => x > 0); return v.length ? (Math.max(...v) / Math.min(...v)).toFixed(2) + '×' : ''; });
  p(`| maks/min | ${sp.join(' | ')} |`);
  const best = CP.map(m => { let b = '', bv = -Infinity; for (const st of order) { const v = find(st, 'proposal', variant, profile)?.checks.find((x: any) => x.minute === m)?.incomePerHour; if (v !== undefined && v > bv) { bv = v; b = st; } } return b; });
  p(`| højest | ${best.join(' | ')} |`);
  p();
  // Composition and safety at 1000 h
  p('**Ved slut (1.000 t): kilder og sikkerhed**'); p();
  p('| Strategi | Brutto i alt | Liga-kontanter | Ungdomsmilepæle | Omdømme-sponsorbonus | Andel liga+omdømme | Ekstra fans fra omdømme | Laveste kasse | Ungdoms-forfeits | A-hold div. B/U/T/A | Hold B/U/T/A |'); p('|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---|');
  for (const st of order) {
    const r = find(st, 'proposal', variant, profile); if (!r) continue;
    const c = r.checks.at(-1);
    const share = (c.leagueCash + c.milestoneCash + c.repSponsorCash) / Math.max(1, c.grossTotal);
    p(`| ${STRATEGIES[st].label} | ${fmt(c.grossTotal)} | ${fmt(c.leagueCash)} | ${fmt(c.milestoneCash)} | ${fmt(c.repSponsorCash)} | ${(share * 100).toFixed(3)} % | ${fmt(c.repFans)} | ${fmt(c.minCash)} | ${c.forfeits} | ${c.youthDivisionsA.map((x: any) => x ?? '–').join('/')} | ${c.teams.join('/')} |`);
  }
  p();
}

// Baseline comparison: today's game (no youth leagues, no reputation) vs proposal
p('### Ligasystemet vs. i dag (ingen ungdomsligaer/omdømme), seed 0'); p();
p('| Variant | Profil | Strategi | Senior div 10/50/100/1000 t (i dag → forslag) | Indtjening/t ved 100 t | Indtjening/t ved 1.000 t | Kasse 1.000 t | Laveste kasse |'); p('|---|---|---|---|---|---|---|---|');
for (const variant of ['main', 'rebalance']) for (const profile of ['active', 'sporadic']) for (const st of ['senior', 'balanced', 'commercial']) {
  const a = find(st, 'none', variant, profile, 0, false), b = find(st, 'proposal', variant, profile);
  if (!a || !b) continue;
  const at = (r: any, m: number) => r.checks.find((x: any) => x.minute === m);
  const divs = [600, 3000, 6000, 60000].map(m => `${at(a, m)?.seniorDivision ?? '–'}→${at(b, m)?.seniorDivision ?? '–'}`).join(', ');
  p(`| ${variant} | ${profile} | ${STRATEGIES[st].label} | ${divs} | ${fmt(at(a, 6000).incomePerHour)} → ${fmt(at(b, 6000).incomePerHour)} | ${fmt(at(a, 60000).incomePerHour)} → ${fmt(at(b, 60000).incomePerHour)} | ${fmt(at(a, 60000).cash)} → ${fmt(at(b, 60000).cash)} | ${fmt(at(a, 60000).minCash)} → ${fmt(at(b, 60000).minCash)} |`);
}
p();

// Reward-rule sensitivity
p('### Belønningsregel-følsomhed (main, aktiv, seed 0)'); p();
p('| Strategi | Regel | Omdømme 10/100/1000 t | Liga-kontanter 1000 t | Omdømme-sponsor 1000 t | Indtjening/t 1000 t | Senior div 50 t |'); p('|---|---|---|---:|---:|---:|---:|');
for (const st of ['balanced', 'youth']) for (const rule of ['none', 'proposal', 'proposalGrant', 'repUncapped']) {
  const r = find(st, rule, 'main', 'active'); if (!r) continue;
  const at = (m: number) => r.checks.find((x: any) => x.minute === m);
  p(`| ${STRATEGIES[st].label} | ${rule} | ${[600, 6000, 60000].map(m => at(m).reputation.toFixed(0)).join(' / ')} | ${fmt(at(60000).leagueCash)} | ${fmt(at(60000).repSponsorCash)} | ${fmt(at(60000).incomePerHour)} | ${at(3000).seniorDivision ?? '–'} |`);
}
p();

// Seeds
p('### Robusthed: 3 seeds, main, aktiv, 100 t'); p();
p('| Strategi | Senior div 10 t (s0/s1/s2) | Senior div 50 t | Senior div 100 t | Indtjening/t 100 t | Omdømme 100 t | Ungdomstitler A 100 t |'); p('|---|---|---|---|---|---|---|');
for (const st of order) {
  const rs = [0, 1, 2].map(s => find(st, 'proposal', 'main', 'active', s)).filter(Boolean);
  const at = (r: any, m: number) => r.checks.find((x: any) => x.minute === m);
  p(`| ${STRATEGIES[st].label} | ${rs.map(r => at(r, 600)?.seniorDivision ?? '–').join('/')} | ${rs.map(r => at(r, 3000)?.seniorDivision ?? '–').join('/')} | ${rs.map(r => at(r, 6000)?.seniorDivision ?? '–').join('/')} | ${rs.map(r => fmt(at(r, 6000).incomePerHour)).join(' / ')} | ${rs.map(r => at(r, 6000).reputation.toFixed(0)).join(' / ')} | ${rs.map(r => at(r, 6000).youthTitlesA).join(' / ')} |`);
}
p();
// First senior match / first youth events
p('### Første hændelser (seed 0, main, aktiv)'); p();
p('| Strategi | Første ungdomskamp (min) | Første ungdomssejr (min) | Første trofæ (min) | Første seniorkamp (min) |'); p('|---|---:|---:|---:|---:|');
for (const st of order) { const r = find(st, 'proposal', 'main', 'active'); if (r) p(`| ${STRATEGIES[st].label} | ${r.firsts.youthMatch ?? '–'} | ${r.firsts.youthWin ?? '–'} | ${r.firsts.trophy ?? '–'} | ${r.firsts.seniorMatch ?? '–'} |`); }
p();
// Ads
p('### Interstitial-tælling (main, aktiv, seed 0): annoncer i alt ved 1/10/100 t under tre tælleregler'); p();
p('| Strategi | Nuværende regel (seniorkampe) | Hvis hvert resultat tæller | Hvis hver kampdag tæller | Heraf før første seniorkamp (pr. resultat) |'); p('|---|---|---|---|---:|');
for (const st of order) { const r = find(st, 'proposal', 'main', 'active'); if (!r) continue; const at = (m: number) => r.checks.find((x: any) => x.minute === m);
  p(`| ${STRATEGIES[st].label} | ${[60, 600, 6000].map(m => at(m).adsSeniorRule).join(' / ')} | ${[60, 600, 6000].map(m => at(m).adsPerResultRule).join(' / ')} | ${[60, 600, 6000].map(m => at(m).adsPerMatchdayRule).join(' / ')} | ${at(6000).adsBeforeSeniorPerResult} |`); }
console.log(out.join('\n'));

// Window averages (robust against the Division 1 <-> 2 oscillation in single-hour samples)
{
  const W: [number, number][] = [[0, 600], [600, 3000], [3000, 6000], [6000, 30000], [30000, 60000]];
  const avg = (r: any, a: number, b: number) => { const ca = a === 0 ? { grossTotal: 25 } : r.checks.find((x: any) => x.minute === a); const cb = r.checks.find((x: any) => x.minute === b); return ca && cb ? (cb.grossTotal - ca.grossTotal) / ((b - a) / 60) : NaN; };
  const o2: string[] = [];
  o2.push('', '### Gennemsnitlig bruttoindtjening pr. aktiv time i vinduer (0–10, 10–50, 50–100, 100–500, 500–1.000 t), seed 0', '');
  o2.push('| Variant | Profil | Strategi | I dag (uden ungdomsligaer) | Med ligasystem (forslag) | Forskel 500–1.000 t |', '|---|---|---|---|---|---:|');
  for (const variant of ['main', 'rebalance']) for (const profile of ['active', 'sporadic']) for (const st of order) {
    const b = find(st, 'proposal', variant, profile); if (!b) continue;
    const a = find(st, 'none', variant, profile, 0, false);
    const row = (r: any) => r ? W.map(([x, y]) => fmt(avg(r, x, y))).join(' · ') : '–';
    const diff = a ? ((avg(b, 30000, 60000) / avg(a, 30000, 60000) - 1) * 100).toFixed(1) + ' %' : '–';
    o2.push(`| ${variant} | ${profile} | ${STRATEGIES[st].label} | ${row(a)} | ${row(b)} | ${diff} |`);
  }
  console.log(o2.join('\n'));
}
