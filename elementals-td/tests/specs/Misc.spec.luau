return function(T)
	local H = require(script.Parent.Parent.Helpers)
	local describe, it, expect = T.describe, T.it, T.expect

	describe("Snapshot codec", function()
		it("round-trips monster positions and hp", function()
			local mons = {
				{ id = 7, typeId = "grunt", px = 10.25, py = 3.5, hp = 40, maxHp = 80, slowLeft = 1, burnLeft = 0, shield = 0, juggled = false },
				{ id = 9, typeId = "titan", px = 1, py = 20, hp = 6000, maxHp = 6000, slowLeft = 0, burnLeft = 2, shield = 5, juggled = true },
			}
			local buf = H.Snapshot.encode({ { slot = 3, monsters = mons } })
			local out = H.Snapshot.decode(buf)
			local list = out[3]
			expect(#list).toBe(2)
			expect(list[1].id).toBe(7)
			expect(list[1].typeId).toBe("grunt")
			expect(list[1].x).toBeNear(10.25, 0.01)
			expect(list[1].y).toBeNear(3.5, 0.01)
			expect(list[1].hp).toBeNear(0.5, 0.01)
			expect(list[1].flags).toBe(1)
			expect(list[2].flags).toBe(2 + 4 + 8)
		end)

		it("ignores truncated buffers instead of erroring", function()
			local buf = buffer.create(5)
			buffer.writeu8(buf, 0, 3)
			buffer.writeu8(buf, 1, 1)
			buffer.writeu16(buf, 2, 100)
			local out = H.Snapshot.decode(buf)
			expect(#out[1]).toBe(0)
		end)
	end)

	describe("Rating", function()
		it("winner gains, loser loses, roughly zero-sum for equal ratings", function()
			local d = H.Rating.compute({
				{ id = "a", rating = 1000, placement = 1, matchesPlayed = 50 },
				{ id = "b", rating = 1000, placement = 2, matchesPlayed = 50 },
			})
			expect(d.a).toBeGreaterThan(0)
			expect(d.b).toBeLessThan(0)
			expect(d.a + d.b).toBe(0)
		end)

		it("beating stronger opponents is worth more", function()
			local weak = H.Rating.compute({
				{ id = "a", rating = 1000, placement = 1, matchesPlayed = 50 },
				{ id = "b", rating = 800, placement = 2, matchesPlayed = 50 },
			})
			local strong = H.Rating.compute({
				{ id = "a", rating = 1000, placement = 1, matchesPlayed = 50 },
				{ id = "b", rating = 1200, placement = 2, matchesPlayed = 50 },
			})
			expect(strong.a).toBeGreaterThan(weak.a)
		end)

		it("repeat matches against the same group are worth less", function()
			expect(H.Rating.repeatFactor("x", { "x", "x", "y" })).toBeNear(1 / 3)
			expect(H.Rating.repeatFactor("z", { "x" })).toBe(1)
		end)

		it("season reset pulls halfway to the default", function()
			expect(H.Rating.seasonReset(1400)).toBe(1200)
			expect(H.Rating.seasonReset(600)).toBe(800)
		end)
	end)

	describe("Rng", function()
		it("matches the reference Park-Miller sequence", function()
			local r = H.Rng.new(1)
			expect(r:nextInt()).toBe(48271)
			expect(r:nextInt()).toBe(182605794)
		end)
	end)
end
