// 3.0 prototype (flag manager.prototype): test button "jump to stadium and fan shop", so the owner can
// try the merchandise stalls without playing ~3 hours first. Plays the club forward with the headless
// autopilot (plus pocket money and a strong Children coach) until the stadium, the fan shop and league
// football exist, then stocks the stalls. Test builds only: the card shows it only with the flag.
import { act, advance, expectedDemand, leagueEligibility, moneyMult, type Game } from './engine';
import { autopilot } from './sim';

export function managerTestJump(start: Game, maxMinutes = 4000): Game {
  let g = advance(start, 0);
  if (!g.mgr) return start;
  g = { ...g, mgr: { ...g.mgr, coach: Math.max(g.mgr.coach, 6) } };
  // Far enough that the stalls really sell: merchandise demand is tiny until a few hundred fans
  // come (a few shirts per matchday).
  const done = (x: Game) => x.stadiumOwned && x.stadium.shop > 0 && leagueEligibility(x).eligible && expectedDemand(x, 'shirt') >= 3;
  for (let i = 0; i < maxMinutes && !done(g); i++) {
    g = autopilot({ ...g, cash: g.cash + 40 * moneyMult(g) });
    g = advance(g, 60);
  }
  // Tidy up (room for the squad, promotions) so the test club does not start over capacity.
  for (let i = 0; i < 20; i++) g = autopilot({ ...g, cash: g.cash + 200 * moneyMult(g) });
  if (g.stadiumOwned && g.stadium.shop <= 0) g = act({ ...g, cash: g.cash + 10_000 }, { type: 'stadium', key: 'shop' }).game;
  g = act({ ...g, cash: g.cash + 2_000 * moneyMult(g) }, { type: 'refill' }).game;
  // Enough left to hire the three sellers and try a coach upgrade.
  return { ...g, cash: g.cash + 250 * moneyMult(g) };
}
