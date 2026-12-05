# WP02 – save-rammeværk: rapport (Dev-1)

Gren: `claude/wp02-save-framework`. Grundlag: `MASTER-del-A-1.0.md` §4. API: `kontrakter/wp02-save-api.md` (v1.1). Ønsker til andres filer: `kontrakter/wp02-integration.md`.

## Hvad er ændret

Nye filer i `artifacts/club-empire/game/save/`:

| Fil | Indhold |
|---|---|
| `schema.ts` | Skematabel: `RC1.2.0` (n 0) og `TF1` (n 1, sektion `clk` rev 1). Skemaversionen ligger i top-level-nøglen `sch` = `{ id, n, min }`. `Game.version` forbliver 2. |
| `sections.ts` | Sektionsregister og `loadSection(save, name, rev)`: manglende/ugyldig sektion genskabes, højere `rev` bevares urørt og læses ikke. Ren funktion. |
| `clk.ts` | `clk` rev 1 som tom ramme `{ rev: 1 }`. Ingen tællerlogik; WP05 fylder den. |
| `watermark.ts` | Hjælpere til vandmærker (`ls.cal.md`, seniorsæson, runde) og sammenligning ("same"/"ahead"/"unknown"). Bruges endnu ikke. |
| `migrations.ts` | Migrationskæde med trin `rc120-to-tf1` (0 → 1) og `migrateSave` (ren, idempotent, migrerer aldrig ned, reparerer manglende sektioner). |
| `hash.ts` | SHA-256 i ren JS (Hermes har ingen WebCrypto) + `saveHash`. |
| `budget.ts` | Budgetter (400 KB hård grænse, 250 KB mål, 16 ms lagring, 50 ms klubår) og målekrog `measureSave` + `sectionSizes`. |
| `transfer.ts` | Eksport/import-kerne kun til testbuilds: kuvert med sha256, fjernelse af købs-/identitetsdata, fail-closed gate, import med backup. |
| `index.ts` | Samlet eksport. |
| – | (Mine interne checks ligger i `game/`, se nedenfor.) |

Nye checks (tildelt WP02): `game/save-framework.check.ts`, `game/save-persistence-framework.check.ts`, `game/save-transfer.check.ts`. De opdages automatisk af `run-checks.mjs` og har ingen `@ts-nocheck`.

Ændret: `game/savePersistence.ts` – `loadSave` har fået en valgfri fjerde parameter `{ framework: true }` samt `NewerSaveError`, `PRE_SCHEMA_PREFIX`, `MIGRATION_STAGING_KEY`, `MigrationInfo`. Uden parameteren kører præcis RC 1.2.0's sti. `game/saveCheckpoint.ts` er uændret.

**Rammeværket er slukket.** Ingen app-kode kalder det endnu, så appen opfører sig som RC 1.2.0. Det tændes via flaget og GameContext-ændringen i `wp02-integration.md`. Integrationen tildeles separat i bølge 2.

## Sådan virker migrationen (framework tændt)

1. `sch` læses før `parseSave`. Kræver savet et nyere build (`min` > buildets skema), kastes `NewerSaveError`; intet skrives, og backup bruges ikke.
2. RC-stien kører uændret (`parseSave`, backup, liga-kopier).
3. Før første trin skrives råsavet én gang under `club-empire/save/v1:pre-schema:RC1.2.0` og læses tilbage (overskrives aldrig).
4. Migration i hukommelsen. Resultatet valideres med `parseSave`, og kasse og købshistorik kontrolleres for uændrethed.
5. Resultatet skrives til `…:migrating` og læses tilbage. **Først derefter** erstattes det primære save. Til sidst ryddes `…:migrating`.
6. Fejler et skridt, indlæses savet umigreret (RC-adfærd), og næste start prøver igen.

## Krav-ID'er

| ID | Status | Bemærkning |
|---|---|---|
| A-SAV-01 | Dækket | Kun nye top-level-nøgler `sch`, `clk`; check: alle RC-nøgler byte-identiske efter migration |
| A-SAV-02 | Dækket | `loadSection` |
| A-SAV-03 | Dækket | `SCHEMAS` med id, sektioner og rev |
| A-SAV-04 | Ikke kode | `sch` og `clk` skal godkendes enkeltvis af ejeren før merge |
| A-SAV-05 | Delvist | `NewerSaveError` (intet overskrives). Den forklarende skærm er UI (GameContext/app) → `wp02-integration.md` pkt. 3 |
| A-SAV-06 | Ramme | `clk` rev 1 tom; indhold i WP05 |
| A-SAV-07 | Ramme | Vandmærke-hjælpere; lagring i `clk` er WP05 |
| A-SAV-08 | Overholdt | Ingen del B-felter |
| A-SAV-10 | Dækket | Kæde med rene trin, kan springe versioner over |
| A-SAV-11 | Dækket | Samme hash ved to kørsler (kæde og trin), testet på 31 korpus-saves |
| A-SAV-12 | Dækket | Write-then-swap; kill ved hver eneste skrivning testet |
| A-SAV-13 | Dækket | `pre-schema:<fra-id>`, skrives én gang |
| A-SAV-14 | Dækket | Trin rører ikke kasse/kvitteringer/`rng`/`config`/`ls`; loaderen kontrollerer kasse og købshistorik. Remove Ads ligger ikke i savet |
| A-SAV-15 | Delvist | Historiske saves + simulerede saves i mine checks; fuldt korpus (5–1000 t, ejerens kopier) er WP03 |
| A-SAV-16 | Dækket (design) | Del B tilføjer kun rækker i `SCHEMAS` og trin i `MIGRATION_STEPS` |
| A-SAV-20 | WP03 | Testen mod frosset `parseSave` er testagentens. Mine checks bruger `engine.ts`, som er uændret siden `390eac2` |
| A-SAV-21 | Dækket | 1.2.0 bevarer `sch`/`clk` ved indlæsning, spil og lagring; ny build migrerer ikke igen (testet) |
| A-SAV-22 | WP03 | Compat-matrix |
| A-SAV-30 | Krog | `measureSave` (serialiseringstid); klubårsskifte måles af perf-proxy i T2 |
| A-SAV-31 | Krog | 400 KB/250 KB i `SAVE_BUDGET`; flyttes til TUNING (WP04) |
| A-SAV-32 | Dækket | `clk` rammen er 9 bytes; check < 1 KB |
| A-SAV-40 | Dækket | Kuvert med alle felter og sha256, maks. 400 KB |
| A-SAV-41 | Forslag | Se åbne spørgsmål |
| A-SAV-42, 43 | Ikke kode | Transport og UI → `wp02-integration.md` pkt. 5 |
| A-SAV-44 | Kerne | `importAllowed` (fail closed: build-vagt + flag + testmiljø); bundle-vagt → pkt. 6 |
| A-SAV-45 | Dækket | Checksum, `parseSave`, normal kæde, backup før import, køb krediteres aldrig fra filen |
| A-SAV-50 | Delvist | M0 i mine checks; CI er WP03 |
| A-SAV-51–54 | Ikke WP02-kode | Builds/enheder kræver særskilt godkendelse |
| A-TEK-22, 24 | Dækket for loaderen | Slukket = RC-sti; et TF1-save indlæst slukket bevarer sektionerne |

## Tests, der faktisk er kørt

- `node scripts/run-checks.mjs --skip-shop`: **45 bestået, 0 fejlet, 1 sprunget over** (`capture-office-baseline`, som altid), heraf mine tre checks `check:save-framework`, `check:save-persistence-framework` og `check:save-transfer`. Typecheck bestået. Shop-integration ikke kørt (`--skip-shop`; ingen shop-kode berørt).
  - Første kørsel fejlede `check:testSave`, fordi en kommentar i `transfer.ts` nævnte mappenavnet for testværktøjerne (checket leder efter importører af det navn). Kommentaren er rettet, og kørslen er gentaget grøn.
- Mine egne checks (opdaget og kørt af `run-checks.mjs`). De er desuden typetjekket strengt med `tsc` og Node-typer (`@types/node`) via en midlertidig tsconfig: 0 fejl. App-`tsconfig.json` udelukker `game/*.check.ts`, så det almindelige typecheck tjekker dem ikke.
  - `save-framework.check.ts` – bestået: SHA-256 mod `node:crypto`, skemamarkør, `loadSection`, migration af 31 saves (29 historiske + ny + 3 sæsoner) med uændrede RC-nøgler og samme hash ved gentagelse, tur-retur gennem 1.2.0-parse og spil, budgetkrog.
  - `save-persistence-framework.check.ts` – bestået: slukket = RC, rækkefølge pre-schema → staging → primær → ryd staging, kill ved hver skrivning (primært save altid læsbart; genstart giver samme hash; ingen efterladt staging), fejlende skrivninger, nyere save afvist uden skrivninger, backup-sti, tur-retur ny → 1.2.0 → ny via storage.
  - `save-transfer.check.ts` – bestået: kuvert, ingen lækkede id'er, manipulation/størrelse afvist, gate, import med backup.
- Måling (Node, denne maskine): 10/50/120 sæsoner = 54/94/121 KB, serialisering ≤ 0,7 ms, migration ≤ 0,3 ms.

## Kendte fejl og risici

- **Ikke koblet på.** Uden GameContext-ændringen og flaget gør rammeværket intet i appen.
- En ugyldig sektion genskabes, og det ugyldige indhold gemmes ikke (spec siger "genskabes"). Det kan koste data, hvis en fremtidig fejl skriver en ugyldig sektion.
- Før-migrationskopien er en fuld kopi af savet (i dag ca. 50–120 KB) og bliver liggende. Den midlertidige staging-kopi ryddes.
- Skrivesikkerheden antager, at hvert `AsyncStorage.setItem` er atomart pr. nøgle (som RC's egen backup-regel).
- En ny klub får først `sch`/`clk` ved næste start (forslag i `wp02-integration.md` pkt. 3d).
- `NewerSaveError` vises i dag af den eksisterende generiske fejlskærm (uden "Start new club"). Det er sikkert, men det er ikke den forklarende skærm, som A-SAV-05 kræver.

## Konsekvenser for eksisterende saves

- Med flaget slukket: ingen. Saves skrives byte-identisk med RC 1.2.0.
- Med flaget tændt: et RC 1.2.0-save får `"clk":{"rev":1}` og `"sch":{"id":"TF1","n":1,"min":0}` sidst i objektet. Intet andet ændres. Desuden skrives nøglen `club-empire/save/v1:pre-schema:RC1.2.0` én gang. Savet kan stadig indlæses, spilles og gemmes af RC 1.2.0 uden tab.

## Åbne spørgsmål

1. **A-SAV-41 `shopReceiptIds`:** forslaget er, at eksport og import sætter feltet til `[]` (det indeholder både købs-id'er og clawback-ledger) og `testAdClaimedAt` til 0. Savet validerer så i `parseSave`, og køb krediteres kun fra serveren. Ejer/review bør bekræfte, at et tomt felt i testslottet ikke kan få staging-serveren til at kreditere igen.
2. **A-SAV-04:** `sch` (markør) og `clk` (sektion) skal godkendes enkeltvis af ejeren før merge.
3. **Nyere-save-politik:** `min` i markøren afgør, om et ældre build må spille et nyere save. TF1 sætter `min = 0` (1.2.0 må spille det). Hvert senere trin skal tage stilling til `min`.
4. Skal en ugyldig sektion gemmes i karantæne (som `lsq`) i stedet for blot at blive genskabt? Det ville kræve endnu en ny sektion (A-SAV-04).
5. Eksport-UI og -transport kræver nye Expo-afhængigheder (delingsark/filvælger) → ejergodkendelse.
