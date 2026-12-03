# Integrationstest af åbne PR'er (#6, #9, #8, #10, #7)

Dato: 2026-12-03. Branch: `claude/integration-candidate` (kun bevis og skabelon for konfliktløsning; skal **ikke** merges).

## Testede commits

| Rækkefølge | PR | Branch | Head-SHA |
|---|---|---|---|
| base | main | `origin/main` | `cff952c283308b3977b9158bc901e332df73dc97` |
| 1 | #6 | `claude/remove-unused-permissions` | `3f66d7576cc392010f702c259bd97a4dbb8d2fd9` |
| 2 | #9 | `claude/economy-debt-safety-net` | `d1b86d7907cb157eb065357849968bf83bd61bcd` |
| 3 | #8 | `claude/perf-gamecontext` | `8cdf9a8dc61453f6605b6f2d141e497d6e914406` |
| 4 | #10 | `claude/economy-rebalance` (stablet på #9) | `5b3fd58c234a39bd5c04e628e35d6bf7c5830db1` |
| 5 | #7 | `claude/payments-production-integrity` | `ed01e13aa4bd52fa6bbfdf5ea16aa22d94c23862` |

Hver PR er merget med `git merge --no-ff` (merge-commit som ved en rigtig PR-merge):

| Merge-commit | Indhold |
|---|---|
| `e16d532` | Merge #6 – ingen konflikt |
| `806ecad` | Merge #9 – ingen konflikt |
| `cf950d5` | Merge #8 – **konflikt i `artifacts/club-empire/app/(tabs)/index.tsx`**, løst i merge-commit'en |
| `17f8012` | Merge #10 – ingen konflikt (#9 er allerede inde, index.tsx uændret af #10 ud over #9) |
| `75c4a39` | Merge #7 – ingen tekstkonflikt (auto-merge af `context/GameContext.tsx`, se semantisk fund nedenfor) |
| `810e0b5` | Integrationsrettelse (separat commit): `GameActions.applyVerifiedShopCredit` får #7's valgfri `kind` |

Ved afslutning er #7 hentet igen: se afsnittet "Gentjek af #7" nederst.

## Konflikter og løsning

### 1. `app/(tabs)/index.tsx` (#9 mod #8) – tekstkonflikt, 2 hunks

Begge diffs er læst fuldt. #9 ændrer skærmen til `recruitPrice(game)` (gratis "rescue recruit"), viser `Free rescue` i knappen og tilføjer linjen om `waived` i offline-opsummeringen. #8 omskriver skærmen til selector-hooks (`useGameActions`, `useGameUi`, `useGameSelector`, `PauseWhenBlurred`, `CostBtn`).

Løsning (i merge-commit `cf950d5`):

- **Imports:** #8's hooks + `gameViews`-helpers, plus #9's `recruitPrice` fra engine.
- **Knap:** #8's `CostBtn` (abonnerer selv på "har råd") med #9's label: ``sub={`${cost === 0 ? 'Free rescue' : money(cost)} · ${total}/${cap.total}`}``, `disabled={full}` og kapacitetsteksten som `reason` (manglende beløb formuleres af `CostBtn`). `CostBtn` deaktiverer ved `!(cash >= cost)`, dvs. samme betingelse som #9's `game.cash < cost` – adfærden er uændret i forhold til #9, inkl. fund nr. 1.
- **Pris:** `const cost = useGameSelector(recruitPrice);` i stedet for `recruitPrice(game)`. Begrundelse: #8's skærm-`game` vælges med `sameIgnoringTick`, som ignorerer `cash` og `activeSeconds`, men #9's `rescueRecruitAvailable` afhænger af netop dem (cash < recruitCost, gæld, 5 minutters aktiv cooldown). Med `recruitPrice(game)` ville pris/label blive stående forældet, indtil noget strukturelt ændrede sig. Selectoren returnerer et tal (Object.is), så skærmen genrenderes kun, når prisen skifter. Probe 3 viser, at uden separat selector er prisen forældet, og med selectoren skifter den live.
- **Offline-opsummering:** #9's `waived`-linje bevaret uændret; `offlineSummary` kommer nu fra `useGameUi()` (typen er stadig `OfflineSummary` = `reconcile`-resultatet, som har `waived`).

### 2. `context/GameContext.tsx` (#8 mod #7) – ingen tekstkonflikt, men semantisk hul

#7 udvider `GameCtx.applyVerifiedShopCredit` med `kind?: ShopLedgerKind` (clawback/restore). #8 har indført et separat `GameActions`-interface med den gamle 3-argument-signatur. Git auto-mergede filen. Runtime virker (implementeringen tager `kind`, og `ShopSync` bruger `useGame()`), og `pnpm run typecheck` er grøn også uden rettelse (verificeret), men `useGameActions().applyVerifiedShopCredit(..., 'clawback')` giver TS2554. Rettet i `810e0b5` (signaturen i `GameActions` = #7's). Negativ kontrol: probe-filen (se probe 4) fejler med `TS2554: Expected 3 arguments, but got 4` uden rettelsen og består med den.

### 3. `pnpm-lock.yaml`

Ingen konflikt. `pnpm install --frozen-lockfile` lykkedes efter alle merges; lockfilen er **ikke** regenereret.

## Kommandoer og resultater

Postgres: isoleret instans på port 5434 (`DATABASE_URL=postgres://postgres@localhost:5434/heliumdb`). Port 5433 er ikke brugt.

| # | Kommando | Resultat |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | PASS (lockfil uændret) |
| 2 | `pnpm --filter @workspace/db run push` | PASS ("Changes applied") |
| 3 | `pnpm test --require-db` | **PASS: 23 passed, 0 failed, 1 skipped** (se nedenfor) |
| 4 | `node scripts/check-migrations.mjs` (fra #7) | PASS: "Migrations match the drizzle schema (1 up, 1 down; up is idempotent)" |
| 5 | `npx expo config --type introspect --json` (artifacts/club-empire, `EXPO_OFFLINE=1`) | PASS: 0 `*UsageDescription`-nøgler i iOS infoPlist; ingen NSLocation/NSCamera/NSMicrophone/NSPhotoLibrary; Android-permissions: READ/WRITE_EXTERNAL_STORAGE, INTERNET (ingen location/camera/record_audio). `expo-location`/`expo-image-picker` findes ikke i node_modules eller kildekode |
| 6 | `npx expo export --platform web` (`EXPO_OFFLINE=1`) | PASS: 12 statiske ruter eksporteret, ingen fejl/advarsler |
| 7 | `npx expo export --platform ios` (`EXPO_OFFLINE=1`) | PASS: Hermes-bundle 8.1 MB bygget (bekræfter at Metro kan opløse alle imports uden de fjernede native moduler) |
| 8 | `pnpm run typecheck` på merge-state **uden** integrationsrettelsen | PASS (kontrol, se konflikt 2) |
| 9 | Integrationsprober (se nedenfor) | PASS: 309 assertions + typecheck-probe PASS |

`pnpm test --require-db` i detaljer (alle kørt):

- PASS: typecheck, check:accessibility, check:adConsent, check:adPolicy, check:clock, check:engine, check:engine.rules, check:gameStore, check:ground-assets, check:grounds, check:leagueStatus, check:office-balance, check:office-map, check:offices, check:offline, check:playerIdentity, check:revenueCatProducts, check:save-compat, check:savePersistence, check:shopCredit, check:shopSync, check:softlock, shop-integration (node:test: 14 tests, 14 pass, 0 fail, 0 skipped, inkl. "payments integrity: production-only crediting, refund state machine …").
- SKIP: check:capture-office-baseline (historisk fixture-generator, nægter by design at køre på nuværende kilde).

### Golden/økonomi-checks vs. #10's hensigt

#10 har bevidst ændret baselines; det er verificeret, at de **består på den kombinerede branch** (ikke at de er uændrede):

- `check:engine`: balance-sweep giver første Division 1-sæson pr. seed `29 / - / 24 / - / - / 28` og division ved sæson 30 = `2,2,2,2,2,1` – præcis som #10's kommentar i `engine.check.ts` ("29 / - / 24 / - / - / 28 … every seed is in Division 1-2 at season 30"). lowestCash ≥ 358 for alle seeds.
- `check:office-balance` og `check:offices`: PASS med #10's migrering (fixtures gemt med 1.4/1.45 migreres til 1.3/1.35; golden-økonomi sammenlignes på de gemte værdier).
- `check:save-compat` sektion G (BALANCE_REVISION): PASS.
- `check:softlock`: PASS. Tabel: `pre-1.2 L150 age 32 D18` går i gæld (-197.607 dag 50) og kommer ud via rescue-nettet på 9 dage; med de nye defaults (`current …`) opstår gælden slet ikke i samme konstruktion (cash dag 50: 1.788.884 / 2.315.032).

### Integrationsprober (throw-away, `/var/tmp/fci-int-probes/`, ikke i repo)

Bundlet med samme esbuild-opsætning som `scripts/run-checks.mjs` og kørt med Node 22.

1. **Historiske saves:** alle 29 fixtures i `game/fixtures/historic-saves.json` (7 commits × fresh/10 min/5 sæsoner/…) indlæst med den kombinerede `parseSave`/`migrate`: 0 afvisninger. For hver: `cash` uændret, spillere (antal, id, level, department) uændret, `balanceRevision = 1`, `moneyGrowth 1.4→1.3` og `costGrowth 1.45→1.35` i 29/29, ingen `rescueRecruitAt`, stabil round-trip. Desuden sammenlignet med `parseSave` fra `origin/main` (udpakket via `git archive`): resultatet er **identisk bortset fra `balanceRevision`, `moneyGrowth` og `costGrowth`** for alle 29.
2. **Gældssikkerhedsnet med rebalanceret config** (DEFAULT_CONFIG = 1.3/1.35, nyt spil): tabsgivende klub (net -7,90/min) med cash 50 → 2 timer offline ender i [0, 50] og `waived > 0`; eksisterende gæld (-500) uddybes ikke offline; aktiv spil kan stadig gå negativt. I gæld: `rescueRecruitAvailable = true`, `recruitPrice = 0`, `act('recruit')` giver +1 spiller gratis, `rescueRecruitAt` stemples, 2. rescue blokeres af cooldown, offline-tid nulstiller ikke cooldown.
3. **gameStore-selectors mod #9's felter:** `sameIgnoringTick` holder skærm-`game` stabil når kun `activeSeconds`/`cash` ændres; `recruitPrice` på det objekt er forældet, mens `createSelection` med `recruitPrice` skifter til 0 (bekræfter løsningen i konflikt 1). Ændring af `rescueRecruitAt` (strukturelt felt) genrenderer skærmen.
4. **Typecheck-probe** (`tsc -p` med app'ens tsconfig): `useGameSelector(g => g.rescueRecruitAt)`, `g.balanceRevision`, `useGameSelector(recruitPrice)`, `useGameSelector(rescueRecruitAvailable)`, `useGameUi().offlineSummary?.waived`, `OfflineAccounting.waived` og `useGameActions().applyVerifiedShopCredit(…, 'clawback')` kompilerer. PASS.

## Fund

1. **(Eksisterende i #9, ikke introduceret af merge) Gratis rescue-knap på hovedskærmen er deaktiveret, når klubben er i gæld.** #9: `artifacts/club-empire/app/(tabs)/index.tsx:93` (`disabled={full || game.cash < cost}`); integration: `app/(tabs)/index.tsx:127-128` via `CostBtn` → `affordable(g, 0) = !(g.cash < 0)` (`game/gameViews.ts:59`). I gæld er `cost = 0`, men `cash < 0` → knappen er grå og viser "Need $… more", selvom `act('recruit')` lykkes (probe 2). Gæld er netop hovedtilfældet for rescue recruit. Delvis omvej: HUD-chippen fra `suggestions()` (`components/ui.tsx:114-119`) er altid trykbar og viser "free rescue" (når klubben ikke er kapacitetsbegrænset). Anbefaling til #9 (og skal så spejles i konfliktløsningen): `disabled={full || (cost > 0 && game.cash < cost)}`, hhv. at `CostBtn`/`affordable` behandler `cost === 0` som altid affordable. **Ikke rettet her**, da det er #9's adfærd og bør afgøres i den PR. Kun fundet ved kodelæsning + engine-probe, ikke set i kørende UI.
2. **(Ydelse, #7 + #8) `ShopSync` bruger kompatibilitets-API'et `useGame()`** (`artifacts/club-empire/components/ShopSync.tsx:30`), som returnerer hele spillet og derfor genrenderer root-komponenten hvert sekund – modsat formålet med #8. Funktionelt korrekt (effekten afhænger kun af `ready`). Anbefaling efter merge: `const { status } = useGameUi(); const { applyVerifiedShopCredit } = useGameActions();`. Ikke rettet her.
3. **(Type, #7 + #8) `GameActions.applyVerifiedShopCredit` manglede `kind`** – rettet i `810e0b5` (se konflikt 2). Den der merger #7 efter #8 bør tage samme ændring med.

## Ikke testet

- iOS-enhed/simulator, TestFlight-build, App Store-gennemgang.
- StoreKit/RevenueCat mod rigtige Apple-sandbox- eller produktionskøb (kun serverens integrationstests mod lokal Postgres og stubs).
- AdMob (rigtige annoncer, SSV mod Googles servere, ATT/UMP-dialoger på enhed).
- Visuel/manuel UI-test af hovedskærmen (rescue-knap, offline-opsummering) og måling af render-antal på enhed; kun logikprober og typecheck.
- Android-build.
- `drizzle-kit push` mod produktions-/delt database (kun isoleret lokal DB på 5434).

## Gentjek af #7

`git fetch origin claude/payments-production-integrity` kørt igen efter alle tests (07:47 UTC): head er stadig `ed01e13aa4bd52fa6bbfdf5ea16aa22d94c23862`, dvs. uændret i forhold til den testede version. Ingen ny merge eller gentest nødvendig. Hvis #7 får flere commits efter dette tidspunkt, er de **ikke** dækket af denne rapport.

---

## Runde 2 – genkørsel efter rettelser (teamleder)

**Nye PR-heads:**
- #9 `8735041`: rettelse, så rescue-knappen virker i gæld.
- #8 `fa810a5`: `affordable()` er sand for handlinger, der koster 0.
- #10 `900cd34`: #9 er merget ind.
- #7 `d4ab2fa`: løsning C og filteret på `cancel_reason`.

**Merge af #9's rettelse:** Den gav igen en konflikt i `index.tsx` mod integrationsløsningen. Den blev løst ved at beholde integrationsversionen (`CostBtn` med `disabled={full}`), fordi #8's rettede `affordable()` nu dækker en rescue til 0 i gæld.

**Kørt på `a92ee1d` mod den isolerede Postgres (port 5434):**

| Kommando | Resultat |
|---|---|
| `pnpm test --require-db` | **23 PASS, 0 FAIL, 1 SKIP** (`capture-office-baseline`, bevidst udeladt) |
| `node scripts/check-migrations.mjs` | PASS (1 up, 1 down, up er idempotent) |

**Ikke genkørt i runde 2:** `expo export`, `expo config introspect` og de ekstra prober fra runde 1. Ingen af rettelserne berører konfiguration eller save-format.

## Runde 3 – #7 med sessioner pr. domæne (`238e840`)
`pnpm test --require-db` på `cea7d5b` (port 5434): **24 PASS, 0 FAIL, 1 SKIP**. Den nye `shopSession`-check er med.
