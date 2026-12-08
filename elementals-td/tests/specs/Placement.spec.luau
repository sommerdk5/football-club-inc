return function(T)
	local H = require(script.Parent.Parent.Helpers)
	local describe, it, expect = T.describe, T.it, T.expect
	local R = H.Placement.Reason

	describe("Placement rules", function()
		it("rejects the entrance and exit cells", function()
			local g = H.newGrid()
			local ok, why = H.Placement.check(g, 10, 1, {})
			expect(ok).toBe(false)
			expect(why).toBe(R.Reserved)
			ok, why = H.Placement.check(g, 11, 20, {})
			expect(why).toBe(R.Reserved)
		end)

		it("rejects out-of-bounds and non-integer cells", function()
			local g = H.newGrid()
			expect(select(2, H.Placement.check(g, 0, 5, {}))).toBe(R.OutOfBounds)
			expect(select(2, H.Placement.check(g, 21, 5, {}))).toBe(R.OutOfBounds)
			expect(select(2, H.Placement.check(g, 2.5, 5, {}))).toBe(R.OutOfBounds)
		end)

		it("never allows a total block of the route", function()
			local b = H.Board.new("p1")
			H.wallWithGap(b, 10, 20)
			local ok, why = b:place(20, 10, "Fire")
			expect(ok).toBe(false)
			expect(why).toBe(R.BlocksPath)
			expect(b.grid.dist[b.grid.entrance] < H.Grid.INF).toBeTruthy()
		end)

		it("rejects a cell a monster stands on or walks into", function()
			local g = H.newGrid()
			local monsters = { { cell = g:index(5, 5), target = g:index(5, 6) } }
			expect(select(2, H.Placement.check(g, 5, 5, monsters))).toBe(R.MonsterOnCell)
			expect(select(2, H.Placement.check(g, 5, 6, monsters))).toBe(R.MonsterOnCell)
		end)

		it("never traps an active monster", function()
			local g = H.newGrid()
			-- Box in cell (3,3) on three sides; the fourth side would trap a monster heading there.
			for _, c in { { 2, 3 }, { 4, 3 }, { 3, 2 } } do
				g:setBlocked(g:index(c[1], c[2]), true)
			end
			local monsters = { { cell = g:index(3, 3), target = nil } }
			local ok, why = H.Placement.check(g, 3, 4, monsters)
			expect(ok).toBe(false)
			expect(why).toBe(R.TrapsMonster)
		end)

		it("charges for a valid tower and refuses without gold", function()
			local b = H.Board.new("p1")
			local cost = H.TowerStats.buildCost()
			local before = b.gold
			expect((b:place(3, 3, "Fire"))).toBe(true)
			expect(b.gold).toBe(before - cost)
			b.gold = cost - 1
			local ok, why = b:place(4, 4, "Fire")
			expect(ok).toBe(false)
			expect(why).toBe(R.NotEnoughGold)
			expect(b.gold).toBe(cost - 1)
		end)

		it("row placement skips invalid cells without charging for them", function()
			local b = H.Board.new("p1")
			b.gold = 1000
			b:place(5, 8, "Air") -- pre-existing tower in the middle of the row
			local before = b.gold
			local results = b:placeRow(1, 8, 10, 8, "Water")
			local placed, skipped = 0, 0
			for _, r in results do
				if r.ok then
					placed += 1
				else
					skipped += 1
				end
			end
			expect(placed).toBe(9)
			expect(skipped).toBe(1)
			expect(b.gold).toBe(before - 9 * H.TowerStats.buildCost())
		end)

		it("row placement stops when gold runs out and never goes negative", function()
			local b = H.Board.new("p1")
			b.gold = 3 * H.TowerStats.buildCost() + 1
			local results = b:placeRow(1, 5, 10, 5, "Earth")
			local placed = 0
			for _, r in results do
				if r.ok then
					placed += 1
				end
			end
			expect(placed).toBe(3)
			expect(b.gold).toBe(1)
		end)

		it("a full-width row is cut at the cell that would block the path", function()
			local b = H.Board.new("p1")
			b.gold = 10000
			b:placeRow(1, 10, 20, 10, "Earth")
			expect(b.grid.dist[b.grid.entrance] < H.Grid.INF).toBeTruthy()
			expect(#b.towers).toBe(19)
		end)
	end)
end
