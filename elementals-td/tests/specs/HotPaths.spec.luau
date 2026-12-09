-- Board hot paths (QA F-M2 / F-m1). The spatial-bucket versions of the heal aura, the Air chain
-- search and the Fire splash de-duplication must give exactly the results of the old all-pairs
-- scans; the spawn lanes must not bank time while a board sits at the alive cap.
return function(T)
	local H = require(script.Parent.Parent.Helpers)
	local describe, it, expect = T.describe, T.it, T.expect
	local C = H.Config

	local always = function()
		return true
	end

	-- Spawns the given monster types at once (sent lane, before any tower exists) and makes them
	-- stationary. Returns them in board order.
	local function spawnStill(b: any, types: { string }): { any }
		for _, id in types do
			b:enqueue({ typeId = id, hpMult = 1, speedMult = 1, bountyMult = 1, source = "test", wave = nil })
		end
		b.sentSpawnTimer = -1e9
		b:step(0, always)
		for _, m in b.monsters do
			m.baseSpeed = 0
		end
		return table.clone(b.monsters)
	end

	-- Puts a stationary monster between the centres of (x, y) and (tx, ty) at `progress`.
	local function put(b: any, m: any, x: number, y: number, tx: number, ty: number, progress: number)
		m.cell = H.Grid.index(b.grid, x, y)
		m.target = H.Grid.index(b.grid, tx, ty)
		m.progress = progress
	end

	local function d2(a: any, b: any): number
		local dx, dy = a.px - b.px, a.py - b.py
		return dx * dx + dy * dy
	end

	describe("Board hot paths (QA F-M2, F-m1)", function()
		it("healer auras give bit-identical results to the all-pairs scan", function()
			local b = H.Board.new("p")
			local types = {}
			for i = 1, 120 do
				types[i] = if i % 5 == 0 then "healer" else "grunt"
			end
			local list = spawnStill(b, types)
			for i, m in list do
				local x, y
				if i % 11 == 0 then
					x, y = if i % 2 == 0 then 1 else 20, 2 + (i * 7) % 17 -- board edges (bucket clamping)
				else
					x, y = 6 + (i * 3) % 7, 6 + (i * 5) % 7 -- dense 7x7 cluster
				end
				local tx = if x < 20 then x + 1 else x - 1
				put(b, m, x, y, tx, y, ((i * 37) % 100) / 100)
				m.hp = m.maxHp * 0.5
			end
			list[7].alive = false -- dead patient
			list[10].alive = false -- dead healer
			local before = {}
			for _, m in list do
				before[m] = m.hp
			end
			b:step(H.DT, always)
			-- Reference: the old algorithm on the same (unchanged) positions.
			local expected = table.clone(before)
			for _, h in list do
				local aura = h.alive and h.specials.healAura
				if aura then
					local r2 = aura.radius * aura.radius
					for _, m in list do
						if m ~= h and m.alive and d2(h, m) <= r2 then
							expected[m] = math.min(m.maxHp, expected[m] + aura.perSec * h.hpMult * H.DT)
						end
					end
				end
			end
			local healed = 0
			for _, m in list do
				expect(m.hp).toBe(expected[m])
				if m.hp > before[m] then
					healed += 1
				end
			end
			expect(healed).toBeGreaterThan(20)
		end)

		it("Fire splash hits every monster near the target exactly once", function()
			local b = H.Board.new("p")
			local types = {}
			for i = 1, 30 do
				types[i] = "grunt"
			end
			local list = spawnStill(b, types)
			for i, m in list do
				put(b, m, 10 + (i % 3), 9 + (i // 3) % 4, 11 + (i % 3), 9 + (i // 3) % 4, ((i * 29) % 100) / 100)
			end
			b.gold = 1000
			expect(b:place(14, 10, "Fire")).toBe(true)
			b:step(H.DT, always)
			local target = nil
			for _, m in list do
				if m.burnLeft > 0 then
					expect(target).toBe(nil) -- only the primary target burns
					target = m
				end
			end
			expect(target ~= nil).toBeTruthy()
			local row = H.TowerStats.get("Fire", 1)
			local sp = row.special
			local r2 = sp.splashRadius * sp.splashRadius
			local splashed = 0
			for _, m in list do
				if m ~= target then
					local want = m.maxHp
					if d2(target, m) <= r2 then
						want -= H.Combat.hitDamage(row.damage * sp.splashPct, "Fire", m, nil)
						splashed += 1
					end
					expect(m.hp).toBeNear(want, 1e-9)
				end
			end
			expect(splashed).toBeGreaterThan(1)
		end)

		it("Air chains still reach split children spawned by the same shot", function()
			local b = H.Board.new("p")
			local list = spawnStill(b, { "splitter" })
			local splitter = list[1]
			put(b, splitter, 10, 10, 11, 10, 0.3)
			splitter.hp = 0.001
			b.gold = 1000
			expect(b:place(10, 12, "Air")).toBe(true)
			b:step(H.DT, always)
			expect(splitter.alive).toBe(false)
			local count = C.monsterById.splitter.specials.splitInto.count
			local alive, damaged = 0, 0
			for _, m in b.monsters do
				if m.typeId == "swarm" then
					alive += 1
					if m.hp < m.maxHp then
						damaged += 1
					end
				end
			end
			local chainTargets = H.TowerStats.get("Air", 1).special.chainTargets
			expect((count - alive) + damaged).toBe(math.min(chainTargets, count))
		end)

		it("spawn lanes do not bank time while the board is at the alive cap (QA F-m1)", function()
			local b = H.Board.new("p")
			local cap = C.Economy.maxAlivePerBoard
			local types = {}
			for i = 1, cap + 30 do
				types[i] = "grunt"
			end
			spawnStill(b, types)
			expect(#b.monsters).toBe(cap)
			expect(#b.sentQueue).toBe(30)
			for _ = 1, 200 do -- 20 s at the cap
				H.yield()
				b:step(H.DT, always)
			end
			expect(b.sentSpawnTimer >= 0).toBeTruthy()
			for i = 1, 20 do
				b.monsters[i].alive = false
			end
			b:step(H.DT, always) -- removes the 20
			expect(#b.monsters).toBe(cap - 20)
			b:step(H.DT, always)
			local spawned = #b.monsters - (cap - 20)
			expect(spawned >= 1 and spawned <= 2).toBeTruthy()
		end)
	end)
end
