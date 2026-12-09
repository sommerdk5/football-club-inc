return function(T)
	local H = require(script.Parent.Parent.Helpers)
	local describe, it, expect = T.describe, T.it, T.expect
	local C = H.Config

	describe("Match rules", function()
		it("everyone starts with 50 lives (Decision 11)", function()
			local m = H.newMatch(3)
			for _, id in m.order do
				expect(m.players[id].board.lives).toBe(50)
			end
		end)

		it("first wave comes after 60 s of preparation, then every 60 s (Decisions 7, 12)", function()
			local m = H.newMatch(2)
			H.run(m, 59.5)
			expect(m.waveIndex).toBe(0)
			H.run(m, 1)
			expect(m.waveIndex).toBe(1)
			H.run(m, 60)
			expect(m.waveIndex).toBe(2)
		end)

		it("every fifth wave is a boss wave (Decision 34)", function()
			for n = 1, 40 do
				local w = H.Waves.generate(n, 99)
				expect(w.isBoss).toBe(n % 5 == 0)
				local hasBoss = false
				for _, g in w.groups do
					if g.isBoss then
						hasBoss = true
					end
				end
				expect(hasBoss).toBe(n % 5 == 0)
			end
		end)

		it("waves get markedly harder after 30 minutes (Decision 30)", function()
			local before = H.Waves.hpMult(30) / H.Waves.hpMult(29)
			local after = H.Waves.hpMult(32) / H.Waves.hpMult(31)
			expect(after).toBeGreaterThan(before)
		end)

		it("all players receive identical waves (Decision 35)", function()
			local m = H.newMatch(4, 42)
			H.run(m, C.Waves.prepSeconds + 0.5)
			local reference = nil
			for _, id in m.order do
				local b = m.players[id].board
				local sig = {}
				for _, e in b.waveQueue do
					table.insert(sig, e.typeId .. ":" .. e.hpMult)
				end
				for _, mon in b.monsters do
					table.insert(sig, mon.typeId .. ":" .. mon.hpMult)
				end
				table.sort(sig)
				local s = table.concat(sig, ",")
				if reference == nil then
					reference = s
				end
				expect(s).toBe(reference)
			end
		end)

		it("wave generation is deterministic per seed", function()
			for n = 1, 20 do
				local a, b = H.Waves.generate(n, 5), H.Waves.generate(n, 5)
				expect(#a.groups).toBe(#b.groups)
				for i, g in a.groups do
					expect(g.id).toBe(b.groups[i].id)
					expect(g.count).toBe(b.groups[i].count)
				end
			end
		end)

		it("leaking monsters cost lives; lives are never regained (Decisions 8, 67)", function()
			local m = H.newMatch(2)
			H.run(m, C.Waves.prepSeconds + 40)
			local b = m.players.p1.board
			expect(b.lives).toBeLessThan(50)
			local low = b.lives
			for _ = 1, 100 do
				m:step(H.DT)
				expect(b.lives <= low).toBeTruthy()
				low = b.lives
			end
		end)

		it("last survivor wins a multiplayer match", function()
			local m = H.newMatch(3)
			m.players.p2.board.lives = 0
			m:step(H.DT)
			expect(m.phase).toBe("running")
			expect(m.players.p2.placement).toBe(3)
			m.players.p3.board.lives = 0
			m:step(H.DT)
			expect(m.phase).toBe("ended")
			expect(m.players.p1.placement).toBe(1)
			expect(m.players.p3.placement).toBe(2)
		end)

		it("simultaneous elimination: least overkill ranks higher (D-TIE)", function()
			local m = H.newMatch(3)
			m.players.p2.board.lives = -3
			m.players.p3.board.lives = -1
			m:step(H.DT)
			expect(m.players.p1.placement).toBe(1)
			expect(m.players.p3.placement).toBe(2)
			expect(m.players.p2.placement).toBe(3)
		end)

		it("simultaneous elimination of everyone: best of them wins; full tie is shared", function()
			local m = H.newMatch(2)
			m.players.p1.board.lives = 0
			m.players.p2.board.lives = 0
			m:step(H.DT)
			expect(m.phase).toBe("ended")
			expect(m.players.p1.placement).toBe(1)
			expect(m.players.p2.placement).toBe(1)
		end)

		it("solo survival ends on elimination and records waves survived", function()
			local m = H.newMatch(1)
			m.players.p1.board.lives = 100000 -- no towers: keep the player alive until we end it
			H.run(m, C.Waves.prepSeconds + 3 * 60 + 1)
			m.players.p1.board.lives = 0
			m:step(H.DT)
			expect(m.phase).toBe("ended")
			expect(m.players.p1.placement).toBe(1)
			expect(m.players.p1.wavesSurvived).toBe(3)
		end)

		it("a disconnected player keeps defending and can return within 60 s (Decision 62)", function()
			local m = H.newMatch(2)
			m:setConnected("p1", false)
			H.run(m, C.Match.reconnectSeconds - 1)
			expect(m.players.p1.board.eliminated).toBe(false)
			m:setConnected("p1", true)
			H.run(m, 10)
			expect(m.players.p1.board.eliminated).toBe(false)
		end)

		it("a player who does not return within 60 s forfeits (D-RECONNECT)", function()
			local m = H.newMatch(3)
			m:setConnected("p2", false)
			H.run(m, C.Match.reconnectSeconds + 0.5)
			expect(m.players.p2.board.eliminated).toBe(true)
			expect(m.players.p2.eliminatedReason).toBe("disconnected")
			expect(m.players.p2.placement).toBe(3)
		end)

		it("results can be taken exactly once (§14)", function()
			local m = H.newMatch(2)
			m.players.p2.board.lives = 0
			m:step(H.DT)
			expect(m:takeResultsOnce() ~= nil).toBeTruthy()
			expect(m:takeResultsOnce()).toBe(nil)
		end)

		it("public state never exposes gold (Decision 39)", function()
			local m = H.newMatch(2)
			for _, p in m:publicState() do
				expect(p.gold).toBe(nil)
				expect(p.lives ~= nil).toBeTruthy()
				expect(p.income ~= nil).toBeTruthy()
			end
		end)

		it("only all-human matches with 2+ players are ranked (owner decision #4)", function()
			expect(H.Match.isRankedLineup(2, 0)).toBe(true)
			expect(H.Match.isRankedLineup(10, 0)).toBe(true)
			expect(H.Match.isRankedLineup(1, 0)).toBe(false) -- solo survival
			expect(H.Match.isRankedLineup(1, 3)).toBe(false) -- solo vs AI
			expect(H.Match.isRankedLineup(2, 8)).toBe(false) -- friends + AI fillers
			local m = H.newMatch(2)
			expect(m.ranked).toBe(true)
			local withBot = H.Match.new({ seed = 1 })
			withBot:addPlayer("p1", {})
			withBot:addPlayer("p2", {})
			withBot:addPlayer("bot1", { isBot = true })
			withBot:start()
			expect(withBot.ranked).toBe(false)
			withBot.players.p2.board.lives = 0
			withBot.players.bot1.board.lives = 0
			withBot:step(H.DT)
			expect(withBot.results.ranked).toBe(false)
		end)

		it("start{unranked} keeps a qualifying lineup unranked, e.g. bots that failed to load (QA F-m10)", function()
			local m = H.Match.new({ seed = 1 })
			m:addPlayer("p1", {})
			m:addPlayer("p2", {})
			m:start({ unranked = true })
			expect(m.ranked).toBe(false)
			local started = m:drainEvents()[1]
			expect(started.ev.t).toBe("matchStarted")
			expect(started.ev.ranked).toBe(false)
			local plain = H.Match.new({ seed = 1 })
			plain:addPlayer("p1", {})
			plain:addPlayer("p2", {})
			plain:start({ unranked = false })
			expect(plain.ranked).toBe(true)
		end)

		it("rejects commands from players not in the match", function()
			local m = H.newMatch(2)
			local ok, why = m:command("intruder", { type = "place", x = 3, y = 3, element = "Fire" })
			expect(ok).toBe(false)
			expect(why).toBe("NOT_IN_MATCH")
		end)

		it("the wave-clear bonus is paid once per wave", function()
			local m = H.newMatch(2)
			local b = m.players.p1.board
			b.gold = 100000
			-- Strong defence near the exit so wave 1 is fully killed.
			for x = 6, 15 do
				for y = 15, 18, 3 do
					b:place(x, y, "Earth")
					for _ = 1, 4 do
						b:upgrade(x, y)
					end
				end
			end
			H.run(m, C.Waves.prepSeconds + 50)
			expect(b.ledger["waveClear:1"]).toBe(true)
			local bonus = b.stats.goldFromWaveBonus
			expect(bonus).toBeGreaterThan(0)
			H.run(m, 5)
			expect(b.stats.goldFromWaveBonus).toBe(bonus)
		end)
	end)
end
