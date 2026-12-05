# H · Opfølgning på F-samlet

**PROTOTYPE – ikke testet på iPhone.** Alle ark er HTML-prototyper renderet med Playwright/Chromium (390×844 pt, @2x). Tal kommer fra motorens rigtige formler (game/config.ts, engine.ts) og fra 10 t- og 1000 t-tilstanden, medmindre arket siger "illustrative".

## Ark (ark/*.png, hver ≤ 3 MB)

| # | Fil | Viser | Anbefaling |
|---|-----|-------|------------|
| 1 | `01-app-ikon.png` | Nuværende ikon mod retning A og A′: 1024 px, 180 px, hjemmeskærm (lys og mørk baggrund, generiske nabo-ikoner) og Spotlight/Indstillinger (40/29 pt) | Skift til A (eller A′ med tydeligere projektører). Navnet "Football Club Inc" bliver afkortet på hjemmeskærmen og kræver et kortere visningsnavn. Ca. 1 dag. |
| 2 | `02-talent-farve.png` | Hindbær mod dagens rød: swatches, chips, WCAG-kontrast, simulering af protan, deutan og tritan (ΔE2000) samt en rigtig Talent-skærm før og efter | Brug hindbær `#D9467A` som fyld og `#A3254F` som tekst (6,92:1). Rød bruges kun til tab og fejl. Svageste par er Talent ↔ Youth under tritanopi (ΔE 12,2 mod 12,9 i dag). Ca. ½ dag. |
| 3 | `03-big-shoulders.png` | Store beløb i HUD og kort med Big Shoulders mod Inter, Dynamic Type op til xxxLarge og en glyftest | Behold Big Shoulders til tal på 15 pt og derover med tabelcifre, og Inter under 15 pt. Vis højst 4 betydende cifre i HUD og på knapper. |
| 4 | `04-butik.png` | Shop med 1 tryk (kassen i HUD åbner Shop, og History erstatter More), "≈ N min of income" pr. pakke og et dynamisk mål "What this can buy now" for 10 t og 1000 t | Brug både A og B. Pakker og priser er uændrede, og målet beregnes med Business' egne prisfunktioner. Ca. 2–2,5 dage. |
| 5 | `05-sejrschance.png` | Fem bånd erstatter "74 %" (Strong favourite ≥ 75, Favourite 60–74, Even 40–59, Underdog 25–39, Big underdog < 25) med ord og 5 pips. Vist for liga og pokal | Brug båndene begge steder. Ca. ½ dag. |
| 6 | `06-talent-begivenhed.png` | Rolig navy "museums"-ark, højst én gang pr. klubår og uden konfetti. Arket viser tre fakta (hvorfor særlig, generation, rekord), en debut-tidslinje og valget Fast-track/Normal. Der er også en fallback uden ark | Godkend arket. Fast-track er en ny motorindstilling og kræver ejerens ja. Ark 1–1,5 dag, fast-track 1–2 dage. |
| 7 | `07-stadion-trin.png` | Stadionet i 6 trin som strip, skærmen ved trinskift, note om klubfarver og et skøn over grafikindsatsen | Lancér med de 5 trin, der allerede findes i `visualStages()` i koden, plus trinskift-arket. Vektor-arenaerne bruger allerede `club.primary`. Trin 6 ("Ring") og omfarvning kommer senere. Samlet ca. 2,5–4,5 dage. |
| 8 | `08-direkte-handlinger.png` | Tryk på en række i spillerlisten folder Train/Sell/Card ud (swipe er genvej). Select giver flere valg med samlet konsekvens (kasse, løn, hvem der rykker op), og der er direkte Move up i Talent | Gå efter tryk-for-at-folde-ud og Select. Alle konsekvenser bruger de eksisterende formler. 3–4 udviklerdage. |
| 9 | `09-rettede-overlap.png` | Overlap i F-skærmene før og efter, med tabel fra DOM-tjek | Hovedfejlen var en gennemsigtig dok, så teksten i "Needs you"-kortet ved 1000 t lå under knapperne. Den er rettet i kittet sammen med chips, badge, arkiv og kickers. De 2 overlap der er tilbage (pokal-stempel og kampbanner) er bevidste. |

## Øvrige filer
- `png/`: alle 46 F-skærme genrenderet med rettelserne, plus de nye `h*`-skærme (61 i alt). Mindste skrift er 12 pt, og der er ingen for små trykflader.
- `src/`: kopi af F-kittet med rettelser. De nye filer er `screens-h.js`, `sheets-h.js`, `overlap-check.js` og `colour.js`.
- `ark/*.html`: kilderne til arkene.
- `overlap-before-after.json`: resultatet af overlap-tjekket.
- Sådan genskabes alt (fra denne mappe):
  - Alle skærme: `nice -n 19 node src/render.js`. Tilføj et skærm-id for kun at rendere én skærm.
  - Ark: `nice -n 19 node src/sheets-h.js [01–09]`.
  - Overlap-tjek: `node src/overlap-check.js`.

## Åbne spørgsmål til ejeren
1. Hvilket kortere visningsnavn skal bruges under ikonet, fx "FC Inc" eller "Club Inc"?
2. Må Fast-track (auto-træning af én talent) indføres som ny motorindstilling?
3. Salgspris: i dag er den `floor(niveau × 0,5)`, så Schneider koster $80. F-samlets "fair value" ($276K) kræver en ny formel. Skal den godkendes?
4. Skal stadiontrinnet følge tribunernes gennemsnit (som koden gør i dag) eller det samlede antal pladser?
5. Grænserne for sejrsbåndene bør kalibreres ved at simulere mange kampe. Pokalen (lodtrækning og straffe) bør også have sin egen kalibrering.
6. Hvem tegner trin 6 ("Ring")? Og hvornår skal omfarvning i klubfarver gennemføres?
7. Hindbær og Big Shoulders skal testes på 2–3 fysiske iPhones (SE, 15, Pro Max) i dagslys.
8. Der findes ingen gemt 100 t-tilstand med priser. Butiksmålet er derfor vist for 10 t og 1000 t.
