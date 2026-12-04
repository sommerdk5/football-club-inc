/**
 * Next-gen QA & sikkerhed (07-qa-security.md): tre målinger mod den ÆGTE RC-motor.
 * Ændrer ingen spilkode. Kør fra repo-roden:
 *   npx tsx CLAUDE_REVIEW/next-gen/simulations/qa-threat-sims.ts > CLAUDE_REVIEW/next-gen/simulations/out/qa-threat-sims.txt
 * (Kræver installerede node_modules. Denne worktree har ingen; outputtet er lavet ved at bundle med
 *  esbuild fra /home/user/fci-rc120 med --alias:@workspace/api-zod=./lib/api-zod/src/index.ts og NODE_PATH.)
 *
 *  A. Tidsmanipulation: hvor meget offline-tid kan en spiller "købe" ved at stille enhedsuret
 *     frem i flytilstand (serverur utilgængeligt -> enhedsur), givet MAX_OFFLINE_SECONDS og
 *     MAX_CLOCK_DEBT_SECONDS?
 *  B. Save-manipulation: hvilke håndredigerede gemmefiler accepterer parseSave?
 *  C. Fremadkompatibilitet: hvor i savet overlever UKENDTE felter (fra en fremtidig build)
 *     en load -> spil -> gem-cyklus i den nuværende build? (= hvor next-gen-data kan ligge sikkert)
 */
import { reconcile, parseSave, advance, act, MAX_OFFLINE_SECONDS, MAX_CLOCK_DEBT_SECONDS, type Game } from '../../../artifacts/club-empire/game/engine';
import { run } from '../../simulations/economy-lib';

const H = 3600;
const line = (s = '') => console.log(s);

// ---------------------------------------------------------------------------
// A. Tidsmanipulation
// ---------------------------------------------------------------------------
line('## A. Tidsmanipulation (enhedsur, offline-tilstand)');
line(`MAX_OFFLINE_SECONDS=${MAX_OFFLINE_SECONDS} s, MAX_CLOCK_DEBT_SECONDS=${MAX_CLOCK_DEBT_SECONDS} s`);
line('');
line('| scenarie | rigtig tid | krediteret offline-tid | gæld bagefter | netto ekstra efter 7 dages ærligt spil (4 sessioner/dag) |');
line('|---|---|---|---|---|');

function base(): Game { return run({ policy: 'manager', seed: 3, hours: 3, checkpoints: [], profile: 'active' }).game; }

type Step = { realMs: number; deviceMs: number }; // device = det ur, spillet ser
function scenario(name: string, cheatJumps: number, jumpH: number) {
  let g = base();
  const t0 = g.lastSeen;
  let real = t0, device = t0, credited = 0;
  // Snyd: k gange (hver ~10 s rigtig tid): stil uret +jumpH, åbn appen (reconcile), luk.
  for (let k = 0; k < cheatJumps; k++) {
    real += 10_000; device += jumpH * H * 1000 + 10_000;
    const r = reconcile(g, device); g = r.game; credited += r.seconds;
  }
  const realCheat = real - t0;
  // Stil uret tilbage til rigtig tid og åbn (clockChanged -> gæld).
  if (cheatJumps > 0) { const r = reconcile(g, real); g = r.game; credited += r.seconds; }
  const debtAfter = g.clockDebtSeconds;
  // Derefter 7 dage ærligt spil: 4 sessioner/dag, 6 t fravær mellem (kun offline-afregning måles).
  let honest = 0;
  for (let d = 0; d < 7 * 4; d++) { real += 6 * H * 1000; const r = reconcile(g, real); g = r.game; honest += r.seconds; }
  return { name, realCheat, credited, debtAfter, honest };
}
const ref = scenario('ærlig reference (intet snyd)', 0, 0);
for (const [k, jh] of [[0, 0], [12, 2], [48, 2], [360, 2], [12, 24]] as const) {
  const s = scenario(k === 0 ? 'ærlig reference' : `${k} spring à +${jh} t`, k, jh);
  const extra = s.credited + s.honest - ref.honest;
  line(`| ${s.name} | ${(s.realCheat / 60000).toFixed(0)} min | ${(s.credited / H).toFixed(1)} t | ${(s.debtAfter / H).toFixed(1)} t | ${(extra / H).toFixed(1)} t |`);
}
line('');

// ---------------------------------------------------------------------------
// B. Save-manipulation
// ---------------------------------------------------------------------------
line('## B. Håndredigerede saves (JSON i AsyncStorage / iCloud-backup)');
line('| redigering | parseSave |');
line('|---|---|');
const mid = base();
const raw = JSON.stringify(mid);
const tamper: [string, (o: any) => void][] = [
  ['cash = 1e15', o => { o.cash = 1e15; }],
  ['cash = 1e300', o => { o.cash = 1e300; }],
  ['cash = -1e12', o => { o.cash = -1e12; }],
  ['alle spillere level 1e6', o => { for (const p of o.players) p.level = 1e6; }],
  ['league.division = 1, best = 1', o => { o.league.division = 1; o.league.best = 1; }],
  ['claimed = [] (milepæle kan hentes igen)', o => { o.claimed = []; }],
  ['shopReceiptIds = [] (kvitteringshistorik slettet)', o => { o.shopReceiptIds = []; }],
  ['config.moneyGrowth = 1e6 (økonomi i savet)', o => { o.config.moneyGrowth = 1e6; }],
  ['config.offlineHours = 4', o => { o.config.offlineHours = 4; }],
  ['clockDebtSeconds = 0 (fjern gæld)', o => { o.clockDebtSeconds = 0; }],
  ['lastSeen = 0 (fremtidig gevinst?)', o => { o.lastSeen = 0; }],
  ['cash = "abc" (type)', o => { o.cash = 'abc'; }],
  ['version = 3', o => { o.version = 3; }],
];
for (const [name, f] of tamper) {
  const o = JSON.parse(raw); f(o);
  let res: string;
  try { const g = parseSave(JSON.stringify(o)); res = `ACCEPTERET (cash=${g.cash.toExponential(2)})`; }
  catch (e) { res = `afvist: ${(e as Error).message.split('.')[0]}`; }
  line(`| ${name} | ${res} |`);
}
// lastSeen=0 + reconcile: hvor meget betales?
{
  const o = JSON.parse(raw); o.lastSeen = 0; const g = parseSave(JSON.stringify(o));
  const r = reconcile(g, mid.lastSeen + 10 * 24 * H * 1000);
  line(`\nlastSeen=0, åbnet 10 dage senere -> reconcile krediterer ${r.seconds} s (= cap ${MAX_OFFLINE_SECONDS}); ingen integritetskontrol, men offline-loftet holder.`);
}
line('');

// ---------------------------------------------------------------------------
// C. Ukendte felter fra en fremtidig build
// ---------------------------------------------------------------------------
line('## C. Overlever ukendte felter load -> 3 t aktivt spil m. handlinger -> gem -> load?');
line('| placering af ukendt felt | overlever |');
line('|---|---|');
const marker = { nx: 1, note: 'future' };
// Mere modent save (12 t), så league.history og events er ikke-tomme ved injektion.
const rawC = JSON.stringify(run({ policy: 'manager', seed: 3, hours: 12, checkpoints: [], profile: 'active' }).game);
line(`(save til C: ${JSON.parse(rawC).league.history.length} sæsoner i league.history, ${JSON.parse(rawC).events.length} events)`);
const places: [string, (o: any) => void, (g: any) => boolean][] = [
  ['top-level `cup`', o => { o.cup = marker; }, g => JSON.stringify(g.cup) === JSON.stringify(marker)],
  ['`league.nx`', o => { o.league.nx = marker; }, g => !!g.league?.nx],
  ['`league.history[0].nx`', o => { if (o.league.history[0]) o.league.history[0].nx = 1; }, g => g.league.history.some((h: any) => h.nx === 1)],
  ['`players[i].nx` (fx transferværdi)', o => { for (const p of o.players) p.nx = 1; }, g => g.players.filter((p: any) => p.nx === 1).length > 0],
  ['`club.nx` (fx kosmetik)', o => { o.club.nx = marker; }, g => !!g.club?.nx],
  ['`config.nx`', o => { o.config.nx = 1; }, g => g.config?.nx === 1],
  ['`stadium.nx`', o => { o.stadium.nx = 1; }, g => g.stadium?.nx === 1],
  ['`facilities.nx`', o => { o.facilities.nx = 1; }, g => g.facilities?.nx === 1],
  ['`stock.nx`', o => { o.stock.nx = 1; }, g => g.stock?.nx === 1],
  ['`offices.nyKontor` (dokumenteret understøttet)', o => { o.offices.futureOffice = true; }, g => g.offices?.futureOffice === true],
  ['`ls.nx` (samme rev)', o => { o.ls.nx = marker; }, g => !!g.ls?.nx],
  ['`ls` med rev+1 (frosset)', o => { o.ls.rev = o.ls.rev + 1; o.ls.nx = marker; }, g => !!g.ls?.nx],
  ['`events[i].nx`', o => { for (const e of o.events) e.nx = 1; }, g => g.events.some((e: any) => e.nx === 1)],
];
for (const [name, inject, check] of places) {
  const o = JSON.parse(rawC); inject(o);
  let out: string;
  try {
    let g = parseSave(JSON.stringify(o));
    const players0 = g.players.length;
    for (let s = 0; s < 3 * 60; s++) {
      g = advance(g, 60);
      for (const a of [{ type: 'recruit' }, { type: 'claim', id: 'x' }] as any[]) { try { g = act(g, a).game; } catch { /* ignore */ } }
    }
    const back = JSON.parse(JSON.stringify(parseSave(JSON.stringify(g))));
    let extra = '';
    if (name.startsWith('`players')) extra = ` (${back.players.filter((p: any) => p.nx === 1).length}/${back.players.length} spillere har feltet; ${players0} før)`;
    out = (check(back) ? 'JA' : '**NEJ – tabt**') + extra;
  } catch (e) { out = `afvist ved load: ${(e as Error).message.split('.')[0]}`; }
  line(`| ${name} | ${out} |`);
}
