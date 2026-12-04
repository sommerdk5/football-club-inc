# 00 – Udviklingsplan V2: Football Club Inc. efter RC 1.2.0

> **Opdatering 2026-12-04:** Efter ejerens nye lanceringsstrategi (`BESLUTNINGSLOG.md`) er pakning og rækkefølge erstattet af [`plan/04-lanceringsplan.md`](plan/04-lanceringsplan.md). Der er ingen offentlig 1.3 og 1.4. I stedet kommer interne TestFlight-etaper L0–L4 og én offentlig lancering med alder, positioner, center, generationsskifte og salg. Indhold, tal og beslutning 1–50 nedenfor gælder fortsat. Versionskolonnen i §8 suppleres af kolonnen "Lanceringsfase" i 04 §7.

**Rolle:** Synteseansvarlig · **Gren:** `claude/next-gen-design` · **Dato:** 2026-12-04
**Erstatter:** planlægningsdelen af `00-SAMLET-RAPPORT.md` (v1). v1 står uændret som grundlag (svagheder, top 20, konflikter K1–K11). Hvor V2 og v1 er uenige, gælder V2.
**Grundlag:** `00-SAMLET-RAPPORT.md`, `plan/01-historie-funktioner.md`, `plan/02-klubrejse-og-division-1.md`, `plan/03-mekanik-dossierer.md`, `plan/alder/00-EJER-BRIEF.md` (inkl. tillæg om positioner og rekrutteringscenter), `plan/alder/01-aldersmodel-og-oekonomi.md`, `plan/alder/02-holdoversigt-og-saesonafslutning.md` og simuleringsoutputs i `simulations/out/` (`plan-div1-*`, `plan-mech-*`, `plan-age-*` samt v1's `summary.md` og `monetization-paygap.txt`).
**Status:** Kun plan. Ingen spilkode, økonomi, køb, reklamer eller saves er ændret. RC 1.2.0 er urørt. Ingen builds, ingen merge.

**Mærkning:** **[G]** = Gennemført (simulering eller kodelæsning, med kilde) · **[A]** = Antagelse · **[R]** = Anbefaling · ⚠S = save-ændring, kræver ejergodkendelse · ⚠Ø = økonomiændring, kræver ejergodkendelse.

> **Ledetråd (ejer):** *"Spilleren skal ikke bare opbygge en fodboldklub. Spilleren skal skabe sin egen fodboldhistorie."*
> **Principper:** Nemt at spille. Svært at optimere. Kompleksitet bagved, simplicitet foran. Byg en klub, der har råd til at vinde. Betaling giver et forspring, ikke en garanti.

---

## 1. Ledelsesresumé

**Kort sagt:** 1.3 bliver historien om din klub, og 1.4 bliver livscyklussen i din klub.

1. **1.3 "Klubbens hukommelse og et Division 1, der kan vindes".**
   - Først kommer historiefunktionerne (Siden sidst, Klubbog, Legendernes mur, sæsonmål, rekorder). De ændrer hverken save eller økonomi (M1). Samtidig kommer UX-oprydning, herunder tre fejl i holdoversigten (M2), og det tekniske fundament (M3).
   - Bagefter kommer delekort og rating (M4) og **Division 1-pakken** (M5a): navngivne rivaler, titelvinduer, derby og oprykningsplayoff. Den løfter titelchancen fra 2,4 % til 11,1 % pr. Div 1-sæson og første titel fra 40 til 6,5 Div 1-sæsoner [G, plan 02].
   - **Seniorpokalen** følger i 1.3.x. Den er den eneste nye mekanik, der er neutral uden lønbudget [G, plan 03].
2. **1.4 "Generationer": én samlet økonomirevision.** Den består af alderssystem, positioner, rekrutteringscenter med kvalitet, ny holdoversigt og sæsonafslutning, salg efter en fælles værdikurve, E1-lønbudget og stadionringe. Simuleringerne viser, at delene kun er sikre sammen:
   - alder uden E1 giver styrkeinflation (titler 19,5 % mod 12,1 %);
   - E1 uden noget at bygge er en ren bremse (Div 1 efter 58,5 t mod 42,1 t);
   - ringe uden E1 giver Div 1-dominans (én seed 81 %);
   - ringe med E1 kræver R7 (ringe kun af optjent indtægt) [G].
3. **1.5 "Klubben i verden"**: kontinentalcup og et fuldt transfervindue (⭐-omdømme, bud fra AI-klubber). Transfervinduet trækkes frem fra 2.0, fordi alderssystemet giver det en naturlig værdikurve, og fordi E1 så allerede er i drift. **2.0** indeholder udfordringskort, sæsonkort uden FOMO, widget og dansk UI.
4. **Ejerens spørgsmål om at fremrykke alder og transfer samlet.** Anbefalingen er: **salgssiden** kommer i 1.4 sammen med alderen, fordi den *er* generationsskiftet. Et **begrænset køb** (1 pr. klubår under FFP og lønbudget) kommer i 1.4, hvis en genkørsel med lønbudget-tjek er grøn. Det **fulde vindue** kommer i 1.5. Begrundelsen er, at transfer uden E1 bryder G2 (én pakke à 179 kr. giver Div 1 21 % hurtigere), og at et åbent marked giver 80–99 % Div 1-andel [G, plan 03 §4.6].
5. **Seks konflikter mellem dokumenterne er afgjort** (§4.5). Den vigtigste: plan 03's salgsfaktor 0,8 erstattes af aldersmodellens kurve (k = 0,45, loft 0,6 · R), fordi 0,8 under alder gør "sælg ved toppen" dominerende.
6. **De største åbne risici:**
   - *Styrkeinflation:* alderspakken løfter titelraten over D1-gaten, og E1 trækker den under.
   - *Få seeds:* 3 i alders- og mekaniksimuleringerne. G2 og G6 er formelt røde i flere 3-seed-rækker, også i baseline, og det tyder på støj.
   - *Uprøvede regler:* R7 og rekrutteringscentrets ME-pris med divisionslås er **ikke** simuleret.
   1.4 kræver derfor en samlet kalibrering med 20 seeds og en bedre spiller-bot før release.
7. **Ejerbeslutningerne er samlet i én liste** med 50 numre i 10 grupper à 5 (§8). Gruppe 1 er uændret i substans i forhold til det, der allerede er forelagt. De bekræftede fravalg står som "allerede besluttet".

---

## 2. Hvad er ændret siden v1

### 2.1 Ny ledetråd: fra klubbygning til klubhistorie

v1 målte alt mod "nemt at spille, svært at optimere, har råd til at vinde". Ejerens nye ledetråd flytter tyngden fra *systemer* til *fortælling*. Det får tre konsekvenser for planen:

| v1 | V2 | Hvorfor |
|---|---|---|
| Krønike og Legendernes mur var top 2 i scoren, men konkurrerede med UX og pokal om M1 | **Historie er M1 og går forrest.** Siden sidst, Klubbog, Legendernes mur, sæsonmål, rekorder og delbare sæsonkort er ejerens prioriterede liste | Ledetråd + ejerens prioritering. Dataene findes allerede (`ls.alu`, `ls.car`, `ls.arc`, `ls.rec`, `ls.tsc`, `ls.ms`), og ingen skærm læser `ls.alu` i dag [G, plan 01 §1.2] |
| "Vindbart Div 1" var M5, betinget af et sweep | **M5a i 1.3, før pokalen.** V2-rivaler er simuleret og grønne på G6/G7 | Ejeren har trukket Div 1 og mål efter Div 1 frem [G, plan 02 §2.4–2.5] |
| Æraer og legacy var 1.4 | **Æratitler 1–4 vises afledt i M1. Æra 5 og dynasti kommer i M5a** | Kriterierne kan afledes af nuværende tilstand [G, plan 02 §4.1] |
| Rekorder siden stiftelsen kom med en `rec`-sektion i M5 | Uændret, men `rec` bygges **én gang** i M5a og deles af Klubbog, Div 1-rekorder og æra-rekorder | Seniorrekorder slås 0,000 gange pr. time efter Div 1, så nye kategorier (pr. division, æra og rival) er nødvendige [G, plan 02 §3.2] |

### 2.2 Alderssystem, positioner og rekrutteringscenter (nyt)

Ejerens brief (`plan/alder/00-EJER-BRIEF.md`) tilføjer en naturlig livscyklus: aldersbånd 5–8 / 9–12 / 13–15 / 16–18 / 19–40, et 25-mands seniorloft som bevidst flaskehals, salg som indtægt, fire faste positioner og et rekrutteringscenter, der giver kvalitet. Hovedfundene [G, `plan/alder/01`]:

- **Ét klubår** løser to kalendere. Alle ældes ved seniorsæsonens slutning. Før seniorligaen er aktiv, tæller klubåret 12 fælles kampdage. Ingen ældes offline.
- **Aldersfordelt rekruttering er nødvendig.** Rekrutteres alle i Children, kommer den første senior tidligst efter 14 klubår. Med fordelingen 45/25/17/13 % over åbne afdelinger nås Div 1 efter 38 t mod 42 t i dag.
- **Flaskehalsen opstår næsten hvert år:** 96–99 % af klubårene med 8–12 spillere for mange. Uden værn mister en klub 3.132 spillere uden værdi på 250 t. Med værn (behovsstyret auto-rekruttering, overgangsgruppe og afgangsgebyr) er tallet 92.
- **Der opstår ingen kaskade.** 0 klubår med to blokerede afdelinger, fordi juniorafdelinger har ubegrænset antal hold.
- **Værdikurven giver ingen uendelige penge.** Højeste salg i forhold til billigste produktion er 0,654, og køb-billigt-sælg-dyrt giver højst 0,647.
- **Positioner betyder noget uden at dominere.** Mangler der en målmand, koster det 2,7 pp i sejrsprocent, og titelchancen falder fra 15,6 % til 12,0 %. Et helt skævt hold koster 8 pp. Ingen permanent blokering.
- **Rekrutteringscentret skal give stjerner, ikke niveau.** Juniorvejen fra niveau 1 til 15 koster kun $114. Med dagens $-pris er centret et "gratis" køb, og en ren ME-pris er heller ikke nok.
- **Ny holdoversigt og én sæsonafslutningsskærm** (UX, `plan/alder/02`): salg på 2 tryk, massesalg, oprykning direkte i rækken, positions-strip og en sæsonafslutning, der fejrer før den administrerer.

### 2.3 Mekaniksimuleringer (nyt)

| Simulering | Hvad den afgjorde |
|---|---|
| **Plan 02 Div 1** (112 kørsler, 8 seeds, 250 t + kurve med 4.000 sæsoner/punkt) | V2 (rivaler, titelvindue, playoff) er den mest p2w-robuste vindbare variant. V1 (global `opponentGrowthCap`) fravælges, fordi den skaber 0,41 historiebegivenheder/t mod 2,19 og fremskynder plateauet |
| **Plan 03 mekanik** (203 + 9 kørsler, 3–6 seeds, 200–500 t) | Pokalen er neutral uden E1. International, ringe og transfer skubber mod Div 1-dominans uden E1. Ringe + E1 bryder E6 uden R7. Transfer uden E1 bryder G2 |
| **Plan alder** (72 + 56 + 18 + 36 kørsler, 3–4 seeds, 250–1000 t + gitre, replays og migration) | Fire strategier uden dominans efter kalibrering. Styrkeinflation fra stjernerabat. Migration kræver udfasning og en egen `age`-sektion, fordi RC 1.2.0 afviser saves med ændret `config`-array |

---

## 3. Samlet spildesign i én figur

```
                  "Skab din egen fodboldhistorie"
                                 │
 ┌─────────────── PRODUKTIONSAPPARATET (1.4) ──────────────────────────┐
 │ Rekrutteringscenter 1–10: flere 4–5★, moderat startniveau            │
 │   (pris i ME, niveau låses op af bedste division)                    │
 │ Rekrut: alder efter afdeling (45/25/17/13 %), position GK/DEF/MID/FWD│
 │   (tilfældig · auto-balance · målrettet)                             │
 │ Children 5–8 → Youth 9–12 → Talent 13–15 → Academy 16–18             │
 │   ubegrænsede hold · auto-oprykning · position: etiket → halv → fuld │
 │ KLUBÅR = seniorsæson ≈ 1 aktiv time: alle +1 år, ét overblik         │
 └──────────────────────────────┬──────────────────────────────────────┘
                                │ klar-til-senior > ledige pladser (96–99 %)
                                ▼
        FLASKEHALS (25-loft) → ÉN SKÆRM I SÆSONAFSLUTNINGEN
        ├─ ryk op (bedste først, aldrig id-orden)
        ├─ sælg senior (værdikurve, 2 tryk, Undo 5 s)
        ├─ overgangsgruppe (5 pladser × 6 kampdage, ingen kampe)
        └─ udløb → automatisk salg til fair værdi (gebyr), aldrig stille tab
                                │
 ┌─────────────────────── FLAGSKIBET ──────────────────────────────────┐
 │ Senior 19–40: tilbagegang fra 31 år, karrierestop 33–40              │
 │ Kampmotor: auto-XI 1-4-4-2, positionsvægt (0,85 / 0,55 / GK 1,5)     │
 └───────┬──────────────────────────────────────────┬───────────────────┘
         │ styrke                                   │ karrierer, afsked
         ▼                                          ▼
 KONKURRENCE                                FORTÆLLING (1.3 M1 →)
 Div 20 → 1 (æra 1–4, kun optjent)          Siden sidst · Klubbog (kapitler)
 Div 1 (M5a): 6 rivaler + ærkerival,        Legendernes mur · Sæsonmål
   titelvindue, derby, playoff (æra 5)      Rekorder (rec) · Delbart sæsonkort
 Seniorpokal (1.3.x), alle divisioner       Legendetrænere, tribunenavne (1.4)
 Kontinentalcup + koefficient (1.5)         Spillerhistorik 5 → legende (1.4)
   ← Div 1 top 3 eller pokalvinder i Div 1
         │ kampdagsnetto
         ▼
 ØKONOMI (1.4, én BALANCE_REVISION)
 ME = gns. netto af 12 ligakampdage (kun liga; pokal/intl/transfer tæller aldrig)
 E1 lønbudget = 40 % af ME ──► loft for seniortræning og køb
 Stadionringe 1–12 (kun optjent indtægt, R7) ──► flere fans ──► ME ↑ ──► lønbudget ↑
 Salg (værdikurve) ──► kasse + frigjort lønbudget · Køb (FFP 30 %, lønbudget)
 Club Cash = forspring: kan aldrig købe spillere, ringe, ⭐ eller lønbudget
```

**Sådan griber delene ind i hinanden:**

| Del | Fodrer | Begrænses af | Version |
|---|---|---|---|
| Historiefunktioner | Spillerens tilknytning; deling (vækst) | Kun læsning, ingen penge | 1.3 M1/M4 |
| Æraer | Kapitler, mål | Kun sportsligt optjente kriterier | 1.3 M1/M5a |
| Rivaler/Div 1 V2 | Titler, derbyer, rekorder, kvalifikation | Rivalernes cyklus (titelvinduer 49 % af sæsonerne) | 1.3 M5a |
| Seniorpokal | Kasse (≈ 6 % af brutto), giant kills, pokalvinder → kontinentalcup | Ingen købsflade, afledt RNG | 1.3.x |
| Alder/generationer | Flaskehals, salg, legender, beslutninger (1,3–1,8 krævede/t) | 25-loft, overgangsgruppe, behovsstyring | 1.4 |
| Positioner | Rekrutterings-, trænings- og salgsvalg | Auto-XI, reserveløsning | 1.4 |
| Rekrutteringscenter | Stjernefordeling → potentiale | ME-pris, divisionslås, ≤ 60 % af spændet | 1.4 |
| E1 lønbudget | Gør "har råd til at vinde" bogstaveligt | 40 % af ME | 1.4 |
| Stadionringe | ME ↑ → lønbudget ↑; plateauet brydes (×1,7–1,8) | R7, pris efter bedste division | 1.4 |
| Salg (værdikurve) | Kasse, frigjort lønbudget, Handelsklub-identitet | k = 0,45, loft 0,6 · R, mætning | 1.4 |
| Kontinentalcup | Ny stige (koefficient 32 → 1), ⭐ | Kræver E1 (+11 pp Div 1-andel uden) | 1.5 |
| Transfervindue | Køb af færdige spillere, AI-bud, ⭐ | E1, FFP, ⭐ kan ikke købes, ringfence | 1.5 |

---

## 4. Revideret versionsplan

Estimater er udviklerdage/-uger for én udvikler og er **[A] antagelser**. Ingen milepæl ændrer offline-afregningen. Ingen milepæl øger reklamefrekvensen.

### 4.1 Version 1.3 – "Klubbens hukommelse og et Division 1, der kan vindes"

| Milepæl | Scope | Afhænger af | Save | Økonomi | Gates | Estimat [A] |
|---|---|---|---|---|---|---|
| **M1 Historie** | Siden sidst, Klubbog (kapitler, sæsoner), Legendernes mur (top 10 + aggregat), sæsonmål (uden belønning), rekorder (kun afledte og ærligt mærkede), æratitler 1–4 som afledt visning, Klub-DNA kun som identitet. **Alder vises kun afledt** (§4.5 K4) | Ingen | **Ingen.** Byte-identisk save. Valgfri lokal UI-nøgle `story/seen/v1` *uden for* savet | Ingen | Byte-identisk load → spil → gem; `g.rng` uændret; golden + 6-seed-tabel uændret; 43 fixtures + 1.1.0-saves uden kast; < 2 ms på en save på 1.000 t | 3–3,5 uger |
| **M2 UX** | Handlingsdok, kompakt HUD, Club-vindue, FTUE, Reduce Motion, typografi-tokens. **Rettelser i holdoversigten:** (a) `promote-all` springer stille over, når Senior er fuld, og vælger i id-rækkefølge (`engine.ts:898–911`) → vælg efter niveau og forklar "Rykket op 2 · Emil venter: ingen plads"; (b) salg tager 3 tryk + scroll (`squad.tsx:155–165`, kortet renderes over listen `:201`) → Sell i rækken + bekræftelses-sheet med pris og konsekvenser = 2 tryk, til dagens pris (niveau × 0,5); (c) ustabil sortering (`:94`) → stabil på niveau, derefter id. Undo 5 s, hvis ejeren vil (B3) | Ingen | **Ingen** (undo-snapshot kun i hukommelsen) | Ingen. Salgsprisen er uændret | Ingen save-ændring. **Rettelse (a) ændrer oprykningsrækkefølgen.** Bruger autopilot eller fixtures `promote-all`, flytter golden-tallene sig, og en re-baseline skal godkendes særskilt | 2–3 uger (+3–5 dage for trup-rettelser) |
| **M3 Teknik** | Frossent 1.2.0-save-korpus (frisk, 10, 100 og 1.000 t, 60 hold) + 1.1.0-saves; compat-matrix i CI uden absolutte stier; `--with-bundle-export`; generisk `loadSection(key, REV)`; afledt RNG `hash(ls.seed, konkurrence, sæson, runde)`; kill-switch; størrelsesbudget; skærm til "save fra nyere version"; G1–G7 + E6 som natlig CI | Ingen | Infrastruktur, ingen nye data | Ingen | Matrix 1.1.0/1.2.0 ↔ HEAD grøn; korruptions- og fremtidsfuzz pr. sektion: 0 kast | 1,5–2 uger |
| **M4 Deling og rating** | Delbart sæsonkort (9:16) og kapitelkort; rating-prompt efter positive øjeblikke. Ingen belønning for deling | M1-data | Ingen. Nye native afhængigheder (`react-native-view-shot`, `expo-sharing`, `expo-store-review`), muligvis `NSPhotoLibraryAddUsageDescription` | Ingen | Ingen nye tilladelser ud over formålstekst; kortet < 1 s på iPhone (skal måles) | 1–1,5 uger |
| **M5a Division 1-pakken** | V2: 6 navngivne rivaler + ærkerival, titelvindue foran, derby, oprykningsplayoff (Div 2 nr. 2 mod Div 1 nr. 6, uden ekstra interstitial), titelforsvar, dynasti, badge for kontinental kvalifikation, æra 5, Div 1-/æra-rekorder | M3 | ⚠S `league.rv` rev 1 (≈ 0,3 KB), `history[].po?`, `rec` rev 1 med backfill (≤ 15 KB), claim-nøgler (~20) | ⚠Ø Div 1-feltet ændres (statur, storhedstid, kølevindue); én ekstra kampdag pr. sæson for de to playoff-hold | Flag OFF = byte-identisk RC; flag ON: golden re-baselines **kun** for Div 1-sæsoner og playoff; D1-gate (gratis titel 8–15 %, Div 1-andel ≥ 55 %, nedrykning ≤ baseline + 2 pp); G6/G7 med 20 seeds; interstitials pr. aktiv time ≤ i dag | 2–3 uger inkl. sweep |
| **M5b Pokal (1.3.x)** | Seniorpokal (16 hold, runde 3/6/9/12 i samme kampdag), opvarmning før ligaen, æra-mål "vælg 1 af 3" | M3, M5a | ⚠S `cup` rev 1 (≤ 10 KB) | ⚠Ø 0,3 ME pr. runde + 0,6 ME for titlen + 0,4 ME hjemmegate (≈ 6 % af brutto); opvarmningens formbonus | E6 med pokal slået til; resultat gemt før visning; tur-retur 1.3 → 1.2 → 1.3 uden dobbelt præmie; G1–G5 grønne (plan 03 §5.3) | 2–3 uger |
| **M6 Annoncer, køb, retention** | Rewarded 10 min reference-rate; interstitial-hygiejne (antal kun ned); lås pakkepris til passiv netto (E7); evt. notifikationer (opt-in) | M3 | Ingen | ⚠Ø Rewarded-beløb, pakkeindhold | Annoncer ≤ i dag; G1–G5 med 20 seeds | 2 uger |

**Kritisk vej:** M3 → M5a → release 1.3 → M5b (1.3.x, 3–5 uger efter). M1, M2 og M4 kan starte straks og køre parallelt.

### 4.2 Version 1.4 – "Generationer" (én samlet økonomirevision)

**Scope:**
- E1 lønbudget + E4 sponsorniveauer + E8 relative belønninger;
- stadionringe med R7;
- alderssystem (klubår, bånd, spil-op 1 år, karrierekurve, 25-loft med behovsstyret rekruttering, overgangsgruppe);
- positioner (auto-XI, auto-balance, målrettet rekruttering);
- rekrutteringscenter med kvalitet;
- fælles værdikurve for alt salg samt junior- og afgangsgebyrer;
- legendetrænere (betinget, §8 nr. 39);
- ny holdoversigt, sæsonafslutningsskærm, sign-sheet og spillerhistorik;
- **begrænset køb** (1 pr. klubår, FFP 30 %, blokeres over lønbudget, ingen Club Cash), betinget af en grøn genkørsel (§4.5 K5).

**Hvorfor samlet [G]:**

| Del alene | Problem | Kilde |
|---|---|---|
| Alder uden E1 | Titler 19,5 % mod 12,1 %, S +8 | plan-age T5 |
| E1 uden noget at bygge | Div 1 efter 58,5 t, kassen hober sig op (74,6 mio) | plan 03 §0.4 |
| Ringe uden E1 | Én seed 81 % Div 1-andel | plan 03 §3.4 |
| Ringe + E1 uden R7 | Whale-styrke +7 % (bryder E6) | plan 03 §5.3 |

Alderssystemet giver E1 mening, fordi salg og karrierestop frigør lønbudget, og E1 holder alderens inflation nede.

**Afhængigheder:**
- 1.3 M3 (sektionsloader, afledt RNG, compat-matrix);
- pokalen live (dens indtægt er det, der får "alle fire + E1" ind i målbåndet: Div 1 efter 43,5 t);
- `rec` fra M5a (spillerhistorik og legender).

**Save-ændringer (alle ⚠S):**
- `age` rev 1 (alder, position, stjerner, indmeldt år, overgangsgruppe, kvoter, centerniveau, trænere, migrationsstatus; ≤ 10 KB). **Intet** i `players[i]` eller `g.config`, for RC 1.2.0's validator afviser saves med ændret `retirementRisk`-længde [G, `plan-age-migration.txt`];
- `ring` rev 1 (≤ 2 KB);
- E1 som `BALANCE_REVISION 2` med indfasning over 10 sæsoner;
- snapshot til sæsonafslutningen (< 2 KB, ring med 1 sæson);
- evt. `ls.hof` (`LS_REV` 2) til "Induct".

**Økonomiændringer (alle ⚠Ø):**
- E1, E4 og E8;
- ringpriser og vedligehold;
- værdikurve og gebyrer;
- stjernernes træningspris ±5 %;
- tilbagegang og karrierestop;
- centerpris;
- legendetrænerrabat;
- købspris.

**Test-gates:**
1. **Samlet kalibrering med 20 seeds og en bedre spiller-bot.** Bot'en skal bruge byggefonden fornuftigt og tjekke køb mod lønbudgettet.
2. **D1-gate med hele pakken slået til.** Målt i dag ligger alder alene på 18–23 % og alder + E1 på 2–8 %. Ingen af delene er inden for 8–15 %.
3. **E6:** Div 1-median 28–45 t; Div 1-andel t200–1000 ≤ 70 %; 0 trin i gæld; whale-styrke ≤ +5 %.
4. **G1–G7** med 20 seeds.
5. **Aldersgates:**
   - tabt uden værdi ≤ 0,5 pr. klubår;
   - 0 klubår med ≥ 2 blokerede afdelinger;
   - exploit-gitre X1/X3 < 1,0;
   - Pareto-tjek af fire strategier med køb mod lønbudget.
6. **Migrationskorpus** (5/40/100/400/1000 t): tabt uden værdi ≤ 15, og RC 1.2.0 `parseSave` er grøn ved nedgradering. Compat 1.4 ↔ 1.3 ↔ 1.2.
7. **Fuld golden re-baseline** under den nye revision (ejergodkendt). Den gamle revisions golden bevares til compat.
8. **R7- og center-sweep** (ikke kørt endnu).

**Estimat [A]:**

| Arbejdspakke | Uger |
|---|---|
| E1/E4/E8 | 3–4 |
| Ringe | 2–3 |
| Aldersmotor + sektion + migration | 4–5 |
| Positioner | 1,5–2 |
| Center | 1 |
| Holdoversigt, sæsonafslutning, sign-sheet, historik | 3–4 |
| Kalibrering | 2 |
| **I alt** | **≈ 17–21 udviklerugers arbejde** |

Det svarer til 10–12 kalenderuger med to parallelle spor. **v1's "1.4 højst 6–8 uger efter 1.3" er derfor ikke længere realistisk.** Anbefalingen er ca. 3 måneder, med 1.3.x-udgivelser (pokal, opvarmning, Induct) som bro.

### 4.3 Version 1.5 – "Klubben i verden"

**Scope:**
- **Kontinentalcup** + koefficientstige 32 → 1. Gruppe med 6 kampe i ligarunderne og "Europa-aftenen" ved sæsonslut. Genbruger pokalmotoren.
- **Fuldt transfervindue:**
  - 3 scouting-kort og AI-bud på egne spillere;
  - ⭐ omdømme, der kun kan optjenes sportsligt;
  - FFP 30 % af optjent indtægt;
  - Club Cash ringfenced;
  - købt spiller kan ikke trænes;
  - salg efter den fælles værdikurve fra 1.4.

**Afhængigheder:**
- E1 i drift (I6, T1);
- pokalmotoren fra 1.3.x;
- `rec` og kvalifikationshistorik;
- arbitrage-invariant (07 P8) og pay-gap med markedet slået til.

| | |
|---|---|
| **Save ⚠S** | `intl` rev 1 (≤ 20 KB), `cup` rev 2 (pokalvinder-flag), `tm` rev 1 (≤ 30 KB, "kan ikke trænes" i `tm.signed`, ikke i `players[i]`) |
| **Økonomi ⚠Ø** | Præmier i ME (0,4 gate / 0,2 sejr / 0,5 videre / 0,5–0,75–1,0 KO + engangsmilepæle 1/2/3/5 ME); købspris; ⭐-satser |
| **Gates** | G1–G7 + E6 med 20 seeds og markedet slået til; "åbent marked"-varianten må aldrig kunne aktiveres; intl-sværhed (I3) genkalibreret under E1 (i dag rang 22–23 med E1 mod 10–16 uden) |
| **Estimat [A]** | Kontinentalcup 2–3 uger; transfervindue 4–6 uger |

### 4.4 Version 2.0

Udfordringskort P2P (kræver UGC-vurdering), sæsonkort uden FOMO (non-consumable pr. kapitel, kun kosmetik), widget "Klubtavlen" (App Group), dansk UI og eventuelt Game Center-venner på metrikker, der ikke kan købes. Uændret fra v1 bortset fra, at transfer er flyttet til 1.5.

### 4.5 Konflikter mellem dokumenterne – afgørelser

**K1 – Salgsfaktor: plan 03 (0,8 × træningsværdi × aldersfaktor) mod alder 01 (k = 0,45, loft 0,6 · R).**
- **Afgørelse:** Én fælles kurve for alt salg:
  `V = max(⌊L × 0,5⌋; min(0,6 · R; 0,45 · R · A(alder) · T(stjerner) · M))`.
  Plan 03's salgsformel udgår. Plan 03's ⭐, FFP og "købt spiller kan ikke trænes" bevares som ekstra lag.
- **Købspris:** I 1.4 gælder aldersmodellens gulv: `≥ 1,15 · R · max(A; 0,45) · T + 0,05 ME`, 2 års karantæne. Bliver Storklubben dominerende (> 3 pp) i genkørslen med lønbudget-tjek, bruges 03's strengere `3 · R + 1 ME`. I 1.5 kalibreres vinduets pris mellem de to.
- **Begrundelse [G]:**
  - Med stjernerabat koster billigste produktion 0,86–0,90 · R, så 0,8 efterlader kun 6–10 % margin.
  - k = 0,6 gav allerede Handelsklub-dominans (S 140 mod 130).
  - Med k = 0,45 er højeste salg/produktion 0,654 og køb-billigt-sælg-dyrt højst 0,647.

**K2 – Rekrutteringscentrets pris: $ (simuleret), ME (simuleret) eller ME + divisionslås (ikke simuleret).**
- **Afgørelse:** Niveau k låses op ved bedste division ≤ 21 − 2k (niveau 10 først i Division 1) og koster 0,5 ME × 1,6^(k−1), målt i ME *på oplåsningstidspunktet*. Låsen følger bedste nåede division, ligesom R4 for ringe, så en nedrykning ikke gør centret billigere.
- **Målrettet rekruttering:** manuel rekrut med valgt position til +50 % af rekrutprisen. Målrettet akademi-scouting koster 0,05 ME, højst 2 pr. klubår.
- **Begrundelse [G]:** Med $-pris koster niveau 10 i alt $5,2 mio ≈ under en halv times Div 1-indtægt. Med ren ME-pris købte simuleringen stadig niveau 6–10 i de første timer for under $1k, fordi ME er lille, når klubben er lille. Effekten er loftet (titler +2–6 pp), så risikoen er lav.
- **Gate:** Den kombinerede regel er **ikke simuleret**. Den skal køres før 1.4 (§9).

**K3 – Stjernernes træningsrabat.**
- **Afgørelse:** Træningspris pr. stjerne 1,04 / 1,02 / 1,00 / 0,98 / 0,95, altså højst 5 % rabat. Legendetrænerrabatten (≤ 4,5 %) aktiveres kun, hvis D1-gaten er grøn med *begge* slået til. Ellers er trænerne kun historie (0 %).
- **Forhold til v1 K2** ("ingen træningscenter eller styrkerabatter"): K2 gælder rabatter, der kan **købes**. Stjerner er et symmetrisk potentiale-træk (dyrere og billigere), og trænere optjenes gennem klubbens egen historie. Begge er alligevel loftet, fordi de er den målte inflationskilde.
- **Begrundelse [G]:** Uden stjernerabat (A_nostars) er titlerne 12,1 % som i dag. Med fuld pakke (±10 %) er de 19,5 %. Uden tilbagegang er de 26,1 %.

**K4 – Hvor vises alder i 1.3?**
- **Afgørelse:** Kun afledt af data, der findes:
  - seniorers gemte `age`;
  - "alder ved afsked" på Legendernes mur, når den findes;
  - VETERAN/LAST SEASON som chips (afledt af `retirementFromAge` og `retiring`);
  - karriereforløb fra `ls.car` som ungdomssæsoner ("Kom til klubben i Y12"), aldrig som opfundet junioralder.
- **Begrundelse:** Juniorer har ingen alder i RC 1.2.0. En opfundet alder i 1.3 ville blive modsagt af 1.4-migrationens deterministiske tildeling. Plan alder 01 §14 og plan 01 §1.3 pkt. 6 (ærlighed over drama) peger samme vej. Prototypen `10-spillerhistorik.png` (5 → 27 år) er 1.4-indhold.

**K5 – Transfermarked: samlet med alder i 1.4, eller 2.0?** (ejerens spørgsmål)
- **Afgørelse:**

  | Del | Version | Betingelse |
  |---|---|---|
  | Salgssiden (2-tryks salg, massesalg, værdikurve, gebyrer) | **1.4** sammen med alderen | – |
  | Begrænset køb (1 pr. klubår, FFP 30 %, blokeret over lønbudget, ingen Club Cash) | **1.4** | Kun hvis Pareto-genkørslen med lønbudget-tjek er grøn. Ellers 1.4.x |
  | Fuldt vindue (⭐, AI-bud, 3 kort, "kan ikke trænes") | **1.5** sammen med kontinentalcuppen | – |

  Transfer flyttes dermed **frem fra 2.0**, men **ikke før E1**.
- **Begrundelse fra simuleringerne [G]:**
  1. **Salg *er* generationsskiftet.** Med flaskehals i 96–99 % af klubårene er salg den primære udvej. Uden fair salg mister klubben 3.132 spillere uden værdi (A_min).
  2. **Transfer uden E1 er p2w.** Én Empire-pakke giver Div 1 21 % hurtigere (G2 ❌). Div 1-andelen stiger til 63 % (én seed 69 %), og lønsum/ME når 1,3–3,8.
  3. **Med E1 er markedet neutralt:** Div 1-andel 24 % (= E1 alene), whale-styrke 105 mod 106 gratis, G1–G5 grønne.
  4. **Alder uden E1 giver inflation** (19,5 % mod 12,1 %). Med E1 og uden lønbudget-tjek på køb er Storklubben og Handelsklubben favoriseret (8,2 % mod 2–4 %). Købssiden har altså et kendt modelhul.
  5. **⭐ optjenes bedst fra pokal og international** (+3 pokaltitel, +2 videre, +3 kontinental titel). Vinduet giver mest mening, når de kilder findes, altså i 1.5.

**K6 – Overgangsgruppen: UX-pladsholder (3 pladser, 1 sæson, fuld løn, uden for de 25, auto-salg 75 %) mod model (5 pladser × 6 kampdage, ingen kampe, afgangsgebyr).**
- **Afgørelse:** Modellens tal, fordi de er simuleret:

  | Regel | Værdi |
  |---|---|
  | Pladser og varighed | 5 pladser, 6 kampdage, én gang pr. spiller |
  | Hvem | Kun spillere, der netop er blevet for gamle og ikke kan rykke op |
  | Kampe og træning | Ingen kampe. Træning er irrelevant, fordi spilleren står på Academy-loftet |
  | Økonomi | Intet kontingent, men vedligehold |
  | Kapacitet | Tæller i fælleskapaciteten, ikke i Senior-25 |
  | Udløb | Automatisk salg til **den fair værdi, der vises fra start** (potentialegebyr, hvis kvoten tillader det, ellers afgangsgebyr) |

  Der er **ingen ekstra 75 %-rabat**, fordi juniorværdien allerede er lille, og fordi tidsloftet uden kampe fjerner gevinsten ved at vente.
- **Ret i prototypen:** `07-overgangsgruppe` skal rettes (1/5, "6 KAMPDAGE TILBAGE", udløbstekst med beløb). UX B6 (overgangsgruppen som standard, hvis spilleren ikke vælger) bevares.
- **Begrundelse [G]:** Maks. misbrug er 30 spiller-kampdage pr. klubår uden kampe eller aldersnulstilling. Uden gruppen frigives 112 spillere uden værdi mod 92.

**K7 – Hvad betyder "kontinental kvalifikation"? Plan 02: top 2 (badge og æra 5). Plan 03: top 3 + pokalvinder i Div 1.**
- **Afgørelse:** Badget "Kvalificeret til Kontinentalcuppen" bruger 03's regel, så 1.3's badge og 1.5's turnering er det samme. I M5a, før pokalen findes, betyder det top 3. Æra 5's kriterium beholder plan 02's simulerede "≥ 3 top-2-placeringer" (median 60,5 t), men omtales som "tre sølv- eller guldsæsoner", ikke som "kvalifikationer".

**K8 – Positioner i de yngste afdelinger: model (tildelt ved rekruttering, kun etiket i Children/Youth, halv effekt i Talent, én gratis omskoling) mod UX (skjult i Children, "leaning" i Youth/Talent).**
- **Afgørelse:** Positionen tildeles ved rekruttering (ejerkrav) og gemmes altid.

  | Afdeling | Visning og effekt |
  |---|---|
  | Children/Youth | Stiplet chip `~GK` uden effekt. Målrettet rekrutterede viser fast `GK` |
  | Talent | Fast chip, halv effekt. Ved indgangen tilbydes én gratis omskoling, foreslået af auto-balance |
  | Academy/Senior | Fuld effekt |

  Holdoversigtens strip viser antal og styrke pr. position i alle afdelinger fra Youth (ejerkrav).

**K9 – Synlighed af stjerner: UX "ingen odds, ingen chance for en stjerne" mod model "centret flytter stjernefordelingen".**
- **Afgørelse:** Centrets kort viser intervaller uden procenter: "typisk ★2–★4 → ★3–★5". Stjerner kan aldrig købes for Club Cash, og der er ingen genrul. Fordi intet betales for udfaldet, er det ikke en lootbox.

**K10 – Baseline i titeltal.** Plan 02's baseline giver 2,4 % titler pr. Div 1-sæson. Alder 01's "Baseline RC" giver 12,1 %. Det er **ikke** en modstrid: alderskørslerne har V2-rivaler og playoff slået til i alle modeller, også baseline (`plan-age-report.txt` linje 2). Alle aldersresultater skal læses relativt til "RC + V2".

---

## 5. Brugerrejser i det nye design

Tiderne er gratis managerPlus-autopilot (nedre grænse for tid). "Casual" = 4 × 15 min/dag ≈ 1 aktiv time/dag. "Engageret" ≈ 1,5 t/dag [A]. Kampe spilles kun, mens appen er åben.

### 5.1 De første 10 minutter (1.3 M2 + 1.4)

- **0–2 min:** Klubnavn og farver. Dokken viser én handling ad gangen ("Sign a player"). Sign-sheetet (1.4) siger "Joins Children · age 5–6 · Lv 1–2". Position: tilfældig eller auto-balance. Der er ingen odds og ingen interstitials i FTUE.
- **2–5 min:** De første træningstryk, de første 5–8 spillere og den første ungdomskamp. Sæsonmålet øverst på Club siger "Få 11 spillere". Efter 5 minutter låses crest-editoren op.
- **5–10 min:** Youth åbner. Rekrutter fordeles nu på alder (1.4: 45/25/17/13 % over åbne afdelinger), så de første spillere med navn og alder står allerede i flere afdelinger. Ingen beslutninger om flaskehals endnu. Første ungdomssejr bliver første side i Klubbogen ("Club founded").

### 5.2 Dag 1, 7, 30 og 90 (casual, med engageret i parentes)

| Dag | Hvor er klubben [G-tider] | Hvad oplever spilleren | Ny mekanik, der bærer det |
|---|---|---|---|
| **1** | Æra 1, ligastart efter ca. 2,2 aktive timer (casual dag 2–3) | Træning, rekruttering, ungdomstrofæer. Siden sidst ved næste åbning: "Vi slap ved: første sejr i U9. I dag: åbn Talent" | Siden sidst, sæsonmål, FTUE |
| **7** | Æra 2 (efter 4 t), Div ~15–17 | Første seniorsæsoner. 1.4: første klubår-afslutning med "Class of Season 3". Første kapitel i Klubbogen | Klubbog, sæsonafslutning (1 krævet beslutning pr. klubår ≈ 1,3–1,8 pr. aktiv time) |
| **30** | Æra 3 (efter 15,5 t), Div 2–5 (engageret: Div 1 nået ≈ dag 25) | **Den første rekrut på 5 år bliver senior** (14 klubår ≈ 14 t; med spil-op 13). Første flaskehals med reelt valg: "3 klar · 2 pladser". De første legender på muren (≈ 1,4 karrierestop pr. time sent i spillet) | Alder, overgangsgruppe, 2-tryks salg, Legendernes mur |
| **90** | Div 1 nået ≈ dag 34–42; æra 4 ≈ dag 43; første titel ≈ 14,5 t efter ankomst; æra 5 median dag 90 (40–98) | Rivaler med navne, derbyer mod ærkerivalen, titelvinduer, playoff-drama. 1.4: lønbudget-bjælken og den første ring ("≈ 3 kampdage"). 1.5: første europæiske aften | V2, ringe + E1, kontinentalcup |

### 5.3 Efter den første Division 1-titel

- **Udfordreren rejser sig** (50 % chance i V2). Sæsonmålet bliver "Forsvar titlen mod Kingsbridge Albion". Titelforsvaret er sværere end første titel, og dynastier er sjældne (max 3 i træk) [G].
- **Mål efter toppen:** dynasti-milepæle, æra-mål "vælg 1 af 3", Div 1-rekorder, derbyregnskab og kvalifikations-badge (top 3).
- **1.4:** Titelholdet ældes. Sæsonafslutningen viser "3 seniorer 33+, afløser til MID klar om 1 sæson". Lønbudgettet er fuldt, så salg af en 29-årig ved toppen frigør plads til akademiets næste årgang. Det er Handelsklubbens fristelse og Storklubbens dilemma.
- **1.4:** Ring 1 bygges af optjent indtægt (R7). ME stiger, og lønbudgettet følger med.
- **1.5:** Kvalifikation fører til Kontinentalcuppen og koefficientstigen 32 → 1. ⭐ fra titlen kan bruges på én færdig spiller i vinduet.

### 5.4 Legendehistorie: fra 5-årig til international trofævinder (eksempel)

> Navne er syntetiske. Tider er aktive timer (1 klubår ≈ 1 aktiv time) og bygger på de simulerede regler. Kontinentaltitlen er sjælden i den nuværende kalibrering (0–1 titel pr. 500 sæsoner [G, plan 03 §2.4]), så eksemplet forudsætter, at sværhedsgraden (I3) indstilles, så en topklub realistisk kan vinde den inden for én spillerkarriere [A].

- **Time 40 · alder 5.** Skovby FC er netop rykket op i Division 1 og har centerniveau 6. Auto-balance ser, at der ikke er en eneste målmand i Talent og Academy, og rekrutterer *Jonas Brink*, 5 år, ★4, `~GK`. Han starter på niveau 2, under Children-loftet (niveau 3), så han skal stadig trænes. Klubbogen noterer "Joined at 5".
- **Time 44–48 · alder 9–12.** Youth. Holdoversigten viser "GK 1 · 38 ▼" i Senior, og den ene anbefaling er "Train GKs first". Ét tryk sætter træningsprioriteten. Jonas er topscorer-målmand i U12-ligaen (ungdomsrekord i `ls.rec`).
- **Time 48 · alder 13.** Talent: positionen tæller halvt. Auto-balance foreslår ikke omskoling. Han forbliver GK.
- **Time 51–53 · alder 16–18.** Academy. Ved klubårets slut står der "3 klar · 2 pladser". Sæsonafslutningen foreslår at sælge veteranmålmanden (36, LAST SEASON) for en lille sum. Spilleren trykker Apply. Jonas rykker op som 18-årig (spil-op 1 år), og veteranen får en afskedsside og en plads på Legendernes mur.
- **Time 54–60 · alder 19–25.** Seniordebut i et Division 1-derby mod ærkerivalen. Titelvinduet åbner ("ingen storklub dominerer i år"), og Skovby vinder ligaen. Jonas' salgsværdi topper omkring 23–25 år.
- **Time 61 · alder 26.** En 1.5-AI-klub byder (≈ 0,45 · R). Handelsklubben ville sælge. Spilleren beholder ham, og lønbudget-bjælken viser prisen for det valg.
- **Time 62–63 · alder 27–28.** Kontinentalcuppen: gruppe, "Europa-aftenen" og finalen vundet på straffespark (afledt RNG, resultatet gemt før visning). ⭐ +3. Klubbogen får et kapitel: "The Night in Lisboa".
- **Time 66 · alder 31.** Tilbagegangen begynder (0,5 %/år). Afløseren i Academy er synlig som "Replacements coming".
- **Time 70 · alder 35.** Han annoncerer karrierestop (risiko 18 %). Sæsonafslutningens farvel-kort viser "Legends Wall #1", og Siden sidst siger "Brinks sidste sæson".
- **Time 71.** Hjemmeavlet med ≥ 10 seniorsæsoner, så han bliver legendetræner (1.4). Nordtribunens ring 4 får hans navn (kun identitet). Hans spillerhistorik viser hele rejsen: Children → Youth → Talent → Academy → Senior, 31 klubår, ét delbart kapitelkort.

For en casual-spiller (1 t/dag) varer Jonas' liv fra dag 40 til dag 71. For en engageret spiller fra dag 27 til dag 47. Hele rejsen fra 5-årig til legende passer ind i én måneds spil.

---

## 6. Økonomiske konsekvenser

### 6.1 Konsolideret tabel: baseline mod pakker [G]

Horisonter og seeds er forskellige mellem harnesses, så tallene skal ikke blandes på tværs af blokkene.

**Blok A – Div 1-varianter** (plan 02; 8 seeds, 250 t, gratis):

| Variant | Div 1 nået (t) | Div 1-andel efter 1. oprykning | Titler/Div 1-sæson | Nedrykning | Første titel (Div 1-sæsoner) |
|---|---|---|---|---|---|
| B0 RC | 37,5 | 46,7 % | 2,4 % | 12,0 % | 40 |
| V1 loft 1,35 | 31,6 | 90,3 % | 10,6 % | 4,1 % | 9,5 |
| **V2 rivaler** | 36,6 | 62,8 % | **11,1 %** | 12,9 % | **6,5** |
| V3 hård | 37,5 | 40,1 % | 6,1 % | 28,6 % | 12 |

**Blok B – Mekanikker** (plan 03; manager, 3 seeds, 500 t):

| Design | Div 1 (t) | Div 1-andel t200–500 | Styrke t500 | Brutto t500/t100 | Gæld | Pay-gap |
|---|---|---|---|---|---|---|
| Baseline | 42,1 | 45 % | 121 | 0,96× | 0 | G2 ❌ (1.790 kr., −13 %, støj) |
| E1 alene | 58,5 | 23 % | 110 | 1,05× | 0 | – |
| Pokal | 40,9 | 44 % | 114 | 0,97× | 0 | – |
| **Pokal + E1** | 41,9 | 24 % | 108 | 1,14× | 0 | ✅ alle |
| International | 42,1 | 56 % | 114 | 1,18× | 0 | – |
| International + E1 | 58,5 | 20 % | 109 | 0,97× | 0 | ⚠️ G1/G2 støj |
| Ringe | 42,1 | 61 % (én seed 81 %) | 122 | 1,71× | 0 | – |
| Ringe + E1 | 52,9 | 30 % | 107 | 1,84× | 0 | ❌ E6 +7 % → R7 |
| Transfer | 42,1 | 63 % (69 %) | 117 | 1,00× | 0 | ❌ G2 −21 % |
| **Transfer + E1** | 44,5 | 24 % | 111 | 1,22× | 0 | ✅ alle |
| **Alle fire + E1** | 43,5 | 61 % | 121 | **1,95×** | 0 | (ikke kørt samlet) |
| Åbent marked (gratis) | 30,8 | 80 % (t50–200) | 132 (t100) | – | 0 | ❌ aldrig |

**Blok C – Alder** (plan alder; alle inkl. V2):

| Model | Horisont/seeds | Div 1 (t) | Titler/Div 1-sæson | Styrke |
|---|---|---|---|---|
| RC + V2 | 250 t / 4 | 42,4 | 12,1 % | 121 |
| A (fuld pakke, Auto) | 250 t / 4 | 38,1 | 19,5 % | 129 |
| A uden stjernerabat | 250 t / 4 | 34,6 | **12,1 %** | 116 |
| A uden tilbagegang | 250 t / 4 | 33,6 | 26,1 % | 137 |
| A uden værn (A_min) | 250 t / 4 | 37,1 | 20,5 %; 3.132 tabt u. værdi | 115 |
| Fem strategier | 1000 t / 3 | 37–44 | 18,4–22,7 % | 126–131 |
| Fem strategier + E1 | 250 t / 3 | – | 2,1–8,2 % | 104–113 |
| Center, ME-pris | 250 t / 3 | – | 18,4–22,2 % | 129–130 |

**Læsning:**
- V2 rammer D1-gaten alene.
- Pokal + E1 og transfer + E1 er de grønneste kombinationer.
- Ringe løser plateauet, men kræver E1 + R7.
- Alderen løfter titelraten 6–11 pp over RC + V2. E1 trækker den 10–17 pp ned igen. **Pakken skal kalibreres samlet**: knapperne er E1-loftets procent, stjernerabatten og tilbagegangen.

### 6.2 Betalende mod gratis [G]

| Kilde | Profil | Resultat | Port |
|---|---|---|---|
| Plan 02 V2 (8 seeds) | Dolphin 1.975 kr. / whale 44.750 kr. | Titel +0,8 / +2,5 pp; whale-nedrykning −2,5 pp; seed-spænd overlapper | G6 ✅ G7 ✅ |
| Plan 03 pokal + E1 / transfer + E1 (6 seeds) | 179 kr. … whale | Styrke 105–106 i alle profiler; købt cash ≤ 6 % | G1–G5 ✅, E6 ✅ |
| Plan 03 ringe + E1 | Whale | Styrke 109 mod 102 (+7 %); Div 1-andel 37 % mod 22 % | E6 ❌ → R7 (ikke simuleret) |
| Plan 03 transfer alene | 179 kr. | Div 1 31,0 mod 39,2 t (−21 %) | G2 ❌ |
| Plan alder T4 (3 seeds) | Whale | Titel-gap −5,0 til +4,7 pp (RC + V2: +5,7) | **G6 formelt ❌** i 4 af 6 rækker (> +3 pp), også i baseline |
| Plan alder T4 (3 seeds) | Whale | Div 1 1–9 t før gratis (Balanceret −24 %, Storklubben −16 %, baseline −14 %) | **G2 formelt ❌**, også i baseline |
| v1 `summary.md` | whaleGross (pakke efter brutto) | 85 % købt cash, 98 % Div 1, sejr 38 → 52 % | ❌ aldrig. Lås pakkepris til passiv netto (E7) |

**Ærlig læsning:** Alderssystemet øger ikke betalingsforspringet i forhold til sin egen baseline (whale-gap −5,0 til +4,7 pp mod baselinens +5,7 pp). Plan alder 01 skriver, at G6 holder. Med plan 02's definition (whale ≤ +3 pp) er G6 dog **ikke påvist** med 3 seeds. Det samme gælder G2. At baselinen selv fejler begge, tyder på støj. Det skal afgøres med 20 seeds, før 1.4 kan godkendes.

### 6.3 Exploits testet og udfald [G]

| Exploit | Uden værn | Værn | Med værn |
|---|---|---|---|
| Save-scumming af pokal / international | +1,5–1,9 / +2,5–3,2 ME pr. sæson | Afledt RNG, resultat gemt før visning | 0 |
| Træn-og-sælg (gitter + motor-replay) | Replay gav 58 % tilbage | Værdi ≤ 0,6 R < 0,86 R | Max 0,654; −6,29 mio på 25 t |
| Køb-billigt-sælg-dyrt | – | A ikke-stigende, købspris ≥ 1,15 R, 2 års karantæne | Max 0,647 |
| Rekrut-og-sælg-farm (inkl. højt center) | – | ≥ 2 klubår, kvote 6, loft 0,67 ME/klubår | −0,2 %/t mod normalt spil |
| Overgangsgruppe som ekstra trup | – | 5 × 6 kampdage, ingen kampe | ≤ 30 spiller-kampdage/klubår |
| Club Cash → transfer | Åbent marked: 402 af 402 whale-køb med Club Cash | Kontantmærke + FFP på optjent | 0 køb med Club Cash |
| Club Cash → ringe → ME → lønbudget | Whale +7 % styrke | R7 | **Ikke simuleret** |
| Bevidst nedrykning for billige ringe | Ikke simuleret | R4: pris efter bedste division | Lukket af design [A] |
| Version-hop 1.3 → 1.2 → 1.3 | Dobbelt præmie | Forankring til sæson, præmieflag i sektionen | 0 (pr. design, ikke kørt) |
| Migration med ændret `config`-array | RC 1.2.0 afviser savet | Al ny data i `age` | 18/18 accepteret |
| Migrationsbølge | 168–171 tabt uden værdi | A_mig (2 års udsættelse, 8/år, gebyr) | 0–14 |

### 6.4 Åbne risici

1. **Styrkeinflation (R1).** Alder løfter titlerne til 18–23 %, og E1 trækker dem til 2–8 %. Ingen kombination er kørt mod D1-gaten med alt slået til.
2. **Autopiloten er en nedre grænse.** managerPlus køber ikke VIP, time'r ikke vinduer og bruger ikke byggefonden klogt. Mennesker forventes at ligge 5–10 S højere [A]. Effekter under ±5 pp titler eller ±10 t Div 1 er støj.
3. **Få seeds.** Alder og mekanik bruger 3 seeds (ablation 4), plan 02 bruger 8. G2, G6 og G7 er ikke afgjort for alderspakken. Casual-tal har 2–4 seeds.
4. **Ikke simuleret:**
   - R7;
   - centrets ME-pris med divisionslås;
   - køb mod lønbudget;
   - "alle fire + E1 + alder" samlet;
   - derby-økonomi;
   - E1 med pokal-indtægt i aldersharnessen;
   - BASE_e1 (modelhul: nåede aldrig ligaen).
5. **Ringe + E1 er for langsom ved et lønloft på 40 %** (Div 1 efter 52,9 t). Et loft på 50 % er ikke monotont bedre. Byggefondens konkurrence med truppen er den strukturelle årsag.
6. **Kontinentaltitlen er næsten uopnåelig** i den nuværende kalibrering (0–1 pr. 500 sæsoner). Stigen virker, trofæet ikke. Se I3.
7. **UX-tal er pladsholdere**, for eksempel $6.100, $120/$180 og 75 %. De skal genberegnes fra 01-modellen.

---

## 7. Visuelle prototyper

Alle er web-renders (Playwright, 390×844 @2x; sæsonkort 1080×1920) med appens farver og Inter. HTML-kilden ligger ved siden af hver PNG. Navne er syntetiske.

**Historiefunktioner (plan 01, 1.3):**
- [01 Siden sidst](plan/prototypes/01-siden-sidst.png): kortet efter en nat med netto ≈ $0
- [01b Siden sidst – comeback](plan/prototypes/01b-siden-sidst-comeback.png): efter ≥ 3 dages fravær
- [02 Klubbog – kapitel](plan/prototypes/02-klubbog-kapitel.png)
- [03 Legendernes mur](plan/prototypes/03-legendernes-mur.png)
- [04 Sæsonmål](plan/prototypes/04-saesonmaal.png)
- [05 Rekorder](plan/prototypes/05-rekorder.png)
- [06 Delbart sæsonkort 9:16](plan/prototypes/06-saesonkort.png)

**Holdoversigt, alder, positioner og center (plan alder 02, 1.4 – undtagen salg i 2 tryk og oprykning uden stille overspring, der kommer i 1.3 M2 med dagens priser):**
- [01 Senior-oversigt](plan/prototypes/alder/01-trup-senior.png) · [fuld længde](plan/prototypes/alder/01-trup-senior-lang.png)
- [01b Sortering og GK-filter](plan/prototypes/alder/01b-sortering.png)
- [02 Hurtigsalg – bekræft](plan/prototypes/alder/02-hurtigsalg-bekraeft.png)
- [03 Efter salg](plan/prototypes/alder/03-efter-salg.png)
- [04 Massesalg](plan/prototypes/alder/04-massesalg.png)
- [05 Academy-oprykning](plan/prototypes/alder/05-akademi-oprykning.png)
- [06 Pladsbeslutning](plan/prototypes/alder/06-plads-beslutning.png)
- [07 Overgangsgruppe](plan/prototypes/alder/07-overgangsgruppe.png): **skal rettes til 5 × 6 kampdage og udløb til fair værdi (§4.5 K6)**
- [08 Sæsonafslutning](plan/prototypes/alder/08-saesonafslutning.png) · [fuld længde](plan/prototypes/alder/08-saesonafslutning-lang.png)
- [09 "Resolve all suggested"](plan/prototypes/alder/09-loes-alle-preview.png)
- [10 Spillerhistorik](plan/prototypes/alder/10-spillerhistorik.png): 1.4-indhold (junioralder findes ikke i 1.3)
- [11 Tilgængelighed AX3/VoiceOver](plan/prototypes/alder/11-tilgaengelighed-ax.png)
- [12 Rekruttering (sign-sheet)](plan/prototypes/alder/12-rekruttering.png)
- [13 Ungdom og positioner](plan/prototypes/alder/13-ungdom-positioner.png)
- [14 Rekrutteringscenter](plan/prototypes/alder/14-rekrutteringscenter.png): skal vise stjerneinterval uden procenter (§4.5 K9)

---

## 8. Konsolideret beslutningsliste

Kilderne er slået sammen og dubletter fjernet:
- v1 §8 (1–20);
- plan 01 B1–B9;
- plan 02 §5 (1–7);
- plan 03 (P1–P6, I1–I6, R1–R7, T1–T8, X1–X5);
- plan alder 01 §13 (1–17);
- plan alder 02 B1–B16.

Rækkefølgen er efter, hvad der skal besluttes først. ✅ = allerede besluttet af ejeren.

### 8.0 Allerede besluttet af ejeren ✅

| # | Beslutning | Kilde |
|---|---|---|
| A1 ✅ | Ledetråd: "Skab din egen fodboldhistorie" | Ejer |
| A2 ✅ | Prioritet: Klubbog, Legendernes mur, Siden sidst, sæsonmål, rekorder, delbare sæsonkort | Ejer |
| A3 ✅ | Vindbart Division 1 og mål efter Div 1 trækkes frem | Ejer (plan 02 §4) |
| A4 ✅ | Fravalg: ingen lootboxes, ingen abonnementer, ingen prestige-reset, ingen serverranglister (nu), ingen øget reklamefrekvens | Ejer; dækker v1 nr. 14 delvist og plan 03 X5 delvist |
| A5 ✅ | Betaling = forspring, ikke garanti | Ejer |
| A6 ✅ | Pokal, international, stadion og transfer skal gennemgås af ejeren før implementering | Ejer |
| A7 ✅ | Ingen implementering endnu; RC 1.2.0 urørt | Ejer |

### Gruppe 1 – Rammerne for 1.3 (som allerede forelagt)

| # | Spørgsmål | Anbefalet standard | Konsekvens | Version | Kilde |
|---|---|---|---|---|---|
| 1 | Godkendes 1.3's scope og rækkefølge? | **Ja.** Historie først (M1), UX (M2) og teknik (M3) parallelt, deling (M4), Div 1-pakken i 1.3 (M5a), pokalen i 1.3.x (M5b) | Historien når spillerne uden risiko. Div 1 rammer de engagerede, som når toppen på dag 16–31 | 1.3 | v1 1; 01 B1; 02 nr. 4; 03 P5 |
| 2 | Hvilken save-politik gælder? | **M1: ingen save-ændring (byte-identisk).** Lokal UI-nøgle `story/seen/v1` er tilladt uden for savet. Senere: kun nye, versionerede sektioner via `loadSection`, aldrig nye felter i `players[i]` eller `config`. 1.3 får en skærm til "save fra nyere version" | Nedgradering forbliver sikker. Hver ny sektion godkendes særskilt (nr. 13, 17, 35) | 1.3 | v1 4; 01 B2; 07; alder 15 |
| 3 | Spilles kampe kun, mens appen er åben? | **Ja, uændret. Ingen indhentning af kampe nu** | Offline-beløb er bit-identisk. Ingen ny tidssnyd-flade. "Siden sidst" må aldrig sige "mens du var væk vandt …" | 1.3 → | v1 5 |
| 4 | Klub-DNA og Hall of Fame? | **Klub-DNA kun som identitet** (ingen bonus). **Induct (`ls.hof`, `LS_REV` 2) senere** (1.3.x), sammen med andre ls-ændringer | Ingen dominerende strategi; én samlet ls-migration | 1.3 / 1.3.x | v1 15; 01 B7 |
| 5 | Deling og rating? | **Ja** til nye native afhængigheder (`react-native-view-shot`, `expo-sharing`, `expo-store-review`, evt. formålstekst til fotobibliotek). **Ingen belønning for deling.** Delingstekst med App Store-link uden enheds-id | Nyt binært build; organisk vækst; ingen tracking | 1.3 M4 | v1 11; 01 B5, B6 |

### Gruppe 2 – Kvalitet og porte i 1.3

| # | Spørgsmål | Anbefalet standard | Konsekvens | Version | Kilde |
|---|---|---|---|---|---|
| 6 | Kalendersprog i Klubbogen? | "Season 44" (senior) og "Youth season 31"/"Y31" (ungdom), også i Trophies | Fjerner dobbelt "S". UX-testes i TestFlight | 1.3 M1 | 01 B4 |
| 7 | Rettelser i holdoversigten uden save- eller økonomiændring? | **Ja:** Sell i hver række (blød destruktiv stil) + bottom sheet = 2 tryk; promote "bedste efter niveau" med forklaring i stedet for stille overspring; stabil sortering på niveau som standard; seniorkamp-tæller i `trophyCabinet` rettes | Kan ændre golden-tal (oprykningsrækkefølge); kræver særskilt re-baseline-ok | 1.3 M2 | alder-UX B1, B2, B4; 01 B9 |
| 8 | Undo 5 s efter salg? | **Ja.** Bortfalder ved kampdag, sæsonskifte, baggrund, ny handling på samme spiller, eller hvis cash < beløbet | Trygt at handle hurtigt; ingen økonomisk fordel | 1.3 M2 | alder-UX B3 |
| 9 | Faste release-porte? | **G1–G5 + G6/G7 + E6 + D1-gate, alle med 20 seeds**, natligt i CI og som release-kriterium | Gør "forspring, ikke garanti" målbart; forsinker release, hvis rød | 1.3 → | v1 9; 02 nr. 5; 03 X3; alder §14 |
| 10 | RC 1.2.0-risici (rate limiter, CORS, absolutte stier i compat-tests, bundle-export, Test Store-nøgle)? | Rate limiter og CORS i 1.2.x; resten i 1.3 M3 | Nødvendigt før enhver social funktion | 1.2.x / 1.3 | v1 17 |

### Gruppe 3 – Division 1-pakken (M5a)

| # | Spørgsmål | Anbefalet standard | Konsekvens | Version | Kilde |
|---|---|---|---|---|---|
| 11 | Retning for et vindbart Div 1? | **V2** (6 navngivne rivaler + ærkerival, titelvinduer, udfordrer 50 %). **Ingen global `opponentGrowthCap`-tuning** | Titler 2,4 → 11,1 %; historie 0,17 → 2,19/t; ⚠Ø Div 1-feltet | 1.3 M5a | 02 nr. 1; v1 3 |
| 12 | Oprykningsplayoff? | **Ja.** Div 2 nr. 2 mod Div 1 nr. 6, én ekstra kampdag for de to hold, hjemmefordel til Div 1-holdet, **ingen ekstra interstitial** | Div 1-andel 47 → 63 %; nyt nedrykningsspor for nr. 6 | 1.3 M5a | 02 nr. 2 |
| 13 | Save-ændringer i M5a? | **Ja:** `league.rv` rev 1, `history[].po?`, `rec` rev 1 med backfill (seneste 120 sæsoner, ærligt mærket), ~20 claim-nøgler | ⚠S ≈ 15 KB i alt; `rec` deles med Klubbog | 1.3 M5a | 02 nr. 3; 01 B8; v1 4 |
| 14 | Æraer og kvalifikation? | **Æraer som titler og kapitler uden reset**, kun optjente kriterier. Badget "Kvalificeret" = Div 1 top 3 (+ pokalvinder i Div 1 fra 1.3.x). Æra 5 = 3 top-2-placeringer | Ensartet med 1.5-turneringen; æra 5 median 60,5 t | 1.3 M1/M5a | 02 nr. 6; K7 |
| 15 | Belønning for æra-, dynasti- og sæsonmål? | **Kun trofæ, badge, kapitel og kosmetik/landemærke. Ingen cash i 1.3.** Revurdér ME-belønning med E8 i 1.4 | Ingen inflation; mål forbliver "pride" | 1.3 / 1.4 | 02 nr. 7; 01 B3 |

### Gruppe 4 – Pokal og 1.3-økonomi

| # | Spørgsmål | Anbefalet standard | Konsekvens | Version | Kilde |
|---|---|---|---|---|---|
| 16 | Pokalens format? | 16 hold, runde 3/6/9/12 i samme kampdag, alle divisioner inkl. Div 1, hjemmebane til lavest rangerede, straffe 50 % ± 10 pp | Ingen ekstra spilletid eller reklamer; giant kills 31–62 pr. 500 sæsoner | 1.3.x | v1 2; 03 P1, P3, P4 |
| 17 | Pokalens præmier og placering? | 0,3 ME pr. runde + 0,6 ME for titlen + 0,4 ME hjemmegate (≈ 6 % af brutto); **ship uden E1**; sektion `cup` rev 1; afledt RNG og resultat gemt før visning | ⚠Ø/⚠S; alle porte grønne med og uden E1 | 1.3.x | v1 2; 03 P2, P5, P6, X4 |
| 18 | "Opvarmning" (træningskampe før ligaen)? | **Ja.** Fra 7 seniorer, ingen pengepræmie, kun lille form- og fanbonus | ⚠Ø (formbonus); lukker hullet før ligaen | 1.3.x | v1 §5 (#13) |
| 19 | Rewarded og interstitials? | Rewarded $20 → 10 min reference-rate, loft 1/døgn, "fordobl offline" fravælges. Interstitials: gulv 4 min, dagligt loft, ingen i FTUE, fredet zone ±60 s. **Antal kun ned** | ⚠Ø lille (0,14 % af cash); overholder A4 | 1.3 M6 | v1 6, 7 |
| 20 | Club Cash-prisgrundlag og produkter? | **Lås til passiv netto (E7)**, så længe E1 og markedet ikke er testet med brutto. Empire 340 → 400 min (ja efter 20-seed-kørsel), Klubstart 19 DKK (ja), Remove Ads 39 DKK | Lukker den største målte p2w-risiko (whaleGross 98 % Div 1) | 1.3 M6 → | v1 8; 03 T8 |

### Gruppe 5 – Platform, retention og resterende fravalg

| # | Spørgsmål | Anbefalet standard | Konsekvens | Version | Kilde |
|---|---|---|---|---|---|
| 21 | Lokale notifikationer? | **Ja, opt-in.** Spørg efter første senioroprykning, maks. 1/døgn, stille tid, kun sandfærdige kategorier, aldrig om køb | Ny tilladelse, afhængighed og privacy-tekst | 1.3 M6 | v1 10 |
| 22 | ASO? | "Football Club Inc: Idle Tycoon", DA-butiksside, kategori Simulation, ingen årstal | Ingen kode | Før lancering | v1 20 |
| 23 | UGC og børn? | Sociale funktioner kun som P2P-udfordringskort eller Game Center. Fritekst-klubnavne vises aldrig offentligt uden filter | Ingen server-moderation | 2.0 | v1 18 |
| 24 | Widget og App Group? | Først efter ≥ 1 stabil App Store-release med egen signering | Ny provisioning | ≥ 1.4 | v1 19 |
| 25 | Resterende fravalg? | **Ja:** ingen træningscenter eller købbare styrkerabatter (se nr. 38–39 for stjerner/trænere), ingen Live Activities/Apple Watch nu | Holder "svært at optimere" | Alle | v1 14 (rest); K2 |

### Gruppe 6 – 1.4's økonomirevision

| # | Spørgsmål | Anbefalet standard | Konsekvens | Version | Kilde |
|---|---|---|---|---|---|
| 26 | Skal 1.4 være én samlet revision, og hvornår? | **Ja:** E1 + E2-ringe + E4 + E8 + alder + positioner + center + værdikurve i én `BALANCE_REVISION` med indfasning over 10 sæsoner. **Ca. 3 måneder efter 1.3** (ikke 6–8 uger); 1.3.x som bro | ⚠Ø/⚠S; den største ændring i planen; påvirker eksisterende spillere | 1.4 | v1 12, 16; alder 16; 03 X1 |
| 27 | E1-regler? | Lønbudget 40 % af ME; ME tæller **kun ligakampdage**; seniortræning og køb blokeres over loftet; salg og karrierestop vises som "frigjort lønbudget"; E1 shippes aldrig uden noget at bygge | "Har råd til at vinde" bogstaveligt; Div 1 senere uden kilder | 1.4 | 03 X1, X2; alder 17 |
| 28 | Stadionringe? | 12 ringe à +15 % inkl. service, pris `2e4 × mm × 1,9^k` **efter bedste division**, vedligehold 0,005 % pr. kampdag (aldrig under 0), egen sektion `ring`, byggefond som valgfri skyder (standard 0 %) | Plateauet brydes (×1,7–1,8); ⚠Ø/⚠S | 1.4 | 03 R1–R6 |
| 29 | Ringe kun af optjent indtægt (R7)? | **Ja**, Club Cash kan ikke betale ringe | Lukker den eneste målte købt-cash → styrke-kanal; **ikke simuleret**, skal køres med 20 seeds | 1.4 | 03 R7 |
| 30 | Klubåret? | Alle ældes ved seniorsæsonens slut; reserve 12 fælles kampdage før ligaen; ingen aldring offline; ét sæsonafslutnings-overblik pr. klubår | Én kalender for alder; 1,3–1,8 krævede beslutninger/t | 1.4 | alder 1 |

### Gruppe 7 – Aldersmodellen

| # | Spørgsmål | Anbefalet standard | Konsekvens | Version | Kilde |
|---|---|---|---|---|---|
| 31 | Aldersbånd, rekruttering og spil-op? | Bånd 5–8 / 9–12 / 13–15 / 16–18 / 19–40; rekruttering fordelt 45/25/17/13 % over åbne afdelinger; ekstraomkostning for ældre rekrutter = juniorvejen; spil-op 1 år | Div 1 efter 38 t mod 42 t; første senior hurtigt | 1.4 | alder 2, 3 |
| 32 | Karrierekurve? | Tilbagegang 0,5/1/2 % fra 31/33/35 år; karrierestop 33–40 (8 % → 100 %); 40 som loft | Den vigtigste balanceknap (uden: titler 26 %) | 1.4 | alder 4 |
| 33 | 25-loft og auto-rekruttering? | Behold 25; **behovsstyret auto-rekruttering** (pause ved 5 juniorer pr. aldersår, "Akademiet er fuldt bemandet") | Uden: 685 tabt/250 t; med: 92 | 1.4 | alder 5 |
| 34 | Overgangsgruppe og standard ved ignoreret beslutning? | **5 pladser × 6 kampdage**, ingen kampe, tæller i fælleskapaciteten, udløb = automatisk salg til fair værdi vist fra start; standard ved ignorering = overgangsgruppen; aldrig stille tab | Prototype 07 rettes; ≤ 30 spiller-kampdage/klubår | 1.4 | alder 6; UX B5, B6; K6 |
| 35 | Save og migration? | Ny sektion `age` rev 1; intet i `players[i]`/`config`; migration A_mig (2 års udsættelse, højst 8/år, gebyr til alle migrerede); tilbagegang kun for spillere, der *bliver* 31+ | ⚠S; tabt 0–14 mod 168–171; RC 1.2.0 kan stadig læse savet | 1.4 | alder 15 |

### Gruppe 8 – Spillerværdi og transferøkonomi i 1.4

| # | Spørgsmål | Anbefalet standard | Konsekvens | Version | Kilde |
|---|---|---|---|---|---|
| 36 | Værdikurve (og plan 03's 0,8)? | **Én kurve:** k = 0,45, loft 0,6 · R, aldersfaktor 1,0 → 0,06, stjerne 0,85–1,25, mætning ×0,85 efter 4 salg, gulv = dagens RC-værdi. Plan 03's 0,8 udgår. Købspris ≥ 1,15 · R · max(A; 0,45) · T + 0,05 ME, 2 års karantæne | Ingen arbitrage (≤ 0,654); ingen Handelsklub-dominans | 1.4 (salg), 1.5 (vindue) | alder 7; 03 T3; K1 |
| 37 | Juniorgebyrer, nyrekrutter og LAST SEASON? | Potentialegebyr (kvote 6, ≥ 2 klubår) + afgangsgebyr (12/klubår), samlet loft 0,67 ME/klubår; nyrekrutter viser "—"/Release (værdi 0); LAST SEASON-spillere har lav værdi | Ingen pengemaskine via auto-rekruttering | 1.4 | alder 8; UX B7, B12 |
| 38 | Stjernernes træningspris? | **Højst ±5 %** (1,04 / 1,02 / 1,00 / 0,98 / 0,95) | Fjerner den største inflationskilde (12,1 % uden mod 19,5 % med ±10 %) | 1.4 | alder 9; K3 |
| 39 | Legendetrænere? | **Ja som historie** (hjemmeavlet, ≥ 10 seniorsæsoner, max 3, 0,01 ME/kampdag). Rabat 1,5 % pr. træner **kun hvis D1-gaten er grøn** med den slået til, ellers 0 % | Klubbog-øjeblik; ingen ukontrolleret inflation | 1.4 | alder 14; UX B13; K3 |
| 40 | Positionsneutral markedsværdi? | **Ja** | Ingen knaphedsexploit | 1.4 | alder 12 |

### Gruppe 9 – Positioner, rekruttering og holdoversigt i 1.4

| # | Spørgsmål | Anbefalet standard | Konsekvens | Version | Kilde |
|---|---|---|---|---|---|
| 41 | Positionsregler og de yngste afdelinger? | GK/DEF/MID/FWD tildeles ved rekruttering; auto-XI 1-4-4-2 uden formationer; straf 0,85 / 0,55, GK-vægt 1,5; Children/Youth `~`-chip uden effekt, Talent halv effekt + én gratis omskoling, fuld fra Academy | GK-hul −2,7 pp; huller i ≤ 2 % af klubårene | 1.4 | alder 10; UX B9; K8 |
| 42 | Rekrutteringsformer og pris for målretning? | Auto-balance som standard (normal pris); manuel målrettet +50 % af rekrutprisen; målrettet akademi-scouting 0,05 ME, maks. 2/klubår | "Prioritér en målmand" bliver et reelt valg | 1.4 | alder 11; UX B10 |
| 43 | Rekrutteringscenter? | Niveau 1–10; stjernefordeling + startniveau ≤ 60 % af afdelingens spænd (altid under oprykningsniveau); **divisionslås + ME-pris** (K2); intervaller uden odds | Titler +2–6 pp; **ikke simuleret med lås** | 1.4 | alder 13; UX B11; K2, K9 |
| 44 | Ubalance-advarsel og træningsprioritet? | Advarsel ved GK < 1, andre < 3 i Senior, kun gul linje, aldrig blokering; træningsprioritet pr. afdeling (1 tryk) | Rolig vejledning uden Football Manager-tyngde | 1.4 | UX B14, B15 |
| 45 | Sæsonafslutningsskærm og forslag? | Automatisk første gang efter skiftet, senere via "Season review ›"; "Resolve all suggested" må foreslå salg, men kun forvalgt for LAST SEASON/bænk, aldrig en ung XI-spiller eller den eneste på en position; intet udføres uden Apply | Ét overblik pr. klubår; ingen popup-regn | 1.4 | UX B8, B16 |

### Gruppe 10 – 1.5 og 2.0

| # | Spørgsmål | Anbefalet standard | Konsekvens | Version | Kilde |
|---|---|---|---|---|---|
| 46 | Kontinentalcup? | Kvalifikation Div 1 top 3 + pokalvinder i Div 1; 6 gruppekampe i ligarunderne + Europa-aften; præmier i ME; ingen rejseomkostninger; **kun med E1 i drift**; sværhed (I3) genkalibreres under E1, så titlen er opnåelig | ⚠Ø/⚠S `intl`; uden E1 +11 pp Div 1-andel | 1.5 | 03 I1–I6 |
| 47 | Transfermarkedets placering og ufravigelige betingelser? | **Fuldt vindue i 1.5** (fremrykket fra 2.0); salg i 1.4; begrænset køb i 1.4 hvis grønt. Ufravigeligt: E1 i drift, Club Cash ringfenced, pakkepris låst til passiv netto | Se K5 | 1.4 / 1.5 | v1 13; 03 T1, T6, T8; alder 16; K5 |
| 48 | Vinduets regler? | 1 køb + 2 salg pr. vindue ved sæsonslut; ⭐ kan aldrig købes eller gives i reklamer; FFP 30 % af optjent (Club Cash, rewarded og salg tæller ikke); købt spiller kan ikke trænes | Neutral under E1 (styrke 105–106 for alle profiler) | 1.5 | 03 T2, T4, T5, T7 |
| 49 | Sæsonkort og udfordringskort? | Sæsonkort som non-consumable pr. kapitel, kun kosmetik, intet udløb, først med indhold til 3 kapitler, **uden cash-indhold**; udfordringskort P2P efter UGC-vurdering | Ingen abonnement (A4); ingen FOMO | 2.0 | v1 K10, 18 |
| 50 | Reklamer og købsknapper i de nye mekanikker? | **Ingen** reklameplaceringer, købsknapper eller rewarded-genspil i pokal, international, ringe, transfer eller alder | Bekræfter A4 i praksis | Alle | 03 X5 |

---

## 9. Gennemført, antagelser og anbefalinger

### 9.1 Simuleringer kørt (af specialisterne; outputs i repoet)

**Jeg (syntese) har ikke kørt simuleringerne igen.** Jeg har læst outputs og krydstjekket tal mellem planfilerne og rapportfilerne (fx `plan-age-report.txt` T4/T5/T7). Kommandoerne køres fra `/home/user/fci-nextgen`, med tsx fra `/home/user/fci-rc120`.

| Script | Kommando | Seeds / horisont | Output |
|---|---|---|---|
| `plan-div1-curve.ts` | `$TSX --tsconfig …/tsconfig.gd.json …/plan-div1-curve.ts 4000` | 4.000 sæsoner/punkt, 11 styrker, 4 varianter | `out/plan-div1-curve.txt` |
| `plan-div1-batch.mjs` + `plan-div1-report.ts` | `node …/plan-div1-batch.mjs 250`, derefter report | Seeds 0–7 × {free, dolphin, whale} × 4 varianter + casual seeds 0–3; 250 t; 112 kørsler | `out/plan-div1-report.txt`, `out/plan-div1-runs.jsonl.gz` |
| `plan-mech-batch.mjs` + `plan-mech-report.ts`/`-exploits.ts` | `node …/plan-mech-batch.mjs all`; `node $TSX --tsconfig …/tsconfig.json …/plan-mech-report.ts` | Kerne seeds 0–2 × 500 t; casual 0–1 × 500 d; betalt/misbrug 0–5 × 200 t; idle 100 t; 203 kørsler | `out/plan-mech-report.txt`, `-exploits.txt`, `-runs.txt` |
| `plan-mech-sens.mjs` | `node …/plan-mech-sens.mjs` | Seeds 0–2, 500 t, 9 kørsler (lønloft 50 %) | `out/plan-mech-sens.txt` |
| `plan-age-batch.mjs` + `plan-age-report.ts` | `node …/plan-age-batch.mjs all` og `… centre2`; `$TSX … plan-age-report.ts` | main seeds 1–3 (free/casual 1000 t, dolphin/whale 250 t) = 72; ablation seeds 1–4 × 14 modeller × 250 t = 56; E1 seeds 1–3 = 18; center 24 + 12 | `out/plan-age-report.txt`, `out/plan-age-{main,ablation,e1,centre}.jsonl` |
| `plan-age-curve.ts`, `-exploits.ts`, `-positions.ts`, `-migration.ts`, `-probe.ts` | `$TSX --tsconfig …/tsconfig.gd.json …/<script>.ts` | Gitre 15–260 × 1–5★ × 17–40 år; replays fra 100-t-save seed 1; 100k kampe pr. celle; migration 9 saves × 2 modeller; probe seed 1, 100 t | `out/plan-age-{curve,exploits,positions,migration}.txt` |
| v1-simuleringer | Se `00-SAMLET-RAPPORT.md` §9.1 | – | `out/summary.md`, `monetization-paygap.txt` m.fl. |

### 9.2 Ikke verificeret

- **Ingen test, build eller CI er kørt.** Ingen golden-, compat- eller `pnpm test`-resultater påstås.
- **Intet er målt på en fysisk iPhone:** VoiceOver, Dynamic Type AX3, Reduce Motion, delearket, kortets renderingstid og en-hånds-rækkevidde. Alle prototyper er web-renders.
- **Omsætning:** Alle DKK-, ARPDAU- og konverteringstal i v1 er antagelser (06's model). Ingen analytics findes.
- **R7** (ringe kun af optjent) er ikke simuleret. Effekten er en antagelse.
- **Rekrutteringscentrets ME-pris med divisionslås** er ikke simuleret, kun ME-pris uden lås (`centre2`).
- **Køb mod E1-lønbudget**, alle mekanikker + alder samlet og derby-økonomi er ikke simuleret.
- **Få seeds:** G6/G7 er påvist med 8 seeds for V2 alene. For alderspakken er de kun belyst med 3 seeds, hvor G2 og G6 formelt er røde, også i baseline. Kræver 20 seeds.
- **Autopiloten er en grådig bot** og nedre grænse for menneskelig styrke og tid.
- **UX-tal** i alder-prototyperne er pladsholdere.
- **Golden-effekten af promote-rettelsen** (nr. 7) er ikke tjekket mod test-fixtures.

### 9.3 Antagelser [A]

- Alle udviklingsestimater.
- Omregning fra aktive timer til kalenderdage.
- At mennesker ligger 5–10 S over autopiloten.
- At kontinentaltitlen kan kalibreres til at være opnåelig i én karriere (§5.4).
- At 1.4 kan udvikles i to parallelle spor.

### 9.4 Anbefalinger [R]

Alt i §1, §3–§5 og §8 er anbefalinger. Intet er implementeret, og intet ud over §8.0 er godkendt af ejeren.

### 9.5 Oprydning

- `simulations/plan-age-probe.ts` er **bevaret**. Den er en baseline-probe, men den citeres i `plan/alder/01` §1 og i reproduktionsafsnittet.
- Ingen `.jsonl` i `simulations/out/` er over 1 MB (største: `plan-age-main.jsonl` ≈ 0,44 MB), så ingen er gzippet. Ingen fil i mappen er over 5 MB (største: `runs.tar.gz` ≈ 2,7 MB).
- Secret-grep (private nøgler, `appl_`-, `sk_`-, `test_`-, `ghp_`- og `AKIA`-nøgler samt password-mønstre) over hele `CLAUDE_REVIEW/next-gen/`, inklusive `.gz`-filer og `runs.tar.gz`: 0 fund.
- Kun filer under `CLAUDE_REVIEW/next-gen/` er ændret. v1-rapporten har kun fået en henvisning til denne fil øverst.
