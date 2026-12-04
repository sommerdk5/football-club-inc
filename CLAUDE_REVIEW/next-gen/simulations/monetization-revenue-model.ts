// Monetization specialist (next-gen): assumption-only revenue model with sensitivity (tornado).
// EVERY input below is an ASSUMPTION (no live data exists). Output is NOT a forecast.
// Run from repo root:  npx tsx CLAUDE_REVIEW/next-gen/simulations/monetization-revenue-model.ts
// Output: CLAUDE_REVIEW/next-gen/simulations/out/monetization-revenue-model.txt
import { writeFileSync, mkdirSync } from 'node:fs';

type P = Record<string, number>;
// [low, base, high]
const A: Record<string, [number, number, number, string]> = {
  dauMauRatio:       [0.18, 0.25, 0.32, 'DAU/MAU (stickiness)'],
  leagueShare:       [0.45, 0.60, 0.75, 'andel af DAU i ligafase (interstitials kun i liga)'],
  adRequestable:     [0.70, 0.85, 0.95, 'andel hvor annoncer kan vises (samtykke/UMP)'],
  interPerLeagueDau: [1.0, 2.0, 3.0, 'interstitials pr. liga-DAU pr. dag (nuv. regel: hver 2. kamp, 12 kampe/t)'],
  interEcpmUsd:      [4, 8, 14, 'interstitial eCPM USD (DK/EU, non-personalised mix)'],
  rewardedOptIn:     [0.08, 0.20, 0.35, 'rewarded views pr. DAU pr. dag (nu maks 1/dag)'],
  rewardedEcpmUsd:   [8, 15, 25, 'rewarded eCPM USD'],
  adFreeShareDau:    [0.01, 0.025, 0.05, 'andel af DAU der ejer Remove Ads (fjernes fra interstitial-lager)'],
  newInstallsPerDau: [0.03, 0.05, 0.08, 'nye installationer pr. dag pr. DAU'],
  adFreeConv:        [0.008, 0.015, 0.03, 'Remove Ads-konvertering pr. ny installation (livstid)'],
  adFreePriceDkk:    [39, 39, 49, 'Remove Ads pris DKK'],
  packPayerMau:      [0.006, 0.012, 0.022, 'månedlig andel af MAU der køber Club Cash'],
  packArppuDkk:      [35, 55, 90, 'Club Cash ARPPU DKK/md'],
  // Proposals (next-gen) – only counted in the "proposal" scenario
  starterConvNew:    [0.01, 0.02, 0.035, 'Starter-pakke konvertering pr. ny installation (engang)'],
  starterPriceDkk:   [19, 19, 19, 'Starter-pakke pris DKK'],
  cosmeticPayerMau:  [0.004, 0.010, 0.020, 'kosmetik-købere pr. MAU pr. md'],
  cosmeticArppuDkk:  [20, 30, 45, 'kosmetik ARPPU DKK/md'],
  passAttachMau:     [0.010, 0.025, 0.045, 'Sæsonkort (premium) købere pr. MAU pr. 30 dage'],
  passPriceDkk:      [29, 29, 39, 'Sæsonkort pris DKK'],
  passCannibal:      [0.05, 0.15, 0.30, 'andel af sæsonkort-omsætning der kannibaliserer Club Cash'],
  supporterSubMau:   [0.002, 0.006, 0.012, 'Supporterklub-abonnenter pr. MAU (kun scenarie C)'],
  supporterPriceDkk: [19, 19, 25, 'Supporterklub DKK/md'],
  usdDkk:            [6.2, 6.5, 6.9, 'DKK pr. USD'],
  appleNet:          [0.68, 0.68, 0.68, 'netto pr. brutto-DKK (moms 25 % + Apple 15 % SBP)'],
};
const pick = (i: 0 | 1 | 2): P => Object.fromEntries(Object.entries(A).map(([k, v]) => [k, v[i]]));

function model(p: P, scenario: 'current' | 'proposal' | 'proposalSub') {
  const DAU = 1000, MAU = DAU / p.dauMauRatio;
  const usd = p.usdDkk;
  // ads (USD -> DKK), per day
  const interImpr = DAU * p.leagueShare * p.adRequestable * (1 - p.adFreeShareDau) * p.interPerLeagueDau;
  const inter = interImpr / 1000 * p.interEcpmUsd * usd;
  // proposal: rewarded opt-in up because reward is scaled (10 min ref-rate) and offered as "double offline" – SAME cap (1/day) -> opt-in x1.5 assumption
  const optIn = scenario === 'current' ? p.rewardedOptIn : Math.min(1, p.rewardedOptIn * 1.5);
  const rew = DAU * p.adRequestable * (1 - p.adFreeShareDau) * optIn / 1000 * p.rewardedEcpmUsd * usd;
  // IAP per day (net)
  const newInst = DAU * p.newInstallsPerDau;
  const adFree = newInst * p.adFreeConv * p.adFreePriceDkk * p.appleNet;
  const packs = MAU * p.packPayerMau * p.packArppuDkk / 30 * p.appleNet;
  let starter = 0, cosm = 0, pass = 0, sub = 0;
  if (scenario !== 'current') {
    starter = newInst * p.starterConvNew * p.starterPriceDkk * p.appleNet;
    cosm = MAU * p.cosmeticPayerMau * p.cosmeticArppuDkk / 30 * p.appleNet;
    pass = MAU * p.passAttachMau * p.passPriceDkk / 30 * p.appleNet * (1 - p.passCannibal);
  }
  if (scenario === 'proposalSub') sub = MAU * p.supporterSubMau * p.supporterPriceDkk / 30 * p.appleNet;
  const parts = { inter, rew, adFree, packs, starter, cosm, pass, sub };
  const total = Object.values(parts).reduce((a, b) => a + b, 0);
  return { parts, total, arpdauDkk: total / DAU, monthDkk: total * 30 };
}

const L: string[] = [];
const r1 = (x: number) => x.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
L.push('ANTAGELSESMODEL – ikke en prognose. Pr. 1.000 DAU, netto DKK efter Apple/moms (annoncer: rapporteret eCPM).');
for (const sc of ['current', 'proposal', 'proposalSub'] as const) {
  L.push(`\nScenarie ${sc}`);
  L.push('case | interstitial | rewarded | RemoveAds | ClubCash | starter | kosmetik | sæsonkort | supporter | i alt/md | ARPDAU DKK');
  (['low', 'base', 'high'] as const).forEach((n, i) => {
    const m = model(pick(i as 0 | 1 | 2), sc);
    const q = m.parts;
    L.push(`${n.padEnd(4)} | ${r1(q.inter * 30).padStart(12)} | ${r1(q.rew * 30).padStart(8)} | ${r1(q.adFree * 30).padStart(9)} | ${r1(q.packs * 30).padStart(8)} | ${r1(q.starter * 30).padStart(7)} | ${r1(q.cosm * 30).padStart(8)} | ${r1(q.pass * 30).padStart(9)} | ${r1(q.sub * 30).padStart(9)} | ${r1(m.monthDkk).padStart(8)} | ${m.arpdauDkk.toFixed(3)}`);
  });
}
// Tornado on proposal scenario
const base = pick(1);
const b = model(base, 'proposal').monthDkk;
const rows: [string, number, number][] = [];
for (const k of Object.keys(A)) {
  const lo = model({ ...base, [k]: A[k][0] }, 'proposal').monthDkk;
  const hi = model({ ...base, [k]: A[k][2] }, 'proposal').monthDkk;
  if (Math.abs(hi - lo) > 1) rows.push([k, lo, hi]);
}
rows.sort((x, y) => Math.abs(y[2] - y[1]) - Math.abs(x[2] - x[1]));
L.push(`\nTornado (scenarie proposal, base = ${r1(b)} DKK/md pr. 1.000 DAU): parameter low -> high`);
for (const [k, lo, hi] of rows) L.push(`${k.padEnd(18)} ${r1(lo).padStart(7)} .. ${r1(hi).padStart(7)}  (${A[k][3]})`);
L.push('\nForudsætninger:');
for (const [k, v] of Object.entries(A)) L.push(`${k.padEnd(18)} low ${v[0]} / base ${v[1]} / high ${v[2]} – ${v[3]}`);
const out = 'CLAUDE_REVIEW/next-gen/simulations/out';
mkdirSync(out, { recursive: true });
writeFileSync(`${out}/monetization-revenue-model.txt`, L.join('\n') + '\n');
console.log(L.join('\n'));
