# 15 – Build A: hvad er klar, og hvad du mangler at gøre

> **2026-12-04:** Byg build A med lokale credentials efter **[20-build-a-hjemme.md](20-build-a-hjemme.md)**; upload efter [21](21-testflight-upload.md); iPhone-test efter [22](22-iphone-testplan.md).

> **Status 2026-12-03 (staging publiceret, ejer):** `fci-staging.replit.app` publiceret 3. dec. 2026 fra RC-branchen (a6662a4). Autoscale 1 vCPU / 0,5 GiB, max 1 maskine; panelet viser $0.00/time (muligvis afrundet). Egen database (værtsnavn forskelligt fra produktionen, kontrolleret af ejer). `/api/healthz` = `{"status":"ok"}`; `/api/shop/status`: `sandboxOnly:true`, `schemaReady:true`, `webhookConfigured:true`, `appleProductionPurchasesEnabled:false`, `productionPurchasesBlockedReason:"flag_off"`, `sandboxTestEconomy:true`, `walletEnvironmentIsolation:true`, `ready:true`. Ingen forbrugsadvarsel fundet i Replit → dagligt tjek (§6.4) er eneste budgetkontrol; stop ved $1,50/dag eller $9 i alt; **senest nedlukning 31. dec. 2026** (dag 28). Betalingskort gyldigt, auto-reload fra. `eas.json` `staging-a` peger nu på `fci-staging.replit.app`.


**Til:** ejeren. **Status:** forberedt, **intet er bygget, uploadet eller publiceret**. Ingen EAS-kørsel, ingen Launch, ingen App Store Connect-ændring.
**Branch:** `claude/release-candidate-1.2.0` (RC). Build A = intern TestFlight-build til din egen iPhone, mod **staging**-serveren, med "Load test save".

> **Opdateret 2026-12-03:** Før builden skal repoet kobles til dit Expo-projekt, og `slug` i `app.json` (`club-empire`) passer ikke med Expo-projektet `football-club-inc`. Se **`16-expo-eas-forbindelse.md`** (trin, config-diff og hvad du ikke må). Byg fra din egen computer, ikke fra Replit-Shell'en (16 §3). Staging-serverens opsætning, pris og kreditrisikoen: **`17-staging-server-plan.md`**.

---

## 1. Hvad er klar

| Del | Hvor | Status |
|---|---|---|
| Koden (RC 1.2.0 inkl. "Load test save") | RC-branchen | Klar. Testet (06 §10, `rc-1.2.0-qa.md`) |
| Version og build-nummer | `artifacts/club-empire/app.json`: `"version": "1.2.0"`, `"ios"` → `"buildNumber": "7"` | Sat (D10). 7 er højere end den seneste upload (1.1.0 build 6). Build B skal senere have **8** |
| EAS-profil til build A | `artifacts/club-empire/eas.json`, profil **`staging-a`** (ny fil; der fandtes ingen `eas.json`, så ingen eksisterende profil er ændret) | Klar, **men** staging-domænet er en pladsholder (`SET-STAGING-DOMAIN.invalid`). Builden **fejler med vilje**, indtil vi har sat dit rigtige staging-domæne ind |
| Sikring mod test-save i den offentlige version | `testSaveBuildPolicy.js`, `metro.config.js`, `app.config.js`, `pnpm test` | Klar (QA-fund L1 rettet, 09 §3.6). Et EAS-build med flaget og profil `production` (eller produktionsdomænet i en hvilken som helst skrivemåde) **fejler** |

Hvad profilen `staging-a` sætter (inlines i appen ved build):

| Navn | Værdi | Hvorfor (13 §2) |
|---|---|---|
| `EXPO_PUBLIC_DOMAIN` | `SET-STAGING-DOMAIN.invalid` → **erstattes af dit staging-domæne** | Build A må aldrig tale med `club-empire.replit.app` |
| `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT` | `true` | "Load test save" (kun build A) |
| `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX` | `true` | Sandbox-køb i TestFlight |
| `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY` | samme `appl_…`-nøgle som i `.replit` (ikke ændret; testen tjekker, at de er ens) | RevenueCat virker i builden |
| `EXPO_PUBLIC_ADMOB_LIVE_ADS` | **ikke sat** | Kun testannoncer |

Profilen bruger `"distribution": "store"` (kræves til TestFlight), `"autoIncrement": false` og `"cli": {"appVersionSource": "local"}`: build-nummeret læses **kun** fra `app.json` (`ios.buildNumber`). Der tælles ikke automatisk op.

**Vigtigt:** Build A **med** "Load test save" skal bygges med profilen `staging-a`. Bygger du build A via Expo Launch med flaget sat, fejler builden (Launch bruger ikke `staging-a`). Det er sikringen, der virker. Vil du bruge Launch til build A, så er det uden "Load test save".

---

## 2. Det du skal gøre (i denne rækkefølge)

1. **Opret staging-Repl'et** fra GitHub efter **10 §2.1** ("Import from GitHub", navn fx `fci-staging`). Tjek RC-branchen ud efter **10 §3.3**. Ingen Replit Agent. Ingen Publish fra produktions-Repl'et.
2. **Sæt staging-serverens miljø** (staging-Repl'ets Deployment-secrets) efter **13 §2.2**:
   - `DATABASE_URL`: staging-Repl'ets **egen** DB (værten må ikke være produktionens, 10 §3.2 / 11 §8).
   - `REVENUECAT_WEBHOOK_SECRET`: **ny** værdi (`openssl rand -hex 32`), kun her og i RevenueCat-sandbox-webhooken.
   - **Ikke sat:** `ENABLE_APPLE_PRODUCTION_PURCHASES`, `SANDBOX_TEST_ECONOMY`, `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` (eller en unik dummy).
   - Kopiér **aldrig** produktionens hemmeligheder eller DB.
   Publicér staging-Repl'et, og tjek (13 §7):
   ```bash
   curl -s https://<staging-domæne>/api/healthz
   curl -s https://<staging-domæne>/api/shop/status   # schemaReady:true, appleProductionPurchasesEnabled:false, sandboxCreditsAccepted:true
   ```
3. **Giv os staging-domænet** (fra staging-Repl'ets Deployments-fane, fx `noget.replit.app`). Vi sætter det ind i `eas.json` → `build.staging-a.env.EXPO_PUBLIC_DOMAIN` i én commit på RC-branchen og kører testene igen. Indtil da fejler builden med vilje ("still the staging placeholder").
4. **Build-nummeret:** `app.json` har nu `1.2.0` / `7`. Tjek i App Store Connect → TestFlight (alle versioner), at **intet** build-nummer ≥ 7 allerede er brugt. Er 7 brugt, så giv os det næste ledige nummer. Det sættes **kun** her:
   - fil: `artifacts/club-empire/app.json`
   - felt: `expo.ios.buildNumber` (streng med kun cifre, fx `"7"`)
   - versionen står i `expo.version` (`"1.2.0"`).
   Ingen andre steder (EAS tæller ikke op, `appVersionSource` er `local`).
5. **Sig "godkendt build A"**, når 1–4 er på plads. Først da startes builden.

Ved selve builden skal du være klar til (kun dig):
- Logge ind på din Expo-konto (`npx eas-cli login`). EAS-builds kan have en pris eller kvote på din Expo-plan. Tjek det, før du starter.
- Apple-login/credentials, når EAS spørger (eksisterende app `dk.asstudio.footballclubinc`, App Store Connect-app `6840331126`).
- Første gang kan EAS bede om at koble projektet til din Expo-konto. Det skriver `extra.eas.projectId` i `app.json`. Den ændring skal committes på GitHub (ikke i Replit). Den ændrer ikke version/build-nummer.

---

## 3. Kommandoen, der **ville** starte builden

> **KØR IKKE FØR GODKENDELSE.** Kræver punkt 1–5 ovenfor. Uden det rigtige staging-domæne stopper builden med vilje.

```bash
# Fra en ren checkout af RC-branchen (din Mac eller staging-Repl'ets Shell), præcis den godkendte SHA:
cd artifacts/club-empire
git status --short                                    # skal være tom
grep -n '"buildNumber"\|"version"' app.json           # 1.2.0 / 7 (eller det nummer, du gav os)
grep -n 'EXPO_PUBLIC_DOMAIN' eas.json                 # dit staging-domæne, IKKE SET-STAGING-DOMAIN.invalid og IKKE club-empire.replit.app
npx eas-cli build --platform ios --profile staging-a  # KØR IKKE FØR GODKENDELSE
```

Upload til TestFlight bagefter (også **kun efter godkendelse**, kun intern testgruppe, ingen review):
```bash
npx eas-cli submit --platform ios --profile staging-a --latest   # KØR IKKE FØR GODKENDELSE
```

---

## 4. Efter builden (kort; detaljer i 13 §7 og 09 §6)

- ASC viser **1.2.0 (7)** som "Ready to Test". Kun intern gruppe.
- På iPhonen: More → kortet **"Test build: load test save"** med staging-værten. Shoppen viser "Apple Sandbox". Sponsor message viser "Test ads only".
- Produktionen (`club-empire.replit.app`) er uændret (13 §7, `curl …/api/shop/status`).
- Fejler noget: stop, "Expire Build" i ASC, køb ingenting.

## 5. Build B (senere, ikke nu)

- Bygges fra produktions-Repl'et **uden** `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT` og med build-nummer **8** (ny `app.json`-commit).
- Ikke med profilen `staging-a`. Hvis Expo Launch klager over den nye `eas.json` (fx "Missing build profile"), så stop og sig til. Vi har ikke kunnet afprøve Launch med en `eas.json` i repoet.
- Sikringen: et EAS-build med flaget sat og en anden profil end `staging-a` fejler, og en lokal export med produktionsdomænet folder koden væk (0 feature-strenge, 09 §3.6).
