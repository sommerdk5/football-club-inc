return function(T)
	local H = require(script.Parent.Parent.Helpers)
	local describe, it, expect = T.describe, T.it, T.expect
	local C = H.Config

	describe("Monster attacks", function()
		it("all purchasable monsters can be bought from the start (Decision 10)", function()
			for _, def in C.purchasableMonsters() do
				local m = H.newMatch(2)
				m.players.p1.board.gold = def.cost
				local ok, why = m:command("p1", { type = "send", monster = def.id, quantity = 1, target = "p2" })
				expect(ok).toBe(true)
				expect(why).toBe(nil)
			end
		end)

		it("has 20 monster types and boss-only ones cannot be bought (Decision 21)", function()
			expect(#C.Monsters.monsters).toBe(20)
			local m = H.newMatch(2)
			m.players.p1.board.gold = 100000
			local ok, why = m:command("p1", { type = "send", monster = "titan", quantity = 1, target = "p2" })
			expect(ok).toBe(false)
			expect(why).toBe("BAD_MONSTER")
		end)

		it("charges cost x quantity and raises income (Decisions 3, 22)", function()
			for _, q in { 1, 5, 10 } do
				local m = H.newMatch(2)
				local b = m.players.p1.board
				local def = C.monsterById.grunt
				b.gold = 1000
				local inc = b.income
				expect((m:command("p1", { type = "send", monster = "grunt", quantity = q, target = "p2" }))).toBe(true)
				expect(b.gold).toBe(1000 - def.cost * q)
				expect(b.income).toBe(inc + def.income * q)
			end
		end)

		it("MAX buys as many as affordable, within the purchase cap", function()
			local m = H.newMatch(2)
			local b = m.players.p1.board
			local def = C.monsterById.runner
			b.gold = def.cost * 7 + 3
			local ok, _, data = m:command("p1", { type = "send", monster = "runner", quantity = "MAX", target = "p2" })
			expect(ok).toBe(true)
			expect(data.quantity).toBe(7)
			expect(b.gold).toBe(3)
			b.gold = 10000000
			ok, _, data = m:command("p1", { type = "send", monster = "runner", quantity = "MAX", target = "p2" })
			expect(data.quantity).toBe(C.Economy.maxPerPurchase)
		end)

		it("rejects quantities other than 1, 5, 10, MAX", function()
			local m = H.newMatch(2)
			m.players.p1.board.gold = 1000
			for _, q in { 0, 2, -1, 3.5, "10", 1e9 } do
				local ok = m:command("p1", { type = "send", monster = "grunt", quantity = q, target = "p2" })
				expect(ok).toBe(false)
			end
		end)

		it("sending to all costs full price per living opponent (Decision 23)", function()
			local m = H.newMatch(4)
			local b = m.players.p1.board
			local def = C.monsterById.grunt
			b.gold = 1000
			local inc = b.income
			expect((m:command("p1", { type = "send", monster = "grunt", quantity = 5, target = "ALL" }))).toBe(true)
			expect(b.gold).toBe(1000 - def.cost * 5 * 3)
			expect(b.income).toBe(inc + def.income * 5 * 3)
		end)

		it("cannot target yourself or a missing player", function()
			local m = H.newMatch(2)
			m.players.p1.board.gold = 1000
			expect((m:command("p1", { type = "send", monster = "grunt", quantity = 1, target = "p1" }))).toBe(false)
			expect((m:command("p1", { type = "send", monster = "grunt", quantity = 1, target = "nobody" }))).toBe(false)
			expect(m.players.p1.board.gold).toBe(1000)
		end)

		it("monsters arrive after exactly the transport time (Decision 24)", function()
			local m = H.newMatch(2)
			local target = m.players.p2.board
			m.players.p1.board.gold = 1000
			m:command("p1", { type = "send", monster = "grunt", quantity = 5, target = "p2" })
			H.run(m, C.Economy.transportSeconds - 0.2)
			expect(target:liveCount()).toBe(0)
			H.run(m, 0.3)
			expect(target:liveCount()).toBe(5)
		end)

		it("warns the target without revealing type or count (Decision 40)", function()
			local m = H.newMatch(2)
			m:drainEvents()
			m.players.p1.board.gold = 1000
			m:command("p1", { type = "send", monster = "tank", quantity = 5, target = "p2" })
			local found = false
			for _, e in m:drainEvents() do
				if e.to == "p2" and e.ev.t == "incomingAttack" then
					found = true
					expect(e.ev.typeId).toBe(nil)
					expect(e.ev.count).toBe(nil)
					expect(e.ev.quantity).toBe(nil)
				end
			end
			expect(found).toBe(true)
		end)

		it("monsters in transit to an eliminated player vanish (D-TRANSIT)", function()
			local m = H.newMatch(3)
			m.players.p1.board.gold = 1000
			m:command("p1", { type = "send", monster = "grunt", quantity = 5, target = "p2" })
			m.players.p2.board.lives = 0
			H.run(m, C.Economy.transportSeconds + 1)
			expect(m.players.p2.board.eliminated).toBe(true)
			expect(#m.transit).toBe(0)
			expect(m.players.p2.board:liveCount()).toBe(0)
		end)

		it("sent monsters follow the wave difficulty curve (owner decision #2)", function()
			for _, wave in { 0, 1, 10, 30, 40 } do
				local m = H.newMatch(2)
				m.waveIndex = wave
				m.players.p1.board.gold = 1000
				m:command("p1", { type = "send", monster = "grunt", quantity = 1, target = "p2" })
				local expected = H.Waves.hpMult(math.max(1, wave)) * C.Economy.sentHpWaveFactor
				expect(m.transit[1].hpMult).toBeNear(expected, 1e-9)
			end
			-- Late game the sent monster keeps pace with the waves (ratio constant, not shrinking).
			local r30 = H.Waves.sentHpMult(30) / H.Waves.hpMult(30)
			local r40 = H.Waves.sentHpMult(40) / H.Waves.hpMult(40)
			expect(r40).toBeNear(r30, 1e-9)
		end)

		it("never charges for monsters a full board could not take", function()
			local m = H.newMatch(2)
			local b = m.players.p1.board
			b.gold = 10000000
			local total = 0
			for _ = 1, 40 do
				local ok, _, data = m:command("p1", { type = "send", monster = "grunt", quantity = "MAX", target = "p2" })
				if ok then
					total += data.quantity
				end
			end
			expect(total <= C.Economy.maxQueuedPerBoard).toBeTruthy()
			expect(b.stats.goldSpentMonsters).toBe(total * C.monsterById.grunt.cost)
		end)
	end)
end
