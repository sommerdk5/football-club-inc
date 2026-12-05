# Plan 07 – Fornyet økonomisimulering af lanceringspakken (v2)

**Rolle:** Lead economy simulation engineer · **Gren:** `claude/next-gen-design` · **Dato:** 2026-12-05
**Bygger på:** `plan/05-samlet-oekonomisimulering.md` (forrige pakke, commit 3487725), `BESLUTNINGSLOG.md`, `plan/04-lanceringsplan.md` §4, `plan/alder/01`.
**Motor:** RC 1.2.0 er kun læst. Al ny logik ligger i sim-kode (`simulations/launch2-*.ts`). Ingen spilkode, builds, merge eller PR.
**Mærkning:** [G] gennemført (simuleret) · [A] antagelse · [R] anbefaling · ⚠F = forslag til ny funktion, kræver særskilt ejergodkendelse (ikke i baseline).

---

## 0. Resumé

**Kort:** Den nye baseline **N** (alle låste beslutninger + blødt lønloft med progressiv luksusskat) består **alle porte G1–G7, D1, annoncer og alder** med 20 seeds. **E6 er på kanten** (Div 1-andel 70,5 % mod grænsen 70 %; forrige pakke 71,1 %). Den tvungne venten er væk: "intet køb muligt" falder fra 69–80 % til **0–13 %** efter t100. 571 kørsler i alt, alle listet i §9.

| Port | N (20 seeds) | Status |
|---|---|---|
| G1 ligastart/Div 10 (179 kr.) | 5,1 → 5,6 t / 19,0 → 19,0 t | ✅ |
| G2 Div 1 betalende vs. gratis | 41,0 / 41,5 / 42,5 / 43,0 t | ✅ |
| G3 købt/tjent t60 | dolphin 0,1 % · whale 2,4 % | ✅ |
| G4 seed-spænd | 33–56 mod 29–56 t | ✅ |
| G5 gæld | 0 (fraskrevet løn 2,9 % af optjent) | ✅ |
| G6 titelgap | +0,9 pp (dolphin) / +0,1 pp (whale) | ✅ |
| G7 whale-nedrykning | 13,1 mod 13,1 % | ✅ |
| E6 | 41,0 t · **70,5 %** · whale ±0 % · 0 gæld | ⚠️ |
| D1 | titler 13,1 % · post 69,9 % · nedrykn. 13,1 mod 12,8 % | ✅ |
| Annoncer | 4,97 mod 5,97 interstitials/t | ✅ |
| Alder | 0,43 tabt/klubår · 0 multiblok | ✅ |

| Spørgsmål | Dom |
|---|---|
| 1 Selvforstærkende spiral? | **Nej.** P(titel\|titel) 11,1 % < P(titel\|ej titel) 13,6 %; autokorrelation 0,01; kassen 9× mindre end plan/05 |
| 2 Modgang for dominerende klubber? | **Ja.** 89 % mislykkede titelforsvar, 8 nedrykninger/100 sæsoner også efter 500+ sæsoner; generationsskifter er dog glatte (få "klippe-år") |
| 3 Rewarded 0,5 ME | **Mærkbar, ikke nødvendig.** Casual: 10,8 % af indtjeningen, Div 1 1,5 t tidligere; titler/styrke uændret; Remove Ads = samme økonomi, 0 interstitials |
| 4 Handelsklub | **Ja, med værdibevidst salg (HK2):** 12,7 % titler, Div 1 44 t (plan/05: 7,4 %, 69,5 t). Gammel HK-politik: 11,0 %, 65 t |
| 5 Talentfabrik | **Konkurrencedygtig (11,6 % titler), men 0,52 tabt/klubår (>0,5)**; med fair auto-salg 0,00 |
| 6 Korte sessioner 2–5 min | **Delvist.** Økonomien holder (Div 1 42 aktive t), men kun 26 % af sessionerne har en handling, op til 21 tørre i træk |
| 7 Synlig værdi for betalende | **Forspring ja, men ikke synligt** (≤ +0,5 t, titler +0,1–0,9 pp). Fair, men usynligt |
| 8 Beslutninger 40/100/250/500 t | **Ja.** Altid noget at købe (0 % "intet køb" fra t250); den sene beslutning er "løn nu eller ring senere" |
| 9 Langtid 50/100/200+ sæsoner | **Stabil, ingen dynasti-æra.** Titler 11,5 / 9,9 / 12,0 % → 13,5 % efter 1.000–2.000 sæsoner; 0 gæld, alle tal endelige |
| A Karriereprofiler | **Balanceneutrale; kun som synlige (d = 2) ⚠F** |
| B Overløb | **38 af 100 klubår, 3 spillere i snit, 20 % uden værdi** → fair auto-salg (0,00 tabt) + 6-kampdages nedtælling + historiklinje |

**Anbefaling:** Lås N med blødt loft (multX 5, prog 20, multT 1), additiv grandfathering ved migration og fair auto-salg (§6). **Åbne risici (§7):** E6 på kanten, fraskrevet løn efter migration (1–47 % af indtægten de første 60 t), tørre korte sessioner, og at betalende værdi ikke er synlig.

---

## 1. Låste ejerbeslutninger i den nye baseline N [G]

| Beslutning | Sådan er den låst i `launch2-lib.ts` (cfg `N`) |
|---|---|
| 26 | Én samlet revision; E1 indfases over 10 sæsoner efter migration; ingen fratagelse, ingen gæld (migration kørt, §9) |
| 27 | Lønbudget 40 % af ME (kun ligakampdage) med **blødt loft** (§2) |
| 28 | 10 ringe à +10 %, pris `2e4 × mm × 2,5^k`, vedligehold 0,005 %/kampdag, byggefond 0 %, bag flag (simuleret TIL) |
| 29 | Ringe og centerniveauer kun af optjent indtægt (R7-regnskab) |
| 30 | Klubår + 1 plads i overgangsgruppen: **6 pladser × 6 kampdage** |
| Pokal | Båndet 16-holdsformat, γ 0,35, 0,3 ME pr. vundet runde, +0,6 ME titel, hjemme 0,4/−0,1 ME, sensationsbonus 0,5 ME × båndforskel; store sensationer (≥ 2 bånd) tælles til klubhistorikken |
| Empire | 340 → 400 min |
| Rewarded | 0,5 ME, højst 1 pr. rullende 24 t, ingen ændring af interstitial-frekvensen; Remove Ads-ejere får belønningen uden annonce |
| Tuning (godkendt til gensimulering) | (1) blødt loft, (2) højere salgsværdi for 4–5★ i bedste alder, (3) +1 overgangsplads, (4) rewarded 0,5 ME |
| **Gruppe 7 (31–35)** | **Godkendt af ejeren**: 31 aldersbånd/rekruttering/spil-op 1 år; 32 karrierekurve (tilbagegang 0,5/1/2 %/år fra 31/33/35, karrierestop 33–40); 33 25-loft + behovsstyret auto-rekruttering; 34 overgangsgruppe (her 6 × 6 jf. beslutning 30), udløb = auto-salg til fair værdi vist fra start, ignoreret beslutning → overgangsgruppen, aldrig stille tab; 35 save-sektion `age` + migration A_mig. Alle er uændret i modellen (plan-age-lib model A) |

---

## 2. Det bløde lønloft – design og kalibrering [G]

### 2.1 Regel (kun eksisterende mekanik: E1-lønbudgettet) [G]
- **Under loftet** (lønsum < 40 % af ME): som i plan/05. Seniortræning koster det normale.
- **Over loftet** blokeres træning **ikke**. To økonomiske konsekvenser i stedet:
  1. **Luksusskat:** den del af lønsummen, der ligger over loftet, koster pr. ligakampdag `multX × over × (1 + prog × over/loft)`. Anbefalet: **multX = 5, prog = 20** (progressiv: 5 % over loftet koster ×6, 10 % over ×7, 25 % over ×10).
  2. Træningsprisen over loftet ganges med `multT` (anbefalet **1**). Den bogstavelige tidligere formulering "træning × 3" (variant `t3`) virker næsten ikke, fordi træningsprisen i Div 1 er < 0,1 % af ME; det er lønnen, der binder.
- **Sikkerhed:** lønnen trækkes aldrig under kasse 0 (eksisterende regel: ingen gæld). Det, der ikke kan betales, "fraskrives" og er målt (§3 G5).
- **Autopilotens adfærd (spillerproxy, ikke en regel):** træner over loftet, så længe lønomkostningen efter næste niveau ≤ `wageT × ME + (kasse − 12 kampdages løn − opsparing til næste ring/center) / (spendH × 12)`. BAL: wageT 0,6, spendH 20 sæsoner. Den sparer altså op til næste ring og bruger kun overskuddet.
- Træning over loftet går til den laveste spiller i XI (positionsbestemt), dvs. den målrettede forstærkning, en rigtig spiller også ville vælge.

### 2.2 Kalibrering (BAL, gratis, regular, 500 t, 5 seeds; `launch2-soft*.jsonl`) [G]
Rækker mærket `N …` blev kørt med en autopilotfejl (opsparingsmålet til ringen var pris i stedet for pris/andel, så ringkøb gik i stå ved ring 6). Fejlen er rettet i rækkerne `F …` og i alle senere kørsler; de gamle rækker vises kun som retningsgivende.

| Variant | Div 1 (t) | Titler | Nedrykn. | D1-andel post | D1-andel t200–500 | Ringe t500 | Venteandel | **Intet køb muligt** | Kasse/ME t500 | Fraskrevet løn |
|---|---|---|---|---|---|---|---|---|---|---|
| PB = tidligere pakke B (hårdt loft) | 40,0 | 10,4 % | 13,0 % | 66,1 % | 66,7 % | 9 | 68,9 % | **68,8 %** | 1.625 | 0 |
| N med hårdt loft (øvrige nye beslutninger) | 41,0 | 12,0 % | 12,3 % | 68,8 % | 67,7 % | 9 | 68,4 % | 68,4 % | 2.145 | 0 |
| N blødt ×2 (fejl) | 45,0 | 16,1 % | 9,6 % | 79,3 % | 82,3 % | 6 | 63,2 % | 0,9 % | 415 | 0 |
| N blødt ×3 (fejl) | 40,0 | 14,7 % | 12,6 % | 72,4 % | 75,7 % | 6 | 65,7 % | 1,9 % | 418 | 0 |
| N blødt ×8 (fejl) | 39,0 | 13,7 % | 11,9 % | 70,1 % | 73,7 % | 6 | 70,9 % | 2,1 % | 470 | 7k |
| N træning ×3, løn ×1 ("t3", fejl) | 40,0 | 15,9 % | 7,1 % | 79,4 % | 80,0 % | 5 | 56,6 % | 1,1 % | 206 | 0 |
| N ×5 + ringe +8 % / +7 % (fejl) | 44 | 14,5 / 13,1 % | 12,6 / 10,5 % | 68,9 / 69,7 % | 72,7 / 71,0 % | 6 | 67 % | 1,6 % | 452 / 460 | 294 |
| F ×5 (rettet) | 44,0 | 14,8 % | 9,7 % | 76,1 % | 77,7 % | 7 | 71,1 % | 1,7 % | 572 | 294 |
| F ×5, prog 5 | 40,7 | 13,1 % | 11,7 % | 70,9 % | 77,7 % | 7 | 71,0 % | 2,8 % | 752 | 41 mio |
| F ×5, prog 10 | 49,0 | 13,0 % | 12,6 % | 67,3 % | 72,0 % | 7 | 70,7 % | 6,2 % | 404 | 174 mio |
| **F ×5, prog 20 (valgt)** | **40,1** | **11,0 %** | **11,3 %** | **63,3 %** | **65,0 %** | **7** | 69,8 % | **5,5 %** | **299** | 489 mio |
| F ×3, prog 10 | 37,0 | 12,1 % | 11,1 % | 72,3 % | 72,3 % | 7 | 71,1 % | 2,4 % | 445 | 21 mio |

**Læsning:**
- Det bløde loft fjerner den tvungne venten: "intet køb muligt" falder fra **69 % til 2–6 %** af de aktive skridt, og kassen falder fra ca. 1.600 til 300–750 × ME. Penge får igen en pris: løn inkl. skat er **76 % af den optjente indtægt ved t1000** (luksusskat alene 44 %).
- Men et lineært loft (×2–×8) giver for stærke klubber: titler 14–16 % og Div 1-andel 73–82 % (E6 ❌, D1 på kanten). Højere lineær faktor hjælper næsten ikke, fordi den store kasse betaler skatten.
- **Progressionen er det, der virker:** ×5 med prog 20 giver titler og Div 1-andel på niveau med den forrige pakke, mens penge stadig kan bruges. Pris: når ME falder brat (nedrykning), stiger skatten, og en del fraskrives (2,9 % af den optjente indtægt i median, maks. 9,8 % for én seed). Det er reel modgang uden gæld, men også et hul (§7).
- "Venteandelen" (skridt uden køb) er stadig 70 %, men nu er det **valgt** opsparing: der er altid noget at købe, autopiloten vælger at spare til næste ring.
- Ringeffekten (+7–10 %) flytter næsten intet, når loftet er blødt. Beslutning 28 (+10 %) beholdes derfor.

---

## 3. Porte for den nye baseline N (20 seeds) [G]

Gratis 1.000 t, betalende 300 t, regular, Balanceret, seeds 1–20 (`launch2-gates.jsonl`). RC-reference for nedrykning: plan/05 (20 seeds).

| Port | Krav | Målt (N) | Status |
|---|---|---|---|
| G1 | 179 kr. fremrykker ligastart ≤ 50 % / Div 10 ≤ 20 % | ligastart 5,1 → 5,6 t; Div 10 19,0 → 19,0 t | ✅ |
| G2 | Div 1 betalende ≤ 10 % før gratis | gratis 41,0 t; 179 kr. 41,5; dolphin 42,5; whale 43,0 | ✅ |
| G3 | Købt/tjent t60 ≤ 1 % / ≤ 10 % | dolphin 0,1 %; whale 2,4 % | ✅ |
| G4 | Seed-spænd overlapper | gratis 33–56 t; betalende 29–56 t | ✅ |
| G5 | Ingen gældsfælde | 0 gældstrin; fraskrevet løn/skat median 1,0 mia = 2,9 % af optjent (maks. 9,8 %) | ✅ (se §7) |
| G6 | Titelgap ≤ +1 pp / ≤ +3 pp (t0–300) | gratis 11,2 %; 179 kr. 11,8 %; dolphin 12,1 % (+0,9 pp); whale 11,3 % (+0,1 pp) | ✅ |
| G7 | Whale-nedrykning ≥ gratis − 3 pp | 13,1 % mod 13,1 % | ✅ |
| E6 | Div 1 28–45 t · D1-andel t200–1000 ≤ 70 % · whale-styrke ≤ +5 % · 0 gæld | 41,0 t · **70,5 %** · ±0,0 % · 0 | ⚠️ (0,5 pp over; plan/05 B: 71,1 %) |
| D1 | Titler 8–15 % · andel post ≥ 55 % · nedrykning ≤ RC + 2 pp | 13,1 % · 69,9 % · 13,1 % mod 12,8 % | ✅ |
| Annoncer | Interstitials ≤ RC | 4,97 mod 5,97 pr. aktiv t; rewarded 0,99/t | ✅ |
| Alder | ≤ 0,5 tabt/klubår · 0 multiblok | 0,43 · 0 | ✅ |

Spredning (gratis): Div 1 33–56 t, titler pr. seed 9,1–15,3 %, styrke t1000 116–119.

**Sammenligning (gratis, BAL, 1.000 t):**

| Konfiguration | Seeds | Div 1 (t) | Titler | Nedrykn. | D1-andel post | D1-andel t200–1000 | Ringe t1000 | Intet køb muligt | Sessioner m. handling | Kasse t1000 (× ME) | Beslutn./t |
|---|---|---|---|---|---|---|---|---|---|---|---|
| RC 1.2.0 + V2 | 8 | 35,3 | 12,6 % | 13,3 % | 64,6 % | 65,9 % | – | 0 % ¹ | 100 % ¹ | ≈ 1 | 0,24 |
| Tidl. pakke B (plan/05) | 20 | 40,5 | 12,2 % | 13,2 % | 69,0 % | 71,1 % | 10 | 73,5 % | 53,4 % | 16,9 mia (5.088) | 2,66 |
| **Ny baseline N** | 20 | **41,0** | **13,1 %** | **13,1 %** | **69,9 %** | **70,5 %** | 7 | **4,0 %** | **56,5 %** | **1,5 mia (569)** | 2,82 |

¹ RC har intet lønloft; autopiloten bruger alt på træning, men har kun 0,24 beslutninger/t.

Første 20-seed-pas (`launch2-gatesv0.jsonl`, lineært ×5 og autopilotfejlen) gav titler 15,3 %, D1-andel 77,6 % og nedrykning 10,4 % (E6 og D1 ❌). Det er grunden til progressionen; rapporten er bevaret i `out/launch2-report-v0.txt`.

---

## 4. Svar på ejerens spørgsmål 1–9

### Q1. Skaber stadionindtægt, lønbudget og succes en selvforstærkende spiral? — **Nej [G]**
Målt på alle sæsoner efter første Div 1 (N: 20 seeds × ca. 960 sæsoner; RC og B: 8 seeds hver):

| Mål | RC 1.2.0 + V2 | Tidl. pakke B | **Ny N** |
|---|---|---|---|
| P(titel \| titel sidste sæson) | 10,8 % | 12,7 % | **11,1 %** |
| P(titel \| ingen titel sidste sæson) | 12,4 % | 11,9 % | **13,6 %** |
| Autokorrelation af placering (sæson → sæson, Div 1) | 0,00 | 0,02 | **0,01** |
| Længste titelstime (maks. over alle seeds / median seed) | 3 / 3 | 4 / 3 | **4 / 3** |
| Titelstimer ≥ 3 pr. 100 sæsoner | 0,09 | 0,12 | **0,14** |
| Styrke/Div 1-niveau (S/B1) i sæson 0–50 → 500–1.000 efter første Div 1 | 0,82 → 0,84 | 0,84 → 0,89 | **0,85 → 0,88** |
| Titler sæson 0–50 → 500–1.000 | 12,3 → 13,7 % | 7,5 → 13,3 % | **11,5 → 14,2 %** |
| Kasse/ME t250 → t1000 | – | 916 → 5.088 | **84 → 569** |

**Dom:** En titel gør ikke næste titel mere sandsynlig (11 % mod 14 %), og placeringen har ingen hukommelse fra sæson til sæson. Styrken i forhold til Div 1 flader ud på 0,88 efter ca. 100 sæsoner. Bremserne er eksisterende mekanikker: V2-udfordreren efter en titel, lønbudgettet bundet til ME (ME vokser kun via ringe, og ringpriserne vokser ×2,5) og nu den progressive luksusskat. Der er en svag langsom drift (titler 11,5 → 14,2 % over 1.000 sæsoner, Div 1-andel 55 → 73 %), som skyldes, at ringe 6–7 først kommer sent. Det er mætning, ikke løbsk vækst: kassen vokser lineært (ikke eksponentielt) og er 9 gange mindre end i plan/05.

### Q2. Kan en dominerende Div 1-klub stadig møde modgang og svære generationsskifter? — **Ja [G]**
- **Mislykket titelforsvar:** 88,9 % af titlerne følges af en sæson uden titel (RC 89,2 %).
- **Dyk:** efter 97,8 % af titlerne kommer der inden for 5 sæsoner mindst én sæson på plads ≥ 4 eller i Div 2.
- **Nedrykning fra Div 1:** 8,0 pr. 100 sæsoner, også i æraen 500–1.000 sæsoner efter første Div 1 (7,6). 514 af nedrykningerne (20 seeds) ramte en klub, der havde været i Div 1 i ≥ 10 sæsoner i træk.
- **Generationsklipper** (styrke −8 % inden for 3 sæsoner): 0,25 pr. 100 sæsoner i N mod 7,1 i RC. Aldersmodellen gør skiftet **glat**: stort fald er sjældent, fordi tilbagegangen er gradvis og karrierestop varsles en sæson før. Modgangen kommer i stedet fra rivalernes storhedstider (V2) og fra luksusskatten, når ME falder efter en nedrykning (fraskrevet løn = økonomisk pres uden gæld).
- **Andel "dyk-sæsoner"** (ikke i top 3 eller uden for Div 1): 63–75 % i alle æraer.

**Dom:** Ja. Selv en klub, der har domineret i hundredvis af sæsoner, taber 9 af 10 titelforsvar og rykker ned ca. hver 12. sæson. Svagheden er, at generationsskifter sjældent mærkes som et klart "klippe-år". Spørgsmål A (§5.1) viser, at synlige karriereprofiler kan give mere varierede, men forudsigelige skifter uden at ændre balancen.

### Q3. Hvad betyder rewarded-annoncen (0,5 ME)? — **Mærkbar for casual, men ikke nødvendig [G]**
N, BAL, 250 t, 8–10 seeds (`launch2-profiles.jsonl`, matricen `ads`). Højst 1 pr. rullende 24 t; interstitial-frekvensen er uændret.

| Profil | Adfærd | Div 1 (t) | Titler t0–250 | Styrke t250 | Rewarded-andel af optjent | Interstitials/t |
|---|---|---|---|---|---|---|
| casual | ser altid | 39,5 | 12,0 % | 116,2 | 10,8 % | 4,88 |
| casual | ser aldrig | 41,0 | 11,9 % | 115,8 | 0 % | 4,88 |
| casual | Remove Ads | 39,5 | 12,0 % | 116,2 | 10,8 % | 0,00 |
| short | ser altid / aldrig | 42,0 / 43,6 | 12,1 / 11,8 % | 116,2 / 116,3 | 6,0 / 0 % | 4,88 |
| regular | ser altid / aldrig | 39,0 / 36,5 | 11,8 / 12,3 % | 116,1 / 116,0 | 3,2 / 0 % | 4,87 |

**Dom:** For casual er belønningen ca. **11 % af indtjeningen** og giver Div 1 ca. 1,5 t (4 %) tidligere. Senere udligner lønloftet forskellen: titler og styrke er ens. For regular er den 3 % og forsvinder i støjen (her endda omvendt). Den, der aldrig ser annoncer, straffes altså ikke. Remove Ads-købere får præcis samme økonomi som "ser altid" og 0 interstitials. Rewarded hjælper mod tørre sessioner (giver en handling ved sessionsstart), men løser det ikke alene (Q6).

### Q4. Bliver Handelsklub et reelt alternativ? — **Ja, hvis den handler på toppen af værdikurven [G]**
N, gratis, regular, 500 t, 8 seeds (noprem: 5 seeds). Plan/05-tal er den gamle pakke A.

| Strategi | Div 1 (t) | Titler | D1-andel post | Styrke t500 | Transferandel | Præmiesalg/klubår | Tabt/klubår |
|---|---|---|---|---|---|---|---|
| Balanceret (ref.) | 39,0 | 11,8 % | 70,1 % | 116,3 | 1,6 % | 0 | 0,43 |
| Handelsklub, plan/05 | 69,5 | 7,4 % | 38,0 % | 91,8 | 5,6 % | – | 0,52 |
| Handelsklub (samme politik) i N | 65,0 | 11,0 % | 52,4 % | 98,2 | 5,4 % | 0,27 | 0,50 |
| **Handelsklub, værdibevidst (HK2) i N** | **44,0** | **12,7 %** | **68,8 %** | **116,0** | 3,5 % | 0,37 | 0,52 |
| HK2 uden stjernepræmie | 38,0 | 11,1 % | 65,4 % | 116,6 | 2,9 % | 0 | 0,53 |

- Det, der gør handel levedygtig, er **det bløde loft**: salgspenge og frigjort lønbudget kan nu omsættes til styrke (træning over loftet). Den gamle HK-politik (sælger XI-spillere ≥ 28) går fra 7,4 % til 11,0 % titler, men er stadig langsom, fordi den sælger styrke.
- **HK2** (sælger overskudsseniorer fra 25 og højst to 4–5★ i XI på 24–27 år, når en klar U19-afløser venter) er på niveau med Balanceret: titler 12,7 %, Div 1 på 44 t.
- **Stjernepræmien** (værdi × 2, gulv 0,25 ME × A(alder) × stjernefaktor for 4–5★ ≤ 27 år) er næsten balanceneutral: +0,6 pp transferandel og titler 12,7 mod 11,1 % (5–8 seeds, inden for støj). Den skader intet og gør det store salg synligt (milepælen "stort salg"), men den er ikke i sig selv det, der redder Handelsklub.

### Q5. Bliver Talentfabrik konkurrencedygtig? — **Ja; tabsgrænsen kræver fair auto-salg [G]**
- Talentfabrik i N: Div 1 43,0 t, titler 11,6 %, D1-andel 73,3 %, styrke 116,9, transferandel 3,9 % (plan/05: 2,0 %), præmiesalg 1,3 pr. klubår.
- Tabt uden værdi: **0,52 pr. klubår**, uændret af den ekstra plads (5 pladser 0,54; 6 pladser 0,53; 8 pladser 0,55). Tabet kommer fra overløb og udløb, hvor graduate-gebyrets loft (12 pr. klubår, kræver ≥ 2 år i klubben) ikke dækker.
- **Med fair auto-salg** (graduate-gebyret betales ved hvert auto-salg, uden årsloft og uden 2-års-kravet): **0,00 tabt pr. klubår** for både TF og BAL, uden målbar balanceeffekt (gebyret er 1 % af ME × stjernefaktor). Det er også den regel, der opfylder beslutning 34's "aldrig stille tab" (§5.2).

### Q6. Fungerer korte sessioner på 2–5 min? — **Økonomisk ja, oplevelsesmæssigt kun delvist [G]**
N, BAL, gratis, 300 t, 8 seeds pr. profil (`prof …`). "Short" = 8 sessioner/dag à 2–5 min. "Handling" = mindst ét køb/træning/salg i sessionen.

| Profil | Div 1 (aktive t / ca. dage) | Sessioner m. handling | Maks. tørre sessioner i træk | Sessioner m. ≥ 5 % fremskridt mod næste mål | Offline-andel af indtægt | Titler |
|---|---|---|---|---|---|---|
| regular (1 t/dag) | 39,0 / 39 | 56 % | 2 | 10 % | 2,7 % | 11,8 % |
| casual (2 × 15 min) | 39,5 / 158 | 32 % | 11 | 11 % | 9,1 % | 11,7 % |
| **short (8 × 2–5 min)** | **42,0 / 90** | **26 %** | **21** | **8 %** | 11,7 % | 11,9 % |
| weekend | 42,0 / 62 | 70 % | 5 | 46 % | 1,7 % | 11,1 % |
| active | 41,5 / 14 | 100 % | 0 | 100 % | 0,6 % | 11,5 % |

- Pr. aktiv time klarer short sig næsten lige så godt som regular (Div 1 42 mod 39 t, samme titler). Offline-indtjening og rewarded udgør 18 % af indtægten.
- Men en 2–5 min-session dækker under én kampdag. Kun hver 4. session indeholder en handling, og op til 21 sessioner i træk (2–3 dage) er "tørre". Casual er forbedret fra 34 til 11 tørre i træk (plan/05) takket være det bløde loft, men short kan ikke nå mere med parametre: kassen er altid lille i forhold til næste mål, fordi lønnen spiser den.
- **Dom:** Delvist. Ingen økonomisk straf, men korte sessioner føles tørre. Større rewarded eller mere offline-indtjening er ikke simuleret her [A]; begge ville også flytte casual-balancen og G-portene. Et muligt forslag ⚠F står i §8.

### Q7. Oplever betalende spillere tydelig værdi, men kun som forspring? — **Forspring ja, men stadig lille [G]**
- 179 kr. (én Empire à 400 min ved start): ligastart 5,1 → 5,6 t, Div 10 19,0 → 19,0 t, Div 1 41,0 → 41,5 t, titler 11,8 mod 11,2 % (t0–300). Altså ingen målbar fremrykning i aktiv tid.
- Whale (Empire hver aktive time): købt/tjent 2,4 % ved t60, titler +0,1 pp, styrke ±0,0 %, nedrykning ens.
- Casual/kort session med 179 kr. eller whale: se §4 Q6-tabellen.
- **Dom:** Garantien holder (G1–G7 grønne, titelgap ≤ +0,9 pp). Men forspringet er **ikke synligt** i økonomien. E7-låsen gør hver pakke til nogle minutters passiv indtjening, og ringe/center er låst til optjent indtægt (R7). Det bløde loft åbner en kanal (Club Cash kan betale luksusskat), men den er målt uden effekt: whale-styrke ±0,0 %. Synlig værdi må komme fra timing og præsentation (f.eks. at pakken lander som "næste ring 20 % nærmere"), ikke fra større pakker. Vi anbefaler at holde Empire 400 og ikke hæve yderligere.

### Q8. Er der stadig attraktive investeringer og beslutninger efter 40, 100, 250 og 500 timer? — **Ja, nu altid noget at købe; men få store mål sent [G]**

| t | Konfiguration | Skridt m. handling | Intet køb muligt | Kasse/ME | Næste ring (ME) / tilbagebetaling | Ringe | +1 niveau hele XI (ME/sæson) |
|---|---|---|---|---|---|---|---|
| 40 | B / **N** | 79 / **59 %** | 21 / **27 %** | 4,9 / **5,3** | 6,9 / **6,7** ME (≈ 6 sæs.) | 1 / 1 | 0,02 / **0,11** |
| 100 | B / **N** | 32 / **27 %** | 69 / **13 %** | 201 / **38** | 285 / **127** ME (237 / **106** sæs.) | 6 / 5 | 0,02 / **0,12** |
| 250 | B / **N** | 23 / **24 %** | 77 / **0 %** | 916 / **84** | 1.480 / **294** ME | 8 / 6 | 0,02 / **0,12** |
| 500 | B / **N** | 20 / **23 %** | 80 / **0 %** | 1.742 / **194** | 3.371 / **470** ME | 9 / 6,5 | 0,02 / **0,13** |
| 1.000 | B / **N** | 21 / **25 %** | 79 / **0 %** | 5.088 / **569** | – / **664** ME | 10 / 7 | 0,02 / **0,13** |

- I N findes der **altid** en købbar forbedring efter t100 (0 % "intet køb muligt" mod 69–80 % i B). Beslutningen er reel: +1 niveau på hele XI koster ca. 0,13 ME pr. sæson i løn og skat for evigt, mod at spare op til en ring, der tilbagebetaler sig over 100–550 sæsoner.
- Marginalafkastet af ringe er lavt sent (tilbagebetaling > 100 sæsoner), så ringe 7–10 er prestige- og milepælsmål, ikke investeringer. Det er acceptabelt, men det betyder, at **den sene beslutning reelt er "løn nu eller ring senere"**.
- Svaghed: 75 % af skridtene er stadig uden handling, fordi kampdage, ikke penge, styrer tempoet. Det er valgt opsparing, ikke tvang.

### Q9. Hvad sker der efter 50, 100 og 200 sæsoner (dynasti-æra)? — **Ingen dynasti-æra; langsom mætning [G]**
Vinduer i sæsoner efter første Div 1 (N: 20 seeds × 1.000 t; N lang: 6 seeds × 2.000 t).

| Vindue (sæsoner efter 1. Div 1) | Div 1-andel N / lang | Titler N / lang | Mislykket forsvar | Nedrykn./100 | S/B1 |
|---|---|---|---|---|---|
| 0–50 | 54,9 / 60,0 % | 11,5 / 12,8 % | 100 % | 8,2 | 0,85 |
| 50–100 | 67,6 / 67,3 % | 9,9 / 8,9 % | 100 % | 7,7 | 0,87 |
| 100–200 | 66,1 / 65,7 % | 12,0 / 12,9 % | 100 % | 8,8 | 0,87 |
| 200–500 | 67,5 / 70,1 % | 12,3 / 11,6 % | 92 % | 8,2 | 0,88 |
| 500–1.000 | 73,0 / 71,6 % | 14,2 / 12,9 % | 87–93 % | 7,6 | 0,88 |
| 1.000–2.000 (kun lang) | 73,6 % | 13,5 % | 88 % | 7,6 | 0,89 |

- **Stabilitet ved t2000** (6 seeds): 0 gæld, alle tal endelige, kasse/ME 485–1.930, ringe 8, center 8, lønsum/ME 0,32–0,64, maks. kasse 4,6 mia (ingen overløb af tal).
- Ringe 9–10 nås ikke inden for 2.000 t med BAL (prisen vokser ×2,5, tilbagebetaling > 500 sæsoner). Det er et bevidst prestigemål.
- **Dom:** Der opstår ingen dynasti-æra. Titelraten ligger på 9–14 % i alle vinduer, og en klub rykker stadig ned ca. hver 13. sæson efter 1.000 sæsoner. Der er en svag drift opad (Div 1-andel 55 → 74 %), fordi styrken mætter tæt på Div 1-niveauet (S/B1 0,85 → 0,89). Det er acceptabelt, men grunden til, at E6 er på kanten.

---

## 5. Ekstra ejerspørgsmål A og B

### 5.1 A – Individuel karrierekurve (karriereprofiler) [G]
**Model (kun parametre på den godkendte kurve, beslutning 32):** hver spiller får ved rekruttering en profil: *tidlig top* (25 %), *normal* (50 %) eller *sen blomstring* (25 %). Profilen forskyder både tilbagegangens start (31/33/35 år) og karrierestop-vinduet (33–40) med −d / 0 / +d år. Testet med d = 2 (`cp2`) og d = 1 (`cp1`). Profilen trækkes fra spillerens id (egen RNG-strøm), så resten af kørslen er uændret. N, BAL, 500 t, 8 seeds pr. variant.

| Variant | Div 1 (t) | Titler | Nedrykn. | D1-andel post | D1-andel t200–500 | Tabt/klubår | Mislykket titelforsvar | Dyk ≤ 5 sæs. efter titel | Styrkeklipper/100 sæs. |
|---|---|---|---|---|---|---|---|---|---|
| Ingen profiler | 40,0 | 11,9 % | 11,3 % | 63,0 % | 63,8 % | 0,44 | 89,7 % | 98,7 % | 0,30 |
| cp1 (±1 år) | 45,0 | 12,8 % | 12,2 % | 68,7 % | 71,8 % | 0,43 | 89,4 % | 95,7 % | 0,16 |
| cp2 (±2 år) | 40,5 | 11,4 % | 12,8 % | 66,6 % | 67,3 % | 0,43 | 90,5 % | 97,1 % | 0,35 |

| Profil (cp2) | Karrierestop, gns. alder (10–90 %) | Stop før 33 | Stop efter 37 | Tilbagegang starter (gns.) |
|---|---|---|---|---|
| Tidlig top (−2) | 34,3 (32–37) | 20,8 % | 3,4 % | 29,0 år |
| Normal | 36,2 (34–39) | 0 % | 28,8 % | 31,0 år |
| Sen blomstring (+2) | 38,3 (36–41) | 0 % | 63,2 % | 33,0 år |

**Læsning:**
- Profilerne er **balanceneutrale** inden for seed-støjen (titler 11,4–12,8 %, nedrykning 11–13 %, tab ≈ 0,43). Dominerende klubber møder samme modgang (≈ 90 % mislykkede forsvar).
- **Forudsigelighed:** med skjult profil kommer 100 % af tidlig-profilernes tilbagegang før 31 år (25 % af alle tilbagegange) og 21 % af deres karrierestop før 33 år, altså uden for det vindue, spilleren har lært. Det vil føles som vilkårlig straf. **Med synlig profil er 100 % af tilbagegangene forudsigelige fra spillerens seniordebut** (start = 31 + d), og karrierestop varsles i forvejen en sæson før (motorens eksisterende varsel). Alle stop ligger inden for det viste vindue [33 + d; 40 + d].
- **Anbefaling ⚠F:** indfør kun profilerne, hvis de er **synlige** fra seniordebut (f.eks. "Tidlig top: forventet tilbagegang fra 29 år, karrierestop 31–38"), og brug d = 2. Så kan spilleren planlægge generationsskiftet flere sæsoner før, og holdet får mere variation. d = 1 giver mindre variation og ingen fordel. Skjulte profiler frarådes. Profilen er et nyt felt i `age`-sektionen og kræver ejergodkendelse; den er derfor ikke i baseline.

### 5.2 B – Overløb i overgangsgruppen [G]
**Hvad modellen gør i dag (plan-age-lib, uændret):** ved klubårets slut forsøges for gamle U19-spillere først rykket op. Hvis seniortruppen (25) er fuld, kommer de i overgangsgruppen (6 pladser × 6 kampdage). **Er gruppen fuld, auto-sælges spilleren straks** til potentialgebyr eller graduate-gebyr. Er gebyrkvoten brugt (12 pr. klubår, kræver ≥ 2 år i klubben), forsvinder spilleren **uden værdi**. Udløb i gruppen er også auto-salg.

| Gruppe | Klubår | År med overløb pr. 100 | Gns. / maks. overløb (spillere) | Overløb uden værdi | År med fuld gruppe pr. 100 | Auto-salg til klubhistorik pr. klubår | Tabt u. værdi/klubår |
|---|---|---|---|---|---|---|---|
| N, BAL (porte, 20 × 1.000 t) | 19.994 | 37,9 | 3,0 / 15 | 20,2 % | 50,6 | 5,9 | 0,43 |
| Talentfabrik, 5 pladser | 2.499 | 56,9 | 3,7 / 16 | 16,3 % | 67,4 | 6,3 | 0,54 |
| Talentfabrik, 6 pladser | 2.499 | 40,9 | 3,4 / 13 | 16,5 % | 52,3 | 6,0 | 0,53 |
| Talentfabrik, 8 pladser | 2.499 | 24,4 | 3,1 / 13 | 18,7 % | 33,1 | 6,2 | 0,55 |
| Talentfabrik, 6 pl. + fair auto-salg | 2.499 | 43,2 | 3,3 / 17 | 0 % (fair gebyr betalt 1.307 gange) | 53,9 | 6,1 | **0,00** |
| Balanceret, 6 pl. + fair auto-salg | 2.498 | 35,3 | 2,9 / 12 | 0 % (fair gebyr betalt 1.085 gange) | 47,4 | 5,6 | **0,00** |

Migrerede saves (3 seeds pr. punkt, @5/40/100/400): overløb i 7–34 af 100 klubår, 9–21 % af overløbene uden værdi, tabt 0,05–0,31 pr. klubår. Fair auto-salg dækker også dem.

**Læsning:**
- Overløb er **almindeligt**: i ca. 4 af 10 klubår bliver i gennemsnit 3 spillere (op til 15–17 i store årgange) auto-solgt, fordi gruppen er fuld. Flere pladser (8) halverer hyppigheden, men ændrer ikke tabet, fordi spillerne så bare udløber senere.
- Ca. 1 ud af 5 overløbssalg giver i dag **ingen værdi**. Det bryder beslutning 34's "aldrig stille tab".
- Der er i alt ca. 6 auto-salg pr. klubår, som skal logges i klubhistorikken.

**Anbefalet regel (kun parametre/regler på eksisterende mekanik) [R]:**
1. **Ethvert auto-salg** (udløb eller overløb) udbetaler mindst graduate-gebyret (1 % af ME × stjernefaktor). Fjern årsloftet på 12 og kravet om 2 år i klubben for auto-salg. Målt: 0,00 tabt pr. klubår, ingen balanceeffekt.
2. Ved overløb sendes spilleren **ikke** direkte til salg uden varsel. Han får samme 6-kampdages nedtælling som i gruppen (gruppen må midlertidigt overskride 6 pladser ved klubårets slut) og vises i sæsonafslutningsoverblikket med fair værdi fra start. Ignoreres beslutningen, sker auto-salget ved udløb (beslutning 34's standard). Det er en regelændring på eksisterende mekanik, ikke en ny funktion; den er økonomisk identisk med punkt 1 (salget sker blot 6 kampdage senere) og er ikke simuleret særskilt.
3. Hvert auto-salg skrives til klubhistorikken som én linje (ca. 6 pr. klubår; samles som "4 spillere solgt efter overgangsgruppen" for at undgå støj).

---

## 6. Anbefalede endelige tuningparametre [R]

Alle værdier er de, der er kørt i cfg `N` (`launch2-lib.ts`). Kun parametre og regler på eksisterende mekanik.

| Område | Parameter | Anbefalet | Note |
|---|---|---|---|
| Lønbudget (27) | Loft | 40 % af ME (ligakampdage) | uændret |
| Blødt loft | Træning over loftet | tilladt, pris × `multT` = **1** | "×3 træning" virker ikke (§2) |
| Blødt loft | Luksusskat pr. ligakampdag på lønsum over loftet | `5 × over × (1 + 20 × over/loft)` (**multX 5, prog 20**) | progressionen er det, der holder E6/D1 |
| Blødt loft | Ingen gæld | løn/skat trækkes højst ned til kasse 0; resten fraskrives | eksisterende regel |
| Migration (26) | Grandfathering | lønnen for ældre seniorer op til deres niveau ved migration lægges **additivt** til loftet; kun nye niveauer beskattes | v3; v0–v2 forkastet (§9) |
| Migration (26) | Indfasning | 10 sæsoner | uændret |
| Ringe (28) | Gevinst / pris / maks. | +10 % · `2e4 × mm × 2,5^k` · 10 | vedligehold 0,005 %, fond 0 %, bag flag |
| R7 (29) | Finansiering | ringe/center kun af optjent | uændret |
| Overgangsgruppe (30) | Pladser × kampdage | **6 × 6** | flere pladser hjælper ikke på tab (§5.2) |
| Auto-salg (34) | Fair auto-salg | **graduate-gebyr ved ethvert auto-salg** (udløb og overløb); fjern årsloftet 12 og 2-års-kravet for auto-salg | tab 0,52 → 0,00/klubår |
| Overløb (34) | Varsel | overløb får 6-kampdages nedtælling (gruppen må midlertidigt overskride 6) + én samlet historiklinje | regel, ikke simuleret særskilt |
| Salgsværdi | Stjernepræmie 4–5★ ≤ 27 år | værdi × 2, gulv 0,25 ME × A(alder) × stjernefaktor | balanceneutral; behold for synligheden |
| Pokal | γ / runde / titel / hjemme / sensation | 0,35 / 0,3 ME / +0,6 ME / 0,4 og −0,1 ME / 0,5 ME × båndforskel; store sensationer (≥ 2 bånd) i historikken | 6,1 % af indtægten; 2,35 store sensationer pr. klub pr. 1.000 t |
| Rewarded | Belønning | 0,5 ME, højst 1 pr. rullende 24 t; Remove Ads uden annonce | interstitial-frekvens uændret |
| Empire | Minutter | 400 | hæv ikke yderligere |
| Gruppe 7 (31–35) | Alder | som godkendt (model A) | uændret |

---

## 7. Hvad er stadig åbent [A]

1. **E6 på kanten:** Div 1-andel t200–1.000 er 70,5 % (grænse 70 %; plan/05 B 71,1 %, RC 65,9 %). Kilden er langsom mætning (Q9). Hvis porten skal være grøn med margin, er den mindste skrue prog 20 → 30 (ikke kørt med 20 seeds; prog 10 → 20 flyttede 72,0 → 65,0 % med 5 seeds) [A].
2. **Fraskrevet løn:** 0 gæld, men median 2,9 % (maks. 9,8 %) af den optjente indtægt fraskrives, især efter nedrykning, når ME falder og skatten stiger. Det er tilsigtet modgang, men spilleren skal se det ("løn ikke betalt: træning sat på pause" e.l.) [A].
3. **Migration med blødt loft:** additiv grandfathering giver 0 gæld og maks. opkrævet løn 0,26–0,62 × ME for saves ved t40/100/400 (t5: 2,6–3,3 × ME, fordi ME er lille før ligastart). Men fraskrevet løn de første 60 t efter migration er **1–47 % af indtægten** (t400: 1–4 %, t100: 4–47 %, t40: 27–30 %, t5: 5–29 %; plan/05 med hårdt loft: 0). Kontrolkørsel (seed 1, @40): med hårdt loft er det fraskrevne 0, med blødt loft 426 mio. Kilden er altså luksusskatten på nytrænede niveauer oven på en gammel lønsum. Mulig rettelse (ikke kørt): ingen luksusskat i indfasningens 10 sæsoner for migrerede saves.
4. **Korte/casual sessioner er stadig tørre** (26 % / 32 % med handling). Ikke løsbart med de godkendte parametre (Q6).
5. **Betalende værdi er usynlig** (Q7): fair, men måske for lidt til at sælge pakken. Det er et produkt-/præsentationsspørgsmål.
6. **Autopiloten er en proxy:** alle tal kommer fra regelstyrede strategier (BAL, HK2 osv.). Rigtige spillere kan udnytte luksusskatten mere aggressivt (NAIVE-strategien med lønambition 1,0 gav 0 gæld, titler 9,1 %, dvs. overforbrug straffes).
7. **Langsom drift** i Div 1-andel (55 → 74 % over 2.000 sæsoner) og titler (11,5 → 13,5 %). Ingen eksplosion, men følg den i telemetri.
8. **Seed-støj:** strategi-, karriere- og overgangsgruppe-tabeller har 5–8 seeds. Forskelle under ca. 1,5 pp i titler er ikke signifikante.

---

## 8. Særskilte forslag til nye funktioner ⚠F (IKKE i baseline)

Ingen af disse er i baseline N. Hver kræver særskilt ejergodkendelse.

| # | Forslag ⚠F | Grundlag | Simuleret? |
|---|---|---|---|
| F1 | **Synlige karriereprofiler** (tidlig top / normal / sen blomstring, d = 2), vist fra seniordebut med forventet tilbagegang og stopvindue; nyt felt i save-sektion `age` | §5.1: balanceneutral, gør generationsskiftet planlægbart; skjult variant frarådes | Ja (cp1/cp2, 8 seeds) |
| F2 | **Visning af lønpres og fraskrevet løn** (advarsel før luksusskat, "løn ikke betalt"-hændelse) | §7 punkt 2–3; uden visning føles fraskrivning som skjult straf | Nej (kun UI) |
| F3 | **Sessionsmål for korte sessioner** (f.eks. en lille daglig opgave pr. session, finansieret inden for den eksisterende rewarded-kvote) | Q6: 26 % af korte sessioner har en handling | Nej |
| F4 | **Synlig værdi ved køb** ("næste ring X % nærmere", milepæl ved stort salg) | Q7: forspring findes, men ses ikke | Nej (kun UI) |
| F5 | **Skattefri indfasning for migrerede saves** (ingen luksusskat i de 10 indfasningssæsoner) | §7 punkt 3 | Nej; kandidat til næste kørsel |

---

## 9. Kørte simuleringer (alle faktisk kørt i denne session)

Alle kørsler: integreret sim (`launch2-run.ts` via `launch2-batch.mjs <matrix>`), RC 1.2.0-motoren kun læst, 4 parallelle processer. Seeds er heltal fra 1 og op pr. række. "regular" = 1 aktiv time/dag, gratis, Balanceret, medmindre andet står. Rapport: `simulations/out/launch2-report.txt` (genereret af `launch2-report.ts`). Alle jsonl-filer er gzippet (`*.jsonl.gz`); kør `gunzip` før `launch2-report.ts` genkøres.

| Fil (`simulations/out/`) | Matrix | Kørsler | Seeds | Timer | Indhold |
|---|---|---|---|---|---|
| `launch2-soft` | soft | 35 | 1–5 | 500 | PB, N hårdt, N ×2/×3/×5/×8, N t3 (med autopilotfejl, §2) |
| `launch2-soft2` | soft2 | 50 | 1–5 | 500 | N ×5/×8 g7–g9 (fejl), F ×5, F ×5 p5/p10/**p20**, F ×3 p10 |
| `launch2-gatesv0` | gates (v0) | 80 | 1–20 | 1.000 / 300 | første portpas, lineært ×5 + fejl (forkastet) |
| `launch2-gates` | gates | 80 | 1–20 | 1.000 (gratis) / 300 (paid1, dolphin, whale) | **porte for N** |
| `launch2-ref` | ref | 16 | 1–8 | 1.000 | plan/05 B og RC 1.2.0 + V2 til sammenligning |
| `launch2-strat` | strat | 63 | 1–8 (noprem 1–5) | 500 | AUTO, TF, SK, HK, HK2, NAIVE; HK/HK2/TF uden stjernepræmie |
| `launch2-tg` | tg | 25 | 1–5 | 500 | TF 5/6/8 pladser, TF 6 fair, BAL 6 fair |
| `launch2-career` | career | 24 | 1–8 | 500 | karriereprofiler off/cp1/cp2 |
| `launch2-profiles` | profiles | 116 | 1–8 (betalende 1–5) | 300 / 250 | 6 profiler; rewarded aldrig/Remove Ads × 3 profiler; casual/short × paid1/whale |
| `launch2-long` | long | 6 | 1–6 | 2.000 | langtid |
| `launch2-stress` | stress | 52 | 1–5 (migration 1–3) | 150–460 | 4 chok × t30/t120; migration @5/40/100/400 (v3, additiv grandfathering) |
| `launch2-migv0/v1/v2` | stress (mig) | 3 × 12 | 1–3 | 65–460 | forkastede migrationsvarianter: v0 uden grandfathering, v1 aftagende loftsratio, v2 grandfathering via max() |
| (ikke gemt) | – | 3 | 1 | 100 | kontrol @40: blødt / hårdt loft / hårdt loft + gamle parametre (fraskrevet 426 mio / 0 / 0) |

**I alt 574 kørsler** (571 gemt + 3 kontrolkørsler). Regressionstjek: PB seed 1, 100 t gav samme resultat som plan/05 B. Andre data fra plan/05 er ikke kørt igen; de er kun citeret.

**Antagelser [A]:** 1 sæson ≈ 12 kampdage ≈ 1 aktiv time; ME = gennemsnitlig netto over de seneste 12 ligakampdage; spilleradfærd er autopilot-strategier; betalende profiler som i plan/05 (paid1 = én Empire ved start, dolphin, whale = Empire hver aktive time).
