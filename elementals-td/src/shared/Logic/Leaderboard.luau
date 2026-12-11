--!strict
-- Leaderboard (D-LB-ALPHA, docs/alpha/15_leaderboards.md): the pure, testable part of the
-- leaderboards. No Roblox services here; LeaderboardService owns the OrderedDataStores.
--
-- Boards (display order) and the profile stat each one reads (Progression stats):
--   wins    - stats.wins: ranked wins only. Progression counts a win there only for ranked
--             results (all-human lineups, O-4; from wave 5, D-RANKED-MIN; never on a private
--             server, D-PRIVATE-UNRANKED), so wins against AI can never reach this board.
--   wave    - stats.survivalBestWave: best Survival wave (solo by nature, the documented
--             exception to "no AI-derived values").
--   matches - stats.matchesCounted: non-aborted matches in any mode that reached wave 5
--             (Progression.countsAsPlayed), so quitting at once cannot farm it.
-- One OrderedDataStore per board and DataEnv: ETD_LB_<Store>_<env>, keys = tostring(userId).
local Leaderboard = {}

Leaderboard.TOP = 25 -- rows read per board (GetSortedAsync page size)
Leaderboard.CACHE_SECONDS = 60 -- per-server cache of the top lists
Leaderboard.SIGN_ROWS = 5 -- rows on the lobby sign
Leaderboard.SIGN_BOARD = "wins" -- board shown on the lobby sign

Leaderboard.BOARDS = table.freeze({ "wins", "wave", "matches" })

-- Board id -> DataStore name part.
Leaderboard.STORE = table.freeze({ wins = "Wins", wave = "BestWave", matches = "Matches" })

-- Board id -> field of the profile's stats table.
Leaderboard.STAT = table.freeze({ wins = "wins", wave = "survivalBestWave", matches = "matchesCounted" })

-- Same rule as Util.dataEnv (1-16 characters of [A-Za-z0-9_]).
local function validEnv(env: any): boolean
	return type(env) == "string" and #env >= 1 and #env <= 16 and string.match(env, "^[%w_]+$") ~= nil
end

-- "ETD_LB_<Store>_<env>", or nil for an unknown board or an invalid env.
function Leaderboard.storeName(board: string, env: string): string?
	local part = Leaderboard.STORE[board]
	if not part or not validEnv(env) then
		return nil
	end
	return "ETD_LB_" .. part .. "_" .. env
end

local function whole(v: any): number
	if type(v) ~= "number" or v ~= v or v < 0 or v == math.huge then
		return 0
	end
	return math.floor(v)
end

-- The board value for a stats table (whole, >= 0; 0 for anything missing or corrupt).
function Leaderboard.valueFor(board: string, stats: any): number
	local field = Leaderboard.STAT[board]
	if not field or type(stats) ~= "table" then
		return 0
	end
	return whole(stats[field])
end

-- Boards that need a write: value > 0 and above what this server last wrote for the player
-- (`written[board]`, nil = nothing written this session, so the first save of a session also
-- backfills). All three stats only ever grow, so "changed" = "grew"; a smaller value can only be
-- a stale copy (e.g. a delayed retry) and is never written over a newer one.
-- Returns { { board, value } } in BOARDS order; at most #BOARDS entries.
function Leaderboard.changed(stats: any, written: { [string]: number }?): { { board: string, value: number } }
	local out = {}
	for _, board in Leaderboard.BOARDS do
		local v = Leaderboard.valueFor(board, stats)
		local last = if written then written[board] else nil
		if v > 0 and (last == nil or v > last) then
			table.insert(out, { board = board, value = v })
		end
	end
	return out
end

-- Real players only: Studio test players have ids <= 0.
function Leaderboard.validUserId(userId: any): boolean
	return type(userId) == "number" and userId == userId and userId > 0 and userId % 1 == 0 and userId < 2 ^ 53
end

-- Rows from a GetSortedAsync page ({ { key = "123", value = 7 }, ... }, sorted descending).
-- Skips malformed entries (bad key, non-positive value) and assigns competition ranks: equal
-- values share a rank ("1, 2, 2, 4"). Returns { { rank, userId, value } }, at most TOP.
function Leaderboard.rows(page: any): { { rank: number, userId: number, value: number } }
	local out = {}
	if type(page) ~= "table" then
		return out
	end
	local lastValue, lastRank = nil, 0
	for _, e in ipairs(page) do
		if #out >= Leaderboard.TOP then
			break
		end
		if type(e) == "table" then
			local id = tonumber(e.key)
			local v = whole(e.value)
			if id and Leaderboard.validUserId(id) and v > 0 then
				local rank = if v == lastValue then lastRank else #out + 1
				lastValue, lastRank = v, rank
				table.insert(out, { rank = rank, userId = id, value = v })
			end
		end
	end
	return out
end

-- The player's rank in a row list, or nil when they are not in it.
function Leaderboard.rankOf(rows: any, userId: number): number?
	if type(rows) ~= "table" then
		return nil
	end
	for _, r in ipairs(rows) do
		if type(r) == "table" and r.userId == userId then
			return r.rank
		end
	end
	return nil
end

-- Writes are allowed only when profiles are persisted (ProfileService not memory-only) and,
-- on live servers, DataEnv is configured (QA F-m19: never write into a guessed environment).
function Leaderboard.canWrite(isStudio: boolean, envConfigured: boolean, profilesPersisted: boolean): boolean
	if not profilesPersisted then
		return false
	end
	return isStudio or envConfigured
end

return Leaderboard
