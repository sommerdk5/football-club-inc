-- Elementals TD client boot. Waits for the server's Remotes folder, starts every controller in
-- dependency order with a shared context table, then tells the server the client is ready.
-- The client never decides game outcomes: it renders server state and sends intents.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

ReplicatedStorage:WaitForChild("Shared")
ReplicatedStorage:WaitForChild("Remotes")

local Controllers = script:WaitForChild("Controllers")

-- Start order matters: later controllers use earlier ones through `ctx`.
local ORDER = {
	"Ui",
	"Net",
	"State",
	"Audio",
	"CameraController",
	"BoardRenderer",
	"Hud",
	"InputController",
	"TowerMenu",
	"MonsterCard",
	"BossBar",
	"MonsterShop",
	"OpponentPanel",
	"NextWavePanel",
	"Results",
	"LobbyUI",
}

local ctx = {}
for _, name in ORDER do
	ctx[name] = require(Controllers:WaitForChild(name))
end
for _, name in ORDER do
	local ok, err = pcall(ctx[name].start, ctx)
	if not ok then
		warn(("[Client] %s.start failed: %s"):format(name, tostring(err)))
	end
end

ctx.Net.send(ctx.Net.Remotes.C2S.ClientReady)
