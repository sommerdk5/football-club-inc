# WP02 – ønskede ændringer i filer, WP02 ikke ejer

Ejer af ønsket: Dev-1 (WP02). Koordinatoren tildeler. API: `wp02-save-api.md` (v2).

Rammeværket er implementeret, men **ikke koblet på**. Appen opfører sig derfor som RC 1.2.0. Integrationen tildeles separat i bølge 2.

| # | Fil(er) / ejer | Ændring | Krav |
|---|---|---|---|
| 1 | – | Flag: rammeværket styres af ét flag, WP04's **`save.partASections`** (`serverMayDisable: false`; serveren kan ikke slukke det). Beskyttelsen mod nyere saves kører uanset flaget. | A-TEK-20–24 |
| 2 | TUNING (WP04, `game/contracts/`) | Ingen ændring. WP02's `SAVE_BUDGET_TUNING` bruger de præcise nøglenavne og værdier `save.maxBytes` = 400 000 (hård grænse, ikke 409 600), `perf.saveWriteMs` = 16 og `perf.clubYearRolloverMs` = 50. Efter merge af WP04 læses de fra TUNING (`requireTuning`) i stedet for konstanterne (TODO i `game/save/budget.ts`). `targetBytes` (250 000) forbliver lokal i WP02: kun et mål, håndhæves ikke. | A-CFG-20, A-SAV-30–31 |
| 3 | `context/GameContext.tsx` (bølge 2) | (a) Kald `loadSave(storage, Date.now(), warn, { framework: isFeatureEnabled('save.partASections') })`.<br>(b) Fang `NewerSaveError` og vis "Save fra nyere version"-skærmen uden "Start new club" (A-SAV-05).<br>(c) **Obligatorisk (R3):** brug `newClub(gameNow(), { framework })` i stedet for `createGame(...)` ved første start, og send `{ framework }` med til `startNewClub`.<br>(d) Valgfrit, kun i dev/T2: brug `measureSave(g).text` og log lokalt. | A-SAV-05, A-SAV-13, A-SAV-30 |
| 4 | – | Udgået: checks ligger i `game/save-*.check.ts`. | – |
| 5 | `testtools/**`, `components/**`, `app/**` (bølge 2+) | UI til eksport og import (A-SAV-42/43) via iOS' delingsark. Det kræver nye Expo-afhængigheder og derfor ejergodkendelse.<br>`game/save/transfer.ts` må kun `require`'s bag samme konstant-foldede gate som `game/testSaveGate.ts`. Den er ikke med i `game/save`-index.<br>Ved import kaldes `importSave(testSlotStorage(base), text, { now, gate, deviceStorage: base })`. `ImportGate.environmentOk` = det aktive testslot (`gameSaveStorage(base)` giver `testSlot: true`). Det slot findes kun, når `currentTestEnvironment().ok`, så det indebærer `currentTestEnvironment().ok` uden import af testværktøjet (testSave-allowlisten forbliver uændret).<br>Aktivering af slottet (D7-meta) sker i testværktøjet. | A-SAV-42–45, A-BEV-04 |
| 6 | `scripts/check-test-save-build.mjs` (WP03) | Udvid bundle-export-guarden med strengene `fci-save-export` og `club-empire/save/v1:pre-import:`. De må ikke findes i et produktionsbundt. | A-SAV-44 |

## Status: #3 integreret (gren `claude/wp02-gamecontext`, fra `a425c92`)

- `context/clubLoad.ts`: `saveOptions()` (flag), `loadClub`, `createClub` (første start = `newClub`, "Start a new club" = `startNewClub`), `classifyLoadError`. `GameContext` bruger kun disse; `reset` bruger også `newClub(…, saveOptions())`.
- `NewerSaveError` → `components/NewerSaveScreen.tsx` (rendres af `GameProvider`; kun "Try again", ingen "Start new club").
- #5 (kun ledninger, ingen UI): `context/saveImport.ts` – `importIntoTestSlot` bag samme konstant-foldede gate som `game/testSaveGate.ts`, med base-storage (AsyncStorage) som `deviceStorage`.
- WP16-kaldene (`kontrakter/wp16-entry.md`): `applySquadPreTick` før hver `advance`, `flushSquadQueue` + straks `save()` ved baggrund.
- **Adaptere, der skal byttes, når bølge 1/2 kombineres** (én linje hver):
  - `context/featureFlagAdapter.ts` → `export { isFeatureEnabled } from '@/game/contracts';`
  - `context/squadQueueAdapter.ts` → `export { applySquadPreTick, flushSquadQueue } from '@/game/squad/preTick';`

### Review-rettelser (REVIEW-wp02-gamecontext-80878d5)

- R1: `saveOptions(flag: (name: 'save.partASections') => boolean)`, så swappen til WP04's `isFeatureEnabled` kompilerer uændret.
- R2: `save-gamecontext` fejler, hvis `game/contracts/featureFlags.ts` eller `game/squad/preTick.ts` findes, mens adapteren stadig er stubben (kildesammenligning).
- N1: §0 (flag OFF) kun uden `EXPO_PUBLIC_FCI_FLAGS`.
- N2 (afgjort af koordinatoren): koden beholdes. `environmentOk` = aktivt testslot (`slot.testSlot === true`), hvilket indebærer `currentTestEnvironment().ok`, da slottet kun returneres, når `env.ok`. `testSave`-checken og dens allowliste røres ikke; kontrakten (#5 ovenfor) er rettet til denne formulering.
