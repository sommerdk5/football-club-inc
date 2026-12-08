# 41 – Produktion hjemme: 2.0.0 (10) fra backup til App Store Connect

> **KØR IKKE FØR EJERENS GODKENDELSE** ("godkendt produktion build 10"). Produktions-commit: **`1bbaaff`** på `claude/next-integration`: **den samme kode som TF-B 2.0.0 (9)**, som du testede og endeligt godkendte 8. dec 2026 ([33](../testflight/33-tf-b-pakke.md), `impl/runde3/status.md`). Master-dokument: [40](40-produktionspakke.md), trin E.
>
> **Hvorfor build 10:** TF-B (9) brugte profilen `tf-a`, altså staging og testreklamer. App Store-buildet skal bruge profilen **`production`**. Det er samme kode og samme 36 flag plus `settings.privacyPolicy`, med live-reklamer og produktionsserveren `club-empire.replit.app`. "Load test save" findes ikke. Apple sandbox står stadig `true`, så App Review kan købe. Kun build-nummeret og profilen er nye: **10**.
>
> **Før du starter** skal trin A (privatlivspolitik udgivet) og D (AdMob) i [40](40-produktionspakke.md) være gjort. Selve buildet afhænger ikke af serveren, men røgtesten [42](42-build10-smoke.md) kræver også trin B og C1.

**Til:** ejeren. **Hvor:** hjemme-PC (Windows), **Kommandoprompt**, mappe `C:\fci-build` (fra [18](../testflight/18-windows-build-guide.md)).
**Hvad:** EAS bygger **2.0.0 (10)** med profilen `production` og dine egne signeringsfiler (som [20](../testflight/20-build-a-hjemme.md)). Upload som [21](../testflight/21-testflight-upload.md), og derefter kun intern TestFlight. **Intet "Submit for Review" her** (det er trin H i 40).

**Bekræft først (build-nummer-tjek):** ☐ App Store Connect → Apps → Football Club Inc → **TestFlight**: det højeste uploadede build for 2.0.0 er **9** (TF-B). **10 > 9**, så 10 er gyldigt. Står der allerede et **10** (eller højere): **STOP**, skriv til os (hæv ikke selv nummeret, og ret ikke `eas.json`). Appens egen kontrol (`app.config.js`) tjekker kun, at 10 er højere end `app.json`'s 7. Den kender ikke App Store Connect, så det er dit tjek her, der tæller.

---

## 0. Backup af iPhonen (før alt andet)

iCloud: Indstillinger → [dit navn] → iCloud → iCloud-backup → **Sikkerhedskopiér nu**. Notér dato og tid.
**Bemærk:** spillets save er **ikke** med i iCloud-backuppen (verificeret i koden, `privacy-consent-check.md` §7 pkt. 4). Backuppen beskytter telefonen, ikke klubben. Klubben bevares ved at installere **oven på** den nuværende app og ikke slette den.
Tag screenshots af Club, League, Squad, Business, History og Shop i den nuværende app (TF-B, 2.0.0 (9)). De er facit til [42](42-build10-smoke.md). Notér også `MATCHDAY n`, antal spillere i Senior og kassebeløbet.

☐ Backup taget ☐ Screenshots taget

**STOP – kræver ejerens særskilte godkendelse** ("godkendt produktion build 10") før trin 1.

## 1. Hent den godkendte kode

```
cd C:\fci-build
git fetch origin
git checkout --detach 1bbaaff
git log -1 --oneline
git status
```
**Forvent:** `git log` viser `1bbaaff`. `git status` viser "HEAD detached at …" og "nothing to commit, working tree clean". **STOP** ved andet.

## 2. Installér afhængigheder

```
cd C:\fci-build
pnpm install --frozen-lockfile
```
**Forvent:** "Done". **STOP** ved fejl om lockfile.

## 3. Signering (som [20](../testflight/20-build-a-hjemme.md) C–D)

```
cd C:\fci-build\artifacts\club-empire
copy credentials.example.json credentials.json
notepad credentials.json
git check-ignore -v credentials.json
git status --porcelain
node ..\..\scripts\check-local-signing.mjs
```
**Forvent:** `check-ignore` nævner `credentials.json`. `git status --porcelain` skriver intet. Sidste linje er **`RESULTAT: alt OK`**. **STOP** ved enhver `FEJL`.

## 4. Tjek konfigurationen (kun kigge)

Sæt de samme værdier som profilen `production` (kun i dette vindue), og vis den samlede app-konfiguration:
```
cd C:\fci-build\artifacts\club-empire
set EAS_BUILD_PROFILE=production
set EXPO_PUBLIC_DOMAIN=club-empire.replit.app
set EXPO_PUBLIC_ADMOB_LIVE_ADS=true
set FCI_APP_VERSION=2.0.0
set FCI_IOS_BUILD_NUMBER=10
npx expo config --type introspect --json | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const c=JSON.parse(s),p=c.ios.infoPlist||{};console.log('version='+c.version,'buildNumber='+c.ios.buildNumber,'bundleIdentifier='+c.ios.bundleIdentifier,'CFBundleShortVersionString='+p.CFBundleShortVersionString,'CFBundleVersion='+p.CFBundleVersion)})"
findstr /C:"production" /C:"FCI_IOS_BUILD_NUMBER" /C:"credentialsSource" /C:"EXPO_PUBLIC_DOMAIN" /C:"ADMOB_LIVE_ADS" /C:"ENABLE_APPLE_SANDBOX" /C:"TEST_SAVE" eas.json
```
**Sæt aldrig** `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT` i dette vindue. Med profilen `production` stopper appens kontrol med `[test-save guard]`, og det er meningen.

Den første kommando skriver **én linje**:
`version=2.0.0 buildNumber=10 bundleIdentifier=dk.asstudio.footballclubinc CFBundleShortVersionString=2.0.0 CFBundleVersion=10`
Står der advarsler fra Expo før linjen (evt. med farvekoder eller mærkelige tegn som `[33m`), er det harmløst. Kun linjen med `version=` tæller.

**Forvent:**

| Felt | Værdi |
|---|---|
| `version` / `CFBundleShortVersionString` | `2.0.0` |
| `buildNumber` / `CFBundleVersion` | `10` |
| `bundleIdentifier` | `dk.asstudio.footballclubinc` |
| `credentialsSource` (alle tre profiler) | `local` |
| `EXPO_PUBLIC_DOMAIN` under `production` | **`club-empire.replit.app`** (de to andre profiler: `fci-staging.replit.app`) |
| `EXPO_PUBLIC_ADMOB_LIVE_ADS` | `true`, kun én linje (under `production`) |
| `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX` | `true` i alle tre profiler, **aldrig `false`** (ellers kan App Review ikke købe) |
| `TEST_SAVE` | kun to linjer (under `staging-a` og `tf-a`), **ingen** under `production` |
| `FCI_IOS_BUILD_NUMBER` i `eas.json` | `9` under `tf-a`, **`10` under `production`** |

**STOP** ved anden version, andet build-nummer, bundle-id eller domæne. Luk derefter vinduet (variablerne må ikke følge med til trin 5).

**Flag i build 10** (eas.json `production`, præcis denne rækkefølge = registerrækkefølgen i `game/contracts/flagRegistry.ts`). Linjen `EXPO_PUBLIC_FCI_FLAGS` under `"production"` skal indeholde nr. 1–37 og intet andet. Vis listen nummereret (samme vindue, `artifacts\club-empire`):
```
node -e "const f=require('./eas.json').build['production'].env.EXPO_PUBLIC_FCI_FLAGS.split(',');f.forEach((x,i)=>console.log(i+1,x))"
```
**Forvent:** 37 linjer som i tabellen. **STOP** ved et flag, der ikke står her, eller et, der mangler.

| # | Flag | Hvad det tænder |
|---|---|---|
| 1 | `save.partASections` | Nyt save-format (sch/clk) + migration fra Build A |
| 2 | `calendar.clubCalendar` | "Season N" = seniorsæsonen; "Pre-season" |
| 3 | `fix.matchCounters` | Korrekte kamptællere |
| 4 | `fix.lastMatchCredit` | Sidste seniorkamp krediteres (B1/B1b) |
| 5 | `nav.shopFromBalance` | Tryk på kassebeløbet åbner Shop |
| 6 | `brand.shortName` | "FC Inc." under ikonet |
| 7 | `settings.privacyPolicy` | **Eneste forskel fra TF-B:** "Privacy policy" i Settings åbner `https://as-studio.dk/footballclubinc/privacy.html` |
| 8 | `nav.tabsV2` | Faner Club · Squad · League · Business · History; tandhjul |
| 9 | `ui.hudV2` | Fuld HUD på Club, kompakt på de andre |
| 10 | `ui.typographyV2` | Big Shoulders/Inter, min. 12 pt |
| 11 | `ui.designTokensV2` | Designtokens v1.1 |
| 12 | `ui.winChanceTiers` | Sejrschance som ord + 5 prikker |
| 13 | `shop.minutesOfIncome` | "≈ N min of income" på pakkerne |
| 14 | `a11y.reduceMotion` | Reduce Motion: kun korte fades |
| 15 | `a11y.dynamicType` | Dynamic Type (loft 1,3×) |
| 16 | `club.stadiumCard` | Club-skærm med stadionkort og dock |
| 17 | `club.stadiumStages` | Seks visuelle stadiontrin |
| 18 | `history.hub` | History-fanen |
| 19 | `ui.seasonBanner` | Sæsonresultat før "retired", CHAMPIONS-variant |
| 20 | `shop.passiveIncomeText` | "≈ N min of passive income" |
| 21 | `shop.playerMessages` | Shop-beskeder uden udviklerord (A-NAV-15) |
| 22 | `calendar.youthSeasonLabel` | D5: ungdomssæsonen ved siden af seniorsæsonen |
| 23 | `club.stadiumGoal` | L1: stadionmål-kort med tilbagebetaling |
| 24 | `grounds.layoutV2` | TF-A-02: vej og parkering inden for grunden |
| 25 | `shop.cardsV2` | F5: butik som produktkort, "Best value" kun ved reel føring |
| 26 | `settings.support` | F7: Contact Support + version/build i Settings |
| 27 | `history.trophyRoomV2` | F6: visuelt Trophy Room |
| 28 | `history.div1Records` | L2: Division 1-rekorder |
| 29 | `badges.extended` | L4: flere badge-trin + Senior-badges |
| 30 | `ui.hudUnified` | F3, TF-A-04/05: ens HUD, bundafstand efter den rigtige fanebar |
| 31 | `ui.statusBarLight` | TF-A-03: læsbar statuslinje |
| 32 | `onboarding.roadFirst` | F1: næste-mål-kort, pris på knappen, "Make room" |
| 33 | `ui.matchdayBanner` | F2: kompakt resultatbanner efter kampdag |
| 34 | `league.simplified` | F4: enklere League-tekster, "League spot playoff", info-tryk |
| 35 | `squad.youthCollapse` | TF-A-01: Youth League-boksen er sammenfoldet som standard |
| 36 | `ui.nameFit` | TF-A-06: lange navne læsbare, fuldt navn på holdsiden/VoiceOver |
| 37 | `squad.ageProfile` | L3: aldersprofil (pensioneringer om 1/3/5 sæsoner) på Squad |

**Ikke i build 10 (forventet):**
- ~~`save.exportInternal`~~, ~~`squad.directActions`~~, ~~`squad.multiSelectUndo`~~, ~~`ui.consequences`~~: fjernet fra begge lister (D2), som i TF-B.
- "Load test save": blokeret i `production` (`[test-save guard]`).

**Forskelle fra TF-B (9), alle verificeret i `eas.json` @ `1bbaaff`:**

| Felt | `tf-a` (build 9) | `production` (build 10) |
|---|---|---|
| `EXPO_PUBLIC_DOMAIN` | `fci-staging.replit.app` | `club-empire.replit.app` |
| `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT` | `true` | mangler |
| `EXPO_PUBLIC_ADMOB_LIVE_ADS` | mangler | `true` (live-annoncer kun på App Store-installationer, se [42](42-build10-smoke.md)) |
| `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX` | `true` | `true` |
| `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY` | `appl_…` | samme `appl_…`-nøgle (værdien gengives ikke her) |
| Flag | 36 | de samme 36 + `settings.privacyPolicy` = 37 |
| `FCI_APP_VERSION` / `FCI_IOS_BUILD_NUMBER` | `2.0.0` / `9` | `2.0.0` / `10` |
| `credentialsSource` | `local` | `local` |

## 5. Byg (nyt vindue)

```
cd C:\fci-build\artifacts\club-empire
npx eas-cli@latest whoami
set EXPO_APPLE_TEAM_ID=RHZ89SUV46
npx eas-cli@latest build --platform ios --profile production --non-interactive --freeze-credentials
```
**Forvent:** `✔ Using local iOS credentials (credentials.json)`, derefter upload og et link til expo.dev. Når builden er **Finished**, viser siden **2.0.0 (10)**. Skriv build-ID'et ned: ☐ ejeren: build-ID ____________
**STOP-regler:** som [20](../testflight/20-build-a-hjemme.md) G: aldrig `eas credentials`, aldrig uden `--freeze-credentials`/`--non-interactive`, intet Apple-login, generér eller revoke. `Using remote iOS credentials` = STOP. Fejler builden: prøv ikke igen, hæv ikke build-nummeret, og send linket.

Ryd op med det samme:
```
del credentials.json
git status
```

**STOP – kræver ejerens særskilte godkendelse** ("godkendt upload build 10") før trin 6.

## 6. Upload (nyt vindue, som [21](../testflight/21-testflight-upload.md))

```
cd C:\fci-build\artifacts\club-empire
npx eas-cli@latest submit --platform ios --profile production --id <BUILD-ID> --non-interactive --no-auto-testflight-setup
```
**Forvent:** ASC App ID `6840331126` og "successfully uploaded". I App Store Connect: build **2.0.0 (10)** under TestFlight. Der burde ikke komme et eksportkontrol-spørgsmål, fordi buildet har `usesNonExemptEncryption: false` (verificeret i `app.json`). Kommer det alligevel, svar som i 21 §4. Tilføj kun til den **interne** gruppe. **Intet "Submit for Review"**: det er trin H i [40](40-produktionspakke.md).

## 7. iPhone – røgtest

Følg [42](42-build10-smoke.md) (ca. 10 min, kun P1, ingen køb). Den kræver, at trin A, B og C1 i [40](40-produktionspakke.md) er gjort.

**STOP – kræver ejerens særskilte godkendelse** før build 10 vælges i App Store Connect (trin G/H i 40).

---

## Gennemført test / Antagelse

**Gennemført (Linux, intet netværk til Expo eller Apple, 8.12.2026):**
- `eas.json` @ `1bbaaff`: `production` har 37 flag. Det er præcis `tf-a`'s 36 i samme rækkefølge med `settings.privacyPolicy` indsat som nr. 7 (kontrolleret med node). `EXPO_PUBLIC_DOMAIN=club-empire.replit.app`, `EXPO_PUBLIC_ADMOB_LIVE_ADS=true`, `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX=true`, `credentialsSource: local`, `FCI_APP_VERSION=2.0.0`, `FCI_IOS_BUILD_NUMBER=10`, ingen `ENABLE_TEST_SAVE_IMPORT`, `submit.production.ios.ascAppId=6840331126`.
- `eas.json` er uændret fra `1bbaaff` til spidsen af `claude/next-integration`. Efter `1bbaaff` er der kun ændret dokumentation.
- `app.config.js` @ `1bbaaff` evalueret direkte med `production`-profilens env (`EAS_BUILD_PROFILE=production`) giver `version=2.0.0`, `buildNumber=10`, `bundleIdentifier=dk.asstudio.footballclubinc`, `CFBundleDisplayName=FC Inc.` og `usesNonExemptEncryption=false`. Support-guarden accepterer `kontakt@as-studio.dk` (verificeret = true). Med `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT=true` stopper den med `[test-save guard]`.
- `npx expo config --type introspect` med production-env gav `2.0.0` / `10` ved forberedelsen af TF-B (`9d00428`, se [31](../testflight/31-tf-b-hjemme.md)). Den er **ikke** kørt igen i denne session.

**Antagelse:**
- At EAS bruger profilens `env`, når den læser `app.config.js` til build og upload (som ved TF-A og TF-B). Trin 5 viser versionen på expo.dev: **STOP**, hvis den ikke er 2.0.0 (10).
- At 10 ikke allerede er brugt i App Store Connect. Det kan kun du se ("Bekræft først").
