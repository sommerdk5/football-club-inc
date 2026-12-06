# 32 – TF-B på fysisk iPhone: kun det nye siden TF-A

**Til:** ejeren (og testeren). **Build:** TF-B **2.0.0 (9)**, profil `tf-a` (staging `fci-staging.replit.app`, Apple sandbox, test-annoncer, "Load test save"). Bygges og uploades efter [31](31-tf-b-hjemme.md).
**Hvorfor:** alt, der er ændret efter TF-A (2.0.0 (8), `77794eb`), skal være set på en fysisk iPhone før lancering. Denne side dækker **kun** det nye. TF-A-planen ([30](30-tf-a-hjemme.md) §7, [22](22-iphone-testplan.md)) gentages ikke; R1–R4 til sidst er en kort regression.

**Sådan udfyldes:** sæt kryds i **OK** eller **Fejl** for hver række. Ved Fejl: screenshot + klokkeslæt + hvad du gjorde lige før, i kolonnen "Note". Én Fejl i en række markeret **(P0)** = TF-B er ikke klar til lancering; resten kan accepteres med forbehold efter ejerbeslutning.

**Enheder:** **U** = din egen iPhone med din rigtige save (opdateret fra TF-A). **S** = en lille iPhone (iPhone SE eller den mindste du har) til skærmhøjde-tests; kan være U, hvis den er lille. **K** = enheden til sandbox-køb (en anden enhed eller sandbox-konto, **ikke** U).

**Test-saves** ("Load test save", se [09](09-load-test-save.md) §2): Indstillinger (tandhjul) → kortet **"Test build: load test save"** → vælg save → **Load**. Din egen save tages backup af og røres ikke. Tilbage til din egen: samme kort → **"Restore previous save"** (kortet skal vise "previous save verified unchanged"). **Lav aldrig køb, mens en test-save er aktiv** (09 §3.5).

| Test-save | Brug her |
|---|---|
| `teams-60` / `teams-100` ("60/100 youth teams + Senior") | Division 20, runde 6 af 12, 6 sejre: sæsonafslutning med **oprykning** efter ca. 6 kampdage (ca. 30 aktive min) |
| `late-1000h` ("Late game (1,000 h)") | Division 2, runde 1, høj indtjening: sæsonafslutning efter ca. 11 kampdage (ca. 55 min), sandsynligvis **lille præmie (nedtonet)** og **pensioneringer**; evt. oprykning til Division 1 |
| `early-10min` ("Early game (10 min)") | Lav indtjening: Shop-gulvsatsen ("at min. passive rate") |
| `mid-10h` ("Mid game (10 h)") | Almindelig Shop-tekst og kort med flere grunde |

Kampdage kommer hvert 5. **aktive** minut (appen åben i forgrunden). Lad telefonen ligge med appen åben og skærmlås slået fra (Indstillinger → Skærm og lysstyrke → Autolås → Aldrig) under ventetiden.

---

## 1. Sæsonbanner (`ui.seasonBanner`)

Banneret vises øverst, når sidste kampdag i sæsonen er spillet. Tag screenshot af **hvert** banner, du ser.

| # | Hvad | OK når | OK | Fejl | Note |
|---|---|---|---|---|---|
| 1.1 (P0) | **Oprykning**: load `teams-60`, vent til runde 12 er spillet | Overlinje **PROMOTED**, stor linje "Promoted to Division 19!", ikon med pil op. Under: "Prize $…" først, så "Season 1 finished: 1st" | ☐ | ☐ | |
| 1.2 (P0) | **Pensioneringer slår ikke resultatet**: samme eller `late-1000h`-banner, hvis en spiller går på pension | Resultatet (PROMOTED / SEASON COMPLETE) er stadig det store budskab. Pensioneringen står på en **nedtonet** linje: "Ann retired", "Ann and Bo retired" eller "3 players retired". Aldrig et banner, der kun siger "X retired" | ☐ | ☐ | |
| 1.3 | **Sidste kamp**: samme banner | Den nedtonede linje har "Last match: …" (resultatet af sæsonens sidste kamp) | ☐ | ☐ | |
| 1.4 | **Lille præmie nedtonet**: `late-1000h` til sæsonafslutning | Er præmien under 1 % af sidste kampdags netto: "Prize $…" står **først på den nedtonede linje**, ikke på hovedlinjen. Den er synlig (aldrig skjult). Er præmien stor: den står på hovedlinjen (også OK; notér hvilken) | ☐ | ☐ | |
| 1.5 | **Nedrykning** (kun hvis det sker for dig; kan ikke fremtvinges) | Overlinje **SEASON OVER**, "Relegated to Division …", ikon med pil ned, "regroup and bounce back" på linjen under. Ikke hændt: skriv "ikke set" | ☐ | ☐ | |
| 1.6 | **Mesterskab** (kun hvis nået: 1.-plads i Division 1, fx `late-1000h` efter oprykning + en hel sæson, ca. 2 timer) | Overlinje **CHAMPIONS**, "Division 1 champions!", pokal-ikon, guld-præg. Ikke nået: skriv "ikke set" (dækket af automatiske checks) | ☐ | ☐ | |
| 1.7 | **Almindelig sæson** (midt i tabellen, fx `mid-10h` eller din egen save) | Overlinje **SEASON COMPLETE**, "Staying in Division …" | ☐ | ☐ | |
| 1.8 | **Reduce Motion**: Indstillinger → Tilgængelighed → Bevægelse → **Reducer bevægelse** TIL, gentag 1.1 eller 1.7 | Banneret dukker op uden glide-/spring-animation (fader eller står bare), samme tekst. Slå indstillingen fra igen bagefter | ☐ | ☐ | |
| 1.9 | **VoiceOver** (Indstillinger → Tilgængelighed → VoiceOver TIL) ved et banner | VoiceOver læser fx "Promoted. Promoted to Division 19!. Season 1 finished: 1st, prize $…. Last match: …." inkl. præmien (også når den er nedtonet) og evt. pensioneringer | ☐ | ☐ | |
| 1.10 | **iPhone SE / lille skærm** (enhed S) ved et banner, også med stor tekst (Indstillinger → Skærm → Tekststørrelse, et par trin op) | Banneret dækker ikke fanebaren eller Sign/Upgrade-knapperne; præmien er aldrig skåret af (den står først på sin linje) | ☐ | ☐ | |
| 1.11 | Bannerets varighed og annoncer | Banneret forsvinder af sig selv som i TF-A; ingen ekstra annonce eller ekstra vibration ud over TF-A's | ☐ | ☐ | |

## 2. Shop-tekster (`shop.passiveIncomeText`, `shop.playerMessages`)

Åbn Shop ved at trykke på kassebeløbet i HUD'en.

| # | Hvad | OK når | OK | Fejl | Note |
|---|---|---|---|---|---|
| 2.1 (P0) | Pengepakkerne med din egen save eller `mid-10h` | Hver pakke viser "**≈ N min of passive income**" (ikke længere "≈ N min of income"). Beløbene er de samme som i TF-A (sammenlign med screenshot) | ☐ | ☐ | |
| 2.2 | **Gulvsats**: load `early-10min` (lav indtjening), åbn Shop | Mindst én pakke viser "**≈ N min at min. passive rate**" | ☐ | ☐ | |
| 2.3 | VoiceOver på en pakke | Læser "About N minutes of passive income, …" | ☐ | ☐ | |
| 2.4 (P0) | **Ingen udviklerord** i Shop: kig efter beskeder og grå knapper (fx "Review"). Prøv også med **flytilstand TIL**, åbn Shop, og tryk på en pakke | Ingen tekst med "RevenueCat", "webhook", "quote service", "locked … quote", "locked reward service" eller "Test Store". I stedet fx "The shop is temporarily unavailable. Please try again later.", "Cash packs are not available right now." eller "The shop could not load its products. Please try again later." Slå flytilstand fra igen | ☐ | ☐ | |
| 2.5 | Efter 2.4: flytilstand FRA, luk og åbn Shop | Pakkerne og priserne kommer igen; ingen hængende fejlbesked | ☐ | ☐ | |

## 3. Header med langt klubnavn

| # | Hvad | OK når | OK | Fejl | Note |
|---|---|---|---|---|---|
| 3.1 (P0) | Tandhjul → **Club identity** → **Edit**: sæt klubnavnet til et langt navn med 28 tegn, fx `Riverside Athletic Rovers FC` (notér det gamle navn først). Gem. Kig på Club, Squad, League, Business, History | Hele navnet står (ingen "…"); evt. på 2 linjer eller på egen række under divisionen; teksten er ikke mindre end den mindste tekst andre steder; kassebeløbet er helt synligt | ☐ | ☐ | |
| 3.2 | Samme på enhed S (lille skærm) og med større tekst | Som 3.1; intet overlapper tandhjul eller kasse | ☐ | ☐ | |
| 3.3 | Sæt navnet tilbage til det gamle | Navnet er som før | ☐ | ☐ | |

## 4. Kortet på Club (labels, hængelås, +)

| # | Hvad | OK når | OK | Fejl | Note |
|---|---|---|---|---|---|
| 4.1 | Club-fanen, `mid-10h` eller din egen save: zoom helt ud og helt ind (knib), panorér til alle fire kanter | Labels kan læses (ikke mikroskopiske); ingen label er skåret ved kortets kant (fx "l site" eller "+ SoMe" som i produktgennemgangen) | ☐ | ☐ | |
| 4.2 | Låste grunde, når der er zoomet ud | Viser en **hængelås** i stedet for ulæselig tekst | ☐ | ☐ | |
| 4.3 | Ledige pladser (plots) zoomet ud | Viser et **"+"**-mærke; tryk virker som i TF-A | ☐ | ☐ | |
| 4.4 | Bijeksten under en træningsbane ("N training · M coaches") ved kanten | Ikke skåret af | ☐ | ☐ | |

## 5. Auto-signing-baren

Kræver Recruitment Office (Business) og automatisk signering slået til.

| # | Hvad | OK når | OK | Fejl | Note |
|---|---|---|---|---|---|
| 5.1 | Club-fanen, truppen **ikke** fuld | Over/ved "Sign a player" står en lille bar med teksten **"Auto-signing"**, der fyldes over tid | ☐ | ☐ | |
| 5.2 | Truppen **fuld** (Sign-knappen grå, "Squad is at capacity …") | Auto-signing-baren er **væk** (ikke en bar, der står stille på 0) | ☐ | ☐ | |
| 5.3 | VoiceOver på baren | Læser "Automatic signing progress" | ☐ | ☐ | |

## 6. Kampdage efter at appen har været lukket (fix-cal-next)

Notér før hver test: `MATCHDAY n · m:ss` i HUD'en og klokkeslæt.

| # | Hvad | OK når | OK | Fejl | Note |
|---|---|---|---|---|---|
| 6.1 (P0) | Send appen i baggrunden (hjem-knap/swipe op) i **10 min**, åbn igen | Samme `MATCHDAY n`; nedtællingen fortsætter, hvor den slap. **Ingen** stribe af kampe/resultater lige efter åbning. "While you were away" viser kun penge | ☐ | ☐ | |
| 6.2 (P0) | **Tving appen lukket** (app-skifter, swipe op), vent **30–60 min**, åbn igen | Som 6.1: ingen kampe spillet offline, ingen burst af kampdage, ungdomsholdenes kampe (League) heller ikke | ☐ | ☐ | |
| 6.3 | Med `teams-100` (mange ungdomshold): gentag 6.1 | Som 6.1; appen åbner uden mærkbar hængning | ☐ | ☐ | |
| 6.4 | Lad appen stå åben i 15 min | Præcis ca. 3 nye kampdage (én pr. 5 min), både Senior og ungdomshold | ☐ | ☐ | |
| 6.5 | Flytilstand TIL i 10 min med appen lukket, åbn | Ingen kampe spillet; spillet kører videre normalt | ☐ | ☐ | |

---

## Kort regression (det, TF-A testede)

| # | Hvad | OK når | OK | Fejl | Note |
|---|---|---|---|---|---|
| R1 (P0) | Installér TF-B **oven på TF-A** på U (slet ikke appen). Sammenlign med screenshots fra [31](31-tf-b-hjemme.md) trin 0 | Samme klub, navn, division, spillere, kontorer; kasse ≈ som før (+ offline-indtjening, maks 2 t). Ingen "unreadable save". Luk og åbn igen: samme værdier | ☐ | ☐ | |
| R2 (P0) | Sandbox-køb på K (egen save, **ikke** test-save): Shop viser "Apple Sandbox"; køb **Small** | Apple-arket viser "[Environment: Sandbox]"; kreditten kommer præcis én gang. Annullér giver intet. Remove Ads/Restore som i TF-A | ☐ | ☐ | |
| R3 (P0) | Annoncer | Alle annoncer er mærket "Test Ad". Én live-annonce = **STOP** | ☐ | ☐ | |
| R4 | Faner, Undo i Squad, History, stadionkort | Som TF-A ([30](30-tf-a-hjemme.md) §7, punkt 2–4 og 6) | ☐ | ☐ | |
| R5 | Efter test-saves: **Restore previous save** | Kortet viser "previous save verified unchanged"; din klub er tilbage | ☐ | ☐ | |
| R6 | Stabilitet under hele testen | Ingen crash; ellers tid + skærm + hvad du gjorde | ☐ | ☐ | |

**Resultat:** antal OK ___ / Fejl ___ . P0-fejl: ___ . Dato, enhed(er), iOS-version: ___ .
