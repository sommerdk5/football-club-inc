--!strict
-- Progression (Track 9, alpha): the pure, testable part of the player profile.
--   * Profile schema (template, migrations, sanitising of corrupt values).
--   * Applying one match result to a profile exactly once (idempotent per matchId).
--   * Match history: the last HISTORY_MAX matches, newest first.
--   * Lifetime stats.
--   * XP / levels: maths only, behind FLAGS.xp (default OFF, post-alpha; docs/alpha/09_profiles.md).
-- No Roblox services here: ProfileService owns DataStores, locking and the inbox, and calls this.
--
-- Rules kept from ProfileService v2 (owner decision O-4, docs/MULTIPLAYER.md §3.5):
--   * rankedMatches / wins / bestPlacement change only for ranked results (all-human lineups).
--   * Unranked (solo vs AI, boxes with AI) go to stats.unranked; survival only to survivalBestWave.
--   * matchesPlayed, kills, monstersSent, favouriteElement count every recorded match.
--   * matchesCounted (D-LB-ALPHA, Matches leaderboard) counts only non-aborted matches that
--     reached wave COUNTED_MIN_WAVE (= Match.RANKED_MIN_WAVE), so instant quits cannot farm it.
local Progression = {}

Progression.SCHEMA_VERSION = 3
Progression.RING_SIZE = 64 -- lastMatchIds; must stay larger than the inbox bound (32)
Progression.HISTORY_MAX = 20
Progression.ELEMENTS = { "Fire", "Water", "Earth", "Air" }
-- D-LB-ALPHA: a match counts for the Matches leaderboard once it reached this wave. Mirrors
-- Match.RANKED_MIN_WAVE (kept as a literal so this module stays free of Config/Match; a spec
-- checks they are equal).
Progression.COUNTED_MIN_WAVE = 5

-- Feature flags. Everything here defaults OFF for the alpha.
Progression.FLAGS = {
	xp = false, -- award XP / levels on applyResult (post-alpha; needs the owner's sign-off on MULTIPLAYER §5)
}

-- ===== Template ============================================================================

function Progression.defaultSettings(): any
	return { musicVolume = 0.5, sfxVolume = 0.8, musicMuted = false, sfxMuted = false, tutorialSeen = false, matchTipsSeen = false }
end

local function defaultFav(): any
	local fav = {}
	for _, e in Progression.ELEMENTS do
		fav[e] = 0
	end
	return fav
end

function Progression.defaultData(): any
	return {
		version = Progression.SCHEMA_VERSION,
		stats = {
			matchesPlayed = 0, -- every recorded match, any mode
			rankedMatches = 0, -- rating-relevant (O-4): all-human multiplayer only
			wins = 0, -- ranked only
			bestPlacement = 0, -- ranked only; 0 = none yet
			kills = 0,
			monstersSent = 0,
			favouriteElement = defaultFav(), -- towers built per element
			survivalBestWave = 0,
			unranked = { matchesPlayed = 0, wins = 0, bestPlacement = 0 }, -- solo vs AI and boxes with AI
			-- v3 lifetime stats (any mode):
			wavesSurvived = 0, -- sum over all recorded matches
			mostWaves = 0, -- best waves survived in one match, any mode
			aborted = 0, -- matches recorded as aborted (server shutdown, no-show, tick errors)
			firstPlayed = 0, -- os.time() of the first recorded match (0 = none yet)
			lastPlayed = 0, -- os.time() of the newest recorded match
			-- D-LB-ALPHA (no schema bump: reconcile fills it, migrate backfills it from history):
			matchesCounted = 0, -- non-aborted matches, any mode, that reached COUNTED_MIN_WAVE
		},
		settings = Progression.defaultSettings(),
		lastMatchIds = {},
		history = {}, -- v3: newest first, at most HISTORY_MAX entries (see historyEntry)
	}
end

local function deepCopy(value: any): any
	if type(value) ~= "table" then
		return value
	end
	local out = {}
	for k, v in value do
		out[k] = deepCopy(v)
	end
	return out
end
Progression.deepCopy = deepCopy

-- Fill missing / wrongly typed fields from the template (keeps unknown extra fields).
function Progression.reconcile(data: any, template: any)
	for k, v in template do
		if type(v) == "table" then
			if type(data[k]) ~= "table" then
				data[k] = deepCopy(v)
			else
				Progression.reconcile(data[k], v)
			end
		elseif type(data[k]) ~= type(v) then
			data[k] = v
		end
	end
end

local function finite(v: any): boolean
	return type(v) == "number" and v == v and v > -math.huge and v < math.huge
end

-- Every number under stats must be a finite, non-negative whole number; anything else (NaN, inf,
-- negative, fraction from a hand edit) is repaired so it can never poison later sums.
local function sanitizeNumbers(t: any)
	for k, v in t do
		if type(v) == "table" then
			sanitizeNumbers(v)
		elseif type(v) == "number" then
			t[k] = if finite(v) and v > 0 then math.floor(v) else 0
		end
	end
end

-- Repairs a reconciled record in place: corrupt numbers, oversized or malformed lists, settings out
-- of range. Never throws on odd input.
function Progression.sanitize(data: any)
	sanitizeNumbers(data.stats)
	-- lastMatchIds: strings only, newest RING_SIZE kept (order preserved).
	local ids = {}
	for _, id in ipairs(data.lastMatchIds) do
		if type(id) == "string" then
			table.insert(ids, id)
		end
	end
	while #ids > Progression.RING_SIZE do
		table.remove(ids, 1)
	end
	data.lastMatchIds = ids
	-- history: tables only, at most HISTORY_MAX.
	local hist = {}
	for _, h in ipairs(data.history) do
		if type(h) == "table" and #hist < Progression.HISTORY_MAX then
			table.insert(hist, h)
		end
	end
	data.history = hist
	-- settings: volumes 0..1 (NaN -> default).
	local s = data.settings
	local d = Progression.defaultSettings()
	for _, k in { "musicVolume", "sfxVolume" } do
		s[k] = if finite(s[k]) then math.clamp(s[k], 0, 1) else d[k]
	end
end

-- MIGRATIONS[v] upgrades a record from version v to v + 1. reconcile() fills new fields afterwards.
local MIGRATIONS: { [number]: (any) -> any } = {
	[0] = function(data)
		return data -- pre-release records: reconcile() fills the fields
	end,
	[1] = function(data)
		-- v2 adds rankedMatches, stats.unranked and settings (reconcile fills them). v1 wins and
		-- bestPlacement mixed solo-vs-AI and multiplayer; pre-release data, kept as is.
		return data
	end,
	[2] = function(data)
		-- v3 adds history (empty: older matches were never stored per match) and the lifetime
		-- fields wavesSurvived / mostWaves / aborted / firstPlayed / lastPlayed (start at 0).
		-- Every v2 field keeps its value. Players who already played a match skip the in-match tips
		-- (matchTipsSeen, Track 11); new players get them.
		if type(data.stats) == "table" and (tonumber(data.stats.matchesPlayed) or 0) >= 1 then
			if type(data.settings) ~= "table" then
				data.settings = {}
			end
			if data.settings.matchTipsSeen == nil then
				data.settings.matchTipsSeen = true
			end
		end
		return data
	end,
}
Progression.MIGRATIONS = MIGRATIONS

-- True when the record was written by a newer schema: the caller must load it read-only and never
-- write it back (no downgrade).
function Progression.isNewer(old: any): boolean
	return type(old) == "table" and (tonumber(old.version) or 0) > Progression.SCHEMA_VERSION
end

-- Upgrades any stored value (nil, garbage, any older version) to the current schema. The caller
-- handles isNewer() first. Mutates and returns `old` when it is a table.
local backfillCounted: (data: any) -> number -- defined with the results below
function Progression.migrate(old: any): any
	local data = if type(old) == "table" then old else Progression.defaultData()
	-- D-LB-ALPHA: matchesCounted was added without a schema bump (older v3 servers keep the field
	-- as an unknown extra). A record that does not have it yet is backfilled from its history
	-- (at most HISTORY_MAX matches) after sanitising; reconcile alone would start it at 0.
	local seedCounted = type(data.stats) == "table" and type(data.stats.matchesCounted) ~= "number"
	local v = math.max(0, math.floor(tonumber(data.version) or 0))
	while v < Progression.SCHEMA_VERSION do
		local f = MIGRATIONS[v]
		if f then
			data = f(data)
		end
		v += 1
	end
	data.version = Progression.SCHEMA_VERSION
	Progression.reconcile(data, Progression.defaultData())
	Progression.sanitize(data)
	if seedCounted then
		data.stats.matchesCounted = backfillCounted(data)
	end
	return data
end

-- ===== Results =============================================================================

local function better(placement: number, best: number): boolean
	return best == 0 or placement < best
end

local function count(v: any): number
	local n = tonumber(v)
	if not n or n ~= n or n < 0 or n == math.huge then
		return 0
	end
	return math.floor(n)
end

local function shortString(v: any, max: number): string?
	if type(v) ~= "string" then
		return nil
	end
	return string.sub(v, 1, max)
end

-- One compact history record (~150 bytes as JSON). Optional fields are omitted when unknown.
function Progression.historyEntry(matchId: string, info: any, now: number): any
	local placement = tonumber(info.placement)
	return {
		id = string.sub(matchId, 1, 64),
		t = count(now),
		mode = shortString(info.mode, 12) or "?",
		ranked = info.ranked == true,
		placement = if placement and info.aborted ~= true then count(placement) else nil,
		players = if tonumber(info.players) then count(info.players) else nil, -- field size, when supplied
		waves = count(info.wavesSurvived),
		kills = count(info.kills),
		sent = count(info.monstersSent),
		aborted = if info.aborted == true then true else nil,
		reason = shortString(info.reason, 16),
	}
end

-- Inserts newest first (by t; ties keep the newer insert first) and trims to HISTORY_MAX.
function Progression.pushHistory(data: any, entry: any)
	local h = data.history
	local pos = #h + 1
	for i, e in ipairs(h) do
		if (tonumber(e.t) or 0) <= entry.t then
			pos = i
			break
		end
	end
	table.insert(h, pos, entry)
	while #h > Progression.HISTORY_MAX do
		table.remove(h)
	end
end

-- D-LB-ALPHA anti-farming rule for the Matches leaderboard: a completed (non-aborted) match in
-- any mode that reached wave COUNTED_MIN_WAVE. wavesSurvived is waveIndex - 1 at the player's
-- elimination / the match end (Match.luau), so "reached wave N" is wavesSurvived + 1 >= N, the
-- same threshold Match.rankedResult applies to waveIndex.
function Progression.countsAsPlayed(info: any): boolean
	if type(info) ~= "table" or info.aborted == true then
		return false
	end
	return count(info.wavesSurvived) + 1 >= Progression.COUNTED_MIN_WAVE
end

-- Same rule applied to stored history entries ({ waves, aborted }); used once per record.
backfillCounted = function(data: any): number
	local n = 0
	for _, h in ipairs(data.history) do
		if type(h) == "table" and h.aborted ~= true and count(h.waves) + 1 >= Progression.COUNTED_MIN_WAVE then
			n += 1
		end
	end
	return n
end

local applyXp: (data: any, info: any, now: number) -> number -- defined below

-- info = { placement?, kills, monstersSent, wavesSurvived, mode, ranked, aborted?, reason?,
--          elements = { Fire = n, ... }, players?, topBot? }
-- now = os.time() the match ended or was recorded (inbox entries pass their own timestamp).
-- Returns true when the result was applied, false when it was invalid or already recorded.
function Progression.applyResult(data: any, matchId: any, info: any, now: number): boolean
	if type(matchId) ~= "string" or matchId == "" or type(info) ~= "table" then
		return false
	end
	if table.find(data.lastMatchIds, matchId) then
		return false -- already recorded (idempotent)
	end
	table.insert(data.lastMatchIds, matchId)
	while #data.lastMatchIds > Progression.RING_SIZE do
		table.remove(data.lastMatchIds, 1)
	end
	local s = data.stats
	s.matchesPlayed += 1
	local placement = tonumber(info.placement)
	if placement and (placement ~= placement or placement < 1) then
		placement = nil
	end
	if info.aborted == true then
		placement = nil -- aborted: a played match, never a win or a placement
	end
	if info.mode == "survival" then
		s.survivalBestWave = math.max(s.survivalBestWave, count(info.wavesSurvived))
	elseif info.ranked == true then
		-- Rating-relevant stats: only ever from ranked (all-human) matches (owner decision O-4).
		s.rankedMatches += 1
		if placement then
			if placement == 1 then
				s.wins += 1
			end
			if better(placement, s.bestPlacement) then
				s.bestPlacement = placement
			end
		end
	else
		local u = s.unranked
		u.matchesPlayed += 1
		if placement then
			if placement == 1 then
				u.wins += 1
			end
			if better(placement, u.bestPlacement) then
				u.bestPlacement = placement
			end
		end
	end
	s.kills += count(info.kills)
	s.monstersSent += count(info.monstersSent)
	if type(info.elements) == "table" then
		for _, e in Progression.ELEMENTS do
			s.favouriteElement[e] += count(info.elements[e])
		end
	end
	-- v3 lifetime stats + history.
	local waves = count(info.wavesSurvived)
	local t = count(now)
	s.wavesSurvived += waves
	s.mostWaves = math.max(s.mostWaves, waves)
	if Progression.countsAsPlayed(info) then
		s.matchesCounted += 1
	end
	if info.aborted == true then
		s.aborted += 1
	end
	if t > 0 then
		if s.firstPlayed == 0 or t < s.firstPlayed then
			s.firstPlayed = t
		end
		s.lastPlayed = math.max(s.lastPlayed, t)
	end
	Progression.pushHistory(data, Progression.historyEntry(matchId, info, t))
	if Progression.FLAGS.xp then
		applyXp(data, info, t)
	end
	return true
end

-- What the client may see (no lock, no internal ids ring). Safe to send as a remote payload.
function Progression.summary(data: any): any
	local out: any = {
		version = data.version,
		stats = deepCopy(data.stats),
		history = deepCopy(data.history),
	}
	if Progression.FLAGS.xp and type(data.progress) == "table" then
		local xp = count(data.progress.xp)
		out.xp = xp
		out.level = Progression.levelFor(xp)
	end
	return out
end

-- ===== XP / levels (FLAGS.xp, default OFF; anti-farming per docs/MULTIPLAYER.md §5) =========

Progression.XP = {
	MIN_WAVES = 5, -- §5.2: no XP below 5 waves survived, and none for aborted matches
	PER_WAVE = 4,
	WAVE_CAP = 40, -- waves beyond this give no more XP
	RANKED_PLACEMENT_BONUS = 60, -- scaled from 1st (full) to last (0), needs info.players
	SURVIVAL_FACTOR = 0.5,
	-- §5.3: unranked XP scaled by the strongest bot; unknown -> Beginner (most conservative).
	BOT_FACTOR = { Beginner = 0.25, Easy = 0.4, Normal = 0.6, Hard = 0.8, Expert = 0.9, Legendary = 1.0 } :: { [string]: number },
	-- §5.3: daily diminishing returns for unranked XP (per UTC day): first 5 matches 100 %,
	-- next 5 at 50 %, then 10 %.
	DAILY = { { upTo = 5, factor = 1 }, { upTo = 10, factor = 0.5 }, { upTo = math.huge, factor = 0.1 } },
	LEVEL_STEP = 100, -- level L -> L+1 costs LEVEL_STEP * L
}

-- unrankedToday = unranked XP-earning matches already counted today (before this one).
function Progression.xpFor(info: any, unrankedToday: number): number
	local X = Progression.XP
	if type(info) ~= "table" or info.aborted == true then
		return 0
	end
	local waves = count(info.wavesSurvived)
	if waves < X.MIN_WAVES then
		return 0
	end
	local base = X.PER_WAVE * math.min(waves, X.WAVE_CAP)
	if info.ranked == true then
		local n = count(info.players)
		local p = count(info.placement)
		local bonus = 0
		if n >= 2 and p >= 1 and p <= n then
			bonus = X.RANKED_PLACEMENT_BONUS * (n - p) / (n - 1)
		end
		return math.floor(base + bonus + 0.5) -- ranked XP is not capped (§5.3)
	end
	local factor = if info.mode == "survival" then X.SURVIVAL_FACTOR else (X.BOT_FACTOR[tostring(info.topBot)] or X.BOT_FACTOR.Beginner)
	local daily = 0.1
	for _, step in X.DAILY do
		if unrankedToday < step.upTo then
			daily = step.factor
			break
		end
	end
	return math.floor(base * factor * daily + 0.5)
end

-- Total XP needed to reach `level` (level 1 = 0 XP).
function Progression.xpForLevel(level: number): number
	local l = math.max(1, math.floor(level))
	return Progression.XP.LEVEL_STEP * (l - 1) * l / 2
end

function Progression.levelFor(xp: number): number
	local x = math.max(0, if finite(xp) then xp else 0)
	-- Inverse of xpForLevel, then corrected for floating point at the boundaries.
	local level = math.max(1, math.floor((1 + math.sqrt(1 + 8 * x / Progression.XP.LEVEL_STEP)) / 2))
	while Progression.xpForLevel(level + 1) <= x do
		level += 1
	end
	while level > 1 and Progression.xpForLevel(level) > x do
		level -= 1
	end
	return level
end

-- Adds XP for one (new) result; returns the XP awarded. Keeps data.progress = { xp, day, today }.
applyXp = function(data: any, info: any, now: number): number
	local p = data.progress
	if type(p) ~= "table" then
		p = { xp = 0, day = 0, today = 0 }
		data.progress = p
	end
	p.xp = count(p.xp)
	p.today = count(p.today)
	local day = math.floor(count(now) / 86400)
	if p.day ~= day then
		p.day = day
		p.today = 0
	end
	local xp = Progression.xpFor(info, p.today)
	if xp > 0 and info.ranked ~= true then
		p.today += 1
	end
	p.xp += xp
	return xp
end
Progression.applyXp = applyXp

return Progression
