--!strict
-- Compact binary encoding of the monsters on one or more boards, sent ~10 times per second over
-- an UnreliableRemoteEvent. 12 bytes per monster instead of a table per monster.
--
-- Unreliable remotes drop payloads over ~900 bytes, so a board is sent as several chunks of one
-- "frame"; clients reassemble them with Snapshot.newAssembler().
--
-- Layout: u8 boardCount, then per board: u8 slot, u16 frame, u8 chunk (1-based), u8 chunks,
-- u16 count, then per monster:
--   u32 id | u8 typeIndex | u16 x*100 | u16 y*100 | u8 hp (0..255 of max) | u8 flags | u8 hpCode
-- flags: bit0 slowed, bit1 burning, bit2 shielded, bit3 juggled
-- hpCode (9 Dec, playtest 1): the formerly reserved, always-zero last byte now says which
-- difficulty curve scaled the monster so the client can show its exact max HP
-- (MonsterStats.codeFor / MonsterStats.maxHp; 0 = unknown). Record size and layout are unchanged.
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

local PER = 12
local HEADER = 7
Snapshot.MAX_PER_CHUNK = 64 -- 7 + 64*12 + 1 = 776 bytes, below the unreliable size limit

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
			buffer.writeu32(buf, o, m.id % 4294967296)
			buffer.writeu8(buf, o + 4, typeIndex[m.typeId] or 0)
			buffer.writeu16(buf, o + 5, math.clamp(math.floor(m.px * 100 + 0.5), 0, 65535))
			buffer.writeu16(buf, o + 7, math.clamp(math.floor(m.py * 100 + 0.5), 0, 65535))
			buffer.writeu8(buf, o + 9, math.clamp(math.floor(m.hp / m.maxHp * 255 + 0.5), 0, 255))
			buffer.writeu8(buf, o + 10, flags)
			buffer.writeu8(buf, o + 11, MonsterStats.codeFor(m))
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
			table.insert(list, {
				id = buffer.readu32(buf, o),
				typeId = typeById[buffer.readu8(buf, o + 4)],
				x = buffer.readu16(buf, o + 5) / 100,
				y = buffer.readu16(buf, o + 7) / 100,
				hp = buffer.readu8(buf, o + 9) / 255,
				flags = buffer.readu8(buf, o + 10),
				hpCode = buffer.readu8(buf, o + 11),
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
