# Runde 3 – QA (spor F): langtidsbaseline sæson 1–250

**Status:** Automatisk testet (simulering). Ikke uafhængigt gennemgået, ikke testet på fysisk iPhone.
**Kilde:** `origin/claude/next-integration` @ `86b2565` (motor identisk med RC 1.2.0 for økonomien; ligaens `staleDeadline` fra fix-cal-next er med).
**Data:** `qa-longrun-baseline.json` (3 seeds × 2 flagtilstande × 7 checkpoints).
**Værktøj:** `CLAUDE_REVIEW/simulations/r3-longrun.ts` + launcher `r3-longrun.mjs` (bygget på `plan18-plateau-probe.ts` fra `claude/next-gen-design`: samme seeds-formel, samme autopilot fra `sim.ts`, kampdagsskridt).

## Sådan køres den
```
node CLAUDE_REVIEW/simulations/r3-longrun.mjs --seeds 1,2,3 --seasons 250 \
  --checkpoints 1,10,25,50,100,200,250 --out /tmp/ny.json \
  --compare CLAUDE_REVIEW/impl/runde3/qa-longrun-baseline.json \
  [--worktree /sti/til/TF-B-kandidat] [--probe CLAUDE_REVIEW/simulations/r3-probes/<helper>.ts]
```
- Ca. 16 s pr. seed og tilstand (i alt ca. 1½ min; kører sekventielt med `nice`).
- `--flags off,all`: `all` betyder alle flag i registret (også runde 3-flag efter integration).
- `--compare` fejler, hvis nogen `engine`-værdi eller sæsonkæden afviger fra baselinen. Hver flagtilstand sammenlignes med baselinens OFF-kørsel. Ligastaten (`lsState`) sammenlignes kun med kørsler i samme tilstand, fordi `fix.lastMatchCredit` (B1/B1b, TF-A) bevidst ændrer karrierer i `ls`.
- Plug-ins: en probe kalder et nyt visningshjælpeværktøj (L1, L2, L3 eller L4) og sammenligner med `ref.L1`–`ref.L4`, som er beregnet ud fra rå savedata. Skabelonen er `r3-probes/example-today.ts`, der består på baselinen.

## Resultat
- **OFF og alle flag ON giver identisk økonomi og motor** for alle 3 seeds og alle 250 sæsoner: samme sæsonkæde-hash, kasse, indtægt, stadion, trup, divisioner og `engine`-hash. Det eneste, der afviger, er ligastaten (`ls`: karrierer via B1/B1b), visningen (sæsonlabel, tællere) og savestørrelsen (`clk`/`sch`, +ca. 150 byte). Det er forventet.
- Selvsammenligning (`--compare` mod sig selv) giver OK. En mutationstest med 1 kr ændret i baselinen og en ændret ls-hash blev fanget.

| Sæson | Division (seed 1/2/3) | Kasse ca. | Kapacitet / efterspørgsel | Seniorer, alder (gns./max) | Pensioneret i alt | Historik (antal/første) | Save |
|---|---|---|---|---|---|---|---|
| 1 | 19/19/19 | 356 | 40 / 39–42 | 11, 19/19 | 0 | 1/1 | 32 KB |
| 10 | 13/14/13 | 4–8 t | 820–1.120 / 790–1.104 | 14–15, 27/28 | 0 | 10/1 | 50 KB |
| 25 | 3/4/4 | 280–380 t | 7.000–7.240 / 9.800–10.900 (udsolgt) | 17–19, 25–26/34–35 | 13–14 | 25/1 | 78 KB |
| 50 | 1/2/2 | 0,68–0,91 mio. | 7.720–7.960 / 28–33 t | 21–24, 27–28/36–37 | 39–41 | 50/1 | 94 KB |
| 100 | 2/1/1 | 0,71–0,92 mio. | 7.960 / 31–38 t | 24–25, 26–27/34–37 | 107–111 | 100/1 | 111–116 KB |
| 200 | 1/2/1 | 0,70–0,92 mio. | 7.960 / 31–36 t | 23–24, 28–29/36–37 | 241–245 | **120/81** | 139 KB |
| 250 | 1/1/1 | 0,92 mio. | 7.960 / 35–38 t | 21–25, 26–27/34–35 | 313–315 | **120/131** | 143 KB |

## Observationer, der er relevante for runde 3 (kun data, ingen ændringer)
1. **L1 stadion:** Fra cirka sæson 50 stopper autopiloten ved 132 tribuneniveauer (kapacitet 7.960), og efterspørgslen er 4–5 gange større. Stadion er altså permanent udsolgt. Næste tribune koster ca. 600.000 med en kasse på 0,7–0,9 mio. Der er ingen kapacitetsgrænse i motoren, så L1 skal vise "udsolgt" og en ærlig tilbagebetalingstid. Den må ikke antyde et loft.
2. **L2 Div 1-rekorder:** `league.history` er en ring på 120 sæsoner. Ved sæson 200 starter historikken i sæson 81, og ved 250 i sæson 131. Rekorder fra før vinduet kan ikke rekonstrueres; kun `league.best` og `ls.arc.best[4]` er permanente. Div 1-titler er sjældne: seed 1 har 67 Div 1-sæsoner i vinduet og 0 titler. L2 skal kunne vise tomme rekorder ærligt.
3. **L3 aldersprofil:** Alderen er stabil (gns. 25–29, max 34–37, pensionering fra 33 år). Der går cirka 1,3 pensioneringer pr. sæson, og ingen spillere forlod klubben på anden måde. "Sikkert" er spillere med `retiring` (0–4 ad gangen), og "forventet" er sandsynlighedssummen. Referencen ved sæson 200 er 3–4 spillere inden for 1 sæson, 7–8 inden for 3 og 10–12 inden for 5.
4. **L4 badges:** Med de nuværende trin er "Title collector" på 4/4 fra cirka sæson 100 og "Climber" på 4/4 fra cirka sæson 200. "Matchday regular" og "Club history" er på 3/4. Der er altså behov for flere trin. Optjente trin er fastholdt i referencen (`display.cabinet.badges`).
5. **D5 sæsonlabel:** Med flag OFF viser `seasonDisplay` ungdomssæsonen ("Season 303" ved seniorsæson 251). Med `calendar.clubCalendar` ON vises seniorsæsonen ("Season 251"). Tælleren "Club history" følger samme mønster (302 mod 250).
6. **Arkiv/ydelse:** Savefilen vokser kun langsomt efter sæson 100 (116 → 143 KB ved 250). Tidligere spillere (`ls.alu`) er begrænset til 300 og foldes derefter ind i `alg`. Trofæposter flader ud omkring 230.

## Ikke verificeret
- Autopiloten er en grådig "engageret spiller", ikke en rigtig spiller. Spilletiden pr. sæson følger motoren (ca. 1,2 aktiv time pr. sæson).
- Offline-afregning, køb og reklamer indgår ikke i kørslen; de er dækket i `qa-matrix.md`.
