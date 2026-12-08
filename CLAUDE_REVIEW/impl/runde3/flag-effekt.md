# Runde 3: har hvert lanceringsflag en effekt? (D2, spor E)

Dato 6.12.2026. Gren `claude/r3-release`. Grundlag: ejerbeslutning D2 ("verificér at øvrige flag har effekt").

## Lanceringslisterne efter D2

- **Fjernet fra `tf-a` (TF-B) og `production`:** `squad.directActions`, `squad.multiSelectUndo`, `ui.consequences` og `save.exportInternal`.
  - De står stadig i registret, og koden er bevaret. De bliver blot ikke tændt.
  - `ui.consequences` og `save.exportInternal` havde i øvrigt ingen `isFeatureEnabled`/`useFeatureFlag`-forbruger i appkoden. Det bekræfter D2: de havde ingen UI.
- **Reglen** står i `artifacts/club-empire/game/contracts/flagBuildPolicy.js`, og `contracts-flags`, `tfa-profile` og `production-profile` kontrollerer den:
  - Hver liste skal være præcis `launchFlags(profil)` = register minus `LAUNCH_EXCLUDED` minus `PROFILE_EXCLUDED[profil]`, i registerrækkefølge.
  - `PROFILE_EXCLUDED['tf-a']` = `settings.privacyPolicy`. Den er OFF i TestFlight, indtil ejeren har udgivet den endelige politik, og ON i produktion.
- **Ny check `flag-consumers`** (skærpet efter review R1): den fejler, hvis et flag i en lanceringsliste ikke har en *levende* forbruger.
  - En forbruger er et kald med flagnavnet som første argument (streng-literal): `isFeatureEnabled('x.y')`, `useFeatureFlag('x.y')` eller en kendt wrapper (`wp05Flag` i `game/calendarFlags.ts`, `flag` i `context/clubLoad.ts`), kun hvis wrapperen stadig får sin værdi fra `isFeatureEnabled`.
  - Filen skal kunne nås via imports fra `app/` (expo-router-indgangene) og må ikke ligge i `game/contracts/` eller være en test. Navnet i et array, en ubrugt konstant, en kommentar eller en død fil tæller ikke. Det er bevist med reviewerens mutationer (A–D) som selvtest i checken.
  - Build-flag (`brand.shortName`): en fil, som `app.config.js` kræver, skal teste `parseFlagList(...).includes(flaget)`.
  - Krævede TUNING-nøgler skal have en værdi, ellers forbliver flaget OFF.
  - Checken udskriver alle forbrugere med fil:linje.

## Tabel (TF-B = `tf-a`, Prod = `production`)

Linjenumre henviser til `claude/r3-release`. Alle stier er under `artifacts/club-empire/`.

| Flag | TF-B | Prod | Forbruger (fil:linje) | Hvad ændres synligt, når flaget er ON |
|---|---|---|---|---|
| `save.partASections` | ✔ | ✔ | `context/clubLoad.ts:10` (`flag('save.partASections')` i `saveOptions`), brugt i `context/GameContext.tsx:218` | **Intet direkte synligt.** Gemmer de nye savesektioner (`sch`/`clk`) og kører migreringskæden. Det er grundlaget for den kalender og de tællere, der er præcise efter pauser i seniorligaen. Ærligt: effekten er teknisk og ses kun indirekte. |
| `calendar.clubCalendar` | ✔ | ✔ | `app/(tabs)/league.tsx:95, 246`, `app/(tabs)/squad.tsx:83`, `app/team/[id].tsx:32`, `components/league.tsx:86`, `game/calendarFlags.ts:32` (`wp05Flag`) | "Season N" er seniorsæsonen overalt. League-headeren viser "Season 8 · Youth round 4/10" i stedet for "SEASON 13 · ROUND 4/10". "Pre-season" vises før første seniorkamp, og ungdomstrofæer og -historik vises under klubsæsonen. |
| `fix.matchCounters` | ✔ | ✔ | `app/team/[id].tsx:33`, `game/calendarFlags.ts:33`, brugt i `game/league/views.ts:1004, 1038, 1115` | Kamptællere i trofæskabet og på holdsiden er korrekte: senior- og ungdomskampe tælles permanent, og walkovers tæller ikke som spillede. |
| `fix.lastMatchCredit` | ✔ | ✔ | `game/calendarFlags.ts:34`, brugt i `game/engine.ts:652` | En spiller, der forlader klubben ved sæsonslut, får sin sidste seniorkamp krediteret og kan vinde topscorerprisen (B1/B1b). Ses i karrieretal og på topscorerlisten. |
| `nav.shopFromBalance` | ✔ | ✔ | `components/ui.tsx:167, 497` | Et tryk på kassebeløbet i HUD'en åbner butikken, og beløbet får et "+". |
| `brand.shortName` | ✔ | ✔ | `appDisplayName.js:15` (build-tid, `parseFlagList(...).includes(SHORT_NAME_FLAG)`, via `app.config.js:20, 39`) | Navnet under app-ikonet bliver "FC Inc." (CFBundleDisplayName). App Store-navnet er uændret. |
| `settings.privacyPolicy` | – | ✔ | `app/(tabs)/more.tsx:183` (kort ved linje 237-239) | Knappen "Privacy policy" i More/Settings åbner politikken på as-studio.dk. OFF i TF-B (se ovenfor). |
| `nav.tabsV2` | ✔ | ✔ | `app/(tabs)/_layout.tsx:16`, `app/(tabs)/more.tsx:156`, `app/settings.tsx:14`, `components/ui.tsx:491` | Fanerne Club · Squad · League · Business · History. Indstillinger ligger bag tandhjulet. |
| `ui.hudV2` | ✔ | ✔ | `components/ui.tsx:494` | Club har fuld HUD, de øvrige skærme kompakt HUD. |
| `ui.typographyV2` | ✔ | ✔ | `components/typography.ts:11`, brugt i `app/_layout.tsx:45` og `components/ui.tsx` (fx 55, 154, 477) | Big Shoulders/Inter, mindst 12 pt, og forkortede beløb med eksakt værdi. |
| `ui.designTokensV2` | ✔ | ✔ | `components/ui.tsx:230`, `hooks/useColors.ts:26` | Designtokens v1.1: grøn +indtægt med bedre kontrast og chip-priser i fuld opacitet. |
| `ui.winChanceTiers` | ✔ | ✔ | `components/DepartmentLeague.tsx:30`, `app/team/[id].tsx:31` | Vinderchancen vises som ord + 5 prikker i stedet for en procent. TUNING `ui.winChanceBands` er sat. |
| `shop.minutesOfIncome` | ✔ | ✔ | `components/CashShop.tsx:71` | "≈ N min of income" på hver kontantpakke. TUNING `shop.rewardMinutes` læses fra pakkedata. |
| `a11y.reduceMotion` | ✔ | ✔ | `hooks/useA11y.ts:11` | Med iOS Reduce Motion: kun korte fades. |
| `a11y.dynamicType` | ✔ | ✔ | `hooks/useA11y.ts:7`, `components/WinChanceTier.tsx:19` | Grundlæggende Dynamic Type (HUD-loft) og ombrydning af vinderchance-ordet. |
| `club.stadiumCard` | ✔ | ✔ | `components/club/useClubFlags.ts:7, 19` | Ny Club-skærm med stadionkort, næste-skridt-kort og fast dock. |
| `club.stadiumStages` | ✔ | ✔ | `components/club/useClubFlags.ts:9` | Seks visuelle stadiontrin. Kræver `club.stadiumCard` og TUNING `stadium.visualStageRules`, som er sat. |
| `history.hub` | ✔ | ✔ | `app/(tabs)/more.tsx:157, 184`, `app/(tabs)/league.tsx:71`, `components/history/useHistoryFlag.ts:5` | History-fanen med Trophy Room, Records og Season Archive. League viser kun Matchday. |
| `ui.seasonBanner` | ✔ | ✔ | `components/ui.tsx:304`, `context/GameContext.tsx:359` | Sæsonresultatet vises før "X retired". Der er en CHAMPIONS-variant, og præmien vises dæmpet. |
| `shop.passiveIncomeText` | ✔ | ✔ | `components/CashShop.tsx:72` | Teksten bliver "≈ N min of passive income" (kun ordlyd). |
| `shop.playerMessages` | ✔ | ✔ | `components/CashShop.tsx:74` | Butikkens beskeder og grunde til deaktiverede knapper skrives i spillersprog. |

## Runde 3-flag: synlig effekt og OFF-adfærd

Opdateret 7.12.2026 (TF-B-dokumentation). Alle 16 flag er integreret på `claude/next-integration` @ `4f3ecb0` (A2 i merge `71ff7f0`); linjenumre henviser dertil. Alle er `serverMayDisable` og står i både `tf-a` og `production`. **OFF = RC 1.2.0/TF-A-adfærd**: samme skærm som i TF-A (2.0.0 (8)). Ingen af flagene ændrer motor, økonomi, priser, køb eller save. Stier under `artifacts/club-empire/`.

| Flag (spor, beslutning) | Forbruger (fil:linje) | Synligt med ON | OFF (= RC/TF-A) |
|---|---|---|---|
| `calendar.youthSeasonLabel` (E, D5) | `game/calendarFlags.ts:42`, brugt i `game/calendar.ts` og `game/league/views.ts` | League-header og Youth League-kort: "Season 8 · Youth season 13 · Round 4/10"; kickeren holdes på højst 2 linjer: lang form, så "Y13" (review R2), så uden "Matchday n ·" (League) eller format/liganavn (afdelingskort) (visuelt fund I-2), som sidste udvej uden runden. VoiceOver læser altid den fulde tekst. Kræver `calendar.clubCalendar` | "Season 8 · Youth round 4/10" som i TF-A |
| `club.stadiumGoal` (D, L1) | `components/club/StadiumGoalCard.tsx:19` | Sammenfoldet kort "STADIUM GOAL" på Club: kapacitet, efterspørgsel, udsolgt-stribe (loft "12+"), næste tribune, gevinst pr. kampdag (billetter + varemargin − rengøring) og tilbagebetaling i grove trin ("≈ 25 min", "≈ 3 h", "More than 100 h of play") eller en ærlig grund ("Won't pay off until you add stewards", "Build the stadium first" …) | Intet kort |
| `grounds.layoutV2` (D, TF-A-02) | `components/Grounds.tsx:154` | Vej, stier og parkering tegnes inden for grunden; port ved indgangen; bilerne kører på vejen. Plots, priser og kapacitet uændrede. Kendt: overlap stadion/parkering ved meget store stadioner (senere forbedring) | RC-geometri: vej og sti stikker ud over grunden, parkering vokser ind over vejen (TF-A-02) |
| `shop.cardsV2` (C1, F5) | `components/CashShop.tsx:83` | Pakker som produktkort (ikon, indhold, rå butikspris), "Best value" kun når cash pr. vist pris fører med ≥ 5 % i én valuta (med DKK 9/19/39/79/179: intet badge), vilkår i én sammenfoldet sektion, Restore altid synlig. VoiceOver-label med pris | RC-listen fra TF-A; samme købsknapper og priser |
| `settings.support` (C1, F7) | `app/settings.tsx:42` | Kortet "Support" i Settings: "Contact Support" åbner Mail til `kontakt@as-studio.dk`, emne "Football Club Inc. – Support", én redigerbar linje "App version 2.0.0 (9)"; "Version 2.0.0 (build 9)" læst fra binæren. Production-build afvises, hvis adressen ikke er den godkendte | Intet Support-kort, ingen version i Settings |
| `history.trophyRoomV2` (C2, F6) | `components/history/HistoryScreen.tsx:23` | Tegnede pokaler, Senior-hædre først, ungdomshædre grupperet pr. afdeling, visuelle badges. Kræver `history.hub` | Trophy Room som i TF-A |
| `history.div1Records` (C2, L2) | `components/history/HistoryScreen.tsx:24` | Records-kort "Division 1 · Top-flight records": sæsoner i Division 1, længste/nuværende ophold, bedste placering, hurtigste comeback; "since Season X" ved afkortet historik. Linket "Division 1 records" i Trophy Room åbner Records scrollet til toppen | Intet Division 1-kort; "Highest Senior finish" som i TF-A |
| `badges.extended` (C2, L4) | `game/league/views.ts:1104` | Længere stiger (titles +250/500/1000, promotions +500/1000, matches +100k/250k, seasons +1000) og tre Senior-stiger ("Senior champions", "Top-flight champions", "Top-flight arrivals"). Et nået trin mistes aldrig. Kræver `history.hub` | De fire stiger fra TF-A (4 trin hver) |
| `ui.hudUnified` (A1, F3, TF-A-04/05) | `components/ui.tsx:510`, `app/(tabs)/league.tsx:50` | Samme HUD-struktur på alle faner (navn, tandhjul, kasse med net/min, kampdagsstribe i fuld bredde; hurtigknapper kun på Club). League-heroens egen timer-ring skjules (stripen viser det samme). Club under 600 pt høj: hurtigknap-rækken droppes, og dockens undertekster står på én linje; under 360 pt bredde højst 2 chips. HUD-kickeren viser "DIV n", når "DIV n - TEAM" ikke kan stå. Bundafstand fra den rigtige fanebar: dock ≈ 9 pt over baren og sidste række fri (målt på web) | HUD med ring/pille, der flytter sig mellem faner; dock-padding `inset + 56 + 12` (TF-A-04), scroll `+40` |
| `ui.statusBarLight` (A1, TF-A-03) | `components/SurfaceStatusBar.tsx:11` | Hvid statuslinje over navy toppe, sider og dæmpede modaler; mørk over den creme fejlside | Ingen statuslinje-styling: mørk tekst på navy (≈ 1,3:1, TF-A-03) |
| `onboarding.roadFirst` (B, F1) | `components/FirstSteps.tsx:97` (+ `:116` læser `club.stadiumGoal`) | Ét "næste mål"-kort over kortet ("Road to league football · n/5"), Senior før stadion; knappen udfører den eksisterende handling til den viste pris ("· $8.00", "· Free", "Free rescue"). Låste handlinger siger hvorfor. Fuld trup: "Sign a player" bliver "Make room" (kun køb af kapacitetsfacilitet, aldrig sælg/frigiv) og ignorerer tryk i 1 s efter skiftet. Næste-mål-kortets knap har samme tryk-spærre: 1 s efter at målet eller handlingstypen skifter, så et dobbelttryk, når truppen bliver fuld, ikke køber "+ Coaches". Med `club.stadiumGoal` ON overlader kortet stadionvejledningen til stadionmål-kortet (efter vejen kommer liga-målet) | RC-listen "Road to league football" og dockens grå "Sign a player" ved fuld trup |
| `ui.matchdayBanner` (B, F2) | `components/ui.tsx:333`, `context/GameContext.tsx:367` | Kompakt resultatstribe efter kampdag (WIN/DRAW/LOSS, score, "MATCHDAY n", Senior-netto), ca. 3,5 s, tager ingen tryk; kun fade med Reduce Motion. Sæsonbanneret vinder: et resultat inden for 7 s efter et sæsonbanner vises ikke, men banner-timeren genstartes som i RC, så annoncetimingen er uændret (m1) | Kampresultat i det almindelige banner som i TF-A |
| `league.simplified` (A2, F4) | `app/(tabs)/league.tsx:101, 279`, `components/league.tsx:91, 151`, `components/DepartmentLeague.tsx:37`, `app/(tabs)/squad.tsx:93`, `app/team/[id].tsx:36` | Kort League-top (status, næste mål), forklaringer bag info-tryk, "League spot playoff", "(B/C team)", ingen "W/O"-forkortelse, stablede playoff-labels (ingen "COOLDOW/N") | RC-tekster ("Ladder Playoff", "(reserve)", W/O) og lang hero |
| `squad.youthCollapse` (A2, TF-A-01) | `components/DepartmentLeague.tsx:36` | Youth League-boksen er sammenfoldet som standard (division/placering, runde/næste kamp, resultater, pil); åben = som før. Kun huskes i sessionen | Boksen altid åben med alle hold som store kort (TF-A-01) |
| `ui.nameFit` (A2, TF-A-06) | `components/ui.tsx:257`, `app/(tabs)/squad.tsx:94`, `components/DepartmentLeague.tsx:38`, `components/TeamOverview.tsx:102`, `components/league.tsx:74, 152, 269`, `app/team/[id].tsx:37` | Chips "Train V. Thomsen", korte A/B/C-faner (fx "A · Div 3"), navne på 2 linjer i tabeller/Team-visning; ét kort titel-skema for klubhold: afdeling + bogstav ("Youth A", Development-hold "Youth D", rolle-chip "D · Dev"); fuldt navn på holdsiden og for VoiceOver | Navne afkortes med "…" (TF-A-06; klubnavnet i HUD er allerede rettet af header-fit) |
| `squad.ageProfile` (A2, L3) | `app/(tabs)/squad.tsx:95` | Sammenfoldeligt Senior-kort: pensioneringer inden for 1, 3 og 5 seniorsæsoner efter motorens regler; sikre adskilt fra forventede | Intet kort |

Kontrol @ `4f3ecb0` (kørt til dette dokument, `--only=<navn>` én ad gangen): `contracts-flags`, `tfa-profile`, `production-profile`, `flag-consumers`, `launch-flags-smoke`, `calendar-youth-label`, `stadium-goal`, `grounds-layout`, `shop-cards`, `support-version`, `hud-unified`, `onboarding-road`, `matchday-banner`, `history-r3`, `league-squad-r3` og `header-fit`: alle **PASS**. Den fulde suite er ikke kørt her.

## Ikke verificeret

- Effekterne er fundet i koden og i de headless checks. Ingen af dem er set på en fysisk iPhone i denne runde. Status står i `status.md`.
- Flag, som andre runde 3-spor tilføjer, skal stå i begge lister (eller være udelukket med begrundelse) og have en forbruger. Ellers fejler `contracts-flags` eller `flag-consumers`.
- Ingen runde 3-effekt er set på en fysisk iPhone. Tjeklisten står i `CLAUDE_REVIEW/testflight/32-tf-b-iphone-test.md`.
