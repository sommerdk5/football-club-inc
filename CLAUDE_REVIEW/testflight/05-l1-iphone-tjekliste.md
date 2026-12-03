# 05 – L1 ungdomsliga: tjekliste til fysisk iPhone

**Build under test:** release-kandidatens build A (staging), version `____` / build `____`. Den indeholder PR #6, #9, #8, #10, #7, `claude/league-l1-core` (`4b5d8cd`) og `claude/league-l1-ui` (`3fe5be6`), sammenflettet efter `06-release-candidate-plan.md` §2.
**Grundlag:**
- `CLAUDE_REVIEW/league-system/12-l1b-ui-status.md` (L1-UI)
- `09-migrationssikkerhed.md` (core)
- `07`/`08`/`11`/`13` på `claude/league-system-design`
- `CLAUDE_REVIEW/test-results/l1-qa.md` (`claude/l1-qa-candidate`)
- Screenshots i `CLAUDE_REVIEW/league-system/screenshots-l1/` (web-render 390×844, **ikke** iOS)

**Tester / dato / enhed / iOS:** ________ · Spillets UI er engelsk.

Resultatkolonnen udfyldes med **OK**, **FEJL** (+ screenshot) eller **N/A** (+ begrundelse). Alt står som *Ikke kørt*, indtil det er udført på en fysisk iPhone. Ingen agent har kørt L1 på en iPhone. QA er kun Node/web (`l1-qa.md` §10).

### Status for funktioner, du skal kende før testen

| Funktion | Status i `3fe5be6` | Konsekvens for testen |
|---|---|---|
| **Ladder Playoff** (D-gruppevinder mod laveste ligahold, 13-runde5 L1) | **Ikke bygget.** Kun `ladderSwap: 'off'` findes (`game/league/config.ts:63`), og det er en styrkebaseret ombytning, ikke en playoff | §6 er **N/A**, medmindre en senere commit tilføjer den. Trinene står klar |
| **Permanente holdnavne** (13 L6) | **Ikke bygget.** Holdet hedder stadig "Youth A/B/C" (`views.ts:47`). Holdets **id** og historik er stabile, og bogstavet følger placeringen | §7 tester bogstaver efter placering + stabil historik. Permanente navne er N/A |
| **Udbetaling af milepæle** (Ø1, $60, 13 L10) | **Slået fra:** `milestonePayouts: false` (`config.ts:110`, `l1-qa.md` §4). Milepæle vises som CLUB FIRST/badges uden penge | §10 tester "ingen penge" nu og "præcis én gang", hvis ejeren slår L10 til i en separat commit |
| **Development League-scorer** | **Findes ikke i core.** UI'en viser resultat (W/D/L) og gruppeplacering **uden score** (12-status, åbent punkt 1) | §5 forventer **ingen** score. En score, der vises, er en fejl (opfundet tal) |
| **"Champions – promotion blocked"** (13 L4) | Blokeret oprykning registreres som sæsonhændelse med årsag (`SEASON_FLAGS.blocked`) og vises under History → "Season changes". Den præcise L4-tekst er ikke fundet i UI | §7.5 tester det, der findes |

---

## 0. Forudsætninger

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 0.1 | `02-testflight-tjekliste.md` §0 er OK (staging, iOS 16+, build-nummer) | – | Ikke kørt | |
| 0.2 | Syntetiske saves er klar (early, 10 t, 1.000 t, 60 hold). Se `06-release-candidate-plan.md` §7 for, hvordan de kommer ind på enheden | Hvis der **ikke** findes en importvej i builden, er §12 delvist N/A (kun organiske saves) | Ikke kørt | |
| 0.3 | Enheder: **N** (ny klub), **U** (opgradering fra den nuværende App Store-build), **L** (stor save, ældste iPhone med iOS 16+) | – | Ikke kørt | |

## 1. Første kamp efter 5 minutter (ny klub, enhed N)

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 1.1 | Frisk installation, opret klub | HUD viser `MATCHDAY 1 · 5:00` og tæller ned (startklubben har 5 Children og stiller straks Children A, 5v5). Viser HUD `LOCAL LEAGUE x/5`, mangler klubben spillere til første hold | Ikke kørt | Screenshot 02 |
| 1.2 | Kicker under klubnavnet | `CLUB GROUNDS · CHILDREN A · DIV 5`. Notér, om teksten afkortes på 390 pt ("D…" ses i web-renderen) | Ikke kørt | |
| 1.3 | Bliv i appen i 5 aktive minutter | Første kampdag spilles ved 0:00. Matchday-banneret vises (§2) | Ikke kørt | |
| 1.4 | Sæt appen i baggrunden ved 2:30, vent 3 min, og kom tilbage | Nedtællingen fortsætter fra ca. 2:30. **Ingen** kamp er spillet i baggrunden (kun aktiv tid tæller) | Ikke kørt | §11 |
| 1.5 | League-fanen tidligt i spillet | Kun Children A: ingen chips, ingen gruppering, ét resultat, minitabel og kortet "Grow the matchday" | Ikke kørt | Screenshot 01 |
| 1.6 | Senior-ligaen er stadig låst | "SENIOR LEAGUE LOCKED · DIV 20 · 0/11 Senior" som før | Ikke kørt | |

## 2. Matchday-banner

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 2.1 | Kampdag med flere hold | **Ét** banner pr. kampdag: W/D/L-bokse (eller én score ved ét hold), `MATCHDAY n`, headline, konsekvenslinje (højst 2 linjer). Penge vises **kun** for Senior | Ikke kørt | Screenshot 05 |
| 2.2 | Banneret lukker selv | Efter ca. 6 s. Ingen dobbelte bannere for samme kampdag | Ikke kørt | |
| 2.3 | Tryk "All results ›" | League › Matchday åbner på **den** kampdag | Ikke kørt | |
| 2.4 | Kampdag, hvor Senior samtidig har en sæsonbegivenhed (oprykning/titel) | Senior-sæsonbanneret vises. Der vises ikke et kombineret matchday-banner oveni | Ikke kørt | |
| 2.5 | Headline-prioritet | Titel > CLUB FIRST > oprykning > rekord > Senior > største sejr | Ikke kørt | |

## 3. League-hub (Matchday | Trophies) og sammenklapning

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 3.1 | League › Matchday (midtspil, ~10 t-save) | Hero med kick-off-ring, overskrift, "Senior · Division n table ›", afdelingschips med antal, resultater grupperet pr. afdeling, W/D/L-total, pengefod kun for Senior. Teksten "Matches never play while you are away." | Ikke kørt | Screenshot 04 |
| 3.2 | Stor klub (60-holds-save) | Listen er **≤ 12 rækker** sammenklappet. En afdeling med > 8 rækker vises som bedste hold + nyhedsrækker + opsummeringslinje, fx "+12 teams (10 Development) · 7W 3D 2L" | Ikke kørt | Screenshot 11 |
| 3.3 | Tryk på en afdelings opsummering, og tryk igen | Første tryk folder afdelingen ud. Andet tryk åbner Development-listen | Ikke kørt | Screenshot 17 |
| 3.4 | Afdelingschips | Filtrerer listen. Tallene stemmer | Ikke kørt | |
| 3.5 | Lange headlines | Ombrydes, ingen afkortning med "…" i hero | Ikke kørt | |
| 3.6 | Rul i hubben, mens tick kører | Ingen hak. Tabellerne genberegnes ikke hvert sekund (kun ring/pill tikker) | Ikke kørt | `l1-qa.md` §7: 0 renders/tick |

## 4. Afdelingskort (Squad › afdeling) og holdsider

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 4.1 | Squad › Youth | Navy hero "YOUTH LEAGUE · 8v8 · SEASON n", hold/spillere/runde. Hold-fliser med placering, zone-pil, form-chips og "NEXT …"-ambition | Ikke kørt | Screenshot 07 |
| 4.2 | Tabel og minitabel | ≤ 3 hold: segmenteret, ellers chips. Minitabel ± vindue. NEXT-række med vindersandsynlighed | Ikke kørt | |
| 4.3 | "TOP SCORER SO FAR" på afdelingskortet | Navn og mål. Kriteriet står under | Ikke kørt | |
| 4.4 | Squad › Team view | Holdkortene = ligaens fordeling: "Youth A · starter/bench" og "Training squad · no team yet". Hver spiller står præcis ét sted | Ikke kørt | Screenshot 16 |
| 4.5 | Tryk på et hold → `/team/[id]` | Header (liga/format/div/sæson, placering, point, form, styrke vs. divisionsgennemsnit, spillere, titler, NEXT AMBITION), "Next up", faner Table \| Results \| History | Ikke kørt | Screenshots 08/09 |
| 4.6 | Senior-holdside | Samme layout med Senior-data | Ikke kørt | |
| 4.7 | Back-navigation fra holdside | Tilbage til forrige skærm uden at miste rulleposition (notér) | Ikke kørt | |
| 4.8 | Squad › Team view med 40+ hold | Lang liste med kort. Kendt åbent punkt 4 (ingen foldning). Notér ydeevne | Ikke kørt | |

## 5. Development League

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 5.1 | Afdeling med > 3 hold (A–C i stigen, D+ i Development) | Afdelingskortet har en kompakt, udfoldelig "Development League"-sektion | Ikke kørt | Screenshot 12 |
| 5.2 | Development-rækker | Én række pr. Development-hold: W/D/L og gruppeplacering. **Ingen score.** Ingen zoner. Tæller ikke i W/D/L-toppen | Ikke kørt | Score findes ikke i core |
| 5.3 | Holdside for et Development-hold → History | Sæsoner som "Development League · 2nd". Gruppesejr som "GROUP WIN" | Ikke kørt | |
| 5.4 | Trophies | Development-gruppesejre står **ikke** i trofæskabet | Ikke kørt | |
| 5.5 | Ingen penge, reklamer eller rekorder fra Development | Kasse og interstitial-tælling ændres ikke af Development-kampe | Ikke kørt | |

## 6. Ladder Playoff

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 6.0 | Kontrollér, om Ladder Playoff er i builden (release notes / commit) | På `3fe5be6`: **ikke bygget** | Ikke kørt | Hvis ikke: 6.1–6.3 = N/A |
| 6.1 | (Hvis bygget) Sæsonslut: bedste Development-gruppevinder mod klubbens lavest placerede ligahold | Én playoff-kamp vises i hub/banner. Vinderen har stigepladsen næste sæson | Ikke kørt | |
| 6.2 | (Hvis bygget) Karantæne | Et hold, der er rykket ned i Development, kan ikke spille playoff de næste 2 sæsoner (13 L2) | Ikke kørt | |
| 6.3 | (Hvis bygget) Ingen penge, reklamer eller ekstra interstitial ved playoff | – | Ikke kørt | |

## 7. Bogstaver efter placering og stabil historik

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 7.1 | Sæsonstart, hvor B sluttede over A | Holdet, der var "Youth B", hedder nu "Youth A". Holdsiden viser "↺ Was Youth B last season · letters follow the standing" | Ikke kørt | Screenshot 13 |
| 7.2 | History → "Season changes" | Bogstavskiftet med begrundelse | Ikke kørt | Screenshot 14 |
| 7.3 | Holdets historik (titler, sæsoner) | Følger holdet (id), ikke bogstavet. Den "hopper" ikke til det andet hold | Ikke kørt | |
| 7.4 | Åbn en holdside, vent til sæsonstart med bogstavskift, og gå tilbage/frem | Ingen crash, ingen forkert side (ruten bruger id) | Ikke kørt | |
| 7.5 | Blokeret oprykning (B vinder Div 2, mens A er i Div 1) | "Season changes" viser blokeret oprykning og hvilket eget hold, der har pladsen | Ikke kørt | Kan sjældent fremprovokeres. Ellers N/A – dækket af `league-table` |
| 7.6 | Permanente holdnavne | N/A (ikke bygget) | Ikke kørt | |

## 8. Walkover-advarsel

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 8.1 | Hold med færre spillere end formatet (fx Youth B 6/8) | Rødt "WALKOVER RISK · YOUTH B" med 6/8, forklaring "loses 0–3 by walkover. No fines…" og knap "Promote N ready from Children". HUD-pillen har en advarselstrekant | Ikke kørt | Screenshot 10 |
| 8.2 | Promote-all, der efterlader et hold under formatet | Advarslen "Youth B will have 6/8 players – next match is a walkover" vises **før** bekræftelse | Ikke kørt | |
| 8.3 | Promote af én spiller med samme effekt | Samme advarsel | Ikke kørt | |
| 8.4 | Lad kampdagen spille med for få spillere | Resultat 0–3 (walkover). Ingen bøde. Kassen er uændret | Ikke kørt | |

## 9. Karrierer, HOMEGROWN og Top Scorer

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 9.1 | Ny klub (N) efter nogle kampdage: spiller, der rykker Children → Youth | Grøn **HOMEGROWN**-chip og spor "Children → Youth · n apps · m goals" | Ikke kørt | Screenshot 15 |
| 9.2 | Opgraderet save (U): eksisterende spillere | **Aldrig** HOMEGROWN. "Tracked from …" | Ikke kørt | |
| 9.3 | Ny spiller før næste kampdag | "Career tracking starts at the next matchday" | Ikke kørt | |
| 9.4 | Tryk på en spiller | Ét ophold pr. afdeling (første hold, fra sæson, kampe, mål) + sæsonens tal | Ikke kørt | Screenshot 18 |
| 9.5 | Trophies → "Top Scorer of the Season" | Løbende førere pr. afdeling og vindere pr. sæson ("7 goals in 10 matches"). Kriteriet står under ("Most league goals in the season; ties go to fewer matches. League matches only …") | Ikke kørt | Screenshot 06 |
| 9.6 | Senior-mål | Fordeles på de 11 bedste seniorer (kendt tilnærmelse, `l1-qa.md` fund 5). Ikke en fejl | Ikke kørt | |

## 10. CLUB FIRST, badges og milepæle

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 10.1 | Første ligasejr (ny klub) | "CLUB FIRST: …" i hero/banner på **den** kampdag. Vises præcis én gang | Ikke kørt | |
| 10.2 | Trophies → Club goals | Junior Double/Treble/Crown vises låst/oplåst | Ikke kørt | |
| 10.3 | Badges | Titler [1, 5, 25, 100], oprykninger [1, 10, 50, 200], kampe [100, 1.000, 10.000, 50.000], sæsoner [5, 25, 100, 500]. Uden penge | Ikke kørt | |
| 10.4 | Record book | Rekorder inkl. scorer-rekord | Ikke kørt | |
| 10.5 | **Milepæle i denne build (payouts slået fra):** notér kassen før og efter første kamp, første sejr og første titel | Kassen ændres **ikke** af milepæle (kun normal indtjening). Ingen "+$5/+$10/+$20/+$25" fra ligaen | Ikke kørt | `milestonePayouts: false` |
| 10.6 | (Kun hvis L10 er slået til i en separat commit) Ny klub: første kamp, sejr, to ligaer, første titel | Præcis $5 / $10 / $20 / $25 én gang hver (i alt $60). Genstart, offline og genindlæsning giver ingen ekstra udbetaling | Ikke kørt | Ellers N/A |
| 10.7 | (Hvis L10) Opgraderet save (U) | Milepæle vises som badges **uden** udbetaling (A8) | Ikke kørt | Ellers N/A |

## 11. Annoncer: uændret frekvens

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 11.1 | Klub **uden** Senior-liga (kun ungdom), 30 min aktivt spil med samtykke | **0** interstitials. Ungdomskampdage tæller aldrig | Ikke kørt | |
| 11.2 | Klub med Senior: spil 4 Senior-kampe | Én interstitial efter hver **2.** Senior-kamp (som før L1). Kun "Test Ad" | Ikke kørt | |
| 11.3 | Interstitial mens matchday-banneret er synligt | **Aldrig.** Det udsættes, til banneret er væk (≈6 s) + 4 s uden tryk | Ikke kørt | |
| 11.4 | Stå på League › Matchday i tomgang i 15 min (Senior aktiv) | Interstitials kommer med **samme** frekvens som på andre faner, højst ca. 2 s senere (QA-rettelse, 12-status punkt 9). Tidligere fejl: aldrig en annonce på hubben | Ikke kørt | |
| 11.5 | Mens der rulles gennem resultater/holdsider | Ingen interstitial inden for 4 s efter et tryk | Ikke kørt | |
| 11.6 | Stor klub (60 hold) med Senior, 20 min | Samme antal interstitials som en lille klub med samme Senior-kampe | Ikke kørt | |
| 11.7 | Remove Ads-enhed | 0 interstitials | Ikke kørt | |

## 12. Offline

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 12.1 | Notér `MATCHDAY n · m:ss`. Luk appen i 30 min, og åbn | **Samme** n. Nedtællingen fortsætter fra omtrent m:ss. Ingen ungdoms- eller Senior-kampe for fraværet. Offline-opsummeringen nævner ingen kampe | Ikke kørt | |
| 12.2 | Flytilstand, spil 10 min | Kampdage spilles normalt (ligaen er lokal) | Ikke kørt | |
| 12.3 | Stil enhedens ur 1 døgn frem og tilbage | Ingen ekstra kampdage. Kalenderen er rimelig (ingen "100 kampdage indhentet") | Ikke kørt | |

## 13. Opgradering fra den nuværende App Store-save (enhed U)

Før opgradering: screenshots som i `02` §1 + notér antal spillere pr. afdeling, Remove Ads, kontorer, kasse og division.

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 13.1 | Installér RC build A oven på App Store-/TestFlight-builden | Ingen crash, ingen "unreadable save". Kasse, spillere, kontorer, division, ligahistorik (Senior) og Remove Ads er bevaret (`02` 1.1–1.7) | Ikke kørt | |
| 13.2 | Ligaen startes | Eksisterende ungdomshold, der kan stille hold, tilmeldes **straks** i bunddivisionen, sæson 1 (A9/T2). Første kampdag om 5 aktive minutter | Ikke kørt | |
| 13.3 | Pre-league-backup | Skrives én gang under `club-empire/save/v1:pre-league` (`09-migrationssikkerhed.md` §7). **Kan ikke ses på en TestFlight-build.** Verificeret i Node (43/43, `l1-qa.md` §5). Kan kun ses på en dev-signeret build via Xcode → Devices → Download Container | Ikke kørt | Ellers N/A – Node-verificeret |
| 13.4 | Karrierer på eksisterende spillere | "Tracked from …", aldrig HOMEGROWN (§9.2) | Ikke kørt | |
| 13.5 | Milepæle for gammel save | Badges uden penge (§10.5/10.7) | Ikke kørt | |
| 13.6 | Køb og Remove Ads efter opgradering | Restore bevarer Remove Ads. Shoppen virker med en ny staging-wallet (`02` 1.8) | Ikke kørt | R11 |
| 13.7 | BALANCE_REVISION kører én gang, uafhængigt af L1 | `02` 1.4–1.5 | Ikke kørt | |

## 14. Nedgradering / gammel build

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 14.1 | Efter 13: installér den forrige build via TestFlight → "Previous builds" (uden at slette) | Saven indlæses. Ligaen er usynlig og står stille. Resten af spillet fungerer. `ls`/`lsq` bevares som ukendte nøgler (`09` §4) | Ikke kørt | |
| 14.2 | Spil 15 min på den gamle build | Senior-kampe og økonomi som før L1 | Ikke kørt | |
| 14.3 | Installér RC igen | Ligaen fortsætter fra hvor den var. **Ingen** indhentede kampdage for tiden på den gamle build. Ingen dobbelt indhentning. Ingen ny pre-league-backup (nøglen findes) | Ikke kørt | |
| 14.4 | Rebalance ved nedgradering | Økonomien bliver på 1,3/1,35 (ingen tilbage-migrering) | Ikke kørt | |

## 15. Stor save: ydeevne, varme og hukommelse (enhed L)

**Ærligt om målemuligheder:** En TestFlight-build kan ikke profileres med Xcode Instruments (ingen `get-task-allow`). Hukommelse og FPS kan derfor kun måles på en **dev-signeret Release-build** installeret via Xcode. På TestFlight måles subjektivt (hak, varme, batteri) og med "Indstillinger → Batteri". **Der findes ingen 1.000-timers-save i repoet.** QA genererede dem kun midlertidigt (`/var/tmp/fci-qa`). Den skal laves og overføres efter `06-release-candidate-plan.md` §7.

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 15.1 | Indlæs 1.000 t-save (typisk, ~128 KB) | Kold start til spilbar < 3 s på en ældre iPhone (notér tid) | Ikke kørt | Node: parse ~1,8 ms |
| 15.2 | 10 min på Club | Jævn, ingen hak ved sekundskift. Højst lun | Ikke kørt | |
| 15.3 | Kampdag med 1.000 t-save | Intet synligt hak ved kampdagen (Node: ≤ 1,5 ms). Banner vises jævnt | Ikke kørt | |
| 15.4 | Gemning (sker løbende) | Intet periodisk hak ved gemning (AsyncStorage-skrivetid ~128–256 KB er **ikke målt**) | Ikke kørt | R13 |
| 15.5 | 60-holds-save (~256 KB) | Som 15.1–15.4. Notér forskelle. Kendt: over 200 KB-stressmålet, men kan ikke nås i normal økonomi | Ikke kørt | |
| 15.6 | (Dev-signeret Release-build) Instruments → Allocations/Leaks og Core Animation | Hukommelse stabil over 10 min (ingen vækst pr. kampdag). FPS ~60/120 | Ikke kørt | |
| 15.7 | 30 min med 60-holds-save, skærm tændt | Notér temperatur og batteri-% sammenlignet med en lille save | Ikke kørt | |
| 15.8 | Faneskift (Club ↔ League ↔ Squad › Academy) med 60 hold | Ingen frys > ~300 ms | Ikke kørt | |

## 16. VoiceOver og Dynamic Type

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 16.1 | VoiceOver på resultatrækker | Én sætning pr. række (hold, modstander, score, resultat, placering) | Ikke kørt | |
| 16.2 | Form-chips | Læses som ét element ("W W D" e.l.), ikke tre | Ikke kørt | |
| 16.3 | Afdelingschips, opsummeringslinjer, faner (Matchday/Trophies, Table/Results/History) | Rolle (knap/fane), valgt-tilstand og udvidet/sammenfoldet annonceres | Ikke kørt | |
| 16.4 | Touch-mål | Alle knapper/chips kan rammes (44 pt, chips 36 pt + hitSlop) | Ikke kørt | |
| 16.5 | Matchday-banner med VoiceOver | Banneret annonceres, og "All results ›" kan nås, før det lukker efter 6 s. Notér, om 6 s er for kort med VoiceOver | Ikke kørt | |
| 16.6 | Største Dynamic Type | Hub-hero, banner, hold-fliser, walkover-kort og tabel kan læses uden at skjule knapper. HUD-pill og kicker afkortes acceptabelt | Ikke kørt | Ikke testet af nogen endnu |
| 16.7 | Reducer bevægelse | Kick-off-ring og banner uden forstyrrende animation | Ikke kørt | |
| 16.8 | Kontrast i lys/mørk tilstand | W/D/L-chips, grønne små tekster og røde advarsler er læsbare (AA målt i web) | Ikke kørt | |
