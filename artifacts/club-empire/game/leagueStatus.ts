import { canPromote, leagueEligibility, type Game } from './engine';
import { PRE_SEASON_DETAIL, seniorStarted } from './calendar';
import { clubCalendarOn } from './calendarFlags';

/**
 * Copy for the League screen while no matches can be played. A club that has
 * already played league football (for example when retirements took the senior
 * squad below 11) is shown as *paused* with its current season and how to
 * resume, not as a club that never registered. Display only: league rules are
 * unchanged.
 */
export type LeagueHold = {
  paused: boolean;
  kicker: string;
  title: string;
  detail: string;
  /** What to do next, in order. */
  fix: string;
  action: string;
};

export function leagueHold(g: Game): LeagueHold {
  const L = g.league, el = leagueEligibility(g);
  const paused = L.reports.length > 0 || L.history.length > 0 || L.table.some(r => r.p > 0);
  if (!paused) {
    return {
      paused, kicker: `NOT YET REGISTERED · DIV ${L.division}`, title: 'Build your Senior team', detail: el.reason,
      fix: el.reason, action: 'Develop players in Squad',
    };
  }
  const entry = g.config.promotion[3];
  const ready = g.players.filter(p => p.department === 3 && canPromote(g, p)).length;
  const academy = g.players.filter(p => p.department === 3).length;
  const fix = el.shortfall > 0
    ? ready >= el.shortfall
      ? `Promote ${el.shortfall} of your ${ready} ready Academy player${ready === 1 ? '' : 's'} to Senior in Squad.`
      : ready > 0
        ? `Promote your ${ready} ready Academy player${ready === 1 ? '' : 's'} to Senior in Squad, then train ${el.shortfall - ready} more Academy player${el.shortfall - ready === 1 ? '' : 's'} to level ${entry} and promote them.`
        : academy > 0
          ? `Train ${el.shortfall} Academy player${el.shortfall === 1 ? '' : 's'} to level ${entry} and promote them to Senior in Squad.`
          : `Develop players up to the Academy, train them to level ${entry} and promote them to Senior in Squad.`
    : el.reason;
  // WP05 S3 (calendar.clubCalendar): before the first senior match there is no season 1 round 1 yet.
  const preSeason = clubCalendarOn() && !seniorStarted(g);
  const detail = preSeason
    ? `${PRE_SEASON_DETAIL}: ${el.shortfall > 0 ? `${el.minimum} Senior players (${el.seniorCount}/${el.minimum} now).` : el.reason}`
    : el.shortfall > 0
    ? `Matches are paused until you have ${el.minimum} Senior players (${el.seniorCount}/${el.minimum} now). Retirements can take the squad below ${el.minimum}. Your season and standings are kept and resume from round ${L.round + 1} as soon as ${el.minimum} seniors are available.`
    : `Matches are paused: ${el.reason} Your season and standings are kept and resume from round ${L.round + 1} once this is fixed.`;
  return {
    paused,
    kicker: preSeason ? 'LEAGUE PAUSED · PRE-SEASON' : `LEAGUE PAUSED · DIV ${L.division} · SEASON ${L.season} · ROUND ${L.round + 1}/${g.config.matchesPerSeason}`,
    title: el.shortfall > 0 ? `Matches paused: ${el.shortfall} Senior player${el.shortfall === 1 ? '' : 's'} short` : 'Matches paused',
    detail, fix,
    action: el.shortfall > 0 ? 'Promote players in Squad' : 'Open Squad',
  };
}
