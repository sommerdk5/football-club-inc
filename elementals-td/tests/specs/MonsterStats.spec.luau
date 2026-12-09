-- Client-side monster info (boss HP banner, monster info card): max HP must be exact or unknown.
return function(T)
	local H = require(script.Parent.Parent.Helpers)
	local describe, it, expect = T.describe, T.it, T.expect
	local MS = H.MonsterStats

	local function always()
		return true
	end

	-- Enqueues a generated wave exactly like Match.startWave and spawns it.
	local function spawnWave(n: number, seed: number)
		local b = H.Board.new("p")
		local wave = H.Waves.generate(n, seed)
		for _, g in wave.groups do
			for _ = 1, g.count do
				b:enqueue({ typeId = g.id, hpMult = g.hpMult, speedMult = g.speedMult, bountyMult = g.bountyMult, source = "wave", wave = n })
			end
		end
		for _ = 1, 400 do
			b:step(H.DT, always)
			if #b.waveQueue == 0 then
				break
			end
		end
		return b, wave
	end

	describe("MonsterStats", function()
		it("reproduces the exact max HP of spawned wave monsters and bosses", function()
			for _, n in { 1, 5, 10, 31 } do
				local b, wave = spawnWave(n, 3)
				expect(#b.monsters > 0).toBeTruthy()
				local sawBoss = false
				for _, m in b.monsters do
					local code = MS.codeFor(m)
					expect(code).toBe(n)
					expect(MS.maxHp(m.typeId, code)).toBe(m.maxHp)
					expect(MS.speed(m.typeId, code)).toBeNear(m.baseSpeed, 1e-9)
					sawBoss = sawBoss or MS.isBoss(m.typeId)
				end
				expect(sawBoss).toBe(wave.isBoss)
			end
		end)

		it("boss max HP matches the next-wave preview", function()
			local wave = H.Waves.generate(10, 1)
			for _, d in H.Waves.describe(wave) do
				if d.isBoss then
					expect(math.floor((MS.maxHp(d.id, 10) :: number) + 0.5)).toBe(d.hp)
				end
			end
		end)

		it("reproduces the exact max HP of sent monsters", function()
			local m = H.newMatch(2, 5)
			H.run(m, H.Config.Waves.prepSeconds + H.Config.Waves.intervalSeconds + 1) -- wave 2 is the latest
			m.players.p1.board.gold = 100000
			local ok = m:command("p1", { type = "send", monster = "tank", quantity = 1, target = "p2" })
			expect(ok).toBe(true)
			H.run(m, H.Config.Economy.transportSeconds + 2)
			local found = false
			for _, mon in m.players.p2.board.monsters do
				if mon.typeId == "tank" and mon.wave == nil then
					found = true
					local code = MS.codeFor(mon)
					expect(code).toBe(MS.SENT + m.waveIndex)
					expect(MS.maxHp("tank", code)).toBe(mon.maxHp)
				end
			end
			expect(found).toBe(true)
		end)

		it("returns unknown instead of a wrong number", function()
			expect(MS.codeFor({ typeId = "grunt", maxHp = 81, hpMult = 1, wave = 1 })).toBe(0)
			expect(MS.codeFor({ typeId = "grunt", maxHp = 80, hpMult = 1, wave = 200 })).toBe(0)
			expect(MS.codeFor({ typeId = "grunt", maxHp = 80 * 1.2345, hpMult = 1.2345, wave = nil })).toBe(0)
			expect(MS.codeFor({ typeId = "nope", maxHp = 80, hpMult = 1, wave = 1 })).toBe(0)
			expect(MS.codeFor({ id = 1 })).toBe(0)
			expect(MS.maxHp("grunt", 0)).toBe(nil)
			expect(MS.maxHp("grunt", MS.SENT)).toBe(nil)
		end)

		it("splitter children keep a valid code", function()
			local hpMult = H.Waves.hpMult(13)
			local child = { typeId = "swarm", maxHp = H.Config.monsterById.swarm.hp * hpMult, hpMult = hpMult, wave = 13 }
			expect(MS.codeFor(child)).toBe(13)
		end)

		it("describes element match-ups from Elements.beats", function()
			local beats = H.Config.Elements.beats
			for towerEl, victim in beats do
				local weakTo = MS.matchups(victim)
				expect(weakTo).toBe(towerEl)
				local _, resists = MS.matchups(towerEl)
				expect(resists).toBe(victim)
			end
			local w, r = MS.matchups("Neutral")
			expect(w).toBe(nil)
			expect(r).toBe(nil)
		end)

		it("lists specials with Locale keys", function()
			for _, def in H.Config.Monsters.monsters do
				for _, s in MS.specials(def.id, 1) do
					expect(type(s.key)).toBe("string")
					expect(string.sub(s.key, 1, 12)).toBe("MON_SPECIAL_")
				end
			end
			local boss = MS.specials("titan")
			expect(boss[1].key).toBe("MON_SPECIAL_BOSS")
			expect(MS.isBoss("guardian")).toBe(true)
			expect(MS.isBoss("grunt")).toBe(false)
		end)
	end)
end
