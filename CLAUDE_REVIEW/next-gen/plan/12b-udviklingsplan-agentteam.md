# Plan 12b – Udviklingsplan for agentbaseret udvikling (revision af plan/12)

**Status:** dette er kun en plan. Der er ikke ændret kode eller branches. RC 1.2.0 (`390eac2`) og Build A er urørt.

**Grundlag:** plan/12 (A–D), plan/04 (L0–L4, gates §4), plan/10–11, BESLUTNINGSLOG (inkl. "Afsluttende beslutninger før idéstoppet") og RC-koden.

**Mærkning:** [V] = verificeret i koden, [A] = antagelse/estimat.

**Lederens note:** den afsluttende kalibrering (plan/13) kører stadig. Den kan ændre WP01/WP20 og kalenderen.

## 0. Resumé

| Mål | Lanceringsscope (A + B + D + nye mekanikker + spec, CI og release) |
|---|---|
| (1) Traditionelle udviklerdage | **≈ 195–295 d**. Plan/12's 153–229 d, plus nye beslutninger (+19–31 d) og spec, modelkalibrering, CI og release-hærdning (+25–35 d) |
| (2) Agenternes aktive tid | **≈ 450–750 agenttimer** inkl. reruns, review og rettelser, plus **≈ 250–500 maskintimer** til simuleringer [A] |
| (3) Ejerens tid | **≈ 75–120 timer** i alt. Typisk 3–5 t/uge, spidser 8–12 t/uge (L3, L4). 11 beslutningspunkter (§8) |
| (4) Kritisk vej | Master-spec → A4 save-fundament → D1 alder + fødselsdage → D5/D2 → D6 E1 + F5 → D11 migration → D12 kalibrering → RC → App Review → phased release |
| (5) Parallelt | 4–6 skrivende agenter ad gangen plus reviewere. Grænsen er filejerskab og review-kapacitet |
| (6) Eksternt og test | Intern TestFlight ≥ 3 d (L1) / ≥ 5 d (L2) · ekstern TestFlight 7–14 d · staging-soak ≥ 7 d · App Review 1–7 d · phased release 7 d. **AI kan ikke komprimere det** |
| Kalender til 100 % phased release | **Bedst ≈ 13 u · forventet ≈ 18 u · værst ≈ 26+ u**. Med start 7. dec. 2026: primo marts / medio april / juni 2027 |

**Konklusion:**
- Agenter komprimerer kodearbejdet kraftigt.
- De komprimerer ikke kalibrering, ejerbeslutninger, iPhone-test, soak eller Apple-behandling. Det er ≈ 45–55 % af kalenderen.
- Derfor er planen kun 3–9 uger kortere end plan/12's 21–27 uger for to udviklere.

## 1. Tidsmål

| Mål | Definition | Omregning [A] |
|---|---|---|
| Udviklerdag (d) | Netto-dag for en erfaren udvikler | Bruges til at sammenligne scope |
| Agenttime | Vægur, hvor en agent aktivt læser, koder, tester og retter | ≈ 1,5–3 ah pr. d. Højest for save/økonomi/migration, lavest for UI mod fast kontrakt. Reviewere ≈ 20 % |
| Maskintime | CPU til simuleringer og fuzz | Natlige 20-seed-batches = ventetid på kritisk vej under kalibrering |
| Ejertid | Beslutninger, rapporter, godkendelser, iPhone-test, App Store Connect | Kan ikke uddelegeres |
| Ekstern tid | TestFlight-behandling, Beta Review, App Review, phased release, soak | Fast kalendertid; jul og nytår forsinker |

## 2. Agentroller

| Rolle | Ansvar | Skriver i | Må ikke |
|---|---|---|---|
| **Ejer** | Beslutninger, merge-godkendelse, iPhone-test, builds/deploy/App Store Connect | – | – |
| **Lead-session** | Arbejdspakker, worktrees, rækkefølge, konflikter, integrationsbatches, ugerapport på én side | Integration/merge-commits, planfiler | Bygge, deploye, ændre App Store, RevenueCat eller AdMob, merge uden ejergodkendelse |
| SPEC | Master-spec, kontrakter (`gameViews` v2, sektionsskemaer `clk/rec/age/cup/rv/ring`), testorakler | `docs/`, `game/contracts/*` | Implementere |
| SAVE | A4, sektioner, D11 migration, compat-korpus, 1.2.0-tur-retur | `game/save*`, `league/migrate.ts`, fixtures | Ændre regler |
| ENG-ALDER | D1, fødselsdage, F1, D2 generationer/overløb, stjernekraft, gyldne årgange | `game/age/*` (ny) | Røre migration |
| ENG-ØKONOMI | D5 værdikurve, D6 E1 + F5 + prog, A7, F4-B, F2-data | `game/economy/*`, `config.ts` (eneejer) | Ændre produkter/priser |
| ENG-LIGA | A1–A3, D7 V2, D8 pokal, D10 historikdata | `game/league/*` (ikke `migrate.ts`) | – |
| ENG-TRUP | D3 positioner, D4 center, F3a talentrapport | `game/squad/*` (ny) | – |
| UI-SHELL | B1, B9, B8, B10, C4, "FC Inc.", Shop fra saldo | `ui.tsx`, `constants/*`, `(tabs)/_layout.tsx` | Motorfiler |
| UI-CLUB | B2, B6, 6 stadiontrin | `(tabs)/index.tsx`, `Grounds*`, `Stadium*` | – |
| UI-SQUAD | B3, B4, sæsonafslutning, flervalg | `squad.tsx`, `TeamOverview.tsx`, nye `Squad*` | – |
| UI-BIZ | B5, B11, F2 lønpres-UI, F4 "hvad det køber", A6 | `business.tsx`, `CashShop.tsx`, `OfficePanel.tsx` | Butikslogik/priser |
| UI-HIST | B7, D10-UI | `(tabs)/history.tsx` (ny), `History*` | – |
| SIM | Bot-v2, 20-seed-harness, gates, D12 | `simulations/`, `scripts/sim/*` | Opdatere golden før L3 |
| QA | Fuzz, exploit-suite, perf, screenshot-regression, iPhone-testplaner | `*.check.ts`, screenshot-harness | Rette produktionskode |
| REVIEW (uafhængig) | Frisk kontekst, kun læsning; hver PR mod spec | PR-kommentarer | Skrive kode |
| KRITIKER | Prøver at bryde save/økonomi: modeksempler, mutanter, exploits | Testforslag | – |
| SECURITY | A8, secrets, privatliv, IAP/annonce-config (kun læsning), bundle-guard | `artifacts/api-server/*` | Deploy |
| RELEASE | Versionering, config-diff, App Review-noter, ASO-tekster, runbooks, rollback-øvelse | `docs/release/*` | Builds, upload, publicering |

## 3. Branches, worktrees og merge

| Niveau | Branch | Merge kræver |
|---|---|---|
| Frosset | `claude/release-candidate-1.2.0` (tag `rc-1.2.0`) | Ændres aldrig; compat-reference |
| Base | `claude/next-integration` fra `390eac2` + `claude/security-ratelimit-cors` (`e8ef33d`) | Lead opretter efter BP0 |
| Kontrakt | `claude/contract-<navn>` | CI grøn + REVIEW + **ejergodkendelse** |
| Feature | `claude/wp<nr>-<slug>`, én agent pr. branch, egen worktree | CI T1 grøn + REVIEW (+ KRITIKER for save/økonomi) + ejergodkendelse |
| Etape-tag | `next-L1-tf1` … | T3 grøn + **ejer godkender build** |
| Release | `claude/release-candidate-2.0.0` ved L3-frys; derefter kun rettelser | Ejer |
| main | Kun ved lancering | Ejer |

**Merge-model (BP0):**
- (a) Ejeren godkender hver PR: 60–90 PR'er à 5–10 min, og agenterne venter undervejs.
- **(b) Anbefalet:** samlede integrationsbatches 2× om ugen. Lead fremlægger PR, formål, test, review-dom og risiko, og ejeren svarer "godkendt".
- Under (b) merges intet uden ejerens svar. Kontrakt-, save-, migrations-, økonomi- og golden-PR'er markeres særskilt.

**Konfliktforebyggelse:**
1. **Filejerskab.** Varme filer har én ejer: `engine.ts`, `league/views.ts`, `league/core.ts`, `config.ts`, `ui.tsx` og `migrate.ts`.
2. **Kontrakter først.** UI bygges mod `gameViews`-typer og mocks.
3. **Små PR'er:** ≤ 400 linjer, daglig rebase og maks. 5 dages levetid.
4. **Nye moduler** i stedet for at udvide `engine.ts` (1.096 linjer) og `views.ts` (1.457 linjer) [V].
5. **Golden og snapshots** må kun ændres af SIM/QA. Diffs registreres løbende, og der laves én re-baseline med ejergodkendelse.
6. **Feature-flag fra L0.** Ufærdigt merges slukket, og flag OFF skal være byte-identisk med RC.

## 4. Arbejdspakker

**Forkortelser:**
- **d** = udviklerdage;
- **ah** = agenttimer;
- **E** = ejertimer;
- **K** = kritisk vej;
- **P** = kan køre parallelt.

| WP | Indhold | d | ah | E | Afhænger af | Etape · spor |
|---|---|---|---|---|---|---|
| 00 | Master-spec + kontrakter + testorakler | 3–5 | 15–30 | 4–6 | Idéstop | P0 · K |
| 01 | Modelkalibrering før spec (= plan/13, kører nu) | 4–7 | 10–20 (+60–120 m) | 2–4 | – | P0 · K |
| 02 | **A4** save-fundament; **testen 1.2.0-tur-retur skrives først** | 6–9 | 18–30 | 0,5 | 00 | L0 · K |
| 03 | CI/testinfrastruktur: natligt workflow, compat-matrix, bundle-export, bot-v2, 20-seed-gates, screenshot-baseline | 5–8 | 15–25 | 0,5 | – | L0 · P |
| 04 | A5 flag/kill-switch, A6 privatliv, A8 deploy-forberedelse | 4–6 | 8–15 | 1 (+ deploy-godkendelse) | – | L0 · P |
| 05 | A1–A3: én klubkalender, B1/B1b, tællere, walkovers ikke spillede kampe | 6–8,5 | 15–25 | 1 | 02 | L1 · P |
| 06 | B1, B9, B8: HUD, faner, Shop fra saldo, 12 pt, konsekvenser, "FC Inc." | 8–13 | 20–35 | 1–2 | 00 | L0–L1 · P |
| 07 | **D1** alder + fødselsdage + F1 + 25-loft | 14–20 | 35–60 | 1 | 02 | L2 · K |
| 08 | Stjernekraft + gyldne årgange | 5–8 | 12–25 | 0,5 | 07, 01 | L2 · K |
| 09 | D3 positioner, D4 center, F3a | 15–22 | 35–55 | 1 | 02 (07) | L2 · P |
| 10 | D5 værdikurve + D2 overgangsgruppe/overløb | 11–16 | 28–45 | 0,5 | 07 | L2 · K |
| 11 | **D6** E1, blødt loft, prog, F5, F2-data, A7, F4-B | 16–24 | 40–65 | 1–2 | 07–10 | L2 · K |
| 12 | **D11** samlet migration + korpus | 6–9 | 18–30 | 0,5 | 07, 11 | L2 · K |
| 13 | D7 Div 1 V2 + D8 pokal | 20–28 | 45–70 | 1 | 02 | L1 · P |
| 14 | D10 historikdata + B7 History-hub | 9–15 | 22–35 | 1 | 05, 13 | L1–L2 · P |
| 15 | B2 Club, B6 kampbanner, 6 stadiontrin | 9–15 | 22–35 | 1–2 | 06 | L1 · P |
| 16 | B3, B4: holdoversigt, direkte handlinger, flervalg, Undo, sæsonafslutning | 14–20 | 35–50 | 1–2 | 06, 07/10-kontrakt | L2 · P |
| 17 | B5, B11, F2-UI, F4 "hvad det køber" | 8–13 | 20–32 | 1 | 06, 11-kontrakt | L2 · P |
| 18 | B10 Reduce Motion/Dynamic Type, Big Shoulders/Inter | 3–6 | 8–15 | 1 | 06 | L2 · P |
| 19 | D9 stadionringe bag flag (kan skæres) | 6–10 | 15–25 | 0,5 | 11 | L2 · P |
| 20 | **D12** samlet kalibrering, exploit, perf, golden re-baseline | 15–22 | 30–50 (+150–300 m) | 6–10 | Alt | L3 · K |
| 21 | Release: iPhone-testplan, App Review-noter, ASO, labels, rollback-øvelse | 6–10 | 15–25 | 10–15 | 20 | L4 · K |
| – | Efter lancering: C1–C3, C5–C7, C9, D13 | 23–39 | – | – | – | – |

## 5. Automatiserede tests

**Grundlag [V]:**
- `run-checks.mjs` med 40 checks, typecheck, test-save-guard, signing-secrets-guard og shop-integration.
- CI kører `pnpm test --require-db` med en engangsdatabase (`heliumdb`).
- Screenshot-harnessen er web-render, **ikke iOS**.

| Niveau | Hvornår | Indhold | Varighed |
|---|---|---|---|
| **T1** | Hver PR | Alle checks + guards + shop-integration på isoleret DB; **save-compat med frosset RC 1.2.0-`parseSave`** (ny → 1.2.0 → ny); determinisme; flag OFF = RC byte-identisk; mini-sim (3 seeds × 60 t); golden-diff registreret | ≤ 20–30 min |
| **T2** | Natligt på integration | **20 seeds** mod alle gates; fuzz; migrationskorpus; perf-proxy (klubårsskifte < 50 ms, gem < 16 ms); screenshot-regression; bundle-export | 4–10 maskintimer |
| **T3** | Før hver TestFlight | T1 + T2 + exploit-suite + rollback + save ≤ 400 KB + perf på ældste iPhone + iPhone-P0 | 1–2 d |

**Særlige krav:**
- **Undo:** invariant-suite. Ingen dobbeltbetaling, ingen overskridelse af kapacitet, og Undo bortfalder ved kampdag, sæsonskifte og baggrund.
- **Migration:** idempotens (to kørsler giver samme hash) og kill midt i migrationen.
- **Bogholderi:** Σ flows = Δcash i al fuzz.

## 6. Uafhængig kvalitetssikring

| Tiltag | Gælder |
|---|---|
| REVIEW-agent pr. PR, frisk kontekst, spec før diff | Alle |
| **To reviewere + KRITIKER** | Save, migration, økonomi, Undo, pokal-RNG, butik |
| Tests skrevet af en anden agent ud fra spec-orakler | Save, økonomi |
| **Mutationstjek** (bevidste fejl skal fanges) | Save og økonomi før L2- og L3-exit |
| Implementøren må ikke ændre golden/snapshots | Alle |
| Ejerens rigtige saves og Build A-saves i korpus | Migration |
| Harness gengiver portabellerne fra plan/07, 10 og 11 | SIM |
| **Ejerens iPhone-test ved hver TestFlight; automatik erstatter ikke enhedsdokumentation** | Alt synligt |

## 7. Kalender

| Fase | Indhold | Bedst | Forventet | Værst | Exit-beslutning |
|---|---|---|---|---|---|
| P0 Idéstop | WP00, WP01, ikon/Talent/stadiontrin | 1,5 u | 2,5 u (jul) | 4 u | BP1–BP3 |
| L0 Fundament | WP02–04, WP06 start, kontrakter | 1,5 u | 2 u | 3 u | BP4 |
| L1 Historie + Div 1 | WP05, 13, 14, 15; intern TF ≥ 3 d | parallelt med L2 | | | BP5 |
| L2 Generationer | WP07–12, 16–19; intern TF ≥ 5 d | 4,5 u | 6,5 u | 9 u | BP6 |
| L3 Kalibrering + frys | WP20, 2–3 iterationer | 2 u | 3 u | 5 u | BP7–BP8 |
| L4 RC → lancering | Ekstern TF ∥ soak, App Review, phased release | 3,5 u | 4 u | 5+ u | BP9–BP11 |
| **I alt** | | **≈ 13 u** | **≈ 18 u** | **≈ 26+ u** | |

**Milepæle (forventet, start 7. dec. 2026):**

| Milepæl | Tidspunkt |
|---|---|
| Master-spec | uge 2–3 (før jul) |
| L0-exit | uge 5 (medio januar) |
| L1 TestFlight | uge 8 |
| L2 TestFlight | uge 11 |
| RC 2.0.0 | uge 14 |
| App Review | uge 16 |
| 100 % release | uge 18 (medio april 2027) |

**Værst-scenariet drives af:**
- nye mekanikændringer under kalibreringen;
- migrationsfejl;
- App Review-afvisning (+1–2 uger pr. runde);
- jul og nytår;
- at staging skal genpubliceres med nyt budget.

## 8. Ejerens tid og beslutningspunkter

| Fase | t/uge | Momenter |
|---|---|---|
| P0 | 4–6 | Master-spec (3–4 t), kalibreringsrapport, visuelle valg på telefon |
| L0–L2 | 3–4 | 2 × 15–20 min batch · ugerapport 15 min · 1–2 t iPhone-test pr. intern build · build-godkendelser |
| L3 | 6–10 | Kalibrering (gennemsnit, variation, ekstremer), flag, golden |
| L4 | 8–12 | iPhone-plan 6–10 t, App Store Connect-tekster, labels, privatliv, indsendelse, phased release |

| BP | Beslutning |
|---|---|
| BP0 | Godkend plan, merge-model, maks. samtidige agenter og budgetramme |
| BP1 | Master-spec = idéstop (inkl. offline-formulering og walkover-semantik) |
| BP2 | Kalibrerede parametre (plan/13) |
| BP3 | App-ikon, Talent-farve, kunstretning for 6 stadiontrin |
| BP4 | L0 scope-frys; deploy af sikkerhedsrettelsen til staging |
| BP5/BP6 | L1/L2 TestFlight-builds + ejerens P0-test |
| BP7 | Accept af samlet kalibrering |
| BP8 | Golden re-baseline og frys af sektions-rev'er |
| BP9 | RC-build, staging-soak + budget, sikkerhed til produktion |
| BP10 | Butiksside, privatliv, betalings- og annonceflag, indsendelse |
| BP11 | Phased release: start, stop eller fortsæt, 100 % |

Build A Gate 2 og en eventuel Build B kommer oven i ejertiden.

## 9. Hvor agenthastighed ikke hjælper
- **Kalibrering:** natlige kørsler, fortolkning og ejerbeslutning; typisk 2–4 iterationer.
- **Ejerbeslutninger og iPhone-test:** én person med en fysisk enhed.
- **Apple:** TestFlight, Beta Review, App Review og phased release.
- **Soak og staging:** kalendertid og budget.
- **Grafik og smag:** kræver visuel godkendelse.
- **Varme filer:** motorkæden er sekventiel, og flere agenter giver flere konflikter, ikke mere fart.

## 10. Største risici og afbødning

| # | Risiko | Afbødning |
|---|---|---|
| 1 | Subtile save- og migrationsfejl | Testen 1.2.0-tur-retur skrives først, frosset RC-`parseSave` i CI, idempotens/kill, korpus med rigtige saves, to reviewere + KRITIKER, mutationstjek |
| 2 | Økonomifejl og exploits | Σ flows = Δcash, exploit-suite, whale-profiler med 20 seeds, tests skrevet af en anden agent, kalibrering i L3 med ejeraccept |
| 3 | Falsk tryghed i tests | Implementøren må ikke ændre golden, mutationstjek, spec-orakler, iPhone-P0 obligatorisk |
| 4 | Merge-konflikter og drift | Filejerskab, kontrakter, små PR'er, daglig rebase, nye moduler |
| 5 | Spec-drift | Master-spec er eneste kilde, reviewer tjekker mod spec, nye idéer går i backlog |
| 6 | Model ≠ motor | Paritetstest motor ↔ model ved L2-exit |
| 7 | Ejeren som flaskehals | Batch-godkendelser, faste tidspunkter, beslutningsark med anbefaling |
| 8 | Utilsigtede eksterne handlinger | Agenterne har ingen credentials, RELEASE forbereder kun, alle eksterne handlinger kræver BP fra ejeren |
| 9 | Scope-glidning | Backlog-fil, lead afviser alt uden for spec |
