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
	"Environment", -- [Track 1] client scenery + lighting quality toggles (after BoardRenderer: Quality started)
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
	"Tutorial", -- [Track 11] first-match tips (after Hud/State; reads ctx.Hud.freeRect)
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

-- [Track 6] Studio in-process matches: the server moved us back to the lobby without a choice of
-- ours (match aborted, post-match timer ran out). Live servers teleport instead (fresh client).
ctx.State.on("notify", function(n)
	if type(n) == "table" and n.key == "RETURNED_TO_LOBBY" and ctx.State.mode == "match" then
		ctx.State.leaveMatch()
		-- The HUD hides with the match screen, so repeat the notice in the lobby (QA MN-A).
		task.defer(function()
			if ctx.LobbyUI and ctx.LobbyUI.toast then
				ctx.LobbyUI.toast(ctx.Ui.t(n.key, n.params))
			end
		end)
	end
end)

ctx.Net.send(ctx.Net.Remotes.C2S.ClientReady)
