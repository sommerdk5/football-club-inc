# Plan 13 – Afsluttende kalibrering før idéstop

**Rolle:** Simuleringsspor (samlet kalibrering) · **Gren:** `claude/next-gen-design` · **Dato:** 2026-12-05
**Bygger på:** `plan/07` (baseline N og porte G1–G7/E6/D1), `plan/10` (dynasti, F5, prog 30, overløb), `plan/11` (F3, F4), `plan/alder`, `BESLUTNINGSLOG.md`.
**Motor:** RC 1.2.0 er kun læst. Al ny logik ligger i `simulations/final-lib.ts` (sammenfletning af `dyn-lib.ts`, `launch2-lib.ts` og `ses-lib.ts`). Standardindstillingen giver **bit-identisk** resultat med `launch2-lib.ts` (`final-regress.ts`: regular s1 80 t, short s2 60 t, casual s3 120/50/30 t; kørt efter hver ændring). Ingen spilkode, builds, merge, App Store-, RevenueCat- eller AdMob-ændringer; reklamefrekvens uændret.
**Mærkning:** [G] simuleret · [A] antagelse · [R] anbefaling · ⚠F = ny funktion eller ændret købsværdi, kræver særskilt ejergodkendelse.

---

## 0. Dom

| # | Punkt | Dom | Nøgletal (20 seeds, medmindre andet står) |
|---|---|---|---|
| 1 | Dynasti D1 + D2 med indfasning Div 20 → 1 | 🟡 prog 30 · 🟢 prog 40 | Titler 15,2 % (prog 30) / 14,4 % (prog 40). Æraer 0,81/100 (nm 0,48), titler i æraer 30 % (nm 15 %), maks. stime 5. Dygtig 16,6 % · normal 15,2 % · naiv 8,2 %. Progression uændret: Div 1 41,5 t mod 42,6 t uden stjerner. |
| 2 | F5 lineær 20 + F2 | 🟡 | 0 gæld i 320 + 160 kørsler. Ubetalt løn første 60 t 28–34 % uden reaktion, 20–26 % med F2-reaktion; styrken påvirkes ikke af reaktionen (±2 pp). **Nyt:** migrationsdyk −17 til −30 % styrke, op til 4 divisioner, tilbage efter ca. 20 t. |
| 3 | Prog 30 – E6-margin | 🟡 → 🟢 med prog 40 | Prog 30: D1-andel 71,6 % (❌ +1,6 pp), titler 15,2 %, D1-nedrykning 15,1 % (❌ +0,3 pp). **Prog 40: alle porte ✅** (69,2 % · 14,4 % · 14,2 %), men Div 1 45,0 t = grænsen og fraskrevet løn 13 → 27 %. |
| 4 | Overløbsregel (6 spillede kampdage) | 🟢 | 21.700 poster: 0 kampdage offline, 0 auto-salg før fristen, 0 salg under gebyr (2,4 % løftet op). Offline-pauser op til 739 t solgte intet. |
| 5 | Individuelle fødselsdage | 🟢 | 0 dobbeltaldring i alle scenarier med reglen "migrationsåret tæller som ældet" (straks-reglen: 285–939 tilfælde). |
| 6 | F3a talentrapport + tør start | 🟢 (🟡 for E6) | Pareto-dominans 0,0 %, linser enige 9–12 %. Tør start: maks. tørre i træk 47 → 4, seeds med ≥ 10 tørre 3/20 → 0/20. F3a hæver D1-andelen ca. 8 pp. |
| 7 | Købsværdi forslag B | 🟡 (ejerbeslutning) | X 40: udfaldsportene holder (whale-titelgap +2,7 pp, styrke +1,3 %, G2/G7 ✅); whale-G3 62 % ❌ (inputport). Ét køb flytter intet målbart. Priser ikke verificeret → foreløbig. |
| 8 | Samspil | 🟢 (én 🟡) | 160 stresskørsler: alle genvinder division og indtægt, 0 gæld. Tvungen venten 9,7 % af skridt. Ingen permanent selvforstærkning påvist. Korte sessioner 58 % meningsfulde, maks. 6 tørre i træk. Eneste skjulte straf: migrationsdykket. |

### 0.1 Porte for det samlede sæt FIN (20 seeds; gratis 1.000 t, betalende 300 t, BAL, regular)

| Port | Krav | FIN prog 30 | FIN prog 40 |
|---|---|---|---|
| G1 | 179 kr. fremrykker ligastart ≤ 50 % / Div 10 ≤ 20 % | 0,0 % / 3,5 % ✅ | 0,0 % / 12,1 % ✅ |
| G2 | Div 1 betalende ≤ 10 % før gratis | dolphin −16 %, whale −13 % ✅ | dolphin −0,6 %, whale +0,6 % ✅ |
| G3 | Købt/tjent t60 ≤ 1 % / ≤ 10 % (Club Cash som i dag) | 0,1 / 2,4 % ✅ | 0,1 / 2,4 % ✅ |
| G4 | Seed-spænd overlapper | 36–53 / 26–61 t ✅ | 33–61 / 29–64 t ✅ |
| G5 | Ingen gældsfælde | 0 gældstrin ✅ | 0 ✅ |
| G6 | Titelgap dolphin ≤ +1 pp / whale ≤ +3 pp | +0,2 / +1,5 pp ✅ | +0,8 / +0,4 pp ✅ |
| G7 | Whale-nedrykning ≥ gratis − 3 pp | 14,0 mod 15,1 % ✅ | 15,4 mod 14,2 % ✅ |
| E6 | Div 1 28–45 t · D1-andel ≤ 70 % · whale-styrke ≤ +5 % · 0 gæld | 41,5 t · **71,6 %** · +0,6 % ❌ | **45,0 t** · 69,2 % · +0,2 % ✅ |
| D1 | Titler 8–15 % · post ≥ 55 % · nedrykning ≤ 14,8 % | **15,2 %** · 68,9 % · **15,1 %** ❌ | 14,4 % · 67,4 % · 14,2 % ✅ |
| Annoncer | Interstitials/aktiv t ≤ RC | 4,97 mod 5,97 ✅ | 4,97 mod 5,97 ✅ |
| Alder | ≤ 0,5 tabt/klubår · 0 multiblok | 0,00 · 0 ✅ | 0,00 · 0 ✅ |

Fuld udskrift: `out/final-gates-FIN.txt`, `out/final-cal.txt` (P40, ALT, NOSTAR, K94P30, K96P35, K94P35).

---
## 1. Dynasti (D1 + D2) med gradvis stjerneindfasning Div 20 → 1 (punkt 1)

### 1.1 Regel [⚠F, anbefalet]
- **D1 stjernekraft:** holdstyrken × talentfaktor. Vægt pr. stjerne W = [0,444; 0,519; 0,592; 0,741; 1,333] × **k 0,96** (1★…5★).
- **Indfasning:** φ(d) = (20 − d)/19 (lineær, Div 20 = 0, Div 1 = 1). Talentfaktor = 1 + φ(d) · (XI-gennemsnit ÷ ρ(d) − 1), hvor ρ(d) er divisionens typiske stjernevægt (fast tabel, `RHO_TABLE`). **Loft 1,05 under Div 1** (`maxF`), intet loft i Div 1.
- **D2 gyldne årgange:** fødselsår i en Markov-kæde (ind 0,08 / bliv 0,65); rekrutter fra gyldne år har 5★ 45 % / 4★ 35 %.
- Ingen nye felter ud over stjerner/fødselsår, som allerede findes; vises som "stjernekraft" på holdkortet.

### 1.2 Kalibrering (BAL, 1.000 t) [G]
10 seeds pr. variant (dyn1–dyn3), derefter 20 seeds for det valgte sæt. nm = samme titelrate uden hukommelse.

| Variant (k = stjernevægt) | seeds | titler/Div 1-sæson | Div 1 (t, median) | D1-andel t200–1000 | æraer/100 (nm) | titler i æraer (nm) | maks. stime | Dom |
|---|---|---|---|---|---|---|---|---|
| Ingen stjerner (N + F3a) | 20 | 12,1 % | 42,6 | 70,1 % | – | – | – | reference |
| D1 kun Div 1, k 0,98 | 10 | 15,9 % | 37 | 69,5 % | – | – | – | titler for høje |
| D1 kun Div 1, k 0,96 (ALT) | 20 | 14,9 % | 42,6 | 67,9 % | 0,74 (0,41) | 29 % (14 %) | 5 | nedrykning 15,3 % ❌ |
| Indfasning "centre" k 0,98 | 10 | 17,9 % | 65 | – | – | – | – | progression ❌ |
| Indfasning tabel k 0,98 | 10 | 15,9 % | 44 | 76,4 % | – | – | – | E6 ❌ |
| Indfasning tabel, loft 1,05, k 0,96 | 10 | 14,4 % | 43 | 65,3 % | 0,73 (0,35) | 32 % (12 %) | 4 | valgt |
| **Samme, 20 seeds, prog 30 (FIN)** | 20 | **15,2 %** | **41,5** | **71,6 %** | 0,81 (0,48) | 30 % (15 %) | 5 | titler +0,2 pp, E6 +1,6 pp |
| **Samme, 20 seeds, prog 40** | 20 | **14,4 %** | **45,0** | **69,2 %** | 0,72 (0,41) | 28 % (14 %) | 6 | **alle porte ✅** |
| Samme, k 0,94, prog 30 | 20 | 13,4 % | 41,5 | 67,5 % | – | – | – | nedrykning 17,5 % ❌ |
| Samme, k 0,96, prog 35 | 20 | 14,7 % | 46,1 | 68,8 % | – | – | – | Div 1 > 45 t ❌ |

**Progression skades ikke af indfasningen:** milepæle (median, 20 seeds) for FIN mod uden stjerner: Div 15 11,9 / 11,6 t · Div 10 19,1 / 18,6 t · Div 5 26,1 / 26,1 t · Div 2 33,5 / 35,2 t · Div 1 41,5 / 42,6 t. (De første 10-seed-kørsler viste 37 → 43 t; det var seed-støj, 20 seeds viser ingen forsinkelse.)

### 1.3 Æraer og ledelsesniveau (FIN, 20 seeds, 800–1.000 t) [G]

| Ledelse | titler/Div 1-sæson | Div 1 (t, median) | D1-andel efter 1. Div 1 | æraer/100 (nm) | titler i æraer (nm) | dispersion 10 (nm) | P(titel \| titel) / (\| ikke) | styrke 10 sæs. efter æra | ny æra ≤ 40 sæs. |
|---|---|---|---|---|---|---|---|---|---|
| Dygtig (DYN) | 16,6 % | 40,9 | 70,4 % | 1,13 (0,62) | 38 % (18 %) | 1,60 (1,07) | 21,6 / 10,4 | −6,0 % | 39 % |
| Normal (BAL) | 15,2 % | 41,5 | 69,0 % | 0,81 (0,48) | 30 % (15 %) | 1,56 (1,07) | 18,1 / 9,6 | −5,0 % | 31 % |
| Naiv | 8,2 % | 64,3 | 38,2 % | 0,13 (0,02) | 13 % (2 %) | 1,52 (1,05) | 11,1 / 2,9 | −8,7 % | 5 % |

Æraerne er ægte (alle mål klart over nm), de slutter (−5 % styrke og +2,9 pladser 10 sæsoner efter), og en ny æra kommer inden for 40 sæsoner i 31 % (BAL). Spredning pr. seed (BAL): titler 11,7–20,0 %, æraer/100 0,21–1,47. Plan/10's mål "titler i æraer 40 %" nås ikke længere (30 %); det er prisen for titler ≤ 15 %.

**Dom:** 🟡 med prog 30 (titler 15,2 %, E6-andel 71,6 %, D1-nedrykning 15,1 % mod grænse 14,8 %). 🟢 med prog 40 (alle porte, men Div 1 på 45,0 t = øvre grænse). Se §3.

**Hvorfor stiger nedrykningen?** Uden stjerner 12,5 % (t0–300), med stjerner 14,2–17,5 % (bootstrap-90 %-interval ca. ±1,3 pp). Æraer har et fald bagefter (59 % rykker ned inden for 10 sæsoner efter en æra). Det er tilsigtet bevægelse, men porten "RC + 2 pp" er stram. Lavere k (0,94) giver *flere* nedrykninger (17,5 %); årsagen er ikke isoleret [A: rivalernes tabel-ρ vejer relativt mere]. Højere prog giver færre (14,2 %).

---

## 2. Eksisterende saves: F5 lineær 20 + F2 lønpres (punkt 2)

**Opsætning [G/A]:** gamle saves spillet med RC 1.2.0 + V2 (1.1.0-stil for `v110poor`) til t = 40/100/400/1.000, derefter skift til FIN (prog 30) med F5 = lineær indfasning over 20 ligasæsoner og additiv grandfathering; 60 aktive timer efter skiftet; 20 seeds pr. række. *hiwage* = alle seniorer +10 niveauer; *v110poor* = 1.1.0 + kasse 0 + høj løn. **F2 uden reaktion** = advarsel vises, ejeren gør intet. **F2 med reaktion** = efter advarslen stopper ejeren træning over loftet og sælger op til 3 bænkseniorer pr. lønvindue (beholder 18). Ubetalt løn = løn, der ikke opkræves, fordi kassen er tom (ingen gæld; træning stopper).

### 2.1 Samlet (20 seeds pr. række) [G]

| Save | lønsum/ME | ubetalt 60 t: uden → med F2-reaktion | styrke +60 t: uden → med | netto/t første 10 t mod før | genopretning efter lønpres (t, median) | migrationsdyk: styrke min. / værste div. | tilbage i div. før (t, median) | gæld |
|---|---|---|---|---|---|---|---|---|
| @40 | 2,36 | 34 → 29 % | +3,6 → +3,4 % | 0,98 | 5 → 4 | −17 % / 4 | 17 | 0 |
| @100 | 3,16 | 28 → 22 % | +1,2 → −0,4 % | 0,86 | 4 → 3 | −24 % / 5 | 22 | 0 |
| @100 hiwage | 6,83 | 30 → 22 % | −7,6 → −8,4 % | 0,79 | 4 → 4 | −28 % / 4 | 22 | 0 |
| @100 v110poor | 6,29 | 34 → 20 % | −6,7 → −7,8 % | 0,79 | 4 → 4 | −29 % / 5 | 24 | 0 |
| @400 | 3,16 | 29 → 21 % | −0,3 → −1,0 % | 0,76 | 4 → 3 | −27 % / 5 | 21 | 0 |
| @400 hiwage | 6,82 | 30 → 24 % | −8,0 → −10,1 % | 0,66 | 4 → 4 | −30 % / 5 | 20 | 0 |
| @400 v110poor | 6,96 | 34 → 26 % | −8,6 → −8,9 % | 0,73 | 6 → 4 | −30 % / 5 | 19 | 0 |
| @1000 | 3,01 | 32 → 22 % | +1,4 → −0,2 % | 0,78 | 4 → 4 | −21 % / 5 | 20 | 0 |

F2-reaktionen kostede i gennemsnit 100–150 salg og 90–150 pausede træningsskridt over 60 t (ca. 2 salg pr. time).

### 2.2 Saves med højest ubetalt løn (top 12 af 160 uden F2, samme seed med F2) [G]

| Save | seed | lønsum/ME | ubetalt 60 t: uden F2 → med F2 | ubetalt maks. 3 t-vindue (uden / med) | styrke +60 t: uden → med F2 | genopretning (t): uden → med | F2: solgt / pausede skridt | div før → +60 (uden / med) |
|---|---|---|---|---|---|---|---|---|
| @400 v110poor | s12 | 9,24 | 66 % → 46 % | 88 % / 78 % | -11,5 % → -12,3 % | 10 → 9 | 254 / 232 | 1 → 2 / 1 |
| @40 | s9 | 2,67 | 58 % → 22 % | 87 % / 65 % | +2,4 % → +3,4 % | 18 → 12 | 142 / 146 | 1 → 1 / 2 |
| @400 | s3 | 2,48 | 58 % → 25 % | 83 % / 55 % | +0,4 % → +0,3 % | 24 → 4 | 206 / 175 | 1 → 2 / 3 |
| @1000 | s10 | 3,11 | 56 % → 31 % | 87 % / 70 % | +0,0 % → +4,0 % | 5 → 5 | 152 / 140 | 1 → 3 / 2 |
| @400 hiwage | s2 | 3,66 | 55 % → 20 % | 80 % / 55 % | -1,1 % → +2,0 % | 3 → 3 | 139 / 123 | 2 → 1 / 2 |
| @400 v110poor | s20 | 3,20 | 53 % → 39 % | 81 % / 82 % | -2,4 % → -3,4 % | 4 → 4 | 135 / 147 | 2 → 1 / 1 |
| @100 v110poor | s13 | 8,90 | 53 % → 21 % | 83 % / 66 % | -12,6 % → -13,6 % | 7 → 8 | 139 / 144 | 1 → 1 / 2 |
| @1000 | s4 | 3,16 | 52 % → 36 % | 79 % / 81 % | +1,4 % → +3,7 % | 8 → 4 | 103 / 109 | 1 → 3 / 2 |
| @100 v110poor | s18 | 5,24 | 52 % → 5 % | 76 % / 26 % | -5,5 % → -5,5 % | 5 → 3 | 100 / 90 | 2 → 2 / 1 |
| @100 | s2 | 2,64 | 51 % → 13 % | 78 % / 56 % | +5,3 % → +1,5 % | 4 → 4 | 97 / 87 | 1 → 1 / 1 |
| @1000 | s1 | 4,28 | 51 % → 32 % | 80 % / 78 % | -1,5 % → -4,5 % | 4 → 6 | 150 / 165 | 1 → 2 / 2 |
| @400 hiwage | s14 | 5,66 | 50 % → 37 % | 83 % / 72 % | -4,1 % → -7,2 % | 17 → 9 | 165 / 160 | 1 → 2 / 2 |

Alle 12 har ubetalt løn ≥ 50 % uden reaktion; med F2-reaktion 5–46 %. F2-reaktionen ændrer styrken efter 60 t med −4 til +4 pp. Ingen save sidder fast: genopretning 3–24 t, og efter 60 t står de højst 2 divisioner under niveauet før.

### 2.3 Fund
1. **0 gæld i alle 320 kørsler.** F5 lineær 20 holder fortsat ingen gældsfælde.
2. **Lønpresset er reelt og vedvarende:** 28–34 % af lønnen er ubetalt over de første 60 t (maks. 3 t-vindue 65–79 %). Det er højere end plan/10 (fraskrevet 11–33 %), fordi FIN også har stjernekraft, F3a og prog 30.
3. **F2-reaktion virker på lønnen, ikke på styrken:** −5 til −14 pp ubetalt løn, styrken efter 60 t er uændret (±2 pp). Højlønssaves mister 7–10 % styrke uanset reaktion (kunstigt høje niveauer, som i plan/10).
4. **Prog 40 (anbefalet i §3) øger presset på gamle saves:** ubetalt 60 t uden F2 36–41 % (mod 30–34 %), med F2 21–28 %. Med prog 40 er F2-visningen derfor obligatorisk, ikke pynt.
5. **Nyt fund – migrationsdyk:** i de første 2–6 timer efter skiftet falder styrken 17–30 % (gennemsnit) og klubben rykker 1–4 divisioner ned; den er tilbage i sin division efter median 20 t (maks. 50). Dykket findes også uden stjerner (−18 til −25 %, værste div. 3), så kilden er alders-/positionsmigrationen (plan/alder), men **stjernekraften fordobler faldet i divisioner** og tiden tilbage (10 → 21 t ved @400).
6. **Afhjælpning med eksisterende mekanik:** fas også stjernekraften ind over 20 ligasæsoner for migrerede saves (`starMig` 20; samme princip som F5). Resultat (20 seeds): netto første 10 t 0,76 → 1,04 (@400) og 0,86 → 1,18 (@100), værste division 5 → 4. Uden stjerner: 1,16 / 1,30. Dykket i styrke (aldersmigrationen) og tiden tilbage (20–24 t mod 10 t uden stjerner) fjernes ikke.

| Migreret save (noF2, 20 seeds) | netto/t første 10 t mod før | styrke min. (dyk) | værste division | tilbage i div. før (t, median) | ubetalt 60 t |
|---|---|---|---|---|---|
| @100 FIN | 0,86 | −24 % | 5 | 22 | 28 % |
| @100 FIN + `starMig` 20 | 1,18 | −21 % | 4 | 24 | 27 % |
| @100 uden stjerner | 1,30 | −21 % | 3 | 10 | 23 % |
| @400 FIN | 0,76 | −27 % | 5 | 21 | 29 % |
| @400 FIN + `starMig` 20 | 1,04 | −25 % | 4 | 20 | 30 % |
| @400 uden stjerner | 1,16 | −25 % | 3 | 10 | 27 % |

**Anbefaling [R]:** F5 lineær 20 (låst). F2 = synlig advarsel 12 kampdage efter første ubetalte løn + én knap "stop træning over loftet" + forslag om salg (ikke automatisk). `starMig` 20 for migrerede saves (foreløbig, ⚠F-tillæg til D1). Migrationsdykket sendes til alders-sporet som åben risiko (R3).

---

## 3. Prog 30 – E6-margin og alternativer (punkt 3)

Alle rækker: FIN (stjerner P20 loft 1,05 k 0,96, D2, F3a, overløbsliste, første trup), BAL, gratis, 20 seeds × 1.000 t (betalende 300 t). Grænser: Div 1 28–45 t · D1-andel t200–1000 ≤ 70 % (median pr. seed) · titler 8–15 % · D1-nedrykning t0–300 ≤ 14,8 % (RC 12,8 % + 2 pp) · whale-styrke ≤ +5 %.

| Sæt | Div 1 (t) | D1-andel | titler | nedrykning t0–300 | whale-styrke | fraskrevet løn % af optjent (median) | E6 | D1 |
|---|---|---|---|---|---|---|---|---|
| Uden stjerner, prog 30 | 42,6 | 70,1 % | 12,1 % | 12,5 % | – | 9,5 % | ❌ (+0,1 pp) | ✅ |
| **FIN prog 30** | 41,5 | 71,6 % | 15,2 % | 15,1 % | +0,6 % | 13,1 % | ❌ (+1,6 pp) | ❌ (+0,2 / +0,3 pp) |
| FIN prog 35 | 46,1 | 68,8 % | 14,7 % | 15,5 % | – | 20,4 % | ❌ (Div 1 +1,1 t) | ❌ |
| **FIN prog 40** | **45,0** | **69,2 %** | **14,4 %** | **14,2 %** | **+0,2 %** | **27,4 %** | ✅ (0 t / 0,8 pp margin) | ✅ |
| FIN k 0,94 prog 30 | 41,5 | 67,5 % | 13,4 % | 17,5 % | – | 17,8 % | ✅ | ❌ |
| ALT D1 kun i Div 1, prog 30 | 42,6 | 67,9 % | 14,9 % | 15,3 % | – | 12,9 % | ✅ | ❌ |
| F3a fra (rep off, 400 t, D1-andel t200–600) | 47,5 | 61,5 % | 10,7 % | – | – | – | – | – |

**Fund:**
- **E6 var allerede på kanten uden stjerner** (70,1 %). Den største enkeltkilde er **F3a-talentrapporten**: den tilfører ekstra talent og hæver D1-andelen fra 61,5 til 69,9 % (lens `need`, 400 t). Stjernerne lægger 1,5 pp oven i.
- **Prog 40 er det eneste testede sæt med alle porte grønne på 20 seeds**, men Div 1 ligger på grænsen (45,0 t; seeds 33–61 t), og fraskrevet løn fordobles (13 → 27 % af optjent; maks. 41 %). Prog 35 var ikke bedre end prog 40 (Div 1 46,1 t) – forskellen mellem 35 og 40 er inden for seed-støj (±1,5 t).
- Alle G1–G7 holder med prog 40 (G2 dolphin −0,6 %, whale +0,6 %; G6 +0,8/+0,4 pp; G7 whale 15,4 % mod gratis 14,2 %).

**Anbefaling [R]:** **prog 40 som foreløbig værdi**, kun sammen med F2-visning (§2). Alternativet er at beholde prog 30 og acceptere E6-andel 71,6 % og titler 15,2 % (ejerbeslutning B2). Lås ikke prog, før F3a er endeligt dimensioneret: F3a er den største drivkraft for D1-andelen.

---

## 4. Overløbsregel og offline (punkt 4)

**Regel [R, låst]:** ved klubårets afslutning kommer spillere, der ikke har plads, på en **beslutningsliste**. De har ingen trupplads, ingen løn, spiller ingen kampe, nulstilles ikke og kan ikke forlænges. Fristen er **6 spillede kampdage**. Ejeren kan sælge spilleren eller give ham plads ved at sælge en anden. Ved fristens udløb sælges spilleren automatisk til **mindst afgangsgebyret**.

**Rettet formulering (erstatter plan/10 §4.2 pkt. 3 "Kampdage tæller også offline"):**
> Fristen er **6 spillede kampdage** på klubbens fælles kampkalender. Kampdage spilles kun, mens appen er åben (uændret offlineprincip, beslutning 3). Tid med lukket app flytter derfor aldrig fristen, sælger aldrig en spiller og ændrer ikke offline-indtjeningen. Når spilleren vender tilbage, står listen med samme resterende frist som da appen blev lukket; første skærm efter pausen viser listen ("3 spillere venter på din beslutning – 4 kampdage tilbage").

**Test (20 seeds × 200 t pr. række) [G]:** *lapsed* = lange pauser (op til 739 t offline), *never* = ejeren reagerer aldrig (alt går til auto-salg), *session* = ejeren afgør listen ved næste åbning.

| Variant | n | overløbsposter i alt | afgjort af ejer / auto | auto-salg før 6 spillede kampdage | poster ventende hen over offline-pause | længste offline-pause med ventende post (t) | kampdage spillet offline (skal være 0) | salg under fee | værdi/fee | Div 1 (t) median | titler % |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ov lapsed never | 20 | 5142 | 0 / 5130 | 0 | 5130 | 739 | 0 | 132 | 3,52 | 45,1 | 10,6 |
| ov lapsed session | 20 | 5323 | 5311 / 0 | 0 | 5311 | 734 | 0 | 141 | 3,44 | 46,6 | 12,7 |
| ov short never | 20 | 5439 | 0 / 5423 | 0 | 5423 | 40 | 0 | 131 | 3,54 | 43,4 | 11,8 |
| ov casual never | 20 | 5777 | 0 / 5768 | 0 | 5768 | 48 | 0 | 120 | 3,42 | 39,1 | 11,6 |
| ov regular immediate | 20 | 0 | 0 / 0 | 0 | 0 | 0 | 0 | 0 | 0,00 | 44,6 | 12,4 |

**Fund:**
- **Lukket app sælger aldrig:** 0 kampdage spillet offline og 0 auto-salg før 6 spillede kampdage i alle 21.700 overløbsposter. Poster stod uafgjort hen over offline-pauser på op til 739 t uden at blive solgt.
- **Aldrig under gebyret:** 120–141 salg (2,2–2,6 %) ville have givet under afgangsgebyret og blev løftet op til gebyret. Gennemsnitlig salgsværdi 3,4–3,5 × gebyret.
- **Ingen sportslig forskel mellem at reagere og ikke at reagere** (lapsed: Div 1 45,1 t / 46,6 t; titler 10,6 / 12,7 % – inden for seed-støj). Reglen straffer altså ikke den, der ikke åbner appen, og belønner ikke rekrut→sælg-loops (plan/10).
- *regular immediate* (beslutning træffes straks ved sæsonslut) bruger ikke listen; samme udfald (Div 1 44,6 t).

---

## 5. Individuelle fødselsdage (punkt 5)

**Regel [R]:**
- Fødselsdag = kampdag i klubåret, afledt af spiller-id: `bd = hash(id) mod 12` (intet nyt felt; deterministisk; samme id giver altid samme dag).
- **Gælder kun ungdomsfasen** (afdeling 0–3): en spiller ældes på sin fødselsdag i stedet for ved sæsonslut. Seniorer ældes som i dag ved klubårets afslutning (ingen ændring af kontrakter, løn og pension).
- **Migration:** klubåret, hvor opdateringen sker, tæller som allerede ældet; fødselsdage gælder fra næste klubår. Markøren er den eksisterende migrations-/idempotensmarkør i alders-sektionen (intet nyt felt).

**Test (`final-birthdays.ts`, 20 seeds × 3.000 spillere, ca. 61.000 spillerår pr. scenarie) [G]:**

| Scenarie | Regel | dobbeltaldring (< 12 kampdage mellem to aldringer) | år uden aldring | korteste / længste interval (kampdage) |
|---|---|---|---|---|
| Ny save (3 varianter: senior efter 7/30/54 ungdomskampdage) | fødselsdage fra start | **0** | 0 | 12 / 18–19 |
| Migration midt i seniorsæson | straks | 540 | 388 | 6 / 17 |
| Migration midt i seniorsæson | **migrationsåret tæller som ældet** | **0** | 1.016 | 12 / 24 |
| Migration lige efter sæsonslut | straks | 939 | 0 | 1 / 12 |
| Migration lige efter sæsonslut | **migrationsåret tæller som ældet** | **0** | 1.016 | 12 / 24 |
| Migration af ren ungdomssave | straks | 285 | 478 | 8 / 19 |
| Migration af ren ungdomssave | **migrationsåret tæller som ældet** | **0** | 828 | 12 / 24 |

Fordeling af fødselsdage over 12 kampdage: 8,1–8,7 % pr. dag (jævn).

**Dom:** 🟢 med reglen "migrationsåret tæller som ældet": 0 dobbeltaldring i alle scenarier. Prisen er, at op til ét år er længere for nogle spillere (højst 24 kampdage mellem to aldringer, én gang). "Straks"-reglen giver dobbeltaldring i 285–939 tilfælde og må ikke bruges.

---

## 6. F3a talentrapport og den tørre start (punkt 6)

### 6.1 Regel [⚠F]
Hver **3. spillede kampdag** (fælles kalender; ingen offline-rapporter) får ejeren 2 kandidater. Generatoren laver altid en **afvejning** på én akse: skjult talent (Children, stjerner ikke vist) mod synligt, klar nu mod yngre, alder/niveau, eller stjerner mod positionsbehov. Valget underskrives på en ledig plads til normal rekrutteringspris eller ved at bytte den junior, ejeren selv vurderer lavest (frivillig frigivelse, vises før valget). Ejeren kan springe over.

### 6.2 Dominans og valg (BAL, 20 seeds × 400 t, ca. 1.600 rapporter pr. seed) [G]

| Variant | n | rapporter/seed | Pareto-dominans % | alle 4 linser enige % | anvendt (underskrevet) % | heraf bytte / sprunget over % | Children (skjulte ★) tilbudt / valgt % | ★ valgt − fravalgt | titler/Div 1-sæson % (p10–p90) | Div 1 (t) median (p10–p90) | D1-andel t200–600 % | 5★ i XI (Div 1, gns.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| linse stjerner | 20 | 1600 | 0,0 | 9,4 | 38 | 37 / 62 | 64 / 53 | +0,48 | 13,6 (10,2–17,1) | 43,6 (37–64) | 70,0 | 6,04 |
| linse behov (BAL-auto) | 20 | 1600 | 0,0 | 11,5 | 54 | 54 / 46 | 63 / 24 | +0,22 | 12,6 (9,3–17,7) | 41,5 (38–48) | 69,9 | 5,91 |
| linse klar nu (NAIVE-auto) | 20 | 1600 | 0,0 | 9,2 | 82 | 82 / 18 | 63 / 15 | -0,22 | 13,0 (9,4–16,3) | 44,1 (40–51) | 68,9 | 6,11 |
| linse værdi | 20 | 1600 | 0,0 | 9,4 | 31 | 31 / 69 | 64 / 61 | +0,52 | 13,5 (10,6–17,5) | 44,7 (36–54) | 70,4 | 6,12 |
| tilfældig (springer over) | 20 | 1600 | 0,0 | 9,9 | 0 | 0 / 100 | 63 / 39 | +0,00 | 11,5 (7,6–14,9) | 49,6 (43–59) | 59,4 | 5,46 |
| F3a fra | 20 | – | – | – | – | – | – | – | 10,7 (7,7–12,7) | 47,5 (37–62) | 61,5 | 5,46 |
| uafhængige kandidater (ingen afvejning) | 20 | 1600 | 4,6 | 35,9 | 55 | 55 / 45 | 70 / 39 | +0,83 | 16,3 (12,5–19,6) | 43,1 (36–49) | 75,4 | 6,68 |

- **Dominansrate 0,0 %** med afvejningsgeneratoren (mod 4,6 % ved uafhængige kandidater): ingen kandidat er bedre på alle akser. Alle fire strategilinser er enige i 9–12 % af parrene (uafhængig: 36 %).
- **Children-stjerner er skjult:** en skjult kandidat tilbydes i 63–64 % af rapporterne og vælges 15–61 % afhængigt af linsen. Stjerne-linsen og værdi-linsen vælger skjult oftest.
- **Valget betyder noget, men intet valg dominerer:** titler 11,5–13,6 % pr. linse; "klar nu" giver flest underskrifter (82 %), men lavest stjernegevinst (−0,22). Uafhængige kandidater (ingen afvejning) giver højere titler (16,3 %) og D1-andel 75,4 % → afvejningsgeneratoren er også en økonomisk dæmper.
- **F3a hæver D1-andelen** (61,5 → 69,9 %, `need`) – se §3.

### 6.3 Den tørre start (short 8 × 2–5 min/dag, 20 seeds × 6 t; tørre = sessioner uden meningsfuld handling i 0–3 t) [G]

| Variant | S-andel 0–3t (gns.) | maks. tørre i træk: median / maks (værste seeds) | seeds med ≥10 tørre i træk | 1. senior (t, median / maks) | 1. ligakamp (t, median / maks) | tørre pga. "alt låst op, ingen senior, rekruttering på pause" |
|---|---|---|---|---|---|---|
| N + forskudt aldring (plan/11) | 88 % | 0 / 47 (s12 47, s10 30, s15 12) | 3 af 20 | 0,25 / 2,98 | 4,20 / 5,18 | 8 % |
| + F3a | 94 % | 0 / 4 (s12 4, s15 4, s7 2) | 0 af 20 | 0,25 / 2,03 | 4,15 / 5,35 | 3 % |
| + første trup | 91 % | 1 / 28 (s12 28, s10 12, s8 8) | 2 af 20 | 0,25 / 2,03 | 3,18 / 5,23 | 4 % |
| + investering før liga | 90 % | 0 / 22 (s12 22, s10 12, s15 5) | 2 af 20 | 0,25 / 2,98 | 4,20 / 5,18 | 7 % |
| **+ F3a + første trup (FIN)** | 92 % | 1 / 4 (s4 4, s8 4, s12 4) | 0 af 20 | 0,25 / 2,03 | 3,18 / 5,23 | 2 % |

**Diagnose (seeds 10, 12, 15):** alle afdelinger er låst op, faciliteterne er maksimeret, 75 juniorer står på loftet og venter på alder, rekrutteringen er på pause, og der er endnu ingen seniorer (senior kræver alder ≥ 17); investeringer er spærret før ligastart. Der er bogstaveligt intet at gøre i 12–47 sessioner i træk. Det er ikke et pengeproblem.

**Løsning med eksisterende mekanik:** F3a på den fælles kampkalender kører også i ungdomsfasen (rapporten er en beslutning, selv når holdet ikke spiller ligakampe). Maks. tørre i træk 47 → 4; 3/20 → 0/20 seeds med ≥ 10 tørre i træk. "Første trup" (eksisterende op-rykningsregel `playUp` + 1 indtil klubben har 11 seniorer før sin første ligasæson, dvs. senior fra 16 år i stedet for 17) fremrykker første ligakamp 4,20 → 3,18 t (median); alene reducerer den maks. tørre i træk 47 → 28, sammen med F3a forbliver det 4. Investeringer før ligastart hjælper mindre (47 → 22). **Anbefaling: F3a + første trup** (maks. 4 tørre i træk, 0/20 seeds).

---

## 7. Købsværdi – forslag B (punkt 7)

**Regel testet [⚠F, testscenarier – ikke godkendte størrelser]:** Club Cash pr. pakke = pakkens minutter × aktiv indtjening pr. minut, skaleret så **Empire = X minutters aktiv indtjening** (s = X/400). Pakkestigen følger minutterne 12/30/70/150/400 (Small → Empire) i simulatoren. **Priser er ikke verificeret:** repoet har ingen prisliste (`revenueCatProducts.ts` henter `priceString` fra StoreKit ved kørsel), og `lib/api-zod/src/shop.ts` har `rewardMinutes` 12/30/70/150/**340** – den største pakke er 340 min i koden mod 400 i simuleringen (plan/07). Alle beløb er derfor **foreløbige** og skalerer lineært med den endelige værdi. Ingen produkt-, pris-, RevenueCat- eller AdMob-ændring.

Profiler: *dolphin* (30 pakker over 300 t), *whale* (300 pakker over 300 t ≈ 1 pr. aktiv time), BAL, 20 seeds pr. række. Gratis reference: Div 1 41,5 t, titler t0–300 12,1 %, nedrykning 15,1 %, styrke t300 116,2. En rewarded-annonce ≈ 0,5 ME; aktiv indtjening ≈ 0,24 ME pr. minut ved t300.

### 7.1 Udfald pr. X (300 t) [G]

| Empire = X min aktiv indtægt | profil | Div 10 / Div 5 / Div 1 (t) | G2 Div 1 mod gratis | G3 købt/tjent t60 (median; maks) | titler t0–300 (gap) | nedrykn. (G7) | styrke t300 mod gratis (maks seed) | kasse/ME t300 | ringe t300 (gratis) | Club Cash pr. Empire ved t300 (ME) |
|---|---|---|---|---|---|---|---|---|---|---|
| i dag (passiv) | dolphin | 18,7 / 25,6 / 48,1 | -16,1 % | 0,1 %; 0,1 % | 12,3 % (+0,2 pp) | 15,4 % (+0,2 pp) | +0,5 % (+1,5 %) | 65 | 6 (6) | 0,14 |
| i dag (passiv) | whale | 18,6 / 25,1 / 46,6 | -12,5 % | 2,4 %; 3,7 % | 13,6 % (+1,5 pp) | 14,0 % (-1,1 pp) | +0,6 % (+1,2 %) | 93 | 6 (6) | 0,37 |
| 20 | dolphin | 18,7 / 25,6 / 44,7 | -7,7 % | 0,9 %; 1,1 % | 12,9 % (+0,8 pp) | 15,9 % (+0,7 pp) | +0,5 % (+1,5 %) | 110 | 6 (6) | 1,41 |
| 20 | whale | 18,1 / 24,6 / 47,1 | -13,7 % | 30,7 %; 31,4 % | 14,3 % (+2,2 pp) | 12,8 % (-2,3 pp) | +0,9 % (+2,5 %) | 430 | 6 (6) | 4,05 |
| 40 | dolphin | 19,6 / 26,3 / 45,3 | -9,3 % | 1,8 %; 2,1 % | 12,4 % (+0,3 pp) | 14,3 % (-0,9 pp) | +0,6 % (+1,8 %) | 125 | 6 (6) | 2,95 |
| 40 | whale | 17,6 / 24,6 / 42,1 | -1,5 % | 61,7 %; 62,9 % | 14,8 % (+2,7 pp) | 13,3 % (-1,9 pp) | +1,3 % (+2,7 %) | 467 | 5 (6) | 8,51 |
| 60 | dolphin | 18,7 / 27,1 / 49,7 | -19,8 % | 2,7 %; 3,1 % | 12,3 % (+0,2 pp) | 14,2 % (-1,0 pp) | +0,6 % (+1,5 %) | 48 | 6 (6) | 4,31 |
| 60 | whale | 17,2 / 24,1 / 38,6 | +6,8 % | 92,8 %; 94,6 % | 13,2 % (+1,1 pp) | 14,4 % (-0,7 pp) | +1,5 % (+2,7 %) | 459 | 5 (6) | 13,08 |
| 90 | dolphin | 18,7 / 26,6 / 46,6 | -12,5 % | 4,1 %; 4,7 % | 12,6 % (+0,5 pp) | 14,6 % (-0,6 pp) | +0,5 % (+1,4 %) | 95 | 6 (6) | 6,59 |
| 90 | whale | 18,8 / 25,9 / 39,2 | +5,5 % | 139,1 %; 141,9 % | 15,8 % (+3,7 pp) | 13,7 % (-1,5 pp) | +1,5 % (+4,8 %) | 503 | 4 (6) | 20,35 |
| 120 | dolphin | 20,1 / 25,7 / 46,1 | -11,3 % | 5,3 %; 6,1 % | 12,5 % (+0,4 pp) | 16,4 % (+1,2 pp) | +0,6 % (+1,3 %) | 57 | 6 (6) | 8,43 |
| 120 | whale | 19,1 / 26,0 / 40,6 | +2,1 % | 185,7 %; 189,6 % | 13,7 % (+1,6 pp) | 14,3 % (-0,9 pp) | +1,7 % (+3,4 %) | 513 | 4 (6) | 26,71 |
| 180 | dolphin | 20,1 / 27,1 / 46,0 | -11,0 % | 7,8 %; 9,4 % | 13,2 % (+1,1 pp) | 15,1 % (-0,0 pp) | +0,7 % (+1,7 %) | 115 | 6 (6) | 12,82 |
| 180 | whale | 18,2 / 25,7 / 38,1 | +8,0 % | 277,0 %; 282,8 % | 15,3 % (+3,2 pp) | 12,9 % (-2,2 pp) | +2,5 % (+3,1 %) | 840 | 4 (6) | 40,57 |

### 7.2 Langtid og dygtighed [G]

| Langtid / dygtighed | n | Div 1 (t) | titler (hele forløbet) | D1-andel t200–1000 | styrke slut | kasse/ME slut |
|---|---|---|---|---|---|---|
| X0 whale long | 20 | 46,6 | 14,2 % | 71,6 % | 118,4 | 251 |
| X60 whale long | 20 | 38,6 | 16,0 % | 72,2 % | 118,5 | 445 |
| X180 whale long | 20 | 38,1 | 16,0 % | 71,1 % | 119,2 | 778 |
| X0 whale DYN | 20 | 39,2 | 14,3 % | 74,5 % | 117,3 | 175 |
| X0 whale NAIVE | 20 | 61,1 | 8,9 % | 45,0 % | 111,7 | 597 |
| X120 whale DYN | 20 | 38,2 | 17,7 % | 70,5 % | 118,4 | 482 |
| X120 whale NAIVE | 20 | 43,1 | 10,6 % | 58,0 % | 119,9 | 527 |
| free DYN | 20 | 40,9 | 14,7 % | 75,0 % | 117,4 | 179 |
| free NAIVE | 20 | 64,3 | 7,1 % | 33,0 % | 111,5 | 593 |
| gratis BAL 1.000 t (FIN) | 20 | 41,5 | 15,2 % | 71,6 % | 118,0 | 253 |

### 7.3 Ét Empire-køb ved 10/40/100/250 t (parret mod samme seed uden køb) [G]

| Ét Empire-køb ved | X | Club Cash (ME ved køb) | Δ division ved slut (parret, gns.) | Δ ringe | Δ styrke slut % | Δ titler i vinduet | Δ tid til næste ring (t, median) |
|---|---|---|---|---|---|---|---|
| t10 | i dag | 18,23 | +0,10 | -0,05 | -0,0 % | -0,10 | +0,0 |
| t10 | 60 | 51,21 | +0,20 | +0,05 | -0,3 % | -0,10 | +0,5 |
| t10 | 180 | 153,62 | -0,15 | +0,10 | +0,3 % | +0,20 | +0,0 |
| t40 | i dag | 0,35 | +0,00 | +0,05 | -0,3 % | -0,55 | +0,0 |
| t40 | 60 | 14,15 | -0,15 | +0,30 | -0,1 % | +0,60 | -0,1 |
| t40 | 180 | 42,45 | -0,05 | +0,20 | +0,1 % | -0,35 | -0,3 |
| t100 | i dag | 0,50 | -0,25 | +0,15 | +0,2 % | +0,05 | +0,0 |
| t100 | 60 | 15,39 | -0,05 | -0,10 | +0,1 % | -0,40 | -1,5 |
| t100 | 180 | 46,18 | -0,15 | +0,20 | +0,1 % | -0,05 | -0,7 |
| t250 | i dag | 0,51 | +0,10 | -0,10 | -0,1 % | +0,00 | +0,0 |
| t250 | 60 | 15,78 | +0,30 | -0,05 | +0,0 % | -0,20 | -0,6 |
| t250 | 180 | 47,35 | +0,05 | +0,00 | +0,2 % | +0,50 | -0,8 |

Ét køb flytter intet målbart, heller ikke ved X 180: division ±0,3, ringe ±0,3, styrke ±0,3 %, næste ring højst 1,5 t tidligere. Ringe kan ikke købes (R7), og ekstra kasse omsættes kun til træning under lønloftet.

### 7.4 G3-modsigelsen i én tabel [G]

| Værdi (Empire) | ≈ ME ved t300 | dolphin-G3 (≤ 1 %) | whale-G3 (≤ 10 %) | G2 (≤ 10 % hurtigere) | G6 whale (≤ +3 pp) / dolphin (≤ +1 pp) | styrke ≤ +5 % | G7 |
|---|---|---|---|---|---|---|---|
| I dag (passive minutter) | 0,37 | 0,1 % ✅ | 2,4 % ✅ | ✅ | +1,5 / +0,2 ✅ | +0,6 % ✅ | ✅ |
| X 20 (= plan/11 forslag A) | 4,1 | 0,9 % ✅ | 30,7 % ❌ | ✅ | +2,2 / +0,8 ✅ | +0,9 % ✅ | ✅ |
| X 40 | 8,5 | 1,8 % ❌ | 62 % ❌ | ✅ | +2,7 / +0,3 ✅ | +1,3 % ✅ | ✅ |
| X 60 | 13,1 | 2,7 % ❌ | 93 % ❌ | ✅ (+6,8 %) | +1,1 / +0,2 ✅ | +1,5 % ✅ | ✅ |
| X 90 | 20,4 | 4,1 % ❌ | 139 % ❌ | ✅ | +3,7 ❌ / +0,5 | +1,5 % ✅ | ✅ |
| X 180 | 40,6 | 7,8 % ❌ | 277 % ❌ | ✅ (+8,0 %) | +3,2 ❌ / +1,1 ❌ | +2,5 % ✅ | ✅ |

**Forklaring:** G3 er en *input*-port (købt ÷ tjent ved t60). Whale-profilen køber ca. 60 pakker inden t60; enhver pakke, der er værd noget mærkbart, giver derfor over 10 %. Udfaldsportene (G2, G6, G7, styrke) måler det, spilleren faktisk får, og de holder op til X 60. A "holder" dolphin-G3 (0,9 %), men fejler whale-G3 (31 %); det er samme tal som i plan/11 og ikke en modsigelse i data, men i portdefinitionen.

### 7.5 Fund
- **Ingen dominans og ingen styrkefordel:** styrke t300 højst +2,5 % (maks. seed +4,8 %); G7 holder i alle rækker (whales rykker ikke sjældnere ned end gratis − 3 pp).
- **Opsparing (hoarding):** whales kan ikke bruge pengene. Ubrugt Club Cash ved t300: 431 ME (X 60) og 843 ME (X 180) – svarende til 30–60 timers indtjening. Merværdien over X 60 køber intet, og den sidste del af en stor pakke er reelt værdiløs efter Div 1.
- **Ringe kun for optjent (R7):** købere får ikke flere ringe; whales har 1–2 *færre* ved t300 (5/4 mod 6). [A: penge bruges først på træning/løn, mindre til byggefonden.]
- **Dygtighed vs. betaling:** en naiv whale (X 120) når Div 1 på 43 t mod 64 t som naiv gratis, men ikke hurtigere end en normal gratis spiller (41,5 t). En dygtig gratis spiller (DYN 40,9 t) er lige så hurtig som en normal whale. Betaling kan altså erstatte manglende dygtighed op til normalniveau, ikke overgå dygtig ledelse.
- **Små pakker** forbliver under én rewarded-annonce op til X ≈ 65 (Small = 12/400 × X min).

**Anbefaling [R]:** **X 40 (Empire ≈ 40 min aktiv indtjening ≈ 8,5 ME ved t300), loft X 60.** Kræver ejerbeslutning: erstat whale-G3 med udfaldsportene (B4). Hvis G3 skal bevares, er X 20 (forslag A) loftet.

---

## 8. Samspil (punkt 8)

Samlet sæt FIN (stjerner P20 loft 1,05 k 0,96 + D2, F1-profiler med spredning 2, værdikurve/fair auto-salg, blødt lønloft multX5 med luksusskat prog 30/40, ringe 10 × 10 % × 2,5 med R7, 6 stadiontrin, F3a, overløbsliste, første trup, forskudte aldringer). Alle tal: gratis BAL, 20 seeds × 1.000 t, medmindre andet står.

### 8.1 Ingen blindgyder (stresstest: chok ved t30 og t120, 150 t efter) [G]

| Chok | n | division før → værst (p90 / maks) | t til værste | genvundet division (t, median / maks; ikke genvundet) | indtægt genvundet (t, median / maks) | gældstrin | maks. ventetid efter (min) |
|---|---|---|---|---|---|---|---|
| oversell @120 | 20 | 1,4 → 2,5 (3 / 3) | 6 | 4 / 21; 0 | 4 / 18 (0 ikke) | 0 | 55 |
| overbuild @120 | 20 | 1,4 → 2,7 (3 / 3) | 24 | 2 / 13; 0 | 2 / 7 (0 ikke) | 0 | 55 |
| wagesReleg @120 | 20 | 1,4 → 4,2 (5 / 6) | 1 | 6 / 21; 0 | 8 / 22 (0 ikke) | 0 | 55 |
| zeroGK @120 | 20 | 1,4 → 2,6 (3 / 4) | 10 | 2 / 10; 0 | 2 / 14 (0 ikke) | 0 | 55 |
| oversell @30 | 20 | 3,6 → 3,9 (5 / 5) | 1 | 0 / 16; 0 | 2 / 3 (0 ikke) | 0 | 55 |
| overbuild @30 | 20 | 3,6 → 3,8 (5 / 5) | 1 | 0 / 12; 0 | 2 / 2 (0 ikke) | 0 | 55 |
| wagesReleg @30 | 20 | 3,6 → 6,2 (8 / 8) | 1 | 4 / 6; 0 | 2 / 6 (0 ikke) | 0 | 55 |
| zeroGK @30 | 20 | 3,6 → 4,0 (5 / 5) | 1 | 0 / 3; 0 | 2 / 2 (0 ikke) | 0 | 55 |

Chok: *oversell* = sælger alle seniorer undtagen de 8 svageste · *overbuild* = bruger hele kassen på ringe og 90 % af indtjeningen på byggefonden i 30 t · *wagesReleg* = lønsummen fyldt op til loftet og 3 tvungne nedrykninger · *zeroGK* = alle målmænd fjernet. **Alle 160 kørsler genvinder både division og indtægt (0 ikke genvundet), 0 gældstrin.** Værste tilfælde: løntop + nedrykning ved t30 (division 3,6 → 6,2; tilbage efter median 4 t, maks. 6 t; ved t120 maks. 21 t). Længste periode uden mulig handling efter et chok: 55 min (11 skridt). **Ingen blindgyder** 🟢.

### 8.2 Ingen tvungen venten [G]
"Intet køb muligt" (ingen handling ejeren kan foretage) i 9,7 % af 5-minutters-skridtene (p10–p90 5,7–14,3 %; maks. 15,6 %) med prog 30 og 13,1 % med prog 40. Pr. divisionsbånd (prog 30): Div 16–20 13,0 % · 11–15 0,0 % · 6–10 0,1 % · 2–5 17,0 % · 1 6,3 %. Ejeren vælger selv at spare op i 49 % af skridtene. Kampe spilles løbende, så "ingen handling" betyder aldrig, at spillet står stille. Korte sessioner: se §8.6.

### 8.3 Automatiske fradrag og synlighed [G/R]

| Fradrag (FIN, prog 30; prog 40 i parentes) | andel af optjent t1.000 (median; maks) | Hvornår | Synlighed i dag / krav |
|---|---|---|---|
| Løn inkl. luksusskat | 83 % (87 %) | hver lønperiode | lønsum vises; **krav:** "løn + skat pr. sæson" og skattetrin vist før hver opgradering |
| – heraf progressiv luksusskat | 51 % (56 %) | over det bløde loft | **krav:** skattesats og næste trin på trupskærmen (F2) |
| Ubetalt (fraskrevet) løn → træning stopper | 13 % (27 %); ikke trukket | kasse = 0 | **krav (F2):** advarsel + "stop træning over loftet" |
| Træning over loftet | 1,2 % | ved valg | pris vises ved købet |
| Vedligehold (stadion/faciliteter) | 0,9 % | løbende | **krav:** vises i økonomioversigten |
| Pokaldeltagelse | 0,4 % | ved tilmelding | vises ved tilmelding |
| Ringe (R7: kun optjente penge) | 3,4 % | ved køb | frivilligt køb |
| Auto-salg ved overløb | ≥ afgangsgebyr (aldrig under) | efter 6 spillede kampdage | listen vises ved hver åbning (§4) |
| Frivillig frigivelse ved F3a-bytte | – | ved valget | vises før valget (§6) |
| Aldersfald/pension | – | fødselsdag/klubår | alder og "topform til" vises (plan/alder) |
| Migrationsdyk (gamle saves) | −17 til −30 % styrke i 2–6 t | ved opdatering | **ikke vist i dag → risiko R3** |

Ingen skjulte fradrag ud over migrationsdykket. Simulatorens tilbagerulning af træning over det hårde loft (`e1Refund`) er en bogføringspost, ikke et tab.

### 8.4 Ingen permanent selvforstærkende fordel [G]

| Mål (Spearman over 20 seeds) | prog 30 | prog 40 |
|---|---|---|
| hurtigere til Div 1 → titler t600–1000 | +0,12 | −0,14 |
| kasse/ME t100 → titler t600–1000 | +0,09 | +0,16 |
| ringe t100 → titler t600–1000 | +0,48 | −0,10 |
| titler t0–300 → titler t600–1000 | −0,01 | +0,44 |
| titler t0–300 → titler t300–600 | +0,13 | +0,38 |

Med 20 seeds er standardfejlen ca. 0,23, så kun +0,44/+0,48 er tæt på signifikante, og de peger ikke samme vej i de to sæt. Æraer slutter (−5 % styrke, +2,9 pladser 10 sæsoner efter; 59 % nedrykning inden for 10 sæsoner). Whale-styrke t300 +0,6 % (prog 30) / +0,2 % (prog 40). **Dom: ingen permanent fordel påvist** 🟢; prog 40 har svagt mere vedvarende titler (overvåg).

### 8.5 Ringe og 6 visuelle stadiontrin [G/R]
Tid til ring k (aktive timer, median / p90; FIN prog 30): R1 35 / 41 · R2 42 / 53 · R3 52 / 66 · R4 64 / 81 · R5 115 / 149 · R6 250 / 342 · R7 676 / 967 (18/20 seeds inden t1.000).

| Visuelt trin | Udløser | Median (p90) aktive timer |
|---|---|---|
| 1 Græsbane | start | 0 |
| 2 Første tribune | ligastart | 4,2 |
| 3 Lukket stadion | ring 1 | 35 (41) |
| 4 Stort stadion | ring 3 | 52 (66) |
| 5 Arena | ring 5 | 115 (149) |
| 6 Ikonisk arena | ring 6 | 250 (342) |

Ring 7 (676 t) og senere giver detaljer på trin 6, ikke et nyt trin. Afstanden mellem trinene vokser jævnt (×1,5–2,2), og alle seeds når trin 6. R7 (ringe kun for optjente penge) er indbygget i simulatoren: ringe betales kun fra den optjente byggefond, aldrig fra købt Club Cash.

### 8.6 Korte og lange sessioner [G]

| Mønster / sæt | n | S alle | S 10 t | S 40 t | S 100 t | S 250 t | S 500 t | maks. tørre i træk (median / maks) | beslutn./sess. | tryk/sess. |
|---|---|---|---|---|---|---|---|---|---|---|
| **FIN short 8 × 2–5 min (500 t)** | 20 | 58 % | 53 % | 58 % | 54 % | 56 % | 60 % | 5 / 6 | 1,02 | 4,0 |
| FIN five 6 × 5 min (300 t) | 20 | 77 % | 71 % | 78 % | 74 % | 77 % | – | 2 / 2 | 1,42 | 5,7 |
| FIN micro 12 × 2 min (300 t) | 20 | 35 % | 31 % | 37 % | 33 % | 33 % | – | 7 / 7 | 0,56 | 2,6 |
| FIN mixed 4 × 3 + 20 min (300 t) | 20 | 61 % | 61 % | 63 % | 58 % | 59 % | – | 4 / 4 | 1,77 | 7,6 |
| plan/11 sæt, regular 3 × 20 min (reference) | 20 | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 / 7 | 5,12 | 20,9 |
| plan/11 anbefalet sæt, short (reference) | 20 | 54 % | 49 % | 59 % | 54 % | 54 % | 49 % | 7 / 47 | 0,90 | 3,6 |
| baseline N, short (reference) | 20 | 15 % | 17 % | 25 % | 13 % | 12 % | 10 % | 57 / 81 | 0,38 | 3,5 |

S = andel sessioner med mindst én meningsfuld handling (streng definition fra plan/11). FIN short: 58 % meningsfulde sessioner (N: 15 %, plan/11-sættet: 54 %), **maks. 6 tørre i træk** (plan/11-sættet: 47, pga. den tørre start), 1,0 beslutning og 4,0 tryk pr. session (N: 3,5 tryk) – ingen mærkbar administrativ byrde. Micro-sessioner (2 min) er stadig tynde (35 %), men uden lange tørre stræk (maks. 7). 🟢

### 8.7 Gamle saves
Se §2: 0 gæld, ingen save sidder fast. Migrationsdykket er den eneste skjulte straf (R3).

---

## 9. Anbefalet endeligt parametersæt

**Låst** = testet med grønt resultat og uden økonomisk effekt, der afhænger af andre åbne valg. **Foreløbig** = kræver ejerbeslutning eller afhænger af en åben værdi.

| Område | Parameter | Værdi | Status | Kilde |
|---|---|---|---|---|
| Lønloft | blødt loft, luksusskat | multX5, **prog 40** (alternativ prog 30) | foreløbig (B2) | §3 |
| Lønloft | F2 lønpres | advarsel 12 kampdage efter første ubetalte løn + "stop træning over loftet" + salgsforslag (intet autosalg) | låst | §2 |
| Migration | F5 | lineær indfasning over 20 ligasæsoner + additiv grandfathering | låst | §2, plan/10 |
| Migration | `starMig` | stjernekraft fases ind over 20 ligasæsoner for migrerede saves | foreløbig (B1) | §2 |
| Dynasti ⚠F | D1 stjernekraft | W × k 0,96; φ(d) = (20 − d)/19; ρ fra `RHO_TABLE`; loft 1,05 under Div 1 | foreløbig (B1) | §1 |
| Dynasti ⚠F | D2 gyldne årgange | ind 0,08 / bliv 0,65; 5★ 45 % / 4★ 35 % | foreløbig (B1) | §1 |
| Karriere (F1) | profiler | spredning 2, tidlig/sen top 25 %/25 % | låst (plan/10) | §8 |
| Værdikurve | fair auto-salg | afgangsgebyr × stjerneværdi | låst (plan/07) | §8 |
| Overløb | beslutningsliste | 6 **spillede** kampdage; ingen plads/løn/kamp/nulstilling/forlængelse; auto-salg ≥ afgangsgebyr; offline tæller aldrig | låst | §4 |
| Alder | fødselsdage | kun ungdom; `bd = hash(id) mod 12`; migrationsåret tæller som ældet; eksisterende migrationsmarkør | låst | §5 |
| Alder | forskudt aldring + tg | stagger, tgDec, tg 6 × 6 | låst (plan/11) | §8 |
| F3 ⚠F | F3a talentrapport | hver 3. spillede kampdag; afvejningsgenerator; Children-stjerner skjult; underskriv på ledig plads eller frivilligt bytte | foreløbig (B3) | §6 |
| Start | første trup | `playUp` + 1 indtil 11 seniorer før første ligasæson | låst | §6 |
| Ringe | ringe/R7 | 10 × 10 % × 2,5; kun optjente penge | låst (plan/07) | §8 |
| Stadion | 6 visuelle trin | start · ligastart · R1 · R3 · R5 · R6 | låst (kunst afventer BP3) | §8.5 |
| Butik ⚠F | Club Cash pr. pakke | Empire = **X 40** min aktiv indtjening (loft X 60); stige 12/30/70/150/400 min | foreløbig (B4, B6) | §7 |
| Butik | priser | uændrede; ikke verificeret (StoreKit ved kørsel) | foreløbig | §7 |
| Annoncer | frekvens | uændret | låst | – |

## 10. Åbne risici

| # | Risiko | Måling | Afbødning |
|---|---|---|---|
| R1 | E6/D1-marginerne er tynde med prog 40 | Div 1 45,0 t (grænse 45), D1-andel 69,2 % (70), titler 14,4 % (15); seed-støj ca. ±1,5 t / ±1 pp | Gentag portkørslen ved enhver ændring af F3a, stjerner eller lønloft; overvåg i TestFlight |
| R2 | F3a er den største drivkraft for D1-andelen | 61,5 % → 69,9 % (F3a fra → til) | Dimensionér F3a (hyppighed/ledige pladser) før prog låses |
| R3 | **Migrationsdyk for gamle saves** (alders-/positionsmigration) | −17 til −30 % styrke i 2–6 t, op til 4 divisioner ned, tilbage efter median 20 t (maks. 50); også uden stjerner (værste div. 3) | Vis det før opdateringen; `starMig` 20; send til alders-sporet til rettelse |
| R4 | Lønpres | gamle saves 28–41 % ubetalt løn første 60 t; nye saves fraskrevet 13 % (prog 30) / 27 % (prog 40) | F2-visning er obligatorisk med prog 40 |
| R5 | Priser og pakkeminutter ikke verificeret | `shop.ts` 340 min mod 400 i simuleringen | Skalér værdien, når prisstigen er bekræftet (B6) |
| R6 | Whale-opsparing | 431–843 ME ubrugt Club Cash ved t300 (X 60/180) | Hold X ≤ 60; vis "hvad det køber" først, når værdien er fastlagt |
| R7 | Svagt mere vedvarende titler med prog 40 | Spearman titler t0–300 → t600–1000 +0,44 (prog 30: −0,01) | Overvåg; ikke signifikant med 20 seeds |

## 11. Ejerbeslutninger (højst 6)

| # | Beslutning | Anbefaling | Alternativ |
|---|---|---|---|
| B1 | Godkend ⚠F D1 stjernekraft + D2 gyldne årgange med indfasning Div 20 → 1 og `starMig` 20 for gamle saves | Ja | Uden stjerner: titler 12,1 %, ingen æraer (som N) |
| B2 | Lønloftets progression | **prog 40** (alle porte grønne, Div 1 på grænsen, fraskrevet løn 27 %) | prog 30 og accepter E6-andel 71,6 % / titler 15,2 % / nedrykning 15,1 % |
| B3 | Godkend ⚠F F3a talentrapport hver 3. kampdag + første trup | Ja | Uden F3a: tør start (47 i træk) og D1-andel 61,5 % |
| B4 | Erstat whale-G3 (inputport) med udfaldsportene G2/G6/G7 + styrke ≤ +5 %, og sæt Empire = X 40 | Ja | Behold G3 → loft X 20 (forslag A) |
| B5 | Migrationsdykket: acceptér med varsel, eller kræv rettelse i aldersmigrationen før lancering | Kræv rettelse (alders-sporet) | Acceptér med varsel og `starMig` 20 |
| B6 | Bekræft pakkestigen (Empire 340 min i koden mod 400 i simuleringen) og prisniveauerne, før Club Cash-værdien låses | Bekræft | – |

## 12. Udførte kørsler, seeds og antagelser

Alle kørsler: `tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json`, `final-run.ts` via `final-batch.mjs` (4 parallelle), seeds 1–n, BAL og regular (3 × 20 min/dag), medmindre andet står. Matricer genereres af `final-vars.py P20m105k96`.

| Fil (`out/`) | Kørsler | Indhold |
|---|---|---|
| `final-wbar.jsonl` | 12 | ρ-tabel: stjernevægt pr. division (D1only, 150 t) |
| `final-dyn1.jsonl` | 80 | dynasti runde 1, 8 varianter × 10 seeds × 1.000 t ("P20centre" = første kørsel med ρ-tilstand "centre"; P10/P20sq genkørt efter rettelse af ρ-tabellen) |
| `final-dyn2.jsonl` / `final-dyn3.jsonl` | 60 / 60 | dynasti runde 2–3, 6 + 6 varianter × 10 seeds × 1.000 t |
| `final-dry.jsonl` | 100 | tør start, 5 varianter × 20 seeds × 6 t, short, sessionsspor |
| `final-gates.jsonl` | 180 | FIN: gratis 1.000 t, paid1/dolphin/whale 300 t, DYN/NAIVE 800 t, short 500 t, prog 40, ALT D1only (9 × 20 seeds) |
| `final-cal.jsonl` | 140 | k 0,94/prog 30, k 0,96/prog 35, k 0,94/prog 35, uden stjerner (1.000 t) + prog 40 paid1/dolphin/whale (300 t); 7 × 20 |
| `final-rep.jsonl` | 140 | F3a: 5 linser, fra, uafhængige kandidater; 7 × 20 seeds × 400 t |
| `final-mig.jsonl` | 320 | F5 + F2: 8 save-typer × uden/med F2 × 20 seeds, migration ved 40/100/400/1.000 t + 60 t |
| `final-migp40.jsonl` | 160 | samme med prog 40, højløns-/v110poor-saves (8 × 20) |
| `final-migstar.jsonl` | 80 | `starMig` 20 og uden stjerner, @100/@400 (4 × 20) |
| `final-migprobe.jsonl` | 24 | diagnose af migrationsdyk, @400, 4 × 6 seeds × 430 t |
| `final-pay.jsonl` | 480 | forslag B: X 0/20/40/60/90/120/180 × dolphin/whale 300 t; whale lang 1.000 t; whale DYN/NAIVE; gratis DYN/NAIVE/BAL (24 × 20) |
| `final-fork.jsonl` | 320 | ét Empire-køb ved 10/40/100/250 t, X 0/60/180 + uden køb (16 × 20) |
| `final-ov.jsonl` | 100 | overløbsliste: lapsed/short/casual/regular, 5 × 20 seeds × 200 t |
| `final-stress.jsonl` | 160 | 4 chok × t30/t120, 8 × 20 seeds, +150 t |
| `final-ses.jsonl` | 60 | five/micro/mixed, 3 × 20 seeds × 300 t |
| `final-dev.jsonl` / `final-trace.jsonl` | 4 / 4 | udviklingskørsler (én med gæld fra en rettet byttefejl uden kassetjek) |
| `final-birthdays.txt` | – | `final-birthdays.ts`: 20 seeds × 3.000 id'er, 11 scenarier |

**I alt 2.484 simuleringskørsler** + regressionskørsler (5) + fødselsdagstest. `final-cal2.jsonl` er kun en omdøbt kopi (`final-retag.py`), ikke nye kørsler. Referencer uden nye kørsler: `launch-gates*` (RC + V2, nedrykning 12,8 %), `ses-gates` (plan/11 N og anbefalet sæt).

Rådata ligger gzip'et som `out/final-*.jsonl.gz` (pak ud før Python-analyserne; `final-retag.py` laver `final-cal2.jsonl`). **Analyser:** `final-gates.ts gates FIN` → `out/final-gates-FIN.txt` · `final-gates.ts cal2 <P40|ALT|NOSTAR|K94P30|K96P35|K94P35>` → `out/final-cal.txt` · `final-analyze.py dyn` → `out/final-dyn{1,2,3}.txt`, `out/final-gates-dyn.txt` · `final-rep.py` · `final-mig.py` (`out/final-mig*.txt`, `out/final-mig-perseed.txt`) · `final-ov.py` · `final-pay.py` · `final-misc.py stress|free|ses` · `final-dry.py`.

**Antagelser [A]:** spillermodeller (BAL/DYN/NAIVE, dolphin/whale, sessionsmønstre) som i plan/07–11; F2-reaktionen er en autopilot-regel (stop træning over loftet + sælg op til 3 bænkseniorer pr. lønvindue, behold 18); en rewarded-annonce ≈ 0,5 ME; pakkestigen 12/30/70/150/400 min; RC-reference for nedrykning er plan/05 (12,8 %). Prisniveauer er ikke kendt.
