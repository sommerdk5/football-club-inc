# 02 – Økonomi og balancering (next-gen): en klub, der har råd til at vinde

**Rolle:** Economy & Balancing Specialist. **Grundlag:** RC 1.2.0 (`game/config.ts`, `engine.ts`, `money.ts`, `offices.ts`, `league/milestones.ts`, `lib/api-zod/src/shop.ts`). Rapporten bygger videre på `03-game-economy.md`, `league-system/14-milepaele-oekonomi.md` og `docs/economy-rebalance-1.2.md`, og gentager dem ikke.
**Intet er ændret** i spilkode, økonomi, køb eller saves. Alle scripts ligger i `next-gen/simulations/ng-*` og alle outputs i `next-gen/simulations/out/` (`summary.md`, `stress.md`, `runs/*.json`, i alt 135 kørsler).

Mærkning: **[Gennemført]** = målt i simulering eller kodeanalyse · **[Antagelse]** = skøn eller modelvalg · **[Anbefaling]** = forslag til ejeren.

---

## 1. Status og fund

### 1.1 Hvad 1.2.0 har rettet, og hvad der er tilbage [Gennemført: kodeanalyse]

- **Rettet siden 03:**
  - Rebalancen er indført: `moneyGrowth 1,3` og `costGrowth 1,35` (03 §5B.1).
  - Gældsnettet virker: offline-afregning trækker ikke kassen under `min(0, kasse)`, og der er en redningsrekrut (`engine.ts` `advance`/`rescueRecruitAvailable`, 03 F3).
  - Ligamilepælene giver $60 én gang. Det har kun autopilot-kaotisk effekt på balancen (14 §6).
- **Ikke rettet:**
  - Plateauet (03 F1) findes stadig, nu på et lavere niveau.
  - Faste belønninger er stadig faste: sponsorbonus ≤ $1.000, annonce $20, Div 1-milepæl $50.000.
  - Club Cash er prissat efter **passiv** netto (`cashShopReferenceRate`). Det er i dag den vigtigste p2w-beskyttelse (se 2.4).

### 1.2 Baseline målt igen på RC 1.2.0 [Gennemført: simulering]

Opsætning: manager-autopilot, aktiv profil, seed 0–2, 1.000 timer fuldt simuleret (`out/summary.md` T1/T3).

| Mål | RC 1.2.0 |
|---|---|
| Liga / Div 10 / **Div 1** (t, median) | 2,2 / 15,9 / **42,1** (31,8–42,9). Seks seeds på 200 t: 38,7 (30–59) |
| Indtægt pr. aktiv time t25 / t100 / t1000 | 4,9 mio / 9,5 mio / 8,4 mio |
| t1000/t100 | **0,89×**. Plateauet er uændret, kapaciteten står stille på 7.960 fra t~50 |
| Andel af tiden i Div 1, t200–1000 | 45 % (expert 55 %) |
| Styrke t100 / t1000 | 115 / 115 |
| Pengestrøm ved t1000 | Træning 9,1 mio/t mod kampdag 10,8 mio/t. Træning er stadig det eneste dræn |
| Casual (4×15 min/dag) | Div 1 efter 40,6 dage. Offline 0,35 / 0,90 / 1,2 mio pr. dag ved t25/100/500 (≈ 10 % af en aktiv times indtægt) |
| Idle (trykker aldrig) | Division 20, 267/t, for evigt (efter hensigten) |

**Fund:**
- **F1** Sen-spillet er stadig fladt. Efter ~50 timer er der intet at købe, der ændrer klubben.
- **F2** Penge bliver kun til styrke gennem træning, og træning er logaritmisk (`upgradeGrowth 1,075`). Lønningerne er ubetydelige: senior-løn ≈ niveau × 0,02/min, uskaleret. Klubbens *økonomi* afgør derfor ikke, om den har *råd* til at vinde. Kun mængden af penge brændt på træning gør.
- **F3** Modstanderløftet `opponentMatch 0,6` gør, at en klub over Div 1-styrke ~133 dominerer. Det er den strukturelle årsag til, at ekstra indtægt hurtigt bliver til "Div 1 for evigt".

---

## 2. Simuleringer af nye systemer

### 2.1 Metode [Gennemført / Antagelse]

`ng-econ-lib.ts` lægger de foreslåede systemer som et **overlay uden om motoren**. Overlayet rører kun `g.cash`, standniveauer (ringe) og spillere (transfers/salg), og kun på **ligakampdage og ved sæsonslut**. Offline-afregningen er derfor motorens egen og uændret.

- **[Antagelse] Præmieenhed:** Alle nye præmier og omkostninger regnes i **kampdagsækvivalenter (ME)** = gennemsnitlig netto af de seneste 12 ligakampdage. Det skalerer automatisk med division og stadion, så faste beløb ikke bliver meningsløse som i 03 F2.
- **Strategier:**
  - manager, expert (+kontorer/VIP), casual og idle;
  - betalende: `paid1` (1 Empire à 179 kr.), `paid10` (10 Empire = 1.790 kr.), `whale` (1 Empire pr. aktiv time = 35.800 kr. på 200 t);
  - `whaleGross`: en hypotetisk pakkepris baseret på *brutto*-indtægt.
- **Omfang:** seeds 0–5, horisonter 5–1.000 t.

| Design | Kilder | Dræn / regler |
|---|---|---|
| **Baseline** | – | – |
| **A: Kun nye kilder** | Pokal: 4 midtugerunder i ligarunde 3/6/9/12, 0,5 ME pr. vundet runde, 0,5 ME hjemmegate, +1 ME for titlen. International: Div 1 top 3 → 6 gruppekampe, 1 ME gate, 0,6 ME pr. sejr. Sponsorniveau pr. sæson: 0,5–3 ME + 1 ME for top 3. Akademisalg | Ingen |
| **B: Byg klubben** | Samme kilder ca. halveret | Stadionringe (12 trin, +15 % kapacitet inkl. service, pris 2e4 × moneyMult × 1,9^k). Vedligehold 0,005 % af ringpris pr. kampdag. **Markedsløn** pr. kampdag = 50 × moneyMult × 1,08^(niveau−100) pr. senior. **Lønbudget** = 40 % af ME (træning/køb over budgettet blokeres). Transfervindue: 1 pr. sæson, pris 3× træningsværdi + 1 ME, **FFP** = 30 % af sidste sæsons optjente indtægt, **Club Cash ringfenced**. Sikkerhedsregler (2.5) |
| **C: B uden værn** | Som B | Ingen FFP, intet lønloft, 4 køb pr. sæson til 1,5× træningsværdi, Club Cash må købe spillere |
| B + træningscenter (kontrol) | Som B | Træning op til −39 % |

### 2.2 Resultater: progression, inflation og konkurrence [Gennemført]

Manager, aktiv profil, 3 seeds, median (`summary.md` T1).

| | Baseline | A | **B** | C |
|---|---|---|---|---|
| Div 1 (t) | 42,1 (31,8–42,9) | 38,8 (26–44) | **31,1 (28,9–35,6)** | 36,1 (31–50) |
| Brutto-indtægt/t t100 → t1000 | 9,5 → 8,4 mio | 20,6 → 19,8 mio | 31,1 → 54,5 mio | 21,8 → 31,9 mio |
| Disponibel/t (brutto − nye løbende udgifter) t100 → t1000 | 9,5 → 8,4 mio | 20,6 → 19,8 mio | **21,4 → 32,4 mio (×1,5 over 900 t)** | 11,0 → 16,1 mio |
| Kapacitet t100 → t1000 | 7.960 → 7.960 | 9.520 → 9.880 | **14k → 29,6k** | 14k → 21k |
| Styrke t100 → t1000 | 115 → 115 | 119 → 127 | 116 → 122 | 116 → 122 |
| Div 1-andel t50–200 / t200–1000 | 31 / 45 % | **66 / 71 %** | **42 / 66 %** | 34 / 64 % |
| Sejr % i liga t100–1000 | 38 % | 40 % | 38 % | 39 % |
| Min. kasse / tid i gæld | 49 / 0 | 49 / 0 | 49 / 0 | **0, fraskrevne lønninger 162 mio** |

**Fortolkning:**
- **A (kun kilder) er inflation uden indhold.** Indtjeningen fordobles på plateauet (×2,3). Styrken stiger, Div 1 bliver "hjemme" (71 %), og der er stadig intet nyt at bruge pengene på: 89,8 % går til træning.
- **B løser plateauet uden ny hyperinflation.**
  - Ringene er en lang bue: ring 5 ved ~50 t, ring 7 ved ~100 t, ring 9 ved ~200 t, ring 10 ved ~300 t, ring 11 ved ~500 t og ring 12 ved ~600–750 t.
  - Den disponible indtægt vokser roligt (×1,5 fra t100 til t1000). I baseline falder den (×0,89).
  - Markedslønninger erstatter træning som det store dræn: løn 31 % af brutto, træning 2,4 %, ringe 9 %, transfers 7 %, vedligehold 5 %.
  - Div 1 starter omstridt (42 %) og bliver gradvist mere "din" (66 %), efterhånden som stadion bygges. Det er netop "byg en klub, der har råd til at vinde".
- **C viser, hvorfor værnet skal være der.** Uden lønloft køber klubben en trup, den ikke har råd til: lønsum/ME op til **1,23**, og 162 mio i lønninger ville have sendt kassen i minus uden sikkerhedsreglen. Brutto og disponibel er lavere end i B.
- **Træningscenter (kontrol):** samme styrke som B (121), Div 1-andel 70 %. Under et lønloft er det et dødt køb, der kun giver kontanter (+18 % brutto). Det frarådes (2.6).
- **[Antagelse]** B når Div 1 ~25 % hurtigere end baseline på de samme seeds (31 mod 42 t). På 6 seeds/200 t er forskellen mindre (31,1 mod 38,7). Begge ligger i målintervallet fra `balance.md`/rebalance-docs (25–46 t). Kilderne kan skrues ned 20–30 %, hvis ejeren vil ramme baselinens tempo præcist.

### 2.3 Idle mod aktiv og offline [Gennemført]

- **Offline-formlen er uændret** i alle designs. Ved identisk afregning af en 2-timers fravær fra samme time:

  | Design | t25 (base 85.683) | t100 (base 297.016) |
  |---|---|---|
  | A | 111.591 | 300.727 |
  | B | 65.612 | 287.693 |
  | C | 85.980 | 229.315 |

  Forskellene kommer kun af klubbens sammensætning: solgte akademispillere betaler ikke kontingent, ringenes stewards har løn, og der er flere SoMe-/marketingniveauer (`stress.md`).
- **Casual pr. dag:** B 0,32 / 1,0 / 1,4 mio ved t25/100/500 mod baseline 0,35 / 0,90 / 1,2 mio. Casual når Div 1 efter 35 dage i B mod 41 i baseline.
- **Konsekvens [Gennemført]:** Fordi alle nye kilder er kampdagsbundne, falder offlines *relative* andel ved t100 fra ~10 % (baseline) til ~3 % (B) af en aktiv times indtægt. Det er det ærlige valg ("offline uændret"). Men aktiv spil får relativt mere værdi.
- **[Anbefaling]** Bevar offline-formlen. Lad ringenes stewardløn betales pr. kampdag, så offline-beløbet forbliver bit-identisk.
- Idle-spilleren er uændret (D20, 267/t) i alle designs.

### 2.4 Betalt Club Cash: forspring, ikke garanti [Gennemført]

Seks seeds, 200 aktive timer (`summary.md` T4 og analyse i `out/runs`):

| Design | Profil (kr.) | Liga (t) | Div 10 (t) | Div 1 (t), median | Δ Div 1 mod gratis (median pr. seed) | Div 1-andel t50–200 | Sejr % t50–200 | Købt cash / al cash | Styrke t100 |
|---|---|---|---|---|---|---|---|---|---|
| Baseline | gratis | 2,3 | 15,0 | 38,7 | – | 39 % | 38 % | 0 % | 106–119 |
| Baseline | 179 kr. | **1,4** | 13,8 | 38,5 | −0,0 t | 47 % | 37 % | – | – |
| Baseline | 1.790 kr. | **1,2** | 13,1 | 33,7 | −5,5 t | 48 % | 39 % | – | – |
| Baseline | 35.800 kr. | 1,2 | 13,2 | 39,6 | −4,5 t | 39 % | 39 % | **6,6 %** | 110–121 |
| B | gratis / 179 / 1.790 / 35.800 kr. | 2,3 / 1,4 / 1,2 / 1,2 | 15,2–13,7 | 31,1 / 45,5 / 34,1 / 41,1 | +10 / +3,5 / +7,7 t (støj) | 41–52 % | 37–39 % | 2,2 % (whale) | 113–117 |
| C | whale 35.800 kr. | 1,2 | 13,7 | 33,1 | −2,1 t | 43 % | 40 % | 3,0 % (147 køb betalt med Club Cash) | 108–123 |
| **Baseline** | **whaleGross** (hypotetisk) | 1,8 | 12,8 | 30,9 | **−7,6 t** | **98 %** | **52 %** | **85 %** | **158–168** |
| **B** | whaleGross | 1,8 | 13,3 | 52,8 | +22,8 t | 55 % | **38 %** | 81 % | **118–119** |
| **C** | whaleGross | 1,8 | 13,8 | 30,8 | −5,3 t | **93 %** | 44 % | 80 % | 136–164 |

**Konklusioner:**
1. **I dag holder princippet.**
   - Betaling halverer tiden til ligastart (2,3 → 1,2–1,4 t) og giver 1–2 t til Div 10.
   - Effekten på Div 1 ligger inden for autopilotens kaotiske spredning (−5,5 til +10 t; seed for seed skifter fortegnet, jf. 14 §6).
   - Sejrsprocenten er den samme (±2 procentpoint), og styrkeforskellen er ≈ 0.
   - Årsagen er, at pakkerne prissættes efter passiv netto. Selv 35.800 kr. er kun 2–7 % af klubbens samlede cash.
2. **Den største p2w-risiko er en ændring af pakkeprisen, ikke et nyt system.**
   - Hvis pakkerne prissættes efter brutto-indtægt (forslaget i 03 §5B.4 og nærliggende for 06 P4), bliver 85 % af klubbens penge købt.
   - Styrken stiger 40–50 %, Div 1-andelen går fra 39 % til **98 %**, og sejrsprocenten fra 38 % til 52 %. **Det er pay-to-win.**
3. **B's lønbudget neutraliserer også det værste tilfælde.** Med 81 % købt cash er styrken 118–119 mod 114–117 gratis, og sejrsprocenten er uændret (38 %). Lønbudgettet afhænger af *optjent kampdagsindtægt*, ikke af kassen. Penge kan købe ringe (tid), men ikke styrke ud over, hvad klubben kan bære.
4. **Et åbent transfermarked (C) er sikkert med nutidens pakkepriser** (3 % købt cash), men **katastrofalt** sammen med en højere pakkeværdi (93 % Div 1). De to beslutninger må aldrig tages hver for sig.

### 2.5 Soft-locks og stresstest [Gennemført]

- **Det første B-udkast (`Bnaive`) kollapsede.** Udkastet havde ingen sikkerhedsregler, og ringene havde ingen service. I seed 1 og 2 endte klubben i **Division 20/19** ved t500 (seed 1: fra Div 1 ved t310 til D20 ved t372).
  - **Mekanisme:** nye kampdagsomkostninger, en opsparingsfond, autopiloten brugte alt, kasse < 0, motoren blokerer alle køb i gæld (`act → pay`), seniorerne gik på pension, ligaen frøs og klubben rykkede ned i kæde.
  - **Forstærker:** ringene øgede tilskuertallet uden toiletter/parkering. Tilfredsheden faldt under 0,6 → fans tabt og spillere forlod klubben (`problemStreak`).
- **B med sikkerhedsregler:**
  - Reglerne: (a) nye kampdagsomkostninger kan aldrig trække kassen under 0 (byggefonden bruges først), (b) fonden frigives ved gæld, (c) en ring er en komplet tribune med service.
  - Resultat: **0 trin i gæld** i alle 40 B-kørsler (op til 1.000 t, alle strategier), minimum $49.
  - Tab af de 11 bedste seniorer ved t150 (`stress.md`): ned 1–2 divisioner, ingen gæld, ingen fraskrevne omkostninger, tilbage efter 6–122 t.
  - Fast (uskaleret) vedligehold gav ingen fælde ved de testede fald (maks. 2 divisioner). **[Antagelse]** Ved dybere fald vil fast vedligehold vokse relativt ×1,3 pr. division. Skaleret vedligehold anbefales.

### 2.6 Hvad der *ikke* virker [Gennemført]

- **Træningscenter/rabat på træning:** under et lønloft giver det ingen styrke. Uden lønloft bliver det en direkte penge→styrke-forstærker (det første udkast nåede styrke 140 og 90 % Div 1).
- **Præmier sat i forhold til ligaens sæsonpræmie** (fx 01 F1: 15–75 % af 1.-pladsens præmie): sæsonpræmien er ≈ 40 × moneyMult ≈ $5.800 i Div 1 mod ~0,9 mio pr. kampdag. Altså **< 1 % af én kampdag** (03 F2 igen).

---

## 3. Forslag

### E1 – Lønbudget: markedsløn pr. kampdag + bestyrelsens budgetloft [Anbefaling]
- **Hvad:**
  - Seniorer koster en markedsløn pr. ligakampdag: `k × moneyMult × 1,08^(niveau−100)`, simuleret med k = 50.
  - Bestyrelsen sætter et lønbudget = 40 % af kampdagsindtægten.
  - Træning eller køb, der ville sprænge budgettet, blokeres med teksten "Lønbudget: byg stadion/sponsorer for at løfte loftet".
  - Lønnen trækkes kun på kampdage, så offline er uændret.
- **Hvorfor:** Det er den mekanik, der gør "har råd til at vinde" bogstavelig. Styrke følger *bæredygtig indtægt*, ikke kassebeholdning. Den neutraliserer købt cash (2.4 pkt. 3) og erstatter træningstredemøllen som hoveddræn.
- **Vurdering:** Spillerværdi 4 · Udvikling M–L · Risiko mid (gamle saves: indfas lønnen over 10 sæsoner; ny `BALANCE_REVISION`) · Indtjening 2 (indirekte: tillid) · Principtjek: nemt ✔ (én bjælke), svært at optimere ✔, ingen p2w ✔✔.

### E2 – Stadionringe: den lange bue efter Division 1 [Anbefaling]
- **Hvad:**
  - 12 udvidelser à +15 % kapacitet. Hver ring er en *komplet* tribune med toiletter, mad, parkering og stewards.
  - Pris `2e4 × moneyMult × 1,9^k`.
  - Vedligehold 0,005 % af (division-skaleret) pris pr. kampdag.
  - Visuelt passer det til klubområdets V2-udvikling (et nyt ringtrin = synlig ombygning).
- **Effekt:** kapacitet 7.960 → 29.600 over ~700 t. Disponibel indtægt ×1,5. Ingen gæld.
- **Vurdering:** Spillerværdi 5 · Udvikling M · Risiko lav–mid (performance og visuelt) · Indtjening 3 (kosmetiske tema-varianter af ringe) · Principtjek ✔ (ét stort mål ad gangen, prisen viser "X timers indtægt").

### E3 – Pokal og international som kampdagsækvivalenter [Anbefaling]
- **Hvad:** præmier og gates i ME-enheder: pokal 0,3 ME pr. runde + 0,4 ME hjemmegate + 0,6 ME for titlen; international 0,6 ME gate, 0,3 ME pr. sejr, 1 ME gruppebonus.
  - Afvikles midtuge i ligarunderne: ingen ekstra spilletid, ingen ekstra interstitials (11 §126).
  - Kun aktiv tid og isoleret RNG.
- **Effekt i B:** pokal 6,4 % og international 5,9 % af brutto. De mærkes uden at dominere.
- **Vurdering:** Spillerværdi 5 · Udvikling M (pokal) / L (international) · Risiko lav · Indtjening 2 · Principtjek ✔.

### E4 – Sponsorniveauer (sæsonkontrakt) [Anbefaling]
- **Hvad:** sæsonkontrakt efter divisionsbånd (0,25–1,5 ME) + 0,5 ME for top 3. Det erstatter den uskalerede `seasonSponsor`-bonus og gør sponsorbonussen ($500–1.000) relativ.
- **Effekt:** ~10 % af brutto i B.
- **Vurdering:** Spillerværdi 3 · Udvikling S · Risiko lav · Indtjening 1 · Principtjek ✔ (valg mellem "fast" og "præstationsbonus" giver beslutning uden kompleksitet).

### E5 – Transfervindue under FFP, Club Cash ringfenced [Anbefaling]
- **Hvad:**
  - 1 køb pr. sæson til 3× træningsværdien + 1 ME.
  - Budget = 30 % af sidste sæsons *optjente* indtægt.
  - Købt cash, der ikke er brugt, tæller ikke med.
  - Plus salg af akademioverskud (> 40) til 0,02 ME. Det åbner den tilstoppede pipeline (03 F1).
- **Effekt:** transfers 7 % af brutto. Ingen målbar p2w (0 betalte køb i B).
- **Vurdering:** Spillerværdi 4 · Udvikling L · Risiko **høj uden E1**, mid med E1 · Indtjening 1 · Principtjek ✔ kun sammen med E1.

### E6 – Sikkerhedsregler og balance-gates i CI [Anbefaling]
- **Hvad:**
  - (a) Nye kampdagsomkostninger må aldrig gøre kassen negativ.
  - (b) Opsparing/byggefond er altid tilgængelig ved gæld.
  - (c) Kapacitet og service bygges som én enhed.
  - (d) Nye checks, der kører i `pnpm test`:
    - Div 1-median 28–45 t (6 seeds);
    - Div 1-andel t200–1000 ≤ 70 %;
    - whale-styrke ≤ +5 % af gratis;
    - købt cash ≤ 10 % for whale;
    - 0 trin i gæld over 1.000 t;
    - offline-beløb bit-identisk for samme state.
- **Vurdering:** Spillerværdi 3 (usynlig, men forhindrer kollaps) · Udvikling S–M · Risiko lav · Indtjening 0 · Principtjek ✔.

### E7 – Lås Club Cash-prisen til passiv netto [Anbefaling]
- **Hvad:**
  - Behold `cashShopReferenceRate` = passiv netto.
  - Afvis forslag om at inkludere kampdagsindtægt i pakkeprisen, medmindre E1 er live.
  - Kommunikér ærligt: "≈ 340 minutters *passiv* indtægt".
  - Club Cash må aldrig finansiere transfers eller lønbudget.
- **Effekt:** forskellen mellem 6,6 % og 85 % købt cash (2.4).
- **Vurdering:** Spillerværdi 3 (tillid) · Udvikling S · Risiko lav · Indtjening −1 på kort sigt / +2 på tillid · Principtjek ✔✔.

### E8 – Relative belønninger [Anbefaling]
- **Hvad:**
  - Milepæle, sponsorbonus og den rewarded annonce udtrykkes i ME eller "minutter af passiv netto" og ikke i faste dollars.
  - Ligamilepælene ($60) beholdes som de er. De ligger tidligt og er allerede bevist neutrale (14 §6).
- **Vurdering:** Spillerværdi 3 · Udvikling S · Risiko lav (kræver api-zod/server for annoncen) · Indtjening 2 (højere opt-in) · Principtjek ✔ (rewarded højst ≈ 10 minutter passiv netto).

**Prioritering:** E6 + E7 (grundregler, S) → E3 pokal + E4 (1.3) → E2 ringe (1.3–1.4) → E1 lønbudget (1.4, forudsætning for E5) → E5 transfervindue og E3 international (1.4+).

---

## 4. Udfordringer til andre roller og til roadmappen

1. **Game designer (01 F1 pokalpræmier i % af sæsonpræmien):** Sæsonpræmien er < 1 % af én kampdag i Div 1. Pokalen bliver økonomisk usynlig, og det gentager 03 F2. Brug ME-enheder (E3). Omvendt er 01's "⭐ kan ikke købes" (F3) god. Men et transfermarked uden lønloft (C) gav lønsum/ME op til 1,23, altså en klub, der *ikke* har råd til sin trup, uanset hvilken valuta der købes med.
2. **Monetisering (06 P4 "ærlig værdistige", 03 §5B.4 "medtag kampdag i reference-raten"):** Simuleret er det den største p2w-risiko i hele materialet. 98 % Div 1 og +14 procentpoint sejr for whales. Ingen ændring af pakkeværdien uden E1. 06's G3-mål (købt cash ≤ 10 %) holder kun med nutidens passive prissætning. Sæsonpas (06 P2) med ≤ 150 minutters cash er uproblematisk (< 1 % af indtægt).
3. **Roadmap #8 "nye stadionfaciliteter" og idéer om træningscenter/medicinsk center:** Penge→styrke-multiplikatorer gør Div 1 permanent (første udkast: 90 % Div 1) eller er døde køb under et lønloft (B+TC: samme styrke). Nye faciliteter skal give *kapacitet/indtægt/fortælling*, ikke rabat på styrke.
4. **Roadmap-anbefalingen "kun engangsbelønninger, ingen løbende indtægt" (11 §131):** Den beskytter pakkeprisen. Men uden løbende kampdagsindtægt fra nye systemer kan plateauet ikke løses: A og baseline har 0 vækst efter t100. Den rigtige regel er "løbende indtægt kun på kampdage, aldrig passivt". Så er pakker og offline urørte.
5. **Retention/innovation (offline-oplevelse):** Med kampdagsbundne systemer falder offlines relative værdi fra ~10 % til ~3 %. Hvis "Siden sidst"-kortet (03-retention F1) skal føles givende, skal det vise *fremdrift* (ringbyggeri, pokallodtrækning) og ikke kronebeløb.
6. **Strukturelt (til alle):** `opponentMatch 0,6` betyder, at enhver vedvarende styrkefordel bliver til Div 1-dominans. Før nye styrkekilder (legender som mentorer, transfers, faciliteter) godkendes, skal de igennem E6-gaten "Div 1-andel ≤ 70 %".

---

## 5. Begrænsninger og genskabelse

- **[Antagelse]**
  - Autopiloten (`sim.ts`) er en grådig bot. Effekter under ±5–10 t på Div 1 er inden for dens kaotiske spredning (14 §6).
  - Overlay-AI'ens regler (30 % af kampdagsindtægten til byggefond, billigste byggeri først) er modelvalg.
  - Alle parametre i E1–E5 er startværdier.
- **[Gennemført]** C og Bnaive er bevidst dårlige varianter, som demonstrerer risiko. De er ikke forslag.
- **Kørselstider:** 1.000 t tager 1,5 min (baseline/A/C) og ~10 min (B, fordi lønloftet tjekkes hvert trin).
- **Genskab fra repo-roden:**
  ```
  node CLAUDE_REVIEW/next-gen/simulations/ng-batch.mjs all      # 135 kørsler, ~70 min på 4 kerner, springer eksisterende over
  npx tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.json CLAUDE_REVIEW/next-gen/simulations/ng-report.ts   # → out/summary.md
  npx tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.json CLAUDE_REVIEW/next-gen/simulations/ng-stress.ts   # → out/stress.md
  ```
  `tsconfig.json` peger `@workspace/api-zod` direkte på `lib/api-zod/src/shop.ts`, så der ikke skal installeres noget. `NG_OVERRIDE='{"…"}'` kan overstyre designparametre til kalibrering.
