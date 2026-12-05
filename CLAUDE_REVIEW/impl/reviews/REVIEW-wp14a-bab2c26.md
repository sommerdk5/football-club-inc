# Re-review af WP14a – rettelser (Review-2)

Gren: `claude/wp14a-history-basis` @ `bab2c26`. Sammenlignet med `4685169`, som jeg reviewede først. Dato: 5.12.2026.

## Verdict: GODKEND

**R1 (topscorerløb) er lukket.**
- `RecordsView` har nu `races`, `scorers` (vindere) og `rule` fra `topScorers(g)`.
- Kortet vises ved løb eller vindere, med samme betingelse som League › Trophies.
- Checken asserter `{races, winners, rule}` deepEqual `topScorers(g)` både efter afsluttede sæsoner og midt i en sæson (løb > 0).

**De lave fund er lukket.**
- Sektion 3 fryser nu `few`/`ring` (bevidst usorteret input) og laver en JSON-sammenligning.
- Source-regexen fanger `g./ls.….sort|reverse(`.
- Milepælstilstanden asserteres mod `claimed`/`eligible`. En ny klub (`createGame`) har alle milepæle `locked` og `ready = 0`.

## Mutationer (scratch, rullet tilbage)

5 mutationer, alle **fanget**:
- alle milepæle `ready`;
- in-place sort af ringen;
- løb droppet;
- `rule` droppet;
- sortering efter ringposition i stedet for sæsonnummer.

## Nye fund

Ingen. Info: League tilføjer "League matches only…" efter reglen; hubben viser den sætning under Record book. Det er indholdsmæssigt det samme.

## Kørt af mig

`node scripts/run-checks.mjs --skip-shop` @ `bab2c26` (inkl. typecheck): **45 bestået / 0 fejlet / 1 sprunget over**. Mutationer med `--only=history-hub`.
