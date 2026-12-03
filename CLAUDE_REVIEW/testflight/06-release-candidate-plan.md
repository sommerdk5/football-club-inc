# 06 – Release-kandidat: sammensætning, merge, builds, gates og rollback

**Status:** kun plan. Intet er sammenflettet, bygget, uploadet eller konfigureret af en agent. Alle SHAs er fra 2026-12-03 og skal tjekkes igen før merge.

## 1. Sammensætning

| Del | Branch | Head | Indhold | Afhængighed |
|---|---|---|---|---|
| PR #6 | `claude/remove-unused-permissions` | `3f66d75` | Fjerner ubrugte iOS-tilladelser | – |
| PR #9 | `claude/economy-debt-safety-net` | `8735041` | Gældsnet / redningsrekrut | – |
| PR #8 | `claude/perf-gamecontext` | `fa810a5` | Selector-baseret GameContext (perf) | Konflikt med #9 (§2) |
| PR #10 | `claude/economy-rebalance` | `900cd34` | BALANCE_REVISION 1,3/1,35 | #9 |
| PR #7 | `claude/payments-production-integrity` | `238e840` | Server-gate, per-domæne-sessioner, `cancel_reason`-filter, option C-flag, clawback | DB-migration `0001` |
| L1 core | `claude/league-l1-core` | `4b5d8cd` | `ls`/`lsq` i save, kampdage, migrering, pre-league-backup | Efter #10 (økonomi) |
| L1 UI | `claude/league-l1-ui` | `3fe5be6` | Hub, banner, afdelingskort, holdsider, Trophies + QA-rettelser | L1 core |

Reference-branches (bygges **ikke**):
- `claude/integration-candidate` (`e526567`) = main + #6 + #9 + #8 + #10 + #7 med konfliktløsning. `pnpm test`: 24 pass / 1 skip.
- `claude/l1-qa-candidate` (`0722ace`) = QA-kandidat for L1 (`CLAUDE_REVIEW/test-results/l1-qa.md`). Den mangler UI-QA-rettelserne i `3fe5be6` (§2.3).

## 2. Merge-rækkefølge og konfliktnoter

Sammenflet på en ny branch, fx `release/1.2.0-rc1`, fra `origin/main` (`cff952c`) i denne rækkefølge. Rækkefølgen er simuleret med `git merge` i en midlertidig worktree, som er slettet igen.

| Trin | Merge | Resultat i simulering | Handling |
|---|---|---|---|
| 1 | #6 | Ren | – |
| 2 | #9 | Ren | – |
| 3 | #8 | **Konflikt** i `artifacts/club-empire/app/(tabs)/index.tsx` | Brug løsningen fra `claude/integration-candidate`: `cf950d5` (`const cost = useGameSelector(recruitPrice)`, `CostBtn` med `disabled={full}`). Behold IC-versionen ved #9-re-merge (`1179186`). Simulering: at tage IC-filen giver ren build |
| 4 | #10 | Ren | – |
| 5 | #7 | Ren tekstuelt, men **semantisk brud** | Tag `810e0b5` fra IC med: `applyVerifiedShopCredit(transactionId, productId, cashAmount, kind?: ShopLedgerKind)` i `GameActions`. Uden den fejler typecheck |
| 6 | L1 core | Ren | – |
| 7 | L1 UI | Ren | – |

**2.1 Kontrol efter merge.** Kør `git diff claude/integration-candidate <rc> -- . ':!artifacts/club-empire/game/league' ':!artifacts/club-empire/components/league'`. Ud over L1 skal den kun vise L1's berøringspunkter (`GameContext`, `adPolicy`/`adState`/`InterstitialPacer`, `money.ts`, `savePersistence.ts`, `index.tsx`/`squad.tsx`/`league.tsx`).

**2.2 Tests på RC.** Kør `pnpm test --require-db`, `pnpm run check:migrations`, `pnpm run typecheck` og L1-checks (`league-*`, `adPolicy.check`, `money.check`).

**2.3 QA skal køres igen på RC.** `l1-qa.md` er lavet på `0722ace`. Simuleret RC-tip adskiller sig fra QA-kandidaten med `3fe5be6` i 15 filer, bl.a.:
- `adPolicy`/`InterstitialPacer`/`adState` (annonceregel ændret)
- `league/core.ts`, `migrate.ts`, `views.ts`
- `savePersistence.ts`, `money.ts`, `GameContext`

QA-suiten (migrering 43/43, annoncefrekvens 13/13, performance, korrupte saves) skal derfor køres igen på RC før Gate 1.

**2.4 Kendte IC-fund, der følger med.** `ShopSync` bruger `useGame()` (hele state), hvilket ophæver en del af #8's perf-gevinst på shop-skærmen. Det er ikke blokerende, men noteres.

## 3. Version og build-nummer (ejeren sætter)

- `app.json` på main: `version` `1.1.0`, `ios.buildNumber` `"6"` (hardcodet). Der er ingen `eas.json`. Builds laves via Replit/Expo Launch.
- Anbefaling: **1.2.0**, fordi L1 er en ny funktion og et nyt save-felt. Build-nummer skal være højere end det højeste uploadede i App Store Connect for **alle** versioner (tjek ASC → TestFlight).
- Build A og B får hver sit build-nummer (fx A = n, B = n+1). De må ikke dele nummer.
- Agenter ændrer ikke `app.json`. Ejeren gør det i én commit på RC-branchen.

## 4. Build A (staging, isoleret) → build B (release)

### Build A: kun interne testere, mod staging
- `EXPO_PUBLIC_DOMAIN=<staging-API>` (ikke `club-empire.replit.app`)
- `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX=true`
- `EXPO_PUBLIC_ADMOB_LIVE_ADS` **unset**
- `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY` = samme app-nøgle (sandbox styres af StoreKit)
- Staging-server: egen `DATABASE_URL` (ikke `neondb`), `ENABLE_APPLE_PRODUCTION_PURCHASES` unset, egen webhook-hemmelighed. Se 01 §4 og 03 §1.
- Tests:
  - `02-testflight-tjekliste.md` (opgradering, tilladelser, økonomi, betaling, refusion)
  - `05-l1-iphone-tjekliste.md` (L1)

### Build B: release-kandidat mod produktion
Laves først efter Gate 2. Samme commit som A; kun build-env og build-nummer ændres.
- `EXPO_PUBLIC_DOMAIN=<produktion>`
- `EXPO_PUBLIC_ADMOB_LIVE_ADS=true`
- Strategi for `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX` ved App Review (F-01)

Røgtest på TestFlight som i 04 §4 punkt 5. Hvis koden skal ændres efter A, kræver det en ny build A.

## 5. Gates

Gates og kriterier står i `04-go-no-go.md`:

- **Gate 1 (før A):**
  - RC er sammenflettet efter §2 og er grøn i CI
  - QA er kørt igen på RC
  - staging er isoleret
- **Gate 2 (A godkendt):** blokerende punkter fra 02 og 05, inkl. L1-punkterne L1–L7.
- **Gate 3 (før B / produktionsflag):**
  - produktions-DB-migration
  - produktions-webhook
  - ENABLE-beslutning (R12)
  - R11-håndtering
  - App Store-blokkere

## 6. Rollback

| Hvad | Rollback | Note |
|---|---|---|
| **Build B på TestFlight** | Stop distribution / udløb build i ASC. Testere installerer forrige build | Saven er sikker, se næste række |
| **App Store-release** | Ingen "nedgradering" for brugere. Indsend hurtigt en build fra forrige commit med **højere** build-nummer (fx 1.2.1) | Forrige commit skal kunne læse L1-saves: det kan den (ukendte nøgler bevares) |
| **L1 i saven** | Gamle builds bevarer `ls`/`lsq` som ukendte nøgler. Ligaen står stille og fortsætter uden indhentning, når L1 kommer igen (`09-migrationssikkerhed.md` §4, `05` §14). **Slet aldrig `ls`** i en hotfix, da det mister ungdomshistorik. Pre-league-backup (`club-empire/save/v1:pre-league`) skrives én gang og overskrives aldrig | En hotfix, der vil slå L1 fra, skal skjule UI'en og stoppe kampdage, men bevare `ls` |
| **Save version 3 fra en fremtidig build** | Afvises og falder tilbage til backup | Ingen ændring til top-version i denne RC (version 2) |
| **Rebalance (#10)** | Ingen tilbage-migrering. Økonomien bliver på 1,3/1,35 | Kan ikke rulles tilbage pr. bruger |
| **Server (#7)** | Ved fejl: rul API-deploy tilbage. Migration `0001` rulles tilbage efter `payments-migration-runbook.md`. Slå **ikke** `ENABLE_APPLE_PRODUCTION_PURCHASES` fra som "rollback", hvis produktion allerede accepterer køb, uden ejerbeslutning | Gaten styrer sandbox-kreditering, ikke rigtige køb |
| **Staging** | Slet staging-DB/-wallets frit. Der er ingen produktionsdata | – |

## 7. Syntetiske testsaves (early, 10 t, 1.000 t, 60 hold) uden at røre produktion

### 7.1 Hvad der findes
- **Generatorer (kun Node/dev):**
  - `artifacts/club-empire/scripts/screenshot-harness/saves.ts` med scenarierne early / mid (~10 t) / walkover / large (40–60 hold) / swap. Den bygger på `game/league/testSupport.ts` (`clubWith(seed, counts, opts)`, `playActive`) med faste seeds og fiktive navne.
  - `game/sim.ts` (`autopilot`, `simulateSeasonsCarry`) til lange forløb.
  - `game/fixtures/generate-historic-saves.mjs` til gamle save-formater.
- QA's 1.000 t-saves blev lavet midlertidigt i `/var/tmp` og er **ikke** committet. **Der findes ingen 1.000 t-save i repoet.**

### 7.2 Hvad der ikke findes
- **Der er ingen importvej på enheden.** Dev-panelerne under More findes kun med `__DEV__`. Ingen af dem kan importere en save (ingen clipboard- eller fil-import). En TestFlight-build (Release) kan derfor **ikke** indlæse en syntetisk save i dag.
- Den eneste vej uden kodeændring er en **dev-signeret** Release-build, der installeres via Xcode. Her kan man bruge Xcode → Devices and Simulators → app → Download/Replace Container og lægge saven i AsyncStorage-filerne. Det virker **ikke** for TestFlight-builds og kræver Mac + Xcode + ejerens signering.

### 7.3 Forslag (ikke implementeret)

**1. Generator-script.** For eksempel `artifacts/club-empire/scripts/test-saves/generate.ts`, som skriver JSON til en lokal mappe og aldrig til et API:
- `early.json`: ny klub + 3 kampdage
- `10h.json`: `playActive` 36.000 s med `autopilot`
- `1000h.json`: 12.000 × 300 s med `autopilot` (typisk ~128 KB)
- `60teams.json`: `clubWith` som harness'ens "large" (~256 KB)

Krav til scriptet:
- faste seeds og fiktive navne
- `parseSave` round-trip-tjek
- størrelsen udskrives

Saves committes ikke, eller kun små saves under `fixtures/`.

**2. Import kun i staging-build.** Et build-flag, fx `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT=true`, som kun sættes for build A. Det gater More → "Load test save":
- Indsæt JSON i en almindelig RN `TextInput`. Det kræver ingen ny afhængighed og ingen ny tilladelse.
- Kør `parseSave`.
- Tag backup af den nuværende save til `:backup`.
- Kræv StoreKit-miljø `sandbox`.
- Skriv ikke til wallet og shop-session.

Flaget må **aldrig** være sat i build B. Tilføj et CI-/release-tjek, der fejler, hvis flaget er i release-env.

**3. Overførsel.** Send JSON til test-iPhonen via AirDrop/Noter, kopiér, og indsæt i feltet. Saves indeholder ingen persondata og ingen wallet-id.

Indtil 2 er bygget, er `05` §15 (1.000 t / 60 hold) kun mulig med Xcode Replace Container eller med organisk spil (early/10 t).

## 8. Kun ejeren

- Godkende og merge PR'erne og RC-branchen. Tilføje `app.json` version/build-nummer.
- Opsætte staging-API og -DB, webhook-hemmelighed og RevenueCat sandbox-webhook (03).
- Sætte build-env i Replit/Expo Launch for A og B. Bygge og uploade. Styre TestFlight-grupper (kun interne).
- Køre migration `0001` på produktion og sætte produktions-webhook/-hemmelighed.
- Beslutte `ENABLE_APPLE_PRODUCTION_PURCHASES` (R12): `docs/revenuecat-event-verification.md` siger, at flaget ikke må slås til, før en rigtig refusions-event er bekræftet.
- Beslutte R11 (legacy-session-adoption) før B.
- Beslutte `EXPO_PUBLIC_ADMOB_LIVE_ADS` og App Review-sandbox-strategien (F-01).
- Beslutte, om milepæls-udbetalinger (L10) og Ladder Playoff skal med. De er **ikke** i RC.
- Sign-off på alle tre gates.
