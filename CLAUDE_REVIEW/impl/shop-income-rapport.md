# "≈ N min of income" – rapport (Dev-1)

Gren `claude/wp-shop-income` fra `d59662e`. Flag `shop.minutesOfIncome` (WP04, OFF). `game/shop/incomeEstimate.ts`: ren hjælper, der genbruger `cashShopReferenceRate` + `calculateCashShopReward` (samme vej som quote og kreditering), `rewardMinutes` læses live fra `lib/api-zod`; højst 4 betydende cifre, præcis værdi separat. Ingen ændring af butikkens logik, låse, priser eller pakkedata. Indgang: `kontrakter/shop-income-entry.md`. Shop-integrationstests (DB) er ikke kørt.
