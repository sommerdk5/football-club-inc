# 40 – Produktionspakke: Football Club Inc. 2.0.0 (10)

**Til:** ejeren. **Dato:** 8.12.2026. **Mål:** offentlig lancering **søndag 20. december 2026**.
**Kode:** **`1bbaaff`** på `claude/next-integration`, dvs. den kode, du testede som TF-B 2.0.0 (9) og endeligt godkendte 8.12.2026. EAS-profil **`production`** = build **10**.
**Hvad dette er:** kun dokumentation. Ingen agent har bygget, uploadet, deployet eller ændret noget i App Store Connect, RevenueCat, AdMob, Apple, Replit eller databasen. **Du udfører hvert trin selv, og kun efter din egen særskilte godkendelse af netop det trin.**
**Hvor:** hjemme-PC (Windows), Kommandoprompt, `C:\fci-build`. Replit, RevenueCat, AdMob og App Store Connect i browseren.

| Fil | Indhold |
|---|---|
| **40** (denne) | Overblik, rækkefølge, tidsplan, alle beslutninger |
| [41](41-produktion-build10-hjemme.md) | Trin E: byg og upload 2.0.0 (10) (spejler [31](../testflight/31-tf-b-hjemme.md)) |
| [42](42-build10-smoke.md) | Trin F: 10 minutters røgtest i TestFlight |
| [43](43-app-store-connect.md) | Trin G: alle ASC-felter og tekster, klar til at kopiere |
| `web/privacy.html`, `web/index.html` | Trin A: privatlivspolitik og supportside, klar til upload |

Henvisninger: **RB** = `prod-readiness-runbook.md`, **MIG** = `migrationer-produktion.md`, **PCC** = `privacy-consent-check.md` (alle i denne mappe). **R-11** = `claude/testflight-plan:CLAUDE_REVIEW/testflight/11-database-backup-migration-rollback.md`.

---

## 1. Overblik: trin i rækkefølge

| Trin | Hvad | Afhænger af | Skal være klar før | Hvem | Tid (skøn) | Risiko |
|---|---|---|---|---|---|---|
| **A** | Udgiv privatlivspolitik og supportside | – | E, F, G, H | Ejer | 30 min | Lav |
| **B** | Migrationer 0001/0002: read-only kontrol (+ evt. backup og kørsel) | – | C1 | Ejer | 15 min (+1–2 t, hvis de mangler) | **Høj**, hvis de mangler |
| **C1** | Deploy produktionsserver fra `1bbaaff` | B | F, H | Ejer | 1 t + 1 t overvågning | Mellem |
| **C2** | RevenueCat: sandbox-vej til App Review + Production-webhook og secrets | C1 | H | Ejer | 45 min | Mellem |
| **C3** | Aktiveringspost `--min-version 2.0.0` (låsene åbnes) | Apple-godkendelse (H) | Release | Ejer | 30 min | Mellem |
| **C4** | Rotér/fjern RevenueCat Test Store-nøglen i `.replit` linje 25 | – | Helst før release (kan vente) | Ejer | 20 min | Lav |
| **D** | AdMob live-klar (inkl. GDPR-besked) | – | E (anbefalet), H | Ejer | 45 min | Mellem |
| **E** | Byg + upload 2.0.0 (10) | A, D, dine beslutninger | F | Ejer | 1–1,5 t + Apples behandling (15–30 min) | Lav |
| **F** | TestFlight-røgtest af build 10 | E, A, B, C1 | G (valg af build), H | Ejer | 10 min | Lav |
| **G** | App Store Connect udfyldes | A (URL'er), F (build) | H | Ejer | 2–4 t (mest screenshots) | Lav |
| **H** | Submit for Review → godkendelse → manuel release 20.12. | A–G, C2 | – | Ejer + Apple | 10 min + Apple 1–2 døgn | **Mellem** (afvisning) |
| **I** | Rollback- og hændelsesplan; staging Unpublish senest 31.12. | – | Klar før release | Ejer | Læses før release | – |

Kort fortalt:
- **A** og **D** → **E** (byg) → **F** (røgtest) → **G** (ASC) → **H** (indsend).
- **B** → **C1** (server) → **F** og **C2** (RevenueCat) → **H**.
- **H** → Apple godkender → **C3** (aktivering) → **release 20.12.**
- **C4** er uafhængig. **I** skal være læst før release.

---

## 2. Trinene

Hvert trin slutter med en **STOP**-port. Intet trin må startes, før du har godkendt netop det trin.

### A. Udgiv privatlivspolitik og supportside

**Hvad:** upload to færdige filer til dit webhotel på as-studio.dk. URL'erne er uændrede:
| Fil i repoet | Upload som | URL |
|---|---|---|
| `CLAUDE_REVIEW/launch/web/privacy.html` | `footballclubinc/privacy.html` | `https://as-studio.dk/footballclubinc/privacy.html` (fast kodet i appen, `game/contracts/privacy.ts`) |
| `CLAUDE_REVIEW/launch/web/index.html` | `footballclubinc/index.html` | `https://as-studio.dk/footballclubinc/` (Support URL i ASC) |

Filerne er de rettede v2-udgaver (PCC §7). Supportsiden siger nu korrekt, at Contact Support udfylder adresse, emne og **én linje med appversionen, som spilleren kan rette** (verificeret i `supportContact.js` og `components/appVersion.ts`: `App version 2.0.0 (10)`). Kontaktadressen er kun `kontakt@as-studio.dk`.

**Åbne beslutninger før upload:**
- ☐ ejeren: **§7 årlig gennemgang.** Politikken lover: "We review them at least once a year and delete or anonymise records that are more than 5 years old, and we delete them earlier if you ask us to." Serveren har **intet** automatisk slette-job (kun udløbne reklame-koder slettes automatisk, PCC §7 pkt. 3). Siger du ja, forpligter du dig til en manuel gennemgang hvert år (forslag: hver december) og til sletning på anmodning (manuel SQL og sletning hos RevenueCat). Siger du nej, skal teksten skrives om før udgivelse.
- ☐ ejeren: **"Last updated"-dato.** Filen siger "6 December 2026". Ret den i `privacy.html` (linje 16) til den dag, du uploader (fx "9 December 2026").
- ☐ ejeren: **Backup-udelukkelse** (PCC §7, beslutning c): teksterne siger, at spillets data **ikke** er med i iCloud-backup. Det er sandt for koden i dag. Ønsker du det anderledes, kræver det en kodeændring og en ny build. Anbefaling: behold.
- ☐ ejeren: **AdMob GDPR-besked** er publiceret (se D2). Politikken §3 beskriver Googles samtykkeformular og forudsætter den.

**Tjek efter upload:** ☐ begge URL'er åbner i Safari på iPhonen ☐ ingen "Draft" ☐ datoen er rigtig ☐ linket "privacy policy" på supportsiden virker.
**Hvem:** ejer. **Tid:** 30 min. **Risiko:** lav. Uden siden risikerer du afvisning (5.1.1(i)), og appens link peger på en død side.
**Rollback:** læg den gamle side tilbage (gem en kopi først). URL'en skal blive ved med at virke, så længe appen er til salg.

**STOP – kræver ejerens særskilte godkendelse** ("godkendt udgiv politik og supportside", inkl. de fire beslutninger ovenfor).

### B. Migrationer 0001/0002 i produktionsdatabasen

**Hvorfor:** den nye server (C1) bruger tabellerne og kolonnerne fra 0001 og 0002. Uden dem svarer `/api/shop/status` `schemaReady:false`, butikken slås fra, **App Review kan ikke købe** (sandsynlig afvisning), og live-køb kan ikke aktiveres (MIG §4). **2.0.0 afhænger af dem.** Repoet kan ikke afgøre, om de er kørt. Alt peger på, at de **ikke** er (MIG §2: sidst kendte publicering `72d8c66` 2.12., migrationerne er skrevet 3.12.).

**B1 – read-only kontrol (du kører den):**
- **Hvor:** Replit → produktions-Repl'en → databaseværktøjet → vælg **produktionsdatabasen** (den, Deployments bruger) → SQL-vinduet. **Ikke** Shell-fanen med `psql "$DATABASE_URL"`, for den peger normalt på udviklingsdatabasen. Replits menunavne er ikke kontrolleret.
- **Hvad:** én `SELECT`. Den opretter, ændrer og sletter intet og låser ingen tabeller.

```sql
SELECT
  current_database() AS database,
  to_regclass('public.club_empire_shop_wallets') IS NOT NULL AS grund_wallets,
  to_regclass('public.club_empire_shop_webhook_events') IS NOT NULL AS grund_webhook_events,
  to_regclass('public.club_empire_shop_adjustments') IS NOT NULL AS m0001_adjustments,
  to_regclass('public.club_empire_shop_ad_free_owners') IS NOT NULL AS m0002_ad_free_owners,
  to_regclass('public.club_empire_shop_ownership_transfers') IS NOT NULL AS m0002_transfers,
  to_regclass('public.club_empire_shop_activation') IS NOT NULL AS m0002_activation,
  to_regclass('public.club_empire_shop_webhook_health') IS NOT NULL AS m0002_webhook_health,
  (SELECT count(*) FROM information_schema.columns
    WHERE table_schema = 'public'
      AND (table_name, column_name) IN (('club_empire_shop_wallets','environment'),
                                        ('club_empire_shop_webhook_events','purchaser_key'),
                                        ('club_empire_shop_ad_claims','purchaser_key'))) AS m0002_kolonner_af_3,
  to_regclass('drizzle.__drizzle_migrations') IS NOT NULL AS drizzle_journal_findes;
```

| Svar | Betydning | Næste skridt |
|---|---|---|
| `grund_wallets` eller `grund_webhook_events` = **f** | Forkert database | **STOP**, send os rækken |
| Alle `m0001_…`/`m0002_…` = **f**, kolonner = **0** | Ikke kørt (forventet) | B2: backup → `0001.up.sql` → `0002.up.sql` |
| `m0001_adjustments` = **t**, resten **f**, kolonner = **0** | Kun 0001 kørt | B2: backup → kun `0002.up.sql` |
| Alle = **t** og kolonner = **3** | Strukturen findes | B2 kun `0002.up.sql` (idempotent, udfylder backfill), derefter R-11 §6.3 |
| Blandet / kolonner = 1–2 | Halvt anvendt | **STOP**, send os hele rækken |

☐ ejeren: notér svaret her: ________________________

**STOP – kræver ejerens særskilte godkendelse** ("godkendt migration 0001/0002") før B2.

**B2 – kun hvis de mangler:** RB §1 (R-11 §1–§6): snapshot-backup og checksums → `0001.up.sql` → `0002.up.sql` (filer fra `1bbaaff`: `lib/db/migrations/`, `-v ON_ERROR_STOP=1`, `lock_timeout 5s`) → verificér (`SELECT count(*) FROM club_empire_shop_activation;` = 0). Begge er additive og idempotente, og den gamle server ignorerer dem, så de kan køres før deployet uden at forstyrre spillerne.
**Hvem:** ejer. **Tid:** 15 min (B1), 1–2 t (B2). **Risiko:** B1 ingen. B2 mellem (skemaændring i produktion; afbødet af backup). **Rollback:** R-11 §7 (mildeste først; `0002.down.sql` kun efter eksport).

**STOP – kræver ejerens særskilte godkendelse** før C1.

### C. Server, RevenueCat og aktivering

**C1 – deploy produktionsserveren fra `1bbaaff`** (RB §2 trin 1–4). Serverkoden i `1bbaaff` indeholder sikkerhedsfixet `e8ef33d` (verificeret: `e8ef33d` er forfader til `1bbaaff`). Serveren og appen kommer altså fra samme commit.
1. ☐ Produktions-Repl'en: check `1bbaaff` ud, `git status` ren.
2. ☐ Secrets: tilføj **ikke** `TRUST_PROXY_*` eller `CORS_ALLOWED_ORIGINS` (medmindre staging viste behov). Rør **ikke** `ENABLE_APPLE_PRODUCTION_PURCHASES` eller `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` endnu.
3. ☐ Publish (Replit Deployments).
4. ☐ `https://club-empire.replit.app/api/healthz` → 200.
5. ☐ `https://club-empire.replit.app/api/shop/status` → `schemaReady:true`, `webhookConfigured:true`, `appleProductionPurchasesEnabled:false`, `productionPurchasesBlockedReason:"flag_off"`.
6. ☐ Deploy-loggen: linjen "Client IP derivation" viser `derivedIp: "public"`. Hold øje med 429-fejl og shop-fejl den første time.

**Rollback:** deploy forrige version fra Replits historik. Databasen forbliver migreret (additivt).

**STOP – kræver ejerens særskilte godkendelse** ("godkendt server-deploy") før C1, og igen før C2.

**C2 – RevenueCat før indsendelsen** (RB §3 og §9 F1–F3, kun ret det, der er forkert):
- ☐ Sandbox Testing Access = **Anybody**. ☐ Restore behaviour = **Transfer to new App User ID**.
- ☐ En **Sandbox**-webhook til `https://club-empire.replit.app/api/shop/webhook/revenuecat` (app-id'et står i RB §3) med events `initial_purchase`, `non_renewing_purchase`, `cancellation`, `refund_reversed`, `transfer`. "Send test event" → `{"received":true,"test":true}`. Uden den sidder App Reviews køb fast i "pending".
- ☐ Offering `club_empire_cash` med 6 pakker; entitlement `ad_free` ↔ `dk.asstudio.footballclubinc.remove_ads`.
- ☐ **Production-webhook** til `https://club-empire.replit.app/api/shop/webhook/revenuecat/production` (route verificeret i `routes/shop.ts`) med en **ny, unik** secret (≠ sandbox). Samme værdi i Replit Secret `REVENUECAT_PRODUCTION_WEBHOOK_SECRET`. Sæt `ENABLE_APPLE_PRODUCTION_PURCHASES=true`. Genstart. "Send test event" på Production-webhooken (lås 4).
- ☐ `/api/shop/status` viser nu `productionPurchasesBlockedReason:"not_activated"`, dvs. live-køb er stadig **lukket** (lås 3 mangler). Det er meningen indtil C3.

**Rollback:** slå den tilføjede webhook fra. Nødstop for sandbox-køb: `SANDBOX_TEST_ECONOMY=off`.

**STOP – kræver ejerens særskilte godkendelse** ("godkendt RevenueCat produktion").

**C3 – aktiveringspost, først efter Apples godkendelse og før release** (RB §9 F4–F5). Din beslutning 5.12.: `--min-version 2.0.0`.
```
pnpm --filter @workspace/api-server run shop:activation status --database <prod-db-navn>
pnpm --filter @workspace/api-server run shop:activation activate --min-version 2.0.0 --by <initialer> --database <prod-db-navn> --confirm ACTIVATE-LIVE-PURCHASES
```
(Kør i produktions-Repl'en med produktionsdatabasens `DATABASE_URL`. `--database` skal være præcis navnet fra B1's kolonne `database`, ellers nægter scriptet.)
Kontrol: `curl -H "x-club-empire-app-version: 2.0.0" https://club-empire.replit.app/api/shop/status` → `appleProductionPurchasesEnabled:true`. Uden headeren → `false` + `update_required`.
**Hvorfor efter godkendelsen:** før release findes der ingen App Store-installationer, og App Review køber i sandbox. Med manuel release ser ingen kunde mellemtilstanden "Live purchases are paused".
**Rollback:** `shop:activation deactivate --database <prod-db-navn> --by <initialer>` virker straks uden genstart. Deaktivér altid **før** du ændrer eller slår Production-webhooken fra.

**STOP – kræver ejerens særskilte godkendelse** ("godkendt aktivering live-køb").

**C4 – RevenueCat Test Store-nøglen i `.replit`.** Filen `.replit` i repoets rod, **linje 25**, sektionen `[userenv.development]`, variablen `EXPO_PUBLIC_REVENUECAT_TEST_API_KEY`, indeholder en Test Store-nøgle i klartekst. Værdien gengives ikke her.
1. ☐ RevenueCat → projektets API-nøgler → **rotér/tilbagekald** Test Store-nøglen.
2. ☐ Fjern værdien fra `.replit` (i Replit-workspacet og i repoet; det sidste er en kodeændring, som vi laver i en separat PR efter dit ja). Git-historikken omskrives kun, hvis du beslutter det særskilt.
3. ☐ En ny dev-nøgle ligger kun i Replit Secrets, aldrig i repoet.

Build 10 indeholder **ikke** nøglen: `production`-profilen har ingen `EXPO_PUBLIC_REVENUECAT_TEST_API_KEY` (verificeret i `eas.json`). Risikoen ved at vente er test-økonomi-misbrug og webhook-støj, ikke rigtige penge (RB §2 trin 5). Kan vente til efter lanceringen.

**STOP – kræver ejerens særskilte godkendelse** ("godkendt rotér Test Store-nøgle").

### D. AdMob live-klar

Live-annoncer er bygget ind i build 10 (`EXPO_PUBLIC_ADMOB_LIVE_ADS=true`). De vises kun på App Store-installationer (StoreKit `production`). **Der er ingen fjernkontakt for annoncer i appen.**
1. ☐ AdMob → Apps: iOS-appen og de to enheder i koden er **aktive** (id'er i RB §4.1, verificeret mod `components/adPolicy.ts`).
2. ☐ **Privacy & messaging → GDPR-besked publiceret** for appen, med politik-URL'en fra A. Uden den viser UMP intet i EØS, og appen anmoder ikke om annoncer der (PCC F-4).
3. ☐ app-ads.txt på `https://as-studio.dk/app-ads.txt` og "verified" i AdMob. Developer website i ASC = `https://as-studio.dk`.
4. ☐ Rewarded SSV callback = `https://club-empire.replit.app/api/shop/webhook/admob` (route verificeret).
5. ☐ Registrér dine egne enheder som testenheder, **før** du installerer App Store-versionen (undgå ugyldig trafik).
6. ☐ Betalingsprofil og skat i AdMob udfyldt (kun for udbetaling).
7. Valgfrit (kodeændring, ikke i build 10): Googles fulde SKAdNetwork-liste (PCC F-5). Påvirker kun indtægt.

**Antagelse (ikke verificeret):** når appen er live, skal den evt. kobles til App Store-opslaget i AdMob, og Google kan lave sin egen app-gennemgang. Indtil da kan annoncefyldningen være lav. Det påvirker indtægt, ikke appen.
**Hvem:** ejer. **Tid:** 45 min. **Risiko:** mellem (indtægt og samtykke). **Rollback:** sæt annonceenhederne på pause i AdMob. Appen virker videre, der kommer bare ingen annoncer.

**STOP – kræver ejerens særskilte godkendelse** ("godkendt AdMob live").

### E. Produktionsbuild 2.0.0 (10)

Følg [41](41-produktion-build10-hjemme.md). Den spejler 31 men med profilen `production` og commit `1bbaaff`, inkl. **build-nummer-tjekket: 10 > 9** (TF-B) i App Store Connect.
Verificeret i `eas.json` @ `1bbaaff`: samme 36 flag som `tf-a` + `settings.privacyPolicy` (= 37), `EXPO_PUBLIC_ADMOB_LIVE_ADS=true`, `EXPO_PUBLIC_DOMAIN=club-empire.replit.app`, `credentialsSource: local`, `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX=true`, ingen test-save, `FCI_IOS_BUILD_NUMBER=10`.
**Hvem:** ejer. **Tid:** 1–1,5 t. **Risiko:** lav (samme kode som TF-B). **Rollback:** et dårligt build sendes bare ikke ind. Hæv ikke selv build-nummeret.

**STOP – kræver ejerens særskilte godkendelse** ("godkendt produktion build 10" og derefter "godkendt upload build 10").

### F. TestFlight-røgtest af build 10

Følg [42](42-build10-smoke.md): ca. 10 min, kun P1, **ingen køb**. Appen starter, din save er bevaret, Shop viser rigtige priser, privatlivslinket åbner URL'en, Contact Support virker, og TestFlight viser testannoncer ("Test Ad") i stedet for live-annoncer, som forventet.

**STOP – kræver ejerens særskilte godkendelse** ("røgtest build 10 OK").

### G. App Store Connect

Følg [43](43-app-store-connect.md): navn, undertitel, beskrivelse uden "kids" (2.3.8), What's New med D5-linjen, screenshots, alder **4+** og **Made for Kids: No**, App Privacy felt for felt, IAP'er, Review Notes, Support-/Privacy-URL og copyright `© 2026 AS Studio`. Teksterne er klar til godkendelse.
**Hvem:** ejer. **Tid:** 2–4 t. **Risiko:** lav (alt kan rettes frem til H).

**STOP – kræver ejerens særskilte godkendelse** af tekster, App Privacy og screenshots.

### H. Submit for Review og release

1. ☐ Tjek før indsendelse: A–G færdige, C1 og C2 gjort, `/api/shop/status` = `schemaReady:true`. Oversigten viser version **2.0.0**, build **(10)** og **6 IAP'er**.
2. ☐ **Version Release = "Manually release this version"** (anbefalet). Så bestemmer du selv datoen: Apple kan godkende på en vilkårlig dag, og appen går først live, når du trykker. Desuden kan du gøre C3 færdig mellem godkendelse og release.
3. ☐ **Add for Review → Submit to App Review.**
4. Under review: intet at gøre. Revieweren køber i sandbox. Ved afvisning: læs begrundelsen, skriv til os, ret, byg **11** (ny godkendelse), indsend igen.
5. Efter godkendelse: **C3**, derefter **søndag 20.12.: "Release this version"**.
6. ☐ Inden for den første time på din egen App Store-installation (ikke TestFlight): Shop viser "App Store" og "Confirm purchase", live-annoncer (ikke "Test Ad"), og privatlivslinket virker. Ét rigtigt Small-køb (9 kr.) krediteres én gang (RB §10, R-08 Phase G).

**Hvem:** ejer + Apple. **Tid:** 10 min + Apples review. **Risiko:** mellem (afvisning, se tidsplanen). **Rollback:** "Remove from review", før review starter.

**STOP – kræver ejerens særskilte godkendelse** ("godkendt indsend 2.0.0"), og igen før release ("godkendt release 2.0.0").

### I. Rollback og hændelser

**Vigtigt fund:** der findes **ingen fjernkontakt (kill-switch) for funktionsflagene** i `1bbaaff`. `applyKillSwitch()` findes i `game/contracts/featureFlags.ts`, men intet i appen kalder den, og serveren har intet endpoint til det (verificeret med grep). Registrets felt "serverMayDisable" har derfor ingen virkning. Alle 37 flag ligger fast i build 10.

**Det, serveren *kan* slå fra (uden ny build):**
| Problem | Kontakt | Virkning |
|---|---|---|
| Fejl ved live-køb | `shop:activation deactivate` (C3) | Straks: ingen nye live-køb. Betalte køb leveres stadig |
| Misbrug af sandbox-køb | Secret `SANDBOX_TEST_ECONOMY=off` | Sandbox-butikken lukker (også for App Review) |
| Live-køb helt fra | Secret `ENABLE_APPLE_PRODUCTION_PURCHASES` fjernes + genstart | Lås 1 lukker |
| For mange 429-fejl | `SHOP_RATE_LIMIT_SESSION_MAX=0` og `SHOP_RATE_LIMIT_QUOTE_MAX=0` | Rate limiter fra |
| Ny server fejler | Deploy forrige version i Replit | Databasen forbliver migreret |
| Annonceproblem | Sæt enhederne på pause i AdMob; ret eller afpublicér UMP-beskeden | Ingen annoncer; appen virker |

**Crash eller alvorlig fejl i selve appen (ingen binær rollback):** App Store kan ikke rulle en binær fil tilbage.
1. ☐ Saml data: ASC → TestFlight/Xcode Organizer → Crashes (appen har intet crash-SDK), samt tid, skærm og iOS-version.
2. ☐ Mildeste først: deaktivér køb eller sæt annoncer på pause, hvis fejlen er der.
3. ☐ Hotfix: vi retter på en gren. Er fejlen bag et flag, kan rettelsen være at **fjerne flaget fra `production`-listen** (kun `eas.json`, ingen anden kode). Ny build **11** (2.0.1), TestFlight-røgtest som 42, indsend.
4. ☐ **Expedited Review:** ved kritisk fejl, anmod via Apples formular "Request an expedited app review" (developer.apple.com → Contact → App Review). Begrund kort med crash og antal ramte. Apple bevilger det ikke altid (URL og menunavne er ikke kontrolleret i denne session).
5. Sidste udvej: **Remove from Sale** i ASC. Eksisterende installationer virker videre offline.

**Juleperioden (antagelse):** Apple har tidligere haft nedsat kapacitet omkring 23.–27. december. Det påvirker ikke 20.12., men en hotfix lige efter lanceringen kan tage længere tid.

**Staging:** ☐ ejeren: **afpublicér (Unpublish) `fci-staging` i Replit senest torsdag 31.12.2026.** Staging er kun godkendt til 31.12.2026. Efter lanceringen bruges den kun af TestFlight-builds 8 og 9 (`tf-a`). Rør den ikke før release (den er din fallback til at teste en hotfix med "Load test save").

**STOP – kræver ejerens særskilte godkendelse** for hver handling i dette afsnit.

---

## 3. Tidsplan til 20.12.2026 (inkl. Apples review)

Apples review tager typisk 1–2 døgn, men det er ikke garanteret. Planen giver plads til **én afvisning**.

| Dag | Trin | Note |
|---|---|---|
| **Tir 8.12.** | Læs pakken, giv **alle beslutninger på én gang** (§4) | I dag |
| **Ons 9.12.** | A (politik + support), B1 (read-only SQL), evt. B2, D (AdMob) | B afgør, om C1 kan ske torsdag |
| **Tors 10.12.** | C1 (deploy + 1 t overvågning), C2 (RevenueCat), E (byg + upload build 10) | |
| **Fre 11.12.** | F (røgtest 10 min), G (ASC, screenshots), **H: Submit** | **Mål for indsendelse** |
| Lør 12.–søn 13.12. | Apple review | Antagelse: Apple reviewer også i weekender |
| **Man 14.12.** | **Seneste anbefalede indsendelse** | Giver tid til én afvisning |
| Man 14.–tirs 15.12. | Forventet godkendelse. Ved afvisning: ret, build 11, indsend igen senest **ons 16.12.** | |
| **Ons 16.12.** | **Sidste mulige indsendelse** (uden buffer) | Senere end 16.12. = 20.12. er i fare |
| Efter godkendelse, senest **lør 19.12.** | C3 (aktivering), test `/shop/status` med header | |
| **Søn 20.12.** | **Release this version** + tjek inden for 1 time | |
| Senest **tors 31.12.** | Unpublish staging; evt. C4 | |

**Risici for datoen:**
- **B mangler migrationer:** +1–2 t den dag. Glemmes det, fejler App Reviews køb → afvisning (≈ 2–4 dages tab).
- **Afvisning efter 16.12.:** 20.12. kan ikke holdes. Beslutning: flyt datoen eller frigiv senere.
- **Release på en søndag:** du er selv til stede. Server og RevenueCat kører uden indgreb.

---

## 4. Ejerbeslutninger på én gang

Svar fx "ja til 1–17, 4: nej" osv. Intet udføres før dit svar, og hvert trin har sin egen STOP-port.

| # | Beslutning | Trin | Anbefaling |
|---|---|---|---|
| 1 | Pakken og tidsplanen (indsendelse 11.12., senest 14.12.; release 20.12.) | alle | Ja |
| 2 | Politik §7: du forpligter dig til en årlig manuel gennemgang + sletning på anmodning | A | Ja (ellers ny tekst) |
| 3 | "Last updated" = udgivelsesdatoen | A | Ja |
| 4 | Behold backup-udelukkelsen (data ikke i iCloud-backup) | A | Ja |
| 5 | Udgiv `web/privacy.html` og `web/index.html` på de faste URL'er | A | Ja |
| 6 | Kør read-only SQL (B1); hvis de mangler: backup + 0001/0002 (B2) | B | Ja |
| 7 | Deploy produktionsserveren fra `1bbaaff` | C1 | Ja |
| 8 | RevenueCat: sandbox-vej + Production-webhook + secrets (låsene 1, 2, 4) | C2 | Ja |
| 9 | Aktivering `--min-version 2.0.0` efter Apples godkendelse | C3 | Ja (besluttet 5.12.) |
| 10 | Rotér Test Store-nøglen og fjern den fra `.replit` (nu eller efter lancering) | C4 | Ja, efter lancering er OK |
| 11 | AdMob live, inkl. **bekræft GDPR-besked publiceret** | D | Ja |
| 12 | Byg og upload 2.0.0 (10) fra `1bbaaff`, profil `production` | E | Ja |
| 13 | Røgtest efter 42 før build 10 bruges | F | Ja |
| 14 | ASC-tekster i 43 (§2–§5, §12) som de står | G | Ja |
| 15 | App Privacy: **"Linked: Yes"** for User ID og Purchase History (ændrer beslutningen fra 5.12.) | G | Ja |
| 16 | Screenshots: 3 og 6 udskiftes (D2); kategori 2 = Strategy; lande; Marketing URL | G | Se 43 |
| 17 | Indsend med **manuel release**; release søndag 20.12. | H | Ja |
| 18 | Unpublish `fci-staging` senest 31.12.2026 | I | Ja |

---

## 5. Verificeret / antaget

**Verificeret i repoet (8.12.2026, kun læsning):**
- `eas.json` @ `1bbaaff`: `production` = `tf-a`s 36 flag + `settings.privacyPolicy` (37, samme rækkefølge), `ADMOB_LIVE_ADS=true`, domæne `club-empire.replit.app`, `credentialsSource: local`, Apple sandbox `true`, build 10, ascAppId `6840331126`. Fra `1bbaaff` til spidsen af `next-integration` er kun dokumentation ændret.
- `app.config.js` evalueret med production-env: 2.0.0 (10), `FC Inc.`, `usesNonExemptEncryption: false`; test-save afvises.
- Support: `kontakt@as-studio.dk`, emne "Football Club Inc. – Support", én redigerbar linje "App version 2.0.0 (10)". Privatlivs-URL i appen = den faste URL.
- Server: `e8ef33d` er med i `1bbaaff`. Routes `/shop/status`, `/shop/webhook/revenuecat`, `/shop/webhook/revenuecat/production`, `/shop/webhook/admob`. Scriptet `shop:activation` (status/activate/deactivate, `--database`, `--confirm ACTIVATE-LIVE-PURCHASES`).
- Ingen kill-switch for flag i brug. `.replit` linje 25 = Test Store-nøgle (værdi ikke gengivet).
- Butiks- og indstillingsetiketterne i Review Notes findes i koden.
- `web/privacy.html` og `web/index.html` er byte-identiske kopier af koordinatorens rettede v2-filer.

**Ikke verificeret / antaget:**
- Om produktionsdatabasen har 0001/0002 (kun B1 kan svare).
- Hvad der står i ASC, RevenueCat og AdMob i dag; menunavne dér og i Replit.
- Apples review-tid og juleperiode; Expedited Review-formularens placering.
- Googles aktuelle datadisclosure-liste (tjek samme dag som App Privacy).
- **Intet her er testet på en enhed.** Build 10 findes ikke endnu.
