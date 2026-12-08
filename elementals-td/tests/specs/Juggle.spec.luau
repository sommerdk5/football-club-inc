return function(T)
	local H = require(script.Parent.Parent.Helpers)
	local describe, it, expect = T.describe, T.it, T.expect

	describe("Maze changes during waves", function()
		it("monsters never teleport when the maze changes", function()
			local b = H.Board.new("p")
			b.gold = 100000
			for _ = 1, 5 do
				b:enqueue({ typeId = "grunt", hpMult = 1, speedMult = 1, bountyMult = 1, source = "wave", wave = nil })
			end
			local last = {}
			local done = function()
				return true
			end
			for tick = 1, 300 do
				-- Constantly try to build and sell around the monsters.
				local x, y = (tick * 7) % 20 + 1, (tick * 3) % 18 + 2
				if tick % 2 == 0 then
					b:place(x, y, "Water")
				else
					b:sell(x, y)
				end
				b:step(H.DT, done)
				for _, m in b.monsters do
					local p = last[m.id]
					if p then
						local d = math.abs(m.px - p[1]) + math.abs(m.py - p[2])
						-- Max legal movement in one tick (juggled speed included) with a margin.
						expect(d <= m.baseSpeed * 1.5 * 1.8 * H.DT + 1e-6).toBeTruthy()
					end
					last[m.id] = { m.px, m.py }
				end
			end
		end)

		it("a juggled monster pays no bounty (D-JUGGLE)", function()
			local b = H.Board.new("p")
			b:enqueue({ typeId = "grunt", hpMult = 1, speedMult = 1, bountyMult = 1, source = "wave", wave = nil })
			b:step(H.DT, function()
				return true
			end)
			local m = b.monsters[1]
			m.walked = m.walkLimit + 1
			b:step(H.DT, function()
				return true
			end)
			expect(m.juggled).toBe(true)
			local gold = b.gold
			m.hp = 0.001
			b.gold += 1000
			b:place(10, 3, "Earth")
			b.gold -= 1000
			local before = b.gold
			for _ = 1, 30 do
				b:step(H.DT, function()
					return true
				end)
			end
			expect(m.alive).toBe(false)
			expect(b.stats.kills).toBe(1)
			expect(b.stats.goldFromKills).toBe(0)
			expect(b.gold).toBe(before)
			local _ = gold
		end)
	end)
end
