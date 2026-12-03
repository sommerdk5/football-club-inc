# 08 – QA & Testing

Ansvarlig: QA & Testing Specialist (teamleder). Alle resultater nedenfor er faktisk kørt; logs ligger i `CLAUDE_REVIEW/test-results/`.

## 1. Baseline før ændringer (commit 72d8c66)

Miljø: Linux-container, Node 22.23.5, pnpm 10.26.1, `pnpm install --frozen-lockfile` (897 pakker, ingen fejl).

| Test | Resultat | Bemærkning |
|---|---|---|
| `pnpm run typecheck` (libs + api-server, club-empire, mockup-sandbox, scripts) | ✅ Bestået | `typecheck.log` |
| `game/adConsent.check.ts` | ✅ | |
| `game/adPolicy.check.ts` | ✅ | |
| `game/engine.check.ts` (100-sæsoners tabel, 6 seeds) | ✅ | ~12 s |
| `game/engine.rules.check.ts` | ✅ | |
| `game/grounds.check.ts` | ✅ | |
| `game/office-balance.check.ts` | ✅ | |
| `game/office-map.check.ts` | ✅ | |
| `game/offices.check.ts` | ✅ | |
| `game/offline.check.ts` | ✅ | |
| `game/playerIdentity.check.ts` | ✅ | |
| `game/revenueCatProducts.check.ts` | ✅ | |
| `game/shopCredit.check.ts` | ✅ | |
| `game/ground-assets.check.ts` | ⚠️ Fejlede med den dokumenterede kommando (CommonJS-bundle → `import.meta.url` ugyldig). ✅ Bestod bundlet som ESM. | Værktøjsfejl, ikke spilfejl – `ground-assets-cjs-bundle-failure.log` |
| `game/capture-office-baseline.check.ts` | – Ikke en test | Fixture-generator, der bevidst nægter at køre på nuværende kode (`capture-office-baseline-guard.log`) |
| `api-server: pnpm run test:shop` uden database | ❌ `DATABASE_URL must be set` | `shop-without-database.log` |
| `api-server: pnpm run test:shop` mod isoleret lokal Postgres 16 (`heliumdb`, port 5433, schema via `drizzle-kit push`) | ✅ 1/1 | `shop-isolated-db.log` |

**Konklusion:** Ingen fejl i spil- eller serverkode ved baseline. To værktøjsproblemer: ingen samlet testkommando, og én check kunne ikke køres med den dokumenterede kommando. Ingen CI.

## 2. Etableret testfundament (PR #1)

- `pnpm test` → `scripts/run-checks.mjs`: typecheck + alle `game/*.check.ts` (auto-opdaget) + butikkens integrationstest.
- Butikstesten markeres SKIPPED uden `DATABASE_URL` og FAIL med `--require-db`. En manglende database kan altså aldrig ligne en bestået test.
- GitHub Actions `.github/workflows/ci.yml`: `postgres:16`-servicecontainer, `pnpm test --require-db`. Ingen secrets og ingen eksterne betalte tjenester.
- Første CI-kørsel (run 47001274157): **15 bestået, 0 fejlet, 1 sprunget over** (fixture-generatoren).

## 3. Kompatibilitet med gemte spil

Arkitekturgennemgangen (`01-architecture-and-bugs.md`) byggede historiske saves med gammel kode fra 8 commits (1.0.0–1.0.1) plus 4 fixtures fra `office-baseline.json`:

- **44/44 historiske saves indlæses** uden tab af kontanter, spillere eller ligaposition.
- 1.000 sæsoner og 40.000 tilfældige save/load-cyklusser: 0 afvisninger, 0 NaN.
- Fejl, der påvirker saves: en ulæselig save låser spillet uden backup, v1-saves (4/4 syntetiske) afvises, saves fra en nyere build med ukendt kontornøgle afvises, og genindlæsning midt i sæsonen hæver modstandernes styrke flere gange. Rettelser: se PR for save/motor-stabilitet.

## 4. Huller i testdækningen

| Område | Dækning før | Status |
|---|---|---|
| Spilmotor, offline, kontorer, anlæg, spilleridentitet | God (13 checks) | |
| `context/GameContext.tsx` (persistens, ticking) | Ingen | Delvist i save-PR (save-gendannelse via ren logik) |
| v1-migrering | Ingen | Tilføjet i save-PR |
| `api-server` app/index, `lib/db` | Ingen | Tilføjet i backend-PR |
| Købsflow på klienten (`CashShop.tsx`) | Ingen | Kræver enhed/sandbox – ikke muligt i container |
| UI/rendering, VoiceOver, FPS | Ingen | Kræver fysisk iPhone eller simulator – ikke tilgængelig her |
| Annoncer på enhed | Ingen | Kræver enhed – kun politiklogik er testet |

## 5. Hvad der ikke kan testes i dette miljø

- Native iOS-build, TestFlight, StoreKit/RevenueCat-sandbox og AdMob på enhed. Ingen af delene er forsøgt, og intet af det må påstås bestået.
- Web-buildet viser bevidst kun landingssiden, så spillets skærme kan ikke screenshottes uden en iOS-simulator.

## 6. Anbefalinger

1. Gør CI-checken obligatorisk på `main` (branch protection), når PR #1 er merget. Det kræver din indstilling i GitHub.
2. Kør en manuel enhedstest-tjekliste på TestFlight før hver release: køb, gendan køb, samtykke, annoncer, offline, opdatering fra den forrige build med en eksisterende save.
3. Tilføj senere en Maestro- eller Detox-E2E-suite på simulator. Kræver en macOS-runner, som er betalt på private repos, og afventer derfor din godkendelse.
