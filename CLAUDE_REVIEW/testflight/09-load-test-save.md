# 09 – "Load test save" (kun build A)

**Ejerbeslutning:** D7, godkendt til build A. Krav: kun i testmiljøet, kan ikke overskrive en eksisterende produktions-save, findes ikke i den offentlige version.
**Branch:** `claude/test-save-loader` (fra `claude/league-l1-ui` @ `f72b966`). Ingen PR, intet merge, ingen ændring af `app.json`, EAS, RevenueCat eller AdMob.
**Byggeflag:** `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT=true`. Navnet følger `13-build-a-forberedelse.md` §2.1/§6. Variant (i) fra 13 §6.2: koden ligger i RC'en, men er kun med i bundlen, når flaget er sat **og** API-værten ikke er produktion.

---

## 1. Hvad der er bygget

| Fil | Rolle | I produktionsbundlen? |
|---|---|---|
| `artifacts/club-empire/game/testSaveGate.ts` | Byggetids-gate for save-lageret. Uden flag: returnerer altid `AsyncStorage` | Ja, men kun gate-funktionen (ingen feature-strenge) |
| `artifacts/club-empire/components/testSaveEntry.ts` | Byggetids-gate for kortet på More. Uden flag: konstant `null` | Ja, som `null` |
| `artifacts/club-empire/testtools/testSave.ts` | Al logik: miljøtjek, test-slot, backup, restore, fjernelse af køb. Ren TS, testes i Node | **Nej** |
| `artifacts/club-empire/testtools/runtime.ts` | Kobler logikken til RN (Platform, StoreKit-miljø) | **Nej** |
| `artifacts/club-empire/testtools/TestSavePanel.tsx` | Kortet "Test build: load test save" på More | **Nej** |
| `artifacts/club-empire/testtools/fixtures.ts` + `fixtures/*.json` | Fem syntetiske saves (lazy `require`) | **Nej** |
| `artifacts/club-empire/scripts/test-saves/{saves.ts,generate.mjs}` | Generator (Node, faste seeds) | Nej (dev-script) |
| `artifacts/club-empire/game/testSave.check.ts` | Tests (køres af `scripts/run-checks.mjs`) | Nej |

Ændringer i eksisterende filer (bevidst små af hensyn til merge med det parallelle arbejde på `claude/league-l1-ui`):
- `context/GameContext.tsx`: save-nøglerne skrives gennem en `saveStorage`-ref i stedet for `AsyncStorage` direkte (4 × `setItem(SAVE_KEY…)`, `loadSave`, `startNewClub`). Ref'en sættes i load-effekten via `gameSaveStorage(AsyncStorage)`. I en build uden flag er den altid `AsyncStorage`, så adfærden er uændret.
- `app/(tabs)/more.tsx`: 1 import og `{TestSaveEntry && <TestSaveEntry />}` over "Danger zone".

## 2. Sådan virker det

1. **More → "Test build: load test save"** (kun build A). Kortet viser API-værten og status (egen save eller aktiv test-save).
2. **Vælg en fixture** (early 10 min / 10 t / 1.000 t / 60 hold / 100 hold) eller **indsæt JSON** i et almindeligt `TextInput`. Der er ingen ny afhængighed og ingen ny tilladelse. Bekræft "Load".
3. `stageTestSave` validerer med den rigtige loader (`parseSave` = migrering + validering). Den fjerner køb (§3.4), sætter `lastSeen = nu`, så importen ikke udløser offline-udbetaling, validerer igen og lægger saven i `club-empire/test-slot/v1/pending-save`. Det kørende spil ændres ikke endnu.
4. Spillet genindlæses (`retry`). GameContexts load-effekt venter på alle ventende skrivninger, og spillet står stille (`settling`). Derefter kalder den `resolveSaveStorage`:
   - **Backup først:** den nuværende produktions-save (`club-empire/save/v1`) kopieres til `club-empire/test-slot/v1/backup/production-save` og læses tilbage byte for byte. Fejler det, ændres intet.
   - Test-saven lægges i test-slottet, og meta sættes til `active`.
   - Spillet kører nu på `testSlotStorage`. Den mapper **alle** `club-empire/save/…`-nøgler til `club-empire/test-slot/v1/slot/…` og afviser enhver anden nøgle.
5. **"Restore previous save"**: meta sættes til `pending: restore`, og spillet genindlæses. `resolveSaveStorage` skifter tilbage til de rigtige nøgler og kontrollerer, at produktions-saven stadig er byte-identisk med backuppen. Resultatet vises på kortet ("previous save verified unchanged"). Restore **skriver ikke** produktionsnøglen; den blev aldrig rørt. Backuppen slettes aldrig.
6. Indlæses en ny test-save, mens en anden er aktiv, bevares den oprindelige backup. Produktions-saven er stadig urørt.

## 3. Sikkerhedsgarantier

### 3.1 Kun i testmiljøet (to lag)
- **Byggetid** *(rettet efter QA-fund L1, se §3.6)*: begge gates kræver `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT === 'true'` **og** `EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD === 'passed'` **og** rå `EXPO_PUBLIC_DOMAIN !== 'club-empire.replit.app'`. Guard-variablen sættes kun af `testSaveBuildPolicy.js` (kaldt fra `metro.config.js`), efter at domænet er normaliseret. babel-preset-expo inliner `EXPO_PUBLIC_*` ved build, og Metro konstant-folder grenen væk, **før** afhængigheder samles. I en build uden flaget, eller med produktions-API'et i en hvilken som helst skrivemåde, findes `testtools/` og alle dets strenge slet ikke i bundlen (verificeret, §5 og §3.6).
- **Runtime** (`testEnvironment`): afviser, hvis API-værten mangler eller er `club-empire.replit.app` eller et underdomæne af den (normaliseret som byggetids-guarden: skema, login, sti, port, afsluttende punktum, store bogstaver og `www.` fjernes). På iOS afvises også StoreKit `production`. I en release-build kræves StoreKit **`sandbox`**, så `unknown` afvises også. `unknown` accepteres kun i en `__DEV__`-build (Xcode/Metro). I et afvist miljø returnerer `resolveSaveStorage` produktionslageret uændret og skriver intet, heller ikke hvis der ligger en tidligere iscenesat aktivering på enheden.

### 3.2 Kan ikke overskrive produktions-saven
- Alt, featuren selv skriver, ligger under `club-empire/test-slot/v1/` (`writeOwn` afviser alt andet).
- Mens en test-save er aktiv, går alle spillets save-skrivninger (tick-save, baggrund, offline-afregning, shop-kredit, sponsor) gennem `testSlotStorage`, som ikke kan nå en nøgle uden for test-namespacet. `club-empire/save/v1`, `:backup`, `:pre-league` og `:league-quarantine:*` skrives ikke.
- Skiftet sker kun i load-effekten efter `await writeChain.current`, mens `settling` blokerer ticks, dispatch, shop-kredit og baggrundssave. Der er derfor ingen skrivning i kø, der kan ramme det forkerte slot.

### 3.3 Ikke i den offentlige version
Build B bygges uden flaget og mod produktions-API'et. Gaten er dermed falsk to gange, og koden er fraværende i bundlen. Det kontrolleres i §5 og §6.

### 3.4 Ingen køb eller entitlements fra en test-save
- `shopReceiptIds → []`, `testAdClaimedAt → 0`.
- Top-level-felter, der ligner køb eller identitet, fjernes (`/receipt|purchase|entitle|transaction|wallet|revenue.?cat|ad.?free|remove.?ads|subscription|session|token/i`). Kortet viser, hvilke felter der blev fjernet.
- Remove Ads ligger slet ikke i saven. Den kommer kun fra butikken (`adState`/RevenueCat) og berøres ikke. Wallet og shop-session (`club-empire/shop/…`) skrives aldrig.
- Fixtures indeholder ingen kvitteringer (tjekkes i testen).

### 3.5 Kendte begrænsninger (bevidste)
- Et **rigtigt sandbox-køb**, der krediteres, mens en test-save er aktiv, lander i test-saven, ikke i den egne save (samme vej som al anden save-skrivning). Det er kun sandbox og staging. Lav købstests (02 §8) med egen save aktiv.
- Onboarding-flaget (`club-empire/onboarded`) deles mellem slots. Det er kun UI.
- Ved `mismatch` (burde ikke kunne ske) skrives backuppen ikke automatisk tilbage. Den ligger på enheden under `club-empire/test-slot/v1/backup/production-save`.

### 3.6 Byggetids-guard (QA L1, rettet)
QA fandt, at gaten sammenlignede den rå streng, så fx `https://club-empire.replit.app` bundtede loaderen. Rettelsen:

| Lag | Fil | Hvad |
|---|---|---|
| Normalisering | `artifacts/club-empire/testSaveBuildPolicy.js` | `normalizeDomain`: fjerner skema (`https://`, `wss://`, `//`), login (`user@`), sti/query/fragment, port, afsluttende punktum, anførselstegn, store bogstaver og `www.`. Tom eller ugyldig vært = produktion (fail-closed). Produktion = `club-empire.replit.app` **og alle underdomæner**. Pladsholderen `SET-STAGING-DOMAIN.invalid` afvises altid |
| Metro | `artifacts/club-empire/metro.config.js` | Kører guarden, før transform-workers starter. Ikke tilladt → flaget omskrives til `false`, og guard-variablen slettes, så gaten foldes væk. Indgår i Metros cache-nøgle (`cacheVersion`) |
| Fail-closed i koden | `game/testSaveGate.ts`, `components/testSaveEntry.ts` | Kræver guard-variablen. En bundle, der ikke er gået gennem `metro.config.js`, indeholder aldrig featuren |
| EAS / app config | `artifacts/club-empire/app.config.js` (sender `app.json` uændret igennem) | I et EAS-build (`EAS_BUILD`/`EAS_BUILD_PROFILE`) **fejler** builden, hvis flaget har en hvilken som helst værdi og profilen ikke er `staging-a`, eller domænet er produktion/tomt/ugyldigt/pladsholder. `metro.config.js` kaster det samme |
| CI | `scripts/check-test-save-build.mjs` (i `pnpm test` som `test-save-build-guard`) | Normalisering over 28 produktions-skrivemåder + ugyldige/tomme, beslutningstabel, rigtig `expo config` gennem `app.config.js`, `eas.json`-profiler. `--export` (`pnpm test --with-bundle-export`): `expo export` med flag + produktions-skrivemåder → 0 feature-strenge; positiv kontrol med staging-vært; `EAS_BUILD_PROFILE=production` + flag → export fejler |

**Verifikation af rettelsen (på `claude/test-save-loader`, 2026-12-03):** `node scripts/check-test-save-build.mjs --export` → 193 assertions PASS. `expo export --platform ios --clear` med `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT=true` og domænet `https://club-empire.replit.app`, `HTTPS://Club-Empire.replit.app/`, `www.club-empire.replit.app`, `club-empire.replit.app.`, `club-empire.replit.app:443/api`, tomt og pladsholderen: **0 af 10** feature-strenge i hver. Positiv kontrol `fci-staging.example.app`: 10 af 10. `EAS_BUILD_PROFILE=production` + flag: export **fejler** med guard-beskeden. `check:testSave` PASS (gates bundtet over 16 afviste domæner + 3 "uden om guarden"-tilfælde: 0 strenge).

## 4. Testsaves (generator)

```bash
node artifacts/club-empire/scripts/test-saves/generate.mjs          # skriver testtools/fixtures/*.json + index.json (~1,5 min)
node artifacts/club-empire/scripts/test-saves/generate.mjs --check  # fejler, hvis de committede fixtures ikke matcher generatoren
```

| Fixture | Indhold | Størrelse |
|---|---|---|
| `early-10min` | Ny klub, 10 min aktivt spil (autopilot) | 8,6 KB |
| `mid-10h` | 10 t autopilot (sæson 8, div. 15, 105 spillere) | 46,7 KB |
| `late-1000h` | 1.000 t autopilot (12.000 kampdage, div. 2, 200 spillere) | 142,3 KB |
| `teams-60` | 60 ungdomshold + Senior (925 spillere), 24 kampdage | 193,8 KB |
| `teams-100` | 100 ungdomshold + Senior (1.525 spillere), 24 kampdage | 311,6 KB |

- Faste seeds og fast ur. Fiktiv klub ("Testbridge Rovers") og genererede spillernavne. Ingen persondata og intet wallet-id. Deterministisk: `--check` er byte-identisk ved genkørsel.
- Hver fixture går gennem `parseSave` uden ændringer (generatoren fejler ellers).
- **Committet** (703 KB minificeret JSON i alt, git-komprimeret langt mindre). Det er nødvendigt, fordi build A bygges fra GitHub-importen i staging-Repl'et uden et ekstra genereringstrin. Filerne er kun med i bundlen i build A. *Afvigelse fra 13 §6 ("committes ikke"): det, der ikke må committes, er rigtige saves og wallet-id'er. De syntetiske fixtures er rene testdata.* Andre saves kan stadig indsættes som JSON (AirDrop/Noter → kopiér → indsæt).

## 5. Verifikation, udført på denne branch

**Tests:** `pnpm test --require-db` → **37 passed, 0 failed, 1 skipped** (den skippede er den eksisterende historiske generator `capture-office-baseline`). Ny check: `check:testSave`:
1. **Flag fra → loader utilgængelig:** gates bundtes med esbuild for flag unset/`1`/`false`, flag `true` + produktionsvært og ingen vært. Ingen feature-strenge og ingen reference til `testtools` i outputtet. Positiv kontrol: flag `true` + staging-vært indeholder dem. Ingen anden app-fil importerer `testtools/`. `.replit`, `app.json` og `eas.json` må ikke indeholde flagnavnet (release-env-guard fra 13 §6.1).
2. **Produktionsmiljø → afvist** (produktionsvært i flere skrivemåder, manglende vært, StoreKit `production`, iOS `unknown` i release). `stageTestSave` kaster. `resolveSaveStorage` skriver intet og skifter ikke slot.
3. **Backup + restore byte-identisk** for hver fixture: rigtig spillet produktions-save med kvitteringer, test-save indlæst og spillet over en kampdag, en ny test-save oven i, derefter restore. Produktions-saven og `:backup` er byte-identiske. Backuppen er byte-identisk. Kvitteringerne er urørte. Det samme gælder en enhed uden save (`no-production-save`).
4. **Produktionsnøglen skrives aldrig:** alle skrivninger under en aktiv test-save starter med `club-empire/test-slot/v1/`. En mutationstest (slot-mapping slået fra) får testen til at fejle som forventet.
5. **Købsfelter fjernes** (kvitteringer, ad-reward-tid, `adFree`, `removeAds`, `entitlements`, `revenueCatAppUserId`, `walletId`, `shopSession`, `purchases`). Ugyldig JSON eller save afvises.
6. **Hver fixture** matcher hash og størrelse i `index.json`, indlæses via test-slottet (`source: primary`) og spiller en kampdag (fx `late-1000h` md 12000 → 12001).

Shop-integrationstesten nægter (bevidst) andre databaser end `heliumdb`. `fci_testsave` på port 5434 blev oprettet, men afvist af testen. Den grønne kørsel brugte en **egen, isoleret** klynge (`/var/tmp/fci-pg-testsave`, port 5437, DB `heliumdb`, skema via `pnpm --filter db push`). Ingen produktions-DB er rørt.

### 5.1 Resultat
Eksporteret med `npx expo export --platform <ios|web> --clear` fra `artifacts/club-empire` (miljø: `CI=1 EXPO_OFFLINE=1`). Søgningen dækker hele eksportmappen (`grep -rlaF`; iOS-bundlen er Hermes-bytecode `.hbc`).

| Export | `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT` | `EXPO_PUBLIC_DOMAIN` | Feature-strenge fundet | Bundle |
|---|---|---|---|---|
| **ios-B** (som build B) | unset | `club-empire.replit.app` | **0 af 10** | `entry-*.hbc` 8.351.491 B |
| **ios-A** (som build A) | `true` | `fci-staging.example.app` | 10 af 10 (positiv kontrol) | `entry-*.hbc` 9.019.994 B (+0,67 MB = fixtures + loader) |
| **web-B** | unset | `club-empire.replit.app` | **0 af 10** | – |
| **web-A** | `true` | `fci-staging.example.app` | 10 af 10 | – |
| **web, flag sat ved en fejl + produktionsvært** | `true` | `club-empire.replit.app` | **0 af 10** (gaten foldes væk) | – |

Strengene var `club-empire/test-slot`, `Load test save`, `load test save`, `Restore previous save`, `test-save-restore`, `Testbridge`, `early-10min`, `backup/production-save`, `TestSavePanel` og `resolveGameStorage`. Flagnavnet selv findes aldrig i en bundle (det inlines). Alle exports gav exit 0.

**Ikke udført:** UI'en er ikke klikket igennem på en enhed eller i en browser. Web-exporten viser kun landingssiden (`_layout.web.tsx`), og der er ingen iPhone her. Den første TestFlight-runde i build A bør derfor tjekke kortet på More: load fixture → restore → "previous save verified unchanged".

## 6. Ejer: sådan slås det til i build A

Build A bygges fra det **separate staging-Repl** (importeret fra GitHub), ikke fra produktions-Repl'et.

1. Sæt i staging-Repl'ets build-env (samme sted som de øvrige `EXPO_PUBLIC_*`, se 13 §2):
   ```
   EXPO_PUBLIC_DOMAIN=<staging-vært>                 # aldrig club-empire.replit.app
   EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT=true          # præcis "true"; alt andet = slået fra
   ```
   Sættes flaget i `.replit`, så **kun i staging-Repl'et, uden commit og push** (`git update-index --skip-worktree .replit`). Det må aldrig stå i `.replit` på GitHub, i `app.json` eller i produktions-Repl'ets Secrets. *Undtagelse (ejergodkendt 2026-12-03, kun RC-branchen):* `artifacts/club-empire/eas.json` profilen **`staging-a`** (`15-build-a-klar.md`). `check:testSave` og `test-save-build-guard` fejler, hvis flaget står i en committed `.replit`/`app.json` eller i en anden `eas.json`-profil, og et EAS-build med flaget og en anden profil fejler (§3.6).
2. Kontrollér før upload, at bundlen indeholder featuren (`strings main.jsbundle | grep -c 'club-empire/test-slot'` ≥ 1), eller at More på enheden viser kortet "Test build: load test save" med staging-værten.
3. På enheden (TestFlight = StoreKit `sandbox`): More → kortet → vælg fixture → Load. Tilbage: "Restore previous save" → "previous save verified unchanged".

## 7. Ejer: sådan verificeres fraværet i build B

1. Build B bygges fra produktions-Repl'et **uden** `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT` og med produktions-API'et.
2. `git grep -n ENABLE_TEST_SAVE_IMPORT <BUILD_B_SHA> -- .replit` skal være tom (13 §6.2).
3. **Bundle:** før upload, `npx expo export --platform ios` med build B's env, eller fra `.ipa`'en (`Payload/*.app/main.jsbundle`, Hermes-bytecode):
   ```bash
   for s in 'club-empire/test-slot' 'Load test save' 'Restore previous save' 'Testbridge' 'TestSavePanel'; do
     printf '%s: ' "$s"; grep -rcaF "$s" <export-dir eller main.jsbundle> | awk -F: '{s+=$NF} END {print s+0}'
   done      # alle skal være 0
   ```
4. **Enhed:** More har intet kort "Test build: load test save".
5. Selv hvis flaget ved en fejl er sat i build B, men API'et er produktion (uanset skrivemåde), foldes gaten væk ved byggetid. Bygges B med EAS, fejler builden helt, hvis flaget er sat (§3.6). Runtime afviser desuden StoreKit `production`.
