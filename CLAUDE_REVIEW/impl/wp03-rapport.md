# WP03 – rapport: CI/T1–T2 og uafhængige save-tests

| Felt | Værdi |
|---|---|
| Ejer | Test (WP03), gren `claude/wp03-ci-tests` (fra `claude/next-integration` `ed38419`) |
| Dato | 5.12.2026 |
| Grundlag | `MASTER-del-A-1.0.md` §2.2 og §4; kontrakt `kontrakter/wp02-save-api.md` v1.1 (kun kontrakten er læst, ikke WP02-koden, da testene blev skrevet) |
| Status | Klar til review. Intet er merget, bygget eller deployet |

## 1. Hvad er ændret

| Ændring | Filer | Krav |
|---|---|---|
| **Frosset 1.2.0-orakel.** Ordret kopi af RC 1.2.0's save-sti (engine/`parseSave`, `savePersistence`, `league/migrate` m.fl., `sim`, og `lib/api-zod/src/shop.ts`) fra `390eac2`. Hver fil har en fast "FROZEN ORACLE – NEVER EDIT"-header; alt under headeren er byte-identisk med originalen. 20 filer | `artifacts/club-empire/game/fixtures/rc120/**`, `tests/rc120/vendor-rc120.mjs`, `tests/rc120/esbuild-alias.mjs` | A-SAV-20, A-TEK-10, A-TEK-16 |
| **Vagt for oraklet.** Fejler, hvis en byte ændres (git blob-SHA pr. fil), hvis filer tilføjes eller mangler, hvis manifestet afviger fra git `390eac2` (`RC120_REQUIRE_GIT=1` i CI), eller hvis oraklet importerer noget uden for mappen | `game/rc120-oracle.check.ts` | A-TEK-16 |
| **Save-tests skrevet ud fra spec og kontrakt** (fire nye checks, se §2) | `game/save-roundtrip.check.ts`, `game/save-migration.check.ts`, `game/save-budget.check.ts`, `game/save-exportimport.check.ts`, `tests/save/*` | A-SAV-01–03, 05, 07, 10–15, 20–22, 30–32, 40–41, 44–45, A-TEK-22, A-TEK-32 |
| **Korpus** (kun syntetiske data): de fem Build A-testsaves (sha256 låst), 33 historiske save-former (1.0.0–1.0.1 + office-baselines), saves genereret af det frosne 1.2.0-orakel (5/40/100 t; T2 også 400/1.000 t), saves fra det nye build (5/40 t; T2 også 100/400 t) og syntetiske kanttilfælde (500 kvitteringer, enorm kasse, fuld rate-historik, ukendte fremtidige sektioner) | `tests/save/corpus.ts` | A-SAV-15 |
| **run-checks.mjs:** finder også `game/**/*.check.ts` i undermapper; ny fase `typecheck:checks`; afventende save-cases vises i resuméet og tælles aldrig som bestået; bundles navngives pr. proces, så to samtidige kørsler ikke sletter hinandens filer | `scripts/run-checks.mjs`, `tests/save/optional-module.mjs` | A-TEK-10 |
| **Typecheck af check-filerne** (koordinatorens ønske): appens tsconfig + Node-typer. Midlertidig allowlist med præcist fejlantal for 3 eksisterende RC-filer (se §4) | `artifacts/club-empire/tsconfig.checks.json`, `tests/save/optional-module.d.ts`, `tests/rc120/esbuild-alias.d.mts` | A-TEK-10 |
| **CI T1** (`ci.yml`): kører på alle PR'er (uanset målgren, altså også mod `claude/next-integration` og `claude/wp*`) og ved push til `main` og `claude/next-integration`; fuld git-historik til orakelvagten; `--require-db` bevaret; timeout 30 min | `.github/workflows/ci.yml` | A-TEK-10, A-TEK-15 |
| **CI T2** (`nightly-t2.yml`): natligt (02:17 UTC) mod `claude/next-integration` + manuel start. Job 1: hele suiten i T2-tilstand med `--require-db --with-bundle-export`. Job 2: 20 seeds × league-fuzz (2.000 sekvenser) og save-tur-retur/migration på korpus genereret med 20 seeds. GitHub-hostede runnere, engangs-Postgres, ingen hemmeligheder, ingen deploy | `.github/workflows/nightly-t2.yml` | A-TEK-11 |

## 2. Testene og deres status

Tre slags cases (`tests/save/harness.ts`):
- **aktiv** – skal bestå nu og efter WP02;
- **kontrakt-case** – skrevet mod WP02-kontrakten. Afventer (køres ikke), så længe WP02 ikke er i buildet; bliver automatisk **aktiv**, når WP02's API findes. Den kan altså ikke skjule en fejl efter merge;
- **afventer** – krav uden kontrakt endnu. Køres; rapporteres som PENDING, mens den fejler, og som "UNEXPECTED PASS", hvis den begynder at bestå.

| Check | Aktive cases | Kontrakt-cases | Afventer (ikke kontrakt) |
|---|---|---|---|
| `save-roundtrip` | 8: orakel-sanity; ny → 1.2.0 (indlæs, gem) → ny uden tab; ny → 1.2.0 (indlæs, **spil**, gem) → ny med sektioner og kvitteringer intakte; lagringsvej (1.2.0 `loadSave` læser det primære save, falder aldrig tilbage, og retur); 1.2.0 → ny → 1.2.0 (1.2.0 ser præcis det samme); farlige ændringer fra §4.1 (`version`, `ls.rev`, config-arraylængder); determinisme; **A-TEK-22: flag OFF = RC 1.2.0's loader byte for byte (lagring, spil, `g.rng`)** | 3: `sch` TF1 (min 0) + `clk` rev 1 < 1 KB overlever 1.2.0; markør fra nyere build bevares; vandmærke (`compareWatermark`) | 2: `clk` gemmer vandmærket og genskaber kun eksakt (WP05); compat-matrix med TF1 som frosset orakel |
| `save-migration` | 6: idempotens (to migrationer = samme hash); tre app-starter i træk samme hash, intet udbetalt to gange; kasse/kvitteringer uændrede; **kill ved hver skrivning (ren og halv skrivning)** → næste start samme tilstand, 1.2.0 kan stadig indlæse; halv skrivning af primær under spil → sidste gode save; save fra nyere build overskrives/tabes aldrig | 7: kill-matrix med `framework: true`; idempotens med framework; før-migrationskopi skrevet én gang og aldrig overskrevet (også ved en senere migration); `NewerSaveError` uden skrivninger; skematabel; migrationskæde (rene, sammenhængende, idempotente trin; kasse/kvitteringer/rng/ls/config urørt; 1.2.0 kan læse resultatet); `loadSection` | 1: "save fra nyere version"-skærmen (UI, WP06) |
| `save-budget` | 4: korpusdækning; alle saves ≤ 400.000 bytes (250 KB-mål ved 1.000 t vises som info); nye sektioner < 1 KB og vokser ikke med spilletid; perf-proxy (lagring < 16 ms, klubårsskifte < 50 ms; håndhævet i T2, i T1 fejler kun > 10×) | – (framework-varianten indgår automatisk i størrelses- og sektionstestene) | 1: klubårsskifte målt på WP05's klubkalender |
| `save-exportimport` | – | 6: kuvertens felter, sha256, ≤ 400 KB; ingen kvitteringer/ledger/annoncekrav/identifikatorer; manipuleret/afkortet/fremmed/for stor fil afvises; import-gate fail-closed (alle 8 kombinationer); lukket gate skriver intet; import tager backup først, migrerer, krediterer aldrig køb fra filen | – |
| `rc120-oracle` | 1 (vagt) | – | – |

## 3. Kørte tests (kun faktisk kørt, lokalt)

GitHub Actions er **ikke** kørt (workflowene kører kun på GitHub). Alle tal herunder er lokale kørsler i `/home/user/fci-wp03-ci-tests`.

**T1, `node scripts/run-checks.mjs --skip-shop` på `claude/wp03-ci-tests`:** **48 bestået, 0 fejlet, 1 sprunget over** (`capture-office-baseline`, som er udelukket med vilje). Heraf: typecheck, `typecheck:checks` (9 allowlistede fejl), alle game-checks inkl. `rc120-oracle`, `save-roundtrip` (8 bestået / 5 afventer), `save-migration` (6 / 8), `save-budget` (4 / 1), `save-exportimport` (0 / 6), guards og api-security. I alt **20 afventende save-cases**, som listes i resuméet og ikke tælles som bestået. Tid: 5 min 50 s. Orakelvagten verificerede manifestet mod git `390eac2`.

**Shop-integration** (`--require-db --only=shop`, isoleret engangs-Postgres under `/var/tmp`, port 55439, database `heliumdb`; slettet bagefter): 28/28 bestået.

**T2-tilstand** (`SAVE_TIER=T2`, 400/1.000 t-korpus, perf håndhævet): `save-roundtrip` bestået (8 aktive, 5 afventer; 51 saves; 130 s). `save-migration` bestået (6 / 8; 43 saves i migrations-korpus, 238 kill-scenarier; 195 s); `save-budget` bestået med håndhævede budgetter (lagring 1,0 ms for 319 KB, klubårsskifte median 1,7 ms; 125 s); `save-exportimport` 0 / 6 afventer. Største save: 319,1 KB (`teams-100`); 1.000 t-save 145,7 KB (under 250 KB-målet).

**Mod WP02 (lokal, ikke-pushet scratch-merge af `claude/wp03-ci-tests` + `d79e7b5`, slettet bagefter):**

| Check | Resultat |
|---|---|
| rc120-oracle | bestået |
| save-roundtrip | 11 bestået, 0 fejlet, 2 afventer |
| save-migration | 13 bestået, 0 fejlet, 1 afventer (192 kill-scenarier: 52 flag-off, 140 framework) |
| save-budget | 4 bestået, 0 fejlet, 1 afventer |
| save-exportimport | 6 bestået, 0 fejlet |
| WP02's egne `save-framework`, `save-persistence-framework`, `save-transfer` | bestået |
| typecheck:checks | bestået (9 allowlistede fejl i 3 RC-filer; WP02's checks 0 fejl) |

Ét fund undervejs var en fejl i **min** test, ikke i WP02: jeg antog, at vandmærket `md: -1` var ugyldigt, men det betyder "ingen liga endnu" og er gyldigt. Testen er rettet og tester nu også "save gået baglæns → unknown".

## 4. Midlertidig allowlist for typecheck af check-filer

Eksisterende RC-filer, som jeg ikke ejer og ikke har rettet. Fejlantallet er låst: flere fejl i en af dem, eller én fejl i en anden fil, får T1 til at fejle.

| Fil | Fejl | Årsag |
|---|---|---|
| `game/league-ui-data.check.ts` | 2 | `ResultRow`-fixture mangler `display`/`role`/`scored`; `string \| null` |
| `game/offices.check.ts` | 3 | utypet indeksering i `Game`; bevidst ugyldige office-former |
| `game/testSave.check.ts` | 4 | importerer `esbuild` (ikke en club-empire-afhængighed); utypede callbacks |

## 5. Mutationstjek (A-TEK-17)

Bevidste fejl i en scratch-kopi; intet af det er committet.

| # | Fejl | Check | Fanget? |
|---|---|---|---|
| M1 | nyt build tilføjer felt i `ls` | save-roundtrip | ja |
| M2 | nyt build skriver `version: 3` | save-roundtrip | ja |
| M3 | nyt build smider ukendte sektioner væk | save-roundtrip | ja |
| M4 | hver indlæsning lægger 1 til kassen | save-migration | ja |
| M5 | migration genanvendes ved hver indlæsning (`claimed` vokser) | save-migration | ja |
| M6 | primær skrives i to trin før validering/backup | save-migration (kill-matrix) | ja |
| M7 | én byte ændret i oraklet | rc120-oracle | ja |
| W1 | WP02: primær skrives (kasse 0) før staging | save-migration | ja |
| W2 | WP02: skriv-én-gang-vagten på før-migrationskopien fjernet | save-migration | ja (efter at testen blev udvidet med en senere migration; første version fangede den ikke) |
| W3 | WP02: `migrateSave` kører alle trin fra skema 0 | save-migration | ja |
| W4 | WP02: migrationstrin ændrer kassen | save-migration, save-roundtrip | ja |
| W5 | WP02: TF1-markør med `min: 1` (1.2.0 må ikke spille) | save-roundtrip | ja |
| W6 | WP02: eksporten beholder kvitteringer/ledger | save-exportimport | ja (et første forsøg var en ækvivalent mutation, som WP02's ekstra filter stadig dækkede) |
| W7 | WP02: import-gate åbner på ét flag | save-exportimport | ja |

## 6. Kendte huller og risici

1. **Ikke dækket endnu:** compat-matrix med TF1 som frosset orakel (A-SAV-22; kræver en frigivet TF1), vandmærkets brug i `clk` (WP05), "save fra nyere version"-skærmen (WP06), screenshot-regression i T2 (A-TEK-18; kræver browser og en godkendt baseline), mini-sim 3 seeds × 60 t og golden-diff i T1 som separate gates (A-TEK-10; de eksisterende league-determinism/golden-checks kører, men ikke som "3 × 60 t").
2. **Natlig kørsel:** GitHub starter kun `schedule` (og `workflow_dispatch`) fra workflow-filen på standardgrenen. Indtil `nightly-t2.yml` ligger dér, kører T2 ikke automatisk.
3. **Perf-proxy** er Node, ikke iPhone (A-SAV-30); "klubårsskifte" måles foreløbig som seniorsæsonens skifte, indtil WP05's kalender findes. T1 fejler kun ved > 10× budget for ikke at give ustabile PR'er.
4. **Halv skrivning** (torn write) er en hårdere model end iOS AsyncStorage, som skriver hele filer atomart. Testen kræver kun, at næste start giver samme tilstand.
5. **A-SAV-41/45, risiko til review:** import sætter `shopReceiptIds = []`. Kvitterings-id'erne er også den lokale dobbeltkrediterings-spærre (`shopCredit.ts`). At købet aldrig krediteres igen fra serveren efter en import, er serverens ansvar og er ikke testet her.
6. **T1-tid:** lokalt ca. 6 min for hele suiten uden shop-test. Grænsen er 20–30 min (CI-timeout 30 min).
7. **Navnekollision løst:** min `save-transfer.check.ts` blev omdøbt til `save-exportimport.check.ts`, fordi WP02 bruger navnet `save-transfer.check.ts`.
