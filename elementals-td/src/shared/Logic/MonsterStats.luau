--!strict
-- Pure helpers that let the client describe a monster it only knows from a snapshot record
-- (typeId, hp fraction, flags, hpCode): exact max HP, speed, element match-ups and specials.
--
-- hpCode (one byte in the snapshot record, Snapshot.luau) says which difficulty curve scaled the
-- monster, so the client can recompute its max HP with the same formula the server used:
--   0          unknown (client shows the HP percentage only)
--   1..127     automatic wave n:  hp * Waves.hpMult(n) (* Waves.bossHpScale for bosses)
--   128 + n    sent while wave n was the latest wave: hp * Waves.sentHpMult(n)
-- The server only sends a code after checking that it reproduces the monster's real maxHp, so a
-- client never shows a wrong absolute number (it falls back to percent instead).
local Config = require(script.Parent.Parent.Config)
local Waves = require(script.Parent.Waves)

local MonsterStats = {}

MonsterStats.UNKNOWN = 0
MonsterStats.MAX_WAVE = 127
MonsterStats.SENT = 128

function MonsterStats.isBoss(typeId: string?): boolean
	local def = typeId and Config.monsterById[typeId]
	return def ~= nil and type(def.specials) == "table" and def.specials.boss == true
end

-- Returns kind ("wave" | "sent" | nil) and the wave index for a code.
function MonsterStats.decode(code: number?): (string?, number?)
	if type(code) ~= "number" or code <= 0 or code > 255 then
		return nil, nil
	end
	if code >= MonsterStats.SENT then
		local n = code - MonsterStats.SENT
		if n < 1 then
			return nil, nil
		end
		return "sent", n
	end
	return "wave", code
end

-- The hpMult the server applied for this code (same operation order as Waves.generate /
-- Match.sendMonsters, so the result is bit-identical), or nil when unknown.
function MonsterStats.hpMult(typeId: string?, code: number?): number?
	local kind, n = MonsterStats.decode(code)
	if not kind or not n or not typeId or not Config.monsterById[typeId] then
		return nil
	end
	if kind == "sent" then
		return Waves.sentHpMult(n)
	end
	return Waves.hpMult(n) * (if MonsterStats.isBoss(typeId) then Config.Waves.bossHpScale else 1)
end

function MonsterStats.maxHp(typeId: string?, code: number?): number?
	local mult = MonsterStats.hpMult(typeId, code)
	if not mult then
		return nil
	end
	return (Config.monsterById[typeId :: string]).hp * mult
end

-- Movement speed in cells per second before slows / berserk (sent monsters: speedMult 1).
function MonsterStats.speed(typeId: string?, code: number?): number
	local def = typeId and Config.monsterById[typeId]
	if not def then
		return 0
	end
	local kind, n = MonsterStats.decode(code)
	if kind == "wave" and n then
		return def.speed * Waves.speedMult(n)
	end
	return def.speed
end

-- Sent monsters carry hpMult = Waves.sentHpMult(wave at purchase); find that wave once per value.
local sentWaveCache: { [number]: number } = {}
local sentWaveCacheSize = 0

local function sentWaveFor(hpMult: number): number?
	local cached = sentWaveCache[hpMult]
	if cached then
		return if cached > 0 then cached else nil
	end
	local found = 0
	for n = 1, MonsterStats.MAX_WAVE do
		if Waves.sentHpMult(n) == hpMult then
			found = n
			break
		end
	end
	if sentWaveCacheSize > 512 then
		table.clear(sentWaveCache)
		sentWaveCacheSize = 0
	end
	sentWaveCache[hpMult] = found
	sentWaveCacheSize += 1
	return if found > 0 then found else nil
end

-- Server side: the code for a live Board monster ({ typeId, maxHp, hpMult, wave? }). Verified
-- against the monster's real maxHp; anything that does not reproduce exactly becomes UNKNOWN.
function MonsterStats.codeFor(m: any): number
	if type(m) ~= "table" or type(m.typeId) ~= "string" or type(m.maxHp) ~= "number" or type(m.hpMult) ~= "number" then
		return MonsterStats.UNKNOWN
	end
	local code = MonsterStats.UNKNOWN
	local wave = m.wave
	if wave ~= nil then
		if type(wave) == "number" and wave >= 1 and wave <= MonsterStats.MAX_WAVE and wave == math.floor(wave) then
			code = wave
		end
	else
		local n = sentWaveFor(m.hpMult)
		if n then
			code = MonsterStats.SENT + n
		end
	end
	if code ~= MonsterStats.UNKNOWN then
		local expected = MonsterStats.maxHp(m.typeId, code)
		if not expected or math.abs(expected - m.maxHp) > 1e-6 * math.max(1, m.maxHp) then
			code = MonsterStats.UNKNOWN
		end
	end
	return code
end

-- Element match-ups (Config.Elements.beats[A] = B: A towers deal strongMult to B monsters and
-- B towers deal weakMult to A monsters). weakTo = tower element that hits this monster hard,
-- resists = tower element that hits it weakly. Neutral monsters have neither.
function MonsterStats.matchups(element: string?): (string?, string?)
	local weakTo, resists = nil, nil
	if not element then
		return nil, nil
	end
	for towerEl, victim in Config.Elements.beats do
		if victim == element then
			weakTo = towerEl
		end
		if towerEl == element then
			resists = victim
		end
	end
	return weakTo, resists
end

local function pct(x: number): number
	return math.floor(x * 100 + 0.5)
end

local function round(x: number): number
	return math.floor(x + 0.5)
end

-- Locale-ready descriptions of a monster type's specials: { { key, params } } in a fixed order.
-- `hpMult` (optional, from MonsterStats.hpMult) turns scaled values into absolute numbers.
function MonsterStats.specials(typeId: string?, hpMult: number?): { { key: string, params: { [string]: any }? } }
	local out = {}
	local def = typeId and Config.monsterById[typeId]
	if not def then
		return out
	end
	local sp = if type(def.specials) == "table" then def.specials else {}
	if sp.boss then
		table.insert(out, { key = "MON_SPECIAL_BOSS", params = { lives = def.lives or 1 } })
	elseif (def.lives or 1) > 1 then
		table.insert(out, { key = "MON_SPECIAL_LIVES", params = { lives = def.lives } })
	end
	if sp.groupSize then
		table.insert(out, { key = "MON_SPECIAL_GROUP", params = { n = sp.groupSize } })
	end
	if sp.regenPerSec then
		if hpMult then
			table.insert(out, { key = "MON_SPECIAL_REGEN_N", params = { n = string.format("%.1f", sp.regenPerSec * hpMult) } })
		else
			table.insert(out, { key = "MON_SPECIAL_REGEN", params = nil })
		end
	end
	if type(sp.healAura) == "table" then
		table.insert(out, { key = "MON_SPECIAL_HEAL_AURA", params = { r = sp.healAura.radius or 0 } })
	end
	if sp.shield then
		if hpMult then
			table.insert(out, { key = "MON_SPECIAL_SHIELD_N", params = { n = round(sp.shield * hpMult) } })
		else
			table.insert(out, { key = "MON_SPECIAL_SHIELD", params = nil })
		end
	end
	if type(sp.splitInto) == "table" then
		local child = Config.monsterById[sp.splitInto.id or ""]
		table.insert(out, { key = "MON_SPECIAL_SPLIT", params = { n = sp.splitInto.count or 0, name = child and child.name or tostring(sp.splitInto.id) } })
	end
	if sp.burnImmune then
		table.insert(out, { key = "MON_SPECIAL_BURN_IMMUNE", params = nil })
	end
	if sp.slowImmune then
		table.insert(out, { key = "MON_SPECIAL_SLOW_IMMUNE", params = nil })
	elseif sp.slowResist then
		table.insert(out, { key = "MON_SPECIAL_SLOW_RESIST", params = { pct = pct(sp.slowResist) } })
	end
	if type(sp.berserk) == "table" then
		table.insert(out, {
			key = "MON_SPECIAL_BERSERK",
			params = { pct = pct(sp.berserk.belowPct or 0), mult = string.format("%.1f", sp.berserk.speedMult or 1) },
		})
	end
	return out
end

return MonsterStats
