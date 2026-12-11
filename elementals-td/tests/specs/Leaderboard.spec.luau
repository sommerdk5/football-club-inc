-- D-LB-ALPHA: leaderboard logic (Shared/Logic/Leaderboard + Progression.matchesCounted).
-- Board value selection, the anti-farming rules (no AI wins, wave-5 rule for Matches),
-- env-suffixed store names, write selection and page parsing.
return function(T)
	local H = require(script.Parent.Parent.Helpers)
	local LB = require(H.Shared.Logic.Leaderboard)
	local P = require(H.Shared.Logic.Progression)
	local describe, it, expect = T.describe, T.it, T.expect

	local T0 = 1765400000

	local function result(over: any?): any
		local info = {
			placement = 1,
			kills = 10,
			monstersSent = 5,
			wavesSurvived = 12,
			mode = "multi",
			ranked = true,
			aborted = false,
			reason = "lives",
			elements = { Fire = 1, Water = 0, Earth = 0, Air = 0 },
		}
		for k, v in over or {} do
			info[k] = v
		end
		return info
	end

	describe("Leaderboard store names", function()
		it("are ETD_LB_<board>_<DataEnv>, one per board and env", function()
			expect(LB.storeName("wins", "test")).toBe("ETD_LB_Wins_test")
			expect(LB.storeName("wave", "prod")).toBe("ETD_LB_BestWave_prod")
			expect(LB.storeName("matches", "dev")).toBe("ETD_LB_Matches_dev")
			expect(LB.storeName("wins", "test") ~= LB.storeName("wins", "prod")).toBe(true)
		end)

		it("refuse unknown boards and invalid envs", function()
			expect(LB.storeName("rating", "test")).toBe(nil)
			expect(LB.storeName("wins", "")).toBe(nil)
			expect(LB.storeName("wins", "te st")).toBe(nil)
			expect(LB.storeName("wins", "a_very_long_env_name")).toBe(nil)
			expect(LB.storeName("wins", (nil :: any))).toBe(nil)
		end)

		it("has three boards in display order", function()
			expect(#LB.BOARDS).toBe(3)
			expect(LB.BOARDS[1]).toBe("wins")
			expect(LB.BOARDS[2]).toBe("wave")
			expect(LB.BOARDS[3]).toBe("matches")
		end)
	end)

	describe("Leaderboard values", function()
		it("reads ranked wins, survival best wave and counted matches", function()
			local stats = { wins = 4, survivalBestWave = 27, matchesCounted = 9, matchesPlayed = 30, unranked = { wins = 50 } }
			expect(LB.valueFor("wins", stats)).toBe(4)
			expect(LB.valueFor("wave", stats)).toBe(27)
			expect(LB.valueFor("matches", stats)).toBe(9)
		end)

		it("turns corrupt values into 0", function()
			local stats = { wins = 0 / 0, survivalBestWave = -3, matchesCounted = math.huge }
			expect(LB.valueFor("wins", stats)).toBe(0)
			expect(LB.valueFor("wave", stats)).toBe(0)
			expect(LB.valueFor("matches", stats)).toBe(0)
			expect(LB.valueFor("wins", nil)).toBe(0)
			expect(LB.valueFor("nope", stats)).toBe(0)
			expect(LB.valueFor("wins", { wins = 3.7 })).toBe(3)
		end)

		it("wins against AI never reach the Wins board", function()
			local d = P.defaultData()
			for i = 1, 20 do
				-- solo vs Beginner bots: unranked, placement 1
				P.applyResult(d, "ai" .. i, result({ ranked = false, mode = "solo", topBot = "Beginner" }), T0 + i)
			end
			expect(d.stats.unranked.wins).toBe(20)
			expect(LB.valueFor("wins", d.stats)).toBe(0)
			P.applyResult(d, "r1", result({ ranked = true }), T0 + 100)
			expect(LB.valueFor("wins", d.stats)).toBe(1)
		end)

		it("Best wave comes from Survival only", function()
			local d = P.defaultData()
			P.applyResult(d, "m1", result({ wavesSurvived = 40 }), T0)
			expect(LB.valueFor("wave", d.stats)).toBe(0)
			P.applyResult(d, "s1", result({ mode = "survival", ranked = false, wavesSurvived = 18 }), T0 + 1)
			P.applyResult(d, "s2", result({ mode = "survival", ranked = false, wavesSurvived = 11 }), T0 + 2)
			expect(LB.valueFor("wave", d.stats)).toBe(18)
		end)
	end)

	describe("Matches board anti-farming (wave-5 rule)", function()
		it("mirrors Match.RANKED_MIN_WAVE", function()
			expect(P.COUNTED_MIN_WAVE).toBe(H.Match.RANKED_MIN_WAVE)
		end)

		it("counts a finished match only once it reached wave 5", function()
			-- wavesSurvived = waveIndex - 1, so wave 5 reached = 4 waves survived.
			expect(P.countsAsPlayed(result({ wavesSurvived = 3 }))).toBe(false)
			expect(P.countsAsPlayed(result({ wavesSurvived = 4 }))).toBe(true)
			expect(P.countsAsPlayed(result({ wavesSurvived = 30, mode = "survival", ranked = false }))).toBe(true)
			expect(P.countsAsPlayed(result({ wavesSurvived = 30, mode = "solo", ranked = false }))).toBe(true)
		end)

		it("never counts aborted, no-show or garbage results", function()
			expect(P.countsAsPlayed(result({ wavesSurvived = 20, aborted = true }))).toBe(false)
			expect(P.countsAsPlayed(result({ wavesSurvived = 0, aborted = true, reason = "noShow" }))).toBe(false)
			expect(P.countsAsPlayed(result({ wavesSurvived = "x" }))).toBe(false)
			expect(P.countsAsPlayed(result({ wavesSurvived = 0 / 0 }))).toBe(false)
			expect(P.countsAsPlayed(nil)).toBe(false)
		end)

		it("instant quits raise matchesPlayed but not the board value", function()
			local d = P.defaultData()
			for i = 1, 10 do
				P.applyResult(d, "q" .. i, result({ wavesSurvived = 0, placement = 2, reason = "left" }), T0 + i)
			end
			P.applyResult(d, "ok", result({ wavesSurvived = 6 }), T0 + 20)
			P.applyResult(d, "ok", result({ wavesSurvived = 6 }), T0 + 21) -- same matchId: once
			expect(d.stats.matchesPlayed).toBe(11)
			expect(d.stats.matchesCounted).toBe(1)
			expect(LB.valueFor("matches", d.stats)).toBe(1)
		end)

		it("existing records get matchesCounted from their history, new ones start at 0", function()
			expect(P.defaultData().stats.matchesCounted).toBe(0)
			local old = P.defaultData()
			old.stats.matchesCounted = nil
			old.history = {
				{ id = "a", t = 3, mode = "multi", waves = 9 },
				{ id = "b", t = 2, mode = "solo", waves = 2 },
				{ id = "c", t = 1, mode = "multi", waves = 12, aborted = true },
				{ id = "d", t = 0, mode = "survival", waves = 4 },
			}
			local d = P.migrate(old)
			expect(d.stats.matchesCounted).toBe(2) -- a and d
			expect(d.version).toBe(P.SCHEMA_VERSION) -- no schema bump
			-- A stored value is never recomputed.
			local kept = P.defaultData()
			kept.stats.matchesCounted = 7
			kept.history = old.history
			expect(P.migrate(kept).stats.matchesCounted).toBe(7)
			-- v2 records (no history) start at 0.
			expect(P.migrate({ version = 2, stats = { matchesPlayed = 9 } }).stats.matchesCounted).toBe(0)
		end)
	end)

	describe("Leaderboard writes", function()
		it("writes only boards that grew, nothing for zeros", function()
			local stats = { wins = 2, survivalBestWave = 0, matchesCounted = 5 }
			local first = LB.changed(stats, nil)
			expect(#first).toBe(2) -- first save of a session backfills (wave is 0: skipped)
			expect(first[1].board).toBe("wins")
			expect(first[2].board).toBe("matches")
			local written = { wins = 2, matches = 5 }
			expect(#LB.changed(stats, written)).toBe(0)
			stats.matchesCounted = 6
			local next1 = LB.changed(stats, written)
			expect(#next1).toBe(1)
			expect(next1[1].board).toBe("matches")
			expect(next1[1].value).toBe(6)
		end)

		it("never writes a stale (smaller) value over a newer one", function()
			expect(#LB.changed({ wins = 3 }, { wins = 4 })).toBe(0)
		end)

		it("is off while profiles are memory-only and on live servers without DataEnv", function()
			expect(LB.canWrite(false, true, true)).toBe(true) -- live, DataEnv set, persisted
			expect(LB.canWrite(false, false, true)).toBe(false) -- live, no DataEnv
			expect(LB.canWrite(false, true, false)).toBe(false) -- memory-only
			expect(LB.canWrite(true, false, true)).toBe(true) -- Studio with API access ("dev")
			expect(LB.canWrite(true, false, false)).toBe(false) -- Studio without API access
		end)

		it("skips Studio test players", function()
			expect(LB.validUserId(-1)).toBe(false)
			expect(LB.validUserId(0)).toBe(false)
			expect(LB.validUserId(1.5)).toBe(false)
			expect(LB.validUserId(12345)).toBe(true)
		end)
	end)

	describe("Leaderboard remotes", function()
		it("has a rate-limited request and a server->client reply", function()
			local Remotes = require(H.Shared.Net.Remotes)
			expect(Remotes.C2S.LeaderboardRequest).toBe("LeaderboardRequest")
			expect(Remotes.S2C.Leaderboards).toBe("Leaderboards")
			local rate = Remotes.RATE.LeaderboardRequest
			expect(rate ~= nil).toBe(true)
			expect(rate.rate <= 0.2).toBe(true)
			for _, name in Remotes.C2S do
				expect(Remotes.RATE[name] ~= nil).toBe(true) -- SecurityService refuses remotes without a limit
			end
		end)
	end)

	describe("Leaderboard pages", function()
		it("parses a sorted page with competition ranks", function()
			local rows = LB.rows({
				{ key = "11", value = 9 },
				{ key = "22", value = 7 },
				{ key = "33", value = 7 },
				{ key = "44", value = 3 },
			})
			expect(#rows).toBe(4)
			expect(rows[1].rank).toBe(1)
			expect(rows[2].rank).toBe(2)
			expect(rows[3].rank).toBe(2)
			expect(rows[4].rank).toBe(4)
			expect(rows[1].userId).toBe(11)
			expect(LB.rankOf(rows, 33)).toBe(2)
			expect(LB.rankOf(rows, 99)).toBe(nil)
		end)

		it("drops malformed entries and caps at TOP", function()
			local page = { { key = "u_5", value = 9 }, { key = "-1", value = 8 }, { key = "6", value = 0 }, "x", { key = "7", value = 4 } }
			local rows = LB.rows(page)
			expect(#rows).toBe(1)
			expect(rows[1].userId).toBe(7)
			expect(rows[1].rank).toBe(1)
			local big = {}
			for i = 1, 40 do
				table.insert(big, { key = tostring(i), value = 100 - i })
			end
			expect(#LB.rows(big)).toBe(LB.TOP)
			expect(#LB.rows(nil)).toBe(0)
		end)
	end)
end
