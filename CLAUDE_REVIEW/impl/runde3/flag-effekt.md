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
| `calendar.youthSeasonLabel` (ny, D5) | ✔ | ✔ | `game/calendarFlags.ts:42` (`youthSeasonLabelOn`), brugt i `game/calendar.ts:103-115` (League-header via `app/(tabs)/league.tsx:138-140`) og `game/league/views.ts:99, 923-924` (Youth League-kortet på Squad, `components/DepartmentLeague.tsx`) | "Season 8 · Youth season 13 · Round 4/10": seniorsæsonen først og ungdomssæsonen separat. Kan den lange form ikke stå på 2 linjer (fx 320 pt), vises "Season 8 · Y13 · Round 4/10" (review R2; VoiceOver læser altid den lange). Kræver `calendar.clubCalendar`. |

## Ikke verificeret

- Effekterne er fundet i koden og i de headless checks. Ingen af dem er set på en fysisk iPhone i denne runde. Status står i `status.md`.
- Flag, som andre runde 3-spor tilføjer, skal stå i begge lister (eller være udelukket med begrundelse) og have en forbruger. Ellers fejler `contracts-flags` eller `flag-consumers`.
