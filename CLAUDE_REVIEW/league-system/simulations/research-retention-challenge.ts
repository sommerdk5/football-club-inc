// R2b (Season Challenge): simulerer "vælg 1 af 3 udfordringer ved sæsonstart" oven på den uændrede motor,
// ligaprototypen og 02's strategibots (engine-lib). Motor, prototype og bots ændres ikke; ligaens RNG røres ikke
// (sværhedsestimater bruger egen hash-baseret RNG). Bots ændrer IKKE adfærd efter udfordringen -> passiv
// gennemførelse (nedre grænse for rigtige spillere, der kan reagere).
//
// Kør fra repo-roden:
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/simulations/research-retention-challenge.ts \
//     --bundle --platform=node --outfile=/var/tmp/fci-r2/challenge.cjs
//   node /var/tmp/fci-r2/challenge.cjs <strategy> <active|sporadic> <seed> <maxMinutes>
// Skriver CLAUDE_REVIEW/league-system/simulations/research-retention-out/challenge-<strategy>-<profile>-s<seed>.json
import { writeFileSync, mkdirSync } from 'node:fs';
import { advance, reconcile, createGame, leagueEligibility, count, type Game } from '../../../artifacts/club-empire/game/engine';
import { policy, snapshot, STRATEGIES, type StrategyKey } from './engine-lib';
import {
  createLeague, playMatchday, DEFAULT_LEAGUE_CONFIG, DEPTS, LEAGUE_NAMES, teamStrength, expectedGoals, hashSeed, sortSlots,
  type LeagueConfig, type LeagueState, type Group, type ClubTeam,
} from '../prototype/league';

const [strategy = 'balanced', profile = 'active', seedS = '0', minutesS = '60000'] = process.argv.slice(2);
const seed = Number(seedS), maxMinutes = Number(minutesS);
const cfg: LeagueConfig = { ...DEFAULT_LEAGUE_CONFIG, juniorTop: [3.6, 4.8, 6.0, 7.2], maxLeagueTeamsPerDept: 3, teamsPerGroup: 6 };
const MC_RUNS = 60, COOLDOWN = 5, ERA_EVERY = 10;
const BAND_LATE = { safe: [0.6, 0.92], stretch: [0.15, 0.45], identity: [0.35, 0.75] } as const;
// De første 12 sæsoner (~10 aktive timer): blidere bånd, så nye spillere oftest lykkes.
const BAND_EARLY = { safe: [0.75, 0.97], stretch: [0.3, 0.55], identity: [0.5, 0.85] } as const;
let BAND: Record<'safe' | 'stretch' | 'identity', readonly [number, number]> = BAND_EARLY;
type Slot = 'safe' | 'stretch' | 'identity';
type Cat = 'sporting' | 'youth' | 'development' | 'club' | 'history' | 'era';
type Identity = 'talentFactory' | 'academyPowerhouse' | 'communityClub' | 'commercialPowerhouse' | 'sportingGiant';

// ---------- egen RNG (aldrig L.rng / g.rng) ----------
let mcState = hashSeed(`r2b:${seed}:${strategy}:${profile}`) || 1;
function r() { let t = (mcState = (mcState + 0x6d2b79f5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
function pois(l: number) { const lim = Math.exp(-l); let k = 0, p = 1; do { k++; p *= r(); } while (p > lim && k < 12); return k - 1; }

// ---------- Monte Carlo af én gruppes sæson med nuværende styrker ----------
type Out = { pos: number; pts: number; gf: number; ga: number; streak: number; losses: number; rivalPos: number };
function mc(g: Group, ownIdx: number, own: number, rivalIdx: number): Out[] {
  const out: Out[] = [];
  const st = g.slots.map((s, i) => i === ownIdx ? own : s.strength);
  for (let k = 0; k < MC_RUNS; k++) {
    const pts = st.map(() => 0), gf = st.map(() => 0), ga = st.map(() => 0);
    let streak = 0, best = 0, losses = 0;
    for (const round of g.schedule) for (const [h, a] of round) {
      const hg = pois(expectedGoals(cfg.goalBase[g.dept], st[h] * 1.05, st[a])), ag = pois(expectedGoals(cfg.goalBase[g.dept], st[a], st[h] * 1.05));
      gf[h] += hg; ga[h] += ag; gf[a] += ag; ga[a] += hg;
      if (hg > ag) pts[h] += 3; else if (hg < ag) pts[a] += 3; else { pts[h]++; pts[a]++; }
      for (const [me, my, th] of [[h, hg, ag], [a, ag, hg]] as const) if (me === ownIdx) {
        if (my > th) { streak++; best = Math.max(best, streak); } else { streak = 0; if (my < th) losses++; }
      }
    }
    const order = st.map((_, i) => i).sort((x, y) => pts[y] - pts[x] || (gf[y] - ga[y]) - (gf[x] - ga[x]) || gf[y] - gf[x] || x - y);
    out.push({ pos: order.indexOf(ownIdx) + 1, pts: pts[ownIdx], gf: gf[ownIdx], ga: ga[ownIdx], streak: best, losses, rivalPos: order.indexOf(rivalIdx) + 1 });
  }
  return out;
}
const P = (o: Out[], f: (x: Out) => boolean) => o.filter(f).length / o.length;
/** Mål for et talmål, så P(x >= mål) ≈ p. */
function targetGE(vals: number[], p: number) { const s = [...vals].sort((a, b) => b - a); return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * s.length) - 1))]; }
function targetLE(vals: number[], p: number) { const s = [...vals].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * s.length) - 1))]; }

// ---------- sæsonresultater, som udfordringerne evalueres på ----------
type SeasonAgg = { w: number; d: number; l: number; gf: number; ga: number; streak: number; best: number; forfeits: number };
let agg = new Map<string, SeasonAgg>();
type ClubSeason = { seniorGrads: number; promotions: number; childToYouth: number; capped: number; forfeits: number; homegrownSeniors: number };
const clubHist: ClubSeason[] = [];
let cur: ClubSeason = { seniorGrads: 0, promotions: 0, childToYouth: 0, capped: 0, forfeits: 0, homegrownSeniors: 0 };

// ---------- udfordringer ----------
type Ch = {
  key: string; tpl: string; cat: Cat; text: string; p: number; teamId?: string; ids: Identity[];
  eval: (ctx: EvalCtx) => boolean;
};
type EvalCtx = { line: (id: string) => [number, number, number, number, number, number, number] | undefined; agg: (id: string) => SeasonAgg | undefined; club: ClubSeason; L: LeagueState; regNow: (id: string) => boolean };
const lastOffered = new Map<string, number>();
let lastEra = -99;

function identityOf(g: Game, L: LeagueState): Identity {
  // Proxy (R1b udvikler de rigtige identiteter): hvilken profil klubben ligner mest lige nu.
  const A = (d: number) => L.teams[`${d}:0`];
  const juniorDiv = (d: number) => { const t = A(d); return t?.registered ? 1 - (t.division - 1) / (cfg.divisions[d] - 1) : 0; };
  const recent = clubHist.slice(-10), avg = (f: (c: ClubSeason) => number) => recent.length ? recent.reduce((s, c) => s + f(c), 0) / recent.length : 0;
  const offices = Object.values(g.offices ?? {}).filter(Boolean).length;
  const sen = L.teams['4:0'];
  const scores: [Identity, number][] = [
    ['talentFactory', Math.min(1, avg(c => c.seniorGrads) / 4)],
    ['academyPowerhouse', (juniorDiv(2) + juniorDiv(3)) / 2],
    ['communityClub', (juniorDiv(0) + juniorDiv(1)) / 2],
    ['commercialPowerhouse', Math.min(1, offices / 11) * 0.9 + (g.stadium.vip > 2 ? 0.1 : 0)],
    ['sportingGiant', sen?.registered ? Math.max(0, 1 - (sen.division - 1) / 6) : 0],
  ];
  return scores.sort((a, b) => b[1] - a[1])[0][0];
}

function candidates(g: Game, L: LeagueState, season: number): Ch[] {
  const out: Ch[] = [];
  const own = snapshot(g, L, true);
  const strengthOf = (id: string) => { const t = own.teams.find(x => `${x.dept}:${x.index}` === id); return t ? teamStrength(cfg, t.dept, t.levels, own.factors) : null; };
  const teams = Object.values(L.teams).filter(t => t.registered && (t.index === 0));
  const mcBy = new Map<string, Out[]>();
  const pTitle = new Map<string, number>();
  for (const t of teams) {
    const grp = L.groups.find(G => G.dept === t.dept && G.division === t.division && G.slots.some(s => s.teamId === t.id));
    const st = strengthOf(t.id);
    if (!grp || st === null) continue;
    const oi = grp.slots.findIndex(s => s.teamId === t.id);
    // Navngiven rival: den fiktive klub, der er nærmest over os i styrke (ellers den stærkeste).
    const fict = grp.slots.map((s, i) => ({ s, i })).filter(x => !x.s.teamId);
    const above = fict.filter(x => x.s.strength >= st).sort((a, b) => a.s.strength - b.s.strength)[0] ?? fict.sort((a, b) => b.s.strength - a.s.strength)[0];
    const o = mc(grp, oi, st, above.i);
    mcBy.set(t.id, o);
    const D = cfg.divisions[t.dept], n = grp.slots.length, lg = `${LEAGUE_NAMES[t.dept]} Div ${t.division}`;
    const ids: Identity[] = t.dept === 4 ? ['sportingGiant', 'commercialPowerhouse'] : t.dept >= 2 ? ['academyPowerhouse'] : ['communityClub'];
    const last = t.history[t.history.length - 1];
    const L1 = (id: string) => (c: EvalCtx) => c.line(id);
    const ln = L1(t.id);
    const add = (tpl: string, cat: Cat, text: string, p: number, ev: (c: EvalCtx) => boolean, extraIds: Identity[] = []) =>
      out.push({ key: `${tpl}:${t.id}`, tpl, cat, text, p, teamId: t.id, ids: [...ids, ...extraIds], eval: ev });
    const pT = P(o, x => x.pos === 1); pTitle.set(t.id, pT);
    // --- Sporting ---
    add('win-title', 'sporting', `Win ${lg} with ${t.name}`, pT, c => (ln(c)?.[2] ?? 9) === 1);
    for (const k of [2, 3]) add(`top-${k}`, 'sporting', `Finish in the top ${k} with ${t.name}`, P(o, x => x.pos <= k), c => (ln(c)?.[2] ?? 9) <= k);
    if (t.division < D) add('stay-up', 'sporting', `Keep ${t.name} in ${lg}`, P(o, x => x.pos < n), c => !!ln(c) && (ln(c)![2] < n));
    add('above-rival', 'sporting', `Finish above ${grp.slots[above.i].name} with ${t.name}`, P(o, x => x.pos < x.rivalPos),
      c => { const G2 = c.L.groups; void G2; const l = ln(c); return !!l && rivalBeaten.get(t.id) === true; });
    rivalTrack.set(t.id, grp.slots[above.i].name);
    add('unbeaten', 'sporting', `Go unbeaten all season with ${t.name}`, P(o, x => x.losses === 0), c => (c.agg(t.id)?.l ?? 9) === 0 && (c.agg(t.id)?.forfeits ?? 9) === 0, ['sportingGiant']);
    for (const slot of ['safe', 'stretch', 'identity'] as Slot[]) {
      const p = (BAND[slot][0] + BAND[slot][1]) / 2;
      const pts = targetGE(o.map(x => x.pts), p), gf = targetGE(o.map(x => x.gf), p), ga = targetLE(o.map(x => x.ga), p), sk = Math.max(2, targetGE(o.map(x => x.streak), p));
      add(`points-${slot}`, 'sporting', `Collect ${pts}+ points with ${t.name}`, P(o, x => x.pts >= pts), c => (ln(c)?.[3] ?? -1) >= pts);
      add(`goals-${slot}`, 'sporting', `Score ${gf}+ league goals with ${t.name}`, P(o, x => x.gf >= gf), c => (ln(c)?.[4] ?? -1) >= gf);
      add(`defence-${slot}`, 'sporting', `Concede ${ga} or fewer with ${t.name}`, P(o, x => x.ga <= ga), c => !!ln(c) && ln(c)![5] <= ga);
      add(`streak-${slot}`, 'sporting', `Win ${sk} in a row with ${t.name}`, P(o, x => x.streak >= sk), c => (c.agg(t.id)?.best ?? 0) >= sk);
    }
    // --- History / legacy ---
    const wonHere = t.history.some(h => h[1] === t.division && (h[6] & 1));
    if (!wonHere) add('first-title-here', 'history', `First ever ${lg} title (${t.name})`, pT, c => (ln(c)?.[2] ?? 9) === 1);
    if (t.division > 1 && t.division - 1 < t.stats.best) add('new-best', 'history', `Take ${t.name} to Division ${t.division - 1} for the first time`, P(o, x => x.pos === 1), c => !!ln(c) && (ln(c)![6] & 2) > 0);
    if (last && (last[6] & 1)) add('back-to-back', 'history', `Back-to-back titles for ${t.name}`, pT, c => (ln(c)?.[2] ?? 9) === 1);
    if (last && (last[6] & 4)) add('bounce-back', 'history', `Bounce straight back with ${t.name}`, P(o, x => x.pos === 1), c => (ln(c)?.[2] ?? 9) === 1);
    const rec = Math.max(0, ...t.history.filter(h => h[1] === t.division).map(h => h[3]));
    if (rec > 0) add('best-season', 'history', `Beat ${t.name}'s best ${lg} season (${rec} pts)`, P(o, x => x.pts > rec), c => (ln(c)?.[3] ?? -1) > rec);
    const bs = t.stats.bestStreak;
    if (bs >= 3) add('streak-record', 'history', `Break ${t.name}'s record of ${bs} wins in a row`, P(o, x => x.streak > bs), c => (c.agg(t.id)?.best ?? 0) > bs);
    if (t.dept === 4 && t.division === 1) add('invincibles', 'era', `The Invincibles: Senior unbeaten in Division 1`, P(o, x => x.losses === 0), c => (c.agg(t.id)?.l ?? 9) === 0 && (c.agg(t.id)?.forfeits ?? 9) === 0, ['sportingGiant']);
  }
  // --- Youth (klub-brede kombinationer, uafhængighed antaget) ---
  const jun = teams.filter(t => t.dept < 4 && pTitle.has(t.id));
  const atLeast = (ps: number[], k: number) => { let dist = [1]; for (const p of ps) { const nd = Array(dist.length + 1).fill(0); dist.forEach((v, i) => { nd[i] += v * (1 - p); nd[i + 1] += v * p; }); dist = nd; } return dist.slice(k).reduce((s, v) => s + v, 0); };
  const titles = (c: EvalCtx, ts: ClubTeam[]) => ts.filter(t => (c.line(t.id)?.[2] ?? 9) === 1).length;
  if (jun.length >= 2) {
    const ps = jun.map(t => pTitle.get(t.id)!);
    const div1 = jun.filter(t => t.division === 1);
    out.push({ key: 'two-titles', tpl: 'two-junior-titles', cat: 'youth', text: 'Win two junior league titles this season', p: atLeast(ps, 2), ids: ['communityClub', 'academyPowerhouse'], eval: c => titles(c, jun) >= 2 });
    const pPro = jun.map(t => t.division > 1 ? pTitle.get(t.id)! : 0);
    out.push({ key: 'two-promotions', tpl: 'two-promotions', cat: 'youth', text: 'Win promotion with two junior teams', p: atLeast(pPro, 2), ids: ['communityClub', 'talentFactory'], eval: c => jun.filter(t => ((c.line(t.id)?.[6] ?? 0) & 2) > 0).length >= 2 });
    const pTop3 = jun.map(t => P(mcBy.get(t.id)!, x => x.pos <= 3));
    out.push({ key: 'all-top-half', tpl: 'all-top-half', cat: 'youth', text: 'Every junior A team finishes in the top half', p: pTop3.reduce((a, b) => a * b, 1), ids: ['communityClub', 'academyPowerhouse'], eval: c => jun.every(t => (c.line(t.id)?.[2] ?? 9) <= 3) });
    if (div1.length >= 2) {
      const p1 = div1.map(t => pTitle.get(t.id)!);
      out.push({ key: 'junior-double', tpl: 'junior-double', cat: 'youth', text: 'Junior Double: two Division 1 titles', p: atLeast(p1, 2), ids: ['communityClub', 'academyPowerhouse'], eval: c => titles(c, div1) >= 2 });
      if (div1.length >= 3) out.push({ key: 'junior-treble', tpl: 'junior-treble', cat: 'era', text: 'Junior Treble: three Division 1 titles', p: atLeast(p1, 3), ids: [], eval: c => titles(c, div1) >= 3 });
      if (div1.length === 4) out.push({ key: 'junior-crown', tpl: 'junior-crown', cat: 'era', text: 'Junior Crown: all four Division 1 titles', p: atLeast(p1, 4), ids: [], eval: c => titles(c, div1) >= 4 });
      const sen = teams.find(t => t.dept === 4 && t.division === 1);
      if (sen && pTitle.has(sen.id)) out.push({ key: 'pyramid-lite', tpl: 'senior-plus-two', cat: 'era', text: 'Senior Division 1 title plus two junior Division 1 titles', p: pTitle.get(sen.id)! * atLeast(p1, 2), ids: ['sportingGiant'], eval: c => (c.line(sen.id)?.[2] ?? 9) === 1 && titles(c, div1) >= 2 });
    }
  }
  // --- Development / club (kvantiler af klubbens egen historik; kræver >= 3 sæsoners historik) ---
  const hist = clubHist.slice(-10);
  if (hist.length >= 3) {
    const q = (f: (c: ClubSeason) => number, desc: string, tpl: string, cat: Cat, ids: Identity[], key: keyof ClubSeason) => {
      const vals = hist.map(f);
      for (const slot of ['safe', 'stretch', 'identity'] as Slot[]) {
        const p = (BAND[slot][0] + BAND[slot][1]) / 2;
        const tgt = Math.max(1, targetGE(vals, p));
        const pHist = vals.filter(v => v >= tgt).length / vals.length;
        if (pHist <= 0 || pHist >= 1) continue;
        out.push({ key: `${tpl}-${slot}`, tpl: `${tpl}-${slot}`, cat, text: desc.replace('{n}', String(tgt)), p: pHist, ids, eval: c => c.club[key] >= tgt });
      }
    };
    q(c => c.seniorGrads, 'Promote {n} academy players to the Senior squad', 'senior-grads', 'development', ['talentFactory', 'academyPowerhouse'], 'seniorGrads');
    q(c => c.promotions, 'Promote {n} players to the next department', 'promotions', 'development', ['talentFactory'], 'promotions');
    q(c => c.childToYouth, 'Move {n} Children players up to Youth', 'child-to-youth', 'development', ['communityClub', 'talentFactory'], 'childToYouth');
    q(c => c.capped, 'Develop {n} players to their department ceiling', 'capped', 'development', ['talentFactory', 'academyPowerhouse'], 'capped');
    const fShare = hist.filter(c => c.forfeits === 0).length / hist.length;
    if (fShare < 1 && fShare > 0) out.push({ key: 'no-walkovers', tpl: 'no-walkovers', cat: 'club', text: 'No walkovers anywhere in the club this season', p: fShare, ids: ['communityClub'], eval: c => c.club.forfeits === 0 });
    const hg = cur.homegrownSeniors;
    if (hg >= 8 && hg < 11) out.push({ key: 'homegrown-xi', tpl: 'homegrown-xi', cat: 'club', text: 'Field 11 homegrown seniors (Children to Senior)', p: 0.5, ids: ['talentFactory', 'communityClub'], eval: c => c.club.homegrownSeniors >= 11 });
  }
  // Klubopbygning: registrér et nyt hold ved næste sæsonstart (kræver spillere, ikke køb af noget bestemt).
  for (let d = 0; d < 4; d++) {
    const t = L.teams[`${d}:1`] ?? null, players = count(g, d), need = cfg.format[d] * 2;
    if (g.unlocked[d] && (!t || !t.registered) && players >= need * 0.75 && players < need)
      out.push({ key: `register-${d}`, tpl: 'register-b', cat: 'club', text: `Register ${DEPTS[d]} B for next season`, p: 0.5, ids: ['communityClub'], eval: c => c.regNow(`${d}:1`) });
  }
  // Senior-debut (tidligt spil)
  const sen = L.teams['4:0'];
  if (g.unlocked[4] && (!sen || !sen.registered)) out.push({ key: 'senior-debut', tpl: 'senior-debut', cat: 'club', text: 'Enter the Professional League this season', p: 0.5, ids: ['sportingGiant'], eval: c => c.regNow('4:0') });
  void season;
  return out.map(calibrated).filter(c => c.p >= 0.08); // aldrig (næsten) umuligt
}
const base = (t: string) => t.replace(/-(safe|stretch|identity)$/, '');
// Selvkalibrering pr. skabelon ud fra klubbens EGEN historik (forventet vs. faktisk), loft 0,5–1,5.
const tplCal = new Map<string, { p: number; ok: number }>();
function calibrated(c: Ch): Ch { const k = tplCal.get(base(c.tpl)); if (!k) return c; const f = Math.max(0.5, Math.min(1.5, (k.ok + 2) / (k.p + 2))); return { ...c, raw: c.p, p: Math.max(0.01, Math.min(0.99, c.p * f)) } as Ch; }
const rivalTrack = new Map<string, string>();
const rivalBeaten = new Map<string, boolean>();

type Offer = { slot: Slot | 'era'; ch: Ch };
function pick(cands: Ch[], season: number, idn: Identity): Offer[] {
  const fresh = (c: Ch) => (lastOffered.get(c.key) ?? -99) <= season - COOLDOWN;
  const chosen: Offer[] = [];
  const usedCat = new Set<Cat>(), usedTpl = new Set<string>();
  const score = (c: Ch, slot: Slot) => { const [a, b] = BAND[slot]; return c.p < a ? a - c.p : c.p > b ? c.p - b : 0; };
  const take = (slot: Slot | 'era', pool: Ch[]) => {
    const rel = pool.filter(c => !usedTpl.has(base(c.tpl)));
    if (!rel.length) return;
    // Bløde regler: afstand til sværhedsbåndet + straf for samme kategori og for gentagelse inden for COOLDOWN.
    // Tie-break deterministisk via hash, så valget varierer mellem sæsoner.
    const s = (c: Ch) => (slot === 'era' ? 0 : score(c, slot)) + (usedCat.has(c.cat) ? 0.12 : 0) + (fresh(c) ? 0 : 0.3) + (hashSeed(`${seed}:${season}:${c.key}`) % 1000) / 1e5;
    const c = rel.sort((x, y) => s(x) - s(y))[0];
    chosen.push({ slot, ch: c }); usedCat.add(c.cat); usedTpl.add(base(c.tpl)); lastOffered.set(c.key, season);
  };
  take('safe', cands.filter(c => c.cat !== 'era'));
  const era = cands.filter(c => c.cat === 'era' && c.p >= 0.05);
  if (era.length && season - lastEra >= ERA_EVERY) { take('era', era); lastEra = season; }
  else take('stretch', cands.filter(c => c.cat !== 'era'));
  const idPool = cands.filter(c => c.cat !== 'era' && c.ids.includes(idn));
  take('identity', idPool.length ? idPool : cands.filter(c => c.cat !== 'era'));
  return chosen;
}

// ---------- løkke ----------
const s = STRATEGIES[strategy as StrategyKey];
let g: Game = createGame(1_700_000_000_000 + seed);
const L = createLeague(seed, cfg);
let activeSec = 0, nextMatch = 300, now = g.lastSeen, sessionSec = 0, latched = false;
const H = () => +(activeSec / 3600).toFixed(3);
let offers: Offer[] = [], choice = -1, offerSeason = 0, offerIdentity: Identity = 'communityClub';
const everChildren = new Set<number>();
let prevDept = new Map<number, number>(), prevLevel = new Map<number, number>();
type Rec = { season: number; h: number; identity: Identity; offers: { slot: string; tpl: string; cat: Cat; p: number; raw: number; ok: boolean; text: string }[]; choice: number; ok: boolean };
const log: Rec[] = [];

function evaluate(season: number) {
  const ctx: EvalCtx = {
    line: id => { const t = L.teams[id]; return t?.history.find(h => h[0] === season) as never; },
    agg: id => agg.get(id), club: cur, L,
    regNow: id => !!L.teams[id]?.registered,
  };
  // rival: placering i den afsluttede gruppe er væk efter startSeason; brug sæsonlinjens position mod rivalens slutposition, som vi gemte før skiftet.
  const res = offers.map(o => ({ slot: o.slot, tpl: o.ch.tpl, cat: o.ch.cat, p: +o.ch.p.toFixed(3), raw: +(((o.ch as Ch & { raw?: number }).raw ?? o.ch.p)).toFixed(3), ok: o.ch.eval(ctx), text: o.ch.text }));
  for (const o of res) { const k = tplCal.get(base(o.tpl)) ?? { p: 0, ok: 0 }; k.p += o.raw; k.ok += o.ok ? 1 : 0; tplCal.set(base(o.tpl), k); }
  log.push({ season, h: H(), identity: offerIdentity, offers: res, choice, ok: choice >= 0 && res[choice]?.ok });
}

while (activeSec < maxMinutes * 60) {
  const dt = activeSec < 7200 ? 15 : activeSec < 50 * 3600 ? 60 : 300;
  g = policy(g, s, L, false);
  g = advance(g, dt);
  activeSec += dt; sessionSec += dt; now += dt * 1000;
  // udviklingstællere (afdelingsskift, nye "capped" spillere, hjemmeavlede seniorer)
  for (const p of g.players) {
    if (p.department === 0) everChildren.add(p.id);
    const pd = prevDept.get(p.id);
    if (pd !== undefined && p.department > pd) { cur.promotions++; if (p.department === 4) cur.seniorGrads++; if (pd === 0) cur.childToYouth++; }
    const cap = cfg.capLevel[p.department], pl = prevLevel.get(p.id) ?? 0;
    if (p.department < 4 && p.level >= cap && pl < cap && pd === p.department) cur.capped++;
  }
  prevDept = new Map(g.players.map(p => [p.id, p.department])); prevLevel = new Map(g.players.map(p => [p.id, p.level]));
  cur.homegrownSeniors = g.players.filter(p => p.department === 4 && everChildren.has(p.id)).length;

  while (activeSec >= nextMatch) {
    if (leagueEligibility(g).eligible) latched = true;
    const before = L.season;
    // rival-status før et evt. sæsonskifte (gruppen forsvinder ved startSeason)
    const preGroups = L.groups;
    const lines = playMatchday(L, snapshot(g, L, latched));
    for (const l of lines) {
      if (l.kind === 'friendly' || l.kind === 'postponed') continue;
      const a = agg.get(l.teamId) ?? { w: 0, d: 0, l: 0, gf: 0, ga: 0, streak: 0, best: 0, forfeits: 0 };
      a.gf += l.gf; a.ga += l.ga;
      if (l.kind === 'forfeit' && l.gf < l.ga) { a.forfeits++; cur.forfeits++; }
      if (l.gf > l.ga) { a.w++; a.streak++; a.best = Math.max(a.best, a.streak); } else { a.streak = 0; if (l.gf < l.ga) a.l++; else a.d++; }
      agg.set(l.teamId, a);
    }
    if (L.season !== before) {
      for (const [tid, rname] of rivalTrack) {
        const G = preGroups.find(x => x.slots.some(sl => sl.teamId === tid));
        if (!G) { rivalBeaten.set(tid, false); continue; }
        const tab = sortSlots(G.slots); rivalBeaten.set(tid, tab.findIndex(x => x.teamId === tid) < tab.findIndex(x => x.name === rname));
      }
      if (offers.length) evaluate(before);
      clubHist.push({ ...cur }); cur = { seniorGrads: 0, promotions: 0, childToYouth: 0, capped: 0, forfeits: 0, homegrownSeniors: cur.homegrownSeniors };
      agg = new Map(); rivalTrack.clear(); rivalBeaten.clear();
    }
    if (L.season !== offerSeason && L.groups.length) {
      offerSeason = L.season; offerIdentity = identityOf(g, L); BAND = L.season <= 12 ? BAND_EARLY : BAND_LATE;
      offers = pick(candidates(g, L, L.season), L.season, offerIdentity);
      // Spillerens valg: ensartet tilfældigt blandt de tre (deterministisk hash). Alle tre evalueres alligevel.
      choice = offers.length ? hashSeed(`choice:${seed}:${L.season}`) % offers.length : -1;
    }
    nextMatch += 300;
  }
  if (profile === 'sporadic' && sessionSec >= 900) { sessionSec = 0; g.lastSeen = now; now += (5 * 3600 + 45 * 60) * 1000; g = reconcile(g, now).game; }
}

// ---------- analyse ----------
const WINDOWS: [number, number][] = [[0, 10], [10, 100], [100, 500], [500, 1000]];
function maxGap(hs: number[], a: number, b: number) { const pts = [a, ...hs.filter(h => h > a && h <= b), b]; let m = 0; for (let i = 1; i < pts.length; i++) m = Math.max(m, pts[i] - pts[i - 1]); return +m.toFixed(2); }
const succH = log.filter(x => x.ok).map(x => x.h);
const firstTpl = new Set<string>(), firstTplH: number[] = [];
for (const x of log) if (x.ok) { const t = x.offers[x.choice].tpl.replace(/-(safe|stretch|identity)$/, ''); if (!firstTpl.has(t)) { firstTpl.add(t); firstTplH.push(x.h); } }
const rate = (f: (r: Rec) => boolean, w?: [number, number]) => { const xs = log.filter(r => (!w || (r.h > w[0] && r.h <= w[1])) && r.choice >= 0); return xs.length ? +(xs.filter(f).length / xs.length).toFixed(3) : null; };
const slotStats = (slot: string) => { const xs = log.flatMap(r => r.offers.filter(o => o.slot === slot)); return { n: xs.length, meanP: xs.length ? +(xs.reduce((a, o) => a + o.p, 0) / xs.length).toFixed(3) : null, done: xs.length ? +(xs.filter(o => o.ok).length / xs.length).toFixed(3) : null }; };
const cats: Record<string, number> = {}, tpls: Record<string, number> = {}, idents: Record<string, number> = {};
for (const r of log) { idents[r.identity] = (idents[r.identity] ?? 0) + 1; for (const o of r.offers) { cats[o.cat] = (cats[o.cat] ?? 0) + 1; const t = o.tpl.replace(/-(safe|stretch|identity)$/, ''); tpls[t] = (tpls[t] ?? 0) + 1; } }
// kalibrering: forventet p mod faktisk for alle tilbudte udfordringer (10 spande)
const calib = Array.from({ length: 10 }, (_, i) => { const xs = log.flatMap(r => r.offers).filter(o => o.p >= i / 10 && o.p < (i + 1) / 10); return { bucket: `${i / 10}-${(i + 1) / 10}`, n: xs.length, actual: xs.length ? +(xs.filter(o => o.ok).length / xs.length).toFixed(3) : null }; });
const byTpl: Record<string, { n: number; meanP: number; meanRaw: number; done: number }> = {};
for (const o of log.flatMap(r => r.offers)) { const t = base(o.tpl); const b = byTpl[t] ?? { n: 0, meanP: 0, meanRaw: 0, done: 0 }; b.n++; b.meanP += o.p; b.meanRaw += o.raw; b.done += o.ok ? 1 : 0; byTpl[t] = b; }
for (const b of Object.values(byTpl)) { b.meanP = +(b.meanP / b.n).toFixed(3); b.meanRaw = +(b.meanRaw / b.n).toFixed(3); b.done = +(b.done / b.n).toFixed(3); }
const summary = { byTpl,
  strategy, profile, seed, seasons: log.length,
  chosenCompletion: rate(r => r.ok), chosenCompletionByWindow: WINDOWS.map(w => ({ window: `${w[0]}-${w[1]} t`, rate: rate(r => r.ok, w) })),
  meanOfferedP: +(log.flatMap(r => r.offers).reduce((a, o) => a + o.p, 0) / Math.max(1, log.flatMap(r => r.offers).length)).toFixed(3),
  slots: { safe: slotStats('safe'), stretch: slotStats('stretch'), identity: slotStats('identity'), era: slotStats('era') },
  gapsBetweenCompletions: WINDOWS.map(w => ({ window: `${w[0]}-${w[1]} t`, maxGapH: maxGap(succH, w[0], w[1]) })),
  gapsBetweenNewOffers: WINDOWS.map(w => ({ window: `${w[0]}-${w[1]} t`, maxGapH: maxGap(log.map(r => r.h), w[0], w[1]) })),
  firstTimeTemplateCompletions: firstTplH.length, lastFirstTimeTemplateH: firstTplH.at(-1) ?? null,
  maxLossStreak: (() => { let m = 0, c = 0; for (const r of log) { if (r.choice < 0) continue; if (r.ok) c = 0; else { c++; m = Math.max(m, c); } } return m; })(),
  categoryCounts: cats, templateCounts: tpls, identityCounts: idents, calibration: calib,
};
const dir = 'CLAUDE_REVIEW/league-system/simulations/research-retention-out';
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/challenge-${strategy}-${profile}-s${seed}.json`, JSON.stringify({ summary, sample: log.filter((_, i) => i < 15 || i % 100 === 0) }, null, 1));
console.log(JSON.stringify({ strategy, profile, seed, seasons: summary.seasons, done: summary.chosenCompletion, byW: summary.chosenCompletionByWindow.map(x => x.rate), slots: Object.fromEntries(Object.entries(summary.slots).map(([k, v]) => [k, `${v.meanP}/${v.done}`])), gaps: summary.gapsBetweenCompletions.map(x => x.maxGapH), lossStreak: summary.maxLossStreak }));
