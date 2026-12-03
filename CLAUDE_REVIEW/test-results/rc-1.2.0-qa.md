# QA – release candidate 1.2.0 (`claude/release-candidate-1.2.0`)

Dato: 3. december 2026. Rolle: RC-integrator og QA-lead. Miljø: Linux, Node v22.23.5, pnpm 10.26.1, **egen isoleret Postgres 16-klynge** `/var/tmp/fci-pg-rc` på port **5438** (portene 5433/5434/5436/5437 er ikke rørt). Kun syntetiske data. Ingen produktions-DB, ingen EAS/TestFlight/upload, ingen ændring af RevenueCat/AdMob/Apple-config, annoncefrekvens eller offline-kampe. Ingen produktkode er ændret i QA'en; kun QA-scripts under `scripts/qa/` og dokumenter.

Alt herunder er **kørt**, medmindre det står som **ikke kørt** eller **kodelæsning**.

## 1. RC-sammensætning

Branch `claude/release-candidate-1.2.0` fra `main` `cff952c`, worktree `/home/user/fci-rc120`, `git merge --no-ff` pr. trin. Hver SHA er tjekket med `git ls-remote` før merge (alle = branch-head på `origin`).

| Trin | Merge | Kilde-SHA | RC-commit | Konflikter | Løsning / sammenligning | `pnpm typecheck` |
|---|---|---|---|---|---|---|
| 1 | PR #6 `claude/remove-unused-permissions` | `3f66d75` | `44bf42f` | ingen | Træ **identisk** med IC `e16d532` | PASS |
| 2 | PR #9 `claude/economy-debt-safety-net` | `8735041` | `a0138d9` | ingen | (IC tog `d1b86d7` først og `8735041` senere i `1179186`) | PASS |
| 3 | PR #8 `claude/perf-gamecontext` | `fa810a5` | `6496b50` | `artifacts/club-empire/app/(tabs)/index.tsx` (imports + rekrut-knap) | Filen taget **byte-identisk** fra IC-løsningen `1009720` (= løsningen i `cf950d5`/`1179186`): `useGameSelector(recruitPrice)`, `CostBtn` med `disabled={full}` og "Free rescue". Efter trin 4 er RC-træet = IC `813a9a8` bortset fra #7-filer | PASS |
| 4 | PR #10 `claude/economy-rebalance` | `900cd34` | `f887c41` | ingen | `git diff 813a9a8` viser kun #7's filer + IC-rapport | PASS |
| 5 | PR #7 `claude/payments-production-integrity` | `3b36889` | `ac520d3` | ingen (tekstuelt) | – | (se 5a) |
| 5a | GameActions-kind-fix, `cherry-pick -x 810e0b5` | `810e0b5` | `afd9672` | ingen | **Til stede**: `GameActions.applyVerifiedShopCredit(..., kind?: ShopLedgerKind)`. Kode-træet (uden `CLAUDE_REVIEW`) er **identisk** med IC `e526567` + deltaet `238e840..3b36889` (diff-of-diffs byte-identisk) | PASS |
| 6 | Samlet L1 `claude/league-l1-ui` | `e15ee92` | `69841e8` | ingen | Træet = QA-kandidaten `f0b2dda` + `238e840..3b36889` + `f72b966..e15ee92` (byggede et træ med `git apply` og sammenlignede: kun forskel er IC-rapporten `integration-candidate.md`, som ikke er med). De to delta'er rører disjunkte filer | PASS |
| 7 | `claude/test-save-loader` | `5d3431d` | **`3286fa6`** (kode-tip) | ingen | Basen er `f72b966`; 18 filer (testtools, gates, `more.tsx` +3, `GameContext.tsx` +18/−7) | PASS |

`app.json` er uændret (`1.1.0` / build `"6"`); ejeren sætter 1.2.0/build-nummer. `adPolicy.ts`, `adState.ts`, `InterstitialPacer.tsx` har **0 diff mod main `cff952c`** og mod IC.

## 2. Resultattabel

| # | Test | Kommando / metode | Resultat |
|---|---|---|---|
| 1 | Typecheck efter hvert merge-trin (7 trin) | `pnpm typecheck` | **PASS** ×7 |
| 2 | Fuld testsuite på kode-tip `3286fa6` | `DATABASE_URL=postgres://postgres@localhost:5438/heliumdb pnpm test --require-db` (schema via `pnpm --filter @workspace/db run push`, som CI) | **PASS: 40 passed, 0 failed, 1 skipped** (typecheck + 38 checks + shop-integration **28/28**; skip = `capture-office-baseline`, by design). Log: `/var/tmp/fci-rc/logs/full-test.log` |
| 3 | Migrationscheck (CI-varianten) | `DATABASE_URL=…:5438/postgres node scripts/check-migrations.mjs` | **PASS**: "Migrations match the drizzle schema (2 up, 2 down; up is idempotent)" |
| 4 | Migration 0001+0002 fra **main's schema med data**: up → down → up → up → down → down → up | `scripts/qa/migrations-rc.mjs` (§3) | **PASS 13/13** |
| 5 | `expo export --platform ios` (prod-config) | `CI=1 EXPO_OFFLINE=1 npx expo export --platform ios --clear` | **PASS** (exit 0, 2388 moduler, 19 MB) |
| 6 | `expo export --platform web` (prod-config) | samme, `--platform web` | **PASS** (exit 0, 1827 moduler) |
| 7 | Tilladelser | `npx expo config --type introspect` | **PASS**: 0 × `*UsageDescription`; `expo-location`/`expo-image-picker` ikke i `package.json` |
| 8 | Økonomi: diff mod pre-L1-RC = præcis $60-milepæle | `scripts/qa/econ-final.ts` × 7 kørsler (§4) | **PASS 7/7** |
| 9 | Annoncer: `check:adPolicy` + 0 diff i annoncekode mod main | suite + `git diff cff952c` | **PASS**: idle 59→59 / 29→29 / 19→19, busy 59/29/19 identiske; adPolicy/adState/InterstitialPacer 0 diff mod main |
| 10 | Saves, migration, korruption (43 fixtures + 5 syntetiske + 578 korruptionscases) | `scripts/qa/migrate-final.ts` | **PASS** (0 problemer, 0 kast) |
| 11 | Saves skrevet af **1.1.0** (`08434d0`) og **build 6** (`420e210`), 10 saves | `scripts/qa/v110-saves.ts` (ny) | **PASS**: alle indlæses, kun `ls` tilføjet, resten byte-identisk med pre-L1, $0 udbetalt, tilbage i gammel build bevarer `ls` |
| 12 | Ældre builds åbner RC-saves | `simulations-core/run.mjs old-builds.ts` + `scripts/qa/old-builds-paid.ts` | **PASS** (1.0.0 afviser uden at skrive; 1.0.1/1.1.0/main bevarer `ls`/`lsq`/`ls.*` byte-identisk; 0 gen-udbetaling) |
| 13 | Navne: 2000 seeds × 1200 id'er; REPLACED_WORDS-rester | `scripts/qa/names-final.ts` (udvidet) + `check:league-names` | **PASS**: 0 dubletter; 9 600 000 fulde navne scannet, **0** af de 24 erstattede ord |
| 14 | Playoff-prognose | `check:league-playoff-forecast` | **PASS**: sluttabel 100 %; sidste runde 88,2 % begge (n=542) |
| 15 | Ydelsesbudget inkl. selvtest | `check:league-budget` | **PASS**; selvtest "60-team matchday ×2 … FAILS as it must"; 60 hold 1,36 ms / mål 2 ms |
| 16 | Payments (#7) | shop-integration 28 tests + `check:shopSession`/`shopSync`/`shopCredit` | **PASS** (§5) |
| 17 | 1.1.0-klient mod RC-serveren (426-adfærd) | `scripts/qa/legacy-110-run.mjs` (ny), klientkode fra `cff952c` og `420e210` | **PASS 12/12** for begge (§6) – **eksekveret** |
| 18 | Load test save – bundle-indhold (6 exports) | `expo export` + `grep -rcaF` på 10 feature-strenge | **PASS** for krav; 1 lavt fund (§7) |
| 19 | Load test save – namespace og restore | `check:testSave` (i suiten) | **PASS** (byte-identisk backup og restore, ingen skrivning uden for testnamespace) |
| 20 | Screenshots (36) | `screenshot-harness/run.mjs /var/tmp/fci-rc/shots` | **PASS**: 36/36, **0 page/console-fejl**, 0 ekstra renders pr. tick; 33/36 pixel-identiske med de committede, 3 afviger 0,01–3,71 % (toast-timing, se L3) |
| 21 | iPhone, TestFlight, rigtig AdMob/RevenueCat/StoreKit, rigtig refusion, Android | – | **IKKE KØRT** (§9) |

## 3. Migrationer 0001 + 0002

`scripts/qa/migrations-rc.mjs` på klyngen 5438. Opsætning: databasen `mig_manual` og `mig_mainclean` fik **main's** schema (`git show cff952c:lib/db/src/schema/*` + `drizzle-kit push`), `mig_target` fik RC's schema. I `mig_manual` blev indsat syntetiske rækker (4 wallets: kun produktion, kun sandbox, blandet, ingen events; 4 webhook-events inkl. 2 Remove Ads-køb; 1 ad-claim).

| Trin | Resultat |
|---|---|
| start = main-schema | PASS |
| up #1 (0001, 0002): schema = drizzle push af RC | PASS |
| backfill: `qa-prod`/`qa-mixed` → PRODUCTION, `qa-sandbox` → SANDBOX, `qa-none` → NULL | PASS |
| backfill: Remove Ads-ejere `PRODUCTION:qa-t4`, `SANDBOX:qa-t2` (én pr. purchaser_key) | PASS |
| eksisterende rækker uændrede efter up | PASS |
| down (0002, 0001): schema = main | PASS, rækker uændrede |
| up #2 efter down: schema = RC, backfill identisk | PASS |
| up #3 gentaget (idempotens): schema, backfill og rækker uændrede | PASS |
| down to gange (idempotens): schema = main | PASS |
| sidste up: schema = RC | PASS |

Bemærk: down sletter ejerskabs-/aktiveringstabellerne (dokumenteret i down-filerne og runbook'en).

## 4. L1-regression

**Økonomi og annoncer** (`econ-final.ts`; IC = `/home/user/fci-integration` @ `e526567`, hvis spilmotor er **identisk** med RC'ens pre-L1-punkt `afd9672`, da #7-deltaet kun rører `shopSession*`):

| Kørsel | Steps | Cash OFF = IC | ON-R − OFF | Udbetalt | Annonce-berettigede OFF / ON-R / IC | Fejl |
|---|---|---|---|---|---|---|
| balanced seed 1, 1000 t | 12 096 | 702 563,03 | +60 | 60 | 11 950 ×3 | 0 |
| youth seed 1, 1000 t | 12 096 | 702 071,16 | +60 | 60 | 11 943 ×3 | 0 |
| balanced seed 3, 100 t | 1 296 | 701 229,35 | +60 | 60 | 1 150 ×3 | 0 |
| senior seed 3, 100 t | 1 296 | 910 181,43 | +60 | 60 | 1 108 ×3 | 0 |
| ny klub 60 hold, idle 300 t | 3 696 | 24 048 902,04 | +60 | 60 | 192 ×3 | 0 |
| migreret 60 hold, idle 300 t | 3 696 | 24 048 902,04 | **+0** (badges) | 0 | 192 ×3 | 0 |
| ny klub 60 hold, balanced 100 t | 1 296 | 917 755,23 | +60 | 60 | 1 200 ×3 | 0 |

Kontrolleret i hvert step: `cash(ON-R) − cash(OFF) = Σ udbetalte ls.*-belønninger`, `cash(IC) = cash(OFF)`, ≤ $60; maks. afvigelse 2,3·10⁻¹⁰ $. 0 afspilningsfejl.

**"vs main":** main `cff952c` har ikke #9/#10 (gældsnet, rebalance 1,3/1,35), som ejeren har godkendt. En cash-sammenligning direkte mod main ville derfor vise rebalancen, ikke L1. Ovenstående sammenligner mod RC'ens eget pre-L1-punkt, som er det relevante for "kun $60". Annoncekoden er **0 diff mod main** (`adPolicy.ts`, `adState.ts`, `InterstitialPacer.tsx`), og `check:adPolicy` udskriver idle 59→59 / 29→29 / 19→19 og busy 59→59 / 29→29 / 19→19 (max +1 s idle, op til 40 s busy, som ejeren har accepteret foreløbigt, D9).

**Saves** (`migrate-final.ts`): 43/43 fixtures identiske med pre-L1 uden for `ls`, idempotente, invarianter 0, cash = IC efter 600 s. Syntetiske: early 7,2 KB, 10 t 43,9 KB, 1000 t 144,1 KB (`ls` 98,0), 60 hold 260,0 KB, 100 hold 395,7 KB; reload no-op, IC-roundtrip bevarer `ls`/`lsq`/`ls.*`/`shopReceiptIds`, 0 gen-udbetaling. Korruption 283 + 295 cases: 0 kast, 0 klubdata ændret, 24/24 karantæner gendannet præcist. `lsqJunkKept` er faldet fra 4 til 1 pr. base (L6-rettelsen i `82ce9e6`).

**1.1.0-saves** (`v110-saves.ts`, ny): saves fra 1.1.0 (`08434d0`) og build 6 (`420e210`), fresh / 10 min / 10 t / 110 t / +8 t offline. Alle 10: ingen afvisning, kun `ls` tilføjet, resten byte-identisk med pre-L1-motoren, idempotent, invarianter 0, milepæle som badges med **$0**, og RC-savet åbnes igen i den gamle build med `ls` bevaret.

## 5. Payments (PR #7, `3b36889`)

Alle tal fra shop-integration (`run-shop-tests.mjs`, 28/28 PASS) mod `heliumdb` på 5438 plus en midlertidig `heliumdb_staging_<hex>` (oprettet og slettet af testen).

| Krav | Test(s) | Resultat |
|---|---|---|
| Shop-session staging/prod-adskillelse begge veje + opgraderingsstier | `shopSessionDomains`: "upgrade 1.1.0 → staging build A → production build B keeps the original production wallet", "fresh installs and round trips: production ↔ staging keep one wallet per domain", "stores written by 238e840 (legacy adopted into staging) are repaired", "a 401 retires only the current domain session", "corrupt store and reinstall" + `check:shopSession` | PASS |
| F-01: sandbox-køb kun i isoleret testøkonomi | "F-01 App Review: sandbox purchases are delivered in an isolated test economy, never into production wallets", "payments integrity: wallet environment isolation …", "R12 step 1 …" | PASS |
| Remove Ads-ejerskab efter reinstall/restore + daglig sponsorbonus | "Remove Ads survives reinstall, downgrade→update, multiple devices and repeated restores (TRANSFER only)" (inkl. 429 ved 2. bonus samme dag, én bonus pr. køber pr. dag uanset wallet), "TRANSFER replay …", "refunds … follow the purchaser across transfers", "takeover protection …" | PASS |
| Fem aktiveringskontakter kræves alle | "activation guard: every switch is required, and 1.1.0 / old versions are refused before payment" (flag_off → webhook_secret_missing → not_activated → webhook_unverified → enabled; revoke lukker straks), "owner activation script: refuses the wrong database, missing confirmation and unverified webhooks", "missing webhook configuration can never lead to a paid purchase without delivery" | PASS |
| Betalte produktionskøb leveres altid | samme + webhook-handleren (`productionPurchaseGate(null)` logger kun) | PASS (+ kodelæsning) |

## 6. Hvad oplever en 1.1.0-klient ved 426? (eksekveret + kodelæsning)

**Metode:** `scripts/qa/legacy-110-run.mjs` tager `shopApi.ts` og `revenueCatProducts.ts` **ordret fra git** (`cff952c`; samme blobs i build-6-kandidaten `420e210`, også `CashShop.tsx` er identisk) og kører dem mod RC's rigtige shop-router på den isolerede DB. Kun transporten er shimmet (AsyncStorage i hukommelsen; `fetch` omskriver `https://<domain>/api/shop` til den lokale server). Klienten sender **ingen** `x-club-empire-app-version`-header (verificeret). UI-teksterne er afledt ved kodelæsning af `CashShop.tsx` på `cff952c`. Kørt for `cff952c` og `420e210`: **12/12 PASS** begge.

| Situation | Hvad brugeren oplever | Bevis |
|---|---|---|
| **App Store-1.1.0 (StoreKit production), før aktivering** | Uændret fra i dag: shop i tilstanden `apple_read_only`: "Live purchases are paused. Existing App Store purchases can still be restored." Cash-pakker og Remove Ads viser "Paused". Restore virker | eksekveret (`/status` → `not_activated` → `selectApplePurchaseMode` = `apple_read_only`) + kodelæsning |
| **App Store-1.1.0, efter fuld aktivering (5 kontakter)** | **Ser aldrig 426.** `/status` svarer 200 med `appleProductionPurchasesEnabled:false`, `productionPurchasesBlockedReason:"update_required"`; 1.1.0 læser kun boolean'en → `apple_read_only` → samme "Live purchases are paused …"-tekst. Ingen opfordring til at opdatere, ingen hængning, intet køb kan startes, intet tabes | eksekveret + kodelæsning |
| **TestFlight-1.1.0 (sandbox), efter aktivering, ny cash-pakke** | Tryk "Review" → `POST /quotes` → 426 → fejltekst i shoppen: **"Please update the app to make purchases. No payment was taken."** (svar på 3 ms, ingen hængning). Apple-arket åbnes ikke | eksekveret |
| **TestFlight-1.1.0, quote låst før aktivering, "Confirm" efter** | `POST /quotes/verify` → 426 **før** `Purchases.purchasePackage` → samme tekst; quoten er ikke markeret forsøgt (`attempted_at` NULL), så ingen betaling og ingen "pending verification"-lås | eksekveret (DB-tjek) |
| **Køb der allerede var i Apple-arket ved aktivering** | Webhook leverer; `/shop/credits` + ack er ikke versionsgatet → krediteres 1.1.0-klienten. **Intet tabt køb** | eksekveret |
| Sponsorbesked (`/ads/nonce`), cancel af quote | Virker uændret | eksekveret |
| Ejeren tilbagekalder aktiveringen | 426 forsvinder straks, sandbox-quotes virker igen | eksekveret |
| Remove Ads-køb i TestFlight-1.1.0 | Går ikke via `/quotes`, så ingen 426 (sandbox, ingen rigtige penge) | kodelæsning |

Konklusion: 426 rammer kun 1.1.0-builds i **sandbox-tilstand** (TestFlight/App Review) efter produktionsaktivering, og her vises en klar engelsk tekst uden betaling. App Store-brugere på 1.1.0 rammes aldrig af 426; de ser "paused" (fund M1).

## 7. Load test save

| Export | `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT` | `EXPO_PUBLIC_DOMAIN` | Feature-strenge (10 stk.) | Exit |
|---|---|---|---|---|
| iOS | unset | `club-empire.replit.app` | **0** | 0 |
| web | unset | `club-empire.replit.app` | **0** | 0 |
| iOS | `true` | `club-empire.replit.app` | **0** | 0 |
| iOS | unset | `fci-staging.example.invalid` | **0** | 0 |
| iOS | `true` | `fci-staging.example.invalid` | **11** (alle 10 strenge) | 0 |
| iOS | `true` | `https://club-empire.replit.app` | **11** (alle 10) – se L1 | 0 |

Strenge: `club-empire/test-slot`, `Load test save`, `load test save`, `Restore previous save`, `test-save-restore`, `Testbridge`, `early-10min`, `backup/production-save`, `TestSavePanel`, `resolveGameStorage`. Altså fraværende i produktions-config, kun til stede med flag + ikke-produktionsdomæne. `check:testSave` (PASS) beviser: afvist miljø skriver intet; aktiv test-save skriver kun under `club-empire/test-slot/v1/`; produktionssavet er byte-identisk i backup og efter restore; shop-session- og ad-free-nøgler afvises af testslottet; kvitteringer/wallet-felter fjernes fra importerede saves. De 5 fixtures (genereret på `f72b966`) indlæses og spiller en kampdag på RC'ens L1-kode.

## 8. Fund efter alvor

**Blocker:** ingen. **High:** ingen.

### Medium
- **M1. [ACCEPTERET af ejeren 2026-12-03: 1.1.0 har kun én bruger (ejeren); 1.1.0 viser fortsat 'Live purchases are paused', ingen opdateringsopfordring]** 1.1.0 App Store-brugere får ingen opdateringsopfordring efter aktivering. De ser "Live purchases are paused …" (samme som i dag) i stedet for "opdater appen". Ingen penge- eller datarisiko. Ejerbeslutning: acceptér, eller kommunikér opdatering (App Store-noter / tving opdatering).
- **M2. Savestørrelse (uændret fra l1-qa-final M2).** Typisk 1000 t-save 144,1 KB (`ls` 98,0); 60 hold 294,0 KB i budget-checken (`ls` 206,9 KB < 220 KB, D4); 100 hold 395,7 KB efter 100 t. AsyncStorage-latens på iPhone ikke målt.
- **M3. Intet målt på iPhone** (FPS, hukommelse, VoiceOver, annonce-timing, Load test save-kortet, shop-flows med rigtig StoreKit).

### Low
- **L1. [RETTET 2026-12-03 i `a661c97`, merget i RC `c6a1aef`; verificeret i §11]** Byggetids-gaten for Load test save sammenlignede den rå streng. `testSaveGate.ts`/`testSaveEntry.ts` udelukker kun præcis `club-empire.replit.app`. Med flaget sat og `EXPO_PUBLIC_DOMAIN=https://club-empire.replit.app` (som shoppen accepterer, den fjerner `https://`) **bundles** loaderen og fixtures (verificeret ved export). Runtime-gaten (`normalizeHost`) afviser stadig produktionsværten, så den kan ikke bruges, men kortet/koden er i bundlen. Det samme gælder et andet produktionsdomæne/custom domain. Anbefaling: normalisér værten i gaten, eller CI-tjek at flaget aldrig er i release-env (09 §B); build B skal være uden flaget.
- **L2. Shop-skærmens `ShopSync` bruger `useGame()`** (kendt IC-fund 06 §2.5), uændret.
- **L3. Screenshot 05 afviger 3,71 %** fra den committede pga. toast-timing ("Sold out …"-toast synlig); 02/03 0,01–0,06 %. Ingen funktionel forskel (visuelt gennemset).
- **L4. Rester fra l1-qa-final** (L4 tvetydige modstanderforkortelser, L9) er ikke genvurderet her; L2/L3/L5/L6/L7/L8 er rettet i `e15ee92` ifølge 12-status, og L5 (ordlister) og L6 (`lsq`-junk) er bekræftet af §4.

## 9. Ikke kørt (og hvorfor)

- iPhone/iPad, TestFlight, EAS-build, upload: forbudt/ingen enhed.
- Rigtig AdMob, RevenueCat, StoreKit, rigtig Apple-refusion: må ikke røres; alt payments er syntetisk lokalt.
- Android-build/permissions: ikke i scope (introspect viser Android-permissions fra Expo-defaults; ikke sammenlignet med main).
- `econ-final` er kørt i 7 af l1-qa-final's 16 konfigurationer (alle strategier, 2 × 1000 t, store klubber, migreret); de øvrige er udeladt af hensyn til tid.
- `sweep48`, `league-props`, `ls-hash`, `perf-final` er ikke genkørt (dækket af suitens `league-*`-checks, `league-budget` og playoff-forecast-checken; `e15ee92` ændrer core bevidst, så ls-hash mod `f0b2dda` gælder ikke længere).
- Load test save-UI'en er ikke klikket igennem (web-exporten viser kun landingssiden).

## 10. Reproduktion

| Script | Formål |
|---|---|
| `scripts/qa/migrations-rc.mjs <admin-url> <db-main+data> <db-rc> <db-main-clean>` | 0001+0002 up/down/up/up fra main-schema med data (ny) |
| `scripts/qa/legacy-110-run.mjs [commit]` → `legacy-110-client.ts` | 1.1.0-klientkode mod RC-serveren (ny) |
| `scripts/qa/v110-saves.ts` | saves skrevet af 1.1.0/build 6 i RC (ny) |
| `scripts/qa/names-final.ts` | navne + REPLACED_WORDS-scan (udvidet) |
| `scripts/qa/econ-final.ts`, `migrate-final.ts`, `old-builds-paid.ts`, `run-ts.mjs` m.fl. | fra `claude/l1-qa-final`; IC importeres fra `/home/user/fci-integration`, gamle motorer fra `CLAUDE_REVIEW/league-system/simulations-core/old/` (gitignored, udtræk med `git archive`, også `420e210`) |

Klynge: `initdb -D /var/tmp/fci-pg-rc/data`, `pg_ctl -o '-p 5438 -k /tmp' start`, `createdb heliumdb`. Logs: `/var/tmp/fci-rc/logs/`, økonomi `/var/tmp/fci-rc/econ/`, exports `/var/tmp/fci-rc/export-*`, screenshots `/var/tmp/fci-rc/shots` (ikke committet; 33/36 identiske med de committede).

## 11. Runde 4 (2026-12-03): L1-rettelse, version 1.2.0 / build 7, EAS-profil `staging-a`

**Kode-tip:** `f25fce5` = `c6a1aef` (merge `--no-ff` af `claude/test-save-loader` `a661c97`) + `app.json` 1.2.0/7 og ny `eas.json` (kun profilen `staging-a`). Ændringen og sikringslagene er beskrevet i `09-load-test-save.md` §3.6.

| # | Test | Kommando | Resultat |
|---|---|---|---|
| 1 | Schema i isoleret DB | `DATABASE_URL=postgres://postgres@localhost:5439/heliumdb pnpm --filter @workspace/db run push` (ny klynge `/var/tmp/fci-pg-rc2`, port 5439, kun til dette) | PASS |
| 2 | Typecheck | `pnpm typecheck` | **PASS** |
| 3 | Fuld suite inkl. ny guard og export | `node scripts/run-checks.mjs --require-db --with-bundle-export` (= `pnpm test --require-db` + export-trinnet) | **41 passed, 0 failed, 1 skipped** (typecheck + 38 checks + `test-save-build-guard` + shop-integration **28/28**; skip = `capture-office-baseline`, by design). Log `/var/tmp/fci-rc2/logs/full-test.log` |
| 4 | `check:testSave` | i suiten | **PASS** (gates over 16 afviste domæner + 3 "uden om guarden": 0 strenge; positiv kontrol staging: alle) |
| 5 | `test-save-build-guard` | `scripts/check-test-save-build.mjs --export` (i suiten) | **PASS, 200 assertions**: 28 produktions-skrivemåder normaliseres til produktion; tom/ugyldig = fail-closed; kun præcis `true`; rigtig `expo config` gennem `app.config.js` (uændret `app.json` 1.2.0/7; `EAS_BUILD_PROFILE=production` + flag → fejl; `staging-a` + pladsholder → fejl); `eas.json`: flag kun i `staging-a`, ingen live-annoncer, sandbox ikke slået fra, RevenueCat-nøgle = `.replit`'s; pladsholderen gør et EAS-build af `staging-a` fatalt |
| 6 | `expo export --platform ios --clear`, flag `true` | samme script | **0/10** feature-strenge for `https://club-empire.replit.app`, `HTTPS://Club-Empire.replit.app/`, `www.club-empire.replit.app`, `club-empire.replit.app.`, `club-empire.replit.app:443/api`, tomt domæne, `SET-STAGING-DOMAIN.invalid`. Positiv kontrol `fci-staging.example.app`: 10/10. `EAS_BUILD_PROFILE=production` + flag: export **fejler** (guard) |
| 7 | Produktions-config `expo export` iOS | `CI=1 EXPO_OFFLINE=1 EXPO_PUBLIC_DOMAIN=club-empire.replit.app npx expo export --platform ios --clear` (flag unset) | **PASS** exit 0, 2388 moduler, 19 MB, **0** af 10 feature-strenge |
| 8 | Produktions-config `expo export` web | samme, `--platform web` | **PASS** exit 0, 1827 moduler, **0** af 10 feature-strenge |

Samme test kørt på `claude/test-save-loader` `a661c97` før merge: `check:testSave` PASS, `pnpm typecheck` PASS, `check-test-save-build.mjs --export` 193 assertions PASS (iOS, samme 9 exports).

**Ikke kørt:** EAS-build/submit, Launch, `eas-cli config` (validering af `eas.json` med eas-cli blev ikke kørt; skemaet er kun tjekket af vores egen test), iPhone/TestFlight. `scripts/qa/*` (runde 3) er ikke genkørt: alt uden for test-save-koden (`testSaveBuildPolicy.js`, gates, `testtools/testSave.ts`, `metro.config.js`, `app.config.js`, `run-checks.mjs`), `app.json`-version og `eas.json` er uændret siden `3286fa6`.

