--!nonstrict
-- SecurityService: the only door between clients and game services.
--   * Every client->server remote is connected here (so nothing queues unhandled).
--   * Per-player, per-remote token bucket using Remotes.RATE.
--   * Strict payload validation; handlers receive a fresh, sanitised copy, never the client table.
--   * Violations add to a decaying abuse score; sustained abuse kicks the player (reason logged).
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Remotes = require(Shared.Net.Remotes)
local Config = require(Shared.Config)
local Net = require(script.Parent.Net)

local SecurityService = {}

local GRID_W = Config.Match.gridWidth
local GRID_H = Config.Match.gridHeight
local MAX_STRING = 32 -- longest string any C2S field may carry (user ids are <= 20 digits)
local MAX_KEYS = 10 -- most keys any C2S table may carry
local MAX_SEQ = 2 ^ 31

-- Abuse scoring: each rejected event adds points; the score decays continuously.
local SCORE_RATE = 1 -- event dropped by the rate limiter
local SCORE_INVALID = 5 -- malformed payload (a real client never sends one)
local SCORE_DECAY_PER_SEC = 3
local SCORE_KICK = 100

-- The six approved AI difficulties (Decision 56); names match Logic/AI.
SecurityService.DIFFICULTIES = table.freeze({
	Beginner = true,
	Easy = true,
	Normal = true,
	Hard = true,
	Expert = true,
	Legendary = true,
})
SecurityService.DEFAULT_DIFFICULTY = "Normal"

local POST_CHOICES = { rematch = true, newMatch = true, lobby = true, spectate = true }
local QUANTITIES = { [1] = true, [5] = true, [10] = true }
local ELEMENTS: { [string]: boolean } = {}
for _, e in Config.towerElements do
	if Config.Towers.towers[e] then
		ELEMENTS[e] = true
	end
end

-- ===== Primitive checks ====================================================================

local function isFinite(n: any): boolean
	return type(n) == "number" and n == n and n ~= math.huge and n ~= -math.huge
end

local function isInt(n: any, lo: number, hi: number): boolean
	return isFinite(n) and n % 1 == 0 and n >= lo and n <= hi
end

local function isShortString(s: any): boolean
	return type(s) == "string" and #s >= 1 and #s <= MAX_STRING
end

-- A flat table: string keys only, primitive values only, bounded size. Rejects nested tables,
-- Instances, buffers, NaN/inf and long strings before any field is looked at.
local function isFlatTable(t: any): boolean
	if type(t) ~= "table" then
		return false
	end
	local n = 0
	for k, v in next, t do
		n += 1
		if n > MAX_KEYS then
			return false
		end
		if type(k) ~= "string" or #k > MAX_STRING then
			return false
		end
		local tv = type(v)
		if tv == "number" then
			if not isFinite(v) then
				return false
			end
		elseif tv == "string" then
			if #v > MAX_STRING then
				return false
			end
		elseif tv ~= "boolean" then
			return false
		end
	end
	return true
end

local function isX(n: any): boolean
	return isInt(n, 1, GRID_W)
end

local function isY(n: any): boolean
	return isInt(n, 1, GRID_H)
end

-- ===== Validators ===========================================================================
-- Each takes (argCount, firstArg) and returns (ok, sanitisedValueOrReason, seq?).

local function validateCommand(cmd: any): (boolean, any, number?)
	if not isFlatTable(cmd) then
		return false, "BAD_PAYLOAD", nil
	end
	local seq = cmd.seq
	if not isFinite(seq) or math.abs(seq) > MAX_SEQ then
		return false, "BAD_SEQ", nil
	end
	local kind = cmd.type
	if kind == "place" then
		if isX(cmd.x) and isY(cmd.y) and ELEMENTS[cmd.element] then
			return true, { seq = seq, type = kind, x = cmd.x, y = cmd.y, element = cmd.element }, seq
		end
	elseif kind == "placeRow" then
		if isX(cmd.x1) and isY(cmd.y1) and isX(cmd.x2) and isY(cmd.y2) and ELEMENTS[cmd.element] then
			return true,
				{ seq = seq, type = kind, x1 = cmd.x1, y1 = cmd.y1, x2 = cmd.x2, y2 = cmd.y2, element = cmd.element },
				seq
		end
	elseif kind == "upgrade" or kind == "sell" then
		if isX(cmd.x) and isY(cmd.y) then
			return true, { seq = seq, type = kind, x = cmd.x, y = cmd.y }, seq
		end
	elseif kind == "send" then
		local def = if isShortString(cmd.monster) then Config.monsterById[cmd.monster] else nil
		local q = cmd.quantity
		local qOk = q == "MAX" or (isFinite(q) and QUANTITIES[q] == true)
		if def and def.purchasable and qOk and isShortString(cmd.target) then
			return true, { seq = seq, type = kind, monster = cmd.monster, quantity = q, target = cmd.target }, seq
		end
	elseif kind == "view" then
		-- Handled by MatchService only (which board's monsters to stream); nil target = own board only.
		if cmd.target == nil or isShortString(cmd.target) then
			return true, { seq = seq, type = kind, target = cmd.target }, seq
		end
	end
	return false, "BAD_COMMAND", seq
end

-- A list of bot difficulties: { "Hard", "Easy", ... } (entries may also be { difficulty = "Hard" }).
-- Strict array (keys 1..n, no holes, no extra keys), at most maxBots entries, every name valid.
local function validateBotList(list: any, maxBots: number): { string }?
	if type(list) ~= "table" then
		return nil
	end
	local n = 0
	for k in next, list do
		n += 1
		if n > maxBots or type(k) ~= "number" then
			return nil
		end
	end
	local out = {}
	for i = 1, n do
		local v = rawget(list, i)
		if type(v) == "table" then
			-- { difficulty = "Hard" } with nothing else
			local d = rawget(v, "difficulty")
			local keys = 0
			for _ in next, v do
				keys += 1
			end
			if keys ~= 1 then
				return nil
			end
			v = d
		end
		if type(v) ~= "string" or #v > MAX_STRING or not SecurityService.DIFFICULTIES[v] then
			return nil
		end
		out[i] = v
	end
	return out
end

-- The only keys a payload table may carry (rejects anything else).
local function onlyKeys(t: any, allowed: { [string]: boolean }): boolean
	if type(t) ~= "table" then
		return false
	end
	local n = 0
	for k in next, t do
		n += 1
		if n > MAX_KEYS or type(k) ~= "string" or not allowed[k] then
			return false
		end
	end
	return true
end

local SETTINGS_NUMBERS = { musicVolume = true, sfxVolume = true }
local SETTINGS_BOOLS = { musicMuted = true, sfxMuted = true, tutorialSeen = true, matchTipsSeen = true } -- matchTipsSeen: Track 11
local SETTINGS_KEYS = { musicVolume = true, sfxVolume = true, musicMuted = true, sfxMuted = true, tutorialSeen = true, matchTipsSeen = true }
local SOLO_KEYS = { ai = true, difficulty = true }
local CONFIGURE_KEYS = { ai = true }

local VALIDATORS: { [string]: (number, any) -> (boolean, any, number?) } = {
	LobbyJoinBox = function(n, boxId)
		if n == 1 and isInt(boxId, 1, Config.Match.lobbyBoxes) then
			return true, boxId
		end
		return false, "BAD_BOX"
	end,
	LobbyLeaveBox = function(n)
		return n == 0, nil
	end,
	LobbyStart = function(n)
		return n == 0, nil
	end,
	-- Two accepted shapes, normalised to { bots = { difficulty, ... } } (empty = survival):
	--   { ai = 0..9, difficulty = name? }   (original form: n bots of one difficulty)
	--   { ai = { name, name, ... } }         (per-bot difficulties, at most 9)
	LobbyStartSolo = function(n, opts)
		if n ~= 1 or not onlyKeys(opts, SOLO_KEYS) then
			return false, "BAD_SOLO"
		end
		local maxBots = Config.Match.maxPlayers - 1
		if type(opts.ai) == "table" then
			if opts.difficulty ~= nil then
				return false, "BAD_SOLO"
			end
			local bots = validateBotList(opts.ai, maxBots)
			if not bots then
				return false, "BAD_DIFFICULTY"
			end
			return true, { bots = bots }
		end
		if not isFlatTable(opts) or not isInt(opts.ai, 0, maxBots) then
			return false, "BAD_SOLO"
		end
		local difficulty = opts.difficulty
		if difficulty == nil then
			difficulty = SecurityService.DEFAULT_DIFFICULTY
		end
		if type(difficulty) ~= "string" or not SecurityService.DIFFICULTIES[difficulty] then
			return false, "BAD_DIFFICULTY"
		end
		local bots = {}
		for i = 1, opts.ai do
			bots[i] = difficulty
		end
		return true, { bots = bots }
	end,
	-- Host only (checked by LobbyService, which also checks the box's free seats):
	-- ({ ai = { name, ... } }) replaces the box's AI filler list; {} removes every bot.
	LobbyConfigureBox = function(n, opts)
		if n ~= 1 or not onlyKeys(opts, CONFIGURE_KEYS) then
			return false, "BAD_CONFIG"
		end
		local bots = validateBotList(opts.ai, Config.Match.maxPlayers - 1)
		if not bots then
			return false, "BAD_CONFIG"
		end
		return true, { bots = bots }
	end,
	-- Partial updates allowed: any subset of the six keys. Volumes are clamped to 0..1.
	SaveSettings = function(n, opts)
		if n ~= 1 or not isFlatTable(opts) or not onlyKeys(opts, SETTINGS_KEYS) then
			return false, "BAD_SETTINGS"
		end
		local out = {}
		for k, v in opts do
			if SETTINGS_NUMBERS[k] then
				if not isFinite(v) then
					return false, "BAD_SETTINGS"
				end
				out[k] = math.clamp(v, 0, 1)
			elseif SETTINGS_BOOLS[k] then
				if type(v) ~= "boolean" then
					return false, "BAD_SETTINGS"
				end
				out[k] = v
			end
		end
		return true, out
	end,
	MatchCommand = function(n, cmd)
		if n ~= 1 then
			return false, "BAD_PAYLOAD", nil
		end
		return validateCommand(cmd)
	end,
	MatchPostChoice = function(n, choice)
		if n == 1 and type(choice) == "string" and POST_CHOICES[choice] then
			return true, choice
		end
		return false, "BAD_CHOICE"
	end,
	ClientReady = function(n)
		return n == 0, nil
	end,
	-- D-LB-ALPHA: no arguments; the reply comes from LeaderboardService's cache.
	LeaderboardRequest = function(n)
		return n == 0, nil
	end,
}

-- ===== Rate limiting and abuse score ======================================================

type Bucket = { tokens: number, last: number }
type PlayerRecord = {
	buckets: { [string]: Bucket },
	score: number,
	scoreAt: number,
	reasons: { [string]: number },
	kicked: boolean,
	rejectReply: Bucket,
}

local records: { [Player]: PlayerRecord } = {}
local handlers: { [string]: (Player, any) -> () } = {}
local rejectHandlers: { [string]: (Player, string, number?) -> () } = {}

local function record(player: Player): PlayerRecord
	local r = records[player]
	if not r then
		local now = os.clock()
		r = {
			buckets = {},
			score = 0,
			scoreAt = now,
			reasons = {},
			kicked = false,
			rejectReply = { tokens = 4, last = now },
		}
		records[player] = r
	end
	return r
end

local function takeToken(b: Bucket, rate: number, burst: number): boolean
	local now = os.clock()
	b.tokens = math.min(burst, b.tokens + (now - b.last) * rate)
	b.last = now
	if b.tokens >= 1 then
		b.tokens -= 1
		return true
	end
	return false
end

local function allow(r: PlayerRecord, name: string): boolean
	local spec = Remotes.RATE[name]
	if not spec then
		return false
	end
	local b = r.buckets[name]
	if not b then
		b = { tokens = spec.burst, last = os.clock() }
		r.buckets[name] = b
	end
	return takeToken(b, spec.rate, spec.burst)
end

local function violation(player: Player, r: PlayerRecord, reason: string, points: number)
	local now = os.clock()
	r.score = math.max(0, r.score - (now - r.scoreAt) * SCORE_DECAY_PER_SEC) + points
	r.scoreAt = now
	r.reasons[reason] = (r.reasons[reason] or 0) + 1
	if r.score >= SCORE_KICK and not r.kicked then
		r.kicked = true
		local parts = {}
		for k, v in r.reasons do
			table.insert(parts, k .. "=" .. v)
		end
		table.sort(parts)
		warn(string.format("[Security] kicking %d (%s): %s", player.UserId, player.Name, table.concat(parts, ", ")))
		player:Kick("Disconnected: too many invalid requests.")
	end
end

-- Rejection replies (e.g. CommandResult RATE_LIMITED) are themselves throttled so spam cannot
-- be amplified into server->client traffic.
local function replyReject(player: Player, r: PlayerRecord, name: string, reason: string, seq: number?)
	local h = rejectHandlers[name]
	if h and takeToken(r.rejectReply, 2, 4) then
		h(player, reason, seq)
	end
end

local function dispatch(name: string, player: Player, ...: any)
	-- An event can still arrive after PlayerRemoving; creating a record then would leak it (QA F-m21).
	if player.Parent ~= Players then
		return
	end
	local r = record(player)
	if r.kicked then
		return
	end
	if not allow(r, name) then
		violation(player, r, "rate:" .. name, SCORE_RATE)
		local seq = nil
		if name == "MatchCommand" then
			local cmd = ...
			if type(cmd) == "table" and isFinite(rawget(cmd, "seq")) then
				seq = rawget(cmd, "seq")
			end
		end
		replyReject(player, r, name, "RATE_LIMITED", seq)
		return
	end
	local ok, value, seq = VALIDATORS[name](select("#", ...), ...)
	if not ok then
		violation(player, r, "invalid:" .. name, SCORE_INVALID)
		replyReject(player, r, name, if type(value) == "string" then value else "BAD_PAYLOAD", seq)
		return
	end
	local h = handlers[name]
	if h then
		h(player, value)
	end
end

-- ===== Public API ===========================================================================

-- Register the handler for a C2S remote; it receives (player, sanitisedValue).
-- onReject(player, reason, seq?) is optional and called (throttled) for refused events.
function SecurityService.on(name: string, handler: (Player, any) -> (), onReject: ((Player, string, number?) -> ())?)
	assert(VALIDATORS[name], "no validator for " .. name)
	handlers[name] = handler
	rejectHandlers[name] = onReject
end

-- Takes one token from a remote's rate bucket on behalf of another entry point to the same action
-- (e.g. joining a box by stepping on its pad shares the LobbyJoinBox budget). An empty bucket
-- returns false WITHOUT a violation: the caller simply ignores the attempt.
function SecurityService.consume(player: Player, name: string): boolean
	if player.Parent ~= Players then
		return false
	end
	local r = record(player)
	if r.kicked then
		return false
	end
	return allow(r, name)
end

-- Lets other services report suspicious behaviour that only they can detect (e.g. touch spam).
function SecurityService.report(player: Player, reason: string, points: number?)
	violation(player, record(player), reason, points or SCORE_INVALID)
end

function SecurityService.start()
	for _, name in Remotes.C2S do
		assert(VALIDATORS[name], "SecurityService: missing validator for " .. name)
		Net.remote(name).OnServerEvent:Connect(function(player, ...)
			dispatch(name, player, ...)
		end)
	end
	Players.PlayerRemoving:Connect(function(player)
		records[player] = nil
	end)
end

return SecurityService
