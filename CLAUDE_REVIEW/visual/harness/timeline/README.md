# Tidslinje fra rigtig progression (samme klub: 10 min, 1 t, 10 t og 100 t)

**Hvad er kørt:** `timeline.ts` spiller én klub med den rigtige motor (`artifacts/club-empire/game/engine.ts` på `origin/main` @ `cff952c`) og den rigtige autopilot `autopilot()` fra `game/sim.ts`. Det er samme "manager"-politik, som balancechecks bruger. Seed 7 er samme seed som 100-sæsonkørslen i `engine.check.ts`. Autopiloten handler én gang pr. kampinterval (`matchSeconds`). Spilletid er den tid, motoren er kørt frem (`advance`), og der er ingen offline-tid. Hver tilstand er sendt gennem den rigtige `parseSave`, før den blev gemt.

Kør igen fra repo-roden: `tsx CLAUDE_REVIEW/visual/harness/timeline/timeline.ts`. Det kræver appens `node_modules`. Kørslen tager ca. 7 sek. og er deterministisk.

| Fil | Indhold |
|---|---|
| `state-10min.json`, `state-1h.json`, `state-10h.json`, `state-100h.json` | Udtrukket tilstand: trin efter reglerne i `00 §2.1` med hver betingelse, liga, fans, afdelinger, faciliteter, stadion, kontorer, `visualStages()` fra appens egen `game/grounds.ts`, plus det fulde, validerede save i feltet `save`. Kan indlæses i harness/web-eksport |
| `events.json` | Tidspunkter for trinskift, stadionbyggeri og bedste division |
| `timeline.ts` | Scriptet |

## 1. Resultat

| | 10 min | 1 t | 10 t | 100 t |
|---|---|---|---|---|
| **Trin (00-regler)** | **1** Grassroots | **2** Rising Talent | **2** Rising Talent | **4** Empire |
| Sæson / division (bedste) | 1 / 20 (20) | 1 / 20 (20) | 4 / 17 (17) | 94 / 1 (1) |
| Fans | 20 | 20 | 317 | 248.825 |
| Spillere | 10 | 50 | 70 | 180 |
| Afdelinger åbne | Children | alle undtagen Senior | alle 5 | alle 5 |
| `facilities` pitch / clubhouse / lockers | 1 / 2 / 2 | 5 / 5 / 5 | 7 / 7 / 7 | 18 / 18 / 18 |
| Stadion ejet / tribuneniveauer (N+S+E+W) | nej / 0 | nej / 0 | ja / 3 (1+1+1+0) | ja / 120 (30 × 4) |
| Mad / shop / parkering / VIP | 0/0/0/0 | 0/0/0/0 | 1/1/2/0 | 31/16/32/0 |
| Kontorer ejet | 0 | 1 (recruitment) | 1 | 1. Ingen HQ |
| SoMe center (`social`) | 0 | 0 | 0 | 16 |
| `visualStages` clubhouse / lockers / pitch / academy | 1/1/1/0 | 2/2/2/1 | 3/3/3/1 | 4/4/4/3 |
| `visualStages` food / shop / parking / stadion | 0/0/0/0 | 0/0/0/0 | 1/1/1/1 | 4/4/4/4 |

**Trinskift (events.json):** 1→2 efter **0,5 t**, stadion bygget efter 6,7 t, 2→3 efter **20,6 t** (bedste division ≤ 12), 3→4 efter **30,6 t** (bedste division ≤ 4), division 1 efter 38,6 t.

## 2. Hvor sandheden afviger fra de fire navngivne trin (vigtigt for kalibrering)

1. **Trin 1 varer kun ca. 30 min.** Talent-afdelingen åbner hurtigt, og alene det udløser trin 2 (`unlocked[2]`). Breddeklub-verdenen ses næsten kun i onboarding.
2. **Trin 2 varer ca. 20 timer** og dækker både "1 t" (ingen tribuner, intet stadion) og "10 t" (lille stadion med 3 tribuneniveauer). Det er det trin, spilleren ser længst. Visuelt skal trin 2 derfor kunne vokse *indefra* via bygningsniveauer (`visualStages` går fra 2 til 3 i perioden), ellers står billedet stille i ca. 20 timer.
3. **Trin 3 varer kun ca. 10 timer** (20,6–30,6 t), og **trin 4 nås efter ca. 31 timer** og varer resten af spillet. Ved 100 t har klubben været et "imperium" i ca. 70 timer.
4. **Kontorer:** Autopiloten køber aldrig kontorer ud over Recruitment (`sim.ts` har ingen kontor-handling). Kontorbetingelserne i trinreglerne (≥ 5 kontorer, HQ) bliver derfor aldrig brugt i denne kørsel. En rigtig spiller køber formentlig kontorer. **Kontorkvarteret (A's "offices"/HQ) skal derfor vises ud fra rigtige ejede kontorer, ikke ud fra trinnet.**
5. **VIP = 0** selv ved 100 t (autopiloten fikser kun tribuner, toiletter, mad, parkering, stewards, shop og marketing).
6. **Mange baner:** 18 baner ved 100 t. A har 8 træningsplots, så resten skal vises som "campus"/distrikt (som `visiblePitchPlots`).

**Forslag til kalibrering** (skal besluttes af ejeren og afprøves mod flere seeds og en rigtig spillers forløb. Intet er ændret i spillet):

| Trin | Nu (00) | Forslag | Effekt i denne kørsel (vurderet, ikke kørt) |
|---|---|---|---|
| 2 | Talent åbnet ELLER stadion ELLER ≥ 4 baner | **Stadion ejet** ELLER (Senior åbnet OG ≥ 6 baner) | Trin 1 varer til ca. 6,7 t (stadion), så "landsbyklubben" får rigtig skærmtid |
| 3 | stadion + Senior + ≥ 16 tribuneniveauer + (bedste div ≤ 12 ELLER ≥ 5 kontorer) | Behold, men brug **bedste div ≤ 14** | Trin 3 kommer lidt tidligere (ca. 15–20 t) og varer længere |
| 4 | trin 3 + (bedste div ≤ 4 ELLER HQ) + ≥ 40 tribuneniveauer | **bedste div ≤ 2** ELLER HQ | Trin 4 skubbes til ca. 35 t. Divisionsgrænserne skal genvalideres efter L1 (ny ligastruktur) |

## 3. Mapping fra spiltilstand til retning A's bygninger og niveauer

Bruges af A-renders og A-lean-renders (`lean/`) og kan genbruges af B/C.

| A-objekt (scene.js id) | Kilde i spillet | 10 min | 1 t | 10 t | 100 t |
|---|---|---|---|---|---|
| Verden/omgivelser (A-trin 1–4) | `clubStage(g)` (00 §2.1) | 1 | 2 | 2 | 4 |
| `clubhouse` | `visualStages.clubhouse` | 1 | 2 | 3 | 4 |
| `lockers` | `visualStages.lockers` | 1 | 2 | 3 | 4 |
| `pitch` (hovedbane) | `visualStages.pitch` | 1 | 2 | 3 | 4 |
| `academy` | `visualStages.academy` (0 = skjult) | – | 1 | 1 | 3 |
| `food` / `shop` | `visualStages.food` / `.shop` (0 = skjult) | – | – | 1 / 1 | 4 / 4 |
| `lot` (parkering) | `visualStages.parking` (0 = grusplads lv1 som "ingen") | lv1 | lv1 | lv1 | lv4 |
| `standN/S/E/W` | `visualStages.stands.*` (0 = ikke bygget = skjult) | – | – | 1/1/1/– | 4/4/4/4 |
| Træningsbaner (`train0..7`) | `facilities.pitch − 1`, maks. 8 plots i A (resten = campus) | 0 | 4 | 6 | 8 (17) |
| `offices` | antal ejede kontorer: 1–3 = lv1, 4–6 = lv2, 7–10 = lv3. `hq` kun hvis HQ ejes | – | lv1 | lv1 | lv1 |
| Identitets-landemærke | Findes ikke på `main` (L2). Neutral "Emerging" | – | – | – | – |

**Tal der ikke må bages ind:** klubnavn, crest, fans og division vises som RN-tekst/vektor (se `06` og `lean/`).
