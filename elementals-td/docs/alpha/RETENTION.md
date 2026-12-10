# Retention review – Elementals TD (Track 11, alpha update)

**Goal:** a new player understands the game in the first match, has a good time, and has a reason to come back tomorrow. All without pay-to-win.

**Binding limits:**
- GDD §10: lives, gold, income, stronger towers/monsters, shorter transport, faster upgrades and any other competitive advantage are never sold or handed out as rewards.
- D44–D46: cosmetics are earned, or bought with Robux post-alpha.
- D59: no sandbox mode.
- D60: no saved mazes.
- O-3: no comeback bonus.
- O-4: ranked is all-human only.
- MULTIPLAYER.md §5: anti-farming for AI matches.

Every reward below is cosmetic, informational or social. None changes a match.

## 1. What the game already does well

- **Short loop.** The 60 s waves are a clear rhythm: build, upgrade or attack every minute.
- **One-tap restarts.** Rematch, new match and lobby (D70) remove friction between matches.
- **Learning tools during play.**
  - Next-wave panel with weaknesses (D64).
  - Monster card.
  - Boss bar.
  - Full match analysis (D69).
- **Solo vs AI with six levels (D27, D56).** It gives a natural difficulty ladder that needs no other players. This is the most important retention asset while the player base is small.

## 2. Gaps found (first-session view)

| # | Gap | Effect |
|---|---|---|
| G1 | The lobby "How to play" is 4 text pages before the player has seen a board. Nothing explains the HUD once the match starts. | New players do not know about row-drag, upgrading, sending for income or inspecting opponents. Many quit after an early loss. |
| G2 | The default solo setup is Survival (0 AI) at Normal difficulty. | The first match has no opponent, so attack and income (half the game) never come up. |
| G3 | The results screen shows numbers, but not *progress*: no personal best and no "next step". | The player has no sense of improving, and no goal for the next match. |
| G4 | There is nothing persistent to aim for yet. XP, challenges, leaderboards and cosmetics are all post-alpha. | Little reason to return on day 2 except the game itself. |
| G5 | There is no social hook: no invite button and no friends view. | Roblox growth is mostly friend-driven. |
| G6 | We cannot measure onboarding: no funnel events. | We cannot tell whether a change helps. |

## 3. Proposals, prioritised

The effort column is a rough estimate in developer-days (d). Owner means a decision is needed first.

### Alpha (before 24 Dec) – cheap, uses existing systems

| P | Proposal | Who | Effort | Status |
|---|---|---|---|---|
| A1 | **First-match tips.** Contextual, skippable, non-blocking cards covering: first tower, maze, row-drag, first wave, upgrade/sell, send for income, next wave, boss warning, inspecting opponents. Shown once per player. | Track 11 | – | **Done**: `Controllers/Tutorial.luau`. Persistence needs the small server requests in `11_onboarding.md`. |
| A2 | **A sensible first match.** For a new player (tutorialSeen was false at load), preselect *Solo vs 1 Beginner AI* and label the button "Play your first match". This teaches attacking with no humans watching. Returning players keep their last choice. | Track 4 (LobbyUI) | 0.5 d | Request |
| A3 | **"Show tips again" button** in the lobby "?" panel. It calls `ctx.Tutorial.replayNextMatch()`. | Track 4 | 0.2 d | Request |
| A4 | **One coaching line on the results screen**, chosen from the player's own match data. The first matching rule wins:<br>- 0 sends: "Sending monsters raises your income for the whole match."<br>- 0 upgrades: "Upgrade towers near the exit - same spot, more damage."<br>- most lives lost on a boss wave: "Bosses come every 5th wave. Prepare with upgrades."<br>- few towers at wave 5: "Spend your gold - unspent gold does not defend."<br>- otherwise: "Try the next AI difficulty." | Track 4 (Results), with Locale keys | 1 d | Proposal |
| A5 | **Personal bests on the results screen.** Examples: "New best: survived wave 14 (was 11)" and "First win vs Easy AI!". Uses Track 9's lifetime stats once the ProfileSummary remote exists. | Track 4 + 9 | 1 d | Proposal (depends on Track 6 remote) |
| A6 | **Difficulty-ladder nudge.** After a win vs AI, the lobby suggests the next difficulty with a pre-filled solo setup ("Ready for Easy?"). This is client-only. | Track 4 | 0.5 d | Proposal |
| A7 | **Invite friends.** A button in the lobby and on the results screen calls `SocialService:PromptGameInvite` (wrapped in pcall, after `CanSendGameInviteAsync`). | Track 4 | 0.5 d | Proposal |
| A8 | **Onboarding funnel telemetry.** Server-side `AnalyticsService:LogOnboardingFunnelStepEvent` steps:<br>1 joined<br>2 lobby tutorial done<br>3 first match started<br>4 first tower<br>5 wave 1 survived<br>6 first send<br>7 wave 5 reached<br>8 match finished<br>9 second match started<br>The server already knows every step (towers placed and attacks sent are Match events), so no client change is needed. `AnalyticsService` is server-only. | Track 6 (server) | 0.5–1 d | Proposal |
| A9 | **"Perfect wave" toast.** Shown when a wave clears with no lives lost: a short positive signal. Purely informational, with no bonus gold, so no rule change. | Track 4 (Hud) | 0.3 d | Proposal |

### Post-alpha – phases 6–7 (Jan–Mar)

These are ordered by expected impact per effort.

| P | Proposal | Notes |
|---|---|---|
| B1 | **XP and player level (D41).** The maths already exists behind `Progression.FLAGS.xp`. | Use the AI rules in MULTIPLAYER §5: minimum 5 waves, difficulty scaling, daily diminishing returns. Every level gives something visible: a title, a frame, or cosmetic currency. |
| B2 | **Daily and weekly challenges (D49).** Three daily challenges, one weekly. Examples:<br>- "Win vs Normal AI using only Water towers"<br>- "Send 30 monsters in one match"<br>- "Reach wave 20 in Survival"<br>- "Win a multiplayer match" | Rewards are XP plus cosmetic currency only. Allow one free re-roll per day. A challenge never requires spending. |
| B3 | **Daily Seed Challenge.** Once a day every player gets the same Survival seed (identical waves, D35, deterministic RNG). Best wave goes on a daily and weekly leaderboard. | No rule change; the existing seed only makes the day's waves identical. A very strong "come back tomorrow" hook for a TD, and fair by construction. |
| B4 | **Leaderboards (D50).** Global, friends, season and career. Start with *Survival best wave* (weekly) and *ranked rating*. | Friends boards matter most at a small player count. OrderedDataStore with weekly keys. |
| B5 | **Element mastery.** Per element, count kills and wins where that element made at least half the towers (the `favouriteElement` stats already exist). Mastery levels unlock that element's *earned* tower skin variants and titles ("Tidecaller", "Stormlord"). | Rewards experimenting with weaker elements without changing balance. |
| B6 | **Achievements with Roblox badges.** Examples: "Survive wave 30", "Win with all four elements", "Beat Legendary AI", "Win a 10-player FFA". | Competitive achievements require ranked matches (MULTIPLAYER §5). Roblox badges show on the player's profile, which is free promotion. |
| B7 | **Seasons with ranked tiers (D47, D48).** Season-end rewards are a cosmetic per tier reached (frame and title). There is a soft reset. | Seasons give returning players a fresh start every 3 months. |
| B8 | **Login streak (gentle).** A cosmetic-currency drip for days 1–7, then it loops. Missing a day pauses the streak; it does not reset it. | No punishing FOMO. Never gold, lives or anything usable in a match. |
| B9 | **Welcome-back gift.** After 14+ days away: a small cosmetic-currency gift plus a "What's new" card in the lobby. | Pairs with update notes (D75). |
| B10 | **Party and friends.** "Join friend's box" from the lobby, and a party follows the host into a box. Private servers come via Roblox (see MONETIZATION_PROPOSAL.md). | Friends who play together stay longer. |
| B11 | **Spectator highlights.** When eliminated (D25), suggest spectating the leader and show "who is attacking whom". | Keeps eliminated players around for the rematch vote. |
| B12 | **Extended match analysis.** A per-wave leak heatmap on the player's own maze, showing where monsters got through. | Turns losses into lessons, so the player wants to try again. |

## 4. Things we should not do

- **No energy, stamina or wait timers before a match.**
- **No paid or rewarded continues.** No extra lives, no revive, no "watch an ad to keep playing". D67 says lost lives are never regained.
- **No gold or income boosts of any kind,** not even as free rewards. Even an earned boost is a competitive advantage in FFA.
- **No AI-win farming for currency.** MULTIPLAYER §5.8 already rules this out.
- **No paid or earned random boxes.** If random cosmetic drops are ever added, they must be free and earned only, with odds shown.
- **No streak loss for missing a day,** and no limited-time pressure aimed at children.

## 5. What to measure (once A8 exists)

| Metric | Why | Alpha target (guess) |
|---|---|---|
| First match: share of new players who place ≥ 1 tower | Basic understanding | > 95 % |
| First match: share who reach wave 5 | Survived the learning curve | > 70 % |
| First match: share who send ≥ 1 monster (vs AI) | Understood the second half of the game | > 50 % |
| Tips: skip rate and "Got it" vs auto-close | Are the tips too long or annoying? | skip < 25 % |
| Share of new players who start a 2nd match in the same session | Immediate fun | > 50 % |
| D1 / D7 retention (Roblox analytics) | The real goal | D1 > 20 %, D7 > 6 % |
| Average session length and matches per session | Engagement; also drives Premium Payouts | – |
