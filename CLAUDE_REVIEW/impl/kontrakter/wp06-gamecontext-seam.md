# WP06 – søm til WP02's GameContext-integration (ikke udført)

Ejer af ønsket: Dev-2 (WP06). Status: **ikke koblet på**, efter koordinatorens instruks. Integrationen hører til WP02, bølge 2 (`wp02-integration.md` punkt 3 på `claude/wp02-save-framework`).

WP06 har kun lagt et markeret søm (en kommentar). Det ændrer ingen opførsel.

## Hvor sømmet er

| Fil | Markør | Hvad der mangler |
|---|---|---|
| `components/ui.tsx`, `Gate` (WP06 ejer) | `// WP02 SEAM` | Skærmen "Save fra nyere version" (A-SAV-05). Den har kun "Try again" og aldrig "Start a new club". |
| `context/GameContext.tsx` (ejes ikke af WP06) | ingen markør | Se tabellen nedenfor. Filen er ikke rørt. |

## Det WP02's integration skal gøre (i `context/GameContext.tsx`, load-effekten omkring `loadSave(...)`)

1. Kald `loadSave(storage, Date.now(), warn, { framework: isFeatureEnabled('save.partASections') })`.
2. Fang `NewerSaveError` i `catch`-grenen, før den generelle fejl. Sæt en ny UI-tilstand, fx `saveError: 'newer' | 'unreadable' | null`, eller `status: 'newerSave'`. Tilstanden skal eksponeres via `useGameUi()`. `canStartNewClub` skal være `false` for en nyere save.
3. Brug `newClub(gameNow(), { framework })` i stedet for `createGame(...)` ved første start, og send `{ framework }` med til `startNewClub` (R3 i WP02).

## Det WP06 gør bagefter (UI, `components/ui.tsx` `Gate`)

- Ny gren for den nye tilstand. Overskrift: "This save is from a newer version". Tekst: opdater appen, savet er urørt. Kun knappen `Try again` (`testID="retry-load"`).
- Ingen ny feature-flag. Beskyttelsen mod nyere saves skal virke, uanset om `save.partASections` er tændt (WP02 punkt 1).
- Check: en kildetest i `game/wp06-nav.check.ts` om, at den nye gren ikke indeholder `start-new-club`.

## Hvorfor det ikke er gjort nu

Opgaven forbyder at røre `game/save/**` og `savePersistence.ts`. `NewerSaveError` findes kun på WP02-grenen og er ikke merget. Hvis man importerede den, ville WP06 afhænge af en ikke-merget gren.
