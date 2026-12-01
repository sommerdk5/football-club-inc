# Football Club Inc 1.1 — administration and Club Grounds

## Delivery boundaries

Source changes only. No native build, IPA, export, upload, republish, App Store
submission, live payment or live ad activation was started. The existing Expo
Launch support issue was not investigated or patched.

The final premium visual iteration only changed presentation and added visual
checks. It did not change the office economics implemented in the earlier
administration stage, purchase identifiers, server logic or save behavior.

## 1. Preserved source reference

- Local annotated tag: `fci-1.0.1-reference-20261130`.
- Source commit: `c862ed6c9b8b91d56eb8fed9e229ad26bdbf727d`.
- This is the pre-1.1 source reference, **not proof that these exact sources made
  the installed TestFlight IPA**.
- `game/office-baseline.json` contains four synthetic clubs and golden economic
  component values captured before engine changes. No real user save was read,
  modified or included.

## 2. Permanent office prices

Default prices are **game dollars, one time**, not real-money products. Existing
custom recruitment prices in old saves remain honored. All original approved
percentages were retained.

| Office | Opens with | Price | Effect |
|---|---|---:|---|
| Recruitment Office | Children | $60 | Automatic Children recruiting; manual signing remains |
| HR Office | Youth | $35 | Coach hiring −10%; coach wages −5% |
| Finance Office | Youth | $1 | Building upkeep −5% |
| Scouting Office | Talent | $90 | Automatic recruitment frequency +20% |
| Maintenance Office | Talent | $45 | Player maintenance −10% |
| Marketing Office | Academy | $120 | Positive fan gain +10% |
| Sponsorship Office | Academy | $150 | Passive and qualifying season sponsorship +10% |
| Ticket Office | Senior | $180 | Regular **and VIP** ticket revenue +5% |
| Commercial Office | Senior | $220 | Merchandise sale prices +10%; no food/drink bonus |
| Logistics Office | Senior | $140 | All stock purchases −10%, including refill |
| Club Headquarters | Senior and all ten offices | $750 | A further −5% on running expenses |

All ten offices cost $1,041; with HQ, $1,791. Every purchase checks department,
ownership, prerequisites and available cash. Repeated taps and reloads cannot
charge for an already-owned office. The Office detail shows the price and
current engine-computed before/after effect before the player can buy.

### Economic basis and useful payback

Representative untouched synthetic clubs, with passive per-minute economics:

| Case | Season/division | Income | Wages | Maintenance | Upkeep | Net before | Net with all offices/HQ |
|---|---|---:|---:|---:|---:|---:|---:|
| New | 1 / 20 | $5.00 | $0.25 | $0.20 | $0.10 | $4.45 | $4.42* |
| Middle | 11 / 13 | $150.76 | $34.52 | $4.40 | $0.20 | $111.64 | $116.39 |
| Late | 26 / 2 | $3,159.65 | $78.23 | $6.80 | $0.20 | $3,074.42 | $3,229.15 |
| Too many coaches | 11 / 13 | $150.76 | $159.52 | $4.40 | $0.20 | −$13.36 | $3.58 |

*The new-club all-owned column is deliberately counterfactual: department gates
prevent buying all offices at the start. Extra running Recruitment upkeep
outweighs the tiny initial savings. Offices do not promise unconditional profit.
This comparison excludes additional recruiting fees and future fee income.

At middle-game scale:

- HR saves $0.275/min in coach wages: about 127 minutes to recover $35 before
  including cheaper hires. The next $19,581 coach costs $17,622.90 with HR.
- Finance saves only $0.01/min: $1 pays back in 100 minutes, or 200 minutes with
  no Recruitment upkeep. Its low price is intentional; a large arbitrary price
  would be unjustified against the game's very small building-upkeep category.
- Maintenance saves $0.44/min: approximately 102 minutes to recover $45.
- Sponsorship adds $2.1083/min, about 71 minutes to recover $150 before season
  sponsorship. A qualifying top-three season sponsor rises $316.24 → $347.86.
- Ticket adds $374.22 at the example 1,420-spectator match: it recovers its $180
  price at the next match **if that attendance and VIP demand occur**.
- Commercial adds $173.93 per example match **if demand is fully stocked**,
  recovering $220 in two such matches.
- Logistics saves $304.12 on purchasing one example match's demanded goods,
  recovering $140 in one such restock. No cash is awarded simply for ownership.
- Legal HQ ownership, after the individual office discounts, saves about
  $1.9198/min and $37.42 per example match in cleaning. Passive-only payback is
  about 391 minutes; with those match costs every five active minutes it is
  about 80 minutes. It remains a gated prestige investment.
- Recruitment/Scouting/Marketing have conditional growth value, not a fixed
  dollar payback. At a full squad recruitment adds no players. Scouting changes
  45s → 37.5s, or a legacy 15s → 12.5s. New recruits still cost $2 each.
  Marketing never raises existing fans, fan losses or the division fan ceiling.

Prices are not balanced on those attractive middle-game match profits alone:
small clubs have low attendance, no qualifying sponsor income before playing
seasons, and often no stock/outlets. Payback is substantially slower there.
Players can defer offices and keep progressing for free.

A paired synthetic engaged-manager simulation without IAP/ads reached Division 1
in season **30** with the unchanged policy, versus season **26** when buying
affordable offices only with a three-times-price cash reserve. That second policy
made three office purchases beyond automatic recruitment. This is one strategy
and seed, not a promise about every player's progression. The existing six-seed
and 100-season regressions also passed.

### Exact bonus boundaries

- HR discounts only coach wages/hiring, not senior salaries or stewards.
- Finance discounts the existing building-upkeep component.
- Maintenance discounts player maintenance.
- Sponsorship covers per-minute marketing sponsorship and top-three season
  sponsorship, not prize money, TV, fees or SoMe. No extra percentage is applied
  to IAP or ads. The pre-existing capped free sponsor formula remains net-based,
  so improved club economics can still indirectly affect that formula.
- Tickets include normal attendance and VIP ticket sales.
- Commercial increases merchandise sale prices, not inventory quantities,
  attendance, or food/drink prices.
- Logistics changes actual stock unit costs. Existing stock is not refunded and
  stock is not charged a second time when sold.
- HQ applies once **after** component discounts, to coach/steward/senior wages,
  player maintenance, building upkeep and match cleaning. It excludes investment
  prices, training, recruitment fees, inventory, campaigns and transaction credits.
- Scouting means **frequency +20%**, not interval −20%. It does not replace SoMe.
- Marketing applies only to the final positive fan change before integer rounding
  and the existing ceiling, after service penalties.
- Offices have no new recurring administration fee. Recruitment retains its
  old optional running upkeep and recruiting fees.

### Save migration

The save key and version remain unchanged. Defaults merge missing new settings,
including partial office-price/effect maps, without replacing existing settings.
Malformed office data is rejected with the existing “stored save has not been
overwritten” behavior, not silently reset.

Existing Recruitment levels imply permanent ownership without repurchase.
The actual old numerical level remains, retaining the old interval
`max(1, recruitSeconds / oldLevel)`. Scouting improves that frequency further,
even when the old interval was already one second. Pause/resume retains all
paid speed and ownership, clears recruiting progress and stops optional
Recruitment upkeep while paused. Old “downsize recruitment” safely routes to
pause instead of destroying purchased levels. No compensation is needed because
no purchased advantage is removed; migration never grants repeatable cash.

Existing player identities, levels, rosters, cash, stock, league history,
purchase receipts, ad-reward timestamps and rate history were checked against
the synthetic golden saves.

## 3. Visual expansion and premium iteration

- Eleven independently rendered original office modules, physically tied to
  ownership, with distinguishable facade details/silhouettes, windows, small
  fascia signs, paths, planting and shadows. Recruitment reuses its real plot.
- A separate northern office quarter leaves growing field rows, the academy,
  stadium and other facilities unobstructed.
- Compact modern starter clubhouse and larger glass-fronted later stages,
  using the actual club short name, crest shape and colors on the sign.
- More detailed changing rooms, academy rooftop equipment, a recognizable SoMe
  media studio, service buildings, pitch benches/equipment, stand stairways,
  real-level stands and purchased floodlights.
- After receiving the approved concept image, created an original architecture
  atlas, then separated and optimized each building into its own transparent PNG.
  Twelve architectural sprites plus green/blossom vegetation are local assets,
  not crops of the concept. The complete PNG set is 414,962 bytes; fourteen roles
  are registered for the map. No new rendering engine/dependencies.
- Buildings retain SVG fallbacks until their local image reports successful
  loading. The actual crest shape, colors and short name remain code-rendered.
  Early clubhouse stages remain modest; premium glass architecture is earned.
- Pitches, individually purchased stand sides, crowds, service progression and
  floodlights stay procedural SVG, preserving their actual game-driven stages.
  The result is a hybrid, not an exact reproduction of the concept rendering.
  See `ART_LICENSE.md` for provenance.
- All existing navigation, upgrade dialogs, real bought field counts, pan/zoom
  controls and office details remain.
- Focused Home view shows the clubhouse/first-field area at readable detail
  instead of fitting every distant field and office. “Show whole club” still
  frames all the offices and fields; the complete field overview can group
  huge field counts without losing their real totals.
- Map size adapts to phone/tablet/landscape dimensions:

| Window | Map | Focused scale |
|---|---|---:|
| 320×568 | 292×364 | 0.523 |
| 375×667 | 347×427 | 0.622 |
| 390×844 | 362×540 | 0.649 |
| 430×932 | 402×596 | 0.720 |
| 768×1024 | 740×655 | 1.326 |
| 1024×1366 | 760×720 | 1.362 |
| 844×390 | 816×304 | 0.871 |

The 390×844 map grows from 369px to 540px high. Extra content remains reachable
through the existing scrolling screen. The hint sits above, not under, the
44px zoom controls. Office/service React keys are namespaced to prevent the
two “marketing” buildings colliding in reconciliation.
Detailed team captions appear when zooming closer rather than covering the
phone overview; compact department badges remain. Field ownership, player
activity and hit targets are unchanged.

## 4. Verification and limits

### Follow-up field and stadium detail

After approving the building-focused iteration, the owner asked to refine both
training pitches and stadium. Fine pitch details now include penalty-area lines
at both ends, framed goals with net outlines, corner flags and a small
cones/bottles/kit stop just beyond the pitch. Close-view details remain zoom
gated; players, coaching, balls, fences, ownership and training mechanics are
untouched.

Stadium stand levels independently gain up to five rows of six colored seat
sections, two aisles and rail detail per tier. Each of the four stand sides
gets its pitch-facing access fascia only when its own real stage is present;
supports remain restricted to that side's existing purchased roof stage.
Corners still join only when both neighboring real stands qualify. Existing
crowd, floodlights, matchday beams and stand upgrade tap areas are unchanged.
The empty-stand image asset is deliberately unused: dynamic stands remain
procedural so each purchased side and stage stays truthful.

Passed:

- App TypeScript check and isolated visual-preview TypeScript check.
- New office checks: all 11 buys, gates, duplicate taps, reload, exact debits,
  component and combined bonuses, HQ, real match sales/cleaning, season sponsor,
  inventory/refill, manual recruitment and legacy levels 1/2/7/60.
- Golden pre-1.1 no-office economics for early/middle/late/loss clubs.
- 20 office-enabled offline matrix cases: 15m/1h/2h/8h/24h, with the universal
  7,200s cap on both income and expense; no offline matches/aging/seasons;
  receipt/cooldown preservation and no replay after reload.
- Existing engine, rules, offline, cash-credit, ads, RevenueCat mapping,
  identity and grounds regressions.
- Sandbox server tests against a verified development database: five products,
  locked quotes, replay, concurrency, retry and ownership. No Apple/RevenueCat
  contact or production data was used.
- Seven viewport geometry checks, collision-free office footprints, office
  framing and bounded field rendering through 1,000,000 fields.
- Local PNG reference/dimension/transparency/size-budget checks for the new
  modular assets; this does not prove native image loading or frame rate.
- Browser screenshots of **extracted real native graphics** at 390×844 (purchased
  club/all office modules) and 320×568 (new club: one field, no completed offices
  or stadium). The updated captures had no React/browser errors.
- Follow-up browser captures at 390×844 and 320×568 using the same isolated
  synthetic state, now with the new training pitch and stadium illustrations.
  Browser logs had no render errors. These are static visual inspections, not
  interaction or iPhone checks.

The grounds test had an outdated synthetic Senior fixture lacking nationality;
the fixture was marked with the established unknown-nationality `ZZ` convention,
without changing runtime name migration or any user data.

Not verified:

- The approved concept image was received and used as a style reference, not as
  game scenery. Exact image matching is not claimed: the camera remains
  pannable/zoomable, the club remains state-driven, and the renderer is a mix of
  optimized building sprites and procedural SVG.
- Raster building sprites can soften at extreme zoom. Crisp club branding and
  signs remain vector graphics; physical-device performance still needs checking.
- Fine penalty boxes, goal nets, corner flags, seat sections and access details
  are gated to zoomed-in views. The overview intentionally remains simpler.
- Browser graphic extraction uses a frozen synthetic club and native-environment
  adapters. It does **not** prove the complete native screen, physical gestures,
  VoiceOver, iOS system text scaling, native frame rate, thermal/battery behavior,
  or Apple sandbox purchase/restore behavior on a device.
- No new iPhone build was made. The existing Launch support issue is unchanged.
- Physical iPhone touch/performance and any later authorized combined native
  regression remain necessary before a TestFlight delivery.

No live monetization or public release is authorized by this report.
