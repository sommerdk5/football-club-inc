--!strict
-- Tiny localisation layer: Locale.t("KEY", { s = 5 }) -> string. Falls back to English, then the key.
local Locale = {}

local languages: { [string]: { [string]: string } } = {
	en = require(script.en) :: any,
}
local current = "en"

function Locale.setLanguage(code: string)
	if languages[code] then
		current = code
	end
end

function Locale.t(key: string, params: { [string]: any }?): string
	local s = languages[current][key] or languages.en[key] or key
	if params then
		s = string.gsub(s, "{(%w+)}", function(k)
			local v = params[k]
			return if v ~= nil then tostring(v) else "{" .. k .. "}"
		end)
	end
	return s
end

return Locale
