# 06 – Teststrategi for ligasystemet

Ansvarlig: Software-arkitekt / QA. Skrevet 3. december 2026 på branch `claude/league-system-design`.
Hører sammen med `05-data-migration-performance.md` (datamodel, migration og performance).

**Status:** Der er ingen eksisterende filer ændret. Prototypen i `prototype-migration/` er kørt (kommandoer i §8), men intet er wired ind i appen eller i `scripts/run-checks.mjs`. Alt herunder, der hedder "ny check", er en plan for implementerings-PR'en.

## 1. Principper

1. **Golden tests forbliver uændrede.** De eksisterende `game/*.check.ts` (engine, engine.rules, offline, save-compat, office-balance m.fl.) skal bestå uden ændringer. Det holder kun, hvis ligasystemet aldrig læser eller skriver `g.rng` og aldrig ændrer felter uden for `g.ls`. Begge dele testes eksplicit (§2.3).
2. **Alle saves skal virke.** Hver eneste fixture i `game/fixtures/historic-saves.json` (29) og `game/office-baseline.json` (4) samt v1-saves skal migreres uden tab. Det samme gælder mindst én save fra hver build, der har ligget i TestFlight/App Store, før liga-buildet udkommer (§3).
3. **Determinisme er en egenskab, der testes.** Samme save giver samme kampdag, samme tabel og samme historik på alle enheder, også efter genindlæsning.
4. **Budgetter er tests, ikke ønsker.** Save-størrelse, parse-tid og kampdagstid har hårde grænser i CI (§2.6). Når en grænse overskrides, fejler PR'en.
5. **Ingen test påstås bestået uden kørsel.** Manuelle trin på enhed (§5) markeres "ikke kørt", indtil de er kørt på en fysisk iPhone.

## 2. Automatiske tests (nye `game/*.check.ts`)

`scripts/run-checks.mjs` finder automatisk alle `game/*.check.ts`. Nye filer kommer derfor med i `pnpm test` og i CI (`.github/workflows/ci.yml`) uden ændring af runneren.

| Ny check | Indhold | Kilde i prototypen | Tid (målt på prototypen) |
|---|---|---|---|
| `league-migrate.check.ts` | Migration af alle fixtures: additiv, idempotent, gyldig, ældre build kan åbne | `prototype-migration/league-migrate.check.ts` afsnit A, C | ≈ 6 s uden fuzz |
| `league-rng.check.ts` | RNG-isolation og golden-sikkerhed | afsnit A (rng), B | < 1 s |
| `league-determinism.check.ts` | Samme input giver samme output, også efter reload | afsnit D | < 1 s |
| `league-forfeit.check.ts` | Walkover/forfeit registreres særskilt og påvirker aldrig rekorder eller stimer | afsnit E | < 1 s |
| `league-corrupt.check.ts` | Korrupte `ls`-data afvises med "has not been overwritten", aldrig TypeError | afsnit F | < 1 s |
| `league-fuzz.check.ts` | Property-/fuzz-test af idempotens (300 sekvenser i CI, 5.000 natligt) | afsnit G | ≈ 20–25 s for 300 (hele prototype-checken inkl. fixtures: 30,7 s) |
| `league-budget.check.ts` | Save-størrelse, parse-tid og kampdagstid mod budget | `simulations/arch-league-save-size.ts` (kort version) | ≈ 30 s for 100 timer |
| `league-table.check.ts` | Regler: tabelsortering, op/nedrykning, kampprogram, flere klubhold i samme division | ny | < 1 s |
| `league-ui-data.check.ts` | Selectors til UI (afdelingsfilter, formkurve, seneste resultater) er O(hold), ikke O(historik) | ny | < 1 s |

### 2.1 Migration (`league-migrate.check.ts`)

For **hver** fixture (historiske, office-baseline, v1 og nye "current"-saves):

- `parseSave` → `migrateLeague` → output.
- **Additiv:** `JSON.stringify(output uden ls) === JSON.stringify(parseSave(input))`. Ingen eksisterende værdi ændres: penge, spillere, hold, faciliteter, stadion, kontorer, `shopReceiptIds`, `testAdClaimedAt`, `claimed`, `league` (division, sæson, runde, tabel, historik, best).
- **Idempotent:** `migrate(migrate(x))` er dybt lig `migrate(x)`, og byte-lig efter `JSON.stringify`.
- **Reload-stabil:** `migrate(parseSave(stringify(migrate(x))))` er byte-lig `migrate(x)`.
- **Holdidentitet:** præcis én aktiv `ClubTeam` pr. holdplads (`sum(g.teams)`), unikke id'er, `nextTeamId` falder aldrig. Ungdomshold starter i laveste division, og seniorholdet beholder `g.league.division`.
- **Karrierer:** én karriere pr. spiller med samme id.
- **Senior-spejl:** antal oprykninger i `g.league.history` er lig med seniorholdets `ttl[1]`. Kampe i `g.league.reports` spejles præcis én gang.
- **Ældre build:** den nuværende `parseSave` accepterer den migrerede save, beholder `ls` byte-identisk og spiller nøjagtig som uden `ls` (§2.3).
- **Ældre build har spillet videre** (afsnit C): en sæson spillet af den gamle motor bliver indhentet præcis én gang. Det gælder 12 kampe og 1 historiklinje, og nye spillere får karrierer.

### 2.2 Fuzz / property (`league-fuzz.check.ts`)

En deterministisk generator (`hashInts(0xf00d, i)`) vælger tilfældigt en fixture og en sekvens på 12 operationer. Operationerne er: gammel motor `advance`, `autopilot`, 1–20 ungdomskampdage, `parseSave`-reload, `promote` og `sell`. Efter **hver** operation kører `migrateLeague`, og disse invarianter kontrolleres:

- `migrate` er idempotent (byte-lig).
- `validateLeague` giver ingen fejl.
- Aktive hold svarer til holdpladser, karrierer svarer til spillere, og `nextTeamId` er monotont.

CI kører 300 sekvenser (3.600 migrationer; hele prototype-checken tog 30,7 s). Et natligt workflow (`workflow_dispatch` + `schedule`, gratis på GitHub-hostede runners for offentlige repos; ellers med ejerens godkendelse) kører 5.000 sekvenser med et tilfældigt frø, der logges, så fejl kan genskabes. Når fuzzeren finder en fejl, gemmes den minimale save som en ny fixture i `game/fixtures/league-regressions.json`.

Yderligere egenskaber, der skal med i implementeringen:
- **Mutationstest af gamle felter:** fjern eller tilføj tilfældige ukendte nøgler i `ls` (fremtidig `rev`). Migrationen må ikke kaste TypeError, og et højere `rev` skal bevares uændret.
- **Rækkefølge-uafhængighed:** det skal give samme resultat at migrere før eller efter `organizeTeams`.

### 2.3 RNG-isolation og golden-sikkerhed (`league-rng.check.ts`)

- `g.rng` er uændret efter `migrateLeague` og efter N ungdomskampdage (målt: OK for alle 37 fixtures).
- Ungdomskampdage ændrer intet uden for `g.ls` (målt: OK for alle 37 fixtures).
- Den eksisterende motor giver byte-identisk resultat med og uden `ls` over 3 sæsoner (målt: OK). Golden-tallene i `engine.check.ts` gælder derfor også efter liga-buildet.
- Statisk vagt: `grep -n "rand(g)" game/league*.ts` skal give 0 hits. Liga-koden må kun bruge `hashInts`/`stream`.

### 2.4 Determinisme (`league-determinism.check.ts`)

- Samme save + 200 kampdage giver identisk `ls` (målt: OK).
- Et andet frø giver andre resultater (målt: OK). Det sikrer, at frøet faktisk bruges.
- Reload mellem kampdage ændrer ikke fremtidige resultater (målt: OK).
- **Golden fixture:** `game/fixtures/league-golden.json` gemmer hash (FNV) af `ls` efter 1, 14 og 140 kampdage for 3 frø. En ændring i resultatberegningen skal derfor ske bevidst, med opdateret fixture og begrundelse i PR'en.
- Modstandere regenereres ens: `opponent(seed, d, div, grp, season, i)` giver samme navn, farve og styrke ved gentagne kald.

### 2.5 Forfeit / walkover (`league-forfeit.check.ts`)

Ejerens krav: Children spiller 5v5, Youth 8v8, resten 11v11. Et hold uden nok spillere taber uden kamp.
- Et hold under minimum får `F` i form, 0–3 i tabellen, `fo[0]++` og flag 1 i `recent` (målt: OK).
- Forfeit og walkover tæller aldrig med i `bigWin`/`bigLoss`/`winStreak`/`unbeaten` (målt: OK for det tabende hold).
- I implementeringen skal der også testes, at walkover-vinderen får `X`, `fo[1]++` og ikke forlænger sin sejrsstime, og at dobbelt forfeit giver 0–0 med to `F`.

### 2.6 Budget- og regressionstests (`league-budget.check.ts`)

Kører 100 timer (1.200 kampdage, ≈ 30–40 s) i CI og fejler, hvis:

| Måling | Grænse i CI | Målt i prototypen (Node 22, container) |
|---|---|---|
| Save-størrelse efter 100 timer | ≤ 160 KB | se 05 §6 |
| Save-størrelse, stress (≥ 40 ungdomshold, fuld historik) | ≤ 200 KB | se 05 §6 |
| `parseSave` + migrate + validate | ≤ 15 ms (median af 15) | ≤ 7 ms |
| Ungdomskampdag, alle divisioner | ≤ 2 ms | ≤ 0,5 ms |
| 1 s-tick (`advance(g,1)`) med `ls` | ≤ 1,0 ms | se 05 §6 |
| Alle længdeloftsgrænser (`CAP.*`) | aldrig overskredet | OK |

Tidsgrænserne har 2–3× luft, fordi GitHub-runnere varierer. Størrelsesgrænsen er deterministisk og kan være stram. Den fulde 1.000-timers-kørsel (≈ 7 min) kører natligt og ikke på hver PR.

### 2.7 Regler og UI-data

- `league-table.check.ts`: sortering (point, målforskel, scorede mål, stabil tie-break på id), op- og nedrykning (2/2, ingen oprykning fra div 1 og ingen nedrykning fra bunden), dobbelt round-robin (hver parring præcis 2 gange, hjemme/ude byttet), maks. `MAX_CLUB_TEAMS_PER_GROUP` klubhold pr. gruppe, og to klubhold i samme gruppe giver én kamp med to klubresultater.
- `league-ui-data.check.ts`: selectors som `standings(dept)`, `matchdaySummary()` og `teamPage(id)` må højst læse `ls.divs` + `ls.teams` + `ls.recent`. Det testes med en save med 1.000 timers historik: selectoren skal køre under 1 ms og returnere højst `YOUTH_TEAMS_PER_DIV` rækker pr. tabel.

## 3. Fixtures, der skal oprettes

1. `game/fixtures/league-saves.json`: saves skrevet af liga-buildet selv (fresh, 1 time, 25 timer, stress med 40 hold, en save midt i en ungdomssæson, en save med forfeit). Genereres som `historic-saves.json` med den ægte motor og faste frø.
2. **Downgrade-fixture:** en liga-save, som den nuværende (gamle) motor har spillet 1 sæson videre på. Den testes i `league-migrate.check.ts` afsnit C.
3. **Snapshot af produktions-builds:** før release skal `generate-historic-saves.mjs` udvides med commit-hash'et for hver build, der er sendt til TestFlight/App Store siden 1.0.1. De nuværende fixtures dækker 1.0.0–1.0.1 + office-baseline (1.1.x).
4. `league-golden.json`: determinisme-hashes (§2.4).

## 4. CI-ændringer (forslag, kræver godkendelse)

- Ingen ændring i `run-checks.mjs`, da nye `*.check.ts` opdages automatisk.
- Tilføj `.github/workflows/league-nightly.yml` med `schedule` + `workflow_dispatch`. Den kører fuzz med 5.000 sekvenser og 1.000-timers-budgettet og uploader `.out`-filerne som artifact. Den bruger ingen secrets og ingen database.
- Branch protection: gør `CI / test` obligatorisk (anbefalet i 08-qa-testing.md og stadig åbent).

## 5. Manuel TestFlight-tjekliste (fysisk iPhone; ikke kørt)

Kør på mindst én ældre enhed (fx iPhone SE 2./3. gen. eller iPhone 11) og én nyere. Notér build-nummer, iOS-version og resultat for hvert punkt.

**A. Opgradering af eksisterende saves**
1. Installér den nuværende App Store-/TestFlight-build, og spil til senior er etableret (eller brug en eksisterende testkonto med en lang save). Notér cash, division, sæson, antal spillere, kontorer og Remove Ads-status.
2. Opdatér til liga-buildet *uden* at slette appen. Kontrollér, at alle værdier fra punkt 1 er uændrede, at alle afdelinger har hold i laveste division, og at senior står i samme division.
3. Luk appen hårdt, og åbn igen. Intet må ændre sig, og der må ikke opstå dublerede hold i holdoversigten.
4. Lad appen ligge i baggrunden i 3 timer. Offline-indtjeningen skal stadig være begrænset til 2 timer, og der må ikke spilles kampe offline (indtil ejeren godkender andet).

**B. Nedgradering og backup**
5. Installér den forrige build oven på liga-saven (TestFlight tillader ældre builds). Savet skal indlæses fra primary uden backup-meddelelse, og købt Club Cash/Remove Ads skal være bevaret.
6. Spil 1 sæson på den gamle build, og opdatér igen. Seniorsæsonen skal stå i historikken præcis én gang.

**C. Kampdag og UI**
7. Ny klub: første kamp inden for ca. 5 minutter (stopur). Children-holdet med 5 spillere spiller uden køb.
8. Kampdagsoversigt med 5 afdelinger og mindst 15 hold: rul uden hak. Notér FPS med Xcode Instruments eller Perf Monitor i en dev-build.
9. Afdelingsfilter: hver afdeling viser kun sin egen stilling, og W/D/L/F-markeringer og op/ned-zoner er korrekte.
10. Gør et hold for lille (sælg eller ryk op): næste kampdag viser forfeit (F) 0–3, og rekordsiden ændrer sig ikke.
11. Ingen reklame mellem resultaterne på en kampdag og ingen reklame efter ungdomskampe (kræver live AdMob test-ID'er og ingen live-reklamer).

**D. Performance på enhed (dev-build med målepunkter)**
12. Log `parseSave`-tid ved kold start, 1 s-tick-tid og save-tid med `performance.now()` i en dev-build med en 1.000-timers save (importeret fra `league-saves.json`). Budget: parse ≤ 50 ms, tick ≤ 4 ms og save ≤ 10 ms (se 05 §6). **Ikke målt endnu. Tallene i 05 er Node-målinger og en ekstrapolation.**
13. Hukommelse: Xcode Memory Gauge efter 10 minutters spil med en 1.000-timers save. Ingen vedvarende vækst.

**E. Køb**
14. Sandbox-køb af Club Cash og Remove Ads, gendan køb, og genstart. `shopReceiptIds` bevares gennem migration og nedgradering.

## 6. Exit-kriterier for liga-PR'en

- Alle eksisterende checks består uændret.
- Alle nye checks i §2 består i CI.
- Natlig fuzz og 1.000-timers-budget er grønne i 3 kørsler i træk.
- TestFlight-tjeklisten er kørt på 2 enheder og dokumenteret med build-nummer.
- Ejeren har godkendt divisionstal, holdstørrelser og forfeit-regler (spildesign-beslutninger, som ikke er en del af denne fil).

## 7. Risikobaseret prioritering

| Risiko | Sandsynlighed | Konsekvens | Test |
|---|---|---|---|
| Migration mister eller dublerer data | lav (prototypen: 0 fejl i 3.600 migrationer) | kritisk | §2.1, §2.2, TestFlight A |
| Versionsbump ruller progression tilbage ved nedgradering | sikker ved bump (målt) | høj (også køb i perioden) | Forbliv `version: 2` + `ls.rev`. §2.1 "ældre build", TestFlight B |
| Liga bruger `g.rng`, så alle golden tests flytter sig | middel ved implementering | middel | §2.3 + grep-vagt |
| Save vokser ubegrænset | lav med lofter | høj på sigt | §2.6 |
| Tick bliver dyrere, fordi `ls` klones hvert sekund | sikker uden ændring (målt) | middel på ældre iPhones | §2.6 tick-budget, TestFlight D |
| Forfeit-misbrug (tomme hold for walkover-sejre) | middel | lav–middel | §2.5. Spildesign skal afgøre reglen |

## 8. Kørte kommandoer (prototype)

Fra repo-roden `/home/user/fci-league`. Bundles skrives til `/var/tmp`, og intet skrives i repoet ud over `.out`-filerne:

```bash
B="--banner:js=import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);"
E=artifacts/api-server/node_modules/.bin/esbuild
$E CLAUDE_REVIEW/league-system/prototype-migration/league-migrate.check.ts --bundle --platform=node --format=esm --outfile=/var/tmp/league-migrate.check.mjs --log-level=error "$B"
node /var/tmp/league-migrate.check.mjs 300      # -> simulations/arch-league-migrate.out
$E CLAUDE_REVIEW/league-system/simulations/arch-league-save-size.ts --bundle --platform=node --format=esm --outfile=/var/tmp/arch-league-save-size.mjs --log-level=error "$B"
node /var/tmp/arch-league-save-size.mjs 1000    # -> simulations/arch-league-save-size.out (≈ 7 min)
$E CLAUDE_REVIEW/league-system/simulations/arch-league-downgrade.ts --bundle --platform=node --format=esm --outfile=/var/tmp/arch-league-downgrade.mjs --log-level=error "$B"
node /var/tmp/arch-league-downgrade.mjs         # -> simulations/arch-league-downgrade.out
# typecheck af prototypen (strict) med appens tsc og en tsconfig i /var/tmp:
cd artifacts/club-empire && ./node_modules/.bin/tsc -p /var/tmp/lstc/tsconfig.json
```

**Ikke kørt:** de eksisterende `game/*.check.ts` blev ikke kørt igen, fordi ingen eksisterende fil er ændret. Der er ikke kørt noget på iPhone eller i en simulator.
