--!strict
-- Compact binary encoding of the monsters on one or more boards, sent ~10 times per second over
-- an UnreliableRemoteEvent. 12 bytes per monster instead of a table per monster.
--
-- Layout: u8 boardCount, then per board: u8 slot, u16 count, then per monster:
--   u32 id | u8 typeIndex | u16 x*100 | u16 y*100 | u8 hp (0..255 of max) | u8 flags
-- flags: bit0 slowed, bit1 burning, bit2 shielded, bit3 juggled
local Config = require(script.Parent.Parent.Config)

local Snapshot = {}

local typeIndex: { [string]: number } = {}
local typeById: { [number]: string } = {}
for i, m in Config.Monsters.monsters do
	typeIndex[m.id] = i
	typeById[i] = m.id
end
Snapshot.typeById = typeById

local PER = 12

function Snapshot.encode(boards: { { slot: number, monsters: { any } } }): buffer
	local size = 1
	for _, b in boards do
		size += 3 + PER * #b.monsters
	end
	local buf = buffer.create(size)
	local o = 0
	buffer.writeu8(buf, o, #boards)
	o += 1
	for _, b in boards do
		buffer.writeu8(buf, o, b.slot)
		buffer.writeu16(buf, o + 1, #b.monsters)
		o += 3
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
			buffer.writeu8(buf, o + 11, 0)
			o += PER
		end
	end
	return buf
end

-- Returns { [slot] = { {id, typeId, x, y, hp (0..1), flags} } }. Defensive against truncated input.
function Snapshot.decode(buf: buffer): { [number]: { any } }
	local out = {}
	local len = buffer.len(buf)
	if len < 1 then
		return out
	end
	local o = 0
	local boards = buffer.readu8(buf, o)
	o += 1
	for _ = 1, boards do
		if o + 3 > len then
			break
		end
		local slot = buffer.readu8(buf, o)
		local count = buffer.readu16(buf, o + 1)
		o += 3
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
			})
			o += PER
		end
		out[slot] = list
	end
	return out
end

return Snapshot
