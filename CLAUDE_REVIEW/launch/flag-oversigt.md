# Flagoversigt 2.0.0 – anbefalet status ved lancering (UDKAST)

**Til:** ejeren. **Dato:** 6.12.2026.
**Kilde:** registret `artifacts/club-empire/game/contracts/flagRegistry.ts` og `artifacts/club-empire/eas.json` på `origin/claude/batch2-candidate` @ `31c5796`. Rækkefølgen er den samme som i registret.
**Status:** kun en anbefaling. **Du giver den endelige godkendelse efter TF-A-testen** (`tf-a-iphone-test.md`, BESLUTNINGSLOG 6.12.2026 pkt. 1). Et flag, der giver "Fejl" i TF-A, skal enten rettes eller sættes OFF, før produktionsbuildet laves.

## Sådan virker flagene (kort)

- Alle flag er **OFF som standard** (registret kræver `defaultValue: false`). Et flag bliver kun ON, hvis det står i build-variablen `EXPO_PUBLIC_FCI_FLAGS` i build-profilen. OFF betyder: appen opfører sig som RC 1.2.0 på det punkt.
- **Flagene ligger fast i den binære app.** Der er i dag **ingen fjernkontakt**: funktionen `applyKillSwitch()` findes, men intet i appen kalder den, og serveren har intet endpoint (audit I-8). Kolonnen "serveren må slå fra" i registret har derfor ingen effekt ved lanceringen. Vil du slå et flag fra efter udgivelsen, kræver det en ny build og et nyt review.
- Nogle flag bygger på andre (`requiresFlags`). Står "barnet" uden "forælderen", stopper EAS-buildet med en fejl (`flagBuildPolicy.js`).
- Et navn, der ikke står i registret, stopper også buildet. Derfor må sæson-bannerets flag **ikke** skrives i listen, før dets gren er merget ind i RC'en (se pladsholderen nederst).
- "I tf-a" betyder: flaget står i `EXPO_PUBLIC_FCI_FLAGS` i profilen `tf-a` på `31c5796`. Bemærk, at `brand.shortName` **nu er med** i `tf-a` (commit `cf9344c`). `indsendelse.md` §3.1 skrev, at den manglede; det gælder kun den ældre commit `f8a3bd9`.

## Tabel

| # | Flag | Hvad gør det (én linje) | Standard | I tf-a | Anbefalet ved lancering | Kort begrundelse | Risiko hvis ON |
|---|---|---|---|---|---|---|---|
| 1 | `save.partASections` | Gemmer de nye save-sektioner (sch/clk) og kører migreringen af gamle saves | OFF | ja | **ON** | Grundlaget for kalender, tællere og historik. Testet i TF-A med migrering fra Build A | Fejl i migreringen kan ødelægge en save. Afbødet af kopi før migrering og karantæne. Kan ikke slås fra af serveren (med vilje) |
| 2 | `save.exportInternal` | Eksport af save via iOS-delingsark (kun interne test-builds) | OFF | ja | **OFF** | Kun til interne builds. Guarden **afviser** buildet, hvis flaget står i en produktionsprofil (verificeret i audit) | Buildet fejler (godt). Kom det alligevel med: spillere kunne eksportere saves |
| 3 | `calendar.clubCalendar` | Én fælles klubkalender; "Season N" = seniorsæson overalt; ungdomsetiketter | OFF | ja | **ON** | Retter forvirrende sæsontal. Testet i TF-A | Forkert sæsonvisning, hvis der er en fejl. Kun visning, ingen data ændres |
| 4 | `fix.matchCounters` | Rettede kamptællere for senior og ungdom; walkover tæller ikke som spillet | OFF | ja | **ON** | Fejlrettelse | Tællere kan vise andre tal end før. Ingen penge eller køb berørt |
| 5 | `fix.lastMatchCredit` | En spiller, der forlader klubben, får sidste kamp med og kan vinde topscorerprisen | OFF | ja | **ON** | Fejlrettelse (B1/B1b) | Lille: forkert pris/tæller i sjældne tilfælde |
| 6 | `nav.shopFromBalance` | Tryk på kassebeløbet åbner Shop fra alle skærme | OFF | ja | **ON** | Gør Shop (og "Restore purchases") lettere at finde (audit I-3) | Utilsigtede tryk åbner Shop. Intet køb sker uden Apples egen bekræftelse |
| 7 | `brand.shortName` | Kort navn "FC Inc." under ikonet på hjemmeskærmen (kun ved build) | OFF | ja | **ON** | Det lange navn bliver afkortet af iOS. App Store-navnet er uændret | Ingen kendt. Kan kun ændres med en ny build |
| 8 | `settings.privacyPolicy` | Link til privatlivspolitikken i appen (Settings bag tandhjulet) | OFF | **nej** | **ON (påkrævet)** | **Audit H-1:** Apple kræver et let fundet link i appen (Guideline 5.1.1(i)). Må **kun** bygges ON, når politikken er udgivet på `https://as-studio.dk/footballclubinc/privacy.html` (P-1). Samme URL i App Store Connect | **OFF er risikoen:** afvisning. ON før udgivelse: linket peger på et udkast eller en død side |
| 9 | `nav.tabsV2` | Fanerne Club · Squad · League · Business · History; Settings bag tandhjulet | OFF | ja | **ON** | Ny navigation. Business-fanen (Shop, Restore) er bevaret | Spillere skal finde ting nye steder. Privatlivslinket ligger bag tandhjulet, når dette flag er ON |
| 10 | `ui.hudV2` | Én HUD i to varianter (Club og kompakt) | OFF | ja | **ON** | Del af det nye design, testet sammen | Layoutfejl på små skærme. Kun visning |
| 11 | `ui.typographyV2` | Skrifttyperne Big Shoulders/Inter, mindst 12 pt, eksakte beløb ved forkortelser | OFF | ja | **ON** | Læsbarhed. Skriften er bundtet i appen (hentes ikke fra nettet) | Tekst, der ikke passer i felter. Kun visning |
| 12 | `ui.designTokensV2` | Designtokens v1.1 (tilføjelser; grundpaletten er uændret) | OFF | ja | **ON** | Kræves af det nye design | Farve-/kontrastfejl. Kun visning |
| 13 | `ui.winChanceTiers` | Sejrschance vist som fem trin (ord + 5 prikker) i stedet for procent | OFF | ja | **ON** | Kræver tuning-nøglen `ui.winChanceBands`, som er udfyldt | Spillere, der vil se procent, savner den. Kun visning |
| 14 | `shop.minutesOfIncome` | "≈ N min of income" på hver cash-pakke | OFF | ja | **ON** | Hjælper med at vurdere pakkerne. Kun visning; den bekræftede pris før køb er bindende (audit I-4) | Teksten kan opleves som et løfte. Se plan/17 #2 ("passive income"), der kommer med sæson-banner-grenen |
| 15 | `a11y.reduceMotion` | Respekterer "Reducer bevægelse": kun fades (≤ 120 ms) | OFF | ja | **ON** | Tilgængelighed | Ingen kendt |
| 16 | `a11y.dynamicType` | Grundlæggende støtte for større tekst (Dynamic Type) | OFF | ja | **ON** | Tilgængelighed | Layout kan bryde ved meget stor tekst. Kun visning |
| 17 | `club.stadiumCard` | Club-skærm med stadionkort, fuld skærm, næste-skridt-kort | OFF | ja | **ON** | Ny Club-skærm, testet i TF-A | Layoutfejl. Kun visning |
| 18 | `club.stadiumStages` | Seks visuelle stadiontrin styret af `stadium.visualStageRules` | OFF | ja | **ON** | Kræver flag 17 (`club.stadiumCard`) og tuning-nøglen, som er udfyldt | Forkert trin vist. Kun visning |
| 19 | `history.hub` | History-fanen med eksisterende data (intet nyt lager) | OFF | ja | **ON** | Viser data, der allerede findes | Ingen kendt ud over visning |
| 20 | `squad.directActions` | Træn / Sælg / Forfrem direkte fra spillerrækken | OFF | ja | **ON** | Hurtigere spil, testet i TF-A | Utilsigtet salg af en spiller ved fejltryk |
| 21 | `squad.multiSelectUndo` | Flervalg med én samlet handling og 5 sekunders Fortryd | OFF | ja | **ON** | Kræver flag 20 og tuning `ui.undoWindowSeconds` (= 5). Fortryd afbøder fejltryk | Flere spillere ændres på én gang. Fortryd gælder kun i 5 s |
| 22 | `ui.consequences` | Viser konsekvens (Δ kasse, Δ løn/min, Δ kapacitet) før en handling | OFF | ja | **ON** | Bedre beslutninger. Kun visning | Forkert viste tal (selve handlingen er uændret) |
| – | *Pladsholder:* `ui.seasonBanner` | Sæsonafslutningsbanner: resultat før "X retired", CHAMPIONS-variant (A1/A2) | OFF | nej | **AFVENTER** | Tilføjes fra `claude/wp-season-banner`, **stadig i gang** (ikke committet, ikke i registret på RC'en). Kun ON, hvis grenen er merget i RC'en **og** testet på iPhone før produktionsbuildet. Ellers udelades det (ikke OFF-markeret, bare ikke i listen) | Visning. Står navnet i listen, før grenen er merget, fejler buildet |
| – | *Pladsholder (samme gren):* `shop.passiveIncomeText` | Pakketeksten bliver "≈ N min of passive income" (A3) | OFF | nej | **AFVENTER** | Samme gren og samme regel som ovenfor. Kræver flag 14 | Visning. Samme build-fejl, hvis navnet kommer før merge |

## Resultat i kort form

- **ON (21):** alle flag 1 og 3–22, dvs. hele `tf-a`-listen **minus** `save.exportInternal` **plus** `settings.privacyPolicy`.
- **OFF (1):** `save.exportInternal`.
- **Afventer (2):** `ui.seasonBanner` og `shop.passiveIncomeText` fra `claude/wp-season-banner`.

Produktionslisten bliver derfor (21 navne, uden mellemrum), hvis du godkender og sæson-banneret ikke når med:

```
save.partASections,calendar.clubCalendar,fix.matchCounters,fix.lastMatchCredit,nav.shopFromBalance,brand.shortName,settings.privacyPolicy,nav.tabsV2,ui.hudV2,ui.typographyV2,ui.designTokensV2,ui.winChanceTiers,shop.minutesOfIncome,a11y.reduceMotion,a11y.dynamicType,club.stadiumCard,club.stadiumStages,history.hub,squad.directActions,squad.multiSelectUndo,ui.consequences
```

Den er identisk med listen i `indsendelse.md` §3.1.

## Rækkefølge, du skal følge

1. TF-A-test. Notér "OK" eller "Fejl" pr. område.
2. Godkend eller ret listen ovenfor. Et flag med "Fejl" tages ud (husk afhængigheder: tag flag 18 ud, hvis 17 tages ud, og 21, hvis 20 tages ud).
3. Udgiv privatlivspolitikken (P-1) og tjek URL'en i Safari på iPhonen.
4. Først derefter: produktionsprofilen med listen (P-6) og kontrollen i P-7.
