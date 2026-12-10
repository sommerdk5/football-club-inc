--!strict
-- Multiplayer rating (Decisions 42, 47). Post-alpha feature; the pure maths is here early so it
-- can be reviewed and tested.
--
-- A free-for-all of n players is scored as n(n-1)/2 pairwise Elo games: finishing ahead of
-- someone counts as a win against them, a shared placement as a draw. Each player's delta is
-- K/(n-1) * sum(actual - expected), so a 10-player match moves rating about as much as a 1v1,
-- while placement, opponent count and opponent rating all matter.
--
-- Anti-manipulation inputs (brief §12):
--   * repeatFactor (0..1) – supplied by the caller from match history: lower when the same
--     group keeps playing each other (friends farming, rematch chains).
--   * Bots never take part; leavers are already placed last by Match.
-- A full anti-collusion design needs the owner's sign-off (see docs/DECISION_LOG.md Q-RANK).
local Rating = {}

Rating.DEFAULT = 1000
Rating.K = 32
Rating.K_PROVISIONAL = 48
Rating.PROVISIONAL_MATCHES = 20

export type Entry = {
	id: string,
	rating: number,
	placement: number,
	matchesPlayed: number?,
	repeatFactor: number?,
}

function Rating.expected(ra: number, rb: number): number
	return 1 / (1 + 10 ^ ((rb - ra) / 400))
end

function Rating.compute(entries: { Entry }): { [string]: number }
	local n = #entries
	local deltas: { [string]: number } = {}
	if n < 2 then
		for _, e in entries do
			deltas[e.id] = 0
		end
		return deltas
	end
	for _, a in entries do
		local sum = 0
		for _, b in entries do
			if a ~= b then
				local actual = if a.placement < b.placement then 1 elseif a.placement == b.placement then 0.5 else 0
				sum += actual - Rating.expected(a.rating, b.rating)
			end
		end
		local k = if (a.matchesPlayed or 0) < Rating.PROVISIONAL_MATCHES then Rating.K_PROVISIONAL else Rating.K
		local factor = math.clamp(a.repeatFactor or 1, 0, 1)
		deltas[a.id] = math.floor(k / (n - 1) * sum * factor + 0.5)
	end
	return deltas
end

-- Diminishing returns when the same opponents meet repeatedly. `recentOpponentSets` holds the
-- sorted opponent-id strings of the player's last matches (most recent first).
function Rating.repeatFactor(opponentKey: string, recentOpponentSets: { string }): number
	local repeats = 0
	for i = 1, math.min(#recentOpponentSets, 10) do
		if recentOpponentSets[i] == opponentKey then
			repeats += 1
		end
	end
	return 1 / (1 + repeats)
end

-- Guard for the post-alpha rating hook: may this match's results (Match.buildResults shape, with
-- `ranked` set) move anyone's rating? Only ranked matches (Match.isRankedLineup: 2+ humans, no AI,
-- O-4) with no bot entry and at least two placed players. Aborted / unplaced players are excluded
-- by the caller (no placement). Defensive on purpose: a bot entry makes the whole match unrated.
function Rating.isRatedMatch(results: any): boolean
	if type(results) ~= "table" or results.ranked ~= true or type(results.players) ~= "table" then
		return false
	end
	local placed = 0
	for _, p in results.players do
		if type(p) ~= "table" or p.isBot then
			return false
		end
		if type(p.placement) == "number" then
			placed += 1
		end
	end
	return placed >= 2
end

-- Season soft reset (Decision 48): pull ratings halfway back towards the default.
function Rating.seasonReset(rating: number): number
	return math.floor(Rating.DEFAULT + (rating - Rating.DEFAULT) * 0.5 + 0.5)
end

return Rating
