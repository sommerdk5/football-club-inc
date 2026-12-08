-- Runs every *.spec module under ReplicatedStorage.Tests.specs when the test place starts
-- (rojo serve test.project.json, then Play/Run in Studio). Results are printed and also stored
-- as attributes on workspace (TestsPassed / TestsFailed) for automation.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Tests = ReplicatedStorage:WaitForChild("Tests")
local TestKit = require(Tests:WaitForChild("TestKit"))

local specs = Tests:WaitForChild("specs")
local loaded = 0
for _, module in specs:GetChildren() do
	if module:IsA("ModuleScript") and module.Name:match("%.spec$") then
		local ok, err = pcall(function()
			local spec = require(module)
			spec(TestKit)
		end)
		if not ok then
			warn(("[tests] failed to load %s: %s"):format(module.Name, tostring(err)))
			workspace:SetAttribute("TestsLoadErrors", (workspace:GetAttribute("TestsLoadErrors") or 0) + 1)
		end
		loaded += 1
	end
end

local passed, failed, failures = TestKit.run()
for _, f in failures do
	warn("[tests] FAIL " .. f)
end
print(("[tests] %d spec files, %d passed, %d failed"):format(loaded, passed, failed))
workspace:SetAttribute("TestsPassed", passed)
workspace:SetAttribute("TestsFailed", failed)
