# 06 – Release-kandidat: sammensætning, merge, builds, gates og rollback

**Status:** RC sammenflettet 2026-12-03 på `claude/release-candidate-1.2.0` (kode-tip `3286fa6`, se §10 og `CLAUDE_REVIEW/test-results/rc-1.2.0-qa.md`). Intet er bygget, uploadet, merget til main eller konfigureret i produktion. §1–§2 nedenfor er den oprindelige plan (heads før de endelige rettelser); de endelige SHA'er står i §10.

**Relaterede dokumenter (runde 3):** `10-github-til-replit.md` (RC-commit ind i Replit uden at røre produktionen) · `11-database-backup-migration-rollback.md` (produktions-DB: backup, migration `0001`, rollback) · `12-build6-kilde.md` (D13: hvilken kilde build 6 er bygget fra) · `13-build-a-forberedelse.md` (build A mod staging, build-nummer, "Load test save"). Endelige SHA'er føres i §10.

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
- `claude/l1-qa-final` (`ef8890d`) = endelig QA af L1 på kandidaten `f0b2dda` (= IC `e526567` + L1 UI `f72b966`). Rapport: `CLAUDE_REVIEW/test-results/l1-qa-final.md`: 38 PASS / 0 FAIL / 1 SKIP, migrationer "1 up, 1 down; up is idempotent", ingen kritiske/høje fund. Gate 1.1a kræver, at den er grøn på samme SHA som RC'ens L1-del. Ændrer L1-rettelserne `f72b966`, skal QA genkøres (§2.3).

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
- **Opdateret 2026-12-03:** På ejerens anvisning (D10) er `version` `1.2.0` og `ios.buildNumber` `"7"` sat på RC-branchen i `f25fce5` (samme mønster som `db21bb5`; intet andet i `app.json` ændret). Build B får `"8"` i en ny commit ved Gate 3.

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
| D5 | **R11:** legacy-shop-session adopteres af build A's staging-domæne | **IMPLEMENTERET i PR #7 `3b36889`** (`d57d005`: den gamle session adopteres kun af produktions-origin; per-domæne-sessioner) | RC-QA (`rc-1.2.0-qa.md`, kørt mod isoleret Postgres): shop-integration `shopSessionDomains` 5/5 PASS (1.1.0 → staging A → produktion B beholder produktions-wallet; prod ↔ staging-rundture, én wallet pr. domæne; stores skrevet af `238e840` repareres; 401 udskifter kun domænets session; korrupt store/reinstall) + `check:shopSession` PASS | ~~Gate 1~~ **Løst i kode**; skal stadig ses på enhed i build A (02) |
| D6 | **R12:** sandbox → refusioner → produktionsaktivering | **IMPLEMENTERET i PR #7 `3b36889`**: fem uafhængige kontakter (ENABLE-flag, produktions-webhook-hemmelighed, ejerens aktiveringspost via `scripts/shop-activation.mjs`, verificeret produktions-TEST-webhook, app-version ≥ min) + isoleret sandbox-testøkonomi (F-01) | RC-QA: shop-integration test 14 (F-01), 19 (alle 5 kontakter kræves; 1.1.0 afvises før betaling), 20, 21 (aktiveringsscript), 28 (R12 trin 1) PASS; `scripts/qa/legacy-110-run.mjs` 12/12 PASS (1.1.0-klientkode fra `cff952c`/`420e210` mod RC-serveren); rigtig refusions-event fra Apple/RevenueCat **ikke kørt** (kræver ejer) | Gate 3 (ejeren aktiverer; rækkefølge: sandbox → refusion verificeret → aktivering) |
| D7 | **"Load test save"** (dev-only/staging-only import, §7.3) | Byg før A · undlad (05 §6/§15 delvist N/A) | **IMPLEMENTERET** (`claude/test-save-loader`, i RC). CI-/build-guard tilføjet 2026-12-03 (`a661c97`, QA L1 rettet): flaget i et EAS-build med anden profil end `staging-a` eller med produktionsdomænet fejler; 0 feature-strenge i produktions-export | Gate 1 |
| D8 | **Merge af PR #7** | Godkend merge · vent | Ejeren har godkendt retningen, men sagt "må ikke merges endnu". RC kan ikke laves uden #7 i den nuværende plan | Gate 1 |
| D9 | **Annoncetiming** (12-status "Annoncetiming") | Bekræft den foreløbige accept · kræv paritet | Samme antal annoncer; +1 s pr. annonce for inaktiv spiller, op til 40 s for en aktiv spiller | Gate 2 (efter iPhone-test 05 §11) |
| D10 | Version **1.2.0** og build-numre | – | **AFGJORT 2026-12-03:** `1.2.0`, build A = **7** (sat i `app.json` på RC-branchen), build B = 8 senere. Seneste ASC-upload er 1.1.0 build 6 (2026-12-01 21:13 UTC) | ~~Gate 1~~ Løst |
| D13 | Kilde til build 6 (12) | – | **AFGJORT 2026-12-03:** build 6 = klientkoden i `420e210` (publiceret 21:03 UTC; upload 21:13 UTC; næste publish `9201d9d` kl. 21:57 UTC kom efter uploaden, og `420e210..9201d9d` ændrer kun `artifacts/api-server/src/routes/shop.ts` + dens test, så iOS-klienten i build 6 er identisk uanset hvad) | Løst |
| M1 | 1.1.0-brugere får ingen opdateringsopfordring (QA M1) | Acceptér · kommunikér opdatering | **AFGJORT af ejeren 2026-12-03:** 1.1.0 har kun én bruger (ejeren); M1 accepteres – 1.1.0 viser fortsat "Live purchases are paused", ingen opdateringsopfordring | Løst |
| RC | RevenueCat-dashboard (14 §2/§3) | – | **Verificeret af ejeren 2026-12-03 (kun læst):** Transfer to new App User ID, ingen separat sandbox-adfærd, Sandbox testing access = Anybody → 14 §2.1/§2.2 GO. Sandbox-webhook "Club Empire development sandbox purchases" aktiv mod produktions-API'et (4 events, **uden Transfer**). Production-webhook "Football Club Inc. – Production" **findes allerede**, aktiv, `/api/shop/webhook/revenuecat/production`, Production only, 4 events, **uden Transfer**, Authorization sat, HMAC fra, 0 leveringer. Den kan ikke alene aktivere køb (øvrige kontakter fra). **Obligatorisk ved 1.2.0-serverens deployment (ejergodkendelse): slå Transfer til på begge** (14 §3.2a); ved aktivering verificeres (ikke oprettes) Production-webhooken (14 §7.1) | Gate 3 |

## 10. Endelig RC – commits og konfiguration

**Ejerbeslutninger (runde 3):** Merge-rækkefølgen er #6 → #9 → #8 → #10 → #7 → samlet L1 (`claude/league-l1-ui`), plus `claude/test-save-loader` til "Load test save" kun i build A (13 §6). Version **1.2.0** (D10). Build-nummeret skal være højere end det højeste i App Store Connect. D13: ejeren tjekker upload-tiden for build 6 (12).
**Opdateret 2026-12-03 (runde 4):** D10 og D13 er afgjort, M1 er accepteret, RevenueCat-dashboardet er verificeret (se §9 og nedenfor). QA-fund L1 (test-save-gaten) er rettet. `app.json` = `1.2.0` / build `7`. Ny EAS-profil `staging-a` til build A (`15-build-a-klar.md`).
**Opdateret 2026-12-03 af RC-integratoren:** RC er sammenflettet på `claude/release-candidate-1.2.0` med de endelige heads nedenfor, og §2.1–2.3 er kørt igen (`CLAUDE_REVIEW/test-results/rc-1.2.0-qa.md`). Rækker markeret **VENTER** kræver ejeren.

Fulde 40-tegns SHA'er, tjekket med `git ls-remote origin` umiddelbart før hvert merge.

| # | Del | Branch / kilde | Endelig kilde-SHA (fuld) | RC-commit på `claude/release-candidate-1.2.0` | Status | Tjek |
|---|---|---|---|---|---|---|
| 0 | Base | `main` | `cff952c283308b3977b9158bc901e332df73dc97` | (base) | Merget | `git ls-remote` 2026-12-03 |
| 1 | PR #6 | `claude/remove-unused-permissions` | `3f66d7576cc392010f702c259bd97a4dbb8d2fd9` | `44bf42f3324f30f13a2c615ffbb86d6feca701b7` | Merget, ren | træ = IC `e16d532`; typecheck PASS |
| 2 | PR #9 | `claude/economy-debt-safety-net` | `8735041cf78f5bf8d4444526d2c69176a753dbde` | `a0138d97a58f41cf959ef06b2a46ff879fe64af3` | Merget, ren | typecheck PASS |
| 3 | PR #8 | `claude/perf-gamecontext` | `fa810a5e8720f4d4384f668dc5bb5f1ec2fd9acc` | `6496b50b1ab2f9c9e00eb4fee810cca3b0d8fd4e` | Merget, **konflikt** i `app/(tabs)/index.tsx` | fil byte-identisk med IC-løsningen `1009720`; typecheck PASS |
| 4 | PR #10 | `claude/economy-rebalance` | `900cd34e3d4d437255570099e946f07af90d8a7d` | `f887c41c342cc937bbeb4481a2eb3ae5307846ec` | Merget, ren | træ = IC `813a9a8` uden #7; typecheck PASS |
| 5 | PR #7 | `claude/payments-production-integrity` | `3b368899ef30b8c591f066152dd1742a913aa223` (indeholder session-adskillelse `d57d005` og fase 2) | `ac520d3ee9ca7791c6d8088e7c78b4cfe7e7476` | Merget, ren | ny migration **0002** (se nedenfor) |
| 5a | Typefix | `cherry-pick -x 810e0b5` | `810e0b56134efd8f048dc829f7cf963aef19ddb6` | `afd9672e5fb2a8fcbe3da4de764376af32a89418` | Stadig nødvendig; til stede | kode-træ = IC `e526567` + `238e840..3b36889`; typecheck PASS |
| 6 | L1 (core + UI) | `claude/league-l1-ui` | `e15ee92ba12b7b16a6186612db862cfb01068673` (1.2.0 RC-rettelser oven på `f72b966`) | `69841e879adc1cbea7d967cc8ab5a7dccf3a5f5d` | Merget, ren | træ = `f0b2dda` + #7-delta + L1-delta; QA genkørt (`rc-1.2.0-qa.md`) |
| 7 | "Load test save" | `claude/test-save-loader` | `5d3431dbaa94ec7eb2a9cfcc2a62820015ffd047` | `3286fa6b756cadc2205025981428e09b325753cc` | Merget, ren (variant: flag i build A, aldrig i B) | typecheck PASS; bundle-tjek §7 i QA-rapporten |
| 7a | "Load test save" L1-rettelse (domænenormalisering + release-guard) | `claude/test-save-loader` | `a661c97b21aca1c57468e7b4149180ea67f5ff47` | `c6a1aef922db69c58f29f6af2ee4f638c6edb809` (`--no-ff`) | Merget, ren | QA-fund L1 **rettet** (09 §3.6); se testresultater runde 4 nedenfor |
| 7b | Build A-forberedelse | RC-branchen | – | `f25fce5d1b5602872715516632883cc818e98054` | Committet | `app.json` 1.2.0 / build **7** (D10); ny `eas.json` med kun profilen `staging-a` (pladsholder-domæne → build fejler med vilje, til ejeren giver staging-domænet); `15-build-a-klar.md` |
| 8 | **RC kode-tip** | `claude/release-candidate-1.2.0` | – | **`f25fce5d1b5602872715516632883cc818e98054`** (før: `3286fa6`) | Testet (runde 4) | se "Testresultater runde 4" nedenfor |
| 8a | **RC head** | samme branch | – | docs-commit'en oven på `f25fce5` (06, 14, 15, QA-rapportens L1-status; `git rev-parse origin/claude/release-candidate-1.2.0`) | Pushet | `git diff --stat f25fce5 <head>` = kun `CLAUDE_REVIEW/` |
| 9 | QA-rapport | `CLAUDE_REVIEW/test-results/rc-1.2.0-qa.md` | – | på RC head | **Grøn**: 40/0/1, shop 28/28, migrationer PASS | erstatter `l1-qa-final` (`ef8890d`) for RC'en |
| 10 | **Build A SHA** | RC-tip med `app.json` 1.2.0 / **7** + commit med staging-domænet i `eas.json` (`staging-a`) | – | – | VENTER (ejer: staging-domæne, 15 §2) | `git diff --stat f25fce5 <A>` = kun `artifacts/club-empire/eas.json` (1 linje) |
| 11 | **Build B SHA** | Build A + `app.json` buildNumber **8** | – | – | VENTER (Gate 3) | `git diff --stat <A> <B>` = kun app.json |

**Migrationer i RC (siden main/PROD_SHA):** `lib/db/migrations/0001_shop_refund_adjustments` og `0002_wallet_environment_ownership_activation` (begge additive, idempotente, med down). Verificeret på RC-kode-tip mod isoleret Postgres 16 (port 5438): `scripts/check-migrations.mjs` → "2 up, 2 down; up is idempotent"; `scripts/qa/migrations-rc.mjs` fra main's schema **med data**: up → down → up → up → down → down → up, 13/13 PASS (schema = drizzle push, backfill korrekt og idempotent, eksisterende rækker uændrede). Produktion: kør 0001 og derefter 0002 efter runbook'en (11), **før** API'et fra RC deployes.

**Build-env (klient, inlines ved build):**

| Variabel | Build A (staging, interne testere) | Offentlig build B |
|---|---|---|
| `EXPO_PUBLIC_DOMAIN` | staging-vært (aldrig `club-empire.replit.app`), uden `https://` | `club-empire.replit.app` |
| `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT` | `true` (Load test save) | **unset** (bundle-tjek: 0 feature-strenge) |
| `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX` | `true` | efter F-01-strategi (sandbox-køb går til isoleret testøkonomi) |
| `EXPO_PUBLIC_ADMOB_LIVE_ADS` | unset | `true` (kun med ejergodkendelse) |
| `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY` | app-nøglen | app-nøglen |
| `EXPO_PUBLIC_REVENUECAT_TEST_API_KEY` | unset (kun dev) | unset |

**Server-env / DB (API):**

| | Staging (build A) | Produktion (build B) |
|---|---|---|
| `DATABASE_URL` | egen staging-DB | produktion (migreret 0001+0002) |
| `REVENUECAT_WEBHOOK_SECRET` | staging-hemmelighed | sandbox-/generisk webhook-hemmelighed |
| `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` | unset | sat (kontakt 2) |
| `ENABLE_APPLE_PRODUCTION_PURCHASES` | unset | `true` (kontakt 1) først ved Gate 3 |
| aktiveringspost (`scripts/shop-activation.mjs activate --min-version 1.2.0`) | ingen | kontakt 3, ejeren, efter verificeret produktions-TEST-webhook (kontakt 4); kontakt 5 = app-version ≥ 1.2.0 |
| `SANDBOX_TEST_ECONOMY` | default (til) | default (til); `off` pauser sandbox-køb |

**Testresultater runde 4 på RC kode-tip `f25fce5`** (efter L1-rettelsen og build A-config): se `rc-1.2.0-qa.md` §11.

**Testresultater på RC kode-tip `3286fa6`** (detaljer i `rc-1.2.0-qa.md`): typecheck efter hvert af 7 merge-trin PASS · `pnpm test --require-db` 40 PASS / 0 FAIL / 1 SKIP (shop-integration 28/28) · migrationscheck PASS + 13/13 · `expo export` iOS + web PASS · L1-regression (økonomi præcis +$60, annonceantal 59/29/19 uændret, saves/korruption, 1.1.0-saves, ældre builds, navne, playoff-prognose, budget-selvtest) PASS · 1.1.0-klient mod RC (426) 12/12 PASS · screenshots 36/36, 0 konsolfejl. Ingen Blocker/High. Ikke kørt: iPhone, TestFlight, rigtig StoreKit/RevenueCat/AdMob/refusion.

**Konfiguration (udfyldes af ejeren):**

| Felt | Værdi | Kilde / status |
|---|---|---|
| Højeste build-nummer i ASC (alle versioner), M | **6** (1.1.0 build 6, uploadet 2026-12-01 22:13 dansk tid = 21:13 UTC; ejeren) | ASC → TestFlight (13 §3) |
| Build A: version / build | `1.2.0` / **`7`** | sat i `artifacts/club-empire/app.json` (`expo.version`, `expo.ios.buildNumber`) i `f25fce5`. EAS læser kun herfra (`appVersionSource: local`, ingen autoIncrement) |
| Build B: version / build | `1.2.0` / **`8`** | ny `app.json`-commit ved Gate 3 |
| Build 6: kilde (D13) | **`420e210`** (klientkode; AFGJORT) | Publiceret 21:03 UTC, upload 21:13 UTC. Næste publish `9201d9d` 21:57 UTC kom efter uploaden; `420e210..9201d9d` ændrer kun `artifacts/api-server/src/routes/shop.ts` + dens test, så iOS-klienten i build 6 er identisk uanset hvad (12 §4: H1) |
| Produktionens publicerede checkpoint (PROD_SHA) | sandsynligvis `72d8c667fb7092efd26aaf78ac377bb0616828b4` | Tjek i Replit → Deployments og med `curl …/api/shop/ads/status` → 401 (10 §1.4) |
| Nye DB-migrationer siden PROD_SHA | `0001_shop_refund_adjustments` + `0002_wallet_environment_ownership_activation` (begge PR #7 `3b36889`) | 11 §0. Verificeret i RC-QA (up/down/up, idempotent) |
| Staging-vært (`EXPO_PUBLIC_DOMAIN` i A) | `____` (aldrig `club-empire.replit.app`) | staging-Repl'ets Deployments (13 §2) |
| Staging-DB-vært ≠ produktionens | ☐ | 10 §2.1, 11 §8 |
| "Load test save"-flagets navn / variant | `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT` / koden er i RC; flaget kun i build A | 13 §6, 09-load-test-save.md |
| Byggevej | Build A **med** Load test save: `eas build --platform ios --profile staging-a --non-interactive --freeze-credentials` fra ejerens Windows-PC (18 trin 9; kør ikke før godkendelse). Launch med flaget fejler med vilje (guard). Build B: **åben** – Launch fra produktions-Repl'et (som før) eller EAS med en ny `production`-profil (se "Build B-option" nedenfor) | `eas.json` findes nu på RC (kun `staging-a`); 13 §4 |
| **iOS-signering (EAS)** | **Ejerens eget "Apple Distribution"-certifikat** (egen nøgle, lavet på Windows 2026-12-03) + **ny** App Store-profil for `dk.asstudio.footballclubinc`, uploadet til `kimsommers-team` / `football-club-inc`, begge "Valid". De 3 gamle "iOS Distribution" (Replit) urørte, intet tilbagekaldt. Push Key og ASC API Key sprunget over. "Team: None" ved certifikatet = **ikke blokerende** (verificeret i `eas-cli` 27.11.0, 19 §9.1) | Ejerens oplysning 2026-12-03. **Mangler:** ejerens tjek, at profilen indeholder det nye certifikat og begge er knyttet til appen (18 trin 8, 19 §9.3) |
| Upload til TestFlight (build A) | Anbefalet: `eas submit … --id <build-ID>` med app-specifik adgangskode (`EXPO_APPLE_APP_SPECIFIC_PASSWORD`); alternativ: ASC API-nøgle (ændring hos Apple, ejerens ja) | 18 trin 10. VENTER (ejerens valg) |
| RevenueCat-dashboard | Verificeret af ejeren 2026-12-03 (§9 "RC"): 14 §2 GO; Production-webhook findes allerede; **Transfer slås til på begge webhooks ved 1.2.0-serverens deployment** (14 §3.2a, ejergodkendelse) | 14 §2, §3, §7.1 |
| Produktions-DB: backup verificeret / migreret / verificeret | ☐ DB-1 / ☐ DB-2 / ☐ DB-3 | 11 §4–§6 (Gate 3) |

### Build B-option: en `production`-profil i `eas.json` (beskrevet, **ikke** tilføjet)

**Hvorfor overveje det nu:** Build A bygges med EAS og ejerens eget certifikat. Planen siger stadig, at build B laves med Replit Launch (Replits certifikat). Det kan fint lade sig gøre, men det betyder, at samme app skifter mellem to byggeveje og to certifikater (19 §3: "byg enten med EAS eller med Launch, ikke skiftevis", **antagelse** / god praksis). Bygges B også med EAS, er signering, Expo-projekt og upload-vej de samme som for A.

**Skal den laves i stedet for A eller som tillæg?** **Som tillæg, senere.** Build A er den isolerede test mod staging (Gate 2). En B uden A springer Gate 2 over og sender test-uprøvede betalinger/økonomi mod produktionen. Vælger ejeren staging-mulighed C (ingen staging, 17 §5), laves A ikke, og så er spørgsmålet, om B overhovedet må laves uden Gate 2. Det er ejerens beslutning; vi anbefaler det ikke. Profilen bør først committes efter Gate 2 (sammen med `buildNumber` 8 ved Gate 3), så den ikke kan bygges ved et uheld.

**Hvad den ville indeholde (forslag):**

| Felt | Værdi | Note |
|---|---|---|
| `build.production.distribution` | `"store"` | som `staging-a` |
| `build.production.autoIncrement` | `false` | build-nummeret står i `app.json` (`appVersionSource: local`) |
| `build.production.pnpm` | `"10.26.1"` | som `staging-a` |
| `EXPO_PUBLIC_DOMAIN` | `"club-empire.replit.app"` | produktion |
| `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT` | **ikke med** (unset) | test-save-vagten (`testSaveBuildPolicy.js`) fejler builden, hvis flaget står i en anden profil end `staging-a` eller peger på produktionen. Profilnavnet `production` er **ikke** i `TEST_SAVE_PROFILES` (verificeret) |
| `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX` | efter F-01-strategien (§9 D6, Gate 3) | ejerens beslutning |
| `EXPO_PUBLIC_ADMOB_LIVE_ADS` | `"true"` | kun med ejergodkendelse (Gate 3) |
| `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY` | samme app-nøgle som A | |
| `submit.production.ios.ascAppId` | `"6840331126"` | samme app |
| `app.json` `ios.buildNumber` | `"8"` (separat commit ved Gate 3) | build A = 7. Build-numre skal være højere end alle uploadede; springes A over, kan B stadig hedde 8 (et oversprunget nummer gør ikke noget, **antagelse** ud fra Apples "højere end"-regel) |

Bygges B med EAS, gælder samme sikre kommando som for A (`--non-interactive --freeze-credentials`), samme certifikat og profil (en App Store-profil er pr. app, ikke pr. EAS-profil; **verificeret**: EAS slår credentials op pr. bundle-id og distributionstype). Bygges B med Launch, bruger Launch sit eget certifikat og rører ikke ejerens EAS-credentials (**antagelse**), men Launch skal så bruge build-nummer 8 og må ikke bygge, før 7 er uploadet.


### §10-tillæg 2026-12-03: staging og buildprofil
- Staging: `fci-staging.replit.app` (publiceret 3. dec. 2026, nedlukning senest 31. dec. 2026), se 17 (status øverst).
- `eas.json` profil `staging-a`: `EXPO_PUBLIC_DOMAIN=fci-staging.replit.app` (pladsholderen erstattet).
- Afhængigheder: cross-spawn 7.1.2 (`ea3c39e`) og vite 7.3.8 (`a6662a4`) efter Replits pakke-firewall; 888/888 tilladt (ejerens scanning).
- Tests på denne commit: `pnpm typecheck` PASS; `check-test-save-build.mjs --export` 200 assertions PASS (9 expo-exports); iOS-export med præcis build A-miljø (`EAS_BUILD_PROFILE=staging-a`, flag sat, staging-domæne) exit 0 med test-save-funktionen med; `run-checks --require-db` 41 PASS / 0 FAIL / 1 SKIP (bevidst).
- Build A er **ikke** godkendt eller startet.

- 2026-12-04: RevenueCat STAGING sandbox-webhook oprettet og testet (eksisterende uændrede). ASC API-nøgle (rolle Developer, Key ID 65X6PGAJ46) oprettet og uploadet til Expo – bruges kun til `eas submit`, ikke til build. Expo: distribution certificate og provisioning profile Valid. Budgetstop = Unpublish (Pause stopper ikke fakturering).
