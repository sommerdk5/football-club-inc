--!strict
-- Deterministic Park–Miller (minimal standard) generator. Chosen over Random.new because the
-- Python balance tools implement the identical sequence, so wave generation can be
-- cross-checked with golden vectors. All products stay below 2^53, so doubles are exact.
local Rng = {}
Rng.__index = Rng

local M = 2147483647
local A = 48271

export type Rng = typeof(setmetatable({} :: { state: number }, Rng))

function Rng.new(seed: number): Rng
	local s = math.floor(math.abs(seed)) % M
	if s == 0 then
		s = 1
	end
	return setmetatable({ state = s }, Rng)
end

function Rng.nextInt(self: Rng): number
	self.state = (self.state * A) % M
	return self.state
end

-- Integer in [lo, hi].
function Rng.range(self: Rng, lo: number, hi: number): number
	return lo + (self:nextInt() % (hi - lo + 1))
end

-- Float in [0, 1).
function Rng.float(self: Rng): number
	return (self:nextInt() - 1) / (M - 1)
end

return Rng
