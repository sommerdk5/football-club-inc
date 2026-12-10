# Monetization proposal – Elementals TD (Track 11)

**Status:** proposal only.
- No developer products, game passes or prices have been created or activated.
- Nothing in this document is live.
- Every item needs the owner's approval.
- Robux sales are scheduled for phase 7 (post-alpha) under D46.

## 1. The short answer to "10 extra lives for 40 Robux"

**We recommend not selling extra lives, in any form or at any price.** The decisions the owner has already approved rule it out, and it would cost more money than it earns.

### 1.1 It conflicts with binding decisions

| Source | What it says | Why extra lives break it |
|---|---|---|
| GDD §10 | "Never sold: **lives**, gold, income, stronger towers/monsters, shorter transport, faster upgrades or any competitive advantage." | Lives are named first in the list. |
| D46 | Robux buys **cosmetics only**. | Lives are not cosmetic. |
| D11 | Everyone starts with **50 lives**. | 10 extra is +20 % survival buffer, bought. |
| D67 | Lost lives are **never regained**. | A paid refill or continue is exactly a way to regain lives. |
| D28 + core pitch | Free-for-all: "Only one survives". Last player standing wins. | In a last-player-standing game, lives decide who survives. 10 extra lives means a bought placement. |
| D42 / D47 | All multiplayer matches affect rank. Dynamic rating. | Rating would partly measure Robux spent, not skill. |
| D50 | Leaderboards (global, friends, season, career). | "Survival best wave" and rating boards would be topped by buyers. |
| O-3 | No comeback bonus or protection for the weakest player. | Paid lives are a paid comeback bonus. |

### 1.2 Why it is also bad business

1. **It breaks fairness for the people who do not pay.**
   - Sending monsters is half the game: it is how players pressure each other.
   - If one opponent has bought 10 lives, every other player's attacks are worth less against them.
   - Free players notice quickly, and in FFA lobbies they are the majority.
2. **Ranked and leaderboards lose their value for everyone, payers included.**
   - A rank you can buy is not worth showing off.
   - Showing off (with cosmetics) is what players actually pay for.
3. **Roblox reviews and discovery.**
   - "Pay to win" is one of the most common reasons for thumbs-down votes.
   - It also lowers playtime and retention, which Roblox's discovery algorithm and Premium Payouts reward.
   - A fair game earns more through Premium Payouts and cosmetics over time.
4. **Many players are children.**
   - Selling a way to avoid losing, at the moment of losing, is the kind of pressure design that parents, platforms and regulators dislike.
5. **"Solo-only" does not fully fix it.**
   - Survival records and the planned Daily Seed Challenge (RETENTION B3) are compared between players.
   - Buying lives in solo turns those comparisons into a price list too.
   - Section 4 covers solo conveniences as a separate owner decision.

### 1.3 What scratches the same itch without breaking fairness

The idea behind "10 lives for 40 Robux" is to offer something cheap at an emotional moment. Fair versions of that idea:

- **Life-loss effect skins** (sell the *look* of losing lives, not the lives): a frost-shatter or confetti-pop instead of the default effect when a monster gets through. About 49 R$.
- **A defeat screen that shows the winner's victory effect**, with a one-tap "Rematch" button. Players want the cosmetics they see others use.
- **A cheap entry item** in the 25–49 R$ range (a title or name colour). It lowers the barrier to a first purchase without touching gameplay.

## 2. What players pay for in a fair competitive game

- **Identity and showing off.** Things other players see: tower skins, board floors, send effects, victory effects, titles.
- **Collection.** A complete set for every element, or seasonal sets.
- **Social.** Private servers for friend groups, a VIP name tag.
- **Supporting the creator.** A supporter or founder badge, a thank-you title.

The game already has very visible surfaces for this:
- Ten boards side by side, so every player sees the others' towers and floors when inspecting.
- Sent monsters that land on an opponent's board.
- A walkable lobby.
- A results screen that everyone sees.

## 3. Proposed catalogue (all cosmetic)

### Readability rules every cosmetic must keep

GDD §11, D54 and VISUAL_IDENTITY:

- **Towers.** Elements stay readable by colour **and** shape **and** symbol. Skins change material, trim, details and idle animation inside the element's colour family and silhouette class. The level pips and brighter-per-level tint stay.
- **Board floors.** The cell grid, the route preview line, and the green (valid) / red (invalid) outlines must keep the same contrast. Tested against Quality "low".
- **Effects.**
  - No effect may hide cells, monsters, monster health bars or the boss bar.
  - Effects are short and run on the client.
  - The 40-part bolt pool and other phone performance budgets apply (PERFORMANCE.md).
  - Low quality falls back to the default.
- **Monsters.** Monster types are never reskinned for opponents. Type, element and HP must always read correctly. A send skin may only add a small banner or portal *around* them (see below).

### Catalogue

| # | Item | What it is | Kind | Suggested price | Phase |
|---|---|---|---|---|---|
| C1 | **VIP game pass** | VIP name tag and colour in the lobby, Players panel and results. One exclusive board floor ("Royal Marble"). One exclusive victory effect. A VIP corner in the walkable lobby (decoration only). A monthly cosmetic gift drop (fixed, not random). | Game pass (permanent) | 249–299 R$ | Phase 7 |
| C2 | **Tower skin, single** | One skin for one element, e.g. "Obsidian Fire", "Coral Water", "Jade Earth", "Storm Air". | Developer product → own inventory | 49–79 R$ | Phase 7 |
| C3 | **Element skin set** | 3 skins for one element, saving about 30 %. | Developer product | 149 R$ | Phase 7 |
| C4 | **All-elements bundle** | One themed skin for all four elements (e.g. "Crystal" theme) plus a matching floor. | Game pass or product | 349–399 R$ | Phase 7 |
| C5 | **Board floor themes** | Grass meadow (default), sand dunes, snowfield, lava rock, night sky, etc. | Developer product | 79–129 R$ | Phase 7 |
| C6 | **Send skins (visible to opponents)** | A coloured portal or banner where *your* sent monsters arrive on an opponent's board, plus an arrival chime. The monsters themselves are unchanged. | Developer product | 79–149 R$ | Phase 7 |
| C7 | **Victory effects** | Shown on the winner's board and on everyone's results screen: fireworks, element storm, golden rain. | Developer product | 99–199 R$ | Phase 7 |
| C8 | **Life-loss / leak effects** | The look of the "life lost" moment on the player's own board. | Developer product | 49 R$ | Phase 7 |
| C9 | **Titles and name plates** | Shown in the lobby, Players panel and results. Many titles are *earned* (D44); a few are bought. | Developer product | 25–79 R$ | Phase 7 |
| C10 | **Lobby trails and emotes** | For the avatar in the walkable lobby only. | Developer product | 49–99 R$ | Phase 7 |
| C11 | **Private servers** | Roblox's built-in feature, for friend groups. | Roblox setting | Free or 100–200 R$/month | After live multiplayer is verified |
| C12 | **Supporter / Founder pack** | "Founder" title, Roblox badge and an exclusive floor, sold during the first months after public launch. | Game pass | 199 R$ | At public launch |
| C13 | **Support the developer** | Tip products, each giving a thank-you title tier (Supporter / Patron / Champion). Nothing else. | Developer products | 25 / 100 / 500 R$ | Phase 7 |
| C14 | **Season pass (cosmetic)** | Free track plus premium track. All rewards cosmetic, unlocked by playing (XP). No XP boosters sold. | Game pass per season | 299–449 R$ | Phase 7+, with seasons (D48) |
| C15 | **Premium member perk** | A small free cosmetic (title or frame) for Roblox Premium members. Optionally prompt `PromptPremiumPurchase` from the store page. | – | Free | Phase 7 |

**Prices.**
- These are suggestions in the usual Roblox range for cosmetics.
- Roblox keeps about 30 % of game pass and developer product sales; the creator gets about 70 %.
- Prices are always read with `MarketplaceService:GetProductInfo` (never hardcoded in UI text), so changes on the dashboard show up at once.

**Cosmetic currency (Q-CURRENCY).**
- The planned earned currency ("Elements", placeholder) can buy the same catalogue at earn rates.
- Robux packs of that currency are optional.
- If sold, the currency must never buy anything competitive and must never be tradable.

### Private servers and ranked

**Recommendation:** matches started from a private server are **unranked** and excluded from leaderboards, the same rule as AI boxes (O-4). A group of friends could otherwise arrange results to farm rating. This needs an owner decision.

## 4. Optional solo-only conveniences (owner decision; default **No**)

Some games sell conveniences such as a speed-up in solo play. If the owner ever wants these:

- **Allowed only if all of the following hold:**
  - solo Survival or solo vs AI only;
  - the match is **excluded from all leaderboards, records, challenges, achievements, XP and rating**;
  - the HUD clearly marks it as a "casual" match.
- **Candidate:** a 2× game speed toggle for solo vs AI.
- **Not possible under existing decisions:**
  - sandbox or "start at wave N" (D59 no sandbox);
  - saved mazes (D60);
  - extra lives or revive (D67, GDD §10).

**Our recommendation is not to sell them.**
- They split the player base into "real" and "casual" results.
- They complicate every stats path.
- A 2× speed toggle is a nice free feature anyway.

## 5. Roblox rules and technical requirements

1. **No paid random items (loot boxes).**
   - The plan is direct purchases only (ROADMAP phase 7).
   - Roblox requires odds to be disclosed for paid random items, and some regions restrict them entirely.
   - We avoid the whole topic: every Robux purchase gives a known, named item.
   - If free random drops are ever added, they stay free and earned.
2. **PolicyService checks.**
   - Call `PolicyService:GetPolicyInfoForPlayerAsync(player)` (in pcall, cached per session) before showing the store.
   - Respect `ArePaidRandomItemsRestricted` (irrelevant while we sell none, but keep the check for safety).
   - Respect `IsPaidItemTradingAllowed`: we never allow trading.
   - Respect `AllowedExternalLinkReferences`: no external links in the store.
   - Respect `IsSubjectToChinaPolicies` and any other flags the current API returns.
   - Where a player is restricted, hide the affected items instead of failing.
3. **ProcessReceipt must be idempotent.**
   - One `MarketplaceService.ProcessReceipt` callback per server, owned by a new `CommerceService`.
   - Grant inside the profile's `UpdateAsync` path, and store `PurchaseId` in a ring of recent receipts. This is the same pattern as `lastMatchIds` / Progression.RING_SIZE.
   - Return `PurchaseGranted` **only after** the grant is saved.
   - Return `NotProcessedYet` if the player has left or the profile is not loaded. Roblox then retries.
   - Never grant twice for one `PurchaseId`, which also covers teleports between lobby and match servers.
   - SECURITY.md already requires this.
4. **Game passes.**
   - Check `UserOwnsGamePassAsync` on join, cached.
   - Update immediately on `PromptGamePassPurchaseFinished`.
   - Re-check on teleport to the match server: the match server is a fresh server.
5. **Server authority.**
   - The client only *requests* a purchase prompt and *displays* owned cosmetics.
   - Ownership lives in the profile on the server.
   - The equipped cosmetic ids are replicated per player for rendering.
   - The client never decides ownership.
6. **Data.**
   - Inventory and equipped items are a new profile section. It needs a backwards-compatible migration (Track 9's Progression schema, data rule 6).
   - Keep test and production separate with `DataEnv`.
   - Studio purchases are test purchases.
7. **Platform guidelines.**
   - Clear item descriptions and previews before purchase.
   - No misleading "limited" claims.
   - No prompts during a match: the store lives in the lobby and on the results screen only.
   - Update the maturity/content questionnaire answers about monetization when products are added.
8. **No product creation until the owner approves.** Developer products and game passes are created by KASStudio on the Creator Dashboard. Their ids go into one config file. No asset or product ids from outside sources.

## 6. Implementation effort and phasing

| Step | Content | Effort (dev-days) | Phase |
|---|---|---|---|
| M0 | Nothing sold in the alpha. This proposal plus owner decisions. | – | Alpha |
| M1 | Cosmetic hooks in the renderers:<br>- tower skin id per owner (TowerModels)<br>- floor theme per board (Track 1 board visuals)<br>- send portal (AttackCues/ElementFx)<br>- victory effect (Results)<br>Ships first with *earned* cosmetics only (D44). | 6–9 | Phase 7a |
| M2 | Profile inventory and equipped section, plus migration and specs. | 2 | Phase 7a |
| M3 | Lobby store and locker UI: preview on a demo board, equip, owned/unowned states, prices from GetProductInfo, PolicyService gating. | 4–6 | Phase 7b |
| M4 | CommerceService: ProcessReceipt with idempotency, game pass checks, teleport re-check, logging. Plus test plan (Studio test purchases, duplicate-receipt test, leave-mid-purchase test). | 3–4 | Phase 7b |
| M5 | First catalogue art: 4 elements × 2 skins, 4 floors, 3 send skins, 3 victory effects, 10 titles. All code-built, original, mobile-light (D-MODELS). | 8–12 | Phase 7b |
| M6 | VIP pass, supporter products, private-server settings and their ranked rule. | 2 | Phase 7c |
| M7 | Season pass (needs XP, seasons and challenges first). | 5–8 | Later |

**Order of work:** build the earned cosmetics first (M1, M2, M5 with earned unlocks). Then the store (M3, M4). Selling is then a small step on top of a working cosmetic system, and free players get cosmetics too.

## 7. Decisions needed from the owner

1. Confirm that **lives, revives, gold, income and all gameplay items are never sold**, including solo. Recommended: yes.
2. Approve the catalogue direction: VIP pass plus per-item cosmetics plus supporter products. Pick the price range.
3. Private-server matches are unranked and excluded from leaderboards: yes or no.
4. Solo conveniences (section 4): recommended **No**.
5. Cosmetic currency name and whether it is sold for Robux (Q-CURRENCY).
6. Timing of a Founder pack (C12): at public launch or later.
