# Batch 1 – kandidatverifikation (lokal, intet pushet til `claude/next-integration`)

| Felt | Værdi |
|---|---|
| Dato | 5.12.2026 |
| Udført af | Test (WP03). Scratch-merge i en detached worktree (lokal merge-commit `22c65e2`, slettet bagefter) |
| Script | `tests/batch1/candidate.sh`: merger, opretter engangs-Postgres under `/var/tmp`, kører suiterne **efter hinanden** og sletter databasen igen |
| Resultat | **Grøn:** 0 fejl i T1, T2 og seeds |

## 1. Merge-rækkefølge og konflikter

| # | Gren | Commit | Resultat |
|---|---|---|---|
| 0 | `claude/next-integration` (basis) | `66e483c` | – |
| 1 | WP04 `claude/wp04-flags-config` | `d59662e` | ren merge |
| 2 | WP02 `claude/wp02-save-framework` (inkl. `e11287b` og v2.1) | `a425c92` | ren merge |
| 3 | WP03 `claude/wp03-ci-tests` (inkl. review-rettelsen N1) | `903dabd` | ren merge |

**Ingen konflikter.** De tre grene ændrer ingen fælles filer. Basis har siden deres fælles udgangspunkt `ed38419` kun fået ændringer i `CLAUDE_REVIEW/**`. WP04 merges først, fordi WP02 `e11287b` bruger WP04's TUNING-navne.

## 2. Kommandoer

```sh
OUT=<scratch> BASE=66e483c WP04=d59662e WP02=a425c92 WP03=903dabd SEEDS=2 tests/batch1/candidate.sh
```

Scriptet sætter `SAVE_EXPECT_WP02=1`, `RC120_REQUIRE_GIT=1` og `DATABASE_URL` (isoleret klynge, database `heliumdb`, port 55441). Derefter kører det:

1. `pnpm install --frozen-lockfile`
2. `pnpm --filter @workspace/db run push`
3. `node scripts/check-migrations.mjs`
4. **T1:** `SAVE_TIER=T1 node scripts/run-checks.mjs --require-db`
5. **T2:** `SAVE_TIER=T2 node scripts/run-checks.mjs --require-db --with-bundle-export`
6. **Seeds 1–2:** `SAVE_TIER=T2 SAVE_SEED=n … --only=save-roundtrip` og `--only=save-migration`

Fejler et check, udskriver scriptet hele check-loggen. For `league-budget` tilføjes alle tidslinjer fra en genkørsel af checket alene. Tærskler ændres aldrig.

## 3. Resultater (kun faktisk kørt, lokalt; GitHub Actions er ikke kørt)

| Suite | Bestået | Fejlet | Sprunget over | Tid |
|---|---|---|---|---|
| check-migrations | PASS | – | – | – |
| T1 `--require-db` (inkl. shop-integration) | 54 | 0 | 1 | 4,5 min |
| T2 `--require-db --with-bundle-export` | 54 | 0 | 1 | 20,5 min |
| Seed 1 og 2: save-roundtrip og save-migration (T2) | 4 | 0 | 0 | 8,6 min |

Sprunget over i T1 og T2: `capture-office-baseline` (historisk generator, som med vilje nægter at køre).

**Save-checks i T2** (T1 i parentes):
- `save-roundtrip`: 11 bestået.
- `save-migration`: 20 bestået. Kill-scenarier uden framework: 238 (52). Med framework: 668 (162). Løgnagtig disk: 291 (70). Alt er strikst, og der er ingen NOTE, da v2.1 er i buildet.
- `save-budget`: 4 bestået. Største save 319,1 KB (grænse 400.000 B). Lagring 1,07 ms; klubårsskifte median 3,24 ms (grænse 50 ms).
- `save-exportimport`: 8 bestået.

`rc120-oracle`, `typecheck:checks` (9 allowlistede RC-fejl), `league-budget`, `shop-integration` og `test-save-build-guard` med expo-eksport er også bestået.

## 4. Afvigelser undervejs

- **Tidligere kørsel** (`0a099ff` + `e609f7e`):
  - Første T1 blev afbrudt udefra efter 180 s (SIGTERM, exit 143, midt i `league-budget`). Maskinen deles med andre agenters suiter og bundle-eksporter.
  - Kørt igen alene: T1 54/0/1. T2 54/0/1 og seeds 4/4.
  - Kandidaten ovenfor er kørt forfra med `903dabd`.
- **`league-budget`** fejlede ikke i nogen af kandidatkørslerne. Tærsklen er ikke ændret.
- **N1** er verificeret i scratch ved at fjerne v2.1-rettelsen og beholde API'et: `save-migration` FEJLER (3 cases). Uden v2.1-API'et og uden `SAVE_EXPECT_WP02` består den med NOTE. Med `SAVE_EXPECT_WP02=1` fejler v2.1-casen.

## 5. Afventende save-cases (tælles ikke som bestået)

| Case | Venter på |
|---|---|
| A-SAV-07: `clk` gemmer vandmærket; 1.2.0-spillede events genskabes kun eksakt | WP05 |
| A-SAV-30: klubårsskifte målt på WP05's klubkalender | WP05 |
| A-SAV-05: skærmen "save fra nyere version" | WP06 |
| A-SAV-22: compat-matrix med TF1 som frosset orakel | TF1 |

Ingen WP02-cases afventer. Med `SAVE_EXPECT_WP02=1` er alle 25 kontrakt-cases aktive og bestået, inkl. den nye v2.1-case. De to WP05-cases skal flyttes til aktive, når WP05 merges (review-info).
