# 07 – Sikkerhedsgennemgang: betalinger, annoncebelønninger og backend

**Rolle:** Security Specialist · **Dato:** 2026-12-03 · **Omfang:** `artifacts/api-server`, `lib/db` (club-shop), `lib/api-zod`, klientens shop-/annoncekode, dokumentation og agent-memory. Ingen repo-filer er ændret; der er ikke kontaktet RevenueCat, Apple, Google eller produktion.

---

## Sammenfatning

Betalingsbackenden er generelt solidt bygget: webhook-hemmeligheder sammenlignes timing-sikkert, sandbox- og produktionshemmeligheder er adskilt pr. miljø, kreditering er idempotent (unik `transaction_id`, unik `quote_id`, advisory lock pr. transaktion), quote-ejerskab og ack er bundet til wallet, og AdMob SSV verificeres med ECDSA over den rå query-streng, med engangs-nonce bundet til `user_id` og en 24-timers cooldown under rækkelås. Den eksisterende integrationstest **bestod** (kørt af mig, se Metode), og mine 14 egne prober bekræftede de vigtigste forsvar.

Der er **ingen kritiske fund**. Den vigtigste kontekst er, at spillets kontanter ligger i en lokal, klient-autoritativ gemmefil: en modificeret klient kan altid give sig selv vilkårlige kontanter og slå annoncer fra. Server-side "gratis kontanter"-vektorer har derfor begrænset reel effekt, mens de reelle risici handler om **rigtige penge og konfiguration ved produktionsstart**:

| # | Alvor | Fund (kort) |
|---|---|---|
| F1 | **Høj** (ved go-live) | Sandbox-/TestFlight- og Test Store-køb krediterer stadig kontanter, når produktionsgaten er slået til |
| F2 | Middel | RevenueCat Test Store-nøgle (`test_…`) er committed i `.replit` og git-historik |
| F3 | Middel | Refusion efter levering kan ikke trækkes tilbage (refund-misbrug) |
| F4 | Middel | Ingen rate limiting; uautentificeret, ubegrænset oprettelse af wallets |
| F5 | Middel | Betalte køb kan ende permanent uleverede (tabt wallet / forkert rækkefølge) → evig 503 |
| F6 | Lav | AdMob SSV: intet tidsstempel-tjek, demo-ad-unit på allow-list, ingen nøgle-genhentning ved ukendt `key_id` |
| F7 | Lav | Ad-free-bonus genkender sandsynligvis ikke `NON_RENEWING_PURCHASE` (funktionel fejl med sikkerhedsgate) |
| F8 | Lav | Ingen beskyttelse mod at sandbox- og produktionshemmelighed er ens |
| F9 | Lav | `cors()` med `*`, `x-powered-by`, ingen sikkerheds-headers, unødvendig `urlencoded` parser |
| F10 | Lav | `referenceRate` er klientstyret (kontantbeløb op til 2 mia.) |
| F11 | Lav | Shop-token og ad-free-flag i AsyncStorage (klient-tillid) |
| F12 | Lav | `/shop/status` afslører konfigurationstilstand; DB-fallback-hemmelighed giver inkonsistent status |
| F13 | Info | `pnpm audit --prod`: 1 kritisk + 2 moderate – alle i React Native/Expo dev-værktøjer, ikke i API-runtime |

---

## Metode

1. **Manuel kodegennemgang** af `artifacts/api-server/src/{app.ts,index.ts,routes/*.ts,lib/logger.ts}`, `lib/db/src/schema/club-shop.ts`, `lib/api-zod/src/shop.ts`, klientfilerne i scope (`shopApi.ts`, `CashShop.tsx`, `revenueCatProducts.ts`, `ads.ts`, `adPolicy.ts`, `adConsent.ts`, `adState.ts`, `SponsorMessage.tsx`, `game/shopCredit.ts`, `game/saveCheckpoint.ts`, `context/GameContext.tsx`, `app.json`), deploy-konfiguration (`.replit`, `.replit-artifact/artifact.toml`) og dokumenterne/memory-filerne nævnt i opgaven.
2. **Eksisterende test kørt:** `cd artifacts/api-server && DATABASE_URL=postgres://postgres@localhost:5433/heliumdb pnpm run test:shop` → `# pass 1 / # fail 0` (1 test, ~1,2 s).
3. **Egne prober** mod samme lokale DB (`heliumdb`, verificeret i scriptet; fixtures slettes bagefter):
   - `CLAUDE_REVIEW/simulations/security-probes.ts` + runner `CLAUDE_REVIEW/simulations/security-run.mjs`
   - Kørsel: `cd artifacts/api-server && DATABASE_URL=postgres://postgres@localhost:5433/heliumdb node ../../CLAUDE_REVIEW/simulations/security-run.mjs`
   - Output: `CLAUDE_REVIEW/test-results/security-probes.log` → `# pass 1 / # fail 0`. Resultater citeres som P1–P14 nedenfor.
4. **Hemmelighedsscanning:** `git grep` på arbejdstræet og `git log --all -p -S/-G` over hele historikken (100 commits) for `sk_`, `appl_`, `test_`, `goog_`, `AKIA`, `ghp_`, `AIza`, `whsec_`, private keys, `Bearer …`, `*_SECRET=…`, Postgres-URL'er med password. Værdier er maskeret i denne rapport.
5. **Afhængigheder:** `pnpm audit --prod` (virkede online).

Begrænsninger: Ingen RevenueCat-/AdMob-/App Store-konsol er inspiceret; påstande om RevenueCats adfærd (eventtyper, entitlement-deling mellem apps) er markeret "skal verificeres". P7 og P10 i probe-scriptet er ikke repræsentative (injiceret nøglefunktion uden cache; testapp uden `cors()`) – de tilsvarende fund bygger på kodelæsning.

---

## Fund

### F1 – Høj (ved go-live): Sandbox- og Test Store-køb krediterer kontanter, selv når produktionsgaten er slået til

- **Sted:** `artifacts/api-server/src/routes/shop.ts:99-108` (`revenueCatStoreMatchesEnvironment` accepterer altid `SANDBOX`), `:843-850` (gaten gælder kun `environment === 'PRODUCTION'`), `:944-1040` (kreditering uden miljøfilter). Til sammenligning filtrerer `latestAdFreeEntitlementEvent` (`:113-133`) korrekt på PRODUCTION, når gaten er på – kontantkreditering gør ikke.
- **Bevis:** P1: med `ENABLE_APPLE_PRODUCTION_PURCHASES=true` gav et `SANDBOX/APP_STORE`-køb `{"ignored":false}` og 1 kredit. P1b: samme for `SANDBOX/TEST_STORE` (`appd12e54454b`).
- **Exploit-scenarie:** Efter go-live kører samme backend både sandbox- og produktions-webhook. TestFlight-testere, App Review og enhver med et Apple sandbox-konto/Test Store-adgang (se F2) køber kontantpakker gratis, og serveren leverer dem som verificerede køb til et produktions-wallet.
- **Konsekvens:** "Verificerede" købsdata blandes med gratis testkøb; enhver fremtidig server-autoritativ økonomi, statistik over omsætning eller support-afstemning bliver forurenet. Direkte økonomisk tab er begrænset, fordi kontanter er lokale (se Sammenfatning), men det bryder netop den sandbox/produktions-adskillelse, som dokumentationen (`production-payments-readiness.md:45-49`) lover.

### F2 – Middel: RevenueCat Test Store-nøgle er committed

- **Sted:** `.replit:25` (`EXPO_PUBLIC_REVENUECAT_TEST_API_KEY = "test_FlqW…"`), i historikken siden mindst commit `292a67e`. `.replit:30` indeholder også iOS-SDK-nøglen `appl_Sigx…` – den er en offentlig SDK-nøgle og i sig selv ikke en hemmelighed.
- **Klient:** `CashShop.tsx:51,160-162` bruger kun Test Store-nøglen i `__DEV__`, men `EXPO_PUBLIC_*` indlejres ved bundling, hvis variablen findes i build-miljøet.
- **Exploit-scenarie:** Alle med adgang til repoet (eller et dev-bundle) kan konfigurere RevenueCat-SDK'et med Test Store-nøglen og `appUserID` = eget `ce_…`-id (læsbart i AsyncStorage) og lave gratis "køb". Når Test Store-events når webhooken (koden accepterer dem, F1), krediteres kontanter, og mens gaten er slukket tæller en Test Store Remove Ads-event som ad-free-berettigelse til sponsorbonussen (`shop.ts:127-132`). **Skal verificeres:** om RevenueCat lader en Test Store-købt `ad_free`-entitlement være aktiv i iOS-appens `CustomerInfo` for samme app-user-id; i så fald kan reklamefri status opnås gratis i produktion.
- **Konsekvens:** Gratis køb/entitlements; nøglen kan ikke "fjernes" fra git-historik uden rotation.
- **Ikke fundet:** Ingen RevenueCat secret keys (`sk_`), ingen webhook-hemmeligheder, ingen private nøgler, AWS-/GitHub-/Google-nøgler eller DB-passwords i arbejdstræ eller historik. Testenes "hemmeligheder" er tydeligt syntetiske.

### F3 – Middel: Refusion efter levering kan ikke trækkes tilbage

- **Sted:** `shop.ts:892-942` sætter `reversedAt`, og `/shop/credits` (`:458-500`) skjuler kun ikke-kvitterede tilbageførte kreditter. Der findes intet endpoint, der fortæller klienten om en refusion efter `ack`. Begrænsningen er dokumenteret i `production-payments-readiness.md:53`.
- **Bevis:** P3: køb → kredit anvendt og kvitteret → `CANCELLATION` giver 200/`ignored:false`, men der er 0 ventende kreditter, og der findes intet signal til klienten.
- **Exploit-scenarie:** Køb den største pakke, brug kontanterne, og bed Apple om refusion. Kontanterne bliver i spillet.
- **Konsekvens:** Klassisk refund-misbrug. Det er begrænset af, at kontanter i forvejen kan redigeres lokalt, men det er en reel indtægtsrisiko for ærlige-men-opportunistiske brugere, som ikke modificerer klienten.

### F4 – Middel: Ingen rate limiting; ubegrænset uautentificeret oprettelse af wallets

- **Sted:** `shop.ts:223-231` (`POST /shop/session` uden auth), `app.ts` (ingen rate limiter). Alle uautentificerede webhook-kald laver DB-opslag (`sandboxWebhookAuthorized` `:73-86`, når env-hemmeligheden mangler), og en AdMob-callback kan udløse et udgående nøglehent (`:178-196`; fejlede hent caches ikke).
- **Bevis:** P9: 100 wallets oprettet på ~0,2 s lokalt.
- **Exploit-scenarie:** Et script opretter millioner af wallet-rækker (og nonces via `/ads/nonce`) og fylder Postgres op/forringer ydelsen på autoscale-deployet; desuden giver ubegrænsede wallets ubegrænsede 24-timers annoncebelønninger (hver kræver dog en reelt set annonce).
- **Konsekvens:** Tilgængelighed og omkostninger (DB-lagring, compute). Der er ingen oprydning af gamle nonces eller tomme wallets.

### F5 – Middel: Betalte køb kan ende permanent uleverede (evig 503)

- **Sted:** `shop.ts:873` (wallet mangler → 503), `:1006` (ingen åben quote, eller `purchased_at_ms < quote.createdAt` → 503), `:905/937-939` (tilbageførsel uden kendt transaktion → 503).
- **Bevis:** P12: en `CANCELLATION` for en ukendt transaktion giver 503. Den eksisterende test bekræfter 503 ved manglende quote.
- **Scenarier:** (a) Brugeren geninstallerer appen, mens et køb er i gang → nyt anonymt wallet; det betalte køb kan aldrig matches. (b) Brugeren nulstiller forsøget, annullerer og laver en ny quote, før webhooken ankommer → `purchased_at_ms` ligger før den nye quote. (c) Et køb uden quote (fx købt uden om UI via SDK).
- **Konsekvens:** Betalt vare leveres ikke (forbrugerrets-/App Review-risiko). RevenueCat gentager et begrænset antal gange og giver derefter op, uden at der logges et alarmsignal. Dette er primært integritet, men det hører med i betalingssikkerheden.

### F6 – Lav: AdMob SSV-detaljer

- **Sted:** `shop.ts:46-52` (allow-list), `:178-196` (nøglecache), `:198-221` (verifikation), `:713-717` (parametre).
- (a) **Ingen friskhedskontrol af `timestamp`.** P5: en callback med 1 år gammelt tidsstempel krediterede. Genafspilning er dog blokeret af engangs-nonce (30 min TTL) og unik `transaction_id`, så risikoen er lav.
- (b) **Googles demo-unit `ca-app-pub-3940256099942544/1712485313` / `1712485313` er på server-allow-listen** (P6 krediterede). Demo-units kan ikke konfigureres med jeres SSV-URL, så den er unødvendig i produktion og udvider tillidsgrænsen. Den korte form `1942362858` uden publisher-præfiks matcher kun på det numeriske id.
- (c) **Ukendt `key_id` udløser ikke genhentning** før cachen udløber (1 t). Ved Googles nøglerotation afvises gyldige callbacks med 401 i op til en time (tabte belønninger). Fejlede hent caches ikke (se F4).
- (d) Positivt: signaturen dækker hele den rå query før `&signature=`, `signature`/`key_id` skal være de sidste parametre, `user_id` skal matche nonce-ejeren (P8: krydsbrugerforsøg ignoreres), og nonce forbruges atomisk under wallet-lås.

### F7 – Lav: Ad-free-sponsorbonus genkender sandsynligvis ikke rigtige Remove Ads-køb

- **Sted:** `shop.ts:143-146` filtrerer kun `INITIAL_PURCHASE` plus reversaler. RevenueCat rapporterer typisk non-consumables (Remove Ads) som `NON_RENEWING_PURCHASE` (**skal verificeres** i RevenueCats event-log). Testen bruger `INITIAL_PURCHASE` (`shop.integration.ts`, `adFreePurchase`).
- **Bevis:** P4: en `NON_RENEWING_PURCHASE` for Remove Ads gav `adFreeEntitled: false`.
- **Konsekvens:** Betalende ad-free-kunder får 403 på den direkte bonus. Det er funktionelt, men fejlen sidder i en sikkerhedsgate (fail-closed, altså ikke udnyttelig).

### F8 – Lav: Ingen beskyttelse mod ens sandbox- og produktionshemmelighed

- **Sted:** `shop.ts:73-91`.
- **Bevis:** P13: når de to env-værdier er ens, accepteres en PRODUCTION-event på sandbox-endpointet med sandbox-tokenet (503 "awaiting quote" i stedet for 401).
- **Konsekvens:** Én fejlkonfiguration ophæver miljøadskillelsen. `constantTimeTextEquals` (`:60-66`) lækker desuden længden via et tidligt længdetjek, hvilket er ubetydeligt ved høj-entropi-hemmeligheder.

### F9 – Lav: HTTP-hærdning

- `app.ts:28` `cors()` → `Access-Control-Allow-Origin: *` på alle endpoints. Auth sker med bearer-token (ikke cookies), så CSRF-risikoen er lav, men en native app har ikke brug for CORS overhovedet.
- `x-powered-by: Express` sendes (P10). Der er ingen HSTS/`helmet`.
- `app.ts:30` `express.urlencoded({ extended: true })` bruges ikke af nogen route og giver unødig parser-overflade.
- Fejllækage: Med `NODE_ENV` usat returnerer ugyldig JSON en stacktrace (P11). I produktion sætter `artifact.toml` `NODE_ENV=production`, så Express skjuler stacken. Ubehandlede DB-fejl giver 500 uden JSON. Logning er god: query-strenge (AdMob `user_id`/nonce) strippes (`app.ts:17`), og `authorization`/`cookie` redigeres (`logger.ts`). pg-fejl kan dog indeholde nøgleværdier (`detail`) i fejl-logs.

### F10 – Lav: Klientstyret `referenceRate`

- **Sted:** `shop.ts:275-278`, `lib/api-zod/src/shop.ts:43-52`.
- **Bevis:** P2: `referenceRate: 5_000_000` gav en quote på 1.700.000.000 kontanter for "Empire"-pakken.
- **Konsekvens:** Kendt og dokumenteret designvalg (`ios-sandbox-readiness.md:75`). Det er reelt ikke værre end lokal gemmefil-redigering, men serveren kalder det en "låst" værdi uden at kunne validere den.

### F11 – Lav: Klient-tillid og lokal lagring

- `components/shopApi.ts:76-98`: shop-bearer-tokenet gemmes i klartekst i AsyncStorage (indgår i iCloud/iTunes-backup). Kopieres det, kan en anden enhed hente/kvittere kreditter for det wallet.
- `components/adState.ts:41-49`: ad-free-status caches som `'1'` i AsyncStorage, og `adPolicy.ts:98` `rewardSourceAllowed` giver lokal belønning ved demo-annoncer. En jailbroken/modificeret klient kan slå annoncer fra og give sig selv kontanter. Det kan ikke forhindres med den nuværende lokale gemme-autoritet, og påvirkningen begrænses til tabt annonceindtægt.
- Positivt: `game/shopCredit.ts` validerer produkt, beløbsgrænse og idempotens via `shopReceiptIds`, og ack sendes først efter persistering.

### F12 – Lav: Statusendpoint og DB-fallback

- `shop.ts:234-266`: `/shop/status` afslører offentligt, om webhook-hemmelighed og produktionsgate er sat. Det er bevidst, så klienten kan vælge købstilstand, men det er rekognosceringsinfo.
- `shop.ts:73-86`: Mangler `REVENUECAT_WEBHOOK_SECRET`, accepteres sandbox-webhooks stadig via en hash i `club_empire_shop_webhook_secrets`, mens status og quotes siger "ikke konfigureret". Det er en uklar sandhedskilde for hemmeligheder.

### F13 – Info: Afhængigheder

`pnpm audit --prod`: `cross-spawn@7.0.6` (kritisk, GHSA-ghv9-86vm-4v8m, kommandoinjektion **kun på Windows** med batch-filer) og `minimatch@10.2.6` (2× moderat). Alle kommer via `react-native-google-mobile-ads › react-native/expo` dev-/CLI-værktøjer og er ikke en del af API-serverens runtime (express 5, cors, pino, drizzle, pg: ingen fund).

### Verificerede forsvar (ingen fund)

- Webhook-auth: `timingSafeEqual`, tom hemmelighed afvises, auth tjekkes før body-validering, og en sandbox-token kan ikke autentificere PRODUCTION-events (testen og P13 med forskellige hemmeligheder).
- Replay/idempotens: unik `event_id`, `transaction_id` og `quote_id`, advisory lock pr. transaktion, og genafspilning efter ack ignoreres (testen bestod).
- App-id/butik-binding: Apple-produktion kræver `APP_STORE` + `app70ace5ecfe`, og Remove Ads-produkt-id'er er bundet til korrekt butik.
- Ejerskab: verify, cancel, reset, credits og ack er alle filtreret på wallet. Race mellem reset og webhook er serialiseret med `FOR UPDATE`.
- SQL-injektion: kun parametriserede Drizzle-forespørgsler (advisory lock bruger `sql` template med parameter).
- AdMob: nonce er 256-bit, engangs, bundet til bruger og forbruges atomisk; cooldown håndhæves under wallet-lås.

---

## Anbefalinger

### (a) Sikre rettelser – ændrer ikke RevenueCat-, AdMob- eller Apple-konfiguration

1. **F1:** Afvis eller ignorér `SANDBOX`-cash-events, når `appleProductionPurchaseGateConfigured()` er sand, eller indfør et eksplicit `ACCEPT_SANDBOX_CASH`-flag (default `false` i produktion). Spejl samme filter, som `latestAdFreeEntitlementEvent` allerede bruger. Tilføj en test, der dækker P1/P1b.
2. **F8:** Fail closed ved opstart/status, hvis `REVENUECAT_PRODUCTION_WEBHOOK_SECRET === REVENUECAT_WEBHOOK_SECRET`. Sammenlign SHA-256-digests i stedet for rå strenge for at fjerne længdelækket.
3. **F6:** Tjek `timestamp` (fx max 1 time gammel og max 5 min ud i fremtiden). Fjern Googles demo-unit fra server-allow-listen, og kræv det fulde `ca-app-pub-9821583598062006/1942362858` eller verificér publisher. Hent nøgler igen (rate-begrænset, fx max én gang pr. minut) ved ukendt `key_id`, og negativ-cache fejlede hent i 30-60 s.
4. **F4:** Tilføj rate limiting (fx `express-rate-limit` pr. IP med `trust proxy` korrekt sat) på `/shop/session`, `/shop/ads/nonce` og webhooks. Tilføj periodisk oprydning af udløbne nonces og evt. tomme wallets.
5. **F9:** Fjern `cors()` (eller begræns til landingsdomænet), `app.disable('x-powered-by')`, tilføj `helmet`, fjern `express.urlencoded`, og sæt en eksplicit JSON-fejlhandler, der altid returnerer `{error}` uden detaljer. Redigér `err.detail` i logs.
6. **F5:** Log/alarmér struktureret, når en betalt event returnerer 503 (wallet/quote mangler), og gem den rå event i en "unmatched"-tabel, så support kan levere manuelt. Overvej at kreditere en verificeret event uden quote med pakkens minimumsbeløb (floor-rate) i stedet for evig 503.
7. **F7:** Tæl `NON_RENEWING_PURCHASE` for Remove Ads med i `latestAdFreeEntitlementEvent` (efter verifikation af RevenueCats faktiske eventtype i sandbox-loggen), og udvid testen.
8. **F3:** Eksponér tilbageførte transaktioner til klienten (fx `GET /shop/reversals`), så spillet som minimum kan markere/registrere dem. Selve fratrækningen er en spildesignbeslutning (se b).
9. **F11:** Flyt shop-tokenet til `expo-secure-store` (Keychain, `WHEN_UNLOCKED_THIS_DEVICE_ONLY`) med migrering fra AsyncStorage.
10. **F12:** Fjern DB-fallback for webhook-hemmeligheden, eller lad status afspejle den. Én sandhedskilde.
11. **F13:** Opdatér/override `cross-spawn` (≥7.0.5 er patchet for den ældre CVE; auditten kræver ≥7.1.0) og `minimatch` via `pnpm.overrides`, når det er kompatibelt. Lav prioritet.

### (b) Kræver ejergodkendelse (konfiguration, nøgler eller forretnings-/designvalg)

1. **F2:** Rotér RevenueCat Test Store-API-nøglen i RevenueCat-dashboardet, flyt den ud af den committede `.replit` (brug Replit Secrets kun i development), og sørg for, at produktions-builds aldrig indeholder den. Verificér i RevenueCat, om Test Store- og sandbox-entitlements kan blive aktive i iOS-produktionsappens `CustomerInfo`.
2. **F1/F2:** Når en Production-webhook oprettes, skal sandbox-webhooken forblive filtreret til Apple-appen (ikke Test Store), og man bør overveje at pege den på en separat URL/deployment, så produktions-DB'en ikke modtager sandbox-events overhovedet.
3. **F3:** Beslut en refund-politik: fx at trække refunderede beløb fra (negativ saldo/"gæld") i den lokale gemmefil via et server-signal, eller at acceptere risikoen bevidst. Kræver en ændring af gemme-autoriteten, som er forbudt uden godkendelse.
4. **F6:** Bekræft i AdMob-konsollen, at SSV-URL'en kun er sat på rewarded-unit `1942362858`, før live-annoncer aktiveres.
5. **F10/F11:** En reelt server-autoritativ økonomi (server-signeret indkomstrate eller server-gemt saldo) er den eneste måde at lukke klientmanipulation på. Det er en større arkitekturbeslutning og næppe nødvendigt for et single-player idle-spil.
6. **F4:** Valg af rate-limit-niveauer og eventuel WAF/edge-beskyttelse på Replit-deployet.

---

*Artefakter:* `CLAUDE_REVIEW/simulations/security-probes.ts`, `CLAUDE_REVIEW/simulations/security-run.mjs`, `CLAUDE_REVIEW/test-results/security-probes.log`.
