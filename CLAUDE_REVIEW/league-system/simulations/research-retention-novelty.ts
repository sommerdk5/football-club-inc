// R2 (fastholdelse): måler "nye synlige mål" over 1.000 aktive timer.
// Genbruger engine-lib (uændret motor + ligaprototype + strategibots) og registrerer hvornår noget
// sker for FØRSTE gang (novelty), samt hvornår foreslåede trappe-milepæle (tiers) ville udløses.
// Intet her ændrer motoren eller prototypen. Ligaregel: "tuned" + 6 hold pr. gruppe (TL-anbefaling, 07 §2);
// "2 op fra bunddivisionen" findes ikke i prototypen og er derfor IKKE modelleret.
//
// Kør fra repo-roden:
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/simulations/research-retention-novelty.ts \
//     --bundle --platform=node --outfile=/var/tmp/fci-r2/novelty.cjs
//   node /var/tmp/fci-r2/novelty.cjs <strategy> <active|sporadic> <seed> <maxMinutes>
// Skriver CLAUDE_REVIEW/league-system/simulations/research-retention-out/novelty-<strategy>-<profile>-s<seed>.json
import { writeFileSync, mkdirSync } from 'node:fs';
import { advance, reconcile, createGame, leagueEligibility, type Game } from '../../../artifacts/club-empire/game/engine';
import { policy, snapshot, STRATEGIES, type StrategyKey, type Profile } from './engine-lib';
import { createLeague, playMatchday, DEFAULT_LEAGUE_CONFIG, DEPTS, type LeagueConfig } from '../prototype/league';

const [strategy = 'balanced', profile = 'active', seedS = '0', minutesS = '60000'] = process.argv.slice(2);
const seed = Number(seedS), maxMinutes = Number(minutesS);
const cfg: LeagueConfig = { ...DEFAULT_LEAGUE_CONFIG, juniorTop: [3.6, 4.8, 6.0, 7.2], maxLeagueTeamsPerDept: 3, teamsPerGroup: 6 };

type Ev = { h: number; kind: 'novel' | 'tier'; id: string; text: string };
const events: Ev[] = [];
const seen = new Set<string>();
let activeSec = 0;
const H = () => +(activeSec / 3600).toFixed(3);
function novel(id: string, text: string) { if (seen.has(id)) return; seen.add(id); events.push({ h: H(), kind: 'novel', id, text }); }
function tiers(id: string, value: number, steps: number[], label: (n: number) => string) {
  for (const n of steps) if (value >= n) { const k = `${id}@${n}`; if (!seen.has(k)) { seen.add(k); events.push({ h: H(), kind: 'tier', id: k, text: label(n) }); } }
}

const s = STRATEGIES[strategy as StrategyKey];
let g: Game = createGame(1_700_000_000_000 + seed);
const L = createLeague(seed, cfg);
let nextMatch = 300, now = g.lastSeen, sessionSec = 0, latched = false;
// Spor: spillere set i Children (id) -> "hjemmeavlet senior" når de dukker op i Senior.
const everChildren = new Set<number>(), graduated = new Set<number>();
let lastEngineSeason = 0, seniorDiv1Seasons = 0, seniorDiv1Titles = 0, juniorATitles = 0, juniorDiv1Titles = [0, 0, 0, 0], clubMatches = 0;
let juniorCrowns = 0, lastSeasonCounted = 1;
const seasonDiv1Champs = new Set<number>();
let doubles = 0, trebles = 0;
// A-holdenes sportslige bevægelser (titel/op/ned) pr. sæson, til vinduesopgørelse.
const sport: { h: number; k: string }[] = [];
const seasonsWithChange: { h: number; changed: boolean }[] = []; let changedThisSeason = false;

while (activeSec < maxMinutes * 60) {
  const dt = activeSec < 7200 ? 15 : activeSec < 50 * 3600 ? 60 : 300;
  g = policy(g, s, L, false);
  g = advance(g, dt);
  activeSec += dt; sessionSec += dt; now += dt * 1000;

  // Motor-novelty: afdelinger, eksisterende milepæle, seniorens bedste division, Div 1-sæsoner/titler.
  g.unlocked.forEach((u, d) => { if (u) novel(`unlock:${d}`, `${DEPTS[d]} opened`); });
  for (const id of g.claimed) novel(`milestone:${id}`, `Milestone ${id}`);
  if (leagueEligibility(g).eligible) novel('senior-league', 'Senior enters the Professional League');
  if (g.league.history.length) novel(`senior-best:${g.league.best}`, `Senior best: Division ${g.league.best}`);
  const lastRec = g.league.history[g.league.history.length - 1];
  if (lastRec && lastRec.season > lastEngineSeason) {
    lastEngineSeason = lastRec.season;
    if (lastRec.division === 1) { seniorDiv1Seasons++; if (lastRec.position === 1) seniorDiv1Titles++; }
    tiers('senior-div1-seasons', seniorDiv1Seasons, [1, 5, 10, 25, 50, 100, 250, 500], n => `${n} seasons in Division 1 (Senior)`);
    tiers('senior-div1-titles', seniorDiv1Titles, [1, 3, 5, 10, 25, 50, 100, 200], n => `${n} Senior Division 1 titles`);
  }
  for (const p of g.players) {
    if (p.department === 0) everChildren.add(p.id);
    if (p.department === 4 && everChildren.has(p.id) && !graduated.has(p.id)) graduated.add(p.id);
  }
  if (graduated.size) novel('first-graduate', 'First Children-to-Senior graduate');
  tiers('graduates', graduated.size, [1, 5, 10, 25, 50, 100, 250, 500, 1000], n => `${n} homegrown seniors (Children to Senior)`);

  while (activeSec >= nextMatch) {
    if (leagueEligibility(g).eligible) latched = true;
    const lines = playMatchday(L, snapshot(g, L, latched));
    clubMatches += lines.filter(l => l.kind === 'league' || l.kind === 'derby').length;
    for (const e of L.events.filter(e => e.matchday === L.matchday)) {
      const t = e.teamId ? L.teams[e.teamId] : undefined;
      if (e.kind === 'first-match' || e.kind === 'first-win') novel(e.kind, e.text);
      if (e.kind === 'registered' && t) novel(`registered:${t.id}`, e.text);
      // Kun A-hold (index 0) tæller som klubbens rigtige mål (03 §3.1). Senior i L1 = motorens liga.
      if (!t || t.index !== 0 || t.dept === 4) continue;
      if (e.kind === 'title' || e.kind === 'promotion' || e.kind === 'relegation') { sport.push({ h: H(), k: e.kind }); changedThisSeason = true; }
      if (e.kind === 'promotion') novel(`best:${t.dept}:${t.division}`, `${t.name} reaches Division ${t.division} for the first time`);
      if (e.kind === 'title') {
        juniorATitles++;
        novel(`title:${t.dept}:${t.division}`, `First ${DEPTS[t.dept]} Division ${t.division} title`);
        // ved titel i Div 1 er t.division stadig 1 (ingen oprykning)
        if (t.division === 1) { juniorDiv1Titles[t.dept]++; seasonDiv1Champs.add(t.dept); }
      }
    }
    if (L.season !== lastSeasonCounted) {
      // sæsonskifte: tjek "Junior Crown" (alle fire junior-A-hold vinder Div 1 samme sæson)
      seasonsWithChange.push({ h: H(), changed: changedThisSeason }); changedThisSeason = false;
      if (seasonDiv1Champs.size >= 2) { doubles++; novel('junior-double', 'Junior Double: two junior A teams win Division 1 in one season'); }
      if (seasonDiv1Champs.size >= 3) { trebles++; novel('junior-treble', 'Junior Treble: three junior A teams win Division 1 in one season'); }
      if (seasonDiv1Champs.size === 4) { juniorCrowns++; novel('junior-crown', 'Junior Crown: all four junior A teams win Division 1'); }
      seasonDiv1Champs.clear(); lastSeasonCounted = L.season;
    }
    tiers('club-titles', juniorATitles, [1, 5, 10, 25, 50, 100, 250, 500, 1000], n => `${n} junior A-team titles`);
    juniorDiv1Titles.forEach((v, d) => tiers(`div1-titles:${d}`, v, [1, 3, 5, 10, 25, 50, 100], n => `${n} ${DEPTS[d]} Division 1 titles`));
    tiers('junior-crowns', juniorCrowns, [1, 3, 5, 10, 25], n => `${n} Junior Crowns`);
    tiers('matches', clubMatches, [100, 500, 1000, 2500, 5000, 10000, 25000, 50000], n => `${n} club league matches`);
    nextMatch += 300;
  }
  if (profile === 'sporadic' && sessionSec >= 900) {
    sessionSec = 0; g.lastSeen = now; now += (5 * 3600 + 45 * 60) * 1000; g = reconcile(g, now).game;
  }
}

// Analyse: største hul mellem på hinanden følgende mål i hvert vindue (kun "novel" og "novel+tier").
const WINDOWS: [number, number][] = [[0, 10], [10, 50], [50, 100], [100, 250], [250, 500], [500, 1000]];
function gaps(list: number[]) {
  return WINDOWS.map(([a, b]) => {
    const pts = [a, ...list.filter(h => h > a && h <= b), b];
    let max = 0, at = a; for (let i = 1; i < pts.length; i++) if (pts[i] - pts[i - 1] > max) { max = pts[i] - pts[i - 1]; at = pts[i - 1]; }
    return { window: `${a}-${b} t`, events: list.filter(h => h > a && h <= b).length, maxGapH: +max.toFixed(2), gapStartsAtH: +at.toFixed(2) };
  });
}
const novelH = events.filter(e => e.kind === 'novel').map(e => e.h);
const allH = events.map(e => e.h);
const lastNovel = events.filter(e => e.kind === 'novel').slice(-5);
const sportByWindow = WINDOWS.map(([a, b]) => { const inW = sport.filter(x => x.h > a && x.h <= b); const sw = seasonsWithChange.filter(x => x.h > a && x.h <= b);
  return { window: `${a}-${b} t`, titles: inW.filter(x => x.k === 'title').length, promotions: inW.filter(x => x.k === 'promotion').length, relegations: inW.filter(x => x.k === 'relegation').length, seasons: sw.length, seasonsWithAChange: sw.filter(x => x.changed).length }; });
const out = { sportByWindow, doubles, trebles, strategy, profile, seed, maxMinutes, cfg: { juniorTop: cfg.juniorTop, maxLeagueTeamsPerDept: cfg.maxLeagueTeamsPerDept, teamsPerGroup: cfg.teamsPerGroup },
  final: { seniorBest: g.league.best, seniorDiv1Seasons, seniorDiv1Titles, juniorATitles, juniorDiv1Titles, juniorCrowns, graduates: graduated.size, clubMatches,
    aTeams: Object.values(L.teams).filter(t => t.index === 0 && t.dept < 4).map(t => `${t.name} D${t.division} (best ${t.stats.best}, ${t.stats.titles} titles)`) },
  gapsNovelOnly: gaps(novelH), gapsWithTiers: gaps(allH), lastNovel, events };
const dir = 'CLAUDE_REVIEW/league-system/simulations/research-retention-out';
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/novelty-${strategy}-${profile}-s${seed}.json`, JSON.stringify(out, null, 1));
console.log(`${strategy} ${profile} s${seed}: ${events.length} events; last novel @ ${lastNovel.at(-1)?.h} h (${lastNovel.at(-1)?.text})`);
console.log(' doubles/trebles:', doubles, trebles, ' sport:', sportByWindow.map(x => `${x.window}: ${x.seasonsWithAChange}/${x.seasons} seasons w/ change, R${x.relegations}`).join(' | '));
console.log(' novel-only gaps:', out.gapsNovelOnly.map(x => `${x.window}: n=${x.events} max=${x.maxGapH}h`).join(' | '));
console.log(' with tiers    :', out.gapsWithTiers.map(x => `${x.window}: n=${x.events} max=${x.maxGapH}h`).join(' | '));
