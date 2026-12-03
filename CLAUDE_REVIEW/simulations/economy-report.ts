// Turns economy-out/prog-*.json into the markdown tables used in 03-game-economy.md. From repo root:
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/simulations/economy-report.ts --bundle --platform=node --outfile=CLAUDE_REVIEW/simulations/economy-out/report.cjs --log-level=warning
//   node CLAUDE_REVIEW/simulations/economy-out/report.cjs > CLAUDE_REVIEW/simulations/economy-out/tables.md
import { readdirSync, readFileSync } from 'node:fs';
const dir = 'CLAUDE_REVIEW/simulations/economy-out';
const fmt = (n: number) => {
  const a = Math.abs(n);
  if (a >= 1e12) return (n / 1e12).toFixed(2) + ' bio';
  if (a >= 1e9) return (n / 1e9).toFixed(2) + ' mia';
  if (a >= 1e6) return (n / 1e6).toFixed(2) + ' mio';
  if (a >= 1e4) return (n / 1e3).toFixed(1) + 'k';
  if (a >= 100) return n.toFixed(0);
  return n.toFixed(1);
};
const want = [5, 10, 25, 50, 100, 500, 1000];
const files = readdirSync(dir).filter(f => f.startsWith('prog-') && f.endsWith('.json')).sort();
for (const file of files) {
  const d = JSON.parse(readFileSync(`${dir}/${file}`, 'utf8'));
  console.log(`\n### ${d.policy} · ${d.profile} · seed ${d.seed}${d.patch ? ' · patch ' + d.patch : ''} (${(d.ms / 1000).toFixed(0)} s)`);
  console.log(`Første gang: senior ${d.firsts.senior?.toFixed(1) ?? '–'} t · liga ${d.firsts.league?.toFixed(1) ?? '–'} t · div 15 ${d.firsts.div15?.toFixed(1) ?? '–'} t · div 10 ${d.firsts.div10?.toFixed(1) ?? '–'} t · div 5 ${d.firsts.div5?.toFixed(1) ?? '–'} t · div 1 ${d.firsts.div1?.toFixed(1) ?? '–'} t${d.packs ? ` · køb: ${d.packs} pakker = ${fmt(d.packCash)}` : ''}`);
  console.log('| Timer | Sæson | Div (bedst) | Kontant | Passiv netto/min | Indtjent sidste time | Brugt sidste time | Spillere C/Y/T/A/S | Senior gns. niveau | Styrke | Fans / loft | Kapacitet / tilskuere | Tribuner/VIP/service | Trænere | Kontorer |');
  console.log('|---:|---:|---|---:|---:|---:|---:|---|---:|---:|---|---|---|---:|---:|');
  for (const r of d.rows.filter((r: any) => want.includes(r.hour))) {
    const f = r.flowsLastHour;
    const earned = f.passiveIncome - f.passiveExpense - f.recruitAuto + f.matchNet + f.prize + f.claims + f.sponsor;
    console.log(`| ${r.hour} | ${r.season} | ${r.division} (${r.best}) | ${fmt(r.cash)} | ${fmt(r.passiveNetPerMin)} | ${fmt(earned)} | ${fmt(f.purchases)} | ${r.dept.join('/')} | ${r.avgSeniorLevel.toFixed(0)} | ${r.strength.toFixed(1)} | ${fmt(r.fans)} / ${fmt(r.fanCeiling)} | ${fmt(r.capacity)} / ${fmt(r.attendance)} | ${r.standLevels}/${r.vip}/${r.services} | ${r.coaches} | ${r.offices} |`);
  }
  const last = d.rows[d.rows.length - 1];
  if (last) {
    const sp = last.flowsTotal.spend; const tot = Object.values(sp).reduce((a: number, b: any) => a + b, 0) as number;
    console.log(`\nForbrug i alt til time ${last.hour}: ` + Object.entries(sp).sort((a: any, b: any) => b[1] - a[1]).map(([k, v]: any) => `${k} ${(100 * v / tot).toFixed(1)} %`).join(', ') + ` (sum ${fmt(tot)})`);
    const t = last.flowsTotal;
    const inc = t.passiveIncome - t.passiveExpense + t.matchNet + t.prize + t.claims + t.sponsor;
    console.log(`Indtægt i alt: kampdage ${(100 * t.matchNet / inc).toFixed(1)} %, passiv netto ${(100 * (t.passiveIncome - t.passiveExpense) / inc).toFixed(1)} %, sæsonpræmier ${(100 * t.prize / inc).toFixed(1)} %, milepæle ${(100 * t.claims / inc).toFixed(2)} %, sponsor ${(100 * t.sponsor / inc).toFixed(3)} %; liga inaktiv efter start: ${t.inactiveLeagueMinutes.toFixed(0)} min`);
  }
  // Plateau detection on hourly rows
  const h = d.hourly as { hour: number; division: number; cash: number; net: number; strength: number; seniors: number }[];
  if (h.length > 200) {
    const div1 = h.filter(x => x.division === 1).length;
    const at = (x: number) => h.find(r => r.hour === x);
    console.log(`Timer i div 1: ${div1}/${h.length}; kontant ved 100/250/500/750/1000 t: ${[100, 250, 500, 750, 1000].map(x => at(x) ? fmt(at(x)!.cash) : '–').join(' / ')}; styrke: ${[100, 250, 500, 750, 1000].map(x => at(x) ? at(x)!.strength.toFixed(0) : '–').join(' / ')}; min. seniorer efter t100: ${Math.min(...h.filter(x => x.hour >= 100).map(x => x.seniors))}`);
  }
}
