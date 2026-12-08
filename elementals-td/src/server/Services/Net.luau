--!nonstrict
-- Creates ReplicatedStorage.Remotes from the shared contract (Net/Remotes.luau) and offers small
-- send helpers. Every send checks that the player is still in the game.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Remotes = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Net"):WaitForChild("Remotes"))

local Net = {}

local remotes: { [string]: Instance } = {}

function Net.build()
	local old = ReplicatedStorage:FindFirstChild(Remotes.FOLDER)
	if old then
		old:Destroy()
	end
	local folder = Instance.new("Folder")
	folder.Name = Remotes.FOLDER
	for _, name in Remotes.C2S do
		local r = Instance.new("RemoteEvent")
		r.Name = name
		r.Parent = folder
		remotes[name] = r
	end
	for _, name in Remotes.S2C do
		local r = Instance.new("RemoteEvent")
		r.Name = name
		r.Parent = folder
		remotes[name] = r
	end
	for _, name in Remotes.S2C_UNRELIABLE do
		local r = Instance.new("UnreliableRemoteEvent")
		r.Name = name
		r.Parent = folder
		remotes[name] = r
	end
	-- Parent last so clients see a complete folder.
	folder.Parent = ReplicatedStorage
end

function Net.remote(name: string): any
	local r = remotes[name]
	assert(r, "unknown remote " .. tostring(name))
	return r
end

local function present(player: Player): boolean
	return typeof(player) == "Instance" and player:IsA("Player") and player.Parent == Players
end

function Net.send(name: string, player: Player, payload: any)
	if present(player) then
		Net.remote(name):FireClient(player, payload)
	end
end

function Net.sendAll(name: string, payload: any)
	Net.remote(name):FireAllClients(payload)
end

-- Localised toast (client resolves the key through Locale).
function Net.notify(player: Player, key: string, params: { [string]: any }?)
	Net.send("Notify", player, { key = key, params = params })
end

return Net
