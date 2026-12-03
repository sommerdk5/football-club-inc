# 02 – TestFlight-tjekliste (build A: isoleret, staging)

**Build under test:** version `____` / build `____` (udfyldes; se `01-build-konfiguration.md` §1). Release-kandidaten indeholder PR #6, #9, #8, #10 og #7 samt L1 (ungdomsliga), sammenflettet efter `06-release-candidate-plan.md` §2. Denne tjekliste dækker de fem PR'er. **L1 testes med `05-l1-iphone-tjekliste.md`** på samme build. Begge skal udfyldes til Gate 2.

> **Opdateret 2026-12-03 (runde 2):** PR #7 `238e840` har nu shop-sessioner pr. domæne (1.8, 9.8, 12.1), `cancel_reason`-filter (ny §8.7) og refusionsmisbrugs-flag løsning C (§8.5). L1 berører opgradering (pre-league-backup), annoncer og ydeevne. Krydshenvisninger står ved de berørte punkter.
>
> **Opdateret 2026-12-03 (runde 3):** PR #7 `d57d005` (R11/D5) og `3b36889` (fase 2): kun produktions-origin `club-empire.replit.app` overtager v1-sessionen, og hver build har én session pr. store-miljø (TestFlight = sandbox-slot). 1.8, 9.8 og 12.1 er rettet efter `CLAUDE_REVIEW/testflight/08-betalinger-raekkefoelge.md` §10 (på `claude/payments-production-integrity`). §8.6 er skrevet om efter fase 2 (08 B11).
**Backend:** staging `https://________/api` (aldrig `club-empire.replit.app`). Se `03-testmiljoe-og-data.md`.
**Tester / dato:** ________ · **Spillets UI er engelsk.** Knap- og teksthenvisninger nedenfor er derfor de engelske strenge.

Resultatkolonnen udfyldes med **OK**, **FEJL** (+ note/screenshot) eller **N/A**. Alle punkter står som *Ikke kørt*, indtil de er udført på en fysisk iPhone.

## 0. Forudsætninger og enheder

| Enhed | Formål | Krav |
|---|---|---|
| **U** ("upgrade") | Opgradering med eksisterende save, tilladelser, rebalance, ingen køb | Har den nuværende App Store-/TestFlight-build installeret med en **rigtig, igangværende save** (gerne Division ≤ 15) og evt. Remove Ads. **Køb ikke på denne enhed.** Se R11. |
| **K** ("køb") | Sandbox-køb, refusion, ShopSync | **Frisk installation** af build A, så der ikke findes en tidligere shop-session. Sandbox-Apple-ID (App Store Connect → Users and Access → Sandbox) er logget ind under Indstillinger → App Store → Sandbox-konto. iOS 16+. |
| **L** ("large") | Ydeevne med stor save | Den ældste tilgængelige iPhone med iOS 16+, gerne en med en **sen** save (sæson 25+, mange spillere og kontorer). U kan bruges, hvis den har en stor save. Syntetiske 1.000 t-/60-holds-saves: se `06-release-candidate-plan.md` §7 og `05` §15 (ingen importvej i TestFlight i dag). |

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 0.1 | Bekræft build-nummer i TestFlight-appen | Matcher den uploadede build | Ikke kørt | |
| 0.2 | Bekræft iOS-version på alle enheder | ≥ 16.0. Under 16 er shoppen `disabled` og annoncerne demo (`AppleStoreEnvironmentModule.swift:9-11`) | Ikke kørt | |
| 0.3 | `GET https://<staging>/api/shop/status` (browser/curl) | `schemaReady:true`, `webhookConfigured:true`, `appleProductionPurchasesEnabled:false`, `sandboxCreditsAccepted:true` | Ikke kørt | |
| 0.4 | Driftsansvarlig følger staging-loggen live under hele testen | Logadgang virker | Ikke kørt | |

---

## 1. Installation og opgradering med eksisterende save (enhed U)

**Før opgradering**, på den gamle build: tag screenshots af Club (kasse, spillere x/y, division), Finances and matchday ("Show": netto/min, indtægt, udgift), League (division, sæson, tabelplacering), Business (pris på næste tribune/facilitet og ejede kontorer), Shop (Remove Ads-status) og More. Notér, om annoncer vises (har enheden Remove Ads?).

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 1.1 | Installér build A **oven på** den gamle build via TestFlight (slet **ikke** appen) | Installationen lykkes. Appen starter uden crash eller "unreadable save"-dialog | Ikke kørt | |
| 1.2 | Sammenlign Club/League med screenshots | Samme klubnavn, kasse (± indtjening i mellemtiden, inkl. offline-afregning op til 2 t), samme spillere, division, sæson og ligahistorik | Ikke kørt | |
| 1.3 | Business → kontorer | Alle tidligere købte kontorer står stadig som ejede. Ingen kontorer er tabt | Ikke kørt | |
| 1.4 | **BALANCE_REVISION-migrering:** sammenlign netto/min og prisen på næste tribune med screenshots | Hvis klubben er i Division < 20: matchdag-, sponsor-, SoMe- og præmieindtægter er **lavere**. Tribune- og facilitetspriser er **lavere**. Løn, træning og kontingent er uændrede. Størrelsesorden: se `docs/economy-rebalance-1.2.md` §4. I Division 20 ændrer kun priserne sig (moneyMult 1,3^0 = 1). Kasse, spillere og fans ændres **ikke** i selve migreringen | Ikke kørt | |
| 1.5 | **Migrering kun én gang:** notér netto/min og tribunepris. Tving appen til at lukke (swipe op), og åbn igen. Gentag efter 5 minutter | Værdierne er de samme som i 1.4 (bortset fra normal spilprogression). Ingen yderligere fald | Ikke kørt | |
| 1.6 | Offline-opsummering ved første start efter opgradering | Normal "while you were away"-opsummering. Hvis klubben havde negativ netto: linjen "Offline costs never push cash below zero: $X was waived." kan forekomme (PR #9) | Ikke kørt | |
| 1.7 | Remove Ads (hvis købt på den gamle build) | Ingen interstitials efter senior-kampe. Shop viser ad-free som ejet. Efter "Restore purchases" er den stadig aktiv | Ikke kørt | |
| 1.8 | Shop åbnes på U | (PR #7 `d57d005`/`3b36889`) Build A **overtager ikke** v1-sessionen. Kun `club-empire.replit.app` gør det (`LEGACY_SHOP_SESSION_ORIGINS`). Når shoppen åbnes, oprettes **én** ny staging-wallet, og shoppen virker normalt (Apple Sandbox, priser). Staging-loggen viser **ingen** 401 for U's gamle token, fordi det aldrig sendes. Ingen fejltekst ud over evt. et kort "loading". Staging-DB: præcis én ny wallet for U. Restore bevarer Remove Ads. **Køb ikke på U** (scenariet holdes rent) | Ikke kørt | R11 løst i koden (08 §10) |
| 1.9 | (Valgfri, med L1 se også `05` §14) Installér den forrige build igen via TestFlight → "Previous builds", **uden** at slette appen | Saven indlæses (gammel kode tolererer de nye felter `balanceRevision`/`rescueRecruitAt`). Økonomien forbliver 1,3/1,35, fordi der ikke er nogen tilbage-migrering. Ingen crash. *Forventning ud fra kode, ikke verificeret* | Ikke kørt | |
| 1.10 | Geninstallér build A efter 1.9 | Saven indlæses, og migreringen kører ikke igen (`balanceRevision` er allerede 1) | Ikke kørt | |

## 2. Tilladelser (PR #6) – enhed U og K

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 2.1 | Første start på frisk installation (K) og brug af alle faner i 5 min | **Ingen** systemprompt om lokation, kamera, mikrofon, fotos eller bevægelse. Den eneste forventede prompt er Googles UMP-samtykkeformular (i EU/DK), som er en webformular og ikke en iOS-tilladelse. Der er heller ingen ATT-prompt | Ikke kørt | |
| 2.2 | iOS Indstillinger → Football Club Inc | Ingen rækker for Lokalitet, Kamera, Mikrofon, Fotos eller Bevægelse. Forventet: evt. Baggrundsopdatering, Mobildata, Notifikationer (hvis relevant) | Ikke kørt | |
| 2.3 | Indstillinger → Anonymitet og sikkerhed → Lokalitetstjenester | Appen er ikke på listen | Ikke kørt | |
| 2.4 | Indstillinger → Anonymitet og sikkerhed → Appens anonymitetsrapport (hvis slået til) efter 10 min brug | Ingen adgang til lokation, kamera, mikrofon eller fotos. Netværksaktivitet kun mod staging-domænet og Google/RevenueCat/Apple-domæner. **Ikke** `club-empire.replit.app` | Ikke kørt | Bekræfter også R1 |

## 3. Ydeevne (PR #8) – enhed L og U

Mål med Xcode Instruments (Core Animation FPS / Time Profiler) via kabel, hvis muligt. Ellers subjektivt med noter. Kør 10 min pr. scenarie.

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 3.1 | Club-fanen åben i 10 min (stor save) | HUD-kasse tæller hvert sekund. Jævn animation, ingen hakken ved sekundskift. FPS ~60 (eller 120 på ProMotion) | Ikke kørt | |
| 3.2 | Samme som 3.1, mål varme og batteri | Enheden bliver højst lun. Batteriforbrug sammenlignes med den gamle build på samme enhed og save, hvis muligt. Forventet lavere eller ens | Ikke kørt | |
| 3.3 | Skift hurtigt mellem alle 5 faner 20 gange | Ingen frys > ~200 ms. Tallene på den nye fane er **aktuelle** med det samme (kasse, kick-off-nedtælling, rekrutteringsbar) | Ikke kørt | PR #8: skjulte faner holdes på pause og indhenter ved fokus |
| 3.4 | Vend tilbage til Club efter 2 min på Business | Grounds-kortet viser ikke "gamle" bygge-pulser/animationer, der afspilles på én gang. Kick-off-uret er korrekt | Ikke kørt | Nævnt i PR #8 som uverificeret |
| 3.5 | 1 s-tick: se kasse og "Finances and matchday" i 60 s | Kassen stiger/falder ~1 gang pr. sekund med netto/60. Kick-off-nedtællingen tæller sekund for sekund | Ikke kørt | |
| 3.6 | Knapper med pris (fx "Sign a player", træning, facilitet) mens kassen krydser prisen | Knappen skifter fra deaktiveret til aktiv **inden for ~1 s**, efter at kassen har nået prisen, uden fanebytte | Ikke kørt | `CostBtn` følger "kan betale"-selector |
| 3.7 | Tryk på en deaktiveret købsknap | Begrundelsen ("Need $X more") viser det korrekte beløb på trykketidspunktet | Ikke kørt | |
| 3.8 | Matchdag: lad en senior-kamp spille med appen åben | Kampbanner vises og lukkes. Tabel og resultater opdateres. Ingen dobbelte bannere | Ikke kørt | |
| 3.9 | Baggrund i 30 s → forgrund | Ingen crash. Tick genoptages. Offline-afregning kun ved > tærskel | Ikke kørt | |

## 4. Gældssikkerhedsnet (PR #9)

**Ærlig note:** Uden dev-panelet (kun i `__DEV__`) er det svært at fremprovokere gæld på en TestFlight-build. Den deterministiske dækning ligger i `game/softlock.check.ts` (CI). Prøv nedenstående på en **ny klub på enhed K** (More → "Reset club"; **aldrig** på U). Kan et scenarie ikke fremprovokeres inden for 20 min, markeres det *N/A – dækket af softlock.check.ts*.

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 4.1 | **Offline-gulv, positiv kasse:** få klubben til negativ netto/min (fx køb faciliteter med drift, så "Finances" viser rødt), mens kassen er lav og positiv. Luk appen i 30–60 min | Ved genåbning: kassen er **≥ 0** (ikke negativ). Opsummeringen viser "Offline costs never push cash below zero: $X was waived." | Ikke kørt | |
| 4.2 | **Offline-gulv, allerede i minus:** samme som 4.1, men med negativ kasse ved lukning | Kassen er ikke **lavere** end ved lukning. Den kan godt være højere, hvis der er indtægter. Waived-linjen vises | Ikke kørt | |
| 4.3 | **Aktivt spil kan stadig gå i minus:** bliv i appen med negativ netto | Kassen kan gå under 0 under aktivt spil (uændret regel). Køb blokeres ved `cash < 0` | Ikke kørt | |
| 4.4 | **Redningsrekrut:** kasse < $2 (rekrutpris) og klubben sidder fast (i gæld / ingen kontingentbetalende juniorer / netto ≤ 0) og plads i truppen | "Sign a player" viser **"Free rescue"** og er aktiv. Tryk giver beskeden "Free grassroots recruit joined. Membership fees help repay debt." Kassen ændres ikke | Ikke kørt | R9 |
| 4.5 | **Cooldown 5 aktive minutter:** umiddelbart efter 4.4 | Knappen viser igen den normale pris ($2) og er deaktiveret, hvis kassen < $2 | Ikke kørt | |
| 4.6 | **Cooldown udløber uden fanebytte:** bliv på Club-fanen i 5+ aktive minutter (appen i forgrunden), mens klubben stadig sidder fast | Knappen skifter **af sig selv** tilbage til "Free rescue" inden for ~1 s efter 5 min. **Kræver ofte fanebytte for at opdatere = FEJL** (R9: tick-felter og selector) | Ikke kørt | Vigtigt integrationspunkt #8 × #9 |
| 4.7 | Forslagslisten (FirstSteps/forslag) i samme situation | Forslaget "Sign player" viser "free rescue" og pris 0, når det er tilgængeligt | Ikke kørt | |
| 4.8 | Offline-tid giver ikke ekstra redningsrekrutter: luk appen i 10 min efter 4.4, og åbn | Cooldown tæller kun aktiv tid. Knappen er stadig på cooldown, hvis der var < 5 aktive minutter | Ikke kørt | |

## 5. Rebalance – sanity (PR #10)

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 5.1 | Ny klub (K): spil 15 min | Startkasse $25, 5 spillere. Priserne ser plausible ud (første afdeling ca. $80 før rebalancen; notér den nye pris). Intet føles "brudt": ingen negative priser, NaN eller $0-priser (undtagen "Free rescue") | Ikke kørt | |
| 5.2 | Ny klub: tid til ligaen åbner | Ligaen kan åbne markant tidligere end før (simuleret 2,1 t mod 6,7 t aktiv tid). Det testes ikke fuldt på enheden. Notér blot, om stadionprisen virker rimelig | Ikke kørt | |
| 5.3 | Opgraderet klub (U) i Division 11–14: spil 30 min | Indtægt pr. kamp er lavere end før, men klubben går **ikke** i minus, og der er ingen soft-lock (`docs/economy-rebalance-1.2.md` §4). Notér oplevelsen ("går baglæns?") til release notes | Ikke kørt | |
| 5.4 | Shop → pakke-quotes på opgraderet sen klub | Quote-beløbene er lavere end før (bygger på passiv netto, der er faldet). Det er forventet (`economy-rebalance-1.2.md` §5) | Ikke kørt | |

## 6. Samtykke (UMP) og annoncer – enhed K (uden Remove Ads) og U

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 6.1 | Første start på K (DK/EU-region) | Googles samtykkeformular (UMP) vises én gang. Begge valg (accepter/afvis/administrer) lukker formularen. Spillet kan spilles uanset valg | Ikke kørt | |
| 6.2 | Afvis samtykke → spil til 2 senior-kampe | Ingen interstitial (`no_consent`). Ingen crash | Ikke kørt | |
| 6.3 | Shop → Sponsor message → "Ad privacy choices" (hvis vist) → giv samtykke | Formularen åbner. Efter samtykke kan annoncer vises | Ikke kørt | 09-app-store F-14 |
| 6.4 | Sponsor message-skærmen | Teksten **"Test ads only. No live ads are enabled in this build."** vises | Ikke kørt | |
| 6.5 | Se en rewarded "sponsor message" | Annoncen er mærket **"Test Ad"** (Google-demo). Belønning: "Test sponsor reward added: $20." 24 t cooldown starter | Ikke kørt | |
| 6.6 | **Interstitial-pacing (uændret; L1 se `05` §8):** spil 4 senior-kampe (~20 min) med samtykke | Én interstitial efter hver **2.** senior-kamp, kun når kampbanneret er lukket og der ikke er trykket i 4 s (`adPolicy.ts:38-77`). Aldrig under køb eller rewarded. Alle annoncer er "Test Ad" | Ikke kørt | |
| 6.7 | Interstitial mens shoppen/købsdialogen er åben | Ingen interstitial under et køb (`purchaseInProgress`) | Ikke kørt | |
| 6.8 | Enhed med Remove Ads (U eller K efter 7.6) | Ingen interstitials. Sponsor message viser "collect" (ad-free) i stedet for at se annonce | Ikke kørt | |
| 6.9 | **Ingen live-annoncer på nogen enhed** | Ingen annonce uden "Test Ad"-mærkat i hele testen. **Én live-annonce = STOP**, og testen meldes til ejeren (R4) | Ikke kørt | |

## 7. Køb i sandbox – klient (enhed K)

**Før første køb:** 0.3 er OK, og staging-loggen viser trafik fra K (`01-build-konfiguration.md` §4). Sandbox-Apple-ID'et er logget ind. Notér klubbens kasse før hvert køb.

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 7.1 | Åbn Shop | Butiksnavn **"Apple Sandbox"**. Seks produkter med **lokaliserede StoreKit-priser** (DKK på en dansk sandbox-konto): Remove Ads + Small/Club/Major/Elite/Empire Investment. Ingen "Paused" | Ikke kørt | |
| 7.2 | Køb **Small Investment** → "Review" → kontrollér quote → "Confirm sandbox purchase" → Apple-sandbox-arket | Apple-arket viser "[Environment: Sandbox]". Efter køb: "pending verification" i få sekunder, derefter krediteres **præcis** quote-beløbet. Staging-DB: én transaktion, `acknowledged_at` sat | Ikke kørt | |
| 7.3 | Gentag for **Club**, **Major**, **Elite** og **Empire** | Hver pakke krediteres præcis én gang med sit quote-beløb. Højere pakker giver flere minutters indtjening (12/30/70/150/340 min) | Ikke kørt | |
| 7.4 | Annullér på Apple-arket | Intet krediteres. Quoten kan nulstilles. Ingen hængende "pending" efter genåbning af shoppen | Ikke kørt | |
| 7.5 | Køb samme pakke to gange hurtigt efter hinanden | Kun én udestående quote pr. pakke. Hvert gennemført køb krediteres én gang. Ingen dobbelt-kreditering | Ikke kørt | |
| 7.6 | Køb **Remove Ads** | Interstitials forsvinder straks. Shop viser ejet. Ingen club cash krediteres for Remove Ads | Ikke kørt | |
| 7.7 | **Restore purchases** (samme enhed) | Remove Ads forbliver aktiv. Consumables gendannes **ikke** (forventet) | Ikke kørt | |
| 7.8 | Restore på en anden frisk enhed med samme sandbox-Apple-ID | Remove Ads gendannes via RevenueCat-entitlement. Der oprettes en ny anonym staging-wallet. Det er forventet | Ikke kørt | 06-monetization F-07 |
| 7.9 | Køb under dårlig forbindelse: start køb, slå flytilstand til lige efter Apple-arket, og slå den fra efter 1 min | Kreditten kommer senest ved næste ShopSync (resume/shopåbning) og kun én gang | Ikke kørt | |
| 7.10 | Tving appen til at lukke mellem Apple-bekræftelse og kreditering, og åbn igen | Kreditten leveres ved opstart (ShopSync) præcis én gang | Ikke kørt | |

## 8. Server-side: gate, refusioner og tilbageførsler

### 8.0 Hvad kan og kan ikke udløses i Apple sandbox/TestFlight (ærlig vurdering)

| Flow | I TestFlight/sandbox? | Begrundelse | Hvordan det testes i stedet |
|---|---|---|---|
| Køb (`NON_RENEWING_PURCHASE`/`INITIAL_PURCHASE`) | **Ja** | Almindeligt sandbox-køb → RevenueCat → sandbox-webhook | §7 |
| Refusion (`CANCELLATION`) | **Usikkert / sandsynligvis nej** | Appen kalder ikke `Transaction.beginRefundRequest`, så der er ingen refusionsknap i appen. Apple sender refusionsnotifikationer for rigtige køb, når Apple har godkendt en refusion. Jeg kender ikke en pålidelig, dokumenteret måde at få Apple til at godkende en refusion af et **TestFlight/sandbox**-consumable, så RevenueCat sender `CANCELLATION`. RevenueCats dashboard kan efter min viden ikke refundere App Store-køb (Apple tillader det ikke for udviklere). Runbookens trin 6.3 ("App Store Connect → Sandbox → Refund, eller RevenueCat-dashboardet", `payments-migration-runbook.md` §6) bør derfor **ikke** forventes at virke og er ikke verificeret | **Syntetisk webhook** mod staging (03 §4). Brug et **rigtigt** sandbox-købs `transaction_id` og `app_user_id` fra staging-DB'en, så clawbacken rammer den rigtige kreditering på enheden ende-til-ende |
| Tilbageført refusion (`REFUND_REVERSED`) | **Nej** | Igangsættes kun af Apple Support på rigtige køb. Der findes ingen sandbox-mekanisme | Syntetisk webhook (03 §4) |
| Xcode StoreKit Testing (lokal `.storekit`) | **Begrænset** | Refusion i Xcodes Transaction Manager sender ingen server-notifikation til RevenueCat. Desuden rapporterer `AppTransaction.environment` `.xcode`, som appen mapper til `unknown` (`AppleStoreEnvironmentModule.swift:16-21`). Shoppen er så `disabled` uden kodeændring | Kun nyttig til en dev-build med kodeændring. **Ikke anbefalet** til denne release |
| RevenueCat "Send test event" | Ja, men kun type `TEST` | Serveren svarer `{received:true,test:true}` og krediterer intet | Bruges kun til at bekræfte URL og hemmelighed (03 §3) |

**Konsekvens:** Clawback og restore testes som **hybrid**: et rigtigt sandbox-køb på enhed K, der krediteres og ackes rigtigt, efterfulgt af **syntetiske, autentificerede** `CANCELLATION`/`REFUND_REVERSED`-events, som en driftsansvarlig poster mod **staging**. Klientens del (ShopSync, clamp ved 0, receipt-ids, Remove Ads-signal) testes dermed på enheden. RevenueCats/Apples egen refusionslevering testes ikke og forbliver en **produktionsrisiko**: event-navne og `cancel_reason` skal bekræftes i RevenueCats log (03 §5).

### 8.1 Refusion af en **ikke-claimet** kredit

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 8.1.1 | Slå flytilstand til på K **lige efter** et sandbox-køb af Small, så appen ikke når at hente kreditten. Driftsansvarlig bekræfter i staging-DB, at transaktionen findes med `acknowledged_at IS NULL`, og poster syntetisk `CANCELLATION` for den | Webhook-svar `200 {"received":true,"ignored":false}`. DB: `reversed_at` sat, quote `cancelled_at` sat | Ikke kørt | |
| 8.1.2 | Slå flytilstand fra, og åbn shoppen | Kreditten **leveres ikke**. Ingen hængende "pending" for den pakke. Et nyt køb af samme pakke er muligt | Ikke kørt | |
| 8.1.3 | Post syntetisk `REFUND_REVERSED` (senere `event_timestamp_ms`) | Kreditten leveres nu præcis én gang ved næste sync | Ikke kørt | |

### 8.2 Refusion efter claim (clawback)

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 8.2.1 | Køb **Club Investment** på K, og lad kreditten lande (notér beløb X og kasse) | Kasse + X | Ikke kørt | |
| 8.2.2 | **Delvist brugt:** brug ca. halvdelen af X på noget. Notér kassen K1 | | Ikke kørt | |
| 8.2.3 | Post syntetisk `CANCELLATION` for transaktionen. Sæt appen i baggrunden, og åbn igen (eller åbn shoppen) | Inden for få sekunder trækkes `min(X, heltal af positiv kasse)` fra. Kassen bliver aldrig < 0. DB: én clawback-række med `applied_amount` = det fratrukne og `acknowledged_at` sat | Ikke kørt | |
| 8.2.4 | Gentag den **samme** webhook (samme `id`) og en ny med andet `id`, men samme transaktion | Ingen ny fradrag. DB: stadig kun én clawback for cyklus 1 | Ikke kørt | |
| 8.2.5 | Tving lukning og genåbning, og vent på ShopSync | Fradraget anvendes ikke igen (`refund_<id>` i saven) | Ikke kørt | |
| 8.2.6 | **Fuldt brugt:** køb Small, brug alt (kasse ~0 eller negativ), post `CANCELLATION` | Fradraget er 0. Kassen er uændret (en negativ kasse røres ikke). DB: `applied_amount = 0` | Ikke kørt | |

### 8.3 Tilbageført refusion (restore)

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 8.3.1 | Efter 8.2.3: post `REFUND_REVERSED` med senere timestamp | Ved næste sync gives **præcis** det fratrukne beløb tilbage (ikke X, hvis kun en del blev trukket). Én gang | Ikke kørt | |
| 8.3.2 | Efter 8.2.6 (fratrukket 0): post `REFUND_REVERSED` | Intet gives tilbage. Restore = 0 afsluttes på serveren uden klienthandling | Ikke kørt | |
| 8.3.3 | Refund → reinstate → refund (tre events) | To cyklusser. Netto trækkes ét kreditbeløb (clampet) | Ikke kørt | |
| 8.3.4 | Levering i forkert rækkefølge: post `REFUND_REVERSED` med **ældre** timestamp efter en `CANCELLATION` | Den seneste efter timestamp vinder. Det forbliver refunderet. Ingen restore | Ikke kørt | |

### 8.4 Remove Ads-refusion

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 8.4.1 | Efter 7.6: post syntetisk `CANCELLATION` for `dk.asstudio.footballclubinc.remove_ads` | `GET /shop/adjustments` giver `adFreeRevoked:true`. Ved næste ShopSync slås husket ad-free fra, og interstitials kommer igen | Ikke kørt | |
| 8.4.2 | Åbn shoppen bagefter | **Forventet afvigelse i syntetisk test:** Apple/RevenueCat har ikke refunderet rigtigt, så entitlementet er stadig aktivt i `CustomerInfo`. Shoppen genaktiverer derfor ad-free. Det er ikke en fejl i testen, men notér adfærden | Ikke kørt | |
| 8.4.3 | Post `REFUND_REVERSED` | `adFreeEntitled:true`. Ad-free genaktiveres | Ikke kørt | |

### 8.5 Refusionsmisbrugs-flag (2 refusioner / 90 dage)

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
Implementeret i PR #7 `d4ab2fa` (`shop.ts:84-91`, `evaluateRefundAbuse`, `emitRefundAbuseFlag` `:947-950`). Kun log/alarm: `warn` med `alert: "refund_abuse_flag"`, `refundCount`, `appUserId`, `transactionIds` og beløb. **Ingen** DB-felt, ingen købsspærring og ingen ændring i spillet. Tæller clawbacks af **claimede** køb inden for 90 dage, som ikke er trukket tilbage eller genindsat. Loggen indeholder `appUserId`/`transactionIds`, så redigér dem før deling (03 §5).

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 8.5.1 | Én syntetisk refusions-`CANCELLATION` (`cancel_reason: CUSTOMER_SUPPORT`) af et claimet køb på K | Clawback som i 8.2. **Intet** `refund_abuse_flag` i staging-loggen | Ikke kørt | |
| 8.5.2 | Endnu en refusion af et **andet** claimet køb på samme wallet | Én `warn`-linje "Refund abuse flag: 2 refunded claimed purchases in 90 days". Spillet, shoppen og nye køb er upåvirkede | Ikke kørt | |
| 8.5.3 | `REFUND_REVERSED` for det ene køb, derefter en refusion af et tredje | Den genindsatte tæller ikke med. Flaget logges med `refundCount: 2` (ikke 3) | Ikke kørt | |
| 8.5.4 | Refusion af et **ikke-claimet** køb (som 8.1.1) | Tæller ikke med (ingen clawback) | Ikke kørt | |

### 8.7 `cancel_reason`-filter (PR #7 `d4ab2fa`)

Kun `CANCELLATION` med `cancel_reason = CUSTOMER_SUPPORT` er en refusion (`revenueCatCancellationIsRefund`, `shop.ts:77-82`). Alt andet besvares `200 ignored`, gemmes ikke og logges som `cancellation_not_refund` (`:1344-1355`).

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 8.7.1 | Syntetisk `CANCELLATION` med `cancel_reason: UNKNOWN` for et claimet kontantkøb | `200 {"received":true,"ignored":true}`. Log `cancellation_not_refund` med `cancelReason: "UNKNOWN"`. **Ingen** clawback på enheden | Ikke kørt | |
| 8.7.2 | Samme uden `cancel_reason` | Som 8.7.1 (`cancelReason: null`) | Ikke kørt | |
| 8.7.3 | `CANCELLATION` med `UNSUBSCRIBE` for Remove Ads | Ad-free bevares. Ingen `adFreeRevoked` | Ikke kørt | |
| 8.7.4 | `customer_support` (små bogstaver) | Tolkes som refusion (store/små bogstaver ignoreres) | Ikke kørt | |

### 8.6 Gate-test på staging (fase 2): flaget styrer ikke sandbox; `PRODUCTION`-wallets beskyttes

Kilde: `08-betalinger-raekkefoelge.md` B11 og `artifacts/club-empire/docs/payments-app-review-and-activation.md` §1.1 og §3 (begge på `claude/payments-production-integrity` `3b36889`). Efter fase 2 afgør `ENABLE_APPLE_PRODUCTION_PURCHASES` ikke længere, om sandbox krediteres. Sandbox leveres i testøkonomien til wallets uden miljø eller bundet `SANDBOX` og afvises kun for wallets bundet `PRODUCTION`. Kun **staging**. Brug **aldrig** produktionens hemmeligheder.

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 8.6.1 | **[DRIFT]** Sæt `ENABLE_APPLE_PRODUCTION_PURCHASES=true` på **staging** (ingen `REVENUECAT_PRODUCTION_WEBHOOK_SECRET`), og genstart. `GET /shop/status` | `appleProductionPurchasesEnabled:false`, `productionPurchasesBlockedReason:"webhook_secret_missing"`, `sandboxTestEconomy:true`. Appen på K er stadig i `apple_sandbox` (klienten vælger efter StoreKit-miljø) | Ikke kørt | |
| 8.6.2 | Køb **Small** på K (samme testwallet som §7) | Købet **leveres** præcis én gang (testøkonomi). Staging svarer 200 uden `ignored`. **[DRIFT]** wallet'en er `SANDBOX` (`SELECT environment FROM club_empire_shop_wallets WHERE app_user_id = …`) | Ikke kørt | Ikke "pending verification" |
| 8.6.3 | **[DRIFT]** Bind en **anden**, købsfri staging-wallet til `PRODUCTION`: sæt en unik staging-dummy som `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` (aldrig produktionens værdi), genstart, og post et syntetisk produktionskøb for wallet'en til `/api/shop/webhook/revenuecat/production` (03 §4-scriptet). Post derefter et syntetisk **sandbox**-køb og en sandbox-`CANCELLATION` for samme wallet til `/api/shop/webhook/revenuecat` | Wallet'en er bundet `PRODUCTION`. Begge sandbox-events giver `200 {"received":true,"ignored":true}`, log `sandbox_event_for_production_wallet`. Ingen kredit, ingen clawback, intet gemt. K's `SANDBOX`-wallet er urørt | Ikke kørt | Svarer staging 503 på produktionskøbet (fx ingen låst quote), så notér det og markér N/A – dækket af `hardening` "wallet environment isolation" og `ownership` "F-01 …" |
| 8.6.4 | **[DRIFT]** Unset `ENABLE_APPLE_PRODUCTION_PURCHASES` og dummy-hemmeligheden, og genstart. `GET /shop/status`. Åbn shoppen på K | `productionPurchasesBlockedReason:"flag_off"`, `sandboxTestEconomy:true`. K's Small fra 8.6.2 er krediteret præcis én gang (ingen dublet efter genstart). Shoppen virker som før | Ikke kørt | Testdata på staging må blive liggende |

## 9. ShopSync (PR #7)

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 9.1 | **Start:** post en clawback, mens appen er lukket, og åbn appen | Fradraget anvendes inden for få sekunder efter, at spillet er "ready", uden at shoppen åbnes | Ikke kørt | |
| 9.2 | **Resume:** post en clawback, mens appen er i baggrunden, og bring den frem | Anvendes ved `active` (min. 30 s mellem kørsler) | Ikke kørt | |
| 9.3 | **Shop-åbning:** post, mens appen er i forgrunden, og åbn shoppen | Anvendes ved åbning | Ikke kørt | |
| 9.4 | **Periodisk:** post, og bliv i spillet i op til 15 min uden at gøre noget | Anvendes inden for ca. 12 ± 3 min | Ikke kørt | |
| 9.5 | **Offline:** flytilstand til, post en clawback, og spil 5 min | Ingen fejl, ingen dialog, ingen crash. Spillet kører normalt | Ikke kørt | |
| 9.6 | Flytilstand fra | Fradraget anvendes ved næste kørsel (resume/periodisk). Backoff kan forsinke op til 60 min efter mange fejl. Åbn shoppen for at tvinge en kørsel | Ikke kørt | |
| 9.7 | Frisk installation **uden** at shoppen åbnes (ingen session) | ShopSync opretter **ingen** wallet. Staging-loggen viser **ingen** `POST /api/shop/session`, før shoppen åbnes | Ikke kørt | |
| 9.8 | Enhed U (gammel v1-session) ved første start af build A | ShopSync sender **ingen** forespørgsel med en session (der er ingen staging-session endnu, og v1-tokenet sendes aldrig til staging). Ingen 401, ingen wallet oprettet (det sker først ved shopåbning, 1.8). Ingen dialog, intet tab af kasse | Ikke kørt | R11 løst (08 §10) |
| 9.9 | (Pr. domæne) Kør build A og derefter en build mod et **andet** domæne på samme enhed, hvis en sådan findes (fx build B senere) | Hvert domæne har sin egen session. Staging-tokenet sendes aldrig til produktion (staging-loggen og produktionsloggen viser kun egne `ce_`-sessioner) | Ikke kørt | R8 løst |

## 10. Tilgængelighed: VoiceOver og Dynamic Type

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 10.1 | VoiceOver til: gå gennem Club, Squad, League, Business, More og Shop | Alle knapper har meningsfulde etiketter ("Sign a player", "Upgrade", "Restore purchases" …). Deaktiverede knapper annonceres som "dimmed" med begrundelse. "Finances and matchday" annonceres som udvid/sammenfold | Ikke kørt | |
| 10.2 | VoiceOver: gennemfør et sandbox-køb (Small) kun med VoiceOver | Review-dialog, pris, "Confirm sandbox purchase" og Apple-arket kan nås og aktiveres | Ikke kørt | |
| 10.3 | VoiceOver: 1 s-tick | VoiceOver læser ikke kassen op hvert sekund, og fokus springer ikke ved tick (PR #8 bør have forbedret dette) | Ikke kørt | |
| 10.4 | Dynamic Type: størst tilgængelig størrelse (Indstillinger → Tilgængelighed → Større tekst) | Ingen tekst klippet væk på vigtige knapper/priser. Ingen overlap, der skjuler knapper. Notér skærme med problemer | Ikke kørt | |
| 10.5 | Reducer bevægelse til | Grounds-animationer pauser/reduceres. Ingen kvalmende bevægelse | Ikke kørt | |
| 10.6 | Mørk/lys tilstand | Begge er læsbare | Ikke kørt | |

## 11. Offline-spil

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 11.1 | Flytilstand til, kold start af appen | Spillet starter. Offline-opsummeringen siger "No server time available; using the device clock." | Ikke kørt | |
| 11.2 | Spil 10 min offline: rekruttér, træn, køb facilitet, se kampe | Alt virker. Kampe spilles i aktivt spil (ikke offline) | Ikke kørt | |
| 11.3 | Shop offline | Klar fejlbesked, ingen crash. Ingen køb mulige | Ikke kørt | |
| 11.4 | Luk appen offline i 30 min, åbn online | Offline-afregning op til 2 t. "Time checked with the server." Ingen kampe eller sæsoner afvikles offline | Ikke kørt | |
| 11.5 | Stil enhedens ur 3 t frem (offline), åbn, og stil det tilbage | Højst 2 t afregning. Ved tilbagestilling vises "The clock moved backwards…", og tiden betales ikke igen | Ikke kørt | |

## 12. Oprydning efter testen

| # | Trin | Forventet resultat | Resultat | Note |
|---|---|---|---|---|
| 12.1 | Enheder, der har kørt build A: Det er ikke nødvendigt at slette appen (R8 løst), og der er ingen R11-konsekvens: build A rører ikke v1-sessionen. U kan senere bruges med build B, og produktions-wallet'en bevares ved en App Store-installation. På TestFlight bruger build B sandbox-slot'en (`origin#sandbox`, egen testøkonomi-wallet; 08 §10 fase 2) | Dokumenteret pr. enhed | Ikke kørt | R11 løst (08 §10) |
| 12.2 | Staging-flag: `ENABLE_APPLE_PRODUCTION_PURCHASES` og en evt. dummy-`REVENUECAT_PRODUCTION_WEBHOOK_SECRET` er unset igen (efter 8.6) | `/shop/status` som i 0.3 | Ikke kørt | |
| 12.3 | RevenueCat-webhook: stillet tilbage, som ejeren har besluttet (03 §3) | Dokumenteret | Ikke kørt | |
| 12.4 | Indsamlet webhook-log (redigeret) er afleveret til betalingsteamet | 03 §5 | Ikke kørt | |
| 12.5 | Resultater og screenshots er arkiveret, og 04-go-no-go er udfyldt | | Ikke kørt | |
