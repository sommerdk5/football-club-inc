return function(T)
	local H = require(script.Parent.Parent.Helpers)
	local describe, it, expect = T.describe, T.it, T.expect
	local C = H.Config

	describe("Combat and elements", function()
		it("element cycle: strong 1.5x, reverse 0.75x, otherwise 1x", function()
			for attacker, victim in C.Elements.beats do
				expect(H.Combat.elementMult(attacker, victim)).toBe(C.Elements.strongMult)
				expect(H.Combat.elementMult(victim, attacker)).toBe(C.Elements.weakMult)
			end
			expect(H.Combat.elementMult("Fire", "Neutral")).toBe(1)
		end)

		it("no element beats everything (each beats exactly one and loses to exactly one)", function()
			local beatsCount, losesCount = {}, {}
			for a, v in C.Elements.beats do
				beatsCount[a] = (beatsCount[a] or 0) + 1
				losesCount[v] = (losesCount[v] or 0) + 1
			end
			for _, el in C.towerElements do
				expect(beatsCount[el]).toBe(1)
				expect(losesCount[el]).toBe(1)
			end
		end)

		it("armour reduces hits but never below the minimum fraction", function()
			local mon = { element = "Neutral", armor = 1000 }
			local d = H.Combat.hitDamage(10, "Air", mon, 0)
			expect(d).toBeNear(10 * C.Elements.minDamageFraction)
			local pierced = H.Combat.hitDamage(10, "Earth", { element = "Neutral", armor = 4 }, 0.5)
			expect(pierced).toBeNear(8)
		end)

		it("shields absorb damage before health", function()
			local mon = { hp = 100, shield = 30 }
			local lost = H.Combat.applyDamage(mon, 50)
			expect(mon.shield).toBe(0)
			expect(lost).toBe(20)
			expect(mon.hp).toBe(80)
		end)

		it("towers attack the front-most monster in range (Decision 20)", function()
			local b = H.Board.new("p")
			b.gold = 1000
			b:place(9, 3, "Earth")
			for i = 1, 3 do
				b:enqueue({ typeId = "tank", hpMult = 1, speedMult = 1, bountyMult = 1, source = "wave", wave = nil })
				for _ = 1, 8 do
					b:step(H.DT, function()
						return true
					end)
				end
			end
			-- The first-spawned tank is furthest along; it must be the most damaged.
			local first, others = b.monsters[1], { b.monsters[2], b.monsters[3] }
			for _, o in others do
				expect(first.hp <= o.hp).toBeTruthy()
			end
		end)

		it("tower stats for all 40 combinations have positive damage, cooldown and range", function()
			for _, el in C.towerElements do
				for level = 1, 10 do
					local row = C.towerLevel(el, level)
					expect(row.damage).toBeGreaterThan(0)
					expect(row.cooldown).toBeGreaterThan(0)
					expect(row.range).toBeGreaterThan(0)
					expect(row.special ~= nil).toBeTruthy()
					if level > 1 then
						expect(H.TowerStats.dps(el, level)).toBeGreaterThan(H.TowerStats.dps(el, level - 1))
					end
				end
			end
		end)
	end)
end
