# WP02 – ønskede ændringer i filer, WP02 ikke ejer

Ejer af ønsket: Dev-1 (WP02). Koordinatoren tildeler. API: `wp02-save-api.md`.

Rammeværket er implementeret, men **slukket**: ingen app-kode kalder det endnu, så appen opfører sig præcis som RC 1.2.0 (A-TEK-22). Følgende skal til, før TF1 kan bruge det.

| # | Fil(er) / ejer | Ændring | Krav |
|---|---|---|---|
| 1 | `game/config/**` (Dev-2, WP04) | Flag **`saveFramework`** i flagregistret: kompileret standard `false`, ejer WP02, tændes i TF1. Serveren må slå det fra; det er sikkert, fordi en slukket loader bevarer `sch`/`clk` urørt (RC-adfærd, A-TEK-24) og aldrig migrerer ned. | A-TEK-20–24 |
| 2 | `game/config/**` (Dev-2) | TUNING-nøgler (del A-budget, ikke økonomi): `save.maxBytes` = 409600 (bytes, hård T3-grænse), `save.targetBytes` = 256000 (bytes, mål ved 1.000 t, `provisional`), `perf.saveMs` = 16 (ms), `perf.yearChangeMs` = 50 (ms). Når de findes, læser WP02 dem i stedet for `SAVE_BUDGET` (signaturen `measureSave(save, clock, budget)` bevares). | A-CFG-20, A-SAV-30–31 |
| 3 | `context/GameContext.tsx` (ingen ejer i bølge 1) | (a) `loadSave(storage, Date.now(), warn, { framework: isEnabled('saveFramework') })`. (b) Fang `NewerSaveError` og vis "Save fra nyere version"-skærmen (A-SAV-05) uden "Start new club"-knap; i dag falder den til den generiske fejlskærm med beskeden, hvilket er sikkert (intet overskrives), men ikke den forklarende skærm. (c) Valgfrit, kun i dev/T2: brug `measureSave(g).text` som skrivetekst og log `m` lokalt (ingen netværk). (d) Valgfrit: kør `migrateSave` på `createGame(...)`-resultatet, så en ny klub får `sch`/`clk` straks og ikke først ved næste start. | A-SAV-05, A-SAV-30 |
| 4 | `scripts/run-checks.mjs` (Test, WP03) | Opdag også `game/save/*.check.ts` (tre filer i dag: `framework`, `persistence`, `transfer`). Indtil da har filerne `// @ts-nocheck`, fordi app-`tsconfig.json` kun udelukker `game/*.check.ts`; tilføj gerne `"game/save/*.check.ts"` til `exclude`, så kan linjen fjernes. | A-TEK-10 |
| 5 | `testtools/**`, `components/**`, `app/**` (ingen ejer i bølge 1) | UI til eksport/import (A-SAV-42/43): knap i testpanelet / skjult i indstillinger; transport via iOS-delingsark (kræver fx `expo-sharing` + `expo-document-picker`, nye afhængigheder → ejergodkendelse). `game/save/transfer.ts` skal kun `require`'s bag samme konstant-foldede gate som `game/testSaveGate.ts`, så modulet ikke kommer i produktionsbundtet. Import skal skrive gennem test-slot-storage (`testtools/testSave.ts`), ikke produktionsnøglerne. `ImportGate.environmentOk` = `currentTestEnvironment().ok`. | A-SAV-42–45, A-BEV-04 |
| 6 | `scripts/check-test-save-build.mjs` (Test, WP03) | Udvid bundle-export-guarden med strengene `fci-save-export` og `club-empire/save/v1:pre-import:`: de må ikke findes i et produktionsbundt, når UI'et (pkt. 5) er koblet på. | A-SAV-44 |

Intet af ovenstående er nødvendigt for, at WP02's egne checks består.
