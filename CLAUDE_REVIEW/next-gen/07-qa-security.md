# 07 – QA & sikkerhed for next-gen

**Rolle:** QA & Security Specialist · **Dato:** 2026-12-04 · **Gren:** `claude/next-gen-design` (RC-head `d33e6e6`) · **Bygger på:** `07-security.md`, `08-qa-testing.md`, `test-results/rc-1.2.0-qa.md`, `league-system/09-migrationssikkerhed.md`, `10-innovation.md`, `11-roadmap-draft.md` og `scripts/run-checks.mjs`.

**Mærkning:** **[G]** = Gennemført (simulering eller kodeanalyse, med kilde) · **[A]** = Antagelse · **[R]** = Anbefaling.

**Artefakt:** `CLAUDE_REVIEW/next-gen/simulations/qa-threat-sims.ts` → `simulations/out/qa-threat-sims.txt`. Scriptet kører den ægte RC-motor og genbruger `simulations/economy-lib.ts`. Worktreen har ingen `node_modules`, så scriptet er bundlet med esbuild fra `/home/user/fci-rc120` (kommandoen står i filhovedet). Ingen DB-tests er kørt, og ingen spilkode er ændret.

---

## 1. Status og fund

### 1.1 Det, der allerede er stærkt (ingen grund til at gentage arbejdet)

- **[G] Gemmepipelinen er defensiv.** `savePersistence.ts` sletter aldrig et save. Den skriver `:backup`, `:pre-league`, `:unreadable:<t>` og ligakarantæne. RC-QA'en verificerede 43 fixtures, 578 korruptionscases og saves fra 1.1.0 og build 6 (`rc-1.2.0-qa.md` §4).
- **[G] `ls` er en skabelon for next-gen-data.** Den har eget `rev`, forward-migrationer, frysning af nyere revisioner, felt-reparation og karantæne (`league/migrate.ts`, 09 §4–6). Ældre builds (1.0.1, 1.1.0, main) bevarer `ls` byte-identisk.
- **[G] Testfundamentet.** `pnpm test` består af typecheck, 38 auto-opdagede `game/*.check.ts`, test-save-guard og shop-integration 28/28 (41 bestået). CI kører med Postgres-service og `--require-db`.
- **[G] Betalinger.** Mange af fundene fra 07-security er lukket i RC'en: sandbox-køb ender i en isoleret testøkonomi (F-01), rate limiting på session, quote og nonce (`middlewares/rate-limit.ts`), `x-powered-by` er slået fra, der er sikkerheds-headers og en JSON-fejlhandler, og clawback/restore sker via `/shop/adjustments`, som lukker F3.

### 1.2 Nye målinger (Gennemført simulering, `qa-threat-sims.txt`)

**A. Tidsmanipulation [G].** Online forankres uret i serverens `Date`-header (`gameClock.ts`). I flytilstand bruges enhedsuret. Hver åbning udbetaler højst 2 t (`MAX_OFFLINE_SECONDS`). Når uret stilles tilbage, opstår der gæld, men den er loftet til 24 t (`MAX_CLOCK_DEBT_SECONDS`).

| Snyd i flytilstand | Rigtig tid | Krediteret | Gæld | Netto ekstra efter 7 dages ærligt spil |
|---|---|---|---|---|
| 12 spring à +2 t | 2 min | 24 t | 24 t | **+16 t** |
| 48 spring à +2 t | 8 min | 96 t | 24 t | **+88 t** |
| 360 spring à +2 t | 60 min | 720 t | 24 t | **+712 t** |

Gevinsten er lineær i antal åbninger og ubegrænset. Gældsloftet gør, at snyd kun "koster" 24 t. Det er fint i et lokalt single-player-spil, men det diskvalificerer offline-økonomi som grundlag for enhver rangliste.

**B. Håndredigerede saves [G].** `parseSave` accepterer `cash = 1e300`, `cash = -1e12`, spillerniveau `1e6`, `division = 1`, `claimed = []` (milepæle kan hentes igen), `shopReceiptIds = []`, `config.moneyGrowth = 1e6` og `clockDebtSeconds = 0`. Kun forkerte typer og `version: 3` afvises. Savet har ingen integritetsbeskyttelse, og **hele økonomikonfigurationen ligger i savet** (`g.config`). Det er bevidst klient-autoritativt (07-security, Sammenfatning), men det er afgørende for next-gen: alt, der forlader enheden, skal betragtes som påstande, ikke fakta.

**C. Ukendte felter fra en fremtidig build [G].** Et 12-timers save fik ukendte felter alle relevante steder og blev derefter indlæst, spillet i 3 t med handlinger, gemt og indlæst igen i RC'en. Felterne overlevede på top-level (`cup`), i `league`, `league.history[i]`, `players[i]`, `club`, `config`, `stadium`, `facilities`, `stock`, `offices`, `ls` (samme rev) og frosset `ls` (rev+1). **Kun `events[i]` tabes**, fordi det er en rullende buffer på 30. Konklusion: RC 1.2.0 er en sikker "gammel build" for additive next-gen-data. Rullende og loftede strukturer (`events` 30, `league.history` 120, `engine.ts:610`) må dog ikke bære ny betydning.

### 1.3 Aktuelle RC-risici og huller

| # | Risiko / hul | Status | Alvor |
|---|---|---|---|
| R1 | Offline-urssnyd giver ubegrænset ekstra tid (A ovenfor) | [G] sim | Lav nu, **høj** ved enhver rangliste |
| R2 | Ingen integritet i savet, og økonomiconfig ligger i savet (B) | [G] sim | Lav nu, høj ved social funktion |
| R3 | Rate limiteren nøgler på første `X-Forwarded-For`-værdi (klientstyret, kan roteres), og ved 50.000 nøgler slipper den alt igennem (fail-open). Den er pr. proces (dokumenteret som bevidst valg). CORS er stadig `*` | [G] kode `rate-limit.ts:17-41,63-66`, `app.ts:37` | Middel (omkostning/DB-vækst) |
| R4 | CI kører **ikke** `--with-bundle-export`, så build-guardens export-trin (test-save-strenge i bundlen) kun køres manuelt | [G] `.github/workflows/ci.yml` | Middel |
| R5 | Kompatibilitetsmatricen mod *rigtige* gamle builds (`scripts/qa/old-builds-paid.ts`, `v110-saves.ts`) importerer absolutte stier i `/home/user/fci-rc120/...old/` (gitignored). Den kan ikke køre i CI og afhænger af en lokal maskine | [G] kode, linje 6-9 | **Høj for next-gen**: hver ny save-sektion øger behovet |
| R6 | Der findes intet fast fixture-korpus af saves skrevet af **1.2.0** (med `ls`, Ladder Playoff og milepæle) i repoet. `game/fixtures` har `historic-saves.json` (29 saves), `league-golden.json` og en generator | [G] mappelisting · [A] at 29-sættet stammer fra 1.0–1.1 | Middel |
| R7 | `g.rng` er én sekventiel strøm, som også bruges af spillerhandlinger (fx sponsorbeløb `engine.ts:866`). Rækkefølgen af handlinger ændrer derfor senere kampresultater, så en kamp kan "re-rulles". Ved app-kill går op til 5 s tabt (`GameContext.tsx` gemmer hvert 5. s og ved baggrund) | [G] kode · [A] at det kan udnyttes til pokalfinaler | Lav nu, middel ved knockout-kampe |
| R8 | Savestørrelse 144–396 KB serialiseres med `JSON.stringify` hvert 5. sekund på JS-tråden. Det er ikke målt på iPhone (RC M2/M3). Next-gen-sektioner lægger mere oveni | [G] RC-QA · [A] latens | Middel |
| R9 | Klubnavnet er fritekst (28/32 tegn, `ClubForm.tsx:40`, `engine.ts:819`) uden filter. Uskyldigt lokalt, men UGC i det øjeblik det deles | [G] kode | Høj ved social funktion |
| R10 | RevenueCat Test Store-nøglen (`test_FlqW…`) ligger stadig i `.replit:25` (07-security F2, ikke roteret) | [G] grep | Middel |
| R11 | Intet er målt på en fysisk iPhone (FPS, hukommelse, VoiceOver, rigtig StoreKit/refusion) | [G] RC-QA §9 | Middel |
| R12 | Der findes ingen remote-kill-switch for gameplay-funktioner. `/shop/status` styrer kun køb | [G] kode · [A] at der ikke findes en anden mekanisme | Middel for next-gen |

---

## 2. Trusselsmodel for next-gen-systemerne

**Grundregel [R]: "Lokal autoritet, lokal konsekvens."** Så længe en værdi kun påvirker spillerens egen klub, er snyd spillerens eget valg, og anti-cheat er spild af penge. I det øjeblik værdien krydser enhedsgrænsen (rangliste, rival, købt vare, delt navn), skal serveren have autoritet eller som minimum lave plausibilitetstjek. Hvert system nedenfor klassificeres efter det.

| System | Trussel | Vektor | Konsekvens | Modtræk [R] |
|---|---|---|---|---|
| **Pokal** (lokal) | Re-roll af knockout | Handlingsrækkefølge flytter `g.rng` (R7), eller kill før gem | Spilleren vinder alle finaler | Kampens udfald **afledes** af `hash(ls.seed, sæson, runde, konkurrence)` og fastlægges og gemmes, *før* UI viser det (samme princip som `league/rng.ts`) |
| Pokal | Gammel build spiller sæsoner forbi pokalen | Version-hop (1.3 → 1.2 → 1.3) | Hængende pokal, dobbelt præmie | Pokalen forankres til `league.season`. Ved indlæsning lukkes en udløbet pokal deterministisk uden præmie, og præmieflag ligger i samme sektion og i `claimed` (atomisk, 09 §8.5) |
| **Transfermarked** | Arbitrage-løkke (køb → sælg med gevinst) | Prisformel, offline-tid, tidssnyd (A) | Uendelige penge, og økonomien bryder sammen | Invariant-test: ingen sekvens af markedshandlinger må give positiv netto uden at der går aktiv spilletid. Priser afledes deterministisk pr. vindue. Lister udløber på **aktiv** tid, ikke vægur |
| Transfermarked | Pay-to-win | Club Cash → køb af topspillere | Bryder princip 4 | Loft over købt styrke pr. sæson. Markedet låses op af division/omdømme, ikke kontanter alene. Test som `league-purchase` (styrke identisk med/uden købsdata) |
| Transfermarked | Hængende referencer | Gammel build sælger/pensionerer spilleren, som en handel refererer til | Ugyldig handel, crash | Referentiel validering ved indlæsning (id findes og < `nextId`). Ellers annulleres handlen med refusion |
| **Internationale turneringer** | Tidsvindue-snyd | Enhedsur i flytilstand (A) | Ekstra deltagelser | Lokale turneringer styres af sæsonkalenderen (aktiv tid). **Ingen vægurs-events** uden serverur. Hvis "ugentlige events" bliver til noget, så kun med serverur og tolerance |
| **Historik/rekorder** | Tab af data | `league.history` er loftet til 120, `events` til 30 | "Siden stiftelsen"-rekorder bliver forkerte | Egen sektion `rec` med aggregerede tællere (rev, migration, backfill én gang fra `league.history` og `ls`) |
| Historik | Manipulerede rekorder | Save-redigering (B) | Kun et problem, hvis de deles | Delte rekorder er påstande og vises med "ubekræftet"/ingen rangering |
| **Kosmetik (IAP)** | Kvitteringssvindel | Jailbreak-IAP-crackere, Test Store-nøgle (R10), sandbox-genbrug | Gratis varer | Ejerskab afledes **kun** af RevenueCat-entitlement (server-verificeret) og caches lokalt. Aldrig fra klientens "purchase success" alene. Kosmetik gemmes **ikke** som ejerskab i savet |
| Kosmetik | Refusion | Apple-refusion efter brug | Tabt indtægt | Fjern entitlement ved `CANCELLATION`/refund. Kosmetik er reversibel, i modsætning til forbrugte kontanter |
| Kosmetik | Lootbox-regulering | Tilfældige kosmetik-pakker | Ulovligt i BE, krav om odds-oplysning (App Review 3.1.1), dårligt for børn | **Ingen tilfældige betalte belønninger.** Kun direkte køb |
| **Ranglister** | Snyd | A + B: offline-snyd og save-redigering | Ranglisten er værdiløs inden for dage | Brug metrikker, der ikke kan købes eller farmes (fx sæsoner spillet, korrigeret for kontotid), plausibilitetsloft pr. kontoalder (server first-seen) og rangering kun blandt venner. Foretræk Game Center |
| **Asynkrone rivaler** | UGC/børnesikkerhed | Fritekst-klubnavn (R9) vises for fremmede | Krænkende navne, personoplysninger ("Peter 10 år Aarhus") | Kun forudvalgte navne/crests i delte snapshots, eller et filter plus rapportér/bloker. Ingen chat |
| Asynkrone rivaler | GDPR | Pseudonymt id + klubdata = persondata | Krav om DPIA, slettepligt og databehandleraftale | Dataminimering (kun styrke, crest, farver, division), opbevaring ≤ 90 dage, slet-endpoint fra appen, opdateret privatlivspolitik (09-app-store F-03 mangler i forvejen) |
| Server generelt | Omkostning/misbrug | Wallet- og nonce-oprettelse uden auth (R3) | DB-vækst, regning | Rate limit pr. installation (signeret session), ikke pr. XFF. Oprydningsjob. Budgetalarm. Snapshots som statiske filer bag CDN |
| Børn | Alder | Spillet appellerer til børn (fodbold, idle) | COPPA/GDPR art. 8 (DK: 13 år), Apple Kids-krav | **[A]** Ratingen ender sandsynligvis på 4+/9+. Social funktion kun via Game Center (Apple håndterer forældrekontrol), eller slet ingen. Ingen push om FOMO-vinduer |

---

## 3. Udvikling af save-formatet og migration

**Regler [R], der udvider 09-migrationssikkerhed §6 fra `ls` til alle next-gen-systemer:**

1. **Top-level `version` forbliver 2.** Hver ny funktion får sin egen top-level nøgle med eget `rev`: `cup`, `tm` (transfermarked), `intl`, `rec`. C viser, at RC 1.2.0 bevarer dem.
2. **Én generisk sektionsloader** (`loadSection(key, REV, migrations, validate, repair)`) med præcis `ls`-semantikken: fraværende → opret; `rev > REV` → frosset (byte-identisk, ikke spillet); `rev < REV` → migrationer trin for trin; ugyldig → reparation, ellers karantæne. En sektion må aldrig afvise hele savet og aldrig skrive uden for sin egen nøgle (bevist med samme type test som `league-rng`).
3. **Forankring til eksisterende felter.** Sektioner, der afhænger af `league.season`, `players[].id` eller `ls`, skal ved indlæsning håndtere, at en ældre build har flyttet disse felter (stale-state). Reglen er: luk, refundér eller nulstil deterministisk, og betal aldrig to gange.
4. **Ingen ny betydning i eksisterende felter.** At tilføje felter til `players[i]` er teknisk sikkert, men en ældre build opretter nye spillere uden feltet, så den nye build skal sætte default. Hellere et opslag i egen sektion (`tm.values[playerId]`).
5. **Ingen nye data i rullende buffere** (`events`, `league.history`, `reports`).
6. **Belønninger atomisk:** flag og kontantudbetaling i samme save-skrivning (gælder allerede for `ls.*`).
7. **Størrelsesbudget pr. sektion** (forslag: `cup` ≤ 10 KB, `tm` ≤ 30 KB, `intl` ≤ 20 KB, `rec` ≤ 15 KB; samlet 60-hold-save ≤ 400 KB), håndhævet i en test i stil med `league-budget`.
8. **Ingen ejerskab af betalte varer i savet** (kosmetik ligger i entitlements). Det forhindrer, at save-redigering bliver "gratis IAP", og at backup/restore mister købte varer.
9. **Hæv `version` til 3 kun efter 09 §6-kriteriet** og så sammen med en eksplicit "opdater appen"-skærm i den gamle build. Den findes ikke i dag: en gammel build falder i stedet tilbage til backup (09 §10). Derfor bør 1.3 indeholde en generisk "save fra nyere version"-besked, *før* der nogensinde laves en `version: 3`.

**Kompatibilitetsmatrix (skal være grøn før hver release):**

| Skrevet af ↓ / læst af → | 1.1.0 | 1.2.0 (RC) | 1.3 (`cup` rev 1, `rec` rev 1) | 1.4 (`cup` rev 2, `tm`, `intl`) |
|---|---|---|---|---|
| 1.2.0 | `ls` bevares (G, RC §11) | – | Sektioner oprettes, backfill af `rec` | Som 1.3 + migrationer |
| 1.3 | `cup`/`rec` bevares (C) | `cup`/`rec` bevares (C), pokalen står stille | – | `cup` 1→2 |
| 1.4 | Som ovenfor | Som ovenfor | `cup` rev 2 frosset; `tm`/`intl` bevares | – |
| Tur-retur (1.4 → 1.2 → 1.4) | – | – | – | Udløbet pokal lukkes, ingen dobbelt præmie, handler valideres |

---

## 4. Teststrategi

1. **Bevis for "feature slået fra" [R].** Hvert nyt system bag et flag. Med flaget slået fra skal motoren være byte-identisk med RC'en (golden hash over 1000 t × 6 seeds). Med flaget slået til skal `cash(ON) − cash(OFF) = Σ deklarerede belønninger` gælde, som `econ-final`-mønstret (rc-1.2.0-qa §4).
2. **Determinisme.** Golden hashes pr. sektion (som `league-determinism`). Test af RNG-isolation: `g.rng`-sekvensen er uændret af kosmetiske og pokal-kald (10-innovation §203 kræver det også). Re-roll-test: samme save og vilkårlig handlingsrækkefølge giver samme pokalresultat.
3. **Fuzz.** Handlingsfuzz med nye handlinger (≥ 300 sekvenser som `league-fuzz`), korruptionsfuzz pr. sektion (felt slettet, forkert type, NaN, `1e300`, negative, cykliske id'er) med kravet: 0 kast, 0 ændring uden for sektionen. Desuden "fremtids-fuzz": tilfældige ukendte felter i alle objekter skal overleve, som C.
4. **Lange simuleringer.** 1000 t × strategier (idle, manager, whale, expert) × seeds. Invarianter: endelige tal, ingen softlock, højst én pokal pr. sæson, markedet uden arbitrage, savestørrelse inden for budget, pengebogholderi (Σ flows = Δcash).
5. **Tidsfuzz.** Uret frem/tilbage, tidszone, sommertid, flytilstand, serverur ↔ enhedsur. Egenskaben er: krediteret ≤ reel tid + 2 t pr. åbning. A er basis-målingen, som skal udvides med en regressionsgrænse.
6. **Kompatibilitetsmatrix i CI (lukker R5/R6).** Byg ved hvert release-tag et lille ESM-bundle af `engine.ts` + `league/*` (som `simulations-core/old`), og commit det under `game/fixtures/engines/<tag>.mjs` sammen med et save-korpus pr. tag (frisk, 10 t, 100 t, 1000 t, 60 hold). En check-fil kører hele matricen fra §3 uden absolutte stier. **Første skridt nu:** frys et 1.2.0-korpus.
7. **Server (hvis social funktion).** Kontrakttests (zod), abuse-tests (rotation af XFF, 50.000+ nøgler), belastningstest lokalt (k6 eller autocannon mod isoleret Postgres på egen port), GDPR-tests (slet → 0 rækker, eksport), test af omkostningsloft.
8. **Kosmetik-IAP.** Køb, gendan, refusion → fjernet, Family Sharing, offline-cache og genstart, Test Store-varer afvist i produktion (spejler F-01-testen).
9. **Enhed.** TestFlight-tjekliste (08 §6.2) plus måling af save-skrivetid på den ældste understøttede iPhone, med budget < 16 ms pr. skrivning, ellers flyttes serialisering væk fra hvert 5. sekund.

---

## 5. Release-gating

| Gate | Krav | Status i dag |
|---|---|---|
| G1 | `pnpm test --require-db --with-bundle-export` grøn i CI | Export-trin mangler i CI (R4) |
| G2 | Kompatibilitetsmatrix grøn (§3, CI-version) | Manuel (R5) |
| G3 | Økonomi-diff OFF = RC, ON − OFF = deklareret; 1000 t-invarianter | Mønstret findes (`econ-final`) |
| G4 | Savestørrelse og skrivetid inden for budget (iPhone-målt) | Ikke målt (R8/R11) |
| G5 | Feature-flag slået fra i release-config plus server-kill-switch (fail-closed som `/shop/status`), testet i begge retninger | Mangler (R12) |
| G6 | TestFlight: ≥ 7 dage, opgradering fra forrige build med rigtigt save, crash-free ≥ 99,5 % | Proces findes delvist (08 §6) |
| G7 | App Store phased release (7 dage), stop ved crash-spike, rollback = forrige build (matrixrækken garanterer, at savet er sikkert) | – |
| G8 | Kun social funktion: DPIA, privatlivspolitik i appen, aldersvurdering, rapportér/bloker, budgetalarm | Privatlivspolitik mangler i forvejen (09-app-store F-03) |

---

## 6. Forslag

| # | Forslag | Spillerværdi | Tid | Risiko | Indtjening | Principtjek |
|---|---|:-:|:-:|:-:|:-:|---|
| **P1** | **Generisk sektionsloader + sektionsregler (§3)** før første next-gen-funktion. Udtræk `ls`-mønstret til `loadSection`, og kør `league-migrate`/`league-corrupt`-tests parametriseret pr. sektion | 3 (indirekte: ingen tabte klubber) | S–M | Lav | 1 | ✅ Kompleksitet bagved |
| **P2** | **Afledt RNG pr. begivenhed + resultat gemt før visning** (pokal, intl, transfer). Lukker re-roll (R7) og gør tests deterministiske | 3 | S | Lav | 1 | ✅ Svært at optimere uden at være uretfærdigt |
| **P3** | **Kompatibilitetsmatrix og save-korpus i CI** (§4.6). Frys 1.2.0-korpus nu. Tilføj `--with-bundle-export` til CI | 2 | M | Lav | 1 | ✅ |
| **P4** | **Tidsintegritet pr. afregning:** marker hver offline-afregning med `server`/`device` (kilden kendes allerede, `refreshGameClock`). Lokalt ændres intet (ingen straf af ærlige brugere i flytilstand), men kun server-forankret tid tæller i fremtidige delte metrikker | 2 | S | Lav | 1 | ✅ Ingen straf af ærlige brugere |
| **P5** | **Kosmetik som server-verificerede non-consumables** (RevenueCat-entitlements, ikke i savet, reversible ved refusion, ingen lootboxes) | 3 | M | Mid | **4** | ✅ Ingen pay-to-win |
| **P6** | **Social funktion: Game Center først.** Venne-ranglister på metrikker, der ikke kan købes (sæsoner, titler pr. kontoalder), og ingen egen PII-server. Asynkrone rivaler kun senere, som server-snapshots med forudvalgte navne. Ellers giver R1, R2 og R9 snyd, UGC og GDPR-arbejde | 4 | M (GC) / L (egen server) | Mid/Høj | 3 | ⚠️ Kræver P4 og UGC-plan |
| **P7** | **Remote kill-switch for gameplay** (`/api/config`, fail-closed til "slået fra" for nye funktioner, cachet). Funktionen fryses, data slettes ikke (09 §8.2) | 2 | S–M | Lav | 1 | ✅ |
| **P8** | **Langtidsharness for next-gen** (1000 t × 4 strategier × 6 seeds) med invariant-bibliotek: arbitrage, pengebogholderi, størrelse, softlock. Kører natligt i CI, ikke pr. PR | 3 | M | Lav | 2 (beskytter økonomien) | ✅ |

**Rækkefølge:** P3 → P1 → P2 → P7 før 1.3. P4 og P8 sammen med første system. P5 med kosmetik. P6 først når P4 er på plads og der er taget en ejerbeslutning om børn og UGC.

---

## 7. Udfordringer til andre rollers sandsynlige forslag og til roadmappen

1. **Transfermarked (game design/økonomi).** Det er den største angrebsflade i hele next-gen: arbitrage, kombineret med tidssnyd (A), og pay-to-win via Club Cash. 11-roadmap scorer det allerede P = 2 og "Høj" risiko. Jeg er enig og tilføjer, at det **ikke må releases uden P8-arbitrage-invarianten** og en test i stil med `league-purchase`. Rene spillerbytter uden kontantkøb er langt sikrere end et kontantmarked.
2. **Ranglister/asynkrone rivaler (retention/marketing).** Simuleringerne A og B viser, at enhver metrik fra savet kan forfalskes på minutter: +712 t på én time i flytilstand, `cash = 1e300` accepteres. En global rangliste bliver en skuffelse for ærlige spillere og et børnesikkerheds- og GDPR-projekt (fritekstnavne, R9). Foreslå Game Center-vennelister eller ingenting.
3. **Ugentlige/tidsbegrænsede events (retention, liveops).** Vægursvinduer belønner tidssnyd og skaber FOMO hos børn. Kalenderen bør være aktiv-tid-baseret (som ligaen). Brug kun serverur til ikke-økonomiske, kosmetiske events.
4. **Klubhistorik og rekorder (innovation 11-roadmap #5–7).** Roadmappen foreslår "ren læsning af eksisterende `league.history`". Den er loftet til 120 sæsoner (`engine.ts:610`), og `events` til 30. Rekorder "siden stiftelsen" kræver en egen tæller-sektion med backfill, ellers bliver rekorderne stille og roligt forkerte for de mest loyale spillere.
5. **Roadmappens 1.1/1.2-tekniske forberedelse** nævner RNG-isolation og fixtures (godt), men **ikke** et størrelsesbudget, kompatibilitetsmatrix i CI eller kill-switch. Uden dem vil hver feature-release gentage RC-QA'ens manuelle 21-punkts-arbejde.
6. **Kosmetik/monetisering.** Fristelsen til "mystery kits"/lootboxes skal afvises (regulering, børn, Apple-oddskrav). Kosmetik må heller ikke gemmes som ejerskab i savet (B viser, at savet frit kan redigeres).
7. **Visuel retning A+C / organisk klubområde V2.** Hukommelse og FPS på ældre iPhones er stadig umålt (R11). Flere sprites og levende detaljer bør have et målt budget før merge, ikke efter.

---

## 8. Kort konklusion

**[G]** RC 1.2.0 er et godt fundament: additive data overlever ældre builds, og `ls`-mønstret kan genbruges. **[G]** Savet og offline-tiden er klient-autoritative og kan forfalskes trivielt. Det er acceptabelt lokalt, men udelukker server-ranglister baseret på savet. **[R]** Før første next-gen-funktion: frys 1.2.0-korpus, flyt kompatibilitetsmatricen og bundle-export ind i CI, lav en generisk sektionsloader, afledt RNG og en kill-switch. Transfermarked og social funktion kræver hver især egne gates (arbitrage-invariant, GDPR/UGC/børn).
