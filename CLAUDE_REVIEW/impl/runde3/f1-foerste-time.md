# F1 – den første time for en ny spiller (runde 3, spor B)

Status: **Implementeret · Automatisk testet** (headless). Ikke uafhængigt gennemgået, ikke testet på fysisk iPhone, ikke godkendt af ejeren.
Flag: `onboarding.roadFirst` (F1) og `ui.matchdayBanner` (F2), begge default OFF. Gren `claude/r3-onboarding`.

## Metode

- **Headless motor med falsk ur.** `game/onboarding-road.check.ts` opretter en ny klub (`createGame`) og kører motoren sekund for sekund i 60 minutter (`advance(g, 1)`). Der ventes aldrig på rigtig tid. Hvert 30. sekund trykker en scriptet "naiv spiller" på det, den kan se. Måling ved 5, 15, 30 og 60 minutter.
- **Hvad spilleren ser** er modelleret ud fra skærmen. HUD-genvejene er motorens egne `suggestions()`. Dockens venstre knap er OFF: "Sign a player" (grå og død ved fuld trup). ON: "Sign a player" eller "Make room". Næste mål er OFF: intet over folden, fordi guiden ligger under kortet, ca. 1,5 skærmhøjde nede (produktreview billede 02/03). ON: kortet øverst på Club (`nextGoal()`).
- **Personaer.**
  - **A** gentager produktreviewerens script: trykker kun "Train …", "Sign a player" og "+ Coaches". Med flaget ON trykker A også på kortet med næste mål, fordi det står øverst.
  - **B** er "følg det synlige". OFF: første HUD-genvej, som spilleren har råd til, plus dockens knap. ON: knappen i kortet med næste mål plus dockens knap.
  - Begge personaer laver højst 2–4 tryk pr. 30 s.
- **Fastlåst** betyder 10 minutter uden en eneste handling, der lykkes.
- **Døde tryk** er tryk, der ikke gør noget: en grå knap, for lidt kontanter eller en handling, motoren afviser. Med flaget ON står årsagen synligt på kortet eller i knappens tekst. Med flaget OFF kommer kun toasten "… in Business".
- **Ikke gjort: web/Playwright-gennemspilning.** Den fælles brief forbyder Expo-kommandoer, så der er ingen `expo export`, og skærmbilleder er ikke taget. Layout, tekstlængder i docken og Dynamic Type er derfor **ikke visuelt verificeret**. Det skal ses i TF-B på iPhone.

## Før (flag OFF) mod efter (flag ON): 5 / 15 / 30 / 60 min

Afdelinger: C Children, Y Youth, T Talent, A Academy, S Senior (· = låst). "Road" = trin fuldført af 5.

| Kørsel | Min | Spillere | Afd. | Senior | Road | Næste mål (synligt) | Låst / hvorfor | Længste stop (min) | Døde tryk |
|---|---|---|---|---|---|---|---|---|---|
| A-OFF | 5 | 5/5 | C···· | 0 | 2/5 | (intet over folden) · under kortet: Build your Senior stadium | Sign a player grå → toast «… in Business» | 1 | 10 |
| A-OFF | 15 | 5/5 | C···· | 0 | 2/5 | (intet over folden) · under kortet: Build your Senior stadium | Sign a player grå → toast «… in Business» | 10 | 30 |
| A-OFF | 30 | 5/5 | C···· | 0 | 2/5 | (intet over folden) · under kortet: Build your Senior stadium | Sign a player grå → toast «… in Business» | 25 | 60 |
| A-OFF | 60 | 5/5 | C···· | 0 | 2/5 | (intet over folden) · under kortet: Build your Senior stadium | Sign a player grå → toast «… in Business» | 55 | 120 |
| A-ON | 5 | 10/10 | C···· | 0 | 2/5 | Make room for more players | Needs $7.80 more: about 54 s at $8.75/min. | 1 | 4 |
| A-ON | 15 | 13/15 | C···· | 0 | 2/5 | Open Youth | Needs $18.87 more: about 2 min at $11.63/min. | 3 | 18 |
| A-ON | 30 | 24/25 | CYT·· | 0 | 2/5 | Train a Talent player to level 10 | – | 3 | 28 |
| A-ON | 60 | 61/65 | CYTAS | 2 | 2/5 | Senior squad: 2/11 | – | 3 | 29 |
| B-OFF | 5 | 10/10 | C···· | 0 | 1/5 | (intet over folden) · under kortet: Train your first player | Sign a player grå → toast «… in Business» | 1 | 7 |
| B-OFF | 15 | 20/20 | C···· | 0 | 2/5 | (intet over folden) · under kortet: Build your Senior stadium | Sign a player grå → toast «… in Business» | 1 | 21 |
| B-OFF | 30 | 35/40 | C···· | 0 | 2/5 | (intet over folden) · under kortet: Build your Senior stadium | – | 1 | 42 |
| B-OFF | 60 | 60/60 | C···· | 0 | 2/5 | (intet over folden) · under kortet: Build your Senior stadium | Sign a player grå → toast «… in Business» | 1 | 88 |
| B-ON | 5 | 10/10 | C···· | 0 | 2/5 | Make room for more players | Needs $11.62 more: about 2 min at $8.75/min. | 2 | 5 |
| B-ON | 15 | 15/20 | CY··· | 0 | 2/5 | Build Clubhouse level 3 | Needs $18.89 more: about 2 min at $15.30/min. | 3 | 17 |
| B-ON | 30 | 30/30 | CYT·· | 0 | 2/5 | Build Clubhouse level 4 | Needs $31.86 more: about 2 min at $27.95/min. | 3 | 23 |
| B-ON | 60 | 50/50 | CYTA· | 0 | 2/5 | Open Senior | Needs $243 more: about 6 min at $44.65/min. | 3 | 49 |

## Hvad viser kørslerne

1. **Fejlen er genskabt (A-OFF).** Reviewerens spiller står fast på 5/5 spillere og kun Children fra minut 5 til 60. "Sign a player" er grå hele tiden, og toasten peger på Business. Kortet nede under kortet foreslår "Build your Senior stadium" ($150). Det er et mål, der først giver noget, når der findes et Senior-hold, flere timer senere.
2. **Samme tryk med flaget ON (A-ON)** giver aldrig stilstand. Den længste pause er 3 min, og det er ventetid på kontanter med synlig ETA. Spilleren har 10 spillere efter 5 min, Youth og Talent efter 30 min, alle fem afdelinger efter 60 min og de første 2 Senior-spillere. Det skyldes to ting:
   - Dockens døde knap er blevet til "Make room" (motorens eget kapacitetsvalg, samme pris som HUD-chippen).
   - Kortet med næste mål står først på skærmen.
3. **HUD-genvejene alene (B-OFF) fører ikke videre.** Spilleren vokser til 60 spillere, men når aldrig Youth på 60 min. De billige "+ X"/"Sign"-chips er altid til at betale før "Open dept"/"Clubhouse", så de vinder hver gang.
4. **Følg næste mål (B-ON).** Youth åbnes ≈ 12 min, Talent ≈ 26 min og Academy ≈ 40 min. Spilleren sidder aldrig fast, og næste mål er aldrig blokeret af andet end kontanter. Assertion: `blocked === null` i alle målinger. Ved 60 min er målet "Open Senior" ($267) med synlig ETA.
5. **Lang kørsel (`F1_LONG=1`, B-ON):**
   - Senior åbnes ≈ 86 min, stadion bygges ≈ 177 min, og første ligakamp er spillet ≈ 182 min. Derefter skifter målet til "Finish 1st to reach Division 19".
   - Fra 86 til 176 min skiftes der mellem "Promote 1 player" og "Senior squad: n/11".
   - Ventetiderne (fx 40 min på "Open Senior") domineres af, at personaen også trykker på dockens "Make room"/"Sign" og bruger pengene, mens hun sparer op. ETA-linjen regner med, at man sparer, og er derfor for optimistisk for denne persona.

## Ændringer (kun præsentation og navigation)

- **Næste mål øverst** (Club, både RC-skærmen og WP15-skærmen): kicker "ROAD TO LEAGUE FOOTBALL · n/5", fremdriftslinje, målet, én sætning om hvorfor og én knap. Knappen kører en **eksisterende** handling til **eksisterende** pris: træn, skriv kontrakt, udvid kapacitet, byg facilitet, åbn afdeling, forfrem, byg stadion. Eller den åbner en skærm (League eller Stadium). Det er de samme handlinger, som HUD-chips og Business allerede sender.
- **Rækkefølge med flaget ON:** Senior-truppen kommer før stadion. Det er den rækkefølge, `leagueEligibility` selv tjekker i, og stadion giver intet, før der er et Senior-hold. Flag OFF giver RC-listen uændret (testet mod `clubSteps`).
- **Låst handling = hvorfor og hvad låser op.**
  - Synlig linje med lås-ikon, fx "Needs $2.00 more: about 27 s at $4.45/min.". Uden positiv indtægt: "Income is not positive right now: reduce costs in Business.". Ved negativ saldo: "Cash is below $0 …".
  - Ikke-kontant-blokering bruger motorens egen tekst. Den forekom aldrig i kørslerne.
  - Fuld trup: "Squad full: 5/5 places. Coach, balls and kit all limit the squad to 5: raise each one." eller "+ Kit raises the limit to 10.".
- **Docken:** ved fuld trup bliver den grå "Sign a player" til "Make room" (+ X $pris · 5/5 full). Toasten ved for lidt kontanter siger beløb og ETA.
- **Efter Road:** næste stadiontrin (når `club.stadiumStages` er ON), ellers ligamålet ("Finish 1st to reach Division N"). Der er altid ét mål.
- **Uændret:** startbeløb, priser, økonomi, motor, regler, savefelter (ingen nye) og HUD (ui.tsx, spor A1).

## F2 kort (resultatbanner, `ui.matchdayBanner`)

- **Visning:** en kompakt stribe (≈ 48 pt), som ikke kan trykkes (`pointerEvents="none"`). Den er synlig i 3,5 s og viser score, WIN/DRAW/LOSS i både farve og tekst (grøn/grå/rød) og Senior-kampdagens netto (motorens tal). Ungdom viser aldrig penge, som i dag.
- **Reduce Motion:** kun fade (120 ms).
- **Sæsonbanneret vinder.** Et resultat erstatter aldrig et synligt sæsonbanner.
- **Ingen kø.** Ved et hop vises kun det nyeste resultat, og et resultat ældre end 8 s vises aldrig (også efter baggrund).
- **Offline spiller ingen kampe,** så der vises intet ved tilbagekomst. Det er testet med `reconcile` efter 2 t.
- **Banner-state og timer er uændrede (4,8/6/7 s)**, og striben skjuler sig blot tidligere. Annonce-pacing og antallet af annoncer er uændret.
- **Præcisering (review R4):** med flaget ON bliver et resultat, der kommer inden for 7 s efter et sæsonbanner, droppet. Der sker ingen `setBanner`, ingen nulstilling af timeren og ingen haptic. Banner-state slutter derfor med sæson-timeren i stedet for 4,8 s efter resultatet. I det sjældne sammenfald kan en forfalden annonce komme op til ca. 4,8 s tidligere, men stadig først når banneret er lukket og spilleren er inaktiv.
- **Valget er flyttet** ordret fra GameContext til `components/matchdayBanner.ts` og paritetstestet mod den gamle kode på motorstrømme (OFF og ON).

## Ikke verificeret / åbne punkter

- Visuel kontrol (web eller iPhone): tekstlængde i dockens "Make room", Dynamic Type 1,3×, VoiceOver-rækkefølge og striben over docken. Ikke gjort, fordi Expo-kommandoer er forbudt i runde 3.
- **Spørgsmål til ejeren:** må knappen i kortet med næste mål udføre handlingen direkte (som HUD-chippen gør i dag)? Alternativet er kun at navigere til skærmen. Valgt nu: direkte handling, fordi det er det, der fjerner blindgyderne.

## Ejerens regler (godkendelse af F1/F2)

- **"Make room" fjerner aldrig en spiller.** Knappen køber kun kapacitet (`makeRoomAction` = `buy` af en kapacitetsfacilitet). Den sælger, frigiver og nedskalerer ikke, og den flytter ingen spillere. Derfor er der ingen bekræftelsesdialog. Check: `onboarding-road` 4b, på ≈ 240 tilstande.
- **Prisen står på knappen før handlingen.** Knappen ved næste mål viser altid sin pris ("Train · $2.00", "Open Youth · $25.00") eller "· Free" ved forfremmelse. Docken viser prisen i knappens anden linje. Check: `onboarding-road` 4b.
- **HUD-chipsene** (ui.tsx, spor A1) er ikke ændret af spor B. De viser allerede pris eller "+$" under etiketten.

## Review-rettelser (REVIEW-r3-onboarding-5cc6e02)

- **R1:** dockens knap ignorerer tryk i 1 s efter skift mellem "Sign a player" og "Make room" (`dockTapAllowed`). Der er ingen dialog. Tests: Make room sender `buy` af flaskehalsnøglen til samme pris og mærkat som HUD-chippen, plus test af tryk-spærren.
- **R2:** når kassen er under $0 og der er plads, viser kortet signeringen med motorens live-pris, "Sign a player · Free rescue", som docken gør. Gratis handlinger får aldrig låselinjen "below $0". Test: kortets pris = motorens fradrag (0).
- **R3:**
  - Dockens undertekst er forkortet til "+ Coaches $8.00 · 5/5".
  - Kortets detaljelinje er begrænset til 2 linjer.
  - Mærkaten "+ Coaches" er nu ens i HUD, kort og dock.
  - Ikke visuelt genverificeret ved 320 pt.
- **R4:** præciseret ovenfor, i flagbeskrivelsen og i WP04-tabellen.
- **R5:** iPhone-tjek i TF-B.

## Rettelser fra den endelige integrationsreview (71ff7f0)

- **M1:** kortet med næste mål har nu samme tryk-spærre på 1 s som docken. Spærren træder i kraft, hver gang målet eller handlingstypen skifter (`guardSeen`/`goalKey`).
  - Test: et dobbelttryk ved 9/10 skriver kun kontrakt med én spiller; tryk nummer to køber ikke "+ Coaches".
  - Uden spærren køber tryk nummer to en coach, og det demonstrerer testen også.
  - Mutationen "spærre fjernet" fanges af checket.
  - HUD-chipsene (ui.tsx, spor A1) skifter stadig på samme plads ("Sign player" → "+ X"), som i RC 1.2.0. De er ikke ændret her.
- **m1 (erstatter R4-præciseringen ovenfor):**
  - Et resultat, der kommer inden for 7 s efter et sæsonbanner, vises stadig ikke og giver ingen haptic.
  - Banner-timeren genstartes nu som i RC (`bannerUpdate`).
  - Banner-state og dermed annonce-gaten har derfor præcis samme tidsforløb med flaget ON som OFF. Det er testet i 100 ms-trin og mutationstestet.
- **I-6:** når stadionmålkortet (`club.stadiumGoal`) er på Club, foreslår kortet med næste mål aldrig et stadiontrin. Efter Road viser det ligamålet. Begge knapper hedder "Open Stadium". Test: de to kort modsiger aldrig hinanden.

## Rettelser fra delta-reviewen (N2, N-2)

- **N2:** spærrenøglen på kortet med næste mål indeholder nu målet, hele handlingen med mål (facilitet/id) og prisen (`goalKey`).
  - Docken følger samme regel: "Make room" bruger facilitet og pris, og "Sign a player" bruger prisen (`dockKey`).
  - Proben i onboarding-road (4f) kører 20 seeds × 30 min med en spiller, der følger målene, og sammenligner hver render med den forrige.
  - Med den gamle nøgle var 161 af 376 kortskift og 377 af 599 dockskift ubeskyttede. Med den nye nøgle er tallet 0 for både kort og dock.
- **N-2:** "Open Stadium" har nu stort S, men kun hvor flag-ON-stien viser teksten: vejens ON-liste og GroundUpgrade-knappen, når `onboarding.roadFirst` er ON.
  - RC-teksten "Open stadium" er uændret med flaget OFF (RC-`FirstSteps`, clubModel og GroundUpgrade). Det er testet.
