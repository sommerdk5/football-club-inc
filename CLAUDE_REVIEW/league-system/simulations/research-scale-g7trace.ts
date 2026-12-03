// R3 / G7: what a NEW team actually shows in the matchday list until it is registered (friendlies), traced
// with the real economy engine + bots. Prints every line of teams created after minute 5, plus their events.
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/simulations/research-scale-g7trace.ts --bundle --platform=node --outfile=/var/tmp/fci-r3/g7.cjs
//   node /var/tmp/fci-r3/g7.cjs <strategy> <rule> <maxMinutes> [friendlyMatch]   > research-scale-out/g7-<strategy>-<rule>.txt
import { advance, createGame, leagueEligibility } from '../../../artifacts/club-empire/game/engine';
import { policy, STRATEGIES, type StrategyKey } from './engine-lib';
import { createLeague, playMatchday } from './research-scale-league';
import { snapshot, ruleConfig } from './research-scale-lib';

const [strategy = 'balanced', rule = 'par3dev', maxS = '300', fm = ''] = process.argv.slice(2);
// optional 4th arg: friendlyMatch (e.g. 1.0) – matched friendly opponents instead of the bottom-division ladder
const cfg = { ...ruleConfig(rule), friendlyMatch: fm ? Number(fm) : null };
let g = createGame(1_700_000_000_000);
const L = createLeague(0, cfg);
let sec = 0, next = 300, latched = false;
const created = new Map<string, number>();
const fr = { n: 0, r: 0, w: 0, big: 0, rs: [] as number[] };
const out: string[] = [`# G7-trace: ${strategy}, ${rule}, aktiv, seed 0, første ${maxS} aktive minutter`, ''];
while (sec < Number(maxS) * 60) {
  g = policy(g, STRATEGIES[strategy as StrategyKey], L as never); g = advance(g, 15); sec += 15;
  for (let d = 0; d < 4; d++) if (g.unlocked[d]) for (let i = 0; i < Math.max(1, g.teams[d]); i++) if (!created.has(`${d}:${i}`)) {
    created.set(`${d}:${i}`, sec / 60);
    if (sec > 300) out.push(`${(sec / 60).toFixed(1)} min: holdplads ${'CYTA'[d]}${'ABCDEFGHIJKLMNOP'[i]} oprettet af motoren`);
  }
  while (sec >= next) {
    if (leagueEligibility(g).eligible) latched = true;
    const snap = snapshot(g, L, latched);
    const lines = playMatchday(L, snap);
    const m = next / 60;
    for (const l of lines) if (l.kind === 'friendly') { fr.n++; fr.r += l.strength / l.oppStrength; fr.rs.push(l.strength / l.oppStrength); if (l.gf > l.ga) fr.w++; if (l.gf - l.ga >= 4) fr.big++; }
    const fresh = lines.filter(l => (created.get(l.teamId) ?? 0) > 5 && (L.teams[l.teamId].stats.played + L.teams[l.teamId].stats.friendlies) <= 3);
    for (const l of fresh) out.push(`${m} min (kampdag ${L.matchday}, sæson ${L.season} runde ${L.round || 10}): ${l.label} ${l.kind === 'friendly' ? 'FRIENDLY' : `${l.tier === 'dev' ? 'Development' : 'Div ' + l.division}`} ${l.gf}–${l.ga} ${l.opponent}${l.kind === 'forfeit' ? ' (W/O)' : ''}  [${snap.teams.find(t => `${t.dept}:${t.index}` === l.teamId)?.levels.length} spillere]`);
    for (const e of L.events.filter(e => e.matchday === L.matchday && e.teamId && (created.get(e.teamId) ?? 0) > 5 && ['registered', 'withdrawn', 'first-match'].includes(e.kind))) out.push(`${m} min: EVENT ${e.kind}: ${e.text}`);
    next += 300;
  }
}
fr.rs.sort((a, b) => a - b);
out.push('', `Venskabskampe i alt: ${fr.n}; styrkeforhold eget/modstander median ${fr.n ? fr.rs[Math.floor(fr.n / 2)].toFixed(2) : '-'} (gns ${(fr.r / Math.max(1, fr.n)).toFixed(2)}); sejre ${(100 * fr.w / Math.max(1, fr.n)).toFixed(0)} %; sejre med 4+ mål ${(100 * fr.big / Math.max(1, fr.n)).toFixed(0)} %.`);
console.log(out.join('\n'));
