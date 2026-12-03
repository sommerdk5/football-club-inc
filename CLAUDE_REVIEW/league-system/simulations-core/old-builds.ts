// Real older builds open, play 3 h and re-save a save written by this build; then this build
// loads it again. Proves that no older build drops or rewrites league data (09 §4.1).
//
// The older engines are extracted from git first (they are not part of the repository):
//   for c in 292a67e 97927a4 08434d0 cff952c; do mkdir -p CLAUDE_REVIEW/league-system/simulations-core/old/$c \
//     && git archive $c artifacts/club-empire/game | tar -x -C CLAUDE_REVIEW/league-system/simulations-core/old/$c; done
//   node CLAUDE_REVIEW/league-system/simulations-core/run.mjs old-builds.ts
// 292a67e = 1.0.0, 97927a4 = 1.0.1, 08434d0 = 1.1.0, cff952c = main before the league.
import * as e100 from './old/292a67e/artifacts/club-empire/game/engine';
import * as e101 from './old/97927a4/artifacts/club-empire/game/engine';
import * as e110 from './old/08434d0/artifacts/club-empire/game/engine';
import * as eBase from './old/cff952c/artifacts/club-empire/game/engine';
import { advance, parseSave, type Game } from '../../../artifacts/club-empire/game/engine';
import { clubWith, invariants, json, playActive } from '../../../artifacts/club-empire/game/league/testSupport';

type Eng = { parseSave: (raw: string) => unknown; advance: (g: never, s: number) => unknown; act?: unknown };
const builds: [string, Eng][] = [['1.0.0 (292a67e)', e100 as unknown as Eng], ['1.0.1 (97927a4)', e101 as unknown as Eng], ['1.1.0 (08434d0)', e110 as unknown as Eng], ['main base (cff952c)', eBase as unknown as Eng]];

const saves: [string, Game][] = [];
const rich = playActive(clubWith(7, [30, 45, 45, 60, 20], { senior: true }), 37);
saves.push(['league-rich mid-season', rich]);
const withQ = parseSave(json({ ...rich, ls: 'garbage' })); // quarantined copy in lsq + fresh ls
saves.push(['with quarantine', withQ]);
saves.push(['frozen newer rev', parseSave(json({ ...rich, ls: { ...rich.ls, rev: 2, future: [1] } }))]);

for (const [bl, eng] of builds) {
  for (const [sl, g] of saves) {
    const raw = json(g);
    let out: string;
    try {
      const loaded = eng.parseSave(raw);
      const played = eng.advance(loaded as never, 3 * 3600);
      out = JSON.stringify(played);
    } catch (err) {
      console.log(`${bl} | ${sl}: REFUSED to load (${(err as Error).message.slice(0, 80)}) -> stored save untouched`);
      continue;
    }
    const o = JSON.parse(out) as Game;
    const lsSame = json(o.ls) === json(g.ls), lsqSame = json(o.lsq) === json(g.lsq);
    const claimedKept = g.claimed.filter(k => k.startsWith("ls.")).every(k => o.claimed.includes(k)) && g.claimed.some(k => k.startsWith("ls."));
    const back = parseSave(out);
    const inv = sl === 'frozen newer rev' ? [] : invariants(back);
    const again = advance(back, 600);
    console.log(`${bl} | ${sl}: ls byte-identical ${lsSame}, lsq byte-identical ${lsqSame}, ls.* claimed kept ${claimedKept}; new build catch-up: invariants ${inv.length ? inv.join(';') : 'ok'}, md ${g.ls!.cal.md}->${back.ls!.cal.md}->${again.ls!.cal.md}, seniorMirror ${g.ls!.sen}->${back.ls!.sen}`);
  }
}
