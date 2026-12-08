--!nonstrict
-- LobbyService: ten match boxes (Config.Match.lobbyBoxes), solo entry, host rules.
--   * A player is in at most one box; a box never exceeds its max (1..10, default 10).
--     All box mutations are synchronous (no yields), so concurrent joins cannot overfill.
--   * First player in a box is host; when the host leaves (box or game) the next player in join
--     order becomes host (Decision 63).
--   * Host starts a multiplayer match with >= minPlayersMultiplayer humans; a player alone in a
--     box (or in no box) may start solo: LobbyStartSolo({ai = 0..9, difficulty}); ai = 0 is survival.
--   * Join by touching a box pad or via the LobbyJoinBox remote.
--   * LobbyState is broadcast (coalesced per frame) on every change; pads mirror it.
--   * Live servers reserve a match server and teleport; Studio runs the match in-process.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))
local Net = require(script.Parent.Net)
local Util = require(script.Parent.Util)
local SecurityService = require(script.Parent.SecurityService)
local MatchService = require(script.Parent.MatchService)
local ReconnectService = require(script.Parent.ReconnectService)
local WorldBuilder = require(script.Parent.WorldBuilder)

local LobbyService = {}

-- Optional per-box capacity overrides, e.g. { [9] = 4, [10] = 2 }. Clamped to 1..maxPlayers.
local BOX_MAX: { [number]: number } = {}
local PAD_COOLDOWN = 1 -- s between pad-touch joins per player
local PAD_BLOCK_AFTER_LEAVE = 5 -- s a pad ignores a player who just left via the UI

type Box = {
	id: number,
	max: number,
	players: { Player }, -- join order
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
		host = if box.host then tostring(box.host.UserId) else nil,
		hostName = if box.host then box.host.DisplayName else nil,
		count = #box.players,
		max = box.max,
		status = box.status,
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
		box.host = box.players[1] -- next in join order (Decision 63)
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
	table.insert(box.players, player)
	playerBox[player] = boxId
	if not box.host then
		box.host = player
	end
	scheduleBroadcast()
end

function LobbyService.leave(player: Player)
	if playerBox[player] then
		padCooldown[player] = os.clock() + PAD_BLOCK_AFTER_LEAVE
	end
	removeFromBox(player)
end

-- ===== Starting matches ======================================================================

-- players: who goes; opts = { ai, difficulty, kind }; box: the box they came from (or nil).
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

	-- Live: reserve a match server and teleport (yields, so mark everything first).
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
			-- They are on their way; free the box right away.
			for _, p in players do
				removeFromBox(p)
			end
		else
			for _, p in players do
				Net.notify(p, reason or "TELEPORT_FAILED")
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
	if box.status ~= "waiting" then
		return
	end
	if #box.players < Config.Match.minPlayersMultiplayer then
		Net.notify(player, "ERR_NEED_PLAYERS", { n = Config.Match.minPlayersMultiplayer })
		return
	end
	launch(box, table.clone(box.players), { ai = 0, difficulty = SecurityService.DEFAULT_DIFFICULTY, kind = "multi" })
end

-- opts already validated: { ai = 0..9, difficulty }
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
	local kind = if opts.ai == 0 then "survival" else "solo"
	launch(box, { player }, { ai = opts.ai, difficulty = opts.difficulty, kind = kind })
end

-- ===== Returning from an in-process (Studio) match ===========================================

local function returnToLobby(player: Player)
	if player.Parent ~= Players then
		return
	end
	task.spawn(function()
		pcall(function()
			player:LoadCharacter() -- respawns at the lobby SpawnLocation, un-parked
		end)
		LobbyService.sendState(player)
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
		boxes[i] = { id = i, max = max, players = {}, host = nil, status = "waiting" }
	end

	SecurityService.on("LobbyJoinBox", LobbyService.join)
	SecurityService.on("LobbyLeaveBox", function(player)
		LobbyService.leave(player)
	end)
	SecurityService.on("LobbyStart", function(player)
		LobbyService.hostStart(player)
	end)
	SecurityService.on("LobbyStartSolo", LobbyService.startSolo)
	MatchService.setReturnToLobbyHandler(returnToLobby)
	connectPads()

	Players.PlayerAdded:Connect(function(player)
		-- Studio in-process: a player rejoining the same server goes straight back to their match.
		if not MatchService.tryRejoin(player) then
			LobbyService.sendState(player)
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
