# Plan 12c – Arbejdsmodel, kapacitet, trinvise TestFlight-builds og kalender

**Status:** tillæg til plan/12b. Ejeren har godkendt arbejdsmodellen den 5. dec. 2026.
**Ikke en implementeringstilladelse.** Implementeringsstart kræver særskilt godkendelse. Hver TestFlight-build kræver også særskilt godkendelse. RC 1.2.0 (`390eac2`, Build A) er frosset og røres ikke.

Mærker: **[V]** = verificeret (kilde angivet) · **[S]** = skøn · **[U]** = uverificeret, skal måles.

---

## 1. Godkendt arbejdsmodel (resumé)

| Element | Udmøntning |
|---|---|
| Specialiserede udviklingsagenter | Én agent pr. arbejdspakke (WP) og branch `claude/wp<nr>-<slug>`, hver i sit eget worktree |
| Uafhængige reviewagenter | Frisk kontekst. Læser spec før diff. To reviewere + kritiker ved save, migration, økonomi, Undo og butik |
| Én ansvarlig agent pr. fil | Koordinatoren fører en ejerskabsliste (fil → WP) i integrationsbranchen. Ændringer i en andens fil kræver en kontrakt-PR fra filens ejer |
| Tests uafhængigt af implementering | Testagenten skriver tests ud fra spec-orakler, før eller sideløbende med implementeringen. Implementøren må ikke ændre golden-filer eller snapshots |
| Ekstra QA på økonomi, køb og saves | Mutationstjek, bogholderi-invariant (Σ flows = Δcash), save-tur-retur mod frosset 1.2.0-`parseSave` og butiksintegration på isoleret DB |
| Samlede merge-godkendelser | Udgangspunkt 2× om ugen (forslag: tirsdag og fredag). Ingen merge uden ejerens udtrykkelige "godkendt" |
| Fysisk iPhone-test | Ved hver TestFlight-build. Automatik erstatter ikke enhedsdokumentationen |
| 1.2.0 | Frosset. Ingen commits på `claude/release-candidate-1.2.0` |

## 2. Agentteam og kapacitet

### 2.1 Indledende team (7 samtidige sessioner)

| Rolle | Antal | Opgave | Aktiveres |
|---|---|---|---|
| Koordinator | 1 | WP-tildeling, ejerskabsliste, integrationsbatches, godkendelsespakker, ugerapport | Fast |
| Udviklingsagent | 4 | Én WP ad gangen pr. agent | Fast |
| Testagent | 1 | Uafhængige tests, migrationskorpus, nattekørsler | Fast |
| Reviewagent | 1 | PR-review; ved save og økonomi også kritikerrollen | Fast |
| Specialister | 0 → efter behov | Simulering, design, migration, sikkerhed, release | Kun når en konkret opgave kræver det, inden for samme kapacitetsramme |

### 2.2 Claude Max-kapacitet – hvad vi ved [V]

Kilder: support.claude.com, artikel 11145838 og 11049741, hentet 5. dec. 2026.

- Max har en **5-timers grænse** og en **ugentlig grænse**. Begge er **fælles for Claude og Claude Code**: alt forbrug trækker på samme pulje.
- Max giver "5× Pro-planens forbrug" pr. 5 timer og pr. uge. Siderne angiver **ingen absolutte tal**.
- Max og Ultra har desuden en separat ugegrænse for Fable.
- Den ugentlige nulstilling sker på et fast tidspunkt pr. konto. Det kan ses under Settings › Usage, og `/status` viser restforbruget.
- Ved grænsen tilbydes "usage credits" til API-takst. Det er **en ny omkostning og må ikke aktiveres** uden godkendelse.
- Hvis `ANTHROPIC_API_KEY` er sat, faktureres API-forbrug i stedet for abonnementet. **Variablen må ikke sættes.**
- Siderne siger **intet** om, hvordan underagenter og parallelle sessioner tælles. Artiklen "about Max plan usage" gav 404.

### 2.3 Hvad vi ikke ved [U]

- Om plan/12b's 450–750 agenttimer (≈ 30–50 pr. uge) kan rummes i den ugentlige grænse med 7 samtidige sessioner. Det kan ikke beregnes ud fra offentlige kilder.
- Om ejerens abonnement er Max ($100) eller et højere niveau. Det kan ses under Settings › Usage.

### 2.4 Anbefalet fremgangsmåde (ingen nye omkostninger)

1. **Uge 1 – pilot med 5 sessioner:** koordinator, 2 dev, test og review. Notér uge-% under Settings › Usage ved start og slut af hver arbejdsdag.
2. **Skaleringsregel:**
   - Under 50 % af ugegrænsen brugt efter halvdelen af ugen: skalér til 4 dev.
   - Over 80 %: gå ned på 2 dev.
   - Ved grænsen: **vent på nulstilling**. Det giver kalenderforsinkelse, ikke ekstra udgift.
3. **Prioritering ved knaphed:** kritisk vej (WP02, 07, 10, 11, 12, 20) og QA på save og økonomi går forud for parallelle UI-pakker. Review reduceres aldrig for at spare kapacitet.
4. **Konsekvens hvis kun 2 dev kan køres vedvarende** [S]: L2 forlænges med ≈ 2–3 uger, og offentlig udgivelse flyttes tilsvarende.
5. **Ejerens egen brug af Claude trækker på samme pulje** i projektperioden.

## 3. Trinvise interne TestFlight-builds

Princip: hver build er **stabil, sammenhængende og spilbar** for sig. Nye mekanikker ligger bag flag, og et flag slås først til, når mekanikken er komplet. Udviklingen kører parallelt; det er kun udgivelsesrækkefølgen, der er sekventiel.

| # | Indhold | WP'er | Afhængigheder | Spilbarhedskriterium |
|---|---|---|---|---|
| **TF1** Teknisk fundament | Save-fundament + 1.2.0-tur-retur, CI/T2, flag/kill-switch, privatliv, **én klubkalender og rettede sæson-/kamptællere (B1/B1b)**, sikkerhedsrettelsen | 02, 03, 04, 05 | Master-spec (WP00) | Spillet opfører sig som 1.2.0, med rettede tællere. 1.2.0-saves loader og kan gemmes tilbage |
| **TF2** Design og brugeroplevelse | HUD, faner (History erstatter More), Shop fra saldo, "FC Inc.", Big Shoulders/Inter, Club/stadion med 6 trin, kampbanner, direkte handlinger på **eksisterende** mekanik, Reduce Motion/Dynamic Type | 06, 15, 18, 16 (del) | TF1. App-ikon og Talent-farve (BP3) | Ny skal på uændret spilmotor. Ingen økonomiændring |
| **TF3** Generationer | Alder, fødselsdage, F1, 25-loft, positioner, F3a, værdikurve, overgangsgruppe/overløb, økonomi (E1, blødt loft, F5, F2), **samlet migration**, sæsonafslutning, F2-UI | 07, 09, 10, 11, 12, 16 (rest), 17 | TF1-save; kalibrerede parametre (plan/13) | Fuld generationscyklus i flere klubår. Gamle saves migreres idempotent |
| **TF4** Dynasti og klubliv | Stjernekraft og gyldne årgange, Div 1 V2, pokal, historikdata og History-hub, stadionringe (kan skæres) | 08, 13, 14, 19 | TF3 (alder/værdi); 05 (kalender) | Hele 2.0.0-omfanget er til stede (= funktionelt færdig) |
| **TF5** RC 2.0.0 | Samlet kalibrering, exploit, perf, golden re-baseline, release-forberedelse | 20, 21 | Alt | Frosset kandidat. T3 grøn + iPhone-P0 + staging-soak |

**Justeringer på grund af afhængigheder:**
- WP08 (stjernekraft) er kodemæssigt tæt knyttet til alder (WP07). Den udvikles derfor sammen med TF3, men flaget slås først til i TF4.
- WP13 (Div 1/pokal) kan udvikles fra uge 1 efter L0, men vises først i TF4.
- Migrationen (WP12) skal håndtere kæden **1.2.0 → TF1 → TF2 → TF3 → TF4**. Hver mellemversion får sit eget save-skema med test.

**Risiko ved iPhone-test** [S]: en TestFlight-build erstatter den installerede App Store-version på telefonen, og ejerens rigtige save migreres.
- Derfor kræves 1.2.0-tur-retur i T1 allerede fra TF1.
- Anbefaling: eksportér et save, eller brug en sekundær enhed, før den første TestFlight installeres.

**Ekstra tid ved 5 builds frem for 3** [S]: ≈ 0,5–1 uge samlet (1–2 timers iPhone-test pr. build plus Apples behandling). Det opvejes af tidligere fejlfund.

## 4. Kalender

Start mandag 7. dec. 2026. Uge 1 = 7. dec. **Ejerens tilgængelighed i jul og nytår (uge 3–4) er ikke forudsat.** Alle tal er [S].

| Milepæl | Bedst | Forventet | Værst | Forudsætning |
|---|---|---|---|---|
| Idéstop + Master-spec | uge 2 | uge 2–3 (før jul) | uge 5 | plan/13 færdig, ikon og Talent-farve besluttet |
| **Første mærkbare forbedring** (skærmbilleder fra rigtig kode på branch, syntetiske data) | uge 3 | uge 4–5 | uge 7 | Implementeringsstart godkendt |
| **Første nye TestFlight-build** (TF1) | uge 5 | uge 6 (≈ 11.–15. jan.) | uge 8 | BP4 + build-godkendelse |
| TF2 design | uge 6 | uge 8 | uge 11 | Visuelle beslutninger |
| TF3 generationer | uge 9 | uge 11–12 | uge 15 | Ingen nye mekanikændringer |
| **Funktionelt færdig 2.0.0** (TF4) | uge 10 | uge 13 (≈ primo marts) | uge 18 | |
| **Afsluttende kvalitetssikring** (TF5 RC + soak) | uge 12 | uge 15–16 (ultimo marts) | uge 22 | Kalibrering i 2–3 iterationer |
| **Offentlig udgivelse** (100 % phased) | uge 14 | uge 18–19 (medio april 2027) | uge 26+ (juni) | App Review, særskilt godkendelse |

### Muligheder for at forkorte tiden til første spilbare version med nye funktioner

1. **Godkend Master-spec i to dele** (BP1a: fundament + design; BP1b: resten). L0 og WP06 kan så starte, mens resten af specifikationen færdiggøres. Gevinst ≈ 1 uge. Risiko: lav, fordi fundament og design ikke afhænger af de sidste parametre.
2. **Godkend implementeringsstart før jul**, så agenterne kan arbejde på L0-branches i uge 3–4 uden ejeren. Der merges ikke; batches venter. Gevinst ≈ 1–2 uger.
3. **Del-funktioner i TF1** (kun lavrisiko UI): rettede tællere, "FC Inc.", Shop fra saldo. Ejeren mærker en forbedring allerede i første build. Gevinst: den første mærkbare forbedring kommer ≈ 2 uger tidligere på telefonen.
4. **Tidlig generationsprototype bag flag** i TF2 (alder og fødselsdage uden økonomi), kun til test. Gevinst: tidlig feedback på kernemekanikken. Risiko: ekstra migrationstrin; anbefales kun, hvis ejeren ønsker det.

Det, der **ikke** kan komprimeres: kalibrering, ejerens beslutninger, iPhone-test, soak og Apples behandling.

## 5. Godkendelsespakke (skabelon, maks. én side)

```
GODKENDELSESPAKKE <nr> – <dato> – batch/build <navn>

1. Hvad er ændret
   - <PR/WP>: <én linje pr. ændring, synlig for spilleren? ja/nej>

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

Ingen merge, build, deploy eller publicering uden ejerens udtrykkelige svar på punkt 5.

## 6. Næste skridt (rækkefølge godkendt af ejeren)

1. Afslut den samlede økonomiske kalibrering (plan/13, kører).
2. Afslut de sidste visuelle beslutninger: app-ikon og Talent-farve.
3. Saml alle godkendte beslutninger i **"Football Club Inc. – Master Game Design & Development Specification"**.
4. Afslut idéfasen. Implementeringsstart godkendes særskilt.
