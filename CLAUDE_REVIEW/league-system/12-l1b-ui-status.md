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

Development League i UI'en (**forældet efter integrationen: core gemmer nu scoren i `ls.dr`, og UI'en viser den; se "Integration med core L1-finish" nederst.** Oprindeligt:) (core lægger resultater i `ls.dsm`, ikke i `recent`): én række pr. Development-hold, resultat fra holdets form, **ingen score** (findes ikke i core; opfindes ikke) og W/D/L lig core-opsummeringen. I sammenfoldet hub foldes Development-holdene ind i afdelingens opsummeringslinje ("+12 teams (10 Development) · 7W 3D 2L"), så en afdeling aldrig fylder mere end to rækker; tryk folder afdelingen ud, og et tryk mere åbner Development-listen. Holdsidens History viser Development-sæsoner som "Development League · 2nd" og gruppesejre som "GROUP WIN". Development-gruppesejre er ikke pokaler i skabet.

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
- Permanente navne: `teamIdentity()` i `views.ts` er det eneste sted, navn og rolle bestemmes. **Integreret:** navnet er nu core's permanente navn ("Oldwharf Oaks"), rollen A/B/C/Dev vises som chip (se "Integration med core L1-finish").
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

## Integration med core L1-finish (claude/league-l1-core 9a51b42, a7fcefe, 878e031)

Merge: `origin/claude/league-l1-core` (878e031) er merget ind i `claude/league-l1-ui` (merge-commit 4c03ebd), derefter UI-commit bbe71d8 og et docs/screenshot-commit. Ingen PR, intet til main, ingen produktions-DB, ingen RevenueCat/AdMob/Apple/EAS-ændringer, ingen ændring af annoncefrekvens eller offline-kampe.

### Konflikter og løsning (begge adfærder bevaret)

| Fil | Konflikt | Løsning |
|---|---|---|
| `game/league/index.ts` | export-linjen fra `./core`: UI tilføjede `type AmbitionContext`, core tilføjede `playoffEligible` | Begge eksporteret i samme linje |
| `game/league-corrupt.check.ts` | imports + slutningen af `storage()`: UI's lsq-junk-test (`preserveLeagueCopies`) mod core's old-build-test (`oldBuild`, `BACKUP_KEY`) | Begge test-blokke beholdt, imports slået sammen |
| `game/league/core.ts` `teamAmbition` | auto-merget uden konflikt | UI's `ctx: AmbitionContext`-argument, 'stay-up', Senior-tekster og "Win the Youth League" er intakte; core's Development-tekster ("…to reach the Ladder Playoff", "(Ladder Playoff from season N)") og uændrede keys er med |
| `game/league/migrate.ts` | auto-merget | UI's lsq-sanering står uændret |

Core-checks efter merge (før UI-ændringer): 33 PASS, 0 FAIL, 1 SKIP; adPolicy-tal uændrede.

### Hvad UI'en nu viser

- **Permanente holdnavne overalt** (core `names.ts`): `teamIdentity(ls, t)` i `views.ts` er stadig det ENESTE sted, der bestemmer navn og rolle: `name` = kort permanent navn ("Oldwharf Oaks"), `full` = med afdeling ("Oldwharf Youth Oaks", til sætninger/banner/VoiceOver), `role` = rolle-chip (A/B/C eller Dev), `slot` = det gamle "Youth A". `teamName(ls, t)` = `teamIdentity(...).full`; alle tidligere `teamName(t)`-kald (resultater, banner, walkover-advarsler, promote-advarsel, rekorder, trofæer, karriere-ophold, sæsonhændelser, Squad-allokering) går nu gennem den. Rækker viser kort navn + `RoleChip`; holdsiden viser det fulde navn stort, header-titlen det korte, og "Plays as Youth C this season"/"Development League this season" under navnet. Tabeller viser eget hold med kort permanent navn i stedet for "Harbourside FC A". Header-kicker: `DIV n · NAVN` (division først, så kun navnet afkortes på smalle skærme).
- **Development-resultater med score** (core `ls.dr`): hub-rækker (også i foldet-ud Development-sektion), afdelingskortets Development-liste (seneste score + modstander pr. hold) og holdsidens Results-fane (ladder `recent` + `dr` flettet). Gamle saves uden `ls.dr` falder tilbage til de score-løse rækker fra formen (aldrig opfundet). Mål pr. matchday = core's `dsm`-mål (check).
- **Ladder Playoff**: `ladderPlayoffView(g, d)` giver (a) fixture "hvis sæsonen sluttede nu" (bedste kvalificerede Development-gruppeleder mod laveste ladder-hold, samme rækkefølge som core), (b) seneste resultat fra `ls.po` med score og evt. straffespark, (c) cooldowns "Can challenge again in N seasons" fra `ClubTeam.cd`. Vises på afdelingskortet (eget "Ladder Playoff"-kort + ⏳-linje på Development-holdet), på holdsiden (⏳-linje i headeren, playoff-kort med fixture/resultat, History: honours + sæsonhændelse "Lost the Ladder Playoff to …"/"took its ladder place"), i hubben på den matchday der afsluttede sæsonen (kort "Ladder Playoff · Season N") og som note i matchday-banneret (`matchdayMoments().playoffs`). Event 7 og flag 256/512 er oversat.
- **Honours** (core `seasonHonours(t)`): History-fanen har et "Honours"-kort, nyeste først; "Champions – promotion blocked" har sin egen stiplede stil, og sæsonrækken siger "… · promotion blocked".
- **Milepæls-toast** (core betaler $60 i alt én gang pr. klub i advance()/act()): `milestonePayoutToast(før, efter, g)` laver "Club milestone: first match · +$5" for nye betalte flag. Den bruger den eksisterende ikke-blokerende toast-kanal (`notify`, `pointerEvents="none"`, placeret over banneret), rører ikke `banner`, bannerets timing eller `InterstitialPacer` (som kun læser `banner`). Ingen toast for flag der fandtes ved indlæsning, for badge-only (liga oprettet på gammel save, $0) eller for $0-milepæle; kommer en walkover-advarsel i samme opdatering, vises milepælen bagefter. League-koden læser stadig aldrig `g.claimed`/`cash` (league-purchase-guarden): flaglisterne gives ind af `GameContext`.
- Uændret: overblikket (5/20/40/60/100 hold), "Train <hold>" pr. hold, ingen nye features ud over ovenstående.

### Verifikation (faktisk kørt)

- `pnpm test --require-db` (DATABASE_URL=postgres://postgres@localhost:5434/heliumdb, isoleret Postgres i /var/tmp/fci-pg2): **35 PASS, 0 FAIL, 1 SKIP** (capture-office-baseline, by design). typecheck PASS, shop-integration PASS, league-ui-data **1716 assertions** (før integrationen 1567; ny sektion 11: navne, playoff, cooldown, honours, Development-scores, toast).
- `check:adPolicy` efter UI-ændringerne: identiske tal med før merge: idle 59→59, 29→29, 19→19; busy 59→59, 29→29, 19→19; ekstra forsinkelse maks 1 s / 40 s / 1 s, gennemsnit 1,00 / 1,47 / 2,07 / 0,68 s.
- `npx expo export --platform ios` og `--platform web`: begge exit 0.
- Screenshots: alle 36 genereret (25 eksisterende + 11 nye), **0 page-fejl og 0 console-errors** (harnessen fanger nu også `console.error`). Render-tællinger i overblikket: opstart 12–14 pr. sektion, **0 ekstra renders i 5 s med ticks** i alle sektioner ved 5/20/40/60/100 hold.
- Visuelt tjekket ved 390 pt: lange navne ("Gorsefield Children Greens", "Ashcombe Green Children Pioneers", "Tannery Row Children Stags") ombrydes på holdsiden i stedet for at blive skåret; resultatrækker viser kort navn + chip på én linje, division/modstander på linjen under (afkortes med … ved lange modstandernavne). Header-kickeren afkorter navnet, aldrig divisionen.

### Nye screenshots

`23-names-longest-team-page`, `23-names-department-tiles`, `24-dev-results-department`, `25-dev-team-results`, `26-playoff-hub-season-end`, `27-playoff-department`, `28-playoff-team-winner`, `29-playoff-team-cooldown`, `29b-playoff-team-cooldown-history`, `30-blocked-honour-history`, `31-milestone-toast`; overblik ved 5/20/40/60/100 hold er genereret igen (`20-overview-*`, `21-overview-100-dev-open`). Liste med beskrivelser: `screenshots-l1/README.md`. Playoff-saves er syntetiske som i `league-careers.check.ts` §7 (devMatch 0,4 kun under opbygningen af savet, så Development-gruppesejre er hyppige); den store klub (`24-…`) har en ægte playoff med standardconfig.

### Åbne punkter fra integrationen

- I den fulde ligatabel (holdsiden) afkortes lange navne med … (både eget hold og puljeklubber) – samme mønster som før, kolonnerne P/W/D/L/GD/Pts har forrang.
- Navnefordeling (core): i mid-game-klubben hedder alle fire A-hold "… Hares"/"Stags" (fx Elmstead Stags, Stillwater Hares, Dovecote Hares, Oldwharf Hares). Ikke en fejl, men den affine mapping giver ofte samme kælenavn for nabo-id'er; ordlisterne er frosne, så kun core kan vurdere det.
- ~~Fixture "if the season ended now" er en UI-projektion af core's regel …~~ Løst, se næste afsnit.

## Ladder Playoff-prognose = core's regler (samme kilde)

Prognosen "if the season ended now" (`views.ladderPlayoffView`) bruger nu core's egne udvælgelsesregler i stedet for en kopi:

- `core.pickChallenger(winners, season)`: bedste berettigede Development-gruppevinder efter point, målforskel, mål, **`ref`** (gruppens styrkereference), laveste id; filtrerer `playoffEligible` og `x === undefined`. Core's `ladderPlayoff` og prognosen kalder samme funktion.
- `core.pickHolder(outs)`: laveste division **efter sæsonafslutningens flytninger**, dårligste placering, højeste id. Prognosen får divisionen fra `core.projectedLadder(ls, cfg, d, clubName)`: core's egen op/nedrykning (`seasonDir`, trukket ud af `endSeason`) + `resolveDivisionCaps` kørt på kopier af holdene; intet i `ls` ændres. Ingen tør-kørsel af hele sæsonafslutningen.
- Core-adfærd uændret: golden-hashes (`game/fixtures/league-golden.json`, 140 matchdays inkl. playoffs) ikke regenereret og `league-determinism` PASS; `adPolicy` tal identiske med før (idle/busy 59→59, 29→29, 19→19).
- Måling: ny `game/league-playoff-forecast.check.ts` (3 devMatch × 6 trupper × 8 seeds × 4 sæsoner, **542 rigtige playoffs**, alle fire ungdomsafdelinger):

| | udfordrer før | holder før | begge før | udfordrer efter | holder efter | begge efter |
|---|---|---|---|---|---|---|
| På sluttabellerne (sidste runde spillet, sæsonen ikke afsluttet) | 100,0 % | 96,5 % | 96,5 % | **100,0 %** | **100,0 %** | **100,0 %** |
| Én runde før sæsonslut (det spilleren ser) | 92,4 % | 89,1 % | 85,1 % | 92,4 % | 92,3 % | 88,2 % |

  Checken kræver 100 % på sluttabellerne og at prognosen findes præcis når core spiller en playoff. `ref`-tiebreaket gav ingen forskel i stikprøven (pointlige gruppevindere med samme målforskel og mål er sjældne); det er dækket af en ren enhedstest af `pickChallenger`.
- Resterende forskel (kun "én runde før"): sidste spillerunde kan ændre tabellerne. Det er forventet ("hvis sæsonen sluttede nu") og ikke en regelforskel.

## 1.2.0 RC-rettelser (QA l1-qa-final, D11/D12/D1/D2)

Ingen ny gameplay. Annoncefrekvens, offline-regler, RevenueCat/AdMob/EAS-config er urørte. `adPolicy`-output er identisk med før.

| Punkt | Rettelse | Regressionstest |
|---|---|---|
| L2 | Dobbelt walkover i Ladder Playoff er nu et ærligt udfald: `PLAYOFF_HOW.noShow`, 0–0, holderen beholder pladsen, ingen møntkast. Tekst: "Ladder Playoff not played: neither … could field 5v5". Enkelt walkover har egen tekst. | `league-forfeit` §E (30 seeds, tvungen dobbelt no-show) og tekster for alle udfald |
| L3 | Et hold, der trækkes tilbage, beholder sit bogstav. Startsæsonen relabeler stille og udsender kun én relabel-hændelse pr. nettoændring. | `league-forfeit` §F (fejler på den gamle kode). QA's `league-props.ts` giver 0 brud. |
| L6 | `lsq` valideres (`quarantineOk`) og trimmes til `quarantineKeep` gyldige kopier. Skrald droppes. Gyldige kopier gemmes altid i storage, før de trimmes. En nøgle med andet indhold får en alternativ nøgle i stedet for at blive overskrevet. | `league-corrupt` L6-blok |
| L8 | Ét tydeligt budskab: "League milestone: first match. $5 added to your cash". Ingen ekstra "+$5" ved siden af HUD-chippen. Annonceadfærd uændret. | `league-ui-data` |
| L1 | Budget-perf måles relativt til en kalibreringsbelastning i samme proces: warm-up, median af N, interleaved runder, bedst af 3, hård øvre grænse. En selvtest kræver, at et 2× langsommere matchday fejler. | `league-budget` (60 hold ≈ 1,33 ms normaliseret; selvtest 2,5–2,7 → FAIL som krævet) |
| M1 | Screenshot-harnessens Metro-config fastlåser react/react-dom/react-native/react-native-web til appens kopi, uanset hvad pnpm hoister. Med hoistet react 19.1.0: før 3/3 hvide sider, efter 0. Harnessen giver nu exit 1 ved fejl. | harness-kørsel |
| L7 | Doc 14 §3.1 er rettet: seed 2 når Division 1 **senere**; 10 værre mod 4 bedre over 48 seeds. | – |
| D12 | 24 ord i `names.ts` er erstattet på stedet (`REPLACED_WORDS` med begrundelse). Navne uden et fjernet ord er uændrede (42,0 %); de øvrige ændres kun i det ene ord. | ny `league-names` (2.000 seeds × 1.200 id'er, unikhed) |
| D1 | Doc 16: merit, top-half og letter målt over 1.000 timer. | – |
| D2 | Det skrøbelige "3 af 6"-balancetjek er erstattet af et bånd over 48 seeds plus blind-autopilot-ækvivalens (doc 14 §6). | `engine` |

**Navneskift (D12):** navneeksemplerne tidligere i dette dokument er forældede, fx "Elmstead Stags", "Stillwater Hares", "Tannery Row Children Stags" og "Gorsefield Children Greens". De hedder nu bl.a. "Hollyquay …", "Starlingford …", "… Hedgehogs" og "… Rowans". Navnefingeraftrykket i `league-careers` er opdateret (364099974 → 3132487911). Golden-ligahashes er uændrede, fordi navne ikke indgår i dem.

**Verifikation (faktisk kørt):**
- `pnpm test --require-db` mod `fci_l1fix` (port 5434): typecheck og alle 35 game-checks PASS. Shop-integration nægter at køre (testen accepterer kun en database ved navn `heliumdb`).
- Derfor er hele suiten også kørt mod en **egen, isoleret** Postgres-klynge (port 5436, database `heliumdb`, `/var/tmp/fci-pg-l1fix`, ingen deling med andre): **37 PASS, 0 FAIL, 1 SKIP** (capture-office-baseline, som er beregnet til at skippe). Shop: 13/13 tests.
- `pnpm typecheck` PASS.
- `npx expo export --platform ios` og `--platform web`: begge exit 0.
- Screenshots: alle 36 er genereret igen, 0 page-fejl og 0 console-errors. Nr. 31 viser den nye toast; 23 og 27 viser de nye navne.
