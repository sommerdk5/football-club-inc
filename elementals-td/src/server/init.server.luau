--!nonstrict
-- Server boot (ARCHITECTURE §6). One place, two runtime modes:
--   * Match mode: a reserved server (PrivateServerId set, no owner) runs exactly one match.
--   * Lobby mode: everything else (public servers, Studio). In Studio the lobby also runs
--     matches in-process, because TeleportService does not work there.
local RunService = game:GetService("RunService")

local Services = script:WaitForChild("Services")
local Net = require(Services.Net)
local SecurityService = require(Services.SecurityService)
local ProfileService = require(Services.ProfileService)
local ReconnectService = require(Services.ReconnectService)
local WorldBuilder = require(Services.WorldBuilder)
local MatchService = require(Services.MatchService)
local LobbyService = require(Services.LobbyService)
local LeaderboardService = require(Services.LeaderboardService)

local isReserved = game.PrivateServerId ~= "" and game.PrivateServerOwnerId == 0
local mode = if isReserved and not RunService:IsStudio() then "match" else "lobby"
print(string.format("[Server] Elementals TD booting in %s mode%s", mode, if RunService:IsStudio() then " (Studio)" else ""))

-- 1. Remotes first, then the gatekeeper that connects every client->server remote.
Net.build()
SecurityService.start()

-- 2. Persistence and world.
ProfileService.start()
WorldBuilder.build(mode)
ReconnectService.start(mode)
LeaderboardService.start(mode) -- D-LB-ALPHA: after ProfileService (stats hook) and WorldBuilder (sign)

-- 3. Game services.
if mode == "match" then
	MatchService.startMatchServer()
else
	MatchService.start()
	LobbyService.start()
end

-- ClientReady: (re)send whatever the client needs for its current screen.
SecurityService.on("ClientReady", function(player)
	if MatchService.resendInit(player) then
		return
	end
	if mode == "lobby" then
		LobbyService.sendState(player)
	end
end)
