// Round 3, track A2 (League and Squad): headless checks for
//  - L3 age profile (squad.ageProfile): the certain/expected/possible counts follow the ENGINE's
//    retirement rule, checked exactly on built squads and by Monte Carlo through the real engine
//    (advance → endSeason → seasonCareers) on engine-generated squads early, mid and late;
//  - TF-A-01 youth box (squad.youthCollapse): the collapsed header carries division/position,
//    round/next match and record; the expanded view keeps the RC content; session memory only;
//  - F4 labels (league.simplified): no label breaks inside a word at 320/390 pt and font scale
//    1–1.3 (Inter Bold width estimate, headerFit.ts), plain words, short hero;
//  - TF-A-06 names (ui.nameFit): chips, tables, results and Team view fit whole words at 320/390;
//  - flags OFF: all four default OFF and every changed render path keeps its RC branch.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

let n = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); n++; };
assert.ok(!process.env.EXPO_PUBLIC_FCI_FLAGS, 'unset EXPO_PUBLIC_FCI_FLAGS before running checks');

const { createGame, ordinal, retirementChance, seniorAge } = await import('./engine');
const { simulateSeasonsCarry } = await import('./sim');
const { isFeatureEnabled } = await import('./contracts/featureFlags');
const AP = await import('../components/squadView/ageProfile');
const YS = await import('../components/squadView/youthSummary');
const LC = await import('../components/leagueCopy');
const NF = await import('../components/nameFit');
const SF = await import('../components/squadView/segFit');
const { linesNeeded } = await import('../components/headerFit');
const V = await import('./league/views');
const { DEPARTMENTS } = await import('./config');
const { NAME_POOLS } = await import('./playerNames');
const { teamIdentityFullName, teamIdentityName } = await import('./league/names');
const { poolClubLabel } = await import('./league/clubs');
type Game = ReturnType<typeof createGame>;

const WIDTHS = [320, 390] as const;
const SCALES = [1, 1.3] as const;

// --- 0. Flags default OFF ------------------------------------------------------------------------
for (const f of ['league.simplified', 'squad.youthCollapse', 'ui.nameFit', 'squad.ageProfile'] as const) ok(!isFeatureEnabled(f), `${f} OFF by default`);

// --- 1. L3: exact rule on built squads ------------------------------------------------------------
{
  const g = createGame(1_700_000_000_000);
  const from = g.config.retirementFromAge;
  const last = AP.certainAge(g);
  ok(retirementChance(g, last) === 1 && retirementChance(g, last - 1) < 1, `certain age ${last} is the first age with chance 1 (engine config)`);
  ok(retirementChance(g, from - 1) === 0 && retirementChance(g, from) > 0, `retirement possible from ${from} (engine config)`);
  const base = g.players[0];
  const mk = (id: number, age: number, retiring = false) => ({ ...base, id, department: 4, team: 0, level: 5, age, retiring });
  const ages = [g.config.seniorStartAge, from - 4, from - 3, from - 2, from - 1, from, last - 2, last - 1, last];
  g.players = [...ages.map((a, i) => mk(9000 + i, a)), mk(9100, from + 1, true)];
  const a = AP.ageProfile(g);
  const [r1, r3, r5] = a.rows;
  // k = 1: only the announced senior leaves (nobody else can announce AND leave at one season end).
  ok(r1.certain === 1 && r1.possible === 1 && Math.abs(r1.expected - 1) < 1e-12, 'within 1: announced only');
  // k = 3: ages a+1, a+2 are rolled; certain when last <= a + 2.
  const certainBy = (k: number) => ages.filter((x) => x + (k - 1) >= last).length + 1;
  const possibleBy = (k: number) => ages.filter((x) => x + (k - 1) >= from).length + 1;
  ok(r3.certain === certainBy(3) && r3.possible === possibleBy(3), `within 3: ${r3.certain} certain, ${r3.possible} possible`);
  ok(r5.certain === certainBy(5) && r5.possible === possibleBy(5), `within 5: ${r5.certain} certain, ${r5.possible} possible`);
  // Expected = sum of 1 - Π(1 - chance(age + j)), written out independently of ageProfile().
  for (const r of a.rows) {
    let e = 1;
    for (const x of ages) { let stay = 1; for (let j = 1; j < r.seasons; j++) stay *= 1 - retirementChance(g, x + j); e += 1 - stay; }
    ok(Math.abs(r.expected - e) < 1e-9, `expected within ${r.seasons} = ${e.toFixed(3)}`);
    ok(r.certain <= r.expected + 1e-9 && r.expected <= r.possible + 1e-9, `certain <= expected <= possible (${r.seasons})`);
  }
  ok(a.under === ages.filter((x) => x < from).length && a.veterans === ages.filter((x) => x >= from).length + 1 && a.oldest === last, 'age bands from engine ages');
  ok(AP.rowText(r1).includes('certain') && !AP.rowText(r1).includes('expected'), 'within 1: no "expected" wording when nothing is left to chance');
  ok(AP.rowText(r5).includes('certain') && AP.rowText(r5).includes('expected') && AP.rowText(r5).includes('up to'), 'within 5: certain, expected and maximum');
  ok(AP.ruleText(a).includes(String(from)) && AP.ruleText(a).includes(String(last)) && /real number can differ/.test(AP.ruleText(a)), 'rule text from config, honest about chance');
  // Youth players never count; an empty Senior shows nothing.
  g.players = [{ ...base, department: 2 }];
  ok(AP.ageProfile(g).seniors === 0 && AP.ageSummary(AP.ageProfile(g)) === 'No seniors yet', 'no seniors: no profile');
}

// --- 2. L3 against the real engine (Monte Carlo through endSeason/seasonCareers) -------------------
const snapshots: { label: string; g: Game }[] = [];
{
  let g = createGame(1_700_000_000_000);
  const want = new Map([[6, 'early'], [16, 'mid (all 33)'], [41, 'late']]);
  while (g.league.season < 42) {
    g = simulateSeasonsCarry(g, 1, 'manager').game;
    const label = want.get(g.league.season);
    if (label) snapshots.push({ label: `${label}, season ${g.league.season}`, g: structuredClone(g) });
  }
  ok(snapshots.length === 3, 'engine-generated squads at early, mid and late seasons');
}
const TRIALS = 30;
for (const { label, g } of snapshots) {
  const prof = AP.ageProfile(g);
  const ids = g.players.filter((p) => p.department === 4).map((p) => p.id);
  ok(ids.length > 0 && prof.seniors === ids.length, `${label}: ${ids.length} seniors`);
  const left: Record<number, number[]> = { 1: [], 3: [], 5: [] };
  for (let t = 0; t < TRIALS; t++) {
    let s = structuredClone(g);
    s.rng = (0x9e3779b9 * (t + 1)) >>> 0;
    const start = s.league.season;
    for (const k of [1, 3, 5] as const) {
      // 'manager' keeps the Senior league playing (idle can pause it below the minimum squad); it never
      // sells or releases, so an original senior who is gone has retired (seasonCareers).
      s = simulateSeasonsCarry(s, k - (s.league.season - start), 'manager').game;
      assert.equal(s.league.season - start, k, `${label}: ${k} senior seasons played`);
      const still = new Set(s.players.filter((p) => p.department === 4).map((p) => p.id));
      left[k].push(ids.filter((id) => !still.has(id)).length);
    }
  }
  for (const r of prof.rows) {
    const obs = left[r.seasons];
    const min = Math.min(...obs), max = Math.max(...obs), mean = obs.reduce((a, b) => a + b, 0) / obs.length;
    ok(min >= r.certain, `${label}, ${r.seasons}: certain ${r.certain} <= every run (min ${min})`);
    ok(max <= r.possible, `${label}, ${r.seasons}: every run <= possible ${r.possible} (max ${max})`);
    // Variance of a sum of independent Bernoulli leaves <= expected; 4 standard errors + 0.25.
    const se = Math.sqrt(Math.max(r.expected - r.certain, 0.01) / TRIALS);
    ok(Math.abs(mean - r.expected) <= 4 * se + 0.25, `${label}, ${r.seasons}: mean ${mean.toFixed(2)} ≈ expected ${r.expected.toFixed(2)}`);
  }
  ok(!AP.ageSummaryA11y(prof).includes('≈') && (AP.ageSummary(prof).includes('≈') ? AP.ageSummaryA11y(prof).includes('about ') : true), `${label}: VoiceOver summary says "about", not "≈"`);
  console.log(`L3 ${label}: ${prof.rows.map((r) => `${r.seasons}s ${r.certain}/${r.expected.toFixed(2)}/${r.possible}`).join(' · ')}; ages ${g.players.filter((p) => p.department === 4).map((p) => seniorAge(g, p)).join(',')}`);
}

// --- 3. TF-A-01: collapsed youth box ---------------------------------------------------------------
{
  const late = snapshots[2].g;
  let checked = 0;
  for (let d = 0; d < 4; d++) {
    const v = V.departmentLeague(late, d);
    if (!v) continue;
    const s = YS.youthSummary(v);
    const ladder = v.teams.filter((t) => !t.development);
    const reg = ladder.filter((t) => t.registered);
    for (const t of reg) {
      ok(s.standing.includes(`${t.role && t.role !== 'Dev' ? t.role : t.display} ${t.pos ? ordinal(t.pos) : '–'} in Div ${t.div}`), `dept ${d}: ${t.role} position and division in header`);
      ok(s.a11y.includes(t.name), `dept ${d}: VoiceOver reads the full name ${t.name}`);
    }
    ok(s.next.startsWith(`Round ${Math.min(v.round + 1, v.rounds)} of ${v.rounds}`), `dept ${d}: round in header`);
    const nx = v.tables.find((t) => t.next)?.next;
    if (nx) ok(s.next.includes(nx.opponent), `dept ${d}: next opponent in header`);
    let w = 0, dr = 0, l = 0;
    for (const tb of v.tables) { const team = ladder.find((t) => t.id === tb.teamId); const own = tb.rows.find((r) => r.own && (!team || r.name === team.display)); if (own) { w += own.w; dr += own.d; l += own.l; } }
    ok(s.record === (w + dr + l ? `Season ${w}W ${dr}D ${l}L` : 'No league matches yet'), `dept ${d}: record ${s.record}`);
    ok(s.kicker === YS.youthKicker(v) && !/ROUND/.test(s.kicker), `dept ${d}: one-line kicker without the round (the round is on the next line)`);
    // Review A2 #4: season and round for VoiceOver, collapsed and open.
    const season = YS.youthSeasonA11y(v);
    ok(season.includes(`Season ${v.season}`) || (v.seasonText !== undefined && season === v.seasonText.replace(/ · /g, ', ')), `dept ${d}: season in the VoiceOver text (${season})`);
    ok(/Round \d+/.test(season), `dept ${d}: round in the VoiceOver season text`);
    ok(s.a11y.includes(season) && YS.youthOpenA11y(v).includes(season) && YS.youthOpenA11y(v).startsWith(`${v.league}, ${v.format}, `), `dept ${d}: collapsed and open labels carry league, format, season and round`);
    // Compact: kicker + 3 short lines (the RC box is a header + one card per ladder team).
    ok([s.standing, s.next, s.record].every((x) => x.length <= 90), `dept ${d}: compact lines`);
    checked++;
  }
  ok(checked >= 2, `${checked} youth departments summarised`);
  ok(YS.youthBoxOpen(1) === false, 'collapsed by default');
  YS.setYouthBoxOpen(1, true);
  ok(YS.youthBoxOpen(1) && !YS.youthBoxOpen(2), 'open state per department, in memory');
  YS.setYouthBoxOpen(1, false);
  const src = readFileSync('components/DepartmentLeague.tsx', 'utf8');
  ok(src.includes("const open = !collapse || youthBoxOpen(d);") && src.includes('{open && <View style={{ flexDirection: \'row\', flexWrap: \'wrap\', gap: 8 }}>'),
    'expanded (or flag OFF) renders the RC ladder grid unchanged; collapsed hides it');
  ok(src.includes("accessibilityState={{ expanded: false }}") && src.includes('accessibilityHint="Shows every team of this league"') && src.includes('▸') && src.includes('▾'),
    'chevron and VoiceOver hint/state on the box');
  ok(!/setItem|AsyncStorage|persist/.test(readFileSync('components/squadView/youthSummary.ts', 'utf8')), 'no save field for the open state');
  // Review A2 #4: open box keeps the heading role on the team count; only the chevron is the button.
  const head = src.slice(src.indexOf('const heroHead = '), src.indexOf('return (', src.indexOf('const heroHead = ')));
  ok(/accessibilityRole="header"[^>]*>\s*\{v\.teams\.length\}/.test(head), 'heroHead: the team-count line is a header');
  const openBranch = src.slice(src.indexOf(') : collapse ? ('), src.indexOf(') : heroHead()}'));
  ok(/<View [^>]*>\s*\{heroHead\(true\)\}\s*<Pressable[^>]*accessibilityState=\{\{ expanded: true \}\}/.test(openBranch.replace(/\/\/[^\n]*\n/g, '')) && openBranch.includes('accessibilityLabel={youthOpenA11y(v)}') && openBranch.includes('minWidth: 44, minHeight: 44'),
    'open box: heroHead outside the fold button (44 pt), label with season and round');
}

// --- 4. F4: labels never break inside a word -------------------------------------------------------
for (const spec of LC.LABEL_SPECS) {
  for (const w of WIDTHS) for (const sc of SCALES) for (const text of spec.texts) {
    const lines = linesNeeded(text, spec.size * sc, spec.room(w), spec.letterSpacing);
    ok(lines <= spec.maxLines, `${spec.where}: "${text}" at ${w} pt ×${sc} needs ${lines} line(s)`);
  }
}
// The RC "COOLDOWN" label in its 72 pt column (fs(10) → 12 with typography, letter spacing 1) breaks.
ok(linesNeeded('COOLDOWN', 12, 72, 1) === Infinity, 'RC COOLDOWN column cannot hold the word at 12 pt (the bug); the label now has its own line');
// Segmented controls: fill when every label fits, otherwise scroll; never clipped.
for (const w of WIDTHS) for (const sc of SCALES) {
  const labels = ['Children', 'Youth', 'Talent', 'Academy', 'Senior'];
  const mode = SF.segLayout(labels, w - 28, sc);
  if (mode === 'fill') {
    const share = (w - 28 - 6 - 8 * 4) / 5;
    ok(labels.every((l) => NF.fitsLine(l, 12 * sc, share)), `department tabs fill at ${w} ×${sc}`);
  } else ok(true, `department tabs scroll sideways at ${w} ×${sc}`);
  if (sc === 1) ok(SF.segLayout(['A · Div 12', 'B · Div 12', 'C · Div 12'], w - 58, sc) === 'fill', `short table tabs fill at ${w} ×${sc}`);
}
ok(SF.segLayout(['Children', 'Youth', 'Talent', 'Academy', 'Senior'], 390 - 28, 1) === 'fill', 'department tabs look like the RC Seg on a 390 pt phone');
// Plain words for every playoff / walkover / reserve text the league can produce.
{
  const texts: string[] = [];
  for (const { g } of snapshots) {
    for (let d = 0; d < 4; d++) {
      const p = V.ladderPlayoffView(g, d);
      if (p?.last) texts.push(p.last.text);
      if (p?.fixture) texts.push(typeof p.fixture === 'string' ? p.fixture : p.fixture.text);
      for (const cd of p?.cooldowns ?? []) texts.push(cd.text);
      const v = V.departmentLeague(g, d);
      for (const t of v?.teams ?? []) texts.push(t.ambition, t.status);
    }
    for (const t of g.ls?.teams ?? []) { const td = V.teamDetail(g, t.id); if (td) texts.push(...td.honours.map((h) => h.text), ...td.events.map((e) => e.text), td.ambition ?? ''); }
  }
  texts.push('Ladder Playoff: Harbourside Youth Kestrels beat Frostwick Youth Wagtails 2–1 and take the ladder place', 'W/O risk', 'Win the Development group to reach the Ladder Playoff');
  for (const t of texts) ok(!/Ladder Playoff|ladder place|W\/O/.test(LC.plainLeague(t)), `plain: ${LC.plainLeague(t).slice(0, 60)}`);
  ok(LC.plainLeague('Ladder Playoff: A beat B 2–1 and take the ladder place') === 'League spot playoff: A beat B 2–1 and take the league spot', 'playoff wording');
  ok(LC.waitText('Frostwick Youth Wagtails', 'Can challenge again in 2 youth seasons') === 'Frostwick Youth Wagtails can play the playoff again in 2 youth seasons', 'cooldown wording');
}
// Hero: short status headline, never the record sentence; the record is one highlight line.
for (const { label, g } of snapshots) {
  const results = V.hubForGame(g, 'all', new Set()).results;
  const moments = { firsts: [], records: ['Local League record: most points in a season · Meadowcross Children Pioneers 25 pts'] };
  const first = results[0];
  const h = LC.heroLines({ results, moments, risks: V.walkoverRisks(g), goal: first && first.teamId > 0 ? V.teamDetail(g, first.teamId)?.ambition ?? null : null });
  ok(h.headline !== null && !/record/i.test(h.headline) && h.headline.length <= 70, `${label}: hero headline "${h.headline}"`);
  ok(h.highlight === 'New record: most points in a season · Meadowcross Children Pioneers 25 pts', `${label}: record as one highlight line`);
  ok(h.goal === null || !/Ladder Playoff/.test(h.goal), `${label}: next goal in plain words`);
}

// --- 5. TF-A-06: names at 320 and 390 pt ----------------------------------------------------------
{
  // Review A2 #7 + owner: ONE short-title scheme for every club team (stack title, role chip,
  // VoiceOver): department + this season's letter, Development teams included ("Youth D").
  ok(NF.teamShortTitle('Youth A') === 'Youth A' && NF.slotLetter('Youth D') === 'D' && NF.devChipText('Youth D') === 'D · Dev', 'scheme: "Youth A", Development chip "D · Dev"');
  ok(NF.teamA11yName('Oldwharf Youth Oaks', 'Youth D', true) === 'Oldwharf Youth Oaks, Youth D, Development League' && NF.teamA11yName('Oldwharf Youth Oaks', 'Youth A', false) === 'Oldwharf Youth Oaks, Youth A', 'scheme: VoiceOver = full name, short title (, Development League)');
  let devSeen = 0;
  for (const { label, g } of snapshots) {
    for (const dept of V.teamOverview(g)) {
      const teams = [...dept.ladder, ...(dept.dev?.teams ?? [])].filter((t) => t.id > 0 && t.slot !== 'Senior');
      const titles = teams.map((t) => NF.teamShortTitle(V.teamDetail(g, t.id)!.slot));
      for (const [i, t] of teams.entries()) {
        const word = DEPARTMENTS[V.teamDetail(g, t.id)!.d];
        ok(titles[i] !== word && titles[i].startsWith(`${word} `) && /^[A-Z]+$/.test(NF.slotLetter(titles[i])), `${label}: "${titles[i]}" = department + letter, never "${word}" alone`);
        if (t.role === 'Dev') { devSeen++; ok(NF.devChipText(t.slot) === `${NF.slotLetter(t.slot)} · Dev`, `${label}: Development chip ${NF.devChipText(t.slot)}`); }
        else ok(t.role === NF.slotLetter(t.slot), `${label}: ladder chip letter ${t.role} matches title ${titles[i]}`);
      }
      ok(new Set(titles).size === titles.length, `${label}: short titles unique within the department (${titles.join(', ')})`);
    }
  }
  ok(devSeen > 0, `Development teams covered by the scheme (${devSeen})`);
  // Longest player names per pool (given × family, two families for Spanish), as the engine builds them.
  const longest = (xs: readonly string[]) => [...xs].sort((a, b) => b.length - a.length).slice(0, 3);
  const players: { name: string; nationality: string }[] = [];
  for (const p of NAME_POOLS) for (const gv of longest(p.given)) for (const f of longest(p.family)) {
    const fam = p.twoFamilies ? `${f} ${longest(p.family).find((x) => x !== f)}` : f;
    players.push({ name: p.familyFirst ? `${fam} ${gv}` : `${gv} ${fam}`, nationality: p.country });
  }
  players.push({ name: 'Valdemar Thomsen', nationality: 'DK' });
  for (const sc of [1, 1.3]) for (const p of players) {
    const fit = NF.chipTitleFit(`Train ${p.name}`, p, sc);
    ok(!fit.text.includes('…') && linesNeeded(fit.text, 12 * sc, NF.CHIP_TITLE.maxWidth) <= fit.lines, `chip "${fit.text}" ×${sc} in ${fit.lines} line(s)`);
  }
  ok(NF.chipTitleFit('Train Valdemar Thomsen', { name: 'Valdemar Thomsen', nationality: 'DK' }).text === 'Train V. Thomsen', 'Train V. Thomsen');
  ok(NF.shortPersonName('Tanaka Hiroshi', 'JP') === 'Tanaka H.' && NF.shortPersonName('Felipe Rodríguez Medina', 'ES') === 'F. Rodríguez Medina', 'family-first and two-family short forms');
  ok(NF.chipTitleFit('Sign player', null).text === 'Sign player', 'short labels unchanged');
  // Every permanent team name (40 places × 30 nicknames, every department) and pool opponents.
  const ls = { seed: 1 };
  const full = new Set<string>(), short = new Set<string>();
  for (let id = 1; id <= 1200; id++) for (let d = 0; d < 4; d++) { full.add(teamIdentityFullName(ls, { id, d })!); short.add(teamIdentityName(ls, { id, d })!); }
  for (let i = 0; i < 400; i++) for (let d = 0; d < 4; d++) full.add(poolClubLabel(7, i, d));
  ok(full.size > 4000, `${full.size} table names`);
  for (const w of WIDTHS) for (const sc of SCALES) {
    for (const compact of [true, false]) {
      const layout = NF.tableLayout([...full], w, sc, compact);
      const room = layout === 'stacked' ? NF.NAME_ROOM.tableStacked(w) : NF.NAME_ROOM.table(w, compact);
      const bad = [...full].filter((nm) => !NF.fitName(nm, 13, room, sc).fits);
      ok(bad.length === 0, `${compact ? 'compact' : 'full'} table at ${w} ×${sc} (${layout}): every name whole in <= 2 lines at >= 12 pt${bad.length ? `; not: ${bad.slice(0, 3).join(', ')}` : ''}`);
    }
    const badR = [...short].filter((nm) => [false, true].some((dev) => !NF.fitName(nm, 15, NF.NAME_ROOM.result(w, dev), sc, 3).fits && !NF.fitName(nm, 15, NF.NAME_ROOM.resultAbove(w), sc).fits));
    ok(badR.length === 0, `result rows at ${w} ×${sc}: every team name whole (beside the score in <= 3 lines, or above it)${badR.length ? `; not: ${badR.slice(0, 3).join(', ')}` : ''}`);
    const badO = [...short].filter((nm) => !NF.fitName(nm, 15, NF.NAME_ROOM.overview(w, true), sc, 3).fits || !NF.fitName(nm, 15, NF.NAME_ROOM.overview(w, false), sc, 2).fits);
    ok(badO.length === 0, `Team view rows at ${w} ×${sc}: every team name whole${badO.length ? `; not: ${badO.slice(0, 3).join(", ")} (room ${NF.NAME_ROOM.overview(w, true)}, extra ${NF.DEV_CHIP_EXTRA})` : ""}`);
  }
  ok(NF.tableLayout([...full], 390, 1, true) === 'inline', 'compact tables keep names beside the numbers on a 390 pt phone');
  ok(NF.teamTabLabel('A', 3, 'Frostwick Beacons · Div 3') === 'A · Div 3' && NF.teamTabLabel(null, 3, 'X · Div 3') === 'X · Div 3', 'short table tabs');
}

// --- 6. Flags OFF: the RC branches are still there ------------------------------------------------
{
  const read = (f: string) => readFileSync(f, 'utf8');
  const league = read('components/league.tsx'), dept = read('components/DepartmentLeague.tsx'), hub = read('app/(tabs)/league.tsx');
  const team = read('app/team/[id].tsx'), squad = read('app/(tabs)/squad.tsx'), ui = read('components/ui.tsx'), ov = read('components/TeamOverview.tsx');
  ok(league.includes("cooldowns.map((cd) => line(`cd-${cd.key}`, 'COOLDOWN', cd.text, cd.text))") && league.includes('if (simple) return <PlayoffLinesPlain'), 'PlayoffLines: RC column layout when league.simplified is OFF');
  ok(league.includes(">W/O</Text>}") && league.includes("numberOfLines={1}>{r.name}</Text>") && league.includes('if (layout) {'), 'ResultRow/LeagueTable: RC W/O and one-line names when OFF');
  ok(dept.includes('title={simple ? PLAYOFF_TITLE : \'Ladder Playoff\'}') && dept.includes("labels={v.tables.map((t) => t.label)} />") && dept.includes("{table.next.walkover ? (simple ? 'Walkover risk' : 'W/O')"), 'Department card: RC title, tab labels and W/O when OFF');
  ok(hub.includes('All your teams play on the same matchday, every {game.config.matchMinutes} active minutes.') && hub.includes("{lines[0] ?? 'Sign Children players to enter the Local League'}"), 'League hero: RC text when OFF');
  ok(team.includes("title: nameFit ? shortTitle : t?.display ?? 'Team'") && team.includes("'W/O · walkover'") && team.includes('{ width: 34 }'), 'Team page: RC title, W/O and 34 pt season column when OFF');
  ok(squad.includes("labels={[...DEPARTMENTS]} />}") && squad.includes('{isLast && view === \'department\' && agesOn && <AgeProfileCard'), 'Squad: RC Seg when OFF, age card only with its flag');
  ok(ui.includes("numberOfLines={fit ? fit.lines : 1}>{fit ? fit.text : q.label}</Text>") && ui.includes('const fit = nameFit ? chipTitleFit('), 'HUD chip: RC label when OFF (only the label part of ui.tsx changed)');
  ok(ov.includes('numberOfLines={fit ? fit.lines : 1}') && ov.includes('fontSize: fit ? fit.size : 15'), 'Team view: RC name when OFF');

  // Review A2 #1: each branch is selected by its flag. Every A2 flag variable in these files is
  // declared exactly as `const <var> = useFeatureFlag('<flag>')`, never assigned again, with the
  // expected number of reads per file (a hard-coded `true` or a dropped read fails here).
  const FLAG_OF = { simple: 'league.simplified', collapse: 'squad.youthCollapse', nameFit: 'ui.nameFit', agesOn: 'squad.ageProfile' } as const;
  const READS: Record<string, Partial<Record<keyof typeof FLAG_OF, number>>> = {
    'app/(tabs)/league.tsx': { simple: 2 },
    'components/league.tsx': { simple: 2, nameFit: 3 },
    'components/DepartmentLeague.tsx': { collapse: 1, simple: 1, nameFit: 1 },
    'app/team/[id].tsx': { simple: 1, nameFit: 1 },
    'app/(tabs)/squad.tsx': { simple: 1, nameFit: 1, agesOn: 1 },
    'components/TeamOverview.tsx': { nameFit: 1 },
    'components/ui.tsx': { nameFit: 1 },
  };
  for (const [file, want] of Object.entries(READS)) {
    const text = read(file);
    for (const v of Object.keys(FLAG_OF) as (keyof typeof FLAG_OF)[]) {
      const decls = [...text.matchAll(new RegExp(`\\b(?:const|let|var)\\s+${v}\\s*=\\s*([^;\\n]*)`, 'g'))].map((m) => m[1].trim());
      ok(decls.length === (want[v] ?? 0), `${file}: ${want[v] ?? 0} declaration(s) of ${v} (found ${decls.length})`);
      for (const d of decls) ok(d === `useFeatureFlag('${FLAG_OF[v]}')`, `${file}: ${v} = useFeatureFlag('${FLAG_OF[v]}') (found "${d}")`);
      ok(!new RegExp(`(^|[^\\w.=!<>])${v}\\s*=[^=>{]`, 'm').test(text.replace(new RegExp(`\\b(?:const|let|var)\\s+${v}\\s*=`, 'g'), '')), `${file}: ${v} is never reassigned`);
    }
  }
  // Review A2 #1: VoiceOver keeps the full names behind every shortened label.
  ok(dept.includes('labels={tabs.map((t) => t.short)} a11yLabels={tabs.map((t) => t.full)}') && dept.includes('a11y: tabs[i].full'), 'table tabs: short label shown, full name read (FitSeg and DeptChips)');
  ok(read('components/squadView/FitSeg.tsx').includes('accessibilityLabel={a11yLabels?.[i] ?? labels[i]}'), 'FitSeg: tabs read their a11y label');
  ok(ui.includes('accessibilityLabel={`${q.label}, ${q.cost ? moneyA11y(q.cost) : q.sub}`}'), 'HUD chip: VoiceOver reads the full RC label, not the short name');
  ok(ov.includes('accessibilityLabel={`${nameFit && t.role ? teamA11yName(t.full, t.slot, t.role === \'Dev\') : `${t.full}${t.role ?'), 'Team view: VoiceOver reads the full team name (RC text when OFF)');
  ok(/accessible accessibilityLabel=\{r\.a11y\}/.test(league) && (league.match(/accessibilityLabel=\{r\.a11y\}/g) ?? []).length >= 3, 'LeagueTable rows (inline, stacked, RC): full-row a11y label');
  // Review A2 #3: both heroes show the same matchday + season/round kicker (E's wording), visually and for VoiceOver.
  ok(hub.includes('<View testID="hub-kicker">{heroKicker}</View>') && (hub.match(/\{heroKicker\}/g) ?? []).length === 2
    && hub.includes('accessibilityLabel={kicker.a11y(`Matchday ${nextMd} · `, hubSeasonLabels(game))}'), 'F4 hero keeps MATCHDAY N and the season/round (shared kicker)');
  // Owner: the short-title scheme is wired everywhere a club team is titled.
  ok(team.includes('const shortTitle = t ? teamShortTitle(t.slot) : \'Team\';') && team.includes('teamA11yName(t.name, t.slot, t.role === \'Dev\')') && team.includes('<RoleChip role={t.role} slot={t.slot} onDark />'), 'Team page: short title, chip and VoiceOver use the scheme');
  ok(ov.includes('<RoleChip role={t.role} slot={t.slot} />') && ov.includes('teamA11yName(t.full, t.slot, t.role === \'Dev\')'), 'Team view: chip and VoiceOver use the scheme');
  ok((dept.match(/<RoleChip role=\{t\.role\} slot=\{slotName\(t\)\}/g) ?? []).length === 2 && (dept.match(/teamA11yName\(t\.name, slotName\(t\), (true|false)\)/g) ?? []).length === 2, 'Department card: ladder and Development rows use the scheme');
  ok(league.includes('<RoleChip role={r.role} slot={slotName(r)} />') && league.includes('const text = nameFit && dev && slot ? devChipText(slot) : role;') && league.includes('}}>{text}</Text>'), 'Result rows: Development chip "D · Dev" with the flag, RC "Dev" without');
  ok(!/<RoleChip role=\{[^}]+\}( onDark)? \/>/.test([team, ov, dept, league].join('\n')), 'every RoleChip gets the slot');
  // Review A2 #6: scrolling tabs reveal the selected tab.
  const seg = read('components/squadView/FitSeg.tsx');
  ok(seg.includes('useEffect(reveal, [value, mode])') && seg.includes('scroller.current?.scrollTo('), 'FitSeg: the selected tab is scrolled into view');
  // Review A2 #5: no "≈" in the age card's VoiceOver label.
  ok(read('components/squadView/AgeProfileCard.tsx').includes('${ageSummaryA11y(a)}'), 'age card: a11y summary says "about"');
}

console.log(`league-squad-r3: ${n} checks ok`);
