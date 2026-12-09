--!nonstrict
-- Small server-only helpers shared by the services (no game state here).
local RunService = game:GetService("RunService")

local Util = {}

Util.isStudio = RunService:IsStudio()

local function configuredEnv(): string?
	local env = workspace:GetAttribute("DataEnv")
	if type(env) ~= "string" or #env < 1 or #env > 16 or not string.match(env, "^[%w_]+$") then
		return nil
	end
	return env
end

-- True when the place sets a valid Workspace attribute DataEnv.
function Util.dataEnvConfigured(): boolean
	return configuredEnv() ~= nil
end

-- Datastore / MemoryStore environment suffix ("dev", "test", "prod"), from a server attribute so
-- dev/test/prod data never mix (ARCHITECTURE §8). Missing or odd values:
--   * Studio: "dev" (local testing).
--   * Live servers: "unset", never "dev" (QA F-m19), with a loud warning. ProfileService also
--     refuses to persist profiles in that case (Util.dataEnvConfigured), so a production place
--     published without the attribute cannot write player data into the dev stores.
local warnedEnv = false
function Util.dataEnv(): string
	local env = configuredEnv()
	if env then
		return env
	end
	if Util.isStudio then
		return "dev"
	end
	if not warnedEnv then
		warnedEnv = true
		warn("[ETD] Workspace attribute DataEnv is missing or invalid on a live server: profiles are NOT saved this session (in-memory only); set DataEnv (\"test\" / \"prod\") in this place (docs/SETUP.md)")
	end
	return "unset"
end

function Util.deepCopy(value: any): any
	if type(value) ~= "table" then
		return value
	end
	local out = {}
	for k, v in value do
		out[k] = Util.deepCopy(v)
	end
	return out
end

function Util.playerId(player: Player): string
	return tostring(player.UserId)
end

-- Calls fn() up to `attempts` times with exponential backoff (1, 2, 4 ... capped at 16 s).
-- Returns (true, results...) or (false, lastError).
function Util.retry(label: string, attempts: number, fn: () -> ...any): (boolean, ...any)
	local delay = 1
	local lastErr = nil
	for attempt = 1, attempts do
		local result = table.pack(pcall(fn))
		if result[1] then
			return table.unpack(result, 1, result.n)
		end
		lastErr = result[2]
		warn(string.format("[%s] attempt %d/%d failed: %s", label, attempt, attempts, tostring(lastErr)))
		if attempt < attempts then
			task.wait(delay)
			delay = math.min(delay * 2, 16)
		end
	end
	return false, lastErr
end

return Util
