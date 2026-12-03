# 12 – L1-b UI-status (ungdomsliga-UI)

Branch: `claude/league-l1-ui`. `origin/claude/league-l1-core` (50755d0, c2c5e8f, 4b5d8cd: Development League, bogstaver efter placering, karrierer) er merget ind; eneste konflikt var `game/adPolicy.check.ts` (begge testsæt beholdt).
Intet er merget, ingen PR, ingen produktions-/config-ændringer, annoncefrekvensen er uændret.

## Hvad er bygget

| # | Krav | Status | Hvor |
|---|------|--------|------|
| 1 | League-kort på Squad › afdeling | Bygget: navy hero (liga · format · sæson, hold, spillere, runde), hold-fliser (placering, zone-pil, form, NEXT-ambition), walkover-kort med "Promote N ready from …", tabel (Seg ≤3 hold, ellers chips), minitabel ±vindue, NEXT-række med vindersandsynlighed, kompakt Development League-sektion | `components/DepartmentLeague.tsx`, `app/(tabs)/squad.tsx` |
| 2 | League-fanen som hub (Matchday \| Trophies) | Bygget: hero med kick-off-ring, overskrift, Senior-tabelknap, afdelingschips, resultater grupperet pr. afdeling, sammenklapning ≤12 rækker, pengefod (kun Senior) | `app/(tabs)/league.tsx`, `components/league.tsx` |
| 3 | Holdside `/team/[id]` | Bygget: header (liga/format/div/sæson, placering, point, form, styrke vs. divisionsgennemsnit, spillere, titler, NEXT AMBITION, walkover-alarm), Next up, Table \| Results \| History | `app/team/[id].tsx` |
| 4 | MatchBanner matchday-variant | Ét banner pr. matchday: W/D/L-bokse (eller én score), headline, konsekvens, kun Senior-penge, "All results ›" → hub på den matchday | `components/ui.tsx`, `context/GameContext.tsx` |
| 5 | HUD `MATCHDAY n · m:ss`, SENIOR XI-lås fjernet, kicker | Bygget. Før første hold: `LOCAL LEAGUE x/5`. Kicker: `DIV n` når Senior findes (kortet fra "SENIOR DIV n" pga. afkortning), ellers bedst placerede hold, fx `YOUTH A · DIV 7` | `components/ui.tsx`, `views.ts` |
| 6 | Promote-advarsel | "Youth B will have 6/8 players – next match is a walkover" ved promote-all og enkeltspiller | `app/(tabs)/squad.tsx` |
| 7 | Tidligt spil | Kun Children A: ingen chips/gruppering, enkelt resultat, minitabel + "Grow the matchday" | `app/(tabs)/league.tsx` |
| 8 | Tilgængelighed | Én VoiceOver-sætning pr. resultatrække, form-chips som ét element, 44 pt touch (chips 36 pt + hitSlop), kontrast AA (tabel nedenfor) | alle nye komponenter |
| 9 | Annoncer | **QA-rettelse:** kun det kortvarige matchday-banner (6 s) udsætter et interstitial, præcis som det gamle Senior-banner (4,8 s), derefter den normale ≥4 s-tomgangsregel. At kigge på League › Matchday påvirker ikke annoncer (`matchdaySummaryOpen` er fjernet; `adPolicy.ts`, `adState.ts`, `InterstitialPacer.tsx` er identiske med integrationsgrundlaget). Kun Senior-kampe tæller. Check: pacerens input er uændret og antal interstitials er uændret; timing er målt præcist (se "Annoncetiming" nedenfor) | `app/(tabs)/league.tsx`, `game/adPolicy.check.ts` |

Klubfølelse (C-features, godkendt af ejer), bag `UI_EXTRAS` i `game/league/views.ts` (alle slået til):
- **C2 Next Ambition**: på hold-fliser og holdside (fx "Win the Youth League", "Promotion to Division 6").
- **C3 Matchday-headlines + rekorder**: headline-prioritet titel > CLUB FIRST > oprykning > rekord > Senior > største sejr; Record book på Trophies.
- **C5 CLUB FIRST + låste mål**: hver milepæl vises præcis én gang (på den matchday den skete); Club goals (Junior Double/Treble/Crown) vises låst/oplåst.
- **C6 Pengefri badges**: stiger for titler [1,5,25,100], oprykninger [1,10,50,200], kampe [100,1000,10000,50000], sæsoner [5,25,100,500].
- **C1 HOMEGROWN + karrierespor** (fra core `ls.car`): grøn HOMEGROWN-chip på spillerrækken kun når `isHomegrown` (sporet fra Children af ligaen selv, aldrig `o=1`). Rækken viser sporet, fx "Children → Youth · 8 apps · 7 goals"; spillere fra før karrierer siger ærligt "Tracked from Youth …". Valgt spiller viser ét ophold pr. afdeling (første hold, fra sæson, kampe, mål) og sæsonens tal. Mangler karrieren endnu: "Career tracking starts at the next matchday".
- **C4 "Top Scorer of the Season"** (core `seasonTopScorer`, `ls.tsc`, `rec[d].scorer`): Trophies-kort med løbende førere pr. afdeling og vindere pr. sæson ("7 goals in 10 matches"), kriteriet står altid under ("Most league goals in the season; ties go to fewer matches. League matches only …"). Squad-afdelingskortet viser "TOP SCORER SO FAR". Scorer-rekorden står i Record book.
- **A2 bogstaver efter placering** (`ls.sev`): holdsiden viser "↺ Was Youth B last season · letters follow the standing", og History-fanen har kortet "Season changes" (bogstavskift, blokeret oprykning med hvilket hold der har pladsen, rykket ned, trukket, til/fra Development League).

Development League i UI'en (core lægger resultater i `ls.dsm`, ikke i `recent`): én række pr. Development-hold, resultat fra holdets form, **ingen score** (findes ikke i core; opfindes ikke) og W/D/L lig core-opsummeringen. I sammenfoldet hub foldes Development-holdene ind i afdelingens opsummeringslinje ("+12 teams (10 Development) · 7W 3D 2L"), så en afdeling aldrig fylder mere end to rækker; tryk folder afdelingen ud, og et tryk mere åbner Development-listen. Holdsidens History viser Development-sæsoner som "Development League · 2nd" og gruppesejre som "GROUP WIN". Development-gruppesejre er ikke pokaler i skabet.

**Squad › Team view = ligaens fordeling (åbent punkt 5 løst):** holdkortene bygges med samme `allocate(leagueOrder, format-first)` som kampdagen; hver spiller står som "Youth A · starter/bench" eller i "Training squad · no team yet". Motorens `p.team` røres ikke (check: spillere uændrede, hver spiller præcis én gang, rosters = allokering). Senior bruger stadig motorens visning.

**Lange headlines (åbent punkt 6 løst):** hub-heroens headline og andenlinje ombrydes frit (ingen afkortning); bannerets konsekvenslinje må nu bruge 2 linjer.

Alle beregninger ligger i rene funktioner i `game/league/views.ts` (ingen skrivning til `g.ls`); UI-filerne er tynde.

## Beslutninger

- **Ruter via hold-id, aldrig bogstav (A2)**: bogstaver A/B/C kan omfordeles hver sæson; `/team/[id]` og historik bruger `ClubTeam.id`, bogstavet er kun label.
- **Sammenklapning**: en afdeling med >8 rækker foldes til bedste hold + nyhedsrækker (walkover/finale/debut) + summary-række ("Youth · 4 teams · 3W 1D"); hele listen ≤12 rækker selv med 60 hold eller 160 Development-hold (testet). Tryk folder ud.
- **Development League**: genkendes generisk (div 0-grupper eller `ClubTeam.t===1`), vises som kompakt, udfoldelig sektion; ingen zoner, tæller ikke i W/D/L-toppen. Klar til core-arbejdet, men core har endnu ikke landet Development League.
- **Forrige placering** rekonstrueres eksakt ved at re-simulere puljekampe med den tilstandsløse RNG (≥30 verificeret i check).
- **Banner**: kombineret matchday-banner kun når `ls.cal.md` stiger og der ikke samtidig er en Senior-sæsonbegivenhed; 6 s timeout. Penge kun for Senior.
- **Kicker**: `DIV n` (Senior) for at undgå "CLUB GROUNDS · SENIOR D…" på 390 pt.
- **Performance**: `memoBy` (enkelt-slot referencememo) så tick-opdateringer ikke genberegner liga-views; HUD-pill har én selector med `shallowEqual`. Check: results+hub+summary <5 ms, HUD <0,5 ms, memo rammer på tværs af ticks.
- **Kontrast**: `turfDark` fejlede på lyse flader (4,09/4,36) → ny `primaryEdge #12592F` for små grønne tekster/pile.

### Kontrast (WCAG, alle ≥4,5 for brødtekst)

| Forgrund / baggrund | Ratio |
|---|---|
| W-chip | 4,69 |
| D-chip | 5,94 |
| L-chip | 6,19 |
| turfDark / card | 4,79 |
| primaryEdge / turfSoft · goldSoft · card | 6,94 · 7,40 · 8,14 |
| destructive / card · coralSoft · goldSoft | 6,32 · 5,22 · 5,75 |
| mutedForeground / card · muted | 6,07 · 4,83 |
| primary / card | 5,19 |
| accent / secondary · navySoft | 9,73 · 7,40 |
| mint / secondary · navySoft | 10,81 · 8,23 |
| rose / secondary · navySoft | 8,41 · 6,40 |
| FFF8EC / navySoft | 11,51 |

## Verifikation

- `DATABASE_URL=postgres://postgres@localhost:5434/heliumdb pnpm test --require-db`: **35 PASS (seneste kørsel efter team-overblik: 35 PASS, 0 FAIL, 1 SKIP; league-ui-data 1127 assertions), 0 FAIL, 1 SKIP** (SKIP = `capture-office-baseline`, by design; core-merget tilføjede `league-careers`, QA-rettelserne `money`). `check:league-ui-data`: 962 assertions (inkl. samme "Next ambition" på kort, holdside og core), ny sektion 9: 54 hold i spil inkl. Development League (rækker = `ls.dsm`, ingen opfundne scorer, hub ≤12 rækker, <15 ms), Squad-hold = ligaallokering, karrierer (tracked from / homegrown / spor), Top Scorer-tekst + kriterium, bogstavskift A↔B med "Was Youth B last season".
- `npx expo export --platform ios` (CI=1, EXPO_OFFLINE=1): exit 0 (efter core-merge og C1/C4).
- `npx expo export --platform web` (CI=1, EXPO_OFFLINE=1): exit 0. Screenshot-harness/saves findes ikke i nogen af bundlerne (grep).

## Screenshots (web-renders, IKKE iOS-device-screenshots)

Mappe: `CLAUDE_REVIEW/league-system/screenshots-l1/` (hver også som `-full.png` i fuld højde; `index.json` med rute/note/konsolfejl – 0 fejl).
Lavet med et dev-only harness (`artifacts/club-empire/scripts/screenshot-harness/`, ikke en del af app-bundlen): et midlertidigt Expo-projekt re-eksporterer de rigtige skærme, renderes med react-native-web, Playwright 390×844 @2x, syntetiske saves (fiktive klubber) indlæst via localStorage. Fonte/skygger/safe-area kan afvige fra iOS.

| Fil | Indhold |
|---|---|
| 01-early-matchday-hub | Tidligt spil: kun Children A, minitabel, Grow the matchday |
| 02-early-club-hud | Club-fanen: HUD `MATCHDAY n · m:ss`, kicker `CHILDREN A · DIV 5` |
| 03-early-banner | Matchday-banner med ét resultat |
| 04-mid-matchday-hub | Midtspil (~10 t): resultater pr. afdeling, chips, W/D/L |
| 05-mid-matchday-banner | Ét banner pr. matchday: W/D/L, headline, Senior-penge |
| 06-mid-trophies | Trofæskab, Club goals, badges, **Top Scorer of the Season**, Record book (se `-full`) |
| 07-mid-department-youth | Squad › Youth: League-kort, tabeller, NEXT |
| 08-mid-team-youth-a | Holdside Youth A |
| 09-mid-team-senior | Holdside Senior |
| 10-walkover-department-youth | Walkover-kort (Youth B 6/8) + Promote-handling |
| 11-large-matchday-hub | Stor klub: **54 youth-hold i spil (de fleste i Development League) + Senior**, sammenklappet ≤12 rækker |
| 12-large-department-academy | Afdelingskort med mange hold + Development League-sektion |
| 13-swap-team-page | Holdside lige efter at Youth B blev Youth A (samme id, "Was Youth B last season") |
| 14-swap-team-history | History-fanen: "Season changes" med begrundelse |
| 15-career-player-rows | Youth-rækker: HOMEGROWN-chip + spor "Children → Youth"; ældre spillere "Tracked from Youth" |
| 16-mid-squad-team-view | Squad › Team view: hold = ligaens fordeling (starter/bench) + TOP SCORER SO FAR |
| 17-large-hub-academy-expanded | Academy foldet ud + Development-listen åbnet (resultat uden score, gruppeplacering) |
| 18-career-player-card | Valgt spiller: karriere pr. afdeling (første hold, kampe, mål) |

Harness: `NODE_PATH=$(npm root -g) FCI_HARNESS_DIR=/tmp/claude-0 node artifacts/club-empire/scripts/screenshot-harness/run.mjs` (kræver Playwright + Chromium globalt). Shots kan nu have taps (`clicks`) og scroll (`focus`/`focusBefore`).

## Ikke testet

- Fysisk iPhone/iPad (kun web-render + iOS-export).
- VoiceOver i praksis, Dynamic Type/større tekst, reduceret bevægelse.
- FPS/jank på device (kun JS-tidsmålinger i check).

## Åbne punkter

1. Development-resultater har ingen score i core (kun `ls.dsm` + form). UI'en viser resultat og placering uden score; ønskes scorer, kræver det et core-felt.
2. Quick-chip "+ Balls" har en absurd pris i den store syntetiske save (motorens prisformel; ikke nåbart i normal økonomi ifølge QA). Teksten er nu læsbar ("$5.94e+21") via ny `game/money.ts` (T/Qa, derefter videnskabelig notation; uændret under 1T).
3. (Løst) "Next ambition" har nu én kilde: core `teamAmbition(…, { pos, n } | { senior })`, placeringsbevidst (drop zone, forsvar førstepladsen); views bruger den overalt.
4. Squad › Team view for en klub med 40+ hold viser alle hold som kort (lang liste); kan samles/foldes som i hubben, hvis ejeren ønsker det.
5. Karrierer starter først ved næste kampdag efter merge/load (core-regel); eksisterende spillere vises altid som "Tracked from …", aldrig homegrown.

## QA-rettelser (claude/l1-qa-candidate, l1-qa.md)

1. MEDIUM annoncefrekvens: rettet som beskrevet under punkt 9.
2. LOW `lsq`-junk: `migrateLeagueOnLoad` beholder kun objekter i `lsq`; `preserveLeagueCopies` springer ugyldige elementer over og kopierer hvert element for sig (en fejl stopper ikke de næste). Nye cases i `league-corrupt.check.ts`.
3. LOW "Next ambition": én kilde (core `teamAmbition`), se åbne punkter 3.
4. LOW `money()`: ren hjælper `game/money.ts` + `money.check.ts`.

## Annoncetiming (præcisering til QA)

Tidligere stod der både "banneret varer 6 s" og "højst 2 s senere". Det præcise billede:

- Før L1 viste Senior-kampbanneret i **4,8 s** og udsatte allerede et forfaldent interstitial i den tid. L1 viser ét samlet matchday-banner i **6 s** på hver fælles kampdag (også rene youth-kampdage).
- Pacer'en tjekker én gang i sekundet. Et interstitial, der forfalder ved en Senior-kamp, vises derfor ved første tik efter banneret: før L1 efter +5 s, med L1 efter +6 s, dvs. **+1 s**. "2 s" var kun en løs grænse i checken; den er nu erstattet af målte tal.
- Tælleren er uændret (kun Senior-kampe), så antallet af annoncer ændres ikke.
- Målt i `game/adPolicy.check.ts` (10 aktive timer, kampdag hvert 300. s, udskrives ved hver kørsel):

| Spiller | Senior spiller hver | Interstitials før → efter | Ekstra forsinkelse maks | Gennemsnit |
|---|---|---|---|---|
| Inaktiv (fx på League › Matchday) | 1. kampdag | 59 → 59 | 1 s | 1,00 s |
| Inaktiv | 2. | 29 → 29 | 1 s | 1,00 s |
| Inaktiv | 3. | 19 → 19 | 1 s | 1,00 s |
| Aktiv (tryk i perioder) | 1. | 59 → 59 | 40 s | 1,47 s |
| Aktiv | 2. | 29 → 29 | 40 s | 2,07 s |
| Aktiv | 3. | 19 → 19 | 1 s | 0,68 s |

- **Ejerbeslutning (valgt løsning a):** banneret bliver 6 s og udsætter annoncer, så længe det er synligt; et interstitial dækker eller afbryder aldrig matchday-banneret eller oversigten (asserted i checken). Jeg afprøvede "præcis paritet" (kun 4,8 s rapporteret til pacer'en): 0 s ekstra og identiske tidsstempler, men så kan en annonce komme oven i det stadig synlige 6 s-banner, og på rene youth-kampdage helt uden udsættelse. Det er en unaturlig afbrydelse og blev derfor forkastet. Alternativ (b), at forkorte banneret til 4,8 s, blev fravalgt, fordi det samlede banner (W/D/L, headline, konsekvens, Senior-penge) har mere tekst end det gamle enkeltkamp-banner. Accepteret rest: +1 s pr. annonce for en inaktiv spiller, samme antal.
- Klart sagt: det længere banner ændrer timingen ud over den gamle adfærd. Normalt med 1 s. Hos en aktiv spiller kan den ene ekstra sekund få et enkelt interstitial til at ramme næste serie af tryk, og så venter ≥4 s-tomgangsreglen på næste pause (målt op til 40 s). Antallet er det samme. Ingen annoncer midt i oversigten eller mellem resultater (banneret udsætter altid).

## Skalerbart holdoverblik (Squad › Team view)

- De fem afdelinger som sammenklappelige sektioner; overskriften viser antal hold og spillere. Den valgte afdeling er åben, resten lukket.
- En åben afdeling viser A–C-stigeholdene direkte: holdnavn fremtrædende + rolle-chip (A/B/C) + division og placering + spillere/format. Tryk på holdet viser truppen (ligaens fordeling, starter/bench), "›" åbner holdsiden. Spillere uden hold står under "Training squad".
- Alle øvrige hold ligger i en indlejret, lukket "Development League"-sektion med antal og opsummering (fx "3 group leaders" eller "best: 2nd in its group"); åbnet vises 20 ad gangen ("Show 20 more").
- Permanente navne: `teamIdentity()` i `views.ts` er det eneste sted, navn og rolle bestemmes. I dag er navnet "Youth A" og rollen bogstavet (pladsholder); når core lander permanente navne, ændres kun den funktion.
- "Train <hold>" (som før L1: samme CostBtn, pris og handling) står på hvert foldet-ud hold, både A–C og Development-hold; checken bekræfter, at handlingen rammer præcis holdets spillere for alle hold ved 5–100 hold.
- Valgt spiller i Team view: kortet åbner lige under spillerens række (også fra en anden afdeling; afdelingen følger med). Screenshot 22.
- Ydelse: `teamOverview()` er memoiseret på (ls, players, config, Senior-division, unlocked) og giver samme reference på tværs af ticks; hver sektion er `React.memo`, og kun en åben sektion får roster-renderen. Lange lister pagineres (20) i stedet for en indlejret FlatList i ScrollView.
- Check (sektion 10 i `league-ui-data.check.ts`) for 5/20/40/60/100 hold: fem sektioner, korrekte hold- og spillertal, A–C først i rolleorden, resten i Development League uden rolle, hvert hold og hver spiller præcis én gang, memo stabil på tværs af ticks, bygget på <60 ms.

Render-tællinger (web-render, harness `measureRenders`: renders efter indlæsning ~3,5 s / ekstra renders i de næste 5 s med game ticks og ingen input):

| Hold | Children | Youth (åben) | Talent | Academy | Senior | Ekstra i 5 s med ticks |
|---|---|---|---|---|---|---|
| 5 | 10 | 10 | 9 | 9 | 9 | 0 i alle sektioner |
| 20 | 12 | 12 | 12 | 12 | 12 | 0 |
| 40 | 11 | 10 | 8 | 8 | 8 | 0 |
| 60 | 7 | 7 | 7 | 6 | 5 | 0 |
| 100 | 3 | 1 | 1 | 1 | 1 | 0 |

(Seneste kørsel; opstartstallene varierer fra kørsel til kørsel med indlæsningstiden – en tidligere kørsel gav 9–13 for alle størrelser.)

Opstartsrenders (1–13) sker under indlæsning (load, offline-afregning, fonts, hydrering) og er ens for alle størrelser; derefter **0 re-renders** pr. tick, også ved 100 hold. Med 100 hold passer den lukkede standardvisning (5 sektioner + Youth A–C + Development-linje) på én skærm (screenshot 20-overview-100-teams).

Nye screenshots: `20-overview-005-teams`, `20-overview-020-teams`, `20-overview-040-teams`, `20-overview-060-teams`, `20-overview-100-teams`, `21-overview-100-dev-open`; `16-mid-squad-team-view` viser nu overblikket med Youth A's trup åbnet. Alle 25 screenshots er lavet igen (0 konsolfejl), inkl. nyt `22-mid-team-view-player-card` (spillerkort under rækken) og `16-mid-squad-team-view` med "Train Youth A".

Seneste verifikation: `pnpm test --require-db` 35 PASS, 0 FAIL, 1 SKIP (league-ui-data 1567 assertions); iOS- og web-export exit 0.
