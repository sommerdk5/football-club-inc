# Plan 12 – Udviklingsplan A–D for næste version (efter RC 1.2.0)

**Status:** kun analyse, ingen kodeændringer. RC 1.2.0 (`claude/release-candidate-1.2.0`, `390eac2`) er urørt.
**Grundlag:** RC-koden (`/home/user/fci-rc120`), design F-samlet, K-kritik, plan/04, plan/07–09, plan/alder og BESLUTNINGSLOG.
**Mærkning:**
- **[V]** = verificeret i koden;
- **[A]** = antagelse eller estimat;
- **[K]** = taget fra kildedokumenterne.

**Enhed:** netto-udviklerdage (d). Alle tal er estimater med intervaller.
**Lederens note:**
- A8 (serversikkerhed) er allerede forberedt på `claude/security-ratelimit-cors` (`e8ef33d`, testet). Tilbage står deploy med godkendelse, så A8 er reelt ca. 0,5–1 d.
- Simuleringerne til dynasti, F5, F3 og F4 kører endnu (plan/10 og plan/11). D6, D7 og D12 kan ændre sig, når de er færdige.

## 0. Resumé

1. **Estimat pr. kategori.** F-samlets 60–89 d dækker kun design og UI. Lanceringsscopet:

   | Kategori | Indhold | Estimat |
   |---|---|---|
   | A | Nødvendige funktionelle rettelser | ≈ 19–29 d |
   | B | Design med stor UX-effekt | ≈ 36–56 d (efter genbrug; F-samlet: 42–63) |
   | C | Visuelt, kan komme senere | ≈ 23–39 d |
   | D | Motorer og mekanikker | ≈ 98–144 d |
   | **Lancering** | **A + B + D** | **≈ 153–229 d ≈ 31–46 udvikleruger** |

2. **Kalender.** Plan/04's 19–22 uger er optimistisk med det fulde designscope.

   | Bemanding | Fuldt scope | Med udskydelser |
   |---|---|---|
   | 2 udviklere + AI-agenter | 21–27 uger | 19–24 uger |
   | 1 udvikler + AI-agenter | 34–44 uger | 30–39 uger |

3. **Sæsontal.** Uoverensstemmelsen skyldes **to uafhængige kalendere** [V]:
   - ungdomsligaen har 10 runder pr. sæson og egen timer, før seniorligaen er aktiv;
   - seniorligaen har 12 runder pr. sæson;
   - UI'et kalder begge "Season".

   **Rettelse:** én offentlig sæson (seniorsæson = klubår) og en lille ny sektion til at omregne ungdomssæsoner. Hverken `g.league` eller `ls` ændres. 3–4 d.
4. **Seniorkamp-tæller.** Ud over B1/B1b er der to fejl [V]:
   - `trophyCabinet` tæller ud fra historik-ringen på 120 sæsoner. Ved 1000 t vises ≈ 1.440 i stedet for ≈ 11.988.
   - Ungdomstælleren kan falde, når opløste hold beskæres.

   **Rettelse:** 3–4,5 d inkl. B1/B1b.

## 1. Sæsontal og kamptællere – analyse og rettelsesplan

### 1.1 Rodårsag: to kalendere [V]

| Kalender | Kilde | Længde | Fremdrift |
|---|---|---|---|
| Senior `g.league.season` | `game/engine.ts:597, 617–618` | `matchesPerSeason: 12` (`game/config.ts:53`) | Kun når seniorligaen er aktiv |
| Ungdom `ls.cal.season` | `game/league/core.ts:487, 637` | `rounds = 2·(teamsPerGroup−1) = 10` (`league/config.ts:22, 162`) | Senior låst: egen timer (`league/hook.ts:47–55`). Senior aktiv: i takt med seniorkampdagen (`hook.ts:39–45`) |

Ungdomssæsonen tæller derfor ca. 1,2 gange så hurtigt som seniorsæsonen. Hertil kommer perioden før seniorligaen.

| Save | Ungdomssæson | Seniorsæson |
|---|---|---|
| 10 t | 13 | 8 |
| 1000 t | 1201 | 999 |

### 1.2 Hvor tallene vises [V]

| # | Sted | Viser | Kalender |
|---|---|---|---|
| S1 | `app/(tabs)/league.tsx:118`: hubbens header "MATCHDAY · SEASON · ROUND x/10" | `ls.cal.season` | ungdom |
| S2 | `league.tsx:167`: Ladder Playoff | `ls.cal.season − 1` | ungdom |
| S3 | `game/leagueStatus.ts:46`: "LEAGUE PAUSED · SEASON" | `L.season` | senior, på samme skærm som S1 |
| S4 | `components/DepartmentLeague.tsx:38` via `views.ts:861` | `ls.cal.season` | ungdom |
| S5 | `app/team/[id].tsx:51/142/155/166` | ungdomshold `views.ts:930`, seniorhold `views.ts:959` | blandet |
| S6 | Karriere-stints "from Season" (`squad.tsx:174`; `careers.ts:58, 67`) | ungdomssæson, også for Senior | ungdom |
| S7 | Karriere "This season" (`views.ts:1135`, `careers.ts:15`) | senior: seniorsæson | blandet |
| S8 | Alumner from/to (`careers.ts:31`) | ungdomssæson | ungdom |
| S9 | Topscorer (`views.ts:1159, 1172`; `types.ts:252–254`; vist i `league.tsx:294/304`) | dept 4 = senior, ellers ungdom | blandet |
| S10 | Trofæer `S{first}–S{last}` (`views.ts:1027`; `core.ts:171–172`) | blandet | blandet |
| S11 | Milepælen "Club history … seasons" (`views.ts:1082`; `core.ts:636`) | antal ungdomssæsoner | ungdom |
| S12 | Kampreferat `S{r.season} R{r.round}` (`views.ts:949`) | seniorsæson | senior |

### 1.3 Kamptællere [V]

| # | Fejl | Effekt |
|---|---|---|
| **B1** | Seniorkampen krediteres efter `endSeason`. `seasonCareers` fjerner pensionisterne (`engine.ts:383–385`), før hooket krediterer (`engine.ts:684` → `core.ts:439`, `deptPlayers(g,4).slice(0,11)`). Gælder også afgange i `playMatchday` (`engine.ts:574–583`) | Pensionistens sidste kamp tælles ikke, og spiller nr. 12 kan få mål |
| **B1b** | `reconcileCareers` (`core.ts:433`) flytter den afgående spiller til `ls.alu`, før `syncSenior` → `closeScorerSeason` (`core.ts:175`) kårer topscoreren | Den afgående mister topscorerprisen (15–18 % af sæsonerne [K plan/09]) |
| **C1** | `trophyCabinet` (`views.ts:1037`): `seniorMatches = history.length × 12 + round`, hvor `history` er en ring på 120 (`engine.ts:610`) | Tælleren står stille efter 120 sæsoner (1000 t: ≈ 1.440 i stedet for ≈ 11.988) |
| **C2** | `youthMatches = Σ ls.teams[].tot` (`views.ts:1036`); `pruneDissolved` (`core.ts:144–158`, `dissolvedKeep: 24`) smider `tot` væk | Tælleren kan falde |
| C3 | Walkovers tælles som kampe i `tot` (`archive.ts:68`); dokumenteret som bevidst | Semantisk ejerafgørelse: bør "kampe spillet" ekskludere walkovers? |
| C4 | "Club history N seasons" tæller ungdomssæsoner (S11) | Viser et andet tal end seniorsæsonen |

### 1.4 Foreslået rettelse

**R1 – Én offentlig sæson** (A1, 3–4 d)
- **Hvad tallet betyder:** "Season N" = seniorsæsonen, dvs. klubåret.
  - Før seniorligaen starter, vises "Pre-season" ("Season 1 starts when your senior team is ready").
- **Ny sektion `clk` rev 1** (< 1 KB): checkpoints `[md, seniorSeason, seniorRound]`, hver gang seniorligaens aktiv-status skifter.
  - Ungdomssæson k slutter deterministisk på kampdag `md0 + 10k`.
- **Backfill ved første indlæsning:** ét checkpoint, ekstrapoleret bagud.
  - Det er eksakt, hvis seniorligaen aldrig har været sat på pause efter start. Ellers kan gamle ungdomsetiketter få en lille fejl; det dokumenteres [A].
- **Én hjælper:** `clubSeasonOfYouth(ys)` i `views.ts` bruges til S1, S2, S4–S6 og S8–S11. Ungdomsrunden vises som "Youth round 4/10".
- **Lageret ændres ikke:** `ls.cal.season` beholdes som intern nøgle, og intet omnummereres.
- **Risiko:** i ca. 20 % af klubsæsonerne slutter to ungdomssæsoner, så honours kan vise samme "S8" to gange. Visningen skal håndtere det.
- **Alternativ senere (D13, 4–6 d):** ungdomssæsonen udvides til 12 kampdage, så kalenderne går i takt. Det følger aldersmotoren.
- **Minimumsvariant (1–1,5 d):** etiketten "Youth season N" og hub-headeren "Season {senior} · Youth round x/10". Ikke anbefalet, fordi ejeren ønsker ét tal.

**R2 – B1/B1b (N6)** (A2, 2–3 d), jf. plan/09 §4.4:
1. `advance` tager et XI-snapshot før `playMatchday`. Snapshottet er flygtigt og gemmes ikke.
2. Ny rækkefølge: `syncCareers` (kun tilføj) → `creditMatch(snapshot)` → `syncSenior`/`closeScorerSeason` → `retireMissing`.
3. `g.rng` og økonomien er byte-identiske. Kun `ls.car/alu/tsc` ændres.

**R3 – Tællere** (A3, 1–1,5 d)
- **Senior:** `(L.season − 1) × matchesPerSeason + L.round`. Kræver ingen save-ændring.
- **Ungdom:** permanent tæller i `rec` rev 1.
  - Backfill = Σ `tot`. Tidligere beskårne hold kan ikke genskabes; det dokumenteres.
  - Tælleren øges i `applyResult`, uden walkovers (afhænger af C3).
- **"Club history"-milepælen** omlægges til seniorsæsoner. Opnåede milepæle bevares.

### 1.5 Save-kompatibilitet

| Krav | Plan | Status |
|---|---|---|
| 1.2.0 skal kunne indlæse og gemme igen uden datatab | Ingen ændring i `g.league` og ingen `LS_REV`-bump. RC fryser `ls` ved højere rev (`migrate.ts:6, 132`; `hook.ts:38`) | [V] |
| RC afviser ændret længde på config-arrays | Ingen config-ændringer (`validConfig`, `engine.ts:773–791`) | [V] |
| Nye data i nye sektioner med rev | `clk` rev 1 og `rec` rev 1. Mangler eller er ugyldige sektioner, genskabes de idempotent | [A-design] |
| Ukendte top-level-nøgler overlever 1.2.0 load → save | `parseSave` arbejder på `raw` (`engine.ts:1001`). Clone/persistens er ikke gennemgået | **[A] – skal testes først** |

### 1.6 Tests (nye `game/*.check.ts`, opdages af `scripts/run-checks.mjs:63`)

1. **`season-labels`:** 10 t- og 1000 t-saves giver samme "Season" i alle views (8 / 999).
   - Ingen visning må vise 13 eller 1201.
   - Lint: `ls.cal.season` må ikke bruges uden for hjælperen.
2. **`clk`:**
   - Backfill er idempotent.
   - Der sættes checkpoint ved seniorpause og genstart.
   - Offline ændrer intet.
   - En korrupt sektion repareres.
3. **B1/B1b** (plan/09 (i)–(vi)):
   - En pensionist i XI får +1 kamp.
   - Antal kampe pr. seniorkamp = min(11, antal seniorer ved kickoff).
   - Mål går kun til XI.
   - En førende afgående spiller vinder topscorerprisen.
   - `g.rng` og økonomien er byte-identiske med RC.
4. **Tællere:**
   - Seniortælleren følger formlen ved 1000 t.
   - Ungdomstælleren falder aldrig over 2000 kampdage (fuzz med `pruneDissolved`).
5. **Tur-retur ny → 1.2.0 → ny:**
   - Testen bruger en fastlåst RC-`parseSave` i fixtures.
   - `clk` og `rec` bevares eller genskabes.
   - Ingen præmie udbetales to gange.

## 2. Kategori A – nødvendige funktionelle forbedringer (≈ 19–29 d)

| # | Punkt | d | Afhænger af | Risiko | Genbrug |
|---|---|---|---|---|---|
| A1 | Én offentlig sæson (R1) | 3–4 | A4 | Dobbelte S-etiketter; backfill | Én hjælper i `views.ts`; UI ændrer kun etiketter |
| A2 | B1/B1b (N6) | 2–3 | – | Golden-diff i `ls` | `creditMatch`/`reconcileCareers` deles op |
| A3 | Kamptællere C1–C4 | 1–1,5 | `rec` rev 1 (A4) | Lav | `trophyCabinet` (`views.ts:1017`) |
| A4 | Save-fundament: `loadSection`, sektions-rev, skærm for "save fra nyere version", CI-korpus inkl. RC-`parseSave`, tur-retur | 6–9 | – | **Kritisk vej** | `save-compat.check.ts`, `league/migrate.ts`-mønstret, `fixtures/generate-historic-saves.mjs` |
| A5 | Feature-flag og kill-switch (kompilerede standarder; serveren kan kun slå fra) | 2–3 | api-server | Lav | `testSaveGate.ts`-mønstret |
| A6 | Privatlivspolitik i appen (App Review) | 1–2 | – | Lav | `more.tsx` → indstillinger |
| A7 | E7: Club Cash-pris låst til passiv netto | 2–3 | A5 | Kalibrering mod pay-to-win | `CashShop.tsx`, `shopCredit.ts`, `revenueCatProducts.ts` |
| A8 | Serversikkerhed (rate limiter, CORS) | 2–3 (reelt 0,5–1: forberedt på `claude/security-ratelimit-cors`) | – | Blokerer offentlig build | api-server |

## 3. Kategori B – design med stor UX-effekt (≈ 36–56 d efter genbrug)

| # | Punkt | F-samlet | Efter genbrug | Konkret genbrug |
|---|---|---|---|---|
| B1 | Én HUD (2 varianter); fanebar Club · Squad · League · Business · History; tandhjul; Shop med 1 tryk | 5–7 | 4–6 | Én ændring i `Screen` (`components/ui.tsx:241`) slår igennem på alle faner. `TABS` i `app/(tabs)/_layout.tsx:11–16`: `more` → `history` |
| B2 | Club: stadionvindue ≥ 300 pt, næste-skridt-kort, dok, "Since you left", ret overlap | 7–10 | 5–8 | `Grounds*.tsx` uændret. `FirstSteps.tsx` bliver næste-skridt-kortet, offline-kortet (`index.tsx:76–88`) bliver "Since you left", og dokken samler de eksisterende knapper (`index.tsx:125–135`) |
| B3 | Squad: én række, accordion, **Sell / Train / Promote direkte i rækken**, spillerkort-ark | 9–13 | 7–10 | `TeamOverview.tsx` (accordion med render-props) bliver basis. `PlayerRow` (`squad.tsx:44`), `costFor` (`:21`) og de eksisterende handlinger (`:116, 154, 163`) flyttes ind. Ingen motorændring |
| B4 | Salg på 2 tryk, Undo 5 s, massesalg, oprykningsforslag | 5–7 | 4–6 | Undo som forsinket `dispatch` i UI'et; dagens salgsværdi bruges, og D5 kobles på via én view-funktion |
| B5 | Business: samlet Stadium + Training-rækker | 4–6 | 3–5 | `StadiumPanel`/`StadiumArt`, `OfficeList` og `Seg` (`business.tsx:48`) beholdes; kun layoutet ændres |
| B6 | Kampbanner v2 og tabeløjeblik | 1–2 | 1–2 | `MatchBanner` (`ui.tsx:141`) |
| B7 | History-hub basis: Trophy Room, Records, Former Players, afskedskort | 5–7 | 4–6 | Eksisterende views: `trophyCabinet`, topscorere, `careerOf`. Kortene fra `league.tsx:288–322` flyttes. Former Players = nyt view over `ls.alu` |
| B8 | Tydelige økonomiske konsekvenser på knapper | (indeholdt) | 2–3 | `Btn`/`CostBtn` har allerede `sub` og `reason` (`ui.tsx:305, 340`) |
| B9 | 12 pt-gulv (ca. 57 steder), 44 pt-mål, farveroller | 3–5 | 2–4 | `constants/colors.ts`, `F` i `ui.tsx:15` |
| B10 | Reduce Motion, basal Dynamic Type, re-baseline af snapshots | 3–5 | 3–4 | `scripts/screenshot-harness/run.mjs` |
| B11 | Butikspræsentation (beslutning 6) | 1 | 1–2 | Logikken i `CashShop.tsx` bevares; kun kortene restyles |

Overgangsgruppe-UI (3–4 d) er flyttet til D2.

## 4. Kategori C – visuelt, kan komme senere (≈ 23–39 d)

| # | Punkt | d | Note |
|---|---|---|---|
| C1 | Hall of Legends, Induct, Legends XI, arkivkapitler | 5–8 | Kræver N8 (D10); Induct = efter lancering |
| C2 | Belønningsniveau 2–3, æra-skærme | 2–3 | |
| C3 | Nyt app-ikon | 1 | Beslutning 3 afventer |
| C4 | Big Shoulders til tal | 1–2 | Beslutning 2 kræver læsbarhedstest på telefon |
| C5 | Hindbær til Talent | 0,5–1 | Beslutning 4 afventer |
| C6 | Tilgængelighedspolering og VoiceOver-runde | 3–5 | En minimal runde ligger i B10 |
| C7 | Stadionkunst i klubbens farver | 3–6 | Beslutning 5, "på sigt" |
| C8 | Grafisk stadionudvikling i få trin | 3–5 | Beslutning 10; badge og tal ligger i D9 |
| C9 | Delekort og rating-prompt | 5–8 | Nye native afhængigheder |

## 5. Kategori D – nye motorer og mekanikker (særskilt estimat ≈ 98–144 d)

| # | Motor | d | Afhænger af | Største risiko |
|---|---|---|---|---|
| D1 | Aldersmotor: klubår, bånd, spil-op, karrierekurve og profiler (F1), 25-loft, behovsstyret rekruttering, sektionen `age` | 12–16 | A4, A1 | Kalibrering mod V2 |
| D2 | Generationer: overgangsgruppe 6 × 6, overløb ved sæsonslut, auto-salg og log, sæsonafslutningsskærm (inkl. UI 3–4) | 7–10 | D1, D5 | "Ingen forsvinder ubemærket" |
| D3 | Positioner: auto-XI, balance, målrettet rekruttering, chips | 7–10 | A4; kan køre parallelt med D1 | Ændrer `clubStrength` (`engine.ts:145`) |
| D4 | Rekrutteringscenter 1–10 og signeringsark | 4–6 | D1, D3 | Divisionslåsen |
| D5 | Værdikurve og salgsregler: 2× for 4–5★ ≤ 27 år, afgangs- og potentialegebyr, anti-loop | 4–6 | D1 | Salgsloops |
| D6 | E1-lønbudget med blødt loft (luksusskat), `BALANCE_REVISION 2`, indfasning | 12–18 | D1–D5, D8 | Kritisk vej; afventer F5 (plan/10) |
| D7 | Div 1 V2: rivaler, titelvindue, derby, playoff, æra, `rec` rev 1 | 8–12 | A4 | Afventer dynasti-simuleringen (plan/10) |
| D8 | Pokal: motor, afledt RNG, `cup` rev 1, UI, sejrschance i intervaller | 12–16 | A4 | Re-roll-sikkerhed |
| D9 | Stadionringe og R7 bag flag, badge | 6–10 | D6 | E6-gaten |
| D10 | Klubhistorik-data: N1, N7, N5, N8 | 5–9 | A2, `rec` | **Afventer idéstoppet** |
| D11 | Én offentlig migration (A_mig + indfasning + backfill), korpus 5/40/100/400/1000 t | 6–9 | D1, D6 | Idempotens og tur-retur til 1.2.0 (krav 35) |
| D12 | Harness/bot-v2, samlet kalibrering med 20 seeds, én golden re-baseline | 15–22 | Alt ovenfor | Ekstra iterationer |
| D13 | (Senere) Kalenderforening | 4–6 | D1 | Ændrer ungdomsmotoren |

**Kobling, der ikke må brydes:** alder, E1, V2 og pokal kalibreres samlet [K plan/04 §1.1].

## 6. Parallelisering og kritisk vej

**Kritisk vej:** A4 → D1 → D2/D5 → D11 → D6 → D12 → RC/L4.

| Uger | Udvikler 1 (motor) | Udvikler 2 (UI og mindre motorer) | AI-agenter (under review) |
|---|---|---|---|
| 1–3 | A4, A2 | A1, A3, B1, B9, A5, A6 | Bot-v2, migrationskorpus, tests til §1.6, 12 pt-fejning |
| 4–11 | D1 → D5 → D2 → D11 | B2, B3, B4 mod mock-`gameViews` → D7 → D8 | D3-skelet, D4, view-hjælpere, fuzz |
| 12–15 | D6, D3 | D2-UI, B5, B7, B8, B10, A7 | Exploit-suite, perf-budget |
| 16–19 | D12 kalibrering og frys | D12, A8, B11, rettelser | 20-seed-kørsler om natten |
| 20–24 | RC, TestFlight-soak, App Review, phased release | samme | iPhone-testplan |

**Kan køre parallelt:**
- **Fra dag 1:** A1–A3, B1, B2, B5 og B9.
- **Når A4 er klar:** D7 og D8.
- **Uafhængigt af D1:** D3, B3 og B4.

## 7. Kalender – udfordring af plan/04's 19–22 uger

| Scenarie | Kalender |
|---|---|
| Plan/04 | 19–22 uger |
| 2 udviklere + AI, fuldt scope (A + B + D) | **21–27 uger** |
| 2 udviklere + AI, med udskydelser | **19–24 uger** |
| 1 udvikler + AI, fuldt scope | **34–44 uger** |
| 1 udvikler + AI, med udskydelser | **30–39 uger** |

**Hvorfor længere end plan/04:**
- F-samlets UI-scope (42–63 d) er større end plan/04's UI-spor (ca. 35–45 d).
- Ejerbeslutninger er stadig åbne.
- Kalibreringen itererer typisk mere end én gang.
- Soak, App Review og phased release (3–4 uger) kan AI ikke komprimere.

**Kan udskydes uden at bryde MUST:**

| Hvad | Sparer |
|---|---|
| C1–C9 | 23–39 d |
| D9 ringe (kalibreres kun "off") | 6–10 d |
| D10's UI-dele, legendetrænere og spillerhistorikskærm | 3–6 d |
| B11, B6, og B10 reduceret til Reduce Motion | 3–5 d |

**Dataen fra N1/N7 skal med fra start,** fordi den ikke kan genskabes bagefter.

**Må ikke skæres:**
- A1–A4 og A8.
- B1, B3 og B4: ejerens krav om direkte salg, træning og oprykning, færre klik og ensartet navigation.
- D1–D8, D11 og D12.

## 8. Hovedrisici

1. Tur-retur til 1.2.0 med nye top-level-sektioner er ikke verificeret. Den bør testes først, som en del af A4.
2. Kalibreringen glider (D12), og så rykker hele den kritiske vej.
3. Golden re-baseline sker kun én gang (L3). Diffs fra A2 og D3 registreres i mellemtiden.
4. Åbne ejerbeslutninger: N1–N12, app-ikon, Talent-farve, stadiongrafik, walkover-semantik (C3) og visningen "Pre-season".
5. UI bygget mod mock-views kan kræve efterarbejde. Det afbødes med stabile `gameViews`-kontrakter.

## Kritiske filer
`game/league/views.ts`, `game/league/core.ts`, `game/engine.ts`, `game/league/careers.ts`, `app/(tabs)/squad.tsx`, `components/TeamOverview.tsx`, `components/ui.tsx`, `game/save-compat.check.ts`, `game/league/migrate.ts`, `scripts/run-checks.mjs` (alle under `artifacts/club-empire/` i RC).
