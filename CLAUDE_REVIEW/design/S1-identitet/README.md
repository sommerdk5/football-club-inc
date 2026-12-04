# S1 · Visuel identitet og designsystem (PROTOTYPE)

Alt her er HTML/CSS-prototyper, renderet med Playwright/Chromium (390×844 pt @2x). **Intet er testet på iPhone.** Ingen app-kode er ændret. "Før"-billeder er de rigtige baseline-captures fra `00-baseline/screens/` (RC 1.2.0; `sh-02` er rekonstrueret iOS-sandbox).

## Leverancer
| Fil | Indhold |
|---|---|
| `tokens.css` / `tokens.md` | Fælles tokens for S2–S4: farver, 7 typestørrelser, spacing, radier, elevation, motion (inkl. Reduce Motion) |
| `png/01-designsystem.png` | Style tile: palet med roller, kontrasttabel, typeskala, knapper/segmenter/chips/rækker/HUD, elevation, bevægelsesprincipper, kort-kunst ↔ UI |
| `png/02-ikonsaet.png` | 40 egne ikoner (24-pt grid, 2 pt streg) med nærmeste SF Symbol, badge-varianter, mønt-glyf |
| `png/03-identitet-ikon-wordmark-crest.png` | App-ikon før + 3 retninger (A anbefalet), wordmark, klubmærkesystem før/efter, 24 farvepar, divisions-badges, stjerner |
| `png/04-foer-efter-club-home.png` | Før/efter Club-fanen (nav-03) |
| `png/05-foer-efter-squad-senior.png` | Før/efter Squad › Senior (sq-06) |
| `png/06-foer-efter-spillerkort.png` | Før/efter spillerkort (sq-07) |
| `png/07-foer-efter-shop.png` | Før/efter Club shop (sh-02) |
| `png/after-*.png` | De fire "efter"-skærme alene, 780×1688 |
| `src/` · `tools/` · `fonts/` | Kilder (`icons.js`, `crest.js` kan genbruges af S2–S4), render-scripts, Big Shoulders + OFL-licens |

Genskab: `cd S1-identitet && NODE_PATH=$(npm root -g) nice -n 19 node tools/render.js src/<fil>.html png/<ud>.png [w h full dsf]` og `node tools/render-compare.js`.

## Bevares (eksplicit)
- **Paletten "Floodlit Saturday"** – navy, guld, græs, kridt. Den er allerede spillets egen og hænger sammen med A+C-grounds-kunsten. Ingen ny farveverden.
- **Navy header** med klubmærke til venstre og kasse til højre; HUD med netto og kampdag.
- **"Chunky" knapper med farvet bundkant** og **kridt-kort med 3 pt kant** – det er det, der allerede giver spil-følelse frem for web.
- **Isometrisk grounds-kort som helt** på Club-fanen; kunsten røres ikke.
- **Inter** til al UI-tekst; alle tekster, data og flows.
- **Klubmærkets data** (3 former, primær/sekundær, kortnavn) – ingen save-ændring.
- **Butikkens ærlighed**: "Optional", "Review"-trin, ingen "Best value", nedtællinger eller overstregede priser.

## Ændres – og hvorfor
1. **Klubmærke**: i dag løber baren *gennem* initialerne ("TBR" ligner overstreget, ses i hver header). Baren flyttes under bogstaverne, emalje-glans, automatisk navy-kontur når farverne er for ens (fx hvid/gul), bogstaver droppes ≤ 28 pt. Samme komponent på stadionskiltet.
2. **Tal-font**: Big Shoulders Bold (**SIL OFL 1.1**, fri til indlejring i apps) kun til kasse, nedtælling, score, priser og wordmark. Giver "stadion-scoreboard"-genkendelighed og smallere tal i headeren. Alternativ uden ny font: Inter Display/tabular (også OFL).
3. **Typeskala 18 → 7 størrelser** (11/13/15/17/20/24/32) mappet til iOS-tekststile (Dynamic Type). Løbende tekst min. 13 pt; 11 pt kun til versal-labels. I dag er ca. 28 % af teksten ≤ 11 pt (mindst 8,3 pt).
4. **Trykflader 44 pt**: segmenter (31 → 44), HUD-piller (30 → 44), Review-knapper (33 → 44), kortkontroller.
5. **Ét ikonsæt** (egne SVG'er, SF-kompatibel stil) i stedet for Feather + Ionicons + SF; native fanebar beholder SF Symbols (navne angivet). Mønt-glyf ved alle pengebeløb.
6. **Farveroller**: + penge på lys baggrund = #1B7A43 (gammel #2E7F45 fejler på baggrund), alarm-rød #E4482F kun som fyld (fejler som tekst), afdelingsfarver får tekst-varianter. **Forslag:** Talent #E4482F → #D9467A, så rød kun betyder advarsel/tab.
7. **App-ikon**: nuværende er et detaljeret, foto-agtigt billede med tre linjer tekst – ulæseligt ved 60 pt og ligner "generisk AI-ikon". Retning **A "Floodlit crest"** (guldkantet skjold med isometrisk bane, projektørstråler) anbefales; B (isometrisk bane) er stærk til App Store-screenshots.
8. **Komponenter**: spillerrække med niveau-disk, flag, hjemmeavls-ikon og karrierevej som 5 farvede afdelings-prikker; karriere som tidslinje; butikspakker med egen mønt-stak-illustration (højere stak = større pakke).
9. **Fanebar**: vist som iOS 26 flydende glas (det NativeTabs faktisk tegner) – web-baseline viser hvid Feather-bar.

**Afvejning (ærligt):** den nye header er ca. 22 pt højere (HUD 44 pt + quick-knapper 52 pt). Forslag til S2: headeren kollapser til én linje (mærke · navn · kasse) ved scroll. Squad-skærmen flytter 4 forklarende afsnit uændret bag en (i)-knap – endelig placering er S2/S3's beslutning.

## Før/efter-liste
| Skærm | Før | Efter | Vigtigste forskel |
|---|---|---|---|
| Club home | `nav-03-club-10h` | `after-club` | mærke, tal-font, 44-pt HUD, kort-overlay 9 → 11/17 pt, glas-kontroller |
| Squad › Senior | `sq-06-senior-10h` | `after-squad` | første spillere synlige uden scroll (i dag starter de ca. 740 pt nede), stat-fliser, karriere-prikker |
| Spillerkort | `sq-07-player-card-10h` | `after-player` | stor niveau-disk, handlinger i én 44-pt række, karriere-tidslinje |
| Club shop | `sh-02-shop-ios-sandbox` | `after-shop` | fælles undertekst vist én gang, pris i tal-font, mønt-stakke, 44-pt knapper (kun præsentation) |

## Tilgængelighed (beregnet WCAG-kontrast, `src/crest.js` `contrastRatio`)
| Par | Ratio | |
|---|---|---|
| Navy tekst på kridt #FFFBF0 | 15,45 | OK |
| Sekundær #5E6253 på kridt / baggrund | 6,07 / 5,47 | OK |
| + penge #1B7A43 på baggrund (ny) | 4,68 | OK |
| + penge #2E7F45 på baggrund (gammel) | 4,32 | **fejler** |
| Alarm #E4482F som tekst på kridt | 3,86 | **fejler** → kun fyld |
| Destruktiv/− penge #B3261E på kridt | 6,32 | OK |
| Guld på navy / mint på navy / rose på navy | 9,73 / 10,81 / 8,41 | OK |
| Knaptekst #FFF8EC på græs | 5,09 | OK |
| Youth-orange / Academy-blå som tekst | 2,27 / 3,59 | **fejler** → ink #A84A0C 5,56 / #2F5BD3 5,71 |
| Guld-ink #7A5A00 på kridt / guld-soft | 6,17 / 5,61 | OK |
| Navy-300 #A9B3C9 på navy (labels) | 7,59 | OK |
| Divisions-badges (navy på guld/sølv/bronze, #12592F på græs-soft) | 9,7 / 10,5 / 8,5 / 7,2 | OK |

Talent #D9467A klarer hverken hvid (3,89) eller navy (3,88) tekst → bruges kun som prik/stribe; tekst i #A3254F (6,92). Farve står aldrig alene (afdelinger har altid navn, divisions-badges altid "DIV n"). Reduce Motion: alle overgange bliver fades ≤ 120 ms, ingen partikler/fjeder (se `01-designsystem.png`).

## Estimeret implementeringsindsats (ESTIMAT, ikke planlagt)
| Del | Estimat |
|---|---|
| Tokens i `constants/colors.ts` + typografi-konstanter (`ui.tsx` `F`/stile), Dynamic Type-loft | 1–2 dage |
| `Crest` + `CrestMark` (ClubBrand) omskrevet, auto-kontrast, LOD | 0,5–1 dag |
| Big Shoulders via `expo-font` (tal-komponent `<Num>`) | 0,5 dag |
| `Btn`/`Seg`/`Card`/HUD til 44 pt + radius/kanter | 1–2 dage + visuel regressionsrunde |
| Ikonsæt som `react-native-svg`-komponenter (40 stk.) + udskiftning af Feather/Ionicons | 2–3 dage |
| Spillerrække, karriere-tidslinje, butiksrækker | 2–3 dage (overlap med S3/S4) |
| App-ikon retning A i endelig 1024-version + alternative størrelser | 1 dag design |
| **I alt** | **ca. 8–13 udviklerdage**, kan tages trinvis (tokens + mærke + 44 pt først) |

## Åbne spørgsmål til ejeren
1. Godkendes **Big Shoulders** (OFL) som tal-/wordmark-font, eller skal vi blive i ren Inter?
2. **App-ikon**: retning A (skjold), B (isometrisk bane) eller beholde det nuværende? Et nyt ikon er synligt for eksisterende spillere.
3. Må **Talent-farven** flyttes fra rød til hindbær (#D9467A)? Den ses også på kortets afdelings-chips.
4. Skal **knapper** gå fra fuld pille til radius 14 (mere "spil-knap"), eller beholdes pillen?
5. Skal kit-mønstre (bånd/skærf/halve/ringe) senere kunne vælges i "Found your club"? (Kræver save-felt – derfor ikke i 1.x.)
6. Kollapsende header ved scroll (koordineres med S2)?
