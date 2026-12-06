# TF-A på iPhone – testtjekliste (ca. 1 time)

**Til:** ejeren. **Build:** 2.0.0 (8), profil `tf-a`. Den peger på staging (`fci-staging.replit.app`), bruger Apple sandbox og viser test-annoncer.
**Bygger på:** `claude/release-candidate-1.2.0:CLAUDE_REVIEW/testflight/22-iphone-testplan.md` (P0/P1) og `claude/tfa-build-prep:CLAUDE_REVIEW/testflight/30-tf-a-hjemme.md` (§0 backup, §7 røgtest). Detaljer står der. Denne side er den korte liste til **lancering 10. dec.**
**Kode, siden er tjekket mod:** `claude/batch2-candidate` @ `f8a3bd9`. Den har samme `tf-a`-profil og de samme flag.

**Udfyld hver række:** `[ ] OK` eller `[ ] Fejl`. Ved fejl: tag et screenshot, og skriv klokkeslæt og hvad du gjorde.
**Enheder:** **U** er din egen iPhone med din rigtige Build A-save, som du opgraderer. **N** er en anden iPhone eller en frisk installation, hvis du har en. Køb laves **aldrig** på U (se §5).

---

## 1. Før du installerer (10 min, på U)

| # | Handling | Forventet | Resultat |
|---|---|---|---|
| 1.1 | Indstillinger → [dit navn] → iCloud → iCloud-backup → **Sikkerhedskopiér nu** | "Sidste backup: lige nu". Skriv dato og tid ned. | [ ] OK [ ] Fejl |
| 1.2 | Åbn den nuværende app (Build A, 1.2.0 (7)). **Skriv ned:** klubnavn, kasse (præcist beløb, tryk evt. på det), net/min, division, sæson (Senior "Season N" og ungdomsrunde), antal spillere, antal trofæer/titler og opnåede milepæle, stadion-tribuneniveauer og om Remove Ads er aktiv | Noteret | [ ] OK |
| 1.3 | Tag screenshots af Club, Squad, League (Matchday og Trophies), Business (Stadium, Training ground, Club shop) og More | 7–8 screenshots. De er facit til §2. | [ ] OK |
| 1.4 | Lad appen stå i forgrunden, og tag de sidste screenshots **lige** før opdateringen (kassen stiger hvert sekund) | Klokkeslæt noteret | [ ] OK |
| 1.5 | TestFlight-appen viser **2.0.0 (8)** | Rigtig version og build | [ ] OK [ ] Fejl |

## 2. Opgradering med din rigtige save (10 min, U)

| # | Handling | Forventet | Resultat |
|---|---|---|---|
| 2.1 | TestFlight → **Installér** 2.0.0 (8) oven på Build A. **Slet ikke** appen først | Ingen fejlmeddelelse, ingen "unreadable save" og ingen "newer save"-skærm | [ ] OK [ ] Fejl |
| 2.2 | Åbn appen | Samme klubnavn, division og spillere. Kassen er ≈ som i 1.2 plus offline-indtjening (højst 2 timer) | [ ] OK [ ] Fejl |
| 2.3 | Sammenlign sæson/runde, trofæer/titler og milepæle med 1.2 | **Identiske**. Season-tallet må kun stå som "Pre-season", hvis din Senior-liga ikke er startet | [ ] OK [ ] Fejl |
| 2.4 | Net/min og stadionniveauer | Samme som før opgraderingen | [ ] OK [ ] Fejl |
| 2.5 | Luk appen helt (swipe op), åbn igen. Gør det igen efter 5 min | Samme værdier. Ingen kampdage er spillet, mens appen var lukket | [ ] OK [ ] Fejl |

## 3. Nye skærme (15 min, U)

| # | Handling | Forventet | Resultat |
|---|---|---|---|
| 3.1 | Fanebjælken | **Club · Squad · League · Business · History**. League har et tabel-ikon | [ ] OK [ ] Fejl |
| 3.2 | HUD (toppen) på Club og på en anden fane | Club: klubidentitet og to "piller". Andre faner: kompakt med kasse, net/min under kassen og en kampdagsring. Intet er afskåret | [ ] OK [ ] Fejl |
| 3.3 | Tandhjul i HUD'en | Settings åbner (Club identity, Danger zone; Load test save findes i TF-A). **Intet** "Privacy policy"-kort i TF-A (flaget er OFF med vilje) | [ ] OK [ ] Fejl |
| 3.4 | Club-fanen: stadionkort | Stadiontrin vises med navn (Grass pitch / First stand / Enclosed stadium / Big stadium / Arena, højst trin 5). Tryk på det: fuldskærm åbner og lukker igen | [ ] OK [ ] Fejl |
| 3.5 | Club-fanen: docken i bunden | Knapperne kan trykkes. Matchday-banneret dækker **aldrig** dock-knapperne | [ ] OK [ ] Fejl |
| 3.6 | History-fanen | Trophy Room, Records og Season Archive viser **dine** data. Milepæle, der er klar, kan claimes, og kun én gang | [ ] OK [ ] Fejl |
| 3.7 | Kalender- og sæsontekster (League og History) | "Season N · Youth round x/y" eller "Pre-season …". Ingen "Season 0" og ingen negative tal | [ ] OK [ ] Fejl |
| 3.8 | Tryk på **kassebeløbet** i HUD'en | Shop (Business → Club shop) åbner. Hver pakke viser "≈ N min of income · $…" | [ ] OK [ ] Fejl |
| 3.9 | Sejrschance i League | Vises i ord/trin (5 trin), ikke som procent | [ ] OK [ ] Fejl |
| 3.10 | Squad: vælg flere spillere (flervalg), og sælg eller træn dem | En **Undo**-bar vises i ca. 5 sek. Mens den er synlig, er handlingen **ikke** udført | [ ] OK [ ] Fejl |
| 3.11 | Tryk **Undo** | Intet er sket. Kasse og spillere er uændrede | [ ] OK [ ] Fejl |
| 3.12 | Gentag uden Undo | Udført, når vinduet udløber. Kassen ændres én gang | [ ] OK [ ] Fejl |
| 3.13 | Lav en handling, gå straks til baggrunden og åbn igen | Handlingen er udført og gemt. Den er ikke udført to gange | [ ] OK [ ] Fejl |

## 4. Tilgængelighed (10 min)

| # | Handling | Forventet | Resultat |
|---|---|---|---|
| 4.1 | Indstillinger → Tilgængelighed → Skærm og tekststørrelse → Større tekst → træk til en af de største størrelser. Åbn Club, Squad og Shop | Teksten bliver større. Kassen er mindst lige så stor som før. Ingen tekst er klippet så meget, at den ikke kan læses, og ingen knap er skjult | [ ] OK [ ] Fejl |
| 4.2 | Sæt tekststørrelsen tilbage. Slå **VoiceOver** til (tredobbelt-klik på sideknappen, hvis det er sat op). Swipe gennem **Club** og **Shop** | Hver knap læses med et forståeligt navn. Kassen læses som "Cash …, exactly $…. Opens the Shop". Undo-bar: "… Pending. Undo available …" | [ ] OK [ ] Fejl |
| 4.3 | Slå VoiceOver fra. Tilgængelighed → Bevægelse → **Reducer bevægelse** til. Spil 2 min (kampdag, køb af noget) | Ingen store animationer eller "hop". Spillet virker normalt | [ ] OK [ ] Fejl |

## 5. Køb i sandbox på staging (10 min, **kun N**)

**Hvilken enhed og konto:** brug **N**, ikke U, fordi køb ændrer kassen og Remove Ads gælder hele enheden. En TestFlight-build bruger automatisk Apples sandbox med dit **normale** Apple-ID. Købsarket siger, at du **ikke** bliver opkrævet. Du skal ikke bruge en separat sandbox-konto.
**Har du kun U:** spring §5 over, og skriv det til mig. Køb tester vi så i App Review-kørslen.
**Server (Safari, kun kig):** `https://fci-staging.replit.app/api/shop/status` skal vise `sandboxTestEconomy:true` og `appleProductionPurchasesEnabled:false`.

| # | Handling | Forventet | Resultat |
|---|---|---|---|
| 5.1 | Business → Club shop | Shop viser **"Apple Sandbox"** og 6 produkter med DKK-priser | [ ] OK [ ] Fejl |
| 5.2 | Køb **Small** → "Confirm test purchase" → Apple-arket | Arket nævner sandbox/TestFlight (ingen opkrævning). Skriv kassen ned før og efter: den stiger **præcis én gang** med det viste beløb | [ ] OK [ ] Fejl |
| 5.3 | Start et køb, og tryk **Annullér** i Apple-arket | Intet sker. Ingen kredit | [ ] OK [ ] Fejl |
| 5.4 | Køb **Remove Ads** | Ingen interstitials mere. Sponsor message viser "collect" uden annonce. Ingen club cash for selve købet | [ ] OK [ ] Fejl |
| 5.5 | Slet appen, installér 2.0.0 (8) igen, Shop → **Restore purchases** | Reklamefri igen. Small bliver **ikke** krediteret igen | [ ] OK [ ] Fejl |

## 6. Annoncer (5 min, U, før køb på samme enhed)

| # | Handling | Forventet | Resultat |
|---|---|---|---|
| 6.1 | Første start: Googles samtykkedialog (kun i EU/EØS) | Vises én gang. Vælg selv | [ ] OK [ ] Fejl |
| 6.2 | Shop → Sponsor message | Teksten **"Test ads only. No live ads are enabled in this build."** vises i TF-A (ikke hvis Remove Ads er aktiv). Det er korrekt her. I App Store-buildet er den skjult | [ ] OK [ ] Fejl |
| 6.3 | Se en sponsorannonce, og spil til der har været 2 Senior-kampe | Alle annoncer er mærket **"Test Ad"**. Interstitial kommer højst efter hver 2. Senior-kamp og aldrig mens kampbanneret vises. **Én rigtig (live) annonce = STOP, skriv straks** | [ ] OK [ ] Fejl |
| 6.4 | Ingen upassende annoncer | Indholdet er neutralt (G-niveau) | [ ] OK [ ] Fejl |

## 7. Ydelse og stabilitet (10 min)

| # | Handling | Forventet | Resultat |
|---|---|---|---|
| 7.1 | Luk appen helt. Tag tid fra tryk på ikonet til din klub vises | Under ca. **3 sek.** Skriv tiden ned | [ ] OK [ ] Fejl |
| 7.2 | Lang session: lad appen køre 20–30 min i forgrunden (skærmen tændt), og skift fane ind imellem | Ingen crash og ingen hak ved sekundskift og kampdag. Faneskift føles øjeblikkeligt. Notér batteri-% før og efter | [ ] OK [ ] Fejl |
| 7.3 | Gå til hjemskærmen i 2 min, og kom tilbage. Gentag 3 gange | Fortsætter, hvor du slap. "While you were away" ved længere pauser. Ingen dobbeltkreditering | [ ] OK [ ] Fejl |
| 7.4 | **Dræb under gem:** køb en facilitet (eller sælg en spiller uden Undo), og swipe appen væk inden for 1 sek. Åbn igen. Gør det 3 gange | Saven åbner hver gang. Handlingen er enten sket helt eller slet ikke. Kassen er ikke trukket uden at du har fået tingen | [ ] OK [ ] Fejl |
| 7.5 | Crashes i hele testen | 0. Ved crash: tid, skærm og hvad du gjorde (TestFlight → "Send feedback" efter crash) | [ ] OK [ ] Fejl |

## 8. Læsbarhed af Big Shoulders (A-DS-12, 5 min)

Store tal (kassen og store beløb) bruger den nye skrift Big Shoulders, og beløb vises med 4 cifre (fx $1.234M). A-DS-12 kræver en test på rigtige iPhones i dagslys, før skriften låses.

| # | Handling | Forventet | Resultat |
|---|---|---|---|
| 8.1 | Udendørs eller ved vinduet i dagslys, med normal tekststørrelse: læs kassen i HUD'en og de store beløb på Club, Business og Shop | Tallene kan læses i første forsøg. 1/7 og 3/8 kan ikke forveksles | [ ] OK [ ] Fejl |
| 8.2 | Se kassen tælle op i 30 sek. | Den "hopper" ikke så meget, at den bliver svær at læse | [ ] OK [ ] Fejl |
| 8.3 | Din dom: skriften er **god / acceptabel / skal skiftes**. Skriv iPhone-modellen | Noteret | [ ] |

---

## Hvad du sender mig

1. **Model og iOS** for U (og N), samt dato og tid for testen.
2. Dine **noter fra 1.2** (før) og de samme tal **efter** opgraderingen (2.2–2.4).
3. Screenshots: før/efter fra §1 og §2, Shop med "≈ N min" (3.8), History (3.6), stadionkort (3.4), "Test ads only" og en "Test Ad" (6.2–6.3), og købet med kassen før og efter (5.2).
4. Tal: koldstart i sek. (7.1) og batteri-% før/efter (7.2).
5. Big Shoulders-dommen (8.3).
6. **Alle "Fejl"** med nummer, klokkeslæt, screenshot og hvad du gjorde. Skriv også de rækker, du sprang over, og hvorfor.

**Gennemført her (ingen iPhone):** skærmtekster, flag og forventninger er læst i koden på `claude/batch2-candidate` @ `f8a3bd9`. **Intet er testet på en enhed.** Antagelse: TestFlight bevarer data, når appen installeres oven på Build A (samme bundle-id, Apples normale adfærd).
