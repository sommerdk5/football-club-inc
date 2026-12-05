# App Store metadata – Football Club Inc. 2.0.0 (DRAFT)

**Status:** draft for the owner's 14–15 Dec approval package. Nothing has been entered in App Store Connect (ASC).
**Date:** 2026-12-05 · **Branch:** `claude/launch-prep` (from `origin/claude/next-integration` @ `e3df801`)
**App:** bundle `dk.asstudio.footballclubinc`, Apple App ID 6840331126 (from `artifacts/club-empire/eas.json` `submit.staging-a.ios.ascAppId`).
**Reused sources:** `claude/next-gen-design:CLAUDE_REVIEW/next-gen/plan/06-aso-international.md` (ASO research, §2–§4), `claude/next-gen-design:CLAUDE_REVIEW/next-gen/BESLUTNINGSLOG.md` (nr. 22: name, Simulation primary, no year in name), `claude/testflight-plan:CLAUDE_REVIEW/09-app-store.md`.

All character counts below were measured with Python `len()` (characters) and `len(s.encode('utf-8'))` (bytes). Apple limits: name 30, subtitle 30, promotional text 170, description 4000, keywords 100, What's New 4000.

> Plan 06 was written for a launch that included the cup, rivals, ageing and the Legends Wall. **None of that is in 2.0.0** (Part B → 2.1). The texts below only describe the 2.0.0 scope ("L1 plus", BESLUTNINGSLOG "Lanceringsomfang: L1 plus"), and every feature line has a "verify in build" row in §9.

---

## 1. Name

| Field | Proposed value | Chars | Note |
|---|---|---:|---|
| App Store name | `Football Club Inc: Idle Tycoon` | 30 | Owner-approved (BESLUTNINGSLOG nr. 22). Exactly at the limit. |
| Alternative | `Football Club Inc.` | 18 | If the owner wants the period from "Football Club Inc.": `Football Club Inc.: Idle Tycoon` is **31** and does not fit. |
| Home-screen name (not an ASC field) | `FC Inc.` | 7 | `CFBundleDisplayName`, set by the build (A-NAV-20, flag `brand.shortName` in `app.config.js` on the WP06 branches). Not entered in ASC. |

Open question: the name currently stored in ASC for app 6840331126 is not visible from the repo (MASTER A-NAV-20 says "det fulde App Store-navn bevares"). If it differs from the approved name, changing it is an ASC step in the runbook.

## 2. Subtitle (≤ 30)

| Option | Chars | Comment |
|---|---:|---|
| **`Youth Academy & Stadium Sim`** (recommended) | 27 | Adds search words not in the name (youth, academy, stadium, sim). Matches 2.0.0 content (departments Children→Youth→Talent→Academy→Senior, `game/config.ts:1`). |
| `Build a club from the kids up` | 29 | More emotional, fewer search terms. |

Plan 06's subtitles mention "Cup Glory" – not usable (no cup in 2.0.0, A-INV-06).

## 3. Promotional text (≤ 170, can be changed without a new version)

```
Raise players from kids to seniors, grow your stadium and climb 20 divisions. Optional purchases give a head start – never the trophy.
```
134 characters. "20 divisions" = `game/config.ts` `divisions: 20`.

## 4. Description (≤ 4000)

```
Start with one pitch and a handful of kids. Build a club with a stadium, a trophy room and a history that is yours alone – at your own pace.

Football Club Inc. is an idle football tycoon where every part of the club connects: your youth teams feed the senior side, the senior side fills the stadium, and the stadium pays for the next generation.

RAISE YOUR OWN PLAYERS
• Recruit kids and develop them through Children, Youth, Talent and Academy teams into your Senior side
• Train, promote and sell players straight from the squad list
• Select several players at once – and undo a sale within seconds if you change your mind
• Every youth team plays in its own youth league

BUILD THE CLUB
• Grow your ground from a grass pitch to an arena through five visible stadium stages
• Run the business side: tickets, matchday stalls, sponsors and facilities
• See what a decision does to your cash and wages before you commit

CLIMB 20 DIVISIONS
• Promotion and relegation all the way to Division 1
• One club calendar shows the season, the next matchday and the youth rounds at a glance

KEEP YOUR CLUB'S HISTORY
• The History tab collects your Trophy Room, club records and a season archive
• Milestones mark the big moments along the way

PLAY AT YOUR OWN PACE
• Matches are only played while the app is open – nothing is decided behind your back
• While you are away, your club keeps earning for a limited time, and a short summary shows what changed

FAIR PLAY
• No loot boxes. No subscriptions.
• Optional purchases give a head start, never a shortcut to success. Every facility, league goal and milestone can be reached through free play
• Fictional clubs and players – your club, your name, your colours

Football Club Inc. is free to play with optional in-app purchases and ads. A one-time purchase removes the ads shown between matches. The game is available in English.
```
1,876 characters (1,916 UTF-8 bytes).

**Offline wording – verified in code, not guessed:**
- `game/engine.ts:631-686` `advance(…, offline=true)`: league matches, the league step and the match timer only run when `!offline` ("Matches never run offline", line 641). Offline time pays income, operating costs and automatic recruitment, capped at `MAX_OFFLINE_SECONDS = 7200` (line 627; `config.ts` `offlineHours: 2`), and never pushes cash below zero (line 637–654).
- The in-app return card says "Offline progress · 2-hour limit" and "No matches or seasons run offline" (`app/(tabs)/index.tsx:76-90`).
- The description deliberately says "for a limited time" instead of "2 hours" (plan 06 §4: the cap may be recalibrated in 2.1 without a store-text change). The owner may prefer the exact figure.

Wording rules applied: no competitor names or league/club trademarks, no prices, no "coming soon", no cup/rivals/ageing (Part B), "football" spelling (en-GB). For an en-US localization replace "football" with "soccer" in the body text only.

## 5. Keywords (≤ 100, comma separated, no spaces)

```
soccer,manager,team,league,division,promotion,incremental,clicker,coach,simulator,builder,owner
```
95 characters / 95 bytes, 12 terms. No word repeats the name or the recommended subtitle (football, club, inc, idle, tycoon, youth, academy, stadium, sim). No trademarks: excluded FIFA, EA, "FC" (see `icon-trademark-check.md` – "FC" is used heavily by EA SPORTS FC), Premier League, "Football Manager", "Top Eleven", "eleven", club and league names. "cup", "rivals", "legends", "transfer" omitted (not in 2.0.0). "manager" is a generic genre word; it is only used as a single keyword, never as the phrase "Football Manager" in visible text (plan 06 §2.1).

## 6. What's New

```
Football Club Inc. 2.0 – a new look for your club:
• New design with five tabs: Club, Squad, League, Business and History
• Club screen with your stadium in five visible stages
• History: Trophy Room, club records and season archive
• One club calendar with correct season and match counters
• Youth league for every youth team
• Select several players at once, with Undo after a sale
• Tap your cash balance to open the Shop; cash packs show roughly how many minutes of income they equal
• Short name "FC Inc." and a new app icon
• Accessibility improvements and safer save handling
```
583 characters.

**Important:** ASC only shows a "What's New in This Version" field when the app already has a version that was released on the App Store. The brief says the app has never been publicly released, but older docs say "App Store har 1.1.0" (`plan/04` §3.1) and 1.1.0 build 6 was uploaded (`06-release-candidate-plan.md` config table). If 2.0.0 is the first version that goes "Ready for Distribution", the field does not appear and this text is unused (owner question Q2). The line "Youth league for every youth team" describes RC 1.2.0 content that was never public; drop it if the owner prefers to list only Part A items.

## 7. Category

| Field | Recommendation | Reason |
|---|---|---|
| Primary | **Games → Simulation** | Owner decision (BESLUTNINGSLOG nr. 22). |
| Game subcategory 2 (optional) | **Strategy** | Club management/economy. Alternative: **Sports** (higher-volume browse category but dominated by licensed titles). |
| Secondary category (optional) | none / Games → Sports | Only if the owner wants Sports browse exposure. |

## 8. Age rating questionnaire (iOS 26 scale 4+/9+/13+/16+/18+)

Apple's current definitions were read from `developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions` (fetched 2026-12-05). The exact question wording in ASC may differ slightly; answer each with the row below.

| Question / item | Answer | Evidence in code (`artifacts/club-empire/…`) |
|---|---|---|
| Parental controls / age assurance (in-app controls) | No | None implemented. |
| Unrestricted web access | **No** | No web view; no `expo-web-browser`/`Linking` use on `next-integration`. The WP06 privacy-policy button opens Safari with one fixed URL (`game/contracts/privacy.ts`), which is not unrestricted browsing. |
| User-generated content | No | Club name/abbreviation/colours are stored locally only and never sent to the server or shown to other players (no PvP, no leaderboards). |
| Messaging and chat | No | None. |
| Social media | No | None. |
| Advertising | **Yes** | Google AdMob interstitials + optional rewarded ad (`components/ads.ts`, `adPolicy.ts`). Apple maps "Advertising" to 4+. |
| Cartoon/fantasy violence, realistic violence, prolonged/graphic violence | None | Matches are simulated results only. |
| Profanity or crude humour | None | Fictional player names list (`game/playerNames.ts`) – owner should skim for crude combinations; none known. |
| Mature/suggestive themes, horror/fear, sexual content, nudity | None | – |
| **Alcohol, tobacco, or drug use or references** | **Infrequent** (honest answer) → **13+** | The stadium stall stock includes an item named **"Beer"** (`game/engine.ts:24`, prices in `game/config.ts:91-93`), shown in the "Stalls and shop" card (`components/StockCard.tsx`). Apple: "Infrequent alcohol, tobacco, or drug use or references" = 13+. See owner question Q4. |
| Simulated gambling | **None** | No betting, casino, slot or wager mechanic. Match results use a seeded RNG but the player stakes nothing. |
| Real-money gambling | No | – |
| Contests | None | No prize contests. |
| **Loot boxes** (paid random items) | **No** | All 6 IAPs have deterministic content: a cash amount locked in a server quote and shown before the Apple sheet opens (`CashShop.tsx` confirm dialog, `api-server/src/routes/shop.ts` `/shop/quotes`), and Remove Ads. No random paid rewards; grep for loot/chest/gacha/spin/mystery found nothing relevant. Apple would map loot boxes to 9+ (16+ in Australia). |
| Medical/wellness info | None | – |
| Made for Kids | **No** | Ads are not child-directed (`tagForChildDirectedTreatment: false`, `ads.ts`). |

**Resulting rating:** 13+ with the "Beer" item as it is; **4+** if the item is renamed (e.g. "Lemonade") before the 2.0.0 build – that is a one-line text change in `game/engine.ts:24`, which this task may not make (code change → owner decision, Q4). With 4+, also check that AdMob's `maxAdContentRating: PG` (`ads.ts:49`) is acceptable for a 4+ app; with 13+ PG ads are clearly within the rating. Brazil shows advertising under its own scale (Apple page: "Advertising" listed under A12 for Brazil).

## 9. Verify-in-build checklist (TF-A / RC) before the texts are entered

| Claim in store text | Requirement / source | Status on `next-integration` @ `e3df801` |
|---|---|---|
| Five tabs incl. History | A-NAV-01, A-NAV-05 | Not yet merged (tab bar is still Club/Squad/League/Business/More on the integration branch; History work on `claude/wp14a-history-basis`) |
| Five stadium stages | A-UX-40/41 (stage 6 unreachable until Part B) | WP15 reviewed (`215ba00`), check merged state |
| Multi-select + Undo after sale | A-UX-20–24 | WP16 (`claude/wp16-lite-squad`), check merged state |
| Shop from cash balance; "≈ N min of income" | A-NAV-10/12, flags `nav.shopFromBalance`, `shop.minutesOfIncome` | On WP06 branches / `claude/wp-shop-income` (`484b47f`) |
| "FC Inc." under icon; new crown icon | A-NAV-20, flag `brand.shortName`; icon A3c2 (3 points) | Not in `app.json` yet (`"name": "Football Club Inc"`, old `icon.png`) |
| Club calendar, fixed counters | A-UX-50, A-FIX-01/10–13 | WP05 approved (`2d688e4`) |
| Undo "within seconds" | A-UX-20: 5 s | – |
| "Milestones" still present | Table 5.1.1 → History/Trophy Room | check after WP06/WP14 merge |
| No matches offline; limited offline income | `engine.ts:627-686`, `index.tsx:76-90` | **Verified** |
| No loot boxes, no subscriptions | IAP catalogue (5 consumables + 1 non-consumable) | **Verified** (`revenueCatProducts.ts`, `lib/api-zod/src/shop.ts`) |
| "Every facility, league goal and milestone reachable through free play" | Same sentence is in the app (`CashShop.tsx` "Club investments" card) | **Verified as app text**; balance claim from owner's simulations, not re-run here |

## 10. URLs and legal lines (placeholders – owner fills in)

| Field | Draft value | Note |
|---|---|---|
| Support URL (required) | `https://as-studio.dk/footballclubinc/support` **(placeholder – page must exist)** | Must be reachable and contain a contact method. |
| Marketing URL (optional) | `https://as-studio.dk/footballclubinc/` **(placeholder)** | Optional. |
| Privacy Policy URL (required) | `https://as-studio.dk/footballclubinc/privacy.html` | Same URL as `game/contracts/privacy.ts`. Must be **published (not "Draft")** before submission – see `privacy.md`. |
| Copyright | `© 2026 <legal owner name>` **(placeholder)** | Use the legal name of the developer/seller account. |
| Developer website (AdMob app-ads.txt) | `https://as-studio.dk` | Must match the AdMob app-ads.txt host (`docs/app-ads.txt`, 09-app-store #16). |
| Price | Free with in-app purchases | IAP prices are set per product (DKK owner-fixed: Small 9, Club 19, Major 39, Elite 79, Empire 179, Remove Ads 39). |

## 11. In-app purchase display metadata (for ASC product pages)

Product IDs are fixed (`components/revenueCatProducts.ts`). Display names below match the in-game names (`lib/api-zod/src/shop.ts`); descriptions ≤ 45 characters and display names ≤ 30 (Apple IAP localization limits – verify in ASC).

| Product ID | Type | DKK | Display name | Description (chars) |
|---|---|---:|---|---|
| `club_empire_cash_small_v1` | Consumable | 9 | Small Investment | `Club cash worth about 12 minutes of income.` (43) |
| `club_empire_cash_club_v1` | Consumable | 19 | Club Investment | `Club cash worth about 30 minutes of income.` (43) |
| `club_empire_cash_major_v1` | Consumable | 39 | Major Investment | `Club cash worth about 70 minutes of income.` (43) |
| `club_empire_cash_elite_v1` | Consumable | 79 | Elite Investment | `Club cash worth about 150 minutes of income.` (44) |
| `club_empire_cash_empire_v1` | Consumable | 179 | Empire Investment | `Club cash worth about 340 minutes of income.` (44) |
| `dk.asstudio.footballclubinc.remove_ads` | Non-consumable | 39 | Remove Ads | `Removes the ads shown between matches.` (38) |

Minutes = `rewardMinutes` in `lib/api-zod/src/shop.ts:1-30` (12/30/70/150/340). If the existing ASC product texts already say something else, keep whichever the owner approved earlier; these are suggestions only. Each IAP also needs a review screenshot (the Shop screen from the TF-A build is fine).
