# L1 QA – endelig godkendelseskandidat (claude/l1-qa-final)

Dato: 3. december 2026. Rolle: uafhængig QA-lead. Alt nedenfor er enten **kørt** i dette miljø (Linux, Node v22.23.5, pnpm 10.26.1, isoleret Postgres 16 på port 5434) eller udtrykkeligt markeret **ikke kørt**. Ingen iPhone/iPad, ingen TestFlight, ingen rigtig AdMob/RevenueCat, ingen Android. Ingen produktkode er ændret; kun QA-scripts under `scripts/qa/` og denne rapport.

## 1. Grene, SHA'er og merge

| | SHA |
|---|---|
| `origin/claude/integration-candidate` (main + #6 → #9 → #8 → #10 → #7, inkl. konfliktløsning `cf950d5` og `GameActions`-fix `810e0b5`) | `e526567` |
| `origin/claude/league-l1-ui` ved start | `758750a` |
| `origin/claude/league-l1-ui` endelig (Ladder Playoff-forecast-fix) | `f72b966` |
| merge-base integration-candidate ↔ l1-ui | `17f8012` |
| `claude/l1-qa-final` merge 1 (`e526567` + `758750a`) | `6c6039a` |
| **`claude/l1-qa-final` merge 2 = endelig kandidat (`6c6039a` + `f72b966`)** | **`f0b2dda`** (+ QA-commit med denne rapport) |

**Merge 1:** `git merge --no-ff origin/claude/league-l1-ui` → **0 konflikter**, 143 filer, +9043/−273. Eneste fil ændret på begge sider siden merge-base: `artifacts/club-empire/context/GameContext.tsx` (auto-merget). Diff mod l1-ui viser præcis #7's ændringer (`applyVerifiedShopCredit(..., kind?: ShopLedgerKind)` i `GameContextValue` og `GameActions` + clawback/restore-dispatch); diff mod IC viser kun L1's banner/milestone-toast-kode. Disjunkte hunks, typecheck PASS.

**Merge 2:** `f72b966` (4 filer, +172/−20: `core.ts` refaktor til `pickChallenger`/`pickHolder`/`seasonDir`/`projectedLadder`, `views.ts`, ny `league-playoff-forecast.check.ts`, doc 12) → 0 konflikter. Uafhængigt verificeret, at core-output er uændret (§5.4).

## 2. Resultattabel

| # | Test | Kommando / metode | Resultat |
|---|---|---|---|
| 1 | Merge uden konflikter (2 merges) | `git merge --no-ff` | **PASS** (0 konflikter) |
| 2 | Fuld testsuite, endelig head `f0b2dda` | `DATABASE_URL=postgres://postgres@localhost:5434/heliumdb pnpm test --require-db` | **PASS: 38 passed, 0 failed, 1 skipped** (typecheck + 36 checks + shop-integration 14/14; skip = `capture-office-baseline`, bevidst). Merge 1 (`6c6039a`): 37/0/1. |
| 3 | Migrationer mod frisk isoleret DB | `createdb qafinal_fresh`; `DATABASE_URL=…/qafinal_fresh node scripts/check-migrations.mjs` | **PASS** ("1 up, 1 down; up is idempotent"); uden `DATABASE_URL` afvises kørslen |
| 4 | `expo export --platform ios` | `npx expo export --platform ios` (begge heads) | **PASS** (2386 moduler, `entry-*.hbc` 8,37 MB) |
| 5 | `expo export --platform web` | `npx expo export --platform web` (begge heads) | **PASS** (1825 moduler, alle ruter inkl. `/league`, `/team/[id]`) |
| 6 | Permissions | `npx expo config --type introspect` QA vs IC; `git diff e526567 HEAD -- app.json ios eas.json package.json` | **PASS**: output identisk (bortset fra stier), 0 × `*UsageDescription`; ingen ændring i app.json/eas/Info.plist |
| 7 | Golden-diff vs IC (engine, office-balance, offices, offline, engine.rules) | `run-checks.mjs --only=<check>` på begge trees | office-balance/offices/offline **identiske**; engine + engine.rules afviger (forventet, §3) |
| 8 | Golden med udbetalinger slået fra vs IC | `node scripts/qa/golden-payouts-off.mjs <check> off` | **PASS: 5/5 byte-identiske** med IC → alle golden-forskelle skyldes udelukkende milepælsudbetalingen |
| 9 | Balance-sweep re-baseline (3→2 af 6; 12→9 af 48) | `scripts/qa/sweep48.ts` på IC, QA-off, QA-on | **PASS (reproduceret præcist)**: IC 12/48 (3/6), QA-off 12/48 (3/6, rækker identiske med IC), QA-on 9/48 (2/6) |
| 10 | Økonomi: cash-diff = præcis milepæle, ≤ $60 | `scripts/qa/econ-final.ts` 16 kørsler (§4) | **PASS** 16/16 (max fejl 3,5·10⁻¹⁰ $) |
| 11 | Annonce-berettigede kampe identiske (samme spil) | samme | **PASS** 16/16 (OFF = ON-R = IC) |
| 12 | Ingen gen-udbetaling ved reload/backup/IC-roundtrip | samme + `migrate-final.ts` + `old-builds-paid.ts` | **PASS** |
| 13 | Saves: 43 fixtures + 5 syntetiske | `scripts/qa/migrate-final.ts` | **PASS** (0 afvisninger, 43/43 identisk med IC uden for `ls`, idempotent, invarianter 0) |
| 14 | Korruption (578 cases inkl. `lsq`-junk, `ls.po`, `ls.dr`, `ClubTeam.cd`) | samme | **PASS** (0 kast, 0 klubdata ændret, 24/24 karantæner gendannet præcist) |
| 15 | Ældre builds fra git (1.0.0/1.0.1/1.1.0/main) | `simulations-core/run.mjs old-builds.ts` + `scripts/qa/old-builds-paid.ts` | **PASS** (1.0.0 afviser uden at skrive; øvrige bevarer `ls`/`lsq`/`ls.*` byte-identisk; 0 gen-udbetaling) |
| 16 | Offline: ingen ungdoms-/Development-kampe | `check:offline` identisk med IC + 77 offline-gab à 8 t i econ-kørslerne | **PASS** (`ls` byte-identisk, ingen `ls.*`-udbetaling under offline) |
| 17 | Ladder Playoff, merit-cap, blocked honour, Dev-score, bogstaver | `scripts/qa/league-props.ts` (1020 sæsoner, 1875 playoffs) | **PASS med 1 lav afvigelse** (bogstav, §6 L3) |
| 18 | Ping-pong-tal i doc 15 (100 t + 1000 t) | `simulations-core/run.mjs cap-priority.ts …` (24 kørsler, endelig head) | **PASS: alle tal reproduceret præcist** |
| 19 | Permanente navne | `scripts/qa/names-final.ts` | **PASS** (2000 seeds × 1200 id'er unikke; deterministisk); ordliste-gennemgang: se §6 L5 |
| 20 | `f72b966` ændrer ikke core | `scripts/qa/ls-hash.ts` på `6c6039a` og `f0b2dda` (4 lange kørsler, 40 playoffs i hver) + `league-determinism` | **PASS** (hashes identiske) |
| 21 | Ydelse (Node) | `scripts/qa/perf-final.ts` + `check:league-budget` | **PASS** for budgetterne; 2 bemærkninger (§6 M2, L1) |
| 22 | Web-render-screenshots (36) + render-tællinger | `artifacts/club-empire/scripts/screenshot-harness/run.mjs` på `f0b2dda` | **PASS** efter miljø-workaround (§6 M1): 36/36, 0 page/console-fejl, 0 ekstra renders pr. tick (5/20/40/60/100 hold) |
| 23 | Manuel gennemgang af alle 36 screenshots | Read af hver PNG (+ stikprøver af `-full`) | Fund i §6 |
| 24 | iPhone, TestFlight, rigtig AdMob/RevenueCat, Android | – | **SKIP / ikke kørt** (§8) |

## 3. Golden-forskelle (trin 3)

Med standardkonfiguration afviger kun `engine` (sæsontabel seed 7, balance-sweep) og `engine.rules` (den udskrevne udviklingsafdelings-tabel: `firstYouth 10→9/8`, `firstSenior 45→44/42` osv.). office-balance, offices og offline er identiske (office-balance kører bevidst med udbetalinger slået fra, `office-balance.check.ts:14`).

**Afgørende bevis:** de samme fem checks kørt på QA-træet med `LEAGUE_CONFIG.milestonePayouts = false` (wrapper `scripts/qa/golden-payouts-off.mjs`) giver **byte-identisk output med integration-candidate** (5/5, kun køretid fjernet). Altså er hver eneste golden-forskel forårsaget af +$60-udbetalingen, og intet andet i L1 ændrer motoren. Det stemmer med doc 14 §3–4. Tallene i doc 14 §3.1 og §3.2 er genfundet nøjagtigt (fx seed 7 sæson 100: D2 #4, $703.780).

**48-seed-påstanden (doc 14 §3.1)** er reproduceret uafhængigt: 12/48 → 9/48, første 6: 3 → 2. Detaljer:

- 4 seeds bliver bedre (20, 38, 39, 45 når Division 1), 10 bliver dårligere (0, 12, 13, 15, 18, 23, 42 når den ikke; 2, 5, 44 kommer senere). Middel-division ved sæson 30: 2,15 → 2,27. Laveste cash: 358 → 343.
- Retningen er overvejende negativ (10 mod 4), men en fortegnstest giver p ≈ 0,18 – ikke signifikant, som doc 14 siger.
- **Doc-fejl:** doc 14 §3.1 skriver "seed 2 bliver bedre (efter: sæson 29)". Seed 2 når Division 1 i sæson 24 uden og 29 med udbetaling, dvs. **senere** (den ender bare i Division 1 i sæson 30). Se §6 L7.

## 4. Økonomi og annoncer (trin 4)

`scripts/qa/econ-final.ts` kører fire varianter i samme proces (IC-motoren importeres fra `/home/user/fci-integration` ved absolut sti):

- **OFF:** QA med udbetalinger slået fra, live strategi; hver vellykket handling optages.
- **ON-R:** QA med udbetalinger slået til, afspiller OFF's handlinger. Handlingerne ser OFF's kontantbeløb (udbetalingen trækkes fra før og lægges til efter), fordi `upgrade` med flere id'er køber så mange, som pengene rækker.
- **IC:** integration-candidate afspiller OFF's handlinger.
- **ON:** QA med udbetalinger, live strategi, med reload hvert 997. step, 8 t offline hvert 1500. step, en roundtrip gennem IC-motoren (åbn, spil 3 t, gem, genindlæs) og en backup-gendannelse til et snapshot.

Kontrolleret **i hvert step**: `cash(ON-R) − cash(OFF) = Σ belønning af ls.*-nøgler i claimed`, `cash(IC) = cash(OFF)`, udbetalt ≤ $60. Hvert 50. step: hele staten uden for `ls` er ens for IC og OFF, og ON-R = OFF bortset fra `cash` og `ls.*` i `claimed`.

| Kørsel | Steps | Cash OFF = IC | Cash ON-R | Udbetalt | Annonce-berettigede OFF / ON-R / IC | Ungd.-kampdage | Fejl |
|---|---|---|---|---|---|---|---|
| balanced seed 1, 1000 t | 12 096 | 702 563,03 | +60 | 60 | 11 950 / 11 950 / 11 950 | 12 000 | 0 |
| balanced seed 2, 1000 t | 12 096 | 913 197,13 | +60 | 60 | 11 950 ×3 | 12 000 | 0 |
| senior seed 1, 1000 t | 12 096 | 912 402,02 | +60 | 60 | 11 908 ×3 | 12 000 | 0 |
| senior seed 2, 1000 t | 12 096 | 912 339,73 | +60 | 60 | 11 908 ×3 | 12 000 | 0 |
| youth seed 1, 1000 t | 12 096 | 702 071,16 | +60 | 60 | 11 943 ×3 | 12 000 | 0 |
| youth seed 2, 1000 t | 12 096 | 912 557,77 | +60 | 60 | 11 943 ×3 | 12 000 | 0 |
| balanced seed 3 / 4, 100 t | 1 296 | 701 229,35 / 911 339,67 | +60 | 60 | 1 150 ×3 | 1 200 | 0 |
| senior seed 3, 100 t | 1 296 | 910 181,43 | +60 | 60 | 1 108 ×3 | 1 200 | 0 |
| youth seed 3, 100 t | 1 296 | 910 796,96 | +60 | 60 | 1 143 ×3 | 1 200 | 0 |
| ny klub 60 hold, idle 300 t | 3 696 | 24 069 348,52 | +60 | 60 | 204 ×3 | 3 600 | 0 |
| ny klub 100 hold, idle 300 t | 3 696 | 40 181 668,45 | +60 | 60 | 192 ×3 | 3 600 | 0 |
| migreret 60 hold, idle 300 t | 3 696 | 24 069 348,52 | **+0** (badges) | 0 | 204 ×3 | 3 600 | 0 |
| migreret 100 hold, idle 300 t | 3 696 | 40 181 668,45 | **+0** (badges) | 0 | 192 ×3 | 3 600 | 0 |
| ny klub 60 hold, balanced 100 t | 1 296 | 917 063,15 | +60 | 60 | 1 200 ×3 | 1 200 | 0 |
| ny klub 100 hold, balanced 100 t | 1 296 | 716 110,94 | +60 | 60 | 1 200 ×3 | 1 200 | 0 |

- Største afvigelse fra "præcis milepæle": 3,5·10⁻¹⁰ $ (float-afrunding). 0 afspilningsfejl i ON-R og IC.
- ON-kørslerne: 17 reloads (alle no-op), 77 offline-gab i alt (aldrig ændret `ls`, aldrig udbetalt), 16 IC-roundtrips (`ls`, `lsq` og `ls.*` bevaret, ingen gen-udbetaling), 16 backup-gendannelser. Udbetalt på den endelige tidslinje: altid ≤ $60, hver nøgle højst én gang.
- `four-leagues` ($0) nås ikke altid (fx senior seed 1); de øvrige fire udløses typisk efter 5/5/50/55 steps.
- **Ungdoms- og Development-kampe tæller aldrig som annonce-berettigede:** 12 000 ungdomskampdage, men tælleren følger kun Senior-`match`-events, og tallene er identiske med IC. Ligaen skriver aldrig til `g.events` (grep i `game/league/*.ts`).
- **Annonce-logikken er uændret:** `components/adPolicy.ts` og `components/InterstitialPacer.tsx` har 0 diff mod IC.

**Ejerens betingelser for annonce-forsinkelsen (eksplicit verificeret):**

1. **Frekvensen er uændret:** samme tæller (`countNewSeniorMatches`), samme tærskel (2) og identiske tal i 16/16 afspillede kørsler.
2. **Annoncer kun i naturlige pauser:** `interstitialDecision` er uændret. Det kræver: intet banner (`matchBannerVisible`), intet køb, ingen rewarded og ≥ 4 s inaktivitet.
   - Det kombinerede matchday-banner (`GameContext.tsx:342–350`) er det eneste nye, der udsætter, og det lukker efter 6000 ms (Senior-banneret alene: 4800 ms). Det giver +1,2 s, når en ungdomskampdag falder sammen med Senior-kampen.
   - Bannerets syntetiske event (`id: -md`) findes kun i banner-state og tælles ikke.
   - Liga-fanen udsætter ikke længere annoncer (`app/(tabs)/league.tsx:64-65`). Det tidligere fund M3 fra l1-qa er dermed løst.
   - Milepæls-toasten rører ikke banneret.
   - De "op til 40 s" i ét aktivt tilfælde er ikke målt her (det kræver en enhed eller UI-timing). Logikken tillader kun udsættelse, aldrig ekstra visninger.

**Adfærdseffekt (information, ikke en tællefejl):** når strategien reagerer på de ekstra penge (ON uden forstyrrelser), ændres antallet af Senior-kampe, fordi Senior-holdet dannes på et andet tidspunkt. Over 100 t: balanced −80 (1150 → 1070, −7 %), senior +11, youth −3. Over 20 t, balanced seed 1: 190 → 110. Det er samme kaotiske følsomhed som i sweepet (§3), men det betyder, at udbetalingen i praksis kan flytte annonceindtægten et par procent i begge retninger for den enkelte klub.

## 5. Saves, migration og liga-logik

### 5.1 Saves (`scripts/qa/migrate-final.ts`; endelig head, identisk output med merge 1)

- **43 fixtures** (fra l1-qa: 29 historiske, 4 office-baselines, 4 v1-varianter, 6 saves skrevet af IC):
  - 0 afvisninger;
  - QA-parse uden `ls` er byte-identisk med IC-parse (43/43), og de eneste nye nøgler er `ls`/`lsq`;
  - idempotent 43/43, invarianter 0, `pre-league`-kopi 43/43;
  - efter 600 s aktiv tid er cash = IC-cash (43/43), dvs. migrerede saves får badges og $0.
- **Syntetiske saves (5):**

  | Save | Størrelse | `ls` | Nøgletal |
  |---|---|---|---|
  | early 10 min | 7,2 KB | 1,8 KB | 2 nøgler |
  | 10 t autopilot | 43,9 KB | 19,9 KB | po 4, dr 80, cd 2 |
  | 1000 t autopilot + shop-kvittering | 144,1 KB | 98,0 KB | |
  | 60 hold, 100 t | 260,0 KB | 166,3 KB | |
  | 100 hold, 100 t | 395,7 KB | 249,5 KB | |

  For alle fem gælder:
  - reload er en no-op, og invarianterne er 0;
  - IC-roundtrippen (parse, 3 t, `recruit`, gem) bevarer `ls`, `lsq`, `ls.*`, `shopReceiptIds` og `offices` byte-identisk;
  - genindlæsning giver 0 nye eller dobbelte nøgler;
  - `loadSave` med primær og backup er ok.
- **Korruption:** 283 cases (league-rich, 200 kampdage) + 295 cases (1000 t autopilot): håndskrevne cases, 3 pr. `ls`-nøgle og 200 seedede fuzz-cases. Nyt i forhold til l1-qa:
  - `lsq`-junk: `[1,null]`, `[{}]`, `{at:"x",ls:5}`, `[null, gyldig]`, 50 junk-elementer;
  - malformede `po`/`dr`: streng, kort række, `null`, 1000 rækker, negative mål, ukendt hold;
  - malformet `cd`: streng, −5, 10¹², `null`, 1,5 og `cd` på Senior.

  | Udfald | league-rich | 1000 t |
  |---|---|---|
  | repareret | 263 | 275 |
  | karantæne (alle gendannet præcist) | 12 | 12 |
  | frosset | 1 | 1 |
  | ok | 7 | 7 |
  | kast | **0** | **0** |
  | klubdata ændret | **0** | **0** |
  | invariantfejl | 0 | 0 |
  | ikke idempotent | 0 | 0 |
  | manglende karantænenøgle | 0 | 0 |
  | gen-udbetaling efter reparation/karantæne | 0 | 0 |

- **l1-qa-fund L8 (`lsq [1,null]` → `null.at`-kast) er rettet:** ikke-objekter filtreres (`migrate.ts:314`), og gyldige kopier efter junk får deres storage-nøgle. Restfund L6.
- **Ældre builds fra git (09 §4.1):**
  - 1.0.0 afviser alle 4 saves ("Facilities are invalid") uden at skrive;
  - 1.0.1, 1.1.0 og main-basen: `ls` og `lsq` byte-identiske, og `ls.*` bevaret i alle 9 + 3 cases (inkl. en ny klub med **betalte** milepæle, $40);
  - QA indhenter bagefter uden gen-udbetaling (`newPaid` 0).
- Remove Ads og købsdata: `shopReceiptIds`/`offices` er bevaret gennem alle roundtrips. Remove Ads ligger uden for savet (`club-empire/ads/ad-free/v1`), og ingen liganøgle kolliderer.

### 5.2 Liga-invarianter (`scripts/qa/league-props.ts`)

Kørt på 2 × 200 t autopilot, ny klub med 40 og 60 hold (150 t idle) og migreret klub med 40 hold: 1020 sæsonskift, 1875 playoffs (680 vundet af udfordreren, 386 på straffe).

- **Ladder Playoff:**
  - udfordreren er altid Development-gruppevinder i samme afdeling, ikke oprettet samme sæson og ikke i cooldown (ingen flag 512 i de 2 foregående sæsoner);
  - højst 1 playoff pr. afdeling og sæson;
  - straffeflaget sættes præcis ved uafgjort, og vinderen er konsistent med scoren;
  - flag 256/512, taberens `t = 1` og `cd = S + 2` er altid sat;
  - 0 brud.
- **Merit-cap:** aldrig mere end 1 eget hold i Division 1 pr. afdeling. Hvert `movedDown` (1086) har et søsterhold, der rykkede op i divisionen. Hvert `blocked` (371, alle "Champions – promotion blocked") har et søsterhold, der rykkede op fra samme division. 0 brud.
- **Development-score mod tabel:** 208 557 `ls.dr`-rækker matcher tabeldeltaet (V/U/T og mål), og 24 786 nye 8-tals-`dsm`-linjer har mål = summen af `dr`. 0 brud.
- **Bogstaver:** slots er altid en permutation, og Development-hold kommer efter stigehold. **1 afvigelse:** et hold, der trækkes fra ved sæsonstart, beholder sit bogstav foran et registreret hold i en højere division (§6 L3).

### 5.3 Doc 15 reproduceret (endelig head)

Alle tal i doc 15 er reproduceret præcist:

| Kørsel | Reproduceret |
|---|---|
| 100 t, alle 6 rækker | fx balanced merit: blocked 100, movedDown 312, swaps 361, swap-back 44 %, flicker 463; youth letter: 389 / 0 / 51 / 18 % / 156 |
| 1000 t, alle 6 rækker | fx balanced merit: 1373 / 4035 / 4774 / 45 % / 610; senior letter: 1220 / 0 / 212 / 8 % / 162 |
| Playoffs (1000 t) | balanced 791 / 804, udfordreren vinder 48 %; senior 756 / 723 (45 %); youth 529 / 512 (47 %) |

Vurderingen i doc 15 holder: med 'merit' skifter klubbens Division 1-hold i ca. halvdelen af sæsonerne (balanced/youth), og 45–47 % af skiftene vender tilbage. Det er en ejerbeslutning, ikke en fejl.

### 5.4 `f72b966` ændrer ikke core

- Gennemgang af koden: `pickChallenger` og `pickHolder` er de samme filter- og sorteringsudtryk som før (sorteringen sker på en filtreret kopi; ingen sideeffekter), og `seasonDir` er det udtrukne udtryk.
- `ls-hash.ts` på `6c6039a` og `f0b2dda` giver identiske `ls`- og hele spil-hashes i 4 kørsler (seed 1 og 2 med 300 t autopilot, og store klubber med 40 og 60 hold over 200 t idle). Alle har 40 playoffs i ringen og 2400–3600 kampdage.
- `league-determinism` (hardcodede hashes) er PASS. Doc 15-tallene og migrate-output er identiske.
- Den nye `league-playoff-forecast` er PASS. Screenshots 26–29 er pixel-identiske med de committede (0,00 %).

### 5.5 Permanente navne (`game/league/names.ts`)

- 2000 seeds × id 1..1200 giver 0 dubletter. Id 1201 giver samme navn som id 1 i alle seeds, som dokumenteret.
- Navnene er deterministiske, og Senior har intet navn (`null`).
- Realistisk vækst af `nextTeamId`: 31 efter 300 t autopilot, så grænsen på 1200 er langt væk.
- Længste fulde navn: "Ashcombe Green Children Kestrels" (32 tegn).
- Gennemgang af ordlisterne: ingen kendte professionelle klubnavne som kombination. Bemærkninger i §6 L5.

## 6. Fund efter alvor

Ingen kritiske eller høje fund. Ingen regression i økonomi, saves, shop, annonce-tælling eller offline.

### Medium

**M1. Screenshot-harnessen er skrøbelig over for pnpm's hoisting (dev-værktøj, ikke app).**
- På dette worktree peger `node_modules/.pnpm/node_modules/react` på `react@19.1.0` (fra `artifacts/mockup-sandbox`), mens app'en bruger 19.3.0. Harnessens metro-config (`scripts/screenshot-harness/template/metro.config.js:6`) tilføjer repo-roden til `nodeModulesPaths`. Resultatet er to React-kopier: alle sider er hvide med `TypeError: Cannot read properties of null (reading 'useState')` i `useFonts`, og harnessen fejler ved shot 22 (`overview-dept-2` timeout).
- Fejlen er reproduceret også på `758750a` alene og på `6c6039a`. Den virker i `/home/user/fci-l1ui`, hvor hoistingen tilfældigvis peger på 19.3.0.
- Workaround brugt her: symlinket blev midlertidigt peget på 19.3.0 og bagefter gendannet.
- Produktets `expo export` påvirkes ikke (det er PASS).
- Anbefaling: lad harnessen ikke resolve fra repo-roden, eller tilføj `resolver.extraNodeModules`/`disableHierarchicalLookup`, så react pinnes til app'ens kopi. Ellers kan screenshot-beviser ikke genskabes pålideligt.

**M2. Savestørrelse for store klubber.**
- Stress-målet for `ls` (hævet til 220 KB) holder ved 60 hold: `league-budget` 206,9 KB `ls`. Hele savet er 294,0 KB.
- 100 hold er ikke i budgettet: 437,2 KB save / 305,6 KB `ls` efter 12 000 kampdage, og 395,7 / 249,5 KB allerede efter 100 t med churn.
- Typisk autopilot-save efter 1000 t er **144,8 KB (`ls` 98,5 KB)** mod målet ≤ 160 KB. Kun 15 KB margin, og større end l1-qa's 128,4 KB på grund af playoffs og `dr`.
- `league-budget`'s "typical 1000 h" (81,5 KB) er en syntetisk liga-rig klub, ikke autopilot, og undervurderer altså den typiske save.
- iPhone (AsyncStorage-skrivetid for 150–440 KB) er ikke målt.

**M3. iPhone ikke målt** (som i l1-qa). FPS, hukommelse, AsyncStorage-latens, VoiceOver og Dynamic Type er ikke kørt.

### Lav

**L1. `league-budget` er tæt på sin tærskel.** "one matchday (60 youth teams)" blev målt til 1,978 ms mod målet 2 ms i den endelige kørsel (1,289 ms i første kørsel). Checken kan blive flaky på en langsommere CI-maskine. Kampdag med 100 hold: 4,4–4,7 ms (uden for budget, syntetisk). 1 s tick-overhead i typiske saves ≈ 0 (0,308 vs 0,322 ms ved lav last).

**L2. Playoff "på straffe" ved dobbelt walkover.**
- Hvis ingen af holdene kan stille hold, bliver scoren 0–0, `pens = 1`, og indehaveren vinder uden møntkast (`game/league/core.ts:702-709`).
- `ls.po` registrerer altså "afgjort på straffe", og UI'en kan skrive "… on penalties after 0–0", selv om der ikke blev spillet.
- Kun når begge mangler spillere. 99 af 386 straffesager i målingen var 0–0; andelen af dobbelte walkovers er ikke målt.

**L3. Bogstav for et hold, der trækkes fra.**
- `relabel` (`core.ts:89-103`, kaldt i `:291`) tildeler bogstaver efter division, *før* et kortbemandet stigehold trækkes fra og flyttes til bunddivisionen (`core.ts:304`).
- Repro: `league-props.ts`, seed 1 (createGame(1_700_000_000_000+1)), autopilot, sæsonstart 176 i Children: A = id 5 (div 3), **B = id 8 (div 5, trukket fra)**, C = id 1 (div 4).
- Strider mod reglen "stigehold efter division, derefter ventende" (doc 09 §11.13). Kosmetisk.

**L4. Tvetydige afkortninger af modstandere i tabeller.** På 390 pt vises fx to forskellige puljeklubber som "Amberly Cross …" i samme tabel (screenshot 13). Ejeren har accepteret afkortede navne, når egne holds identitet er entydig, og det er den: egne hold har unikke navne, id-nøgler og historik, som aldrig blev blandet sammen i 1875 playoffs, 1086 `movedDown` og 208 557 `dr`-rækker. Modstandere i tabellen kan dog ikke skelnes.

**L5. Ordlister (`names.ts:16-27`).**
- "**Hearthstone**" er et registreret varemærke (Blizzards kortspil) og ses fx som "Hearthstone Larks" i screenshot 21 og "Hearthstone Beacons" i 20-040.
- "Underhill" var Barnet FC's stadion.
- Flere kælenavne bruges af rigtige klubber: Mariners (Grimsby), Stags (Mansfield), Blues og Reds. De er generiske ord, så risikoen er lav.
- Flere stednavne er rigtige: Millbrook, Silverdale, Moorgate, Netherby, Elmstead, Rushmere.
- Ingen kombination matcher en kendt professionel klub. Amatørklubber er ikke undersøgt (intet netopslag).
- Ordlisterne er frosne (fingeraftryk). En ændring omdøber alle hold i alle saves, og det skal besluttes inden udgivelse.

**L6. Objekt-junk i `lsq` bevares og skrives til storage.** `{}` og `{at:"x",ls:5}` beholdes i savet og får nøglen `league-quarantine:0`. Lister ud over `quarantineKeep` (1) trimmes ikke ved indlæsning (fx 3 objekter beholdt). Kun ved håndredigerede saves; ingen klubdata påvirkes.

**L7. Doc 14 §3.1 beskriver seed 2 forkert** ("bliver bedre"). Første Division 1-sæson går fra 24 til 29, altså senere. Desuden er retningen over 48 seeds 10 dårligere mod 4 bedre (ikke signifikant). Teksten bør rettes, før re-baselinen godkendes.

**L8. Tidlig HUD med to "+$5".** Den almindelige milepælschip "First steps +$5" vises samtidig med liga-toasten "Club milestone: first match · +$5" (screenshot 31). Det kan forveksles, men skader ikke.

**L9. Rester fra l1-qa (uændret):**
- Senior-mål tilskrives top-11 efter niveau (`core.ts:425`).
- "+ Balls"-prisen eksploderer, når kapaciteten er lig antal spillere: 625 spillere giver 4,35·10¹⁶. `money.ts` viser det nu bevidst som "$5.94e+21". 40–100-holds-klubber kan ikke nås i økonomien.

### Løst siden l1-qa

| l1-qa-fund | Status |
|---|---|
| M3: Liga-fanen blokerer interstitials | **Løst**: kun banneret udsætter (verificeret i koden og ved 0 diff i adPolicy/InterstitialPacer) |
| L6: Development-kampe uden score | **Løst** (`ls.dr`; 208 557 rækker konsistente) |
| L7: Duplikerede "Next ambition"-tekster | **Løst** (`views.ts` bruger nu kun `teamAmbition`) |
| L8: `lsq [1,null]` kaster | **Løst** (restfund L6) |
| M2: 60-holds-save > 200 KB | Målet for `ls` er hævet til 220 KB og holdes (206,9). Hele savet er vokset (255,8 → 294,0 KB), se M2. |

## 7. Sammenligning med l1-qa.md

| | l1-qa (`ed3fc9e`) | l1-qa-final (`f0b2dda`) |
|---|---|---|
| Testsuite | 36/0/1 | 38/0/1 (+`money`, +`league-playoff-forecast`) |
| Golden vs IC | identisk (udbetalinger fra) | identisk med udbetalinger fra; med udbetalinger til afviger engine/engine.rules, forklaret 100 % af +$60 |
| Cash vs IC | bit-identisk | præcis +$60 pr. ny klub, $0 for migreret, i hvert step |
| Annonce-berettigede | 13/13 identiske | 16/16 identiske (samme spil) |
| Typisk 1000 t-save | 128,4 KB | 144,8 KB |
| 60 hold (`league-budget`) | 255,8 KB / `ls` 168,7 | 294,0 KB / `ls` 206,9 |
| Korruptions-cases | 440 | 578 (inkl. po/dr/cd/lsq-junk), 0 kast |
| Screenshots | 18, 0 fejl | 36, 0 fejl (efter M1-workaround), 0 renders pr. tick |

## 8. Ikke kørt

- Fysisk iPhone/iPad: FPS, hukommelse, AsyncStorage-latens for 100–440 KB saves, VoiceOver/Dynamic Type, den målte annonce-forsinkelse på op til 40 s.
- EAS/TestFlight-build, rigtig AdMob og RevenueCat, rigtige køb (bevidst – må ikke røres).
- Android-build.
- Ægte React Native-render-tælling. Kun react-native-web via harnessen; 0 ekstra renders pr. tick for 5/20/40/60/100 hold.
- Netopslag af amatørklubnavne og varemærker.
- 1000 t-kørsler for 60/100 hold med live strategi. Kørt: idle 300 t og balanced 100 t, af hensyn til tid på en delt maskine.

## 9. Reproduktion

Scripts (committet på denne gren):

| Script | Formål |
|---|---|
| `scripts/qa/run-ts.mjs <worktree> <script.ts> [--payouts on\|off] [args]` | bundler et QA-script mod et vilkårligt worktree |
| `scripts/qa/golden-payouts-off.mjs` | golden-checks med udbetalinger fra |
| `scripts/qa/sweep48.ts` | balance-sweep over 48 seeds |
| `scripts/qa/econ-final.ts` | økonomi- og annonce-sammenligning (§4) |
| `scripts/qa/migrate-final.ts` | saves, migration og korruption (§5.1) |
| `scripts/qa/old-builds-paid.ts` | ældre builds med betalte milepæle |
| `scripts/qa/league-props.ts` | liga-invarianter (§5.2) |
| `scripts/qa/names-final.ts` | permanente navne |
| `scripts/qa/ls-hash.ts` | core-hashes før/efter `f72b966` |
| `scripts/qa/perf-final.ts` | ydelse |

Krav og bemærkninger:
- `econ-final.ts` og `migrate-final.ts` importerer IC fra `/home/user/fci-integration`.
- `old-builds*.ts` kræver `git archive`-udtrækket beskrevet i `simulations-core/old-builds.ts`.

Logs og data: `/var/tmp/fci-qa-final/{logs,econ,cap,golden,data,shots}`. Screenshots blev regenereret til `/var/tmp/fci-qa-final/shots` og er ikke committet (pixel-diff mod de committede: 0,00–0,16 %; 05: 4,87 %, fordi IC-klubhusgrafikken og toast-timingen er anderledes).
