# Next-gen økonomi – samlede simuleringstabeller
Genereret af `ng-report.ts` fra `out/runs/*.json`. Indtægt = brutto pr. aktiv time (kampdag + præmier + passiv netto + nye kilder), før nye omkostninger (løn, vedligehold).

## T1 Progression, manager, aktiv profil, seeds 0–2 (median, spænd)
| Design | Liga (t) | Div 10 (t) | Div 1 (t) | Indtægt/t t5 | t25 | t100 | t500 | t1000 | Disponibel/t t100 / t1000 (brutto − nye løbende omk.) | Inflation t100/t10 | t1000/t100 | Andel Div 1 t50–200 | t200–1000 | Sejr % t100–1000 | Kapacitet t100 / t1000 | Styrke t100 / t1000 | Min. kasse |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Baseline RC 1.2.0 | 2.2 (2.0–3.9) | 15.9 (13.1–16.8) | 42.1 (31.8–42.9) | 7471 | 4.9 mio | 9.5 mio | 9.9 mio | 8.4 mio | 9.5 mio / 8.4 mio | 97× | 0.89× | 31 % | 45 % | 38 % | 7960 / 7960 | 115 / 115 | 49 |
| A: kun nye kilder | 2.2 (2.0–3.9) | 13.1 (12.9–13.8) | 38.8 (26.1–43.9) | 8166 | 8.3 mio | 20.6 mio | 16.1 mio | 19.8 mio | 20.6 mio / 19.8 mio | 108× | 0.96× | 66 % | 71 % | 40 % | 9520 / 9880 | 119 / 127 | 49 |
| B: byg klubben (+dræn, lønbudget, FFP) | 2.2 (2.0–2.7) | 15.9 (15.1–16.6) | 31.1 (28.9–35.6) | 7511 | 8.1 mio | 31.1 mio | 42.7 mio | 54.5 mio | 21.4 mio / 32.4 mio | 336× | 1.75× | 42 % | 66 % | 38 % | 14k / 29k | 116 / 122 | 49 |
| C: B uden FFP/lønloft | 2.2 (2.0–3.9) | 14.8 (13.1–15.9) | 36.1 (30.9–49.8) | 7576 | 8.5 mio | 21.8 mio | 38.3 mio | 31.9 mio | 11.0 mio / 16.1 mio | 235× | 1.46× | 34 % | 64 % | 39 % | 14k / 21k | 116 / 122 | 0 |
| B + træningscenter | 2.1 (2.0–2.2) | 15.5 (15.1–15.9) | 44.5 (42.1–46.9) | 7544 | 8.7 mio | 27.9 mio | 59.7 mio | 64.5 mio | 18.6 mio / 39.4 mio | 356× | 2.32× | 46 % | 70 % | 38 % | 16k / 32k | 116 / 121 | 49 |

## T2 Nye systemers pengestrømme, manager seed 0, hele 1.000 t (andel af brutto-indtægt)
- **A: kun nye kilder** – brutto 19.40 mia. Kilder: cupPrize 4.7 %, cupGate 3.3 %, sponsorTier 16.7 %, academySales 0.4 %, intlWin 2.4 %, intlGate 9.2 %. Dræn: . Træning (motor): 89.8 %. Ringe 0, signings 0, pokaltitler 121, fraskrevne omk. (sikkerhedsregel) 0.
- **B: byg klubben (+dræn, lønbudget, FFP)** – brutto 51.65 mia. Kilder: cupPrize 3.3 %, cupGate 3.1 %, sponsorTier 9.9 %, academySales 1.0 %, intlWin 1.2 %, intlGate 4.7 %. Dræn: marketWages 31.4 %, rings 9.2 %, upkeep 4.9 %, transfers 7.3 %. Træning (motor): 2.4 %. Ringe 12, signings 538, pokaltitler 121, fraskrevne omk. (sikkerhedsregel) 0.
- **C: B uden FFP/lønloft** – brutto 30.81 mia. Kilder: cupPrize 3.5 %, cupGate 3.3 %, sponsorTier 9.7 %, academySales 0.2 %, intlWin 1.0 %, intlGate 4.4 %. Dræn: marketWages 64.4 %, rings 4.1 %, upkeep 1.5 %, transfers 10.8 %, waived 0.5 %. Træning (motor): 5.5 %. Ringe 10, signings 816, pokaltitler 126, fraskrevne omk. (sikkerhedsregel) 162.1 mio.

## T3 Strategier og profiler (1.000 t; casual = 4×15 min/dag, 1 aktiv time = 1 dag)
| Design | Strategi | Profil | Seeds | Div 1 (t) | Indtægt/t t100 | t1000 | Andel Div 1 t200–1000 | Offline pr. dag t25 / t100 / t500 | Min. kasse |
|---|---|---|---|---|---|---|---|---|---|
| base | manager | active | 3 | 42.1 (31.8–42.9) | 9.5 mio | 8.4 mio | 45 % | – | 49 |
| base | expert | active | 2 | 38.1 (35.9–40.3) | 13.7 mio | 11.1 mio | 55 % | – | 49 |
| base | manager | casual | 2 | 40.6 (28.1–53.1) | 8.6 mio | 10.6 mio | 48 % | 346k / 901k / 1.2 mio | 49 |
| base | idle | active | 1 | – | 267 | 267 | 0 % | – | 52 |
| base | idle | casual | 1 | – | 267 | 267 | 0 % | 2136 / 2136 / 2136 | 52 |
| base | whale | active | 1 | 45.3 (45.3–45.3) | 10.6 mio | 8.8 mio | 49 % | – | 288 |
| A | manager | active | 3 | 38.8 (26.1–43.9) | 20.6 mio | 19.8 mio | 71 % | – | 49 |
| A | expert | active | 2 | 32.1 (30.9–33.3) | 26.6 mio | 28.3 mio | 83 % | – | 49 |
| A | manager | casual | 2 | 33.6 (32.1–35.1) | 17.1 mio | 21.8 mio | 75 % | 395k / 947k / 1.4 mio | 49 |
| A | idle | active | 1 | – | 267 | 267 | 0 % | – | 52 |
| A | idle | casual | 1 | – | 267 | 267 | 0 % | 2136 / 2136 / 2136 | 52 |
| A | whale | active | 1 | 51.3 (51.3–51.3) | 20.1 mio | 17.5 mio | 59 % | – | 288 |
| B | manager | active | 3 | 31.1 (28.9–35.6) | 31.1 mio | 54.5 mio | 66 % | – | 49 |
| B | expert | active | 2 | 37.3 (36.8–37.7) | 39.3 mio | 68.8 mio | 69 % | – | 49 |
| B | manager | casual | 2 | 35.1 (30.1–40.1) | 30.3 mio | 64.6 mio | 68 % | 318k / 1.0 mio / 1.4 mio | 49 |
| B | idle | active | 1 | – | 267 | 267 | 0 % | – | 52 |
| B | idle | casual | 1 | – | 267 | 267 | 0 % | 2136 / 2136 / 2136 | 52 |
| B | whale | active | 1 | 33.3 (33.3–33.3) | 37.0 mio | 54.1 mio | 63 % | – | 288 |
| C | manager | active | 3 | 36.1 (30.9–49.8) | 21.8 mio | 31.9 mio | 64 % | – | 0 |
| C | expert | active | 2 | 44.1 (42.9–45.3) | 33.1 mio | 34.3 mio | 67 % | – | 0 |
| C | manager | casual | 2 | 40.1 (32.1–48.1) | 23.2 mio | 37.4 mio | 59 % | 290k / 945k / 1.1 mio | 0 |
| C | idle | active | 1 | – | 267 | 267 | 0 % | – | 52 |
| C | idle | casual | 1 | – | 267 | 267 | 0 % | 2136 / 2136 / 2136 | 52 |
| C | whale | active | 1 | 39.3 (39.3–39.3) | 23.6 mio | 47.3 mio | 55 % | – | 0 |

## T4 Betalt vs. gratis (200 aktive timer, 6 seeds, Empire-pakke = 179 kr.)
| Design | Strategi | Pakker (kr.) | Liga (t) | Div 10 (t) | Div 1 (t, median af dem der når) | Når Div 1 ≤200 t | Δ Div 1 vs gratis (median pr. seed) | Andel Div 1 t50–200 | Sejr % t0–50 | Sejr % t50–200 | Signings betalt med Club Cash |
|---|---|---|---|---|---|---|---|---|---|---|---|
| base | manager | 0 (0 kr.) | 2.3 (2.0–3.9) | 15.0 (13.1–17.3) | 38.7 (30.3–59.2) | 6/6 | 0.0 t | 39 % | 55 % | 38 % | 0 |
| base | paid1 | 1 (179 kr.) | 1.4 (1.4–2.7) | 13.8 (12.3–14.3) | 38.5 (30.3–59.3) | 6/6 | -0.0 t | 47 % | 54 % | 37 % | 0 |
| base | paid10 | 10 (1.790 kr.) | 1.2 (1.2–1.4) | 13.1 (12.1–15.3) | 33.7 (28.1–40.1) | 6/6 | -5.5 t | 48 % | 54 % | 39 % | 0 |
| base | whale | 200 (35.800 kr.) | 1.2 (1.2–1.4) | 13.2 (12.1–21.1) | 39.6 (28.1–45.3) | 6/6 | -4.5 t | 39 % | 54 % | 39 % | 0 |
| base | whaleGross | 200 (35.800 kr.) | 1.8 (1.8–2.1) | 12.8 (11.8–17.0) | 30.9 (25.8–35.8) | 6/6 | -7.6 t | 98 % | 55 % | 52 % | 0 |
| B | manager | 0 (0 kr.) | 2.3 (2.0–2.7) | 15.2 (12.3–16.6) | 31.1 (28.9–44.3) | 6/6 | 0.0 t | 41 % | 54 % | 39 % | 0 |
| B | paid1 | 1 (179 kr.) | 1.4 (1.4–1.8) | 13.8 (12.3–15.3) | 45.5 (29.3–53.3) | 6/6 | 10.4 t | 43 % | 54 % | 39 % | 0 |
| B | paid10 | 10 (1.790 kr.) | 1.2 (1.2–1.4) | 14.7 (11.1–17.1) | 34.1 (25.1–49.3) | 6/6 | 3.5 t | 50 % | 55 % | 37 % | 0 |
| B | whale | 200 (35.800 kr.) | 1.2 (1.2–1.4) | 13.7 (11.1–17.1) | 41.1 (29.1–53.1) | 6/6 | 7.7 t | 52 % | 54 % | 37 % | 0 |
| B | whaleGross | 200 (35.800 kr.) | 1.8 (1.8–1.9) | 13.3 (11.8–16.8) | 52.8 (36.8–82.8) | 6/6 | 22.8 t | 55 % | 56 % | 38 % | 0 |
| C | manager | 0 (0 kr.) | 2.3 (2.0–3.9) | 14.5 (13.1–15.9) | 35.2 (30.9–49.8) | 6/6 | 0.0 t | 40 % | 54 % | 39 % | 0 |
| C | paid1 | 1 (179 kr.) | 1.4 (1.4–2.7) | 13.5 (12.3–15.3) | 37.8 (31.3–54.3) | 6/6 | 2.8 t | 47 % | 55 % | 38 % | 0 |
| C | paid10 | 10 (1.790 kr.) | 1.2 (1.2–1.4) | 14.1 (11.1–17.1) | 36.2 (31.1–66.1) | 6/6 | 1.0 t | 45 % | 53 % | 39 % | 1 |
| C | whale | 200 (35.800 kr.) | 1.2 (1.2–1.4) | 13.7 (11.1–17.1) | 33.1 (26.1–39.3) | 6/6 | -2.1 t | 43 % | 54 % | 40 % | 147 |
| C | whaleGross | 200 (35.800 kr.) | 1.8 (1.8–2.1) | 13.8 (11.8–15.8) | 30.8 (26.8–34.0) | 6/6 | -5.3 t | 93 % | 55 % | 44 % | 6.5 |

## T5 Bnaive (første B-udkast uden sikkerhedsregler), manager, 500 t
- seed 0: Div 1 efter 25.1 t; laveste division efter t100: 5; division ved t500: 5; min. kasse 49; 5-min-trin med kasse < 0: 0.
- seed 1: Div 1 efter 34.9 t; laveste division efter t100: 20; division ved t500: 20; min. kasse 50; 5-min-trin med kasse < 0: 0.
- seed 2: Div 1 efter 53.8 t; laveste division efter t100: 19; division ved t500: 19; min. kasse 50; 5-min-trin med kasse < 0: 0.

---
**Rådata:** De 135 kørsels-JSON'er (`out/runs/*.json`, ca. 11 MB) er pakket i `out/runs.tar.gz` (ca. 2,7 MB) for at holde repoet småt.
Udpak før `ng-report.ts` køres igen: `tar -xzf CLAUDE_REVIEW/next-gen/simulations/out/runs.tar.gz -C CLAUDE_REVIEW/next-gen/simulations/out`
Eller regenerér alt fra bunden (ca. 70 min på 4 kerner): `node CLAUDE_REVIEW/next-gen/simulations/ng-batch.mjs all`
