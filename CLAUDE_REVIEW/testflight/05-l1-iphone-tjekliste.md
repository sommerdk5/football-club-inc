# 05 – L1 ungdomsliga: tjekliste til fysisk iPhone

**Build under test:** release-kandidatens build A (staging), version `____` / build `____`. Den indeholder PR #6, #9, #8, #10, #7 og `claude/league-l1-ui` (`f72b966`, som indeholder `claude/league-l1-core` `878e031` og rettelsen af playoff-prognosen), sammenflettet efter `06-release-candidate-plan.md` §2. Kommer der en endnu nyere L1-UI-head, skrives den her: `________`. *(Kendt pr. 2026-12-03: `claude/league-l1-ui` `e15ee92` med L1 RC-rettelser (D11 = ejerbeslutningen "alle fem små rettelser + robust perf-test uden at skjule rigtige problemer": L1 perf-test, L2 dobbelt walkover, L3 bogstav efter tilbagetrækning, L6 `lsq`-validering, L8 ét milepælsbudskab) samt D12/D1/D2, se `CLAUDE_REVIEW/league-system/12-l1b-ui-status.md` afsnittet "1.2.0 RC-rettelser". Punkterne 6.3a, 7.0d og 10.5 nedenfor forudsætter den.)*
**Opdateret 2026-12-03:** nye afsnit §17 (betalinger i sandbox, PR #7 `3b36889`) og §18 ("Load test save", `claude/test-save-loader` `5d3431d`, kun build A).
**Grundlag:**
- `CLAUDE_REVIEW/league-system/12-l1b-ui-status.md` (L1-UI, inkl. afsnittet "Integration med core L1-finish")
- `09-migrationssikkerhed.md`, `14-milepaele-oekonomi.md`, `15-division1-prioritet.md` (core, på `claude/league-l1-ui`)
- `07`/`08`/`11`/`13` på `claude/league-system-design`
- `CLAUDE_REVIEW/test-results/l1-qa.md` (`claude/l1-qa-candidate`, ældre kandidat) og **`CLAUDE_REVIEW/test-results/l1-qa-final.md`** (`claude/l1-qa-final`, kører stadig; ikke pushet ved skrivningen). Brug altid den nyeste rapport.
- 36 screenshots i `CLAUDE_REVIEW/league-system/screenshots-l1/` (+ `README.md`). Web-render 390×844, **ikke** iOS

**Tester / dato / enhed / iOS:** ________ · Spillets UI er engelsk.

Resultatkolonnen udfyldes med **OK**, **FEJL** (+ screenshot) eller **N/A** (+ begrundelse). Alt står som *Ikke kørt*, indtil det er udført på en fysisk iPhone. Ingen agent har kørt L1 på en iPhone. QA er kun Node/web.

### Status for funktioner, du skal kende før testen (opdateret til `f72b966`)

| Funktion | Status | Hvor testes det |
|---|---|---|
| **Permanente holdnavne** (core `game/league/names.ts`) | **Bygget.** Hvert ungdomshold har et fast navn, fx "Oldwharf Oaks" (fuldt: "Oldwharf Youth Oaks"). Bogstavet A/B/C/Dev er kun en rolle-chip. Navnet gemmes ikke, men afledes af save-seed + hold-id | §7 |
| **Development League-scorer** (core `ls.dr`) | **Bygget.** Rigtige scorer (fx 3–1) i hub, afdelingskort og holdside. Gamle saves uden `ls.dr` viser resultat uden score (aldrig opfundet) | §5 |
| **Ladder Playoff** (`devSwap: 'playoff'`, `devSwapCooldown: 2`) | **Bygget.** Ved sæsonslut spiller afdelingens bedste Development-gruppevinder (ikke i første sæson, ikke i karantæne) én kamp mod klubbens lavest placerede stigehold. Uafgjort afgøres på straffe. Taberen fra stigen skal vente 2 sæsoner | §6 |
| **"Champions – promotion blocked"** og Division 1-regel `capPriority: 'merit'` | **Bygget.** Et oprykkende hold får Division 1-pladsen, og søsterholdet viger. Blokering sker kun, når to egne hold begge rykker op. Reglen er **ikke endelig** (ejerbeslutning, 06 §9) | §7.5–7.6 |
| **Milepæls-udbetalinger** (`milestonePayouts: true`) | **Slået til.** $5 + $10 + $20 + $25 = **$60 i alt, én gang pr. klub**. Fra `e15ee92` (L8): ét budskab, fx "League milestone: first match. $5 added to your cash", uden ekstra "+$5" ved HUD-chippen. Saves fra før ligaen får badges uden penge. Beløbene er markeret *provisional* | §10 |
| **Skalerbart holdoverblik** (Squad › Team view) | **Bygget.** Fem sammenklappelige afdelinger, A–C direkte, resten i en lukket "Development League"-sektion med 20 ad gangen. "Train <hold>" pr. hold er tilbage | §4.8–4.11 |
| **Annoncetiming** | Matchday-banneret (6 s) udsætter en forfalden interstitial, så længe det er synligt. Det giver typisk **+1 s** pr. annonce. **Antallet er uændret** (kun Senior-kampe tæller). Ejeren har accepteret det foreløbigt | §11 |
| **Playoff-prognose** ("if the season ended now") | **Rettet i `f72b966`:** prognosen bruger nu core's egne udvælgelsesregler (`pickChallenger`/`pickHolder`/`projectedLadder`). Målt på 542 rigtige playoffs: **100 %** enighed på sluttabellen, **ca. 88 %** én runde før sæsonslut (resultaterne i sidste runde kan stadig ændre stillingen). Check: `league-playoff-forecast` | §6.2–6.4a |

---

## 0. Forudsætninger

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 0.1 | `02-testflight-tjekliste.md` §0 er OK (staging, iOS 16+, build-nummer) | – | Ikke kørt | |
| 0.2 | Syntetiske saves er klar (early, 10 t, 1.000 t, 60 hold, 100 hold). Se `06-release-candidate-plan.md` §7 | "Load test save" er **bygget** på `claude/test-save-loader` `5d3431d` (`09-load-test-save.md`) med fem indbyggede fixtures, men kun i build A med flaget sat (§18). Uden kortet på More er §6 (playoff), §7.6 og §15 delvist N/A (kun organiske saves) | Ikke kørt | |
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
| 2.0 | Navne i banneret | Banneret bruger de permanente holdnavne (§7) | Ikke kørt | |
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
| 4.4 | Squad › Team view | Holdkortene = ligaens fordeling: holdets permanente navn + rolle-chip, spillere som "starter/bench" og "Training squad · no team yet". Hver spiller står præcis ét sted | Ikke kørt | Screenshot 16 |
| 4.5 | Tryk på et hold → `/team/[id]` | Header (liga/format/div/sæson, placering, point, form, styrke vs. divisionsgennemsnit, spillere, titler, NEXT AMBITION), "Next up", faner Table \| Results \| History | Ikke kørt | Screenshots 08/09 |
| 4.6 | Senior-holdside | Samme layout med Senior-data | Ikke kørt | |
| 4.7 | Back-navigation fra holdside | Tilbage til forrige skærm uden at miste rulleposition (notér) | Ikke kørt | |
| 4.8 | Squad › Team view med mange hold (20/40/60, gerne 100 via syntetisk save) | Fem afdelingssektioner; kun den valgte er åben. Overskriften viser antal hold og spillere. A–C står direkte, resten i en **lukket** "Development League"-sektion med opsummering (fx "3 group leaders"). Med 100 hold passer den lukkede visning på én skærm | Ikke kørt | Screenshots 20-overview-005…100 |
| 4.9 | Åbn Development League-sektionen med > 20 hold | 20 hold vises, derefter "Show 20 more". Ingen frys > ~300 ms ved åbning/lukning | Ikke kørt | Screenshot 21 |
| 4.10 | **Train team:** Fold et hold ud (både et A–C-hold og et Development-hold), tryk "Train <holdnavn>" | Knappen findes på hvert foldet-ud hold. Pris og effekt som før L1 (samme CostBtn). Kun det holds spillere trænes; kassen falder med den viste pris. Knappen er deaktiveret, når man ikke har råd | Ikke kørt | Screenshot 16 |
| 4.11 | Tryk på en spiller i Team view | Spillerkortet åbner lige under spillerens række, også når spilleren er i en anden afdeling | Ikke kørt | Screenshot 22 |

## 5. Development League

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 5.1 | Afdeling med > 3 hold (A–C i stigen, D+ i Development) | Afdelingskortet har en kompakt, udfoldelig "Development League"-sektion | Ikke kørt | Screenshot 12 |
| 5.2 | Development-rækker (ny klub eller save lavet med denne build) | Én række pr. Development-hold med **rigtig score** (fx "3–1") og modstander, Dev-chip og gruppeplacering. Ingen zoner. Tæller ikke i W/D/L-toppen | Ikke kørt | Screenshot 24 |
| 5.2a | Holdside for et Development-hold → Results | Resultater med score (ikke kun form) | Ikke kørt | Screenshot 25 |
| 5.2b | Hub på en kampdag: summen af mål i Development-rækkerne | Stemmer med scorerne på holdsiden for samme kampdag (ingen dubletter, ingen opfundne tal) | Ikke kørt | |
| 5.2c | Opgraderet save (U) fra en ældre L1-build uden `ls.dr` | Gamle Development-kampe vises **uden** score (resultat fra formen). Nye kampe efter opgraderingen har score. Aldrig en score, der ikke stemmer | Ikke kørt | Normalt N/A: App Store-builden har ingen liga |
| 5.3 | Holdside for et Development-hold → History | Sæsoner som "Development League · 2nd". Gruppesejr som "GROUP WIN" | Ikke kørt | |
| 5.4 | Trophies | Development-gruppesejre står **ikke** i trofæskabet | Ikke kørt | |
| 5.5 | Ingen penge, reklamer eller rekorder fra Development | Kasse og interstitial-tælling ændres ikke af Development-kampe | Ikke kørt | |

## 6. Ladder Playoff og karantæne

Kræver en afdeling, hvor alle stigepladser (A–C) er besat, og mindst ét Development-hold. Playoff spilles kun ved sæsonslut, aldrig i et holds første sæson. Organisk tager det flere sæsoner (en sæson ≈ 50 min aktivt spil). Brug ellers en syntetisk save (06 §7). Kan det ikke nås, så markér *N/A – dækket af `league-careers` §7 + screenshots 26–29b*.

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 6.1 | Squad › afdeling med Development-hold | Kort "Ladder Playoff" med forklaringen "The best Development group winner plays the lowest ladder team once, on neutral ground. A team that loses its ladder place waits 2 seasons …" | Ikke kørt | Screenshot 27 |
| 6.2 | **Prognose:** samme kort midt i sæsonen | Linjen "FIXTURE · <udfordrer> vs <stigehold> · if the season ended now" = bedste Development-gruppeleder mod det lavest placerede stigehold. Notér holdene | Ikke kørt | |
| 6.3 | Spil til sæsonslut | På den kampdag, der afslutter sæsonen: hubben viser kortet "Ladder Playoff · Season N" med score (og "pens", hvis uafgjort). Banneret har en playoff-note. **Én** playoff pr. afdeling | Ikke kørt | Screenshot 26 |
| 6.3a | **Dobbelt walkover (L2, `e15ee92`):** hvis hverken udfordrer eller stigehold kan stille hold ved sæsonslut (sjældent organisk) | Playoff'en spilles **ikke**: teksten er "Ladder Playoff not played: neither <udfordrer> nor <stigehold> could field <format>, so <stigehold> keep the ladder place". 0–0, ingen straffesparkskonkurrence og intet møntkast, stigeholdet beholder pladsen. Enkelt walkover har sin egen tekst ("… beat … on a walkover (… could not field …)") | Ikke kørt | Normalt N/A – dækket af `league-forfeit` §E |
| 6.4 | **Prognose = faktisk playoff:** notér prognosen **efter sidste kampdag i sæsonen er spillet** (sluttabel), og sammenlign med playoff'en i 6.3 | **Altid** samme to hold (100 % i check). Afvigelse = FEJL (+ screenshot af begge tabeller) | Ikke kørt | `f72b966` |
| 6.4a | Notér prognosen **én kampdag før** sæsonslut, og sammenlign med den faktiske playoff | Oftest samme hold (~88 %). En afvigelse er kun OK, hvis sidste runde ændrede gruppevinder eller laveste stigehold (notér stillingen) | Ikke kørt | Ikke-blokerende |
| 6.5 | Vinderens holdside (hvis udfordreren vandt) | Holdet er nu stigehold (rolle-chip A/B/C, "Plays as Youth C this season") i den division, taberen ville have spillet i. Playoff-kort med resultat. History: honour "won the Ladder Playoff"/"took its ladder place" | Ikke kørt | Screenshot 28 |
| 6.6 | Taberens holdside | Holdet er i Development League. Headeren har ⏳-linjen "Can challenge again in 2 seasons". History: "Lost the Ladder Playoff to …" | Ikke kørt | Screenshots 29, 29b |
| 6.7 | **Karantæne:** spil én sæson mere | Linjen viser "… in 1 season". Holdet spiller Development League, men er **ikke** med i prognosen/playoff, selv om det vinder sin gruppe | Ikke kørt | 2-sæsoners cooldown |
| 6.8 | Efter 2 sæsoner | ⏳-linjen er væk. Holdet kan igen være udfordrer | Ikke kørt | |
| 6.9 | Stigeholdet vandt playoff'en | Ingen ændring i stigen. Udfordreren bliver i Development uden karantæne | Ikke kørt | |
| 6.10 | Penge, annoncer | Ingen penge, ingen ekstra interstitial, ingen ekstra banner ud over kampdagens | Ikke kørt | |

## 7. Permanente holdnavne, bogstaver (roller), Division 1 og blocked honour

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 7.0 | **Permanente navne:** Åbn hver afdeling og et par holdsider | Hvert ungdomshold har et fast navn ("Oldwharf Oaks") + rolle-chip (A/B/C/Dev). Holdsiden viser det fulde navn ("Oldwharf Youth Oaks") og "Plays as Youth C this season" / "Development League this season". Ingen to egne hold har samme navn | Ikke kørt | Screenshots 23-* |
| 7.0a | Notér 3 holdnavne. Luk appen helt, og åbn igen. Spil videre over en sæsonstart | Samme hold har **samme** navn (navnet følger hold-id, ikke bogstav). Kun rolle-chippen kan skifte | Ikke kørt | |
| 7.0b | Lange navne på 390 pt (fx "Ashcombe Green Children Pioneers") | Ombrydes på holdsiden. Resultatrækker: kort navn + chip på én linje, modstander afkortes evt. med "…". Header-kicker `DIV n · NAVN` afkorter navnet, aldrig divisionen | Ikke kørt | Kendt: i fuld ligatabel afkortes lange navne med "…" |
| 7.0c | Matchday-banner, VoiceOver og resultatrækker | Bruger det permanente navn (fuldt navn i sætninger/VoiceOver). Ingen "Youth A"-rester | Ikke kørt | |
| 7.0d | **Omdøbte navne (D12, `e15ee92`):** se efter de 24 udskiftede ord | Ingen af de gamle ord forekommer, fx "Elmstead", "Stillwater", "Hearthstone", "… Stags", "… Greens", "… Blues", "… Reds", "… Falcons". I stedet bl.a. "Hollyquay …", "Starlingford …", "… Hedgehogs", "… Rowans" (`names.ts` `REPLACED_WORDS`). Navne uden et fjernet ord er uændrede. Gamle screenshots/notater med de gamle navne er forældede, ikke en fejl | Ikke kørt | Check `league-names` |
| 7.1 | Sæsonstart, hvor B sluttede over A | Rolle-chippen skifter (holdet var B, er nu A); **navnet er uændret**. Holdsiden viser "↺ Was Youth B last season · letters follow the standing" | Ikke kørt | Screenshot 13 |
| 7.2 | History → "Season changes" | Bogstavskiftet med begrundelse | Ikke kørt | Screenshot 14 |
| 7.3 | Holdets historik (titler, sæsoner, honours) | Følger holdet (navn/id), ikke bogstavet. Den "hopper" ikke til det andet hold | Ikke kørt | |
| 7.4 | Åbn en holdside, vent til sæsonstart med bogstavskift, og gå tilbage/frem | Ingen crash, ingen forkert side (ruten bruger id) | Ikke kørt | |
| 7.5 | **Division 1 med 'merit':** et eget hold vinder Div 2, mens et søsterhold er i Div 1 | Det oprykkende hold får Div 1-pladsen. Søsterholdet rykker én division ned, og "Season changes" forklarer det (hvilket hold tog pladsen). Notér, om det føles som "ping-pong" over flere sæsoner (15 §3) | Ikke kørt | Reglen afventer ejerbeslutning (06 §9) |
| 7.6 | **Blocked honour:** to egne hold rykker op til samme division samtidig | History → Honours: "Champions – promotion blocked" i egen stiplet stil. Sæsonrækken: "… · promotion blocked". "Season changes" nævner holdet, der har pladsen | Ikke kørt | Screenshot 30. Sjældent organisk. Ellers N/A – dækket af `league-table`/`league-ui-data` §11 |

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
| 10.5 | **Milepæle, ny klub (enhed N, frisk installation):** notér kassen lige før og efter hver milepæl | Fire milepæle ($5 første kamp, $10 første ligasejr – walkover tæller ikke, $20 hold i to ligaer, $25 første titel), hver **præcis én gang**. Fra `e15ee92` (L8) er der **ét** tydeligt budskab pr. udbetaling, fx "League milestone: first match. $5 added to your cash", og **ingen** ekstra "+$5" ved siden af HUD-chippen. Kassen stiger med præcis beløbet ud over normal indtjening. Toasten er ikke-blokerende og ligger over banneret | Ikke kørt | Screenshot 31. Typisk: $5 efter 5 min, $10 efter 5–35 min, $25 efter 50–150 min, $20 efter 6–18 t (14 §2) |
| 10.6 | Sum | **$60 i alt** pr. klub. "teams in all four youth leagues" giver kun badge ($0) og **ingen** toast | Ikke kørt | |
| 10.7 | Gentagelse: genstart appen lige efter en toast, sæt i baggrunden, gå offline og tilbage, opløs et hold og opret det igen | **Ingen** ny toast og **ingen** ny udbetaling for samme milepæl | Ikke kørt | `league-milestones` beviser ≤ $60 i alle udnyttelsesscenarier |
| 10.8 | Opgraderet save (U) | Milepæle vises som badges **uden** udbetaling og **uden** toast (ligaen oprettet på gammel save) | Ikke kørt | |
| 10.9 | More → "Reset club" (ny klub på samme enhed) | Den nye klub får igen $60 i alt (én gang pr. klub) | Ikke kørt | Kun på enhed K/N, aldrig U |
| 10.10 | Toast og annoncer/banner | Toasten ændrer ikke bannerets 6 s og udløser ingen interstitial. Kommer en walkover-advarsel samtidig, vises milepælen bagefter | Ikke kørt | |

## 11. Annoncer: uændret frekvens, naturlige pauser

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 11.1 | Klub **uden** Senior-liga (kun ungdom), 30 min aktivt spil med samtykke | **0** interstitials. Ungdomskampdage tæller aldrig | Ikke kørt | |
| 11.2 | Klub med Senior: spil 4 Senior-kampe | Én interstitial efter hver **2.** Senior-kamp (som før L1). Kun "Test Ad" | Ikke kørt | |
| 11.3 | Interstitial mens matchday-banneret er synligt | **Aldrig.** En forfalden annonce venter, til banneret (6 s) er væk, og vises ved første naturlige pause derefter (≥ 4 s uden tryk). Den dækker aldrig banneret, resultatlisten eller en toast | Ikke kørt | |
| 11.4 | Stå på League › Matchday i tomgang i 15 min (Senior aktiv). Notér tidspunktet for kampdag og annonce | Interstitials kommer med **samme** frekvens som på andre faner. Typisk **ca. 1 s** senere end før L1 (banner 6 s i stedet for 4,8 s). At kigge på hubben udsætter ikke annoncer | Ikke kørt | `adPolicy.check`: idle 59→59 / 29→29 / 19→19, ekstra forsinkelse maks 1 s |
| 11.4a | Aktivt spil (tryk ofte) i 15 min med Senior | Samme **antal** annoncer som før. En enkelt annonce kan komme senere (venter på næste pause; målt op til 40 s). Det er accepteret foreløbigt af ejeren | Ikke kørt | Notér subjektivt, om annoncen føles som en naturlig pause |
| 11.4b | Rene ungdomskampdage (Senior spiller ikke) | Banneret vises, men der kommer **ingen** interstitial på grund af ungdomskampe | Ikke kørt | |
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
| 13.5 | Milepæle for gammel save | Badges uden penge og uden toast (§10.8) | Ikke kørt | |
| 13.6 | Køb og Remove Ads efter opgradering | Restore bevarer Remove Ads. Shoppen virker med en ny staging-wallet (`02` 1.8) | Ikke kørt | R11 |
| 13.7 | BALANCE_REVISION kører én gang, uafhængigt af L1 | `02` 1.4–1.5 | Ikke kørt | |

## 14. Nedgradering / gammel build

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 14.1 | Efter 13: installér den forrige build (1.1.0, build 6) via TestFlight → "Previous builds" (uden at slette) | Saven indlæses. Ligaen er usynlig og står stille. Resten af spillet fungerer. `ls`/`lsq` og `ls.*`-milepælsflag bevares byte-identisk (`09` §4.1: verificeret for 1.0.1, 1.1.0 og main) | Ikke kørt | Brug **ikke** 1.0.0: den afviser alle 1.1+-saves ("Facilities are invalid") uden at skrive. Det har intet med ligaen at gøre |
| 14.2 | Spil 15 min på den gamle build | Senior-kampe og økonomi som før L1 | Ikke kørt | |
| 14.3 | Installér RC igen | Ligaen fortsætter fra hvor den var. **Ingen** indhentede kampdage for tiden på den gamle build. Ingen dobbelt indhentning. Ingen ny pre-league-backup (nøglen findes). Holdnavne er de samme. **Ingen** ny milepæls-toast eller udbetaling | Ikke kørt | |
| 14.4 | Rebalance ved nedgradering | Økonomien bliver på 1,3/1,35 (ingen tilbage-migrering) | Ikke kørt | |

## 15. Stor save: ydeevne, varme og hukommelse (enhed L)

**Ærligt om målemuligheder:** En TestFlight-build kan ikke profileres med Xcode Instruments (ingen `get-task-allow`). Hukommelse og FPS kan derfor kun måles på en **dev-signeret Release-build** installeret via Xcode. På TestFlight måles subjektivt (hak, varme, batteri) og med "Indstillinger → Batteri". **Der findes ingen 1.000-timers-save i repoet.** QA genererede dem kun midlertidigt (`/var/tmp/fci-qa`). Den skal laves og overføres efter `06-release-candidate-plan.md` §7.

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 15.1 | Indlæs 1.000 t-save (typisk, ~128 KB) | Kold start til spilbar < 3 s på en ældre iPhone (notér tid) | Ikke kørt | Node: parse ~1,8 ms |
| 15.2 | 10 min på Club | Jævn, ingen hak ved sekundskift. Højst lun | Ikke kørt | |
| 15.3 | Kampdag med 1.000 t-save | Intet synligt hak ved kampdagen (Node: ≤ 1,5 ms). Banner vises jævnt | Ikke kørt | |
| 15.4 | Gemning (sker løbende) | Intet periodisk hak ved gemning (AsyncStorage-skrivetid ~128–256 KB er **ikke målt**) | Ikke kørt | R13 |
| 15.5 | 60-holds-save (~256 KB samlet; `ls` 207 KB efter 1.000 t med churn) | Som 15.1–15.4. Notér forskelle. Stressmålet for `ls` er hævet fra 200 til 220 KB (ejerbeslutning afventer, 06 §9). Kan ikke nås i normal økonomi | Ikke kørt | |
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
| 16.9 | VoiceOver på nye L1-elementer: milepæls-toast, rolle-chip, playoff-kort, ⏳-karantænelinje, "Train <hold>", "Show 20 more" | Toasten læses op én gang. Holdet læses med fuldt permanent navn + rolle. Playoff-prognosen læses som "Ladder Playoff fixture if the season ended now: …". Knapper har rolle og pris | Ikke kørt | |

## 17. Betalinger i sandbox (PR #7 `3b36889`, kun staging)

Kilde: `artifacts/club-empire/docs/payments-app-review-and-activation.md` §1–§2 og `CLAUDE_REVIEW/testflight/08-betalinger-raekkefoelge.md` §4 (B11–B12) og §10 (begge på `claude/payments-production-integrity`). Detaljerede købstrin står i `02` §7–§9; her står kun det, der er nyt i fase 2. Brug enhed K (købsenhed), ikke U. Lav købstests med **egen save** aktiv, ikke en test-save (§18, `09-load-test-save.md` §3.5). Ingen af disse punkter er kørt.

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 17.1 | **F-01-isolation:** køb Small på K (build A, staging). **[DRIFT]** `SELECT environment FROM club_empire_shop_wallets WHERE app_user_id = …` på **staging-DB'en** | Kreditten leveres én gang. Wallet'en er bundet `SANDBOX` af serveren (ud fra første verificerede køb, ikke fra klienten). Shoppen viser "Apple Sandbox" og "… Items bought here stay in this test shop wallet and are separate from App Store purchases." | Ikke kørt | Testøkonomi |
| 17.2 | **[DRIFT]** Syntetisk sandbox-event mod en staging-wallet bundet `PRODUCTION` (08 B11) | 200 `ignored`, log `sandbox_event_for_production_wallet`, ingen kredit. Kontanter flyttes aldrig mellem wallets | Ikke kørt | Syntetisk |
| 17.3 | **Remove Ads restore efter geninstallation:** køb Remove Ads på K, slet appen, installér build A igen, tryk "Restore purchases" | Reklamefri igen. RevenueCat viser en `TRANSFER` (`transferred_from` gammelt id, `transferred_to` nyt id). Staging: `adFreeEntitled:true` på den nye wallet (08 B12) | Ikke kørt | Kræver `transfer` i staging-webhooken (13 §5) |
| 17.4 | **Restore på anden enhed** med samme sandbox-konto | Remove Ads følger med. Den første enhed mister server-bonussen, til den selv trykker Restore (kun én ejer ad gangen) | Ikke kørt | |
| 17.5 | **Sponsorbonus højst én gang pr. køber pr. døgn:** hent sponsorbonus på enhed 1, restore på enhed 2 (eller efter geninstallation), og prøv igen samme døgn | Ingen ny bonus samme døgn, uanset wallet/enhed. Cooldown nulstilles ikke af restore | Ikke kørt | Unikt indeks `(purchaser_key, reward_day)` |
| 17.6 | **Staging og produktion adskilt:** under hele testen | Staging-loggen viser enhedens kald; produktionsloggen gør **ikke**. Ingen nye wallets/transaktioner i produktions-DB'en (ejeren tæller skrivebeskyttet, `04` B1). U's v1-token sendes aldrig til staging (`02` 1.8, 9.8) | Ikke kørt | R11 løst (`d57d005`) |
| 17.7 | `GET https://<staging>/api/shop/status` | `schemaReady:true`, `sandboxTestEconomy:true`, `appleProductionPurchasesEnabled:false` | Ikke kørt | Staging har kørt push med 0002-skemaet (11 §8) |
| 17.8 | **1.1.0 efter aktivering (HTTP 426):** kun relevant i fase F mod produktion, ikke i build A | Serveren svarer 426 `update_required` før Apple-arket åbnes (integrationstest ifølge 08 §1). **Hvad 1.1.0 viser brugeren, afventer QA** | N/A i build A | Afventer QA |

## 18. "Load test save" (kun build A)

Kilde: `CLAUDE_REVIEW/testflight/09-load-test-save.md` på `claude/test-save-loader` `5d3431d`. Kortet findes kun, når build A er bygget med `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT=true` **og** en ikke-produktions-`EXPO_PUBLIC_DOMAIN` (13 §2.1). UI'en er **ikke** klikket igennem af nogen endnu (09 §5.1, "Ikke udført").

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 18.1 | More (build A) | Kortet "Test build: load test save" vises over "Danger zone" med **staging-værten** og status | Ikke kørt | Ses kortet ikke: flaget er ikke bagt ind (13 §2.1) |
| 18.2 | Notér kasse, klubnavn og division i egen save. Vælg fixture `early-10min` → Load | Spillet genindlæses med "Testbridge Rovers". Kortet viser, hvilke købsfelter der er fjernet. Ingen offline-udbetaling for importen | Ikke kørt | |
| 18.3 | Gentag med `mid-10h`, `late-1000h`, `teams-60`, `teams-100` | Hver indlæses og spiller en kampdag. Brug dem til §6, §7.6 og §15 | Ikke kørt | 8,6–311,6 KB |
| 18.4 | Indsæt egen JSON i tekstfeltet (AirDrop/Noter → kopiér) | Gyldig save indlæses; ugyldig JSON eller save afvises med besked | Ikke kørt | |
| 18.5 | Mens en test-save er aktiv: Remove Ads, shop og wallet | Remove Ads uændret (kommer fra butikken, ikke saven). Ingen ny wallet eller shop-session fra importen | Ikke kørt | Køb ikke med test-save aktiv |
| 18.6 | "Restore previous save" | Spillet genindlæses med egen save. Kortet viser "previous save verified unchanged". Kasse, klubnavn og division som i 18.2 | Ikke kørt | |
| 18.7 | Gentag 18.2 og læg en ny test-save oven i en aktiv, derefter Restore | Den oprindelige save kommer tilbage uændret | Ikke kørt | |
| 18.8 | **Build B / offentlig build:** More | **Intet** kort "Test build: load test save" (09 §7) | Ikke kørt | Gælder build B, ikke A |

