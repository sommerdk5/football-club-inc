-- AI opponents (Decisions 56, 57): every difficulty plays legally under the human rules and
-- matches between bots finish.
return function(T)
	local H = require(script.Parent.Parent.Helpers)
	local describe, it, expect = T.describe, T.it, T.expect
	local AI = require(H.Shared.Logic.AI)

	local function botMatch(difficulties, seed, maxTime)
		local m = H.Match.new({ seed = seed, maxTime = maxTime })
		for i, d in difficulties do
			m:addPlayer("bot" .. i, { name = d, isBot = true, difficulty = d, controller = AI.new(d, seed + i) })
		end
		m:start()
		return m
	end

	describe("AI opponents", function()
		it("has exactly the six approved difficulties", function()
			expect(#AI.DIFFICULTIES).toBe(6)
			for _, d in { "Beginner", "Easy", "Normal", "Hard", "Expert", "Legendary" } do
				expect(H.Config.AITemplates.difficulties[d] ~= nil).toBeTruthy()
			end
		end)

		it("every difficulty builds a legal maze and never goes below zero gold", function()
			for _, d in AI.DIFFICULTIES do
				local m = botMatch({ d }, 3, nil)
				local b = m.players.bot1.board
				for _ = 1, 10 * 60 * 6 do -- six minutes
					H.yield()
					m:step(H.DT)
					expect(b.gold >= 0).toBeTruthy()
					expect(b.grid.dist[b.grid.entrance] < math.huge).toBeTruthy()
					if m.phase ~= "running" then
						break
					end
				end
				expect(#b.towers).toBeGreaterThan(5)
			end
		end)

		it("is deterministic for a given difficulty and seed", function()
			local function run()
				local m = botMatch({ "Hard", "Expert" }, 5, nil)
				H.run(m, 240)
				local b1, b2 = m.players.bot1.board, m.players.bot2.board
				return #b1.towers, b1.gold, b1.stats.upgrades, #b2.towers, b2.gold, b2.stats.monstersSent
			end
			local a = { run() }
			local b = { run() }
			for i = 1, #a do
				expect(a[i]).toBe(b[i])
			end
		end)

		it("respects the human command rate limit (Remotes.RATE.MatchCommand)", function()
			local spec = require(H.Shared.Net.Remotes).RATE.MatchCommand
			local m = botMatch({ "Legendary", "Legendary" }, 9, nil)
			local stamps: { number } = {}
			local orig = m.command
			m.command = function(self, pid, cmd)
				if pid == "bot1" then
					table.insert(stamps, self.time)
				end
				return orig(self, pid, cmd)
			end
			H.run(m, 300)
			expect(#stamps).toBeGreaterThan(20)
			-- token bucket: in any window of length w at most burst + rate * w commands
			local j = 1
			for i = 1, #stamps do
				while stamps[i] - stamps[j] > 2 do
					j += 1
				end
				expect(i - j + 1 <= spec.burst + spec.rate * 2 + 1).toBeTruthy()
			end
		end)

		it("never counter-sends a regenerating monster at a Fire maze (burn blocks regen)", function()
			local m = H.Match.new({ seed = 4 })
			m:addPlayer("p1", { name = "P1" })
			m:addPlayer("p2", { name = "P2" })
			m:start()
			-- p2 builds Fire only
			local b2 = m.players.p2.board
			for x = 2, 9 do
				expect((m:command("p2", { type = "place", x = x, y = 6, element = "Fire" }))).toBeTruthy()
			end
			expect(#b2.towers).toBe(8)
			for _, d in AI.DIFFICULTIES do
				local ai = AI.new(d, 1)
				for w = 1, 30 do
					m.waveIndex = w
					local id = AI._test.pickMonster(ai, m, "p1", "p2")
					local def = H.Config.monsterById[id]
					if ai.p.monsterPolicy == "counter" then
						expect(def.specials.regenPerSec == nil or def.specials.burnImmune == true).toBeTruthy()
					end
				end
			end
		end)

		-- Decision speed = how many commands a bot issues when gold is NOT the limit. In a normal
		-- early game every level is gold-bound (all place the same ~18 towers in 180 s; Expert and
		-- Legendary also spend gold on sends, i.e. fewer but bigger commands), so counting commands
		-- there measures the economy, not reaction speed - that made the old Beginner-vs-Legendary
		-- check fail (18 vs 17 commands, reproduced in tools/balance/sim). Here bot1's gold is kept
		-- topped up, so the count reflects thinkInterval, actionsPerThink, hesitate and the shared
		-- 15/s command limit. Python sim, 40 seeds: strictly increasing every time (seed 2:
		-- 41 / 58 / 144 / 255 / 496 / 922).
		it("lower difficulties act less often than higher ones (decision speed, not stats)", function()
			local counts = {}
			for _, d in { "Beginner", "Easy", "Normal", "Hard", "Expert", "Legendary" } do
				local m = botMatch({ d, "Normal" }, 2, nil)
				local n = 0
				local orig = m.command
				m.command = function(self, pid, cmd)
					if pid == "bot1" then
						n += 1
					end
					return orig(self, pid, cmd)
				end
				local b = m.players.bot1.board
				for _ = 1, math.floor(60 / H.DT + 0.5) do
					H.yield()
					b.gold = 1000000 -- gold never limits the decisions
					m:step(H.DT)
					if m.phase ~= "running" then
						break
					end
				end
				counts[d] = n
			end
			expect(counts.Beginner).toBeLessThan(counts.Easy)
			expect(counts.Easy).toBeLessThan(counts.Normal)
			expect(counts.Normal).toBeLessThan(counts.Hard)
			expect(counts.Hard).toBeLessThan(counts.Expert)
			expect(counts.Expert).toBeLessThan(counts.Legendary)
			-- Legendary is held to the human command limit (15/s, burst 30) like everyone else.
			expect(counts.Legendary <= 15 * 60 + 30 + 1).toBeTruthy()
		end)

		it("a 10-bot match (one of each level, plus extras) finishes", function()
			local m = botMatch({ "Beginner", "Easy", "Normal", "Hard", "Expert", "Legendary", "Normal", "Hard", "Easy", "Expert" }, 11, 3 * 3600)
			while m.phase == "running" do
				H.yield()
				m:step(H.DT)
			end
			expect(m.phase).toBe("ended")
			local winners = 0
			for _, p in m.results.players do
				expect(p.placement ~= nil).toBeTruthy()
				if p.placement == 1 then
					winners += 1
				end
			end
			expect(winners >= 1).toBeTruthy()
		end)
	end)
end
