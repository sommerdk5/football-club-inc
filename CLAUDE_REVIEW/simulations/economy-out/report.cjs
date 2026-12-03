"use strict";

// CLAUDE_REVIEW/simulations/economy-report.ts
var import_node_fs = require("node:fs");
var dir = "CLAUDE_REVIEW/simulations/economy-out";
var fmt = (n) => {
  const a = Math.abs(n);
  if (a >= 1e12) return (n / 1e12).toFixed(2) + " bio";
  if (a >= 1e9) return (n / 1e9).toFixed(2) + " mia";
  if (a >= 1e6) return (n / 1e6).toFixed(2) + " mio";
  if (a >= 1e4) return (n / 1e3).toFixed(1) + "k";
  if (a >= 100) return n.toFixed(0);
  return n.toFixed(1);
};
var want = [5, 10, 25, 50, 100, 500, 1e3];
var files = (0, import_node_fs.readdirSync)(dir).filter((f) => f.startsWith("prog-") && f.endsWith(".json")).sort();
for (const file of files) {
  const d = JSON.parse((0, import_node_fs.readFileSync)(`${dir}/${file}`, "utf8"));
  console.log(`
### ${d.policy} \xB7 ${d.profile} \xB7 seed ${d.seed}${d.patch ? " \xB7 patch " + d.patch : ""} (${(d.ms / 1e3).toFixed(0)} s)`);
  console.log(`F\xF8rste gang: senior ${d.firsts.senior?.toFixed(1) ?? "\u2013"} t \xB7 liga ${d.firsts.league?.toFixed(1) ?? "\u2013"} t \xB7 div 15 ${d.firsts.div15?.toFixed(1) ?? "\u2013"} t \xB7 div 10 ${d.firsts.div10?.toFixed(1) ?? "\u2013"} t \xB7 div 5 ${d.firsts.div5?.toFixed(1) ?? "\u2013"} t \xB7 div 1 ${d.firsts.div1?.toFixed(1) ?? "\u2013"} t${d.packs ? ` \xB7 k\xF8b: ${d.packs} pakker = ${fmt(d.packCash)}` : ""}`);
  console.log("| Timer | S\xE6son | Div (bedst) | Kontant | Passiv netto/min | Indtjent sidste time | Brugt sidste time | Spillere C/Y/T/A/S | Senior gns. niveau | Styrke | Fans / loft | Kapacitet / tilskuere | Tribuner/VIP/service | Tr\xE6nere | Kontorer |");
  console.log("|---:|---:|---|---:|---:|---:|---:|---|---:|---:|---|---|---|---:|---:|");
  for (const r of d.rows.filter((r2) => want.includes(r2.hour))) {
    const f = r.flowsLastHour;
    const earned = f.passiveIncome - f.passiveExpense - f.recruitAuto + f.matchNet + f.prize + f.claims + f.sponsor;
    console.log(`| ${r.hour} | ${r.season} | ${r.division} (${r.best}) | ${fmt(r.cash)} | ${fmt(r.passiveNetPerMin)} | ${fmt(earned)} | ${fmt(f.purchases)} | ${r.dept.join("/")} | ${r.avgSeniorLevel.toFixed(0)} | ${r.strength.toFixed(1)} | ${fmt(r.fans)} / ${fmt(r.fanCeiling)} | ${fmt(r.capacity)} / ${fmt(r.attendance)} | ${r.standLevels}/${r.vip}/${r.services} | ${r.coaches} | ${r.offices} |`);
  }
  const last = d.rows[d.rows.length - 1];
  if (last) {
    const sp = last.flowsTotal.spend;
    const tot = Object.values(sp).reduce((a, b) => a + b, 0);
    console.log(`
Forbrug i alt til time ${last.hour}: ` + Object.entries(sp).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(100 * v / tot).toFixed(1)} %`).join(", ") + ` (sum ${fmt(tot)})`);
    const t = last.flowsTotal;
    const inc = t.passiveIncome - t.passiveExpense + t.matchNet + t.prize + t.claims + t.sponsor;
    console.log(`Indt\xE6gt i alt: kampdage ${(100 * t.matchNet / inc).toFixed(1)} %, passiv netto ${(100 * (t.passiveIncome - t.passiveExpense) / inc).toFixed(1)} %, s\xE6sonpr\xE6mier ${(100 * t.prize / inc).toFixed(1)} %, milep\xE6le ${(100 * t.claims / inc).toFixed(2)} %, sponsor ${(100 * t.sponsor / inc).toFixed(3)} %; liga inaktiv efter start: ${t.inactiveLeagueMinutes.toFixed(0)} min`);
  }
  const h = d.hourly;
  if (h.length > 200) {
    const div1 = h.filter((x) => x.division === 1).length;
    const at = (x) => h.find((r) => r.hour === x);
    console.log(`Timer i div 1: ${div1}/${h.length}; kontant ved 100/250/500/750/1000 t: ${[100, 250, 500, 750, 1e3].map((x) => at(x) ? fmt(at(x).cash) : "\u2013").join(" / ")}; styrke: ${[100, 250, 500, 750, 1e3].map((x) => at(x) ? at(x).strength.toFixed(0) : "\u2013").join(" / ")}; min. seniorer efter t100: ${Math.min(...h.filter((x) => x.hour >= 100).map((x) => x.seniors))}`);
  }
}
