# Monetization proposal – Elementals TD (Track 11)

## Kort dansk resumé til ejeren

- **Din beslutning er skrevet ind (D-MONETIZATION):**
  - Der sælges aldrig liv, guld, indkomst eller nogen spillefordel, heller ikke i solo.
  - Robux bruges kun til kosmetik.
- **Dette dokument er kun et forslag.** Intet er bygget eller aktiveret, og der er ikke oprettet produkter.
- **Hvad der kan sælges:** tårn-skins og hele kollektioner på tværs af de fire elementer:
  - Golden Edition
  - Shadow Edition
  - Crystal Edition
  - Ancient Edition

  Derudover skins til sendte monstre, bane-temaer, sejrsanimationer, profiler/titler/mærker, pakker og en Founder Pack i lanceringsperioden.
- **Spillet skal kunne læses, uanset skin:** element, felter, monstertype og HP skal altid kunne aflæses. Hver kategori har en konkret tjekliste.
- **Flotte ting kan også optjenes gratis** gennem leveling, udfordringer, element-mestring og sæsonens gratis spor. Robux er aldrig nødvendigt for et flot spil.
- **Budgetterne holdes:** skins bruger det samme antal dele som standardmodellerne, dvs. højst 16 / 6 pr. tårn og 5 / 3 pr. monster.
- **VIP, abonnementer og betalte private servere** er kun undersøgt. Muligheder og risici er beskrevet, men vi anbefaler intet til implementering.
- **Priser og indtjening:** prisforslag 25–449 Robux. Indtjeningen bygger på Premium Payouts, en kosmetik-butik, en ny kollektion pr. sæson og en engangs Founder Pack.

---

## 0. Status and binding rules

**Status: proposal only.**
- No developer products, game passes, subscriptions or prices have been created or activated.
- Nothing in this document is implemented.
- Each item needs the owner's approval before work starts.

**Binding:**
- **D-MONETIZATION (owner, 10 Dec).** No pay-to-win ever, solo included. No lives, gold, income or any gameplay advantage. Robux is for cosmetics only. Cosmetics never affect balance or readability for opponents. Good-looking cosmetics must also be earnable. VIP, subscriptions and paid private servers are to be investigated only.
- **GDD §10, D44–D46.** Cosmetics are earned or bought; never sold: lives, gold, income, stronger towers or monsters, or any competitive advantage.
- **GDD §11, D54, VISUAL_IDENTITY.** Elements are readable by colour **and** shape **and** symbol. Each level has the same model with a brighter tint and level pips. No effects may hide cells.
- **D-MODELS.** Everything is built in code from Parts. It is original, with no Toolbox or third-party assets.
- **Part budgets:**
  - Towers: **16 high / 6 low** per tower (`TowerModels.BUDGET`).
  - Monsters: **5 / 3** per regular monster (bosses 8 / 4, `Looks.RIGS`).

## 1. Why we never sell extra lives ("10 lives for 40 Robux")

This is now settled by the owner (D-MONETIZATION). The reasoning is kept for the record.

| Source | Conflict |
|---|---|
| GDD §10 | "Never sold: **lives**, gold, income …". Lives are named first. |
| D46 / D-MONETIZATION | Robux is for cosmetics only. |
| D11 | Everyone has 50 lives. 10 more is a bought 20 % buffer. |
| D67 | Lost lives are never regained. A paid refill is exactly that. |
| D28, core pitch | Last player standing wins, so lives decide placement. |
| D42, D47, D50 | Rank and leaderboards would partly measure Robux. |
| O-3 | No comeback bonus. Paid lives would be a paid comeback bonus. |

**It is also bad business:**
- Free players, who are the majority, feel cheated.
- A rank you can buy has no prestige value.
- "Pay to win" reviews hurt Roblox discovery and Premium Payouts.
- Selling a way out at the moment of losing puts pressure on children.

**The fair version of the same impulse:** sell the *look* of the dramatic moment. Examples are a life-loss effect skin (§4.5) and the winner's victory animation shown to everyone on the results screen.

## 2. Three design rules for every cosmetic

1. **Cosmetic only.** No cosmetic changes a number, a hitbox, timing, range display or anything the server simulates. The server never reads cosmetic data, except to replicate *which* cosmetic is equipped.
2. **Readable for everyone.** A skin may change *style*: material, trim colour, part shapes inside the silhouette class, small effects. It may never change *meaning*: element, level, cell, route, monster type, HP, status. Each category below has a checklist. An item ships only if every box is ticked, checked on Quality high **and** low, on PC and phone.
3. **Robux is never needed to look good.**
   - Every category has at least two attractive items that are earned through normal play.
   - At least **half the catalogue by item count is earnable** (§5).
   - Robux-only items are a minority of "exclusive" looks, not the only good ones.

**Global readability rules (apply to every category):**

- **G1.** The element hue family of towers and monsters is never replaced:
  - Fire orange/red
  - Water blue
  - Earth green/brown
  - Air white/pale

  Skins add *trim* or *secondary* colour only.
- **G2.** The silhouette class per element stays:
  - Fire spire
  - Water dome
  - Earth block
  - Air ring

  The element symbol stays (VISUAL_IDENTITY).
- **G3.** Level reading stays:
  - level pips;
  - per-level brightening;
  - the milestone plinth colours (L5 silver, L10 gold plinth and gold badge).

  So **no skin may use silver or gold on the plinth or badge**, otherwise a level-1 Golden tower would read as level 10.
- **G4.** Nothing new is drawn over the 20×20 cells, the route preview, the green/red placement outline, monster HP bars, the boss bar or the HUD.
- **G5.** Effects are short, run on the client, are pooled, have Quality-low fallbacks, and stay within PERFORMANCE.md (no per-frame allocation).
- **G6.** Glyph rules apply to any text (ASCII, Latin-1 and emoji at or above U+1F300). Icons are built from Frames.

## 3. Part budget model for skins

A skin is a **look table**, not a new model.
- It maps each existing piece of the default model to `{ material, colour role, shape (Block / Wedge / Cylinder / Ball / CornerWedge), size factor within ±15 % }`.
- It can also give an optional effect profile.

| Category | High quality | Low quality | Extra instances |
|---|---|---|---|
| Tower skin | **Same part count as the default for that level: max 16** (L1 5 … L10 16; Air 9–16) | **Same as default: max 6** | High only: at most 1 ParticleEmitter or Trail per tower, attached to an existing part. Rate ≤ 6/s, focused board only, off on low. 0 new Parts. |
| Sent-monster skin | **Same rig: max 5** (bosses never skinned) | **Max 3** | High only: at most 1 Trail per monster, sent monsters only, capped at 40 active trails per board. 0 new Parts. |
| Board theme | Floor recolour plus ≤ 24 static decoration Parts per board, outside the grid | ≤ 8 decoration Parts | Anchored, CanQuery/CanCollide/CastShadow false, built once per board. |
| Victory animation | Pooled ≤ 30 Parts, ≤ 4 s | ≤ 10 Parts, ≤ 2.5 s | Only after the match has ended (nothing left to read). |
| Life-loss effect | Pooled ≤ 6 Parts, ≤ 0.4 s, own board only | ≤ 2 Parts | Must not cover the exit tile for more than 0.2 s. |
| Profile / title / marker | UI Frames only, plus 1 small plinth emblem (counts inside the board-theme budget) | Same | – |

Because skins reuse the default piece list, the existing budget check at load (`TowerModels.BUDGET`, `warn()` if exceeded) also guards every skin. **Proposal:** extend that check so it runs over every look table in the catalogue at load.

## 4. Categories

### 4.1 Tower skins (including exclusive skins)

**What a tower skin may change:**
- the material of each piece (SmoothPlastic, Marble, Slate, Glass, Neon accents, Foil, Granite, Wood …);
- the secondary/trim colour;
- piece shapes inside the silhouette class (e.g. Fire spire pieces become Wedges, or Cylinders become Balls);
- proportions within ±15 %;
- the idle animation style. It uses the existing idle mover with the same part counts: flicker becomes a pulse, the ring spin speed changes, and so on.

**Exclusive skins:**
- Robux-only, or earned-only prestige items such as the Legendary AI mastery skin.
- Never sold again after their window *only if* the shop says so honestly up front. The Founder Pack is the only such item proposed (§4.8).

**Readability checklist – towers:**
- [ ] Element hue family is unchanged on the main body (G1). A side-by-side test with the default at 25 m camera distance shows the same element instantly.
- [ ] The silhouette class and element symbol are unchanged at every level. The L5 crown pieces and the L10 apex still appear at those levels (G2).
- [ ] Level pips, per-level brightening and the milestone plinth (L5 silver, L10 gold, gold badge) are unchanged. There is no gold or silver on the plinth or badge (G3).
- [ ] The head/nozzle still exists and turns. Attack cues start at the same tip (AttackCues).
- [ ] The footprint stays inside one cell. Height stays within ±15 % of the default, so it does not hide the cell behind it from the default camera pitch.
- [ ] The range ring and selection highlight are drawn exactly as for the default.
- [ ] Part counts equal the default per level (high ≤ 16, low ≤ 6). At most 1 emitter, and it is off on low.
- [ ] The low-quality variant is checked separately: on low, element colour plus shape alone must read correctly.
- [ ] Checked against the night-sky and lava-rock floors (worst contrast) and against the default meadow.

**Effort:**
- Skin system: look tables plus equip replication, 3–4 dev-days once.
- Then about 0.5–1 day per element skin (4 elements × 10 levels × high/low).
- One complete 4-element Edition is about 3–4 days, including the checklist pass.

### 4.2 Element collections ("Editions")

Each Edition is a coherent theme across all four elements. Each element keeps its hue (G1). The Edition shows through materials, trim, shapes and effects. One Edition is a full set:
- tower skin ×4
- matching board theme
- sent-monster skin
- victory animation
- title
- profile frame

| Edition | Mood | Fire | Water | Earth | Air | Board theme | Send skin | Victory | Access |
|---|---|---|---|---|---|---|---|---|---|
| **Golden Edition** | Royal, polished, celebratory | Orange core in Neon; spire plates in **Foil gold trim**; flame tongues become faceted Wedges; ember sparkle emitter | Deep-blue Glass dome with gold rim bands; ice spires capped with small gold Balls; drop bobs with a soft shimmer | Green-brown block in Marble with gold edge strips; crystals become cut gems (CornerWedges) | White ring in pearl SmoothPlastic with thin gold inlay; sparks become tiny gold stars (Balls) | "Royal Hall": cream marble floor, gold-trimmed frame, 4 banner posts outside the grid | Gold-rimmed arrival portal at the entrance; a short gold trail on sent monsters | Gold coin rain plus a rising crown made of Parts on the winner's board | **Robux** (one element piece earnable, see §5) |
| **Shadow Edition** | Mysterious, sleek, night | Orange **Neon** core inside a black Slate shell; flame tips stay bright orange | Dark-navy body with a bright blue Neon waterline and halo; the dome stays clearly blue | Dark basalt block with a glowing green-Neon crystal seam | White ring kept bright; inner spokes in graphite; violet-white wisps (trail) | "Eclipse Plaza": dark slate floor with brightened grid lines (contrast-checked), violet lanterns outside the grid | A purple smoke-ring portal; a faint violet trail | A shadow wave sweeps out, then all the player's towers flash in their element colours | **Robux** |
| **Crystal Edition** | Bright, icy, clear | Orange Glass spire with an amber Neon core; flame tongues become crystal shards | Clear-blue Glass dome; ice spires become prisms | Green Glass crystals growing from a pale granite block | White Glass ring with rotating prism sparks | "Crystal Cavern": pale lilac stone floor, quartz clusters at the board corners | A prism burst at the entrance; a sparkle trail | Crystal shards rise in a spiral and shatter into confetti light | **Earned** (season free track) or **Robux** shortcut |
| **Ancient Edition** | Old ruins, mythic, earthy | Terracotta spire with carved Wedge steps; orange Neon rune core | Blue-glazed stone urn dome; water drop in Neon | Mossy granite obelisk block with a green Neon rune | Weathered white stone ring with a rune band; slow spin | "Lost Ruins": sandstone floor, broken columns and ivy outside the grid | A stone archway rune flash at the entrance | Rune circles light up beneath the player's towers, then a stone gate rises | **Earned** (element mastery, §5) |

**Edition-specific readability notes:**
- **Golden:** gold appears only on trim, never on the plinth or level badge (G3). The Foil material must not make Air read as "gold" rather than white: the ring body stays pearl white.
- **Shadow:** the highest risk of low contrast. Every Shadow tower keeps a **Neon element-coloured core or head** large enough to read at 25 m. The Shadow board theme must pass the grid-line and route-preview contrast check (§4.4). Shadow monsters are not allowed: sent-monster skins only add trim or trails, never darken bodies.
- **Crystal:** Glass transparency is ≤ 0.3 on main bodies, so towers never look "ghosted". On low quality there is no transparency at all (existing low rule).
- **Ancient:** earth tones must not make Fire or Air drift into "Earth". Fire keeps an orange Neon core and Air stays mostly white.

**Future Editions:** one per season (D48). Examples: Frost, Festival, Ocean, Clockwork. Each follows the same template and checklists.

### 4.3 Sent-monster skins

Sent monsters are what opponents see most clearly. A send skin identifies *you* as the sender. It never changes *what* the monster is.

**What it may change:**
- **(a)** The arrival effect at the target's entrance tile: a portal or flash, 0.6 s, pooled, at most one per arrival batch rather than per monster.
- **(b)** The colour and material of **one accent piece** per rig: the crest, eyes or horn piece that the rig already has. Body pieces keep their element colour.
- **(c)** On high quality only, an optional thin Trail in the skin colour.

**Readability checklist – sent monsters:**
- [ ] The silhouette (rig) is unchanged. The monster type is identifiable exactly as with the default, including in the monster card (MonsterCard) and the next-wave icons.
- [ ] Body element colour is unchanged (G1). Only one existing accent piece is recoloured.
- [ ] HP bar, boss bar and status visuals (slowed, burning, shielded, juggled) are drawn exactly as before and stay on top of the trail.
- [ ] **Bosses are never skinned.** Wave monsters are never skinned either: they are identical for all players (D35).
- [ ] The trail is ≤ 1.5 studs long, Transparency ≥ 0.5, has no light emission that tints neighbouring monsters, and is off on low.
- [ ] The arrival portal stays on the entrance tile and is gone within 0.6 s. It never covers cells along the path.
- [ ] Part count is unchanged (≤ 5 high, ≤ 3 low). The trail pool is ≤ 40 per board.
- [ ] Discreet warning rule (D40): the defender still sees only "Incoming attack!" before arrival. The skin is visible only on arrival.

**Effort:**
- Accent-piece override and arrival portal pool: 2–3 days once.
- Then about 0.5 day per send skin.

### 4.4 Board and play-area themes

A theme changes the player's own board area. Opponents see it when they inspect that board. It affects:
- the floor colour and material *under* the grid;
- the board frame and plinth around the 20×20;
- decorations outside the grid;
- optionally, a matching lobby pad colour for the player's box seat.

This builds on Track 1's board visuals (01_visual_world.md P1-2 already suggests element-themed board plinths as a cosmetic).

**Theme list:**
- Edition themes: Royal Hall, Eclipse Plaza, Crystal Cavern, Lost Ruins.
- Earnable themes: Meadow (default), Autumn Grove, Snowfield, Desert Dunes, Volcanic Rock, Night Sky, Beach.

**Readability checklist – boards:**
- [ ] The 42 grid lines keep a measured luminance contrast of at least 3:1 against the floor. Where needed the theme supplies its own grid-line colour, for example light lines on dark floors.
- [ ] The route preview line and the green/red placement outlines keep at least 3:1 contrast. They are tested on the theme, not only on the default.
- [ ] The Neon entrance and exit tiles and their colours are unchanged.
- [ ] Nothing is placed on or above the 20×20 cells. Decorations outside the grid stay below a height that hides no cell or tower from the default camera pitch and zoom.
- [ ] Nothing inside the grid moves. Decoration idle motion, if any, stays outside and on high quality only.
- [ ] Monster HP bars and every element colour stay readable on the floor. Test with all 4 elements and the bosses.
- [ ] Budget: ≤ 24 static decoration Parts per board high, ≤ 8 low; anchored; CanQuery, CanCollide and CastShadow all false; built once per board.
- [ ] Input is unaffected (CameraController uses plane maths; the parts are CanQuery false).

**Effort:**
- Theme hook (floor material and colour, grid-line colour, decoration slot): 2 days once, coordinated with Track 1 and Track 10.
- Then about 0.5–1 day per theme.

### 4.5 Victory animations (and life-loss effects)

**Victory animation:**
- Plays on the winner's board when the match ends.
- Also plays as a small replay on everyone's results screen.
- Because the match is over, nothing remains to be read. Budget and length still apply (§3).

**Life-loss effect:** replaces the default "life lost" flash on the player's own board only.

**Readability checklist – victory and life-loss:**
- [ ] Victory starts only after `matchEnded`. It never plays while any player on the server is still alive in that match.
- [ ] It does not block the results screen buttons (Rematch, New match, Lobby). It is skippable with one tap.
- [ ] Victory: ≤ 4 s and ≤ 30 pooled Parts high; ≤ 2.5 s and ≤ 10 Parts low.
- [ ] The life-loss effect is ≤ 0.4 s, own board only, ≤ 6 Parts. It does not cover the exit tile for more than 0.2 s and never changes the lives number display.
- [ ] Audio, if any, uses the existing Audio groups and volumes. Sounds are original.

**Effort:** victory hook in Results and on the board: 1–2 days once, then about 0.5–1 day per animation.

### 4.6 Player profiles, titles and cosmetic markers

**Profile card** (shown in the lobby, the Players panel and the results screen):
- name colour from a fixed palette;
- frame (Frame-built border style);
- banner colour;
- emblem (Frame-built icon, element or Edition themed);
- title;
- "showcase" stats the player chooses from their own stats: favourite element, survival best wave, wins.

**In-match marker:** a small emblem on the corner of the player's board plinth (inside the board-theme budget).

**Titles:**
- Mostly **earned**: levels, achievements, mastery ("Tidecaller", "Stormlord"), season rank, "Alpha Tester".
- Some **bought**: Edition titles, supporter titles, the Founder title.
- Rank and achievement titles can **never** be bought.

**Readability and safety checklist – profiles:**
- [ ] Name text keeps at least 4.5:1 contrast on its background in every palette colour.
- [ ] No cosmetic can imitate system tags: Host, RANKED/UNRANKED, Bot, YOU, staff or moderator. Those keep reserved styles that cosmetics cannot use.
- [ ] Titles come from a fixed list with no free text, so no moderation or filtering issue arises.
- [ ] A bought title is visibly different in style from rank titles, so rank keeps its prestige.
- [ ] The plinth emblem is ≤ 1 Part, is outside the grid, and never uses gold or silver (G3).
- [ ] Glyph rule: ASCII, Latin-1 and emoji at or above U+1F300 only. Icons are built from Frames.
- [ ] Gold remains hidden (D39). Showcase stats never include gold or live match economy.

**Effort:**
- Profile card and titles: 3–4 days once, with Track 4 for UI and Track 9 for the data.
- Then trivial per title or frame.

### 4.7 Cosmetic bundles

| Bundle | Contents | Price idea | Saving shown |
|---|---|---|---|
| Edition bundle (Golden / Shadow) | 4 tower skins, board theme, send skin, victory animation, title, frame | 499–599 R$ | about 35 % vs single items |
| Element bundle | 3 skins for one element (from different Editions) and an element emblem | 149–199 R$ | about 30 % |
| Starter look | 1 tower skin of choice, 1 board theme, 1 title | 99 R$ (once per account) | about 40 % |
| Crystal shortcut | Crystal Edition pieces not yet earned this season, priced by what is missing | 99–349 R$ | – |

**Bundle rules:**
- Show exactly what is included before purchase.
- Never put items the player already owns at full value: reduce the price, or exclude owned items.
- No random contents.

### 4.8 Founder Pack (launch period)

**Who and when:** players who join in the launch period, for example the first 60–90 days after the public release (owner decides the window).

**Contents (all cosmetic):**
- "Founder" title in its own style;
- Roblox badge "Founder";
- "Founder's Dawn" board theme: warm sunrise colours, a stone frame with an engraved launch year;
- Founder arrival portal (dawn-orange ring);
- profile frame;
- a one-time cosmetic-currency gift.

**Price:** 199–249 R$, one per account.

**Honesty rules:**
- The window is shown with real dates.
- The shop states "not sold again after <date>" only if the owner commits to it.
- No countdown pressure inside matches.

**Free counterpart:** every player active in the launch window gets the free title "Pioneer" (earned, not bought). Early free players also get something to show.

**Alpha and test players:** the earned title "Alpha Tester" for anyone who played the private alpha. Never sold.

## 5. Earn track: looking good without Robux

**Earned currency:** placeholder name "Elements" (Q-CURRENCY). It is never tradable and buys only cosmetics.

**Sources** (all follow the anti-farming rules in MULTIPLAYER.md §5):

| Source | What | Rough amount (placeholder) |
|---|---|---|
| Match played | ≥ 5 waves survived. AI matches have daily diminishing returns. | 10–30 per match |
| Win | Ranked win; or a win vs AI at Normal or above with ≥ 10 waves | +20–50 |
| Player level-up (D41) | Every level | 50–150 |
| Daily / weekly challenges (D49) | 3 daily, 1 weekly | 40 / 250 |
| Achievements | One-time each | 50–500 |
| Season free track (D48) | Milestones by season XP | Items directly |

**Items earned directly, not bought with currency:**

| Category | Earnable items |
|---|---|
| Tower skins | **Ancient Edition** per element through **element mastery**: e.g. mastery level 10 in Water unlocks Ancient Water. Also one **Golden** piece: "Gilded" for the player's most-played element at player level 50. Also the Legendary-AI prestige skin (exclusive, earned only). |
| Editions | **Crystal Edition** on the season free track. Ancient Edition complete when all four masteries reach 10. |
| Board themes | Autumn, Snowfield, Desert, Night Sky, Volcanic: player levels 5, 10, 20, 30, 40. Lost Ruins with the Ancient set. |
| Send skins | 2 at levels 15 and 35. 1 from weekly challenges per season. |
| Victory animations | Classic Fireworks (first win vs AI). Element Storm (25 wins). Ancient Gate with the Ancient set. |
| Titles / frames | Level, achievement, mastery, season rank, Pioneer, Alpha Tester. |

**Earn-rate target:** a regular free player (about 30 min a day) unlocks a visibly new look about **once a week** and a full Edition in about one season.

**Catalogue rule:** at least **50 % of all items by count**, and at least **two eye-catching items in every category**, are earnable. Robux buys *specific* exclusive looks and time, never "the only nice-looking option".

## 6. Prices (suggested)

| Item | Robux |
|---|---|
| Title / name colour | 25–49 |
| Life-loss effect | 49 |
| Single tower skin (one element) | 49–79 |
| Send skin | 79–149 |
| Board theme | 79–129 |
| Victory animation | 99–199 |
| Profile frame or banner | 49–79 |
| Element bundle | 149–199 |
| Starter look (once) | 99 |
| Edition bundle (Golden, Shadow) | 499–599 |
| Crystal shortcut | 99–349 |
| Founder Pack | 199–249 |
| Supporter titles ("Support the developer") | 25 / 100 / 500 |
| Cosmetic season pass (premium track, later) | 299–449 |

**Pricing mechanics:**
- Roblox keeps about 30 % of game pass and developer product sales.
- Prices are always read with `GetProductInfo` and never hardcoded in UI text.
- Single items are developer products granted into our own inventory (ProcessReceipt). Game passes only for a few permanent bundles if wanted, because passes are visible on the store page.

**Optional, owner decision:** sell "Elements" currency packs for Robux, so players can buy earnable items early. Risk: it blurs "earned" prestige. Recommendation: keep earn-only items earn-only. Currency packs, if any, buy shop items only.

## 7. Long-term revenue model and phasing

**Revenue streams, in expected order of size over time:**
1. **Premium Payouts.** Roblox pays creators for time Premium members spend in the experience. This needs no product at all: retention directly equals revenue, which is why fairness and onboarding matter (RETENTION.md).
2. **Cosmetic shop.** Single items and bundles, with new items each content update.
3. **Seasonal Edition.** One new Edition every 3 months, together with seasons (D48). It has an earnable part (free track) and a Robux part (exclusive pieces and bundle). This is the recurring "something new to show off" moment.
4. **Founder Pack.** One-time, launch window only.
5. **Supporter products.** Small, steady, community-driven.
6. **Later and optional:** a cosmetic season pass once XP, challenges and seasons are live.

**Phasing:**

| Phase | Content | Effort (dev-days) |
|---|---|---|
| Alpha (now) | Nothing sold, nothing built. Decisions only. | – |
| 7a (Feb) | Cosmetic engine:<br>- tower look tables<br>- send accent and portal<br>- board-theme hook<br>- victory hook<br>- profile card<br>- inventory and equip data (Track 9 migration)<br>First **earned** items: Ancient via mastery, level-reward floors, titles. | 14–20 |
| 7b (Mar) | Shop and locker UI with previews, PolicyService gating, CommerceService (ProcessReceipt). Golden Edition and the first single items. Crystal Edition on season 1's free track. | 12–18 |
| Public launch | Founder Pack plus the free Pioneer title. Supporter titles. | 2–3 |
| Season 2+ | Shadow Edition. One new Edition per season. Optional season pass. | 4–6 per Edition |

## 8. VIP pass, subscriptions and paid private servers – research only

The owner asked for research, not a recommendation. **Nothing here is proposed for implementation.**

**VIP game pass**
- **What it would be:** a one-time game pass with cosmetic perks, such as a VIP name style, an exclusive floor, a monthly fixed cosmetic gift, or a VIP lobby corner.
- **Upsides:**
  - a familiar Roblox model;
  - shown on the store page;
  - one purchase, so there is no renewal friction.
- **Risks and open points:**
  - "VIP" in other games often means gameplay perks, so players may expect them. Wording must make "cosmetic only" obvious.
  - Perks such as cosmetic-currency multipliers (+25 % Elements) are not a competitive advantage, but they blur the "earned" prestige. That needs an owner call.
  - A VIP lobby area must not split the social lobby or the match pads.

**Experience subscriptions (monthly Robux)**
- **What it would be:** Roblox offers subscriptions for experiences, with monthly perks.
- **Verify before any decision:** current eligibility rules, price tiers, payout terms, regional availability and refund behaviour in the Creator documentation. These have changed since launch.
- **Upsides:** predictable recurring income.
- **Risks:**
  - Players dislike paying monthly for cosmetics.
  - The perks must stay cosmetic and must not lapse into "lose your look" pressure. Owned items should stay owned after cancelling.
  - Many players are children; recurring charges draw the most parent complaints.
  - More support load.

**Private servers (Roblox built-in), free or paid monthly**
- **What it would be:** friend groups get their own lobby server. The owner sets the monthly price on the dashboard, or makes them free.
- **Upsides:**
  - good for friend groups and content creators;
  - near-zero development if the current lobby → reserved-server flow works from a private server.
- **Risks and open points:**
  - Teleport and reserve from a private-server lobby needs a live test (Track 6).
  - Arranged matches could farm rating, so private-server matches would likely need to be **unranked** and excluded from leaderboards (same idea as O-4).
  - Paid private servers can split a small player base early.
  - Moderation is lighter in private servers.

## 9. Roblox rules and technical requirements

1. **No paid random items.**
   - Every purchase gives a known, named item.
   - No loot boxes, gacha or mystery bundles, including earned random drops bought with currency.
   - This avoids odds disclosure and regional bans entirely.
2. **PolicyService.**
   - Call `GetPolicyInfoForPlayerAsync` (pcall, cached) before showing the shop.
   - Respect `ArePaidRandomItemsRestricted`, `IsPaidItemTradingAllowed` (we never allow trading), `AllowedExternalLinkReferences` and any newer flags.
   - Hide restricted items rather than failing.
3. **ProcessReceipt idempotency.**
   - One callback per server, in a new `CommerceService`.
   - Grant inside the profile `UpdateAsync` and store `PurchaseId` in a ring. This is the same pattern as `lastMatchIds`.
   - Return `PurchaseGranted` only after the save.
   - Return `NotProcessedYet` if the profile is not loaded or the player has left.
   - Never grant twice, including across lobby and match teleports.
4. **Game passes.** Check `UserOwnsGamePassAsync` on every server (match servers are fresh) and react to `PromptGamePassPurchaseFinished`.
5. **Server authority.** Ownership lives on the server. The client only requests prompts and renders what is equipped.
6. **Data.**
   - The inventory/equipped section needs a backwards-compatible migration (data rule 6, Track 9 Progression schema).
   - Keep the `DataEnv` test/production split.
   - Purchases in Studio are test purchases.
7. **Guidelines.**
   - Clear descriptions and previews.
   - No fake scarcity.
   - No purchase prompts during a match: the shop is in the lobby and on the results screen only.
   - Update the experience questionnaire answers when products are added.
8. **Product creation.** Only KASStudio creates products on the Creator Dashboard, after approval. Product ids are kept in one config file.

## 10. Effort and budget summary per category

| Category | One-time system effort | Per item | Part budget (high / low) |
|---|---|---|---|
| Tower skins / Editions | 3–4 d | 0.5–1 d per element; 3–4 d per Edition | = default per level, ≤ 16 / ≤ 6; ≤ 1 emitter (high) |
| Sent-monster skins | 2–3 d | 0.5 d | = default rig, ≤ 5 / ≤ 3; trail ≤ 40 per board |
| Board themes | 2 d | 0.5–1 d | ≤ 24 / ≤ 8 static decoration Parts |
| Victory animations | 1–2 d | 0.5–1 d | ≤ 30 / ≤ 10 pooled, ≤ 4 s / 2.5 s |
| Life-loss effects | 0.5 d | 0.3 d | ≤ 6 / ≤ 2 pooled, ≤ 0.4 s |
| Profiles, titles, markers | 3–4 d | ~0.1 d | UI only, plus 1-Part plinth emblem |
| Bundles | 1 d (shop logic) | – | – |
| Founder Pack | 1 d | – | uses the items above |
| Shop, locker, CommerceService, PolicyService | 7–10 d | – | – |
| Earn track (currency, mastery, level rewards) | 4–6 d (with Track 9) | – | – |

## 11. Decisions needed from the owner

1. Approve the Edition line-up (Golden, Shadow: Robux; Crystal: earned on the free track or as a Robux shortcut; Ancient: earned through mastery) and the per-element looks in §4.2.
2. Approve the global readability rules G1–G6, especially **no gold or silver on plinths or badges**.
3. Approve the price ranges (§6) and the earn-track principle "≥ 50 % earnable, ≥ 2 eye-catching earnable items per category".
4. Founder Pack: the window length, and whether it is "never sold again".
5. Cosmetic currency name, and whether it is ever sold for Robux.
6. VIP, subscriptions and private servers: whether to study any of them further after launch (no implementation now).
