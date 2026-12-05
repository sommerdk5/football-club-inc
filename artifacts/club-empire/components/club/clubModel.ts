// WP15: pure view models of the new Club screen (A-UX-36, A-UX-38). No React, no writes, no
// economy values of their own: every number comes from the engine or the offline settlement.
import { capacities, count, leagueEligibility, type Game, type OfflineSummary } from '../../game/engine';
import { formatMoney as money } from '../../game/money';
import type { StadiumStageView } from './stadiumStage';

export type ClubRoute = { pathname: string; params?: Record<string, string> };
export type ClubStep = { id: string; title: string; detail: string; done: boolean; action: string; route: ClubRoute };

/** "Road to league football" (same steps and order as FirstSteps.tsx), then the next stadium
 *  stage when stages are shown. */
export function clubSteps(game: Game): ClubStep[] {
  const el = leagueEligibility(game);
  const used = count(game), cap = capacities(game).total;
  return [
    { id: 'space', title: 'Training ground fits your squad', detail: `${used}/${cap} places used. Upgrade a training-ground facility to add capacity.`,
      done: used <= cap, action: 'Open Training Ground', route: { pathname: '/business', params: { tab: 'club' } } },
    { id: 'training', title: 'Train your first player', detail: 'Open Squad, pick a player and train them to level 2.',
      done: game.players.some(p => p.level >= 2), action: 'Open Squad', route: { pathname: '/squad' } },
    { id: 'stadium', title: 'Build your Senior stadium', detail: 'A one-time game-cash investment, with stands purchased separately.',
      done: game.stadiumOwned, action: 'Open stadium', route: { pathname: '/business', params: { tab: 'stadium' } } },
    { id: 'senior', title: `Build a Senior squad of ${el.minimum}`,
      detail: el.eligible ? 'Your Senior team is registered for league football.' : `${el.seniorCount}/${el.minimum} Senior players. ${el.reason}`,
      done: el.eligible, action: 'Open Squad', route: { pathname: '/squad' } },
    { id: 'match', title: 'Watch your first league result',
      detail: el.eligible ? 'Your Senior team kicks off while the app is open.' : 'Unlocks once your Senior team is registered.',
      done: el.eligible && game.league.reports.length > 0, action: 'Open League', route: { pathname: '/league' } },
  ];
}

export type NextStepCard = { kicker: string; title: string; detail: string; action: string; route: ClubRoute; progress: { done: number; total: number } | null };

/** The one next-step card: the first open guide step, else the next stadium stage, else null. */
export function nextStepCard(game: Game, stage: StadiumStageView | null): NextStepCard | null {
  const steps = clubSteps(game);
  const open = steps.find(s => !s.done);
  const done = steps.filter(s => s.done).length;
  if (open) return { kicker: `Road to league football · ${done}/${steps.length}`, title: open.title, detail: open.detail, action: open.action, route: open.route, progress: { done, total: steps.length } };
  if (stage?.next?.reachable) {
    return { kicker: `Stadium · stage ${stage.stage} of 6`, title: `Next: ${stage.next.name}`, detail: stage.next.hint, action: 'Open stadium', route: { pathname: '/business', params: { tab: 'stadium' } }, progress: null };
  }
  return null;
}

/**
 * "Since you left" (A-UX-36/38): only what really happened while away. Offline time never plays
 * matches or seasons (A-INV-01), so there is no match line, and lines with nothing to say are left
 * out instead of showing zeros.
 */
export function sinceYouLeft(s: OfflineSummary, timeSource: string, fmtDuration: (seconds: number) => string): { title: string; lines: string[]; amount: string } {
  const lines = [`Time counted: ${fmtDuration(s.seconds)} of ${fmtDuration(s.elapsedSeconds)} away.`];
  if (s.income > 0 || s.expenses > 0) lines.push(`Income ${money(s.income)} · Operating costs ${money(s.expenses)}`);
  if (s.recruited > 0) lines.push(`New players: ${s.recruited} · Recruitment cost ${money(s.recruitmentCost)}`);
  if (s.waived > 0) lines.push(`Offline costs never push cash below zero: ${money(s.waived)} was waived.`);
  if (s.discardedSeconds > 0) lines.push('The 2-hour limit was reached. Remaining time gives no income, costs or recruits.');
  if (s.clockChanged) lines.push('The clock moved backwards. Previously settled time was not counted again.');
  lines.push(`${timeSource === 'server' ? 'Time checked with the server.' : 'No server time available; using the device clock.'} No matches or seasons run offline.`);
  return { title: 'Since you left', lines, amount: money(s.amount) };
}
