# Re-review: WP15 — `claude/wp15-club-screen` 8f52160 (mod N1 i REVIEW-wp15-b349a30)

**Verdikt: GODKEND.** N1 er løst.

| Fund | Status |
|---|---|
| **N1** – hookens overgang var kun dækket af kilde-scan | **Løst.** Overgangen er nu den rene funktion `nextStageState(prev, club, stage)` i `stadiumStage.ts`, med `seen` og `floor` nøglet på klubben. Hooken kalder den, og checken kører en sekvens: A 1 → 3 (ark), Reset → B 1 (intet ark, gulv arves ikke), B 2 (ark), B 2 igen (intet), A 3 (intet). Den kører også det præcise tilfælde fra N1: begge klubber på 1, og den nye klubs første oprykning åbner arket. Første render af en ny klub åbner intet ark, heller ikke over den gamle klubs trin. Mutationen "`seen` uden klub-nøgle" dræbes nu. |

**Rest (Lav, ikke blokerende):** selve React-limen er stadig kun dækket af et kald-regex. Tre mutationer overlever:
- deps uden `club`;
- `if (next.sheet) setSheet` slået fra;
- `sessionFloor = next.floor` fjernet.

Udvid hook-regex'et med `[view?.stage, club]`, `if (next.sheet) setSheet(view)` og `sessionFloor = next.floor`.

**Egne kørsler:** `pnpm install --frozen-lockfile` og `run-checks --skip-shop` i en ren worktree giver **45 bestået / 0 fejlet / 1 skip**, og `club-stages` er grøn. Mutationer: 1 af 4 dræbt. Den dræbte er logikken; de tre overlevende er hook-limen ovenfor.

**Ikke verificeret:** hooken er ikke kørt i React eller på en enhed.
