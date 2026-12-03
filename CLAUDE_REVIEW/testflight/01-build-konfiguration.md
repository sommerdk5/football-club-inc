# 01 – Build-konfiguration til den isolerede TestFlight-test

**Dato:** 2026-12-03 · **Rolle:** App Store / QA release specialist
**Grundlag:** `origin/main` @ `cff952c` plus de åbne PR'er, læst med `git show`/`git diff origin/main...origin/<branch>`:

| PR | Branch | Head | Indhold |
|---|---|---|---|
| #6 | `claude/remove-unused-permissions` | `3f66d75` | Fjerner `expo-location` og `expo-image-picker` |
| #8 | `claude/perf-gamecontext` | `fa810a5` (opdat.) | `gameStore` + selectors, kun HUD følger 1 s-tick |
| #9 | `claude/economy-debt-safety-net` | `8735041` (opdat.) | Offline-gulv og redningsrekrut |
| #10 | `claude/economy-rebalance` | `900cd34` (opdat.) | `moneyGrowth` 1,3 / `costGrowth` 1,35 + `BALANCE_REVISION` (indeholder #9) |
| #7 | `claude/payments-production-integrity` | `238e840` (opdat.) | Kun produktion krediterer, clawback-ledger, refund reversal, `ShopSync`, **`cancel_reason`-filter, refusionsmisbrugs-flag (løsning C), shop-sessioner pr. API-domæne** |
| L1 | `claude/league-l1-core` + `claude/league-l1-ui` | `4b5d8cd` + `3fe5be6` | Ungdomsliga L1 (se `05-l1-iphone-tjekliste.md` og `06-release-candidate-plan.md`) |

> **Opdatering 2026-12-03 (runde 2):** Release-kandidaten er nu PR #6, #9, #8, #10, #7 + L1. Merge-rækkefølge, konfliktløsning og gates står i `06-release-candidate-plan.md`. Risiciene R8 og R9 nedenfor er genvurderet. L1 ændrer **ingen** build-flag, hemmeligheder eller tilladelser (`expo config --type introspect` er identisk ifølge `CLAUDE_REVIEW/test-results/l1-qa.md` §3 på `claude/l1-qa-candidate`).

**Udført her:** kun læsning. Der er ikke bygget, uploadet eller indsendt noget. App Store Connect, RevenueCat, AdMob, Expo Launch/EAS og databaser er ikke rørt. Ingen config-fil er ændret. Alt nedenfor er noget, **ejeren** skal sætte eller bekræfte.

---

## 1. Version og build-nummer

| Felt | Nuværende værdi | Kilde | Hvad ejeren skal gøre |
|---|---|---|---|
| Marketing-version | `1.1.0` | `artifacts/club-empire/app.json:5` | Beslut, om builden er 1.1.0 eller 1.2 (rebalancen kaldes "1.2" i `docs/economy-rebalance-1.2.md`). Ændres kun af ejeren. |
| iOS build-nummer | `"6"` (hardcodet) | `artifacts/club-empire/app.json:12` | Slå det **højeste allerede uploadede** build-nummer op i App Store Connect → TestFlight. Den nye build skal være højere (typisk `7`, hvis 6 er den seneste). Gæt ikke (`docs/testflight-1.0.1.md:9`). |
| Bundle ID | `dk.asstudio.footballclubinc` | `app.json:11` | Uændret. Bekræft i Launch-flowet, at "Use existing" peger på Apple-app `6840331126` (`docs/ios-sandbox-readiness.md:37-40`). |
| AdMob iOS App ID | `ca-app-pub-9821583598062006~3746399116` | `app.json:49` | Uændret. Det er produktions-app-ID'et. Test vs. live afgøres af **ad units**, ikke app-ID'et (se §3). |
| AdMob Android App ID | Googles test-ID | `app.json:50` | Irrelevant for iOS-testen. |

## 2. Build-profiler

- **Der findes ingen `eas.json`** i repoet (`ls artifacts/club-empire` og repo-roden). Der er derfor ingen EAS-build-profiler (`development`/`preview`/`production`) og ingen `autoIncrement`.
- Native iOS-builds laves via **Replit/Expo Launch** fra det publicerede Replit-checkpoint (`docs/testflight-1.0.1.md:11`, `docs/ios-sandbox-readiness.md:30-40`).
- Build-miljøvariabler (`EXPO_PUBLIC_*`) bages ind i JavaScript-bundlen **på build-tidspunktet**. Kilderne er:
  - `.replit:22-31` (`[userenv.development]` og `[userenv.shared]`). Se §3.
  - Replit Secrets / Launch-miljøet, som ikke ligger i repoet og ikke kan ses herfra.
- `scripts/build.js:59-75, 129-148` sætter `EXPO_PUBLIC_DOMAIN` for **web**-landingssiden (fra `REPLIT_INTERNAL_APP_DOMAIN`, `REPLIT_DEV_DOMAIN` eller `EXPO_PUBLIC_DOMAIN`). Hvordan Launch sætter `EXPO_PUBLIC_DOMAIN` for den **native** build, er ikke dokumenteret i repoet. Det skal ejeren verificere (se R1).
- `__DEV__` er `false` i en TestFlight-/release-build. Alle dev-paneler i More (`app/(tabs)/more.tsx:175-188`: tid, sæsonsimulering, config-editor) og fallback til RevenueCat Test Store (`CashShop.tsx:160-162`) er derfor **ikke** tilgængelige på TestFlight.

### Konsekvens: to forskellige binærer

`EXPO_PUBLIC_DOMAIN` og `EXPO_PUBLIC_ADMOB_LIVE_ADS` er bagt ind. Derfor kan den isolerede testbuild **ikke** være den samme binær, som senere indsendes til App Store:

| | Build A: isoleret TestFlight-test (dette dokument) | Build B: release-kandidat (senere) |
|---|---|---|
| `EXPO_PUBLIC_DOMAIN` | **staging**-API | produktions-API |
| `EXPO_PUBLIC_ADMOB_LIVE_ADS` | unset | `true` (ejerbeslutning, 06-monetization F-01) |
| Køb i TestFlight | Sandbox → krediteres **kun** i staging-DB | Sandbox → må **ikke** kreditere (kræver `ENABLE_APPLE_PRODUCTION_PURCHASES=true` på produktion) |

Build B skal have sin egen korte røgtest på TestFlight. Se `04-go-no-go.md` §4.

## 3. Flag og hemmeligheder, der afgør test vs. live

### 3.1 App-side (bages ind i builden)

| Variabel | Hvor den læses | Effekt | **Værdi i build A (isoleret test)** | Nuværende værdi (repo) |
|---|---|---|---|---|
| `EXPO_PUBLIC_DOMAIN` | `components/shopApi.ts:40-44` (shop-API), `components/gameClock.ts:22-24` (servertid via `/api/healthz`), `app/_layout.tsx:26-27` (API-klientens base-URL) | Al shop-trafik (session, quotes, credits, adjustments, ad-nonces) og servertid går til `https://<domæne>/api/...`. Uden værdi: shop "not available in this build", tiden falder tilbage til enhedens ur. | **Staging-API'ets værtsnavn**, fx `fci-staging.<...>.replit.app`. **Aldrig** `club-empire.replit.app`. | Ikke sat i `.replit`. Ukendt for native build. **Skal verificeres.** |
| `EXPO_PUBLIC_ADMOB_LIVE_ADS` | `components/ads.ts:117-130` → `components/adPolicy.ts:24-30` | Live ad units **kun** hvis `=== 'true'` **og** `!__DEV__` **og** StoreKit `AppTransaction.environment == production`. Ellers Googles demo-units (`adPolicy.ts:13-17`). | **Unset** (eller alt andet end `true`). TestFlight rapporterer sandbox, så det er dobbelt sikret. | Unset (`docs/ios-sandbox-readiness.md:62`) |
| `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX` | `components/CashShop.tsx:54`, brugt i `:155-159` → `revenueCatProducts.ts:44-52` | `apple_sandbox`-tilstand **kun** hvis flaget er `true` **og** StoreKit rapporterer `sandbox` **og** iOS-nøglen findes. Uden flaget er shoppen `disabled` på TestFlight. | **`true`** | `true` (`.replit:31`, `[userenv.shared]`) |
| `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY` | `CashShop.tsx:52`, `:136`, `:157-158`, `:164-165` | Apple SDK-nøgle (offentlig `appl_…`). Uden den: `disabled`. | Den eksisterende Apple SDK-nøgle (uændret) | Sat i `.replit:30` (`[userenv.shared]`) |
| `EXPO_PUBLIC_REVENUECAT_TEST_API_KEY` | `CashShop.tsx:51`, `:160-162` | Bruges **kun** i `__DEV__` som fallback til RevenueCat Test Store. Ingen effekt i TestFlight. | Irrelevant (bør **ikke** ligge i `shared`) | `.replit:25` (`[userenv.development]`). Committed nøgle, se 07-security F2. |
| `EXPO_PUBLIC_ENABLE_APPLE_LIVE_PURCHASES` | **Ingen steder i koden** (grep) | Ingen. Nævnt i `docs/ios-sandbox-readiness.md:62`, men live-køb styres i dag af **serverflaget** (§3.2) via `/shop/status`. | Ikke relevant | Unset |

Native kode, der også påvirker valget:

- `lib/apple-store-environment/ios/AppleStoreEnvironmentModule.swift:8-29`: `sandbox`/`production` kun ved verificeret `AppTransaction`. iOS < 16, uverificeret, fejl **og Xcode StoreKit Testing (`.xcode`)** giver `unknown`. Det betyder `disabled` shop og demo-annoncer. Testenheder skal derfor køre **iOS 16+**.

### 3.2 Server-side (staging-API'ets miljø)

Linjenumre i `artifacts/api-server/src/routes/shop.ts` på **PR #7 (`238e840`)**. Main-linjer i parentes.

| Variabel | Hvor | Effekt | **Værdi på staging (isoleret test)** | Værdi på produktion (til sammenligning) |
|---|---|---|---|---|
| `DATABASE_URL` | `lib/db/src/index.ts:7-13`, `lib/db/drizzle.config.ts:4-12` | Hvilken Postgres alt skrives til. `scripts/post-merge.sh:4` kører `pnpm --filter db push` mod den. | **Egen staging-database.** Aldrig produktionens (`neondb`). Se `03-testmiljoe-og-data.md`. | Produktions-DB |
| `ENABLE_APPLE_PRODUCTION_PURCHASES` | `shop.ts:193-195` (`sandboxCreditsAccepted`), `:209-212` (main `:139-142`), `:1323-1331`, `:1365-1371` | `=== 'true'`: **kun** App Store `PRODUCTION`-events krediterer. Sandbox/TestFlight/Test Store besvares `200 {"ignored":true}` og logges `sandbox_event_on_production_server` (kun PR #7). Andet: sandbox krediterer. | **Unset** i hovedtesten (sandbox skal kreditere i staging-DB). Sættes **midlertidigt** til `true` i gate-testen (tjekliste §8.6). | `true`, før build B testes eller appen går live. **Den nuværende produktionsserver er den gamle version med `sandboxOnly: true`** (`docs/production-payments-readiness.md:36`). Sandbox krediterer altså produktions-DB i dag. Se R2. |
| `REVENUECAT_WEBHOOK_SECRET` | `shop.ts:214-227` (main `:144-157`), `/shop/status` `:376-414` (`webhookConfigured` `:402`) | Bearer-hemmelighed for **sandbox**-webhooken. Mangler den: `webhookConfigured:false`, HTTP 503, og appen viser "Cash purchases are paused…" (`CashShop.tsx:71-73` på main). Med fallback til hash i `club_empire_shop_webhook_secrets`. | **Ny, unik staging-hemmelighed.** Genbrug aldrig produktionens. | Eksisterende sandbox-hemmelighed |
| `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` | `shop.ts:229-232`, `:209-212`, `:1581-1585`; advarsel i `api-server/src/index.ts:21-25` | Bearer for `/shop/webhook/revenuecat/production` og `PRODUCTION`-events. Ens med sandbox-hemmeligheden → advarsel i loggen. | **Unset**, eller en tilfældig dummy, der er forskellig fra sandbox-hemmeligheden. Brug aldrig produktionens værdi. | Ny, separat hemmelighed (`docs/production-payments-readiness.md:81`) |
| `NODE_ENV`, `LOG_LEVEL` | `api-server/src/lib/logger.ts:3-11` | JSON-logs i produktion. `authorization`/`cookie` redigeres væk. | `NODE_ENV=production`, `LOG_LEVEL=info` | Samme |
| `PORT` | `api-server/src/index.ts:7-19` | Påkrævet | Platformens værdi | Samme |
| `RATE_LIMIT_CLIENT_KEY`, `SHOP_RATE_LIMIT_*` | `middlewares/rate-limit.ts:36-44, 118-129` | Rate limit pr. `x-forwarded-for`. Standard: 120 sessioner og 600 quotes pr. 10 min. | Standard. Testere på samme Wi-Fi deler IP, men grænserne er generøse. | Standard |

Konstanter i koden (ikke flag, men afgørende):

- RevenueCat app-ID'er: Apple `app70ace5ecfe`, Test Store `appd12e54454b` (`shop.ts:38-39` på main). Sandbox-events skal komme fra Apple-appen med `store: APP_STORE`.
- Produkt-ID'er: `dk.asstudio.footballclubinc.remove_ads` og `club_empire_cash_{small,club,major,elite,empire}_v1` (`shop.ts:40-41`, `docs/production-payments-readiness.md:15-21`).

### 3.3 RevenueCat-dashboard (ejer, ikke kode)

| Indstilling | Nuværende (fra `docs/production-payments-readiness.md:29-40`, læst 2026-12-01) | Krævet til isoleret test |
|---|---|---|
| Sandbox-webhook | Én integration: `https://club-empire.replit.app/api/shop/webhook/revenuecat`, Environment Sandbox, app-filter `app70ace5ecfe`, events `initial_purchase`, `non_renewing_purchase` | Sandbox-events skal leveres til **staging**: `https://<staging>/api/shop/webhook/revenuecat` med staging-hemmeligheden. Event-typer: `initial_purchase`, `non_renewing_purchase`, **`cancellation`**, **`refund_reversed`**. Se `03-testmiljoe-og-data.md` §3 om én vs. to integrationer. |
| Produktions-webhook | Findes ikke | Ikke nødvendig for build A. Påkrævet før build B / live (`docs/production-payments-readiness.md:80`). |

---

## 4. Opskrift: isoleret TestFlight-test (build A)

**App-build-env (bagt ind):**

```
EXPO_PUBLIC_DOMAIN=<staging-vært, uden https://>     # ALDRIG club-empire.replit.app
EXPO_PUBLIC_ENABLE_APPLE_SANDBOX=true
EXPO_PUBLIC_REVENUECAT_IOS_API_KEY=<eksisterende appl_-nøgle, uændret>
EXPO_PUBLIC_ADMOB_LIVE_ADS=<unset>
```

**Staging-API-env:**

```
DATABASE_URL=<staging-DB; navnet må ikke være neondb; ingen produktionsrækker>
ENABLE_APPLE_PRODUCTION_PURCHASES=<unset>            # kun "true" midlertidigt i gate-testen
REVENUECAT_WEBHOOK_SECRET=<ny staging-hemmelighed>
REVENUECAT_PRODUCTION_WEBHOOK_SECRET=<unset eller unik dummy>
NODE_ENV=production
```

**Produktions-API (rører vi ikke; ejeren skal kun kende tilstanden):** Når build A kun taler med staging, og sandbox-webhooken leverer til staging, kan intet TestFlight-køb nå produktions-DB'en. `GET https://club-empire.replit.app/api/shop/status` er skrivebeskyttet og må gerne læses, så ejeren kan se `sandboxOnly`/`sandboxCreditsAccepted`.

**Verifikation efter installation (før første køb):**

1. Staging-loggen viser `GET /api/healthz` og `GET /api/shop/status` fra testenheden, når appen åbnes/shoppen åbnes. Produktionsloggen viser **ingen** requests fra testenheden i samme tidsrum.
2. Shoppen viser butiksnavnet **"Apple Sandbox"**, og købsdialogen hedder **"Confirm sandbox purchase"** (`CashShop.tsx:80-87, 608`).
3. Shop → Sponsor message viser **"Test ads only. No live ads are enabled in this build."** (`components/SponsorMessage.tsx:277`).
4. `GET https://<staging>/api/shop/status` → `schemaReady:true`, `webhookConfigured:true`, `appleProductionPurchasesEnabled:false`, `sandboxCreditsAccepted:true` (`shop.ts:376-414`).

Fejler punkt 1 eller 4, så stop. Der må ikke købes noget.

---

## 5. Risici: forkerte indstillinger kan vise live-annoncer eller kreditere produktionen

| # | Risiko | Alvor | Hvad der sker | Værn / hvad ejeren skal gøre |
|---|---|---|---|---|
| **R1** | `EXPO_PUBLIC_DOMAIN` i den native build peger på **produktion** (`club-empire.replit.app`), fordi Launch arver publish-domænet | **Kritisk for isolation** | Wallet oprettes i produktions-DB. Sandbox-køb krediteres der, så længe produktionsserveren har sandbox-kreditering slået til (den har i dag `sandboxOnly:true`, altså **ja**). Testdata blandes med rigtige data. | Sæt og **verificér** domænet (§4, punkt 1). Kan Launch ikke bygge mod et andet domæne, skal den isolerede test laves fra et separat Replit-projekt/checkpoint. Alternativt skal produktions-API'et først køre PR #7 med `ENABLE_APPLE_PRODUCTION_PURCHASES=true`, men så kan sandbox-kreditering slet ikke testes ende-til-ende. |
| **R2** | Produktionsserveren kører den gamle kode **uden** PR #7, og/eller flaget er unset | Høj | Sandbox-events, der rammer produktion, krediterer stadig (07-security F1). Med PR #7 og flaget unset gælder det samme: flaget alene afgør (`shop.ts:193-195`). | Isolation må ikke afhænge af produktionsflaget alene. Brug både staging-domæne og staging-webhook. Produktionsflaget sættes først ved go-live/build B (ejerbeslutning). |
| **R3** | RevenueCats sandbox-webhook peger stadig **kun** på produktion | Høj (funktionelt) | Staging får aldrig købs-eventet. Quoten bliver hængende som "pending verification". På produktion findes staging-wallet'en ikke, så den svarer `503 wallet_missing` (`shop.ts:1395-1396`), og RevenueCat prøver igen et stykke tid. **Ingen kreditering i produktion**, men testen fejler. | Ret webhooken (`03-testmiljoe-og-data.md` §3). |
| **R4** | `EXPO_PUBLIC_ADMOB_LIVE_ADS=true` i build A | Lav for TestFlight / **høj for review** | TestFlight rapporterer `sandbox`, så der vises stadig demo-units (`adPolicy.ts:29`). Rapporterer en enhed derimod `production` (fx et App Store-review-miljø, se 09-app-store F-01), vises **live-annoncer**, og testere kan generere ugyldig trafik. | Lad flaget være unset i build A. Bekræft på hver enhed, at "Test ads only" vises, og at annoncerne er mærket "Test Ad". Testenheder registreres som AdMob-testenheder, før build B testes (`docs/admob-ios.md` trin 7). |
| **R5** | `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX` mangler i build A | Middel | Shoppen bliver `disabled` ("This build did not verify an Apple sandbox receipt…"). Ingen købstest er mulig. Det er ikke farligt, men testen er spildt. | Bekræft `.replit:31`, eller tilsvarende i Launch-env. |
| **R6** | Staging bruger **samme** `REVENUECAT_WEBHOOK_SECRET` som produktion, eller samme værdi i begge staging-hemmeligheder | Middel | En lækket staging-hemmelighed kan bruges mod produktion. Ens sandbox- og produktionshemmelighed lader sandbox-leverancer autentificere som produktion (07-security F8). | Ny tilfældig hemmelighed kun til staging. `api-server/src/index.ts:21-25` advarer kun om ens værdier inden for samme server. |
| **R7** | Staging-`DATABASE_URL` er kopieret fra produktion (fx ved fork af Repl'en) | **Kritisk** | `post-merge.sh:4` (`drizzle-kit push`) og al testtrafik skriver i produktions-DB. | Tjek databasens navn (`SELECT current_database()`) før første deploy. Det må ikke være `neondb`. Se `03-testmiljoe-og-data.md` §1. |
| **R8** | ~~Shop-sessionen er ikke bundet til domænet~~ **Løst i PR #7 `238e840`**: sessioner gemmes pr. API-origin (`club-empire/shop/sessions/v2`, `game/shopSessionCore.ts`; origin fra `EXPO_PUBLIC_DOMAIN`, `components/shopApi.ts:51`). Ved 401 pensioneres sessionen (slettes aldrig) og erstattes én gang. `ShopSync` synkroniserer også pensionerede sessioner. | Lav (var høj) | En staging-session sendes ikke længere til produktion og omvendt. En opgraderet enhed på build A får ved første 401 en ny staging-wallet, så shoppen virker. **Restrisiko: se R11.** | Verificeres i tjekliste 1.8, 9.8 og 12.1. |
| **R9** | ~~Mergekonflikt #8 × #9/#10 i `app/(tabs)/index.tsx`~~ **Løsning findes** i `claude/integration-candidate` (merge `cf950d5` + `1179186`): `const cost = useGameSelector(recruitPrice)` og `CostBtn` med `disabled={full}`. #8 `fa810a5` gør `affordable()` sand for handlinger til $0, så rescue virker i gæld. Typefix `810e0b5` (`GameActions.applyVerifiedShopCredit` med `kind`) skal med. | Middel (var høj) | Hvis den, der merger, ikke genbruger løsningen, kan rescue-prisen blive stående forældet. | Brug opskriften i `06-release-candidate-plan.md` §2. Tjekliste 4.4–4.6 bevarer testen på enheden. |
| **R11** | **Legacy-sessionen adopteres af det første origin, der kører** (`game/shopSessionCore.ts:119-127` på `238e840`). `ShopSync` kører ved appstart, så alene det at åbne build A (staging) på en enhed med den gamle v1-session (alle nuværende App Store-/TestFlight-installationer) binder den gamle produktionsidentitet til **staging** (`legacyAdoptedBy = staging`). Staging svarer 401, og identiteten pensioneres under staging. Senere kører enheden en produktionsbuild: produktion adopterer ikke længere (flaget er sat), så der oprettes en **ny** produktions-wallet, og den gamle produktions-wallet (og dens RevenueCat App User ID) bliver forældreløs. | Middel for testenheder / ingen for rigtige brugere | Rigtige brugere går direkte fra den gamle build til en produktionsbuild, og produktion adopterer korrekt. Kun testenheder, der kører build A, rammes. Konsekvensen er lille i dag, fordi live-køb aldrig har været slået til (`apple_read_only`), så de gamle wallets kun har sandbox-data. Remove Ads kan gendannes med Restore (RevenueCat-transfer). | Opgraderingsenheder (U) bruges ikke bagefter til produktionstest med vigtige data. **Anbefalet kodeopfølgning i PR #7 (ikke implementeret her):** lad kun det oprindelige produktions-origin (`club-empire.replit.app`) adoptere v1-sessionen, eller annullér adoptionen, hvis den første forespørgsel giver 401. |
| **R12** | **`ENABLE_APPLE_PRODUCTION_PURCHASES` er låst bag en rigtig refusions-event**: `docs/revenuecat-event-verification.md` (PR #7) siger, at flaget ikke må sættes til `true`, før en rigtig `CANCELLATION` (`cancel_reason`, `transaction_id`, `app_user_id`) er set i RevenueCats log. Det kan næppe udløses i sandbox (tjekliste §8.0). | Middel (planlægning) | Uden ejerbeslutning kan go-live blokeres af et krav, der ikke kan opfyldes før go-live. | Ejeren skal afgøre det i Gate 3 (`04-go-no-go.md` §4): enten accepteres risikoen (filteret er fejlsikkert, så en uventet `cancel_reason` giver en manglende clawback, aldrig et forkert fradrag), eller der købes og refunderes ét rigtigt produktionskøb efter lancering. |
| **R13** | **L1 save-størrelse og ydeevne er kun målt i Node/web** (`l1-qa.md` §7): typisk 1.000 t = 128 KB, syntetisk 60 hold = 256 KB (over stressmålet på 200 KB). AsyncStorage-skrivetid, FPS og hukommelse på iPhone er ikke målt. | Middel | Hakken ved gemning eller varme på ældre iPhones med store saves. | `05-l1-iphone-tjekliste.md` §12 med syntetiske saves (`06-release-candidate-plan.md` §7). |
| **R10** | Build-nummer genbruges | Lav | Uploaden afvises. | §1. |

**Ikke en risiko for annoncer:** `react-native-google-mobile-ads` initialiseres med produktions-app-ID'et (`app.json:49`). Det er korrekt og ændrer ikke, at der bruges **demo-units**, når `getLiveAdsEnabled()` er `false`.
