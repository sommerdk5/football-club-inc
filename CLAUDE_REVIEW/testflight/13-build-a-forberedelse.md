# 13 – Forberedelse af build A (fysisk iPhone mod staging)

**Til:** ejeren. **Status:** vejledning. Der er ikke bygget, uploadet eller ændret `eas.json`/`app.json`/`.replit`. Alle værdier indtastes af ejeren. Her står kun **navne**.
> **Opdateret 2026-12-03:** "Load test save" findes nu (`claude/test-save-loader` `5d3431d`, `09-load-test-save.md` dér), og flagnavnet er endeligt. PR #7 `3b36889` (betalinger fase 2) ændrer sandbox-standarden og staging-webhookens events. Nyt §2.3 (hvad der **ikke** må sættes) og §4.1 (build A er et separat staging-Repl/EAS-profil). **Intet build er startet, og intet må startes ud fra dette dokument alene.**

> **Opdateret 2026-12-03 (RC-branch):** På `claude/release-candidate-1.2.0` `b0f4608` er `app.json` sat til `1.2.0` / build **7** (D10; build B = 8), og der er en ny `artifacts/club-empire/eas.json` med profilen **`staging-a`** (`eas build --profile staging-a`). Profilen sætter staging-flagene fra §2.1, men staging-domænet er en pladsholder (`SET-STAGING-DOMAIN.invalid`), så builden **fejler med vilje**, indtil ejerens staging-domæne er sat ind. Build A **med** "Load test save" skal bygges med `staging-a`; via Expo Launch med flaget fejler den. Det gælder før §3–§4 nedenfor. Den aktuelle vejledning står i `15-build-a-klar.md` på RC-branchen. Intet build er startet.

> **Opdateret 2026-12-03 (Expo/staging):** Før `eas build` skal repoet kobles til Expo-projektet, og `slug` skal rettes (`club-empire` → `football-club-inc`, ejerens valg): se `16-expo-eas-forbindelse.md` på RC-branchen. Byg fra egen computer; Replits docs siger, at EAS CLI ikke understøttes på Replit (16 §3). Staging-Repl'ets opsætning, pris og Replit-kreditrisikoen: `17-staging-server-plan.md`. Secrets i §2.2 nedenfor gælder uændret (17 §2.1). Nye Gate 1-punkter 1.11–1.15 i 04.

**Forudsætninger:** Gate 1 (04 §1), RC-SHA i 06 §10, staging-Repl efter 10 §2.1, staging-DB efter 11 §8, RevenueCat-sandbox-webhook til staging efter 03 §3.

---

## 1. Kilde til build A

| Del | Værdi | Status |
|---|---|---|
| Kode | RC-tip efter 06 §2 (#6 → #9 → #8 → #10 → #7 → L1 UI) | **Ventende** (PR #7- og L1-rettelser i gang) |
| "Load test save" | `claude/test-save-loader` `5d3431d` (fra L1 UI `f72b966`; §6, `09-load-test-save.md`) | **Bygget**, ikke merget. Variant (i) fra §6.2. UI'en er ikke klikket igennem på en enhed (09 §5.1) |
| `app.json` | `version` `1.2.0`, `ios.buildNumber` `7` (§3) | **Sat** på `claude/release-candidate-1.2.0` `b0f4608`; ejeren bekræfter i ASC, at 7 er ledig |
| Byggested | **Staging-Repl'ets publicerede checkpoint** via Expo Launch (§4) | – |

Kontrol i staging-Repl'ets Shell lige før Publish og Launch:
```bash
git rev-parse HEAD                       # == "Build A SHA" i 06 §10
git status --short                       # tom
git diff --stat <RC_SHA> HEAD            # kun app.json (2 linjer), og evt. test-save-loader-filerne, hvis variant (ii) i §6 er valgt
```

## 2. Miljøvariabler (kun navne – værdier giver ejeren)

### 2.1 Bages ind i app-bundlen (build A)

| Navn | Build A | Hvor det sættes | Bemærkning |
|---|---|---|---|
| `EXPO_PUBLIC_DOMAIN` | **staging-API'ets vært** uden `https://` | Formentlig automatisk: Replit/Launch bruger Repl'ets eget domæne (`scripts/build.js:59-75` prioriterer `REPLIT_INTERNAL_APP_DOMAIN`). Bygges build A fra staging-Repl'et, bliver det staging-domænet | **Må aldrig være `club-empire.replit.app`.** Verificér efter build (§7) |
| `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX` | `true` (eller unset) | Står allerede i `.replit` `[userenv.shared]` | Efter PR #7 `3b36889` er sandbox-køb slået til som standard; kun præcis `false` slår dem fra (`payments-app-review-and-activation.md` §1.2). Må **aldrig** være `false` i A eller B |
| `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY` | eksisterende `appl_…`-nøgle | Står allerede i `.replit` `[userenv.shared]` | Samme nøgle i A og B. Sandbox/produktion afgøres af StoreKit |
| `EXPO_PUBLIC_ADMOB_LIVE_ADS` | **unset** | – | Live-annoncer kræver `=== 'true'` **og** `!__DEV__` **og** StoreKit `production` (`adPolicy.ts`). TestFlight er `sandbox` |
| `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT` *(endeligt navn, `09-load-test-save.md`)* | præcis `true` **kun i build A** | Kun i staging-Repl'et (§6.2) | Virker kun sammen med en `EXPO_PUBLIC_DOMAIN` ≠ `club-empire.replit.app`; ellers foldes featuren væk ved byggetid (09 §3.1). Må aldrig sættes i produktions-Repl'et eller i committed `.replit`/`app.json`/`eas.json` (`check:testSave` fejler) |
| `EXPO_PUBLIC_REVENUECAT_TEST_API_KEY` | ignoreres | `[userenv.development]` | Bruges kun i `__DEV__` |
| `EXPO_PUBLIC_REPL_ID` | automatisk | build.js | Ingen effekt på shop/annoncer |

**Usikkerhed om, hvor Launch læser env fra:** De eksisterende app-flag ligger i `.replit` `[userenv.shared]` og ikke i Secrets. Det tyder på, at Launch læser derfra. Om Launch også læser Replit **Secrets**, kan jeg ikke se fra repoet. Den sikre fremgangsmåde for et build A-flag:
1. Sæt det først i staging-Repl'ets **Secrets**. Byg, og verificér på enheden, at "Load test save" ses (§7).
2. Ses det ikke, og skal flaget i `.replit`: så rediger `.replit` **kun i staging-Repl'et, uden commit og push** (`git update-index --skip-worktree .replit` forhindrer, at det kommer med ved en fejl). `git diff .replit` på GitHub-RC'en skal forblive tom. Replit laver selv checkpoint-commits ved publish ("Published your App"), og jeg ved ikke, om de respekterer `skip-worktree`. Push derfor **aldrig** fra staging-Repl'et. Kontrollér efter publish med `git log -p -3 -- .replit`, om flaget er blevet committed lokalt.

### 2.2 Staging-API'ets miljø (staging-Repl'ets deployment-secrets)

| Navn | Staging | Kilde |
|---|---|---|
| `DATABASE_URL` | staging-Repl'ets egen DB (sat af Replit). Værten må ikke være produktionens | 11 §8, 10 §2.1 |
| `ENABLE_APPLE_PRODUCTION_PURCHASES` | **unset** (kun `true` midlertidigt i gate-testen, 02 §8.6 / 08 B11) | 01 §3.2 |
| `SANDBOX_TEST_ECONOMY` | **unset** (standard = til). `off` er nødstoppet og stopper alle sandbox-køb | `payments-app-review-and-activation.md` §1.1 |
| `REVENUECAT_WEBHOOK_SECRET` | **ny** tilfældig værdi (`openssl rand -hex 32`), kun i staging-secrets og RevenueCat-webhooken | 03 §1.1 |
| `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` | unset, eller en unik dummy ≠ ovenstående | 01 R6 |
| `NODE_ENV` / `PORT` | `production` / `8080` (sat i `artifact.toml`) | – |
| `LOG_LEVEL` | `info` | – |
| `RATE_LIMIT_CLIENT_KEY`, `SHOP_RATE_LIMIT_*` | standard (unset) | 01 §3.2 |

### 2.3 Må **ikke** sættes i build A

| Hvad | Hvorfor |
|---|---|
| `EXPO_PUBLIC_DOMAIN=club-empire.replit.app` | Build A må aldrig tale med produktions-API'et (04 B1). Med produktionsdomænet foldes "Load test save" også væk (09 §3.1) |
| `EXPO_PUBLIC_ADMOB_LIVE_ADS` (sat til noget) | Ingen live-annoncer i test (04 B2) |
| `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX=false` | Lukker shoppen på TestFlight |
| `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT` i GitHub-`.replit`, `app.json`, `eas.json` eller produktions-Repl'et | Flaget hører kun til staging-Repl'ets build-env (09 §6, §7) |
| Produktionens `DATABASE_URL`, `REVENUECAT_WEBHOOK_SECRET` eller `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` kopieret til staging | Staging skal have egen DB og nye hemmeligheder (§2.2, 03 §1) |
| `ENABLE_APPLE_PRODUCTION_PURCHASES=true` på staging uden for gate-testen | Ændrer `/shop/status` og blander gate-testen ind i almindelige køb |
| `SANDBOX_TEST_ECONOMY=off` på staging | Stopper alle sandbox-køb (503 `sandbox_purchases_paused`) |
| Ændringer i `app.json` ud over `version`/`buildNumber` | §3 |

## 3. Version og build-nummer (D10)

1. ASC → TestFlight → **alle** versioner (1.0.x, 1.1.0, …): find det **højeste** build-nummer, der nogensinde er uploadet. Kald det M. Det er ikke nødvendigvis 6, se 12 §6 (H0).
2. Build A: `version "1.2.0"`, `ios.buildNumber` = **N = M + 1**. Build B: **N + 1**.
3. Ændringen laves som **én commit på GitHub** på RC-branchen (ikke i Replit):
   ```bash
   git diff <RC_SHA> <BUILD_A_SHA> -- artifacts/club-empire/app.json
   # forventet præcis:  -"version": "1.1.0"  +"version": "1.2.0"   og   -"buildNumber": "6"  +"buildNumber": "<N>"
   git diff --stat <RC_SHA> <BUILD_A_SHA>     # 1 fil, 2 ændrede linjer (plus test-save-loader i variant (ii))
   ```
4. Build-nummeret skal være en streng med kun cifre. Brug aldrig et nummer igen, heller ikke efter en fejlet upload. Afviser ASC uploaden som "duplicate", så tag N + 1 i en ny commit.

## 4. EAS-profil

*Opdatering: `claude/release-candidate-1.2.0` har nu `artifacts/club-empire/eas.json` med profilen `staging-a` (mulighed B nedenfor; se `15-build-a-klar.md`). Teksten herunder beskriver tilstanden før.* **Der fandtes ingen `eas.json`** (ingen commit i historikken havde en). Derfor er der ingen `development`/`preview`/`production`-profil, ingen `autoIncrement` og ingen profil-env. Dine muligheder (jeg opretter ingen config):

| Mulighed | Hvad | Fordel | Ulempe |
|---|---|---|---|
| **A. Expo Launch fra staging-Repl'et** (anbefalet) | Som tidligere builds: Publish staging-Repl'et → Launch → "Use existing" Apple-app `6840331126`, bundle `dk.asstudio.footballclubinc` → TestFlight only | Ingen ny config. Domænet følger staging-Repl'et | Det er ikke verificeret, at Launch fra et **andet** Repl kan vælge den eksisterende Apple-app. Tjek det i Launch-flowet, før du bygger. Kan det ikke, så brug B eller C |
| B. Ejeren opretter selv `eas.json` med en `staging`-profil (`env` med navnene fra §2.1) og bygger med `eas build -p ios --profile staging` | Eksplicit og reproducerbart | Ny config-fil kræver review, Expo-konto og Apple-credentials. Gør det på en separat branch, ikke i RC'en |
| C. Lokal build på Mac (`npx expo prebuild -p ios` → Xcode Archive → upload) | Fuld kontrol, `.ipa` kan inspiceres før upload | Kræver Mac, Xcode og signering |

### 4.1 Build A er et **separat** staging-Repl (eller en separat EAS-profil)

- Build A bygges **kun** fra et separat staging-Repl (importeret fra GitHub, 10 §2.1) med egen DB og egne secrets, eller med en separat EAS-profil (mulighed B), der har staging-værdierne fra §2.1. **Aldrig** fra produktions-Repl'et, og aldrig ved at ændre produktions-Repl'ets env midlertidigt.
- Det er det, der giver build A staging-domænet og flaget, uden at produktionens bundle eller secrets berøres (09 §6: "Build A bygges fra det **separate staging-Repl** …, ikke fra produktions-Repl'et").
- Build B bygges fra produktions-Repl'et uden test-save-flaget (14 §5 og 09 §7 på de respektive branches).
- **Dette dokument starter ikke et build.** Publish, Launch, EAS og upload udføres kun af ejeren efter Gate 1 (04 §1).

## 5. RevenueCat sandbox og AdMob testannoncer

**RevenueCat (03 §3):**
- Samme Apple-app `app70ace5ecfe` og samme `appl_…`-nøgle. TestFlight-købet er automatisk StoreKit `sandbox`, og shoppen viser "Apple Sandbox" / "Confirm sandbox purchase" (01 §4).
- Sandbox-webhook til `https://<staging>/api/shop/webhook/revenuecat` med staging-hemmeligheden. Events: `initial_purchase`, `non_renewing_purchase`, `cancellation`, `refund_reversed` og **`transfer`** (nødvendig for Remove Ads-restore efter geninstallation, 08 B12, 14 §3.2).
- Test: "Send test event" → `{"received":true,"test":true}`.
- Sandbox-Apple-ID pr. tester (Danmark som storefront), 03 §2.

**AdMob:**
- `EXPO_PUBLIC_ADMOB_LIVE_ADS` unset. Så bruges Googles demo-units (`adPolicy.ts`), og Sponsor message viser "Test ads only. No live ads are enabled in this build."
- App-ID'et i `app.json` er produktionens. Det er korrekt (01, sidste afsnit).
- Registrér gerne testenhederne som AdMob-testenheder (`docs/admob-ios.md` trin 7). Det er ikke nødvendigt for build A, men det er det for build B.
- UMP-samtykke vises (EØS). Det testes i 02 §6.

## 6. "Load test save" kun i build A

### 6.1 Krav (fra 06 §7.3; status mod `claude/test-save-loader` `5d3431d`)

*Afstemt med `09-load-test-save.md`:* flag og StoreKit-krav som nedenfor (i en release-build kræves `sandbox`; `unknown` kun i `__DEV__`). Afvigelser: backuppen ligger under `club-empire/test-slot/v1/backup/production-save` (ikke `:backup`), alt featuren skriver ligger under `club-empire/test-slot/v1/`, og produktions-saven skrives aldrig. De fem syntetiske fixtures **er** committed (09 §4: rene testdata, ingen wallet-id), modsat "committes ikke" nedenfor. CI-tjekket er `check:testSave`.

- Gated af et build-flag (§2.1). Uden flaget findes menupunktet ikke.
- Kræver StoreKit `sandbox` på enheden (ikke `production`, ikke `unknown`).
- Kører `parseSave`, tager backup af den nuværende save til `:backup` og skriver aldrig til wallet eller shop-session.
- Ingen ny afhængighed og ingen ny tilladelse. Indsæt JSON i et `TextInput`.
- **CI-/release-tjek**, der fejler, hvis flaget er sat i release-env.

### 6.2 To måder at få den med (ejerbeslutning; afhænger af, hvordan branchen er bygget)

| | (i) **Koden i RC'en, flag kun i A** (anbefalet) | (ii) Branchen merges kun ind i en build A-gren |
|---|---|---|
| Build A-kilde | RC + `app.json` | RC + `claude/test-save-loader` + `app.json` |
| Build B-kilde | samme kode + `app.json` (N+1); flag unset | RC **uden** loaderen + `app.json` |
| Fordel | A og B er samme kode. Testen af A dækker B | B indeholder slet ikke importkoden |
| Ulempe | Koden ligger i App Store-builden (død bag flag) | B er ikke præcis den testede kode. Kræver ekstra røgtest af B |
| Kontrol i B | På enheden: More har **intet** "Load test save" | `strings main.jsbundle \| grep -c 'Load test save'` = 0, og intet menupunkt |

I begge varianter: Flaget sættes **kun** i staging-Repl'et og aldrig i produktions-Repl'ets Secrets eller i `.replit` på GitHub. Kontrol før build B: `git grep -n ENABLE_TEST_SAVE_IMPORT <BUILD_B_SHA> -- .replit` skal være tom.

Testsaves (early/10 t/1.000 t/60 hold, 06 §7.3) genereres lokalt og overføres via AirDrop/Noter. De committes ikke, og de indeholder ingen wallet-id.

## 7. Før upload / før distribution

**Før Publish i staging-Repl'et:**
- [ ] Gate 1 er underskrevet (04 §1), inkl. `l1-qa-final` på RC'ens L1-SHA, eller genkørt efter L1-rettelserne (06 §2.3).
- [ ] `git rev-parse HEAD` i staging-Repl'et = Build A SHA (06 §10). `git status` er tom. Replit-filerne er uændrede (10 §3.4).
- [ ] `pnpm install --frozen-lockfile && pnpm run typecheck && pnpm run test:checks` er grønne i staging-Repl'et (10 §5).
- [ ] Staging-DB: værten ≠ produktionens. Skema via push (11 §8).
- [ ] Staging-secrets som i §2.2. Produktionens hemmeligheder er **ikke** kopieret.

**Efter Publish (staging), før Launch:**
```bash
STAGING_HOST=<staging-domæne>      # fra staging-Repl'ets Deployments-fane
curl -s https://$STAGING_HOST/api/healthz
curl -s https://$STAGING_HOST/api/shop/status
# forventet: schemaReady:true, webhookConfigured:true, appleProductionPurchasesEnabled:false, sandboxCreditsAccepted:true, sandboxTestEconomy:true
curl -s https://club-empire.replit.app/api/shop/status   # produktion: UÆNDRET i forhold til 10 §1.4
```

**I Launch:** "Use existing" Apple-app `6840331126`, bundle `dk.asstudio.footballclubinc`, version `1.2.0`, build N. **Kun TestFlight**, ingen indsendelse til review.

**Efter upload, før builden gives til testere:**
- [ ] ASC viser 1.2.0 (N) som "Ready to Test". Kun **intern** testgruppe (ingen ekstern, ingen Beta App Review).
- [ ] Hvis `.ipa` kan hentes (Launch/Expo eller mulighed C), kør tjekkene fra 12 §4 punkt 4 på build A:
  `strings main.jsbundle | grep -E '\.replit\.(app|dev)'` → **kun** staging-værten, aldrig `club-empire.replit.app`. `plutil -p Info.plist | grep -E 'CFBundleVersion|ShortVersion'` → `N` / `1.2.0`. `plutil -p Info.plist | grep -i UsageDescription` → intet (PR #6).
- [ ] Én enhed først: kør 01 §4 punkt 1–4 (staging-loggen ser enheden, produktionsloggen gør ikke; "Apple Sandbox"; "Test ads only"; `/shop/status` som ovenfor). Er "Load test save" valgt: kortet "Test build: load test save" ses på More med staging-værten (05 §18.1), eller `strings main.jsbundle | grep -c 'club-empire/test-slot'` ≥ 1 (09 §6).
- [ ] Fejler et punkt: stop. Udløb builden i ASC (Expire Build). Der må ikke købes noget.
- [ ] "What to Test" i TestFlight: brug 07 og notér build 6-hypotesen fra 12.

## 8. Kun ejeren

- Bestemme M og N i ASC og lave `app.json`-commit'en på GitHub.
- Oprette staging-Repl'et, dets DB og secrets. Publicere staging.
- RevenueCat-sandbox-webhook til staging. Sandbox-Apple-ID'er.
- Sætte "Load test save"-flaget (kun staging) og vælge variant (i)/(ii).
- Køre Launch (eller B/C), uploade og styre TestFlight-grupper.
- Udfylde SHA'erne i 06 §10.
