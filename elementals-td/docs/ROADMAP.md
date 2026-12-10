# Roadmap after the Christmas alpha

The full vision stays in scope; it is delivered in stages (brief §19).

* **Phase 6 – Progression (Jan):** XP and player level, rating (Logic/Rating.luau already implements the maths), permanent profiles, extended statistics, achievements, daily/weekly/monthly challenges, leaderboards (global, friends, season, career) via OrderedDataStore.
* **Phase 7 – Cosmetics & seasons (Feb–Mar):** cosmetic inventory, earned cosmetic currency, Robux shop with direct (no loot box) purchases, ProcessReceipt with idempotent grants, three-month seasons with soft reset (`Rating.seasonReset`), more visually distinct maps with identical gameplay, extended match analysis.
* **Phase 8 – Future:** team modes 2v2–5v5, tournaments, new modes, more languages (Locale layer ready), continuous balance updates driven by match telemetry.

## Idea backlog (owner approved to revisit after the alpha)

| Idea | Origin | Notes |
|---|---|---|
| Flying monsters | Owner, playtest 2 (10 Dec) | Owner likes the idea; deferred to after the alpha. Lead proposal: a rare *sendable* flyer with low HP that flies straight, hittable by all elements but only at reduced range, so the maze still matters and no element becomes mandatory. Needs sim support and a full balance pass. |
