# Indsendelse 2.0.0 – samlet pakke (UDKAST)

**Til:** ejeren. **Mål:** lancering **10. dec. 2026** (erstatter 16./20. dec. i `prod-readiness-runbook.md`).
**Kode:** `claude/batch2-candidate` @ `f8a3bd9` (eller den commit, du godkender som RC). Audit: `audit-koeb-reklamer-privatliv.md` (1 HIGH: H-1, privatlivslink).
**Regel:** trin mærket **[EJER-JA]** kræver dit udtrykkelige "ja" (BESLUTNINGSLOG "Bred godkendelse"), før nogen udfører dem. Ingen agent udfører dem. Trin uden mærke er forberedelse eller kontrol.
**Henvisninger:** **RB** = `prod-readiness-runbook.md` (samme mappe), **30** = `claude/tfa-build-prep:CLAUDE_REVIEW/testflight/30-tf-a-hjemme.md`, **20/21** = build- og upload-guiderne. Menunavne i App Store Connect er ikke kontrolleret i denne session (ASC er ikke åbnet). Følg betydningen, hvis en knap hedder lidt andet.

## 0. Tidsplan (forslag, review tager typisk 1–2 døgn)

| Dag | Hvad |
|---|---|
| 6.–7. dec. | TF-A-test (`tf-a-iphone-test.md`), RC godkendes, politikken udgives (P-1), server/DB/RevenueCat/AdMob (P-2…P-5) |
| 7.–8. dec. | `production`-profil (P-6), build 2.0.0 (9) og upload (P-7…P-9), ASC (A-1…A-12), **Send til review** (A-13) |
| Efter godkendelse | Aktivering af live-køb (L-1), version stadig ikke frigivet |
| 10. dec. | **Release this version** (L-2) |

Risiko: der er ingen buffer til en afvisning. Ved afvisning flyttes lanceringen. Det er en beslutning for dig.

---

## 1. Produktionsparathed (i rækkefølge, med rollback)

| # | Trin | Hvad (detaljer) | Rollback |
|---|---|---|---|
| P-0 | Go/no-go | TF-A-testen har ingen "Fejl" i §2, §5, §6 og §7. Checks er grønne på RC-committen. Audit H-1 og M-1/M-2 er håndteret i P-6 | – |
| P-1 | **[EJER-JA]** Udgiv privatlivspolitikken | Tekst: `privacy.md` §4 uden "Draft". URL: **`https://as-studio.dk/footballclubinc/privacy.html`** (appen er kodet til den, `game/contracts/privacy.ts`). Åbn den i Safari på iPhonen | Gendan den gamle side (gem en kopi). URL'en skal blive ved med at virke |
| P-2 | **[EJER-JA]** DB-backup og migrationer (hvis de ikke allerede kører i produktion) | RB §1 (R-11 §1–§6, 0001 og 0002) | RB §1 (R-11 §7) |
| P-3 | **[EJER-JA]** Server-deploy (sikkerhedsfix `e8ef33d`) | RB §2 trin 1–4. Bagefter: `/api/shop/status` viser `appleProductionPurchasesEnabled:false`, `flag_off` | Deploy forrige version fra Replits historik (RB §2) |
| P-3b | **[EJER-JA, separat]** Test Store-nøglen i `.replit` | RB §2 trin 5 (rotér, fjern). Kan vente til efter lanceringen. Risikoen står i RB | Udsted en ny dev-nøgle |
| P-4 | **[EJER-JA]** RevenueCat: sandbox-vej til App Review | RB §3 (Sandbox Testing Access = Anybody, Transfer, Sandbox-webhook til produktions-API'et, offering med 6 pakker) | Slå den tilføjede sandbox-webhook fra, eller `SANDBOX_TEST_ECONOMY=off` |
| P-5 | **[EJER-JA]** AdMob live | RB §4 trin 1–5 (enheder aktive, app-ads.txt verificeret, GDPR-besked udgivet, SSV-URL, testenheder) | Sæt annonceenheder på pause i AdMob (live-annoncer kan ikke slås fra i binæren) |
| P-6 | **[EJER-JA]** Tilføj `production`-profilen (PR med review) | §3 nedenfor. Det er ikke gjort endnu, og `eas.json` er ikke ændret | Revert PR'en |
| P-7 | Kontrollér konfigurationen (kun kigge) | §3.2: én linje `version=2.0.0 buildNumber=9 … CFBundleDisplayName=FC Inc. ITSAppUsesNonExemptEncryption=false`. **STOP** ved andet | – |
| P-8 | **[EJER-JA]** Byg 2.0.0 (9) | §3.3 | En fejlet build sendes bare ikke ind. Hæv ikke build-nummeret uden at skrive til os |
| P-9 | **[EJER-JA]** Upload til App Store Connect | §3.4. Kun intern TestFlight-gruppe. Røgtest: Shop siger "Apple Sandbox", et Small-køb krediteres én gang, Restore på enhed 2, "Test Ad" (sandbox), **ingen** "Test ads only …", Settings → Privacy policy åbner siden fra P-1 | Brug ikke buildet. Ret og byg (10) |

## 2. App Store Connect – klik for klik (A-1 … A-13)

Alt i ASC kan ændres frem til A-13. A-13 er **[EJER-JA]**.

| # | Hvor | Hvad | Kilde |
|---|---|---|---|
| A-1 | **Business → Agreements** | "Paid Apps" er **Active**, og skat og bank er udfyldt. Ellers kan IAP'er ikke sendes ind | RB §7.1 |
| A-2 | Apps → Football Club Inc → **App Information** | Name **Football Club Inc: Idle Tycoon**, Subtitle **Youth Academy & Stadium Sim**, kategorier, Content Rights (ingen tredjepartsindhold) | `appstore-metadata.md` §1, §2, §7 |
| A-3 | App Information → **Age Rating → Edit** | Besvar som i §8. Resultatet skal være **4+**. Kræver "Lemonade" i buildet (`b2e01d2`, med i batch2) | `appstore-metadata.md` §8 |
| A-4 | App Information → **Privacy Policy URL** | URL'en fra P-1 (skal virke, før du gemmer) | P-1 |
| A-5 | **App Privacy** → Edit | Tracking: **No**. Datatyper og formål som i tabellen. Shop-id og købshistorik: **Not linked**. **Publish** | `privacy.md` §2 |
| A-6 | **Pricing and Availability** | Gratis. Lande efter dit valg. Ingen pre-order | RB §7.4 |
| A-7 | **Monetization → In-App Purchases** | De 6 produkter: type, pris (9/19/39/79/179 DKK, Remove Ads 39), navn og beskrivelse (≤ 45 tegn), review-screenshot. Status **Ready to Submit** | `appstore-metadata.md` §11 |
| A-8 | **iOS App → version** | Står der en ældre, aldrig udgivet version (fx 1.1.0) under "Prepare for Submission", så **ret versionsnummeret til 2.0.0**. Ellers: "+" → **2.0.0** | – |
| A-9 | Versionssiden: **Previews and Screenshots** | Upload i de krævede størrelser i den aftalte rækkefølge. Ingen iPad | `screenshots-plan.md` §1, §3 |
| A-10 | Versionssiden: tekster | Promotional Text, Description, Keywords, Support URL, Marketing URL (valgfri), Copyright **© 2026 AS Studio**. *What's New* vises ikke (første version) | `appstore-metadata.md` §3–§5, §10 |
| A-11 | Versionssiden: **Build** → "+" / Add Build | Vælg **2.0.0 (9)**. **Eksportkontrol:** der kommer intet spørgsmål, fordi buildet har `ITSAppUsesNonExemptEncryption=false` (`usesNonExemptEncryption`). Kommer det alligevel: "None of the algorithms mentioned above" / ingen ikke-fritaget kryptering | `review-notes.md` §4 |
| A-12a | Versionssiden: **In-App Purchases and Subscriptions** | "+" → vælg **alle 6** IAP'er. Første IAP'er bliver kun reviewet sammen med en version | RB §7.8 |
| A-12b | Versionssiden: **App Review Information** | Sign-in required: **fra**. Kontakt: dit navn, telefon og e-mail (kun i ASC). Notes: indsæt `review-notes.md` §1 | `review-notes.md` §1 |
| A-12c | Versionssiden: **Version Release** | **Manually release this version**. Phased release: nej | RB §7.10–11 |
| A-13 | **[EJER-JA]** **Add for Review → Submit to App Review** | Tjek, at oversigten viser version 2.0.0, build (9) og 6 IAP'er | Rollback: "Remove from review" (før review starter). Afvisning: ret, ny build (10), indsend igen |

## 3. Produktionsbuild – `production`-profilen (UDKAST, ikke oprettet)

### 3.1 Diff til `artifacts/club-empire/eas.json`, bygget over `tf-a`

```diff
   "build": {
     "staging-a": { … uændret … },
     "tf-a": { … uændret … },
+    "production": {
+      "distribution": "store",
+      "credentialsSource": "local",
+      "autoIncrement": false,
+      "pnpm": "10.26.1",
+      "env": {
+        "EXPO_PUBLIC_DOMAIN": "club-empire.replit.app",
+        "EXPO_PUBLIC_ENABLE_APPLE_SANDBOX": "true",
+        "EXPO_PUBLIC_REVENUECAT_IOS_API_KEY": "<samme appl_-nøgle som tf-a; kopieres i PR'en>",
+        "EXPO_PUBLIC_ADMOB_LIVE_ADS": "true",
+        "EXPO_PUBLIC_FCI_FLAGS": "save.partASections,calendar.clubCalendar,fix.matchCounters,fix.lastMatchCredit,nav.shopFromBalance,brand.shortName,settings.privacyPolicy,nav.tabsV2,ui.hudV2,ui.typographyV2,ui.designTokensV2,ui.winChanceTiers,shop.minutesOfIncome,a11y.reduceMotion,a11y.dynamicType,club.stadiumCard,club.stadiumStages,history.hub,squad.directActions,squad.multiSelectUndo,ui.consequences",
+        "FCI_APP_VERSION": "2.0.0",
+        "FCI_IOS_BUILD_NUMBER": "9"
+      }
+    }
   },
   "submit": {
     "staging-a": { … },
-    "tf-a": { "ios": { "ascAppId": "6840331126" } }
+    "tf-a": { "ios": { "ascAppId": "6840331126" } },
+    "production": { "ios": { "ascAppId": "6840331126" } }
   }
```

**Forskelle fra `tf-a`, og hvorfor:**

| Felt | `tf-a` | `production` | Hvorfor |
|---|---|---|---|
| `EXPO_PUBLIC_DOMAIN` | `fci-staging.replit.app` | `club-empire.replit.app` (præcis) | Kun denne vært overtager den gamle shop-session (RB §5) |
| `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT` | `true` | **mangler** | D7. Guarden afviser den uden for test-profiler (verificeret) |
| `EXPO_PUBLIC_ADMOB_LIVE_ADS` | mangler | `true` | Live-annoncer (RB §4). Kun aktive med StoreKit `production`. App Review og TestFlight får testannoncer |
| `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX` | `true` | `true` | **Aldrig `false`**, ellers kan App Review ikke købe |
| Flag | uden `brand.shortName` og `settings.privacyPolicy`, med `save.exportInternal` | **minus** `save.exportInternal` (kun internt, guarden afviser det, verificeret), **plus** `settings.privacyPolicy` (audit H-1, kræver P-1) og `brand.shortName` ("FC Inc." under ikonet) | Flaglisten er din beslutning. Den skal stå i RC-godkendelsespakken |
| `FCI_IOS_BUILD_NUMBER` | `8` | `9` (eller næste ubrugte nummer) | Højeste uploadede er 8 efter TF-A |
| `EXPO_PUBLIC_REVENUECAT_TEST_API_KEY` | mangler | **mangler** | Ingen Test Store i release |

**Samme PR skal også have** `game/production-profile.check.ts` (audit M-2), som kræver:
- domænet er præcis `club-empire.replit.app`
- `ADMOB_LIVE_ADS=true`
- sandbox ≠ `false`
- ingen test-nøgle og intet test-save-flag
- ingen interne flag
- `FCI_APP_VERSION=2.0.0`
- `credentialsSource: local`

**Verificeret offline (6.12.2026 på `f8a3bd9`, kun med miljøvariabler, `eas.json` er ikke ændret):** `expo config --type introspect` gav `2.0.0 9 dk.asstudio.footballclubinc 2.0.0 9 FC Inc. ITSAppUsesNonExemptEncryption=false`. Med `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT=true` → `[test-save guard]`-fejl. Med `save.exportInternal` → `[feature-flag guard]`-fejl.

### 3.2 Kontrol (P-7, hjemme-PC som 30 §4, kun kigge)

```
cd C:\fci-build
git fetch origin
git checkout --detach <RC-COMMIT>
pnpm install --frozen-lockfile
cd artifacts\club-empire
set EAS_BUILD_PROFILE=production
set EXPO_PUBLIC_DOMAIN=club-empire.replit.app
set EXPO_PUBLIC_ADMOB_LIVE_ADS=true
set EXPO_PUBLIC_FCI_FLAGS=<listen fra 3.1>
set FCI_APP_VERSION=2.0.0
set FCI_IOS_BUILD_NUMBER=9
npx expo config --type introspect --json | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const c=JSON.parse(s),p=c.ios.infoPlist||{};console.log('version='+c.version,'buildNumber='+c.ios.buildNumber,'bundleIdentifier='+c.ios.bundleIdentifier,'CFBundleDisplayName='+p.CFBundleDisplayName,'ITSAppUsesNonExemptEncryption='+p.ITSAppUsesNonExemptEncryption)})"
findstr /C:"production" /C:"club-empire.replit.app" /C:"ADMOB_LIVE_ADS" /C:"TEST_SAVE" eas.json
```
**Forvent:**
- én linje: `version=2.0.0 buildNumber=9 bundleIdentifier=dk.asstudio.footballclubinc CFBundleDisplayName=FC Inc. ITSAppUsesNonExemptEncryption=false`
- i `eas.json` har `production`-blokken ingen `TEST_SAVE`

**STOP** ved andet. Luk vinduet.

### 3.3 Byg (P-8, nyt vindue, signering som 30 §3)

```
cd C:\fci-build\artifacts\club-empire
npx eas-cli@latest whoami
set EXPO_APPLE_TEAM_ID=RHZ89SUV46
npx eas-cli@latest build --platform ios --profile production --non-interactive --freeze-credentials
del credentials.json
```
**Forvent:**
- `Using local iOS credentials`
- expo.dev viser **2.0.0 (9)**
- build-ID'et er noteret

STOP-reglerne fra 20 G og 30 §5 gælder uændret.

### 3.4 Upload (P-9, nyt vindue)

```
npx eas-cli@latest submit --platform ios --profile production --id <BUILD-ID> --non-interactive --no-auto-testflight-setup
```
**Forvent:** ASC App ID `6840331126` og "successfully uploaded". Ingen eksportspørgsmål.

## 4. Efter godkendelse

| # | Trin | Hvad | Rollback |
|---|---|---|---|
| L-1 | **[EJER-JA]** Aktivér live-køb (de fem låse) | RB §9, F1→F5: Production-webhook → secrets og flag → "Send test event" → `shop:activation activate --min-version 2.0.0` → `curl -H 'x-club-empire-app-version: 2.0.0' …/api/shop/status` viser `appleProductionPurchasesEnabled:true` | `shop:activation deactivate` (virker straks). Deaktivér altid **før** webhooken ændres |
| L-2 | **[EJER-JA]** 10. dec.: **Release this version** | RB §10. Inden for 1 time på din App Store-installation: Shop viser "App Store", live-annoncer (ikke "Test Ad"), privatlivslinket virker. Ét rigtigt Small-køb (9 DKK) krediteres én gang | RB §10, mildeste først: deactivate → sæt annoncer på pause → server-rollback → hotfix → "Remove from Sale" |

## 5. Åbne spørgsmål til dig

1. **Datoen:** er 10. dec. lanceringen (release), og må indsendelsen ske 7.–8. dec. uden buffer til en afvisning?
2. **Flaglisten** i produktion (3.1): hele TF-A-sættet minus `save.exportInternal`, plus `settings.privacyPolicy` og `brand.shortName`?
3. **Privatlivs-URL'en:** er `https://as-studio.dk/footballclubinc/privacy.html` den endelige side? Appen er kodet til den.
4. Kører produktionen allerede migrationerne 0001 og 0002 (P-2)?
