# WP03 – rapport: CI/T1–T2 og uafhængige save-tests

| Felt | Værdi |
|---|---|
| Ejer | Test (WP03), gren `claude/wp03-ci-tests` (fra `claude/next-integration` `ed38419`) |
| Dato | 5.12.2026 |
| Grundlag | `MASTER-del-A-1.0.md` §2.2 og §4; kontrakt `kontrakter/wp02-save-api.md` **v2** (`7af4318`). Kun kontrakten er læst, ikke WP02-koden, da testene blev skrevet. WP02-koden er kun brugt til mutationstjek (§5) |
| Review | `REVIEW-wp03.md`: GODKEND MED RETTELSER. R1–R6 er rettet i denne runde (§1.1); R7 kræver ingen ændring |
| Status | Klar til re-review. Intet er merget, bygget eller deployet |

## 1. Hvad er ændret

| Ændring | Filer | Krav |
|---|---|---|
| **Frosset 1.2.0-orakel.** Ordret kopi af RC 1.2.0's save-sti (engine/`parseSave`, `savePersistence`, `league/migrate` m.fl., `sim`, og `lib/api-zod/src/shop.ts`) fra `390eac2`. Hver fil har en fast "FROZEN ORACLE – NEVER EDIT"-header; alt under headeren er byte-identisk med originalen. 20 filer | `artifacts/club-empire/game/fixtures/rc120/**`, `tests/rc120/{vendor-rc120,header,esbuild-alias}.mjs` | A-SAV-20, A-TEK-10, A-TEK-16 |
| **Vagt for oraklet.** Fejler, hvis headeren afviger med blot én byte (eksakt sammenligning) eller står et andet sted, hvis kroppen ændres (git blob-SHA og længde pr. fil), hvis filer tilføjes eller mangler, hvis manifestet afviger fra git `390eac2` (`RC120_REQUIRE_GIT=1` i CI), eller hvis oraklet importerer noget uden for mappen | `game/rc120-oracle.check.ts` | A-TEK-16 |
| **Save-tests skrevet ud fra spec og kontrakt** (fire checks, se §2) | `game/save-roundtrip.check.ts`, `game/save-migration.check.ts`, `game/save-budget.check.ts`, `game/save-exportimport.check.ts`, `tests/save/*` | A-SAV-01–03, 05, 07, 10–15, 20–22, 30–32, 40–41, 44–45, A-TEK-22, A-TEK-32 |
| **Korpus** (kun syntetiske data): de fem Build A-testsaves (sha256 låst), 33 historiske save-former (1.0.0–1.0.1 + office-baselines), saves genereret af det frosne 1.2.0-orakel (5/40/100 t; T2 også 400/1.000 t), saves fra det nye build (5/40 t; T2 også 100/400 t) og syntetiske kanttilfælde (500 kvitteringer, enorm kasse, fuld rate-historik, ukendte fremtidige sektioner) | `tests/save/corpus.ts` | A-SAV-15 |
| **run-checks.mjs:** finder også `game/**/*.check.ts` i undermapper; ny fase `typecheck:checks`; afventende save-cases vises i resuméet med det, de venter på (WP02/WP05/WP06/TF1), og tælles aldrig som bestået; bundles navngives pr. proces, og efterladte bundles fra afbrudte kørsler ryddes op | `scripts/run-checks.mjs`, `tests/save/optional-module.mjs` | A-TEK-10 |
| **Typecheck af check-filerne:** appens tsconfig + Node-typer. Midlertidig allowlist med præcist fejlantal for 3 eksisterende RC-filer (se §4) | `artifacts/club-empire/tsconfig.checks.json`, `tests/save/optional-module.d.ts`, `tests/rc120/*.d.mts` | A-TEK-10 |
| **CI T1** (`ci.yml`): alle PR'er (uanset målgren) og push til `main` og `claude/next-integration`; fuld git-historik til orakelvagten; `--require-db` bevaret; timeout 30 min. `SAVE_EXPECT_WP02=1` ved push til og PR mod `claude/next-integration` | `.github/workflows/ci.yml` | A-TEK-10, A-TEK-15 |
| **CI T2** (`nightly-t2.yml`): natligt (02:17 UTC) mod `claude/next-integration`, ved hvert push til `claude/next-integration` og ved manuel start. Job 1: hele suiten i T2-tilstand med `--require-db --with-bundle-export`. Job 2: 20 seeds × league-fuzz (2.000 sekvenser) og save-tur-retur/migration på korpus genereret med 20 seeds. `SAVE_EXPECT_WP02=1`. GitHub-hostede runnere, engangs-Postgres, ingen hemmeligheder, ingen deploy | `.github/workflows/nightly-t2.yml` | A-TEK-11 |

### 1.1 Rettelser efter review (R1–R6) og kontrakt v2

| # | Rettelse |
|---|---|
| R1 | `SAVE_EXPECT_WP02=1` gør en kontrakt-case, hvis WP02-API mangler, til **FAIL** i stedet for PENDING. Sat i `ci.yml` for `claude/next-integration` (push og PR) og i T2. WP02 genkendes på sit API (`PRE_SCHEMA_PREFIX`, `NewerSaveError`, `migrateSave`, `readSchema`, `loadSection`; v2 også `COPIES_INDEX_KEY`, `newClub`, `importSave`, `prepareImport`), ikke kun på at stien findes. Er WP02 delvist til stede, forventes resten automatisk. Afventende cases mærkes `[awaits WP02/WP05/WP06/TF1]` |
| R2 | `nightly-t2.yml` kører nu også ved push til `claude/next-integration` (schedule og workflow_dispatch bevaret). **Indtil filen ligger på standardgrenen, starter `schedule` ikke på GitHub; T2 køres derfor også lokalt før hver batch:** `SAVE_TIER=T2 SAVE_EXPECT_WP02=1 RC120_REQUIRE_GIT=1 node scripts/run-checks.mjs --require-db --with-bundle-export` |
| R3 | Orakelvagten sammenligner hele headeren byte for byte og kræver slutmarkøren præcis dér; kroppen hashes som før. Mutationen "linje indsat i headeren" fanges nu (§5, M8) |
| R4 | Perf-tolerance pr. PR (T1) er nu 3× budget (før 10×). T2 håndhæver 1× |
| R5 | Ny lagermodel "løgnagtig disk": fra skrivning k svarer `setItem` OK, men gemmer kun halvdelen. Den fanger en manglende read-back af staging (§5, X1). Ny case: et migrationstrin, der ændrer kasse, kvitteringer eller annoncekrav, afvises af loaderen (§5, X2). Ny A-SAV-41-test (unionen af kvitteringer ved import; §5, X4) |
| R6 | Typecheck-regex tåler parenteser i stier; bundles i undermapper får `import.meta.url` som kildefilen; efterladte bundles (død pid eller > 24 t) slettes ved start |
| Kontrakt v2 | `prepareImport(text, now, device)`, `importSave(slot, text, {now, gate, deviceStorage})` kun på test-slot; `newClub`/`startNewClub(..., options)`; præcis før-migrationsnøgle `…:pre-schema:<fromId>:<identitySeed>:<sha12>` og kopi-indeks; `NewerSaveError` også med flaget OFF. Kontrakt-cases i `save-migration` og `save-exportimport` er opdateret, og min `save-transfer.check.ts` hedder nu `save-exportimport.check.ts` (WP02 bruger navnet) |

## 2. Testene og deres status

Tre slags cases (`tests/save/harness.ts`):
- **aktiv** – skal bestå nu og efter WP02;
- **kontrakt-case** – skrevet mod WP02-kontrakten. Afventer (køres ikke), så længe WP02's API ikke findes i buildet; bliver automatisk **aktiv**, når API'et findes. Med `SAVE_EXPECT_WP02=1` fejler den, hvis API'et mangler;
- **afventer** – krav uden kontrakt endnu. Køres; rapporteres som PENDING med det, den venter på, mens den fejler, og som "UNEXPECTED PASS", hvis den begynder at bestå.

| Check | Aktive | Kontrakt-cases (WP02) | Afventer (andet) |
|---|---|---|---|
| `save-roundtrip` | 8: orakel-sanity; ny → 1.2.0 (indlæs, gem) → ny uden tab; ny → 1.2.0 (indlæs, **spil**, gem) → ny; lagringsvej; 1.2.0 → ny → 1.2.0; farlige ændringer (§4.1); determinisme; **A-TEK-22: flag OFF = RC 1.2.0's loader byte for byte** | 3: `sch`/`clk` overlever 1.2.0; markør fra nyere build bevares; vandmærke | 2: `clk`-vandmærke (WP05); compat-matrix med TF1 (TF1) |
| `save-migration` | 6: idempotens; tre app-starter, intet udbetalt to gange; kasse/kvitteringer uændrede; kill ved hver skrivning (ren og halv); halv skrivning under spil; nyere save tabes aldrig | 13: v1 – kill-matrix med framework, idempotens, før-migrationskopi skrevet én gang, `NewerSaveError`, skematabel, migrationskæde, `loadSection`; v2 – præcis kopinøgle + indeks, manipuleret indeks kan ikke slette save/backup/andre nøgler, `NewerSaveError` med flag OFF, `newClub` (OFF = RC byte for byte, ON = nyt skema), **løgnagtig disk**, **ondsindet migrationstrin afvises** | 1: "save fra nyere version"-skærmen (WP06) |
| `save-budget` | 4: korpusdækning; alle saves ≤ 400.000 bytes (250 KB-mål ved 1.000 t som info); nye sektioner < 1 KB og stabile; perf-proxy (lagring < 16 ms, klubårsskifte < 50 ms; T2 1×, T1 3×) | – | 1: klubårsskifte på WP05's kalender (WP05) |
| `save-exportimport` | – | 8: kuvert, sha256, ≤ 400.000 bytes; ingen kvitteringer/ledger/annoncekrav/identifikatorer i nogen dybde; manipuleret/afkortet/fremmed/for stor fil afvises; gate fail-closed (8 kombinationer); lukket gate eller ikke-test-slot: intet læst eller skrevet; import tager backup først, enhedens lager urørt; **A-SAV-41: unionen af kvitteringer (slot + enhed, primær + backup) bevares, intet køb eller tilbageføring krediteres to gange, nyt køb krediteres stadig**; ulæselig primær på enheden stopper importen | – |
| `rc120-oracle` | 1 (vagt) | – | – |

I alt afventer **28 save-cases** på grenen alene: 24 WP02, 2 WP05, 1 WP06, 1 TF1. Efter merge med WP02 afventer **4** (2 WP05, 1 WP06, 1 TF1).

## 3. Kørte tests (kun faktisk kørt, lokalt)

GitHub Actions er **ikke** kørt (workflowene kører kun på GitHub). Alle tal er lokale kørsler.

**T1, `node scripts/run-checks.mjs --skip-shop` på `claude/wp03-ci-tests`:** 47 bestået, 1 fejlet, 1 sprunget over (`capture-office-baseline`, udelukket med vilje). Den ene fejl var RC-checket `league-budget` (ikke mit): 15,04 ms mod en grænse på 15 ms, mens to fulde suiter kørte samtidig på maskinen. Kørt alene bagefter: bestået. Save-checks: `save-roundtrip` 8 bestået / 5 afventer, `save-migration` 6 / 14, `save-budget` 4 / 1, `save-exportimport` 0 / 8, `rc120-oracle` bestået, `typecheck:checks` bestået (9 allowlistede fejl). Med `SAVE_EXPECT_WP02=1` og uden WP02 fejler kontrakt-casene som tilsigtet (fx `save-exportimport` 8 fejlet).

**Mod WP02 (lokal scratch-merge af `claude/wp03-ci-tests` + `7af4318`, slettet bagefter), `SAVE_EXPECT_WP02=1 RC120_REQUIRE_GIT=1 node scripts/run-checks.mjs --skip-shop`:** **51 bestået, 0 fejlet, 1 sprunget over.**

| Check | Resultat |
|---|---|
| rc120-oracle, typecheck, typecheck:checks | bestået |
| save-roundtrip | 11 bestået, 0 fejlet, afventer 1 WP05 + 1 TF1 |
| save-migration | 19 bestået, 0 fejlet, afventer 1 WP06 (52 kill-scenarier flag-off, 162 framework, 70 løgnagtig disk) |
| save-budget | 4 bestået, 0 fejlet, afventer 1 WP05 |
| save-exportimport | 8 bestået, 0 fejlet |
| WP02's egne `save-framework`, `save-persistence-framework`, `save-transfer` | bestået |

Tidligere runde (21fad16): shop-integration 28/28 på en engangs-Postgres under `/var/tmp` (port 55439, `heliumdb`, slettet). T2-tilstand: `save-roundtrip`, `save-migration` (238 kill-scenarier) og `save-budget` bestået med håndhævede budgetter (lagring 1,0 ms for 319 KB, klubårsskifte median 1,7 ms); største save 319,1 KB; 1.000 t-save 145,7 KB. Disse er ikke kørt igen i denne runde.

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
| M5 | migration genanvendes ved hver indlæsning | save-migration | ja |
| M6 | primær skrives i to trin før validering/backup | save-migration (kill-matrix) | ja |
| M7 | én byte ændret i oraklets krop | rc120-oracle | ja |
| M8 | linje indsat i et orakels header (R3) | rc120-oracle | ja |
| W1–W7 | WP02 `d79e7b5`: primær før staging; skriv-én-gang fjernet; alle trin fra skema 0; trin ændrer kassen; TF1 `min: 1`; eksport beholder kvitteringer; gate åbner på ét flag | save-migration / -roundtrip / -exportimport | alle fanget (W2 først efter at testen blev udvidet; W6 i anden version) |
| X1 | WP02 `7af4318`: read-back efter skrivning fjernet (`writeVerified`) | save-migration (løgnagtig disk) | ja |
| X2 | WP02 `7af4318`: `sameShop` altid sand | save-migration (ondsindet trin) | ja |
| X3 | WP02 `7af4318`: `refuseNewer` kun med framework ON | save-migration (`NewerSaveError` flag OFF) | ja |
| X4 | WP02 `7af4318`: import ignorerer backups ved unionen af kvitteringer | save-exportimport (A-SAV-41) | ja |

## 6. Fund til WP02

**F1 (uden for kontrakten, intet datatab):** Før-migrationskopien ligger under en nøgle med `sha256(raw)[0..12]`, og kontrakten siger: står der en anden værdi, migreres ikke. Hvis skrivningen af netop den kopi bliver halv (kill midt i skrivning) eller disken lyver, ligger der affald under nøglen, og det save migreres **aldrig** – det indlæses intakt og uændret ved hver start. Set i 11 af 162 kill-scenarier (halv skrivning) og 26 af 70 løgnagtig-disk-scenarier. Kontrakten antager atomar og ærlig `setItem`, så testene accepterer dette (de strenge krav består: primær erstattes aldrig af ubekræftede data, og en migreret primær har altid sin kopi) og skriver en NOTE med antal. Forslag: en værdi under en sha-navngivet nøgle, hvis indhold ikke har den sha, er beviseligt affald og kan overskrives.

**Opfølgning (runde 3):** Løst af WP02 v2.1 (`a425c92`, `preSchemaContentMatches`). Efter review N1 accepteres scenariet nu kun, når buildet mangler v2.1. Med v2.1 skal 0 migrationer sidde fast; ny v2.1-case planter affald under nøglen. Verificeret ved at fjerne v2.1-rettelsen i scratch: `save-migration` fejler. T2 ignorerer nu push, der kun ændrer `CLAUDE_REVIEW/**` eller `*.md`. Batch 1-kandidaten er beskrevet i `batch1-kandidat.md`.

## 7. Kendte huller og risici

1. **Ikke dækket endnu:** compat-matrix med TF1 som frosset orakel (A-SAV-22), `clk`-vandmærke og klubårsskifte på WP05's kalender (WP05), "save fra nyere version"-skærmen (WP06), screenshot-regression i T2 (A-TEK-18), mini-sim 3 seeds × 60 t som separat gate (A-TEK-10).
2. **`SAVE_EXPECT_WP02=1` i CI:** PR'er mod og push til `claude/next-integration` fejler i T1, indtil WP02 er merget. Det er tilsigtet (R1), men WP02 bør merges før eller sammen med WP03.
3. **Natlig kørsel:** `schedule` starter kun fra standardgrenen. Indtil da kører T2 ved push til `claude/next-integration`, manuelt og lokalt før hver batch (R2).
4. **Perf-proxy** er Node, ikke iPhone (A-SAV-30). RC-checket `league-budget` har næsten ingen margen (15,04 mod 15 ms under last) og kan give ustabile kørsler på en travl runner; det er ikke mit check.
5. **Halv skrivning og løgnagtig disk** er hårdere modeller end iOS AsyncStorage. Se F1.
6. **T1-tid:** lokalt ca. 6 min uden shop-test (CI-timeout 30 min).
