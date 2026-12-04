# Plan 04 – Lanceringsplan: den effektive vej til første offentlige lancering

**Rolle:** Leverance- og releaseplanlægger · **Gren:** `claude/next-gen-design` · **Dato:** 2026-12-04
**Bygger på:** `BESLUTNINGSLOG.md` (ejerens lanceringsstrategi, gruppe 1), `00-UDVIKLINGSPLAN-V2.md` (V2), `plan/01`–`03`, `plan/alder/00`–`02`, `07-qa-security.md`, RC 1.2.0 (`/home/user/fci-rc120`, læst, intet ændret: `scripts/run-checks.mjs` og `CLAUDE_REVIEW/testflight/06`, `08`, `17`, `22`) og sikkerhedsgrenen `origin/claude/security-ratelimit-cors` (`e8ef33d`).
**Status:** Kun plan. Ingen kode, builds, merge eller produktionsændringer. RC 1.2.0 og build A er urørt.

**Mærkning:** **[G]** = Gennemført (læst i kode/dokumenter eller simuleret af specialisterne, med kilde) · **[A]** = Antagelse · **[R]** = Anbefaling · ⚠S = save-ændring · ⚠Ø = økonomiændring (begge kræver ejergodkendelse).

> **Forhold til V2:** V2's indhold, tal og beslutninger 1–50 gælder fortsat. Denne plan ændrer kun **pakning og rækkefølge**: der er ingen offentlig 1.3 og 1.4. Det, V2 kaldte 1.3, 1.3.x og 1.4, bliver interne TestFlight-etaper frem mod én offentlig lancering. Der er ingen nye idéer (idéstop). Hvor planen siger "afklaring", præciserer den en eksisterende beslutning og tilføjer ikke en ny.

---

## 0. Resumé

1. **Lanceringsscope.** Første offentlige lancering ("Lancering 1.0") indeholder:
   - **ejerens fem kernemekanikker:** alder, positioner, rekrutteringscenter med stigende kvalitet, generationsskifte og spillersalg;
   - **det, de er afhængige af:** E1-lønbudget med E4/E8 i én `BALANCE_REVISION 2`, Division 1 V2 (rivaler og playoff), seniorpokalen og historiefunktionerne;
   - **fundamentet:** sektionsloader, afledt RNG, kill-switch og compat-matrix.

   Stadionringe er **SKAL-HELST**: de bygges bag et flag og kalibreres både til og fra. Køb af spillere, kontinentalcup, fuldt transfervindue, notifikationer, Induct og trænerrabat kommer **efter lancering** (§1).
2. **Fem interne etaper L0–L4.** Alle er TestFlight-builds på én versionslinje, og hver har en exit-gate. Der er **én offentlig save-migration** (1.1.0/1.2.0 → lancering), **én samlet balancekalibrering** med 20 seeds og **én golden re-baseline** (§2).
3. **Tidsgevinst [A].** Effektiviseringen sparer ca. **5–8 udviklerugers arbejde** i forhold til V2's sekventielle 1.3 → 1.3.x → 1.4. Lanceringen med alder kan ske ca. **3–6 kalenderuger tidligere** end V2's 1.4. Det svarer til ca. 19–22 uger fra start mod 23–27 uger med to parallelle spor (§2.7).
4. **App Store nu [R].** Udgiv **1.2.0 build B som en stille stabilitets- og betalingsrelease** (option B), efter Gate 2 og Gate 3, uden markedsføring. Sikkerhedsrettelserne fra `claude/security-ratelimit-cors` skal være deployet på produktionsserveren **før** enhver offentlig build. Live-køb og live-annoncer kræver hver sin separate ejergodkendelse (§3).
5. **Fem arkitekturværn** holder de parkerede idéer åbne uden at bygge dem (§5):
   - en ren motor (motoren importerer allerede intet fra React Native [G]);
   - et sektioneret og serialiserbart save;
   - indhold som data;
   - et minimalt server-API;
   - flag og kill-switch med kompilerede standardværdier.

---

## 1. Lanceringsscope ("Lancering 1.0", offentlig)

### 1.1 Afhængighederne, der styrer scopet [G]

| Hvis vi shipper … | … uden | Målt problem | Kilde |
|---|---|---|---|
| Alder | E1 | Titler 19,5 % mod 12,1 % (S +8) | plan-age T5 |
| Salg/transfer | E1 | G2 ❌ (én pakke à 179 kr. giver Div 1 21 % hurtigere), Div 1-andel 63–69 % | plan 03 §4.6 |
| Ringe | E1 | Én seed 81 % Div 1-andel | plan 03 §3.4 |
| Ringe + E1 | R7 | Whale-styrke +7 % (E6 ❌) | plan 03 §5.3 |
| E1 | noget at bygge og indtægtskilder | Div 1 efter 58,5 t, kassen hober sig op (X1) | plan 03 §0.4 |
| Alder + E1 | yderligere kalibrering | Titler 2,1–8,2 %, altså under D1-gaten 8–15 % | plan-age E1-række |
| Alderskalibreringen | V2-rivaler | Alle alderskørsler har V2 + playoff slået til, også baseline (K10). Uden V2 er aldersresultaterne ikke gyldige | V2 §4.5 K10 |

**Konsekvens [R]:** Ejerens fem mekanikker trækker E1 med sig. E1 trækker kilder (pokal) og noget at bygge med sig (alder, center og salg, eventuelt ringe). Aldersresultaterne er kun målt oven på V2. Det mindste sammenhængende scope er derfor **alder-pakken + E1 + V2 + pokal**, kalibreret samlet. Fjernes én af delene, skal resten kalibreres igen.

### 1.2 De fire afgørelser, opgaven beder om

| Del | Afgørelse | Begrundelse |
|---|---|---|
| **E1-lønbudget** (+ E4 sponsorniveauer, E8 relative belønninger) | **SKAL** | E1 er forudsætningen for, at alder, salg og ringe er sikre (§1.1). E4 og E8 er små (S) og indgår i samme `BALANCE_REVISION 2`. Kommer de med nu, undgår vi endnu et balancepas efter lancering. Rewarded-delen af E8 kræver en ændring i api-zod/serveren og er derfor kun SKAL-HELST |
| **Stadionringe med R7** | **SKAL-HELST, bag et flag.** Koden og `ring`-sektionen shippes. Flaget er kun ON ved lancering, hvis R7-sweepet er grønt med 20 seeds, og kunsten er klar | Ringe bryder plateauet efter t100, men det mærkes først efter ca. 3 måneders casual spil [A]. Ved lanceringen leverer alder, center og salg allerede "noget at bygge" til E1. R7 er ikke simuleret, og ringe + E1 uden R7 bryder E6. Kalibreres pakken **både med ringe til og fra**, kan ringene slås til senere uden nyt balancepas og uden ny save-migration (§2.4) |
| **Seniorpokalen** | **SKAL** | Den er den eneste mekanik, der er neutral uden E1, og alle porte er grønne med og uden E1 [G, plan 03 §6.1]. Dens indtægt (≈ 6 % af brutto) indgår i den eneste simulerede helhed, der lander i E6-båndet ("alle fire + E1": Div 1 efter 43,5 t mod 58,5 t med E1 alene). Den giver mål i alle divisioner, og dens motor (afledt RNG, resultat gemt før visning) skal alligevel bygges. 2–2,5 uger [A] |
| **Div 1 V2 (rivaler, titelvindue, derby, playoff)** | **SKAL** | Uden V2 er titelchancen 2,4 %, og første titel kommer efter 40 Div 1-sæsoner. Det er ingen fodboldhistorie på toppen. Alderskalibreringen står på V2 (K10). Save-fladen er lille (≈ 0,3 KB + `rec`). G6/G7 er grønne med 8 seeds [G, plan 02] |
| **Historiefunktionerne** (Siden sidst, Klubbog, Legendernes mur, sæsonmål, rekorder, æraer) | **SKAL** | De rører hverken save eller økonomi (M1). De er ejerens ledetråd og A2-prioritet. De er også *udbyttet* af generationsskiftet: karrierestop bliver til legender, og årgange bliver til kapitler. Uden dem er alder kun administration |

### 1.3 Klassifikation af alle V2-punkter

**SKAL** = med ved lancering · **SKAL-HELST** = med, hvis gates og tid tillader det, ellers bag et flag eller lige efter · **EFTER** = efter lancering.

| V2-punkt | Klasse | Kommentar |
|---|---|---|
| **M1** Siden sidst, Klubbog (kapitler og sæsoner), Legendernes mur, sæsonmål uden belønning, afledte rekorder, æratitler 1–4 | SKAL | Afledt alder i Klubbogen (K4) udgår som midlertidig løsning. Klubbogen viser rigtig alder fra `age` fra dag 1 |
| M1 Klub-DNA kun som identitet | SKAL-HELST | Lille. Ingen bonus (nr. 4) |
| **M2** FTUE, handlingsdok, Reduce Motion | SKAL | Kvalitetskrav til en offentlig lancering og tilgængelighed |
| M2 kompakt HUD, Club-vindue, typografi-tokens | SKAL-HELST | |
| M2 trup-rettelser (a)–(c) til dagens priser | **Udgår som separat trin** | Kravene (2-tryks salg, oprykning efter niveau med forklaring, stabil sortering) bygges direkte ind i den nye holdoversigt i L2 med værdikurven. Så bygges squad-skærmen kun én gang, og golden re-baselines kun én gang |
| M2 rettelse af seniorkamp-tæller i `trophyCabinet` | SKAL | Ingen økonomieffekt |
| **M3** Teknik (korpus, compat i CI, `loadSection`, afledt RNG, kill-switch, størrelsesbudget, skærm til "save fra nyere version", natlig G1–G7 + E6) | SKAL, **først** | Fundamentet for alt andet |
| **M4** Delbart sæsonkort og kapitelkort, rating-prompt | SKAL-HELST (stærkt anbefalet) | 1–1,5 uger. Organisk vækst ved lanceringen. Nye native afhængigheder. Ingen belønning for deling |
| **M5a** V2-rivaler, titelvindue, derby, playoff, titelforsvar og dynasti, kvalifikations-badge, æra 5, `rec` | SKAL | §1.2 |
| **M5b** Seniorpokal | SKAL | §1.2 |
| M5b Opvarmning (træningskampe før ligaen) | EFTER (første opdatering) | Formbonussen er endnu en kalibreringsvariabel. FTUE og sæsonmål dækker tiden før ligastart |
| M5b Æra-mål "vælg 1 af 3" | EFTER | |
| **M6** E7: Club Cash-pris låst til passiv netto | SKAL | Live-køb og E1 ved lanceringen. Den største målte p2w-risiko |
| M6 Interstitial-hygiejne (antal kun ned) | SKAL-HELST | Annoncer ≤ i dag uanset hvad (A4) |
| M6 Rewarded 10 min reference-rate (E8), Empire 340 → 400 min | SKAL-HELST | Afgøres i den samlede kalibrering |
| M6 Lokale notifikationer (opt-in) | EFTER | Ny tilladelse og privacy-tekst. Kommer på trinnet med 10–1.000 DAU (§6) |
| **1.4** E1 + E4 + E8 (`BALANCE_REVISION 2`, indfasning over 10 sæsoner) | SKAL | §1.2 |
| 1.4 Stadionringe + R7 | SKAL-HELST (flag) | §1.2 |
| 1.4 Alderssystem (klubår, bånd, spil-op, karrierekurve, 25-loft, behovsstyret rekruttering, overgangsgruppe) | SKAL | Ejerkrav |
| 1.4 Positioner (auto-XI, auto-balance, målrettet rekruttering, `~`-chips) | SKAL | Ejerkrav |
| 1.4 Rekrutteringscenter 1–10 (ME-pris, divisionslås, intervaller uden odds) | SKAL | Ejerkrav. Den kombinerede regel skal simuleres før scope-frys (§4.1) |
| 1.4 Værdikurve, 2-tryks salg, massesalg, Undo, junior- og afgangsgebyrer | SKAL | Ejerkrav ("spillersalg") |
| 1.4 Ny holdoversigt, sæsonafslutning, sign-sheet, snapshot | SKAL | Ejerkrav (§5–6 i briefen) |
| 1.4 Spillerhistorik: **data** (indmeldt år, afdelinger, salg, karrierestop) | SKAL | Data, der ikke registreres fra lanceringen, kan ikke genskabes senere |
| 1.4 Spillerhistorik: **skærm** | SKAL-HELST | |
| 1.4 Legendetrænere som historie | SKAL-HELST | Kun Klubbog-øjeblik, 0 % rabat |
| 1.4 Legendetrænerrabat (≤ 4,5 %) | EFTER | Fjerner en kalibreringsvariabel. Aktiveres kun, hvis D1-gaten er grøn med rabatten slået til (nr. 39) |
| 1.4 Begrænset køb (1 pr. klubår, FFP, lønbudget) | EFTER | Ejeren har nævnt salg, ikke køb. "Køb mod E1" er ikke simuleret, og købssiden har et kendt modelhul (K5 pkt. 4) |
| 1.3.x Induct (`ls.hof`, `LS_REV` 2) | EFTER | Undgår en `ls`-migration oven i lanceringsmigrationen |
| 1.5 Kontinentalcup | EFTER | Trinnet med 1.000+ DAU. `cup` rev 1 designes, så den kan bære vinder-flaget (§2.3) |
| 1.5 Fuldt transfervindue | EFTER | Trinnet med 1.000+ DAU |
| 2.0 Udfordringskort, widget, dansk UI, Game Center | EFTER | Dansk **butiksside** før lancering (nr. 22) |
| 2.0 Sæsonkort uden FOMO | EFTER, uafklaret | Sæsonpas er ikke godkendt (beslutningslog) |
| Privatlivspolitik i appen (09-app-store F-03) | SKAL | App Review-krav. Mangler i dag [G, 07 G8] |

**Lanceringsscope på én linje:** historie + Div 1 V2 + pokal + generationer (alder, positioner, center, salg, ny trup og sæsonafslutning) + én økonomirevision (E1/E4/E8, E7), med ringe og deling som SKAL-HELST.

---

## 2. Interne etaper (TestFlight) med exit-gates

### 2.1 Principper [R]

1. **Én versionslinje på TestFlight.** Alle interne etaper er builds af lanceringsversionen (forslag: `2.0.0`, builds 9, 10, …; 7 = build A, 8 = build B). Etapen står i "What to Test". Versionsnummeret er et driftsvalg for ejeren, ikke en ny idé. `1.3.0` er lige så mulig. V2's "2.0"-spand omdøbes til "efter lancering" for at undgå forveksling. [A] Nye builds på samme version kræver normalt kun en kort eller ingen ekstern beta-review.
2. **Flag OFF = byte-identisk RC 1.2.0** i hver etape (golden 1.000 t × 6 seeds). Nyt indhold er slået til på TestFlight og slået fra i en eventuel build B.
3. **Sektionernes rev fryses ved scope-frys (L3).** Før det er TestFlight-saves ikke et kompatibilitetsløfte. Testerne får det at vide, og "Load test save" bruges til at genskabe tilstande. Korpusset tager alligevel L1- og L2-saves med (best effort).
4. **Ingen golden re-baseline før L3.** Til og med L2 bliver golden-diffs kun *registreret* (hvilke sæsoner og hvilke tal flytter sig). Re-baseline sker én gang, efter den samlede kalibrering, og kræver ejergodkendelse.
5. **Simuleringsmodellen er facit.** Reglerne i `simulations/plan-age-lib.ts`, `plan-mech-*` og `plan-div1-*` porteres til motoren. En paritetstest skal vise, at motoren og modellen giver de samme nøgletal inden for en tolerance. Så kalibreres der én gang i harnessen, og motoren arver værdierne.

### 2.2 Arbejdsspor (parallelt)

| Spor | Indhold | Starter |
|---|---|---|
| **A – Motor** | `loadSection`, afledt RNG, sektioner, migration, regler (rivaler, pokal, alder, E1, center, ringe) | L0 |
| **B – UI** | Historieskærme, FTUE og dok, holdoversigt, sæsonafslutning, sign-sheet, centerkort, delekort. Bygges mod `gameViews`-grænsefladen med mock-data, før motoren er færdig | L0 (M1 har ingen afhængigheder) |
| **C – Simulering og QA** | Lanceringsharness (Div 1 + mekanik + alder i én), bedre spiller-bot, 20 seeds, exploit-suite, migrationskorpus, fuzz, ydeevne | L0 (lukker simuleringshullerne før scope-frys) |

V2 regnede med én udvikler pr. estimat og to spor i 1.4 [A]. Spor C kan i vid udstrækning køres af AI-specialister, som de eksisterende simuleringer blev det [A].

### 2.3 Etaperne

#### L0 – Fundament og scope-frys (≈ 3 uger [A])

| | |
|---|---|
| **Scope** | **A:** M3 komplet: frosne korpusser for 1.1.0 og 1.2.0 (frisk, 10, 100 og 1.000 t, 60 hold, `historic-saves.json`); compat-matrix i CI uden absolutte stier (lukker R5/R6); `--with-bundle-export` i CI (R4); generisk `loadSection(key, REV, migrations, validate, repair)`; afledt RNG `hash(ls.seed, konkurrence, sæson, runde)`; `GET /api/config` (kill-switch, §5.5); størrelsesbudget; skærm til "save fra nyere version"; renhedstjek af motoren (§5.1). **B:** M1-motor (`game/story/`) og de første historieskærme. **C:** lanceringsharness + bedre spiller-bot + natlig 20-seed-kørsel af G1–G7/E6 på RC + V2 (støjbånd); simuleringshullerne i §4.1 |
| **Afhænger af** | RC 1.2.0-tip `390eac2` + sikkerhedscommit `e8ef33d` (ny arbejdsgren; RC-grenen røres ikke) |
| **Save-sektioner** | Ingen nye data. Kun infrastruktur |
| **Exit-gate** | `pnpm test --require-db --with-bundle-export` grøn i CI · compat-matrix 1.1.0/1.2.0 ↔ HEAD grøn i CI · korruptions- og fremtidsfuzz af `loadSection` med 0 kast og 0 skrivninger uden for sektionen · RNG-isolation (`g.rng` uændret) · kill-switch testet begge veje · renhedstjek grønt · **scope-frys-dokument**: R7, centerlås, køb mod E1, helheden med 20 seeds er kørt, og ejeren har taget stilling til ringenes flagværdi og de endelige startparametre |
| **Estimat [A]** | Spor A 2–2,5 uger · spor C 1,5–2 uger · spor B starter M1 (3–3,5 uger i alt, fortsætter i L1) |

#### L1 – Historie og Division 1-rammen (≈ 4 uger [A])

| | |
|---|---|
| **Scope** | **A:** V2-rivaler, titelvindue, derby, playoff, titelforsvar og dynasti, kvalifikations-badge (top 3 + pokalvinder i Div 1), æra 5; `rec` rev 1 med backfill; seniorpokal (16 hold, runde 3/6/9/12) med afledt RNG og resultat gemt før visning. **B:** M1 færdig, FTUE, handlingsdok, Reduce Motion, `trophyCabinet`-rettelse, M4-delekort (SKAL-HELST). **C:** pokal-exploits (re-roll, kill før gem, version-hop), D1-sanity for V2 alene med 20 seeds |
| **Afhænger af** | L0 (`loadSection`, afledt RNG, matrix) |
| **Save-sektioner (⚠S)** | `league.rv` rev 1 (≈ 0,3 KB) · `league.history[].po?` · `rec` rev 1 (≤ 15 KB), **designet med felter til alder, salg og legender fra start**, så der aldrig kommer en `rec` rev 2 · `cup` rev 1 (≤ 10 KB) **med pokalvinder-flag fra start**, så kontinentalcuppen senere ikke kræver `cup` rev 2 · ~20 claim-nøgler |
| **Exit-gate** | Flag OFF byte-identisk med RC · M1: byte-identisk load → spil → gem og < 2 ms på en save på 1.000 t · re-roll-test: samme save og vilkårlig handlingsrækkefølge giver samme pokal- og playoffresultat · tur-retur L1 → 1.2.0 → L1 uden dobbelt præmie · `rec`-backfill inden for budget · golden-diff registreret (ikke re-baselinet) · intern TestFlight ≥ 3 dage uden crash |
| **Estimat [A]** | A 3,5–4 uger · B 3–4 uger · C løbende |

#### L2 – Generationer: motor, migration og trup-UI (≈ 8 uger [A], kritisk vej)

| | |
|---|---|
| **Scope** | **A:** klubår, bånd, spil-op, karrierekurve, 25-loft, behovsstyret auto-rekruttering, overgangsgruppe (5 × 6 kampdage); positioner (auto-XI 1-4-4-2, vægte 0,85/0,55/GK 1,5, auto-balance, målrettet rekruttering); rekrutteringscenter 1–10 (ME-pris + divisionslås); værdikurve (k = 0,45, loft 0,6 · R), junior- og afgangsgebyrer; E1/E4/E8 som `BALANCE_REVISION 2`; migration A_mig; ringe bag flag (SKAL-HELST, kan ligge i spor B). **B:** ny holdoversigt (salg på 2 tryk, massesalg, Undo 5 s, oprykning i rækken, positions-strip), sæsonafslutningsskærm og "Resolve all suggested", sign-sheet, centerkort med intervaller uden odds, lønbudget-bjælke, spillerhistorik (SKAL-HELST). **C:** paritetstest mellem motor og model, migrationskorpus, aldersgates, exploit-gitre |
| **Afhænger af** | L0. **Ikke** L1's UI. L1's `rec` og `cup` skal være på plads, før E1 kalibreres i L3 |
| **Save-sektioner (⚠S)** | `age` rev 1 (≤ 10 KB: alder, position, stjerner, indmeldt år, overgangsgruppe, kvoter, centerniveau, trænere, migrationsstatus) · `BALANCE_REVISION 2` (E1-parametre i kode og sektion, **aldrig** som nye arrays i `g.config`) · snapshot til sæsonafslutningen (< 2 KB) · `ring` rev 1 (≤ 2 KB, oprettes kun når flaget er ON) |
| **Exit-gate** | Paritet mellem motor og model inden for tolerance · migrationskorpus 5/40/100/400/1.000 t + 1.1.0 + 1.2.0 + L1-saves: tabt uden værdi ≤ 15 og **RC 1.2.0 `parseSave` grøn på L2-saves** (rollback-sikkerhed) · tabt uden værdi ≤ 0,5 pr. klubår · 0 klubår med ≥ 2 blokerede afdelinger · X1/X3 < 1,0 · salg = 2 tryk, sæsonafslutning = én skærm · AX3/VoiceOver-snapshot af trup og sæsonafslutning · intern TestFlight ≥ 5 dage |
| **Estimat [A]** | A 9,5–12 uger (aldersmotor og migration 4–5, E1/E4/E8 3–4, positioner 1,5–2, center 1). B 4,5–5,5 uger plus ringe 2–3 og E4/E8-hjælp, så A aflastes. Kritisk vej med to spor ≈ 7–9 uger |

#### L3 – Samlet kalibrering og frys (≈ 3–4 uger [A])

| | |
|---|---|
| **Scope** | Én samlet kalibrering af hele pakken (V2 + pokal + alder + positioner + center + salg + E1/E4/E8 + E7, ringe til **og** fra) med 20 seeds og den bedre bot. Knapper: E1-loftets procent, stjernerabat (højst ±5 %), tilbagegang, centerpris, pokalpræmie (ME) og Empire-minutter. Bagefter: **én** golden re-baseline (ejergodkendt), den fulde exploit-suite, fuzz, ydeevnemåling på den ældste iPhone og frys af sektionernes rev |
| **Afhænger af** | L1 + L2 komplet |
| **Save-sektioner** | Ingen nye. Rev fryses. Det endelige skema for lanceringen er `rv`, `po`, `rec`, `cup`, `age`, `BALANCE_REVISION 2`, snapshot og eventuelt `ring` |
| **Exit-gate** | §4.2 (G1–G7, E6, D1-gaten, alders- og exploit-gates) med 20 seeds, både med ringe til og fra · golden re-baselinet én gang, og den gamle revisions golden bevaret til compat · fuzz med 0 kast · ydeevnebudget §4.7 målt · størrelsesbudget ≤ 400 KB for en 60-holds-save |
| **Estimat [A]** | 2,5–3 uger kalibrering (spor C + A) og 1 uge frys og ydeevne, delvis parallelt |

#### L4 – Lanceringskandidat (≈ 3–4 kalenderuger [A])

| | |
|---|---|
| **Scope** | Kun rettelser. Udvidet iPhone-testplan (§4.6), privatlivspolitik og labels, App Review-noter, ASO og dansk butiksside (nr. 22), soak mod staging, rollback-øvelse, phased release |
| **Afhænger af** | L3. Serversikkerhed deployet (§3.3). Ejerens godkendelse af betalings- og annonceflag for lanceringsbuilden |
| **Save-sektioner** | Ingen |
| **Exit-gate (= lanceringsgate)** | Alle punkter i §4: alle P0 OK; ekstern TestFlight ≥ 7–14 dage; crash-free ≥ 99,5 %; staging-soak ≥ 7 dage; rollback-build læser lancerings-saves; kill-switch afprøvet i et produktionslignende miljø |
| **Estimat [A]** | 1,5–2 uger udviklerarbejde. Kalender: TestFlight-soak 1–2 uger, App Review ca. 1 uge, phased release 7 dage |

### 2.4 Save-analyse: hvorfor én offentlig migration er bedre her

**V2's offentlige trin [G, V2 §4]:**
- 1.3: `rv`, `po`, `rec`, claim-nøgler;
- 1.3.x: `cup`, `ls.hof`;
- 1.4: `age`, `ring`, BR2 og formentlig `rec`-udvidelse;
- 1.5: `cup` rev 2, `intl`, `tm`.

Det giver fire offentlige save-trin og fem skrivende versioner (1.1, 1.2, 1.3, 1.3.x, 1.4) med en compat-matrix på 25 celler. Hver mellemversion kan desuden spille på et nyere save, hvor dens egne sektioner bliver forældede. Et eksempel er en offentlig 1.3, der rykker spillere op og pensionerer dem uden at kende `age`.

**Med lanceringsplanen [R]:**

| | V2 | Lanceringsplan |
|---|---|---|
| Offentlige save-trin frem til alder | 3 (1.3, 1.3.x, 1.4) | **1** (1.1.0/1.2.0 → lancering) |
| Offentlige skrivende versioner i matrixen | 5 (25 celler) | 3: 1.1.0, 1.2.0, lancering (9 celler) + TestFlight-saves best effort |
| Forældet tilstand fra offentlige mellembuilds | 1.3 og 1.3.x på 1.4-saves | Kun 1.2.0 (rollback) og 1.1.0 |
| `rec` rev 2 (når alder tilføjes) | Sandsynlig | Undgås: rev 1 designes med de endelige felter |
| `cup` rev 2 (pokalvinder-flag til intl) | Planlagt i 1.5 | Undgås: flaget er med i rev 1 |
| `ls`-migration (`LS_REV` 2, Induct) | 1.3.x | Efter lancering (én samlet `ls`-ændring) |
| A_mig + E1-indfasning + `rv`/`rec`-backfill | Tre forskellige tidspunkter | Samme indlæsning. Kræver en fast rækkefølge og uafhængige sektioner |

**Ja:** når 1.3 springes over som offentlig release, kommer `age`, `positioner` (i `age`), `rec` og `rv` ind i **én** offentlig migration.

**Risikoen** er en større sprængradius ved én indlæsning. **Værn [R]:**
- Fast rækkefølge ved indlæsning: BR2 → `ls` → `rv` → `rec` → `cup` → `age` → `ring`.
- Hver sektion skriver kun sin egen nøgle og karantænesættes for sig, så et kast i `age` aldrig afviser hele savet.
- Hver sektion har sin egen frys- og kill-adfærd (§5.5).
- Korpusset kører hele kæden.
- **Et nyt simuleringshul:** A_mig er kun simuleret *uden* E1-indfasning. Den kombinerede migration (A_mig + E1 over 10 sæsoner + V2 for en save, der står i Div 1) skal køres i L2 (§4.1).

### 2.5 Effektiviseringer i forhold til V2

| # | Effektivisering | Hvad spares [A] |
|---|---|---|
| E-1 | **Ét balancepas** i stedet for M5a-sweep + pokalens E6-sweep + 1.4-kalibrering. Det samlede pas er lidt større (+0,5 uge) | ≈ 1–1,5 uge |
| E-2 | **Én golden re-baseline** i stedet for fire (M2-promote, M5a, M5b, 1.4). Diffs registreres undervejs | ≈ 1–1,5 uge |
| E-3 | **Én offentlig save-migration**: færre compat-ben, ingen offentlige mellemversioner med forældet tilstand, ingen `rec` rev 2 og `cup` rev 2 | ≈ 1–1,5 uge |
| E-4 | **Én offentlig release-cyklus** i stedet for tre (1.3, 1.3.x, 1.4). Hver koster ≈ 1 udviklerugers arbejde (soak, App Review, butikstekst, phased release) og 2–3 kalenderuger | ≈ 2 udviklerugers arbejde, 4–6 kalenderuger |
| E-5 | **Squad-skærmen bygges én gang** (M2's mellemrettelser til dagens priser udgår) | ≈ 0,5–1 uge |
| E-6 | **K4's midlertidige aldersvisning udgår** (rigtig alder fra `age`) | ≈ 0,3 uge |
| E-7 | **Fundament og korpus først** (L0): hver etape genbruger matrix, fuzz og harness i stedet for manuel RC-QA i 21 punkter pr. release (07 §7.5) | Ikke talsat, men reducerer risiko |
| E-8 | **Parallelle spor**: UI bygges mod `gameViews` med mock-data. Simulering og QA løber ved siden af. L2 afhænger ikke af L1's UI | Kalendertid (se §2.7) |
| E-9 | **Modellen som facit + paritetstest**: kalibrering i harnessen (minutter pr. kørsel) i stedet for at tune motoren | Indgår i E-1 |

**Flyttet ud af lanceringsscopet** (ikke effektivisering, men scope): begrænset køb, legendetrænerrabat, Induct, notifikationer, opvarmning, æra-mål "vælg 1 af 3" og dele af M2 og M6. Samlet ≈ 3,5–4,5 udviklerugers arbejde [A].

**Tilføjet i forhold til V2:** bedre bot og lanceringsharness (≈ 1 uge, var implicit i V2), lanceringshærdning med privatliv og App Review (≈ 1 uge) [A].

### 2.6 Afhængighedsgraf (kritisk vej med fed)

```
**L0 fundament** ──┬──► L1 Div 1 V2 + rec + pokal (A) ───────┐
                   │    L1 M1/FTUE/delekort (B)              │
                   ├──► **L2 alder/positioner/center/E1 (A)** ┼──► **L3 samlet kalibrering + frys** ──► **L4 RC → lancering**
                   │    L2 trup/sæsonafslutning/ringe (B) ───┘
                   └──► C: harness, sim-huller → scope-frys (exit L0), korpus, exploits, fuzz (løbende)
```

### 2.7 Tidsgevinst i tal [A]

| | V2 sekventielt (1.3 → 1.3.x → 1.4) | Lanceringsplan | Forskel |
|---|---|---|---|
| Udviklerugers arbejde, samme scope som V2 1.3–1.4 | 31–40 (V2 §4) + 3 release-cyklusser à ~1 ≈ **34–43** | ≈ 28–35 (efter E-1 til E-6 og tilføjelserne) | **−5 til −8** |
| Udviklerugers arbejde, lanceringsscope (inkl. ringe, ekskl. EFTER) | – | ≈ 29–33 | |
| Kalender med to spor til "alder offentligt" | 1.3 ≈ 8–10 uger + 1.4 ≈ 13 uger efter + release ≈ **23–27 uger** | L0 3 + (L1 ∥ L2) ≈ 9–10 + L3 3–4 + L4 3–4 ≈ **19–22 uger** | **−3 til −6 uger** (≈ 15–25 %) |
| Kalender med én udvikler | ≈ 36–45 uger | ≈ 31–36 uger | ≈ −5 til −9 uger |
| Balancepas / golden re-baselines / offentlige save-trin / offentlige release-cyklusser | 3 / 4 / 3 / 3 | **1 / 1 / 1 / 1** | |

**Læsning:** Ca. halvdelen af kalendergevinsten kommer fra effektivisering (E-1 til E-5), resten fra at flytte EFTER-punkter ud af scopet. Den kvalitative gevinst er større end tallene: alderssystemet når den offentlige spiller i **første** release og ikke efter to mellemreleases. Starter arbejdet i begyndelsen af januar 2027, lander lanceringen omkring slutningen af maj eller juni 2027 [A].

---

## 3. App Store fra nu til lancering

### 3.1 Udgangspunkt [G]

- App Store har 1.1.0. Den bruges kun af ejeren (M1 accepteret 2026-12-03, `06` §9).
- 1.2.0 (7) = build A mod staging og afventer TestFlight og Gate 2.
- Build B (8) er det samme commit mod produktion og kommer efter Gate 3 (`06` §4).
- Produktionsserveren kører det ældre checkpoint. RC-serveren kræver DB-migration 0001 + 0002 (`06` §10).
- 1.1.0-klientkode mod RC-serveren: 12/12 PASS (`legacy-110-run.mjs`).
- Sikkerhedsgrenen er én commit (`e8ef33d`) direkte på RC-tip `390eac2`: trusted-proxy-IP til rate limiting, en begrænset limiter (ingen fail-open ved 50k nøgler), CORS-allowlist (standard: ingen) og DB-fri regressionstests. Den er ikke merget og ikke deployet [G, `git show --stat`].

### 3.2 Tre muligheder

| Mulighed | Fordele | Risici |
|---|---|---|
| **A. Behold 1.1.0 live til lanceringen** | Mindst arbejde nu. Ingen App Review før lanceringen | **Big bang ved lanceringen:** produktions-DB-migration, serverskift, betalingsaktivering, første App Review af IAP i den nye model, ny økonomi og ny save-migration på samme dag. Den rigtige refusionstest (kræver et rigtigt køb, `08` §4) kan først laves efter lanceringen. 1.1.0 viser fortsat "Live purchases are paused" |
| **B. Udgiv 1.2.0 build B offentligt som stille stabilitets- og betalingsrelease** | Infrastrukturrisikoen (DB-migration, serverskift, sikkerhed, RevenueCat-produktion, App Review af IAP og UMP) **afkobles** fra gameplay-lanceringen. Ejerens eget køb og refusion kan verificeres i produktion måneder før. Crash-data fra produktion. 1.2.0-savet er alligevel i korpusset (TestFlight-testere) | En App Review-cyklus og Gate 3-arbejde nu (det skal laves før lanceringen under alle omstændigheder). Organiske downloads møder et spil uden de nye mekanikker (lav risiko uden markedsføring). Rigtige penge i den gamle økonomi bliver senere omfattet af BR2 (lille, E7 holder pakkeprisen passiv). Ejerens tid går fra udviklingen |
| **C. Hold 1.2.0 kun på TestFlight** | Ingen offentlig eksponering | Samme big bang som A. TestFlight-builds udløber efter 90 dage [A, Apples regel], så build A udløber omkring marts 2027 og skal erstattes. Der opnås intet, som B ikke også giver |

### 3.3 Anbefaling [R]: B, med fire betingelser

1. **Sikkerhedsrettelserne deployes før enhver offentlig build.** Først skal ejeren godkende merge af `e8ef33d` til RC. Derefter deployes de til staging og derefter til produktion sammen med RC-serveren (migration 0001 → 0002 efter runbook `11`, backup først). Produktionen skal verificeres for:
   - `TRUST_PROXY_HOPS` mod den faktiske kæde (log-linjen pr. proces);
   - `CORS_ALLOWED_ORIGINS` tom;
   - at RevenueCat Test Store-nøglen fra `.replit:25` er roteret eller fjernet (07 R10).

   Det gælder også ved A og C, fordi produktionens API er offentligt tilgængeligt i forvejen, og 1.1.0 taler med det.
2. **Gate 2 (build A) Go og Gate 3** (`06` §5) før build B. Build B er det samme commit + sikkerhedscommit, kun med `buildNumber` 8 og produktionsmiljø.
3. **Live-køb (fase F, fem kontakter) kræver en separat ejergodkendelse.** Anbefaling: aktivér kort efter Apples godkendelse, og verificér med ejerens eget rigtige køb og en refusion. Så er betalingskæden bevist før lanceringen.
4. **Live-annoncer (`EXPO_PUBLIC_ADMOB_LIVE_ADS=true`) kræver en separat ejergodkendelse.** Anbefaling: ja i build B, så AdMob-kontoen, UMP og SSV er prøvet i produktion. Annoncefrekvensen er uændret (A4).

Ingen markedsføring, ingen ASO-kampagne og ingen "What's New"-løfter om fremtidige mekanikker. Phased release over 7 dage.

**Hvis ejeren ikke vil bruge tid på B nu:** vælg A, men deploy alligevel RC-serveren med sikkerhedscommitten til produktionen (punkt 1) og læg en "server-generalprøve" ind i L4 med mindst 14 dage. Kalenderen bliver ≈ 1–2 uger længere [A].

---

## 4. Kvalitets- og sikkerhedsgates til lanceringen

### 4.1 Simuleringshuller, der skal lukkes før scope-frys (exit L0)

| # | Hul | Hvorfor det blokerer | Kørsel [R] |
|---|---|---|---|
| S1 | **R7** (ringe kun af optjent indtægt) er ikke simuleret | Ringenes flagværdi. E6 er ❌ uden R7 | Ringe + E1 + R7, whale mod gratis, 20 seeds, 500 t |
| S2 | **Rekrutteringscentrets ME-pris med divisionslås** er ikke simuleret (kun `centre2` uden lås) | Center er SKAL | 4 strategier × 20 seeds, center-sweep. **Afklaring under nr. 43:** centret betales efter samme optjent-kun-regel som R7. Kan købt Club Cash flytte stjernefordelingen, nærmer det sig en betalt tilfældig belønning (App Review 3.1.1 og A4-ånden) |
| S3 | **Køb mod E1-lønbudget** | Køb er EFTER, men Storklubben og Handelsklubben favoriseres i dag (8,2 % mod 2–4 %). Afgør om "begrænset køb" kan komme i første opdatering | Pareto-genkørsel med lønbudget-tjek |
| S4 | **Hele pakken samlet** (V2 + pokal + alder + positioner + center + salg + E1/E4/E8, ringe til og fra) er aldrig kørt | Kernen i hele lanceringen. I dag: alder 18–23 % og alder + E1 2–8 %, ingen inden for 8–15 % | Lanceringsharness, 20 seeds, free/dolphin/whale/casual, 250–1.000 t |
| S5 | **20 seeds** (i dag 3–8) | G2 og G6 er formelt røde også i baseline, hvilket tyder på støj | Alle gates med 20 seeds. Definér støjbånd på RC + V2 først |
| S6 | **Bedre spiller-bot** | Autopiloten bruger ikke byggefonden fornuftigt og tjekker ikke køb mod lønbudget | Bot-v2 i harnessen (L0, spor C) |
| S7 | **E1 med pokalindtægt i aldersharnessen** og **derby-økonomi** | Delmængde af S4 | Indgår i S4 |
| S8 | **BASE_e1-modelhullet** (nåede aldrig ligaen) | Kan skjule en fejl i E1 for helt nye klubber | Ret modellen, genkør |
| S9 | **Kombineret migration** (A_mig + E1-indfasning + `rv`/`rec`-backfill) | Én offentlig migration (§2.4) | Migrationskorpus 5/40/100/400/1.000 t med E1 (kan glide til L2-exit) |

### 4.2 Balancegates med 20 seeds (exit L3, natligt i CI fra L0)

| Gate | Krav |
|---|---|
| G1 | Engangskøb ≤ 179 DKK fremrykker ligastart/Div 10 med højst 50 % / 20 % |
| G2 | Div 1-median for betalende ikke mere end 10 % før gratis |
| G3 | Købt cash / tjent cash efter 60 t ≤ 1 % (≤ 500 DKK/md.) / ≤ 10 % (whale) |
| G4 | Gratis seed-spænd til Div 1 overlapper betalende |
| G5 | Ingen tilstand, hvor kun køb løser problemet (gældsfælden lukket) |
| G6 | Titel-gap ≤ +1 pp (≤ 500 kr./md.), ≤ +3 pp (whale), overlappende seed-spænd |
| G7 | Whale-nedrykning ≥ gratis − 3 pp |
| E6 | Div 1-median 28–45 t · Div 1-andel t200–1.000 ≤ 70 % · whale-styrke ≤ +5 % · 0 trin i gæld · offline bit-identisk |
| D1 | Gratis titel 8–15 % pr. Div 1-sæson · Div 1-andel ≥ 55 % · nedrykning ≤ baseline + 2 pp |
| Alder | Tabt uden værdi ≤ 0,5 pr. klubår · 0 klubår med ≥ 2 blokerede afdelinger · Pareto: ingen af de 4 strategier dominerer (> 3 pp) |
| Annoncer | Interstitials pr. aktiv time ≤ RC 1.2.0 (59/29/19 på 10 t), også med playoff- og pokalkampdage |

Alle gates skal holde både med ringe **til og fra**, ellers shippes ringene med flaget fra.

### 4.3 Exploit-suite (exit L2 delvist, L3 fuldt)

| Exploit | Krav | Test |
|---|---|---|
| **Rekrut-og-sælg** (inkl. højt center og auto-rekruttering med højt startniveau) | Gitre X1/X3 < 1,0. Netto ≤ normalt spil (målt: −0,2 %/t) | Gitter + motor-replay fra 100-t-save |
| **Træn-og-sælg / transfer-arbitrage** | Højeste salg/produktion ≤ 0,654. Invariant: ingen sekvens af markedshandlinger giver positiv netto uden aktiv spilletid | Invariant i 1.000-t-harness (07 P8) |
| **Save-scumming** | Pokal- og playoffresultat = `hash(ls.seed, konkurrence, sæson, runde)`. Resultatet gemmes atomisk **før** UI viser det. Vilkårlig handlingsrækkefølge giver samme resultat. Kill af appen mellem beregning og visning giver ikke et nyt kast | Re-roll-test + kill-test (gem → kill → genåbn) |
| Version-hop (lancering → 1.2.0 → lancering) | Ingen dobbelt præmie. Udløbet pokal lukkes deterministisk uden præmie | Tur-retur i matrixen |
| Overgangsgruppe som ekstra trup | ≤ 30 spiller-kampdage pr. klubår | Langtidsharness |
| Club Cash → ringe/center → ME → lønbudget | 0 kanaler (R7 + afklaring S2) | Whale-profil, 20 seeds |
| Bevidst nedrykning for billige ringe eller center | Prisen følger bedste division | Scenarietest |
| Undo-misbrug (sælg → brug penge → fortryd) | Undo bortfalder, hvis cash < beløbet, ved kampdag, sæsonskifte og baggrund | Enhedstest + handlingsfuzz |
| Tidssnyd | Ingen aldring offline. Krediteret ≤ reel tid + 2 t pr. åbning (uændret) | Tidsfuzz (07 §4.5) |
| Håndredigeret save | Accepteres lokalt (bevidst). Intet krydser enhedsgrænsen | Kun dokumentation |

### 4.4 Migrationskorpus (exit L2, låst ved L3)

| Kilde | Indhold | Krav |
|---|---|---|
| 1.1.0 | `historic-saves.json` (29) + syntetiske 1.1.0-saves (`v110-saves`) + ejerens mønster (frisk, mellem, lang) | 0 kast; balancerevision 1 → 2 kører én gang; ligaen oprettes som i 1.2.0 |
| 1.2.0 | Frosset korpus fra L0 (frisk, 10, 100, 1.000 t, 60 hold) + 43 fixtures | 0 kast |
| Alderspunkter | 5/40/100/400/1.000 t (som `plan-age-migration`) **med E1-indfasning** | Tabt uden værdi ≤ 15; ingen lønchok; ingen tilbagegang med tilbagevirkende kraft |
| Interne TestFlight-saves | L1- og L2-builds | Best effort før frys, krav efter |
| Korrupt og fremtid | Pr. sektion: slettet felt, forkert type, NaN, `1e300`, negative, cykliske id'er; ukendte felter overalt | 0 kast, 0 ændringer uden for sektionen, ukendte felter overlever |
| **Nedgradering** | Lancerings-saves læst af RC 1.2.0-motoren (bundlet under `game/fixtures/engines/`) | `parseSave` grøn i alle tilfælde (rollback-build, §4.9) |
| Størrelse | 60 hold × 1.000 t | `age` ≤ 10 KB, `rec` ≤ 15, `cup` ≤ 10, `ring` ≤ 2, `rv` ≈ 0,3; i alt ≤ 400 KB |

### 4.5 Fuzz

- **Handlingsfuzz:** ≥ 300 sekvenser med de nye handlinger (salg, massesalg, Undo, oprykning, center, målrettet rekruttering, Resolve all, ring).
- **Korruptionsfuzz** pr. sektion.
- **Fremtidsfuzz.**
- **Tidsfuzz:** uret frem og tilbage, tidszone, sommertid, flytilstand.

Invarianter for alle fire: endelige tal, ingen softlock, højst én pokal pr. sæson, pengebogholderi (Σ flows = Δcash) og størrelse inden for budget.

### 4.6 iPhone-testplan (udvider `22-iphone-testplan.md`)

Struktur og prioriteter genbruges (P0/P1/P2, enhederne U/N/L, resultatskabelon). Nye rækker:

| ID | Prio | Område | Hvad |
|---|---|---|---|
| L-P0-1 | P0 | Opgradering 1.1.0 → lancering (U, efter backup) | Ingen crash og ingen "unreadable". Alder vises. Klubår 1 uden tvungne flytninger (A_mig). Lønbudget-bjælke synlig. Kasse, division og Remove Ads bevaret |
| L-P0-2 | P0 | Opgradering 1.2.0 → lancering | Som ovenfor + liga og milepæle bevaret. Migrationen kører én gang (luk, åbn, åbn igen efter 5 min: samme værdier) |
| L-P0-3 | P0 | Sæsonafslutning | Åbner automatisk første gang. Fejring før administration. "3 klar · 2 pladser" kan løses. Intet udføres uden Apply |
| L-P0-4 | P0 | Salg på 2 tryk + Undo | Pris vist før. Kasse, trup, kapacitet og lønbudget opdateres straks. Undo bortfalder efter reglerne |
| L-P0-5 | P0 | Massesalg | Samlet værdi og konsekvens før bekræftelse |
| L-P0-6 | P0 | Offline uændret | Ingen aldring og ingen kampe offline. Maks. 2 t |
| L-P0-7 | P0 | Pokal og playoff | Resultatet er det samme efter kill og genåbning (gemt før visning) |
| L-P0-8 | P0 | Rollback-build | En build af RC 1.2.0-koden (kun TestFlight) læser et lancerings-save uden fejl. Lanceringsbuilden genoptager uden dobbelt præmie |
| L-P0-9 | P0 | Kill-switch | Pokal, center, deling og rating slås fra via `/api/config` på staging: funktionen fryses, data bevares. Ingen netværk → kompilerede standardværdier |
| L-P0-10 | P0 | Kun test-annoncer / staging | Som P0-8 og P0-9 i 22 |
| L-P1-1 | P1 | Positioner | `~`-chip i Children/Youth, halv effekt i Talent med én gratis omskoling, GK-advarsel som gul linje, træningsprioritet med 1 tryk |
| L-P1-2 | P1 | Center | Intervaller uden procenter. Niveau låst efter bedste division. Ingen Club Cash-betaling |
| L-P1-3 | P1 | Overgangsgruppe | 5 pladser, "6 KAMPDAGE TILBAGE", udløb til den fair værdi, der vises fra start |
| L-P1-4 | P1 | Historie | Siden sidst efter en nat og efter ≥ 3 dages fravær. Klubbog-kapitler. Legendernes mur efter karrierestop |
| L-P1-5 | P1 | Deling og rating | Delearket virker. Kortet renderes på < 1 s. Rating-prompt kun efter positive øjeblikke og uden belønning |
| L-P1-6 | P1 | Store saves (L) | `late-1000h` og `teams-60` med alder: kold start < 3 s, sæsonafslutning < 300 ms, scroll i holdoversigten ≥ 55 fps |
| L-P2-1 | P2 | Tilgængelighed | VoiceOver, Dynamic Type AX3 og Reduce Motion på trup, sæsonafslutning og sign-sheet. Én-hånds-rækkevidde |
| L-P2-2 | P2 | Batteri og varme | 30 min med en save på 60 hold + alder mod RC 1.2.0 |

### 4.7 Ydeevnebudget (målt på den ældste iPhone med iOS 16+, enhed L)

| Måling | Budget |
|---|---|
| Save-skrivning (serialisering + skrivning) | < 16 ms pr. skrivning. Ellers flyttes serialiseringen væk fra hvert 5. sekund (07 R8) |
| Klubårsskifte (aldring, karrierestop, auto-rekruttering, forslag) | < 50 ms |
| Kold start på en save på 1.000 t | < 3 s (som RC P1-11) |
| Sæsonafslutningsskærm (25 seniorer + 80 juniorer) | Første render < 300 ms |
| Holdoversigt, scroll | ≥ 55 fps |
| Delekort | < 1 s |
| Hukommelse | ≤ RC 1.2.0 + 20 % [A] |
| Savestørrelse | ≤ 400 KB (60 hold) |
| M1-afledninger | < 2 ms på en save på 1.000 t |

### 4.8 Privatliv og App Review

- **Privatlivspolitik i appen og på butikssiden.** Den mangler i dag (09-app-store F-03) og er **SKAL**.
- **Privacy-label:** fortsat ingen tracking (`NSPrivacyTracking: false`), non-personaliserede annoncer, UMP. Ingen tredjeparts-analytics-SDK (09-marketing).
- **Formålstekster:** `NSPhotoLibraryAddUsageDescription` kun hvis delekortet gemmes i Fotos.
- **Aldersvurdering:** spørgeskemaet besvares ærligt. Ingen lootboxes, ingen betalt tilfældighed (centret er optjent-kun, S2), ingen chat og ingen UGC ud af enheden.
- **IAP:** produktnavne kan forstås. Review-noter forklarer sandbox og testøkonomi (`08`). Købene virker for revieweren.
- **Rating:** kun `SKStoreReviewController` og ingen belønning. Deling belønnes ikke (nr. 5).
- **Eksport:** kun HTTPS (undtaget fra eksportkontrol) [A].
- **Bundle-export-guard:** 0 test-save-strenge i produktionsbundlen (CI, R4).

### 4.9 Serversikkerhed, rollback og kill-switch

| Område | Krav før lancering |
|---|---|
| Sikkerhedscommit `e8ef33d` | Deployet på staging og produktion. Proxy-kæde og CORS verificeret (§3.3). Regressionstesten `api-security` grøn i `run-checks` |
| Hemmeligheder | Test Store-nøglen roteret og fjernet fra `.replit`. Signing-secrets-guard grøn |
| DB | Migration 0001 + 0002 med verificeret backup. Oprydningsjob. Budgetalarm i Replit (dagligt tjek, 17 §6.4) |
| Betalinger | Fem kontakter efter `08`. Transfer slået til på webhooks (`06` RC-rækken) |
| `/api/config` | Statisk, cachebar, uden PII, zod-kontrakt i api-zod, rate-limited |
| **Rollback** | App Store kan ikke rulle en binær tilbage. Rollback betyder: (1) pause phased release; (2) kill-switch pr. funktion; (3) hasteopdatering (expedited review); (4) i værste fald gen-indsendelse af den forrige kode med et højere versionsnummer. Det er sikkert, fordi RC 1.2.0-motoren læser lancerings-saves (§4.4). Serverrollback følger `06` §6. Slå **ikke** live-køb fra som rollback uden ejerbeslutning |
| **Kill-switch-semantik** | Pokal: ny udgave starter ikke, igangværende lukkes uden præmie. Center: ingen opgradering, opnået niveau bevares. Ringe: intet nyt byggeri. Deling og rating: skjult. Alder og E1 er **ikke** kill-bare (de er selve økonomien). De har i stedet et **sikkert tilstand**-flag: klubårsskiftet udskydes, overgangsgruppens ure pauses, og E1-blokering bliver kun advarsel. Testet begge veje (07 G5) |
| **Staging-soak** | ≥ 7 dage med lanceringskandidaten mod staging, inklusive `/api/config`, sandbox-køb og test-annoncer. Budget som 17 ($1,50/dag). Bemærk: staging skal ifølge nuværende plan unpublishes senest 31. dec. 2026, så soaket kræver en ny publicering med ejergodkendelse og nyt budget |
| Phased release | 7 dage. Stop ved crash-spike (crash-free < 99,5 %) eller en kritisk savefejl |

---

## 5. Arkitekturværn for de parkerede idéer

Ingen af de parkerede idéer bygges (web, sync, events, globale udfordringer, adminpanel, spillerbase-funktioner). Værnene sikrer kun, at de ikke bliver unødigt dyre senere.

### 5.1 Ren, deterministisk motor (til en senere webversion)

**Status [G]:**
- `game/engine.ts` importerer kun lokale moduler og `@workspace/api-zod` (en konstant), intet fra React, React Native eller Expo.
- `league/core.ts` er eksplicit fri for `g.rng`, `Math.random` og `Date`.
- `createGame(now = Date.now())` tager tiden som parameter.
- Check-filerne bundles allerede med esbuild til `platform: 'node'` (`run-checks.mjs`).

| Gør nu (billigt) | Gør IKKE nu |
|---|---|
| Et `engine-purity.check.ts`, der fejler, hvis en fil i `game/` (minus `*.check.ts` og UI-adaptere) importerer `react*`, `expo-*` eller AsyncStorage, eller kalder `Math.random` eller `Date.now` uden for de injicerede punkter | Ingen webbuild, ingen Expo-web-support, ingen monorepo-omlægning til en separat pakke |
| Alle nye moduler (`age`, `cup`, `rv`, `rec`, `ring`, E1) lægges i `game/` som rene funktioner `(state, input, now) → state` med afledt RNG | Ingen npm-publicering af motoren, ingen WASM |
| Et ekstra esbuild-mål `platform: 'neutral'` i CI, der bare skal kunne bundle `game/` | Ingen browser-UI |
| `gameViews` som eneste grænseflade mellem UI og motor (UI-sporet bruger den allerede) | |

### 5.2 Versioneret, sektioneret og serialiserbart save (til senere sync)

| Gør nu | Gør IKKE nu |
|---|---|
| `loadSection` med rev, migrationer, frys, reparation og karantæne pr. sektion. Top-level `version` forbliver 2 | Ingen cloud-save, ingen serverlagring af saves, ingen konti |
| Ren JSON i sektionerne (ingen `Map`/`Set`/`undefined`/`NaN`). Stabile heltals-id'er pr. save (`nextId`), referencer valideres ved indlæsning | Ingen konfliktløsning (CRDT/merge), ingen signering af saves (klient-autoritativt er bevidst, 07) |
| Tid i saves som spiltid (`activeSeconds`, klubår, sæson, runde), aldrig vægur som nøgle. Ingen filstier, platform-enums eller enheds-id'er | Ingen enheds- eller installations-id i savet |
| **Valgfrit (⚠S, under nr. 2/35's sektionsgodkendelse):** en lille `meta`-sektion `{rev, uid, createdSeason}` med et tilfældigt klub-uid, oprettet ved lanceringsmigrationen og **aldrig sendt** nogen steder. Gør en senere sync-identitet triviel | Ingen afsendelse af uid, ingen kobling til RevenueCat-id |
| Størrelsesbudget pr. sektion i en test | |

### 5.3 Indhold som data (til senere events uden adminpanel nu)

| Gør nu | Gør IKKE nu |
|---|---|
| Historietekster, kapitelskabeloner, sæsonmål, rivalnavne og -profiler, pokalnavne og æra-kriterier lægges som **versionerede datatabeller** (TS-konstanter med skema og stabile indholds-id'er), adskilt fra regelkoden | Intet adminpanel, ingen fjern-download af indhold, ingen event-scheduler |
| Betingelser udtrykkes deklarativt over `gameViews` (fx `{metric:'division', op:'<=', value:1}`), hvor det er billigt. Ellers navngivne prædikater i ét register | Ingen vægurs-events (07 §7.3: belønner tidssnyd og skaber FOMO). En fremtidig kalender skal være baseret på aktiv tid |
| Tekster bag nøgler (forbereder dansk UI) | Ingen dansk UI-oversættelse nu |

### 5.4 Minimalt server-API

| Gør nu | Gør IKKE nu |
|---|---|
| Kun eksisterende shop-, annonce- og healthz-ruter + **én** ny `GET /api/config` (kill-switch-deny-liste + min-version), statisk og cachebar | Ingen ranglister (A4), ingen konti, ingen upload af spiltilstand, intet events-API, intet analytics-endpoint |
| Kontrakter i `api-zod`, versioneret sti, rate limit og CORS-allowlist (`e8ef33d`) | Ingen persondata ud over det eksisterende shop-flow |

### 5.5 Feature-flag og kill-switch

| Gør nu | Gør IKKE nu |
|---|---|
| Kompilerede standardværdier pr. build. Serveren kan kun **slå fra** (deny-liste) og sætte en min-version. Svaret caches. **Uden netværk gælder de kompilerede standardværdier**, så kernespillet aldrig slukker offline | Ingen remote-config-platform (fx Firebase), ingen A/B-tests, ingen målretning pr. bruger |
| Flag pr. funktion: pokal, center, ringe, deling, rating, sæsonafslutningens auto-åbning; "sikker tilstand" for alder og E1 (§4.9) | Ingen flag, der kan *tænde* uprøvet økonomi via serveren, undtagen ringe, og kun hvis de er kalibreret med til/fra (§1.2) |
| Testen "flag OFF = byte-identisk" og testen af begge retninger (07 G5) kører i CI | |

---

## 6. Plan efter lanceringen, styret af spillerbasen

**Måling uden tracking [R]:**
- App Store Connect App Analytics: impressions, konvertering, kilder, sessioner og retention for opt-in-brugere.
- Crash-data fra Xcode Organizer og App Store Connect.
- RevenueCat-dashboard (aggregeret omsætning og refusioner).
- AdMob (eCPM, fill).
- Anmeldelser og ratings.

Ingen tredjeparts-SDK og ingen enheds-id. Hvis App Analytics ikke rækker, er det en ejerbeslutning på trinnet med 1.000 DAU, om der skal være **anonyme, aggregerede** førsteparts-tællere (fx "nåede Div 1" uden id, med dataminimering og opdateret privacy-label "ikke knyttet til dig").

| Trin (DAU) | Byg (fra den parkerede og udskudte liste, kun hvis tallene siger det) | Hold øje med | Serveromkostning pr. md. [A] |
|---|---|---|---|
| **≈ 10** (ejer, venner, organisk) | Hotfixes. SKAL-HELST-rester (ringe ON efter eget 20-seed-tjek, hvis de var slukket; delekort, hvis det manglede). Opvarmning og æra-mål "vælg 1 af 3" (første opdatering). Begrænset køb, hvis S3 er grøn | Crash-free ≥ 99,5 %, migrationsfejl (0), anmeldelser, tid til første senior, % der når sæsonafslutningen | ≈ $20–70 (Core $20 + DB vågen i sessioner; 17 §3) |
| **≈ 1.000** | Notifikationer (opt-in, nr. 21). Kontinentalcup (nr. 46) og fuldt transfervindue (nr. 47–48), begge kun med E1 i drift og egne 20-seed-gates. Legendetrænerrabat, hvis D1 er grøn. Induct (`ls.hof`). Rewarded-revision. Beslut om aggregeret telemetri | D1/D7/D30 (App Analytics), andel der når Div 1 og første titel, IAP-konvertering og refusioner, annoncer pr. aktiv time, anmeldelser om p2w | ≈ $120–160 (DB reelt altid vågen ≈ $115 + autoscale) |
| **≈ 10.000+** | Parkerede idéer bliver relevante: sæsonevents (på aktiv tid, indholdsformatet fra §5.3), Game Center-venner på metrikker, der ikke kan købes, widget, dansk UI, sæsonkort (kun hvis ejeren godkender, sæsonpas er uafklaret). Rate limiting pr. installation (signeret session) | Server-p95, DB-forbindelser, rate-limit-hits, omkostning pr. DAU, støttehenvendelser | ≈ $150–300 (flere maskiner, større DB-compute) |
| **≈ 100.000+** | Webversion med fælles motor (§5.1) og sync (§5.2): kræver konti, DPIA, GDPR-sletning og en UGC-plan (07 §2). Globale udfordringer, adminpanel til events. Overvej drift uden for Replit, overvågning og vagtordning | Omkostning pr. DAU, GDPR-henvendelser, misbrug, tilgængelighed (SLO) | ≈ $500–2.000 (dedikeret DB, flere instanser, CDN) |

**Grundlag for omkostningerne [A]:**
- Priser fra `17-staging-server-plan.md` §3: PostgreSQL-compute $0,16/t, når DB'en er vågen; autoscale ≈ $0,048/t pr. maskine (1 vCPU/2 GiB); requests $0,40 pr. mio.
- Shop-sync ≈ hver 12. min., mens appen er åben.
- Ved 100.000 DAU × 1 t ≈ 600.000 requests/dag ≈ 18 mio./md. ≈ $7 i requests. Compute og DB dominerer.

Til sammenligning giver 06-modellens base-scenarie ≈ 7.550 DKK/md. pr. 1.000 DAU [A].

---

## 7. Beslutningsoversigt: lanceringsfase for nr. 6–50

Numrene er uændrede. Forslaget tilføjer kolonnen **Lanceringsfase**, så de resterende grupper kan forelægges med den opdaterede version. "Lancering" = med i første offentlige release, introduceret i den angivne interne etape. "Efter (trin)" = efter lancering, trinnet fra §6. **Ændring:**
- **E** = kun versionsetiket;
- **F** = flyttet ind i eller ud af lanceringen;
- **I** = indholdet af anbefalingen er justeret af den nye strategi;
- **–** = uændret.

| # | Emne | V2-version | Lanceringsfase (forslag) | Ændring |
|---|---|---|---|---|
| 6 | Kalendersprog i Klubbogen | 1.3 M1 | Lancering (L1) | E |
| 7 | Rettelser i holdoversigten | 1.3 M2 | Lancering (L2), indbygget i den nye holdoversigt. Kun `trophyCabinet`-tælleren i L1 | **I** (mellemtrin til dagens priser udgår; re-baseline indgår i den ene) |
| 8 | Undo 5 s | 1.3 M2 | Lancering (L2) | E |
| 9 | Faste release-porte (20 seeds) | 1.3 → | Natligt fra L0. Exit-gate for hver etape og lanceringsgate | **I** (gælder også interne etaper) |
| 10 | RC 1.2.0-risici (rate limiter, CORS, stier, bundle-export, Test Store-nøgle) | 1.2.x / 1.3 | Sikkerhed **før enhver offentlig build** (inkl. build B). Resten i L0 | **I** |
| 11 | Retning for Div 1 (V2) | 1.3 M5a | Lancering (L1), SKAL | E |
| 12 | Oprykningsplayoff | 1.3 M5a | Lancering (L1), SKAL | E |
| 13 | Save-ændringer i M5a | 1.3 M5a | Lancering: indgår i **én** offentlig migration. `rec` rev 1 designet med de endelige felter | **I** |
| 14 | Æraer og kvalifikation | 1.3 M1/M5a | Lancering (L1). Badget bruger top 3 + pokalvinder fra dag 1 | **I** (pokalen er med fra start) |
| 15 | Belønning for æra-, dynasti- og sæsonmål | 1.3 / 1.4 | Lancering: kun trofæ, badge og kosmetik. ME-belønning revurderes efter lancering | **I** (1.3- og 1.4-trinnet slås sammen; færre kalibreringsvariabler) |
| 16 | Pokalens format | 1.3.x | Lancering (L1), SKAL | F (frem fra 1.3.x) |
| 17 | Pokalens præmier ("ship uden E1") | 1.3.x | Lancering (L1). Shippes **med** E1 og kalibreres samlet. `cup` rev 1 med vinderflag | **I** |
| 18 | Opvarmning | 1.3.x | Efter (≈ 10 DAU, første opdatering) | **F** (ud af lanceringen) |
| 19 | Rewarded og interstitials | 1.3 M6 | Interstitial-hygiejne: Lancering (SKAL-HELST). Rewarded 10 min: Lancering, hvis kalibreringen er grøn, ellers efter (≈ 1.000) | **I** |
| 20 | Club Cash-prisgrundlag (E7) og produkter | 1.3 M6 → | Lancering, SKAL. Empire-minutter afgøres i L3 | F/E |
| 21 | Lokale notifikationer | 1.3 M6 | Efter (≈ 1.000) | **F** |
| 22 | ASO | Før lancering | L4 | – |
| 23 | UGC og børn | 2.0 | Efter (≥ 10.000) | E |
| 24 | Widget og App Group | ≥ 1.4 | Efter (≥ 10.000), efter ≥ 1 stabil offentlig release | E |
| 25 | Resterende fravalg | Alle | Alle | – |
| 26 | Én samlet revision ca. 3 måneder efter 1.3 | 1.4 | **Revisionen ER lanceringen** (`BALANCE_REVISION 2`, L2/L3). Ingen offentlig 1.3 | **I** |
| 27 | E1-regler | 1.4 | Lancering (L2), SKAL | F (frem) |
| 28 | Stadionringe | 1.4 | Lancering bag flag (SKAL-HELST). ON kun hvis R7 er grøn og kunsten klar, ellers efter (≈ 10) via flag uden migration | **F/I** |
| 29 | R7 | 1.4 | Simuleres før scope-frys (L0). SKAL, hvis ringene er ON | **I** |
| 30 | Klubåret | 1.4 | Lancering (L2), SKAL | F (frem) |
| 31 | Aldersbånd, rekruttering, spil-op | 1.4 | Lancering (L2), SKAL | F (frem) |
| 32 | Karrierekurve | 1.4 | Lancering (L2), SKAL; kalibreringsknap i L3 | F (frem) |
| 33 | 25-loft og auto-rekruttering | 1.4 | Lancering (L2), SKAL | F (frem) |
| 34 | Overgangsgruppe | 1.4 | Lancering (L2), SKAL | F (frem) |
| 35 | Save og migration (`age`, A_mig) | 1.4 | Lancering: **én** migration fra 1.1.0/1.2.0 med E1-indfasning. Kombinationen simuleres (S9) | **I** |
| 36 | Værdikurve og købspris | 1.4 / 1.5 | Salg: Lancering (L2). Købspris: efter (sammen med begrænset køb eller vinduet) | **I** |
| 37 | Juniorgebyrer, nyrekrutter, LAST SEASON | 1.4 | Lancering (L2) | F (frem) |
| 38 | Stjernernes træningspris ±5 % | 1.4 | Lancering (L2); knap i L3 | F (frem) |
| 39 | Legendetrænere | 1.4 | Som historie: Lancering (SKAL-HELST). Rabat: efter (≈ 1.000), hvis D1 er grøn | **F/I** |
| 40 | Positionsneutral markedsværdi | 1.4 | Lancering (L2) | F (frem) |
| 41 | Positionsregler | 1.4 | Lancering (L2), SKAL | F (frem) |
| 42 | Rekrutteringsformer og pris for målretning | 1.4 | Lancering (L2) | F (frem) |
| 43 | Rekrutteringscenter | 1.4 | Lancering (L2), SKAL. Divisionslås simuleres før frys (S2). **Afklaring:** betales kun af optjent indtægt | **I** |
| 44 | Ubalance-advarsel og træningsprioritet | 1.4 | Lancering (L2) | F (frem) |
| 45 | Sæsonafslutningsskærm og forslag | 1.4 | Lancering (L2), SKAL | F (frem) |
| 46 | Kontinentalcup | 1.5 | Efter (≈ 1.000) | E |
| 47 | Transfermarkedets placering | 1.4 / 1.5 | Salg: Lancering. Begrænset køb: efter (≈ 10, kun hvis S3 er grøn). Fuldt vindue: efter (≈ 1.000) | **F/I** (begrænset køb ud af lanceringen) |
| 48 | Vinduets regler | 1.5 | Efter (≈ 1.000) | E |
| 49 | Sæsonkort og udfordringskort | 2.0 | Efter (≥ 10.000). Sæsonkortet er uafklaret, fordi sæsonpas ikke er godkendt | E (+ markering af uafklaret) |
| 50 | Ingen reklamer eller købsknapper i nye mekanikker | Alle | Alle, inkl. lanceringen | – |

**Opsummering af ændringerne:**
- **Flyttet ud af lanceringen:** 18, 21, 47 (begrænset køb), dele af 19, 28 (flag) og 39 (rabat).
- **Indhold justeret:** 7, 9, 10, 13, 14, 15, 17, 19, 26, 28, 29, 35, 36, 39, 43, 47.
- **Kun etiket:** 6, 8, 11, 12, 16, 20, 23, 24, 27, 30–34, 37, 38, 40–42, 44–46, 48, 49.
- **Uændret:** 22, 25, 50.

---

## 8. Gennemført, antagelser og anbefalinger

### 8.1 Gennemført [G]

- **Læst:** `BESLUTNINGSLOG.md`, V2 (§1–§9 inkl. beslutning 1–50), plan 01 §8, plan 02 §4, plan 03 §6, plan alder 00, 01 §10/§14 og 02's indholdsfortegnelse, 07-qa-security, 02-economy-balancing E1–E8 og RC-dokumenterne `06`, `08`, `17` og `22`.
- **Kodelæsning i RC 1.2.0 (kun læst):**
  - `game/engine.ts` importerer intet fra React Native eller Expo, kun lokale moduler og `@workspace/api-zod`;
  - `createGame(now = Date.now())`;
  - `league/core.ts` erklærer sig fri for `g.rng`, `Math.random` og `Date`;
  - `BALANCE_REVISION = 1`, og `parseSave` accepterer et højere `balanceRevision` uden at migrere (`engine.ts:1047`, `:1069`). Derfor skal E1 ligge i kode og sektion og ikke ændre `g.config`-arrays.
- **Sikkerhedsgrenen:** `git show origin/claude/security-ratelimit-cors --stat` viser én commit `e8ef33d` (9 filer, +764/−42), og merge-basen med RC er `390eac2` (= RC-tip).
- **Ingen kode, builds, tests, merge eller produktionsændringer.** Kun denne fil og en henvisning øverst i V2 er ændret.

### 8.2 Antagelser [A]

- Alle estimater, kalenderuger og besparelser (§2.3, §2.5, §2.7).
- At to spor og et AI-drevet simuleringsspor er til rådighed.
- At nye builds på samme TestFlight-version kun kræver kort ekstern beta-review, og at TestFlight-builds udløber efter 90 dage.
- Serveromkostninger pr. DAU-trin, og at shop-sync holder DB'en vågen.
- At ringenes plateauvirkning først mærkes efter ≈ 3 måneders casual spil.
- At hukommelsesbudgettet (RC 1.2.0 + 20 %) og fps-målene er realistiske og kan måles på enhed L.
- Den mulige lanceringsdato (slutningen af maj eller juni 2027 ved start i januar).

### 8.3 Anbefalinger [R]

- Alt i §1–§7.
- **Det kræver ejerens godkendelse:**
  - lanceringsscopet (§1);
  - etapeplanen (§2);
  - App Store-option B (§3);
  - merge og deploy af sikkerhedscommitten;
  - live-køb og live-annoncer (hver for sig);
  - golden re-baseline i L3;
  - alle ⚠S/⚠Ø i V2;
  - den valgfrie `meta`-sektion;
  - versionsnummeret for lanceringen.
- Intet her er implementeret.
