# Plan 14 – Migration uden dyk og finjustering

**Rolle:** Simuleringsspor (økonomi) · **Gren:** `claude/next-gen-design` · **Dato:** 2026-12-05
**Bygger på:** `plan/13` (FIN = P20m105k96 + prog 40, F5 lineær 20, F2, F3a hver 3. kampdag + "første trup") og ejerbeslutningerne B1–B4.
**Motor:** RC 1.2.0 er kun læst. Ny logik ligger i `simulations/mig2-lib.ts` (kopi af `final-lib.ts` med nye tilvalg, alle slået fra som standard). Standardindstillingen er **bit-identisk** med `final-lib.ts` (`mig2-regress.ts`, 5 tilfælde: default 80 t, FIN gratis 150 t, FIN whale 60 t, FIN migration @40, @40 v110poor; kørt efter hver ændring, sidst efter den endelige kode: "ALL BIT-IDENTICAL"). Ingen spilkode, priser, produkter, RevenueCat eller AdMob er ændret.
**Mærkning:** [G] simuleret · [B] beregnet ud fra simulerede tal · [A] antagelse · [R] anbefaling.

---

## 0. Dom

**Status: delvist færdig.** Koordinatoren stoppede arbejdet af kapacitetshensyn. Kørsler i gang blev afbrudt; tallene nedenfor er dem, der nåede at blive færdige (se §9). Del B fortsættes senere.

| # | Opgave | Dom | Nøgletal |
|---|---|---|---|
| 1 | B5 migration uden dyk | 🟡 delvist | **Styrke:** −3,4 % (@400) og −5,1 % (@100) de første 6 t (20 seeds) mod −37 til −43 % i FIN. Mål ≤ 5 %: ✅ @400/@1000, grænse @100 (parret mod kontrol −3,8 %). **Nedrykninger de første 6 t:** +0,15 til +0,5 ekstra pr. save ❌ (mål 0; FIN har i sig selv +0,1–0,2 over RC). **Ubetalt løn:** 60 t 33–42 % ❌ (mål 10 %); første 10 t 2–11 % ✅. Ingen langtidsfordel, ingen arbitrage. |
| 2 | Lønindfasning for de mest udsatte | 🟡 | λ 0,6: 0 gæld og ingen udnyttelse. Top 12 har stadig 47–67 % ubetalt løn over 60 t (skattespidser ved yo-yo, ikke gamle kontrakter). |
| 3 | B2 finjustering med F3a | 🟡 ikke nået | 6 tilbudsvarianter: ingen når marginerne uden at bryde D1-nedrykning. Behold plan/13: ±0,0 t / +0,8 pp / +0,6 pp. |
| 4 | B4 ét køb / B6 stige | 🟡 | Enhed afklaret. Stige 12/30/70/160/400 → 1,33–2,23 min/kr. **X 40 ved prog 40: G2 whale −11,9 % ❌ og G6 dolphin +1,9 pp ❌** (plan/13 ved prog 30: ✅). X 20/30 blev startet, men nåede ikke at blive færdig. |
| 5 | Porte for samlet sæt | 🟡 | Gratis porte ✅ (= plan/13 FIN prog 40). Betalende med X 40: G2 og G6 ❌, G3 ❌ (ikke blokerende). |

---

## 1. B5 – Migration uden dyk

### 1.1 Hvorfor dykket opstod (diagnose) [G]

Plan/13 målte −17 til −30 % styrke efter opdateringen. Med parret kontrol (samme seed, samme save, ingen opdatering) er dykket i FIN **−37 til −43 %** i de første 6 t (6 seeds pr. save, `out/mig2-scr.txt`). Fire årsager blev isoleret én ad gangen:

| # | Årsag | Mekanisme | Rettelse (tilvalg i `mig2-lib.ts`) | Effekt på 6-t-dykket (parret, @400) |
|---|---|---|---|---|
| 1 | Hash-stjerner | Migrerede spillere fik stjerner efter id-hash. XI'ens gennemsnitlige stjernevægt blev ca. 0,55 mod divisionens typiske ρ(Div 1), dvs. talentF ≈ 0,55–0,6 | `stars: 'neutral'`: migrerede spillere tæller med divisionens neutrale vægt ρ(d), indtil de forlader klubben. Nye spillere får rigtige stjerner | −43 → −19 % (sammen med #2) |
| 2 | Hash-positioner | Positioner fra hash gav et forkert XI. BAL solgte derfor topveteraner som "bænk" | `pos: 'xi'`: de 11 bedste efter niveau fordeles på 1-4-4-2. Bænken fyldes efter målandelene 3/8/8/6 pr. 25 | (i #1) |
| 3 | E1-blokering mod rå loft | RC-trupper er gamle (top 11 er 29–35 år) og mister spillere til pension. Efterfølgerne kunne ikke trænes, fordi E1-blokken brugte det rå loft 0,4 × ME og ikke det overgangsbeskyttede loft (F5) | `capFix`: blokering, F2-stop og overloftspas bruger det overgangsbeskyttede loft | −12 → −5 % |
| 4 | Klubår i stedet for år siden opdatering | FIN's nåderegler (`year ≤ grace`, nedgangsfritagelse år 1) er bundet til klubbens absolutte år og virker derfor aldrig for saves ældre end ca. 2 t | `rel`: nådereglerne tælles fra opdateringen | lille, men nødvendig for korrekthed |

Afprøvet uden målbar effekt (kasseret): nedgangsnåde 6 år og nedgangsindfasning 20 (B2/E2), salgsro (D, E2), juniorealder efter niveau (D) og stjerner efter rang (C, som var dårligere: −23 til −26 %). Stjerneindfasning over 20 sæsoner (FINsm, plan/13's vej) giver −21 til −24 %.

### 1.2 Kandidater (screening, 6 seeds pr. save; @100, @400, @400 høj løn) [G]

| Kandidat | Indhold | Seff første 6 t − kontrol (parret, gns.) | Seff 60 t − kontrol | Ubetalt løn 60 t | Kommentar |
|---|---|---|---|---|---|
| FIN (plan/13) | ingen | −37 til −44 % | −8 til −11 % | 36–47 % | udgangspunkt |
| FINsm | stjerneindfasning 20 sæsoner | −21 til −24 % | −8 % | 36–42 % | plan/13-forslaget |
| A | FINsm + XI-positioner | −17 til −19 % | −7 til −8 % | 33–38 % | |
| B | XI-positioner + neutral stjernevægt | −8 til −12 % | −3 % | 33–42 % | |
| C | XI + stjerner efter rang | −18 til −26 % | −7 til −10 % | 32–43 % | kasseret |
| D | B + salgsro 1 år + juniorealder | −8 til −12 % | −2 til −5 % | 35–46 % | ingen gevinst |
| B3 | B + `rel` + `capFix` | −0,6 til −5,1 % | −3 til −4 % | 36–43 % | dykket er væk |
| **B3w = REC** | B3 + lønindfasning λ 0,6 (§2) | −4,6 til +0,9 % | −2 til −6 % | 32–47 % | anbefalet |
| B3w4 | som B3w, λ 0,4 | −4,2 til +1,0 % | −0 til −4 % | 41–52 % | mere ubetalt løn |
| B3wR | B3w + rullende ME-loft 24 t | −4,5 til +1,3 % | ≈ B3w | 27–49 % | løser ikke ubetalt løn |

Stjerner efter rang (C) ser ud til at give en retfærdig fordeling, men skubber stjernerne op på de bedste spillere. BAL sælger så de stjerneløse veteraner hurtigere, og XI'en tømmes. Den neutrale vægt (B) er enklere: en migreret spiller bærer hverken bonus eller straf for stjerner, han aldrig har haft. Nye spillere bærer rigtige stjerner, så klubben glider ind i stjernesystemet i takt med udskiftningen.

### 1.3 Anbefalet model REC – mål for mål (20 seeds pr. save, 8 save-typer) [G]

**REC** = XI-positioner + neutral stjernevægt for migrerede spillere + nåderegler fra opdateringen (`rel`) + E1 mod overgangsloftet (`capFix`) + λ 0,6 for gamle kontrakter (§2). Ingen permanent fordel: den neutrale vægt og λ følger kun spillere, der var i truppen ved opdateringen, og forsvinder, når de forlader klubben.

Kilde: `out/mig2-b5-20seeds.txt`. REC @100/@400 er de første 60 t af `mlong`-kørslerne (samme konfiguration, 20 seeds). Kontrol = samme seed uden opdatering (`mfin`). REC @1000 nåede kun 15 seeds. De øvrige save-typer (@40, høj løn, v110poor, F2) har kun 6 seeds fra screeningen (`out/mig2-mfin.txt`) – mfin blev afbrudt.

| Save | n | Seff første 6 t (p10/p90) | − kontrol, parret | Mål ≤ 5 % | Seff 60 t | Nedr. 60 t (kontrol RC; frisk FIN) | Ekstra nedr. 6 t (seeds med ekstra) | Mål 0 | Ubetalt 60 t | Ubetalt 10 t | Mål ≤ 10 % |
|---|---|---|---|---|---|---|---|---|---|---|---|
| @100 | 20 | −5,1 (−10,9/−0,3) | −3,8 | 🟡 | −0,8 % | 5,60 (5,45; 5,75) | +0,15 (5/20) | ❌ | 33,5 % | 11,1 % | ❌ |
| @400 | 20 | −3,4 (−7,4/+0,8) | −3,9 | ✅ | −2,9 % | 6,75 (4,80; 5,20) | +0,50 (10/20) | ❌ | 40,9 % | 2,4 % | ❌ |
| @1000 | 15 | −1,6 (−8,4/+3,6) | −2,5 | ✅ | −3,0 % | 6,33 (5,87; –) | −0,13 (3/15) | 🟡 | 42,2 % | 7,4 % | ❌ |
| @400 høj løn (6 seeds) | 6 | +1,3 | +0,9 | ✅ | −3,3 % | 7,17 (4,00; 5,20) | +0,17 | ❌ | 43,4 % | 13,7 % | ❌ |

- **Nedrykninger:** FIN rykker i sig selv oftere ned end RC (frisk FIN 5,2 mod RC 4,8 pr. 60 t ved @400). Over 60 t ligger REC @400 +1,95 over kontrol og ca. +1,5 over en frisk FIN-klub.
- Den del skyldes det langsomme efterslæb (§1.5), ikke et dyk. Normale nedrykninger er fortsat mulige (kontrollen har 4,8–5,9 pr. 60 t).

### 1.4 Ingen udnyttelse og intet tab af identitet [G]

- **Ingen salgsværdi-arbitrage:** salg efter opdateringen udgør 1,3–1,8 % af det tjente (r3, 60 t), mod 1,8–1,9 % for friske klubbe. Den neutrale stjernevægt påvirker kun kampstyrken, ikke salgsprisen.
- **Ingen nulstillingsløkke:** λ og den neutrale vægt sættes én gang ved opdateringen (`migSeason`) og gælder kun spillere fra før opdateringen. Nye køb, akademispillere og F3a-valg får rigtige stjerner og fuld løn. En frisk save har ingen gamle kontrakter og kan ikke få fordelen.
- **Historik, investeringer og identitet bevares:** migrationen ændrer kun positioner, stjernevægt og nåderegler. Kasse, ringe, centre, division, titler, sæsonlog og spillere (navne og niveauer) er uændrede. Ingen spillere fjernes ved opdateringen.

### 1.5 Langtid: ingen fordel mod friske klubber (20 seeds, 300 t efter opdatering) [G]

*Sammenligning:* migrerede REC-saves (@100/@400, 20 seeds, 300 t efter opdateringen) mod friske FIN prog 40-klubber (plan/13, 20 seeds) i samme klubtimer. Kilde: `mig2-long.py` → `out/mig2-long.txt`.

| Gruppe | Klubtimer | D1-andel (spænd) | Titler/D1-sæson | D1-nedrykning/D1-sæson | S/B1 i D1 |
|---|---|---|---|---|---|
| REC @100 | 100–200 | 65,3 % (42–83) | 13,0 % | 13,1 % | 0,855 |
| Frisk | 100–200 | 63,8 % (39–91) | 11,7 % | 14,2 % | 0,859 |
| REC @100 | 200–400 | 68,9 % (58–84) | 13,5 % | 13,3 % | 0,868 |
| Frisk | 200–400 | 67,5 % (54–82) | 14,2 % | 13,3 % | 0,868 |
| REC @400 | 400–500 | **56,6 %** (31–71) | **10,3 %** | **16,6 %** | 0,853 |
| Frisk | 400–500 | 68,6 % (55–84) | 15,0 % | 13,0 % | 0,870 |
| REC @400 | 500–700 | 66,8 % (49–93) | 14,5 % | 13,7 % | 0,869 |
| Frisk | 500–700 | 69,4 % (54–84) | 15,7 % | 13,3 % | 0,872 |

- **Ingen langtidsfordel.** Fra +100 t ligger migrerede saves på niveau med friske klubber (@100) eller lidt under (@400: −2,6 pp D1-andel, −1,2 pp titler).
- **Fund – et langsomt efterslæb, ikke et dyk:** @400-saves er svagere de første ca. 100 t:
  - D1-andel −12 pp, titler −4,7 pp og nedrykning +3,6 pp mod friske klubber;
  - S/B1 er kun −2 %. I Div 1 er marginerne så små, at det giver flere yo-yo-sæsoner (Div 1 ↔ 2);
  - årsag: en gammel RC-trup (top 11 er 29–35 år) udskiftes over ca. 3–5 klubår, mens friske klubber har en jævn aldersstruktur.

  Det er en ægte overgang, ikke en kunstig straf. Men spilleren vil mærke det som "dårligere end før" i 1–4 dage.

---

## 2. Lønindfasning for de mest udsatte saves

### 2.1 Regel [R]

**λ for gamle kontrakter:** ved opdateringen beregnes λ = min(1, 0,6 × ME / lønsum). Den del af lønnen, som F5 overgangsbeskytter for spillere fra før opdateringen, betales kun med andelen λ – inden for F5's 20 sæsoner, og kun for disse spillere. λ er fast. Nye spillere og niveauer over det beskyttede niveau betales fuldt. Det giver 0 gæld (G5) og ingen ny gæld-, salgs- eller nulstillingsvej. Portene for friske klubber er urørte, fordi λ = 1 uden gamle kontrakter.

### 2.2 Hvor kommer den ubetalte løn fra? [G]

Ubetalt andel = fraskrevet / (betalt + fraskrevet) af løn + luksusskat. Kilde: `mig2-wage.py` → `out/mig2-wage.txt`. Cellerne viser gennemsnit (p10–p90).

| Gruppe | n | +0–10 t | +10–40 t | +40–60 t | +60–100 t | +100–300 t |
|---|---|---|---|---|---|---|
| REC @100 (timer efter opdatering) | 20 | 11,1 (0–37) | 36,6 (15–56) | 25,0 (0–52) | 25,9 (0–45) | 25,1 (14–36) |
| Frisk, samme klubalder (100 t +) | 10 | 36,4 (0–65) | 23,1 (0–41) | 16,2 (0–28) | 25,8 (0–52) | 22,9 (8–36) |
| REC @400 | 20 | 2,4 (0–1) | 40,0 (3–63) | 34,9 (0–56) | 31,7 (16–49) | 22,6 (13–37) |
| Frisk, samme klubalder (400 t +) | 10 | 9,7 (0–31) | 17,8 (0–46) | 13,5 (0–46) | 14,4 (0–33) | 24,4 (15–32) |
| Frisk fra start (0 t +) | 10 | 87,9 (77–97) | 25,2 (6–59) | 32,5 (10–49) | 35,6 (25–51) | 28,5 (19–37) |

Tre lag:

1. **Gamle kontrakter (første ca. 10 t):**
   - λ 0,6 tager dem: 2–11 % ubetalt mod 28–34 % i plan/13;
   - F5's beskyttede lønandel er væk efter ca. 16 t.
2. **Overgangslaget (+10–100 t, ca. +15–20 pp over friske klubber på samme alder):**
   - BAL holder lønsummen tæt på loftet 0,4 × ME;
   - når klubben rykker ned, falder ME, men lønnen gør ikke. Med prog 40 giver 15–40 % over loftet 2,5–13 × ME i skat, og den fraskrives;
   - migrerede saves yo-yo'er oftere i denne periode (§1.5);
   - desuden lander F5-loftet (0,60 → 0,40 × ME) oven i en trup, der er trænet op under det beskyttede loft.
3. **Grundlaget (alle klubber):** friske prog 40-klubber har 14–36 % ubetalt løn i alle vinduer. Dette lag er generisk og skyldes ikke migrationen.

**Konsekvens:**
- Målet **≤ 10 % ubetalt løn de første 60 t er ikke nået**: REC @400 har ca. 32 % (@100 ca. 30 %).
- Selv friske klubber på samme alder ligger på ca. 15 %. Målet kan derfor ikke nås med migrationsregler alene.
- Det kræver en generel ændring af skattegrundlaget (fx loft mod rullende ME). Testet: `meRoll` 24 t sænker friske klubber 31,6 → 25,2 % og gamle saves kun delvist (27–49 %). Det er uden for B5 og er lagt som ejerbeslutning.
- Hvad der *er* nået:
  - **0 gæld** i alle kørsler;
  - første 10 t er praktisk talt løst;
  - F2-advarslen (synlig, uden auto-salg) sænker ubetalt løn med 10–15 pp, når spilleren reagerer (§2.3).

### 2.3 Top 12 mest udsatte saves (REC uden F2, samme seed med F2) [G]

Kilde: `out/mig2-mfin.txt`. Kun 33 REC-kørsler uden F2: 6 seeds pr. type plus @1000 med 15. Top 12 i gennemsnit 55 % ubetalt; alle 33 i gennemsnit 41 %.

| Save | seed | lønsum/ME | ubetalt 60 t: uden → med F2 | første 10 t | nedrykninger 60 t (uden / med F2) |
|---|---|---|---|---|---|
| @400 | s6 | 2,74 | 67 → 38 % | 0 % | 9 / 7 |
| @1000 | s7 | 2,85 | 66 % → – | 11 % | 9 |
| @1000 | s14 | 2,44 | 61 % → – | 0 % | 7 |
| @400 | s2 | 1,70 | 59 → 40 % | 0 % | 9 / 9 |
| @400 | s1 | 4,26 | 58 → 49 % | 0 % | 9 / 9 |
| @1000 | s6 / s12 / s15 / s10 / s3 | 2,3–5,9 | 49–54 % | 0 % | 6–9 |
| @400 høj løn | s5 / s6 | 8,24 / 5,92 | 48 → 10 % / 47 → 40 % | 0 % | 6 / 2; 8 / 10 |

- **De mest udsatte er ikke dem med højest lønsum ved opdateringen.** Lønsum/ME 1,7–8,2 ses i hele listen.
- Den ubetalte løn kommer efter de første 10 t: skattespidser, når ME falder ved nedrykning (§2.2).
- λ og F5 kan derfor ikke løse den ved at give mere indfasning. Med F2-reaktion falder den til 10–49 %.

---

## 3. B2 – Finjustering med F3a (frekvens fast: hver 3. kampdag)

### 3.1 Testet (gratis BAL, 1.000 t, 20 seeds pr. række; seeds 1–20) [G]

Knapper på tilbuddet:
- `frac` = startniveau-faktor for begge kandidater;
- `low` = ekstra startniveau i Div ≥ 6;
- `top` = stjerneloft i Div ≤ 2;
- `topFrac` = startniveau-faktor i Div ≤ d.

| Variant | Div 1 (t, median) · margin til 45 t | D1-andel t200–1000 · margin til 70 % | Titler · margin til 15 % | D1-nedrykning t0–300 · margin til 14,8 % | F3a anvendt / sprunget over |
|---|---|---|---|---|---|
| **FIN prog 40 (plan/13, uændret F3a)** | 45,0 · **±0,0** | 69,2 % · **+0,8 pp** | 14,4 % · **+0,6 pp** | 14,2 % · +0,6 pp | 53 / 47 % |
| R1 stjerneloft 4 i Div ≤ 2 | 45,1 · −0,1 | 62,7 % · +7,3 | 12,3 % · +2,7 | 18,3 % · **−3,5** ❌ | 52 / 48 % |
| R2 = R1 + low6 (+0,10) | 45,6 · −0,6 | 62,1 % · +7,9 | 12,5 % · +2,5 | 18,6 % · **−3,8** ❌ | 52 / 48 % |
| R3 frac 0,85 + low6 (+0,15) | 41,1 · **+3,9** | 69,9 % · +0,1 | 15,1 % · −0,1 ❌ | 15,0 % · −0,2 ❌ | 52 / 48 % |
| R6 low6 + Div ≤ 2 × 0,6 | 45,6 · −0,6 | 67,3 % · +2,7 | 15,0 % · −0,0 | 15,8 % · −1,0 ❌ | 53 / 47 % |
| R7 = R3 + Div 1 × 0,7 | 41,1 · +3,9 | 72,0 % · −2,0 ❌ | 15,2 % · −0,2 ❌ | 14,9 % · −0,1 ❌ | 53 / 47 % |
| R8 = R3 + prog 45 | 46,0 · −1,0 ❌ | 69,4 % · +0,6 | 15,3 % · −0,3 ❌ | 15,8 % · −1,0 ❌ | 52 / 48 % |

Ikke kørt: R4 (R2 + prog 35), fordi R1/R2 allerede faldt på nedrykning. R5 (uden frivillig udskiftning) blev droppet af hensyn til regnetid.

### 3.2 Fund [G/B]

- **Ingen variant når målmarginerne** (≥ 1,5 t, ≥ 1,5 pp, ≥ 1 pp) uden at bryde D1-nedrykningsporten (≤ 14,8 %).
- **De to porte trækker modsat:**
  - en svagere topklub giver lavere D1-andel og færre titler, men flere nedrykninger (R1/R2);
  - højere startniveau i bunden giver hurtigere Div 1 (R3: −3,9 t), men lidt flere titler.
- **Målmarginerne er på størrelse med målestøjen ved 20 seeds.** Bootstrap-SD for FIN prog 40 (4.000 gentrækninger) er:
  - Div 1-median: 1,4 t;
  - D1-andel: 0,8 pp;
  - titler: 0,55 pp.
  
  En margin på 1,5 t / 1,5 pp / 1 pp svarer altså til 1–2 SD. Forskellen mellem to varianter har √2 × denne SD. En sikker påvisning kræver ca. 80 seeds pr. variant.
- **F3a forbliver meningsfuld i alle varianter:**
  - anvendt i 52–53 % af rapporterne, sprunget over i 47–48 %;
  - generator og linser er uændrede, så plan/13's dominans (Pareto 0,0 %) og tørre start (maks. 4 tørre i træk) gælder stadig for FIN prog 40.

### 3.3 Anbefaling [R]

- Behold **FIN prog 40 med uændret F3a** (plan/13).
- Ærlige marginer: Div 1 ±0,0 t, D1-andel +0,8 pp, titler +0,6 pp, D1-nedrykning +0,6 pp. Alle porte er grønne, men under de ønskede marginer.
- **R3 (frac 0,85 + low6)** er det eneste reelle alternativ:
  - fordel: køber 3,9 t margin på Div 1-tiden;
  - pris: D1-andel, titler og nedrykning ligger på grænsen (±0,2).
- Lavere stjernestyrke hjælper heller ikke. Plan/13 (`out/final-cal.txt`) viser, at k 0,94 sænker D1-andel og titler, men hæver D1-nedrykningen til 17,1–17,5 % ❌.
- Den bindende port er derfor **D1-nedrykning ≤ RC + 2 pp** mod D1-andel/titler. Om marginen skal findes ved at genforhandle den port er en ejerbeslutning (§6).

---

## 4. B4 – Hvad ét køb konkret muliggør

### 4.1 Enheden (svar på (a)) [B]

- **`rewardMinutes` i koden** (12/30/70/150/340) er minutter med **passiv referenceindtjening** (`cashShopReferenceRate`).
- **Plan/13's "Empire = X min aktiv indtjening"** er en anden skala. Beløbet for en pakke er:
  - beløb = pakkeminutter × max(passiv ref., s × aktiv indtjening pr. minut), hvor s = X / 400;
  - med X = 40 er s = 0,1;
  - Empire med 400 pakkeminutter giver så 400 × 0,1 = **40 aktive minutter**.
- **Én pakkeminut = 0,1 aktivt minut** (eller passivt referenceminut, hvis det er størst – det sker kun de første timer).
- **Entydig formulering til ejer og kode:**
  - "Empire indeholder 400 pakkeminutter. 1 pakkeminut = 0,1 minut aktiv indtjening (gulv: 1 minut passiv indtjening)."
  - 340 og 400 er altså pakkeminutter, ikke aktive minutter.
  - Med 340 pakkeminutter ville Empire være 34 aktive minutter.

### 4.2 Stige på faste DKK-priser (svar på (b)) [B]

| Stige | Small 9 kr. | Club 19 kr. | Major 39 kr. | Elite 79 kr. | Empire 179 kr. |
|---|---|---|---|---|---|
| Kode i dag 12/30/70/150/340 | 1,33 min/kr. | 1,58 | 1,79 | 1,90 | 1,90 |
| Plan/13 12/30/70/150/400 | 1,33 | 1,58 | 1,79 | 1,90 | 2,23 |
| **Forslag 12/30/70/160/400** | 1,33 | 1,58 | 1,79 | **2,03** | 2,23 |
| Gevinst pr. trin op (forslag) | – | +19 % | +13 % | +13 % | +10 % |

- Stigen er allerede monoton i koden. Det tidligere fund "Major ikke-monoton" var et USD-artefakt og **trækkes tilbage**.
- I dag er Elite og Empire flade (1,90 = 1,90). Det giver ingen grund til at gå fra 79 til 179 kr.
- Forslaget løfter Elite fra 150 til 160 pakkeminutter. Så giver hvert trin op 10–19 % mere pr. krone, og gevinsten aftager jævnt.
- Remove Ads (39 kr.) indeholder ingen Club Cash og er uden for stigen.
- Priser og produkter er uændrede. Dette er et forslag til ejerbeslutning B6.

### 4.3 Hvad pakkerne kan bruges til pr. stadie (gratis BAL, median af 20 seeds; X 40, forslagsstigen) [G/B]

| Pakke | t5 (Div 20) | t20 (Div 10) | t60 (Div 2) | t150 (Div 1) | t300 (Div 2) |
|---|---|---|---|---|---|
| Small 9 kr. | 1,4 akt. min · 0,1 XI-runder | 1,2 · 0,1 | 1,2 · 0,7 | 1,2 · 0,8 | 1,2 · 0,8 |
| Club 19 kr. | 3,5 · 0,2 | 3,0 · 0,2 | 3,0 · 1,6 | 3,0 · 2,0 | 3,0 · 2,0 |
| Major 39 kr. | 8,2 · 0,5 | 7,0 · 0,5 | 7,0 · 3,8 | 7,0 · 4,7 | 7,0 · 4,7 |
| Elite 79 kr. | 18,7 · 1,1 | 16,0 · 1,1 | 16,0 · 8,8 | 16,0 · 10,7 | 16,0 · 10,7 |
| Empire 179 kr. | 46,7 · 2,8 | 40,0 · 2,8 | 40,0 · 22,0 | 40,0 · 26,8 | 40,0 · 26,8 |
| Empire målt i sæsoners lønsum | 0,03 | 3,2 | 1,4 | 1,3 | 1,4 |
| Rewarded-annonce (0,5 ME) | 0,0 akt. min | 2,4 | 2,1 | 2,0 | 1,7 |

*Læsning:* hver celle viser aktive minutters indtjening og antal runder "+1 niveau på hele XI" (kun træning).

- **Lønnen er den reelle grænse.** Medregnes én sæsons løn og skat for de højere niveauer, rækker Empire til 1,3–1,5 runder ved t60–t300 (0,4 ved t5, 2,7 ved t20).
- **Ringe og centre kan ikke købes for Club Cash** (R7: ringe købes kun for optjente penge):
  - næste ring koster 1,0 × Empire ved t20, 3,0 × ved t60, 13,7 × ved t150 og 30,6 × ved t300;
  - Empire i dag (340 min passiv) er 1,2 × (t5) til 29 × (t60) mindre end forslaget.

### 4.4 Kan spilleren bruge det? (ét Empire ved stadie t, parret mod samme seed uden køb, 20 seeds) [G]

| Køb ved | Club Cash (ME) | Ubrugt efter 1 aktiv time (= 3 sessioner à 20 min) | efter 2 t | efter 5 t | Δ division +40 t | Δ styrke t+30–40 |
|---|---|---|---|---|---|---|
| t5 | 8.384 (tidligt, lav ME) | 9 % | 0 % | 0 % | +0,35 | −2,3 % |
| t20 | 9,1 | 0 % | 0 % | 0 % | 0,00 | −0,4 % |
| t60 | 10,1 | 42 % | 24 % | 1 % | −0,15 | +3,1 % |
| t150 | 10,5 | 65 % | 43 % | 4 % | +0,10 | +1,1 % |
| t300 | 10,8 | 65 % | 55 % | 7 % | −0,10 | +0,5 % |

- Ét køb er brugt inden for 1–5 aktive timer (ca. 1–5 dage à 3 × 20 min).
- Det giver mærkbar frihed: 1,3–1,4 sæsoners samlet lønsum som buffer, eller 22–27 runder træning på hele XI.
- Det flytter ikke division eller styrke målbart (±0,35 div., −2 til +3 % = støj).
- Ubrugt Club Cash ved løbende køb:
  - whale (1 Empire pr. aktiv time): 21 ME ved t60 og 335 ME ved t300 (11 % af det købte);
  - dolphin (Elite hver 10. t): 0.
- **Fund:** sent i spillet kan en whale ikke omsætte alt til fremgang. Lønloftet og R7 bremser, ikke pengene. Det er tilsigtet ("frihed uden garanteret succes").

### 4.5 Udfald og dygtig gratis mod normal/naiv betalende (300 t; forslagsstigen, X 40) [G]

Kilde: `mig2-skill.py` → tabellen nedenfor (`out/mig2-gfin.jsonl`, 20 seeds pr. række, FIN prog 40, X 40, forslagsstigen).

| Spiller | Div 1 (t, median; p10–p90) | Titler/D1-sæson t0–300 | Styrke t300 |
|---|---|---|---|
| **gratis, dygtig (DYN)** | 43,1 (33–54) | **14,5 %** | 117,0 |
| gratis, normal (BAL) | 45,0 (39–51) | 11,9 % | 116,5 |
| gratis, naiv | 64,4 (53–89) | 6,6 % | 111,0 |
| 1 × Empire (BAL) | 47,2 (37–53) | 10,6 % | 116,3 |
| dolphin, normal | 43,1 (35–58) | 13,8 % | 116,2 |
| dolphin, naiv | 56,7 (47–87) | 8,7 % | 112,1 |
| whale, normal | **39,6** (33–51) | 13,3 % | 117,5 |
| whale, naiv | 54,1 (44–69) | 10,0 % | 117,3 |

- **Dygtig gratis slår normale betalende på titler og styrke.** Kun den normale whale når Div 1 hurtigere (−3,5 t).
- **Naive betalende er klart bag dygtige gratis**, selv med 2.600 ME købt.
- Penge erstatter ikke ledelse.

**Udfaldsporte for X 40:**

| Port | Resultat | Status |
|---|---|---|
| G2 | whale 11,9 % hurtigere til Div 1 (grænse 10 %) | ❌ |
| G6 | dolphin titelgap +1,9 pp (grænse +1 pp; bootstrap-SD 1,0 pp) | ❌ |
| G7 | | ✅ |
| Styrke | whale +0,9 % (grænse +5 %) | ✅ |
| G3 (ikke blokerende) | whale 62 % | ❌ |

- Plan/13 målte X 40 ved prog 30 med grønne G2/G6. Prog 40 bremser gratis spillere mere end whales.
- **Empire = 40 min er derfor ikke bekræftet ved prog 40.** Den anbefalede næste kørsel er X 20/30 (`gx`, startet, kun 14/80 færdige).

---

## 5. Porte for det samlede anbefalede sæt (som plan/13 §0.1)

Kilde: `out/mig2-gfin.txt`. Gratis = FIN prog 40 (plan/13-rækker; migrationstilvalgene er inaktive for friske klubber). Betalende: X 40, stige 12/30/70/160/400.

| Port | Målt | Status | Margin |
|---|---|---|---|
| G1 | ligastart 0,0 %, Div 10 12,1 % | ✅ | 50 / 7,9 pp |
| G2 | dolphin −4,1 %, whale −11,9 % | ❌ | 5,9 / −1,9 pp |
| G3 (ikke blokerende) | 1,9 / 62,1 % | ❌ | – |
| G4 | 33–61 / 27–61 t | ✅ | overlap |
| G5 | 0 gældstrin | ✅ | – |
| G6 | dolphin +1,9, whale +1,5 pp | ❌ | −0,9 / 1,5 pp |
| G7 | whale 14,8 mod gratis 14,2 % | ✅ | 3,5 pp |
| E6 | 45,0 t · 69,2 % · whale +0,9 % · 0 gæld | ✅ | 0,0 t · 0,8 pp · 4,1 pp |
| D1 | titler 14,4 % · post 67,4 % · nedrykning 14,2 % | ✅ | 0,6 · 12,4 · 0,6 pp |
| Annoncer | 4,97 mod 5,97 pr. time | ✅ | 1,0 pr. time |
| Alder | 0,00 tabt pr. klubår | ✅ | 0,5 |

---

## 6. Ejerbeslutninger (højst 5)

1. **B5 – migrationsmodel REC:** godkend XI-positioner + neutral stjernevægt for migrerede spillere + nåderegler fra opdateringen + E1 mod overgangsloftet + λ 0,6 for gamle kontrakter.
   - Accepter, at to af de tre hårde mål ikke er nået fuldt (nedrykninger de første 6 t og ubetalt løn 60 t, §1.3).
   - Accepter også det langsomme efterslæb for meget gamle saves (§1.5).
2. **Ubetalt løn (generelt, ikke migration):** skal skattegrundlaget udglattes (loft mod rullende ME, fx 24 t), så yo-yo mellem Div 1 og 2 ikke udløser skattespidser? Det rammer alle klubber og kræver egen kalibrering. Det er eneste vej til ≤ 10 %.
3. **B2-marginer:** behold FIN prog 40 med uændret F3a og nuværende marginer (±0,0 t / +0,8 pp / +0,6 pp)? Alternativt:
   - R3 (+3,9 t Div 1-margin, men grænsetilfælde på titler og nedrykning); eller
   - genforhandling af D1-nedrykningsporten (≤ RC + 2 pp), som er den bindende port.
4. **B6 – pakkestige:** godkend 12/30/70/**160**/400 pakkeminutter (Elite +10). Med Empire = 400 pakkeminutter = 40 aktive minutter er stigen strengt stigende pr. krone (1,33 → 2,23). Priser og produkter er uændrede.
5. **B4 – Empire 40 min forbliver foreløbig:** udfaldsportene holder (§4.5). Bekræft, at det er acceptabelt, at whales sent i spillet ikke kan omsætte al Club Cash (11 % ubrugt ved t300).

## 7. Låst / foreløbig

| Parameter | Værdi | Status |
|---|---|---|
| Stjernestyrke + gyldne årgange, indfasning Div 20 → 1 (B1) | P20m105k96 | 🔒 låst (ejer) |
| Prog (B2) | 40 | 🔒 låst som udgangspunkt. Marginer under mål (§3) |
| F3a (B3) | hver 3. spillede kampdag + "første trup". Tilbud uændret fra plan/13 | 🔒 frekvens låst · tilbud foreløbigt (R3 er alternativ) |
| Fødselsdage, 6-kampdages overløbsfrist, ingen offline-kampe/-salg, F2 som synlig advarsel, 6 stadiontrin, ringe kun for optjente penge | som plan/13 | 🔒 låst |
| F5 lønindfasning | lineær 20 sæsoner | 🔒 (plan/13) |
| Migration: XI-positioner (1-4-4-2, bænk 3/8/8/6) | `pos: 'xi'` | 🟡 foreløbig – anbefalet |
| Migration: neutral stjernevægt ρ(d) for migrerede spillere | `stars: 'neutral'` | 🟡 foreløbig – anbefalet |
| Migration: nåderegler fra opdateringen | `rel` | 🟡 foreløbig – anbefalet (rettelse af fejl) |
| Migration: E1-blokering mod overgangsloftet | `capFix` | 🟡 foreløbig – anbefalet (rettelse af fejl) |
| Migration: gamle kontrakter betales med λ = min(1, 0,6 × ME / lønsum) | `legacyAfford` 0,6 | 🟡 foreløbig – anbefalet |
| Skattegrundlag mod rullende ME | ikke anbefalet endnu (`meRoll` 24 testet) | ⚪ åben (ejerbeslutning 2) |
| Pakkeminutter Small → Empire | 12/30/70/160/400 | 🟡 foreløbig (B6) |
| 1 pakkeminut | 0,1 aktivt minut (gulv: 1 passivt referenceminut) | 🟡 foreløbig (Empire = 40 aktive min) |
| DKK-priser | 9/19/39/79/179 + Remove Ads 39 | 🔒 ejerens, uændret |

## 8. Åbne risici

1. **Migration:**
   - hårde mål for nedrykning (6 t) og ubetalt løn (60 t) er ikke nået;
   - @400-saves har ca. 100 t efterslæb (−12 pp D1-andel);
   - kun @100/@400 har 20 seeds. @1000 har 15, resten 6 (mfin afbrudt ved 171/320 kørsler).
2. **Ubetalt løn** er et generelt prog 40-fænomen (14–36 % også for friske klubber). Det afhænger af en beslutning om skattegrundlaget.
3. **B2-marginerne** er ≈ 0 og på størrelse med målestøjen. Ægte marginer kræver ca. 80 seeds og en beslutning om nedrykningsporten.
4. **Købsværdi:** X 40 bryder G2/G6 ved prog 40. Ingen gyldig X-værdi er påvist.
5. `capFix` og `rel` retter fejl i FIN-modellen. Hvis de ikke kommer med i spilkoden, vender dykket tilbage (−12 %).

## 9. Kørsler

Seeds er 1–n. Alle kørsler er BAL og regular, medmindre andet står. Kode: `mig2-lib.ts`, `mig2-run.ts`, `mig2-batch.mjs`, `mig2-vars.py`. Analyse: `mig2-mig.py`, `mig2-long.py`, `mig2-wage.py`, `mig2-rep.py`, `mig2-b4.py`, `mig2-skill.py`, `mig2-gates.ts`.

| Matrix | Kørsler | Indhold |
|---|---|---|
| regress | 5 | bit-identitet mod final-lib ✅ |
| scr | 126 | FIN/FINsm/A–D + kontrol × 3 saves × 6 seeds |
| r2 | 90 | A2/B2/C2/E2/Brel × 3 × 6 |
| r3 | 90 | B3/B3w/B3w4/Bw (+ B3w F2) × 3 × 6 |
| r4 | 48 | B3wR ± F2 × 3 × 6, frisk FIN/R24 6 × 300 t |
| mfin | 171 af 320 (afbrudt) | kontrol 6 save-typer × 20 (ctl @400 v110poor m.fl.) + REC. 66 rækker kopieret fra scr/r3 (identisk konfiguration, felt `copiedFrom`) |
| mlong | 40 | REC @100/@400 × 20, +300 t |
| rep2 / rep3 | 60 / 60 | R1–R3, R6–R8 × 20 × 1.000 t |
| b4 | 180 | probes t5–t300, ét Empire ved t5–t300 |
| gfin | 160 | 20 gratis-rækker kopieret fra plan/13 FIN prog 40 + 140 nye (betalende, DYN/NAIVE) |
| wfresh | 10 | frisk FIN prog 40, 700 t serie |
| gx | 14 af 80 (afbrudt) | X 20/30 – ikke analyseret |
| dbg | ca. 20 | diagnose (ikke brugt i tabeller) |

*Rådata ligger gzippet som `out/mig2-*.jsonl.gz`. Python-analyserne læser ukomprimerede filer: kør `gunzip -k` først.*
