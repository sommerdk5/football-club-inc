# Plan 05 – Samlet økonomisimulering af lanceringspakken

**Rolle:** Lead economy simulation engineer · **Gren:** `claude/next-gen-design` · **Dato:** 2026-12-04
**Bygger på:**
- `BESLUTNINGSLOG.md` (grundprincipper; gruppe 4 om pokal og økonomi; beslutning 20 om Empire);
- `00-UDVIKLINGSPLAN-V2.md` §4, §6 og §8 (beslutning 26–30);
- `plan/04-lanceringsplan.md` §4.1–4.2 (portene G1–G7, E6, D1);
- `02-economy-balancing.md` (E1–E8);
- `plan/03` (pokal og ringe R1–R7);
- `plan/alder/01` §4, §8 og §10.

**Motor:** RC 1.2.0 (`/home/user/fci-rc120`) er kun læst. Alt er wrappet i sim-kode.
**Status:** Kun simulering og anbefaling. Ingen spilkode, builds, merge eller PR.

**Mærkning:**
- **[G]** = Gennemført (simuleret eller læst, med kilde).
- **[A]** = Antagelse.
- **[R]** = Anbefaling.
- ⚠Ø/⚠S = økonomi- eller save-ændring, som kræver ejergodkendelse.

---

## 0. Resumé

1. **Hele lanceringspakken er nu simuleret samlet [G].** Det dækker 843 kørsler og 364.640 simulerede aktive timer: alder, positioner, center, salg, E1, ringe med R7, båndet pokal, V2-rivaler med playoff, E4/E7/E8, annoncer og rewarded. Med den anbefalede konfiguration B er **alle porte grønne undtagen E6's Div 1-andel**, som ligger på grænsen (71,1 % mod ≤ 70 %). Resultaterne for B (20 seeds):
   - G1–G7 er grønne.
   - D1 er grøn: titler 12,2 %, Div 1-andel efter første Div 1 69,0 % og nedrykning 13,2 % mod RC's 12,8 %.
   - Annoncer er grønne: 4,97 interstitials pr. aktiv time mod 5,97 under RC-reglen.
   - Alder er grøn: 0,45 spillere tabt uden værdi pr. klubår og 0 klubår med flere blokerede afdelinger.
   - Der er 0 gældstrin i alle 843 kørsler.
2. **Ringene skal ned fra 12 × +15 % til 10 × +10 % med pris ×2,5 [R].** Beslutning 28's oprindelige værdier giver titler 17,9 % og en Div 1-andel på 85 %, så D1 og E6 bliver røde. **Ringe FRA** giver omvendt titler 6,9 %, Div 1-andel 44 % og nedrykning 20,7 %, så D1 bliver rød. Ringene er altså nødvendige, men mindre.
3. **R7 er gratis forsikring [G/R].** Uden R7 viser whale stadig ingen målbar styrkefordel. E7-låsen gør pakkerne små: købt/tjent er 2,6–2,9 % ved t60. R7 skal med alligevel, fordi den holder garantien, hvis pakkeværdierne senere ændres.
4. **Begrænset køb er sikkert mod E1 [G].** Med 1 køb pr. klubår, FFP 30 % og blokering over lønloftet ændrer køb hverken titler (11,1–12,1 %) eller whale-titler (11,4 %). Storklub-strategien kommer 15 % hurtigere til Div 1 (34,5 t mod 40,5 t).
5. **Fundet sjov-problem nr. 1: lønloftets tomgang [G].** Fra ca. Div 5 har 73 % af de aktive 5-minutters skridt intet købbart, der forbedrer klubben. Til sammenligning:
   - RC 1.2.0 + V2 ligger på 0 %;
   - pakken uden E1 ligger på 2,9 %, men har så titler 25,8 % og Div 1-andel 90 %.

   Kassen hober sig op (17–18 mia ved t1000), så "økonomiske beslutninger skal have betydning" er brudt i late game. Med ringe TIL er næsten al ventetid opsparing til en synlig ring. Med ringe FRA er ventetiden målløs (0,2 % af den har et synligt mål). Forslag i §6.1.
6. **Casual-profilen (3 × 5 min) har mange tørre sessioner [G].** Kun 31 % af sessionerne har en meningsfuld handling, og der er op til 34 tørre sessioner i træk. Forslag i §6.2.
7. **Pokal: godkend det båndede 16-holdsformat med γ = 0,35 og præmier 0,3/0,6/0,4/−0,1 ME plus sensationsbonus [R].** Sensationer sker for små klubber (0,27–0,42 pr. sæson), men styrke betyder noget: underdog vinder 40/26/14/5 % ved divisionsforskel 1–3/4–7/8–11/12+. Pokalen er 6,3 % af den optjente indtægt (§5).
8. **Empire 340 → 400: godkend [R].** Ingen port flytter sig (G3 whale 3,4 % mod ≤ 10 %). Gameplay-effekten kan ikke måles, så hævningen er ren opfattet værdi.
9. **Beslutning 26–30:** konkrete værdier står i §7.

---

## 1. Hvad der er lukket (huller fra opgaven)

| Hul | Lukket med | Resultat |
|---|---|---|
| R7 ikke simuleret | `Lr7off` mod `L`, 10–20 seeds, gratis og whale (§3.3) | Ingen målbar kanal med E7-lås; R7 anbefales som garanti |
| Centerets divisionslås, betalt af optjent | Niveau k kræver bedste div ≤ 21−2k; ME-pris låst ved oplåsning; betalt-først-regnskab | Centerniveau ens for gratis og whale (median 8 ved t300); 0 gæld |
| Begrænset køb mod E1 | `Lbuy` × 4 strategier + whale (§4.1) | Titler uændrede; ingen loft-omgåelse |
| Hele pakken samlet | `launch-lib.ts` (én loop) | §3–§5 |
| Kombineret migration (alder + E1-indfasning) | Syntetiske RC+V2-saves ved t5/40/100/400/1000, indfasning 10 mod 0 sæsoner, ringe til og fra (§4.4) | 0 gæld; indfasning 10 holder opkrævet løn ≤ 0,69 ME mod 2,5–4,3 ME |
| 20 seeds til portene | Gates (L, LB10, Lnr) × gratis, 179 kr., dolphin og whale; RC+V2 som reference | §3 |

---

## 2. Metode og tilnærmelser

### 2.1 Model [G]
Én integreret simulator (`simulations/launch-lib.ts`) lægger hele lanceringspakken oven på den **uændrede** RC 1.2.0-motor. Motoren er kun læst; alt sker i sim-kode via `economy-lib`, `plan-age-lib` og `plan-div1-lib`.

Grundenheder: ét skridt er 5 minutters aktiv tid, og 12 kampdage er én sæson, svarende til ca. 1 aktiv time. ME er det gennemsnitlige netto for de seneste 12 **liga**-kampdage.

| Byggesten | Sådan er den modelleret | Genbrugt fra |
|---|---|---|
| Alder, klubår, positioner, behovsstyret rekruttering, overgangsgruppe, værdikurve, salg, afgangsgebyr | Model A + K3-stjernetræning ([1,04, 1,02, 1, 0,98, 0,95]); klubår slutter ved seniorsæsonens slut (beslutning 30) | `plan-age-lib.ts` uændret |
| Rekrutteringscenter | Niveau k kræver bedste division ≤ 21−2k; pris 0,5 ME × 1,6^(k−1) med ME **ved oplåsning**; betales kun af optjent indtægt (samme regnskab som R7) | ny |
| E1-lønbudget | Markedsløn k·mm·1,08^(L−100) pr. senior pr. ligakampdag; loft = andel × ME. Over loftet blokeres seniortræning i UI, ellers refunderes overskridelsen ("kan ikke trykke"). Aktiv fra første fulde ME-vindue; indfases efter migration | ny (formel fra 02 E1) |
| Stadionringe + R7 | Pris `2e4 × mm(bedste div) × vækst^k`; +gevinst pr. ring på hele tribunen inkl. service. Vedligehold pr. kampdag skaleres med mm/mm_bygget og går aldrig under 0. **R7:** Club Cash føres i et "betalt-først"-regnskab og kan aldrig betale en ring | ny (02 E2, 03 R1–R7) |
| Byggefond | Skyder på 0 % eller 20 % af positivt kampdagsnetto, som lægges til side til næste ring eller centerniveau | ny |
| Seniorpokal | Båndet lodtrækning: spilleren + 3 klubber fra hvert af 5 bånd à 4 divisioner, i alt 16 hold. Runder efter ligarunde 3/6/9/12; lavest rangerede klub har hjemmebane. Kamp = ligaformlens styrkeforhold opløftet i γ. Præmier i ME | ny + `launch-cup.ts` (Monte Carlo af formatet) |
| Div 1 V2 | Rivaler + playoff. Div 2's nr. 2 møder den næstsvageste Div 1-rival; Div 1's nr. 6 forsvarer pladsen mod en Div 2-klub | `plan-div1-lib.ts` |
| E4/E8/E7 | Sponsorkontrakt pr. bånd [0,25; 0,5; 0,75; 1; 1,5] ME + 0,5 ME for top 3. Pakkeværdien er låst til passivt netto via motorens egen shopfunktion. Empire er 340 eller 400 min | `economy-lib` |
| Annoncer | Interstitial: højst én efter hver 2. seniorkamp. Lanceringsreglen springer de første 12 kampe og store øjeblikke over (runde 12, pokalrunde i live-pokal) og har et dagsloft på 15. Rewarded: maks. 1 pr. rullende 24 t (§5.4) | konstanter fra `components/adPolicy.ts` |
| Sessioner | Casual 3×5 min/dag; regular 3×20; meget aktiv 2×90; weekend (10 min på hverdage, 2×60 i weekenden); pause/comeback (30 dages pause fra dag 14); nonstop. Offline afregnes med motorens `reconcile` (loft 2 t) ved sessionsstart | `economy-lib` |
| Betaling | Gratis; 179 kr. (én Empire ved start); dolphin (Elite hver 10. aktive time); whale (Empire hver aktive time) | ny |
| Strategier | Balanceret (BAL), Talentfabrik (TF), Storklub (SK), Handelsklub (HK), Auto (ingen salg), Naiv (sælger for tidligt, køber dyrest, ignorerer loftet) og en variant med begrænset køb | ny |

Stresstest-chok, som rammer 10 seeds ved t30 (≈ Div 4–10) og t120 (≈ Div 1):
- oversalg (behold kun de 8 dårligste seniorer);
- overbyggede ringe (al kasse i ringe, fond 90 % i 30 t);
- maks. løn og derefter tvungen nedrykning;
- 0 målmænd.

### 2.2 Tilnærmelser [A]
1. **Autopiloten er spilleren.** Strategien træner, bygger, rekrutterer og sælger deterministisk hvert 5. minut. Rigtige spillere er både dårligere (fejl) og bedre (timing). Naiv-strategien og stresstestene dækker den nedre kant.
2. **Pokalkampe er styrkeforhold^γ, ikke den fulde kampmotor.** γ = 0,35 er kalibreret i `launch-cup.ts`.
3. **Positioner er modelleret som skalering af modstanderstyrken.** Det er eksakt ækvivalent med S_pos i plan-alder.
4. **"Venteandel" er et pessimistisk mål.** Den måler andelen af aktive 5-min-skridt uden træning, bygning, ring eller centerniveau. Taktik, overblik, pokalkampe og historie tæller ikke som handling.
5. **Milepæle omfatter:** første liga, oprykning, ny bedste division, ring, centerniveau, rekordindtægt, 4–5★-talent, stort salg, pokalfinale/-titel, sensation, playoff, podie, titel og legende (kun 4–5★ med ≥ 10 seniorsæsoner).
6. **Migration:** syntetiske gamle saves laves som en RC+V2-kørsel til tidspunkt t og skiftes derefter til lancering:
   - `migrateMeta`: veteraner skånes for tilbagegang i første klubår;
   - centerniveauer låses op til nuværende ME;
   - E1 indfases over 10 sæsoner (variant 0 = med det samme).
7. **Ingen churn-model.** Fastholdelse er vurderet ud fra fun-proxyer, ikke målt.
8. **Træningsudgifter er ikke sporet særskilt.** De er under 0,1 % af den optjente indtægt i Div 1. Kategorien `e1Refund` er autopilot-churn (træn og refundér) og indgår ikke i udgifterne.
9. **Betalende kørsler har samme seeds som gratis**, men andre RNG-forløb. Forskelle på 1–5 t i Div 1-tid er seed-støj (G4-spænd).

### 2.3 Kørselsomfang og køretid [G]

| Matrix | Kørsler | Seeds | Horisont | CPU-tid |
|---|---|---|---|---|
| sweep (ringe × loft × fond) | 100 | 5 | 500 t | 1,6 t |
| sweep2 (mange små ringe, kandidater) | 25 | 5 | 500 t | 0,4 t |
| gates (A, ringe fra, RC+V2, E400, R7 fra) | 240 | 20 (R7 fra: 10) | gratis 1.000 t, betalende 300 t, RC 500 t | 5,0 t |
| gatesB (anbefalet B + B9) | 100 | 20 | 1.000 / 300 t | 2,2 t |
| strat (6 strategier + begrænset køb) | 100 | 10 | 500 / 300 t | 2,1 t |
| profiles (6 profiler + betaling) | 74 | 10 / 6 | 500 / 250 t | 1,1 t |
| stress (4 chok × 2 tidspunkter) | 90 | 10 | chok + 120 t | 0,5 t |
| migration (5 punkter × indfasning × ringe) | 60 | 3 | punkt + 60 t | 0,5 t |
| extra (pokal γ, sensationsbonus, uden pokal, uden E1, rewarded) | 54 | 6 | 250 / 500 t | 0,6 t |
| **I alt** | **843** | | **364.640 t** | **≈ 14 CPU-t, ≈ 3,5 t vægur på 4 kerner** |

Hastighed: ca. 0,12–0,14 s pr. simuleret aktiv time. Kørslerne er deterministiske: samme seed og konfiguration giver identisk output, og sweep2's dubletter matcher sweep 1:1.

---

## 3. Resultater: porte, kalibrering, R7 og Empire

### 3.1 Kalibrering af ringe, lønloft og byggefond (BAL, gratis, regular, 500 t, 5 seeds) [G]

| Variant | Titler/D1-sæson | Nedrykn./D1-sæson | D1-andel post | D1-andel t200–500 | Styrke t500 | Ringe t500 |
|---|---|---|---|---|---|---|
| Beslutning 28 som skrevet: +15 %, ×1,9, 12 ringe | 17,9 % | 7,3 % | 85,2 % | 84,0 % | 126,1 | 12 |
| +12 %, ×1,9 | 16,1 % | 8,5 % | 75,6 % | 79,3 % | 123,1 | 12 |
| +10 %, ×1,9 | 13,7 % | 10,4 % | 72,8 % | 77,0 % | 120,5 | 12 |
| +10 %, ×2,2 (A) | 12,2 % | 12,5 % | 65,7 % | 69,3 % | 119,5 | 10 |
| **+10 %, ×2,5 (B)** | **10,4 %** | **13,5 %** | **66,1 %** | **66,7 %** | **118,5** | **9** |
| +8 %, ×2,5 | 11,3 % | 12,8 % | 66,2 % | 70,0 % | 116,5 | 9 |
| 24 × +5 %, ×1,45 | 12,2 % | 11,2 % | 71,2 % | 72,7 % | 119,6 | 20 |
| 20 × +6 %, ×1,6 | 14,2 % | 11,1 % | 68,9 % | 70,3 % | 118,5 | 16 |
| Lønloft 35 / 45 / 50 % (gamle ringe) | 16,8 / 18,2 / 19,5 % | 9,3 / 6,8 / 6,9 % | 76,5 / 85,7 / 84,8 % | – | 124,5–128,7 | 12 |
| Lønloft 35 / 40 / 45 / 50 %, ringe FRA | 5,0 / 7,7 / 7,2 / 9,0 % | 23,5 / 21,6 / 19,6 / 17,5 % | 39–54 % | – | 107–112 | 0 |
| Byggefond 20 % (gamle ringe) | 16,4 % | 7,3 % | 84,3 % | 86,7 % | 125,4 | 12 |

Fælles for alle varianter: Div 1 nås ved 38–46 t og der er 0 gældstrin.

**Læsning:**
- Ringeffekten styrer titler og Div 1-andel. Prisvæksten styrer, hvor mange ringe der nås.
- Mange små ringe giver ikke bedre balance, men flere milepæle.
- Lønloftet alene kan ikke bære D1 uden ringe: selv 50 % giver nedrykning 17,5 % (RC: 12,8 %).
- Byggefonden ændrer intet målbart.

### 3.2 Portene (20 seeds; gratis 1.000 t, betalende 300 t) [G]

Reference RC 1.2.0 + V2 (20 seeds, 500 t): Div 1 35,8 t, titler 12,2 %, nedrykning 12,8 %, D1-andel post 65,1 %.

| Port | Krav | A (+10 %, ×2,2, 12) | **B (+10 %, ×2,5, 10)** | Ringe FRA |
|---|---|---|---|---|
| G1 | 179 kr. fremrykker ligastart ≤ 50 % / Div 10 ≤ 20 % | ✅ (ingen fremrykning målt) | ✅ | ✅ |
| G2 | Div 1 betalende ≤ 10 % før gratis | ✅ gratis 41,0, dolphin 45,5, whale 41,5 t | ✅ 40,5 / 44,5 / 40,0 t (+1,3 %) | ✅ |
| G3 | Købt/tjent t60 ≤ 1 % / ≤ 10 % | ✅ 0,1 % / 2,8 % | ✅ 0,1 % / 2,6 % | ✅ 0,1 % / 2,9 % |
| G4 | Seed-spænd overlapper | ✅ 35,7–69,0 mod 29,0–65,0 t | ✅ 35,7–69,0 mod 29,0–77,1 t | ✅ |
| G5 | Ingen gældsfælde | ✅ 0 trin | ✅ 0 trin | ✅ |
| G6 | Titelgap ≤ +1 pp / ≤ +3 pp | ✅ +0,2 / +0,4 pp | ✅ +0,4 / +0,2 pp | ✅ −1,0 / −0,9 pp |
| G7 | Whale-nedrykning ≥ gratis − 3 pp | ✅ 13,1 mod 12,7 % | ✅ 13,3 mod 13,2 % | ✅ |
| E6 | Div 1 28–45 t · D1-andel t200–1000 ≤ 70 % · whale-styrke ≤ +5 % · 0 gæld | ❌ andel 74,9 % | ⚠️ **andel 71,1 %** (B9 med 9 ringe: 70,2 %); Div 1 40,5 t; whale +0,2 % | ✅ 44,4 % |
| D1 | Titler 8–15 % · andel post ≥ 55 % · nedrykning ≤ RC + 2 pp | ✅ 13,0 % / 72,6 % / 12,7 % | ✅ **12,2 % / 69,0 % / 13,2 %** | ❌ 6,9 % / 44,1 % / 20,7 % |
| Annoncer | Interstitials ≤ RC | ✅ 4,97 mod 5,97 /t | ✅ | ✅ |
| Alder | ≤ 0,5 tabt/klubår · 0 multiblok | ✅ 0,45 · 0 | ✅ 0,45 · 0 | ✅ 0,46 · 0 |

Seed-spænd for B: Div 1 35,7–69,0 t og titler pr. seed 7,5–12,6 %.

**E6 og D1 trækker i hver sin retning.** D1 kræver en Div 1-andel efter første Div 1 på ≥ 55 %, og E6 kræver en Div 1-andel i t200–1000 på ≤ 70 %. Det giver et smalt vindue, og RC selv ligger på 65 %. B rammer midten for D1 og ligger 1 pp over E6-grænsen, hvilket er inden for seed-støjen.

### 3.3 R7, Empire 340 → 400 og betalingens værdi (300 t, 20 seeds; R7 fra: 10 seeds) [G]

| Gruppe | Ligastart (t) | Div 10 (t) | Div 1 (t) | Styrke t300 | Ringe t300 | Titler t0–300 | Købt/tjent t60 | DKK |
|---|---|---|---|---|---|---|---|---|
| A gratis | 5,1 | 19,0 | 41,0 | 117,9 | 9 | 11,0 % | 0 % | 0 |
| A whale | 5,6 | 20,0 | 41,5 | 117,6 | 9 | 11,4 % | 2,8 % | 53.700 |
| B gratis | 5,1 | 19,0 | 40,5 | 116,6 | 8 | 10,4 % | 0 % | 0 |
| B whale | 5,6 | 19,5 | 40,0 | 116,8 | 8 | 10,6 % | 2,6 % | 53.700 |
| A whale, Empire 400 | 5,6 | 20,0 | 43,4 | 117,5 | 9 | 11,0 % | 3,4 % | 53.700 |
| A 179 kr. | 6,1 | 20,5 | 47,0 | 117,8 | 9 | 11,6 % | 0 % | 179 |
| A 179 kr., Empire 400 | 5,6 | 19,5 | 45,5 | 117,7 | 9 | 11,7 % | 0 % | 179 |
| R7 FRA gratis | 5,6 | 18,5 | 40,5 | 117,7 | 9 | 10,6 % | 0 % | 0 |
| R7 FRA whale | 5,6 | 19,0 | 44,5 | 117,4 | 9 | 11,4 % | 2,9 % | 53.700 |

**Læsning:**
- E7-låsen gør hver pakke til nogle få minutters passiv indtjening. Det er 2–3 % af det optjente for en whale og forsvinder i aktiv kampindtægt (72–80 % af al indtægt).
- Hverken R7, Empire 400 eller whale-betaling flytter styrke eller titler målbart. Betaling er "forspring, aldrig garanti", men forspringet er i praksis **usynligt** (179 kr. og gratis ligger inden for samme seed-støj).

---

## 4. Resultater: økonomi, strategier, profiler, stress og migration

### 4.1 Økonomi (A gratis, BAL, regular, 20 seeds; B afviger kun sent) [G]

**Indtægter, andel af optjent:**
- kampnetto 72–80 %;
- E4-sponsor 7–11 %;
- pokal 6,2–6,3 % (præmie 5 %, gate 1,5–2,4 %);
- offline 2–9 % (højest tidligt);
- passiv 0,5–6 %;
- salg 1,3–1,7 %;
- rewarded (10 min reference) 0,1–0,2 %.

**Udgifter, andel af optjent:**
- E1-løn ≈ 33 % (fra t50);
- ringe 30–37 % (B: 28–44 %);
- vedligehold 0,3 % ved t100, stigende til 9,4 % ved t1000;
- center under 1 %;
- pokalens kampdagsomkostning 0,4 %.

| t | Division | Kasse | Optjent/t | ME | Ringe (B) | Center | Styrke | Lønsum/ME | Træning blokeret |
|---|---|---|---|---|---|---|---|---|---|
| 10 | 16 | 2,9k | 50k | 1,0k | 1 | 2 | 60 | 0,49 | 30 % |
| 25 | 6,5 | 328k | 1,4 mio | 151k | 1 | 5 | 79 | 0,29 | 15 % |
| 50 | 2 | 7,6 mio | 14,9 mio | 1,1 mio | 2 | 8 | 106 | 0,39 | 19 % |
| 100 | 2 | 524 mio | 34 mio | 2,4 mio | 4–6 | 8 | 114 | 0,38 | 25 % |
| 250 | 1 | 2,9 mia | 45 mio | 3,2 mio | 8 | 8 | 118 | 0,38 | 24 % |
| 1000 | 1 | 17–18 mia | 55 mio | 3,9 mio | 10 | 8 | 119–120 | 0,38 | 21 % |

Tid pr. bedste division (median, 10–90 %):
- Div 20 → 6 t (4–9 t)
- Div 15 → 11,5 t
- Div 10 → 19 t (16–25 t)
- Div 5 → 26 t
- Div 2 → 36 t
- **Div 1 → 41 t (37–53 t)**

**Øvrige nøgletal:**
- Div 1-andel efter første Div 1: 69–73 %.
- Gratis titler 12–13 % pr. Div 1-sæson, dvs. ca. 85–90 titler pr. 1.000 t. Det er højt i absolutte tal, men passer med RC.
- Spillere tabt uden værdi: 0,45 pr. klubår, heraf 4–5★ ca. 0,14.
- Transfer udgør 1,7 % af den optjente indtægt.
- 0 gæld, og sikkerhedsreglen "kampdagsomkostning aldrig under 0" blev ikke udløst (median 0).

### 4.2 Strategier (A, gratis, regular, 500 t, 10 seeds) [G]

| Strategi | Div 1 (t) | Titler | D1-andel post | Styrke t500 | Transferandel | Tabt/klubår | Køb | Venteandel | Beslutn./t | Kasse t500 |
|---|---|---|---|---|---|---|---|---|---|---|
| Balanceret | 40,5 (35,7–53) | 11,9 % | 72,5 % | 119,1 | 1,7 % | 0,45 | 0 | 73,4 % | 2,64 | 8,7 mia |
| Auto (ingen salg) | 46,5 | 10,8 % | 66,1 % | 117,5 | 1,6 % | 0,36 | 0 | 67,9 % | 1,58 | 5,5 mia |
| Talentfabrik | 43,0 | 11,8 % | 67,6 % | 118,7 | 2,0 % | **0,52** | 0 | 68,0 % | 3,21 | 8,4 mia |
| Storklub | 40,5 | 11,6 % | 68,3 % | 116,8 | 1,6 % | 0,35 | 0 | 69,7 % | 2,03 | 3,9 mia |
| **Handelsklub** | **69,5 (54–102)** | **7,4 %** | **38,0 %** | **91,8** | 5,6 % | 0,52 | 0 | 62,5 % | 3,43 | 0,35 mia |
| Naiv/fejlbehæftet | 43,0 (40–75) | 8,9 % | 60,3 % | 114,8 | 4,0 % | 0,42 | 0 | 58,4 % | 2,49 | 5,4 mia |
| + begrænset køb: BAL | 38,5 | 12,1 % | 69,2 % | 119,2 | 1,8 % | 0,45 | 3 | 68,6 % | 2,96 | 8,3 mia |
| + begrænset køb: TF | 44,0 | 11,9 % | 69,1 % | 118,7 | 2,0 % | **0,65** | 0 | 68,0 % | 3,19 | 8,2 mia |
| + begrænset køb: SK | **34,5** (26–52) | 11,1 % | 64,3 % | 116,2 | 1,7 % | 0,39 | 254 | 69,6 % | 4,47 | 3,4 mia |
| + begrænset køb: HK | 62,0 | 10,1 % | 49,5 % | 102,3 | 4,8 % | 0,53 | 282 | 66,0 % | 4,57 | 0,6 mia |

Begrænset køb med whale (300 t): 2,5 køb pr. kørsel og titler 11,4 %, det samme som gratis. Begrænset køb er derfor **sikkert mod E1**.

**Læsning:**
- Fire af seks strategier ender inden for ±1 pp i titler. Strategierne giver forskellige rejser (Storklub med køb er hurtigst), men ingen dominerer.
- **Handelsklub er domineret.** Den sælger styrke for 5,6 % af indtægten og bliver en jojo-klub i Div 1–3 med styrke ca. 90.
- **Naiv har konsekvenser** (titler −3 pp, en seed når Div 1 ved 75 t), men falder aldrig i gæld eller blindgyde.
- **Talentfabrik bryder alderens ≤ 0,5 tabt/klubår** (0,52; med køb 0,65), fordi den bevidst producerer flere talenter end overgangsgruppen kan rumme.

### 4.3 Spillerprofiler (A, BAL, 500 aktive t, 10 seeds) [G]

| Profil | Div 1 (aktive t) | Div 1 (kalenderdage) | Titler | Offline-andel | Interstitials/t | Venteandel | Længste venten (min) | Sessioner m. handling | Maks. tørre sessioner i træk | Beslutn./t |
|---|---|---|---|---|---|---|---|---|---|---|
| Regular (3×20 min) | 40,5 | 41 | 11,9 % | 2,3 % | 4,97 | 73,4 % | 110 | 53 % | 5 | 2,64 |
| **Casual (3×5 min)** | 45,5 | **182** | 11,5 % | 10,3 % | 4,94 | 69,0 % | 115 | **31 %** | **34** | 3,10 |
| Meget aktiv (2×90) | 40,5 | 14 | 12,3 % | 0,5 % | 4,93 | 69,1 % | 55 | 100 % | 1 | 2,92 |
| Weekend | 41,0 | 59 | 12,2 % | 1,4 % | 4,94 | 68,8 % | 83 | 67 % | 5 | 2,93 |
| Pause og comeback (30 dage) | 40,0 | 70 | 12,2 % | 2,3 % | 4,94 | 68,9 % | 55 | 57 % | 5 | 3,00 |
| Nonstop | 44,6 | 2 | 12,8 % | – | 0,63 (dagsloft) | 68,7 % | 55 | 57 % | 5 | 2,93 |

Betaling pr. profil (250 t, 6 seeds), titler 10,8–11,8 % og købt/tjent ≤ 2,4 %:
- Div 1-tid: casual dolphin 37,5 t, casual whale 49,5 t, aktiv dolphin 38,5 t, aktiv whale 37,0 t.
- Styrke: 115,8–117,8.

Ingen profil får et betalingsforspring.

### 4.4 Stresstest og blindgyder (A, BAL, gratis, 10 seeds) [G]

| Scenarie | Division før | Værste division efter | Tilbage i division (t), median / maks. | Indtægt ≥ 90 % (t) | Gæld | Længste venten efter |
|---|---|---|---|---|---|---|
| Oversalg @30 | 4 | 4 | 0 / 3 | 2 | 0 | 55 min |
| Oversalg @120 | 1 | 3 | 3 / 24 | 5 | 0 | 55 min |
| Overbyggede ringe @30 | 4 | 4 | 0 / 3 | 2 | 0 | 55 min |
| Overbyggede ringe @120 | 1 | 3 | 5 / 14 | 2 | 0 | 55 min |
| Maks. løn + nedrykning @30 | 4 | 6 | 3 / 6 | 3 | 0 | 55 min |
| Maks. løn + nedrykning @120 | 1 | 3,5 | 5 / 14 | 7 | 0 | 55 min |
| 0 målmænd @30 | 4 | 4 | 0 / 6 | 2 | 0 | 55 min |
| 0 målmænd @120 | 1 | 2 | 2,5 / 10 | 2,5 | 0 | 55 min |

**Ingen økonomisk blindgyde [G].** Alle 80 chok-kørsler kommer tilbage til deres division, de fleste inden for 5 aktive timer og højst 24 t. Ingen kørsel får gæld eller mister ligaadgangen.

Mekanismerne bag:
- E1 frigiver budget, når spillere sælges eller stopper.
- Vedligehold skaleres ned efter nedrykning og går aldrig under 0.
- Rekruttering og overgangsgruppe fylder hullerne.

Modgangen kan mærkes, og den kan rettes op. Det svarer til princippet "kunne begå fejl … men rette op".

### 4.5 Kombineret migration (RC 1.2.0-save → lancering; 3 seeds; 60 t efter) [G]

| Punkt | Division / styrke før | Fuld lønsum/ME ved migration | Opkrævet løn/ME (maks. 3 sæsoner): indfasning 10 / 0 | Fraskrevet (0-indfasning) | Tabt u. værdi (60 t) | Division / styrke efter (L, indfasning 10) | Gæld |
|---|---|---|---|---|---|---|---|
| t5 | 20 / 41 | 5,5 | 0,69 / 3,44 | 0 | 18–23 | 2 / 109 | 0 |
| t40 | 2 / 111 | 2,8 | 0,39 / 2,83 | 8,1 mio | 20–24 | 1 / 114 | 0 |
| t100 | 1 / 110 | 2,6 | 0,38 / 2,58 | 12,9 mio | 20–23 | 2 / 117 | 0 |
| t400 | 1 / 112 | 2,5 | 0,31 / 2,48 | 6,1 mio | 22–30 | 1 / 115 | 0 |
| t1000 | 1 / 120 | 4,3 | 0,60 / 4,28 | 39 mio | 20–25 | 1 / 116 | 0 |

Med ringe FRA ender styrken efter 60 t på 104–108 i stedet for 109–117.

**Læsning:**
- Gamle saves har en lønsum på **2,5–5,5 × ME**, langt over loftet på 0,4. Uden indfasning opkræves det fulde beløb, og sikkerhedsreglen skal fraskrive 6–39 mio.: sæsoner med underskud lige efter opdateringen.
- **Med 10 sæsoners indfasning går opkrævningen aldrig over 0,69 ME**, og der fraskrives intet.
- Begge varianter har 0 gæld, 0 multiblok og ca. 0,4 tabt pr. klubår. Styrken er tilbage på niveau inden for 60 t.

---

## 5. Pokalen og annoncerne

### 5.1 Format-Monte Carlo (`launch-cup.ts`, 20.000 sæsoner pr. celle) [G]
**Ligaformlen (γ = 1) dur ikke til pokalen.** En Div 20-klub vinder aldrig, og vinderen kommer fra top-båndet i 95 % af sæsonerne.

**Offset-formatet (alle møder jævnbyrdige) fjerner styrkens betydning.** En Div 20-klub vinder 4–15 % af pokalerne. Det bryder "sportslig styrke skal have reel betydning".

| γ | Underdog vinder ved 4 div. forskel | 8 div. | 12 div. | 19 div. | Div 20-spiller: R16-sejr | Div 1-spiller: titel |
|---|---|---|---|---|---|---|
| 1 | 8,8 % | 0,4 % | 0,2 % | 0,1 % | 7 % | 44 % |
| 0,5 | 24,7 % | 8,7 % | 2,0 % | 0,3 % | 13 % | 33 % |
| **0,35** | **30,5 %** | **16,9 %** | **7,9 %** | **1,0 %** | **18 %** | **28 %** |
| 0,25 | 34,7 % | 24,5 % | 15,1 % | 5,5 % | 23 % | 24 % |

### 5.2 Pokalen i den fulde økonomi (A, gratis, 1.000 t, 20 seeds) [G]

| Spillerens bånd | Sejr pr. kamp | Finale pr. sæson | Titel pr. sæson | Sensationer pr. sæson |
|---|---|---|---|---|
| Div 20–16 | 32,6 % | 1,7 % | 0 % | 0,27 |
| Div 15–11 | 40,6 % | 5,2 % | 0,7 % | 0,27 |
| Div 10–6 | 63,2 % | 24,5 % | 10,8 % | 0,42 |
| Div 5–2 | 73,7 % | 41,1 % | 25,5 % | – |
| Div 1 | 74,0 % | 41,8 % | 26,2 % | – |

Underdog vinder (alle kampe, inkl. AI): 39,8 / 26,2 / 14,1 / 5,1 % ved divisionsforskel 1–3 / 4–7 / 8–11 / 12+. Vinderens bånd fra top til bund: 81 / 16 / 3 / 0,4 / 0 %. **Styrke betyder stadig noget, og sensationer sker.**

Varianter (6 seeds, 500 t):

| Variant | Div 1 (t) | Titler | D1-andel post | Pokaltitel/sæson | Pokal netto | Underdog 1–3 / 4–7 / 8–11 / 12+ |
|---|---|---|---|---|---|---|
| γ 0,35 (reference) | 40,5 | 12,3 % | 72,8 % | 25,3 % | 6,4 % | 40 / 26 / 15 / 5 % |
| γ 0,25 | 44,0 | 11,5 % | 70,6 % | 21,6 % | 5,6 % | 42 / 32 / 20 / 12 % |
| γ 0,5 | 48,0 | 12,3 % | 68,3 % | 28,8 % | 7,1 % | 37 / 19 / 6 / 1 % |
| + sensationsbonus 0,5 ME × båndforskel | 42,0 | 11,9 % | 65,4 % | 24,9 % | 6,2 % | 40 / 26 / 14 / 6 % |
| Uden pokal | 50,5 | 12,8 % | 69,7 % | – | 0 % | – |

Pokalen ændrer ikke ligabalancen: titlerne ligger på 11,5–12,8 % i alle varianter. Den forkorter rejsen med ca. 10 t, fordi præmier og gate kommer tidligt (6 seeds, derfor usikkert). Sensationsbonussen er balanceneutral.

### 5.3 Anbefalet endeligt pokalformat og præmier [R] ⚠Ø
- **Format:**
  - 16 hold: spillerens klub + 3 klubber fra hvert af 5 bånd à 4 divisioner;
  - lodtrækningen gemmes ved sæsonstart;
  - runder efter ligarunde 3/6/9/12 i samme kampdag;
  - lavest rangerede klub har hjemmebane;
  - ingen ekstra reklamer.
- **Kampudfald:** ligaformlens styrkeforhold med **γ = 0,35**. Hvis ejeren vil gøre sensationer sjældnere og styrke vigtigere, er γ = 0,5 grænsen: ved forskel på 8 divisioner falder sensationen så til 9 %.
- **Præmier, i ME, gemt før visning:**
  - **0,3 pr. vundet runde**;
  - **+0,6 for titlen**;
  - hjemmekamp: **gate 0,4** og **kampdagsomkostning 0,1**;
  - **sensationsbonus 0,5 ME × båndforskel** ved sejr over et højere bånd. Bonussen er balanceneutral og gør sensationen til en mærkbar milepæl.
- **Effekt:** netto ca. 6 % af den optjente indtægt i alle faser.
- **Risiko:** en Div 1-klub vinder ca. hver 4. pokal (26 % pr. sæson), så for topklubber kan pokalen blive rutine. Det er en konsekvens af formatet med kun 3 andre topbåndsklubber, ikke af γ.

### 5.4 Annoncer og rewarded [G/R]
- **Interstitials:** 4,94–4,97 pr. aktiv time mod RC-reglens 5,93–5,97 for alle profiler. Grunden er, at lanceringsreglen springer de første 12 kampe og store øjeblikke over. Nonstop rammer dagsloftet (0,63/t). ✅
- **Rewarded, "10 min relevant indtægt", afhænger helt af definitionen:**

| Definition | Rewarded-andel af optjent t250 (casual / regular) | Div 1 (t) | Titler |
|---|---|---|---|
| 10 min passiv referencesats (RC-shop) | 0,3 % / 0,1 % | 45,5 / 40,5 | 11,4 / 10,1 % |
| **0,5 ME (≈ ½ ligakampdag ≈ 2,5 aktive min)** | **10,9 % / 3,2 %** | 49,5 / 42,3 | 13,0 / 10,5 % |
| 2 ME (≈ 10 aktive min) | 32,9 % / 11,7 % | 41,0 / 42,3 | 11,1 / 10,9 % |

**[R]** Rewarded = **0,5 ME, maks. 1 pr. rullende 24 t**.
- 10 min passiv sats er usynlig (0,1 %), så annoncen har ingen værdi for spilleren.
- 2 ME svarer til en tredjedel af en casuals indtægt, og så bliver annoncen den vigtigste "handling" for casual.
- 0,5 ME er mærkbar for casual, men flytter hverken Div 1 eller titler.

---

## 6. Sjov-proxyer, rejsefortælling og fundne problemer

### 6.1 Sjov-proxyer: dom (A gratis, 1.000 t, 20 seeds; RC+V2 som reference) [G]

| Proxy | Lancering | RC 1.2.0 + V2 | Dom |
|---|---|---|---|
| Milepæle pr. time | 2,20 | 0,59 | ✅ |
| Milepælshul, median / maks. (rejsen Div 20 → 1) | 0,25 / 4,7 t (værste 8,5 t) | 0,33 / 5,8 t | ✅ |
| Milepælshul efter Div 1, median / maks. | 0,25 / 5,7 t (værste 12 t) | 2 / 18 t | ✅ |
| Variation (entropi pr. 10 t) | 2,62 bit (7,5 begivenhedstyper) | 1,25 bit | ✅ |
| Beslutninger pr. time | 2,64 | 0,48 | ✅ |
| Administration (påkrævede handlinger pr. time) | 1,84 | – | ✅ lav |
| Følt fremgang (vækst i indtægt pr. time) | ×25 (10–25 t), ×11 (25–50), ×2,4 (50–100), ×1,3 (100–250), ×1,1 (250–1.000) | ×10 / ×8,7 / ×1,35 / ×1,05 | ✅ tidligt, ⚠️ plateau efter 250 t |
| Modgang | 79 nedrykninger pr. 1.000 t (jojo Div 1/2), genopretning median 2,5 t (maks. 27); indtægtsdyk > 30 %: 8–9, genopretning 4 t | 43 nedrykninger | ✅ modgang uden fælde |
| Tvungen venten: andel af aktive skridt uden købbar forbedring | **73 %** (fra Div 5; i Div 20–6 kun 0–21 %); heraf mål i sigte (næste ring) 63–73 %; længste stræk 83 min (værste 115) | 0 % | ⚠️ **brud** |
| Sessioner med mindst én meningsfuld handling | regular 53 %, casual **31 %** (maks. 34 tørre i træk), aktiv 100 % | 100 % | ⚠️ casual |
| Blindgyder | 0 i 843 kørsler, inkl. 80 chok | – | ✅ |

### 6.2 Hvad der er nyt i hvert bånd (≥ halvdelen af seeds) [G]

| Bånd | Timer i båndet | Milepæle/t | Længste hul | Venteandel | Beslutn./t | Nyt |
|---|---|---|---|---|---|---|
| Div 20–16 | 10,5 | 2,9 | 4,5 t | 21 % | 3,5 | oplåsninger, første liga, oprykning, rekord, første pokal og exit, 4–5★-talent, **første ring**, sensation, centerniveau |
| Div 15–11 | 7,5 | 2,9 | 1,0 t | 0 % | 7,4 | **stort salg** (værdikurven betaler sig) |
| Div 10–6 | 6,0 | 3,4 | 0,9 t | 0 % | 9,7 | **legender** og pokalfinaler |
| Div 5–2 | ca. 15 t første gang (278 t inkl. senere jojo) | 1,3 | 4,8 t | 75 % | 1,4 | **første nedrykning** (modgang), pokaltitel |
| Div 1 | 693 af 1.000 t | 2,2 | 4,0 t | 75 % | 1,1 | playoff, podie, **titel** |

### 6.3 Rejsen pr. profil (B; kalenderdage = aktive timer omregnet pr. profil) [G/A]
- **Regular (1 t/dag):**
  - Dag 1–10: Div 20–16, alle oplåsninger, første ring og første pokalsensation.
  - Dag 10–26: Div 15–5, med det første store salg og de første legender. Mest intense fase: 7–10 beslutninger/t og 0 % venten.
  - Dag 26–41: Div 4–2, den første nedrykning og pokaltitlen inden for rækkevidde.
  - Fra dag 41: Div 1. Titel i ca. hver 8. sæson, en ny ring hver 25.–250. time og jojo mod Div 2.
- **Casual (15 min/dag):**
  - Samme rejse, men 4× længere i kalenderen: Div 10 efter ca. 76 dage og Div 1 efter **ca. 6 måneder** (182 dage).
  - Offline betaler 10 % af indtægten.
  - Fra Div 5 er 69 % af sessionerne tørre. Den største risiko er en casual, som kommer tilbage i 5 minutter og intet kan gøre i op til 34 sessioner i træk (≈ 11 dage).
- **Meget aktiv (3 t/dag):**
  - Div 1 på 14 dage.
  - Hver session har en handling, men 69 % af skridtene er venten. Tempoet er bestemt af kampdage, ikke af penge.
- **Weekend (≈ 0,7 t/dag):** Div 1 på ca. 2 måneder; 67 % af sessionerne har en handling.
- **Pause og comeback:** efter 30 dages pause er klubben uændret. Der er ingen aldring offline, og offline-loftet er 2 t. Pausen er altså ufarlig, og Div 1 nås efter 70 kalenderdage med samme aktive tid. Ingen "straf" for at komme tilbage.

### 6.4 Problemer og forslag til tuning [R]

| # | Problem | Evidens | Forslag (kun tuning af besluttede mekanikker, ingen nye idéer) |
|---|---|---|---|
| P1 | **Lønloftets tomgang:** fra Div 5 kan 73 % af de aktive skridt ikke bruge penge; kassen når 17–18 mia ved t1000 | Uden E1 2,9 % venten, men titler 25,8 % og Div 1-andel 90 %; RC 0 % | (a) **Blødt loft** ⚠Ø: over loftet koster seniortræning løn × 3 i stedet for at blive blokeret. Pengene får igen betydning, mens balancen holdes. *Skal simuleres før L3.* (b) Vis ringopsparingen som mål: med ringe TIL har 63–73 % af ventetiden et synligt mål, med ringe FRA 0,2 %. (c) Vis "frigjort lønbudget" ved salg og karrierestop (beslutning 27), så salg bliver en reel beslutning i tomgang |
| P2 | Casual-sessioner er tørre (31 % med handling; op til 34 i træk) | §4.3 | Sæsonafslutnings-overblikket (beslutning 30) og pokaltrækningen vises ved sessionsstart, hvis der er sket noget siden sidst. Rewarded = 0,5 ME (§5.4) giver casual en meningsfuld handling pr. dag |
| P3 | Handelsklub er domineret (Div 1 69,5 t, titler 7,4 %, styrke 92) | §4.2 | Hæv salgsværdien for 4–5★ i bedste alder (værdikurvens top × 1,5–2), eller vis styrketabet før salg. Simulér med `strat HK` |
| P4 | E6's Div 1-andel 71,1 % mod ≤ 70 % | §3.2 | 9 ringe (B9: 70,2 %) eller +9 % pr. ring. Alternativt kan E6-grænsen hæves til 72 % (RC selv: 65 %) |
| P5 | Betaling giver intet synligt forspring (179 kr. ≈ gratis) | §3.3 | Empire 400 (§7.6). Fair, men "tydelig selvstændig værdi" (beslutning 20) skal komme fra UI og timing, ikke fra økonomien |
| P6 | Talentfabrik taber 0,52 pr. klubår (med køb 0,65) mod ≤ 0,5 | §4.2 | +1 plads i overgangsgruppen for 4–5★, eller auto-salg ét klubår tidligere |
| P7 | Plateau efter 250 t (indtægtsvækst ×1,1) | §6.1 | Accepteres for lanceringen. Ringe 8–10 kommer ved t250–1.000 og er de sene milepæle; kontinentalcup efter lancering |
| P8 | Pokaltitel ca. hver 4. sæson for Div 1-klubber | §5.2 | Accepteres (formatet er ejergodkendt). Sensationsbonussen holder fokus på bedriften, ikke på rutinen |

### 6.5 Holdt op mod BESLUTNINGSLOG-principperne [G]

| Princip | Dom | Begrundelse |
|---|---|---|
| Spilleren må ikke tvinges til at vente | ⚠️ **Brud (P1, P2)** | Tomgang fra Div 5; casual-tørke. Div 20–6 er fri (0–21 %) |
| Tilfredsstillende at bygge op fra bunden | ✅ | 2,2 milepæle/t; indtægt ×25 og ×11 i de første 50 t; 10 ringe fordelt over 1.000 t |
| Oprykninger, stadion, økonomi og pokalsensationer er milepæle | ✅ | Ringe, rekorder, sensationer (0,27–0,42 pr. sæson for små klubber) |
| Nemt at forstå, svært at mestre | ✅ (proxy) | Administration 1,84/t; strategierne giver forskellige rejser |
| Økonomiske beslutninger skal have betydning | ⚠️ **Brud sent (P1, P3)** | Tidligt og midt i rejsen: ja (Naiv −3 pp; stresstest). Sent: kassen hober sig op; Handelsklub er domineret |
| Fejl og modgang, som kan rettes op | ✅ | 80 chok: tilbage ≤ 24 t, 0 gæld; 79 nedrykninger pr. 1.000 t med genopretning på 2,5 t |
| Køb giver forspring, aldrig garanti | ✅ (⚠️ P5) | G1–G7 grønne; forspringet er usynligt |
| Reklamer og køb må ikke ødelægge oplevelsen | ✅ | 4,97 interstitials/t < RC; ingen i de første 12 kampe eller på store øjeblikke |
| Dybde frem for nye funktioner | ✅ | Alle forslag er tuning |
| Pokal: sensationer mulige, styrke betyder noget | ✅ | §5 |

---

## 7. Anbefalinger til beslutning 26–30 og Empire [R]

### 7.1 Beslutning 26: én samlet `BALANCE_REVISION` ⚠Ø/⚠S
**Ja, én revision og 10 sæsoners indfasning af E1.**
- Gamle saves har en lønsum på 2,5–5,5 × ME. Uden indfasning opkræves 2,5–4,3 ME pr. kampdag, og 6–39 mio. skal fraskrives.
- Med 10 sæsoners indfasning er opkrævningen ≤ 0,69 ME, der fraskrives intet, der er 0 gæld og 0 multiblok, og styrken er tilbage inden for 60 t (§4.5).
- Alder (A_mig) og E1 kan indfases samtidig uden konflikt.

### 7.2 Beslutning 27: E1-lønbudget ⚠Ø
**Behold 40 % af ME, hvor ME kun tæller ligakampdage.**
- Lavere eller højere loft flytter titlerne ±2–3 pp (35 %: 16,8 %; 50 %: 19,5 % med de gamle ringe) uden at løse noget. Uden E1 bryder balancen: 25,8 % titler.
- **Tilføj:** test af "blødt loft" (løn × 3 over loftet i stedet for blokering) før L3 (P1).
- Køb (efter lancering) skal blokeres over loftet, med FFP 30 % af optjent og 1 pr. klubår. Det er simuleret sikkert (§4.2).

### 7.3 Beslutning 28: stadionringe ⚠Ø/⚠S
**10 ringe à +10 %, pris `2e4 × mm(bedste div) × 2,5^k`.**
- Vedligehold 0,005 % pr. kampdag, skaleret efter division og aldrig under 0. Det er 0,4 % af indtægten ved t100 og 9,4 % ved t1000, en mærkbar men ufarlig udgift.
- Byggefond som valgfri skyder med **standard 0 %**. 20 % ændrer intet målbart.
- Ringene fordeler sig sådan (median): ring 1 ved ca. 10 t, ring 2 ved 60 t, ring 4–6 ved 100 t, ring 8 ved 250 t, ring 9 ved 500 t og ring 10 ved ca. 1.000 t.
- Hvis E6 skal være strengt grøn: 9 ringe (B9).
- **Ringe skal være TIL ved lancering.** Med ringe FRA fejler D1, med titler 6,9 % og nedrykning 20,7 %.

### 7.4 Beslutning 29: R7 ⚠Ø
**Ja: ringe og centerniveauer betales kun af optjent indtægt.**
- Med E7-låsen er der i dag ingen målbar købt-cash → styrke-kanal: whale med R7 FRA ligger på styrke 117,4 mod 117,6 og titler 11,4 %.
- R7 koster intet i balance og holder garantien, hvis Empire 400 eller senere pakkeændringer øger pakkeværdien.
- Centerets divisionslås (k kræver bedste div ≤ 21−2k) med ME-pris låst ved oplåsning er simuleret: gratis og whale har ens centerniveau.

### 7.5 Beslutning 30: klubåret ⚠S
**Ja, som foreslået.**
- Alle ældes ved seniorsæsonens slut.
- De første 12 fælles kampdage før ligastart er en reserve.
- Ingen aldring offline.
- Ét sæsonafslutnings-overblik pr. klubår.

Målt: 0,45 tabt uden værdi pr. klubår (≤ 0,5 ✅), 0 multiblok, og 30 dages pause er ufarlig. **Tilføj P6:** én ekstra plads i overgangsgruppen for 4–5★, så Talentfabrik også holder ≤ 0,5.

### 7.6 Empire 340 → 400 min (beslutning 20)
**Godkend 400.**
- Effekten kan ikke måles: whale når Div 1 ved 43,4 t mod 41,5 t (inden for støj), titler 11,0 mod 11,4 %, og købt/tjent ved t60 er 3,4 % mod 2,8 % (grænse 10 %).
- For 179 kr.-køberen er Div 1-tiden 45,5 mod 47,0 t.
- Alle porte forbliver grønne. Hævningen giver højere opfattet værdi og ingen balancerisiko.

---

## 8. Åbne risici [A]
1. **Det bløde loft (P1) er ikke simuleret.** Det kan flytte titlerne. Det skal køres med samme 20 seeds, før E1 låses.
2. **Autopiloten spiller "perfekt kedeligt".** Rigtige spillere kan opleve tomgangen anderledes (taktik, overblik). Måles i TestFlight med den reelle andel af sessioner med køb.
3. **Casual-tidslinjen er ca. 6 måneder til Div 1.** Der findes ingen churn-model. Fastholdelsen i dag 30–90 er den største ukendte.
4. **Pokalen er ikke kampmotoren.** γ skal genkalibreres, når pokalkampe spilles med fuld motor (målet er underdog-raterne i §5.2).
5. **E6 og D1 overlapper smalt.** Små ændringer i alder eller positioner kan skubbe Div 1-andelen over 70 %. Porten skal køres igen efter enhver ændring af ringe, E1 eller alder.
6. **Pakkeværdi:** de små pakker (E7) er fair, men kan opleves som værdiløse. Det er et produkt- og UI-spørgsmål.
7. **Migration er kun testet med 3 seeds pr. punkt og syntetiske saves.** Rigtige saves med Club Cash-historik, kontorer og pausede rekrutteringer skal testes i L3's golden re-baseline.

---

## 9. Gennemført, antagelser og anbefalinger

### 9.1 Gennemført [G]
- **Læst:**
  - `BESLUTNINGSLOG.md`, V2 §4, §6 og §8, plan 04 §4, 02 E1–E8, plan 03 (pokal og ringe) og plan-alder 01 §4, §8 og §10;
  - `plan-age-lib.ts`, `plan-div1-lib.ts`, `plan-mech-lib.ts`, `ng-econ-lib.ts` og `economy-lib.ts`;
  - motorens shop-, stadion- og ligafunktioner (kun læst) og konstanterne i `components/adPolicy.ts`.
- **Bygget, kun sim-kode under `CLAUDE_REVIEW/next-gen/simulations/`:**
  - `launch-lib.ts`: integreret model;
  - `launch-run.ts`: én kørsel;
  - `launch-batch.mjs`: matricer, genoptagelige;
  - `launch-cup.ts`: format-Monte Carlo;
  - `launch-report.ts`: rapport.
- **Kørt:** 843 kørsler og 364.640 simulerede aktive timer (≈ 14 CPU-timer, ≈ 3,5 t vægur på 4 kerner).
- **Output i `simulations/out/`:**
  - `launch-*.jsonl.gz`: rå kørsler, gzippet, alle < 2 MB;
  - `launch-report.txt`: alle tabeller;
  - `launch-cup.txt`.
- **Intet i spilkoden eller motoren (`/home/user/fci-rc120`) er ændret.** Ingen builds, merge eller PR.

### 9.2 Antagelser [A]
- Autopilot-strategierne som spillerproxy (§2.2).
- Pokalkampenes γ-model.
- Venteandel og milepæle som sjov-proxyer.
- Sessionskalenderne.
- Syntetiske gamle saves.
- Ingen churn-model.

### 9.3 Anbefalinger [R] (kræver ejergodkendelse)
- §5.3 pokalformat og præmier.
- §5.4 rewarded 0,5 ME.
- §7.1–7.5 beslutning 26–30.
- §7.6 Empire 400.
- §6.4 P1–P8, hvor P1 (blødt loft) og P3 (salgsværdi) skal simuleres før L3.

### 9.4 Reproduktion
Kør fra `/home/user/fci-nextgen`:

```bash
TSX=/home/user/fci-rc120/scripts/node_modules/.bin/tsx
SIM=CLAUDE_REVIEW/next-gen/simulations
# Pokalformat (Monte Carlo, ~1 min)
$TSX --tsconfig $SIM/tsconfig.gd.json $SIM/launch-cup.ts
# Kalibrering
node $SIM/launch-batch.mjs sweep
SWEEP2='[{"gain":0.1,"growth":2.2,"cap":0.4},{"gain":0.1,"growth":2.5,"cap":0.4},{"gain":0.05,"growth":1.45,"cap":0.4,"max":24},{"gain":0.06,"growth":1.6,"cap":0.4,"max":20},{"gain":0.075,"growth":1.8,"cap":0.4,"max":16}]' node $SIM/launch-batch.mjs sweep2
# Porte og resten (A = LCFG nedenfor; gatesB tilføjer B = ×2,5 maks. 10 og B9)
export LCFG='{"rings":{"gain":0.1,"growth":2.2}}'
for m in gates gatesB strat profiles stress migration extra; do node $SIM/launch-batch.mjs $m; done
# Rapport (læser .jsonl.gz og nye .jsonl)
$TSX --tsconfig $SIM/tsconfig.gd.json $SIM/launch-report.ts
# Én kørsel, f.eks. B gratis 1.000 t seed 1:
$TSX --tsconfig $SIM/tsconfig.gd.json $SIM/launch-run.ts '{"tag":"demo","cfg":"L","override":{"rings":{"gain":0.1,"growth":2.5,"max":10}},"strategy":"BAL","pay":"free","profile":"regular","seed":1,"hours":1000}' launch-demo.jsonl
```

Matricerne er genoptagelige: kørsler, der allerede findes i `out/launch-<matrix>.jsonl(.gz)`, springes over. `PAR=<n>` sætter parallelitet (standard 4).
