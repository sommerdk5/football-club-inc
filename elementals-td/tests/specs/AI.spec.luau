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
