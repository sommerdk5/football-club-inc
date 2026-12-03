# R3 – simuleringstabeller (rigtig økonomimotor + forskningskopi af ligaprototypen)

Alle regler bygger på TL-anbefalingen: tuned stige (3,6/4,8/6,0/7,2), 6 hold pr. gruppe (10 kampdage = 50 min), 2 op fra bunddivisionen, ellers 1/1. Senior: forfeit, opponentMatch 0,6 (prototypens default). Strategibots = `engine-lib.ts` uændret.

## Regler

| Kode | Beskrivelse |
|---|---|
| cap3 | G5 (foreløbig): A–C i stigen, D+ træningstrupper uden kampe |
| nocap | Intet loft: alle hold i stigen, reserveregel (1 pr. division over bunden) |
| par | (b) Parallelle grupper overalt: ubegrænset antal egne hold pr. division, aldrig samme gruppe |
| div2 | (b) Højst 2 egne hold pr. division over bunden, hver sin gruppe |
| devbottom | (a, naiv) A–C i stigen, D+ i parallelle bundgrupper uden oprykning |
| dev | (a) A–C i stigen, D+ i Development League (matchet modstand, ingen oprykning) |
| devff | (a)+ som dev, men holdfordeling "format først" |
| dev2ff | (a)+ A–B i stigen, C+ i Development League, "format først" |
| par3dev | (a)+(b) A–C i stigen i parallelle grupper (ingen blokering), D+ i Development League, "format først" |
| par3devt1 | som par3dev, men højst 1 eget hold pr. afdeling i Division 1 (unik mester; blokering kun D2→D1) |
| cap3ff | G5 med "format først" (kontrol: effekt af fordelingen alene) |

## 1. Sammenfatning, 100 t, aktiv, seed 0

Interval over de 6 strategier (min–maks). Blokeret og titler er pr. 100 t, da kørslerne er 100 t.

| Regel | Titler/hs stige | Titler/hs dev | B+-titler i stigen | Dev-titler | Blokeret | W/O i alt | W/O-andel | Rækker rå maks | Sammenfoldet maks | Finale maks (sammenfoldet) |
|---|---|---|---|---|---|---|---|---|---|---|
| cap3 | 0.10–0.48 | – | 11–132 | 0 | 0–108 | 0–159 | 0.0–5.1 % | 5–7 | 5–7 | 5–7 |
| nocap | 0.10–0.73 | – | 11–601 | 0 | 0–511 | 1–159 | 0.0–5.1 % | 5–11 | 5–11 | 5–11 |
| par | 0.10–0.25 | – | 11–158 | 0 | 0 | 1–159 | 0.0–5.1 % | 5–11 | 5–10 | 5–10 |
| div2 | 0.10–0.49 | – | 11–378 | 0 | 0–274 | 1–159 | 0.0–5.1 % | 5–11 | 5–11 | 5–11 |
| devbottom | 0.10–0.46 | 0.97–1.00 | 11–124 | 0–481 | 0–95 | 1–159 | 0.0–5.1 % | 5–11 | 5–8 | 5–8 |
| dev | 0.10–0.47 | 0.11–0.13 | 11–126 | 0–57 | 0–111 | 1–159 | 0.0–5.1 % | 5–11 | 5–8 | 5–8 |
| devff | 0.14–0.44 | 0.09–0.12 | 36–225 | 0–55 | 8–176 | 0–164 | 0.0–3.8 % | 7–12 | 5–10 | 5–10 |
| dev2ff | 0.13–0.37 | 0.09–0.17 | 24–138 | 10–78 | 13–103 | 0–164 | 0.0–3.8 % | 7–12 | 5–9 | 5–9 |
| par3dev | 0.11–0.29 | 0.09–0.13 | 28–98 | 0–60 | 0 | 0–164 | 0.0–3.8 % | 7–12 | 5–10 | 5–10 |
| par3devt1 | 0.11–0.34 | 0.07–0.13 | 28–146 | 0–64 | 0–119 | 0–164 | 0.0–3.8 % | 7–12 | 5–10 | 5–10 |
| cap3ff | 0.14–0.44 | – | 36–224 | 0 | 8–166 | 0–164 | 0.0–3.8 % | 6–9 | 5–9 | 5–9 |

## 2. Robusthed, 100 t, aktiv, seed 1

Interval over de 6 strategier (min–maks). Blokeret og titler er pr. 100 t, da kørslerne er 100 t.

| Regel | Titler/hs stige | Titler/hs dev | B+-titler i stigen | Dev-titler | Blokeret | W/O i alt | W/O-andel | Rækker rå maks | Sammenfoldet maks | Finale maks (sammenfoldet) |
|---|---|---|---|---|---|---|---|---|---|---|
| cap3 | 0.33–0.45 | – | 116–122 | 0 | 89–96 | 0–51 | 0.0–1.1 % | 6–7 | 6–7 | 6–7 |
| devff | 0.35–0.44 | 0.13–0.13 | 117–205 | 38–60 | 91–160 | 0–69 | 0.0–0.7 % | 10–12 | 9–10 | 9–10 |
| par3dev | 0.13–0.29 | 0.11–0.13 | 37–105 | 0–61 | 0 | 0–381 | 0.0–8.0 % | 8–12 | 5–10 | 5–10 |

## 3. Sporadisk (4×15 min/dag), 100 aktive t, seed 0 (balanced, talent, senior)

Interval over de 6 strategier (min–maks). Blokeret og titler er pr. 100 t, da kørslerne er 100 t.

| Regel | Titler/hs stige | Titler/hs dev | B+-titler i stigen | Dev-titler | Blokeret | W/O i alt | W/O-andel | Rækker rå maks | Sammenfoldet maks | Finale maks (sammenfoldet) |
|---|---|---|---|---|---|---|---|---|---|---|
| cap3 | 0.20–0.33 | – | 92–124 | 0 | 21–91 | 23–912 | 0.3–15.1 % | 8–10 | 8 | 8 |
| devff | 0.19–0.39 | 0.11–0.13 | 98–361 | 42–59 | 52–289 | 0–1741 | 0.0–17.7 % | 16–20 | 11–13 | 9–13 |
| par3dev | 0.12–0.26 | 0.09–0.14 | 52–132 | 36–76 | 0 | 0–1741 | 0.0–17.7 % | 11–20 | 9–12 | 9–12 |

## 4. Detaljer, 100 t, aktiv, seed 0

Titler/hs = titler pr. holdsæson (stige inkl. Senior / Development). "A/BC/dev" = titler for A-hold+Senior / B–C(+) i stigen / Development-grupper. W/O = tabte walkovers (andel af klubbens ligakampe). Rækker = linjer i kampdagslisten: rå / sammenfoldet (gns · p95 · maks) og maks. sammenfoldet på en sæsonfinale-kampdag. Hold-pladser = `g.teams` (motorens auto-hold).

| Regel | Strategi | Hold-pladser | Spillede (stige/dev) | Titler/hs stige | Titler/hs dev | A / BC / dev | Blokeret | W/O stige/dev (andel) | Rækker rå gns/maks | Sammenfoldet gns·p95·maks | Finale maks | µs/kampdag (i kørsel) | State KB | Divisioner |
|---|---|---|---|---:|---:|---|---:|---|---|---|---:|---:|---:|---|
| cap3 | youth | C2 Y2 T3 A8 | 6/0 | 0.35 | – | 129 / 117 / 0 | 90 | 1/0 (0.0 %) | 5.83 / 6 | 4.99 · 6 · 6 | 6 | 329 | 25.6 | C1 Y1 T– A1×3 S1 |
| cap3 | talent | C3 Y2 T3 A3 | 3/0 | 0.10 | – | 20 / 11 / 0 | 0 | 159/0 (5.1 %) | 2.72 / 5 | 2.72 · 4 · 5 | 5 | 178 | 17.6 | C– Y– T– A4×2 S20 |
| cap3 | elite | C3 Y1 T2 A8 | 5/0 | 0.38 | – | 101 / 119 / 0 | 84 | 24/0 (0.4 %) | 4.82 / 6 | 4 · 5 · 6 | 6 | 152 | 23.3 | C– Y– T1 A2×3 S2 |
| cap3 | senior | C3 Y2 T1 A8 | 4/0 | 0.48 | – | 91 / 132 / 0 | 108 | 60/0 (1.3 %) | 3.92 / 7 | 3.13 · 4 · 7 | 7 | 291 | 21.9 | C– Y– T– A2×3 S1 |
| cap3 | commercial | C3 Y1 T1 A8 | 4/0 | 0.43 | – | 71 / 125 / 0 | 96 | 56/0 (1.2 %) | 3.86 / 6 | 3.05 · 4 · 5 | 5 | 247 | 21.3 | C– Y– T– A2×3 S2 |
| cap3 | balanced | C2 Y2 T2 A7 | 7/0 | 0.30 | – | 128 / 113 / 0 | 87 | 0/0 (0.0 %) | 6.77 / 7 | 5.96 · 7 · 7 | 7 | 350 | 26.9 | C1 Y2 T2 A1×3 S1 |
| nocap | youth | C2 Y2 T3 A8 | 10/0 | 0.58 | – | 127 / 507 / 0 | 449 | 1/0 (0.0 %) | 9.24 / 10 | 5.33 · 10 · 10 | 10 | 464 | 34.2 | C1 Y1 T– A1×7 S2 |
| nocap | talent | C3 Y2 T3 A3 | 3/0 | 0.10 | – | 20 / 11 / 0 | 0 | 159/0 (5.1 %) | 2.72 / 5 | 2.72 · 4 · 5 | 5 | 212 | 17.6 | C– Y– T– A4×2 S20 |
| nocap | elite | C3 Y1 T2 A8 | 9/0 | 0.63 | – | 113 / 503 / 0 | 420 | 33/0 (0.3 %) | 8.18 / 10 | 4.34 · 9 · 10 | 10 | 313 | 31.8 | C– Y– T1 A1×7 S1 |
| nocap | senior | C3 Y2 T1 A8 | 9/0 | 0.71 | – | 104 / 556 / 0 | 474 | 77/0 (0.8 %) | 7.85 / 10 | 3.52 · 8 · 9 | 9 | 334 | 32.3 | C– Y– T– A1×8 S1 |
| nocap | commercial | C3 Y1 T1 A8 | 9/0 | 0.73 | – | 83 / 601 / 0 | 511 | 56/0 (0.6 %) | 7.89 / 10 | 3.45 · 9 · 9 | 9 | 208 | 31.8 | C– Y– T– A2×8 S2 |
| nocap | balanced | C2 Y2 T2 A7 | 11/0 | 0.49 | – | 128 / 430 / 0 | 347 | 74/0 (0.6 %) | 9.79 / 11 | 6.3 · 10 · 11 | 11 | 305 | 35.4 | C2 Y1 T1 A2×7 S1 |
| par | youth | C2 Y2 T3 A8 | 10/0 | 0.23 | – | 114 / 134 / 0 | 0 | 1/0 (0.0 %) | 9.24 / 10 | 5.07 · 6 · 10 | 10 | 195 | 33.0 | C1 Y2 T– A1×7 S2 |
| par | talent | C3 Y2 T3 A3 | 3/0 | 0.10 | – | 20 / 11 / 0 | 0 | 159/0 (5.1 %) | 2.72 / 5 | 2.72 · 4 · 5 | 5 | 126 | 17.6 | C– Y– T– A4×2 S20 |
| par | elite | C3 Y1 T2 A8 | 9/0 | 0.24 | – | 104 / 133 / 0 | 0 | 33/0 (0.3 %) | 8.18 / 10 | 4.08 · 5 · 9 | 9 | 409 | 30.7 | C– Y– T1 A1×7 S1 |
| par | senior | C3 Y2 T1 A8 | 9/0 | 0.25 | – | 76 / 158 / 0 | 0 | 77/0 (0.8 %) | 7.85 / 10 | 3.24 · 5 · 8 | 8 | 167 | 31.3 | C– Y– T– A1×8 S1 |
| par | commercial | C3 Y1 T1 A8 | 9/0 | 0.24 | – | 77 / 152 / 0 | 0 | 56/0 (0.6 %) | 7.89 / 10 | 3.15 · 5 · 8 | 8 | 133 | 30.3 | C– Y– T– A1×8 S1 |
| par | balanced | C2 Y2 T2 A7 | 11/0 | 0.24 | – | 138 / 138 / 0 | 0 | 74/0 (0.6 %) | 9.79 / 11 | 6.09 · 8 · 10 | 10 | 271 | 34.4 | C1 Y2 T2 A1×7 S1 |
| div2 | youth | C2 Y2 T3 A8 | 10/0 | 0.38 | – | 116 / 302 / 0 | 212 | 1/0 (0.0 %) | 9.24 / 10 | 5.19 · 8 · 10 | 10 | 189 | 33.9 | C1 Y1 T– A1×7 S1 |
| div2 | talent | C3 Y2 T3 A3 | 3/0 | 0.10 | – | 20 / 11 / 0 | 0 | 159/0 (5.1 %) | 2.72 / 5 | 2.72 · 4 · 5 | 5 | 162 | 17.6 | C– Y– T– A4×2 S20 |
| div2 | elite | C3 Y1 T2 A8 | 9/0 | 0.44 | – | 115 / 316 / 0 | 222 | 33/0 (0.3 %) | 8.18 / 10 | 4.23 · 7 · 9 | 9 | 268 | 31.8 | C– Y– T1 A1×7 S1 |
| div2 | senior | C3 Y2 T1 A8 | 9/0 | 0.49 | – | 90 / 366 / 0 | 268 | 77/0 (0.8 %) | 7.85 / 10 | 3.39 · 7 · 9 | 9 | 233 | 32.1 | C– Y– T– A1×8 S1 |
| div2 | commercial | C3 Y1 T1 A8 | 9/0 | 0.48 | – | 73 / 378 / 0 | 274 | 56/0 (0.6 %) | 7.89 / 10 | 3.3 · 7 · 9 | 9 | 358 | 31.5 | C– Y– T– A1×8 S1 |
| div2 | balanced | C2 Y2 T2 A7 | 11/0 | 0.35 | – | 144 / 253 / 0 | 154 | 74/0 (0.6 %) | 9.79 / 11 | 6.19 · 9 · 11 | 11 | 259 | 35.2 | C1 Y3 T1 A1×7 S2 |
| devbottom | youth | C2 Y2 T3 A8 | 6/4 | 0.34 | 1.00 | 117 / 119 / 405 | 88 | 1/0 (0.0 %) | 9.24 / 10 | 5.03 · 6 · 7 | 7 | 464 | 31.5 | C1 Y2 T– A1×3+4dev S1 |
| devbottom | talent | C3 Y2 T3 A3 | 3/0 | 0.10 | – | 20 / 11 / 0 | 0 | 159/0 (5.1 %) | 2.72 / 5 | 2.72 · 4 · 5 | 5 | 205 | 17.6 | C– Y– T– A4×2 S20 |
| devbottom | elite | C3 Y1 T2 A8 | 5/4 | 0.37 | 1.00 | 114 / 100 / 397 | 90 | 24/9 (0.3 %) | 8.18 / 10 | 4.03 · 5 · 7 | 7 | 269 | 29.2 | C– Y– T1 A1×3+4dev S1 |
| devbottom | senior | C3 Y2 T1 A8 | 4/5 | 0.46 | 1.00 | 95 / 116 / 464 | 95 | 60/17 (0.8 %) | 7.85 / 10 | 3.17 · 5 · 8 | 8 | 322 | 29.0 | C– Y– T– A1×3+5dev S1 |
| devbottom | commercial | C3 Y1 T1 A8 | 4/5 | 0.41 | 1.00 | 81 / 107 / 481 | 77 | 56/0 (0.6 %) | 7.89 / 10 | 3.07 · 4 · 6 | 6 | 372 | 28.6 | C– Y– T– A1×3+5dev S1 |
| devbottom | balanced | C2 Y2 T2 A7 | 7/4 | 0.33 | 0.97 | 144 / 124 / 328 | 92 | 0/74 (0.6 %) | 9.79 / 11 | 5.99 · 7 · 8 | 8 | 364 | 32.6 | C1 Y1 T1 A1×3+4dev S1 |
| dev | youth | C2 Y2 T3 A8 | 6/4 | 0.35 | 0.12 | 119 / 123 / 48 | 97 | 1/0 (0.0 %) | 9.24 / 10 | 5.03 · 6 · 7 | 7 | 332 | 31.4 | C1 Y2 T– A1×3+4dev S1 |
| dev | talent | C3 Y2 T3 A3 | 3/0 | 0.10 | – | 20 / 11 / 0 | 0 | 159/0 (5.1 %) | 2.72 / 5 | 2.72 · 4 · 5 | 5 | 173 | 17.6 | C– Y– T– A4×2 S20 |
| dev | elite | C3 Y1 T2 A8 | 5/4 | 0.36 | 0.13 | 103 / 106 / 50 | 82 | 24/9 (0.3 %) | 8.18 / 10 | 4.02 · 5 · 6 | 6 | 366 | 28.8 | C– Y– T2 A1×3+4dev S1 |
| dev | senior | C3 Y2 T1 A8 | 4/5 | 0.47 | 0.11 | 98 / 119 / 50 | 93 | 60/17 (0.8 %) | 7.85 / 10 | 3.17 · 5 · 8 | 8 | 332 | 28.7 | C– Y– T– A1×3+5dev S1 |
| dev | commercial | C3 Y1 T1 A8 | 4/5 | 0.46 | 0.12 | 86 / 123 / 57 | 103 | 56/0 (0.6 %) | 7.89 / 10 | 3.09 · 4 · 6 | 6 | 218 | 28.1 | C– Y– T– A1×3+5dev S1 |
| dev | balanced | C2 Y2 T2 A7 | 7/4 | 0.35 | 0.11 | 157 / 126 / 36 | 111 | 0/74 (0.6 %) | 9.79 / 11 | 5.99 · 7 · 8 | 8 | 191 | 32.5 | C2 Y2 T2 A2×3+4dev S1 |
| devff | youth | C2 Y2 T2 A7 | 8/4 | 0.38 | 0.10 | 123 / 225 / 41 | 169 | 5/0 (0.0 %) | 11.14 / 12 | 6.98 · 8 · 9 | 9 | 526 | 34.7 | C2×2 Y2×2 T– A1×3+4dev S1 |
| devff | talent | C3 Y2 T3 A3 | 4/0 | 0.14 | – | 23 / 36 / 0 | 8 | 164/0 (3.8 %) | 3.72 / 7 | 3.24 · 4 · 5 | 5 | 165 | 19.9 | C– Y– T– A4×3 S20 |
| devff | elite | C3 Y1 T3 A7 | 7/4 | 0.41 | 0.12 | 107 / 223 / 47 | 176 | 20/0 (0.2 %) | 9.92 / 12 | 5.08 · 7 · 8 | 8 | 192 | 33.1 | C– Y– T2×3 A1×3+4dev S1 |
| devff | senior | C3 Y2 T1 A8 | 4/5 | 0.41 | 0.11 | 91 / 103 / 55 | 73 | 90/0 (0.9 %) | 8.09 / 10 | 3.24 · 5 · 9 | 9 | 369 | 28.7 | C– Y– T– A1×3+5dev S1 |
| devff | commercial | C3 Y1 T1 A8 | 4/5 | 0.44 | 0.11 | 79 / 123 / 54 | 84 | 64/0 (0.7 %) | 8.07 / 10 | 3.14 · 4 · 6 | 6 | 276 | 28.1 | C– Y– T– A1×3+5dev S1 |
| devff | balanced | C2 Y2 T2 A6 | 9/3 | 0.34 | 0.09 | 152 / 200 / 26 | 151 | 0/0 (0.0 %) | 11.25 / 12 | 7.96 · 9 · 10 | 10 | 441 | 34.6 | C1×2 Y1×2 T2 A1×3+3dev S1 |
| dev2ff | youth | C2 Y2 T2 A7 | 7/5 | 0.32 | 0.09 | 126 / 138 / 47 | 103 | 5/0 (0.0 %) | 11.14 / 12 | 6.91 · 7 · 8 | 8 | 456 | 33.7 | C1×2 Y1×2 T– A1×2+5dev S1 |
| dev2ff | talent | C3 Y2 T3 A3 | 3/1 | 0.13 | 0.17 | 25 / 24 / 10 | 13 | 150/14 (3.8 %) | 3.72 / 7 | 3.21 · 4 · 6 | 6 | 322 | 19.0 | C– Y– T– A4×2+1dev S20 |
| dev2ff | elite | C3 Y1 T3 A7 | 5/6 | 0.31 | 0.10 | 96 / 82 / 57 | 57 | 11/9 (0.2 %) | 9.92 / 12 | 4.99 · 6 · 7 | 7 | 342 | 31.6 | C– Y– T2×2+1dev A1×2+5dev S1 |
| dev2ff | senior | C3 Y2 T1 A8 | 3/6 | 0.36 | 0.11 | 84 / 49 / 64 | 31 | 78/12 (0.9 %) | 8.09 / 10 | 3.19 · 5 · 8 | 8 | 210 | 27.8 | C– Y– T– A1×2+6dev S1 |
| dev2ff | commercial | C3 Y1 T1 A8 | 3/6 | 0.37 | 0.13 | 82 / 50 / 78 | 30 | 55/9 (0.7 %) | 8.07 / 10 | 3.07 · 4 · 5 | 5 | 347 | 27.1 | C– Y– T– A1×2+6dev S1 |
| dev2ff | balanced | C2 Y2 T2 A6 | 8/4 | 0.30 | 0.11 | 157 / 125 / 43 | 98 | 0/0 (0.0 %) | 11.25 / 12 | 7.89 · 8 · 9 | 9 | 351 | 33.8 | C1×2 Y1×2 T1 A1×2+4dev S2 |
| par3dev | youth | C2 Y2 T2 A7 | 8/4 | 0.23 | 0.09 | 120 / 94 / 34 | 0 | 5/0 (0.0 %) | 11.14 / 12 | 6.93 · 8 · 9 | 9 | 178 | 33.8 | C1×2 Y1×2 T– A1×3+4dev S1 |
| par3dev | talent | C3 Y2 T3 A3 | 4/0 | 0.11 | – | 21 / 28 / 0 | 0 | 164/0 (3.8 %) | 3.72 / 7 | 3.23 · 4 · 5 | 5 | 67 | 19.8 | C– Y– T– A4×3 S20 |
| par3dev | elite | C3 Y1 T3 A7 | 7/4 | 0.25 | 0.13 | 100 / 98 / 49 | 0 | 20/0 (0.2 %) | 9.92 / 12 | 5 · 6 · 8 | 8 | 134 | 32.2 | C– Y– T1×3 A1×3+4dev S1 |
| par3dev | senior | C3 Y2 T1 A8 | 4/5 | 0.29 | 0.12 | 84 / 51 / 60 | 0 | 90/0 (0.9 %) | 8.09 / 10 | 3.21 · 5 · 10 | 10 | 132 | 28.1 | C– Y– T– A1×3+5dev S1 |
| par3dev | commercial | C3 Y1 T1 A8 | 4/5 | 0.27 | 0.11 | 77 / 48 / 54 | 0 | 64/0 (0.7 %) | 8.07 / 10 | 3.08 · 4 · 6 | 6 | 133 | 27.4 | C– Y– T– A1×3+5dev S1 |
| par3dev | balanced | C2 Y2 T2 A6 | 9/3 | 0.21 | 0.12 | 132 / 84 / 37 | 0 | 0/0 (0.0 %) | 11.25 / 12 | 7.9 · 8 · 10 | 10 | 128 | 33.9 | C1×2 Y1×2 T1 A1×3+3dev S1 |
| par3devt1 | youth | C2 Y2 T2 A7 | 8/4 | 0.30 | 0.12 | 132 / 146 / 48 | 119 | 5/0 (0.0 %) | 11.14 / 12 | 6.93 · 8 · 9 | 9 | 252 | 34.7 | C1×2 Y1×2 T– A1×3+4dev S1 |
| par3devt1 | talent | C3 Y2 T3 A3 | 4/0 | 0.11 | – | 21 / 28 / 0 | 0 | 164/0 (3.8 %) | 3.72 / 7 | 3.23 · 4 · 5 | 5 | 93 | 19.8 | C– Y– T– A4×3 S20 |
| par3devt1 | elite | C3 Y1 T3 A7 | 7/4 | 0.29 | 0.13 | 102 / 131 / 48 | 93 | 20/0 (0.2 %) | 9.92 / 12 | 5.01 · 6 · 8 | 8 | 219 | 33.0 | C– Y– T1×3 A1×3+4dev S1 |
| par3devt1 | senior | C3 Y2 T1 A8 | 4/5 | 0.34 | 0.09 | 99 / 64 / 43 | 56 | 90/0 (0.9 %) | 8.09 / 10 | 3.23 · 5 · 10 | 10 | 230 | 28.3 | C– Y– T– A1×3+5dev S2 |
| par3devt1 | commercial | C3 Y1 T1 A8 | 4/5 | 0.30 | 0.13 | 76 / 65 / 64 | 43 | 64/0 (0.7 %) | 8.07 / 10 | 3.09 · 4 · 6 | 6 | 166 | 28.1 | C– Y– T– A1×3+5dev S1 |
| par3devt1 | balanced | C2 Y2 T2 A6 | 9/3 | 0.29 | 0.07 | 172 / 130 / 22 | 111 | 0/0 (0.0 %) | 11.25 / 12 | 7.92 · 9 · 10 | 10 | 243 | 34.6 | C1×2 Y1×2 T2 A1×3+3dev S1 |
| cap3ff | youth | C2 Y2 T2 A7 | 8/0 | 0.36 | – | 132 / 199 / 0 | 147 | 5/0 (0.1 %) | 7.78 / 8 | 6.93 · 8 · 8 | 8 | 216 | 29.0 | C1×2 Y1×2 T– A1×3 S1 |
| cap3ff | talent | C3 Y2 T3 A3 | 4/0 | 0.14 | – | 23 / 36 / 0 | 8 | 164/0 (3.8 %) | 3.72 / 7 | 3.24 · 4 · 5 | 5 | 230 | 19.9 | C– Y– T– A4×3 S20 |
| cap3ff | elite | C3 Y1 T3 A7 | 7/0 | 0.42 | – | 116 / 224 / 0 | 166 | 20/0 (0.2 %) | 6.73 / 8 | 5.05 · 7 · 7 | 7 | 390 | 27.4 | C– Y– T1×3 A1×3 S1 |
| cap3ff | senior | C3 Y2 T1 A8 | 4/0 | 0.44 | – | 78 / 130 / 0 | 102 | 90/0 (1.9 %) | 4.04 / 9 | 3.22 · 5 · 9 | 9 | 494 | 21.9 | C– Y– T– A1×3 S1 |
| cap3ff | commercial | C3 Y1 T1 A8 | 4/0 | 0.44 | – | 82 / 122 / 0 | 95 | 64/0 (1.4 %) | 3.93 / 6 | 3.1 · 4 · 5 | 5 | 283 | 21.1 | C– Y– T– A1×3 S1 |
| cap3ff | balanced | C2 Y2 T2 A6 | 9/0 | 0.35 | – | 170 / 197 / 0 | 163 | 0/0 (0.0 %) | 8.74 / 9 | 7.92 · 9 · 9 | 9 | 298 | 30.6 | C1×2 Y1×2 T2 A2×3 S1 |

## 5. 25 t, aktiv, seed 0 (samme kørsler)

Titler/hs = titler pr. holdsæson (stige inkl. Senior / Development). "A/BC/dev" = titler for A-hold+Senior / B–C(+) i stigen / Development-grupper. W/O = tabte walkovers (andel af klubbens ligakampe). Rækker = linjer i kampdagslisten: rå / sammenfoldet (gns · p95 · maks) og maks. sammenfoldet på en sæsonfinale-kampdag. Hold-pladser = `g.teams` (motorens auto-hold).

| Regel | Strategi | Hold-pladser | Spillede (stige/dev) | Titler/hs stige | Titler/hs dev | A / BC / dev | Blokeret | W/O stige/dev (andel) | Rækker rå gns/maks | Sammenfoldet gns·p95·maks | Finale maks | µs/kampdag (i kørsel) | State KB | Divisioner |
|---|---|---|---|---:|---:|---|---:|---|---|---|---:|---:|---:|---|
| cap3 | youth | C2 Y2 T3 A7 | 6/0 | 0.49 | – | 46 / 30 / 0 | 13 | 1/0 (0.1 %) | 5.32 / 6 | 4.72 · 6 · 6 | 6 | 174 | 23.3 | C1 Y1 T– A1×3 S1 |
| cap3 | talent | C2 Y2 T3 A3 | 2/0 | 0.19 | – | 8 / 3 / 0 | 0 | 21/0 (3.6 %) | 2.06 / 3 | 2.06 · 3 · 3 | 3 | 275 | 14.1 | C– Y– T– A7 S20 |
| cap3 | elite | C3 Y1 T2 A7 | 5/0 | 0.54 | – | 43 / 23 / 0 | 8 | 24/0 (2.0 %) | 4.23 / 6 | 3.72 · 5 · 6 | 6 | 199 | 21.0 | C– Y– T1 A1×3 S1 |
| cap3 | senior | C3 Y2 T1 A7 | 4/0 | 0.63 | – | 40 / 24 / 0 | 9 | 60/0 (5.9 %) | 3.68 / 7 | 3.25 · 5 · 7 | 7 | 757 | 19.8 | C– Y– T– A1×3 S1 |
| cap3 | commercial | C3 Y1 T1 A8 | 4/0 | 0.60 | – | 32 / 25 / 0 | 8 | 56/0 (5.9 %) | 3.42 / 6 | 2.92 · 4 · 5 | 5 | 408 | 19.5 | C– Y– T– A2×3 S2 |
| cap3 | balanced | C2 Y2 T2 A6 | 7/0 | 0.44 | – | 56 / 22 / 0 | 5 | 0/0 (0.0 %) | 6.1 / 7 | 5.58 · 7 · 7 | 7 | 206 | 23.9 | C1 Y1 T1 A1×3 S1 |
| nocap | youth | C2 Y2 T3 A7 | 10/0 | 0.61 | – | 52 / 71 / 0 | 37 | 1/0 (0.0 %) | 6.95 / 10 | 4.88 · 7 · 10 | 10 | 308 | 29.2 | C2 Y1 T– A1×7 S1 |
| nocap | talent | C2 Y2 T3 A3 | 2/0 | 0.19 | – | 8 / 3 / 0 | 0 | 21/0 (3.6 %) | 2.06 / 3 | 2.06 · 3 · 3 | 3 | 438 | 14.1 | C– Y– T– A7 S20 |
| nocap | elite | C3 Y1 T2 A7 | 9/0 | 0.70 | – | 47 / 65 / 0 | 32 | 33/0 (2.0 %) | 5.7 / 10 | 3.9 · 5 · 10 | 10 | 535 | 26.8 | C– Y– T2 A1×7 S1 |
| nocap | senior | C3 Y2 T1 A7 | 8/0 | 0.70 | – | 41 / 50 / 0 | 19 | 62/0 (4.8 %) | 4.69 / 9 | 3.37 · 5 · 9 | 9 | 554 | 25.7 | C– Y– T– A2×7 S2 |
| nocap | commercial | C3 Y1 T1 A8 | 8/0 | 0.71 | – | 32 / 60 / 0 | 28 | 56/0 (4.3 %) | 4.65 / 10 | 3.05 · 5 · 9 | 9 | 489 | 25.2 | C– Y– T– A2×7 S3 |
| nocap | balanced | C2 Y2 T2 A6 | 10/0 | 0.48 | – | 56 / 40 / 0 | 13 | 6/0 (0.3 %) | 6.92 / 10 | 5.68 · 7 · 9 | 9 | 208 | 28.1 | C1 Y1 T1 A1×6 S1 |
| par | youth | C2 Y2 T3 A7 | 10/0 | 0.49 | – | 50 / 48 / 0 | 0 | 1/0 (0.0 %) | 6.95 / 10 | 4.82 · 7 · 9 | 9 | 319 | 28.4 | C1 Y1 T– A1×7 S1 |
| par | talent | C2 Y2 T3 A3 | 2/0 | 0.19 | – | 8 / 3 / 0 | 0 | 21/0 (3.6 %) | 2.06 / 3 | 2.06 · 3 · 3 | 3 | 116 | 14.1 | C– Y– T– A7 S20 |
| par | elite | C3 Y1 T2 A7 | 9/0 | 0.58 | – | 46 / 48 / 0 | 0 | 33/0 (2.0 %) | 5.7 / 10 | 3.86 · 5 · 9 | 9 | 339 | 26.3 | C– Y– T1 A1×7 S1 |
| par | senior | C3 Y2 T1 A7 | 8/0 | 0.68 | – | 42 / 46 / 0 | 0 | 62/0 (4.8 %) | 4.69 / 9 | 3.36 · 5 · 8 | 8 | 316 | 24.8 | C– Y– T– A1×7 S3 |
| par | commercial | C3 Y1 T1 A8 | 8/0 | 0.58 | – | 31 / 45 / 0 | 0 | 56/0 (4.3 %) | 4.65 / 10 | 3.01 · 5 · 7 | 7 | 167 | 24.4 | C– Y– T– A1×7 S3 |
| par | balanced | C2 Y2 T2 A6 | 10/0 | 0.45 | – | 56 / 34 / 0 | 0 | 6/0 (0.3 %) | 6.92 / 10 | 5.66 · 7 · 9 | 9 | 233 | 27.6 | C2 Y1 T1 A1×6 S2 |
| dev | youth | C2 Y2 T3 A7 | 6/4 | 0.46 | 0.09 | 47 / 24 / 4 | 9 | 1/0 (0.0 %) | 6.95 / 10 | 4.75 · 6 · 7 | 7 | 336 | 28.6 | C1 Y2 T– A2×3+4dev S2 |
| dev | talent | C2 Y2 T3 A3 | 2/0 | 0.19 | – | 8 / 3 / 0 | 0 | 21/0 (3.6 %) | 2.06 / 3 | 2.06 · 3 · 3 | 3 | 167 | 14.1 | C– Y– T– A7 S20 |
| dev | elite | C3 Y1 T2 A7 | 5/4 | 0.53 | 0.16 | 40 / 25 / 6 | 10 | 24/9 (2.0 %) | 5.7 / 10 | 3.76 · 5 · 6 | 6 | 521 | 26.5 | C– Y– T1 A2×3+4dev S2 |
| dev | senior | C3 Y2 T1 A7 | 4/4 | 0.65 | 0.11 | 41 / 25 / 3 | 9 | 60/2 (4.8 %) | 4.69 / 9 | 3.29 · 5 · 8 | 8 | 544 | 25.1 | C– Y– T– A1×3+4dev S1 |
| dev | commercial | C3 Y1 T1 A8 | 4/4 | 0.58 | 0.14 | 30 / 25 / 5 | 9 | 56/0 (4.3 %) | 4.65 / 10 | 2.95 · 4 · 6 | 6 | 494 | 24.8 | C– Y– T– A1×3+4dev S2 |
| dev | balanced | C2 Y2 T2 A6 | 7/3 | 0.46 | 0.10 | 58 / 23 / 2 | 8 | 0/6 (0.3 %) | 6.92 / 10 | 5.6 · 7 · 8 | 8 | 314 | 28.0 | C2 Y1 T1 A1×3+3dev S2 |
| devff | youth | C2 Y2 T2 A6 | 8/3 | 0.52 | 0.05 | 56 / 52 / 2 | 23 | 5/0 (0.2 %) | 8.55 / 11 | 6.54 · 8 · 9 | 9 | 319 | 30.3 | C1×2 Y1×2 T– A1×3+3dev S1 |
| devff | talent | C2 Y2 T3 A3 | 3/0 | 0.24 | – | 9 / 12 / 0 | 5 | 22/0 (2.6 %) | 2.97 / 4 | 2.9 · 3 · 4 | 4 | 118 | 16.2 | C– Y– T– A5×2 S20 |
| devff | elite | C3 Y1 T3 A6 | 7/3 | 0.60 | 0.04 | 39 / 65 / 1 | 33 | 20/0 (1.0 %) | 6.9 / 10 | 4.77 · 7 · 8 | 8 | 302 | 28.7 | C– Y– T1×3 A1×3+3dev S2 |
| devff | senior | C3 Y2 T1 A7 | 4/4 | 0.57 | 0.03 | 38 / 26 / 1 | 8 | 90/0 (6.1 %) | 5.34 / 10 | 3.66 · 6 · 9 | 9 | 249 | 25.4 | C– Y– T– A1×3+4dev S3 |
| devff | commercial | C3 Y1 T1 A8 | 4/5 | 0.56 | 0.00 | 29 / 29 / 0 | 8 | 64/0 (4.4 %) | 5.25 / 10 | 3.2 · 5 · 6 | 6 | 273 | 26.2 | C– Y– T– A2×3+5dev S4 |
| devff | balanced | C2 Y2 T2 A6 | 9/3 | 0.50 | 0.04 | 64 / 52 / 1 | 23 | 0/0 (0.0 %) | 9 / 12 | 7.48 · 9 · 10 | 10 | 621 | 31.8 | C2×2 Y1×2 T1 A2×3+3dev S1 |
| par3dev | youth | C2 Y2 T2 A6 | 8/3 | 0.42 | 0.17 | 47 / 41 / 7 | 0 | 5/0 (0.2 %) | 8.55 / 11 | 6.54 · 8 · 9 | 9 | 414 | 29.6 | C1×2 Y1×2 T– A1×3+3dev S1 |
| par3dev | talent | C2 Y2 T3 A3 | 3/0 | 0.23 | – | 9 / 11 / 0 | 0 | 22/0 (2.6 %) | 2.97 / 4 | 2.9 · 3 · 4 | 4 | 86 | 16.0 | C– Y– T– A4×2 S20 |
| par3dev | elite | C3 Y1 T3 A6 | 7/3 | 0.47 | 0.08 | 43 / 39 / 2 | 0 | 20/0 (1.0 %) | 6.9 / 10 | 4.72 · 6 · 8 | 8 | 127 | 27.9 | C– Y– T1×3 A1×3+3dev S1 |
| par3dev | senior | C3 Y2 T1 A7 | 4/4 | 0.51 | 0.12 | 37 / 21 / 4 | 0 | 90/0 (6.1 %) | 5.34 / 10 | 3.65 · 6 · 10 | 10 | 162 | 25.0 | C– Y– T– A1×3+4dev S2 |
| par3dev | commercial | C3 Y1 T1 A8 | 4/5 | 0.51 | 0.12 | 31 / 22 / 5 | 0 | 64/0 (4.4 %) | 5.25 / 10 | 3.16 · 4 · 6 | 6 | 192 | 25.7 | C– Y– T– A1×3+5dev S2 |
| par3dev | balanced | C2 Y2 T2 A6 | 9/3 | 0.42 | 0.07 | 63 / 34 / 2 | 0 | 0/0 (0.0 %) | 9 / 12 | 7.47 · 9 · 10 | 10 | 149 | 31.1 | C1×2 Y1×2 T1 A1×3+3dev S1 |

## 6. 1.000 aktive timer (balanced og senior, aktiv, seed 0)

| Regel | Strategi | Hold-pladser | Spillede (stige/dev) | Titler/hs stige | Titler/hs dev | A / BC / dev | Blokeret | W/O stige/dev | Rækker rå maks | Sammenfoldet gns·p95·maks | State KB | Divisioner |
|---|---|---|---|---:|---:|---|---:|---|---:|---|---:|---|
| cap3 | balanced | C2 Y2 T2 A7 | 7/0 | 0.28 | – | 1094 / 1226 / 0 | 1068 | 0/0 | 7 | 6.07 · 7 · 7 | 27.4 | C1 Y1 T2 A1×3 S1 |
| cap3 | senior | C3 Y2 T1 A8 | 4/0 | 0.37 | – | 595 / 1178 / 0 | 1023 | 80/0 | 7 | 3.09 · 4 · 7 | 22.0 | C– Y– T– A1×3 S1 |
| par3dev | balanced | C2 Y2 T2 A6 | 9/3 | 0.17 | 0.11 | 1038 / 750 / 385 | 0 | 0/0 | 12 | 8.04 · 8 · 10 | 34.8 | C1×2 Y1×2 T2 A1×3+3dev S1 |
| par3dev | senior | C3 Y2 T1 A8 | 4/5 | 0.19 | 0.11 | 540 / 379 / 675 | 0 | 110/0 | 10 | 3.07 · 4 · 10 | 28.7 | C– Y– T– A1×3+5dev S1 |

## 6b. Parallelle grupper: egne hold i samme division (100 t, aktiv, seed 0, øjebliksbillede ved 100 t)

| Regel | Strategi | Maks. egne hold i én division (afd.) | Egne hold i Division 1 (afd.: antal) | B/C over A |
|---|---|---|---|---|
| nocap | youth | 1 (C Div 1) | C: 1, Y: 1, A: 1 | 0 |
| nocap | talent | 1 (A Div 4) | – | 0 |
| nocap | elite | 1 (T Div 1) | T: 1, A: 1 | 0 |
| nocap | senior | 1 (A Div 1) | A: 1 | 0 |
| nocap | commercial | 1 (A Div 2) | – | 0 |
| nocap | balanced | 1 (C Div 2) | Y: 1, T: 1 | 0 |
| par | youth | 6 (A Div 1) | C: 1, A: 6 | 6 |
| par | talent | 1 (A Div 4) | – | 0 |
| par | elite | 4 (A Div 1) | T: 1, A: 4 | 0 |
| par | senior | 5 (A Div 1) | A: 5 | 5 |
| par | commercial | 7 (A Div 1) | A: 7 | 0 |
| par | balanced | 5 (A Div 1) | C: 1, A: 5 | 0 |
| div2 | youth | 2 (A Div 2) | C: 1, Y: 1, A: 2 | 2 |
| div2 | talent | 1 (A Div 4) | – | 0 |
| div2 | elite | 2 (A Div 1) | T: 1, A: 2 | 0 |
| div2 | senior | 2 (A Div 2) | A: 1 | 1 |
| div2 | commercial | 2 (A Div 2) | A: 2 | 2 |
| div2 | balanced | 2 (A Div 2) | C: 1, T: 1, A: 1 | 1 |
| devff | youth | 1 (C Div 2) | A: 1 | 1 |
| devff | talent | 1 (A Div 6) | – | 1 |
| devff | elite | 1 (T Div 2) | A: 1 | 1 |
| devff | senior | 1 (A Div 2) | A: 1 | 1 |
| devff | commercial | 1 (A Div 1) | A: 1 | 0 |
| devff | balanced | 1 (C Div 1) | C: 1, Y: 1, A: 1 | 1 |
| par3dev | youth | 3 (A Div 1) | C: 2, Y: 1, A: 3 | 0 |
| par3dev | talent | 1 (A Div 4) | – | 0 |
| par3dev | elite | 2 (T Div 2) | T: 1, A: 2 | 3 |
| par3dev | senior | 3 (A Div 1) | A: 3 | 0 |
| par3dev | commercial | 2 (A Div 2) | A: 1 | 1 |
| par3dev | balanced | 3 (A Div 1) | C: 1, Y: 2, T: 1, A: 3 | 0 |
| par3devt1 | youth | 2 (A Div 2) | C: 1, Y: 1, A: 1 | 2 |
| par3devt1 | talent | 1 (A Div 4) | – | 0 |
| par3devt1 | elite | 2 (T Div 2) | T: 1, A: 1 | 0 |
| par3devt1 | senior | 2 (A Div 2) | A: 1 | 0 |
| par3devt1 | commercial | 2 (A Div 2) | A: 1 | 0 |
| par3devt1 | balanced | 1 (C Div 1) | C: 1, Y: 1, A: 1 | 1 |

## 7. G7: fra nyt hold til første synlige kamp (100 t-kørsler, aktiv, seed 0, alle 6 strategier)

Kun holdpladser oprettet efter minut 5 (Children A spiller fra kampdag 1). "Fuldt format" = første kampdag, hvor holdet kunne stille 5/8/11. Minutter er aktive minutter. Median (maks).

| Regel | Nye hold | Nåede fuldt format | Synlig kamp (venskab el. liga) | Aldrig synlig | Oprettet → fuldt format | Fuldt format → første synlige kamp | Fuldt format → første ligakamp | Venskabskampe før liga |
|---|---:|---:|---:|---:|---|---|---|---|
| cap3 | 74 | 55 | 33 | 22 af de fuldtallige | 58 (1309) | 0 (0) | 35 (3090) | 7 (10) |
| nocap | 74 | 55 | 55 | 0 af de fuldtallige | 58 (1309) | 0 (0) | 40 (3090) | 7 (19) |
| par | 74 | 55 | 55 | 0 af de fuldtallige | 58 (1309) | 0 (0) | 40 (3090) | 7 (19) |
| div2 | 74 | 55 | 55 | 0 af de fuldtallige | 58 (1309) | 0 (0) | 40 (3090) | 7 (19) |
| devbottom | 74 | 55 | 55 | 0 af de fuldtallige | 58 (1309) | 0 (0) | 40 (3090) | 7 (19) |
| dev | 74 | 55 | 55 | 0 af de fuldtallige | 58 (1309) | 0 (0) | 40 (3090) | 7 (19) |
| devff | 71 | 67 | 67 | 0 af de fuldtallige | 4 (1309) | 0 (0) | 40 (3090) | 7 (10) |
| dev2ff | 71 | 67 | 67 | 0 af de fuldtallige | 4 (1309) | 0 (0) | 40 (3090) | 7 (10) |
| par3dev | 71 | 67 | 67 | 0 af de fuldtallige | 4 (1309) | 0 (0) | 40 (3090) | 7 (10) |
| par3devt1 | 71 | 67 | 67 | 0 af de fuldtallige | 4 (1309) | 0 (0) | 40 (3090) | 7 (10) |
| cap3ff | 71 | 67 | 46 | 21 af de fuldtallige | 4 (1309) | 0 (0) | 35 (3090) | 6 (10) |

## 8. (e) Bløde økonomiske grænser: hvor mange holdpladser opretter motoren selv? (cap3-kørsler, aktiv, seed 0)

| Strategi | 1 t | 10 t | 25 t | 100 t | Spillere C/Y/T/A/S ved 100 t |
|---|---|---|---|---|---|
| youth | C2 Y2 T3 A1 | C2 Y2 T3 A4 | C2 Y2 T3 A7 | C2 Y2 T3 A8 | 5/8/0/142/25 |
| talent | C2 Y2 T3 A2 | C2 Y2 T3 A3 | C2 Y2 T3 A3 | C3 Y2 T3 A3 | 0/1/0/48/16 |
| elite | C3 Y1 T2 A1 | C3 Y1 T2 A2 | C3 Y1 T2 A7 | C3 Y1 T2 A8 | 0/0/11/144/25 |
| senior | C3 Y1 T1 A1 | C3 Y1 T1 A2 | C3 Y2 T1 A7 | C3 Y2 T1 A8 | 0/2/0/153/25 |
| commercial | C3 Y1 T1 A1 | C3 Y1 T1 A2 | C3 Y1 T1 A8 | C3 Y1 T1 A8 | 0/0/0/160/25 |
| balanced | C2 Y2 T2 A1 | C2 Y2 T2 A3 | C2 Y2 T2 A6 | C2 Y2 T2 A7 | 5/8/11/131/25 |
| balanced (1.000 t) | – | – | – | C2 Y2 T2 A7 | 7/8/11/129/25 |
| senior (1.000 t) | – | – | – | C3 Y2 T1 A8 | 0/0/0/155/25 |

