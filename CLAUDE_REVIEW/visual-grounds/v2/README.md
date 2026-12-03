# Visual Grounds V2: organisk layoutdesign (kun design)

Branch: `claude/visual-grounds`. Der er ingen ændringer i app-koden (`artifacts/club-empire/**` er urørt), ingen pakker, ingen PR, ingen merge og ingen udgivelse.

| Fil | Indhold |
|---|---|
| `01-layout-design.md` | distrikter, vækstregler, slot-rækkefølge, store antal, bindevæv, udvidelse, hverdag/kampdag, klubidentitet, fuld mapping (nøgle → distrikt/anker) |
| `02-lod-performance.md` | zoom-trin, culling, figurbudget via frame-tid, Picture-caching, throttling, reduce motion, hukommelse (estimater) |
| `03-estimat.md` | opdateret agent-time-estimat |
| `kontaktark-v2-nu-vs-organisk.png` | nuværende plots vs. V2 (10 min / 1 t / 10 t / 100 t, hverdag + kampdag) |
| `kontaktark-v2-telefon-portraet.png` | 390×844 @2x: hjem og hele klubben, hverdag/kampdag, + stresstest |
| `kontaktark-v2-landskab-og-naer.png` | 844×390 @2x landskab (10 t, 100 t) + nærbillede (LOD close) |
| `kontrolark-alt-koebt-er-synligt.png` | ejet (fra spiltilstand) vs. tegnet: 83/83 OK på tværs af 5 tilstande |
| `renders/` | alle enkeltbilleder, `report.json` (sprites, figurer, culling pr. billede), `check.json`, `states.json` |
| `mock/` | `layout-v2.js` (ren layoutfunktion), `render.js` (Canvas-mock), `index.html`, `shoot.mjs`, `sheets.mjs` |

Genskab (kræver global Playwright og `/usr/bin/google-chrome`, som V0-værktøjerne):
```sh
node CLAUDE_REVIEW/visual-grounds/v2/mock/shoot.mjs && node CLAUDE_REVIEW/visual-grounds/v2/mock/sheets.mjs
```

Tilstande:
- 10 min, 1 t, 10 t og 100 t er de rigtige tidslinje-saves (seed 7) fra `components/grounds-v2/fixtures/`.
- "stress" er **syntetisk**: 100 t + 90 baner, alle kontorer og VIP 12. Den viser campusblokke og kontorparken.

Kunst: genbruger V0's bagte A+C-sprites (egen kunst). Mockens nye småting (port, pavillon, plantekasse, lygte, skilte, hække, minibaner) er vektor-pladsholdere tegnet i kode, også egen kunst. Ingen tredjeparts- eller CC0-filer.
