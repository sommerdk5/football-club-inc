-- Upcoming-waves list (playtest 2: "see more waves ahead"): Waves.preview / Waves.bossId.
return function(T)
	local H = require(script.Parent.Parent.Helpers)
	local describe, it, expect = T.describe, T.it, T.expect
	local Waves = H.Waves

	describe("Wave preview", function()
		it("matches Waves.generate exactly when the seed is known", function()
			for _, seed in { 1, 12345 } do
				for n = 1, 40 do
					local wave = Waves.generate(n, seed)
					local p = Waves.preview(n, seed)
					expect(p.index).toBe(n)
					expect(p.known).toBe(true)
					expect(p.isBoss).toBe(wave.isBoss)
					expect(#p.groups).toBe(#wave.groups)
					for i, g in wave.groups do
						expect(p.groups[i].id).toBe(g.id)
						expect(p.groups[i].count).toBe(g.count)
						expect(p.groups[i].isBoss).toBe(g.isBoss)
						expect(p.groups[i].element).toBe(H.Config.monsterById[g.id].element)
					end
				end
			end
		end)

		it("without a seed shows only the boss of boss waves, and wave 1 in full", function()
			for n = 1, 40 do
				local p = Waves.preview(n, nil)
				local bossId = Waves.bossId(n)
				if bossId then
					expect(p.isBoss).toBe(true)
					expect(p.known).toBe(false)
					expect(#p.groups).toBe(1)
					expect(p.groups[1].id).toBe(bossId)
					expect(p.groups[1].count).toBe(1)
					expect(p.groups[1].isBoss).toBe(true)
				elseif n == 1 then
					expect(p.known).toBe(true)
					expect(#p.groups).toBe(#Waves.generate(1, 777).groups)
					expect(p.groups[1].id).toBe("grunt")
					expect(p.groups[1].count).toBe(Waves.generate(1, 777).groups[1].count)
				else
					expect(p.known).toBe(false)
					expect(#p.groups).toBe(0)
					expect(#p.elements).toBe(0)
				end
			end
		end)

		it("names the boss of generated boss waves (Titan every bossTitanEvery, else Guardian)", function()
			local W = H.Config.Waves
			for n = 1, 40 do
				local bossId = Waves.bossId(n)
				expect(bossId ~= nil).toBe(Waves.isBossWave(n))
				if bossId then
					expect(bossId).toBe(if n % W.bossTitanEvery == 0 then "titan" else "guardian")
					local seen = nil
					for _, g in Waves.generate(n, 99).groups do
						if g.isBoss then
							seen = g.id
						end
					end
					expect(seen).toBe(bossId)
				end
			end
		end)

		it("lists each element once, largest HP share first, Neutral only when alone", function()
			for n = 1, 40 do
				local wave = Waves.generate(n, 4242)
				local p = Waves.preview(n, 4242)
				local share = {}
				for _, g in wave.groups do
					local def = H.Config.monsterById[g.id]
					share[def.element] = (share[def.element] or 0) + def.hp * g.hpMult * g.count
				end
				local seen = {}
				for i, el in p.elements do
					expect(seen[el]).toBe(nil)
					seen[el] = true
					expect(share[el] ~= nil).toBeTruthy()
					if i > 1 then
						expect(share[p.elements[i - 1]] >= share[el]).toBeTruthy()
					end
				end
				for el in share do
					if el ~= "Neutral" then
						expect(seen[el]).toBe(true)
					end
				end
				if seen.Neutral then
					expect(#p.elements).toBe(1)
				end
				expect(#p.elements >= 1).toBeTruthy()
			end
		end)
	end)
end
