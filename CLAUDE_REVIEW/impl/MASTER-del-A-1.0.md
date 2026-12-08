# Football Club Inc. – Master Game Design & Development Specification

## Del A: Fundament, save, navigation, designsystem, brugeroplevelse og rettelser

| Felt | Værdi |
|---|---|
| Dokument | `master/MASTER-del-A.md`, version **A-1.0 (godkendt af ejeren 5.12.2026)** |
| Dato | 5.12.2026 |
| Status | **Afventer ejer.** Godkendelse af del A er ikke en implementeringstilladelse; implementeringsstart godkendes særskilt (BL "Plan/12d godkendt") |
| Gren | `claude/next-gen-design` (dette dokument). Kodereference: RC 1.2.0 `390eac2`, frosset |
| Del B | Nye mekanikker, økonomi, alder, generationsskifte, talent, transfers, dynasti, pokal, stadionringe, købsværdi. Skrives separat og må ikke kræve ændringer i godkendte del A-krav ud over at udfylde de grænseflader, del A definerer (§3, §13) |

---

## 0. Læsevejledning

### 0.1 Mærkning

| Mærke | Betydning |
|---|---|
| **[Godkendt d.m.åååå]** | Kravet hviler på en udtrykkelig ejerbeslutning i `BESLUTNINGSLOG.md` fra den dato |
| **[Afventer ejer]** | Kravet stammer fra planer, design eller kode (kilde angivet) og bliver gældende, når ejeren godkender del A |
| **[Godkendt 5.12.2026 (arbejdsmodel)]** | Processkrav fra plan/12b–12d, som ejeren godkendte som arbejdsmodel den 5.12.2026 (BL "Arbejdsmodel godkendt", "Plan/12c godkendt", "Plan/12d godkendt"). Indholdet af arbejdspakkerne er ikke godkendt herved |
| **[Afklares]** | Kilderne er uklare eller modstridende. Kravet må ikke implementeres, før punktet er afklaret (se §15 og §16) |
| **[V]** | Teknisk faktum verificeret i den frosne RC-kode (fil:linje) |

Krav-ID'er har formen `A-<område>-<nr>` og ændres aldrig; udgåede krav markeres "udgået" i stedet for at blive slettet.

### 0.2 Kildeforkortelser

| Forkortelse | Fil |
|---|---|
| BL | `CLAUDE_REVIEW/next-gen/BESLUTNINGSLOG.md` (afsnitsnavn angives) |
| P08, P09, P12, P12b, P12c, P12d, P12e, P13 | `CLAUDE_REVIEW/next-gen/plan/08-…`, `09-…`, `12-udviklingsplan-A-D.md`, `12b-…`, `12c-…`, `12d-…`, `12e-…`, `13-afsluttende-kalibrering.md` |
| DT, DF, DG, DH | Designgren `claude/design-team`: `CLAUDE_REVIEW/design/00-TEAMBRIEF.md`, `F-samlet/README.md`, `G-saesonslut-overloeb/README.md`, `H-opfoelgning/README.md` (+ `H-opfoelgning/tokens.css` v1.1) |
| TF23 | Gren `claude/testflight-plan`: `CLAUDE_REVIEW/testflight/23-build-a-testresultater.md` |
| RC | `artifacts/club-empire/` på `390eac2` (frosset RC 1.2.0, Build A = 1.2.0 build 7). `api-server/…` = `artifacts/api-server/…` |

### 0.3 Hvad del A er og ikke er

- Del A beskriver alt, der kan bygges **uden** del B: infrastruktur, save-rammeværk, skal (navigation, HUD, designsystem), generiske UI-komponenter og rettelser af eksisterende funktioner.
- Del A indeholder **ingen økonomiske værdier og ingen mekanikregler**, der kalibreres i del B. De læses fra én konfigurationstabel (§3), som del B udfylder [Godkendt 5.12.2026, BL "Plan/12d godkendt"; P12d §3.1].
- Del A-funktioner, der får indhold fra del B, bygges som generiske komponenter med en defineret grænseflade (konsekvensvisning, flervalg + Undo, klubkalender, stadiontrin).

---

## 1. Ufravigelige principper og invarianter

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-INV-01 | **"Offlineprincippet gælder uændret: der spilles ingen kampe, mens appen er lukket."** Ingen del A-ændring må spille kampe, afvikle kampdage, sælge spillere eller flytte frister, mens appen er lukket. Offline-indtjeningen (i dag op til 2 timer pr. fravær, RC `app/(tabs)/index.tsx:76-86` [V]) ændres ikke | BL "Afsluttende beslutninger" pkt. 3; BL gruppe 1 pkt. 3 | [Godkendt 5.12.2026] |
| A-INV-02 | RC 1.2.0 / Build A (`390eac2`, gren `claude/release-candidate-1.2.0`) er frosset. Ingen commits, ingen genbygning med ændringer | BL "Build A"; BL "Arbejdsmodel godkendt"; P12c §1 | [Godkendt 5.12.2026] |
| A-INV-03 | Ingen implementering, merge, build, deploy, publicering, nye omkostninger eller ændringer i App Store Connect, RevenueCat eller AdMob uden særskilt ejergodkendelse | BL "Idéstop" (B1–B6-afsnittet); BL gruppe 4 pkt. 20 | [Godkendt 5.12.2026] |
| A-INV-04 | Eksisterende køb og rettigheder bevares (pengepakker krediteret, Remove Ads). Eksisterende produkter, priser og reklamefrekvens ændres ikke i del A | BL gruppe 4 pkt. 19–20; BL designbeslutning 6 | [Godkendt 4.12.2026] |
| A-INV-05 | Ingen lootboxes, abonnementer, prestige-reset, serverranglister eller øget reklamefrekvens | BL A1–A7 | [Godkendt 4.12.2026] |
| A-INV-06 | Der vises kun mål, titler og funktioner, der faktisk er tilgængelige. Del A må ikke vise UI for del B-funktioner (fx et Cup-segment), før funktionen er slået til | BL gruppe 3 pkt. 14 | [Godkendt 4.12.2026] |
| A-INV-07 | Spillets UI forbliver engelsk | DT "Faste rammer" | [Afventer ejer] |
| A-INV-08 | Ingen manipulerende mønstre i butik og UI (falsk knaphed, nedtællinger, skjulte priser) og ingen vildledende salgstekster | DT "Faste rammer"; BL designbeslutning 6 | [Godkendt 5.12.2026] |
| A-INV-09 | Bevar visuel identitet, farver, stadionkunst og velfungerende funktioner; ingen redesign for redesignets skyld | BL "Design og brugeroplevelse – prioriteter"; DT "Ejerens mål" | [Godkendt 5.12.2026] |
| A-INV-10 | Nye idéer går i backlog; del A udvider ikke lanceringens omfang | BL "Afsluttende beslutninger" pkt. 10; BL "Idéstop" | [Godkendt 5.12.2026] |

---

## 2. Teknisk fundament

### 2.1 Kodebase, grene og udgangspunkt

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-TEK-01 | Al del A-udvikling sker på isolerede grene `claude/wp<nr>-<slug>` (én agent pr. gren, eget worktree) fra `390eac2`. Indtil ejeren godkender integrationsbatches, merges intet | P12d §4; P12c §1; P12b §3; BL "Plan/12c godkendt" | [Godkendt 5.12.2026 (arbejdsmodel)] |
| A-TEK-02 | Integrationsgren `claude/next-integration` oprettes først efter ejerens godkendelse (BP0) og baseres på `390eac2` + sikkerhedsgrenen `claude/security-ratelimit-cors` (`e8ef33d`) | P12b §3 | [Afklares] – se §15 nr. 8 |
| A-TEK-03 | Nye moduler frem for udvidelse af varme filer. Varme filer har én ejer: `engine.ts`, `league/views.ts`, `league/core.ts`, `config.ts`, `ui.tsx`, `league/migrate.ts` | P12b §3; BL "Arbejdsmodel godkendt" (én ansvarlig agent pr. fil) | [Godkendt 5.12.2026 (arbejdsmodel)] |
| A-TEK-04 | PR'er ≤ 400 linjer, daglig rebase, maks. 5 dages levetid | P12b §3 | [Godkendt 5.12.2026 (arbejdsmodel)] |

### 2.2 CI og testniveauer

Grundlag i dag [V]: `scripts/run-checks.mjs` kører `*.check.ts`-filerne + guards + shop-integration; CI (`.github/workflows/ci.yml`) bruger en engangs-Postgres `heliumdb` uden hemmeligheder og med `ENABLE_APPLE_PRODUCTION_PURCHASES=false`. Build A: 42 bestået / 0 fejl / 1 sprunget over, shop-integration 28/28 (TF23 §3).

| ID | Niveau | Hvornår | Indhold (minimum) | Tidsramme | Kilde | Status |
|---|---|---|---|---|---|---|
| A-TEK-10 | **T1** | Hver PR | Alle checks + guards + shop-integration på isoleret DB; save-compat med **frosset RC 1.2.0-`parseSave`** (ny → 1.2.0 → ny); determinisme; flag OFF = RC byte-identisk; mini-sim 3 seeds × 60 t; golden-diff registreret (ikke opdateret) | ≤ 20–30 min | P12b §5; BL gruppe 2 pkt. 9 | [Godkendt 5.12.2026 (arbejdsmodel)] |
| A-TEK-11 | **T2** | Natligt på integrationsgren | 20 seeds mod alle gates; fuzz; migrationskorpus; perf-proxy (A-SAV-30); screenshot-regression; bundle-export | 4–10 maskintimer | P12b §5 | [Godkendt 5.12.2026 (arbejdsmodel)] |
| A-TEK-12 | **T3** | Før hver TestFlight-kandidat | T1 + T2 + exploit-suite + rollback + save-budget (A-SAV-31) + perf på ældste iPhone + iPhone-P0 | 1–2 d | P12b §5 | [Godkendt 5.12.2026 (arbejdsmodel)] |
| A-TEK-13 | Alle relevante frigivelseskrav skal være grønne før en ny TestFlight-kandidat | – | – | – | BL gruppe 2 pkt. 9 | [Godkendt 4.12.2026] |
| A-TEK-14 | Automatiske tests erstatter ikke dokumentation fra staging, RevenueCat og fysisk iPhone | – | – | – | BL "Build A"; TF23 §7 | [Godkendt 4.12.2026] |
| A-TEK-15 | Compat-tests og bundle-export kører i CI (fundamentsetapen) | – | – | – | BL gruppe 2 pkt. 10 | [Godkendt 4.12.2026] |
| A-TEK-16 | Testagenten skriver tests ud fra spec-orakler uafhængigt af implementøren. Implementøren må ikke ændre golden-filer eller snapshots. Golden re-baseline sker én gang samlet (L3) med ejergodkendelse | P12c §1; P12b §3, §6 | [Godkendt 5.12.2026] (BL gruppe 2 pkt. 7, "Arbejdsmodel godkendt") |
| A-TEK-17 | Mutationstjek (bevidste fejl skal fanges) på save-kode før TF-exit; to reviewere + kritiker på save, migration, Undo og butik | P12b §6 | [Godkendt 5.12.2026 (arbejdsmodel)] |
| A-TEK-18 | Screenshot-harnessen (`scripts/screenshot-harness/run.mjs`) er web-render, ikke iOS. Visuelle krav (12 pt, 44 pt, overlap) testes i harnessen **og** bekræftes på fysisk iPhone | P12b §5; P12 B10 | [Afventer ejer] |

### 2.3 Feature-flag og kill-switch

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-TEK-20 | Ét flagregister med for hvert flag: navn, kompileret standardværdi, ejer (WP), om serveren må slå det fra, og hvilken TF det tændes i | P12 A5; P12b WP04 | [Afventer ejer] |
| A-TEK-21 | Standardværdier er kompilerede. **Serveren kan kun slå fra, aldrig til.** Uden serverforbindelse gælder den kompilerede værdi (spillet kræver ikke server, RC `components/gameClock.ts:1-2` jf. P12e §1) | P12 A5; P12e §3 (S0) | [Afventer ejer] |
| A-TEK-22 | Ufærdig kode merges slukket. **Flag OFF skal være byte-identisk med RC** (save og `g.rng`) og testes i T1 | P12b §3 pkt. 6 | [Godkendt 5.12.2026 (arbejdsmodel)] |
| A-TEK-23 | Et flag tændes først, når funktionen er komplet; hver TF-build er stabil og spilbar med de flag, den har tændt | P12c §3 | [Godkendt 5.12.2026] |
| A-TEK-24 | Et kill-switch-kald må ikke ændre eller slette save-data; det skjuler/deaktiverer kun funktionen. Data i nye sektioner bevares, mens flaget er slukket | Afledt af A-SAV-02 og P12 A5 | [Afventer ejer] |
| A-TEK-25 | Kill-switch-endpointet ligger i api-server og kræver samme deploy-godkendelse som A-TEK-40 | P12 A5 ("afhænger af api-server") | [Afventer ejer] |

### 2.4 Privatliv

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-TEK-30 | Privatlivspolitik tilgængelig i appen (krav til App Review), placeret i indstillinger bag tandhjulet (A-NAV-04) | P12 A6; P12b WP04 | [Afventer ejer] |
| A-TEK-31 | Eksisterende reklame-samtykke og "privacy options" (RC `components/SponsorMessage.tsx:22-68` [V]) og app-privatlivsmanifestet (RC `app.json:15-37` [V]) bevares uændret | A-INV-04; RC | [Afventer ejer] |
| A-TEK-32 | Ingen del A-funktion indsamler eller sender personoplysninger. Save-eksport (A-SAV-40) indeholder ingen identifikatorer | P12e §4 | [Afventer ejer] |

### 2.5 Serversikkerhed og deploy-forberedelse

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-TEK-40 | Sikkerhedsrettelsen (rate limiter med trusted-proxy-klient-IP, begrænset limiter, CORS-allowlist) på `claude/security-ratelimit-cors` (`e8ef33d`, testet) indgår i fundamentet | P12 A8; BL gruppe 2 pkt. 10 | [Godkendt 4.12.2026] |
| A-TEK-41 | Rækkefølge: stagingtest → særskilt ejergodkendelse → produktion. Agenter forbereder kun (runbook, config-diff); ingen agent deployer | BL gruppe 2 pkt. 10; P12b §2 (RELEASE/SECURITY) | [Godkendt 4.12.2026] |
| A-TEK-42 | Staging (`fci-staging`) er godkendt til og med 31.12.2026 ($1,50/dag, $9 i alt). Stagingtest af A-TEK-40 efter denne dato kræver ny budgetgodkendelse | P12e §1, §3; TF23 §6 | [Afventer ejer] – se §15 nr. 4 |
| A-TEK-43 | De fem uafhængige spærrer for produktionskøb på serveren (flag, produktions-webhook-secret, aktivering i DB, verificeret webhook, minimum app-version; RC `api-server/src/routes/shop.ts:277-306` [V]) og miljøbindingen af wallets (`shop.ts:379-388` [V]) ændres ikke i del A | P12e §1–2 | [Afventer ejer] |

---

## 3. Konfigurationstabel og grænseflader til del B

**Grundregel:** Del A-kode indeholder ingen tal eller regler, som del B kalibrerer. Hvor del A skal bruge en sådan størrelse, læses den fra konfigurationstabellen eller fra en **udbyderfunktion**, som i del A peger på RC's eksisterende formel, og som del B kan udskifte uden ændring i UI'et [Godkendt 5.12.2026, BL "Plan/12d godkendt"; P12d §3.1].

### 3.1 Regler for tabellen

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-CFG-01 | Én konfigurationstabel (`TUNING`, kodekontrakt under `game/contracts/`). Strukturen ejes af SPEC (WP00); værdierne ejes af del B (ENG-ØKONOMI WP11 / SIM WP20) | P12b §2 (SPEC: `game/contracts/*`; ENG-ØKONOMI eneejer af `config.ts`) | [Afventer ejer] |
| A-CFG-02 | Tabellen er **kode, ikke save**. Den må ikke lægges i `g.config`, fordi RC afviser saves med ændret længde på config-arrays (`validConfig`, RC `game/engine.ts:774` [V]; P12 §1.5) | P12 §1.5; P08 §4 | [Afventer ejer] |
| A-CFG-03 | **Økonomiske nøgler har ingen standardværdi i del A.** En funktion, der kræver en økonomisk nøgle, kan ikke tændes, før del B har udfyldt den (flag forbliver OFF) | P12d §3.1 | [Godkendt 5.12.2026] |
| A-CFG-04 | Rene visningsnøgler (fx trin-grænser) må have en **foreløbig** standardværdi fra designkilden, markeret `provisional: true`; del B må overskrive dem uden kodeændring | P12d §3.1; DH pkt. 5 ("grænserne bør kalibreres") | [Afventer ejer] |
| A-CFG-05 | Hver nøgle har: navn, enhed, type, ejer, kilde, status (`provisional`/`locked`) og den TF, hvor den senest blev ændret. En check i T1 afviser ukendte nøgler og manglende enheder | Afledt af A-CFG-01 | [Afventer ejer] |

### 3.2 Nøgler og udbydere, del A bruger

| ID | Nøgle / udbyder | Enhed / type | Bruges af (del A) | Del A-værdi | Udfyldes af | Status |
|---|---|---|---|---|---|---|
| A-CFG-10 | `ui.winChanceBands` | 4 grænser i % → 5 trin | A-DS-30 | Foreløbig: DH pkt. 5 (≥ 75 / 60–74 / 40–59 / 25–39 / < 25) | Del B (kalibrering, også pokal) | [Afventer ejer] |
| A-CFG-11 | `stadium.visualStageRules` | 6 rækker: trin → udløserbetingelse | A-UX-40 | Foreløbig, kun eksisterende tilstand (A-UX-41) | Del B (P13 §8.5, ringe) | [Afklares] – §15 nr. 2 |
| A-CFG-12 | `ui.undoWindowSeconds` | sekunder | A-UX-20 | **5** | – (fast) | [Godkendt 4.12.2026] (BL gruppe 2 pkt. 8) |
| A-CFG-13 | Udbyder `saleValue(player)` | $ | A-UX-10, A-UX-30 | RC's nuværende salgspris (DH spm. 3: `floor(niveau × 0,5)`) | Del B (værdikurve) | [Afventer ejer] |
| A-CFG-14 | Udbyder `wagePerMin(player)` | $/min | A-UX-30 | RC's nuværende løn | Del B (lønbudget, blødt loft) | [Afventer ejer] |
| A-CFG-15 | Udbyder `capacity(dept)` | antal pladser | A-UX-30 | RC `capacities(g)` | Del B (25-loft, overgangsgruppe) | [Afventer ejer] |
| A-CFG-16 | Udbyder `promoteSuggestion(dept)` | ordnet liste + forklaringstekst | A-UX-12 | RC: højeste niveau | Del B (positionsbehov) | [Godkendt 4.12.2026] (BL gruppe 2 pkt. 7) |
| A-CFG-17 | Register `calendar.eventTypes` | typer af kalenderhændelser | A-UX-51 | Senior-kampdag, ungdomsrunde, sæsonstart/-slut | Del B (fødselsdage, pokalrunder, overløbsfrist, talentrapport) | [Godkendt 5.12.2026] (P12d §3.1, BL "Plan/12d godkendt") |
| A-CFG-18 | Register `consequence.kinds` | typer af konsekvenslinjer | A-UX-30 | Kasse, løn/min, kapacitet | Del B (fx lønpres, afgangsgebyr) | [Godkendt 5.12.2026] |
| A-CFG-19 | Pakkedata `rewardMinutes` | minutter pr. pakke | A-NAV-12 | Læses fra RC `lib/api-zod/src/shop.ts:1-30` (12/30/70/150/340) [V]; ingen kopi | Del B (B4/B6, pakkestige) | [Godkendt 5.12.2026] (BL designbeslutning 6: "pakkestørrelser ændres ikke endnu") |
| A-CFG-20 | `perf.*`, `save.maxBytes` | ms, bytes | A-SAV-30–31 | se A-SAV-30–31 | – (del A-budget) | [Afklares] – §15 nr. 5 |

---

## 4. Savearkitektur og migration (rammeværk)

### 4.1 Udgangspunkt i RC 1.2.0 [V]

| Forhold | Fund | Kilde |
|---|---|---|
| Lagring | Lokal AsyncStorage under `club-empire/save/v1`; backup `…:backup` skrives ved hver vellykket indlæsning; ulæselige saves bevares under egne nøgler; intet slettes; `…:pre-league` skrives én gang | RC `game/savePersistence.ts:4-24, 111-153` |
| Format | `Game.version: 2`; `parseSave` migrerer og validerer og fejler med "Your stored save has not been overwritten" | RC `game/engine.ts:55, 1056-1059` |
| Lagringsfrekvens | Hele savet skrives ca. hvert 5. sekund | RC `context/GameContext.tsx:268`; P09 §0 |
| Ukendte top-level-nøgler | Bevares af 1.2.0 ved indlæsning og efterfølgende lagring (målt) | P08 §4; `save-compat.check.ts:117-142` |
| Farlige ændringer | Ny nøgle i `ls` mistes ved reparation; `ls.rev` > `LS_REV` fryser ungdomsligaen i 1.2.0; ekstra element i `Alumnus` eller `Stint` sletter posten/karrieren; længere `g.config`-arrays afvises | P08 §4; P12 §1.5 |
| Test-save | Import findes kun i testbuilds bag D7-vagten (`app.config.js`, `testSaveBuildPolicy.js`); profilen `staging-a` er eneste tilladte | RC `testSaveBuildPolicy.js:5-33`, `eas.json:6-16` |
| Eksport | Findes ikke | P12d §2.1; P12e §1 |

### 4.2 Skema og sektioner

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-SAV-01 | Nye data lægges **kun** i nye top-level-sektioner med eget `rev`. `ls`, `Career`, `Alumnus`, `Stint` og `g.config` ændres ikke i form; `LS_REV` hæves ikke | P08 §4; P12 §1.5 | [Godkendt 4.12.2026] (BL gruppe 1 pkt. 2: versionerede sektioner) |
| A-SAV-02 | Én indgang `loadSection(name, rev)`: manglende eller ugyldig sektion genskabes idempotent; en sektion med højere `rev` end buildet kender bevares urørt og læses ikke | P12 A4; P12 §1.5 | [Afventer ejer] |
| A-SAV-03 | Hver TF-build har et navngivet **skemaversion-id** (fx `TF1`), registreret i en skematabel med sektioner og rev'er. Godkendelsespakken angiver "skemaversion fra → til" (§11) | P12c §3 ("hver mellemversion får sit eget save-skema med test") | [Godkendt 5.12.2026] |
| A-SAV-04 | Hver ny sektion godkendes enkeltvis af ejeren før merge | BL gruppe 1 pkt. 2 | [Godkendt 4.12.2026] |
| A-SAV-05 | **"Save fra nyere version"-skærm:** åbner et ældre build et save med ukendt nyere skema, vises en forklarende skærm; save'et overskrives ikke, og spilleren mister intet | BL gruppe 1 pkt. 2; P12 A4 | [Godkendt 4.12.2026] |
| A-SAV-06 | Del A tilføjer kun de sektioner, der er nødvendige for §7.1–7.2: klubkalenderens checkpoints og en permanent ungdomskamptæller. Placering (`clk` rev 1 og/eller `rec` rev 1) | P12 §1.4 (R1, R3); P08 §0 pkt. 6 | [Afklares] – §15 nr. 7 |
| A-SAV-07 | Sektioner, som 1.2.0 ikke opdaterer, gemmer et **vandmærke** (fx `ls.cal.md` og seniorsæson ved sidste opdatering). Hændelser spillet i 1.2.0 imellem genskabes kun, hvis det kan gøres eksakt; ellers mærkes de "ukendt", og intet opfindes | P08 §4 | [Afventer ejer] |
| A-SAV-08 | Del B-felter (alder, fødselsdage, positioner, karriereprofiler, overgangsgruppe, rivaler, pokal, afskedsregister, legender, komplet historikarkiv `hist`) er **ikke** en del af del A. De tilføjes i del B/WP12 via rammeværket i §4.3 | P12d §3.1; opgavens afgrænsning | [Godkendt 5.12.2026] |

### 4.3 Migrationskæde

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-SAV-10 | Migrationen er en **kæde af trin** 1.2.0 → TF1 → TF2 → TF3 → TF4 (→ TF5/2.0.0). Hvert trin er en ren funktion fra skema N til N+1 med egen test; et save kan springe versioner over ved at køre trinene i rækkefølge | P12c §3 | [Godkendt 5.12.2026] |
| A-SAV-11 | **Idempotens:** samme trin to gange giver samme resultat (samme hash). En migration kan aldrig gennemføres to gange med effekt på samme save; ingen præmie, milepæl eller kreditering udbetales to gange | BL gruppe 7 pkt. 35; P12b §5; P12 §1.6 pkt. 5 | [Godkendt 4.12.2026] |
| A-SAV-12 | **Afbrudt migration:** dræbes appen midt i en migration, er det oprindelige save intakt og læsbart ved næste start, og migrationen køres forfra. Det primære save erstattes først, når det migrerede resultat er skrevet og valideret (samme regel som RC `savePersistence.ts:5-10`) | P12b §5 ("kill midt i migrationen"); BL gruppe 7 pkt. 35 | [Godkendt 5.12.2026 (arbejdsmodel)] |
| A-SAV-13 | Før det første migrationstrin skrives en **før-migrationskopi** under egen nøgle, som aldrig overskrives (mønster: `PRE_LEAGUE_KEY`, RC `savePersistence.ts:22-24, 90-97`) | Afledt af RC-mønstret; P12e §4 ("nuværende save gemmes som backup") | [Afventer ejer] |
| A-SAV-14 | Migrationen ændrer aldrig kasse, Club Cash, købskvitteringer (`shopReceiptIds`) eller Remove Ads-status, medmindre et trin udtrykkeligt er godkendt til det | A-INV-04; RC `engine.ts` (parseSave validerer `shopReceiptIds`) | [Afventer ejer] |
| A-SAV-15 | Testkorpus: syntetiske saves, Build A-saves, golden-saves, små/store/ekstreme saves (5/40/100/400/1000 t) og ejerens eksporterede kopier (når A-SAV-40 findes) | BL gruppe 7 pkt. 35; P12 D11; P12b §6 | [Godkendt 4.12.2026] |
| A-SAV-16 | Rammeværket skal kunne bære del B's samlede migration (D11/WP12, inkl. B5-målene) uden ændringer i rammen; del B leverer kun nye trin | P12d §3.1; BL "B4-tolkning bekræftet og B5-mål godkendt" | [Godkendt 5.12.2026] |

### 4.4 Tur-retur med 1.2.0

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-SAV-20 | Testen **ny → 1.2.0 → ny** skrives **først** i WP02 og kører i T1 mod en **frosset kopi af RC 1.2.0's `parseSave`** i fixtures | P12b §4 (WP02), §10; P12 §1.6 pkt. 5 | [Godkendt 4.12.2026] (BL gruppe 7 pkt. 35) |
| A-SAV-21 | 1.2.0 skal kunne indlæse et save fra enhver del A-build, spille videre og gemme igen uden tab af del A-sektioner. Den nye build skal derefter læse savet korrekt (genskab via vandmærke, A-SAV-07) | BL gruppe 7 pkt. 35; P08 §4 | [Godkendt 4.12.2026] |
| A-SAV-22 | Kompatibilitetsmatrix i CI: {1.2.0, TF1, …} × {indlæs, spil, gem} for hvert korpus-save | P12b WP03; P08 §4 | [Afventer ejer] |

### 4.5 Størrelses- og ydeevnebudgetter

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-SAV-30 | Perf-proxy i T2: klubårsskifte < 50 ms, lagring < 16 ms (Node-proxy); i T3 måles på ældste understøttede iPhone | P12b §5 | [Godkendt 5.12.2026 (arbejdsmodel)] |
| A-SAV-31 | Save-størrelse: hård grænse ≤ 400 KB i T3. Planmål ≤ 250 KB ved 1.000 t (af hensyn til serialisering hvert 5. sekund på Hermes) | P12b §5 (400 KB); P09 §1.2 (250 KB) | [Afklares] – §15 nr. 5 |
| A-SAV-32 | Del A's egne sektioner er små og begrænset af lofter, ikke af spilletid (R1-sektionen < 1 KB) | P12 §1.4 | [Afventer ejer] |

### 4.6 Save-eksport og -import (teknisk kapabilitet, kun testbuilds)

**Ikke en godkendt brugerfunktion** [P12e "Afgrænsning"; BL "Plan/12d godkendt": "teknisk undersøgelse, ikke godkendt brugerfunktion"].

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-SAV-40 | Format: JSON-kuvert med `format`, `schemaVersion`, `appVersion`, `bundleVariant`, `createdAt`, `sha256` af indholdet og selve save'et; maks. 400 KB | P12e §4 | [Afventer ejer] |
| A-SAV-41 | Udelades altid: shop-sessionstokens, wallet-ID, RevenueCat App User ID, clawback-/købsledger og andre identifikatorer. Det skal afklares, hvordan `shopReceiptIds` (kræves som array af `parseSave`, RC `engine.ts` "Shop history is invalid") håndteres, så importen validerer uden at kunne genkreditere køb | P12e §4 | [Afklares] (teknisk, WP02) |
| A-SAV-42 | Transport kun via iOS' delingsark på brugerens initiativ. Ingen upload til server, ingen automatisk deling | P12e §4 | [Afventer ejer] |
| A-SAV-43 | Eksport: altid i testappen; i den rigtige app kun i interne builds bag flag (skjult i indstillinger). Aldrig i produktionsbuilds uden særskilt ejergodkendelse som funktion | P12e §4 | [Afventer ejer] |
| A-SAV-44 | Import: **kun** i testappen og D7-vagtede testbuilds, aldrig i produktionsbuilds. Byggevagten udvides efter samme mønster som `testSaveBuildPolicy.js` (fail closed) | P12e §4; RC `testSaveBuildPolicy.js:1-20` | [Afventer ejer] |
| A-SAV-45 | Ved import: checksum, skemavalidering via `parseSave`, migration via den normale kæde, automatisk backup af nuværende save. Køb krediteres aldrig fra en importeret fil, kun fra serveren | P12e §4 | [Afventer ejer] |

### 4.7 Tidlige migrationstests M0–M3

Den første reelle migrationstest på det oprindelige bundle-ID må ikke vente til TF5 [Godkendt 5.12.2026, BL "Plan/12d godkendt"].

| ID | Trin | Hvornår | Indhold | Enhed og sikkerhedsnet | Kilde | Status |
|---|---|---|---|---|---|---|
| A-SAV-50 | **M0** | Løbende fra implementeringsstart | Automatisk: 1.2.0-tur-retur, korpus, idempotens, afbrudt migration | CI, ingen enhed | P12e §5 | [Afventer ejer] |
| A-SAV-51 | **M1** | Ved TF1 | Ekstra intern build "TF1-orig" på det oprindelige bundle-ID med staging-profil og eksport slået til: Build A med save → opdatér til TF1-orig → kontrollér → geninstallér Build A → kontrollér at 1.2.0 stadig læser save'et → eksportér til testappen | Sekundær iPhone foretrukket; ellers ejerens telefon efter verificeret iCloud-backup og eksport | P12e §5 | [Afventer ejer] |
| A-SAV-52 | **M2** | Ved TF3 (del B-migrationen) | Som M1 med "TF3-orig", på ejerens eksporterede save og Build A-saves, to gange og med afbrydelse | Sekundær iPhone; ejerens kopi først i testappen | P12e §5 | [Afventer ejer] (indhold: del B) |
| A-SAV-53 | **M3** | Ved TF5 | Endelig RC på det oprindelige bundle-ID med rigtige produkter i sandbox | Som M1, derefter ejerens daglige telefon | P12e §5 | [Afventer ejer] |
| A-SAV-54 | Hver "-orig"-build er en ekstra build med særskilt build-godkendelse. Build A skal stadig kunne installeres ved M2 (TestFlight-builds udløber efter 90 dage); uploaddatoen kontrolleres af ejeren | P12e §5–6 | [Afventer ejer] |

---

## 5. Navigation og designsystem

### 5.1 Navigation

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-NAV-01 | Fanebar på alle skærme: **Club · Squad · League · Business · History**. History erstatter More (RC `app/(tabs)/_layout.tsx:11-17` [V]: `more` → `history`) | BL designbeslutning 1; DF "Hvad er samlet" | [Godkendt 5.12.2026] |
| A-NAV-02 | League-ikonet er en tabel (`list.number`), ikke et trofæ. Trofæer flyttes til History | DF "Hvad er samlet", S2.4/A | [Afventer ejer] |
| A-NAV-03 | League viser kun Matchday i del A. Et Cup-segment vises først, når pokalen findes (del B) | A-INV-06; DF S2.4/A | [Godkendt 4.12.2026] (BL gruppe 3 pkt. 14) |
| A-NAV-04 | **Indstillinger bag et tandhjul** (i HUD'en). Alt nuværende indhold i More bevares og flyttes, se tabel 5.1.1 | BL designbeslutning 1 | [Godkendt 5.12.2026] |
| A-NAV-05 | History-fanen er i del A en skal med visning af **eksisterende** data (Trophy Room fra `ls.arc.tro`/`ClubTeam.ttl`/`ls.ms`; Club Records fra `ls.rec`; Season Archive fra `g.league.history`, ring 120; Former Players fra `ls.alu`, loft 300). Trofækortene fra League flyttes hertil. Ingen ny lagring | P12d §3.1 (WP14 "delvis"); P12 B7; P09 §5 | [Afventer ejer] |
| A-NAV-06 | History viser ærligt, hvad eksisterende data dækker (fx "seneste 120 sæsoner"), og tomme tilstande for nye klubber. Legende-mærker, Hall of Legends, afskedsregister og komplet arkiv er del B | P09 §5; P12d §3.1 | [Afventer ejer] |
| A-NAV-10 | **Shop fra saldoen på alle skærme:** et tryk på kassebeløbet i HUD'en åbner Shop. Det skal være tydeligt, at saldoen er en indgang | BL "Afsluttende beslutninger" pkt. 7; BL designbeslutning 1 ("Shop skal fortsat være let tilgængelig") | [Godkendt 5.12.2026] |
| A-NAV-11 | Butikkens logik (`CashShop.tsx`), produkter, priser, Restore og Test Store-/sandbox-adfærd ændres ikke; kun præsentationen restyles | P12 B11; BL designbeslutning 6 | [Godkendt 5.12.2026] |
| A-NAV-12 | Hver pengepakke viser "≈ N min of income", beregnet dynamisk fra pakkedata (A-CFG-19) og aktuel indtjening. "What this can buy now" (dynamiske investeringseksempler) er del B | BL designbeslutning 6 ("godkendt som princip"); P12d §3.1 (WP17 "delvis"); DH pkt. 4 | [Godkendt 5.12.2026] (princip) |
| A-NAV-13 | Eksisterende indgang til Shop i Business må bevares | A-INV-09 | [Afventer ejer] |
| A-NAV-14 | Pakkelinjen lyder "≈ N min of passive income", ved gulvsatsen "≈ N min at min. passive rate". Kun ordlyd; beløb uændret. Flag `shop.passiveIncomeText` (kræver `shop.minutesOfIncome`) | plan/17 A3; BL "Forbedringer før lancering godkendt" (6.12.2026) | [Godkendt 6.12.2026] |
| A-NAV-15 | Shop-beskeder og grå knappers begrundelser vises i almindeligt spillersprog uden udviklerord ("RevenueCat", "webhook", "quote service", "locked … quote", "locked reward service", "Test Store"); kendte RC-tekster mappes til en spillertekst med samme betydning, ukendte med en udviklerterm til en generisk besked. Kun visning: den gemte fejltilstand, købs-, quote- og restore-stier er uændrede. Flag `shop.playerMessages` (WP17, `serverMayDisable`, uafhængigt af `shop.minutesOfIncome`); OFF = RC 1.2.0-tekst. Kode `components/shopErrorText.ts`, check `game/shop-error-text.check.ts` | Produktreview 2.0.0 pkt. 7 (D4); review R2/R3 (`reviews/REVIEW-review-defect-fixes-cf7fca7.md`); BL "fejlrettelser fra produktgennemgangen" (TF-B) | [Fejlrettelse fra produktreview, koordinator 6.12.2026; flagets lanceringsstatus godkendes af ejeren efter TF-B] (fejlrettelse; iPhone-test i TF-B, testflight/32 §2) |
| A-NAV-20 | Kort visningsnavn **"FC Inc."** under app-ikonet; det fulde App Store-navn bevares (App Store Connect røres ikke). Teknisk vej (Expo-navn/`CFBundleDisplayName`) afklares i WP06; RC har i dag `"name": "Football Club Inc"` (`app.json:3` [V]) | BL "Afsluttende beslutninger" pkt. 7; BL "Plan/12c godkendt" (må indgå i TF1) | [Godkendt 5.12.2026] |

**Tabel 5.1.1 – Placering af nuværende More-indhold** (RC `app/(tabs)/more.tsx:159-207` [V])

| Indhold i dag | Ny placering | Status |
|---|---|---|
| Club identity (redigér navn, forkortelse, farver, crest) | Indstillinger | [Afventer ejer] |
| Milestones (claim) | [Afklares]: History (Trophy Room) eller Club | [Afklares] – §15 nr. 8 |
| "Load test save" (kun testbuilds, D7) | Indstillinger (kun testbuilds) | [Afventer ejer] |
| Danger zone: Reset club | Indstillinger | [Afventer ejer] |
| Developer-værktøjer (kun `__DEV__`) | Indstillinger (kun `__DEV__`) | [Afventer ejer] |
| Nyt: privatlivspolitik (A-TEK-30), eksport i interne builds (A-SAV-43) | Indstillinger | [Afventer ejer] |

### 5.2 HUD og skærmskelet

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-DS-01 | Én HUD i to varianter: Club (identitet + to piller: netto/min og kampdag; ca. 168 pt) og kompakt på alle andre faner og undersider (kasse, netto/min under kassen, kampdagsring; ca. 114 pt). Implementeres ét sted (`Screen`, RC `components/ui.tsx:241` [V]) | DF "Hvad er samlet"; P12 B1 | [Afventer ejer] |
| A-DS-02 | Bundinset: intet indhold ligger fast under fanebaren | DF S1.11 | [Afventer ejer] |
| A-DS-03 | Dokken findes kun på Club. Kampbanneret ligger over dokkens overkant i højst 72 pt og dækker aldrig dokkens knapper | DF "H"; DH pkt. 9 | [Afventer ejer] |

### 5.3 Typografi og tal

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-DS-10 | **Big Shoulders** (display, SIL OFL) til større tal (kasse, score, beløb) med tabelcifre; **Inter** til mindre tal og al brødtekst. Big Shoulders bruges aldrig til brødtekst | BL "Afsluttende beslutninger" pkt. 7; BL designbeslutning 2; tokens.css v1.1 | [Godkendt 5.12.2026] |
| A-DS-11 | Grænse mellem Big Shoulders og Inter: 15 pt; højst 4 betydende cifre i HUD og på knapper | DH pkt. 3 | [Afventer ejer] – §15 nr. 6 |
| A-DS-12 | Betingelse: god læsbarhed på fysiske telefoner og ved store pengebeløb, testet på 2–3 iPhones (SE, 15, Pro Max) i dagslys, før skrifttypen låses | BL designbeslutning 2; DH spm. 7 | [Godkendt 5.12.2026] |
| A-DS-13 | **12 pt-gulv** for al tekst (ca. 57 steder i koden). Undtaget kun den native fanebar og crest-monogrammet | P12 B9; P12b WP06; DF "B / S2.9"; tokens.css `--t-caption` | [Afventer ejer] |
| A-DS-14 | Syv tekststørrelser (caption 12, footnote 13, body 15, headline 17, title3 20, title2 24, title1 32) og fire display-talstørrelser (22/30/44/64) som tokens | tokens.css v1.1 | [Afventer ejer] |
| A-DS-15 | **Forkortede beløb** (RC `game/money.ts:7-15` [V]: K/M/B/T/Qa) skal kunne vises med **præcis værdi ved behov** (fx tryk/langt tryk og i VoiceOver-etiketten). Interaktionsform fastlægges i WP06 | BL "Afsluttende beslutninger" pkt. 7 | [Godkendt 5.12.2026] |

### 5.4 Farver og tokens

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-DS-20 | Designtokens fra `tokens.css` v1.1 indføres i `constants/colors.ts`. Basispaletten ("Floodlit Saturday") bevares 1:1; ændringer efter v1 er kun additive og markeres CHANGED | tokens.css v1.1 (header); P12 B9 | [Afventer ejer] |
| A-DS-21 | Semantiske roller: positivt beløb på lys = turf `#1B7A43`; negativ tekst = `#B3261E`; `--c-alert` kun til fyld/prikker, aldrig tekst på lys baggrund | tokens.css v1.1 (Semantic) | [Afventer ejer] |
| A-DS-22 | Afdelingsfarver er tokens, så Talent-farven kan skiftes ét sted. **Talent forbliver den nuværende farve**, indtil ejeren har godkendt hindbær (`#D9467A`/`#A3254F`) visuelt | BL designbeslutning 4; BL "Afsluttende beslutninger" pkt. 7; DH pkt. 2 | [Afventer ejer] (hindbær ikke godkendt) |
| A-DS-23 | Kontrast ≥ 4,5:1 for tekst; trykflader ≥ 44 × 44 pt | DT "Faste rammer"; P12 B9 | [Afventer ejer] |
| A-DS-24 | Tokens v1.1 tilføjer `--c-transition` og `--c-farewell`. De defineres i del A, men bruges først af del B-funktioner | tokens.css v1.1 | [Afventer ejer] |

### 5.5 Sejrschance

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-DS-30 | **Visningsprincip: fem forståelige trin** (ord + 5 pips) i stedet for procent. Gælder alle steder, hvor sejrschance vises i dag (RC `app/(tabs)/index.tsx:163`, `app/team/[id].tsx:102`, `components/DepartmentLeague.tsx:87` [V]), inkl. tilgængelighedsetiketter. Motoren (`winChance`) ændres ikke | BL "Afsluttende beslutninger" pkt. 7; BL designbeslutning 7 ("uden falsk præcision"); DH pkt. 5 | [Godkendt 5.12.2026] |
| A-DS-31 | Trin-grænser og trin-navne læses fra `ui.winChanceBands` (A-CFG-10). Foreløbige navne: Strong favourite, Favourite, Even, Underdog, Big underdog | DH pkt. 5, spm. 5 | [Afventer ejer] |

### 5.6 Tilgængelighed

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-DS-40 | **Reduce Motion:** kun fades ≤ 120 ms; ingen konfetti, skalering eller flyv-animationer | DF "Reduce Motion"; tokens.css (`prefers-reduced-motion`); P12 B10 | [Afventer ejer] |
| A-DS-41 | **Dynamic Type** (basal): rækker vokser og ombrydes; HUD-tekst har loft på 1,3×; klubnavnet afkortes; testet til xxxLarge | DF "Dynamic Type"; DG pkt. 6 | [Afventer ejer] |
| A-DS-42 | Snapshots re-baselines efter B9/B10 (af QA, ikke implementøren) | P12 B10; A-TEK-16 | [Afventer ejer] |
| A-DS-43 | Fuld VoiceOver-runde og AX-størrelser over xxxLarge er uden for del A (C6, senere) | P12 §4 C6 | [Afventer ejer] |

---

## 6. Brugeroplevelse

Prioriteter [Godkendt 5.12.2026, BL "Design og brugeroplevelse – prioriteter"]: færre klik, mindre scrolling, hurtig adgang til de vigtigste handlinger, direkte salg/træning/oprykning fra spilleroversigten, tydelige økonomiske konsekvenser, synlig progression, ensartet navigation, meningsfulde handlinger i korte sessioner.

### 6.1 Direkte handlinger

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-UX-01 | Målbare klik-mål: Shop 1 tryk fra enhver skærm (A-NAV-10); Sell 2 tryk fra rækken; Train og Promote direkte i rækken | BL gruppe 2 pkt. 7; BL "Design og brugeroplevelse"; P12 B1, B3 | [Godkendt 4.12.2026 og 5.12.2026] |
| A-UX-02 | Tryk på en spillerrække folder Train / Sell / Card ud; swipe er kun genvej. Direkte "Move up" i afdelingen | DH pkt. 8 | [Afventer ejer] |
| A-UX-03 | Én række pr. spiller og accordion pr. hold (basis: `TeamOverview.tsx`, `PlayerRow` i `squad.tsx`); eksisterende handlinger flyttes ind, ingen motorændring | P12 B3 | [Afventer ejer] |
| A-UX-04 | Rækken i del A viser kun data, der findes i RC. Det **endelige spillerlayout** (alder, position, stjerner, profil) venter på del B; rækken bygges, så felter kan tilføjes uden omskrivning (feltliste fra en view-kontrakt) | P12d §3.1 (WP16 "delvis") | [Godkendt 5.12.2026] |
| A-UX-10 | Sell bruger `saleValue` (A-CFG-13) og viser beløbet før bekræftelse | P12 B4; A-CFG-13 | [Afventer ejer] |
| A-UX-11 | Standardsortering = niveau. Sortering er udvidelig; i del A også løn og salgsværdi. Alder og position tilføjes i del B | BL gruppe 2 pkt. 7 | [Godkendt 4.12.2026] |
| A-UX-12 | "Promote best" foreslår ud fra `promoteSuggestion` (A-CFG-16) og viser en forklaring. Brugeren kan altid selv vælge spillere | BL gruppe 2 pkt. 7 | [Godkendt 4.12.2026] |

### 6.2 Flervalg og Undo

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-UX-20 | Undo i **5 s** efter salg (og andre handlinger, der frigives til Undo) | BL gruppe 2 pkt. 8 | [Godkendt 4.12.2026] |
| A-UX-21 | **Invariant:** Undo gendanner spilleren og økonomien præcist (kasse, løn, kapacitet) uden mulighed for dobbeltbetaling, overskridelse af trupkapacitet eller andre økonomiske smuthuller | BL gruppe 2 pkt. 8 | [Godkendt 4.12.2026] |
| A-UX-22 | **Invariant:** Undo bortfalder ved kampdag, sæsonskifte og når appen går i baggrunden | P12b §5 | [Godkendt 5.12.2026 (arbejdsmodel)] |
| A-UX-23 | **Invariant:** Bogholderi Σ flows = Δcash holder i al fuzz, også med Undo | P12b §5; P12c §1 | [Godkendt 5.12.2026 (arbejdsmodel)] |
| A-UX-24 | Flervalg ("Select"): vælg flere spillere og udfør én samlet handling (fx sælg, ryk op) med samlet konsekvens (A-UX-30). Undo af en samlet handling er atomisk (alle eller ingen) | BL "Afsluttende beslutninger" pkt. 7 ("flervalg og samlede handlinger"); DH pkt. 8; DG pkt. 3 | [Godkendt 5.12.2026] |
| A-UX-25 | Anbefalet implementering: Undo som forsinket `dispatch` i UI'et (handlingen sendes til motoren først, når vinduet udløber eller bortfalder) | P12 B4 | [Afventer ejer] |
| A-UX-26 | Dedikeret invariant-suite for Undo og flervalg (tests skrevet af testagenten), med to reviewere + kritiker | BL gruppe 2 pkt. 8; P12b §5–6 | [Godkendt 4.12.2026] |

### 6.3 Synlige konsekvenser

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-UX-30 | Generisk **konsekvensvisning** på handlinger og samlede handlinger: Δkasse, Δløn/min og Δkapacitet (registret `consequence.kinds`, A-CFG-18). Værdier kommer altid fra udbyderfunktioner, aldrig fra tal i UI'et | BL "Afsluttende beslutninger" pkt. 7; P12d §3.1 | [Godkendt 5.12.2026] |
| A-UX-31 | Genbrug `Btn`/`CostBtn` med `sub` og `reason` (RC `components/ui.tsx:302-320` [V]). Deaktiverede knapper forklarer hvorfor | P12 B8 | [Afventer ejer] |
| A-UX-32 | Konsekvenstekster må ikke være vildledende og må ikke love udfald | A-INV-08 | [Godkendt 5.12.2026] |

### 6.4 Club-skærmen og stadion

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-UX-35 | Stadionet forbliver Club-fanens visuelle hovedelement. **Stadionkort med fuldskærm** | BL designbeslutning 5 | [Godkendt 5.12.2026] |
| A-UX-36 | Stadionvindue ≥ 300 pt; næste-skridt-kort (basis `FirstSteps.tsx`); "Since you left" (basis: nuværende offline-kort, RC `index.tsx:76-88`); dok med de eksisterende knapper. `Grounds*.tsx` ændres ikke | P12 B2; DF S2.2 | [Afventer ejer] |
| A-UX-37 | **Ret overlap:** ingen tekst må ligge under eller oven på trykbare elementer på Club (kendt fejl: gennemsigtig dok, "Needs you"-tekst under knapperne). Et automatisk overlap-tjek (model: `H-opfoelgning/src/overlap-check.js`) køres i screenshot-harnessen | BL "Design og brugeroplevelse" ("ret kendte prototypefejl, bl.a. overlappende tekst på Club-skærmen"); DH pkt. 9 | [Godkendt 5.12.2026] |
| A-UX-38 | "Since you left" og andre offline-opsummeringer må kun vise det, der faktisk er sket (ingen kampe, A-INV-01) | A-INV-01; RC `index.tsx:86` | [Godkendt 5.12.2026] |
| A-UX-39 | Omfarvning af stadionkunsten i klubbens farver er "på sigt" og ikke en del af del A (C7) | BL designbeslutning 5; P12 C7 | [Afventer ejer] |

### 6.5 Seks visuelle stadiontrin

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-UX-40 | **Seks grafiske stadiontrin** ved lanceringen. Del A leverer komponenten, der viser trin 1–6, trinskift-arket og funktionen `stadiumStage(game)`, som slår op i `stadium.visualStageRules` (A-CFG-11) | BL "Afsluttende beslutninger" pkt. 7; BL "Fastholdt"; P12d §3.1 (WP15 "ja, med betingelse") | [Godkendt 5.12.2026] |
| A-UX-41 | Trinnene knyttes til **eksisterende** stadionniveau via en tabel. RC har i dag 0 (ikke ejet) + 4 visuelle niveauer fra tribunernes gennemsnit (`visualStages().stadium`, RC `game/grounds.ts:33-40, 51-67` [V]). Foreløbig tabel nedenfor | P12d §3.1; DH pkt. 7 | [Afklares] – §15 nr. 2 |
| A-UX-42 | Den endelige udløsertabel (trin 3–6 knyttet til stadionringe) er del B og ændrer kun tabelindholdet, ikke komponenten | P13 §8.5 og §9 ("låst, kunst afventer BP3"); P12d §3.1 | [Godkendt 5.12.2026] (struktur) |
| A-UX-43 | Et trin må aldrig gå tilbage, når spilleren har nået det (ingen visuel straf) | Afledt af `visualTier` ("thresholds never skip a purchase", RC `grounds.ts:33`) | [Afventer ejer] |

**Tabel 6.5.1 – Stadiontrin (struktur godkendt; udløsere [Afklares])**

| Trin | Navn (P13 §8.5) | Endelig udløser (del B, P13) | Foreløbig udløser i del A (kun eksisterende tilstand) |
|---|---|---|---|
| 1 | Græsbane | start | `stadiumOwned = false` |
| 2 | Første tribune | ligastart | [Afklares]: `visualStages().stadium = 1` eller seniorligaens start |
| 3 | Lukket stadion | ring 1 | [Afklares]: `visualStages().stadium = 2` |
| 4 | Stort stadion | ring 3 | [Afklares]: `visualStages().stadium = 3` |
| 5 | Arena | ring 5 | [Afklares]: `visualStages().stadium = 4` |
| 6 | Ikonisk arena | ring 6 | Ikke nåeligt før del B (DH pkt. 7: trin 6 kræver ringe og ny kunst) |

Kunsten til de seks trin afventer visuel godkendelse (BP3; P12b §8).

### 6.6 Én offentlig klubkalender

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-UX-50 | **Én offentlig klubkalender** med tydelig sondring mellem klubår (seniorsæson) og afdelingernes turneringer | BL "Afsluttende beslutninger" pkt. 7 | [Godkendt 5.12.2026] |
| A-UX-51 | Kalenderen er en **udvidelig hændelsesliste** (register `calendar.eventTypes`, A-CFG-17), så del B kan tilføje fødselsdage, pokalrunder, overløbsfrist og talentrapport uden omskrivning | P12d §3.1 | [Godkendt 5.12.2026] |
| A-UX-52 | Kalenderen afledes kun af kampdage spillet i appen; den forudsiger eller afvikler intet offline | A-INV-01 | [Godkendt 5.12.2026] |

(Tællerne og sæsonetiketterne bag kalenderen er specificeret i §7.1.)

### 6.7 Sæsonbanner (flag `ui.seasonBanner`; kun visning)

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-UX-60 | Sæsonbanneret viser sæsonresultatet ("Season N finished"); oprykning, nedrykning og mesterskab går forud for "X retired". Pensioneringer og sidste kamps resultat vises på en nedtonet linje, aldrig tabt. Hændelser, rækkefølge, timer og reklamer uændrede | plan/17 A1; BL "Forbedringer før lancering godkendt" (6.12.2026) | [Godkendt 6.12.2026] |
| A-UX-61 | CHAMPIONS-variant for 1.-plads i Division 1 og større oprykningsvariant (trofæ-/pilmotiv, success-haptik). Reduce Motion: kun fade ≤ 120 ms; VoiceOver annoncerer udfaldet | plan/17 A2; samme BL-post | [Godkendt 6.12.2026] |
| A-UX-62 | En præmie under 1 % af sidste kampdags netto må nedtones visuelt, men **aldrig skjules** (står først på sin linje og i VoiceOver-teksten) | plan/17 A4 med ejerens justering; samme BL-post | [Godkendt 6.12.2026] |

---

## 7. Eksisterende funktioner og nødvendige rettelser

Rodårsag [V, P12 §1.1]: to uafhængige kalendere. Senior `g.league.season` (12 runder, `config.ts:53`) og ungdom `ls.cal.season` (10 runder, egen timer før seniorligaen); UI'et kalder begge "Season" (10 t: 13 mod 8; 1000 t: 1201 mod 999).

### 7.1 Sæsontal og klubkalender (R1)

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-FIX-01 | Offentligt "Season N" = **seniorsæsonen (klubåret)** overalt (S1–S12 i P12 §1.2). Ingen visning må vise ungdomssæsonens tæller som "Season" (test: 10 t → 8, 1000 t → 999, aldrig 13 eller 1201) | BL gruppe 2 pkt. 6; P12 §1.4 R1, §1.6 pkt. 1 | [Godkendt 4.12.2026] |
| A-FIX-02 | Ungdomsturneringer mærkes tydeligt som ungdom ("Youth season 31"/"Y31", også i trofæskab), ungdomsrunden som "Youth round 4/10" | BL gruppe 2 pkt. 6; P12 §1.4 R1 | [Afklares] – §15 nr. 1 |
| A-FIX-03 | Visning før seniorligaen starter ("Pre-season" / "Season 1 starts when your senior team is ready") | P12 §1.4 R1, §8 pkt. 4 | [Afventer ejer] – §15 nr. 1 |
| A-FIX-04 | Implementering: én hjælper i `views.ts` (`clubSeasonOfYouth`) bruges alle steder; lint: `ls.cal.season` må ikke bruges uden for hjælperen. `ls.cal.season` beholdes som intern nøgle; intet omnummereres | P12 §1.4 R1, §1.6 | [Afventer ejer] |
| A-FIX-05 | Checkpoints `[md, seniorSeason, seniorRound]` ved hvert skift i seniorligaens aktiv-status gemmes i en ny sektion (A-SAV-06). Backfill ved første indlæsning er idempotent; begrænset fejl i gamle ungdomsetiketter efter seniorpause dokumenteres. Dobbelte etiketter (to ungdomssæsoner i én klubsæson) håndteres i visningen | P12 §1.4 R1, §1.6 pkt. 2 | [Afventer ejer] |

### 7.2 Kamptællere

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-FIX-10 | **Seniorkamp-tæller** = `(L.season − 1) × matchesPerSeason + L.round` (ikke `history.length × 12`, som står stille efter 120 sæsoner pga. historik-ringen, C1; RC `views.ts:1037`, `engine.ts:610`). Ved 1000 t vises ≈ 11.988, ikke ≈ 1.440. Ingen save-ændring | BL "Design og brugeroplevelse" ("rettelse af seniorkamptæller"); BL gruppe 2 pkt. 7; P12 §1.3 C1, §1.4 R3 | [Godkendt 4.12.2026] |
| A-FIX-11 | **Ungdomskamp-tæller** er permanent og falder aldrig (i dag Σ `ls.teams[].tot`, som falder, når `pruneDissolved` beskærer opløste hold, C2; `core.ts:144-158`). Backfill = Σ `tot` ved første indlæsning; tidligere beskårne hold kan ikke genskabes, og det dokumenteres. Fuzz: falder aldrig over 2000 kampdage | P12 §1.3 C2, §1.4 R3, §1.6 pkt. 4 | [Afventer ejer] |
| A-FIX-12 | **Walkovers tæller som officielle turneringsresultater** (stilling, point, titler) **men ikke som spillede kampe** i spiller- og klubstatistik. Ungdomstælleren øges kun for spillede kampe (i dag tæller `tot` walkovers, `archive.ts:68`) | BL "Afsluttende beslutninger" pkt. 7; P12 §1.3 C3 | [Godkendt 5.12.2026] |
| A-FIX-13 | Milepælen "Club history … seasons" tæller seniorsæsoner (i dag ungdomssæsoner, C4). Allerede opnåede milepæle bevares, og ingen milepælsbelønning udbetales igen | P12 §1.3 C4, §1.4 R3, §1.6 pkt. 5 | [Afventer ejer] |

### 7.3 B1/B1b: pensionistens sidste kamp og topscorerprisen (R2/N6)

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-FIX-20 | **B1:** en spiller, der går på pension eller forlader klubben, får sin sidste seniorkamp krediteret. Kun de 11, der spillede, får kampe og mål (i dag krediteres efter `endSeason`, så pensionisten mangler, og nr. 12 kan få mål; målt 15 af 15) | BL "Klubhistorik – ejerens vurdering" ("rettes i næste version"; "kun spillere, der faktisk deltog, må få registreret mål"); P08 §3; P09 §4.4 | [Godkendt 4.12.2026] |
| A-FIX-21 | **B1b:** en afgående spiller, der fører topscorerløbet, kan vinde sæsonens topscorerpris (sker i 15–18 % af sæsonerne) | P09 §0 pkt. 7, §4.4; P12 §1.3 | [Afventer ejer] (fejlrettelse; samme ejerbeslutning som A-FIX-20 dækker "sidste kamp") |
| A-FIX-22 | Implementering: flygtigt XI-snapshot før `playMatchday` (gemmes ikke); rækkefølge `syncCareers` → `creditMatch(snapshot)` → `syncSenior`/`closeScorerSeason` → `retireMissing`. Uden snapshot (gammel rapport) bruges dagens adfærd | P09 §4.4; P12 §1.4 R2 | [Afventer ejer] |
| A-FIX-23 | `g.rng` og økonomien er **byte-identiske** med RC; kun `ls.car/alu/tsc` ændres. Golden-diff kun i `ls` registreres og indgår i den samlede re-baseline | P12 §1.4 R2; BL gruppe 2 pkt. 7 ("golden re-baseline i den samlede re-baseline") | [Godkendt 4.12.2026] |
| A-FIX-24 | Tests (i)–(vi): pensionist i XI i runde 12 får +1 kamp; kampe pr. seniorkamp = min(11, seniorer ved kickoff); mål kun til XI; førende afgående vinder prisen; `g.rng`/økonomi byte-identisk; tur-retur → 1.2.0 → ny | P09 §4.4 pkt. 6; P12 §1.6 pkt. 3 | [Afventer ejer] |
| A-FIX-25 | Positionsvægtet målfordeling (N5) er **ikke** en del af del A; fordelingen ændres højst én gang (ved positioner i del B) | P09 §4.2 | [Afventer ejer] |

### 7.4 Bevarelse af eksisterende funktioner og køb

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-BEV-01 | Alle eksisterende funktioner forbliver tilgængelige efter navigationsændringen (tabel 5.1.1), herunder ungdomsligaer, oprykning mellem afdelinger, automatisk sæsonskifte, milepæle, offline-indtjening (2-timersloft), reklamebelønning og klubidentitet | BL designprioriteter ("velfungerende funktioner"); TF23 §1 | [Godkendt 5.12.2026] |
| A-BEV-02 | Pengepakker krediteres kun af serveren, præcis én gang (også efter genstart); Remove Ads bevares og kan gendannes (Restore) | TF23 §1, §3; A-INV-04 | [Godkendt 4.12.2026] |
| A-BEV-03 | Reklamefrekvensen er uændret (maks. én interstitial efter hver anden seniorkamp); test-annoncer i testbuilds; rigtige annoncer kræver ikke-DEV + `EXPO_PUBLIC_ADMOB_LIVE_ADS=true` + App Store-miljø (RC `components/ads.ts:117-128` [V]) | BL gruppe 4 pkt. 19; P13 §9 ("Annoncer: uændret, låst") | [Godkendt 4.12.2026] |
| A-BEV-04 | D7-vagten for "Load test save" (fail closed; kun profilen `staging-a`) bevares og udvides kun efter samme mønster | RC `testSaveBuildPolicy.js`, `app.config.js:1-11` [V]; TF23 §3 | [Afventer ejer] |
| A-BEV-05 | Regressionstests for eksisterende adfærd (`check:shopCredit`, `check:shopSync`, `check:adPolicy`, `check:offline`, `check:clock`, `test-save-build-guard`, shop-integration) forbliver grønne i T1 | TF23 §3 | [Afventer ejer] |

---

## 8. Separat testapp "FC Inc. Test"

**Status: ønsket som udgangspunkt [Godkendt 5.12.2026, BL "Plan/12d godkendt"]. Intet oprettes, før omkostninger og tekniske konsekvenser er afklaret** (EAS-plan/buildkvote, Test Store-produkter i RevenueCat, Build A's uploaddato, sekundær iPhone; P12e §6).

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-APP-01 | Testappen kører side om side med den almindelige app og bliver på sigt et permanent internt udviklingsmiljø | BL "Plan/12d godkendt" | [Godkendt 5.12.2026] |
| A-APP-02 | Eget bundle-ID og visningsnavnet **"FC Inc. Test"**. Bundle-ID-endelse (`.test` eller `.internal`) | P12e §2; P12d §2.2 | [Afklares] (navn: kildeafvigelse, §16) |
| A-APP-03 | Ikon: samme motiv med tydelig **TEST**-markering og afvigende baggrund. Afhænger ikke af ikonrunden I-ikon | BL "Plan/12d godkendt"; P12e §2 | [Godkendt 5.12.2026] |
| A-APP-04 | **Testappen må aldrig kunne gennemføre rigtige produktionskøb eller ændre produktionsdata** | BL "Plan/12d godkendt" | [Godkendt 5.12.2026] |
| A-APP-05 | Isolation: lokale saves (adskilt af iOS pr. bundle-ID); testdata (kun syntetiske saves, korpus, eksporterede kopier, sandbox-/Test Store-wallets); betalinger kun RevenueCat Test Store (ingen `appl_`-nøgle, ingen IAP-produkter på testappens App Store-post); eksisterende RevenueCat-konfiguration ændres ikke; kun staging-domæne; kun Googles demo-annonce-ID'er | BL "Plan/12d godkendt"; P12e §2 | [Godkendt 5.12.2026] (krav om isolation); løsning [Afventer ejer] |
| A-APP-06 | Fem uafhængige lag mod rigtige køb: (1) byggevagt, der fejler ved `appl_`-nøgle, `EXPO_PUBLIC_ADMOB_LIVE_ADS`, produktionsdomænet eller forkert bundle-ID; (2) ingen StoreKit-nøgle; (3) ingen produkter på App Store-posten; (4) serveren godkender aldrig Test Store som PRODUCTION (`shop.ts:379-388`); (5) kun staging-domæne | P12e §2 | [Afventer ejer] |
| A-APP-07 | Testappen fungerer fuldt uden server (S0); købstest kun i korte, særskilt godkendte stagingvinduer (S1) | P12e §3 | [Afventer ejer] – §15 nr. 4 |
| A-APP-08 | Test Store i klienten findes i dag kun i `__DEV__` (RC `CashShop.tsx:53, 184-189` [V]). At gøre den tilgængelig i testappens builds sker kun bag byggevagten | P12e §1–2; BL gruppe 2 pkt. 10 ("Test Store-nøgle i fundamentsetapen") | [Afventer ejer] |
| A-APP-09 | Varianten styres af én miljøvariabel i `app.config.js` (`APP_VARIANT`); den rigtige apps konfiguration ændres ikke | P12d §2.2 | [Afventer ejer] |
| A-APP-10 | Oprettelse kræver særskilt godkendelse af: (a) app-post i App Store Connect, (b) brug af Test Store-appen/produkterne, (c) build-ændringen i `app.config.js`/`eas.json`. Ingen certifikater slettes eller tilbagekaldes | P12d §2.6; P12e §6 | [Godkendt 5.12.2026] (BL: "ingen nye apps … før omkostninger er afklaret") |
| A-APP-11 | Hybridmodel: TF1–TF4 i testappen; TF5 og "-orig"-builds (M1–M3) på det oprindelige bundle-ID | P12d §2.6; P12e §5 | [Afventer ejer] – §15 nr. 3 |

---

## 9. Trinvise TestFlight-builds TF1–TF5

Hver build er stabil, sammenhængende og spilbar og kræver særskilt godkendelse; rækkefølgen må justeres efter afhængigheder [Godkendt 5.12.2026, BL "Arbejdsmodel godkendt", "Plan/12c godkendt"].

| ID | Build | Indhold | Del | Spilbarhedskriterium | Kilde | Status |
|---|---|---|---|---|---|---|
| A-TF-01 | **TF1 Teknisk fundament** | Save-rammeværk + 1.2.0-tur-retur (§4), CI/T2 (§2.2), flag/kill-switch (§2.3), privatliv (§2.4), sikkerhedsrettelsen (§2.5), én klubkalender og rettede sæson-/kamptællere inkl. B1/B1b (§7), **"FC Inc."** (A-NAV-20), **Shop via saldoen** (A-NAV-10) | A | Spillet opfører sig som 1.2.0, med rettede tællere. 1.2.0-saves loader og kan gemmes tilbage | P12c §3; BL "Plan/12c godkendt" | [Godkendt 5.12.2026] (struktur og TF1-tilføjelser) |
| A-TF-02 | **TF2 Design og brugeroplevelse** | HUD, faner, History-skal, Big Shoulders/Inter, tokens, 12 pt, Club/stadion med 6-trins-komponent, kampbanner, direkte handlinger + flervalg + Undo på **eksisterende** mekanik, konsekvensvisning, sejrschance i 5 trin, Reduce Motion/Dynamic Type | A | Ny skal på uændret spilmotor; ingen økonomiændring | P12c §3 | [Godkendt 5.12.2026] (struktur) |
| A-TF-03 | TF3 Generationer | Alder, positioner, økonomi, samlet migration m.m. | B | – | P12c §3 | [Godkendt 5.12.2026] (struktur) |
| A-TF-04 | TF4 Dynasti og klubliv | Stjernekraft, Div 1 V2, pokal, historikdata, ringe | B | – | P12c §3 | [Godkendt 5.12.2026] (struktur) |
| A-TF-05 | TF5 RC 2.0.0 | Samlet kalibrering, exploit, perf, golden re-baseline, release | A+B | T3 grøn + iPhone-P0 + staging-soak | P12c §3 | [Godkendt 5.12.2026] (struktur) |

| ID | Krav | Kilde | Status |
|---|---|---|---|
| A-TF-10 | TF1 forudsætter godkendt del A (WP00) og særskilt implementerings- og build-godkendelse. Første TF1 er et foreløbigt mål ca. 4.–15. januar 2027, ikke en deadline | BL "Plan/12d godkendt"; P12d §4 | [Godkendt 5.12.2026] |
| A-TF-11 | Fysisk iPhone-test af ejeren ved hver TestFlight-build | BL "Arbejdsmodel godkendt" | [Godkendt 5.12.2026] |
| A-TF-12 | En TestFlight-build på det oprindelige bundle-ID erstatter den installerede app og migrerer ejerens save. Før første installation: verificeret backup og/eller sekundær enhed; 1.2.0-tur-retur er krav fra TF1 | P12c §3 ("Risiko ved iPhone-test"); P12e §5 | [Afventer ejer] |
| A-TF-13 | Bygges TF1 i testappen, vises navnet "FC Inc. Test"; "FC Inc." ses først på det oprindelige bundle-ID (TF1-orig/M1 eller TF5) | Afledt af A-APP-02 og A-NAV-20 | [Afventer ejer] |
| A-TF-14 | TF2 kræver ikke ikon og Talent-farve: del A bruger nuværende ikon og nuværende Talent-farve via tokens, indtil de er godkendt | BL designbeslutning 3–4; BL "App-ikon" | [Afventer ejer] |

---

## 10. Arbejdsmodel og kapacitet

### 10.1 Arbejdsmodel [Godkendt 5.12.2026, BL "Arbejdsmodel godkendt", "Plan/12c godkendt"]

| ID | Krav | Kilde |
|---|---|---|
| A-ARB-01 | Specialiserede udviklingsagenter, én pr. arbejdspakke og gren; uafhængige reviewagenter med frisk kontekst, der læser spec før diff | BL "Arbejdsmodel godkendt"; P12c §1 |
| A-ARB-02 | **Én ansvarlig agent pr. fil.** Koordinatoren fører ejerskabslisten (fil → WP); ændringer i en andens fil kræver en kontrakt-PR fra filens ejer | P12c §1; P12b §3 |
| A-ARB-03 | Tests skrives uafhængigt af implementeringen; ekstra QA på økonomi, køb og saves | BL "Arbejdsmodel godkendt" |
| A-ARB-04 | **Samlede merge-godkendelser, udgangspunkt 2× om ugen** (forslag tirsdag og fredag). Ingen merge uden ejerens udtrykkelige "godkendt". Kontrakt-, save-, migrations-, økonomi- og golden-PR'er markeres særskilt | BL "Arbejdsmodel godkendt"; P12c §1; P12b §3 |
| A-ARB-05 | Indledende team: koordinator + 4 udviklingsagenter + 1 testagent + 1 reviewagent; specialister kun ved konkret behov. **Start med 5 samtidige sessioner** (koordinator, 2 dev, test, review) | BL "Arbejdsmodel godkendt", "Plan/12c godkendt"; P12c §2 |
| A-ARB-06 | Agenterne har ingen credentials; RELEASE forbereder kun; alle eksterne handlinger kræver ejerens beslutning | P12b §10 nr. 8 |
| A-ARB-07 | Master-spec er eneste kilde; reviewer tjekker mod spec; alt uden for spec afvises og går i backlog | P12b §10 nr. 5, 9 |
| A-ARB-08 | Er ejeren utilgængelig (jul), fortsætter agenterne på isolerede del A-grene uden merges; intet kræver hurtig handling fra ejeren | P12d §4; BL "Plan/12c godkendt" |

### 10.2 Kapacitetsregler [Godkendt 5.12.2026, BL "Plan/12d godkendt"; P12d §1]

| ID | Grænse | Regel |
|---|---|---|
| A-ARB-10 | Ugegrænse | Projektet bruger højst ≈ 60 % af ugens forbrug; 40 % er reserveret til ejeren. Ved 60 % stopper agenterne til næste nulstilling |
| A-ARB-11 | 5-timersgrænse | Ingen nye opgaver, når vinduet er ≈ 70 % brugt. **"pause agenter"** fra ejeren: igangværende trin afsluttes, derefter stop |
| A-ARB-12 | Ejerens arbejdstid | Agenterne kører fortrinsvis uden for tidsrum, ejeren angiver |
| A-ARB-13 | Opskalering | Til 4 udviklere først efter en hel uge under ≈ 45 % ugeforbrug |
| A-ARB-14 | Tilkøb | Aldrig: ingen usage credits, ingen API-nøgle (`ANTHROPIC_API_KEY` må ikke sættes), intet Replit Agent-forbrug |
| A-ARB-15 | Aflæsning | Ejeren aflæser forbruget manuelt (pilotuge 2× dagligt, derefter ved hver samlet godkendelse); koordinatoren fører forbrugslog |
| A-ARB-16 | Prioritering ved knaphed | Kritisk vej og QA på save/økonomi før parallelle UI-pakker. Review reduceres aldrig for at spare kapacitet (P12c §2.4) |

---

## 11. Godkendelsespakke (skabelon)

Accepteret af ejeren [Godkendt 5.12.2026, BL "Plan/12c godkendt"; P12c §5]. Maks. én side.

```
GODKENDELSESPAKKE <nr> – <dato> – batch/build <navn>

1. Hvad er ændret
   - <PR/WP> · <krav-ID'er i MASTER-del-A> : <én linje, synlig for spilleren? ja/nej>

2. Gennemførte tests (kun faktisk kørte)
   - T1: <x bestået / y fejlet / z sprunget over> · T2: <…> · T3: <…>
   - iPhone: <ejer-bekræftet / ikke gennemført>
   - Ikke kørt: <liste + årsag>

3. Kendte fejl og risici
   - <fejl/risiko · alvor · plan>

4. Konsekvenser for eksisterende saves
   - Skemaversion <fra → til> · migration idempotent: <testet ja/nej>
   - 1.2.0-tur-retur: <bestået/ikke kørt> · tab af data: <ingen / beskriv>

5. Beslutninger ejeren skal træffe
   - [ ] Merge batch <nr> (godkendt / afvist)
   - [ ] <øvrige valg>
```

Tilføjelse i forhold til P12c: punkt 1 angiver de berørte krav-ID'er, så hver ændring kan spores til dette dokument [Afventer ejer]. Ingen merge, build, deploy eller publicering uden ejerens udtrykkelige svar på punkt 5.

---

## 12. Del A-opgaver: sikker før del B?

Grundlag: P12d §3.1 [Godkendt 5.12.2026, BL "Plan/12d godkendt"].

| Opgave | WP | Sikker før B? | Betingelse | Krav i del A |
|---|---|---|---|---|
| CI, natlige kørsler, compat-matrix, screenshot-baseline | 03 | **Ja** | Uafhængig af mekanik | A-TEK-10–18, A-SAV-22 |
| Flag/kill-switch, privatliv, testapp-variant | 04 | **Ja** | Ren infrastruktur. Testappen oprettes først efter omkostningsafklaring | A-TEK-20–32, A-APP-* |
| Sikkerhedsrettelse og deploy-forberedelse | 04 | **Ja** | Deploy kræver særskilt godkendelse og stagingbudget | A-TEK-40–43 |
| Save-rammeværk: skema, migrationskæde, idempotens, afbrudt migration, 1.2.0-tur-retur, eksport/import i testbuilds | 02 | **Ja, rammen** | B-felterne tilføjes i WP12. Rammen skal bære 1.2.0 → TF1 → … → TF4 | A-SAV-01–54 |
| Én klubkalender, tællere, B1/B1b, walkovers | 05 | **Ja, med betingelse** | Kalenderen bygges som udvidelig hændelsesliste (A-UX-51) | A-UX-50–52, A-FIX-* |
| HUD, faner, Shop fra saldo, "FC Inc.", Big Shoulders/Inter, 12 pt | 06 | **Ja** | Butikkens beløb læses dynamisk; pakker og priser ændres ikke | A-NAV-*, A-DS-01–24 |
| Sejrschance i 5 trin | 06 | **Ja, med betingelse** | Grænser i `ui.winChanceBands`, foreløbige indtil kalibrering | A-DS-30–31, A-CFG-10 |
| Tilgængelighed (Reduce Motion, Dynamic Type) | 18 | **Ja** | Uafhængig | A-DS-40–43 |
| Club-skærm, kampbanner, overlap, 6 stadiontrin | 15 | **Ja, med betingelse** | Trinnene via tabel over eksisterende stadionniveau; ringe og endelige udløsere er del B | A-UX-35–43 |
| History-hub med eksisterende data | 14 (del) | **Delvis** | Skal og visning af eksisterende data er sikre; datamodel for legender, generationer og tidligere spillere venter på del B | A-NAV-05–06 |
| Direkte handlinger, flervalg, Undo, konsekvensvisning | 16 (del) | **Delvis** | Generisk ramme og Undo-invarianter er sikre; endeligt spillerlayout venter på B | A-UX-01–32 |
| "≈ N min of income" ved pengepakker | 17 (del) | **Delvis** | Visningen er sikker; investeringseksempler (F4) afventer B | A-NAV-12 |
| Alt i WP07–13, WP17 (F2/F4), WP19, WP20 | – | **Nej** | Afhænger af kalibreringen i del B | Uden for del A (§13) |

---

## 13. Uden for del A (henvises til del B)

Følgende må **ikke** implementeres under del A, heller ikke delvist, ud over de grænseflader del A definerer:

| Område | Hører til | Grænseflade i del A |
|---|---|---|
| Alder, individuelle fødselsdage, karriereprofiler (F1), 25-loft, første trup | Del B (WP07; D1) | `calendar.eventTypes`, `capacity`, række-felter (A-UX-04) |
| Stjernekraft, gyldne årgange, `starMig` | Del B (WP08) | – |
| Positioner, auto-XI, rekrutteringscenter, F3a talentrapport, talentbegivenhed, skjult stjernepotentiale hos Children | Del B (WP09) | `promoteSuggestion`, sortering (A-UX-11) |
| Værdikurve, afgangsgebyr, overgangsgruppe, overløb, auto-salg, sæsonafslutningsskærm | Del B (WP10, WP16-rest) | `saleValue`, flervalg, konsekvensvisning |
| Lønbudget (E1), blødt lønloft, prog, F5-indfasning, F2 lønpres, A7 Club Cash-pris | Del B (WP11) | `wagePerMin`, `consequence.kinds` |
| Samlet migration af del B-felter (D11/WP12) inkl. B5-mål | Del B | Migrationskæden (§4.3) |
| Div 1 V2, rivaler, oprykningsplayoff, æraer | Del B (WP13) | – |
| Pokalturnering ("Floodlight Cup" er midlertidigt navn) inkl. pokalens sejrschance-kalibrering | Del B (WP13) | `ui.winChanceBands`, A-NAV-03 |
| Historikdata N1/N7/N8, afskedsregister, legender, Hall of Legends, Farewell-kort, positionsvægtet målfordeling (N5) | Del B (WP14) | History-skal (A-NAV-05) |
| Stadionringe og endelige stadiontrin-udløsere | Del B (WP19) | `stadium.visualStageRules` |
| Samlet kalibrering, exploit-suite for økonomi, golden re-baseline | Del B/TF5 (WP20) | T2/T3 (§2.2) |
| Pakkestige, pakkeværdier, Empire-minutter, "What this can buy now" (F4) | Del B (B4/B6) | `rewardMinutes` læses (A-CFG-19) |
| Fast-track | Ikke godkendt (BL "Afsluttende beslutninger" pkt. 5, 7) | – |
| Sæsonmål på Club | Afventer godkendelse (DF "Åbne punkter" 5) | – |
| Efter lancering: lokale notifikationer, widget, træningskampe, deling/rating-prompt, Induct, kontinentalcup, nyt ikon-implementering (C3), omfarvning (C7) | Senere versioner (BL gruppe 3–5; P12 §4) | – |

---

## 14. Status for afventende punkter (ikke besluttet)

| Punkt | Status pr. 5.12.2026 | Betydning for del A |
|---|---|---|
| App-ikon | Ejeren ønsker et mere professionelt ikon. Efter design I-ikon foretrækker ejeren retning A (Projektørskjold); én forfiningsrunde (A3), derefter vælger ejeren den endelige variant. Appens ikon ændres ikke før godkendelse (BL "App-ikon", "App-ikon – retning") | Del A bruger det nuværende ikon og afhænger ikke af I-ikon. Testappens TEST-ikon bygger på det nuværende motiv |
| Talent-farve (hindbær) | Afventer visuel godkendelse (BL designbeslutning 4; pkt. 7) | Token klar; nuværende farve bruges (A-DS-22) |
| App Store-priser | DKK-priser fastlagt som beregningsgrundlag (Small 9 · Club 19 · Major 39 · Elite 79 · Empire 179 · Remove Ads 39 DKK); pakkernes indhold kalibreres, ikke priserne. Endelig kontrol i App Store Connect før lancering (BL "Priser fastlagt som beregningsgrundlag") | Ingen; del A viser priser fra StoreKit og ændrer hverken produkter eller priser |
| Testapp | Ønsket som udgangspunkt; intet oprettes, før EAS-plan/kvote, Test Store-produkter, Build A's uploaddato og sekundær iPhone er afklaret (P12e §6) | §8; TF1-installationssted afhænger af det (§15 nr. 3) |
| Staging efter 31.12.2026 | Kræver ny budgetgodkendelse (S1-vinduer) | A-TEK-42, A-APP-07 |
| B4-tolkning | Bekræftet af ejeren 5.12.2026 (BL "B4-tolkning bekræftet") | Ingen (del B) |
| Kunst til 6 stadiontrin | Afventer BP3 (P13 §9) | Komponent og tabel kan bygges; kunst indsættes senere |
| Build A Gate 2 | Afventer manglende dokumentation (BL "Build A"; TF23 §7) | M1 forudsætter, at Build A kan installeres |

---

## 15. Åbne punkter til ejeren

**Status 5.12.2026: alle 8 anbefalinger er godkendt af ejeren (se BESLUTNINGSLOG, "Talent-farve og del A-åbne punkter"). Talent-farven (hindbær) og app-ikonet A3c med 3 takker er ligeledes besluttet.**

| # | Spørgsmål | Anbefaling | Påvirker |
|---|---|---|---|
| 1 | **Ungdomsetiketter og "Pre-season".** Beslutning 6 godkendte "Youth season 31"/"Y31"; plan/12 R1 omregner ungdomshistorik til klubsæsonen og viser kun "Youth round 4/10". Hvilken visning gælder, og skal skærmen før seniorligaen sige "Pre-season"? | "Season {senior} · Youth round x/10" i hubben; historik viser klubsæsonen; "Y31" kun hvor en ungdomsturnering skal skelnes. "Pre-season" før første seniorsæson | A-FIX-02, A-FIX-03 |
| 2 | **Stadiontrin før ringe findes.** Del A kan kun knytte trin til eksisterende tilstand (5 niveauer i RC). Skal TF2 vise trin 1–5 efter tribunernes gennemsnit (som koden gør) eller efter samlet antal pladser (DH spm. 4)? | Tribunegennemsnit (eksisterende `visualStages()`), trin 6 utilgængeligt indtil del B | A-UX-41, tabel 6.5.1 |
| 3 | **Testapp-model.** Hybridmodel (anbefalet), kun sekundær iPhone, eller ingen testapp? Og hvor installeres TF1, hvis testappen endnu ikke er oprettet? | Hybridmodel; indtil oprettelse kun sekundær iPhone | §8, A-TF-12–13 |
| 4 | **Staging efter 31.12.2026** og stagingtest af sikkerhedsrettelsen: test før nytår, eller ny budgetramme for S1-vinduer (≈ $3–8 i alt)? | Stagingtest af A8 før 31.12, hvis godkendt i tide; ellers S0 + S1 | A-TEK-42, A-APP-07 |
| 5 | **Save-budget.** T3-grænse 400 KB (P12b) eller mål 250 KB ved 1.000 t (P09)? | 400 KB som hård T3-grænse i del A; 250 KB som mål, der vurderes i del B, når `hist` og alder kendes | A-SAV-31 |
| 6 | **Typografidetaljer:** Big Shoulders fra 15 pt, højst 4 betydende cifre, 12 pt-undtagelser (native fanebar, crest-monogram) | Godkend som i design H/F, med læsbarhedstest på fysiske iPhones før låsning | A-DS-11, A-DS-13 |
| 7 | **Placering af del A-tællere.** Plan/12 lægger ungdomstælleren i `rec` rev 1; plan/08 vil have `rec` rev 1 designet med del B-felter fra start | Læg kalender-checkpoints og ungdomstæller i én lille del A-sektion (`clk` rev 1) og lad `rec` være urørt til del B | A-SAV-06 |
| 8 | **Nuværende More-indhold:** hvor skal Milestones stå (History eller Club)? Og skal integrationsgrenen baseres på `390eac2` + sikkerhedsgrenen? | Milestones i History (Trophy Room); integrationsgren som i P12b | Tabel 5.1.1, A-TEK-02 |

---

## 16. Afvigelser mellem kilderne (registreret, ikke løst her)

| # | Afvigelse | Håndtering i del A |
|---|---|---|
| 1 | Testappens bundle-ID: `…footballclubinc.internal` (P12d §2.2) mod `…footballclubinc.test` (P12e §2) | [Afklares] i A-APP-02 |
| 2 | RevenueCat til testappen: egen app og egne testprodukter (P12d §2.4) mod genbrug af den eksisterende Test Store-app uden nye produkter (P12e §2) | P12e (nyeste) følges i A-APP-05 |
| 3 | Antal spærrer for produktionskøb: "fire" (P12e §1) mod fem i koden inkl. minimum app-version (RC `shop.ts:277-286`) | Koden følges i A-TEK-43 |
| 4 | Stadiontrin: seks ved lanceringen (BL pkt. 7, "Fastholdt") og udløsere på ringe (P13 §8.5) mod "lancér med 5 trin, trin 6 senere" (DH pkt. 7) og "knyttes til eksisterende stadionniveau" (P12d) | Struktur med seks trin; foreløbig tabel; §15 nr. 2 |
| 5 | Sæsonetiketter: "Youth season 31"/"Y31" (BL gruppe 2 pkt. 6) mod omregning til ét klubsæsontal (P12 R1) | §15 nr. 1 |
| 6 | Save-budget 400 KB (P12b §5, P12e §4) mod 250 KB ved 1.000 t (P09 §1.2) | §15 nr. 5 |
| 7 | `rec` rev 1: del A-tæller (P12 R3) mod "designet med del B-felter fra start" (P08 §0 pkt. 6) | §15 nr. 7 |
| 8 | Grenbase: isolerede grene fra `390eac2` (P12d §4) mod integrationsbase `390eac2` + `e8ef33d` (P12b §3) | Begge: udvikling fra `390eac2`, integration efter BP0 (A-TEK-01–02) |
| 9 | Staging godkendt til 31.12.2026 (P12e §1) mod TF1 i januar (P12c §4) | A-TEK-42, §15 nr. 4 |
| 10 | Opgavebeskrivelsen kaldte App Store-priser og B4-tolkningen uafklarede; BL er siden opdateret (B4 bekræftet; DKK-priser fastlagt som beregningsgrundlag; ikonretning A valgt til forfining, alle 5.12.2026). BL's USD-notat om "ikke-monoton stige" er trukket tilbage af ejeren | §14 følger BL |
