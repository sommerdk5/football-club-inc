---
name: Club Empire balance and save rules
description: Balance targets chosen for the league economy, and the rule for adding new config keys without breaking saves
---
- Target pace: manager autopilot reaches Division 1 around season 25–30 (~1 active hour per season); idle play stays in Division 20. Re-run engine.check.ts (prints a 100-season table) after any config change.
**Why:** user wants progression that never becomes impossible but is long-lived.
- Fans grow toward a per-division ceiling (fanBase × moneyGrowth^steps); without it fans grew exponentially to billions.
**Why:** matchday fan growth otherwise compounds without bound, but a balance update should not erase an existing club's progress.
**How to apply:** cap only new positive growth. If a later ceiling change puts a saved club over the cap, let fans decline naturally.
- Sponsor bonus ($500–1000 per user) is capped at rewardNetMinutes of net income so it is not a superpower early.
- Adding a config key: parseSave merges DEFAULT_CONFIG into every save. Without that merge, old saves fail validation and show "save could not be read".
**How to apply:** any new tunable goes in config.ts only; never bump save version just for config keys.
- League opponents are lifted toward the club: new-season base = max(division ladder, Senior strength × opponentMatch 0.6). Old saves with a grossly outmatched field (<50% of target) are lifted once on load.
**Why:** the user arrived with level-105 seniors and found the league trivially easy. 0.8 felt fair but pushed Division 1 past season 50; 0.6 keeps the 24–30 season target while keeping the club the favourite.
**How to apply:** re-run the engine balance sweep after touching opponentMatch.
