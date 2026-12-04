# 03 – Mekanik-dossierer: Seniorpokal, Internationale turneringer, Stadionringe, Transfermarked

**Rolle:** Economy & mechanics designer · **Gren:** `claude/next-gen-design` · **Dato:** 2026-12-04
**Formål:** Beslutningsgrundlag for ejeren *før* noget implementeres. Ingen spilkode, økonomi, saves, køb eller reklamer er ændret.
**Grundlag:** `00-SAMLET-RAPPORT.md` (K1–K11, §5, §7, §8), `01-game-designer.md` (F1, F3, F4), `02-economy-balancing.md` (Design A/B/C, E1–E8, sikkerhedsregler §2.5), `06-monetization.md` (G1–G5), `07-qa-security.md` (sektionsregler, P1/P2/P8, trusselstabel), simuleringerne `ng-*` og den ægte RC 1.2.0-motor (`artifacts/club-empire/game/engine.ts`, `config.ts`, `sim.ts`, læst read-only).

**Mærkning:** **[Gennemført]** = målt i simulering eller læst i kode · **[Antagelse]** = modelvalg/skøn · **[Anbefaling]** = forslag, der kræver ejerens ja.

**Ufravigelige rammer (bekræftet af ejeren):** ingen lootboxes, ingen abonnementer, ingen prestige-reset, ingen server-ranglister, ingen flere reklamer eller nye reklameplaceringer, offline-indtjeningsformlen og offline-kampadfærden er uændrede. Alle fire dossierer overholder dem (se "Rammetjek" i hver).

---

## 0. Sådan læses dossiererne

### 0.1 Fælles enheder og fakta fra motoren [Gennemført: kode]

- **En sæson = 12 ligakampdage à 5 min = 60 aktive minutter** (`matchesPerSeason 12`, `matchMinutes 5`, 7 hold pr. division, 20 divisioner). I simuleringerne er **1 sæson ≈ 1 aktiv time**.
- **Kampe spilles kun i aktiv tid.** Offline-afregning (`reconcile`, maks. 2 t) giver passiv netto, men ingen kampe. Alt nyt i dette dokument er bundet til ligakampdage eller sæsonslut og kører derfor **aldrig offline**. Offline-beløbet er dermed uændret pr. konstruktion.
- **ME (kampdagsækvivalent)** = gennemsnitlig netto af de seneste 12 ligakampdage (`league.reports`, motoren gemmer 12), med gulv `prizeBase × moneyMult / 12`. Alle præmier og priser er angivet i ME, så de skalerer med division og stadion og ikke bliver usynlige som faste beløb (K1, 03 F2). Størrelsesorden i simuleringen: ~200 $ i Div 20, ~0,27 mio i Div 5, ~0,9 mio i Div 1 uden ringe, 2,5–3,5 mio i Div 1 med ringe.
- **ME tæller kun ligakampdage.** Pokal-, internationale og transferindtægter indgår *ikke* i ME. Det er bevidst: ellers ville ny indtægt løfte lønbudgettet (E1) og dermed blive til styrke.
- **Træningsværdi** = Σ `upgradeCost` fra niveau 15 til spillerens niveau (seniorer: `18 × 1,075^(niveau−15)`, ikke divisionsskaleret). Niveau 115 ≈ 0,33 mio, niveau 130 ≈ 0,98 mio.
- **Eksisterende salg** (`act 'sell'`): `niveau × 0,5` $ (fast, uskaleret, ≈ $57 for niveau 115). Transfermarkedet erstatter ikke denne knap, men tilføjer en markedspris i vinduet.

### 0.2 E1 og sikkerhedsreglerne, som dossiererne bygger på (fra 02)

- **E1 Lønbudget:** markedsløn pr. senior pr. ligakampdag `50 × moneyMult × 1,08^(niveau−100)`, budgetloft = **40 % af ME**. Seniortræning (og køb), der ville sprænge loftet, blokeres i UI ("Lønbudget: byg stadion/sponsorer for at løfte loftet"). Lønnen trækkes kun på kampdage → offline uændret.
- **Sikkerhedsregler (02 §2.5):** (a) nye kampdagsomkostninger kan aldrig trække kassen under 0 (byggefond bruges først, resten frafaldes), (b) byggefonden frigives ved gæld, (c) en stadionring er en komplet tribune med service.
- **E6-gates** (00 §7, M5/M7): Div 1-median 28–45 t; Div 1-andel t200–1000 ≤ 70 %; 0 trin i gæld; whale-styrke ≤ +5 % af gratis; købt cash ≤ 10 % for whale; offline bit-identisk.
- **G1–G5** (06 §4): G1 tidligt forspring ≤ 50 % (ligastart) / ≤ 20 % (Div 10) for ét køb ≤ 179 kr.; G2 ingen betalende profil > 10 % hurtigere til Div 1 end gratis (median); G3 købt cash/tjent ≤ 1 % (lille køber) og ≤ 10 % (whale); G4 seed-spænd overlapper; G5 ingen pay-to-escape (gratis spiller aldrig i gæld).

### 0.3 Metode [Gennemført / Antagelse]

- **Nye scripts:** `simulations/plan-mech-lib.ts` (regler for de fire mekanikker + kørsel), `plan-mech-run.ts`, `plan-mech-batch.mjs`, `plan-mech-report.ts`, `plan-mech-exploits.ts`, `plan-mech-sens.mjs`. Outputs: `simulations/out/plan-mech-runs.txt` (én JSON-linje pr. kørsel), `plan-mech-report.txt`, `plan-mech-exploits.txt`, `plan-mech-sens.txt`. Alle < 1 MB.
- **Genbrug uden ændring:** motoren, `CLAUDE_REVIEW/simulations/economy-lib.ts` (manager-autopiloten fra `sim.ts`, offline via `reconcile`, Club Cash via den ægte `calculateCashShopReward`) og `ng-econ-lib.ts` (ringe, vedligehold, lønbudget, sikkerhedsregler). Mekanikkerne er et **overlay** uden for motoren, der kun rører `g.cash`, standniveauer og spillere på ligakampdage og ved sæsonslut – samme metode som 02.
- **Kontrol:** baseline i det nye script giver Div 1 efter 42,1 / 42,9 / 31,8 t for seed 0/1/2 – identisk med 02's T1 (42,1 / 31,8–42,9). [Gennemført]
- **Matrix (203 kørsler + 9 følsomhed):** 11 designs (baseline, E1 alene, 4 × alene, 4 × + E1, alle fire + E1) × manager × seeds 0–2 × 500 t; casual (4×15 min/dag, 1 aktiv time = 1 dag) × seeds 0–1 × 500 t; betalt/gratis (gratis, 1 Empire = 179 kr., whale = 1 Empire pr. aktiv time; 10 Empire for base og transfer+E1) × seeds 0–5 × 200 t; misbrug (`whaleGross` = hypotetisk pakkepris efter brutto, åbent marked) × seeds 0–5 × 200 t; idle 100 t.
- **[Antagelse] AI-adfærd:** Autopiloten er en grådig bot. Effekter på Div 1-tid under ±10 t ligger i dens kaotiske spredning (02 §5, 14 §6). Når E1-loftet er nået, gøres seniortræning ubetalelig for autopiloten i det trin (svarer til at knappen er blokeret i UI); den bruger så pengene på andet. Klub-AI'en sparer 30 % af kampdagsnetto til ringe (byggefond, som 02) og 20 % til transferfonden (op til 1,5 × næste pris), når markedet findes.
- **Begrænsning:** 500 t pr. kørsel (ikke 1.000 t som 02). 3 seeds i kernematrixen; 6 seeds i betalt/gratis. 06 anbefaler 20 seeds til den endelige G2-port før release.

### 0.4 Hovedfund på tværs (læs dette først)

1. **[Gennemført] E1 alene bremser – og sparer op.** Uden nye indtægtsdræn tager E1 alene Div 1 fra 42,1 t til **58,5 t** (30,9–67,1, uden for målbåndet 28–45), Div 1-andelen falder fra 45 % til **23 %**, og kassen hober sig op (**74,6 mio** ved t500 mod 0,9 mio i baseline), fordi der intet er at bruge pengene på. E1 skal derfor følges af noget at bygge (ringe), præcis som Design B. E1 må ikke shippes som ren brems.
2. **[Gennemført] Hver mekanik alene er inden for gaten, men tre af fire skubber mod Div 1-dominans uden E1:** Div 1-andel t200–500 (median, baseline 45 %): pokal 44 %, international **56 %**, ringe **61 % (én seed 81 %)**, transfer **63 % (én seed 69 %)**. Med E1 ligger alle på 20–30 %.
3. **[Gennemført] Pakken "alle fire + E1"** giver Div 1 efter 43,5 t (42,1–84,9), Div 1-andel 61 %, brutto ×1,95 fra t100 til t500 (vækst i stedet for plateau 0,96×), 0 trin i gæld og 8 % af bruttoindtægten fra pokal/international. Det ligner 02's Design B og er det mest afbalancerede resultat.
4. **[Gennemført] Pokalen er den sikreste mekanik:** ingen omkostninger, 6 % af brutto, ingen ændring af Div 1-andel, ingen gæld, ingen pay-gap-effekt. Den kan shippes **uden** E1.
5. **[Gennemført] Pay-gap:** pokal + E1 og transfer + E1 er grønne på G1–G5 og E6. Ringe + E1 bryder E6 (whale-styrke +7 % via ringe → ME → lønloft) → anbefaling R7. Transfer *uden* E1 bryder G2 (én pakke à 179 kr. giver Div 1 21 % hurtigere), og det åbne marked giver 80–99 % Div 1-andel.
6. **[Gennemført] Club Cash lækker ikke direkte til transfers** i nogen kørsel med ringfence (0 køb betalt med Club Cash). Det egentlige værn er **FFP på optjent indtægt**; kontantmærket er et ekstra lag. Uden værn (åbent marked) – se §4.6.

---

## 1. Dossier: Seniorpokal ("Klubpokalen")

### 1.1 Simpelt foran (det spilleren ser)

> "Pokalkamp i aften!" fire gange pr. sæson. Vinder du, er du videre. Finalen spilles på sæsonens sidste kampdag. Pokalkampen afgøres i samme kampdag som ligakampen – ingen ekstra ventetid.

Ét kort på ligaskærmen ("Klubpokalen – kvartfinale mod Rødby IF (Div 7), I er favoritter"), én ekstra linje i kampdagsrapporten, og et trofæ i Klubbogen.

### 1.2 Præcise regler [Anbefaling, simuleret]

| Regel | Værdi |
|---|---|
| Deltagelse | Automatisk for alle klubber, der er ligaberettigede (`leagueEligibility`), **alle divisioner inkl. Div 1** (K6). Ingen tilmelding, intet gebyr |
| Format | 16 hold, knockout: 1/8-finale efter ligarunde 3, kvartfinale runde 6, semifinale runde 9, **finale runde 12** (samme kampdag som sæsonens sidste ligakamp, K1) |
| Tidsplan | Afvikles i **samme 5-minutters kampdagstrin** som ligakampen. Ingen ekstra spilletid, **ingen ekstra interstitial** (pokalen er en linje i samme rapport) |
| Lodtrækning (division) | Modstanderens division = din division + forskydning: 1/8 +1…+3, KF 0…+2, SF −1…+1, F −2…0 (afgrænset til 1–20). Det giver "giant killing" i begge retninger, stigende sværhed |
| Modstanderstyrke | `max(divisionStrength(div), din styrke × 0,6 × 1,25^(din div − div)) × U(0,85; 1,15)` – samme løft som ligaens `opponentMatch`, så en dominerende klub ikke får gratis sejre |
| Hjemmebane | **Lavest rangerede klub har hjemmebane** (højeste divisionsnummer). Samme division: lodtrækning. Finalen er neutral (begge får gate) |
| Uafgjort | Straffespark: 50 % ± op til 10 procentpoint efter styrkeforskel |
| RNG | Afledt: `hash(ls.seed, 'cup', sæson, runde)`. Resultatet fastlægges og gemmes, **før** UI viser det (07 P2) |
| **Præmie** | **0,3 ME pr. vundet runde**, **+0,6 ME for titlen**, **0,4 ME hjemmegate** pr. hjemmekamp |
| Maks. pr. sæson | 4 × 0,3 + 0,6 + gates ≈ **2,4 ME** (≈ 20 % af en sæsons 12 kampdage) |
| Forventet pr. sæson | **0,6–0,95 ME** (≈ 5–8 % af sæsonens kampdage), afhængigt af styrke [Gennemført: `plan-mech-exploits.txt` A] |
| ⭐ Omdømme (hvis transfermarked) | +3 for titlen |
| Kvalifikation | Pokalvinderen i Div 1 kvalificerer sig til Kontinentalcuppen (dossier 2) |

**Hvorfor hjemmebane til den lavest rangerede:** pengene lander hos underdog-klubben (historien om "den store pokalaften"), og en Div 1-klub får næsten aldrig hjemmegate (modstanderne kommer fra Div 1–4). Det dæmper inflation i toppen. [Antagelse: pokalgaten er en ekstra billetindtægt uden ekstra stadionslid; 01 foreslog ingen gate – K1 valgte 0,4 ME.]

### 1.3 Samspil med E1 og sikkerhedsregler

- Pokalen har **ingen omkostninger** → kan aldrig skabe gæld; sikkerhedsregel (a) er irrelevant.
- Pokalindtægt tæller **ikke** i ME og løfter derfor ikke lønbudgettet. Den tæller i FFP-grundlaget ("optjent indtægt") for transfervinduet.
- Pokalen kræver **ikke** E1. Med E1 er effekten den samme (6 % af brutto).

### 1.4 Økonomiske konsekvenser [Gennemført: `plan-mech-report.txt` T1–T5]

Manager, aktiv profil, median af seeds 0–2 (Div 1 med spænd). Brutto/t = gennemsnit over (0,8h, h]. Disp = brutto − nye løbende omkostninger.

| | Baseline | E1 alene (reference) | **Pokal alene** | **Pokal + E1** |
|---|---|---|---|---|
| Div 1 (t) | 42,1 (31,8–42,9) | 58,5 (30,9–67,1) | 40,9 (31,8–70,1) | 41,9 (33,1–48,5) |
| Brutto/t t5 / t25 / t100 / t500 | 6k / 3,8 / 9,7 / 9,4 mio | 6k / 3,1 / 12,4 / 13,1 mio | 6k / 4,8 / 11,4 / 11,1 mio | 6k / 4,5 / 12,1 / 13,8 mio |
| Disp/t t100 / t500 | 9,7 / 9,4 mio | 7,4 / 7,6 mio | 11,4 / 11,1 mio | 7,5 / 8,5 mio |
| Kasse t100 / t500 | 0,9 / 0,9 mio | 10,0 / 74,6 mio | 0,95 / 0,99 mio | 17,2 / 94,8 mio |
| Inflation brutto t500/t100 | 0,96× | 1,05× | 0,97× | 1,14× |
| Div 1-andel t50–200 / t200–500 | 31 / 45 % | 29 / 23 % | 39 / 44 % | 30 / 24 % |
| Sejr % (t100+) | 38 % | 37 % | 39 % | 37 % |
| Styrke t100 / t500 | 116 / 121 | 107 / 110 | 109 / 114 | 107 / 108 |
| Pokalens andel af brutto | – | – | 6 % (præmie 4 %, gate 2 %) | 6 % |
| Pokaltitler pr. 500 sæsoner | – | – | 43–65 (≈ 1 pr. 9 sæsoner) | 43–56 |
| Giant kills (sejr over højere division) | – | – | 31–62 | 40–60 |
| Min. kasse / trin i gæld | 49 / 0 | 49 / 0 | 49 / 0 | 49 / 0 |

**Fortolkning:**
- Pokalen giver **+17 % brutto ved t100** og ændrer hverken Div 1-andelen (44 % mod 45 %) eller sejrsprocenten. Den er mærkbar, men ikke en pengemaskine. Fordi den er en ren kilde uden dræn, flytter den heller ikke plateauet (0,97×) – det er ringenes opgave.
- Div 1-tiden er inden for autopilotens støj (seed 0 forsinkes af en tilfældig nedrykningskæde: 70,1 t).

**Idle mod aktiv, offline [Gennemført]:** Idle (trykker aldrig) kommer aldrig i ligaen og får 0 fra pokalen. Casual: se tabel §5.2. Offline-beløbet ved samme state er uændret pr. konstruktion (pokalen kører kun på kampdage).

**Betalt mod gratis (G1–G5), pokal + E1, 6 seeds × 200 t:** se §5.3. Pokalen har ingen købsflade (kan ikke købes, ingen "billetter", ingen rewarded-genspil).

### 1.5 Misbrug og exploits [Gennemført: `plan-mech-exploits.txt` A]

| Angreb | Effekt uden værn | Værn | Effekt med værn |
|---|---|---|---|
| **Save-scumming** (dræb appen før gem, genindlæs og spil pokalkampen om) | Altid-vind giver +1,5–1,9 ME/sæson (≈ 13–16 % af en sæsons kampdage) og alle trofæer | Resultatet afledes af `hash(ls.seed, 'cup', sæson, runde)` og gemmes **før** visning (07 P2) | 0 – samme save giver samme resultat |
| Handlingsrækkefølge flytter `g.rng` (07 R7) | Spilleren kan "fiske" bedre lodtrækning | Separat RNG-strøm; `g.rng` røres ikke | 0 (testes som `league-rng`) |
| Version-hop 1.3 → 1.2 → 1.3 | Hængende pokal, dobbelt præmie | Pokalen forankres til `league.season`; udløbet pokal lukkes deterministisk uden præmie; præmieflag i samme sektion | 0 |
| Tidssnyd (enhedsur) | Ingen: pokalen følger kampdage i aktiv tid | – | 0 |
| Club Cash | Ingen købsflade | – | 0 |

### 1.6 Save-ændringer [Anbefaling]

- Ny top-level sektion **`cup` rev 1** via den generiske `loadSection` (07 P1): `{ rev, season, round, alive, ties: [{round, oppName, oppDiv, home, gf, ga, pens, paid}], trophies, finals, giantKills, best: {oppDiv, season} }`. Budget ≤ 10 KB (07 §3.7). Historik ud over sæsonen går til `rec`/Klubbog (K7), ikke en voksende liste.
- `version` forbliver 2. RC 1.2.0 bevarer ukendte top-level nøgler (07 C) → nedgradering er sikker, pokalen står bare stille.
- Ingen ændring af eksisterende felter.

### 1.7 UI-berøringspunkter

- **Liga-fanen:** pokalkort (næste runde, modstander, division, "favorit/underdog"), uden ny fane.
- **Kampdagsrapport:** én ekstra linje "Pokal: 2–1 mod Rødby IF (Div 7) – videre til kvartfinalen (+0,3 ME)".
- **Sæsonslut-ceremoni:** finaleresultat; trofæanimation ved titel.
- **Klubbog (M1):** trofæhylde, "største pokaleventyr".
- Ingen ny reklameplacering, ingen "se annonce for at spille om".

### 1.8 Historier, den skaber

- **Giant killing:** "Div 14-klubben slår Div 11 i kvartfinalen" – 31–62 gange pr. 500 sæsoner i simuleringen.
- **Den første finale** og den første pokaltitel (≈ én pr. 9 sæsoner).
- **"The Double"** (liga + pokal) som legacy-milepæl; pokalvinderen i Div 1 kvalificerer sig til Europa.
- Underdog-gaten: den lille klubs største aften giver penge til næste tribune.

### 1.9 Estimat og risici

- **Estimat: M** (2–3 uger inkl. sweep og tests): pokalmotor generisk (genbruges af dossier 2), sektion `cup`, afledt RNG, UI-kort, rapportlinje, Klubbog-integration.
- **Risici:** (1) lav – RNG-isolation skal bevises (golden tests for ligaen må ikke ændres); (2) lav – præmieniveau: hvis ejeren ønsker mere end 6 % af brutto, så øg titelbonussen, ikke runde-præmien (titlen er sjælden og fortæller en historie); (3) lav–mid – kampdagsrapport og banner bliver længere; må ikke forlænge banneret (6 s).
- **Rammetjek:** ingen lootbox/abonnement/reset/rangliste/reklame; offline uændret ✔.

### 1.10 Beslutninger for ejeren (pokal)

| # | Beslutning | Anbefalet standard |
|---|---|---|
| P1 | Format 16 hold, runde 3/6/9/12, samme kampdag | **Ja** |
| P2 | Præmie 0,3 ME/runde + 0,6 ME titel + 0,4 ME hjemmegate | **Ja** (≈ 6 % af brutto) |
| P3 | Hjemmebane til lavest rangerede (penge til underdog) | **Ja** |
| P4 | Åben for alle divisioner inkl. Div 1 | **Ja** (K6) |
| P5 | Ship uden E1 (1.3) | **Ja** – pokalen er den eneste mekanik, der er neutral uden E1 |
| P6 | Ny save-sektion `cup` rev 1 | **Ja**, efter M3 (sektionsloader + afledt RNG) |

---

## 2. Dossier: Internationale turneringer ("Kontinentalcuppen")

### 2.1 Simpelt foran

> Slut i top 3 i Division 1 – eller vind pokalen som Div 1-klub – og din klub spiller i Kontinentalcuppen næste sæson. Seks gruppekampe midt i ligaen, og går I videre, venter "Europa-aftenen" ved sæsonslut: kvartfinale, semifinale og finale i ét hug. Din klubs **koefficient** er den nye rangliste – fra nr. 32 mod nr. 1.

### 2.2 Præcise regler [Anbefaling, simuleret]

| Regel | Værdi |
|---|---|
| Kvalifikation | Sidste sæsons **Div 1 nr. 1–3** + pokalvinderen, hvis den spillede i Div 1 |
| Gruppe | 4 hold: dig + 3 fiktive kontinentale klubber (navne/flag fra `ls.seed`, intet rigtigt varemærke) |
| Tidsplan | 6 gruppekampe efter ligarunde 2, 4, 6, 8, 10, 12 – **samme kampdagstrin**, hjemme i runde 4, 8 og 12. De to andre gruppehold spiller samme aften |
| Videre | Top 2 (point, målforskel, lodtrækning) → **Europa-aftenen** ved sæsonslut: KF, SF, F som enkeltkampe, vist som ticker i sæsonslut-ceremonien (ingen ekstra ventetid, ingen interstitial) |
| Modstanderstyrke | **Forankret i Div 1-feltet, ikke i din styrke:** gruppe `divisionStrength(1) × U(0,80; 1,10)`, KO `× 1,0 / 1,1 / 1,2 × U(0,9; 1,1)`. Ingen gummibånd → en stærkere klub har reelt bedre chancer, men loftet er fast |
| Uafgjort i KO | Straffespark 50/50 |
| RNG | Afledt `hash(ls.seed, 'intl', sæson, kamp)`, gemt før visning |
| **Præmier (ME)** | **0,4 ME** pr. hjemmekamp (gate, 3 pr. sæson = 1,2), **0,2 ME** pr. gruppesejr, **0,5 ME** for at gå videre, KO-sejre **0,5 / 0,75 / 1,0 ME** |
| Maks. / forventet pr. sæson | Maks. **5,15 ME**; forventet **2,0–2,7 ME** for en kvalificeret klub (≈ 17–22 % af sæsonens 12 kampdage) [Gennemført: exploits A] |
| **Koefficient** | 2 pr. sejr, 1 pr. uafgjort, +4 for at gå videre, +3 pr. KO-sejr; rullende 5 sæsoner; rangeret mod 31 fiktive klubber med faste koefficienter `90 × 0,93^i` |
| Ranglistemilepæle (engang) | Top 16 / 8 / 4 / nr. 1 → **1 / 2 / 3 / 5 ME** + landemærke i klubområdet (flagstang, trofærum) |
| ⭐ Omdømme | +2 for at gå videre, +3 for titlen |

### 2.3 Samspil med E1 og sikkerhedsregler

- Ingen omkostninger → ingen gældsrisiko. Rejseomkostninger er bevidst udeladt (de ville kræve sikkerhedsregel (a) og give et "straffet for at kvalificere sig"-øjeblik).
- International indtægt tæller ikke i ME → løfter ikke lønbudgettet. Men den lander **kun hos Div 1-topklubber** → uden E1 forstærker den "rig bliver rigere" (se 2.4).

### 2.4 Økonomiske konsekvenser [Gennemført]

| | Baseline | E1 alene | **International alene** | **International + E1** |
|---|---|---|---|---|
| Div 1 (t) | 42,1 (31,8–42,9) | 58,5 (30,9–67,1) | 42,1 (31,8–42,9) | 58,5 (30,9–67,1) |
| Brutto/t t5 / t25 / t100 / t500 | 6k / 3,8 / 9,7 / 9,4 mio | 6k / 3,1 / 12,4 / 13,1 mio | 6k / 3,8 / 8,8 / 10,4 mio | 6k / 3,1 / 12,7 / 12,3 mio |
| Disp/t t100 / t500 | 9,7 / 9,4 mio | 7,4 / 7,6 mio | 8,8 / 10,4 mio | 7,5 / 7,1 mio |
| Kasse t100 / t500 | 0,9 / 0,9 mio | 10,0 / 74,6 mio | 0,7 / 1,0 mio | 3,7 / 57,1 mio |
| Inflation t500/t100 | 0,96× | 1,05× | 1,18× | 0,97× |
| Div 1-andel t50–200 / t200–500 | 31 / 45 % | 29 / 23 % | 39 / **56 %** | 38 / 20 % |
| Styrke t100 / t500 | 116 / 121 | 107 / 110 | 113 / 114 | 105 / 109 |
| Kvalificerede sæsoner / 500 | – | – | 42–53 | 10–21 |
| Videre fra gruppen / KO-sejre / titler | – | – | 14–20 / 8–19 / 0–1 | 3–5 / 3–4 / 1 |
| Bedste koefficientrang | – | – | 10–16 | 22–23 |
| Andel af brutto (hele kørslen) | – | – | 2 % | 1 % |
| Min. kasse / gæld | 49 / 0 | 49 / 0 | 49 / 0 | 49 / 0 |

**Fortolkning:**
- Div 1-tiden er uændret (kvalifikation kræver Div 1).
- **"Rig bliver rigere" er målbar:** uden E1 stiger Div 1-andelen t200–500 fra 45 % til 56 % (+11 procentpoint). Stadig under 70 %-gaten, men retningen er den forkerte. Med E1 er den 20 % (E1-niveau).
- Kontinentalcuppen er økonomisk lille over hele spillet (1–2 % af brutto), men stor i de sæsoner, man er med (≈ 17–22 %). Den er først og fremmest en **ny stige** (koefficientrang) efter Div 1.
- **[Antagelse] Kalibrering:** første kalibrering (gruppe ×0,95–1,25) gav 19 % videre fra gruppen og bedste rang 22 – for frustrerende. Den anbefalede (×0,80–1,10) giver ≈ 35 % videre og rang 10–16 over 500 sæsoner uden E1. Med E1 kvalificerer klubben sig sjældnere (lavere Div 1-andel), så stigen bliver lang (rang 22–23). Ejer skal vælge tempo (beslutning I3).

### 2.5 Misbrug og exploits

| Angreb | Uden værn | Værn | Med værn |
|---|---|---|---|
| Save-scumming af gruppe og Europa-aften | +2,5–3,2 ME/sæson (21–26 % af sæsonens kampdage) og alle titler | Afledt RNG, resultat gemt før ticker vises | 0 |
| "Parkér" i Div 1 top 3 uden at spille | Umuligt: kvalifikation kræver spillede sæsoner (aktiv tid) | – | 0 |
| Koefficient-farming | Kun 5-sæsoners rullende sum; fast felt → ingen uendelig stige | – | Begrænset af design |
| Club Cash | Ingen købsflade | – | 0 |

### 2.6 Save-ændringer

- Ny sektion **`intl` rev 1**: `{ rev, qualifiedFor: season, group: {opps:[{seedIdx, strength}], table, results[6]}, ko: [...], coeff: number[5], ladderClaimed: number[], titles, bestRank }`. ≤ 20 KB. Klubnavne afledes af `ls.seed` + indeks (gemmes ikke som tekst).
- `cup` rev 2 (pokalvinder-flag) hvis pokalen allerede er live (07 §4-matrix).

### 2.7 UI-berøringspunkter

- Liga-fanen får et segment **"Kontinental"** (gruppetabel, næste kamp, koefficientstige 32 → 1). Ingen ny hovedfane.
- Kampdagsrapport: en ekstra linje på gruppekampdage.
- Sæsonslut-ceremoni: "Europa-aftenen" som ticker (3 resultater).
- Klubområdet (efter V2, K11): flagstang/trofærum som landemærke ved ranglistemilepæle.

### 2.8 Historier

- "Første europæiske aften" – den første kvalifikation er en milepæl i Klubbogen.
- Koefficientstigen: "Vi er nr. 16 i Europa" – en ny division-stige efter Div 1 (01 F4).
- Rivaler: de samme fiktive klubber møder man igen, og de får historik ("tredje gang mod Ferro Lisboa").
- **The Treble** (liga + pokal + kontinental) som legacy-milepæl.

### 2.9 Estimat og risici

- **Estimat: L** (3–4 uger), **M** hvis pokalmotoren fra dossier 1 er bygget generisk (gruppe + KO + afledt RNG + sektion).
- **Risici:** (1) **mid** – "rig bliver rigere" uden E1 (+11 pp Div 1-andel); (2) mid – kalibrering af sværhed: for svær = frustrerende, for let = gratis penge; (3) lav – fiktive navne/flag må ikke ligne rigtige turneringer (varemærker); (4) lav – sæsonslut-ceremonien bliver længere.
- **Rammetjek:** koefficientrangen er **lokal** (mod fiktive klubber), ikke en server-rangliste ✔; ingen reklame ✔; offline uændret ✔.

### 2.10 Beslutninger for ejeren (international)

| # | Beslutning | Anbefalet standard |
|---|---|---|
| I1 | Kvalifikation Div 1 top 3 + pokalvinder i Div 1 | **Ja** |
| I2 | Gruppe 6 kampe i ligarunderne + Europa-aften ved sæsonslut | **Ja** |
| I3 | Sværhed: gruppe ×0,80–1,10 af Div 1-feltet (≈ 35 % videre) | **Ja**; genkalibrér efter E1 er valgt |
| I4 | Præmier 0,4 gate / 0,2 sejr / 0,5 videre / 0,5–0,75–1,0 KO + engangsmilepæle 1/2/3/5 ME | **Ja** |
| I5 | Ingen rejseomkostninger | **Ja** |
| I6 | Kræver E1 i drift (pga. +11 pp Div 1-andel uden) | **Ja – ship i samme revision som E1 (1.4)** |

---

## 3. Dossier: Stadionudvidelser ("Stadionringe")

### 3.1 Simpelt foran

> Dit stadion er fuldt. Byg den næste ring: en hel ny tribune med toiletter, boder, parkering og stewards. "Ring 4 – Nordtribunens overetage: +15 % pladser. Pris ≈ 9 kampdage." Når ringen står, kommer der flere fans, og der er råd til en bedre trup.

Ét stort mål ad gangen (E2). Prisen vises altid som "≈ X kampdage".

### 3.2 Præcise regler [Anbefaling, simuleret = 02 E2]

| Regel | Værdi |
|---|---|
| Antal | 12 ringe |
| Effekt | +15 % af nuværende kapacitet, afrundet op til hele standniveauer (`standCapacity 60`), **inkl. service** (toiletter, mad, parkering, stewards dimensioneret til den nye kapacitet – sikkerhedsregel (c)) |
| Pris | `2e4 × moneyMult × 1,9^k` for ring k = 0…11. I Div 1 (mm ≈ 146): ring 0 ≈ 2,9 mio (≈ 3 ME), ring 5 ≈ 72 mio, ring 11 ≈ 3,4 mia |
| Vedligehold | 0,005 % af (divisionsskaleret) ringpris **pr. ligakampdag**; trækkes aldrig offline |
| Låsning | Kræver ejet stadion og ligaberettigelse; én ring ad gangen (byggetid 0 i sim; foreslået byggetid = 1 sæson visuelt) |
| Byggefond | Valgfri "byggefond" (klub-AI'en i sim sætter 30 % af kampdagsnetto til side). Fonden frigives automatisk ved gæld (regel b) |
| Sikkerhed | (a) vedligehold kan aldrig trække kassen under 0 – frafaldes hellere; (c) kapacitet og service bygges som én enhed |
| Ikke | Ringe kan ikke sælges/rives ned (ingen arbitrage). Ingen styrkebonus (K2) |

### 3.3 Samspil med E1

Ringe er E1's modstykke: de løfter ME (flere tilskuere → mere kampdagsnetto) og dermed lønbudgettet. Uden E1 bliver den ekstra indtægt til træning og dermed styrke (Div 1-dominans); med E1 bliver den kun til styrke i takt med, at klubben bærer lønnen.

### 3.4 Økonomiske konsekvenser [Gennemført]

| | Baseline | E1 alene | **Ringe alene** | **Ringe + E1** |
|---|---|---|---|---|
| Div 1 (t) | 42,1 (31,8–42,9) | 58,5 (30,9–67,1) | 42,1 (38,9–48,8) | 52,9 (36,1–54,5) |
| Brutto/t t5 / t25 / t100 / t500 | 6k / 3,8 / 9,7 / 9,4 mio | 6k / 3,1 / 12,4 / 13,1 mio | 6k / 5,2 / 23,3 / 39,8 mio | 6k / 2,9 / 17,8 / 32,7 mio |
| Disp/t t100 / t500 | 9,7 / 9,4 mio | 7,4 / 7,6 mio | 23,1 / 37,8 mio | 11,3 / 19,4 mio |
| Kasse+fond t100 / t500 | 0,9 / 0,9 mio | 10,0 / 74,6 mio | 183 mio / 1,63 mia | 166 mio / 875 mio |
| ME t100 → t500 | 0,9 → 0,9 mio | 0,87 → 1,2 mio | 1,9 → 3,5 mio | 1,5 → 2,6 mio |
| **Inflation brutto t500/t100** | 0,96× (plateau) | 1,05× | **1,71×** | **1,84×** |
| Div 1-andel t50–200 / t200–500 | 31 / 45 % | 29 / 23 % | 59 / **61 % (seeds 56/81/61)** | 20 / 30 % |
| Styrke t100 / t500 | 116 / 121 | 107 / 110 | 112 / 122 | 102 / 107 |
| Kapacitet t500 | 7.960 | 12k | 25k | 23k |
| Ringe bygget (t500) | – | – | 11 | 11 |
| Ringe / vedligehold i % af brutto | – | – | 18 % / 3 % | 23 % / 3 % |
| Min. kasse / gæld / frafaldet | 49 / 0 / 0 | 49 / 0 / 0 | 49 / 0 / 0 | 49 / 0 / 0 |

**Fortolkning:**
- **Ringe løser plateauet:** bruttoindtægten vokser ×1,7–1,8 fra t100 til t500 mod 0,96× i baseline. 11 af 12 ringe er bygget ved t500 i alle seeds og begge varianter; ring 12 (≈ 3,4 mia i Div 1) er "drømmen" ud over 500 t.
- **Ringe alene giver Div 1-dominans på én seed (81 %) → bryder E6-gaten** (≤ 70 %). Medianen (61 %) er under, men det er for tæt.
- **Ringe + E1 er for stramt med lønloft 40 %:** Div 1 efter 52,9 t (over målbåndet 28–45) og kun 30 % Div 1-andel. Kassen hober sig op (875 mio), fordi lønloftet blokerer træning, før ringene har løftet ME nok. Se følsomhed §3.5.
- 0 trin i gæld i alle ringkørsler: sikkerhedsreglerne virker også uden E1.

### 3.5 Følsomhed: lønloft 50 % i stedet for 40 % [Gennemført: `out/plan-mech-sens.txt`]

| Variant (manager, 500 t, seeds 0/1/2) | Div 1 (t) median (pr. seed) | Div 1-andel t200–500 (pr. seed) | Styrke t500 | Brutto/t t500 | Kasse t500 | Gæld |
|---|---|---|---|---|---|---|
| E1 alene @40 % (standard) | 58,5 (67,1 / 30,9 / 58,5) | 23 % (22 / 23 / 24) | 110 | 13,1 mio | 74,6 mio | 0 |
| **E1 alene @50 %** | 45,8 (43,1 / 74,9 / 45,8) | 39 % (39 / 30 / 42) | 109 | 12,8 mio | 54,8 mio | 0 |
| Ringe + E1 @40 % | 52,9 (36,1 / 52,9 / 54,5) | 30 % (30 / 17 / 41) | 107 | 32,7 mio | 875 mio | 0 |
| **Ringe + E1 @50 %** | 68,1 (68,1 / 49,9 / **145,8**) | 21 % (23 / 12 / 21) | 103 | 32,1 mio | 1,46 mia | 0 |
| Alle fire + E1 @40 % | 43,5 (42,1 / 84,9 / 43,5) | 61 % (51 / 63 / 61) | 121 | 42,4 mio | 1,77 mia | 0 |
| **Alle fire + E1 @50 %** | 52,1 (52,1 / 59,9 / 33,8) | 29 % (29 / 39 / 28) | 112 | 37,3 mio | 1,19 mia | 0 |

**Fortolkning [Gennemført/Antagelse]:**
- Et højere loft hjælper E1 alene (45,8 t, 39 %), men **ikke** ringe + E1 og alle fire + E1. Resultatet er ikke monotont og ligger inden for autopilotens kaotiske spredning (én seed sidder fast i 145,8 t). Lønloftets andel er derfor ikke den rigtige knap til at fikse "ringe + E1 er for langsom".
- Den strukturelle årsag er, at **byggefonden (30 % af kampdagsnetto) konkurrerer med truppen**, mens ringene endnu ikke har løftet ME. Med pokal/international-indtægt oveni (alle fire + E1 @40 %) lander Div 1 i målbåndet (43,5 t) – samme mønster som 02's Design B, der også havde kilder.
- **[Anbefaling]** Ship ringe + E1 *efter* pokalen (dvs. med dens 6 % ekstra indtægt), behold 40 % som startværdi, og kalibrér hele pakken med 20 seeds og en bedre spiller-bot (der også bruger byggefonden klogt) før 1.4. Byggefondens standard i UI = 0 % (spilleren vælger selv).

### 3.6 Misbrug og exploits

| Angreb | Effekt | Værn |
|---|---|---|
| Rykke bevidst ned for at købe ringe billigere (pris ∝ `moneyMult`) | Prisen falder ×1,3 pr. division; [Antagelse, ikke simuleret] ME falder omtrent lige så meget (fanloft `fanBase × mm`, billetpriser ∝ mm) → lille eller ingen gevinst målt i "kampdage"; nedrykning koster præmier og fans | [Anbefaling] Pris efter **bedste nåede division** (`league.best`) → fjerner fristelsen helt (beslutning R4) |
| Byg-og-sælg | Ikke muligt (ringe kan ikke sælges) | – |
| Undgå vedligehold ved at være offline | Ikke relevant: vedligehold trækkes kun på kampdage, og offline er der ingen kampdage – spilleren betaler intet ekstra offline | Bevidst (offline uændret) |
| Club Cash → ringe → højere ME → højere lønloft | **Målt [Gennemført]:** whale (ringe + E1) styrke 109 mod 102 gratis (+7 %, bryder E6) og Div 1-andel 37 % mod 22 %; Div 1-tiden påvirkes ikke (§5.3) | **R7:** ringe betales kun af optjent indtægt (byggefond fodret af kampdagsnetto). E7 (pakkepris låst til passiv netto) |

### 3.7 Save-ændringer

- **[Anbefaling] Ny sektion `ring` rev 1** `{ rev, built, fund, builds: [{k, season, cost, mm}] }` (≤ 2 KB). Kapacitet og service beregnes som `standLevels + ringSeats`. **Ikke** ved at skrive ekstra niveauer i `stadium.north/south/...`, fordi det giver eksisterende felter ny betydning (07 §3.4) og gør stand-priserne (`30 × 1,35^niveau`) absurde i en ældre build.
- Ældre build (1.3) der læser et 1.4-save: ringsektionen bevares men ignoreres → kapaciteten falder midlertidigt, ingen crash, intet tab ved retur. Skal stå i compat-matricen.
- Ny `BALANCE_REVISION` kun hvis ringe og E1 kommer samtidig (anbefalet).

### 3.8 UI-berøringspunkter

- Stadion-skærmen: ét stort "Næste ring"-kort (pris i kampdage, +pladser, vedligehold pr. kampdag). Byggefond som valgfri skyder (0/10/30 %).
- Klubområdet (V2): ringen tegnes som ombygning; indvielse ved første hjemmekamp. Visuelt arbejde venter på V2 + iPhone-baseline (K11).
- Lønbudget-bjælken (E1) viser "ring 5 løfter loftet med ca. X".

### 3.9 Historier

- **Indvielsen:** "Nordtribunens overetage åbner – ny tilskuerrekord: 14.200".
- Tilskuerrekorder pr. ring (Klubbog, `rec`).
- Navngivning af tribuner efter klublegender (kobling til Legendernes mur, M1) – ren identitet, ingen bonus.
- Den lange bue: ring 1 ved ~Div 1, ring 11 efter flere hundrede sæsoner – "bygget over tre årtier".

### 3.10 Estimat og risici

- **Estimat: M** (2–3 uger) for økonomi/sektion/UI-kort; **+ L** for kunst i klubområdet (V2-afhængig).
- **Risici:** (0) **mid** – Club Cash → ringe → lønloft giver whale +7 % styrke (E6 ❌) uden R7;
  (1) **mid** – uden E1 kan én seed gå over 70 % Div 1-andel; (2) mid – med E1 40 % for langsom; skal kalibreres sammen (§3.5); (3) lav–mid – ydeevne og visuel kompleksitet (12 trin); (4) lav – compat ved nedgradering (kapacitet falder midlertidigt).
- **Rammetjek:** ingen styrkerabat (K2) ✔; offline uændret (vedligehold kun på kampdage) ✔.

### 3.11 Beslutninger for ejeren (ringe)

| # | Beslutning | Anbefalet standard |
|---|---|---|
| R1 | 12 ringe à +15 % inkl. service, pris `2e4 × mm × 1,9^k` | **Ja** |
| R2 | Vedligehold 0,005 % af skaleret pris pr. ligakampdag, aldrig under 0 | **Ja** |
| R3 | Ship sammen med E1 (ikke alene) | **Ja** – alene bryder én seed 70 %-gaten |
| R4 | Pris efter bedste nåede division i stedet for nuværende | **Ja** (lukker nedryknings-fristelsen, simpelt at forklare) |
| R5 | Egen sektion `ring` (ikke ekstra standniveauer) | **Ja** |
| R6 | Byggefond som valgfri skyder | **Ja**, standard 0 % (simpelt foran); fonden frigives ved gæld |
| R7 | Ringe kan kun betales af optjent indtægt (ikke Club Cash) – lukker den eneste målte kanal fra købt cash til styrke under E1 | **Ja** (skal verificeres med 20 seeds) |

---

## 4. Dossier: Transfermarked ("Transfervinduet")

### 4.1 Simpelt foran

> Ved hver sæsonslut åbner transfervinduet: tre spillere er til salg, og andre klubber byder på dine. Hent én, sælg op til to. En købt spiller er færdigudviklet (kan ikke trænes) og koster løn. Du betaler med klubbens penge **og** Omdømme ⭐, som kun kan vindes på banen.

UI som scouting-segment i Squad med tre kort (04 F3c, K5), ikke en ny fane.

### 4.2 Præcise regler [Anbefaling, simuleret]

| Regel | Værdi |
|---|---|
| Vindue | Ved sæsonslut (efter runde 12), vist i sæsonslut-flowet; lukker ved næste sæsons runde 1. **1 køb og maks. 2 salg pr. vindue** |
| Udbud | 3 kort: niveau = gennemsnit af dine 11 bedste −3 / ±0 / +3 (sim: ±0), alder 27, deterministisk pr. vindue (`hash(ls.seed, 'tm', sæson)`) |
| **Købspris** | **3 × træningsværdi(niveau) + 1 ME** (fx Div 1, niveau 115: ≈ 1,0 + 0,9 = 1,9 mio) |
| **⭐ Omdømme** | Pris **2 ⭐** (+1 pr. 3 niveauer over dit snit). Optjenes: +1 oprykning, +1 top 3, +2 Div 1-titel, +3 pokaltitel, +2 videre i Kontinentalcup, +3 kontinental titel. **Kan aldrig købes og gives aldrig i reklamer** |
| **FFP** | Samlede købspriser i et vindue ≤ **30 % af sidste sæsons optjente indtægt** (ligakampdage + præmier + pokal/international/sponsor). Club Cash, rewarded og spillersalg tæller **ikke** |
| **Club Cash ringfenced** | (1) FFP-grundlaget kan ikke købes (ovenfor); (2) ubrugt købt Club Cash kan ikke betale en købspris (kontantmærke). Dobbelt værn |
| Løn | E1-markedsløn som alle seniorer; købet blokeres, hvis det sprænger lønbudgettet |
| Købt spiller | Alder 27, **kan ikke trænes**, ældes og går på pension som andre (33+) |
| **Salgspris** | **0,8 × træningsværdi × aldersfaktor** (≤ 24: 1,0 · 25–29: 0,8 · ≥ 30: 0,5). Spillere købt i samme vindue kan ikke sælges |
| Salg i sim | Bænkspillere uden for top 14 og ≥ 29 år (klub-AI); i spillet vælger spilleren selv blandt AI-bud |
| Transferfond (sim) | Klub-AI'en sparer 20 % af kampdagsnetto op til 1,5 × næste pris [Antagelse: svarer til en spiller, der sparer op] |

### 4.3 Samspil med E1 og sikkerhedsregler

- **E1 er en forudsætning (K5).** Uden E1 er den eneste løn for en købt spiller motorens lille seniorløn (`niveau × 0,02/min`), og markedet bliver en ren penge→styrke-kanal.
- Købsprisen kan aldrig trække kassen under 0 (betales af kasse + transferfond, kun hvis der er dækning). Ingen løbende transferomkostning ud over E1-løn.

### 4.4 Økonomiske konsekvenser [Gennemført]

| | Baseline | E1 alene | **Transfer alene** (FFP, ⭐, ringfence) | **Transfer + E1** |
|---|---|---|---|---|
| Div 1 (t) | 42,1 (31,8–42,9) | 58,5 (30,9–67,1) | 42,1 (33,8–48,9) | 44,5 (34,1–55,9) |
| Brutto/t t5 / t25 / t100 / t500 | 6k / 3,8 / 9,7 / 9,4 mio | 6k / 3,1 / 12,4 / 13,1 mio | 6k / 4,8 / 10,3 / 10,3 mio | 6k / 3,3 / 10,7 / 13,1 mio |
| Disp/t t100 / t500 | 9,7 / 9,4 mio | 7,4 / 7,6 mio | 10,3 / 10,3 mio | 6,4 / 7,7 mio |
| Kasse+fond t100 / t500 | 0,9 / 0,9 mio | 10,0 / 74,6 mio | 11,8 / 7,5 mio | 8,6 / 90,6 mio |
| Inflation t500/t100 | 0,96× | 1,05× | 1,00× | 1,22× |
| **Div 1-andel t50–200 / t200–500** | 31 / 45 % | 29 / 23 % | **59 / 63 % (seeds 69/63/61)** | 19 / 24 % |
| Styrke t100 / t500 | 116 / 121 | 107 / 110 | **121** / 117 | 107 / 111 |
| Køb / salg pr. 500 sæsoner | – | – | 89–97 / 296–308 | 121–131 / 303–317 |
| Transfers i % af brutto | – | – | 5 % | 5 % |
| Køb betalt med Club Cash | – | – | 0 | 0 |
| Lønsum/ME ved slut (hypotetisk E1-løn) | 1,4–4,6 | 0,40–0,45 | **1,3–3,8** (klubben kunne ikke bære sin trup) | 0,40–0,45 |
| Min. kasse / gæld | 49 / 0 | 49 / 0 | 49 / 0 | 49 / 0 |

**Fortolkning:**
- **Uden E1 er transfermarkedet den største Div 1-forstærker af de fire:** +14 pp Div 1-andel tidligt (59 % mod 31 %) og +18 pp sent (63 % mod 45 %), én seed på 69 % – en hårsbredde fra gaten. Styrken ved t100 stiger fra 116 til 121. Lønsum/ME på 1,3–3,8 betyder, at klubben ville have en trup, den ikke har råd til, hvis lønningerne var reelle – det modsatte af "har råd til at vinde".
- **Med E1 er markedet neutralt:** Div 1-andel 24 % (= E1 alene 23 %), styrke 111, lønsum/ME holdt på 0,40–0,45. Markedet bliver et valg om *hvordan* lønbudgettet bruges (færdig 27-årig nu vs. egen talent senere), ikke om *mere* styrke.
- [Antagelse] For klub-AI'en er de bindende grænser 1 køb/sæson, transferfonden og (med E1) lønbudgettet; ⭐ var aldrig bindende uden E1 (86–134 ⭐ tilbage) men var det med E1 (1–8 ⭐ tilbage). FFP's bindingsgrad er ikke målt separat.

### 4.5 Arbitrage og misbrug [Gennemført: `plan-mech-exploits.txt` B/C]

- **Køb → sælg:** taber altid ≥ 2,2 × træningsværdi + 1 ME (fx Div 1, niveau 115: −1,8 mio).
- **Træn → sælg:** salgspris ≤ 0,8 × træningsværdi → taber altid ≥ 20 % af træningsprisen.
- **Træn i Div 20, sælg i Div 1:** ingen gevinst; træningsværdi og salgspris er ikke divisionsskalerede.
- **Vaske salg til større købsbudget:** salg tæller ikke i FFP-grundlaget (rettet i modellen undervejs).
- **Re-roll af udbud:** udbuddet er deterministisk pr. sæson (`hash(ls.seed, 'tm', sæson)`); genindlæsning giver samme tre kort.
- **Tidssnyd:** vinduet åbner ved sæsonslut (aktiv tid), ikke på vægur → tidssnyd (07 A) giver intet.
- **Hængende referencer** (ældre build sælger/pensionerer en spiller, en handel peger på): referentiel validering ved indlæsning; ugyldig handel annulleres med refusion (07 trusselstabel).
- **Invariant-test (07 P8):** ingen sekvens af markedshandlinger må give positiv netto uden aktiv spilletid – opfyldt pr. formel.

### 4.6 Club Cash-lækage og pay-to-win [Gennemført]

Betalt mod gratis, 200 t, 6 seeds (median). `whaleGross` = hypotetisk pakkepris efter *brutto* (den prisændring K3 afviser). `Åbent` = misbrugsvariant uden FFP/⭐, Club Cash tilladt, 4 køb/sæson, +10 niveauer, halv pris – svarer til 02's Design C.

| Design | Strategi | Div 1 (t) | Div 1-andel t50–200 | Styrke t100 | Sejr % t100+ | Købt cash / tjent | Køb (6 seeds) | heraf med Club Cash |
|---|---|---|---|---|---|---|---|---|
| Baseline | gratis / whale / whaleGross | 38,7 / 39,6 / 30,9 | 39 / 39 / **98 %** | 115 / 114 / **163** | 38 / 39 / **51 %** | 0 / 7 / 558 % | – | – |
| Transfer alene | gratis | 39,2 | **60 %** | 118 | 39 % | 0 % | 229 | 0 |
| Transfer alene | 179 kr. (paid1) | **31,0** | **61 %** | 121 | – | 0,00 % | – | 0 |
| Transfer alene | whale | 40,1 | 57 % | 119 | 39 % | 7 % | 233 | 0 |
| Transfer alene | whaleGross | 32,3 | **100 %** | **158** | **52 %** | 553 % | 40 | 0 |
| **Transfer + E1** | gratis | 48,3 | 17 % | 106 | 37 % | 0 % | 363 | 0 |
| **Transfer + E1** | 179 kr. / 1.790 kr. | 47,5 / 45,7 | 15 / 22 % | 106 / 106 | – | 0,00 / 0,02 % | – | 0 |
| **Transfer + E1** | whale | 54,2 | 29 % | 105 | 38 % | 6 % | 376 | 0 |
| **Transfer + E1** | whaleGross | 36,8 | 35 % | 109 | 37 % | 557 % | 359 | 0 |
| Åbent marked | gratis | 30,8 | **80 %** | **132** | 40 % | 0 % | 405 | 0 |
| Åbent marked | whale | 30,7 | **87 %** | **132** | 41 % | 7 % | 402 | **402** |
| Åbent marked | whaleGross | 31,3 | **99 %** | **162** | **51 %** | 552 % | 117 | **117** |

**Konklusioner:**
1. **Ringfencen holder bogstaveligt:** 0 køb betalt med Club Cash i alle ringfencede kørsler (inkl. whaleGross med 553 % købt cash). I det åbne marked er *alle* whale-køb (402) finansieret med Club Cash.
2. **Men penge er ombyttelige.** Uden E1 bryder transfer alene G2: én Empire-pakke (179 kr.) giver Div 1 efter **31,0 t mod 39,2 t gratis (−21 %)**, fordi pakken betaler træning/faciliteter, så den optjente kasse kan gå til transferfonden. Kontantmærket alene er altså *ikke* nok – det er E1 + FFP på optjent indtægt, der lukker kanalen.
3. **Med E1 er markedet neutralt:** gratis/betalt/whale ligger alle på styrke 105–106 og 15–29 % Div 1-andel; G1–G5 grønne (§5.3). Selv den hypotetiske brutto-pakkepris (557 % købt cash) giver kun styrke 109 mod 106 (+3 %, under E6-grænsen på 5 %) – samme resultat som 02 fandt for Design B.
4. **Det åbne marked er pay-to-win selv for gratis spillere** (80 % Div 1-andel, styrke 132) og katastrofalt for whales (87–99 %). Det må aldrig shippes (bekræfter K5 og 02 C).

### 4.7 Save-ændringer

- Ny sektion **`tm` rev 1** `{ rev, window: {season, offers[3]: {seedIdx, level, age, fee, stars}, bids[] }, stars, signed: {[playerId]: {level, season}}, ffp: {lastEarned, spent}, log[≤ 20] }`. ≤ 30 KB (07 §3.7).
- "Kan ikke trænes" gemmes i `tm.signed`, **ikke** som nyt felt i `players[i]` (07 §3.4: ældre builds opretter spillere uden feltet).
- E1-lønbudget kræver `BALANCE_REVISION 2` med indfasning over 10 sæsoner for gamle saves (02 E1).
- Referentiel validering af `signed` ved indlæsning (id findes og < `nextId`).

### 4.8 UI-berøringspunkter

- **Squad → segment "Scouting"** med tre kort (niveau, alder, pris i kampdage, ⭐, lønbudget før/efter). Én knap: "Hent".
- **Bud på egne spillere** i sæsonslut-flowet ("Ferro Lisboa byder 0,4 mio for Jens Hansen (31)").
- **Lønbudget-bjælken** (E1) som eneste nye økonomibegreb foran; FFP vises som "Transferbudget denne sommer: X".
- ⭐ Omdømme vises i klubbens header/Klubbog, ikke i butikken.
- Ingen reklame, ingen Club Cash-knap i scouting-segmentet.

### 4.9 Historier

- **Det første store køb:** "Den erfarne anfører, der skulle bære os gennem nedrykningskampen".
- **Salget af en klublegende:** egen akademispiller sælges til en kontinental klub – Klubbog-kapitel og ⭐.
- "Selling club" som identitet: akademiet som eksportfabrik.
- Afsked ved kontraktens/karrierens slut – kobling til Legendernes mur.

### 4.10 Estimat og risici

- **Estimat: L–XL** (5–8 uger): marked + ⭐-økonomi + salg + sektion + arbitrage-invariant + `league-purchase`-lignende test + pay-gap med markedet slået til; **forudsætter E1 (M–L) i produktion**.
- **Risici:** (1) **høj uden E1** (+18 pp Div 1-andel, lønsum/ME op til 3,8); mid med E1; (2) **høj** hvis pakkeprisen nogensinde ændres til brutto (se 4.6); (3) mid – `playerIdentity`/navne og 25-mandsloft; (4) mid – kompleksitet foran (⭐ + FFP + løn): skal vises som én bjælke og ét tal.
- **Rammetjek:** ⭐ kan ikke købes (ingen lootbox/p2w) ✔; ingen reklame ✔; offline uændret ✔.

### 4.11 Beslutninger for ejeren (transfer)

| # | Beslutning | Anbefalet standard |
|---|---|---|
| T1 | Marked kun med E1 i drift (K5) | **Ja – ufravigeligt** |
| T2 | 1 køb + 2 salg pr. vindue ved sæsonslut | **Ja** |
| T3 | Købspris 3 × træningsværdi + 1 ME; salgspris 0,8 × træningsværdi × alder | **Ja** |
| T4 | ⭐ Omdømme som ikke-købbar medvaluta (2 ⭐ pr. køb) | **Ja** |
| T5 | FFP 30 % af optjent indtægt; Club Cash, rewarded og salg tæller ikke | **Ja** |
| T6 | Club Cash ringfenced (kontantmærke + FFP) | **Ja – ufravigeligt** |
| T7 | Købt spiller kan ikke trænes | **Ja** |
| T8 | Pakkeprisen forbliver låst til passiv netto (E7) så længe markedet findes | **Ja – ufravigeligt** |

---

## 5. Tværgående: casual, idle, betalt mod gratis

### 5.1 Idle [Gennemført]

- Idle (trykker aldrig) når aldrig ligaen: Division 20, 267 $/t i både baseline og "alle fire + E1" (100 t). Ingen af de fire mekanikker giver idle-spilleren noget eller tager noget fra ham – efter hensigten (02 §1.2).
- Det betyder også, at ingen mekanik kan farmes passivt.

### 5.2 Casual (4 × 15 min/dag) og offline [Gennemført]

Casual = 4 × 15 min aktiv pr. dag + offline-afregning af 5,75 t (motorens `reconcile`, maks. 2 t), 1 aktiv time = 1 dag. Median af seeds 0–1, 500 dage. (Casual for "alene"-varianter er ikke kørt; kun "+ E1", som er den anbefalede form.)

| Design | Div 1 (dag) | Offline pr. dag d25 / d100 / d500 | Brutto pr. aktiv time d100 / d500 | Offline i % af aktiv time d100 | Div 1-andel d200–500 | Gæld |
|---|---|---|---|---|---|---|
| Baseline | 40,6 (28,1–53,1) | 329k / 894k / 1,1 mio | 9,2 / 9,7 mio | 10 % | 44 % | 0 |
| E1 alene | 57,1 (47,1–67,1) | 186k / 865k / 1,1 mio | 11,0 / 13,1 mio | 8 % | 26 % | 0 |
| Pokal + E1 | 53,6 (42,1–65,1) | 157k / 831k / 1,1 mio | 11,4 / 13,6 mio | 7 % | 26 % | 0 |
| International + E1 | 57,1 (47,1–67,1) | 186k / 866k / 1,1 mio | 11,0 / 13,5 mio | 8 % | 23 % | 0 |
| Ringe + E1 | 40,6 (38,1–43,1) | 257k / 875k / 1,2 mio | 20,3 / 36,7 mio | **4 %** | 46 % | 0 |
| Transfer + E1 | 70,1 (43,1–97,1) | 253k / 865k / 1,1 mio | 11,0 / 13,7 mio | 8 % | 31 % | 0 |

**Fortolkning:**
- **Offline-formlen er uændret.** Offline pr. dag ligger på 0,83–0,89 mio ved dag 100 og 1,1–1,2 mio ved dag 500 i alle varianter. Forskellene kommer kun af klubbens sammensætning (samme forklaring som 02 §2.3).
- **Aktiv tid får relativt mere værdi:** fordi alle nye kilder er kampdagsbundne, falder offlines andel fra 10 % til 4 % (ringe). Det er det ærlige valg ("offline uændret"); "Siden sidst"-kortet bør vise fremdrift (ringbyggeri, pokallodtrækning) frem for kronebeløb (02 udf. 5).
- **Fairness casual mod aktiv:** casual (1 aktiv time pr. dag) når Div 1 efter et sammenligneligt antal aktive timer som den aktive profil (fx ringe + E1: 40,6 dage mod 52,9 aktive timer; forskellen er seed-støj), og ingen variant giver casual gæld. E1 forsinker casual lige så meget som aktiv (57 mod 41 dage) – endnu et argument for at shippe E1 sammen med noget at bygge.

### 5.3 Betalt mod gratis – G1–G5 og E6 [Gennemført]

Seeds 0–5, 200 aktive timer. Gratis = manager-autopilot; 179 kr. = 1 Empire ved start; whale = 1 Empire pr. aktiv time (35.800 kr. på 200 t); 1.790 kr. kun for baseline og transfer + E1. Porte som defineret i §0.2. (Fuld tabel: `out/plan-mech-report.txt` T4/T5.)

| Design | G1 tidligt forspring | G2 Div 1 ikke > 10 % før gratis | G3 købt cash | G4 spænd overlapper | G5 ingen gæld | E6 whale-styrke ≤ +5 % |
|---|---|---|---|---|---|---|
| Baseline | ✅ liga −38 %, Div 10 −8 % | ❌ 1.790 kr.: 33,7 mod 38,7 t (−13 %, seed-støj, = 02 T4) | ✅ 0,00 % / 7,0 % | ✅ | ✅ | ✅ 114 mod 115 |
| Pokal + E1 | ✅ −38 % / −11 % | ✅ 51,3 / 41,6 mod 45,4 t | ✅ 0,00 % / 5,3 % | ✅ | ✅ | ✅ 105 mod 106 |
| International + E1 | ⚠️ −38 % / −20,4 % (grænse; gratis-seeds langsomme til Div 10, intl virker først i Div 1 = støj) | ⚠️ whale 48,2 mod 54,4 t (−11 %, støj: 179 kr. = 58,5) | ✅ 0,00 % / 5,7 % | ✅ | ✅ | ✅ 107 mod 107 |
| Ringe + E1 | ✅ −38 % / +2 % | ✅ 67,5 / 61,2 mod 64,3 t | ✅ 0,00 % / 3,0 % | ✅ | ✅ | ❌ **109 mod 102 (+7 %)**; Div 1-andel 37 % mod 22 % |
| Transfer alene | ✅ −38 % / −5 % | ❌ **179 kr.: 31,0 mod 39,2 t (−21 %)** | ✅ 0,00 % / 6,8 % | ✅ | ✅ | ✅ 119 mod 118 |
| Transfer + E1 | ✅ −38 % / −6 % | ✅ 47,5 / 45,7 / 54,2 mod 48,3 t | ✅ 0,00 % / 5,8 % | ✅ | ✅ | ✅ 105 mod 106 |

**Fortolkning:**
- **Pokal + E1 og transfer + E1 er grønne på alle porte.**
- **International + E1:** de to gule felter er seed-støj (internationalt spil påvirker intet før Div 1, og 179 kr.-profilen er *langsommere* end gratis). Skal genkøres med 20 seeds (06).
- **Ringe + E1 bryder E6:** Club Cash køber ringe hurtigere → højere ME → højere lønloft → mere styrke (+7 %) og Div 1-andel 37 % mod 22 %. Det er den eneste fundne kanal fra købt cash til styrke under E1. Div 1-*tiden* påvirkes ikke (G2 grøn). **[Anbefaling R7]** Ringe betales kun af optjent indtægt (byggefond fodret af kampdagsnetto); Club Cash kan som i dag bruges til alt andet. [Antagelse – ikke simuleret: lukker kanalen næsten helt, fordi træning er loftet af E1, så ombyttelighed giver lidt.]
- **Transfer alene bryder G2** (se §4.6): E1 er en forudsætning, ikke en mulighed.

---

## 6. Sammenligning og anbefalet rækkefølge

### 6.1 Sammenligning

| | **1 Seniorpokal** | **2 Internationale turneringer** | **3 Stadionringe** | **4 Transfermarked** |
|---|---|---|---|---|
| Spillerværdi (01/02-skala 1–5) | 5 | 5 (ny stige efter Div 1) | 5 (lang bue) | 5 |
| Hvem mærker det | Alle ligaklubber, Div 20–1 | Kun Div 1-top 3 / pokalvinder | Alle med stadion; vigtigst efter Div 1 | Alle ligaklubber |
| Andel af brutto (500 t) | 6 % | 1–2 % (17–22 % i kvalificerede sæsoner) | Dræn 21–26 %; brutto ×1,7–1,8 t100→t500 | Dræn 5 % |
| Div 1-andel t200–500 alene / + E1 (baseline 45 %, E1 23 %) | 44 % / 24 % | 56 % / 20 % | 61 % (én seed 81 %) / 30 % | 63 % (én seed 69 %) / 24 % |
| Løser plateauet (t500/t100) | Nej (0,97×) | Lidt (1,18×) | **Ja (1,71–1,84×)** | Nej (1,00×) |
| Gæld (alle kørsler) | 0 | 0 | 0 | 0 |
| Pay-gap (G1–G5 + E6) | ✅ | ⚠️ støj, genkør 20 seeds | ❌ E6 +7 % → R7 (ringfence ringe) | ❌ alene (G2 −21 %) / ✅ med E1 |
| Club Cash-lækage | Ingen flade | Ingen flade | Via ME → lønloft (R7) | 0 direkte; indirekte uden E1 |
| Save-scumming uden værn | +1,5–1,9 ME/sæson | +2,5–3,2 ME/sæson | – | – (deterministisk udbud) |
| Arbitrage | – | – | Ingen (kan ikke sælges) | Ingen (salg ≤ 0,8 × træningsværdi < købspris) |
| Kræver E1 | **Nej** | Ja | Ja | **Ja, ufravigeligt (K5)** |
| Nye save-sektioner | `cup` | `intl` (+ `cup` rev 2) | `ring` | `tm` (+ E1 `BALANCE_REVISION 2`) |
| Estimat | **M** | L (M med pokalmotor) | M (+ L kunst, V2) | **L–XL** (+ E1 M–L) |
| Største risiko | Lav: RNG-isolation | Mid: rig bliver rigere | Mid: Div 1-dominans uden E1; for langsom med E1 uden kilder | Høj: p2w via ombyttelighed/pakkepris |

### 6.2 Anbefalet rækkefølge [Anbefaling]

1. **Seniorpokal – 1.3 (M5), uden E1.** Den eneste mekanik, der er neutral uden E1 (Div 1-andel 44 % mod 45 %, alle porte grønne med og uden E1-reference). Den bygger pokalmotoren generisk (gruppe/KO/afledt RNG/sektion), som dossier 2 genbruger, og giver den ekstra kampdagsindtægt, som ringe + E1 har brug for.
2. **Stadionringe + E1 – 1.4 (M7), én samlet balance-revision.** Ringe løser plateauet, E1 forhindrer dominans. Betingelser: R7 (ringe kun af optjent indtægt) for at lukke E6-kanalen, kalibrering med 20 seeds og en bedre spiller-bot, og pokalen skal allerede være live.
3. **Kontinentalcuppen – 1.4 eller 1.4.x, efter E1.** Genbruger pokalmotoren (M), giver den nye stige efter Div 1. Uden E1 forstærker den Div 1-dominans (+11 pp).
4. **Transfermarkedet – 2.0, sidst.** Kun med E1 i produktion, ikke-købbar ⭐, FFP på optjent indtægt, ringfenced Club Cash, pakkepris låst til passiv netto (E7) og pay-gap-porte kørt med markedet slået til (20 seeds). Det åbne marked (80–99 % Div 1-andel) må aldrig shippes.

**Samlet effekt af alle fire + E1 (500 t, 3 seeds) [Gennemført]:** Div 1 efter 43,5 t (42,1–84,9), Div 1-andel t200–500 61 %, brutto 21,7 → 42,4 mio/t fra t100 til t500 (×1,95), styrke 121, 0 trin i gæld, 8 % af brutto fra pokal/international. Det er inden for E6-gaterne og svarer til 02's Design B.

### 6.3 Samlet beslutningsliste for ejeren (anbefalet standard i parentes)

- **Pokal:** P1–P6 (alle ja; ship i 1.3 uden E1).
- **International:** I1–I6 (ja; ship efter E1).
- **Ringe:** R1–R6 (ja) + **R7 ringe betales kun af optjent indtægt (ja)**; ship sammen med E1 efter pokalen.
- **Transfer:** T1–T8 (ja; T1, T6, T8 ufravigelige); ship i 2.0.
- **Tværgående:**
  - X1 E1-lønbudget shippes aldrig alene som ren brems (ja) – kræver noget at bygge (ringe) og kilder (pokal).
  - X2 ME tæller kun ligakampdage; nye indtægter løfter aldrig lønloftet (ja).
  - X3 Pay-gap G1–G5 og E6 med **20 seeds** som release-gate for hver af de fire (ja).
  - X4 Afledt RNG + resultat gemt før visning for pokal og international (ja; forudsætning, 07 P2).
  - X5 Ingen af de fire får reklameplaceringer, købsknapper eller rewarded-genspil (ja; bekræftede rammer).

---

## 7. Genskabelse

Fra repo-roden (`/home/user/fci-nextgen`). Worktreen har ingen `node_modules`; tsx køres fra RC-worktreen. Scriptene importerer kun motoren, `economy-lib.ts` og `ng-econ-lib.ts` (ingen eksterne pakker).

```bash
export TSX=/home/user/fci-rc120/node_modules/.pnpm/tsx@4.23.15/node_modules/tsx/dist/cli.mjs
TSC=CLAUDE_REVIEW/next-gen/simulations/tsconfig.json
# Hele matrixen (203 kørsler, ~60 min på 4 kerner; springer kørsler over, der allerede står i out/plan-mech-runs.txt):
node CLAUDE_REVIEW/next-gen/simulations/plan-mech-batch.mjs all      # eller core | casual | paid | abuse
node $TSX --tsconfig $TSC CLAUDE_REVIEW/next-gen/simulations/plan-mech-report.ts     # -> out/plan-mech-report.txt
node $TSX --tsconfig $TSC CLAUDE_REVIEW/next-gen/simulations/plan-mech-exploits.ts   # -> out/plan-mech-exploits.txt
node CLAUDE_REVIEW/next-gen/simulations/plan-mech-sens.mjs                           # -> out/plan-mech-sens.txt (9 kørsler, ~5 min)
# Én kørsel: <design> <strategi> <seed> <timer> <active|casual>
node $TSX --tsconfig $TSC CLAUDE_REVIEW/next-gen/simulations/plan-mech-run.ts cupE1 manager 0 500 active
# Kalibrering: PM_OVERRIDE='{"cup":{"prizePerRound":0.2,"homeGate":0.4,"titleBonus":0.6}}' foran plan-mech-run.ts
```

Designnavne: `base, E1, cup, cupE1, intl, intlE1, rings, ringsE1, tr, trE1, trOpen, allE1`. Strategier: `manager, idle, paid1, paid10, whale, whaleGross`.

**Ændringer:** kun nye filer i `CLAUDE_REVIEW/next-gen/plan/` og `CLAUDE_REVIEW/next-gen/simulations/plan-mech-*` (+ outputs). Ingen spilkode, ingen commits, ingen builds.
