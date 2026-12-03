# 01 – Build-konfiguration til den isolerede TestFlight-test

**Dato:** 2026-12-03 · **Rolle:** App Store / QA release specialist
**Grundlag:** `origin/main` @ `cff952c` plus de åbne PR'er, læst med `git show`/`git diff origin/main...origin/<branch>`:

| PR | Branch | Head | Indhold |
|---|---|---|---|
| #6 | `claude/remove-unused-permissions` | `3f66d75` | Fjerner `expo-location` og `expo-image-picker` |
| #8 | `claude/perf-gamecontext` | `8cdf9a8` | `gameStore` + selectors, kun HUD følger 1 s-tick |
| #9 | `claude/economy-debt-safety-net` | `d1b86d7` | Offline-gulv og redningsrekrut |
| #10 | `claude/economy-rebalance` | `5b3fd58` | `moneyGrowth` 1,3 / `costGrowth` 1,35 + `BALANCE_REVISION` (indeholder også `d1b86d7`) |
| #7 | `claude/payments-production-integrity` | `ed01e13` | Kun produktion krediterer, clawback-ledger, refund reversal, `ShopSync` |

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

Linjenumre i `artifacts/api-server/src/routes/shop.ts` på **PR #7 (`ed01e13`)**. Main-linjer i parentes.

| Variabel | Hvor | Effekt | **Værdi på staging (isoleret test)** | Værdi på produktion (til sammenligning) |
|---|---|---|---|---|
| `DATABASE_URL` | `lib/db/src/index.ts:7-13`, `lib/db/drizzle.config.ts:4-12` | Hvilken Postgres alt skrives til. `scripts/post-merge.sh:4` kører `pnpm --filter db push` mod den. | **Egen staging-database.** Aldrig produktionens (`neondb`). Se `03-testmiljoe-og-data.md`. | Produktions-DB |
| `ENABLE_APPLE_PRODUCTION_PURCHASES` | `shop.ts:164-166` (`sandboxCreditsAccepted`), `:180-183` (main `:139-142`), `:1198-1209`, `:1231-1237` | `=== 'true'`: **kun** App Store `PRODUCTION`-events krediterer. Sandbox/TestFlight/Test Store besvares `200 {"ignored":true}` og logges `sandbox_event_on_production_server` (kun PR #7). Andet: sandbox krediterer. | **Unset** i hovedtesten (sandbox skal kreditere i staging-DB). Sættes **midlertidigt** til `true` i gate-testen (tjekliste §8.6). | `true`, før build B testes eller appen går live. **Den nuværende produktionsserver er den gamle version med `sandboxOnly: true`** (`docs/production-payments-readiness.md:36`). Sandbox krediterer altså produktions-DB i dag. Se R2. |
| `REVENUECAT_WEBHOOK_SECRET` | `shop.ts:185-198` (main `:144-157`), `/shop/status` `:373` | Bearer-hemmelighed for **sandbox**-webhooken. Mangler den: `webhookConfigured:false`, HTTP 503, og appen viser "Cash purchases are paused…" (`CashShop.tsx:71-73` på main). Med fallback til hash i `club_empire_shop_webhook_secrets`. | **Ny, unik staging-hemmelighed.** Genbrug aldrig produktionens. | Eksisterende sandbox-hemmelighed |
| `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` | `shop.ts:200-203`, `:180-183`, `:1445-1450`; advarsel i `api-server/src/index.ts:21-25` | Bearer for `/shop/webhook/revenuecat/production` og `PRODUCTION`-events. Ens med sandbox-hemmeligheden → advarsel i loggen. | **Unset**, eller en tilfældig dummy, der er forskellig fra sandbox-hemmeligheden. Brug aldrig produktionens værdi. | Ny, separat hemmelighed (`docs/production-payments-readiness.md:81`) |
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
4. `GET https://<staging>/api/shop/status` → `schemaReady:true`, `webhookConfigured:true`, `appleProductionPurchasesEnabled:false`, `sandboxCreditsAccepted:true` (`shop.ts:347-385`).

Fejler punkt 1 eller 4, så stop. Der må ikke købes noget.

---

## 5. Risici: forkerte indstillinger kan vise live-annoncer eller kreditere produktionen

| # | Risiko | Alvor | Hvad der sker | Værn / hvad ejeren skal gøre |
|---|---|---|---|---|
| **R1** | `EXPO_PUBLIC_DOMAIN` i den native build peger på **produktion** (`club-empire.replit.app`), fordi Launch arver publish-domænet | **Kritisk for isolation** | Wallet oprettes i produktions-DB. Sandbox-køb krediteres der, så længe produktionsserveren har sandbox-kreditering slået til (den har i dag `sandboxOnly:true`, altså **ja**). Testdata blandes med rigtige data. | Sæt og **verificér** domænet (§4, punkt 1). Kan Launch ikke bygge mod et andet domæne, skal den isolerede test laves fra et separat Replit-projekt/checkpoint. Alternativt skal produktions-API'et først køre PR #7 med `ENABLE_APPLE_PRODUCTION_PURCHASES=true`, men så kan sandbox-kreditering slet ikke testes ende-til-ende. |
| **R2** | Produktionsserveren kører den gamle kode **uden** PR #7, og/eller flaget er unset | Høj | Sandbox-events, der rammer produktion, krediterer stadig (07-security F1). Med PR #7 og flaget unset gælder det samme: flaget alene afgør (`shop.ts:164-166`). | Isolation må ikke afhænge af produktionsflaget alene. Brug både staging-domæne og staging-webhook. Produktionsflaget sættes først ved go-live/build B (ejerbeslutning). |
| **R3** | RevenueCats sandbox-webhook peger stadig **kun** på produktion | Høj (funktionelt) | Staging får aldrig købs-eventet. Quoten bliver hængende som "pending verification". På produktion findes staging-wallet'en ikke, så den svarer `503 wallet_missing` (`shop.ts:1261-1262`), og RevenueCat prøver igen et stykke tid. **Ingen kreditering i produktion**, men testen fejler. | Ret webhooken (`03-testmiljoe-og-data.md` §3). |
| **R4** | `EXPO_PUBLIC_ADMOB_LIVE_ADS=true` i build A | Lav for TestFlight / **høj for review** | TestFlight rapporterer `sandbox`, så der vises stadig demo-units (`adPolicy.ts:29`). Rapporterer en enhed derimod `production` (fx et App Store-review-miljø, se 09-app-store F-01), vises **live-annoncer**, og testere kan generere ugyldig trafik. | Lad flaget være unset i build A. Bekræft på hver enhed, at "Test ads only" vises, og at annoncerne er mærket "Test Ad". Testenheder registreres som AdMob-testenheder, før build B testes (`docs/admob-ios.md` trin 7). |
| **R5** | `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX` mangler i build A | Middel | Shoppen bliver `disabled` ("This build did not verify an Apple sandbox receipt…"). Ingen købstest er mulig. Det er ikke farligt, men testen er spildt. | Bekræft `.replit:31`, eller tilsvarende i Launch-env. |
| **R6** | Staging bruger **samme** `REVENUECAT_WEBHOOK_SECRET` som produktion, eller samme værdi i begge staging-hemmeligheder | Middel | En lækket staging-hemmelighed kan bruges mod produktion. Ens sandbox- og produktionshemmelighed lader sandbox-leverancer autentificere som produktion (07-security F8). | Ny tilfældig hemmelighed kun til staging. `api-server/src/index.ts:21-25` advarer kun om ens værdier inden for samme server. |
| **R7** | Staging-`DATABASE_URL` er kopieret fra produktion (fx ved fork af Repl'en) | **Kritisk** | `post-merge.sh:4` (`drizzle-kit push`) og al testtrafik skriver i produktions-DB. | Tjek databasens navn (`SELECT current_database()`) før første deploy. Det må ikke være `neondb`. Se `03-testmiljoe-og-data.md` §1. |
| **R8** | **Shop-sessionen er ikke bundet til domænet** (`components/shopApi.ts:76-99`; PR #7 `getExistingShopSession` læser blot `club-empire/shop/session/v1`) | Høj for testenheder | (a) En enhed med en eksisterende produktions-session, der opgraderes til build A, sender produktions-tokenet til staging. Svaret er `401 "Shop session is invalid."`, så køb er umulige, men Restore virker via RevenueCat. (b) En enhed, der har fået en **staging**-session i build A og bagefter installerer App Store-/build B **oven på**, sender staging-tokenet til produktion. Det giver 401 for altid. Sessionen erstattes aldrig ved 401, så shoppen er reelt død på den enhed. | Købstests laves på **frisk installerede** enheder. Opgraderingstesten laves på separate enheder uden køb (tjekliste §1 og §8). **Efter testen skal enheder, der har brugt build A, slette appen**, før de installerer en produktionsbuild. Kodeopfølgning (ikke del af denne opgave): bind sessionen til domænet, eller opret en ny ved 401. |
| **R9** | PR #8 og PR #9/#10 har en **mergekonflikt** i `app/(tabs)/index.tsx` (verificeret med `git merge-tree`). Selve sammenfletningen er ejerens/udviklerens opgave. | Høj (funktionelt) | Kodelinjen `const cost = recruitPrice(game)` (PR #9) skal flettes ind i den selector-baserede `ClubScreen` (PR #8), som sammenligner med `sameIgnoringTick`. `rescueRecruitAvailable` afhænger af `cash` og `activeSeconds`, som netop er tick-felter (`game/gameViews.ts` `TICK_FIELDS`). Løses konflikten naivt, opdateres "Free rescue"-mærkatet/prisen ikke, når kassen falder, eller når de 5 aktive minutters cooldown udløber. Spilleren kan så sidde fast med en deaktiveret knap. | Konflikten løses, før build A laves. Tjekliste §4.4 tester præcis dette på enheden. |
| **R10** | Build-nummer genbruges | Lav | Uploaden afvises. | §1. |

**Ikke en risiko for annoncer:** `react-native-google-mobile-ads` initialiseres med produktions-app-ID'et (`app.json:49`). Det er korrekt og ændrer ikke, at der bruges **demo-units**, når `getLiveAdsEnabled()` er `false`.
