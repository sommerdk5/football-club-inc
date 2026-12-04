# 23 – Build A: testresultater og GO/NO-GO (Gate 2)

**Dato:** 2026-12-04. **Build:** 1.2.0 (7), build A, commit `390eac2` (branch `claude/release-candidate-1.2.0`, uændret). **Testplan:** `22-iphone-testplan.md` (RC-branchen). Denne fil registrerer resultaterne. Selve testplanen på RC-branchen er bevidst ikke ændret, så release candidate-grenen forbliver stabil.

## Bevisniveauer

| Niveau | Betydning |
|---|---|
| **E** = ejerbekræftet | Ejeren har mundtligt eller skriftligt bekræftet resultatet på fysisk iPhone. Ingen målinger, screenshots eller logs er indsendt. |
| **T** = teknisk dokumenteret | Udviklingsteamet har kørt en reproducerbar kontrol med output (tests, kode, SQL eller logs). |
| **Delvist** | Kun en del af testcasen er bekræftet. Casen er **ikke** markeret som bestået. |
| **Ikke kørt** | Ingen tilbagemelding. |

## 1. Ejerens tilbagemelding (2026-12-04), ordret liste

Ejeren har bekræftet følgende, og ingen fejl er rapporteret:

- Installation oven på eksisterende version og opstart uden fejl.
- Klub og spildata er bevaret.
- Stagingadressen er korrekt.
- Testklubben indlæses, og den oprindelige klub gendannes.
- Butikkens produkter vises korrekt.
- Apple Sandbox-køb af en pengepakke krediteres korrekt. Der sker ingen dobbeltkreditering efter genstart, og et annulleret køb krediteres ikke.
- Testreklamer vises med korrekt timing.
- Remove Ads kan købes, slår reklamerne fra og er bevaret efter genstart.
- Offlineindtjening virker ved kortvarigt fravær, og der afvikles ingen kampe offline.
- Milepæle, belønninger og ungdomsligaer virker.
- Automatisk kampafvikling, resultater og stillinger opdateres.
- Spillere kan rykkes op mellem afdelinger, og sæsonen skifter automatisk.

## 2. Registrering pr. testcase (22-iphone-testplan)

| ID | Resultat | Niveau | Hvad er dokumenteret / hvad mangler |
|---|---|---|---|
| P0-0 Build og miljø | **Delvist** | E | Build installeret via TestFlight, og stagingadressen er bekræftet i appen. **Mangler:** `/api/shop/status` på staging (screenshot). Teamet kunne ikke hente den, fordi netværket herfra blokerer `replit.app`. iOS-version og iPhone-model er ikke noteret. |
| P0-1 Backup | **Ikke registreret** | – | Ikke nævnt i tilbagemeldingen. Ejeren bedes notere, om der blev taget backup før installationen. |
| P0-2 Eksisterende save | **OK (overordnet)** | E | Installation oven på eksisterende version, og klub og spildata er bevaret. Der er ingen før/efter-screenshots, og kasse, kontorer, Senior-historik og Remove Ads-status er ikke bekræftet enkeltvis. |
| P0-3 Migrering kører én gang | **Ikke kørt** | – | Netto/min og tribunepris før og efter genstarter er ikke noteret. |
| P0-4 Liga på gammel save | **Delvist** | E | Ungdomsligaer, kampe og stillinger virker. **Mangler:** "Tracked from …" i stedet for HOMEGROWN, og milepæle på gammel save som badges **uden** penge. |
| P0-5 Ny klub (N) | **Ikke kørt** | – | Frisk installation er ikke nævnt. |
| P0-6 Milepæle = $60 én gang | **Delvist** | E | Milepæle og belønninger virker. **Mangler:** kassen før/efter pr. milepæl (i alt $60), og ingen ny udbetaling efter genstart. |
| P0-7 Offline-indtjening | **Delvist** | E | Kort fravær giver indtjening, og der spilles ingen kampe offline. **Mangler:** 30-minutterstesten med samme `MATCHDAY n`, 2-timersloftet og ur frem/tilbage. |
| P0-8 Kun test-annoncer | **OK** | E | Testreklamer er vist. Ingen live-annonce er rapporteret. |
| P0-9 Staging, ikke produktion | **Delvist** | E + T (kode) | Appen viser stagingadressen (E). Koden er kontrolleret (T, se §3). **Mangler:** staging-log med enhedens kald og produktionens optælling af wallets/transaktioner før og efter. Det kræver adgang til Replit/databasen, som teamet ikke har. |
| P0-10 Køb i sandbox | **OK** | E + T (kode/test) | Produkterne vises, et køb krediteres præcis én gang (også efter genstart), og annullering giver intet. Hvilken pakke der blev købt, og om arket viste "[Environment: Sandbox]", er ikke noteret. |
| P0-11 F-01-isolation | **Ikke dokumenteret på staging** | T (test) | Den automatiske test er grøn (§3). **Mangler:** `environment = SANDBOX` på staging-DB'en og visningen af købet som Sandbox i RevenueCat. Det kræver dashboard- og DB-adgang. |
| P0-12 Remove Ads | **Delvist** | E | Købt, reklamerne stopper, og købet er bevaret efter genstart. **Mangler:** "ingen club cash" ved købet og Restore på samme enhed. Det er heller ikke noteret, om testen er lavet på U (med et eventuelt rigtigt 1.1.0-køb) eller N. |
| P0-13 Load test save + Restore | **OK** | E | Testklubben indlæses, og den oprindelige klub gendannes. |
| P0-14 Stabilitet | **OK (ingen fejl rapporteret)** | E | Ingen crash er rapporteret i de gennemførte tests. Testens varighed er ikke noteret. |
| P1-1 Annoncefrekvens | **Delvist** | E + T (Node) | Timingen er overordnet bekræftet. Tællinger (0 annoncer på 30 min kun ungdom, 1 pr. 2 Senior-kampe) er ikke noteret. Node-testen `adPolicy` er grøn (T). |
| P1-2 til P1-6, P1-9 til P1-13 | **Ikke kørt** | – | – |
| P1-7 Playoff / P1-8 Merit og navne | **Ikke kørt** | – | Automatisk sæsonskifte er bekræftet (E), men playoff, prognose, merit og navne er ikke nævnt. |
| P2-6 L1-detaljer | **Delvist** | E | Ungdomsligaer, oprykning mellem afdelinger og sæsonskifte virker. |
| Øvrige P2 | **Ikke kørt** | – | – |

**Optælling (kun ejerbekræftet "OK" tæller som OK):**

| Prioritet | Antal | OK | Delvist | FEJL | Ikke kørt/registreret |
|---|---|---|---|---|---|
| P0 | 15 | 5 (P0-2, P0-8, P0-10, P0-13, P0-14) | 6 (P0-0, P0-4, P0-6, P0-7, P0-9, P0-12) | 0 | 4 (P0-1, P0-3, P0-5, P0-11) |
| P1 | 13 | 0 | 1 (P1-1) | 0 | 12 |
| P2 | 7 | 0 | 1 (P2-6) | 0 | 6 |

## 3. Tekniske kontroller udført af teamet (2026-12-04)

| Kontrol | Resultat | Detaljer |
|---|---|---|
| Hele testsuiten på `390eac2` | **PASS 42 / FAIL 0 / SKIP 1** | `node scripts/run-checks.mjs --require-db` mod en **isoleret, midlertidig** Postgres (`heliumdb`, lokal klynge, port 55432, skema via `pnpm --filter db push`). Klyngen er slettet bagefter. SKIP = `capture-office-baseline` (bevidst). Arbejdstræet på RC er uændret. |
| Købsintegration (`shop-integration`) | **28/28 PASS** | Bl.a.: sandbox-køb i isoleret testøkonomi, aldrig i produktions-wallets (14); wallet-miljøisolation, refusion/clawback, replay- og rækkefølgesikkerhed (13); TRANSFER-replay uafhængig af rækkefølge og dubletter (16); låste sandbox-quotes med replay, samtidighed og retry (22); Remove Ads overlever geninstallation, flere enheder og gentagne restores (15); opgradering 1.1.0 → build A → build B bevarer produktions-wallet'en (23); én wallet pr. domæne (24). |
| Idempotens i databasen (kode) | **OK** | `lib/db/src/schema/club-shop.ts`: transaktioner har `event_id` som primærnøgle, `transaction_id` er unik, og hver quote kan kun bruges én gang (unikt indeks). Rewarded-krav er unikke pr. bruger og døgn. Et RevenueCat-event kan derfor ikke kreditere to gange. |
| Klientkreditering | **PASS** | `check:shopCredit` (alle fem beløb, save/reload/replay) og `check:shopSync` (kredit, clawback efter reload, single-flight). Det matcher ejerens "ingen dobbeltkreditering efter genstart". |
| Staging/produktion i builden | **PASS** | `test-save-build-guard`: `eas.json staging-a` peger på `fci-staging.replit.app`, og test-save er kun slået til i staging-a. `check:testSave`: loaderen er ikke med i produktionsbuilds, og produktionsnøgler skrives aldrig. Gate 1.7 (miljøvariabler) er tidligere verificeret. |
| Annoncepolitik | **PASS** | `check:adPolicy` (tomgang 59→59 / 29→29 / 19→19 annoncer). |
| Offline uden kampe | **PASS** | `check:offline`, `check:clock`. |

**Kunne ikke udføres herfra:**

| Kontrol | Status | Årsag |
|---|---|---|
| Stagingserverens logs | Ikke udført | Teamet har ingen adgang til Replit. |
| Købstransaktioner i staging-DB'en | Ikke udført | Ingen adgang til databasen. |
| RevenueCat-transaktioner og webhook-leverancer | Ikke udført | Ingen adgang til dashboardet. Der er bevidst heller ingen RevenueCat-nøgle i miljøet. |
| `/api/shop/status` og `/api/healthz` på staging og produktion | Ikke udført | Netværket herfra afviser `replit.app` (proxy 403). |

**Konklusion på punkt 3–5:** idempotens og korrekt kreditering er **teknisk dokumenteret i kode og tests**, men **ikke verificeret mod de faktiske staging-data**. Isolation mellem staging og produktion er dokumenteret i build-konfigurationen og testene, men **ikke** i serverlogs eller databaser. Det kræver ejerens dashboard-adgang (§5).

## 4. Resterende tests

**P0 (kræves for Gate 2 = GO):**
- P0-3 (migrering én gang) og P0-5 (ny klub).
- P0-6 (beløbet $60 dokumenteret).
- P0-9 og P0-11 (bevis fra server og RevenueCat).
- P0-0 (shop/status).
- Restdelene af P0-4, P0-7 og P0-12.
- P0-1 (backup registreret).

**P1 (skal være kørt):** P1-1 tællinger, P1-2 (bestemmer D9), P1-3, P1-4, P1-5, P1-6, P1-7, P1-8, P1-9, P1-10, P1-11, P1-12 og P1-13.

**P2 (hvis tid):** P2-1 til P2-5 og P2-7, samt restdelene af P2-6.

## 5. Ejerens korte liste

**Ved skrivebordet (ca. 15 min, ingen telefon):**
1. **Staging-log** i Replit (fci-staging → Deployments → Logs): screenshot af kaldene fra testtidspunktet (`POST /api/shop/session`, `/api/shop/quote`, webhook).
2. **Staging-DB:**

   ```sql
   SELECT app_user_id, environment, created_at FROM club_empire_shop_wallets ORDER BY created_at DESC LIMIT 5;
   ```

   Forventet: ny række med `SANDBOX`. Kør også:

   ```sql
   SELECT count(*) FROM club_empire_shop_transactions;
   ```
3. **Produktion, kun læsning:** tæl wallets og transaktioner i produktions-DB'en, og se, at produktionsloggen ikke viser testenheden.
4. **RevenueCat:** Customers → staging-wallet'ens App User ID. Forventet: købene vises som **Sandbox**, og webhooken er leveret til STAGING-webhooken.
5. **Safari:** `https://fci-staging.replit.app/api/shop/status`, screenshot (P0-0).

**På iPhone (ca. 45–60 min):**
6. **P0-3:** notér netto/min og tribunepris, luk appen og åbn igen, vent 5 min, åbn igen. Samme tal forventes.
7. **P0-5 og P0-6 på en frisk klub** (en anden enhed, eller til sidst på U): startkasse $25, og kassen før/efter hver milepæl, i alt $60.
8. **P0-7:** luk appen i 30 min. Forventet: samme `MATCHDAY n` og opsummeringen "while you were away".
9. **P0-12:** notér, om Remove Ads blev købt på U eller N, og tryk "Restore purchases" én gang (på U til sidst).
10. **P1-1:** tæl annoncerne i 30 min kun med ungdom (forventet 0) og med Senior (1 pr. 2 kampe).
11. Resten af P1 efter behov (22, tabellen P1).

Det er fint at sende fund i kort form (ID + OK/FEJL + tal), gerne med screenshots.

## 6. GO/NO-GO for Build A

| Spørgsmål | Vurdering |
|---|---|
| Er Build A stabil nok til at fortsætte som release candidate? | **GO.** Ingen fejl er rapporteret, ingen crash, og de kritiske købs- og saveflows virker ifølge ejeren. De tekniske kontroller er grønne (42/0/1, købstest 28/28). |
| Er der fund, der giver NO-GO? | **Nej.** Der er ingen FEJL i nogen testcase. |
| Er Gate 2 (grundlaget for Build B) GO? | **Ikke endnu – betinget.** 5 af 15 P0 er OK, 6 er delvist og 4 er ikke kørt/registreret, og P1 er stort set ikke kørt. Det, der mangler, er især **bevis**: staging-logs, DB og RevenueCat (P0-9, P0-11), migreringen (P0-3), ny klub og $60 (P0-5, P0-6). |
| Største restrisiko | At sandbox-købet ikke er registreret som `SANDBOX` på staging, eller at et kald fra testenheden har ramt produktionen. Begge dele er udelukket i kode og tests, men ikke bekræftet i de faktiske data. Det lukkes med punkt 1–4 i §5. |

**Anbefaling:** behold `390eac2` uændret som release candidate. Ejeren gennemfører §5 punkt 1–5 (skrivebord) og 6–9 (iPhone). Når alle P0 er OK, og P1 er kørt, er Gate 2 GO. Build B, upload og publicering kræver stadig hver deres særskilte godkendelse. Staging er under budgetkontrol (dagligt tjek, stop ved $1,50/dag eller $9 i alt) og skal unpublishes senest 31.12.2026.

## 7. Ejerens beslutning (2026-12-04)
Ejeren accepterer status ovenfor. **Gate 2 forbliver afventende**, indtil de manglende tests og dokumentationen er på plads. Automatiske tests (§3) **erstatter ikke** dokumentationen fra staging (logs, DB), RevenueCat og den fysiske iPhone (§5).
