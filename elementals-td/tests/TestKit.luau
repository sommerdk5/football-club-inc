--!strict
-- Minimal dependency-free test framework (describe / it / expect). Kept tiny on purpose so the
-- project has no external test dependency; swap for TestEZ/Jest-Lua later if wanted.
local TestKit = {}

type Case = { name: string, fn: () -> () }
local suites: { { name: string, cases: { Case } } } = {}
local current: { name: string, cases: { Case } }? = nil

function TestKit.describe(name: string, body: () -> ())
	local suite = { name = name, cases = {} }
	table.insert(suites, suite)
	current = suite
	body()
	current = nil
end

function TestKit.it(name: string, fn: () -> ())
	assert(current, "it() outside describe()")
	table.insert(current.cases, { name = name, fn = fn })
end

local function fmt(v: any): string
	if type(v) == "string" then
		return string.format("%q", v)
	end
	return tostring(v)
end

function TestKit.expect(actual: any)
	local e = {}
	function e.toBe(expected: any)
		if actual ~= expected then
			error(("expected %s, got %s"):format(fmt(expected), fmt(actual)), 2)
		end
	end
	function e.toBeNear(expected: number, eps: number?)
		if math.abs(actual - expected) > (eps or 1e-6) then
			error(("expected ~%s, got %s"):format(fmt(expected), fmt(actual)), 2)
		end
	end
	function e.toBeTruthy()
		if not actual then
			error(("expected truthy, got %s"):format(fmt(actual)), 2)
		end
	end
	function e.toBeFalsy()
		if actual then
			error(("expected falsy, got %s"):format(fmt(actual)), 2)
		end
	end
	function e.toBeGreaterThan(n: number)
		if not (actual > n) then
			error(("expected > %s, got %s"):format(fmt(n), fmt(actual)), 2)
		end
	end
	function e.toBeLessThan(n: number)
		if not (actual < n) then
			error(("expected < %s, got %s"):format(fmt(n), fmt(actual)), 2)
		end
	end
	function e.toBeAtLeast(n: number)
		if not (actual >= n) then
			error(("expected >= %s, got %s"):format(fmt(n), fmt(actual)), 2)
		end
	end
	return e
end

-- Runs every registered suite. Returns passed, failed, list of failure strings.
function TestKit.run(): (number, number, { string })
	local passed, failed, failures = 0, 0, {}
	for _, suite in suites do
		for _, case in suite.cases do
			if task then
				task.wait() -- yield between cases so long suites never hit the script timeout
			end
			local ok, err = pcall(case.fn)
			if ok then
				passed += 1
			else
				failed += 1
				table.insert(failures, ("%s > %s: %s"):format(suite.name, case.name, tostring(err)))
			end
		end
	end
	table.clear(suites)
	return passed, failed, failures
end

return TestKit
