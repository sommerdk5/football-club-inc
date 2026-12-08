return function(T)
	local H = require(script.Parent.Parent.Helpers)
	local describe, it, expect = T.describe, T.it, T.expect

	describe("Grid / pathfinding", function()
		it("is 20x20 with fixed entrance and exit (Decision 13)", function()
			local g = H.newGrid()
			expect(g.width).toBe(20)
			expect(g.height).toBe(20)
			expect(g.size).toBe(400)
			local ex, ey = g:coords(g.entrance)
			expect(ex).toBe(10)
			expect(ey).toBe(1)
		end)

		it("empty grid shortest route = manhattan distance", function()
			local g = H.newGrid()
			-- (10,1) -> (11,20): 1 + 19 = 20 steps
			expect(g.dist[g.entrance]).toBe(20)
			local route = g:route()
			expect(#route).toBe(21)
			expect(route[#route]).toBe(g.exit)
		end)

		it("routes are deterministic for identical mazes (Decision 18)", function()
			local a, b = H.newGrid(), H.newGrid()
			for _, c in { { 5, 5 }, { 10, 4 }, { 11, 4 }, { 9, 10 }, { 12, 12 } } do
				a:setBlocked(a:index(c[1], c[2]), true)
				b:setBlocked(b:index(c[1], c[2]), true)
			end
			local ra, rb = a:route(), b:route()
			expect(#ra).toBe(#rb)
			for i = 1, #ra do
				expect(ra[i]).toBe(rb[i])
			end
		end)

		it("detours around a wall and lengthens the path", function()
			local g = H.newGrid()
			for x = 1, 19 do
				g.blocked[g:index(x, 10)] = true
			end
			g:recompute()
			expect(g.dist[g.entrance]).toBeGreaterThan(20)
			local route = g:route()
			for _, cell in route do
				expect(g.blocked[cell] == nil).toBeTruthy()
			end
		end)

		it("only moves orthogonally (no diagonal steps)", function()
			local g = H.newGrid()
			g:setBlocked(g:index(10, 5), true)
			local route = g:route()
			for i = 2, #route do
				local x1, y1 = g:coords(route[i - 1])
				local x2, y2 = g:coords(route[i])
				expect(math.abs(x1 - x2) + math.abs(y1 - y2)).toBe(1)
			end
		end)
	end)
end
