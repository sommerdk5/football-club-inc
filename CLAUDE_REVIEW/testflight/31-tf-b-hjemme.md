# 31 – TF-B hjemme: fra backup til TestFlight

> **KØR IKKE FØR EJERENS GODKENDELSE** ("godkendt build TF-B"). TF-B-commit: **`<TF-B-COMMIT>`** på `claude/next-integration` (udfyldes af koordinatoren; erstat `<TF-B-COMMIT>` alle steder nedenfor).
>
> **Hvorfor TF-B:** alt, der er ændret efter TF-A (2.0.0 (8), `77794eb`, [30](30-tf-a-hjemme.md)), skal testes på en fysisk iPhone før lancering. TF-B har derfor: kalender-rettelsen (fix-cal-next), sæsonbanneret (`ui.seasonBanner`), Shop-teksten "passive income" (`shop.passiveIncomeText`), fejlrettelserne fra produktgennemgangen (header, kortlabels, auto-signing-bar, Shop-beskeder `shop.playerMessages`) og produktionsprofilen i `eas.json` (bygges **ikke** her). iPhone-testen står i [32](32-tf-b-iphone-test.md).
>
> Profilen hedder stadig **`tf-a`** (samme staging-vært, samme signering, samme vagter); kun build-nummeret er nu **9**. Appen hedder **"FC Inc."** under ikonet (som TF-A).

**Til:** ejeren. **Hvor:** hjemme-PC (Windows), **Kommandoprompt**, mappe `C:\fci-build` (fra [18](18-windows-build-guide.md)).
**Hvad:** EAS bygger **2.0.0 (9)** med profilen `tf-a` og dine egne signeringsfiler (som [20](20-build-a-hjemme.md)). Upload som [21](21-testflight-upload.md), kun intern test.

**Bekræft først:** build-nummer **9** er højere end det sidst uploadede (App Store Connect → TestFlight; TF-A er **8**). Er 9 allerede brugt: **STOP**, skriv til os (hæv ikke selv nummeret).

---

## 0. Backup af iPhonen (før alt andet)

iCloud: Indstillinger → [dit navn] → iCloud → iCloud-backup → **Sikkerhedskopiér nu**. Notér dato/tid.
Tag screenshots af Club, League, Squad, Business og Shop i den nuværende app (TF-A, 2.0.0 (8)); de er facit til trin 7 og [32](32-tf-b-iphone-test.md) R1. Notér også `MATCHDAY n` og nedtællingen i HUD'en.

## 1. Hent den godkendte kode

```
cd C:\fci-build
git fetch origin
git checkout --detach <TF-B-COMMIT>
git log -1 --oneline
git status
```
**Forvent:** `git log` viser `<TF-B-COMMIT>`. `git status`: "HEAD detached at …", "nothing to commit, working tree clean". **STOP** ved andet.

## 2. Installér afhængigheder

```
cd C:\fci-build
pnpm install --frozen-lockfile
```
**Forvent:** "Done". **STOP** ved fejl om lockfile.

## 3. Signering (som [20](20-build-a-hjemme.md) C–D)

```
cd C:\fci-build\artifacts\club-empire
copy credentials.example.json credentials.json
notepad credentials.json
git check-ignore -v credentials.json
git status --porcelain
node ..\..\scripts\check-local-signing.mjs
```
**Forvent:** `check-ignore` nævner `credentials.json`; `git status --porcelain` skriver intet; sidste linje **`RESULTAT: alt OK`**. **STOP** ved enhver `FEJL`.

## 4. Tjek konfigurationen (kun kigge)

Sæt de samme værdier som profilen `tf-a` (kun i dette vindue), og vis den samlede app-konfiguration:
```
cd C:\fci-build\artifacts\club-empire
set EAS_BUILD_PROFILE=tf-a
set EXPO_PUBLIC_DOMAIN=fci-staging.replit.app
set EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT=true
set FCI_APP_VERSION=2.0.0
set FCI_IOS_BUILD_NUMBER=9
npx expo config --type introspect --json | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const c=JSON.parse(s),p=c.ios.infoPlist||{};console.log('version='+c.version,'buildNumber='+c.ios.buildNumber,'bundleIdentifier='+c.ios.bundleIdentifier,'CFBundleShortVersionString='+p.CFBundleShortVersionString,'CFBundleVersion='+p.CFBundleVersion)})"
findstr /C:"tf-a" /C:"FCI_IOS_BUILD_NUMBER" /C:"credentialsSource" /C:"EXPO_PUBLIC_DOMAIN" /C:"EXPO_PUBLIC_FCI_FLAGS" eas.json
```
Den første kommando skriver **én linje**:
`version=2.0.0 buildNumber=9 bundleIdentifier=dk.asstudio.footballclubinc CFBundleShortVersionString=2.0.0 CFBundleVersion=9`
Står der advarsler fra Expo før linjen (evt. med farvekoder/mærkelige tegn som `[33m`), er det harmløst: kun linjen med `version=` tæller.

**Forvent:**

| Felt | Værdi |
|---|---|
| `version` / `CFBundleShortVersionString` | `2.0.0` |
| `buildNumber` / `CFBundleVersion` | `9` |
| `bundleIdentifier` | `dk.asstudio.footballclubinc` |
| `credentialsSource` (alle profiler) | `local` |
| `EXPO_PUBLIC_DOMAIN` | `fci-staging.replit.app` (aldrig `club-empire.replit.app`) |
| `EXPO_PUBLIC_FCI_FLAGS` (linjen under `"tf-a"`) | listen i tabellen nedenfor (WP04-registret **uden** `settings.privacyPolicy`) |
| `FCI_IOS_BUILD_NUMBER` i `eas.json` | `9` under `tf-a`, `10` under `production` (production bygges **ikke** nu) |

**STOP** ved anden version, build-nummer, bundle-id eller domæne. Luk derefter vinduet (variablerne må ikke følge med til trin 5).

**Flag i TF-B** (eas.json `tf-a` i `<TF-B-COMMIT>`; WP04-registret). Nye siden TF-A: de tre sidste rækker før privatlivsflaget.

| Flag | Hvorfor ON |
|---|---|
| `save.partASections` | Nyt save-format (sch/clk) + migration fra Build A |
| `save.exportInternal` | Kun interne builds; tilladt, fordi `tf-a` er en D7-testprofil (staging-vært) |
| `calendar.clubCalendar`, `fix.matchCounters`, `fix.lastMatchCredit` | WP05: kalender, tællere, B1/B1b |
| `nav.shopFromBalance`, `brand.shortName`, `nav.tabsV2`, `ui.hudV2`, `ui.typographyV2`, `ui.designTokensV2`, `ui.winChanceTiers` | WP06: Shop fra saldoen, "FC Inc." under ikonet, faner, HUD, typografi, tokens, sejrschance i 5 trin |
| `shop.minutesOfIncome` | "≈ N min of income" på pakkerne |
| `a11y.reduceMotion`, `a11y.dynamicType` | WP18 |
| `club.stadiumCard`, `club.stadiumStages` | WP15 Club-skærm og stadiontrin |
| `history.hub` | History-fanen |
| `squad.directActions`, `squad.multiSelectUndo`, `ui.consequences` | WP16-lite: direkte handlinger, flervalg, Undo, konsekvenser |
| `ui.seasonBanner` | plan/17 A1/A2/A4: sæsonresultat før "retired", CHAMPIONS-variant, lille præmie nedtonet (aldrig skjult) |
| `shop.passiveIncomeText` | plan/17 A3: "≈ N min of passive income" (kræver `shop.minutesOfIncome`) |
| `shop.playerMessages` | Shop-beskeder og knap-begrundelser uden udviklerord (produktreview D4) |
| ~~`settings.privacyPolicy`~~ | **OFF** (beslutning 5.12.2026: indtil den endelige politik er publiceret) |

## 5. Byg (nyt vindue)

```
cd C:\fci-build\artifacts\club-empire
npx eas-cli@latest whoami
set EXPO_APPLE_TEAM_ID=RHZ89SUV46
npx eas-cli@latest build --platform ios --profile tf-a --non-interactive --freeze-credentials
```
**Forvent:** `✔ Using local iOS credentials (credentials.json)`, derefter upload og et link til expo.dev. Når builden er **Finished**: siden viser **2.0.0 (9)**. Skriv build-ID'et ned.
**STOP-regler:** som [20](20-build-a-hjemme.md) G (aldrig `eas credentials`, aldrig uden `--freeze-credentials`/`--non-interactive`, intet Apple-login/generér/revoke, `Using remote iOS credentials` = STOP). Fejler builden: prøv ikke igen, hæv ikke build-nummeret, send linket.

Ryd op med det samme:
```
del credentials.json
git status
```

## 6. Upload (nyt vindue, som [21](21-testflight-upload.md))

```
cd C:\fci-build\artifacts\club-empire
npx eas-cli@latest submit --platform ios --profile tf-a --id <BUILD-ID> --non-interactive --no-auto-testflight-setup
```
**Forvent:** ASC App ID `6840331126`, "successfully uploaded". I App Store Connect: eksportkontrol som i 21 §4, **kun intern** gruppe, intet "Submit for Review".

## 7. iPhone – kort røgtest (derefter [32](32-tf-b-iphone-test.md))

| # | Hvad | OK når |
|---|---|---|
| 1 | TestFlight viser **2.0.0 (9)**. Installér **oven på TF-A** (2.0.0 (8)), slet ikke appen | Din klub åbner: samme navn, kasse ≈ som screenshot (+ evt. offline-indtjening), division, spillere |
| 2 | Faner og HUD | Club · Squad · League · Business · History; tandhjul i HUD'en; klubnavnet står helt (ingen "…") |
| 3 | Shop (tryk på kassebeløbet) | Pakkerne viser "≈ N min of **passive** income" (eller "… at min. passive rate") |
| 4 | Luk appen (baggrund) i 2 min, åbn igen | Samme `MATCHDAY n` (ingen kampe spillet offline, ingen stribe af kampe ved åbning) |
| 5 | **Ingen køb** på opgraderingsenheden | Køb testes kun på en anden enhed/sandbox-konto ([32](32-tf-b-iphone-test.md) R2) |
| 6 | Stabilitet | Ingen crash; ellers tid + skærm + hvad du gjorde |

Er 1–6 OK: fortsæt med hele [32](32-tf-b-iphone-test.md).

---

## Gennemført test / Antagelse

**Gennemført (Linux, intet netværk til Expo/Apple; forberedelses-commit `9d00428` på `claude/tfb-build-prep`, før `<TF-B-COMMIT>` fastlægges):** trin 4's `npx expo config --type introspect --json` med `tf-a`-profilens env viser `2.0.0`, `9`, `dk.asstudio.footballclubinc`, `CFBundleVersion 9`, `CFBundleDisplayName FC Inc.`; med `production`-profilens env `2.0.0` / `10`. T2: `node scripts/run-checks.mjs --require-db --with-bundle-export` på isoleret lokal `heliumdb`: **79 bestået / 0 fejlet / 1 sprunget over** (`capture-office-baseline`, bevidst), 1 PENDING (A-SAV-22, afventer TF1); shop-integration 28/28 + 7/7, test-save-build-guard 207 assertions inkl. 9 `expo export`. Checks `tfa-profile` (2.0.0 (9), > TF-A's 8) og `production-profile` (build 10 > tf-a).
**Antagelse:** at EAS bruger profilens `env` (inkl. `FCI_APP_VERSION`/`FCI_IOS_BUILD_NUMBER`), når den læser `app.config.js` til build og upload (som ved TF-A; ikke afprøvet mod Expo herfra). Trin 5 viser versionen på expo.dev: **STOP**, hvis den ikke er 2.0.0 (9).
