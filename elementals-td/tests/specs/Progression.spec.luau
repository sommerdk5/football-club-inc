-- Track 9: profile schema v3 (migration, sanitising), exactly-once results, ranked vs unranked
-- buckets, match history, lifetime stats, XP maths (flag off) and Rating guards.
return function(T)
	local H = require(script.Parent.Parent.Helpers)
	local P = require(H.Shared.Logic.Progression)
	local describe, it, expect = T.describe, T.it, T.expect

	local T0 = 1765400000 -- a fixed os.time()

	local function result(over: any?): any
		local info = {
			placement = 2,
			kills = 10,
			monstersSent = 5,
			wavesSurvived = 12,
			mode = "multi",
			ranked = true,
			aborted = false,
			reason = "lives",
			elements = { Fire = 3, Water = 1, Earth = 0, Air = 2 },
		}
		for k, v in over or {} do
			info[k] = v
		end
		return info
	end

	local function v2Record(): any
		return {
			version = 2,
			stats = {
				matchesPlayed = 7,
				rankedMatches = 3,
				wins = 2,
				bestPlacement = 1,
				kills = 400,
				monstersSent = 90,
				favouriteElement = { Fire = 5, Water = 6, Earth = 7, Air = 8 },
				survivalBestWave = 21,
				unranked = { matchesPlayed = 4, wins = 1, bestPlacement = 1 },
			},
			settings = { musicVolume = 0.3, sfxVolume = 0.9, musicMuted = true, sfxMuted = false, tutorialSeen = true },
			lastMatchIds = { "m1", "m2" },
			lock = { jobId = "job", time = 1 },
			futureField = "kept",
		}
	end

	describe("Progression schema", function()
		it("defaults to schema v3 with empty history and zeroed lifetime stats", function()
			local d = P.defaultData()
			expect(d.version).toBe(3)
			expect(P.SCHEMA_VERSION).toBe(3)
			expect(#d.history).toBe(0)
			expect(d.stats.wavesSurvived).toBe(0)
			expect(d.stats.mostWaves).toBe(0)
			expect(d.stats.aborted).toBe(0)
			expect(d.stats.firstPlayed).toBe(0)
		end)

		it("migrates a v2 record without losing any value", function()
			local d = P.migrate(v2Record())
			expect(d.version).toBe(3)
			expect(d.stats.matchesPlayed).toBe(7)
			expect(d.stats.rankedMatches).toBe(3)
			expect(d.stats.wins).toBe(2)
			expect(d.stats.kills).toBe(400)
			expect(d.stats.favouriteElement.Air).toBe(8)
			expect(d.stats.survivalBestWave).toBe(21)
			expect(d.stats.unranked.wins).toBe(1)
			expect(d.settings.musicVolume).toBe(0.3)
			expect(d.settings.tutorialSeen).toBe(true)
			expect(#d.lastMatchIds).toBe(2)
			expect(d.lock.jobId).toBe("job") -- the lock is ProfileService's business
			expect(d.futureField).toBe("kept") -- unknown fields survive
			expect(#d.history).toBe(0)
			expect(d.stats.wavesSurvived).toBe(0)
		end)

		it("migrates v0/v1/garbage and is idempotent", function()
			expect(P.migrate(nil).version).toBe(3)
			expect(P.migrate("corrupt").stats.matchesPlayed).toBe(0)
			local v1 = P.migrate({ version = 1, stats = { matchesPlayed = 3, wins = 1 } })
			expect(v1.stats.matchesPlayed).toBe(3)
			expect(v1.stats.unranked.matchesPlayed).toBe(0)
			local twice = P.migrate(P.migrate(v2Record()))
			expect(twice.stats.kills).toBe(400)
			expect(twice.version).toBe(3)
		end)

		it("flags newer records so they are never downgraded", function()
			expect(P.isNewer({ version = 4 })).toBe(true)
			expect(P.isNewer({ version = 3 })).toBe(false)
			expect(P.isNewer(nil)).toBe(false)
		end)

		it("repairs corrupt values", function()
			local raw = v2Record()
			raw.stats.kills = 0 / 0
			raw.stats.wins = -4
			raw.stats.monstersSent = math.huge
			raw.stats.matchesPlayed = 7.6
			raw.stats.unranked = "oops"
			raw.settings.musicVolume = 0 / 0
			raw.settings.sfxVolume = 5
			raw.lastMatchIds = { "a", 42, "b" }
			for i = 1, 100 do
				table.insert(raw.lastMatchIds, "x" .. i)
			end
			raw.history = {}
			for i = 1, 30 do
				table.insert(raw.history, { id = "h" .. i, t = i })
			end
			table.insert(raw.history, 1, "not a table")
			local d = P.migrate(raw)
			expect(d.stats.kills).toBe(0)
			expect(d.stats.wins).toBe(0)
			expect(d.stats.monstersSent).toBe(0)
			expect(d.stats.matchesPlayed).toBe(7)
			expect(d.stats.unranked.matchesPlayed).toBe(0)
			expect(d.settings.musicVolume).toBe(0.5)
			expect(d.settings.sfxVolume).toBe(1)
			expect(#d.lastMatchIds).toBe(P.RING_SIZE)
			expect(d.lastMatchIds[#d.lastMatchIds]).toBe("x100") -- newest kept
			expect(#d.history).toBe(P.HISTORY_MAX)
			expect(d.history[1].id).toBe("h1")
		end)

		it("keeps the idempotency ring larger than the inbox bound", function()
			expect(P.RING_SIZE > 32).toBeTruthy()
		end)
	end)

	describe("Progression results", function()
		it("records each matchId exactly once", function()
			local d = P.defaultData()
			expect(P.applyResult(d, "m1", result(), T0)).toBe(true)
			expect(P.applyResult(d, "m1", result(), T0 + 5)).toBe(false)
			expect(d.stats.matchesPlayed).toBe(1)
			expect(d.stats.kills).toBe(10)
			expect(#d.history).toBe(1)
			expect(#d.lastMatchIds).toBe(1)
		end)

		it("rejects invalid input without changing anything", function()
			local d = P.defaultData()
			expect(P.applyResult(d, nil, result(), T0)).toBe(false)
			expect(P.applyResult(d, "", result(), T0)).toBe(false)
			expect(P.applyResult(d, "m", nil, T0)).toBe(false)
			expect(d.stats.matchesPlayed).toBe(0)
			expect(#d.history).toBe(0)
		end)

		it("counts ranked wins only for ranked results", function()
			local d = P.defaultData()
			P.applyResult(d, "r1", result({ placement = 1 }), T0)
			expect(d.stats.rankedMatches).toBe(1)
			expect(d.stats.wins).toBe(1)
			expect(d.stats.bestPlacement).toBe(1)
			expect(d.stats.unranked.matchesPlayed).toBe(0)
		end)

		it("keeps AI / solo wins out of the ranked stats, however many", function()
			local d = P.defaultData()
			for i = 1, 50 do
				P.applyResult(d, "ai" .. i, result({ placement = 1, ranked = false, mode = "solo" }), T0 + i)
			end
			expect(d.stats.wins).toBe(0)
			expect(d.stats.rankedMatches).toBe(0)
			expect(d.stats.bestPlacement).toBe(0)
			expect(d.stats.unranked.matchesPlayed).toBe(50)
			expect(d.stats.unranked.wins).toBe(50)
			expect(d.stats.matchesPlayed).toBe(50)
		end)

		it("records survival only as best wave", function()
			local d = P.defaultData()
			P.applyResult(d, "s1", result({ mode = "survival", ranked = false, placement = 1, wavesSurvived = 33 }), T0)
			expect(d.stats.survivalBestWave).toBe(33)
			expect(d.stats.unranked.matchesPlayed).toBe(0)
			expect(d.stats.wins).toBe(0)
			expect(d.stats.mostWaves).toBe(33)
		end)

		it("treats aborted results as played, never as a win or placement", function()
			local d = P.defaultData()
			P.applyResult(d, "a1", result({ placement = 1, aborted = true, reason = "aborted" }), T0)
			expect(d.stats.matchesPlayed).toBe(1)
			expect(d.stats.rankedMatches).toBe(1)
			expect(d.stats.wins).toBe(0)
			expect(d.stats.bestPlacement).toBe(0)
			expect(d.stats.aborted).toBe(1)
			expect(d.history[1].aborted).toBe(true)
			expect(d.history[1].placement).toBe(nil)
		end)

		it("ignores garbage numbers in a result", function()
			local d = P.defaultData()
			P.applyResult(d, "g1", result({ kills = -5, monstersSent = 0 / 0, wavesSurvived = "x", placement = 0, elements = { Fire = -1, Air = 2.7 } }), T0)
			expect(d.stats.kills).toBe(0)
			expect(d.stats.monstersSent).toBe(0)
			expect(d.stats.wavesSurvived).toBe(0)
			expect(d.stats.wins).toBe(0)
			expect(d.stats.bestPlacement).toBe(0)
			expect(d.stats.favouriteElement.Fire).toBe(0)
			expect(d.stats.favouriteElement.Air).toBe(2)
		end)

		it("adds lifetime stats", function()
			local d = P.defaultData()
			P.applyResult(d, "l1", result({ wavesSurvived = 10 }), T0 + 100)
			P.applyResult(d, "l2", result({ wavesSurvived = 25 }), T0)
			expect(d.stats.wavesSurvived).toBe(35)
			expect(d.stats.mostWaves).toBe(25)
			expect(d.stats.firstPlayed).toBe(T0)
			expect(d.stats.lastPlayed).toBe(T0 + 100)
		end)

		it("keeps the last matches newest first, bounded", function()
			local d = P.defaultData()
			for i = 1, 25 do
				P.applyResult(d, "h" .. i, result({ placement = 3, players = 4 }), T0 + i)
			end
			expect(#d.history).toBe(P.HISTORY_MAX)
			expect(d.history[1].id).toBe("h25")
			expect(d.history[P.HISTORY_MAX].id).toBe("h6")
			-- A late inbox merge of an older match lands by its time, not on top.
			P.applyResult(d, "late", result(), T0 + 20)
			expect(d.history[1].id).toBe("h25")
			expect(d.history[6].id).toBe("late")
			local h = d.history[2]
			expect(h.mode).toBe("multi")
			expect(h.ranked).toBe(true)
			expect(h.placement).toBe(3)
			expect(h.players).toBe(4)
			expect(h.waves).toBe(12)
			expect(h.kills).toBe(10)
			expect(h.sent).toBe(5)
		end)

		it("bounds history strings", function()
			local d = P.defaultData()
			local long = string.rep("z", 300)
			P.applyResult(d, long, result({ mode = long, reason = long }), T0)
			expect(#d.history[1].id).toBe(64)
			expect(#d.history[1].mode).toBe(12)
			expect(#d.history[1].reason).toBe(16)
			expect(d.lastMatchIds[1]).toBe(long) -- the idempotency key is never truncated
		end)

		it("summary exposes stats and history only, as a copy", function()
			local d = P.migrate(v2Record())
			P.applyResult(d, "s", result(), T0)
			local s = P.summary(d)
			expect(s.lock).toBe(nil)
			expect(s.lastMatchIds).toBe(nil)
			expect(s.settings).toBe(nil)
			expect(#s.history).toBe(1)
			s.stats.kills = 0
			expect(d.stats.kills).toBe(410)
		end)

		it("awards no XP while the flag is off", function()
			expect(P.FLAGS.xp).toBe(false)
			local d = P.defaultData()
			P.applyResult(d, "x", result({ placement = 1 }), T0)
			expect(d.progress).toBe(nil)
			expect(P.summary(d).xp).toBe(nil)
		end)
	end)

	describe("Progression XP maths (post-alpha, flag off)", function()
		it("gives nothing for aborted or short matches", function()
			expect(P.xpFor(result({ aborted = true }), 0)).toBe(0)
			expect(P.xpFor(result({ wavesSurvived = 4 }), 0)).toBe(0)
		end)

		it("ranked: per-wave XP plus a placement bonus, no daily cap", function()
			expect(P.xpFor(result({ wavesSurvived = 10, players = 4, placement = 1 }), 99)).toBe(100)
			expect(P.xpFor(result({ wavesSurvived = 10, players = 4, placement = 4 }), 99)).toBe(40)
			expect(P.xpFor(result({ wavesSurvived = 100, players = 0 }), 0)).toBe(160) -- wave cap 40
		end)

		it("unranked: scaled by the strongest bot (unknown = Beginner) and daily diminishing", function()
			local solo = { mode = "solo", ranked = false, wavesSurvived = 10, placement = 1 }
			expect(P.xpFor(solo, 0)).toBe(10)
			solo.topBot = "Legendary"
			expect(P.xpFor(solo, 0)).toBe(40)
			expect(P.xpFor(solo, 5)).toBe(20)
			expect(P.xpFor(solo, 10)).toBe(4)
			expect(P.xpFor({ mode = "survival", ranked = false, wavesSurvived = 20 }, 0)).toBe(40)
		end)

		it("levels follow a growing curve", function()
			expect(P.xpForLevel(1)).toBe(0)
			expect(P.xpForLevel(2)).toBe(100)
			expect(P.xpForLevel(3)).toBe(300)
			expect(P.levelFor(0)).toBe(1)
			expect(P.levelFor(99)).toBe(1)
			expect(P.levelFor(100)).toBe(2)
			expect(P.levelFor(299)).toBe(2)
			expect(P.levelFor(300)).toBe(3)
			expect(P.levelFor(0 / 0)).toBe(1)
			for l = 1, 60 do
				expect(P.levelFor(P.xpForLevel(l))).toBe(l)
			end
		end)

		it("daily counter resets per UTC day and ignores ranked matches", function()
			local d = P.defaultData()
			local ai = { mode = "solo", ranked = false, wavesSurvived = 10, topBot = "Legendary" }
			for _ = 1, 5 do
				expect(P.applyXp(d, ai, T0)).toBe(40)
			end
			expect(P.applyXp(d, result({ wavesSurvived = 10, players = 2, placement = 1 }), T0)).toBe(100)
			expect(d.progress.today).toBe(5)
			expect(P.applyXp(d, ai, T0)).toBe(20)
			expect(P.applyXp(d, ai, T0 + 86400)).toBe(40)
			expect(d.progress.today).toBe(1)
		end)

		it("applyResult adds XP once when the flag is on", function()
			P.FLAGS.xp = true
			local ok, err = pcall(function()
				local d = P.defaultData()
				P.applyResult(d, "f1", result({ wavesSurvived = 10, players = 4, placement = 1 }), T0)
				P.applyResult(d, "f1", result({ wavesSurvived = 10, players = 4, placement = 1 }), T0)
				expect(d.progress.xp).toBe(100)
				expect(P.summary(d).level).toBe(2)
			end)
			P.FLAGS.xp = false
			if not ok then
				error(err, 0)
			end
		end)
	end)

	describe("Rating guards", function()
		it("a lone player or a draw moves nothing", function()
			expect(H.Rating.compute({ { id = "a", rating = 1000, placement = 1 } }).a).toBe(0)
			local d = H.Rating.compute({
				{ id = "a", rating = 1000, placement = 1, matchesPlayed = 50 },
				{ id = "b", rating = 1000, placement = 1, matchesPlayed = 50 },
			})
			expect(d.a).toBe(0)
			expect(d.b).toBe(0)
		end)

		it("a three-way match between equals is zero-sum", function()
			local d = H.Rating.compute({
				{ id = "a", rating = 1000, placement = 1 },
				{ id = "b", rating = 1000, placement = 2 },
				{ id = "c", rating = 1000, placement = 3 },
			})
			expect(d.a).toBe(24)
			expect(d.b).toBe(0)
			expect(d.c).toBe(-24)
		end)

		it("only all-human ranked results are rated", function()
			local humans = { { id = "1", placement = 1 }, { id = "2", placement = 2 } }
			expect(H.Rating.isRatedMatch({ ranked = true, players = humans })).toBe(true)
			expect(H.Rating.isRatedMatch({ ranked = false, players = humans })).toBe(false)
			expect(H.Rating.isRatedMatch({ ranked = true, players = { humans[1], { id = "b", isBot = true, placement = 2 } } })).toBe(false)
			expect(H.Rating.isRatedMatch({ ranked = true, players = { humans[1], { id = "2" } } })).toBe(false)
			expect(H.Rating.isRatedMatch(nil)).toBe(false)
		end)
	end)
end
