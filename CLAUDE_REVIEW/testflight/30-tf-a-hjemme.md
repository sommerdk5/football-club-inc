# 30 – TF-A hjemme: fra backup til TestFlight

> **Godkendt af ejeren** (forhåndsgodkendelse 6. dec 2026: pakke 2 samlet, tests grønne). TF-A-commit: **`77794eb`** på `claude/next-integration` (pakke 2; T1 72/0/1, T2 73/0/1, review GODKEND).
>
> TF-B (2.0.0 (9), samme profil `tf-a` på en nyere commit) har sin egen vejledning: [31](31-tf-b-hjemme.md). Denne side beskriver kun TF-A.
>
> Bemærk: i TF-A hedder appen **"FC Inc."** under ikonet på hjemmeskærmen (flaget `brand.shortName`). Det er forventet. Trin 4 viser ikke navnet.

**Til:** ejeren. **Hvor:** hjemme-PC (Windows), **Kommandoprompt**, mappe `C:\fci-build` (fra [18](18-windows-build-guide.md)).
**Hvad:** EAS bygger **2.0.0 (8)** med profilen `tf-a` og dine egne signeringsfiler (som [20](20-build-a-hjemme.md)). Upload som [21](21-testflight-upload.md), kun intern test.

**Bekræft først:** build-nummer **8** er højere end det sidst uploadede (App Store Connect → TestFlight). Er 8 brugt: **STOP**, skriv til os.

---

## 0. Backup af iPhonen (før alt andet)

iCloud: Indstillinger → [dit navn] → iCloud → iCloud-backup → **Sikkerhedskopiér nu**. Notér dato/tid.
Tag screenshots af Club, League, Squad, Business og Shop i den nuværende app (facit til trin 6).

## 1. Hent den godkendte kode

```
cd C:\fci-build
git fetch origin
git checkout --detach 77794eb
git log -1 --oneline
git status
```
**Forvent:** `git log` viser `77794eb`. `git status`: "HEAD detached at …", "nothing to commit, working tree clean". **STOP** ved andet.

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
set FCI_IOS_BUILD_NUMBER=8
npx expo config --type introspect --json | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const c=JSON.parse(s),p=c.ios.infoPlist||{};console.log('version='+c.version,'buildNumber='+c.ios.buildNumber,'bundleIdentifier='+c.ios.bundleIdentifier,'CFBundleShortVersionString='+p.CFBundleShortVersionString,'CFBundleVersion='+p.CFBundleVersion)})"
findstr /C:"tf-a" /C:"credentialsSource" /C:"EXPO_PUBLIC_DOMAIN" /C:"EXPO_PUBLIC_FCI_FLAGS" eas.json
```
Den første kommando skriver **én linje**:
`version=2.0.0 buildNumber=8 bundleIdentifier=dk.asstudio.footballclubinc CFBundleShortVersionString=2.0.0 CFBundleVersion=8`
Står der advarsler fra Expo før linjen (evt. med farvekoder/mærkelige tegn som `[33m`), er det harmløst: kun linjen med `version=` tæller.

**Forvent:**

| Felt | Værdi |
|---|---|
| `version` / `CFBundleShortVersionString` | `2.0.0` |
| `buildNumber` / `CFBundleVersion` | `8` |
| `bundleIdentifier` | `dk.asstudio.footballclubinc` |
| `credentialsSource` (begge profiler) | `local` |
| `EXPO_PUBLIC_DOMAIN` | `fci-staging.replit.app` (aldrig `club-empire.replit.app`) |
| `EXPO_PUBLIC_FCI_FLAGS` | listen i tabellen nedenfor (WP04-registret **uden** `settings.privacyPolicy`; kun i `tf-a`) |

**STOP** ved anden version, build-nummer, bundle-id eller domæne. Luk derefter vinduet (variablerne må ikke følge med til trin 5).

**Flag i TF-A** (eas.json `tf-a` **som den er i `77794eb`**; WP04-registret på det tidspunkt). Senere flag (`ui.seasonBanner`, `shop.passiveIncomeText`, `shop.playerMessages`) er ikke i TF-A, men i TF-B ([31](31-tf-b-hjemme.md)):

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
| ~~`settings.privacyPolicy`~~ | **OFF** (beslutning 5.12.2026: indtil den endelige politik er publiceret) |

## 5. Byg (nyt vindue)

```
cd C:\fci-build\artifacts\club-empire
npx eas-cli@latest whoami
set EXPO_APPLE_TEAM_ID=RHZ89SUV46
npx eas-cli@latest build --platform ios --profile tf-a --non-interactive --freeze-credentials
```
**Forvent:** `✔ Using local iOS credentials (credentials.json)`, derefter upload og et link til expo.dev. Når builden er **Finished**: siden viser **2.0.0 (8)**. Skriv build-ID'et ned.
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

## 7. iPhone – kort røgtest

| # | Hvad | OK når |
|---|---|---|
| 1 | Installér 2.0.0 (8) **oven på Build A** (1.2.0) | Din klub åbner: samme navn, kasse ≈ som screenshot, division, spillere |
| 2 | Faner | Club · Squad · League · Business · History; tandhjul i HUD'en |
| 3 | Club | Stadionkort med trin (1–5); fuldskærm åbner; intet dækker knapper |
| 4 | History | Trophy Room, Records, Season Archive viser dine data; milestones kan claimes |
| 5 | Shop (tryk på kassebeløbet) | Hver pakke viser "≈ N min of income"; Shop åbner fra saldoen |
| 6 | Squad: sælg/træn + **Undo** | Undo-baren vises i ca. 5 s; Undo → intet sket (kasse uændret). Uden Undo → udført efter vinduet. **Undo-bar synlig = ikke udført endnu** |
| 7 | Luk appen (baggrund) og åbn igen | Ingen kampe spillet offline; stagede handlinger er udført og gemt |
| 8 | **Ingen køb** på opgraderingsenheden | Køb testes kun på en anden enhed/sandbox-konto |
| 9 | Stabilitet | Ingen crash; ellers tid + skærm + hvad du gjorde |

---

## Gennemført test / Antagelse

**Gennemført (her, Linux, ingen netværk til Expo/Apple):** trin 4's `npx expo config --type introspect --json | node -e …` med profilens værdier (offline) viser `2.0.0`, `8`, `dk.asstudio.footballclubinc`, `CFBundleShortVersionString 2.0.0`, `CFBundleVersion 8`. Uden `FCI_*` (staging-a) er app.json uændret (1.2.0 / 7). `app.config.js` kører D7-vagten, så WP04-flagvagten, så versionen. Checks: `tfa-profile` (staging-vært, lokale credentials, = staging-a + flag/version, privatlivsflag OFF, D7-guard) og `test-save-build-guard` (tf-a: "test save enabled").
**Antagelse:** at EAS bruger profilens `env` (inkl. `FCI_APP_VERSION`/`FCI_IOS_BUILD_NUMBER`), når den læser `app.config.js` til build og upload (Expo-dokumentationen siger ja; ikke afprøvet mod Expo). Trin 5 viser versionen på expo.dev: **STOP**, hvis den ikke er 2.0.0 (8).
