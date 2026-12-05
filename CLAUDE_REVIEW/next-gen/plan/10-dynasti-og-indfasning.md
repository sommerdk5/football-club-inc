# Plan 10 – Dynasti, indfasning for eksisterende klubber (F5), Div 1-andel (E6) og overløb ved sæsonafslutning

**Rolle:** Simuleringsspor A · **Gren:** `claude/next-gen-design` · **Dato:** 2026-12-05
**Bygger på:** `plan/07-fornyet-simulering.md` (baseline N), `BESLUTNINGSLOG.md` (gruppe 8, overgangsgruppe/sæsonafslutning, F1, "Ejerens tre opmærksomhedspunkter", visionen), `plan/09`, `plan/alder/01`.
**Motor:** RC 1.2.0 kun læst. Al ny logik ligger i `simulations/dyn-*.ts` (kopi af `launch2-lib.ts`; `launch2-*` er urørt).
**Mærkning:** [G] simuleret · [A] antagelse · [R] anbefaling · **⚠F** = ny funktion, kræver særskilt ejergodkendelse (ikke i baseline).

---

## 0. Resumé – dom pr. spørgsmål

| # | Spørgsmål | Dom |
|---|---|---|
| 1 | **Dynasti** | **Ikke muligt med eksisterende mekanik.** I N ligger klubbens styrke i Div 1 låst inden for ±2,5 % af Div 1-niveauet (S/B1 0,85–0,90 i 90 % af sæsonerne), fordi lønbudgettet (40 % af ME) + progressiv luksusskat bestemmer niveauet, og talent (stjerner) ikke påvirker styrken. Titlerne er derfor næsten hukommelsesløse: dispersion 1,13 mod 1,05 for et rent tilfældigt forløb, 0,43 "storhedstider" pr. 100 sæsoner mod 0,32 ved ren tilfældighed, og storhedstiderne har **samme styrke** som resten (0,88). Ingen af de eksisterende håndtag (V2-rivaler, tidsstyret lønforbrug, F1-profiler, dygtig ledelse) ændrer det målbart. **To små ⚠F-regler skaber ægte æraer:** *stjernekraft i Div 1* (stjerner vægter spillerens bidrag til holdstyrken) + *gyldne årgange* (fødselsårgange med flere 4–5★). Kalibreret version (GV4n, BAL, 10 seeds × 1.000 t): titler i æraer **40 % mod 16 %** ved tilfældighed, dispersion **1,80** (nm 1,07), maks. stime 8, æraer på op til 18 sæsoner med reel styrke (0,99 mod 0,88), tilbagegang bagefter (−5 % styrke, +2,6 pladser), ny æra inden for 40 sæsoner i 45 %; dygtig ledelse 18,9 % titler, BAL 16,3 %, naiv 7,8 %. Kræver en sidste nedskalering (titler 16,3 % > 15 %) og 20-seed-porte før godkendelse (§1.6). |
| 2 | **F5 eksisterende klubber** | **Lineær indfasning over 20 ligasæsoner; skattefri indfasning tilføjer intet**, fordi den additive grandfathering (plan/07) allerede fritager den gamle trup for luksusskat. Det, der presser gamle saves, er grundlønnen (lønsum 2,4–6 × ME ved migration). 0 gæld i alle kørsler. Uden indfasning falder nettoindtjeningen de første 10 t til 56–89 % af niveauet før opdateringen; med 10 sæsoner 101–116 %, med 20 sæsoner 132–156 %. Styrke og division er på/over niveauet før inden for 60 t for alle almindelige saves; saves med lønsum ≥ 6 × ME (kunstigt høje niveauer) mister 5–9 % styrke uanset indfasning. **Anbefaling: 20 sæsoner lineær** – den eneste testede periode, hvor ingen save-type (5 tidspunkter × 6 forudsætninger, 1.1.0/1.2.0) mister nettoindtjening de første 10 t (≥ 0,96 × før). |
| 3 | **Div 1-andel (E6)** | **prog 20 → 30 gør E6 grøn: 69,7 % mod 70,9 %** (20 seeds; samme konfiguration med prog 20). Alle porte G1–G7, D1, annoncer og alder ✅. Dynastimålene er uændrede (lige så flade). Pris: fraskrevet løn stiger fra 2,0 til 7,2 % af optjent (maks. 20 %), og marginen er kun 0,3 pp. |
| 4 | **Overløb ved sæsonafslutning** | **Beslutningsliste med 6 kampdages frist** (ingen trup-, løn- eller kampplads, ingen forlængelse, auto-salg til mindst afgangsgebyr ved udløb, tæller også offline kampdage). Overløb sker i 30 % (BAL) / 40 % (Talentfabrik) af klubårene, median 2–3 spillere, maks. 11–14; værdi ≈ 0,05 ME pr. overløbsår (< 0,7 % af indtjeningen). Rekrut→sælg-loop (FARM) giver højst +1,2 pp af indtjeningen og ingen sportslig gevinst (Div 1 47 t mod 38 t). Nyrekrutter (< 1 klubår) optræder aldrig i overløb; regel "≥ 1 klubår for gebyr" er ufarlig værn. |

**Samlet anbefaling [R]:** (1) prog 30 (alle porte ✅) – men kun sammen med visning af lønpres (F2, plan/07); (2) F5 = lineær indfasning over 20 ligasæsoner, ingen særskilt skattefri regel; (3) overløbsregel som §4; (4) dynastiet kræver en ejerbeslutning om ⚠F-D1/D2 (§6) – med eksisterende mekanik kan vi kun pynte på et i bund og grund tilfældigt titelforløb.

---

## 1. Dynasti (spørgsmål 1)

### 1.1 Mål og definitioner [G]
Alle mål er på sæsoner **efter klubbens første Div 1-sæson** (inkl. sæsoner i Div 2 efter nedrykning).
- **Stime:** titler i træk. **Vindue:** glidende 5/10/20 sæsoner.
- **Storhedstid (æra):** mindst 3 titler inden for 5 sæsoner; overlappende vinduer slås sammen; længde = første til sidste titel.
- **Nul-hukommelses-reference (nm):** samme seeds, men titelforløbet erstattes af uafhængige lodtrækninger med seedets egen titelrate (200 replikationer). Æraer "findes" kun, hvis tallene ligger klart over nm (p95 angivet).
- **Dispersion 10:** varians af titler pr. 10-sæsoners vindue ÷ binomial varians (1 = ingen æraer; > 1 = titler klumper).
- **Tilbagegang:** styrke (eff. styrke/B1) og placering de 10 sæsoner efter æraens sidste titel mod æraen.
- **Genopbygning:** P(ny æra inden for 20/40 sæsoner efter æraens slutning).
- **Ledelse:** *BAL* (autopilotens normale strategi), *DYN* (dygtig: sælger seniorer med lav stjerne/tidlig-top-profil/høj alder for at give plads til alle klar-talenter ≥ 3★, sælger aldrig 4–5★ ≤ 29 år, centeret først og op til niveau 10, bruger lønoverskud når rivalvinduet er åbent og sparer når en rival er i storhedstid), *NAIVE* (sælger de to bedste unge XI-spillere, beholder veteraner).

### 1.2 Baseline N: ingen æraer [G]

| Variant | seeds | sæsoner | titler/Div 1-sæson | Div 1-andel | maks. stime (nm) | stimer ≥3 /100 (nm) | æraer/100 (nm) | æralængde gns./maks | titler i æraer (nm) | 10-vinduer ≥5 titler % (nm) | dispersion 10 (nm p95) | AC lag 1 | P(T\|T) / P(T\|ikke T) | styrke-AC lag 10 | styrke/B1 p5–p95 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| N (plan/07 porte) | 20 | 19.148 | 13,1 % | 69,4 % | 4 (3,8) | 0,14 (0,07) | 0,43 (0,32) | 4,7 / 10 | 16 % (12 %) | 0,2 (0,1) | 1,13 (1,05) | +0,03 | 11,6 / 8,8 | +0,33 | 0,85–0,90 |
| N lang 2.000 t | 6 | 11.753 | 12,9 % | 71,7 % | 4 (3,6) | 0,12 (0,07) | 0,39 (0,33) | 5,2 / 9 | 15 % (12 %) | 0,3 (0,1) | 1,14 (1,05) | +0,01 | 10,3 / 9,1 | +0,34 | 0,86–0,90 |
| Tidl. pakke B | 8 | 7.671 | 12,1 % | 68,1 % | 4 (3,3) | 0,12 (0,05) | 0,35 (0,25) | 5,3 / 11 | 15 % (10 %) | 0,2 (0,1) | 1,15 (1,08) | +0,03 | 11,2 / 8,0 | +0,45 | 0,85–0,91 |
| RC 1.2.0 + V2 | 8 | 7.690 | 12,6 % | 64,5 % | 3 (3,2) | 0,09 (0,05) | 0,30 (0,24) | 5,1 / 10 | 13 % (9 %) | 0,3 (0,1) | 1,24 (1,07) | +0,03 | 10,6 / 7,9 | +0,05 | 0,78–0,92 |

**Læsning:** I N oplever spilleren én "storhedstid" pr. ca. 230 sæsoner, næsten lige så ofte som ren tilfældighed giver (1 pr. 310). De få æraer, der opstår, har **samme styrke som resten** (0,88, §1.4) og efterfølges ikke af tilbagegang (+0,4 %). Titlen er et lotteri med lidt bedre odds, når ingen rival er i storhedstid (17 % mod 9 %).

**Hvorfor (mekanik) [G, `dyn-curve.ts`, `out/dyn-curve.txt`]:**
1. Titelchancen kræver store styrkeforskelle: S/B1 0,88 → 17 %; 1,00 → 34 %; 1,10 → 49 %; 1,20 → 62 % (uden rival i storhedstid; med: 9/21/34/46 %).
2. Klubbens styrke i Div 1 er bundet: lønnen pr. niveau stiger 8 % (1,08^L), så en fordobling af lønbudgettet giver kun ca. +9 niveauer (+7 % styrke), og den progressive skat gør fordobling umulig. ME vokser kun langsomt via ringe. Resultat: S/B1 ligger i 0,85–0,90 i 90 % af alle Div 1-sæsoner.
3. Talent betyder intet for styrken: stjerner påvirker kun træningspris (±5 %, beslutning 38) og værdi. Træning til XI-niveau koster < 2 ME i Div 1 (træningspris skaleres ikke med division), så enhver ung spiller trænes op på et øjeblik. Derfor er aldring, tilbagegang og generationsskifte kosmetiske: en tilbagegang frigiver løn, som straks bruges på en anden spiller.

### 1.3 Eksisterende håndtag – testet (6 seeds × 800 t, BAL, fair auto-salg + F1-profiler d = 2) [G]

| Variant (eksisterende mekanik) | titler/Div 1-sæson | Div 1-andel | æraer/100 (nm) | titler i æraer (nm) | dispersion 10 (nm p95) | P(T\|T) / P(T\|ikke T) | styrke/B1 p5–p95 |
|---|---|---|---|---|---|---|---|
| N0 (N + fair auto-salg + F1 cp2) | 11,5 % | 67,8 % | 0,26 (0,23) | 12 % (9 %) | 1,18 (1,12) | 9,6 / 7,6 | 0,82–0,89 |
| R1: V2-rivaler med lange cyklusser (revert 0,08, udfordrer 0,15, storhedstid 4–7, pause 3–8) | 11,0 % | 68,4 % | 0,42 (0,19) | 18 % (8 %) | 1,20 (1,09) | 10,0 / 7,3 | 0,82–0,89 |
| R2: V2 "drivende" rivalfelt (revert 0,05, sd 0,045, udfordrer 0) | 10,3 % | 72,5 % | 0,24 (0,21) | 11 % (9 %) | 1,13 (1,13) | 11,5 / 7,1 | 0,83–0,89 |
| P1: lønforbrug styret af titelvindue (spar når rival topper, brug når vinduet er åbent) | 12,6 % | 69,0 % | 0,42 (0,28) | 15 % (10 %) | 1,10 (1,09) | 12,2 / 8,3 | 0,82–0,89 |
| N0 + DYN-ledelse | 13,2 % | 65,6 % | 0,42 (0,27) | 16 % (10 %) | 1,25 (1,09) | 12,6 / 8,2 | 0,84–0,90 |
| R1 + P1 + DYN | 11,6 % | 67,1 % | 0,38 (0,21) | 17 % (9 %) | 1,25 (1,10) | 11,1 / 7,5 | 0,84–0,90 |
| N0 + NAIVE | 10,2 % | 47,7 % | 0,18 (0,06) | 13 % (4 %) | 1,41 (1,10) | 9,7 / 4,6 | 0,77–0,89 |

Andre håndtag, vurderet uden ny kørsel: **F1-karriereprofiler** (plan/07 data, cp1/cp2): ingen æraeffekt (dispersion 10 på 1,09–1,24 for off/cp1/cp2, alle inden for nm-støj). **Stadionringe** efter Div 1: korrelation med titler +0,02–0,05 (kun langsom drift). **Legendetrænere**: kun træningsrabat → irrelevant, fordi træning er < 0,1 % af indtægten i Div 1. **Rekrutteringscenter**: hæver stjerner, men stjerner påvirker ikke styrken. **Pokal**: uafhængig af ligaen. **Løn-/skatteparametre** (lav lønvækst pr. niveau, lavere progression) ville gøre penge vigtigere, men en era kræver +30 % styrke (≈ 15 × løn), og det er netop det, luksusskatten skal forhindre; den eneste vej er en løbsk økonomi, som Q1 i plan/07 lukkede.

**Dom (eksisterende mekanik):** Rivalcyklusser giver lidt flere "æraer" (0,42 mod 0,19 ved tilfældighed), men de er eksternt drevne, korte (≤ 7 sæsoner) og uden styrkeforskel. Dygtig ledelse giver +1,7 pp titler, naiv ledelse −1,3 pp og færre Div 1-sæsoner. **Ingen kombination skaber en gylden generation, en mærkbar tilbagegang eller en genopbygning.** Konstant titelchance uden reel udvikling – præcis det, ejeren ikke ønsker.

### 1.4 ⚠F-forslag: stjernekraft + gyldne årgange (6 seeds × 800 t) [G]
**D1 Stjernekraft i Div 1 (⚠F):** i Division 1 vægtes hver XI-spillers bidrag til holdstyrken med en stjernefaktor w(★). Træningspris og løn er uændrede (beslutning 38 holdes). Kun Div 1, så rejsen 20 → 1 og G1/G2 er urørte.
**D2 Gyldne årgange (⚠F):** fødselsårgange følger en Markov-kæde (start 8 %/år, fortsætter 65 % → klynger på ca. 3 årgange, ca. 19 % af årgangene). Rekrutter født i en gylden årgang trækkes med 45 % 5★ / 35 % 4★. Så modnes, topper og stopper en gylden generation **sammen** – det er det, der giver æra → generationsskifte → genopbygning.

| Variant | titler/Div 1-sæson | Div 1-andel | maks. stime (nm) | æraer/100 (nm) | æralængde gns./maks | titler i æraer (nm) | 10-vinduer ≥5 (nm) | dispersion 10 (nm p95) | P(T\|T) / P(T\|ikke T) | styrke/B1 p5–p95 |
|---|---|---|---|---|---|---|---|---|---|---|
| S3n: kun D1, w = 0,62/0,70/0,79/0,88/1,23 | 12,7 % | 71,0 % | 5 (3,2) | 0,55 (0,31) | 5,4 / 11 | 22 % (11 %) | 0,6 (0,1) | 1,32 (1,10) | 14,4 / 8,5 | 0,79–0,97 |
| S4n: kun D1, w = 0,47/0,55/0,63/0,79/1,41 | 15,7 % | 69,0 % | 6 (3,5) | 0,97 (0,50) | 5,5 / 11 | 34 % (16 %) | 1,5 (0,3) | 1,59 (1,12) | 19,0 / 9,8 | 0,75–1,04 |
| GV3: D1 (S3n) + D2 | 15,7 % | 73,6 % | 4 (3,7) | 0,83 (0,59) | 5,0 / 8 | 25 % (17 %) | 0,8 (0,4) | 1,32 (1,10) | 16,7 / 10,9 | 0,79–1,00 |
| **GV4: D1 (S4n) + D2** | 19,6 % | 74,4 % | 5 (4,2) | 1,53 (1,04) | 6,0 / 12 | **43 % (25 %)** | 3,8 (1,0) | **1,66 (1,11)** | **23,3 / 13,1** | **0,77–1,11** |
| GV4 + DYN | 26,3 % | 79,8 % | 7 (5,2) | 2,56 (2,26) | 7,2 / 21 | 59 % (42 %) | 10,1 (4,1) | 1,72 (1,09) | 29,9 / 18,6 | 0,83–1,18 |
| GV4 + NAIVE | 11,2 % | 41,3 % | 4 (2,5) | 0,38 (0,06) | 5,8 / 14 | 33 % (4 %) | 0,7 (0,0) | 1,97 (1,14) | 18,4 / 4,0 | 0,68–1,05 |

**Tilbagegang og genopbygning** (alle æraer i kørslerne):

| Variant | æraer | styrke/B1 i æra | styrke 10 sæs. efter | placering 10 efter (pladser) | nedrykning ≤ 10 sæs. | til næste titel (median) | til næste æra (median) | ny æra ≤ 20 / ≤ 40 sæs. |
|---|---|---|---|---|---|---|---|---|
| N (20 seeds) | 82 | 0,88 | +0,4 % | +3,7 | 80 % | 11 | 168 | 10 / 20 % |
| N0 + DYN | 19 | 0,88 | ±0,0 % | +3,5 | 74 % | 11 | 128 | 11 / 26 % |
| S4n | 44 | 0,98 | −7,7 % | +3,5 | 64 % | 8 | 61 | 18 / 41 % |
| **GV4** | 69 | **1,01** | **−4,5 %** | +2,3 | 48 % | 6 | **28** | **43 / 59 %** |
| GV4 + DYN | 113 | 1,07 | −7,0 % | +2,2 | 39 % | 5 | 24 | 43 / 74 % |
| GV4 + NAIVE | 16 | 1,01 | −13,0 % | +3,8 | 62 % | 8 | 96 | 25 / 31 % |

**Ekstra mål (GV4, BAL):** 22 % af alle 10-sæsoners vinduer har ≥ 3 titler (N: 6,7 %); 32 % har 0 (N: 41 %); maks. 7 titler på 10 sæsoner og 10 på 20 (N: 6/8). Alle 6 seeds får mindst én æra inden for de første 200 sæsoner efter Div 1 (4 af 6 inden for 100); i N 55 % / 30 %.

**Sammenhænge (lagget korrelation med titel, GV4):** antal 5★ i XI +0,27 (samme sæson) → +0,25 (3 sæsoner før) → +0,12 (10 sæsoner før); stjernegennemsnit XI tilsvarende; ringe +0,10; kasse/ME +0,05; rival i storhedstid −0,06. I N0 er alle |r| ≤ 0,09 og kun rivalen betyder noget. **Med D1 + D2 hænger talentudvikling og sportslig succes synligt sammen flere sæsoner frem; uden hænger intet sammen.**

**Uovervindelig?** Nej: maks. stime 5 (BAL) / 7 (DYN), længste æra 12 / 21 sæsoner, 48 % af æraerne følges af en nedrykning inden for 10 sæsoner, og P(titel | titel) er 23–30 %, ikke 80 %.

### 1.5 Ledelse: dygtig vs. mindre dygtig [G]
| Konfiguration | NAIVE | BAL | DYN | Spænd |
|---|---|---|---|---|
| N0 (eksisterende) titler / æraer pr. 100 | 10,2 % / 0,18 | 11,5 % / 0,26 | 13,2 % / 0,42 | 3,0 pp |
| GV4 (⚠F D1 + D2) titler / æraer pr. 100 | 11,2 % / 0,38 | 19,6 % / 1,53 | 26,3 % / 2,56 | 15,1 pp |

Med eksisterende mekanik er dygtighed næsten usynlig (3 pp). Med D1 + D2 belønnes generationsplanlægning (beholde 4–5★, plads til talenter, F1-profiler, center), uden at den naive spiller straffes hårdere end i dag.

### 1.6 Kalibreret ⚠F-version (GV4n) [G]
GV4 ligger over D1-portens titelloft (19,6 % > 15 %). Faktorerne skaleres ned (w = 0,44/0,52/0,59/0,74/1,33), og prog 30 bruges (§3). Kørt 10 seeds × 1.000 t (BAL) + DYN/NAIVE 6 × 800 t:

| Variant | seeds | titler/Div 1-sæson | Div 1-andel (t200–1.000) | nedrykning/Div 1-sæson | Div 1 (t) | maks. stime (nm) | æraer/100 (nm) | æralængde gns./maks | titler i æraer (nm) | dispersion 10 (nm p95) | P(T\|T) / P(T\|ikke T) | styrke/B1 p5–p95 | fraskrevet (% af optjent, median) | gæld |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **GV4n BAL** | 10 | **16,3 %** | **69,4 %** | 12,9 % | 44,5 | 8 (3,9) | 1,10 (0,52) | 5,9 / 18 | **40 % (16 %)** | **1,80 (1,07)** | 22,3 / 9,6 | 0,72–1,05 | 16,3 % | 0 |
| GV4n DYN | 6 | 18,9 % | 67,5 % ¹ | 11,1 % | 43,3 | 6 (3,9) | 1,39 (0,78) | 5,5 / 12 | 41 % (20 %) | 1,60 (1,09) | 23,0 / 11,6 | 0,78–1,10 | 10,6 % | 0 |
| GV4n NAIVE | 6 | 7,8 % | 33,0 % ¹ | 27,6 % | 67,5 | 3 (2,1) | 0,14 (0,02) | 5,3 / 10 | 19 % (2 %) | 1,65 (1,14) | 17,2 / 2,2 | 0,64–0,99 | 17,1 % | 0 |

¹ 800 t-kørsler: andel t200–500.

| Tilbagegang/genopbygning | æraer | styrke/B1 i æra | styrke 10 sæs. efter | placering 10 efter | nedrykning ≤ 10 sæs. | til næste titel | til næste æra (median) | ny æra ≤ 20 / ≤ 40 |
|---|---|---|---|---|---|---|---|---|
| GV4n BAL | 104 | 0,99 | −5,0 % | +2,6 | 49 % | 6 | 50 | 33 / 45 % |
| GV4n DYN | 60 | 1,02 | −7,8 % | +3,2 | 55 % | 9 | 50 | 23 / 47 % |
| GV4n NAIVE | 6 | 0,98 | −13,6 % | +5,3 | 67 % | 26 | 640 | 0 / 17 % |

Sammenhænge (GV4n): 5★ i XI → titel +0,28 (samme sæson), +0,27 (3 sæsoner før), +0,15 (10 før); kasse/ME +0,08; ringe +0,08; rival i storhedstid −0,05.

**Status mod portene (indikativt, 10 seeds):** D1-andel 69,4 % ✅, nedrykning 12,9 % ✅, Div 1 44,5 t ✅ (D1 kun i Div 1 → rejsen er uændret), 0 gæld ✅, 0 tabt ✅; **titler 16,3 % ligger 1,3 pp over D1-portens 15 %** → faktorerne skal skaleres yderligere ca. × 0,98 (ikke kørt), og en fuld 20-seed-portkørsel kræves før en eventuel godkendelse. Fraskrevet løn stiger til 16 % af optjent (større udsving i styrke → flere nedrykninger med luksusskat) – endnu et argument for F2-visningen. **Dygtighedsspænd:** NAIVE 7,8 % → BAL 16,3 % → DYN 18,9 % titler.

---

## 2. F5 – eksisterende klubber (spørgsmål 2)

### 2.1 Opsætning [G/A]
Gamle saves genereres som i plan/05/07: RC 1.2.0 + V2 (BASE-autopilot) spillet til t = 5/40/100/400/1.000 t, derefter skift til N (+ fair auto-salg) med additiv grandfathering og BAL. **1.1.0-stil** [A] = samme, men uden V2-rivaler i den gamle fase (`RC110`). Økonomiske forudsætninger ved skiftet: *rich* (kasse × 4 + 50 ME), *poor* (kasse 0), *hiwage* (alle seniorer +10 niveauer → lønsum × 2,2), *few* (kun 12 seniorer), *v110poor* (1.1.0 + kasse 0 + høj løn). Indfasning: *linN* = lønomkostning (inkl. skat) × (sæsoner siden migration + 1)/N; *tfN* = fuld løn, men ingen luksusskat i N sæsoner; kombinationer. 3 seeds pr. punkt (2 for forudsætninger), 60 aktive timer efter migration. *Kontrol* (`ctl`) = samme pakke uden lønsystem.

Mål: betalt løn som andel af indtjening (10/60 t), fraskrevet løn (ikke opkrævet, fordi kassen er 0; spilleren mister intet, men træning stopper), nettoindtjening pr. t mod timerne før migration (1,00 = som før), kasse/ME, division, styrke, gæld.

### 2.2 Indfasningsperiode × tidspunkt (BAL, 3 seeds) [G]

| Punkt · variant | n | lønsum/ME ved migration | betalt løn+skat, % af indt, 10 t / 60 t | fraskrevet 10 t / 60 t (maks,) | netto/t mod før 10 t / 60 t | div, før / +60 t / værst | styrke før / +60 t | gæld |
|---|---|---|---|---|---|---|---|---|
| @5 ctl | 3 | 0,00 | 0 / 0 % | 0 / 0 % (0) | 1,57 / 118,69 | 20,0 / 1,0 / 19 | 42 / 130 | 0 |
| @5 lin0 | 3 | 6,04 | 9 / 49 % | 0 / 15 % (30) | 1,32 / 55,87 | 20,0 / 1,3 / 19 | 42 / 108 | 0 |
| @5 lin10 | 3 | 6,04 | 8 / 52 % | 0 / 17 % (22) | 1,34 / 51,91 | 20,0 / 1,7 / 19 | 42 / 106 | 0 |
| @5 lin10tf10 | 3 | 6,04 | 7 / 52 % | 0 / 32 % (44) | 1,34 / 53,21 | 20,0 / 1,3 / 19 | 42 / 108 | 0 |
| @5 lin15 | 3 | 6,04 | 5 / 50 % | 0 / 19 % (28) | 1,37 / 49,99 | 20,0 / 2,0 / 19 | 42 / 106 | 0 |
| @5 lin20 | 3 | 6,04 | 4 / 48 % | 0 / 6 % (9) | 1,39 / 55,12 | 20,0 / 1,0 / 19 | 42 / 108 | 0 |
| @5 lin20tf20 | 3 | 6,04 | 4 / 49 % | 0 / 9 % (15) | 1,39 / 55,23 | 20,0 / 1,3 / 19 | 42 / 108 | 0 |
| @5 lin5 | 3 | 6,04 | 9 / 51 % | 0 / 24 % (37) | 1,32 / 54,26 | 20,0 / 1,7 / 19 | 42 / 107 | 0 |
| @5 tf10 | 3 | 6,04 | 9 / 49 % | 0 / 15 % (28) | 1,32 / 58,27 | 20,0 / 1,3 / 19 | 42 / 107 | 0 |
| @5 tf20 | 3 | 6,04 | 9 / 49 % | 0 / 15 % (28) | 1,32 / 58,27 | 20,0 / 1,3 / 19 | 42 / 107 | 0 |
| @40 ctl | 3 | 0,00 | 0 / 0 % | 0 / 0 % (0) | 1,62 / 1,90 | 2,0 / 1,0 / 2 | 110 / 130 | 0 |
| @40 lin0 | 3 | 2,53 | 44 / 60 % | 6 / 21 % (30) | 0,89 / 1,14 | 2,0 / 1,3 / 3 | 110 / 115 | 0 |
| @40 lin10 | 3 | 2,53 | 33 / 66 % | 3 / 21 % (24) | 1,16 / 0,98 | 2,0 / 2,0 / 3 | 110 / 117 | 0 |
| @40 lin10tf10 | 3 | 2,53 | 28 / 59 % | 0 / 35 % (49) | 1,27 / 1,24 | 2,0 / 1,3 / 3 | 110 / 116 | 0 |
| @40 lin15 | 3 | 2,53 | 27 / 61 % | 13 / 8 % (17) | 1,36 / 1,21 | 2,0 / 1,3 / 3 | 110 / 116 | 0 |
| @40 lin20 | 3 | 2,53 | 18 / 54 % | 0 / 11 % (17) | 1,56 / 1,46 | 2,0 / 1,3 / 3 | 110 / 116 | 0 |
| @40 lin20tf20 | 3 | 2,53 | 12 / 59 % | 0 / 13 % (21) | 1,66 / 1,32 | 2,0 / 1,0 / 3 | 110 / 115 | 0 |
| @40 lin5 | 3 | 2,53 | 39 / 62 % | 3 / 14 % (20) | 1,01 / 1,11 | 2,0 / 1,3 / 3 | 110 / 116 | 0 |
| @40 tf10 | 3 | 2,53 | 43 / 62 % | 5 / 30 % (64) | 0,90 / 1,01 | 2,0 / 2,0 / 3 | 110 / 113 | 0 |
| @40 tf20 | 3 | 2,53 | 41 / 63 % | 5 / 22 % (46) | 0,94 / 1,10 | 2,0 / 1,7 / 3 | 110 / 116 | 0 |
| @100 ctl | 3 | 0,00 | 0 / 0 % | 0 / 0 % (0) | 1,36 / 1,56 | 1,3 / 1,3 / 3 | 108 / 134 | 0 |
| @100 lin0 | 3 | 2,40 | 48 / 58 % | 10 / 10 % (13) | 0,56 / 0,91 | 1,3 / 1,3 / 3 | 108 / 113 | 0 |
| @100 lin10 | 3 | 2,40 | 29 / 57 % | 0 / 13 % (30) | 1,11 / 1,08 | 1,3 / 1,0 / 3 | 108 / 115 | 0 |
| @100 lin10tf10 | 3 | 2,40 | 27 / 62 % | 0 / 14 % (32) | 1,15 / 1,01 | 1,3 / 1,7 / 3 | 108 / 116 | 0 |
| @100 lin15 | 3 | 2,40 | 21 / 58 % | 0 / 14 % (17) | 1,35 / 1,06 | 1,3 / 1,7 / 3 | 108 / 115 | 0 |
| @100 lin20 | 3 | 2,40 | 15 / 58 % | 0 / 23 % (32) | 1,49 / 1,07 | 1,3 / 1,7 / 3 | 108 / 116 | 0 |
| @100 lin20tf20 | 3 | 2,40 | 13 / 57 % | 0 / 24 % (34) | 1,54 / 1,13 | 1,3 / 1,3 / 3 | 108 / 118 | 0 |
| @100 lin5 | 3 | 2,40 | 36 / 59 % | 0 / 23 % (33) | 0,73 / 0,96 | 1,3 / 1,3 / 3 | 108 / 116 | 0 |
| @100 tf10 | 3 | 2,40 | 48 / 58 % | 10 / 10 % (13) | 0,56 / 0,91 | 1,3 / 1,3 / 3 | 108 / 113 | 0 |
| @100 tf20 | 3 | 2,40 | 48 / 62 % | 10 / 21 % (39) | 0,56 / 0,85 | 1,3 / 1,7 / 3 | 108 / 116 | 0 |
| @400 ctl | 3 | 0,00 | 0 / 0 % | 0 / 0 % (0) | 1,34 / 1,67 | 1,3 / 1,0 / 2 | 114 / 134 | 0 |
| @400 lin0 | 3 | 2,82 | 48 / 59 % | 7 / 25 % (49) | 0,66 / 0,91 | 1,3 / 1,7 / 3 | 114 / 116 | 0 |
| @400 lin10 | 3 | 2,82 | 31 / 61 % | 18 / 29 % (39) | 1,01 / 0,95 | 1,3 / 1,3 / 3 | 114 / 117 | 0 |
| @400 lin10tf10 | 3 | 2,82 | 28 / 59 % | 0 / 13 % (21) | 1,06 / 0,92 | 1,3 / 1,7 / 3 | 114 / 115 | 0 |
| @400 lin15 | 3 | 2,82 | 21 / 63 % | 0 / 32 % (55) | 1,16 / 0,84 | 1,3 / 1,3 / 3 | 114 / 115 | 0 |
| @400 lin20 | 3 | 2,82 | 18 / 64 % | 0 / 33 % (48) | 1,32 / 0,82 | 1,3 / 1,7 / 3 | 114 / 117 | 0 |
| @400 lin20tf20 | 3 | 2,82 | 12 / 60 % | 0 / 17 % (21) | 1,43 / 0,97 | 1,3 / 1,7 / 3 | 114 / 117 | 0 |
| @400 lin5 | 3 | 2,82 | 39 / 67 % | 3 / 34 % (53) | 0,77 / 0,69 | 1,3 / 1,3 / 3 | 114 / 117 | 0 |
| @400 tf10 | 3 | 2,82 | 42 / 62 % | 7 / 19 % (31) | 0,76 / 0,83 | 1,3 / 1,7 / 3 | 114 / 113 | 0 |
| @400 tf20 | 3 | 2,82 | 41 / 55 % | 7 / 10 % (20) | 0,76 / 1,09 | 1,3 / 1,3 / 3 | 114 / 117 | 0 |

Netto/t = (optjent − betalt løn og skat) pr. aktiv time ÷ optjent pr. time de 5 timer før migration (RC havde ingen løn). `@5`: ligaen er knap startet før migration, så 60 t-tallet (×50–120) er bare rejsen op gennem divisionerne. Betalt løn 54–67 % af indtjeningen over 60 t er N's normale niveau (plan/07: løn inkl. skat 76 % af optjent ved t1.000), ikke et migrationstab.

### 2.3 Økonomiske forudsætninger (@100 og @400, 2 seeds) [G]

| Punkt · variant | n | lønsum/ME ved migration | betalt løn+skat, % af indt, 10 t / 60 t | fraskrevet 10 t / 60 t (maks,) | netto/t mod før 10 t / 60 t | div, før / +60 t / værst | styrke før / +60 t | gæld |
|---|---|---|---|---|---|---|---|---|
| @100 few lin0 | 2 | 2,87 | 49 / 56 % | 13 / 12 % (24) | 0,66 / 0,97 | 1,0 / 1,0 / 4 | 110 / 114 | 0 |
| @100 few lin10 | 2 | 2,87 | 27 / 64 % | 0 / 27 % (30) | 1,13 / 0,78 | 1,0 / 1,0 / 3 | 110 / 116 | 0 |
| @100 few lin20 | 2 | 2,87 | 15 / 66 % | 0 / 12 % (15) | 1,52 / 0,81 | 1,0 / 1,5 / 3 | 110 / 115 | 0 |
| @100 hiwage lin0 | 2 | 6,21 | 58 / 61 % | 64 / 31 % (36) | 0,49 / 0,84 | 1,0 / 1,5 / 3 | 120 / 116 | 0 |
| @100 hiwage lin10 | 2 | 6,21 | 37 / 64 % | 0 / 14 % (17) | 0,88 / 0,82 | 1,0 / 1,0 / 3 | 120 / 114 | 0 |
| @100 hiwage lin20 | 2 | 6,21 | 22 / 64 % | 0 / 29 % (30) | 1,40 / 0,95 | 1,0 / 1,5 / 3 | 120 / 117 | 0 |
| @100 poor lin0 | 2 | 2,88 | 50 / 59 % | 16 / 8 % (8) | 0,53 / 0,85 | 1,0 / 1,0 / 3 | 110 / 113 | 0 |
| @100 poor lin10 | 2 | 2,88 | 28 / 65 % | 0 / 33 % (39) | 1,16 / 0,78 | 1,0 / 2,0 / 3 | 110 / 113 | 0 |
| @100 poor lin20 | 2 | 2,88 | 22 / 61 % | 0 / 7 % (9) | 1,46 / 0,85 | 1,0 / 1,0 / 3 | 110 / 115 | 0 |
| @100 rich lin0 | 2 | 2,88 | 51 / 64 % | 2 / 25 % (47) | 1,03 / 0,81 | 1,0 / 1,5 / 3 | 110 / 113 | 0 |
| @100 rich lin10 | 2 | 2,88 | 28 / 64 % | 0 / 16 % (16) | 1,52 / 0,77 | 1,0 / 2,0 / 4 | 110 / 115 | 0 |
| @100 rich lin20 | 2 | 2,88 | 14 / 64 % | 0 / 16 % (26) | 1,82 / 0,80 | 1,0 / 1,5 / 3 | 110 / 114 | 0 |
| @100 v110 lin0 | 2 | 3,62 | 57 / 63 % | 22 / 21 % (24) | 0,58 / 0,82 | 1,0 / 1,5 / 2 | 117 / 116 | 0 |
| @100 v110 lin10 | 2 | 3,62 | 35 / 54 % | 10 / 15 % (28) | 1,05 / 1,07 | 1,0 / 1,0 / 3 | 117 / 114 | 0 |
| @100 v110 lin20 | 2 | 3,62 | 20 / 56 % | 0 / 22 % (44) | 1,42 / 1,03 | 1,0 / 1,0 / 2 | 117 / 115 | 0 |
| @100 v110poor lin0 | 2 | 7,82 | 55 / 65 % | 69 / 17 % (19) | 0,60 / 0,75 | 1,0 / 1,5 / 3 | 127 / 116 | 0 |
| @100 v110poor lin10 | 2 | 7,82 | 43 / 62 % | 0 / 22 % (42) | 0,88 / 0,86 | 1,0 / 2,0 / 3 | 127 / 117 | 0 |
| @100 v110poor lin20 | 2 | 7,82 | 20 / 55 % | 0 / 10 % (15) | 1,52 / 1,09 | 1,0 / 2,0 / 3 | 127 / 118 | 0 |
| @400 few lin0 | 2 | 2,98 | 49 / 68 % | 12 / 25 % (42) | 0,51 / 0,66 | 1,5 / 1,5 / 4 | 116 / 118 | 0 |
| @400 few lin10 | 2 | 2,98 | 33 / 57 % | 0 / 20 % (39) | 0,83 / 1,03 | 1,5 / 2,0 / 3 | 116 / 117 | 0 |
| @400 few lin20 | 2 | 2,98 | 16 / 56 % | 0 / 10 % (12) | 1,27 / 1,04 | 1,5 / 2,0 / 3 | 116 / 116 | 0 |
| @400 hiwage lin0 | 2 | 6,43 | 55 / 64 % | 42 / 48 % (53) | 0,50 / 0,79 | 1,5 / 1,5 / 3 | 126 / 115 | 0 |
| @400 hiwage lin10 | 2 | 6,43 | 36 / 63 % | 0 / 47 % (50) | 0,85 / 0,89 | 1,5 / 1,0 / 3 | 126 / 115 | 0 |
| @400 hiwage lin20 | 2 | 6,43 | 20 / 54 % | 0 / 4 % (8) | 1,27 / 1,18 | 1,5 / 1,5 / 3 | 126 / 117 | 0 |
| @400 poor lin0 | 2 | 2,98 | 47 / 58 % | 8 / 13 % (20) | 0,76 / 0,92 | 1,5 / 1,5 / 3 | 116 / 116 | 0 |
| @400 poor lin10 | 2 | 2,98 | 26 / 61 % | 0 / 19 % (22) | 1,10 / 0,87 | 1,5 / 1,5 / 3 | 116 / 115 | 0 |
| @400 poor lin20 | 2 | 2,98 | 19 / 55 % | 0 / 7 % (11) | 1,35 / 1,14 | 1,5 / 1,0 / 2 | 116 / 114 | 0 |
| @400 rich lin0 | 2 | 2,98 | 59 / 61 % | 2 / 5 % (6) | 0,88 / 0,88 | 1,5 / 2,0 / 3 | 116 / 117 | 0 |
| @400 rich lin10 | 2 | 2,98 | 40 / 64 % | 29 / 15 % (25) | 1,19 / 0,82 | 1,5 / 1,5 / 3 | 116 / 113 | 0 |
| @400 rich lin20 | 2 | 2,98 | 32 / 63 % | 2 / 23 % (29) | 1,34 / 0,80 | 1,5 / 1,5 / 4 | 116 / 112 | 0 |
| @400 v110 lin0 | 2 | 3,18 | 52 / 66 % | 23 / 24 % (28) | 0,42 / 0,64 | 1,5 / 1,5 / 3 | 115 / 117 | 0 |
| @400 v110 lin10 | 2 | 3,18 | 29 / 60 % | 0 / 3 % (5) | 0,78 / 0,85 | 1,5 / 1,5 / 3 | 115 / 117 | 0 |
| @400 v110 lin20 | 2 | 3,18 | 16 / 51 % | 0 / 0 % (1) | 0,96 / 1,08 | 1,5 / 2,0 / 3 | 115 / 117 | 0 |
| @400 v110poor lin0 | 2 | 6,86 | 53 / 59 % | 68 / 17 % (23) | 0,63 / 0,79 | 1,5 / 1,0 / 3 | 125 / 115 | 0 |
| @400 v110poor lin10 | 2 | 6,86 | 43 / 68 % | 0 / 28 % (31) | 0,78 / 0,64 | 1,5 / 2,5 / 3 | 125 / 116 | 0 |
| @400 v110poor lin20 | 2 | 6,86 | 21 / 54 % | 0 / 27 % (32) | 1,21 / 1,04 | 1,5 / 1,5 / 3 | 125 / 116 | 0 |
| @1000 lin0 | 2 | 3,43 | 57 / 55 % | 26 / 11 % (19) | 0,51 / 0,92 | 1,0 / 1,0 / 3 | 115 / 115 | 0 |
| @1000 lin10 | 2 | 3,43 | 43 / 57 % | 5 / 16 % (32) | 0,82 / 0,92 | 1,0 / 1,5 / 3 | 115 / 115 | 0 |
| @1000 lin20 | 2 | 3,43 | 28 / 54 % | 0 / 9 % (10) | 1,05 / 0,94 | 1,0 / 1,0 / 3 | 115 / 115 | 0 |

[exited with code 0]

**Læsning (forudsætninger):** Jo højere gammel lønsum (hiwage, 1.1.0 + fattig: 6,2–7,8 × ME; @1.000: 3,4 × ME), jo mere kræves af indfasningen. Med **10 sæsoner** falder nettoindtjeningen de første 10 t til **0,78–0,88** for hiwage, v110poor, v110@400, few@400 og @1.000 (dvs. 12–22 % mindre end før opdateringen); med **20 sæsoner** er den **≥ 0,96** i alle 17 lin20-kombinationer (laveste: v110@400 0,96; @1.000 1,05). Rig/fattig kasse betyder lidt (kassen er under 1 ME i RC-saves fra t40; *rich* får blot mere at bruge). Saves med kunstigt høje niveauer (hiwage/v110poor: styrke 120–127 før) mister 5–9 % styrke inden for 60 t i **alle** varianter, fordi den gamle trup ikke kan betales på sigt, og nye spillere kun trænes til det, økonomien bærer; de lander på samme niveau (114–118) som alle andre saves. 1.1.0-stil-saves (uden V2-rivaler) opfører sig som 1.2.0-saves med højere lønsum (3,2–3,6 × ME).

### 2.4 Læsning og anbefaling [R]
- **0 gæld** i alle 198 migrationskørsler; ingen spillere tabt uden værdi (fair auto-salg).
- **Arbejdet ødelægges ikke:** styrke efter 60 t er over niveauet før i alle punkter og varianter (113–118 mod 108–114), og divisionen er den samme eller bedre efter 60 t; det værste midlertidige fald er 1–2 divisioner (Div 1 → 3 i enkelte seeds, også i kontrollen uden løn).
- **Det, der mærkes, er nettoindtjeningen de første timer.** Uden indfasning (lin0) betaler en gammel save 44–48 % af indtjeningen i løn de første 10 t, og netto pr. time falder til **0,56–0,89** af niveauet før opdateringen. Med 10 sæsoner: 29–33 % og **1,01–1,16**; 15 sæsoner: 21–27 % og **1,16–1,37**; 20 sæsoner: 15–18 % og **1,32–1,56**. (Kontrollen uden lønsystem: 1,34–1,62.)
- **Skattefri indfasning (tfN) er virkningsløs:** tf10 er identisk med lin0 ved @100 og ligger ved lin0 i de øvrige punkter. Den additive grandfathering fritager allerede den gamle trup for luksusskat; skatten rammer først nye niveauer. lin10tf10/lin20tf20 ligger inden for støj af lin10/lin20. **F5 som særskilt regel kan droppes.**
- **Fraskrevet løn er høj efter migration i alle varianter** (8–35 % af indtjeningen over 60 t, maks. 64 %), fordi den gamle trups lønsum er 2,4–6 × ME og først falder, når veteranerne stopper. Det er ikke et tab for spilleren (ingen gæld, intet trækkes), men kassen står på 0 i perioder, og træning over loftet pauser. Det skal vises (F2 i plan/07), ellers føles det som en skjult straf.
- **Anbefaling [R]: lineær indfasning over 20 ligasæsoner.** Det er den korteste testede periode, hvor ingen af de 17 testede kombinationer (5 tidspunkter; @100/@400 × 6 forudsætninger inkl. 1.1.0-stil) får mindre nettoindtjening de første 10 t end før opdateringen (≥ 0,96; median 1,35). 15 sæsoner holder i basis-saves (≥ 1,16), men er ikke testet med de hårde forudsætninger; 10 sæsoner giver 12–22 % lavere netto de første 10 t for høj-løns-, 1.1.0- og sene saves.
- **Tabt indtjening (1 − netto/før):** første 10 t: lin0 0–58 %, lin10 0–22 %, lin20 0–4 %; første 60 t: lin0 8–36 %, lin10 0–36 %, lin20 0–20 % – over 60 t er det N's normale lønniveau, der slår igennem (også for nye klubber). Ingen særskilt skattefri regel. Indfasningen bør regnes i **ligasæsoner** (ikke kalendertid), så en spiller, der vender tilbage efter lang pause, også får hele indfasningen.

---

## 3. Div 1-andel (E6) – prog 30 (spørgsmål 3) [G]

Begge med fair auto-salg og F1-profiler (d = 2), BAL, gratis 1.000 t × 20 seeds; G30 også paid1/dolphin/whale 300 t × 20 seeds (`out/dyn-gates.jsonl.gz`, rapport `out/dyn-gates-report.txt`).

| Port | Krav | **G30 = N + prog 30** | G20 = N (prog 20) | Status G30 |
|---|---|---|---|---|
| G1 | 179 kr. fremrykker ligastart ≤ 50 % / Div 10 ≤ 20 % | ligastart 5,1 → 5,6 t; Div 10 19,0 → 19,0 t | (ikke kørt betalende) | ✅ |
| G2 | Div 1 betalende ≤ 10 % før gratis | gratis 42,0; 179 kr. 40,0; dolphin 41,0 (2,4 %); whale 40,0 t (4,8 %) | – | ✅ |
| G3 | Købt/tjent t60 ≤ 1 % / ≤ 10 % | dolphin 0,1 %; whale 2,4 % | – | ✅ |
| G4 | Seed-spænd overlapper | gratis 33–58; betalende 31–57 t | – | ✅ |
| G5 | Ingen gæld | 0 gældstrin; fraskrevet median 2,5 mia = **7,2 % af optjent** (maks. 20,1 %) | 0; 0,74 mia = 2,0 % (maks. 6,7 %) | ✅ (se nedenfor) |
| G6 | Titelgap ≤ +1 / ≤ +3 pp | gratis 11,2 %; 179 kr. 12,1 %; dolphin 11,3 % (+0,1); whale 11,7 % (+0,6) | – | ✅ |
| G7 | Whale-nedrykning ≥ gratis − 3 pp | 12,3 % mod 13,3 % | – | ✅ |
| **E6** | Div 1 28–45 t · D1-andel t200–1.000 ≤ 70 % · whale ≤ +5 % · 0 gæld | 42,0 t · **69,7 %** · −0,2 % · 0 | 41,5 t · **70,9 %** | ✅ (margin 0,3 pp) |
| D1 | Titler 8–15 % · post ≥ 55 % · nedrykning ≤ RC + 2 pp | 11,9 % · 69,1 % · 12,3 % mod 12,8 % | 12,4 % · 69,4 % · 12,5 % | ✅ |
| Annoncer | ≤ RC | 4,97 mod 5,97/t | 4,97 | ✅ |
| Alder | ≤ 0,5 tabt/klubår · 0 multiblok | 0,00 · 0 | 0,00 · 0 | ✅ |

**Dynastimål (samme kørsler):** G30 titler i æraer 17 % (nm 10 %), æraer 0,41/100 (nm 0,25), dispersion 1,22 (nm 1,05), P(T\|T) 13,7 % mod 7,7 %; G20: 16 %, 0,41, 1,12, 11,3/8,3 %. **prog 30 skader ikke dynastimålene** (de er lige dårlige; §1).

**Dom [R]:** prog 20 → 30 er den mindste skrue, der gør E6 grøn (70,9 → 69,7 %, median af 20 seeds), og alle øvrige porte holder. Men marginen er kun 0,3 pp (seed-spredning på D1-andelen er større), og prisen er **mere fraskrevet løn** (median 2,0 → 7,2 % af optjent, maks. 20 %): skatten rammer hårdere, når ME falder efter nedrykning. Anbefaling: lås prog 30 **kun sammen med F2-visningen af lønpres** (plan/07 §8); ellers behold prog 20 og accepter E6 på kanten (70,5–70,9 %). Bemærk: med fair auto-salg + F1 er prog 20 nu 70,9 % (plan/07: 70,5 %) – forskellen er støj.

---

## 4. Overløb ved sæsonafslutning (spørgsmål 4)

### 4.1 Målt (5 seeds × 300 t, N) [G]

| Variant | klubår | år m. overløb pr. 100 | overløb pr. klubår | størrelse p50 / p90 / maks | andel 4–5★ | nyrekrutter (< 1 klubår) | salgsværdi pr. overløbsår | gebyrer i alt pr. klubår | andel af optjent | tabt u. værdi pr. klubår | titler | Div 1 (t) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| BAL, nuværende regel (straks-salg, gebyrloft 12, ≥ 2 år) | 1.498 | 32,8 | 0,89 | 2 / 5 / 14 | 29 % | 0 % | 0,05 ME | 0,08 ME | 0,64 % | **0,42** | 10,7 % | 40,1 |
| BAL, fair auto-salg (ingen loft, ingen anciennitet) | 1.498 | 30,0 | 0,78 | 2 / 5 / 11 | 28 % | 0 % | 0,06 ME | 0,09 ME | 0,66 % | 0,00 | 10,7 % | 38,0 |
| BAL, fair + ≥ 1 klubår | 1.498 | 30,0 | 0,78 | 2 / 5 / 11 | 28 % | 0 % | 0,06 ME | 0,09 ME | 0,66 % | 0,00 | 10,7 % | 38,0 |
| Talentfabrik, fair + ≥ 1 klubår | 1.499 | 39,5 | 1,28 | 3 / 6 / 12 | 35 % | 0 % | 0,05 ME | 0,07 ME | 0,53 % | 0,00 | 11,3 % | 44,0 |
| FARM (rekruttering altid til), nuværende regel | 1.499 | 97,1 | 16,5 | 17 / 25 / 36 | 29 % | 0 % | 0,18 ME | 0,14 ME | 1,23 % | 8,11 | 11,7 % | 40,0 |
| FARM, fair (ingen anciennitet) | 1.499 | 97,1 | 16,7 | 18 / 24 / 36 | 29 % | 0 % | 0,22 ME | 0,26 ME | 1,86 % | 0,00 | 10,7 % | 47,1 |
| FARM, fair + ≥ 1 klubår | 1.499 | 97,1 | 16,7 | 18 / 24 / 36 | 29 % | 0 % | 0,22 ME | 0,26 ME | 1,86 % | 0,00 | 10,7 % | 47,1 |

### 4.2 Regel [R] (kun regel på eksisterende mekanik)
1. **Sæsonskiftet blokeres aldrig.** Ved klubårets slut lægges spillere, der hverken kan rykkes op eller få plads i overgangsgruppen (6), på en **beslutningsliste** i sæsonafslutningsoverblikket (alder, position, niveau, stjerner, løn, salgsværdi; massehandlinger *behold/ryk op/sælg*).
2. **Listen er ikke kapacitet:** spillerne træner ikke, spiller ikke, koster ingen løn og tæller ikke i 25-loftet eller de 6 pladser. "Behold/ryk op" kræver en ledig plads (sælg en senior eller vælg en anden på listen ud), og en spiller, der rykkes til overgangsgruppen, får **kun listens resterende tid** (ingen nulstilling → ingen permanent ekstra plads, ingen parkering).
3. **Frist 6 kampdage** (samme som overgangsgruppen). Kampdage tæller også offline. Ved udløb: auto-salg til **max(fair værdi, afgangsgebyr)** (beslutning 37); én samlet linje i klubhistorikken ("4 spillere solgt efter sæsonafslutningen") og et "mens du var væk"-kort for spillere, der var offline.
4. **Loop-værn:** afgangsgebyr kun for spillere med ≥ 1 klubår i klubben (nyrekrutter = 0). Målt: værnet er aldrig bindende i normalt spil (0 % nyrekrutter i overløb), men lukker teoretisk misbrug ved fremtidige ændringer af rekrutteringen.

**Konsekvens:** Økonomisk identisk med straks-salg (salget sker blot ≤ 6 kampdage senere): 0,05–0,06 ME pr. overløbsår, < 0,7 % af indtjeningen. Hyppighed: 30 (BAL) – 40 (TF) af 100 klubår, typisk 2–3 spillere. Udnyttelse: selv en ekstrem FARM-strategi får kun 1,9 % af indtjeningen fra gebyrer, når Div 1 9 t senere og vinder ikke flere titler → intet incitament. Idle/offline: auto-salg sker til samme værdi; intet tab.

---

## 5. Anbefalede parametre [R]

| Område | Parameter | Anbefalet | Grundlag |
|---|---|---|---|
| Luksusskat | progression `prog` | **30** (fra 20) – kun sammen med visning af lønpres (F2) | §3: E6 69,7 %, alle porte ✅; fraskrevet 7,2 % af optjent |
| Migration (26/F5) | indfasning | **lineær over 20 ligasæsoner** (lønomkostning inkl. skat × k/20; fra 10) | §2: netto første 10 t ≥ 0,96 × før i alle save-typer; 0 gæld |
| Migration (F5) | skattefri indfasning | **ingen** (additiv grandfathering dækker) | §2: tfN = lin0 |
| Migration | grandfathering | additiv (uændret fra plan/07) | – |
| Auto-salg (37) | gebyr | max(fair værdi, afgangsgebyr) ved ethvert auto-salg; ingen årsloft; **≥ 1 klubår i klubben** | §4: 0,00 tabt/klubår; loop-værn |
| Overløb | beslutningsliste | frist **6 kampdage**, ingen kapacitet/løn, ingen nulstilling ved flytning til overgangsgruppen, offline tæller med | §4 |
| V2-rivaler | parametre | **uændrede** (lange cyklusser R1/R2 gav intet målbart) | §1.3 |
| F1-karriereprofiler | d | 2, synlige (som godkendt); neutral for dynasti alene, men nødvendig for at planlægge generationer, hvis ⚠F-D1/D2 vælges | §1 |
| Dynasti | – | ingen parameterændring kan skabe æraer; kræver ⚠F-D1 + D2 (§6) | §1.3–1.6 |

---

## 6. ⚠F-forslag (IKKE i baseline; kræver ejergodkendelse)

| # | Forslag | Hvorfor | Simuleret |
|---|---|---|---|
| ⚠F-D1 | **Stjernekraft i Division 1:** XI-spillerens bidrag til holdstyrken × w(★) (kalibreret 0,44/0,52/0,59/0,74/1,33). Kun Div 1; løn og træningspris uændrede. Vises som "stjernekraft" i holdoversigten. | Eneste måde at lade talent (og dermed generationer) påvirke styrken; uden den er klubbens styrke låst af lønbudgettet | Ja (S3n/S4n/GV*, 6–10 seeds) |
| ⚠F-D2 | **Gyldne årgange:** fødselsårgange med forhøjet 4–5★-andel i klynger (start 8 %/år, fortsæt 65 %); annonceres som begivenhed i akademiet ("en gylden årgang er på vej") – opfylder beslutning 31's "særlig begivenhed" | Synkroniserer en generation → æra, generationsskifte, genopbygning | Ja (GV*) |
| ⚠F-D3 | **Generationsoversigt:** viser XI's stjernekraft nu og om 3/5 sæsoner ud fra alder og F1-profiler | Gør D1/D2 planlægbare (ejerkrav: "planlægge generationsskiftet") | Nej (kun UI) |

D1 uden D2 giver æraer, men svagere (S4n: titler i æraer 34 % mod 16 %). D2 uden D1 gør intet (stjerner påvirker ikke styrken).

---

## 7. Kørte simuleringer (alle kørt i denne session) [G]

Kørsel: `node CLAUDE_REVIEW/next-gen/simulations/dyn-batch.mjs <matrix>` med `VARS="$(cat simulations/dyn-vars-<matrix>.json)"`, 2 parallelle processer, `dyn-run.ts` → `out/dyn-<matrix>.jsonl` (gemt som `.jsonl.gz`). Seeds er heltal fra 1. Gratis, regular (1 t/dag), BAL, medmindre andet står. Analyse: `dyn-analyze.py` (`--table`, `--decline`, `--corr`), `dyn-mig-report.py --md`, `dyn-ov-report.py`, `dyn-gates.ts <matrix> <tag>`.

| Fil (`simulations/out/`) | Kørsler | Seeds | Timer | Indhold |
|---|---|---|---|---|
| `dyn-curve.txt` (`dyn-curve.ts`) | 24 punkter × 20.000 sæsoner | – | – | titelchance mod S/B1, med/uden rival i storhedstid (hurtig sæsonmodel, motorformler) |
| `dyn-lev` | 36 | 1–6 | 800 | N0, R1, R2, P1, S1, S2 |
| `dyn-lev2` | 42 | 1–6 | 800 | S3n, S4n (+DYN/NAIVE), N0 DYN/NAIVE, R1P1 DYN |
| `dyn-lev3` | 24 | 1–6 | 800 | GV4, GV3, GV4 DYN/NAIVE |
| `dyn-lev4` | 22 | 1–10 / 1–6 | 1.000 / 800 | GV4n (kalibreret, prog 30) BAL; DYN/NAIVE |
| `dyn-gates` | 100 | 1–20 | 1.000 / 300 | G30 gratis + paid1/dolphin/whale; G20 gratis |
| `dyn-mig` | 120 | 1–3 | t+60 | migration @5/40/100/400 × lin0/5/10/15/20, tf10/20, lin10tf10, lin20tf20, ctl |
| `dyn-mig2` | 78 | 1–2 | t+60 | @100/@400 × rich/poor/hiwage/few/v110/v110poor × lin0/10/20; @1000 × lin0/10/20 |
| `dyn-ov` | 35 | 1–5 | 300 | overløb: BAL nuv./fair/fair+1 år, TF, FARM ×3 |
| Genbrugt (ikke kørt igen) | – | – | – | `launch2-gates/long/ref/strat/career` (plan/07) til baseline-dynastianalysen |

**I alt 457 nye kørsler** (+ 5 udviklings-/identitetstest, ikke gemt). Regressionstjek: `dyn-gates.ts` på `launch2-gates` gengiver plan/07's porttabel præcist (E6 70,5 %), og `dyn-lib` med standardindstillinger giver bit-identisk resultat med `launch2-lib` (seed 1, 80 t: samme checkpoints og sæsonlog).

**Antagelser [A]:** 1 sæson ≈ 1 aktiv time; autopilot-strategier som spillerproxy; 1.1.0-stil = RC uden V2 i den gamle fase (save-format-forskelle er ikke modelleret); FARM er en bevidst ekstrem udnyttelse; 6–10 seeds for lever-/⚠F-tabeller (forskelle < ca. 2 pp titler er støj); nm-reference = uafhængige Bernoulli-forløb med seedets egen titelrate.
