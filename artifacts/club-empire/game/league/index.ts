// Youth league system (L1-a: technical core, no UI). See CLAUDE_REVIEW/league-system/.
export * from './types';
export * from './config';
export { hashInts, stream, poisson } from './rng';
export { addDevSummary, applyResult, emptyArchive, emptyRecords, reachMilestone } from './archive';
export { CURRENT_POOL_VERSION, NAME_BLOCKS, poolClubColor, poolClubFactor, poolClubLabel, poolClubName, poolSize, blockFingerprint } from './clubs';
export { boosts, expectedGoals, ladder, playerRating, strengthInputs, teamStrength, type StrengthInputs } from './strength';
export {
  activeTeam, activeTeams, allocate, assignTiers, relabel, seasonEvent, type SeniorMatch, groupPoolStrength, playoffEligible, teamAmbition, tierOf, type TeamAmbition, type AmbitionContext, cloneLeague, createLeague, endSeason, leagueOrder, leagueSeed, matchdayContext, memberName,
  pairings, playMatchdayInPlace, points, poolStrength, pruneDissolved, registeredIds, rowOf, standings, startSeason, syncSenior, syncTeams, teamLetter,
} from './core';
export {
  discardQuarantinedLeague, LS_MIGRATIONS, migrateLeague, migrateLeagueOnLoad, migrateRevision, repairLeague,
  restoreQuarantinedLeague, salvageMilestones, validateLeague, type LeagueLoadStatus, type LsMigration,
} from './migrate';
export { cloneSharingLeague, leagueStep, leagueSyncSlots, playMatchdays } from './hook';
export { leagueFromOldSave, leagueMilestoneReached, pendingLeagueMilestones, settleLeagueMilestones } from './milestones';
export {
  careerTotals, closeScorerSeason, creditMatch, isHomegrown, pathMask, reconcileCareers, retireMissing, scorerKey, seasonTopScorer, seniorScorerKey, syncCareers, teamOfPlayers,
} from './careers';
export { clubFirsts, clubMilestones, seasonHonours, type ClubFirst, type SeasonHonour } from './view';
export { REPLACED_WORDS, teamIdentityFullName, teamIdentityName, teamNameFingerprint, teamNameParts } from './names';
