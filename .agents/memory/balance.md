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
- Senior careers (age 18 at promotion, +1/season, 5% compounding wage, retirement risk 33+, out by 38) make the top flight contested: by season 30 only ~3/6 sweep seeds reach Division 1, the rest sit in Division 2–3 and most get there by ~35. The sweep assertion was relaxed from 4 to 3 seeds for this reason.
**Why:** user approved ageing/retirement and said promotion is never guaranteed; numbers are provisional.
**How to apply:** tune retirementRisk / seniorWageRaise before touching opponent scaling if late-game pace needs to move.
- Food stalls and fan shop sell only from stock bought with game cash (no free refills, no expiry). Old saves start with empty stock.
**Why:** user wanted a real stock economy; sales only on Senior matchdays.
- Scouts were removed at the user's request and replaced by a SoMe center (income per minute per level, scaled by division money level, no upkeep). Old saves keep their scout levels as SoMe levels.
**Why:** user wanted a facility that earns money per minute based on its upgrade level instead of scouts.
- Debt safety net (1.2): offline settlement never pulls cash below min(0, cash at the start of the absence); waived costs are reported as `waived` in the offline summary. Active play may still go negative. A free rescue recruit (`rescueRecruitAvailable`) is given when the squad has room, cash < recruitCost and the club is stuck (in debt, no fee-paying juniors, or passive net <= 0), at most once per 5 active minutes (`rescueRecruitAt`, optional save field); an empty club always gets one.
**Why:** review F3: an all-senior squad on casual play reached −0.4 to −1.9 mio and needed 650–3,000 casual days (or hundreds of Empire packs) to recover. Now 1–9 days (game/softlock.check.ts).
**How to apply:** keep softlock.check.ts passing after touching wages, fees, offline settlement or recruitment.
- 1.2 rebalance (owner-approved): moneyGrowth 1.4 → 1.3, costGrowth 1.45 → 1.35. Manager reaches Division 1 in a median 32 active hours (season 31; league opens at 2.1 h), plateau income ~9 mio/h instead of ~39 mio/h, 21–37 % of the first 100 h in Division 1. Details: artifacts/club-empire/docs/economy-rebalance-1.2.md.
**How to apply:** changing a default that saves store needs a balance revision: add entries to BALANCE_MIGRATIONS and bump BALANCE_REVISION in engine.ts (only values equal to the old default move; saves carry `balanceRevision`).
