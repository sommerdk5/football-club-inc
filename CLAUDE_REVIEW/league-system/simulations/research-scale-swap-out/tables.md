# R3b – kan et stærkt D-hold overtage C-holdets plads? (simuleringstabeller)

Basis = R3-anbefalingen som godkendt (A1–A4, A6): A–C i stigen i parallelle grupper, højst ét eget hold pr. afdeling i Division 1 (`par3devt1`), D+ i Development League (matchet 1,0), "format først", træningskampe 0,8. Tuned stige, 6 hold/gruppe, 2 op fra bunden. Rigtig økonomimotor + uændrede bots (engine-lib.ts).

## Regler

| Kode | Beskrivelse |
|---|---|
| none | R3-anbefaling (par3devt1 + træningskampe 0,8): ingen bevægelse mellem Development og stige |
| strength | (a) Sæsonstart: stærkeste Development-hold bytter med svageste stigehold, hvis > 5 % stærkere |
| entry | (b) Gruppevinder i Development bytter med et stigehold, der sluttede i bunden (nr. 5–6) af bunddivisionen |
| playoff | (c) Playoff: bedste Development-gruppevinder mod stigeholdet med laveste placering; vinderen får pladsen |
| playoffcd | (c) som playoff, men et hold, der rykkede ned i Development, kan ikke udfordre de næste 2 sæsoner |
| playoffbot | (c) playoff kun mod et stigehold i bunddivisionen; vinderen starter i bunddivisionen |

## 1. Sammenfatning, 100 t, aktiv, seed 0 (interval over 6 strategier)

| Regel | Byt /100 t | Flimmer | Maks. skift/hold | D vinder playoff | Titler/hs stige | Titler/hs dev | Blokeret | W/O stige | W/O dev | Sammenfoldet maks |
|---|---|---|---|---|---|---|---|---|---|---|
| none | 0 | 0 | 0 | – | 0.12–0.34 | 0.09–0.11 | 0–123 | 0–164 | 0 | 6–10 |
| strength | 0 | 0 | 0 | – | 0.12–0.34 | 0.09–0.11 | 0–123 | 0–164 | 0 | 6–10 |
| entry | 0 | 0 | 0 | – | 0.12–0.34 | 0.09–0.11 | 0–123 | 0–164 | 0 | 6–10 |
| playoff | 0–27 | 0–5 | 0–15 | 46 % af 189 | 0.12–0.34 | 0.09–0.13 | 0–119 | 0–164 | 0 | 6–10 |
| playoffcd | 0–21 | 0–4 | 0–9 | 44 % af 179 | 0.12–0.34 | 0.09–0.13 | 0–125 | 0–164 | 0 | 6–10 |
| playoffbot | 0 | 0 | 0 | – | 0.12–0.34 | 0.09–0.11 | 0–123 | 0–164 | 0 | 6–10 |

## 2. Detaljer, 100 t, aktiv, seed 0

Byt = antal byttehandler (D+ ind i stigen, et stigehold ud). Flimmer = et byt, der vender et byt mellem de samme to hold inden for 5 sæsoner. Maks. skift = flest ind+ud for ét hold. Playoff = kampe (andel vundet af Development-holdet). Titler/hs = titler pr. holdsæson.

| Regel | Strategi | Byt | Flimmer | Maks. skift/hold | Playoffs (D vandt) | Chancer | Titler/hs stige | Titler/hs dev | Titler i alt | Blokeret | W/O stige/dev | Sammenfoldet maks | Divisioner |
|---|---|---:|---:|---:|---|---:|---:|---:|---:|---:|---|---:|---|
| none | youth | 0 | 0 | 0 | – | 0 | 0.31 | 0.10 | 325 | 123 | 5/0 | 9 | C1×2 Y1×2 T– A1×3+4dev S1 |
| none | talent | 0 | 0 | 0 | – | 0 | 0.12 | – | 53 | 0 | 164/0 | 6 | C– Y– T– A3×3 S19 |
| none | elite | 0 | 0 | 0 | – | 0 | 0.30 | 0.11 | 285 | 80 | 20/0 | 8 | C– Y– T1×3 A1×3+4dev S1 |
| none | senior | 0 | 0 | 0 | – | 0 | 0.34 | 0.09 | 203 | 48 | 90/0 | 10 | C– Y– T– A1×3+5dev S1 |
| none | commercial | 0 | 0 | 0 | – | 0 | 0.31 | 0.10 | 196 | 49 | 64/0 | 6 | C– Y– T– A1×3+5dev S1 |
| none | balanced | 0 | 0 | 0 | – | 0 | 0.28 | 0.11 | 321 | 94 | 0/0 | 10 | C1×2 Y3×2 T1 A1×3+3dev S2 |
| strength | youth | 0 | 0 | 0 | – | 106 | 0.31 | 0.10 | 325 | 123 | 5/0 | 9 | C1×2 Y1×2 T– A1×3+4dev S1 |
| strength | talent | 0 | 0 | 0 | – | 0 | 0.12 | – | 53 | 0 | 164/0 | 6 | C– Y– T– A3×3 S19 |
| strength | elite | 0 | 0 | 0 | – | 105 | 0.30 | 0.11 | 285 | 80 | 20/0 | 8 | C– Y– T1×3 A1×3+4dev S1 |
| strength | senior | 0 | 0 | 0 | – | 102 | 0.34 | 0.09 | 203 | 48 | 90/0 | 10 | C– Y– T– A1×3+5dev S1 |
| strength | commercial | 0 | 0 | 0 | – | 105 | 0.31 | 0.10 | 196 | 49 | 64/0 | 6 | C– Y– T– A1×3+5dev S1 |
| strength | balanced | 0 | 0 | 0 | – | 103 | 0.28 | 0.11 | 321 | 94 | 0/0 | 10 | C1×2 Y3×2 T1 A1×3+3dev S2 |
| entry | youth | 0 | 0 | 0 | – | 39 | 0.31 | 0.10 | 325 | 123 | 5/0 | 9 | C1×2 Y1×2 T– A1×3+4dev S1 |
| entry | talent | 0 | 0 | 0 | – | 0 | 0.12 | – | 53 | 0 | 164/0 | 6 | C– Y– T– A3×3 S19 |
| entry | elite | 0 | 0 | 0 | – | 39 | 0.30 | 0.11 | 285 | 80 | 20/0 | 8 | C– Y– T1×3 A1×3+4dev S1 |
| entry | senior | 0 | 0 | 0 | – | 35 | 0.34 | 0.09 | 203 | 48 | 90/0 | 10 | C– Y– T– A1×3+5dev S1 |
| entry | commercial | 0 | 0 | 0 | – | 39 | 0.31 | 0.10 | 196 | 49 | 64/0 | 6 | C– Y– T– A1×3+5dev S1 |
| entry | balanced | 0 | 0 | 0 | – | 26 | 0.28 | 0.11 | 321 | 94 | 0/0 | 10 | C1×2 Y3×2 T1 A1×3+3dev S2 |
| playoff | youth | 18 | 2 | 10 | 35 (51 %) | 35 | 0.28 | 0.11 | 302 | 102 | 5/0 | 9 | C1×2 Y1×2 T– A2×3+4dev S1 |
| playoff | talent | 0 | 0 | 0 | – | 0 | 0.12 | – | 53 | 0 | 164/0 | 6 | C– Y– T– A3×3 S19 |
| playoff | elite | 14 | 0 | 6 | 37 (38 %) | 37 | 0.29 | 0.11 | 275 | 86 | 20/0 | 8 | C– Y– T1×3 A1×3+4dev S1 |
| playoff | senior | 27 | 5 | 15 | 49 (55 %) | 49 | 0.32 | 0.13 | 216 | 39 | 90/0 | 10 | C– Y– T– A1×3+5dev S1 |
| playoff | commercial | 17 | 2 | 10 | 37 (46 %) | 37 | 0.34 | 0.09 | 202 | 41 | 64/0 | 6 | C– Y– T– A1×3+5dev S1 |
| playoff | balanced | 11 | 2 | 8 | 31 (35 %) | 31 | 0.28 | 0.11 | 321 | 119 | 0/0 | 10 | C1×2 Y1×2 T3 A1×3+3dev S1 |
| playoffcd | youth | 16 | 2 | 8 | 36 (44 %) | 36 | 0.31 | 0.13 | 340 | 125 | 5/0 | 9 | C1×2 Y2×2 T– A1×3+4dev S1 |
| playoffcd | talent | 0 | 0 | 0 | – | 0 | 0.12 | – | 53 | 0 | 164/0 | 6 | C– Y– T– A3×3 S19 |
| playoffcd | elite | 11 | 0 | 5 | 33 (33 %) | 33 | 0.29 | 0.10 | 274 | 90 | 20/0 | 8 | C– Y– T2×3 A1×3+4dev S1 |
| playoffcd | senior | 21 | 4 | 9 | 45 (47 %) | 45 | 0.33 | 0.13 | 216 | 40 | 90/0 | 10 | C– Y– T– A1×3+5dev S1 |
| playoffcd | commercial | 17 | 1 | 8 | 37 (46 %) | 37 | 0.34 | 0.09 | 202 | 41 | 64/0 | 6 | C– Y– T– A1×3+5dev S1 |
| playoffcd | balanced | 13 | 2 | 8 | 28 (46 %) | 28 | 0.28 | 0.11 | 326 | 102 | 0/0 | 10 | C1×2 Y1×2 T2 A1×3+3dev S2 |
| playoffbot | youth | 0 | 0 | 0 | – | 39 | 0.31 | 0.10 | 325 | 123 | 5/0 | 9 | C1×2 Y1×2 T– A1×3+4dev S1 |
| playoffbot | talent | 0 | 0 | 0 | – | 0 | 0.12 | – | 53 | 0 | 164/0 | 6 | C– Y– T– A3×3 S19 |
| playoffbot | elite | 0 | 0 | 0 | – | 39 | 0.30 | 0.11 | 285 | 80 | 20/0 | 8 | C– Y– T1×3 A1×3+4dev S1 |
| playoffbot | senior | 0 | 0 | 0 | – | 35 | 0.34 | 0.09 | 203 | 48 | 90/0 | 10 | C– Y– T– A1×3+5dev S1 |
| playoffbot | commercial | 0 | 0 | 0 | – | 39 | 0.31 | 0.10 | 196 | 49 | 64/0 | 6 | C– Y– T– A1×3+5dev S1 |
| playoffbot | balanced | 0 | 0 | 0 | – | 26 | 0.28 | 0.11 | 321 | 94 | 0/0 | 10 | C1×2 Y3×2 T1 A1×3+3dev S2 |

## 3. Robusthed, 100 t, aktiv, seed 1

Byt = antal byttehandler (D+ ind i stigen, et stigehold ud). Flimmer = et byt, der vender et byt mellem de samme to hold inden for 5 sæsoner. Maks. skift = flest ind+ud for ét hold. Playoff = kampe (andel vundet af Development-holdet). Titler/hs = titler pr. holdsæson.

| Regel | Strategi | Byt | Flimmer | Maks. skift/hold | Playoffs (D vandt) | Chancer | Titler/hs stige | Titler/hs dev | Titler i alt | Blokeret | W/O stige/dev | Sammenfoldet maks | Divisioner |
|---|---|---:|---:|---:|---|---:|---:|---:|---:|---:|---|---:|---|
| none | youth | 0 | 0 | 0 | – | 0 | 0.30 | 0.11 | 321 | 123 | 5/0 | 9 | C1×2 Y1×2 T– A1×3+4dev S1 |
| none | senior | 0 | 0 | 0 | – | 0 | 0.35 | 0.11 | 219 | 56 | 69/0 | 8 | C– Y– T– A1×3+5dev S1 |
| none | balanced | 0 | 0 | 0 | – | 0 | 0.29 | 0.10 | 326 | 98 | 0/0 | 10 | C1×2 Y1×2 T2 A1×3+3dev S1 |
| playoff | youth | 15 | 3 | 9 | 33 (45 %) | 33 | 0.31 | 0.11 | 328 | 133 | 5/0 | 9 | C1×2 Y1×2 T– A1×3+4dev S1 |
| playoff | senior | 26 | 1 | 12 | 45 (58 %) | 45 | 0.34 | 0.13 | 224 | 51 | 69/0 | 8 | C– Y– T– A1×3+5dev S1 |
| playoff | balanced | 13 | 2 | 8 | 29 (45 %) | 29 | 0.30 | 0.10 | 341 | 114 | 0/0 | 10 | C1×2 Y1×2 T1 A1×3+3dev S1 |
| playoffcd | youth | 20 | 2 | 12 | 34 (59 %) | 34 | 0.31 | 0.11 | 327 | 112 | 5/0 | 9 | C2×2 Y1×2 T– A1×3+4dev S1 |
| playoffcd | senior | 29 | 2 | 13 | 54 (54 %) | 54 | 0.32 | 0.16 | 226 | 43 | 69/0 | 8 | C– Y– T– A1×3+5dev S1 |
| playoffcd | balanced | 12 | 2 | 9 | 26 (46 %) | 26 | 0.29 | 0.11 | 333 | 105 | 0/0 | 10 | C1×2 Y2×2 T1 A1×3+3dev S1 |

## 4. 1.000 aktive timer, seed 0

Byt = antal byttehandler (D+ ind i stigen, et stigehold ud). Flimmer = et byt, der vender et byt mellem de samme to hold inden for 5 sæsoner. Maks. skift = flest ind+ud for ét hold. Playoff = kampe (andel vundet af Development-holdet). Titler/hs = titler pr. holdsæson.

| Regel | Strategi | Byt | Flimmer | Maks. skift/hold | Playoffs (D vandt) | Chancer | Titler/hs stige | Titler/hs dev | Titler i alt | Blokeret | W/O stige/dev | Sammenfoldet maks | Divisioner |
|---|---|---:|---:|---:|---|---:|---:|---:|---:|---:|---|---:|---|
| none | balanced | 0 | 0 | 0 | – | 0 | 0.23 | 0.12 | 2908 | 1154 | 0/0 | 10 | C1×2 Y1×2 T1 A1×3+3dev S1 |
| none | senior | 0 | 0 | 0 | – | 0 | 0.26 | 0.11 | 1885 | 589 | 110/0 | 10 | C– Y– T– A1×3+5dev S1 |
| playoffcd | balanced | 167 | 14 | 78 | 331 (50 %) | 331 | 0.22 | 0.11 | 2821 | 1110 | 0/0 | 10 | C1×2 Y1×2 T2 A1×3+3dev S1 |
| playoffcd | senior | 250 | 13 | 85 | 516 (48 %) | 516 | 0.25 | 0.12 | 1852 | 559 | 110/0 | 10 | C– Y– T– A1×3+5dev S1 |

## 5. Første 10 t (samme kørsler, seed 0)

Byt = antal byttehandler (D+ ind i stigen, et stigehold ud). Flimmer = et byt, der vender et byt mellem de samme to hold inden for 5 sæsoner. Maks. skift = flest ind+ud for ét hold. Playoff = kampe (andel vundet af Development-holdet). Titler/hs = titler pr. holdsæson.

| Regel | Strategi | Byt | Flimmer | Maks. skift/hold | Playoffs (D vandt) | Chancer | Titler/hs stige | Titler/hs dev | Titler i alt | Blokeret | W/O stige/dev | Sammenfoldet maks | Divisioner |
|---|---|---:|---:|---:|---|---:|---:|---:|---:|---:|---|---:|---|
| none | youth | 0 | 0 | 0 | – | 0 | 0.67 | – | 43 | 2 | 5/0 | 8 | C1×2 Y2×2 T– A6×3 S12 |
| none | talent | 0 | 0 | 0 | – | 0 | 0.41 | – | 13 | 0 | 22/0 | 4 | C– Y– T– A3×2 S20 |
| none | elite | 0 | 0 | 0 | – | 0 | 0.77 | – | 37 | 0 | 20/0 | 6 | C– Y– T2×3 A2×2 S13 |
| none | senior | 0 | 0 | 0 | – | 0 | 0.69 | – | 20 | 0 | 41/0 | 5 | C– Y– T– A4×2 S13 |
| none | commercial | 0 | 0 | 0 | – | 0 | 0.72 | – | 21 | 0 | 41/0 | 5 | C– Y– T– A2×2 S14 |
| none | balanced | 0 | 0 | 0 | – | 0 | 0.67 | – | 49 | 2 | 0/0 | 8 | C2×2 Y1×2 T2 A1×2 S15 |
| strength | youth | 0 | 0 | 0 | – | 0 | 0.67 | – | 43 | 2 | 5/0 | 8 | C1×2 Y2×2 T– A6×3 S12 |
| strength | talent | 0 | 0 | 0 | – | 0 | 0.41 | – | 13 | 0 | 22/0 | 4 | C– Y– T– A3×2 S20 |
| strength | elite | 0 | 0 | 0 | – | 0 | 0.77 | – | 37 | 0 | 20/0 | 6 | C– Y– T2×3 A2×2 S13 |
| strength | senior | 0 | 0 | 0 | – | 0 | 0.69 | – | 20 | 0 | 41/0 | 5 | C– Y– T– A4×2 S13 |
| strength | commercial | 0 | 0 | 0 | – | 0 | 0.72 | – | 21 | 0 | 41/0 | 5 | C– Y– T– A2×2 S14 |
| strength | balanced | 0 | 0 | 0 | – | 0 | 0.67 | – | 49 | 2 | 0/0 | 8 | C2×2 Y1×2 T2 A1×2 S15 |
| entry | youth | 0 | 0 | 0 | – | 0 | 0.67 | – | 43 | 2 | 5/0 | 8 | C1×2 Y2×2 T– A6×3 S12 |
| entry | talent | 0 | 0 | 0 | – | 0 | 0.41 | – | 13 | 0 | 22/0 | 4 | C– Y– T– A3×2 S20 |
| entry | elite | 0 | 0 | 0 | – | 0 | 0.77 | – | 37 | 0 | 20/0 | 6 | C– Y– T2×3 A2×2 S13 |
| entry | senior | 0 | 0 | 0 | – | 0 | 0.69 | – | 20 | 0 | 41/0 | 5 | C– Y– T– A4×2 S13 |
| entry | commercial | 0 | 0 | 0 | – | 0 | 0.72 | – | 21 | 0 | 41/0 | 5 | C– Y– T– A2×2 S14 |
| entry | balanced | 0 | 0 | 0 | – | 0 | 0.67 | – | 49 | 2 | 0/0 | 8 | C2×2 Y1×2 T2 A1×2 S15 |
| playoff | youth | 0 | 0 | 0 | – | 0 | 0.67 | – | 43 | 2 | 5/0 | 8 | C1×2 Y2×2 T– A6×3 S12 |
| playoff | talent | 0 | 0 | 0 | – | 0 | 0.41 | – | 13 | 0 | 22/0 | 4 | C– Y– T– A3×2 S20 |
| playoff | elite | 0 | 0 | 0 | – | 0 | 0.77 | – | 37 | 0 | 20/0 | 6 | C– Y– T2×3 A2×2 S13 |
| playoff | senior | 0 | 0 | 0 | – | 0 | 0.69 | – | 20 | 0 | 41/0 | 5 | C– Y– T– A4×2 S13 |
| playoff | commercial | 0 | 0 | 0 | – | 0 | 0.72 | – | 21 | 0 | 41/0 | 5 | C– Y– T– A2×2 S14 |
| playoff | balanced | 0 | 0 | 0 | – | 0 | 0.67 | – | 49 | 2 | 0/0 | 8 | C2×2 Y1×2 T2 A1×2 S15 |
| playoffcd | youth | 0 | 0 | 0 | – | 0 | 0.67 | – | 43 | 2 | 5/0 | 8 | C1×2 Y2×2 T– A6×3 S12 |
| playoffcd | talent | 0 | 0 | 0 | – | 0 | 0.41 | – | 13 | 0 | 22/0 | 4 | C– Y– T– A3×2 S20 |
| playoffcd | elite | 0 | 0 | 0 | – | 0 | 0.77 | – | 37 | 0 | 20/0 | 6 | C– Y– T2×3 A2×2 S13 |
| playoffcd | senior | 0 | 0 | 0 | – | 0 | 0.69 | – | 20 | 0 | 41/0 | 5 | C– Y– T– A4×2 S13 |
| playoffcd | commercial | 0 | 0 | 0 | – | 0 | 0.72 | – | 21 | 0 | 41/0 | 5 | C– Y– T– A2×2 S14 |
| playoffcd | balanced | 0 | 0 | 0 | – | 0 | 0.67 | – | 49 | 2 | 0/0 | 8 | C2×2 Y1×2 T2 A1×2 S15 |
| playoffbot | youth | 0 | 0 | 0 | – | 0 | 0.67 | – | 43 | 2 | 5/0 | 8 | C1×2 Y2×2 T– A6×3 S12 |
| playoffbot | talent | 0 | 0 | 0 | – | 0 | 0.41 | – | 13 | 0 | 22/0 | 4 | C– Y– T– A3×2 S20 |
| playoffbot | elite | 0 | 0 | 0 | – | 0 | 0.77 | – | 37 | 0 | 20/0 | 6 | C– Y– T2×3 A2×2 S13 |
| playoffbot | senior | 0 | 0 | 0 | – | 0 | 0.69 | – | 20 | 0 | 41/0 | 5 | C– Y– T– A4×2 S13 |
| playoffbot | commercial | 0 | 0 | 0 | – | 0 | 0.72 | – | 21 | 0 | 41/0 | 5 | C– Y– T– A2×2 S14 |
| playoffbot | balanced | 0 | 0 | 0 | – | 0 | 0.67 | – | 49 | 2 | 0/0 | 8 | C2×2 Y1×2 T2 A1×2 S15 |

## 6. Blokerede oprykninger og "præstation frem for bogstav", 100 t, aktiv, seed 0 (interval over 6 strategier)

Blokeret = hold, der sluttede på en oprykningsplads, men blev i divisionen pga. loftet (heraf mestre = vandt gruppen). Konflikter = antal gange, et loft blev overskredet. Søster ned = et søsterhold, der IKKE rykkede ned sportsligt, men måtte vige for et oprykket hold. Flimmer = samme to hold bytter tilbage inden for 5 sæsoner. Klubplayoff = intern kamp om pladsen (oprykket hold vandt). Bogstavskift = antal gange et hold skifter bogstav, når ALLE bogstaver tildeles efter stilling hver sæson. Bogstavskift (stige) = kun stigeholdene ordnes efter stilling; Development-hold beholder oprettelsesrækkefølgen bagefter.

| Regel | Blokeret | heraf mestre | Konflikter | Søster ned | Flimmer | Klubplayoff (oprykket vandt) | Bogstavskift | Bogstavskift (stige) | D-byt | Titler/hs stige | Titler/hs dev |
|---|---|---|---|---|---|---|---|---|---|---|---|
| none | 0–123 | 0–123 | 0–119 | 0 | 0 | – | 18–487 | 18–188 | 0 | 0.12–0.34 | 0.09–0.11 |
| merit | 0–12 | 0–12 | 0–119 | 0–112 | 0–69 | – | 18–656 | 18–373 | 0 | 0.12–0.34 | 0.09–0.11 |
| meritHalf | 0–66 | 0–66 | 0–119 | 0–57 | 0–20 | – | 18–555 | 18–272 | 0 | 0.12–0.34 | 0.09–0.11 |
| capPlayoff | 0–65 | 0–65 | 0–106 | 0–45 | 0–20 | 340 (48 %) | 18–532 | 18–273 | 0 | 0.12–0.33 | 0.09–0.12 |
| c1letter | 10–173 | 10–173 | 12–191 | 0 | 0 | – | 2–408 | 2–26 | 0 | 0.14–0.46 | 0.07–0.13 |
| c1merit | 0–1 | 0–1 | 12–191 | 6–143 | 2–95 | – | 24–665 | 24–355 | 0 | 0.14–0.46 | 0.07–0.13 |
| c1meritHalf | 5–109 | 4–109 | 12–191 | 2–58 | 1–21 | – | 16–483 | 16–173 | 0 | 0.14–0.46 | 0.07–0.13 |
| combo | 0–73 | 0–73 | 0–128 | 0–60 | 0–26 | – | 18–570 | 18–335 | 0–20 | 0.12–0.34 | 0.09–0.13 |

## 7. Detaljer, blokeringsregler, 100 t, seed 0

| Regel | Strategi | Blokeret | heraf mestre | Konflikter | Søster ned | Flimmer | Klubplayoff (oprykket vandt) | Bogstavskift | Bogstavskift (stige) | D-byt | D-flimmer | Op/ned | Titler/hs stige | Titler/hs dev | Divisioner |
|---|---|---:|---:|---:|---:|---:|---|---:|---:|---:|---:|---|---:|---:|---|
| none | youth | 123 | 123 | 119 | 0 | 0 | – | 456 | 173 | 0 | 0 | 120/52 | 0.31 | 0.10 | C1×2 Y1×2 T– A1×3+4dev S1 |
| none | talent | 0 | 0 | 0 | 0 | 0 | – | 18 | 18 | 0 | 0 | 58/42 | 0.12 | – | C– Y– T– A3×3 S19 |
| none | elite | 80 | 80 | 71 | 0 | 0 | – | 440 | 188 | 0 | 0 | 111/42 | 0.30 | 0.11 | C– Y– T1×3 A1×3+4dev S1 |
| none | senior | 48 | 48 | 43 | 0 | 0 | – | 453 | 92 | 0 | 0 | 72/18 | 0.34 | 0.09 | C– Y– T– A1×3+5dev S1 |
| none | commercial | 49 | 49 | 46 | 0 | 0 | – | 487 | 108 | 0 | 0 | 62/16 | 0.31 | 0.10 | C– Y– T– A1×3+5dev S1 |
| none | balanced | 94 | 94 | 89 | 0 | 0 | – | 326 | 148 | 0 | 0 | 137/64 | 0.28 | 0.11 | C1×2 Y3×2 T1 A1×3+3dev S2 |
| merit | youth | 11 | 11 | 119 | 112 | 69 | – | 656 | 373 | 0 | 0 | 232/164 | 0.31 | 0.10 | C1×2 Y1×2 T– A1×3+4dev S1 |
| merit | talent | 0 | 0 | 0 | 0 | 0 | – | 18 | 18 | 0 | 0 | 58/42 | 0.12 | – | C– Y– T– A3×3 S19 |
| merit | elite | 12 | 12 | 71 | 68 | 29 | – | 544 | 292 | 0 | 0 | 179/110 | 0.30 | 0.11 | C– Y– T1×3 A1×3+4dev S1 |
| merit | senior | 8 | 8 | 43 | 40 | 18 | – | 513 | 152 | 0 | 0 | 112/58 | 0.34 | 0.09 | C– Y– T– A1×3+5dev S1 |
| merit | commercial | 4 | 4 | 46 | 45 | 20 | – | 546 | 167 | 0 | 0 | 107/61 | 0.31 | 0.10 | C– Y– T– A1×3+5dev S1 |
| merit | balanced | 11 | 11 | 89 | 83 | 43 | – | 486 | 308 | 0 | 0 | 220/147 | 0.28 | 0.11 | C1×2 Y3×2 T1 A1×3+3dev S2 |
| meritHalf | youth | 66 | 66 | 119 | 57 | 20 | – | 555 | 272 | 0 | 0 | 177/109 | 0.31 | 0.10 | C1×2 Y1×2 T– A1×3+4dev S1 |
| meritHalf | talent | 0 | 0 | 0 | 0 | 0 | – | 18 | 18 | 0 | 0 | 58/42 | 0.12 | – | C– Y– T– A3×3 S19 |
| meritHalf | elite | 49 | 49 | 71 | 31 | 8 | – | 497 | 245 | 0 | 0 | 142/73 | 0.30 | 0.11 | C– Y– T1×3 A1×3+4dev S1 |
| meritHalf | senior | 31 | 31 | 43 | 17 | 5 | – | 483 | 122 | 0 | 0 | 89/35 | 0.34 | 0.09 | C– Y– T– A1×3+5dev S1 |
| meritHalf | commercial | 26 | 26 | 46 | 23 | 4 | – | 521 | 142 | 0 | 0 | 85/39 | 0.31 | 0.10 | C– Y– T– A1×3+5dev S1 |
| meritHalf | balanced | 49 | 49 | 89 | 45 | 15 | – | 409 | 231 | 0 | 0 | 182/109 | 0.28 | 0.11 | C1×2 Y3×2 T1 A1×3+3dev S2 |
| capPlayoff | youth | 65 | 65 | 106 | 45 | 18 | 100 (45) | 525 | 243 | 0 | 0 | 155/88 | 0.30 | 0.10 | C1×2 Y1×2 T– A2×3+4dev S1 |
| capPlayoff | talent | 0 | 0 | 0 | 0 | 0 | – | 18 | 18 | 0 | 0 | 58/42 | 0.12 | – | C– Y– T– A3×3 S19 |
| capPlayoff | elite | 40 | 40 | 70 | 38 | 12 | 69 (38) | 532 | 273 | 0 | 0 | 138/69 | 0.28 | 0.09 | C– Y– T1×3 A1×3+4dev S1 |
| capPlayoff | senior | 22 | 22 | 39 | 24 | 12 | 37 (24) | 498 | 115 | 0 | 0 | 101/47 | 0.33 | 0.10 | C– Y– T– A1×3+5dev S1 |
| capPlayoff | commercial | 28 | 28 | 38 | 15 | 4 | 37 (15) | 530 | 136 | 0 | 0 | 78/32 | 0.31 | 0.12 | C– Y– T– A1×3+5dev S1 |
| capPlayoff | balanced | 65 | 65 | 100 | 42 | 20 | 97 (42) | 428 | 241 | 0 | 0 | 163/88 | 0.27 | 0.11 | C1×2 Y1×2 T3 A1×3+3dev S1 |
| c1letter | youth | 173 | 173 | 191 | 0 | 0 | – | 326 | 16 | 0 | 0 | 113/46 | 0.36 | 0.13 | C1×2 Y1×2 T– A1×3+4dev S1 |
| c1letter | talent | 10 | 10 | 12 | 0 | 0 | – | 2 | 2 | 0 | 0 | 52/38 | 0.14 | – | C– Y– T– A3×3 S20 |
| c1letter | elite | 172 | 172 | 191 | 0 | 0 | – | 310 | 22 | 0 | 0 | 119/55 | 0.41 | 0.13 | C– Y– T1×3 A2×3+4dev S1 |
| c1letter | senior | 87 | 87 | 100 | 0 | 0 | – | 372 | 12 | 0 | 0 | 93/42 | 0.46 | 0.10 | C– Y– T– A1×3+5dev S1 |
| c1letter | commercial | 89 | 89 | 101 | 0 | 0 | – | 408 | 4 | 0 | 0 | 74/31 | 0.42 | 0.07 | C– Y– T– A1×3+5dev S1 |
| c1letter | balanced | 166 | 166 | 182 | 0 | 0 | – | 202 | 26 | 0 | 0 | 135/63 | 0.33 | 0.12 | C1×2 Y2×2 T3 A1×3+3dev S1 |
| c1merit | youth | 1 | 1 | 191 | 143 | 85 | – | 665 | 355 | 0 | 0 | 285/218 | 0.36 | 0.13 | C1×2 Y1×2 T– A1×3+4dev S1 |
| c1merit | talent | 1 | 0 | 12 | 6 | 2 | – | 24 | 24 | 0 | 0 | 61/47 | 0.14 | – | C– Y– T– A3×3 S20 |
| c1merit | elite | 0 | 0 | 191 | 142 | 95 | – | 636 | 348 | 0 | 0 | 291/227 | 0.41 | 0.13 | C– Y– T1×3 A2×3+4dev S1 |
| c1merit | senior | 1 | 1 | 100 | 68 | 40 | – | 532 | 172 | 0 | 0 | 179/128 | 0.46 | 0.10 | C– Y– T– A1×3+5dev S1 |
| c1merit | commercial | 1 | 1 | 101 | 69 | 42 | – | 577 | 173 | 0 | 0 | 162/119 | 0.42 | 0.07 | C– Y– T– A1×3+5dev S1 |
| c1merit | balanced | 1 | 1 | 182 | 138 | 90 | – | 519 | 343 | 0 | 0 | 300/228 | 0.33 | 0.12 | C1×2 Y2×2 T3 A1×3+3dev S1 |
| c1meritHalf | youth | 105 | 105 | 191 | 58 | 21 | – | 482 | 172 | 0 | 0 | 181/114 | 0.36 | 0.13 | C1×2 Y1×2 T– A1×3+4dev S1 |
| c1meritHalf | talent | 5 | 4 | 12 | 2 | 1 | – | 16 | 16 | 0 | 0 | 57/43 | 0.14 | – | C– Y– T– A3×3 S20 |
| c1meritHalf | elite | 109 | 109 | 191 | 47 | 20 | – | 453 | 165 | 0 | 0 | 182/118 | 0.41 | 0.13 | C– Y– T1×3 A2×3+4dev S1 |
| c1meritHalf | senior | 63 | 63 | 100 | 18 | 2 | – | 434 | 74 | 0 | 0 | 117/66 | 0.46 | 0.10 | C– Y– T– A1×3+5dev S1 |
| c1meritHalf | commercial | 57 | 57 | 101 | 22 | 6 | – | 483 | 79 | 0 | 0 | 106/63 | 0.42 | 0.07 | C– Y– T– A1×3+5dev S1 |
| c1meritHalf | balanced | 100 | 100 | 182 | 55 | 19 | – | 349 | 173 | 0 | 0 | 201/129 | 0.33 | 0.12 | C1×2 Y2×2 T3 A1×3+3dev S1 |
| combo | youth | 73 | 73 | 128 | 60 | 26 | – | 561 | 306 | 16 | 1 | 178/110 | 0.32 | 0.12 | C1×2 Y1×2 T– A1×3+4dev S1 |
| combo | talent | 0 | 0 | 0 | 0 | 0 | – | 18 | 18 | 0 | 0 | 58/42 | 0.12 | – | C– Y– T– A3×3 S19 |
| combo | elite | 53 | 53 | 82 | 39 | 12 | – | 570 | 335 | 16 | 2 | 147/78 | 0.30 | 0.10 | C– Y– T1×3 A1×3+4dev S1 |
| combo | senior | 26 | 26 | 39 | 16 | 2 | – | 504 | 162 | 20 | 3 | 90/36 | 0.32 | 0.13 | C– Y– T– A1×3+5dev S1 |
| combo | commercial | 23 | 23 | 37 | 18 | 2 | – | 516 | 180 | 17 | 1 | 94/48 | 0.34 | 0.09 | C– Y– T– A1×3+5dev S1 |
| combo | balanced | 50 | 50 | 99 | 52 | 21 | – | 401 | 251 | 13 | 1 | 193/118 | 0.28 | 0.11 | C1×2 Y1×2 T2 A1×3+3dev S2 |

## 8. Robusthed, blokeringsregler, 100 t, seed 1

| Regel | Strategi | Blokeret | heraf mestre | Konflikter | Søster ned | Flimmer | Klubplayoff (oprykket vandt) | Bogstavskift | Bogstavskift (stige) | D-byt | D-flimmer | Op/ned | Titler/hs stige | Titler/hs dev | Divisioner |
|---|---|---:|---:|---:|---:|---:|---|---:|---:|---:|---:|---|---:|---:|---|
| none | youth | 123 | 123 | 117 | 0 | 0 | – | 394 | 132 | 0 | 0 | 97/29 | 0.30 | 0.11 | C1×2 Y1×2 T– A1×3+4dev S1 |
| none | senior | 56 | 56 | 49 | 0 | 0 | – | 445 | 85 | 0 | 0 | 76/20 | 0.35 | 0.11 | C– Y– T– A1×3+5dev S1 |
| none | balanced | 98 | 98 | 91 | 0 | 0 | – | 296 | 132 | 0 | 0 | 138/62 | 0.29 | 0.10 | C1×2 Y1×2 T2 A1×3+3dev S1 |
| meritHalf | youth | 74 | 74 | 117 | 49 | 17 | – | 483 | 221 | 0 | 0 | 146/78 | 0.30 | 0.11 | C1×2 Y1×2 T– A1×3+4dev S1 |
| meritHalf | senior | 32 | 32 | 49 | 24 | 7 | – | 485 | 125 | 0 | 0 | 100/44 | 0.35 | 0.11 | C– Y– T– A1×3+5dev S1 |
| meritHalf | balanced | 46 | 46 | 91 | 52 | 19 | – | 391 | 227 | 0 | 0 | 190/114 | 0.29 | 0.10 | C1×2 Y1×2 T2 A1×3+3dev S1 |
| merit | youth | 13 | 13 | 117 | 110 | 78 | – | 601 | 339 | 0 | 0 | 207/139 | 0.30 | 0.11 | C1×2 Y1×2 T– A1×3+4dev S1 |
| merit | senior | 10 | 10 | 49 | 46 | 24 | – | 518 | 158 | 0 | 0 | 122/66 | 0.35 | 0.11 | C– Y– T– A1×3+5dev S1 |
| merit | balanced | 8 | 8 | 91 | 90 | 54 | – | 470 | 306 | 0 | 0 | 228/152 | 0.29 | 0.10 | C1×2 Y1×2 T2 A1×3+3dev S1 |
| combo | youth | 81 | 81 | 116 | 43 | 16 | – | 536 | 290 | 25 | 0 | 143/76 | 0.30 | 0.14 | C1×2 Y2×2 T– A1×3+4dev S1 |
| combo | senior | 24 | 24 | 40 | 22 | 7 | – | 546 | 222 | 27 | 1 | 100/44 | 0.33 | 0.14 | C– Y– T– A1×3+5dev S1 |
| combo | balanced | 63 | 63 | 97 | 37 | 10 | – | 367 | 223 | 15 | 1 | 178/102 | 0.29 | 0.14 | C1×2 Y1×2 T2 A1×3+3dev S1 |

## 9. Blokeringsregler, 1.000 t, seed 0

| Regel | Strategi | Blokeret | heraf mestre | Konflikter | Søster ned | Flimmer | Klubplayoff (oprykket vandt) | Bogstavskift | Bogstavskift (stige) | D-byt | D-flimmer | Op/ned | Titler/hs stige | Titler/hs dev | Divisioner |
|---|---|---:|---:|---:|---:|---:|---|---:|---:|---:|---:|---|---:|---:|---|
| none | balanced | 1154 | 1154 | 1069 | 0 | 0 | – | 4019 | 1670 | 0 | 0 | 757/681 | 0.23 | 0.12 | C1×2 Y1×2 T1 A1×3+3dev S1 |
| none | senior | 589 | 589 | 513 | 0 | 0 | – | 5940 | 1274 | 0 | 0 | 273/219 | 0.26 | 0.11 | C– Y– T– A1×3+5dev S1 |
| meritHalf | balanced | 669 | 669 | 1069 | 485 | 182 | – | 4928 | 2579 | 0 | 0 | 1242/1166 | 0.23 | 0.12 | C1×2 Y1×2 T1 A1×3+3dev S1 |
| meritHalf | senior | 350 | 350 | 513 | 239 | 80 | – | 6323 | 1657 | 0 | 0 | 512/458 | 0.26 | 0.11 | C– Y– T– A1×3+5dev S1 |
| merit | balanced | 158 | 158 | 1069 | 996 | 624 | – | 5816 | 3467 | 0 | 0 | 1753/1677 | 0.23 | 0.12 | C1×2 Y1×2 T1 A1×3+3dev S1 |
| merit | senior | 109 | 109 | 513 | 480 | 235 | – | 6672 | 2006 | 0 | 0 | 753/699 | 0.26 | 0.11 | C– Y– T– A1×3+5dev S1 |
| combo | balanced | 644 | 644 | 1051 | 488 | 174 | – | 4932 | 2853 | 155 | 4 | 1264/1187 | 0.23 | 0.11 | C1×2 Y1×2 T1 A1×3+3dev S1 |
| combo | senior | 347 | 347 | 498 | 227 | 52 | – | 6399 | 2230 | 232 | 14 | 494/440 | 0.26 | 0.11 | C– Y– T– A1×3+5dev S1 |
| playoffcd | balanced | 1110 | 1110 | 1030 | 0 | 0 | – | 4242 | 2094 | 167 | 14 | 759/683 | 0.22 | 0.11 | C1×2 Y1×2 T2 A1×3+3dev S1 |
| playoffcd | senior | 559 | 559 | 489 | 0 | 0 | – | 6193 | 2046 | 250 | 13 | 251/197 | 0.25 | 0.12 | C– Y– T– A1×3+5dev S1 |

