return function(T)
	local H = require(script.Parent.Parent.Helpers)
	local describe, it, expect = T.describe, T.it, T.expect
	local C = H.Config

	describe("Economy", function()
		it("start gold equals ten base towers (Decision 31)", function()
			expect(C.Economy.startGold).toBe(10 * H.TowerStats.buildCost())
			expect(H.Board.new("p").gold).toBe(C.Economy.startGold)
		end)

		it("all four elements share identical prices on all ten levels (Decision 15)", function()
			for level = 1, 10 do
				local cost = nil
				for _, el in C.towerElements do
					local row = C.towerLevel(el, level)
					if cost == nil then
						cost = row.cost
					end
					expect(row.cost).toBe(cost)
				end
			end
		end)

		it("has exactly 40 explicit tower rows", function()
			local n = 0
			for _, el in C.towerElements do
				for level = 1, 10 do
					expect(C.towerLevel(el, level) ~= nil).toBeTruthy()
					n += 1
				end
				expect(C.towerLevel(el, 11)).toBe(nil)
			end
			expect(n).toBe(40)
		end)

		it("upgrades cost the configured price and stop at level 10", function()
			local b = H.Board.new("p")
			b.gold = 100000
			b:place(4, 4, "Fire")
			for level = 2, 10 do
				local before = b.gold
				expect((b:upgrade(4, 4))).toBe(true)
				expect(before - b.gold).toBe(C.Towers.levelCosts[level])
			end
			local ok, why = b:upgrade(4, 4)
			expect(ok).toBe(false)
			expect(why).toBe("MAX_LEVEL")
		end)

		it("selling refunds 75 % of the total investment (Decision 14)", function()
			local b = H.Board.new("p")
			b.gold = 100000
			b:place(4, 4, "Air")
			b:upgrade(4, 4)
			b:upgrade(4, 4)
			local invested = H.TowerStats.totalInvestment(3)
			local before = b.gold
			local ok, _, refund = b:sell(4, 4)
			expect(ok).toBe(true)
			expect(refund).toBe(math.floor(invested * 0.75))
			expect(b.gold - before).toBe(refund)
			expect(b.grid.blocked[b.grid:index(4, 4)]).toBe(nil)
		end)

		it("ledger keys make one-off payouts idempotent", function()
			local b = H.Board.new("p")
			local g = b.gold
			expect(b:credit(10, "income", "income:1")).toBe(true)
			expect(b:credit(10, "income", "income:1")).toBe(false)
			expect(b.gold).toBe(g + 10)
		end)

		it("spend rejects negatives, fractions and overspending", function()
			local b = H.Board.new("p")
			local g = b.gold
			expect(b:spend(-5)).toBe(false)
			expect(b:spend(1.5)).toBe(false)
			expect(b:spend(g + 1)).toBe(false)
			expect(b.gold).toBe(g)
		end)

		it("income is paid exactly once per wave, at the start of the next wave (Decision 6)", function()
			local m = H.newMatch(2)
			local b = m.players.p1.board
			-- No spending; just watch gold move at wave boundaries.
			H.run(m, C.Waves.prepSeconds + 1) -- wave 1 started, no income yet
			expect(b.stats.goldFromIncome).toBe(0)
			H.run(m, C.Waves.intervalSeconds) -- wave 2 started -> income for wave 1
			expect(b.stats.goldFromIncome).toBe(C.Economy.startIncome)
			expect(b.ledger["income:1"]).toBe(true)
			H.run(m, 5)
			expect(b.stats.goldFromIncome).toBe(C.Economy.startIncome)
		end)

		it("gold never goes negative over a long mixed match", function()
			local m = H.newMatch(2, 7)
			for _ = 1, 600 do
				H.yield()
				m:command("p1", { type = "send", monster = "grunt", quantity = "MAX", target = "p2" })
				m:command("p2", { type = "place", x = math.random(1, 20), y = math.random(1, 20), element = "Fire" })
				m:step(H.DT * 5)
				expect(m.players.p1.board.gold >= 0).toBeTruthy()
				expect(m.players.p2.board.gold >= 0).toBeTruthy()
				if m.phase ~= "running" then
					break
				end
			end
		end)
	end)
end
