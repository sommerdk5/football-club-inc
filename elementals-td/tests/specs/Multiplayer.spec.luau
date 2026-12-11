-- [Track 6] Multiplayer edge cases of the pure match logic: connection events, forfeits and
-- timeouts in the same tick as natural eliminations (D-TIE), human-less endings with bots (D-END),
-- sends racing eliminations (D-TRANSIT) and a ten-player same-tick wipe.
return function(T)
	local H = require(script.Parent.Parent.Helpers)
	local describe, it, expect = T.describe, T.it, T.expect
	local C = H.Config

	local function eventsOf(m: any, kind: string): { any }
		local out = {}
		for _, item in m:drainEvents() do
			if item.ev.t == kind then
				table.insert(out, item)
			end
		end
		return out
	end

	local function botMatch(humans: number, bots: number): any
		local m = H.Match.new({ seed = 1 })
		for i = 1, humans do
			m:addPlayer("p" .. i, { name = "P" .. i })
		end
		for i = 1, bots do
			m:addPlayer("bot" .. i, { name = "Bot " .. i, isBot = true, difficulty = "Normal" })
		end
		m:start()
		return m
	end

	describe("Multiplayer: connection and forfeits", function()
		it("the attack warning never names the sender (Decision 40, QA F-m13)", function()
			local m = H.newMatch(3)
			m:drainEvents()
			m.players.p1.board.gold = 1000
			local ok = m:command("p1", { type = "send", monster = "grunt", quantity = 1, target = "ALL" })
			expect(ok).toBe(true)
			local warnings = eventsOf(m, "incomingAttack")
			expect(#warnings).toBe(2)
			for _, w in warnings do
				expect(w.to ~= "p1").toBeTruthy()
				expect(w.ev.from).toBe(nil)
				expect(w.ev.typeId).toBe(nil)
				expect(w.ev.count).toBe(nil)
			end
		end)

		it("disconnect / reconnect are announced once each; repeats are silent", function()
			local m = H.newMatch(2)
			m:drainEvents()
			m:setConnected("p1", true) -- already connected: nothing to announce
			expect(#m:drainEvents()).toBe(0)
			m:setConnected("p1", false)
			m:setConnected("p1", false)
			local list = m:drainEvents()
			expect(#list).toBe(1)
			expect(list[1].ev.t).toBe("playerDisconnected")
			expect(list[1].ev.graceSeconds).toBe(C.Match.reconnectSeconds)
			m:setConnected("p1", true)
			m:setConnected("p1", true)
			list = m:drainEvents()
			expect(#list).toBe(1)
			expect(list[1].ev.t).toBe("playerReconnected")
		end)

		it("each disconnect gets its own 60 s window (D-RECONNECT)", function()
			local m = H.newMatch(3)
			for _, id in m.order do
				m.players[id].board.lives = 100000 -- no towers: keep everyone alive through the waves
			end
			m:setConnected("p2", false)
			H.run(m, 50)
			m:setConnected("p2", true)
			H.run(m, 5)
			m:setConnected("p2", false)
			H.run(m, 50)
			expect(m.players.p2.board.eliminated).toBe(false)
			H.run(m, 11)
			expect(m.players.p2.board.eliminated).toBe(true)
			expect(m.players.p2.eliminatedReason).toBe("disconnected")
			expect(m.players.p2.placement).toBe(3)
			expect(m.phase).toBe("running")
		end)

		it("a forfeit ranks below a natural elimination in the same tick (D-TIE)", function()
			local m = H.newMatch(4)
			m:forfeit("p2")
			m.players.p3.board.lives = 0
			m:step(H.DT)
			expect(m.players.p3.placement).toBe(3)
			expect(m.players.p3.eliminatedReason).toBe("lives")
			expect(m.players.p2.placement).toBe(4)
			expect(m.players.p2.eliminatedReason).toBe("left")
			expect(m.phase).toBe("running")
		end)

		it("an expired reconnect window ranks below a natural elimination, even with overkill", function()
			local m = H.newMatch(4)
			m:setConnected("p2", false)
			m.players.p2.disconnectedAt = m.time - C.Match.reconnectSeconds -- expires on the next step
			m.players.p3.board.lives = -5
			m:step(H.DT)
			expect(m.players.p3.placement).toBe(3)
			expect(m.players.p2.placement).toBe(4)
			expect(m.players.p2.eliminatedReason).toBe("disconnected")
		end)

		it("forfeiting twice, or after elimination, eliminates exactly once", function()
			local m = H.newMatch(3)
			m:drainEvents()
			m:forfeit("p2")
			m:forfeit("p2")
			m:step(H.DT)
			m:forfeit("p2")
			m:step(H.DT)
			local out = 0
			for _, e in eventsOf(m, "playerEliminated") do
				if e.ev.player == "p2" then
					out += 1
				end
			end
			expect(out).toBe(1)
			expect(m.players.p2.placement).toBe(3)
			-- Coming back after a forfeit does not revive the board.
			m:setConnected("p2", true)
			m:step(H.DT)
			expect(m.players.p2.board.eliminated).toBe(true)
		end)
	end)

	describe("Multiplayer: endings with AI fillers (D-END, O-4)", function()
		it("the match ends when no human is left, even with bots still standing", function()
			local m = botMatch(2, 1)
			expect(m.ranked).toBe(false)
			m.players.p1.board.lives = 0
			m:forfeit("p2")
			m:step(H.DT)
			expect(m.phase).toBe("ended")
			expect(m.players.bot1.placement).toBe(1)
			expect(m.players.p1.placement).toBe(2)
			expect(m.players.p2.placement).toBe(3)
			expect(m.results.ranked).toBe(false)
		end)

		it("one human vs bots: the human's elimination ends the match at once", function()
			local m = botMatch(1, 2)
			m.players.p1.board.lives = 0
			m:step(H.DT)
			expect(m.phase).toBe("ended")
			expect(m.players.p1.placement).toBe(3)
			expect(m:takeResultsOnce() ~= nil).toBeTruthy()
			expect(m:takeResultsOnce()).toBe(nil)
		end)

		it("with two humans and bots, the match goes on while one human still plays", function()
			local m = botMatch(2, 2)
			m.players.p1.board.lives = 0
			m:step(H.DT)
			expect(m.phase).toBe("running")
			expect(m.players.p1.placement).toBe(4)
		end)
	end)

	describe("Multiplayer: simultaneous actions", function()
		it("a send aimed at a player eliminated this tick is refused and costs nothing", function()
			local m = H.newMatch(3)
			local b = m.players.p1.board
			b.gold = 1000
			m.players.p3.board.lives = 0
			m:step(H.DT)
			expect(m.players.p3.board.eliminated).toBe(true)
			local ok, why = m:command("p1", { type = "send", monster = "grunt", quantity = 1, target = "p3" })
			expect(ok).toBe(false)
			expect(why).toBe("NO_TARGET")
			expect(b.gold).toBe(1000)
			-- "ALL" only pays for opponents still alive.
			local ok2, _, data = m:command("p1", { type = "send", monster = "grunt", quantity = 1, target = "ALL" })
			expect(ok2).toBe(true)
			expect(#data.targets).toBe(1)
			expect(b.gold).toBe(1000 - C.monsterById.grunt.cost)
		end)

		it("an eliminated player can no longer build, sell, upgrade or send", function()
			local m = H.newMatch(3)
			local b = m.players.p3.board
			b.gold = 1000
			expect((b:place(3, 3, "Fire"))).toBe(true)
			b.lives = 0
			m:step(H.DT)
			local _, why = m:command("p3", { type = "place", x = 5, y = 5, element = "Fire" })
			expect(why).toBe("ELIMINATED")
			_, why = m:command("p3", { type = "sell", x = 3, y = 3 })
			expect(why).toBe("ELIMINATED")
			_, why = m:command("p3", { type = "upgrade", x = 3, y = 3 })
			expect(why).toBe("ELIMINATED")
			_, why = m:command("p3", { type = "send", monster = "grunt", quantity = 1, target = "p1" })
			expect(why).toBe("ELIMINATED")
		end)

		it("commands after the match ended are refused", function()
			local m = H.newMatch(2)
			m.players.p2.board.lives = 0
			m:step(H.DT)
			expect(m.phase).toBe("ended")
			local ok, why = m:command("p1", { type = "place", x = 3, y = 3, element = "Fire" })
			expect(ok).toBe(false)
			expect(why).toBe("NOT_RUNNING")
		end)

		it("monsters in transit to a player who forfeits vanish and the sender is told (D-TRANSIT)", function()
			local m = H.newMatch(3)
			m.players.p1.board.gold = 1000
			local ok = m:command("p1", { type = "send", monster = "grunt", quantity = 5, target = "p2" })
			expect(ok).toBe(true)
			m:forfeit("p2")
			m:drainEvents()
			H.run(m, C.Economy.transportSeconds + 0.5)
			expect(m.players.p2.board.eliminated).toBe(true)
			expect(#m.transit).toBe(0)
			local lost = eventsOf(m, "attackLost")
			expect(#lost).toBe(1)
			expect(lost[1].to).toBe("p1")
		end)

		it("ten players falling in one tick: ties share, forfeits last, results list everyone once", function()
			local m = H.newMatch(10)
			m.waveIndex = H.Match.RANKED_MIN_WAVE -- D-RANKED-MIN: results are ranked from wave 5
			m.players.p1.board.lives = 0
			m.players.p2.board.lives = 0
			m.players.p3.board.lives = -2
			for i = 4, 9 do
				m.players["p" .. i].board.lives = -5
			end
			m:forfeit("p10")
			m:step(H.DT)
			expect(m.phase).toBe("ended")
			expect(m.players.p1.placement).toBe(1)
			expect(m.players.p2.placement).toBe(1)
			expect(m.players.p3.placement).toBe(3)
			for i = 4, 9 do
				expect(m.players["p" .. i].placement).toBe(4)
			end
			expect(m.players.p10.placement).toBe(10)
			expect(m.players.p10.eliminatedReason).toBe("left")
			local seen = {}
			for _, r in m.results.players do
				expect(seen[r.id]).toBe(nil)
				seen[r.id] = true
			end
			expect(#m.results.players).toBe(10)
			expect(m.results.ranked).toBe(true)
		end)

		it("a ranked lineup that ends before wave 5 gives unranked results (D-RANKED-MIN)", function()
			local m = H.newMatch(2)
			expect(m.ranked).toBe(true) -- the lineup qualifies
			expect(m:rankedResult()).toBe(false) -- but no wave has reached the minimum yet
			m:forfeit("p2")
			m:step(H.DT)
			expect(m.phase).toBe("ended")
			expect(m.results.ranked).toBe(false)
			local late = H.newMatch(2)
			late.waveIndex = H.Match.RANKED_MIN_WAVE
			expect(late:rankedResult()).toBe(true)
			late.waveIndex = H.Match.RANKED_MIN_WAVE - 1
			expect(late:rankedResult()).toBe(false)
		end)
	end)
end
