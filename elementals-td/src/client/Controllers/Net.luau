-- Thin wrapper around ReplicatedStorage.Remotes (contract: Shared/Net/Remotes.luau).
--   Net.send(name, ...)          fire a client->server RemoteEvent
--   Net.on(name, fn)             listen to a server->client (reliable or unreliable) event
--   Net.command(cmd):andThen(fn) MatchCommand with an incrementing seq; fn(ok, reason, data)
--                                runs when the matching CommandResult arrives (or ok=false,
--                                reason="TIMEOUT" after COMMAND_TIMEOUT seconds).
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Remotes = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Net"):WaitForChild("Remotes"))

local Net = {}

local COMMAND_TIMEOUT = 8

local folder: Instance? = nil
local cache: { [string]: Instance } = {}
local seq = 0
local pending: { [number]: any } = {}
local resultListeners: { (any, any) -> () } = {}

local function remote(name: string): any
	local r = cache[name]
	if r then
		return r
	end
	if not folder then
		return nil
	end
	r = folder:WaitForChild(name, 10)
	if not r then
		warn("[Net] remote missing: " .. name)
		return nil
	end
	cache[name] = r
	return r
end

function Net.send(name: string, ...: any)
	local r = remote(name)
	if r then
		r:FireServer(...)
	end
end

function Net.on(name: string, fn: (...any) -> ()): RBXScriptConnection?
	local r = remote(name)
	if r then
		return r.OnClientEvent:Connect(fn)
	end
	return nil
end

-- Global observer of every CommandResult (used by the HUD for failure toasts).
function Net.onCommandResult(fn: (cmd: any, result: any) -> ())
	table.insert(resultListeners, fn)
end

local function resolve(entry: any, ok: boolean, reason: string?, data: any)
	if entry.done then
		return
	end
	entry.done = true
	entry.result = { ok = ok, reason = reason, data = data }
	for _, fn in entry.callbacks do
		task.spawn(fn, ok, reason, data)
	end
	for _, fn in resultListeners do
		task.spawn(fn, entry.cmd, entry.result)
	end
end

function Net.command(cmd: { [string]: any })
	seq += 1
	local mySeq = seq
	cmd.seq = mySeq
	local entry = { cmd = cmd, callbacks = {}, done = false, result = nil }
	pending[mySeq] = entry
	Net.send(Remotes.C2S.MatchCommand, cmd)
	task.delay(COMMAND_TIMEOUT, function()
		if pending[mySeq] == entry then
			pending[mySeq] = nil
			resolve(entry, false, "TIMEOUT", nil)
		end
	end)
	local hook = {}
	function hook:andThen(fn: (ok: boolean, reason: string?, data: any) -> ())
		if entry.done then
			task.spawn(fn, entry.result.ok, entry.result.reason, entry.result.data)
		else
			table.insert(entry.callbacks, fn)
		end
		return hook
	end
	return hook
end

function Net.start(_ctx)
	folder = ReplicatedStorage:WaitForChild(Remotes.FOLDER)
	Net.on(Remotes.S2C.CommandResult, function(res: any)
		if type(res) ~= "table" or type(res.seq) ~= "number" then
			return
		end
		local entry = pending[res.seq]
		if entry then
			pending[res.seq] = nil
			resolve(entry, res.ok == true, res.reason, res.data)
		end
	end)
end

Net.Remotes = Remotes

return Net
