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
--   * Join by stepping on a box pad or via the LobbyJoinBox remote. Both run the same checks
--     (tryJoin: busy player, box starting, box full, already in it, host hand-over) and share the
--     LobbyJoinBox rate budget (SecurityService.consume). Pads add a per-player debounce, a longer
--     pause after a refused pad join (no toast spam while walking on a full pad) and a pad block:
--     after Leave / Join in the menu, the pad the player is standing on is ignored until they
--     have walked off it (checked on TouchEnded by position, so no flicker).
--   * Walking OFF a pad does NOT leave the box (playtest 1 decision): TouchEnded fires many times
--     while an avatar moves, so auto-leave would flicker. Leave = the Leave button, or stepping on
--     another pad (moves you to that box). Every join/leave/move gets a toast (BOX_JOINED, ...).
--   * LobbyState is broadcast (coalesced per frame) on every change; pads mirror it.
--   * Live servers reserve a match server and teleport; Studio runs the match in-process.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local MatchLogic = require(Shared:WaitForChild("Logic"):WaitForChild("Match"))
local Net = require(script.Parent.Net)
local Util = require(script.Parent.Util)

-- Owner decision D-PRIVATE-UNRANKED (11 Dec): matches started from a private (VIP) server are never
-- ranked. A reserved match server has PrivateServerOwnerId 0; a lobby with an owner is a private server.
local IS_PRIVATE_SERVER = game.PrivateServerId ~= "" and game.PrivateServerOwnerId ~= 0
local SecurityService = require(script.Parent.SecurityService)
local MatchService = require(script.Parent.MatchService)
local ReconnectService = require(script.Parent.ReconnectService)
local WorldBuilder = require(script.Parent.WorldBuilder)
local ProfileService = require(script.Parent.ProfileService)

local LobbyService = {}

-- Optional per-box capacity overrides, e.g. { [9] = 4, [10] = 2 }. Clamped to 1..maxPlayers.
local BOX_MAX: { [number]: number } = {}
local PAD_COOLDOWN = 1 -- s between pad-touch join attempts per player (Touched debounce)
local PAD_REFUSED_COOLDOWN = 3 -- s after a refused pad join (box full / starting): one toast, not one per step
local PAD_MARGIN = 1 -- studs around a trigger that still count as "on the pad" for the walk-off check
local PAD_WALKOFF_CHECK = 0.4 -- s after TouchEnded before the walk-off position check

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
local padBlock: { [Player]: number } = {} -- pad (box id) ignored until the player walks off it
local padCheckPending: { [Player]: boolean } = {}
local padTriggers: { [number]: BasePart } = {}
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
		ranked = MatchLogic.isRankedLineup(#box.players, #box.bots) and not IS_PRIVATE_SERVER,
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

-- The one join path (menu, pad, "New match"). Returns ok, refusal key (nil = silent no-op:
-- busy player, unknown box, already in it). Synchronous, so concurrent joins cannot overfill.
local function tryJoin(player: Player, boxId: number): (boolean, string?)
	if busy(player) then
		return false, nil
	end
	local box = boxes[boxId]
	if not box or playerBox[player] == boxId then
		return false, nil
	end
	if box.status ~= "waiting" then
		return false, "BOX_BUSY"
	end
	if #box.players >= box.max then
		return false, "BOX_FULL"
	end
	local from = playerBox[player]
	if from and boxes[from].status ~= "waiting" then
		return false, "BOX_STARTING" -- own box is launching (normally already caught by busy)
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
	return true, nil
end

local function notifyJoined(player: Player, from: number?, boxId: number)
	if from then
		Net.notify(player, "BOX_SWITCHED", { from = from, n = boxId })
	else
		Net.notify(player, "BOX_JOINED", { n = boxId })
	end
end

-- ===== Pad geometry (walk-off checks) ========================================================

local function rootPart(player: Player): BasePart?
	local char = player.Character
	local hrp = char and char:FindFirstChild("HumanoidRootPart")
	return if hrp and hrp:IsA("BasePart") then hrp else nil
end

-- Box id of the pad the player's avatar stands on (trigger volume + margin), or nil.
local function padUnder(player: Player): number?
	local hrp = rootPart(player)
	if not hrp then
		return nil
	end
	for boxId, trigger in padTriggers do
		local rel = trigger.CFrame:PointToObjectSpace(hrp.Position)
		local half = trigger.Size / 2
		if math.abs(rel.X) <= half.X + PAD_MARGIN and math.abs(rel.Z) <= half.Z + PAD_MARGIN and math.abs(rel.Y) <= half.Y + 4 then
			return boxId
		end
	end
	return nil
end

-- After a menu Join/Leave: the pad under the player (if it is not their box now) is ignored
-- until they walk off it, so standing still or shuffling on it does not undo the menu action.
local function blockPadUnder(player: Player)
	local under = padUnder(player)
	if under and under ~= playerBox[player] then
		padBlock[player] = under
	else
		padBlock[player] = nil
	end
end

-- LobbyJoinBox remote (validated + rate-limited by SecurityService).
function LobbyService.join(player: Player, boxId: number)
	local from = playerBox[player]
	local ok, why = tryJoin(player, boxId)
	if ok then
		notifyJoined(player, from, boxId)
		blockPadUnder(player)
	elseif why then
		Net.notify(player, why)
	end
end

function LobbyService.leave(player: Player)
	local id = playerBox[player]
	if not id then
		return
	end
	if boxes[id].status ~= "waiting" then
		Net.notify(player, "BOX_STARTING") -- the teleport is already under way
		return
	end
	removeFromBox(player)
	Net.notify(player, "BOX_LEFT", { n = id })
	blockPadUnder(player)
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
	if IS_PRIVATE_SERVER then
		opts.unranked = true -- D-PRIVATE-UNRANKED
	end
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
		elseif reason ~= "TELEPORT_FAILED" then
			-- (TELEPORT_FAILED was already shown per player by the onFail callback above.)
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
	tryJoin(player, target.id)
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

local function playerFromHit(hit: BasePart): Player?
	local model = hit:FindFirstAncestorOfClass("Model")
	return if model then Players:GetPlayerFromCharacter(model) else nil
end

local function padJoin(player: Player, boxId: number)
	if playerBox[player] == boxId then
		return -- already in this box (most Touched events end here)
	end
	local blocked = padBlock[player]
	if blocked == boxId then
		return -- menu Join/Leave while standing here; ignored until the player walks off
	elseif blocked then
		padBlock[player] = nil -- they are on another pad, so they left the blocked one
	end
	local now = os.clock()
	if (padCooldown[player] or 0) > now then
		return
	end
	padCooldown[player] = now + PAD_COOLDOWN
	-- Same budget as the LobbyJoinBox remote; an empty bucket is ignored (no abuse score).
	if not SecurityService.consume(player, "LobbyJoinBox") then
		return
	end
	local from = playerBox[player]
	local ok, why = tryJoin(player, boxId)
	if ok then
		notifyJoined(player, from, boxId)
	elseif why then
		padCooldown[player] = now + PAD_REFUSED_COOLDOWN
		Net.notify(player, why)
	end
end

-- TouchEnded fires for every limb while walking, so it only schedules one position check.
local function padTouchEnded(player: Player, boxId: number)
	if padBlock[player] ~= boxId or padCheckPending[player] then
		return
	end
	padCheckPending[player] = true
	task.delay(PAD_WALKOFF_CHECK, function()
		padCheckPending[player] = nil
		if padBlock[player] == boxId and padUnder(player) ~= boxId then
			padBlock[player] = nil
		end
	end)
end

local function connectPads()
	padTriggers = WorldBuilder.padTriggers()
	for boxId, trigger in padTriggers do
		trigger.Touched:Connect(function(hit: BasePart)
			local player = playerFromHit(hit)
			if player then
				padJoin(player, boxId)
			end
		end)
		trigger.TouchEnded:Connect(function(hit: BasePart)
			local player = playerFromHit(hit)
			if player then
				padTouchEnded(player, boxId)
			end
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
	ReconnectService.setLobbyBusyCheck(function(player)
		return launching[player] == true
	end)
	connectPads()

	local function onPlayerAdded(player: Player)
		player.CharacterAdded:Connect(function()
			padBlock[player] = nil -- a fresh avatar spawns at the lobby spawn, off every pad
		end)
		-- Studio in-process: a player rejoining the same server goes straight back to their match.
		if not MatchService.tryRejoin(player) then
			LobbyService.sendState(player)
			if not Util.isStudio and wantsAutoJoin(player) then
				task.delay(1, LobbyService.autoJoin, player) -- after the reconnect check had its turn
			end
		end
	end
	Players.PlayerAdded:Connect(onPlayerAdded)
	-- Players who were already here when the lobby started (slow boot in Play Solo; QA MN-5).
	for _, player in Players:GetPlayers() do
		task.spawn(onPlayerAdded, player)
	end
	Players.PlayerRemoving:Connect(function(player)
		removeFromBox(player) -- transfers host if needed
		launching[player] = nil
		padCooldown[player] = nil
		padBlock[player] = nil
		padCheckPending[player] = nil
	end)
	broadcastNow()
end

return LobbyService
