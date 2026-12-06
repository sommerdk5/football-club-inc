# 31 – TF-B hjemme: fra backup til TestFlight

> **KØR IKKE FØR EJERENS GODKENDELSE** ("godkendt build TF-B"). TF-B-commit: **`<TF-B-COMMIT>`** på `claude/next-integration` (udfyldes af koordinatoren; erstat `<TF-B-COMMIT>` alle steder nedenfor).
>
> **Hvorfor TF-B:** alt, der er ændret efter TF-A (2.0.0 (8), `77794eb`, [30](30-tf-a-hjemme.md)), skal testes på en fysisk iPhone før lancering (build 10 = produktion). TF-B indeholder runde 3 (beslutninger D2, D5, F1–F7, L1–L4 og rettelser til TF-A-observationerne 01–06) oven på det, der allerede var klar efter TF-A (sæsonbanner, "passive income", Shop-beskeder, kalender-rettelse). iPhone-testen står i [32](32-tf-b-iphone-test.md).
>
> Profilen hedder stadig **`tf-a`** med vilje: test-save-vagten tillader kun "Load test save" i den profil (samme staging-vært, samme signering, samme vagter). Kun build-nummeret er nyt: **9**. Appen hedder **"FC Inc."** under ikonet (som TF-A).
>
> **A2 (League/Squad):** sporet rettes stadig og merges som det næste. Er `<TF-B-COMMIT>` lavet efter A2-merge, indeholder flaglisten også de fire A2-flag (se tabellen i trin 4).

**Til:** ejeren. **Hvor:** hjemme-PC (Windows), **Kommandoprompt**, mappe `C:\fci-build` (fra [18](18-windows-build-guide.md)).
**Hvad:** EAS bygger **2.0.0 (9)** med profilen `tf-a` og dine egne signeringsfiler (som [20](20-build-a-hjemme.md)). Upload som [21](21-testflight-upload.md), kun intern test.

**Bekræft først:** build-nummer **9** er højere end det sidst uploadede (App Store Connect → TestFlight; TF-A er **8**). Er 9 allerede brugt: **STOP**, skriv til os (hæv ikke selv nummeret).

---

## 0. Backup af iPhonen (før alt andet)

iCloud: Indstillinger → [dit navn] → iCloud → iCloud-backup → **Sikkerhedskopiér nu**. Notér dato/tid.
Tag screenshots af Club, League, Squad, Business, History (Trophy Room + badges) og Shop i den nuværende app (TF-A, 2.0.0 (8)); de er facit til trin 7 og [32](32-tf-b-iphone-test.md). Notér også `MATCHDAY n`, antal spillere i Senior og nedtællingen i HUD'en.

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
| `EXPO_PUBLIC_FCI_FLAGS` (linjen under `"tf-a"`) | listen i tabellen nedenfor (registret minus `settings.privacyPolicy` og de fire D2-flag) |
| `FCI_IOS_BUILD_NUMBER` i `eas.json` | `9` under `tf-a`, `10` under `production` (production bygges **ikke** nu) |

**STOP** ved anden version, build-nummer, bundle-id eller domæne. Luk derefter vinduet (variablerne må ikke følge med til trin 5).

**Flag i TF-B** (eas.json `tf-a`, præcis denne rækkefølge = registerrækkefølgen i `game/contracts/flagRegistry.ts`). Linjen `EXPO_PUBLIC_FCI_FLAGS` under `"tf-a"` skal indeholde nr. 1–32 og intet andet; efter A2-merge også nr. 33–36 til sidst (den præcise rækkefølge følger registret efter merge). Vis listen nummereret (samme vindue, `artifacts\club-empire`):
```
node -e "const f=require('./eas.json').build['tf-a'].env.EXPO_PUBLIC_FCI_FLAGS.split(',');f.forEach((x,i)=>console.log(i+1,x))"
```
**Forvent:** 32 linjer (36 efter A2-merge), som i tabellen. **STOP** ved et flag, der ikke står her, eller et, der mangler.

| # | Flag | Hvad det tænder |
|---|---|---|
| 1 | `save.partASections` | Nyt save-format (sch/clk) + migration fra Build A |
| 2 | `calendar.clubCalendar` | "Season N" = seniorsæsonen; "Pre-season" |
| 3 | `fix.matchCounters` | Korrekte kamptællere |
| 4 | `fix.lastMatchCredit` | Sidste seniorkamp krediteres (B1/B1b) |
| 5 | `nav.shopFromBalance` | Tryk på kassebeløbet åbner Shop |
| 6 | `brand.shortName` | "FC Inc." under ikonet |
| 7 | `nav.tabsV2` | Faner Club · Squad · League · Business · History; tandhjul |
| 8 | `ui.hudV2` | Fuld HUD på Club, kompakt på de andre |
| 9 | `ui.typographyV2` | Big Shoulders/Inter, min. 12 pt |
| 10 | `ui.designTokensV2` | Designtokens v1.1 |
| 11 | `ui.winChanceTiers` | Sejrschance som ord + 5 prikker |
| 12 | `shop.minutesOfIncome` | "≈ N min of income" på pakkerne |
| 13 | `a11y.reduceMotion` | Reduce Motion: kun korte fades |
| 14 | `a11y.dynamicType` | Dynamic Type (loft 1,3×) |
| 15 | `club.stadiumCard` | Club-skærm med stadionkort og dock |
| 16 | `club.stadiumStages` | Seks visuelle stadiontrin |
| 17 | `history.hub` | History-fanen |
| 18 | `ui.seasonBanner` | Sæsonresultat før "retired", CHAMPIONS-variant |
| 19 | `shop.passiveIncomeText` | "≈ N min of passive income" |
| 20 | `shop.playerMessages` | Shop-beskeder uden udviklerord (A-NAV-15) |
| 21 | `calendar.youthSeasonLabel` | **Ny (D5):** ungdomssæsonen ved siden af seniorsæsonen |
| 22 | `club.stadiumGoal` | **Ny (L1):** stadionmål-kort med tilbagebetaling |
| 23 | `grounds.layoutV2` | **Ny (TF-A-02):** vej og parkering inden for grunden |
| 24 | `shop.cardsV2` | **Ny (F5):** butik som produktkort, "Best value" kun ved reel føring |
| 25 | `settings.support` | **Ny (F7):** Contact Support + version/build i Settings |
| 26 | `history.trophyRoomV2` | **Ny (F6):** visuelt Trophy Room |
| 27 | `history.div1Records` | **Ny (L2):** Division 1-rekorder |
| 28 | `badges.extended` | **Ny (L4):** flere badge-trin + Senior-badges |
| 29 | `ui.hudUnified` | **Ny (F3, TF-A-04/05):** ens HUD, bundafstand efter den rigtige fanebar |
| 30 | `ui.statusBarLight` | **Ny (TF-A-03):** læsbar statuslinje |
| 31 | `onboarding.roadFirst` | **Ny (F1):** næste-mål-kort, pris på knappen, "Make room" |
| 32 | `ui.matchdayBanner` | **Ny (F2):** kompakt resultatbanner efter kampdag |
| 33 | `league.simplified` (tilføjes ved A2-merge) | F4: enklere League-tekster, "League spot playoff", info-tryk |
| 34 | `squad.youthCollapse` (tilføjes ved A2-merge) | TF-A-01: Youth League-boksen er sammenfoldet som standard |
| 35 | `ui.nameFit` (tilføjes ved A2-merge) | TF-A-06: lange navne læsbare, fuldt navn på holdsiden/VoiceOver |
| 36 | `squad.ageProfile` (tilføjes ved A2-merge) | L3: aldersprofil (pensioneringer om 1/3/5 sæsoner) på Squad |

**Ikke i TF-B (forventet):**
- ~~`settings.privacyPolicy`~~: OFF i `tf-a`, indtil den endelige politik er publiceret (beslutning 5.12.2026). ON i `production`.
- ~~`save.exportInternal`~~, ~~`squad.directActions`~~, ~~`squad.multiSelectUndo`~~, ~~`ui.consequences`~~: fjernet fra begge lister (D2). Koden er bevaret, men flagene tændes ikke. Undo-baren og flervalget fra TF-A findes derfor ikke i TF-B.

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
| 2 | Faner og HUD | Club · Squad · League · Business · History; tandhjul; HUD'en står ens på alle faner; statuslinjen (klokken, batteri) er hvid og læsbar |
| 3 | Tandhjul → Settings | Kortet **Support** med "Contact Support" og "Version 2.0.0 (build 9)" |
| 4 | Shop (tryk på kassebeløbet) | Pakkerne vises som kort med pris og "≈ N min of passive income" |
| 5 | Luk appen (baggrund) i 2 min, åbn igen | Samme `MATCHDAY n` (ingen kampe spillet offline) |
| 6 | **Ingen køb** på opgraderingsenheden | Køb testes kun på en anden enhed/sandbox-konto ([32](32-tf-b-iphone-test.md) P1-3) |
| 7 | Stabilitet | Ingen crash; ellers tid + skærm + hvad du gjorde |

Er 1–7 OK: fortsæt med hele [32](32-tf-b-iphone-test.md).

---

## Gennemført test / Antagelse

**Gennemført (Linux, intet netværk til Expo/Apple):**
- Forberedelse (`9d00428`, `claude/tfb-build-prep`): trin 4's `npx expo config --type introspect --json` med `tf-a`-profilens env viser `2.0.0`, `9`, `dk.asstudio.footballclubinc`, `CFBundleVersion 9`, `CFBundleDisplayName FC Inc.`; med `production`-profilens env `2.0.0` / `10`.
- På `claude/next-integration` @ `4425ae2` (runde 3 uden A2): `eas.json` `tf-a` har præcis de 32 flag i tabellen (læst med kommandoen i trin 4), og målrettede checks `contracts-flags`, `tfa-profile`, `production-profile` og `flag-consumers` er grønne. Den fulde suite er **ikke** kørt på `<TF-B-COMMIT>` i dette dokument.

**Antagelse:** at EAS bruger profilens `env` (inkl. `FCI_APP_VERSION`/`FCI_IOS_BUILD_NUMBER`), når den læser `app.config.js` til build og upload (som ved TF-A; ikke afprøvet mod Expo herfra). Trin 5 viser versionen på expo.dev: **STOP**, hvis den ikke er 2.0.0 (9).
