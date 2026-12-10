return function(T)
	local H = require(script.Parent.Parent.Helpers)
	local describe, it, expect = T.describe, T.it, T.expect

	describe("Snapshot codec", function()
		it("round-trips monster positions and hp", function()
			local mons = {
				{ id = 7, typeId = "grunt", px = 10.25, py = 3.5, hp = 40, maxHp = 80, slowLeft = 1, burnLeft = 0, shield = 0, juggled = false },
				{ id = 9, typeId = "titan", px = 1, py = 20, hp = 6000, maxHp = 6000, slowLeft = 0, burnLeft = 2, shield = 5, juggled = true },
			}
			local buf = H.Snapshot.encode({ { slot = 3, monsters = mons } })
			local out = H.Snapshot.decode(buf)
			local list = out[3]
			expect(#list).toBe(2)
			expect(list[1].id).toBe(7)
			expect(list[1].typeId).toBe("grunt")
			expect(list[1].x).toBeNear(10.25, 0.01)
			expect(list[1].y).toBeNear(3.5, 0.01)
			expect(list[1].hp).toBeNear(0.5, 0.01)
			expect(list[1].flags).toBe(1)
			expect(list[2].flags).toBe(2 + 4 + 8)
		end)

		it("carries the max-HP code in the 8-byte record", function()
			local hpMult = H.Waves.hpMult(10) * H.Config.Waves.bossHpScale
			local titanMax = H.Config.monsterById.titan.hp * hpMult
			local sentMult = H.Waves.sentHpMult(7)
			local mons = {
				{ id = 1, typeId = "titan", px = 1, py = 1, hp = titanMax / 2, maxHp = titanMax, hpMult = hpMult, wave = 10, slowLeft = 0, burnLeft = 0, shield = 0, juggled = false },
				{ id = 2, typeId = "tank", px = 2, py = 2, hp = 1, maxHp = 420 * sentMult, hpMult = sentMult, wave = nil, slowLeft = 0, burnLeft = 0, shield = 0, juggled = false },
				{ id = 3, typeId = "grunt", px = 3, py = 3, hp = 1, maxHp = 123, hpMult = 1, wave = 4, slowLeft = 0, burnLeft = 0, shield = 0, juggled = false },
			}
			local buf = H.Snapshot.encode({ { slot = 1, monsters = mons } })
			expect(buffer.len(buf)).toBe(1 + 7 + 3 * 8)
			local list = H.Snapshot.decode(buf)[1]
			expect(list[1].hpCode).toBe(10)
			expect(H.MonsterStats.maxHp("titan", list[1].hpCode)).toBe(titanMax)
			expect(list[2].hpCode).toBe(H.MonsterStats.SENT + 7)
			expect(H.MonsterStats.maxHp("tank", list[2].hpCode)).toBe(420 * sentMult)
			expect(list[3].hpCode).toBe(0) -- maxHp does not match its wave: unknown, never a wrong number
		end)

		it("packs ids, types, flags and positions into 8 bytes without losing range", function()
			local mons = {}
			for i, def in H.Config.Monsters.monsters do
				table.insert(mons, {
					id = 65535 + i, -- wraps to i - 1
					typeId = def.id,
					px = (i % 21) + 0.37,
					py = 20.5 - (i % 7) * 0.013,
					hp = 1,
					maxHp = 1,
					slowLeft = if i % 2 == 0 then 1 else 0,
					burnLeft = 1,
					shield = 0,
					juggled = i % 3 == 0,
				})
			end
			table.insert(mons, { id = 5, typeId = "grunt", px = -3, py = 99, hp = 0, maxHp = 1, slowLeft = 0, burnLeft = 0, shield = 1, juggled = false })
			local buf = H.Snapshot.encode({ { slot = 10, monsters = mons } })
			expect(buffer.len(buf)).toBe(1 + 7 + #mons * 8)
			local list = H.Snapshot.decode(buf)[10]
			expect(#list).toBe(#mons)
			for i, def in H.Config.Monsters.monsters do
				local r = list[i]
				expect(r.id).toBe(i - 1)
				expect(r.typeId).toBe(def.id)
				expect(r.x).toBeNear(mons[i].px, 0.006)
				expect(r.y).toBeNear(mons[i].py, 0.006)
				expect(r.flags).toBe((if i % 2 == 0 then 1 else 0) + 2 + (if i % 3 == 0 then 8 else 0))
			end
			local last = list[#mons]
			expect(last.x).toBe(0) -- clamped, never wraps into other fields
			expect(last.y).toBeNear(2047 / 96, 0.001)
			expect(last.typeId).toBe("grunt")
			expect(last.flags).toBe(4)
			expect(last.hp).toBe(0)
		end)

		it("ignores truncated buffers instead of erroring", function()
			local buf = buffer.create(1 + 7 + 5)
			buffer.writeu8(buf, 0, 1) -- one board
			buffer.writeu8(buf, 1, 4) -- slot 4
			buffer.writeu16(buf, 6, 100) -- claims 100 monsters, but only 5 bytes follow
			local out = H.Snapshot.decode(buf)
			expect(#out[4]).toBe(0)
		end)

		it("splits big boards into chunks below the unreliable size limit and reassembles them", function()
			local mons = {}
			for i = 1, 300 do
				table.insert(mons, { id = i, typeId = "grunt", px = 5, py = 5, hp = 1, maxHp = 1, slowLeft = 0, burnLeft = 0, shield = 0, juggled = false })
			end
			local bufs = H.Snapshot.encodeBoard(2, mons, 7)
			expect(#bufs).toBe(3) -- 300 monsters (the per-board cap) in 3 packets of 100
			for _, b in bufs do
				expect(buffer.len(b) <= 900).toBeTruthy()
			end
			local asm = H.Snapshot.newAssembler()
			expect(next(asm.push(bufs[1]))).toBe(nil)
			expect(next(asm.push(bufs[3]))).toBe(nil)
			local done = asm.push(bufs[2])
			expect(#done[2]).toBe(300)
		end)

		it("drops a frame with a lost chunk and accepts the next complete frame", function()
			local mons = {}
			for i = 1, 140 do
				table.insert(mons, { id = i, typeId = "grunt", px = 5, py = 5, hp = 1, maxHp = 1, slowLeft = 0, burnLeft = 0, shield = 0, juggled = false })
			end
			local asm = H.Snapshot.newAssembler()
			local f1 = H.Snapshot.encodeBoard(1, mons, 10)
			local f2 = H.Snapshot.encodeBoard(1, mons, 11)
			asm.push(f1[1]) -- f1[2] lost
			expect(next(asm.push(f2[1]))).toBe(nil)
			expect(next(asm.push(f1[2]))).toBe(nil) -- stale chunk of the old frame is ignored
			expect(#asm.push(f2[2])[1]).toBe(140)
		end)
	end)

	describe("Rating", function()
		it("winner gains, loser loses, roughly zero-sum for equal ratings", function()
			local d = H.Rating.compute({
				{ id = "a", rating = 1000, placement = 1, matchesPlayed = 50 },
				{ id = "b", rating = 1000, placement = 2, matchesPlayed = 50 },
			})
			expect(d.a).toBeGreaterThan(0)
			expect(d.b).toBeLessThan(0)
			expect(d.a + d.b).toBe(0)
		end)

		it("beating stronger opponents is worth more", function()
			local weak = H.Rating.compute({
				{ id = "a", rating = 1000, placement = 1, matchesPlayed = 50 },
				{ id = "b", rating = 800, placement = 2, matchesPlayed = 50 },
			})
			local strong = H.Rating.compute({
				{ id = "a", rating = 1000, placement = 1, matchesPlayed = 50 },
				{ id = "b", rating = 1200, placement = 2, matchesPlayed = 50 },
			})
			expect(strong.a).toBeGreaterThan(weak.a)
		end)

		it("repeat matches against the same group are worth less", function()
			expect(H.Rating.repeatFactor("x", { "x", "x", "y" })).toBeNear(1 / 3)
			expect(H.Rating.repeatFactor("z", { "x" })).toBe(1)
		end)

		it("season reset pulls halfway to the default", function()
			expect(H.Rating.seasonReset(1400)).toBe(1200)
			expect(H.Rating.seasonReset(600)).toBe(800)
		end)
	end)

	describe("Rng", function()
		it("matches the reference Park-Miller sequence", function()
			local r = H.Rng.new(1)
			expect(r:nextInt()).toBe(48271)
			expect(r:nextInt()).toBe(182605794)
		end)
	end)
end
