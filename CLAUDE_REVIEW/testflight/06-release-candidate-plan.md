# 06 – Release-kandidat: sammensætning, merge, builds, gates og rollback

**Status:** kun plan. Intet er sammenflettet, bygget, uploadet eller konfigureret af en agent. SHAs er hentet med `git fetch` 2026-12-03 (efter L1-afslutningen) og skal tjekkes igen umiddelbart før merge.

## 1. Sammensætning (endelig)

| Del | Branch | Head | Indhold | Afhængighed |
|---|---|---|---|---|
| PR #6 | `claude/remove-unused-permissions` | `3f66d75` | Fjerner ubrugte iOS-tilladelser (`expo-location`, `expo-image-picker`) | – |
| PR #9 | `claude/economy-debt-safety-net` | `8735041` | Gældsnet: offline-gulv + gratis redningsrekrut | – |
| PR #8 | `claude/perf-gamecontext` | `fa810a5` | Selector-baseret GameContext (perf) | Konflikt med #9 (§2) |
| PR #10 | `claude/economy-rebalance` | `900cd34` | `moneyGrowth 1,3` / `costGrowth 1,35` + `BALANCE_REVISION` | Stacked på #9 |
| PR #7 | `claude/payments-production-integrity` | `238e840` | Server-gate, refusion/clawback, per-domæne-shop-sessioner, `cancel_reason`-filter, option C-flag | DB-migration `0001`, GameActions-rettelse `810e0b5` |
| L1 core | `claude/league-l1-core` | `878e031` | Ungdomsliga (`ls`/`lsq`), Development League med score, Ladder Playoff (2 sæsoners karantæne), `capPriority: 'merit'`, permanente holdnavne, milepæls-udbetalinger ($60 én gang pr. klub), pre-league-backup | Er **forfader** til L1 UI |
| L1 UI | `claude/league-l1-ui` | `f72b966` | Core (`878e031`, merget i `4c03ebd`) + hub, banner, afdelingskort, holdsider, Trophies, navne, playoff-/karantæne-/honour-visning, milepæls-toast, skalerbart holdoverblik, "Train <hold>" pr. hold, annoncetiming. `f72b966` (oven på `758750a`): playoff-prognosen bruger core's egne udvælgelsesregler (refaktor i `core.ts`, ny check `league-playoff-forecast`) | Core |

**Playoff-prognose-rettelsen er landet** (`f72b966`, 12-status "Ladder Playoff-prognose = core's regler"): 100 % enighed på sluttabellen, ~88 % én runde før sæsonslut, 36 PASS / 0 FAIL / 1 SKIP. Lander der en endnu nyere head, skriv SHA'en her (`________`) og kør §2.2–2.3 på den.

Reference-branches (bygges **ikke**):
- `claude/integration-candidate` (`e526567`) = main + #6 + #9 + #8 + #10 + #7 med konfliktløsning (`cf950d5`, `1179186`, `810e0b5`). 24 pass / 1 skip.
- `claude/l1-qa-candidate` (`0722ace`) = ældre L1-QA (`l1-qa.md`, på L1 UI `31ff887`). **Forældet** for L1-afslutningen.
- `claude/l1-qa-final` = endelig QA af L1. Rapport: `CLAUDE_REVIEW/test-results/l1-qa-final.md`. **Ved skrivningen var branchen ikke pushet**; dens tal og fund er derfor ikke medtaget her. Gate 1.1a kræver, at den er færdig og grøn på samme SHA som RC'ens L1-del.

**Bemærk om L1-grenenes historik:** `claude/league-l1-ui` er bygget oven på integrationskandidatens *første* runde (`e16d532`, `806ecad`, `cf950d5`, `17f8012`). Den indeholder **ikke** #7 og ikke de senere rettelser `8735041`/`fa810a5`. De kommer med i RC via PR-grenene i trin 1–5. Merge derfor aldrig L1 alene ind i main som erstatning for PR'erne.

## 2. Merge-rækkefølge og konfliktnoter

Sammenflet på en ny branch, fx `release/1.2.0-rc1`, fra `origin/main` (`cff952c`) i denne rækkefølge. **Simuleret igen 2026-12-03 med de nye heads** i en midlertidig worktree (slettet bagefter; intet pushet):

| Trin | Merge | Resultat i simulering | Handling |
|---|---|---|---|
| 1 | #6 `3f66d75` | Ren | – |
| 2 | #9 `8735041` | Ren | – |
| 3 | #8 `fa810a5` | **Konflikt** i `artifacts/club-empire/app/(tabs)/index.tsx` | Tag filen fra integrationskandidaten (`git checkout e526567 -- 'artifacts/club-empire/app/(tabs)/index.tsx'`), dvs. løsningen fra `cf950d5`/`1179186`: `const cost = useGameSelector(recruitPrice)`, `CostBtn` med `disabled={full}` (redningsrekrut virker i gæld) |
| 4 | #10 `900cd34` | Ren | – |
| 5 | #7 `238e840` | Ren tekstuelt, men **semantisk brud** | Cherry-pick `810e0b5` (`GameActions.applyVerifiedShopCredit(..., kind?: ShopLedgerKind)` i `context/GameContext.tsx`, 2+/1−). Applies rent. Uden den fejler typecheck |
| 6+7 | **L1 UI `f72b966`** (indeholder core `878e031`) | Ren (også simuleret med `758750a`) | Se §2.4 |

**Simuleret RC-tip** (kun lokalt, med `f72b966`): `pnpm run typecheck` **PASS** (alle 4 pakker). `pnpm run test:checks` **36 PASS, 0 FAIL, 1 SKIP** (inkl. `league-playoff-forecast`) (`capture-office-baseline`, by design). `pnpm test --require-db` (shop-integration mod Postgres) er **ikke** kørt i simuleringen (ingen DB i dette miljø); den er grøn på L1 UI-grenen og IC hver for sig.

**2.1 Kontrol efter merge.** `git diff e526567 <rc> -- . ':!artifacts/club-empire/game/league' ':!artifacts/club-empire/components/league' ':!CLAUDE_REVIEW'` må kun vise L1's berøringspunkter. I simuleringen: 45 filer, bl.a. `app/(tabs)/index.tsx` (2 linjer), `league.tsx`, `squad.tsx`, `app/team/[id].tsx`, `DepartmentLeague.tsx`, `TeamOverview.tsx`, `components/ui.tsx`, `GameContext.tsx`, `engine.ts`, `money.ts`, `savePersistence.ts`, `league-*.check.ts`, `adPolicy.check.ts` og det dev-only screenshot-harness (`scripts/screenshot-harness/`, ikke i app-bundlen). `adPolicy.ts`, `adState.ts` og `InterstitialPacer.tsx` skal være **uændrede** i forhold til IC (12-status punkt 9). `app.json` er uændret (`1.1.0` / `"6"`).

**2.2 Tests på RC (CI).** `pnpm test --require-db`, `pnpm run check:migrations`, `pnpm run typecheck`, `npx expo export --platform ios`. Forventet: 36 PASS, 0 FAIL, 1 SKIP (L1 UI-tal på `f72b966`). `check:adPolicy` skal udskrive idle 59→59 / 29→29 / 19→19 og busy 59→59 / 29→29 / 19→19.

**2.3 QA på RC.** `l1-qa-final.md` skal være lavet på samme L1-SHA som RC'en. Hvis L1 UI får en ny head efter QA'en (eller hvis QA er kørt på `758750a` og ikke `f72b966`: rettelsen ændrer `core.ts`), kør mindst `league-playoff-forecast`, `league-*`, `adPolicy`, `money`, `savePersistence` og migreringssuiten igen på RC-tippet.

**2.4 Core + UI: ét eller to merges? Anbefaling: ét merge af `claude/league-l1-ui`.**
- Core `878e031` er forfader til UI `f72b966`, så "core så UI" og "kun UI" giver **identisk** træ. Forskellen er kun mellemtilstanden.
- Core alene er en tilstand, der aldrig er QA'et som produkt: milepæle udbetales **uden** toast, Ladder Playoff findes uden visning, og den gamle UI viser bogstaver i stedet for navne.
- Det sikreste er derfor én PR/merge af `claude/league-l1-ui` på den QA'ede SHA. Ønsker ejeren to PR'er til review, så merge core og UI lige efter hinanden og byg **aldrig** fra mellemtilstanden.

**2.5 Kendte IC-fund, der følger med.** `ShopSync` bruger `useGame()` (hele state) og ophæver en del af #8's perf-gevinst på shop-skærmen. Ikke blokerende.

## 3. Version og build-nummer (ejeren sætter)

- `app.json` på main og i simuleret RC: `version` `1.1.0`, `ios.buildNumber` `"6"` (hardcodet, sat i `db21bb5`, 2026-12-01). Der er ingen `eas.json`. Builds laves via Replit/Expo Launch.
- Anbefaling: **1.2.0**: ny funktion (ungdomsliga), nye save-felter, ny økonomi (rebalance + milepæle).
- Build-nummer skal være højere end det højeste uploadede i App Store Connect for **alle** versioner (tjek ASC → TestFlight; sandsynligvis ≥ 7, men gæt ikke).
- Build A og B får hver sit build-nummer (fx A = n, B = n+1).
- Agenter ændrer ikke `app.json`. Ejeren gør det i én commit på RC-branchen.

## 4. Build A (staging, isoleret) → build B (release)

### Build A: kun interne testere, mod staging
- `EXPO_PUBLIC_DOMAIN=<staging-API>` (ikke `club-empire.replit.app`)
- `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX=true`
- `EXPO_PUBLIC_ADMOB_LIVE_ADS` **unset**
- `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY` = samme app-nøgle (sandbox styres af StoreKit)
- Staging-server: egen `DATABASE_URL` (ikke `neondb`), `ENABLE_APPLE_PRODUCTION_PURCHASES` unset, egen webhook-hemmelighed. Se 01 §4 og 03 §1.
- Tests: `02-testflight-tjekliste.md` (opgradering, tilladelser, økonomi, betaling, refusion) og `05-l1-iphone-tjekliste.md` (L1).

### Build B: release-kandidat mod produktion
Laves først efter Gate 2. Samme commit som A; kun build-env og build-nummer ændres.
- `EXPO_PUBLIC_DOMAIN=<produktion>`
- `EXPO_PUBLIC_ADMOB_LIVE_ADS=true`
- Strategi for `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX` ved App Review (F-01)
- R11 og R12 skal være afgjort (§9)

Røgtest på TestFlight som i 04 §4 punkt 5. Hvis koden ændres efter A (fx en anden Division 1-regel), kræver det en ny build A.

## 5. Gates

Gates og kriterier står i `04-go-no-go.md`:

- **Gate 1 (før A):** RC sammenflettet efter §2 og grøn i CI; `l1-qa-final.md` grøn på RC'ens L1-SHA; ejerbeslutningerne i §9, der ændrer kode/config (Division 1-regel, milepælsbeløb, save-grænse), er truffet *før* builden; staging isoleret.
- **Gate 2 (A godkendt):** blokerende punkter fra 02 og 05, inkl. L1–L9 i 04 §2.1.
- **Gate 3 (før B / produktionsflag):** produktions-DB-migration, produktions-webhook, R12 (ENABLE), R11, App Store-blokkere.

## 6. Rollback

| Hvad | Rollback | Note |
|---|---|---|
| **Build B på TestFlight** | Stop distribution / udløb build i ASC. Testere installerer forrige build | Saven er sikker, se næste rækker |
| **App Store-release** | Ingen "nedgradering" for brugere. Indsend hurtigt en hotfix-build med **højere** version/build-nummer (fx 1.2.1) | – |
| **Ældre builds og L1-saves** | 1.0.1, 1.1.0 og main før ligaen bevarer `ls`/`lsq` og `ls.*`-flag i `claimed` **byte-identisk** (09 §4.1, testet med de rigtige gamle motorer). 1.0.0 afviser saven uden at skrive (gælder alle 1.1+-saves, ikke ligaen) | Ingen ældre build kan fjerne ligadata |
| **Slå dele af L1 fra i en hotfix** | Config-håndtag uden save-ændring: `devSwap: 'none'` (ingen Ladder Playoff), `capPriority: 'letter'` (Division 1-regel; "top-half hold" er kun et forslag), `milestonePayouts: false` (stopper *fremtidige* udbetalinger). Hele L1: skjul UI og stop kampdage, men **bevar `ls`** | **Slet aldrig `ls`**: det mister ungdomshistorik. Pre-league-backup (`club-empire/save/v1:pre-league`) skrives én gang og overskrives aldrig |
| **Milepæls-udbetalinger** | Kan **ikke** trækkes tilbage. Udbetalte beløb bliver i kassen; flagene i `claimed` forhindrer dobbeltbetaling også efter nedgradering og tilbage | Maks $60 pr. klub |
| **Save version 3 fra en fremtidig build** | Afvises og falder tilbage til backup | Denne RC bruger stadig top-version 2 |
| **Rebalance (#10)** | Ingen tilbage-migrering. Økonomien bliver på 1,3/1,35 | Kan ikke rulles tilbage pr. bruger |
| **Server (#7)** | Rul API-deploy tilbage. Migration `0001` rulles tilbage efter `payments-migration-runbook.md`. Slå **ikke** `ENABLE_APPLE_PRODUCTION_PURCHASES` fra som "rollback" uden ejerbeslutning, hvis produktion allerede accepterer køb | Gaten styrer sandbox-kreditering, ikke rigtige køb |
| **Staging** | Slet staging-DB/-wallets frit | Ingen produktionsdata |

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

**Status ved L1-afslutningen:** "Load test save" (punkt 2) er stadig **ikke implementeret**. Om den skal bygges før build A, er en ejerbeslutning (§9). Uden den er 05 §6 (Ladder Playoff over flere sæsoner), §7.6 og §15 kun mulige organisk eller via Xcode Replace Container.

## 8. Kun ejeren

- Godkende og merge PR'erne (#6, #9, #8, #10, #7) og L1-grenen, eller godkende RC-branchen. Tilføje `app.json` version/build-nummer.
- Opsætte staging-API og -DB, webhook-hemmelighed og RevenueCat sandbox-webhook (03).
- Sætte build-env i Replit/Expo Launch for A og B. Bygge og uploade. Styre TestFlight-grupper (kun interne).
- Køre migration `0001` på produktion og sætte produktions-webhook/-hemmelighed.
- Træffe beslutningerne i §9.
- Sign-off på alle tre gates (04 §5).

## 9. Ventende ejerbeslutninger

| # | Beslutning | Muligheder | Anbefaling / konsekvens | Skal afgøres før |
|---|---|---|---|---|
| D1 | **Division 1-prioritet** (15) | `'merit'` (nu, default) · forslaget **"top-half hold"** (ikke implementeret, én linje + config) · `'letter'` (gammel regel) | 'merit': færrest blokerede mestre (14 %), men klubbens Division 1-hold skifter i ~50 % af sæsonerne (ping-pong). Top-half: halverer skift, 39 % blokeret. Letter: stabilt, 53 % blokeret. Alle er config uden save-ændring | Gate 1 (ændring = ny kode + QA før build A) |
| D2 | **Balance-sweep re-baseline** (14 §3.1) | Accepter "mindst 2 af 6 seeds når Division 1" (før 3 af 6) eller ej | 48-seed-måling: 12/48 → 9/48, inden for usikkerheden (±3). Median 29 stadig i 20–30 | Gate 1 |
| D3 | **Tidlige $15 milepæle** (14 §2) | Behold $5/$10/$20/$25 · sænk de tidlige · udbetal senere | De første $15 kommer efter 5 min, når klubben har ~$44 (+34 %). Beløbene er markeret *provisional* | Gate 1 |
| D4 | **Stress-save-grænse 200 → 220 KB** (09 §12) | Accepter · kræv tuple-karrierer (sparer 28–32 KB) | 60 hold × 1.000 t med churn = 207 KB `ls`. Ikke nåbart i normal økonomi | Gate 1 |
| D5 | **R11:** legacy-shop-session adopteres af build A's staging-domæne | Accepter for interne testenheder · begræns adoption til produktions-origin i #7 før A | Kun testenheder rammes; gammel produktions-wallet bliver forældreløs (01 R11) | Gate 1 (hvis kodeændring) / Gate 3 |
| D6 | **R12:** `ENABLE_APPLE_PRODUCTION_PURCHASES=true` vs. kravet om bekræftet rigtig refusions-event | Slå til før build B · vent på rigtig refusion (så må ingen produktionsdomæne-build til TestFlight) | Uden ENABLE krediterer TestFlight-sandbox-køb produktions-DB (R2) | Gate 3 |
| D7 | **"Load test save"** (dev-only/staging-only import, §7.3) | Byg før A · undlad (05 §6/§15 delvist N/A) | Ikke implementeret. Kræver CI-tjek, så flaget aldrig er i build B | Gate 1 |
| D8 | **Merge af PR #7** | Godkend merge · vent | Ejeren har godkendt retningen, men sagt "må ikke merges endnu". RC kan ikke laves uden #7 i den nuværende plan | Gate 1 |
| D9 | **Annoncetiming** (12-status "Annoncetiming") | Bekræft den foreløbige accept · kræv paritet | Samme antal annoncer; +1 s pr. annonce for inaktiv spiller, op til 40 s for en aktiv spiller | Gate 2 (efter iPhone-test 05 §11) |
| D10 | Version **1.2.0** og build-numre | – | §3 | Gate 1 |
