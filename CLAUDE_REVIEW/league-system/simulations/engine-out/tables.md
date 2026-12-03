# Simuleringstabeller – ligaprototype + eksisterende økonomi-engine

Genereret af engine-report.ts fra 84 kørsler. Seed 0 medmindre andet er angivet. "C3×2" = bedste Children-hold i Division 3, 2 tilmeldte Children-hold. S = prototypens Senior-liga; "eng" = den eksisterende engines Senior-division.

## 1. De første 30 minutter (aktiv, seed 0)

| Strategi | Første kamp (aktive min) | Klubkampe ≤30 min (heraf venskab) | Sejre | Milepæle nået ≤30 min |
|---|---:|---:|---:|---|
| Børne- og ungdomsfokus | 5 | 10 (4) | 8 | first-match (5), first-match-0 (5), first-goal (5), first-clean-sheet (10), first-win (10), three-wins (20) |
| Talentfabrik | 5 | 11 (5) | 5 | first-match (5), first-match-0 (5), first-goal (5), first-clean-sheet (10), first-win (10) |
| Eliteakademi | 5 | 6 (0) | 4 | first-match (5), first-match-0 (5), first-goal (5), first-clean-sheet (10), first-win (10), three-wins (30) |
| Seniorfokus (= eksisterende sim.ts-autopilot) | 5 | 6 (0) | 4 | first-match (5), first-match-0 (5), first-goal (5), first-clean-sheet (10), first-win (10), three-wins (30) |
| Kommerciel klub | 5 | 6 (0) | 4 | first-match (5), first-match-0 (5), first-goal (5), first-clean-sheet (10), first-win (10), three-wins (30) |
| Balanceret klub | 5 | 8 (2) | 5 | first-match (5), first-match-0 (5), first-goal (5), first-clean-sheet (10), first-win (10) |

Kampdagsfeed (balanced, aktiv, seed 0), minut 5–30:

```
  5 min  Children A D5 1-3 Copperton Athletic U10
  5 min  EVENT first-match: Children A played the club's first league match.
 10 min  Children A D5 6-0 Crownhill Wanderers U10
 10 min  EVENT first-win: First win: Children A 6-0 Crownhill Wanderers U10.
 15 min  Children A D5 1-2 Northgate Rovers U10
 20 min  Children A D5 4-1 Northgate FC U10
 25 min  Children A D5 1-3 Foxley City U10
 25 min  Youth A (friendly) 5-0 Friendly
 30 min  Children A D5 8-1 Riverside Wanderers U10
 30 min  Youth A (friendly) 7-0 Friendly
 30 min  EVENT record: Record win for Children A: 8-1 vs Riverside Wanderers U10.
```

## 2a. Divisioner over tid – aktiv spiller

| Tid | Børne- og ungdomsfokus | Talentfabrik | Eliteakademi | Seniorfokus | Kommerciel klub | Balanceret klub |
|---|---|---|---|---|---|---|
| 5 min | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – |
| 15 min | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – |
| 30 min | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – |
| 1 t | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – |
| 5 t | C1 Y7 T– A9 S18 · eng 17 | C– Y– T– A7×2 S20 · eng 20 | C– Y– T7 A8 S19 · eng 18 | C– Y– T10 A7 S20 · eng 19 | C– Y– T10 A– S20 · eng 19 | C2 Y7 T7 A8 S19 · eng 18 |
| 10 t | C1 Y4 T– A5×3 S15 · eng 12 | C– Y– T– A4 S20 · eng 20 | C– Y– T3 A5×2 S17 · eng 13 | C– Y– T– A5 S17 · eng 16 | C5 Y– T– A7 S16 · eng 16 | C1 Y3 T3 A4 S16 · eng 16 |
| 25 t | C1 Y1 T– A1×7 S4 · eng 1 | C– Y– T– A5 S19 · eng 20 | C– Y– T1 A1×6 S6 · eng 3 | C– Y– T– A1×7 S7 · eng 3 | C– Y– T– A1×7 S4 · eng 4 | C1 Y1 T1 A1×5 S6 · eng 6 |
| 50 t | C2 Y2 T– A1×7 S1 · eng 1 | C– Y– T– A5 S20 · eng 20 | C– Y– T2 A1×7 S1 · eng 1 | C– Y– T– A1×8 S1 · eng 1 | C– Y– T– A1×8 S1 · eng 1 | C1 Y1 T1 A1×7 S1 · eng 1 |
| 100 t | C1 Y1 T– A1×7 S1 · eng 1 | C– Y– T– A2×2 S20 · eng 20 | C– Y– T1 A1×7 S1 · eng 1 | C– Y– T– A1×8 S1 · eng 2 | C– Y– T– A1×8 S1 · eng 1 | C1 Y3 T3 A1×6 S1 · eng 3 |
| 500 t | C1 Y1 T– A1×7 S1 · eng 1 | C5 Y– T– A2 S20 · eng 20 | C– Y– T1 A1×7 S1 · eng 2 | C– Y– T– A1×8 S1 · eng 1 | C– Y– T– A1×8 S1 · eng 2 | C1 Y1 T1 A1×6 S1 · eng 1 |
| 1000 t | C1 Y1 T– A1×7 S1 · eng 1 | C– Y– T– A2×2 S20 · eng 20 | C– Y– T1 A1×7 S1 · eng 1 | C– Y– T– A1×8 S1 · eng 1 | C– Y– T– A1×8 S1 · eng 2 | C1 Y1 T1 A1×6 S1 · eng 2 |

## 2b. Divisioner over tid – sporadisk spiller (4×15 min/dag, offline 2 t-loft)

| Tid | Børne- og ungdomsfokus | Talentfabrik | Eliteakademi | Seniorfokus | Kommerciel klub | Balanceret klub |
|---|---|---|---|---|---|---|
| 5 min | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – |
| 15 min | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – |
| 30 min | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng – |
| 1 t | C5 Y– T– A– S– · eng 20 | C5 Y– T– A– S– · eng – | C5 Y– T– A– S– · eng 20 | C5 Y– T– A– S– · eng 20 | C5 Y– T– A– S– · eng 20 | C5 Y– T– A– S– · eng – |
| 5 t | C1 Y7 T– A8×3 S17 · eng 17 | C– Y– T– A7×4 S20 · eng 20 | C– Y– T7 A7×3 S17 · eng 17 | C2×2 Y9 T– A8 S17 · eng 16 | C– Y– T– A8×4 S17 · eng 16 | C1 Y7 T7 A7×3 S18 · eng 17 |
| 10 t | C1 Y3 T– A4×3 S15 · eng 14 | C– Y– T– A3×4 S20 · eng 20 | C– Y– T3 A3×3 S15 · eng 13 | C– Y– T– A4×4 S13 · eng 11 | C– Y– T– A4×5 S14 · eng 11 | C1 Y3 T3 A3×3 S14 · eng 13 |
| 25 t | C1 Y1 T– A1×6 S5 · eng 2 | C– Y– T– A2×4 S20 · eng 20 | C– Y– T1 A1×7 S7 · eng 3 | C– Y– T– A1×8 S3 · eng 2 | C– Y– T– A1×8 S3 · eng 1 | C1 Y1 T1 A1×6 S4 · eng 2 |
| 50 t | C1 Y1 T– A1×7 S1 · eng 1 | C– Y– T– A1×5 S20 · eng 20 | C– Y– T1 A1×7 S1 · eng 1 | C– Y– T– A1×8 S1 · eng 1 | C– Y– T– A1×8 S1 · eng 1 | C1 Y1 T1 A1×7 S1 · eng 1 |
| 100 t | C1 Y1 T– A1×7 S1 · eng 1 | C5×2 Y– T– A1×5 S20 · eng 20 | C– Y– T1 A1×7 S1 · eng 1 | C– Y– T– A1×8 S1 · eng 1 | C– Y– T– A1×8 S1 · eng 1 | C2 Y1 T2 A1×7 S1 · eng 2 |
| 500 t | C1 Y1 T– A1×7 S1 · eng 2 | C5×2 Y– T– A1×7 S20 · eng 20 | C– Y– T1 A1×7 S1 · eng 1 | C– Y– T– A1×8 S1 · eng 1 | C– Y– T– A1×8 S1 · eng 1 | C1 Y1 T1 A1×7 S1 · eng 1 |
| 1000 t | C1 Y1 T– A1×7 S1 · eng 1 | C5×2 Y– T– A2×7 S20 · eng 20 | C– Y– T1 A1×7 S1 · eng 1 | C– Y– T– A1×8 S1 · eng 1 | C– Y– T– A1×8 S1 · eng 1 | C1 Y3 T1 A1×7 S1 · eng 1 |

## 3. Op/nedrykninger, mesterskaber og Senior (seed 0)

| Strategi | Profil | Tid | Sæsoner | Mesterskaber | Oprykninger | Nedrykninger | Blokeret (søskenderegel) | Senior: sæsoner / op / ned / mester | Senior op pr. sæson | Senior div (proto / eng / bedste proto) | Kasse |
|---|---|---|---:|---:|---:|---:|---:|---|---:|---|---:|
| youth | active | 10 t | 8 | 22 | 22 | 0 | 0 | 6 / 5 / 0 / 5 | 0.83 | 15 / 12 / 15 | 315 |
| youth | active | 25 t | 21 | 94 | 69 | 0 | 22 | 19 / 16 / 0 / 16 | 0.84 | 4 / 1 / 4 | 19.712 |
| youth | active | 50 t | 42 | 220 | 76 | 4 | 126 | 40 / 19 / 0 / 24 | 0.47 | 1 / 1 / 1 | 31.307 |
| youth | active | 100 t | 85 | 470 | 97 | 23 | 332 | 83 / 20 / 1 / 35 | 0.24 | 1 / 1 / 1 | 3.399.452 |
| youth | active | 1000 t | 857 | 4880 | 246 | 172 | 4176 | 855 / 33 / 14 / 199 | 0.04 | 1 / 1 / 1 | 3.402.191 |
| youth | sporadic | 10 t | 8 | 34 | 31 | 0 | 3 | 7 / 5 / 0 / 5 | 0.71 | 15 / 14 / 15 | 5.193 |
| youth | sporadic | 25 t | 21 | 92 | 65 | 0 | 22 | 20 / 15 / 0 / 15 | 0.75 | 5 / 2 / 5 | 383.399 |
| youth | sporadic | 50 t | 42 | 217 | 74 | 0 | 125 | 41 / 19 / 0 / 24 | 0.46 | 1 / 1 / 1 | 817.125 |
| youth | sporadic | 100 t | 85 | 460 | 83 | 9 | 333 | 84 / 19 / 0 / 36 | 0.23 | 1 / 1 / 1 | 4.716.494 |
| youth | sporadic | 1000 t | 857 | 4831 | 221 | 147 | 4154 | 856 / 32 / 13 / 219 | 0.04 | 1 / 1 / 1 | 4.826.956 |
| talent | active | 10 t | 8 | 9 | 8 | 1 | 1 | 4 / 0 / 0 / 0 | 0.00 | 20 / 20 / 20 | 14 |
| talent | active | 25 t | 21 | 11 | 10 | 3 | 1 | 17 / 1 / 0 / 1 | 0.06 | 19 / 20 / 19 | 12 |
| talent | active | 50 t | 42 | 13 | 12 | 6 | 1 | 38 / 1 / 1 / 1 | 0.03 | 20 / 20 / 19 | 8 |
| talent | active | 100 t | 85 | 26 | 25 | 12 | 1 | 81 / 1 / 1 / 1 | 0.01 | 20 / 20 / 19 | 386 |
| talent | active | 1000 t | 857 | 195 | 194 | 122 | 1 | 853 / 1 / 1 / 1 | 0.00 | 20 / 20 / 19 | 424 |
| talent | sporadic | 10 t | 8 | 20 | 18 | 0 | 2 | 6 / 0 / 0 / 0 | 0.00 | 20 / 20 / 20 | 8.022 |
| talent | sporadic | 25 t | 21 | 28 | 26 | 6 | 2 | 19 / 0 / 0 / 0 | 0.00 | 20 / 20 / 20 | 7.910 |
| talent | sporadic | 50 t | 42 | 45 | 41 | 7 | 4 | 40 / 0 / 0 / 0 | 0.00 | 20 / 20 / 20 | 4.824 |
| talent | sporadic | 100 t | 85 | 95 | 83 | 18 | 11 | 83 / 0 / 0 / 0 | 0.00 | 20 / 20 / 20 | 113.743 |
| talent | sporadic | 1000 t | 857 | 1450 | 808 | 209 | 603 | 855 / 0 / 0 / 0 | 0.00 | 20 / 20 / 20 | 3.757.290 |
| elite | active | 10 t | 8 | 16 | 16 | 1 | 0 | 5 / 3 / 0 / 3 | 0.60 | 17 / 13 / 17 | 162 |
| elite | active | 25 t | 21 | 74 | 62 | 2 | 11 | 18 / 14 / 0 / 14 | 0.78 | 6 / 3 / 6 | 28.286 |
| elite | active | 50 t | 42 | 195 | 72 | 3 | 115 | 39 / 19 / 0 / 24 | 0.49 | 1 / 1 / 1 | 25.578 |
| elite | active | 100 t | 85 | 441 | 74 | 4 | 338 | 82 / 20 / 1 / 35 | 0.24 | 1 / 1 / 1 | 3.399.330 |
| elite | active | 1000 t | 857 | 4757 | 213 | 143 | 4180 | 854 / 30 / 11 / 193 | 0.04 | 1 / 1 / 1 | 3.402.195 |
| elite | sporadic | 10 t | 8 | 32 | 30 | 0 | 2 | 7 / 5 / 0 / 5 | 0.71 | 15 / 13 / 15 | 21.057 |
| elite | sporadic | 25 t | 21 | 88 | 62 | 1 | 24 | 20 / 13 / 0 / 13 | 0.65 | 7 / 3 / 7 | 1.904.792 |
| elite | sporadic | 50 t | 42 | 206 | 71 | 1 | 126 | 41 / 19 / 0 / 21 | 0.46 | 1 / 1 / 1 | 4.269.203 |
| elite | sporadic | 100 t | 85 | 445 | 72 | 2 | 352 | 84 / 19 / 0 / 28 | 0.23 | 1 / 1 / 1 | 4.715.401 |
| elite | sporadic | 1000 t | 857 | 4696 | 141 | 71 | 4213 | 856 / 25 / 6 / 172 | 0.03 | 1 / 1 / 1 | 4.826.409 |
| senior | active | 10 t | 8 | 11 | 11 | 1 | 0 | 4 / 3 / 0 / 3 | 0.75 | 17 / 16 / 17 | 9 |
| senior | active | 25 t | 21 | 64 | 58 | 1 | 5 | 17 / 13 / 0 / 13 | 0.76 | 7 / 3 / 7 | 2.140 |
| senior | active | 50 t | 42 | 200 | 69 | 2 | 124 | 38 / 19 / 0 / 22 | 0.50 | 1 / 1 / 1 | 12.631 |
| senior | active | 100 t | 85 | 477 | 79 | 12 | 374 | 81 / 20 / 1 / 36 | 0.25 | 1 / 2 / 1 | 2.426.965 |
| senior | active | 1000 t | 857 | 5447 | 194 | 110 | 4964 | 853 / 29 / 10 / 221 | 0.03 | 1 / 1 / 1 | 3.402.193 |
| senior | sporadic | 10 t | 8 | 28 | 25 | 1 | 3 | 7 / 7 / 0 / 7 | 1.00 | 13 / 11 / 13 | 50.015 |
| senior | sporadic | 25 t | 21 | 99 | 65 | 1 | 33 | 20 / 17 / 0 / 17 | 0.85 | 3 / 2 / 3 | 2.686.709 |
| senior | sporadic | 50 t | 42 | 234 | 69 | 1 | 155 | 41 / 19 / 0 / 24 | 0.46 | 1 / 1 / 1 | 4.239.204 |
| senior | sporadic | 100 t | 85 | 508 | 69 | 1 | 416 | 84 / 19 / 0 / 32 | 0.23 | 1 / 1 / 1 | 4.712.855 |
| senior | sporadic | 1000 t | 857 | 5459 | 216 | 155 | 4982 | 856 / 37 / 18 / 195 | 0.04 | 1 / 1 / 1 | 4.824.977 |
| commercial | active | 10 t | 8 | 10 | 10 | 1 | 0 | 4 / 4 / 0 / 4 | 1.00 | 16 / 16 / 16 | 26 |
| commercial | active | 25 t | 21 | 72 | 59 | 1 | 10 | 17 / 16 / 0 / 16 | 0.94 | 4 / 4 / 4 | 4.176 |
| commercial | active | 50 t | 42 | 204 | 67 | 2 | 131 | 38 / 20 / 1 / 23 | 0.53 | 1 / 1 / 1 | 15.187 |
| commercial | active | 100 t | 85 | 483 | 76 | 11 | 381 | 81 / 21 / 2 / 38 | 0.26 | 1 / 1 / 1 | 4.249.160 |
| commercial | active | 1000 t | 857 | 5513 | 196 | 131 | 5000 | 853 / 30 / 11 / 235 | 0.04 | 1 / 2 / 1 | 3.100.867 |
| commercial | sporadic | 10 t | 8 | 31 | 28 | 1 | 3 | 7 / 6 / 0 / 6 | 0.86 | 14 / 11 / 14 | 60.227 |
| commercial | sporadic | 25 t | 21 | 107 | 65 | 1 | 42 | 20 / 17 / 0 / 17 | 0.85 | 3 / 1 / 3 | 4.813.443 |
| commercial | sporadic | 50 t | 42 | 252 | 67 | 1 | 172 | 41 / 19 / 0 / 29 | 0.46 | 1 / 1 / 1 | 5.377.016 |
| commercial | sporadic | 100 t | 85 | 528 | 77 | 10 | 420 | 84 / 19 / 0 / 42 | 0.23 | 1 / 1 / 1 | 5.772.508 |
| commercial | sporadic | 1000 t | 857 | 5495 | 197 | 130 | 5011 | 856 / 28 / 9 / 227 | 0.03 | 1 / 1 / 1 | 5.842.716 |
| balanced | active | 10 t | 8 | 28 | 28 | 0 | 0 | 5 / 4 / 0 / 4 | 0.80 | 16 / 16 / 16 | 72 |
| balanced | active | 25 t | 21 | 72 | 66 | 1 | 3 | 18 / 14 / 0 / 14 | 0.78 | 6 / 6 / 6 | 901 |
| balanced | active | 50 t | 42 | 175 | 92 | 9 | 73 | 39 / 19 / 0 / 22 | 0.49 | 1 / 1 / 1 | 23.122 |
| balanced | active | 100 t | 85 | 390 | 108 | 23 | 253 | 82 / 21 / 2 / 34 | 0.26 | 1 / 3 / 1 | 1.734.460 |
| balanced | active | 1000 t | 857 | 4186 | 395 | 247 | 3325 | 854 / 28 / 9 / 211 | 0.03 | 1 / 2 / 1 | 2.430.231 |
| balanced | sporadic | 10 t | 8 | 42 | 41 | 1 | 0 | 7 / 6 / 0 / 6 | 0.86 | 14 / 13 / 14 | 8.304 |
| balanced | sporadic | 25 t | 21 | 99 | 78 | 3 | 18 | 20 / 16 / 0 / 16 | 0.80 | 4 / 2 / 4 | 394.731 |
| balanced | sporadic | 50 t | 42 | 214 | 93 | 8 | 100 | 41 / 19 / 0 / 26 | 0.46 | 1 / 1 / 1 | 797.203 |
| balanced | sporadic | 100 t | 85 | 464 | 121 | 33 | 293 | 84 / 19 / 0 / 41 | 0.23 | 1 / 2 / 1 | 3.371.901 |
| balanced | sporadic | 1000 t | 857 | 4941 | 361 | 251 | 4113 | 856 / 21 / 2 / 199 | 0.02 | 1 / 1 / 1 | 4.829.057 |

## 4. Mesterskaber og bedste division pr. afdeling efter 100 t og 1.000 t (aktiv, seed 0)

| Strategi | Tid | Children | Youth | Talent | Academy | Senior |
|---|---|---|---|---|---|---|
| youth | 100 t | 17 titler, bedst D1, 1200 kampe | 16 titler, bedst D1, 1186 kampe | 0 titler, bedst D10, 14 kampe | 402 titler, bedst D1, 7378 kampe | 35 titler, bedst D1, 1172 kampe |
| youth | 1000 t | 134 titler, bedst D1, 12000 kampe | 106 titler, bedst D1, 11986 kampe | 0 titler, bedst D10, 14 kampe | 4441 titler, bedst D1, 82978 kampe | 199 titler, bedst D1, 11972 kampe |
| talent | 100 t | 0 titler, bedst D5, 56 kampe | 0 titler, bedst D10, 42 kampe | 0 titler, bedst D10, 42 kampe | 25 titler, bedst D2, 1798 kampe | 1 titler, bedst D19, 1144 kampe |
| talent | 1000 t | 0 titler, bedst D5, 1106 kampe | 0 titler, bedst D10, 1204 kampe | 0 titler, bedst D10, 784 kampe | 194 titler, bedst D2, 22978 kampe | 1 titler, bedst D19, 11944 kampe |
| elite | 100 t | 1 titler, bedst D4, 28 kampe | 0 titler, bedst D10, 0 kampe | 15 titler, bedst D1, 1186 kampe | 390 titler, bedst D1, 7210 kampe | 35 titler, bedst D1, 1158 kampe |
| elite | 1000 t | 1 titler, bedst D4, 28 kampe | 0 titler, bedst D10, 0 kampe | 134 titler, bedst D1, 11986 kampe | 4429 titler, bedst D1, 82810 kampe | 193 titler, bedst D1, 11958 kampe |
| senior | 100 t | 3 titler, bedst D4, 140 kampe | 0 titler, bedst D10, 28 kampe | 2 titler, bedst D8, 42 kampe | 436 titler, bedst D1, 7962 kampe | 36 titler, bedst D1, 1144 kampe |
| senior | 1000 t | 3 titler, bedst D4, 154 kampe | 0 titler, bedst D10, 28 kampe | 2 titler, bedst D8, 42 kampe | 5221 titler, bedst D1, 94236 kampe | 221 titler, bedst D1, 11944 kampe |
| commercial | 100 t | 1 titler, bedst D4, 84 kampe | 0 titler, bedst D10, 14 kampe | 0 titler, bedst D10, 14 kampe | 444 titler, bedst D1, 8102 kampe | 38 titler, bedst D1, 1144 kampe |
| commercial | 1000 t | 1 titler, bedst D4, 98 kampe | 0 titler, bedst D10, 14 kampe | 0 titler, bedst D10, 14 kampe | 5277 titler, bedst D1, 94502 kampe | 235 titler, bedst D1, 11944 kampe |
| balanced | 100 t | 10 titler, bedst D1, 1200 kampe | 14 titler, bedst D1, 1186 kampe | 12 titler, bedst D1, 1186 kampe | 320 titler, bedst D1, 6318 kampe | 34 titler, bedst D1, 1158 kampe |
| balanced | 1000 t | 111 titler, bedst D1, 12000 kampe | 93 titler, bedst D1, 11986 kampe | 100 titler, bedst D1, 11986 kampe | 3671 titler, bedst D1, 73540 kampe | 211 titler, bedst D1, 11958 kampe |

## 5. Walkovers (forfeit) pr. strategi og afdeling

Andel = walkovers / klubbens ligakampe i afdelingen.

| Strategi | Profil | Tid | Children | Youth | Talent | Academy | Senior | I alt |
|---|---|---|---|---|---|---|---|---|
| youth | active | 10 t | 0 (0.0 %) | 0 (0.0 %) | 9 (64.3 %) | 0 (0.0 %) | 0 (0.0 %) | 9 (2.0 %) |
| youth | active | 100 t | 0 (0.0 %) | 0 (0.0 %) | 9 (64.3 %) | 0 (0.0 %) | 0 (0.0 %) | 9 (0.1 %) |
| youth | active | 1000 t | 0 (0.0 %) | 0 (0.0 %) | 9 (64.3 %) | 0 (0.0 %) | 0 (0.0 %) | 9 (0.0 %) |
| youth | sporadic | 10 t | 0 (0.0 %) | 0 (0.0 %) | 26 (61.9 %) | 0 (0.0 %) | 0 (0.0 %) | 26 (4.0 %) |
| youth | sporadic | 100 t | 0 (0.0 %) | 0 (0.0 %) | 26 (61.9 %) | 0 (0.0 %) | 0 (0.0 %) | 26 (0.2 %) |
| youth | sporadic | 1000 t | 0 (0.0 %) | 0 (0.0 %) | 26 (61.9 %) | 0 (0.0 %) | 0 (0.0 %) | 26 (0.0 %) |
| talent | active | 10 t | 11 (78.6 %) | 0 (–) | 0 (–) | 14 (8.6 %) | 0 (0.0 %) | 25 (10.4 %) |
| talent | active | 100 t | 52 (92.9 %) | 36 (85.7 %) | 39 (92.9 %) | 18 (1.0 %) | 0 (0.0 %) | 145 (4.7 %) |
| talent | active | 1000 t | 1041 (94.1 %) | 1079 (89.6 %) | 721 (92.0 %) | 322 (1.4 %) | 0 (0.0 %) | 3163 (8.3 %) |
| talent | sporadic | 10 t | 12 (85.7 %) | 11 (78.6 %) | 29 (69.0 %) | 44 (10.7 %) | 0 (0.0 %) | 96 (16.8 %) |
| talent | sporadic | 100 t | 777 (54.7 %) | 34 (81.0 %) | 322 (85.2 %) | 512 (10.7 %) | 0 (0.0 %) | 1645 (21.1 %) |
| talent | sporadic | 1000 t | 14143 (48.3 %) | 562 (97.9 %) | 1009 (93.6 %) | 7466 (10.6 %) | 0 (0.0 %) | 23180 (20.5 %) |
| elite | active | 10 t | 9 (32.1 %) | 0 (–) | 0 (0.0 %) | 0 (0.0 %) | 0 (0.0 %) | 9 (2.9 %) |
| elite | active | 100 t | 9 (32.1 %) | 0 (–) | 0 (0.0 %) | 0 (0.0 %) | 0 (0.0 %) | 9 (0.1 %) |
| elite | active | 1000 t | 9 (32.1 %) | 0 (–) | 0 (0.0 %) | 0 (0.0 %) | 0 (0.0 %) | 9 (0.0 %) |
| elite | sporadic | 10 t | 7 (50.0 %) | 0 (–) | 0 (0.0 %) | 0 (0.0 %) | 0 (0.0 %) | 7 (1.3 %) |
| elite | sporadic | 100 t | 21 (75.0 %) | 0 (–) | 0 (0.0 %) | 0 (0.0 %) | 0 (0.0 %) | 21 (0.2 %) |
| elite | sporadic | 1000 t | 35 (83.3 %) | 0 (–) | 0 (0.0 %) | 0 (0.0 %) | 0 (0.0 %) | 35 (0.0 %) |
| senior | active | 10 t | 16 (38.1 %) | 0 (–) | 7 (16.7 %) | 5 (4.7 %) | 0 (0.0 %) | 28 (11.0 %) |
| senior | active | 100 t | 52 (37.1 %) | 22 (78.6 %) | 7 (16.7 %) | 23 (0.3 %) | 0 (0.0 %) | 104 (1.1 %) |
| senior | active | 1000 t | 65 (42.2 %) | 22 (78.6 %) | 7 (16.7 %) | 73 (0.1 %) | 0 (0.0 %) | 167 (0.2 %) |
| senior | sporadic | 10 t | 48 (20.2 %) | 2 (4.8 %) | 0 (–) | 0 (0.0 %) | 0 (0.0 %) | 50 (8.3 %) |
| senior | sporadic | 100 t | 75 (28.2 %) | 2 (4.8 %) | 0 (–) | 0 (0.0 %) | 0 (0.0 %) | 77 (0.8 %) |
| senior | sporadic | 1000 t | 89 (31.8 %) | 2 (4.8 %) | 0 (–) | 0 (0.0 %) | 0 (0.0 %) | 91 (0.1 %) |
| commercial | active | 10 t | 22 (44.0 %) | 0 (–) | 12 (85.7 %) | 6 (6.5 %) | 0 (0.0 %) | 40 (18.2 %) |
| commercial | active | 100 t | 50 (59.5 %) | 7 (50.0 %) | 12 (85.7 %) | 6 (0.1 %) | 0 (0.0 %) | 75 (0.8 %) |
| commercial | active | 1000 t | 64 (65.3 %) | 7 (50.0 %) | 12 (85.7 %) | 6 (0.0 %) | 0 (0.0 %) | 89 (0.1 %) |
| commercial | sporadic | 10 t | 58 (37.7 %) | 12 (85.7 %) | 0 (–) | 0 (0.0 %) | 0 (0.0 %) | 70 (11.5 %) |
| commercial | sporadic | 100 t | 78 (37.1 %) | 12 (85.7 %) | 0 (–) | 0 (0.0 %) | 0 (0.0 %) | 90 (0.9 %) |
| commercial | sporadic | 1000 t | 92 (41.1 %) | 12 (85.7 %) | 0 (–) | 0 (0.0 %) | 0 (0.0 %) | 104 (0.1 %) |
| balanced | active | 10 t | 0 (0.0 %) | 0 (0.0 %) | 0 (0.0 %) | 0 (0.0 %) | 0 (0.0 %) | 0 (0.0 %) |
| balanced | active | 100 t | 0 (0.0 %) | 0 (0.0 %) | 0 (0.0 %) | 41 (0.6 %) | 0 (0.0 %) | 41 (0.4 %) |
| balanced | active | 1000 t | 0 (0.0 %) | 0 (0.0 %) | 0 (0.0 %) | 1080 (1.5 %) | 0 (0.0 %) | 1080 (0.9 %) |
| balanced | sporadic | 10 t | 27 (16.7 %) | 0 (0.0 %) | 0 (0.0 %) | 0 (0.0 %) | 0 (0.0 %) | 27 (3.7 %) |
| balanced | sporadic | 100 t | 27 (2.2 %) | 0 (0.0 %) | 0 (0.0 %) | 44 (0.6 %) | 0 (0.0 %) | 71 (0.6 %) |
| balanced | sporadic | 1000 t | 27 (0.2 %) | 0 (0.0 %) | 0 (0.0 %) | 118 (0.1 %) | 0 (0.0 %) | 145 (0.1 %) |

## 6. Regelvarianter efter 100 aktive timer (seed 0)

default = 8 hold/gruppe, 1 op/1 ned, maks. 1 klubhold pr. division (undtagen nederste), Senior forfeit. pause = Senior-kamp udsættes under 11 (nuværende regel). updown2 = 2 op/2 ned. allow = op til 4 klubhold pr. gruppe, ingen divisionsgrænse. cap2 = maks. 2. groups6 = 6 hold/gruppe (10 kampdage/sæson). lock = ingen oprykning af spiller midt i sæsonen, hvis et tilmeldt hold så kommer under format. tuned = anbefalet: juniorTop 3,6/4,8/6,0/7,2 og maks. 3 ligahold (A–C) pr. afdeling.

| Strategi | Regel | Sæsoner | Titler | Op | Ned | Blokeret | Derbys | Walkovers (andel) | Senior udsat | Senior op/sæson | Divisioner |
|---|---|---:|---:|---:|---:|---:|---:|---|---:|---:|---|
| youth | default | 85 | 470 | 97 | 23 | 332 | 0 | 9 (0.1 %) | 0 | 0.24 | C1 Y1 T– A1×7 S1 |
| youth | pause | 85 | 470 | 97 | 23 | 332 | 0 | 9 (0.1 %) | 0 | 0.24 | C1 Y1 T– A1×7 S1 |
| youth | updown2 | 85 | 461 | 111 | 38 | 357 | 0 | 9 (0.1 %) | 0 | 0.29 | C1 Y2 T– A1×7 S1 |
| youth | allow | 85 | 197 | 106 | 11 | 0 | 1102 | 9 (0.1 %) | 0 | 0.23 | C1 Y1 T– A1×7 S1 |
| youth | cap2 | 85 | 281 | 104 | 18 | 136 | 407 | 9 (0.1 %) | 0 | 0.23 | C1 Y1 T– A1×7 S1 |
| youth | groups6 | 120 | 661 | 129 | 54 | 470 | 0 | 1 (0.0 %) | 0 | 0.19 | C1 Y1 T– A1×7 S1 |
| youth | lock | 85 | 446 | 84 | 7 | 317 | 0 | 81 (0.8 %) | 0 | 0.23 | C1 Y1 T– A1×7 S1 |
| youth | tuned | 85 | 157 | 74 | 18 | 61 | 0 | 9 (0.1 %) | 0 | 0.23 | C1 Y1 T– A1×3 S1 |
| talent | default | 85 | 26 | 25 | 12 | 1 | 0 | 145 (4.7 %) | 0 | 0.01 | C– Y– T– A2×2 S20 |
| talent | pause | 85 | 26 | 25 | 12 | 1 | 0 | 145 (4.7 %) | 0 | 0.01 | C– Y– T– A2×2 S20 |
| talent | updown2 | 85 | 22 | 32 | 21 | 1 | 0 | 145 (4.7 %) | 0 | 0.00 | C– Y– T– A2×2 S20 |
| talent | allow | 85 | 22 | 22 | 9 | 0 | 2 | 145 (4.7 %) | 0 | 0.01 | C– Y– T– A2×2 S20 |
| talent | cap2 | 85 | 22 | 22 | 9 | 0 | 2 | 145 (4.7 %) | 0 | 0.01 | C– Y– T– A2×2 S20 |
| talent | groups6 | 120 | 34 | 34 | 21 | 0 | 0 | 159 (5.1 %) | 0 | 0.00 | C– Y– T– A3×2 S20 |
| talent | lock | 85 | 90 | 84 | 36 | 4 | 0 | 687 (8.5 %) | 0 | 0.05 | C4 Y5 T4 A2×3 S20 |
| talent | tuned | 85 | 21 | 20 | 9 | 1 | 0 | 145 (4.7 %) | 0 | 0.00 | C– Y– T– A3×2 S20 |
| elite | default | 85 | 441 | 74 | 4 | 338 | 0 | 9 (0.1 %) | 0 | 0.24 | C– Y– T1 A1×7 S1 |
| elite | pause | 85 | 441 | 74 | 4 | 338 | 0 | 9 (0.1 %) | 0 | 0.24 | C– Y– T1 A1×7 S1 |
| elite | updown2 | 85 | 420 | 101 | 31 | 340 | 0 | 9 (0.1 %) | 0 | 0.26 | C– Y– T1 A1×7 S1 |
| elite | allow | 85 | 177 | 113 | 22 | 0 | 972 | 9 (0.1 %) | 0 | 0.24 | C– Y– T1 A1×7 S1 |
| elite | cap2 | 85 | 271 | 87 | 5 | 143 | 392 | 9 (0.1 %) | 0 | 0.24 | C– Y– T1 A1×7 S1 |
| elite | groups6 | 120 | 632 | 92 | 22 | 475 | 0 | 33 (0.3 %) | 0 | 0.19 | C– Y– T1 A1×7 S1 |
| elite | lock | 85 | 451 | 81 | 9 | 335 | 0 | 304 (3.0 %) | 0 | 0.23 | C– Y– T1 A1×7 S1 |
| elite | tuned | 85 | 155 | 71 | 20 | 57 | 0 | 9 (0.2 %) | 0 | 0.23 | C– Y– T2 A1×3 S1 |
| senior | default | 85 | 477 | 79 | 12 | 374 | 0 | 104 (1.1 %) | 0 | 0.25 | C– Y– T– A1×8 S1 |
| senior | pause | 85 | 477 | 79 | 12 | 374 | 0 | 104 (1.1 %) | 0 | 0.25 | C– Y– T– A1×8 S1 |
| senior | updown2 | 85 | 464 | 87 | 20 | 406 | 0 | 104 (1.1 %) | 0 | 0.27 | C– Y– T– A1×8 S1 |
| senior | allow | 85 | 167 | 116 | 24 | 0 | 1059 | 104 (1.1 %) | 0 | 0.23 | C– Y– T– A1×8 S1 |
| senior | cap2 | 85 | 262 | 92 | 9 | 141 | 480 | 104 (1.1 %) | 0 | 0.25 | C– Y– T– A1×8 S1 |
| senior | groups6 | 120 | 673 | 99 | 23 | 524 | 0 | 77 (0.8 %) | 0 | 0.17 | C– Y– T– A1×8 S1 |
| senior | lock | 85 | 466 | 97 | 26 | 349 | 0 | 441 (4.6 %) | 0 | 0.23 | C– Y– T– A1×8 S1 |
| senior | tuned | 85 | 134 | 57 | 10 | 51 | 0 | 86 (1.9 %) | 0 | 0.23 | C– Y– T– A1×3 S1 |
| commercial | default | 85 | 483 | 76 | 11 | 381 | 0 | 75 (0.8 %) | 0 | 0.26 | C– Y– T– A1×8 S1 |
| commercial | pause | 85 | 483 | 76 | 11 | 381 | 0 | 75 (0.8 %) | 0 | 0.26 | C– Y– T– A1×8 S1 |
| commercial | updown2 | 85 | 475 | 89 | 24 | 400 | 0 | 75 (0.8 %) | 0 | 0.26 | C– Y– T– A1×8 S1 |
| commercial | allow | 85 | 176 | 112 | 20 | 0 | 1211 | 75 (0.8 %) | 0 | 0.23 | C– Y– T– A1×8 S1 |
| commercial | cap2 | 85 | 278 | 89 | 8 | 149 | 495 | 75 (0.8 %) | 0 | 0.25 | C– Y– T– A1×8 S1 |
| commercial | groups6 | 120 | 700 | 77 | 14 | 577 | 0 | 56 (0.6 %) | 0 | 0.17 | C– Y– T– A1×8 S1 |
| commercial | lock | 85 | 480 | 81 | 20 | 378 | 0 | 411 (4.2 %) | 0 | 0.23 | C– Y– T– A2×8 S1 |
| commercial | tuned | 85 | 142 | 63 | 18 | 58 | 0 | 75 (1.6 %) | 0 | 0.23 | C– Y– T– A1×3 S1 |
| balanced | default | 85 | 390 | 108 | 23 | 253 | 0 | 41 (0.4 %) | 0 | 0.26 | C1 Y3 T3 A1×6 S1 |
| balanced | pause | 85 | 390 | 108 | 23 | 253 | 0 | 41 (0.4 %) | 0 | 0.26 | C1 Y3 T3 A1×6 S1 |
| balanced | updown2 | 85 | 399 | 122 | 37 | 286 | 0 | 41 (0.4 %) | 0 | 0.24 | C2 Y3 T1 A1×6 S1 |
| balanced | allow | 85 | 214 | 132 | 21 | 0 | 771 | 41 (0.4 %) | 0 | 0.23 | C1 Y2 T1 A1×6 S1 |
| balanced | cap2 | 85 | 265 | 127 | 21 | 89 | 347 | 41 (0.4 %) | 0 | 0.24 | C1 Y1 T1 A1×6 S1 |
| balanced | groups6 | 120 | 605 | 133 | 42 | 389 | 0 | 74 (0.6 %) | 0 | 0.19 | C1 Y2 T1 A1×7 S1 |
| balanced | lock | 85 | 390 | 108 | 23 | 253 | 0 | 41 (0.4 %) | 0 | 0.26 | C1 Y3 T3 A1×6 S1 |
| balanced | tuned | 85 | 164 | 88 | 26 | 56 | 0 | 0 (0.0 %) | 0 | 0.23 | C1 Y3 T2 A1×3 S1 |

## 6b. Anbefalet tuning (tuned) mod default efter 100 t og 1.000 t

Titler pr. holdsæson = mesterskaber / (klubhold-sæsoner i ligaen). Blokeret = oprykningsplads uden oprykning pga. søskenderegel.

| Strategi | Profil | Regel | Tid | Holdsæsoner | Titler | Titler pr. holdsæson | Op | Ned | Blokeret | Walkovers | Divisioner |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| youth | active | default | 100 t | 782 | 470 | 0.60 | 97 | 23 | 332 | 9 | C1 Y1 T– A1×7 S1 |
| youth | active | default | 1000 t | 8496 | 4880 | 0.57 | 246 | 172 | 4176 | 9 | C1 Y1 T– A1×7 S1 |
| youth | active | tuned | 100 t | 495 | 157 | 0.32 | 74 | 18 | 61 | 9 | C1 Y1 T– A1×3 S1 |
| youth | active | tuned | 1000 t | 5124 | 1272 | 0.25 | 313 | 257 | 722 | 9 | C1 Y1 T– A1×3 S1 |
| youth | sporadic | default | 100 t | 787 | 460 | 0.58 | 83 | 9 | 333 | 26 | C1 Y1 T– A1×7 S1 |
| youth | sporadic | default | 1000 t | 8501 | 4831 | 0.57 | 221 | 147 | 4154 | 26 | C1 Y1 T– A1×7 S1 |
| youth | sporadic | tuned | 100 t | 509 | 168 | 0.33 | 79 | 23 | 59 | 26 | C1 Y1 T– A1×3 S1 |
| talent | active | default | 100 t | 220 | 26 | 0.12 | 25 | 12 | 1 | 145 | C– Y– T– A2×2 S20 |
| talent | active | default | 1000 t | 2715 | 195 | 0.07 | 194 | 122 | 1 | 3163 | C– Y– T– A2×2 S20 |
| talent | active | tuned | 100 t | 220 | 21 | 0.10 | 20 | 9 | 1 | 145 | C– Y– T– A3×2 S20 |
| talent | sporadic | default | 100 t | 557 | 95 | 0.17 | 83 | 18 | 11 | 1645 | C5×2 Y– T– A1×5 S20 |
| talent | sporadic | default | 1000 t | 8081 | 1450 | 0.18 | 808 | 209 | 603 | 23180 | C5×2 Y– T– A2×7 S20 |
| talent | sporadic | tuned | 100 t | 445 | 76 | 0.17 | 62 | 15 | 14 | 1004 | C5×2 Y– T– A2×3 S20 |
| elite | active | default | 100 t | 684 | 441 | 0.64 | 74 | 4 | 338 | 9 | C– Y– T1 A1×7 S1 |
| elite | active | default | 1000 t | 7627 | 4757 | 0.62 | 213 | 143 | 4180 | 9 | C– Y– T1 A1×7 S1 |
| elite | active | tuned | 100 t | 408 | 155 | 0.38 | 71 | 20 | 57 | 9 | C– Y– T2 A1×3 S1 |
| elite | sporadic | default | 100 t | 706 | 445 | 0.63 | 72 | 2 | 352 | 21 | C– Y– T1 A1×7 S1 |
| elite | sporadic | default | 1000 t | 7650 | 4696 | 0.61 | 141 | 71 | 4213 | 35 | C– Y– T1 A1×7 S1 |
| elite | sporadic | tuned | 100 t | 425 | 171 | 0.40 | 75 | 23 | 72 | 21 | C– Y– T1 A1×3 S1 |
| senior | active | default | 100 t | 665 | 477 | 0.72 | 79 | 12 | 374 | 104 | C– Y– T– A1×8 S1 |
| senior | active | default | 1000 t | 7600 | 5447 | 0.72 | 194 | 110 | 4964 | 167 | C– Y– T– A1×8 S1 |
| senior | active | tuned | 100 t | 331 | 134 | 0.41 | 57 | 10 | 51 | 86 | C– Y– T– A1×3 S1 |
| senior | sporadic | default | 100 t | 718 | 508 | 0.71 | 69 | 1 | 416 | 77 | C– Y– T– A1×8 S1 |
| senior | sporadic | default | 1000 t | 7662 | 5459 | 0.71 | 216 | 155 | 4982 | 91 | C– Y– T– A1×8 S1 |
| senior | sporadic | tuned | 100 t | 347 | 128 | 0.37 | 48 | 0 | 64 | 46 | C– Y– T– A1×3 S1 |
| commercial | active | default | 100 t | 668 | 483 | 0.72 | 76 | 11 | 381 | 75 | C– Y– T– A1×8 S1 |
| commercial | active | default | 1000 t | 7612 | 5513 | 0.72 | 196 | 131 | 5000 | 89 | C– Y– T– A1×8 S1 |
| commercial | active | tuned | 100 t | 326 | 142 | 0.44 | 63 | 18 | 58 | 75 | C– Y– T– A1×3 S1 |
| commercial | sporadic | default | 100 t | 723 | 528 | 0.73 | 77 | 10 | 420 | 90 | C– Y– T– A1×8 S1 |
| commercial | sporadic | default | 1000 t | 7667 | 5495 | 0.72 | 197 | 130 | 5011 | 104 | C– Y– T– A1×8 S1 |
| commercial | sporadic | tuned | 100 t | 348 | 135 | 0.39 | 49 | 7 | 69 | 61 | C– Y– T– A2×3 S1 |
| balanced | active | default | 100 t | 789 | 390 | 0.49 | 108 | 23 | 253 | 41 | C1 Y3 T3 A1×6 S1 |
| balanced | active | default | 1000 t | 8676 | 4186 | 0.48 | 395 | 247 | 3325 | 1080 | C1 Y1 T1 A1×6 S1 |
| balanced | active | tuned | 100 t | 570 | 164 | 0.29 | 88 | 26 | 56 | 0 | C1 Y3 T2 A1×3 S1 |
| balanced | active | tuned | 1000 t | 5970 | 1341 | 0.22 | 370 | 310 | 731 | 0 | C1 Y2 T2 A2×3 S1 |
| balanced | sporadic | default | 100 t | 851 | 464 | 0.55 | 121 | 33 | 293 | 71 | C2 Y1 T2 A1×7 S1 |
| balanced | sporadic | default | 1000 t | 9329 | 4941 | 0.53 | 361 | 251 | 4113 | 145 | C1 Y3 T1 A1×7 S1 |
| balanced | sporadic | tuned | 100 t | 592 | 203 | 0.34 | 105 | 47 | 62 | 27 | C2 Y3 T1 A2×3 S2 |

## 6d. Senior-modstanderløft (opponentMatch) – oprykningsfrekvens for Senior (aktiv, seed 0, tuned juniorværdier)

| Strategi | opponentMatch | Tid | Senior sæsoner / op / ned / mester | op pr. sæson | Senior div (proto / eng) |
|---|---:|---|---|---:|---|
| senior | 0.6 | 10 t | 4 / 3 / 0 / 3 | 0.75 | 17 / 16 |
| senior | 0.6 | 25 t | 17 / 16 / 0 / 16 | 0.94 | 4 / 3 |
| senior | 0.6 | 50 t | 38 / 19 / 0 / 27 | 0.50 | 1 / 1 |
| senior | 0.6 | 100 t | 81 / 19 / 0 / 39 | 0.23 | 1 / 2 |
| senior | 0.8 | 10 t | 4 / 3 / 0 / 3 | 0.75 | 17 / 16 |
| senior | 0.8 | 25 t | 17 / 13 / 0 / 13 | 0.76 | 7 / 3 |
| senior | 0.8 | 50 t | 38 / 19 / 0 / 20 | 0.50 | 1 / 1 |
| senior | 0.8 | 100 t | 81 / 19 / 0 / 34 | 0.23 | 1 / 2 |
| senior | 0.9 | 10 t | 4 / 1 / 0 / 1 | 0.25 | 19 / 16 |
| senior | 0.9 | 25 t | 17 / 1 / 0 / 1 | 0.06 | 19 / 3 |
| senior | 0.9 | 50 t | 38 / 5 / 0 / 5 | 0.13 | 15 / 1 |
| senior | 0.9 | 100 t | 81 / 13 / 2 / 13 | 0.16 | 9 / 2 |
| balanced | 0.6 | 10 t | 5 / 4 / 0 / 4 | 0.80 | 16 / 16 |
| balanced | 0.6 | 25 t | 18 / 12 / 0 / 12 | 0.67 | 8 / 6 |
| balanced | 0.6 | 50 t | 39 / 19 / 0 / 20 | 0.49 | 1 / 1 |
| balanced | 0.6 | 100 t | 82 / 19 / 0 / 33 | 0.23 | 1 / 3 |
| balanced | 0.8 | 10 t | 5 / 4 / 0 / 4 | 0.80 | 16 / 16 |
| balanced | 0.8 | 25 t | 18 / 10 / 0 / 10 | 0.56 | 10 / 6 |
| balanced | 0.8 | 50 t | 39 / 16 / 0 / 16 | 0.41 | 4 / 1 |
| balanced | 0.8 | 100 t | 82 / 19 / 0 / 25 | 0.23 | 1 / 3 |
| balanced | 0.9 | 10 t | 5 / 1 / 0 / 1 | 0.20 | 19 / 16 |
| balanced | 0.9 | 25 t | 18 / 5 / 0 / 5 | 0.28 | 15 / 6 |
| balanced | 0.9 | 50 t | 39 / 5 / 0 / 5 | 0.13 | 15 / 1 |
| balanced | 0.9 | 100 t | 82 / 12 / 1 / 12 | 0.15 | 9 / 3 |
| youth | 0.6 | 10 t | 6 / 6 / 0 / 6 | 1.00 | 14 / 12 |
| youth | 0.6 | 25 t | 19 / 18 / 0 / 18 | 0.95 | 2 / 1 |
| youth | 0.6 | 50 t | 40 / 19 / 0 / 20 | 0.47 | 1 / 1 |
| youth | 0.6 | 100 t | 83 / 19 / 0 / 31 | 0.23 | 1 / 1 |
| youth | 0.8 | 10 t | 6 / 2 / 0 / 2 | 0.33 | 18 / 12 |
| youth | 0.8 | 25 t | 19 / 10 / 0 / 10 | 0.53 | 10 / 1 |
| youth | 0.8 | 50 t | 40 / 15 / 0 / 15 | 0.38 | 5 / 1 |
| youth | 0.8 | 100 t | 83 / 19 / 1 / 31 | 0.23 | 2 / 1 |
| youth | 0.9 | 10 t | 6 / 2 / 0 / 2 | 0.33 | 18 / 12 |
| youth | 0.9 | 25 t | 19 / 5 / 0 / 5 | 0.26 | 15 / 1 |
| youth | 0.9 | 50 t | 40 / 8 / 1 / 8 | 0.20 | 13 / 1 |
| youth | 0.9 | 100 t | 83 / 15 / 2 / 15 | 0.18 | 7 / 1 |
| commercial | 0.6 | 10 t | 4 / 4 / 0 / 4 | 1.00 | 16 / 16 |
| commercial | 0.6 | 25 t | 17 / 16 / 0 / 16 | 0.94 | 4 / 4 |
| commercial | 0.6 | 50 t | 38 / 19 / 0 / 23 | 0.50 | 1 / 1 |
| commercial | 0.6 | 100 t | 81 / 19 / 0 / 38 | 0.23 | 1 / 1 |
| commercial | 0.8 | 10 t | 4 / 3 / 0 / 3 | 0.75 | 17 / 16 |
| commercial | 0.8 | 25 t | 17 / 8 / 0 / 8 | 0.47 | 12 / 4 |
| commercial | 0.8 | 50 t | 38 / 15 / 0 / 15 | 0.39 | 5 / 1 |
| commercial | 0.8 | 100 t | 81 / 19 / 0 / 28 | 0.23 | 1 / 1 |
| commercial | 0.9 | 10 t | 4 / 1 / 0 / 1 | 0.25 | 19 / 16 |
| commercial | 0.9 | 25 t | 17 / 3 / 0 / 3 | 0.18 | 17 / 4 |
| commercial | 0.9 | 50 t | 38 / 5 / 0 / 5 | 0.13 | 15 / 1 |
| commercial | 0.9 | 100 t | 81 / 15 / 3 / 15 | 0.19 | 8 / 1 |

## 6c. Senior under 11: forfeit mod pause (stresstest "lean": præcis 11 seniorer, sælger overskud)

| Regel | Tid | Senior-kampe spillet | Senior walkovers | Senior udsatte kampe | Senior sæsoner / op / ned | Senior-division (proto / eng) | Walkovers i alt pr. afdeling |
|---|---|---:|---:|---:|---|---|---|
| forfeit | 10 t | 64 | 0 | 0 | 4 / 3 / 0 | 17 / 17 | 16 / 0 / 3 / 7 / 0 |
| forfeit | 25 t | 244 | 5 | 0 | 17 / 11 / 0 | 9 / 7 | 113 / 43 / 21 / 7 / 5 |
| forfeit | 100 t | 1144 | 20 | 0 | 81 / 22 / 3 | 1 / 3 | 2383 / 814 / 600 / 986 / 20 |
| pause | 10 t | 64 | 0 | 0 | 4 / 3 / 0 | 17 / 17 | 16 / 0 / 3 / 7 / 0 |
| pause | 25 t | 239 | 0 | 5 | 17 / 11 / 0 | 9 / 7 | 113 / 43 / 21 / 7 / 0 |
| pause | 100 t | 1124 | 0 | 20 | 81 / 20 / 1 | 1 / 3 | 2383 / 814 / 600 / 986 / 0 |
| forfeit (tuned) | 10 t | 64 | 0 | 0 | 4 / 1 / 0 | 19 / 17 | 16 / 0 / 3 / 7 / 0 |
| forfeit (tuned) | 25 t | 244 | 5 | 0 | 17 / 11 / 0 | 9 / 7 | 16 / 43 / 21 / 7 / 5 |
| forfeit (tuned) | 100 t | 1144 | 20 | 0 | 81 / 20 / 2 | 2 / 3 | 77 / 385 / 329 / 569 / 20 |
| pause (tuned) | 10 t | 64 | 0 | 0 | 4 / 1 / 0 | 19 / 17 | 16 / 0 / 3 / 7 / 0 |
| pause (tuned) | 25 t | 239 | 0 | 5 | 17 / 11 / 0 | 9 / 7 | 16 / 43 / 21 / 7 / 0 |
| pause (tuned) | 100 t | 1124 | 0 | 20 | 81 / 20 / 2 | 2 / 3 | 77 / 385 / 329 / 569 / 0 |

## 7. Robusthed: seed 0/1/2 efter 25 t og 100 t (aktiv)

| Strategi | Tid | seed 0 | seed 1 | seed 2 |
|---|---|---|---|---|
| youth | 25 t | C1 Y1 T– A1×7 S4 · 94 titler | C1 Y1 T– A1×6 S4 · 87 titler | C1 Y1 T– A1×6 S2 · 81 titler |
| youth | 100 t | C1 Y1 T– A1×7 S1 · 470 titler | C1 Y1 T– A1×7 S1 · 439 titler | C1 Y1 T– A1×7 S2 · 442 titler |
| talent | 25 t | C– Y– T– A5 S19 · 11 titler | C– Y– T– A6×2 S20 · 13 titler | C– Y– T– A6×2 S20 · 10 titler |
| talent | 100 t | C– Y– T– A2×2 S20 · 26 titler | C– Y– T10 A2×2 S20 · 32 titler | C5 Y– T– A3×2 S20 · 29 titler |
| elite | 25 t | C– Y– T1 A1×6 S6 · 74 titler | C– Y– T1 A1×6 S5 · 73 titler | C– Y– T1 A1×6 S2 · 79 titler |
| elite | 100 t | C– Y– T1 A1×7 S1 · 441 titler | C– Y– T1 A1×7 S1 · 437 titler | C– Y– T1 A1×7 S1 · 443 titler |
| senior | 25 t | C– Y– T– A1×7 S7 · 64 titler | C– Y– T– A1×6 S6 · 65 titler | C– Y10 T– A1×6 S6 · 65 titler |
| senior | 100 t | C– Y– T– A1×8 S1 · 477 titler | C– Y– T– A1×7 S2 · 468 titler | C– Y– T– A1×8 S1 · 479 titler |
| commercial | 25 t | C– Y– T– A1×7 S4 · 72 titler | C– Y– T– A1×7 S5 · 73 titler | C– Y– T– A1×6 S5 · 71 titler |
| commercial | 100 t | C– Y– T– A1×8 S1 · 483 titler | C– Y– T– A1×8 S1 · 484 titler | C– Y– T– A1×8 S1 · 490 titler |
| balanced | 25 t | C1 Y1 T1 A1×5 S6 · 72 titler | C1 Y1 T1 A1×6 S6 · 80 titler | C1 Y1 T1 A1×5 S6 · 76 titler |
| balanced | 100 t | C1 Y3 T3 A1×6 S1 · 390 titler | C1 Y4 T3 A1×6 S1 · 417 titler | C1 Y2 T2 A1×6 S1 · 421 titler |

## 8. Målt kampdagspris i de lange kørsler (playMatchday, uden engine)

| Strategi | Profil | Tid | gns. ms/kampdag i vinduet | maks ms | snapshot ms | klubkampe på én kampdag (maks) | grupper | league-state JSON |
|---|---|---|---:|---:|---:|---:|---:|---:|
| youth | active | 10 t | 0.846 | 11.45 | 0.133 | 6 | 6 | 21.1 KB |
| youth | active | 100 t | 0.383 | 19.84 | 0.216 | 10 | 10 | 37.5 KB |
| youth | active | 1000 t | 0.192 | 112.36 | 0.133 | 10 | 10 | 37.8 KB |
| talent | active | 10 t | 1.034 | 54.09 | 0.054 | 3 | 2 | 14.0 KB |
| talent | active | 100 t | 0.324 | 40.16 | 0.280 | 5 | 3 | 18.4 KB |
| talent | active | 1000 t | 0.128 | 20.11 | 0.078 | 6 | 3 | 21.1 KB |
| elite | active | 10 t | 0.257 | 7.73 | 0.058 | 6 | 4 | 17.4 KB |
| elite | active | 100 t | 0.404 | 108.41 | 0.149 | 10 | 9 | 35.2 KB |
| elite | active | 1000 t | 0.194 | 36.12 | 0.088 | 10 | 9 | 35.3 KB |
| senior | active | 10 t | 0.660 | 23.36 | 0.162 | 4 | 2 | 13.2 KB |
| senior | active | 100 t | 0.261 | 20.42 | 0.270 | 10 | 9 | 35.5 KB |
| senior | active | 1000 t | 0.248 | 116.18 | 0.138 | 10 | 9 | 35.7 KB |
| commercial | active | 10 t | 0.297 | 4.65 | 0.123 | 4 | 3 | 15.2 KB |
| commercial | active | 100 t | 0.366 | 32.34 | 0.230 | 10 | 9 | 34.9 KB |
| commercial | active | 1000 t | 0.171 | 168.60 | 0.071 | 10 | 9 | 35.1 KB |
| balanced | active | 10 t | 0.281 | 5.66 | 0.201 | 5 | 5 | 18.6 KB |
| balanced | active | 100 t | 0.580 | 232.25 | 0.098 | 11 | 10 | 37.7 KB |
| balanced | active | 1000 t | 0.145 | 19.67 | 0.074 | 11 | 10 | 38.3 KB |

Wall-clock pr. kørsel: 996 s maks.
