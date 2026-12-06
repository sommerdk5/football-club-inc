# Review: claude/r3-stadium @ a07a956 (spor D: L1 `club.stadiumGoal`, TF-A-02 `grounds.layoutV2`)

**Reviewer:** uafhængig review-agent · **Diff:** `86b2565..a07a956` (3 commits, 14 filer, +679/−19)
**Grundlag:** `00-FAELLES-BRIEF.md` (runde 3) og BESLUTNINGSLOG "Masterbestilling runde 3" (L1: "tilbagebetalingstid (ærligt når den ikke kan beregnes); ingen økonomiændring"; TF-A-02: "geometri for veje/parkering tilpasses, ikke beskæres").

## Dom: **GODKEND MED RETTELSER**

Motor/økonomi er urørt, flag OFF er uændret, geometrien holder sig inden for grunden, og de nye checks fanger reelle fejl. Men L1's tilbagebetalingstal er **ikke ærligt** i almindelige sene spilsituationer (se R1). Det skal rettes, før `club.stadiumGoal` står ON i en TF-build. `grounds.layoutV2` kan integreres som det er (R2–R4 er kosmetiske).

## Kørte tests
| Test | Resultat |
|---|---|
| `node scripts/run-checks.mjs --skip-shop` (fuld, ren detached worktree @ a07a956) | **80 passed, 0 failed, 1 skipped** (capture-office-baseline, by design); typecheck + typecheck:checks PASS |
| `--only=grounds-layout` / `--only=stadium-goal` | PASS (320 layout-cases; 6 langtidstilstande s1–s200) |
| Differentialtest: 3 seeds × (3000 `advance(7s)` + 15 sæsoner `simulateSeasonsCarry`), flag OFF vs. `EXPO_PUBLIC_FCI_FLAGS=club.stadiumGoal,grounds.layoutV2` **og** `stadiumGoal()`/`groundsLayoutV2()` kaldt før hvert eneste trin (også med `campaign: true`) | SHA-256 af hele `Game` **identisk** for alle seeds, begge målepunkter |
| Mutationstest (9 mutanter, egen worktree) | **9/9 dræbt** (se nedenfor) |
| Økonomi-probe: køb kortets tribune på kopi, spil næste kampdag på A og B, sammenlign hele rapporten | se R1 |

`git diff 86b2565 a07a956 -- game/engine.ts game/sim.ts context/ game/save* game/league` er tom. Eneste `game/`-ændringer: `grounds.ts` (ren visningsgeometri, nye eksports), flagregister/-policy og to checks.

## 1. Motor og økonomi
Urørt (diff tom, differentialtest identisk). Flaggene læses kun i `Grounds.tsx` og `StadiumGoalCard.tsx`.

## 2. L1-tallene: motorens egne funktioner på en kopi
- `stadiumGoal()` bruger `matchdayForecast`, `stadiumPrice`, `ticketRevenue`, `cleaningCost`, `matchSeconds`, `leagueEligibility` fra `engine.ts`. Kopien er `{ ...base, stadium: { ...base.stadium, [key]: +1 } }`, og `base` er `{ ...g, campaign: false }`. Det er en shallow copy, men alle de kaldte funktioner er rene læsere (verificeret i kilden). Der er ingen memoisering keyed på muterbare objekter, og ingen modulstate.
- Checken fryser input dybt (`Object.freeze`) og sammenligner JSON før og efter. Mutant M8 (mutér `base.stadium` i stedet for at kopiere) dør med `Cannot assign to read only property`. Checken verificerer også pris, sæder og billetgevinst mod et rigtigt `act({type:'stadium'})` plus en spillet kampdag. Det er solidt.
- Kortet bruger `useGameSelector(g => g, sameIgnoringTick)`. Det re-renderer ved ikke-tick-ændringer, og "% saved" vælges separat i hele procenter. Det er fint, og beregningen koster ingen mærkbar tid.

## 3. Tilbagebetalingens omfang (food/merch) og 100 h-loftet
**Motoren:** `playMatch` sælger varer for `min(stock, expectedDemand(g, k, att))`. `expectedDemand` bygger på `servedFans = floor(min(att, boder × serviceCapacity) × min(1, cover.staff))`, og `cover.staff = (100 + staff × staffCapacity) / attendance`. Food og merch skalerer altså med **tilskuere** (ikke med sæder), men kun op til to lofter: kapaciteten i boder/fanshop og lageret. Derudover falder steward-dækningen, når tilskuertallet stiger.

**Målt (kortets tribune købt på en kopi, næste kampdag spillet på begge):**
| Tilstand | Kortets gevinst/kampdag | Varer, ændring i omsætning / i margin (salg − indkøb) | Reel netto/kampdag | Kortets payback | Ærlig payback |
|---|---|---|---|---|---|
| s50, manager-autopilot (staff-dækning 0,867→0,860) | +3.947 | −6.140 / **−4.093** | **−146** | ≈ 13 h | **aldrig** |
| s50 med rigeligt staff, boder og lager | +3.947 | +3.216 / +2.120 | +6.067 | ≈ 13 h | ≈ 8 h |
| s50 med rigeligt staff, boder er loftet | +3.947 | 0 / 0 | +3.947 | ≈ 13 h | ≈ 13 h |

Konklusion: når varerne udelades, er tallet **ikke** en neutral forsimpling. Det kan både under- og **overvurdere**. I den typiske sene tilstand (boder er loftet, staff-dækning under 1) giver 60 ekstra tilskuere færre betjente fans og dermed lavere vareindtægt, så tribunen taber penge pr. kampdag, mens kortet lover tilbagebetaling på 13 timer. Det er netop det, ejeren bad om at undgå ("ærligt når den ikke kan beregnes"). Fodnoten "Food and merch are not counted" redder det ikke, for spilleren handler på tallet.

**Anbefaling (R1, skal rettes):** gevinst pr. kampdag = Δ(billetter − rengøring) **+ Σ Δsolgte enheder × (`goodSellPrice` − `goodBuyPrice`)**. Brug margin og ikke omsætning, fordi solgte varer skal genkøbes (rapportens `stock` er 0, da lageret betales ved indkøb). Beregn det med motorens egne funktioner på samme kopi: `expectedDemand(copy, k, att)` begrænset af `g.stock[k]`, på samme måde som `playMatch`. Når netto ≤ 0, vis "No net gain: hire stewards / add stalls first" (ny `PaybackNone`, fx `'service-limited'`) i stedet for et tal. Lad checken sammenligne med `(rb.tickets + rb.food + rb.shop − rb.cleaning) − (ra…)` minus varernes indkøbsværdi, og tilføj autopilot-s50-tilstanden som regressionscase. Effekten af satisfaction på fanvækst kan fortsat udelades, men skriv det i fodnoten.

**100 h-loftet:** fornuftigt. Tribuneprisen vokser med ×1,35 pr. niveau, mens gevinsten er nogenlunde konstant, så paybacktiden vokser geometrisk. Over 100 aktive timer er tallet ikke handlingsrelevant, og "More than 100 h of play" er ærligt. Matchdage kører kun under aktivt spil og uden pauser mellem sæsoner, så "minutter spil" er den rette enhed.

## 4. "Sold out the last N matchdays"
Korrekt. Tallet tælles bagfra fra den nyeste rapport, kræver `capacity > 0 && attendance >= capacity` (motoren loftet attendance til capacity) og stopper ved første rapport, der ikke var udsolgt. Det kan højst blive 12, fordi motoren kun gemmer 12 rapporter. Uden rapporter giver det 0, og så falder `soldOutLine` tilbage til forecast ("Demand exceeds the seats" / "N seats to spare"). Gamle saves: valideringen kræver `reports` som array, og en rapport uden `capacity` giver `undefined > 0 === false`, altså run 0. Det er konservativt og crasher ikke.
*Kosmetisk (R5, valgfri):* lige efter et tribunekøb kan linjen stadig sige "Sold out the last 12 matchdays", selvom næste kampdag har ledige pladser. Det er historisk sandt, men "12" er et loft, og "12+" eller "every recent matchday" ville være mere præcist.

## 5. Geometri (TF-A-02)
- **Inden for grunden:** checken dækker 16 banetal (0…10⁶) × 20 parkeringsniveauer (0…10⁹) samt stadionvækst op til niveau 100. Vej, stier, plaza, parkering med hække, porte, træer og alle plots ligger inden for grunden, og vejen krydser ingen plots eller baner. Jeg har bekræftet det på PNG'en (`viz.png`). Grunden udvides kun mod øst for 0–1 baner, så HQ-plottet kommer med.
- **Flag OFF:** RC-geometrien ligger **ikke** inden for grunden. Det er selve TF-A-observationen, og checken dokumenterer det bevidst. OFF-grenen er uændret JSX, nu blot pakket i et fragment. Polygoner, Arriver-linje, træliste og parkeringsvækst er tegn-for-tegn som før, og `git diff 390eac2 86b2565` rører ingen af disse linjer. Kildescanningen i checken fanger ændringer (M4). SVG-outputtet er identisk; React-træet har ét fragment mere, hvilket ikke giver nogen synlig forskel.
- **Biler på vejen:** `Arriver` tegner `[u, u+0,9] × [y, y+0,5]` med u ∈ [x0, x1]. Checken tester start, midte og slut i begge spor, og tallene passer med Arriver-koden.
- **Tegnerækkefølge for porte (R4, kosmetisk):** `Entrance` tegnes i jordplanet, altså før alle bygninger, træer og `moving`. Den **sydlige** stolpe (y = road.y + road.d, tættest på beskueren) bør ligge foran bilerne, men en bil, der starter ved `x0 = land.x + 0,05`, overlapper stolpens x-område og bliver tegnet over den i de første billeder af hver cyklus. Ret det ved at lade bilerne starte øst for portene (`x0 = land.x + ENTRANCE_INSET + ENTRANCE_POST + 0,05`) eller ved at tegne den sydlige stolpe efter `moving`.
- **Hæk overlapper nordstolpen (R2, kosmetisk):** ved parkering ≥ ca. 25 (tier ≥ 3, hække) bliver `parking.x = −19,4`, og hækken går så til x −19,8 og y op til road.y − 0,05. Det overlapper nordstolpen (x −19,9…−19,75, y 18,35…18,5) med 0,05 × 0,10, og hækken tegnes efter stolpen. Øg `westRoom` med `ENTRANCE_INSET + ENTRANCE_POST` (eller hold hækken 0,15 fra road.y), og tilføj `!rectsOverlap(hedged(parking), post)` i checken.
- **Perf (R3, mindre):** `groundsLayoutV2()` kaldes ved hver render af `Grounds`, men ikke pr. frame: animationerne kører på UI-tråden via shared values (`useGroundClock`), så `Grounds` re-renderer kun ved spilopdateringer. Et kald koster ca. 1,7 µs (100.000 kald målt), langt under ethvert budget. Ingen eksisterende perf-check dækker Grounds-render (budgetterne ligger i `save-budget`/`league-budget` og er grønne). Pak det alligevel i `useMemo(() => …, [layoutV2, count, game.stadium.parking])` for konsistens med `bounds`/`homeCam`, så `GroundPlaneV2` får stabile props.

## 6. Indgreb i Club-skærmene
`app/(tabs)/index.tsx` og `ClubScreenV2.tsx` har hver fået 1 import og 1 `<StadiumGoalCard />`. Det er minimalt, og checken håndhæver præcis én slot-linje pr. fil. Kortet returnerer `null` med flag OFF og er sammenfoldet som standard (`useState(false)`). Detaljerne vises kun ved tryk, trykfladen er mindst 44 pt, og kortet har `accessibilityState.expanded`. `Stadium.tsx` er kun ændret ved at `STAND_NAMES` nu eksporteres. Flaget er registreret i register, policy og WP04 og står sidst i `tf-a` og `production` i eas.json, som briefen kræver.

## 7. Mutationstest (egen detached worktree, 9/9 dræbt)
| # | Mutation | Check | Fejlmeddelelse |
|---|---|---|---|
| M1 | vej y 18,5 → 19 (går ud over sydkanten) | grounds-layout | "road inside the land" |
| M2 | bilspor 2 +0,5 | grounds-layout | "car … on the road" |
| M3 | parkering uden `westRoom`-loft | grounds-layout | "parking with hedges inside the land" |
| M4 | OFF-gren: `quad(-27, 19, 26, 1.6)` ændret | grounds-layout | "flag OFF path still draws the RC geometry" |
| M5 | sydlig portstolpe flyttet ind i bilsporet | grounds-layout | "cars pass between the gate posts" |
| M6 | `soldOutRun` uden `break` | stadium-goal | strictEqual |
| M7 | gevinst uden rengøring | stadium-goal | "gain from engine functions" |
| M8 | mutér live `stadium` i stedet for kopi | stadium-goal | read-only (frossent input) |
| M9 | 100 h-loftet ×10 | stadium-goal | payback ≤ cap |

## Rettelser
1. **R1 (skal, før `club.stadiumGoal` ON):** medregn varemargin, så den kan blive negativ, med motorens `expectedDemand`/`goodSellPrice`/`goodBuyPrice` og lagerloft på kopien. Tilføj en ny ærlig årsag, når netto ≤ 0 på grund af service. Opdatér fodnoten. Tilføj regressionscase s50-autopilot (i dag: kortet viser ≈ 13 h, reelt −146/kampdag).
2. **R2 (bør):** hækken må ikke overlappe nordstolpen ved parkering ≥ ca. 25. Tilføj en check for det.
3. **R3 (bør):** brug `useMemo` til `lay` i `Grounds.tsx`.
4. **R4 (kan):** start bilerne øst for portene, eller tegn den sydlige stolpe efter bilerne.
5. **R5 (kan):** formulering af sold-out-linjen ved loftet på 12 og lige efter et tribunekøb.

**Status:** Implementeret · Automatisk testet · Uafhængigt gennemgået (denne review). Ikke testet på en fysisk iPhone, og ikke godkendt af ejeren.
