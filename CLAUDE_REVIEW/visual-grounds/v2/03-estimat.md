# V2 · 03 Opdateret estimat (agent-timer, ekskl. ventetid på ejer og enhedstest)

V0-estimatet havde "V2 polish/performance 5–8 t". Designet her gør V2 til **den centrale del** af den visuelle opdatering: organisk layout, bindevæv, kampdag og LOD. Derfor er estimatet hævet.

| # | Arbejdspakke | Indhold | Estimat |
|---|---|---|---|
| 1 | Layoutmotor (TS) | `layoutV2(game)` portes fra mocken til `components/grounds-v2/`, ren og deterministisk. Tests:<br>- determinisme (samme input = samme output)<br>- "intet flytter sig ved køb" (property-test: køb X → alle andre placeringer uændrede)<br>- "alt købt er synligt" (som kontrolarket, for alle fixtures + random saves)<br>- ingen overlap mellem fodaftryk | 3–4 t |
| 2 | Tap og kamera | `targets[]` → eksisterende `hit()`/sheets (`onBuilding`/`onStadium`/`onOffice`/`onPitch`/`onBuildStadium`), hjem- og hele-klubben-kamera, bounds fra landceller, zoom til campusblok | 1.5–2 t |
| 3 | Ny kunst (bagt, egen kode) | port med mærke, pavillon, plantekasse, lygte, skilte, busholdeplads, hæk-/hegnsstykker, vejstykker og kryds, landsokkel, minibane-tekstur; K/P/S-farvning som V0 | 2–3 t |
| 4 | Statiske lag | distrikts-Pictures (Skia), landceller, veje, stier og fliser, omgivelser; genoptagelse kun ved køb, kampdag og palet; dybde-fletning pr. distrikt | 3–4 t |
| 5 | Dynamik | spatial grid, Atlas-pass pr. distrikt, crowd/stewards/biler/busser fra `groundsState()`, træningsfigurer, densitetsprikker | 3–4 t |
| 6 | LOD og performance | zoom-trin med hysterese, frame-tids-regulator (A/B/C), idle- og baggrunds-throttle, reduce motion, lazy tekstur-load pr. tier, hukommelsesfallback til nuværende Grounds | 2–3 t |
| 7 | Overgange | landudvidelse ("græs ruller ud"), køb → distrikt-genoptag uden hak, kampdag ind/ud | 1–1.5 t |
| 8 | QA | renders × 4 paletter × fixtures + stresstest, iPhone-måling og tuning af budgetter, art-pass på komposition | 2–3 t |
| | **V2 i alt** | | **17.5–24.5 t** |

## Samlet program (revideret)

| Fase | Før (V0-README) | Nu | Kommentar |
|---|---|---|---|
| V1 (Skia bag flag, tap og sheets) | 6–9 t | 4–6 t | Layout- og tap-delen flytter ind i V2 (pakke 1–2). Tilbage er: flag, rendering af eksisterende plots og paritet. |
| V2 (organisk layout + LOD) | 5–8 t | 17.5–24.5 t | dette design |
| V3 (udrulning) | 3–5 t | 3–5 t | uændret |
| **I alt** | 14–22 t | **≈ 25–36 agent-timer** | |

## Risici
- **iPhone under 45 fps ved klasse B:** +2–3 t (færre Pictures, sammenlægning af distrikter, lavere startbudget).
- **Ejeren ønsker andre ankre eller klynge-skabeloner:** +1–2 t pr. iteration. Det er billigt, fordi alt er data i ankertabellen.
- **Kunst-iteration på nye småsprites:** +1–2 t.

## Brugt på denne opgave
Ca. 1,5 agent-timer vægur:
- layout-mock og tegner,
- 38 renders, 3 kontaktark og kontrolark,
- dokumenterne 01–03.
