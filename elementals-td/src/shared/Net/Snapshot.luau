--!strict
-- Compact binary encoding of the monsters on one or more boards, sent ~10 times per second over
-- an UnreliableRemoteEvent. 8 bytes per monster instead of a table per monster.
--
-- Unreliable remotes drop payloads over ~900 bytes, so a board is sent as several chunks of one
-- "frame"; clients reassemble them with Snapshot.newAssembler().
--
-- Layout: u8 boardCount, then per board: u8 slot, u16 frame, u8 chunk (1-based), u8 chunks,
-- u16 count, then per monster (8 bytes, alpha Track 10; was 12):
--   u16 id | u8 hp (0..255 of max) | u8 hpCode | u32 packed
--   packed = x*96 (11 bits) | y*96 << 11 (11 bits) | typeIndex << 22 (5 bits) | flags << 27 (4 bits)
--   (bit 31 spare). x/y are grid cells in 0 .. 21.32 with a 1/96 cell (0.04 stud) step - finer
--   than anything visible; the old u16 x*100 carried more range than a 20x20 grid needs.
-- id: the server's monster id modulo 65536. Ids are a global spawn counter, so two monsters on
--   one board only share a wire id if 65 536 monsters spawn (server-wide) while one of them is
--   still alive - at ~15 spawns/s that is a ~70 min lifetime; monsters live < 5 min. Clients use
--   the id only to match records between snapshots of the same board.
-- flags: bit0 slowed, bit1 burning, bit2 shielded, bit3 juggled
-- hpCode (9 Dec, playtest 1): which difficulty curve scaled the monster so the client can show
--   its exact max HP (MonsterStats.codeFor / MonsterStats.maxHp; 0 = unknown). The code is
--   constant for a monster's lifetime and cached per monster table (QA MN-3), so codeFor runs once
--   per monster instead of once per monster per packet.
local Config = require(script.Parent.Parent.Config)
local MonsterStats = require(script.Parent.Parent.Logic.MonsterStats)

local Snapshot = {}

local typeIndex: { [string]: number } = {}
local typeById: { [number]: string } = {}
for i, m in Config.Monsters.monsters do
	typeIndex[m.id] = i
	typeById[i] = m.id
end
Snapshot.typeById = typeById

local PER = 8
local HEADER = 7
local POS_SCALE = 96 -- 1/96 cell
local POS_MAX = 2047 -- 11 bits
Snapshot.PER = PER
Snapshot.MAX_PER_CHUNK = 100 -- 7 + 100*8 + 1 = 808 bytes, below the unreliable size limit (~900)
-- The packed record only fits 31 monster types and grids up to 21 cells; fail loudly at load
-- (both server and client) instead of sending garbage if the config ever outgrows it.
assert(#typeById <= 31, "Snapshot: more than 31 monster types do not fit the 5-bit type field")
assert(
	Config.Match.gridWidth + 0.5 <= POS_MAX / POS_SCALE and Config.Match.gridHeight + 0.5 <= POS_MAX / POS_SCALE,
	"Snapshot: grid too large for the 11-bit position fields"
)

-- Monster table -> hpCode. Weak keys: entries vanish with the monster (no Board field is added,
-- so the deterministic simulation and its Python port are untouched).
local codeCache: { [any]: number } = setmetatable({}, { __mode = "k" }) :: any

local function hpCodeOf(m: any): number
	local c = codeCache[m]
	if c == nil then
		c = MonsterStats.codeFor(m)
		codeCache[m] = c
	end
	return c
end

local function pos(v: number): number
	return math.clamp(math.floor(v * POS_SCALE + 0.5), 0, POS_MAX)
end

function Snapshot.encode(boards: { { slot: number, monsters: { any }, frame: number?, chunk: number?, chunks: number? } }): buffer
	local size = 1
	for _, b in boards do
		size += HEADER + PER * #b.monsters
	end
	local buf = buffer.create(size)
	local o = 0
	buffer.writeu8(buf, o, #boards)
	o += 1
	for _, b in boards do
		buffer.writeu8(buf, o, b.slot)
		buffer.writeu16(buf, o + 1, (b.frame or 0) % 65536)
		buffer.writeu8(buf, o + 3, b.chunk or 1)
		buffer.writeu8(buf, o + 4, b.chunks or 1)
		buffer.writeu16(buf, o + 5, #b.monsters)
		o += HEADER
		for _, m in b.monsters do
			local flags = 0
			if m.slowLeft > 0 then
				flags += 1
			end
			if m.burnLeft > 0 then
				flags += 2
			end
			if m.shield > 0 then
				flags += 4
			end
			if m.juggled then
				flags += 8
			end
			-- Plain arithmetic instead of bit32 calls: every field is non-negative and in range.
			local packed = pos(m.px) + pos(m.py) * 2048 + (typeIndex[m.typeId] or 0) * 4194304 + flags * 134217728
			buffer.writeu16(buf, o, m.id % 65536)
			buffer.writeu8(buf, o + 2, math.clamp(math.floor(m.hp / m.maxHp * 255 + 0.5), 0, 255))
			buffer.writeu8(buf, o + 3, hpCodeOf(m))
			buffer.writeu32(buf, o + 4, packed)
			o += PER
		end
	end
	return buf
end

-- Returns out, meta: out = { [slot] = { {id, typeId, x, y, hp (0..1), flags, hpCode} } },
-- meta = { [slot] = { frame, chunk, chunks } }. Defensive against truncated input.
function Snapshot.decode(buf: buffer): ({ [number]: { any } }, { [number]: any })
	local out = {}
	local meta = {}
	local len = buffer.len(buf)
	if len < 1 then
		return out, meta
	end
	local o = 0
	local boards = buffer.readu8(buf, o)
	o += 1
	for _ = 1, boards do
		if o + HEADER > len then
			break
		end
		local slot = buffer.readu8(buf, o)
		meta[slot] = { frame = buffer.readu16(buf, o + 1), chunk = buffer.readu8(buf, o + 3), chunks = buffer.readu8(buf, o + 4) }
		local count = buffer.readu16(buf, o + 5)
		o += HEADER
		local list = {}
		for _ = 1, count do
			if o + PER > len then
				break
			end
			local packed = buffer.readu32(buf, o + 4)
			table.insert(list, {
				id = buffer.readu16(buf, o),
				typeId = typeById[bit32.extract(packed, 22, 5)],
				x = bit32.extract(packed, 0, 11) / POS_SCALE,
				y = bit32.extract(packed, 11, 11) / POS_SCALE,
				hp = buffer.readu8(buf, o + 2) / 255,
				flags = bit32.extract(packed, 27, 4),
				hpCode = buffer.readu8(buf, o + 3),
			})
			o += PER
		end
		out[slot] = list
	end
	return out, meta
end

-- Splits one board's monsters into chunked buffers for a single frame.
function Snapshot.encodeBoard(slot: number, monsters: { any }, frame: number): { buffer }
	local n = #monsters
	local chunks = math.max(1, math.ceil(n / Snapshot.MAX_PER_CHUNK))
	local out = {}
	for c = 1, chunks do
		local first = (c - 1) * Snapshot.MAX_PER_CHUNK + 1
		local part = table.move(monsters, first, math.min(first + Snapshot.MAX_PER_CHUNK - 1, n), 1, {})
		table.insert(out, Snapshot.encode({ { slot = slot, monsters = part, frame = frame, chunk = c, chunks = chunks } }))
	end
	return out
end

-- Client-side reassembly. push(buf) returns { [slot] = completeList } for every board whose
-- frame just became complete. A lost chunk only drops that frame; newer frames replace older.
function Snapshot.newAssembler()
	local pending: { [number]: any } = {}
	local assembler = {}
	function assembler.push(buf: buffer): { [number]: { any } }
		local done = {}
		local out, meta = Snapshot.decode(buf)
		for slot, list in out do
			local m = meta[slot]
			local p = pending[slot]
			local newer = p == nil or m.frame ~= p.frame
			if newer then
				-- u16 wrap-around: treat a frame as newer unless it is within 1000 behind.
				if p and ((p.frame - m.frame) % 65536) < 1000 and m.frame ~= p.frame then
					continue -- stale chunk of an old frame
				end
				p = { frame = m.frame, chunks = m.chunks, got = 0, parts = {} }
				pending[slot] = p
			end
			if not p.parts[m.chunk] then
				p.parts[m.chunk] = list
				p.got += 1
			end
			if p.got >= p.chunks and not p.complete then
				p.complete = true
				local all = {}
				for c = 1, p.chunks do
					for _, mon in p.parts[c] do
						table.insert(all, mon)
					end
				end
				done[slot] = all
			end
		end
		return done
	end
	return assembler
end

return Snapshot
