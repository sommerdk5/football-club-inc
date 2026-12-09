-- Cross-checks the Luau logic against golden vectors produced by the independent Python port
-- (tools/balance/gen_golden.py). If one of these fails, Luau and Python disagree and balance
-- simulation results no longer transfer to the game.
return function(T)
	local H = require(script.Parent.Parent.Helpers)
	local describe, it, expect = T.describe, T.it, T.expect
	local golden = script.Parent.Parent.golden

	local function cell(g, xy)
		return g:index(xy[1], xy[2])
	end

	describe("Golden vectors (Python reference port)", function()
		it("Rng sequences match", function()
			local data = require(golden.rng)
			for _, case in data.cases do
				local r = H.Rng.new(case.seed)
				for i, v in case.nextInt do
					expect(r:nextInt()).toBe(v)
					local _ = i
				end
				r = H.Rng.new(case.seed)
				for _, v in case.range1to6 do
					expect(r:range(1, 6)).toBe(v)
				end
				r = H.Rng.new(case.seed)
				for _, v in case.float do
					expect(r:float()).toBeNear(v, 1e-9)
				end
			end
		end)

		it("routes and distances match", function()
			local data = require(golden.routes)
			for _, case in data.cases do
				local g = H.newGrid()
				for _, xy in case.blocked do
					g.blocked[cell(g, xy)] = true
				end
				g:recompute()
				local d = g.dist[g.entrance]
				if case.dist == nil then
					expect(d).toBe(math.huge)
				else
					expect(d).toBe(case.dist)
				end
				local route = g:route()
				expect(#route).toBe(#case.route)
				for i, xy in case.route do
					expect(route[i]).toBe(cell(g, xy))
				end
			end
		end)

		it("placement verdicts match", function()
			local data = require(golden.placement)
			for _, case in data.cases do
				local g = H.newGrid()
				for _, xy in case.blocked do
					g.blocked[cell(g, xy)] = true
				end
				g:recompute()
				local monsters = {}
				for _, m in case.monsters do
					table.insert(monsters, { cell = cell(g, m.cell), target = if m.target then cell(g, m.target) else nil })
				end
				local ok, reason = H.Placement.check(g, case.candidate[1], case.candidate[2], monsters)
				expect(ok).toBe(case.ok)
				expect(reason).toBe(case.reason)
			end
		end)

		it("row cells match", function()
			local data = require(golden.rowcells)
			for _, case in data.cases do
				local a = case.args
				local cells = H.Placement.rowCells(a[1], a[2], a[3], a[4], a[5])
				expect(#cells).toBe(#case.cells)
				for i, xy in case.cells do
					expect(cells[i][1]).toBe(xy[1])
					expect(cells[i][2]).toBe(xy[2])
				end
			end
		end)

		it("wave generation matches for 40 waves and two seeds", function()
			local data = require(golden.waves)
			for _, case in data.cases do
				local w = H.Waves.generate(case.n, case.seed)
				expect(w.isBoss).toBe(case.isBoss)
				expect(w.total).toBe(case.total)
				expect(#w.groups).toBe(#case.groups)
				for i, g in case.groups do
					local mine = w.groups[i]
					expect(mine.id).toBe(g.id)
					expect(mine.count).toBe(g.count)
					expect(mine.isBoss).toBe(g.isBoss)
					expect(mine.hpMult).toBeNear(g.hpMult, 1e-6)
				end
			end
		end)
	end)
end
