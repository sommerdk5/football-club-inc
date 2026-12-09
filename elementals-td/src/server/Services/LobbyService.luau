--!nonstrict
-- LobbyService: ten match boxes (Config.Match.lobbyBoxes), solo entry, host rules.
--   * A player is in at most one box; a box never exceeds its max (1..10, default 10).
--     All box mutations are synchronous (no yields), so concurrent joins cannot overfill.
--   * First player in a box is host; when the host leaves (box or game) the next player in join
--     order becomes host (Decision 63) and keeps the box's AI list. A box without humans is
--     cleared (bots removed).
--   * AI fillers (owner decision O-4): the host sets the box's bot list with
--     LobbyConfigureBox({ ai = { "Hard", "Easy", ... } }); humans + bots <= box max.
--     Seat rule: bots only hold free seats. A human joining a box that is full with bots
--     replaces the LAST bot in the list (humans always have priority over AI fillers).
--   * Host starts with >= 2 participants and >= 1 human: 2+ humans (with or without bots) or
--     1 human + >= 1 bot. Ranked only when the lineup has no bots (Match.isRankedLineup);
--     LobbyState carries `ranked` and `bots` per box so the UI shows it before the start.
--   * A player alone in a box (or in no box) may start solo: LobbyStartSolo, normalised by
--     SecurityService to { bots = { difficulty... } }; no bots = survival.
--   * "New match" from the results screen arrives with autoJoin: the player is put into the
--     best waiting box with a free human seat (see LobbyService.autoJoin).
--   * Join by touching a box pad or via the LobbyJoinBox remote.
--   * LobbyState is broadcast (coalesced per frame) on every change; pads mirror it.
--   * Live servers reserve a match server and teleport; Studio runs the match in-process.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local MatchLogic = require(Shared:WaitForChild("Logic"):WaitForChild("Match"))
local Net = require(script.Parent.Net)
local Util = require(script.Parent.Util)
local SecurityService = require(script.Parent.SecurityService)
local MatchService = require(script.Parent.MatchService)
local ReconnectService = require(script.Parent.ReconnectService)
local WorldBuilder = require(script.Parent.WorldBuilder)
local ProfileService = require(script.Parent.ProfileService)

local LobbyService = {}

-- Optional per-box capacity overrides, e.g. { [9] = 4, [10] = 2 }. Clamped to 1..maxPlayers.
local BOX_MAX: { [number]: number } = {}
local PAD_COOLDOWN = 1 -- s between pad-touch joins per player
local PAD_BLOCK_AFTER_LEAVE = 5 -- s a pad ignores a player who just left via the UI

type Box = {
	id: number,
	max: number,
	players: { Player }, -- join order
	bots: { string }, -- AI fillers (difficulty names), in the order the host added them
	host: Player?,
	status: string, -- "waiting" | "starting"
}

local boxes: { Box } = {}
local playerBox: { [Player]: number } = {}
local launching: { [Player]: boolean } = {}
local padCooldown: { [Player]: number } = {}
local broadcastQueued = false

-- ===== State broadcast =======================================================================

local function boxState(box: Box): any
	local list = {}
	for _, p in box.players do
		table.insert(list, { id = tostring(p.UserId), name = p.DisplayName })
	end
	return {
		id = box.id,
		players = list,
		bots = table.clone(box.bots),
		humans = #box.players,
		host = if box.host then tostring(box.host.UserId) else nil,
		hostName = if box.host then box.host.DisplayName else nil,
		count = #box.players + #box.bots, -- seats taken
		max = box.max,
		status = box.status,
		ranked = MatchLogic.isRankedLineup(#box.players, #box.bots),
	}
end

local function fullState(): any
	local states = {}
	for _, box in boxes do
		table.insert(states, boxState(box))
	end
	return { boxes = states }
end

local function broadcastNow()
	broadcastQueued = false
	local state = fullState()
	for _, s in state.boxes do
		WorldBuilder.updatePad(s)
	end
	Net.sendAll("LobbyState", state)
end

-- Coalesce several changes in one frame into one broadcast.
local function scheduleBroadcast()
	if not broadcastQueued then
		broadcastQueued = true
		task.defer(broadcastNow)
	end
end

function LobbyService.sendState(player: Player)
	Net.send("LobbyState", player, fullState())
end

-- ===== Box membership (all synchronous) ======================================================

local function removeFromBox(player: Player)
	local id = playerBox[player]
	if not id then
		return
	end
	local box = boxes[id]
	local idx = table.find(box.players, player)
	if idx then
		table.remove(box.players, idx)
	end
	playerBox[player] = nil
	if box.host == player then
		box.host = box.players[1] -- next in join order (Decision 63); the bot list stays
	end
	if #box.players == 0 then
		box.host = nil
		table.clear(box.bots) -- nobody left to own the AI fillers
	end
	scheduleBroadcast()
end

local function busy(player: Player): boolean
	return MatchService.isInMatch(player) or launching[player] == true or ReconnectService.isTeleporting(player)
end

function LobbyService.join(player: Player, boxId: number)
	if busy(player) then
		return
	end
	local box = boxes[boxId]
	if not box or playerBox[player] == boxId then
		return
	end
	if box.status ~= "waiting" then
		Net.notify(player, "BOX_BUSY")
		return
	end
	if #box.players >= box.max then
		Net.notify(player, "BOX_FULL")
		return
	end
	removeFromBox(player)
	-- Seat rule: a human takes priority over an AI filler; drop the last bot to make room.
	if #box.players + #box.bots >= box.max and #box.bots > 0 then
		table.remove(box.bots)
		if box.host then
			Net.notify(box.host, "BOT_REPLACED")
		end
	end
	table.insert(box.players, player)
	playerBox[player] = boxId
	if not box.host then
		box.host = player
	end
	scheduleBroadcast()
end

function LobbyService.leave(player: Player)
	local id = playerBox[player]
	if id and boxes[id].status ~= "waiting" then
		Net.notify(player, "BOX_STARTING") -- the teleport is already under way
		return
	end
	if id then
		padCooldown[player] = os.clock() + PAD_BLOCK_AFTER_LEAVE
	end
	removeFromBox(player)
end

-- ===== AI fillers (owner decision O-4) =======================================================

-- bots already validated by SecurityService (list of difficulty names, <= maxPlayers - 1).
function LobbyService.configure(player: Player, opts: any)
	local id = playerBox[player]
	local box = id and boxes[id]
	if not box or box.host ~= player then
		Net.notify(player, "ERR_NOT_HOST")
		return
	end
	if box.status ~= "waiting" then
		Net.notify(player, "BOX_STARTING")
		return
	end
	local bots = opts.bots
	if #box.players + #bots > box.max then
		Net.notify(player, "ERR_NO_FREE_SEATS")
		return
	end
	box.bots = table.clone(bots)
	scheduleBroadcast()
end

-- ===== Starting matches ======================================================================

-- players: who goes; opts = { bots = { difficulty... }, kind }; box: the box they came from (or nil).
local function launch(box: Box?, players: { Player }, opts: any)
	if Util.isStudio then
		local ok, reason = MatchService.canStartInProcess()
		if not ok then
			for _, p in players do
				Net.notify(p, reason or "ERR_GENERIC")
			end
			return
		end
		for _, p in players do
			removeFromBox(p)
		end
		local started, why = MatchService.startInProcess(players, opts)
		if not started then
			for _, p in players do
				Net.notify(p, why or "ERR_GENERIC")
			end
		end
		return
	end

	-- Live: reserve a match server and teleport (yields, so mark everything first). While the box
	-- is "starting", nobody can join or leave it and the host cannot change the bots, so the
	-- lineup that was checked is the lineup that is launched (minus players who quit the game;
	-- ReconnectService.launchMatch re-checks the lineup after its yield).
	if box then
		box.status = "starting"
	end
	for _, p in players do
		launching[p] = true
	end
	scheduleBroadcast()
	task.spawn(function()
		local ok, reason = ReconnectService.launchMatch(players, opts, function(p)
			Net.notify(p, "TELEPORT_FAILED")
		end)
		for _, p in players do
			launching[p] = nil
		end
		if box then
			box.status = "waiting"
		end
		if ok then
			-- They are on their way; free the box right away (an emptied box also drops its bots).
			for _, p in players do
				removeFromBox(p)
			end
		else
			for _, p in players do
				if p.Parent == Players then
					Net.notify(p, reason or "TELEPORT_FAILED")
				end
			end
		end
		scheduleBroadcast()
	end)
end

function LobbyService.hostStart(player: Player)
	local id = playerBox[player]
	local box = id and boxes[id]
	if not box or box.host ~= player then
		Net.notify(player, "ERR_NOT_HOST")
		return
	end
	if box.status ~= "waiting" or busy(player) then
		return
	end
	-- 2+ humans (with or without bots), or 1 human + at least one bot.
	local participants = #box.players + #box.bots
	if #box.players < 1 or participants < math.max(2, Config.Match.minPlayersMultiplayer) then
		Net.notify(player, "ERR_NEED_PLAYERS", { n = Config.Match.minPlayersMultiplayer })
		return
	end
	for _, p in box.players do
		if MatchService.isInMatch(p) or ReconnectService.isTeleporting(p) then
			return -- a member is still on the way out of an old match; try again in a moment
		end
	end
	local kind = if #box.players >= 2 then "multi" else "solo"
	launch(box, table.clone(box.players), { bots = table.clone(box.bots), kind = kind, minParticipants = 2 })
end

-- opts already validated and normalised: { bots = { difficulty... } } (empty = survival)
function LobbyService.startSolo(player: Player, opts: any)
	if busy(player) then
		return
	end
	local id = playerBox[player]
	local box = id and boxes[id] or nil
	if box then
		if #box.players > 1 then
			Net.notify(player, "ERR_SOLO_ALONE")
			return
		end
		if box.status ~= "waiting" then
			return
		end
	end
	local kind = if #opts.bots == 0 then "survival" else "solo"
	launch(box, { player }, { bots = opts.bots, kind = kind, minParticipants = 1 })
end

-- ===== "New match": matchmake into a waiting box ==============================================

-- Puts the player into the waiting box with the most humans that still has a seat for a human
-- (a bot gives way, see join); with no such box, the first empty box (the player becomes host).
function LobbyService.autoJoin(player: Player): boolean
	if busy(player) or playerBox[player] or player.Parent ~= Players then
		return false
	end
	local best, bestHumans = nil, 0
	local empty = nil
	for _, box in boxes do
		if box.status == "waiting" and #box.players < box.max then
			if #box.players > bestHumans then
				best, bestHumans = box, #box.players
			elseif #box.players == 0 and not empty then
				empty = box
			end
		end
	end
	local target = best or empty
	if not target then
		return false
	end
	LobbyService.join(player, target.id)
	if playerBox[player] == target.id then
		Net.notify(player, "AUTO_JOINED_BOX", { n = target.id })
		return true
	end
	return false
end

-- Live lobbies: the match server teleports "New match" players with TeleportData.autoJoin. That
-- data is relayed by the client, which is fine here: it only asks for something the player
-- could do by tapping Join.
local function wantsAutoJoin(player: Player): boolean
	local ok, joinData = pcall(function()
		return player:GetJoinData()
	end)
	local data = ok and type(joinData) == "table" and joinData.TeleportData or nil
	return type(data) == "table" and data.autoJoin == true
end

-- ===== Returning from an in-process (Studio) match ===========================================

local function returnToLobby(player: Player, opts: any?)
	if player.Parent ~= Players then
		return
	end
	task.spawn(function()
		pcall(function()
			player:LoadCharacter() -- respawns at the lobby SpawnLocation, un-parked
		end)
		if type(opts) == "table" and opts.autoJoin then
			LobbyService.autoJoin(player)
		end
		LobbyService.sendState(player)
		ProfileService.mergeInbox(player.UserId) -- "on lobby join"
	end)
end

-- ===== Pads ==================================================================================

local function connectPads()
	for boxId, trigger in WorldBuilder.padTriggers() do
		trigger.Touched:Connect(function(hit: BasePart)
			local model = hit:FindFirstAncestorOfClass("Model")
			local player = model and Players:GetPlayerFromCharacter(model)
			if not player or playerBox[player] == boxId then
				return
			end
			local now = os.clock()
			if (padCooldown[player] or 0) > now then
				return
			end
			padCooldown[player] = now + PAD_COOLDOWN
			LobbyService.join(player, boxId)
		end)
	end
end

-- ===== Lifecycle =============================================================================

function LobbyService.start()
	for i = 1, Config.Match.lobbyBoxes do
		local max = math.clamp(math.floor(BOX_MAX[i] or Config.Match.maxPlayers), 1, Config.Match.maxPlayers)
		boxes[i] = { id = i, max = max, players = {}, bots = {}, host = nil, status = "waiting" }
	end

	SecurityService.on("LobbyJoinBox", LobbyService.join)
	SecurityService.on("LobbyLeaveBox", function(player)
		LobbyService.leave(player)
	end)
	SecurityService.on("LobbyStart", function(player)
		LobbyService.hostStart(player)
	end)
	SecurityService.on("LobbyStartSolo", LobbyService.startSolo)
	SecurityService.on("LobbyConfigureBox", LobbyService.configure)
	MatchService.setReturnToLobbyHandler(returnToLobby)
	connectPads()

	Players.PlayerAdded:Connect(function(player)
		-- Studio in-process: a player rejoining the same server goes straight back to their match.
		if not MatchService.tryRejoin(player) then
			LobbyService.sendState(player)
			if not Util.isStudio and wantsAutoJoin(player) then
				task.delay(1, LobbyService.autoJoin, player) -- after the reconnect check had its turn
			end
		end
	end)
	Players.PlayerRemoving:Connect(function(player)
		removeFromBox(player) -- transfers host if needed
		launching[player] = nil
		padCooldown[player] = nil
	end)
	broadcastNow()
end

return LobbyService
