import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { withWp05Flags } from './calendarFlags';
import { WP05_SCENARIO_SEEDS, wp05Play, wp05ScenarioHashes, wp05Views } from './calendarScenario';
import { clubWith, json, playActive, withoutLeague } from './league/testSupport';

// WP05 flags OFF = RC 1.2.0, byte for byte (A-TEK-22), and flags ON change only what they may.
//
// The golden file holds the hashes of game/calendarScenario.ts bundled against the frozen RC
// 1.2.0 sources (/home/user/fci-rc120, commit 390eac2; its engine and league code equal this
// branch's base). It was produced by bundling calendarScenario.ts with esbuild and an onResolve
// plugin that maps its './engine' and './league/*' imports to the RC tree; no RC file was changed.

// A. Flags off: five seeds, four checkpoints each (pre-season, senior seasons with offline gaps
//    and reloads, senior pause, restart): full save JSON and every touched view model.
const golden = JSON.parse(readFileSync('game/fixtures/wp05-rc120-golden.json', 'utf8')) as Record<string, Record<string, string>>;
withWp05Flags('none', () => {
  for (const seed of WP05_SCENARIO_SEEDS) assert.deepEqual(wp05ScenarioHashes(seed), golden[`seed ${seed}`], `seed ${seed}: flags off = RC 1.2.0`);
});

// B. Flags on (A-FIX-23): g.rng, cash and everything outside `ls` identical to RC; inside `ls`
//    only careers, alumni and top scorers may differ (B1/B1b). No `clk` is created by WP05.
for (const seed of WP05_SCENARIO_SEEDS) {
  const off = withWp05Flags('none', () => wp05Play(seed));
  const on = withWp05Flags('all', () => wp05Play(seed));
  off.checkpoints.forEach((a, i) => {
    const b = on.checkpoints[i];
    assert.equal(json(withoutLeague(b)), json(withoutLeague(a)), `seed ${seed}/${i}: outside ls identical (rng ${a.rng}, cash ${a.cash})`);
    assert.equal(b.rng, a.rng);
    assert.equal('clk' in b, false, 'WP05 never creates the section itself');
    const strip = (g: typeof a) => { const { car: _c, alu: _a, tsc: _t, ...rest } = g.ls!; return json(rest); };
    assert.equal(strip(b), strip(a), `seed ${seed}/${i}: ls identical apart from car/alu/tsc`);
  });
}

// C. With a `clk` section (framework on) the flags still leave everything else untouched.
{
  const base = clubWith(9, [20, 25, 25, 30, 20], { senior: true }) as ReturnType<typeof clubWith> & { clk?: unknown };
  base.clk = { rev: 1 };
  const off = withWp05Flags('none', () => playActive(base, 30));
  const on = withWp05Flags(['calendar.clubCalendar', 'fix.matchCounters'], () => playActive(base, 30));
  assert.deepEqual(off.clk, { rev: 1 }, 'flags off: clk untouched');
  const rest = (g: typeof off) => { const { clk: _k, ...r } = g as typeof off & { clk?: unknown }; return json(r); };
  assert.equal(rest(on), rest(off), 'calendar/counter flags change nothing but clk');
  // Views with the flags on are computed without errors on every checkpoint.
  withWp05Flags('all', () => { for (const c of wp05Play(2).checkpoints) wp05Views(c); });
}

// D. Lint (A-FIX-04): the youth key ls.cal.season is never shown directly. In views it may only
//    be read for internal logic (RNG keys, comparisons), never interpolated into text or put in a
//    `season:` field outside the helper. App/components occurrences are the known S1/S2 lines
//    that kontrakter/wp05-ui.md moves to the formatter; any new one fails.
{
  const views = readFileSync('game/league/views.ts', 'utf8');
  const helperStart = views.indexOf('const RC_SEASONS');
  const helperEnd = views.indexOf('export const clubSeasonOfYouth');
  assert.ok(helperStart > 0 && helperEnd > helperStart, 'helper block found');
  const outside = views.slice(0, helperStart) + views.slice(helperEnd);
  const shown = outside.split('\n').map((l, i) => [i + 1, l] as const).filter(([, l]) =>
    /\$\{[^}]*cal\.season/.test(l) && !/sd\.on \?|clubCalendarOn\(\)/.test(l) || /season:\s*ls\.cal\.season\b/.test(l));
  assert.deepEqual(shown.map(([n]) => n), [], `views.ts shows ls.cal.season directly at ${shown.map(([n, l]) => `${n}: ${l.trim()}`).join(' | ')}`);
  const KNOWN_UI = new Map([['app/(tabs)/league.tsx', 2]]);
  const walk = (dir: string): string[] => readdirSync(dir).flatMap(f => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(f) ? [p] : [];
  });
  for (const file of [...walk('app'), ...walk('components'), ...walk('context')]) {
    const n = (readFileSync(file, 'utf8').match(/cal\.season/g) ?? []).length;
    assert.ok(n <= (KNOWN_UI.get(file) ?? 0), `${file}: ${n} new direct uses of ls.cal.season (use game/calendar formatters)`);
  }
}

console.log('calendar-flags-off: flags off = RC 1.2.0 for 5 seeds; flags on change only ls.car/alu/tsc and clk; lint ok');
