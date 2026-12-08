# WP02 – offentlig API for save-rammeværket (kontrakt)

| Felt | Værdi |
|---|---|
| Ejer | Dev-1 (WP02), gren `claude/wp02-save-framework` |
| Kontraktversion | **2.1** (v2.1 er additiv; v2 var brydende ændringer i forhold til v1.1 efter review; se §6 Ændringslog). Ændres kun med besked i commit-beskeden: "contract wp02-save-api vN" |
| Krav | A-SAV-01–03, 05, 07, 10–14, 20–21, 30–32, 40–41, 44–45 (dækning: `wp02-rapport.md`) |

Alle stier er relative til `artifacts/club-empire/`. Alle funktioner i `game/save/**` er rene (ingen React Native, ingen I/O) undtagen dem, der tager en `SaveStorage`.

**Import:** `game/save` (index) eksporterer schema, sections, clk, watermark, migrations, hash, budget og copies. **`game/save/transfer.ts` re-eksporteres ikke.** Den må kun importeres eksplicit og kun bag D7-byggegaten, så den aldrig kommer med i et produktionsbundt.

## 1. Hvor skemaversionen ligger

- `Game.version` forbliver **2**, fordi RC 1.2.0 afviser alt andet. Den ændres aldrig.
- Skemaversionen ligger i en ny top-level-nøgle **`sch`** (`SCHEMA_KEY`): `{ "id": "TF1", "n": 1, "min": 0 }`.
  - `id` er det navngivne skemaversion-id (A-SAV-03).
  - `n` er en ordinal: RC 1.2.0 = 0, TF1 = 1, TF2 = 2 osv.
  - `min` er den laveste skema-ordinal, der sikkert kan spille savet.
  - Mangler `sch`, eller er den ugyldig, er savet RC 1.2.0 (`n = 0`).
- Sektioner er top-level-nøgler med eget `rev` **inde i** sektionen, fx `clk: { "rev": 1 }` (A-SAV-01). `ls`, `Career`, `Alumnus`, `Stint`, `g.config` og `LS_REV` røres ikke.
- RC 1.2.0 bevarer ukendte top-level-nøgler ved indlæsning og lagring. Derfor overlever `sch` og `clk` turen ny → 1.2.0 → ny (A-SAV-21).

| id | n | min | sektioner |
|---|---|---|---|
| `RC1.2.0` | 0 | 0 | – |
| `TF1` | 1 | 0 | `clk` rev 1 |

`clk` rev 1 er en tom ramme, `{ rev: 1 }`. WP05 fylder den.

### Sektionsreglen (koordinatorbeslutning 5.12.2026)
- **Enhver formændring af en sektion kræver et rev-bump og et upgrade-trin.** Det gælder nye, fjernede og omtypede felter og også en strammere `valid`.
- En form, som et build nogensinde har skrevet for (navn, rev), skal forblive gyldig. Den skal stå i `SECTION_SHAPE_SAMPLES` i `game/save-framework.check.ts`, og checken fejler ellers.
- WP05's felter i `clk` rev 1 er tilladt, fordi ingen build har skrevet `clk` endnu. Når TF1 er ude, kræver ændringer rev 2.
- En ugyldig sektionsværdi lægges i karantæne under `SECTION_QUARANTINE_PREFIX`, før den genskabes. Karantænekopien skrives og læses tilbage. Lykkes det ikke, migreres savet ikke.

## 2. Storage-nøgler (låst format)

| Nøgle | Format | Regel |
|---|---|---|
| `PRE_SCHEMA_PREFIX` | `club-empire/save/v1:pre-schema:<fraSkemaId>:<clubId>:<sha256(råsave)[0..12]>` | `clubId` er savets `identitySeed` (decimalt), eller `none`. Én nøgle pr. save: samme indhold giver samme nøgle. En værdi, hvis sha256 passer til nøglen, overskrives aldrig (ligger der en anden sådan værdi, migreres der ikke). En værdi, der ikke hasher til nøglens sha (revet skrivning, løgnagtig disk), er bevisligt affald og erstattes af den verificerede kopi (skriv + læs tilbage), før primærsaven røres (v2.1) |
| `PRE_IMPORT_PREFIX` | `club-empire/save/v1:pre-import:<now ms>`, ved kollision + `-<sha256(nuværende)[0..8]>` | Skrives i test-slottet før import og læses tilbage |
| `SECTION_QUARANTINE_PREFIX` | `club-empire/save/v1:section-quarantine:<sektion>:<sha256(JSON(værdi))[0..16]>` | Idempotent. Højst de **5 nyeste** (`QUARANTINE_KEEP`), med samme indeks og regler som R11 |
| `COPIES_INDEX_KEY` | `club-empire/save/v1:copies` = `{ "v": 1, "preSchema": [...], "preImport": [...], "quarantine": [...] }` | Ældste først |
| `MIGRATION_STAGING_KEY` | `club-empire/save/v1:migrating` | Skriveprøve. Værdien er `''`, når ingen migration kører |

**Oprydning (R11, koordinatorbeslutning):**
- Pr. type beholdes højst de **2 nyeste** kopier. For pre-schema beholdes desuden alle kopier af den **aktive klub** (samme `clubId`), og den kopi, der lige er skrevet, slettes aldrig.
- "Slet" betyder, at nøglen sættes til `''`.
- Kun nøgler med den rette præfiks, som står i indekset, kan slettes. Et manipuleret indeks kan altså aldrig ramme `SAVE_KEY`.
- Indekset skrives før sletningen. Et kill imellem efterlader kun en forældreløs kopi.

## 3. Moduler og signaturer

### `game/save/schema.ts`
```ts
export const SCHEMA_KEY = 'sch';
export type SchemaMarker = { id: string; n: number; min: number };
export type SchemaDef = SchemaMarker & { sections: Readonly<Record<string, number>> };
export const SCHEMAS: readonly SchemaDef[];
export const RC_SCHEMA: SchemaDef;       // RC1.2.0, n 0
export const CURRENT_SCHEMA: SchemaDef;  // TF1, n 1
export function readSchema(save: unknown): SchemaMarker;          // manglende/ugyldig => RC
export function schemaByN(n: number): SchemaDef | undefined;
export function markerOf(def: SchemaDef): SchemaMarker;
export function isTooNewForBuild(marker: SchemaMarker, build?: SchemaDef): boolean; // marker.min > build.n
```

### `game/save/sections.ts`
```ts
export type SectionValue = { rev: number } & Record<string, unknown>;
export type SectionDef = { name: string; rev: number; create(save: Record<string, unknown>): SectionValue; valid(value: unknown): boolean };
export const SECTIONS: Readonly<Record<string, SectionDef>>;
export type SectionLoad =
  | { state: 'ok'; value: SectionValue }
  | { state: 'created'; value: SectionValue; replaced?: unknown }  // replaced = kasseret ugyldig værdi (til karantæne)
  | { state: 'newer'; value: null };
export function loadSection<T extends Record<string, unknown>>(save: T, name: string, rev: number): { save: T; load: SectionLoad };
export function sectionRev(value: unknown): number | null;
```

### `game/save/clk.ts`, `game/save/watermark.ts`
```ts
export type ClkV1 = { rev: 1 } & Record<string, unknown>;
export const CLK_SECTION: { name: 'clk'; rev: 1; create(): ClkV1; valid(v: unknown): boolean };
export type Watermark = { md: number; season: number; round: number };
export function currentWatermark(save: unknown): Watermark;
export function validWatermark(value: unknown): value is Watermark;
export function sameWatermark(a: Watermark, b: Watermark): boolean;
export function compareWatermark(stored: unknown, now: Watermark): 'same' | 'ahead' | 'unknown';
```

### `game/save/migrations.ts`
```ts
export type MigrationStep = { id: string; from: number; to: number; apply<T extends Record<string, unknown>>(save: T): T };
export const MIGRATION_STEPS: readonly MigrationStep[];   // [ 'rc120-to-tf1' (0 -> 1) ]
export type MigrationResult<T> = { save: T; from: SchemaMarker; to: SchemaMarker; applied: string[];
  quarantine: { name: string; value: unknown }[] };       // ugyldige sektionsværdier, der erstattes
export function migrateSave<T extends Record<string, unknown>>(save: T, target?: SchemaDef, steps?: readonly MigrationStep[]): MigrationResult<T>;
export class MigrationError extends Error {}
```
- `steps` er kun til checks.
- Garanti: `migrateSave` er ren og idempotent (samme hash) og migrerer aldrig ned.
- Et trin ændrer aldrig `cash`, `shopReceiptIds`, `testAdClaimedAt`, `rng`, `ls` eller `config`.

### `game/save/hash.ts`
```ts
export function sha256Hex(text: string): string;
export function saveHash(save: unknown): string;   // sha256Hex(JSON.stringify(save)); en streng hashes som den er
```

### `game/save/budget.ts`
```ts
export const SAVE_BUDGET: { hardLimitBytes: 400000; targetBytes: 250000; saveMs: 16; yearChangeMs: 50 };
export const SAVE_BUDGET_TUNING_KEYS: { hardLimitBytes: 'save.maxBytes'; saveMs: 'perf.saveWriteMs'; yearChangeMs: 'perf.clubYearRolloverMs' };
export const SECTION_MAX_BYTES = 1024;
export function utf8ByteLength(text: string): number;
export type SaveMeasurement = { bytes: number; serializeMs: number; overHardLimit: boolean; overTarget: boolean; overSaveMs: boolean };
export function measureSave(save: unknown, clock?: () => number, budget?: SaveBudget): { text: string; m: SaveMeasurement };
export function sectionSizes(save: Record<string, unknown>): Record<string, number>;
```
- 400 KB = 400 000 bytes (koordinatorbeslutning). Tallet svarer til WP04's TUNING-nøgle `save.maxBytes`.
- Når TUNING er merget, sender kalderen værdierne derfra med i `budget`.

### `game/save/copies.ts`
```ts
export const PRE_SCHEMA_PREFIX, PRE_IMPORT_PREFIX, SECTION_QUARANTINE_PREFIX, COPIES_INDEX_KEY; export const COPIES_KEEP = 2; export const QUARANTINE_KEEP = 5;
export function clubIdOf(save: unknown): string;
export function preSchemaKey(fromSchemaId: string, save: unknown, raw: string): string;
export function preSchemaContentMatches(key: string, content: string): boolean; // v2.1: indholdet hasher til nøglens sha
export function quarantineKey(section: string, value: unknown): string;
export function recordCopy(storage: SaveStorage, kind: 'preSchema' | 'preImport' | 'quarantine', key: string, protect?: (key: string) => boolean): Promise<string[]>; // returnerer slettede nøgler
```

### `game/save/transfer.ts` (kun testbuilds; IKKE i index)
```ts
export const EXPORT_FORMAT = 'fci-save-export'; export const EXPORT_FORMAT_VERSION = 1;
export const EXPORT_MAX_BYTES = 400000;
export { PRE_IMPORT_PREFIX };
export type TestSlotStorage = SaveStorage & { readonly testSlot: true };   // D7 testSlotStorage
export type BundleVariant = 'test-app' | 'internal' | 'production';
export type ExportEnvelope = { format; formatVersion; schemaVersion; appVersion; bundleVariant; createdAt; sha256; save: string };
export type DeviceShopState = { shopReceiptIds: readonly string[]; testAdClaimedAt: number };
export function stripIdentifiers(save: Record<string, unknown>): { save: Record<string, unknown>; stripped: string[] }; // rekursivt; stier med punktum
export function shopStateOf(raw: string | null): DeviceShopState | null;   // kaster ved ulæselig
export function mergeDeviceShop(...states: (DeviceShopState | null)[]): DeviceShopState;  // union, aldrig tom
export function buildExport(game: object, meta: { appVersion: string; bundleVariant: BundleVariant; now: number }): string;
export function parseExport(text: string): { envelope: ExportEnvelope; save: string };
export type ImportGate = { buildGuardPassed: boolean; importFlag: boolean; environmentOk: boolean };
export function importGateFromEnv(env?: Record<string, string | undefined>, environmentOk?: boolean): ImportGate;  // environmentOk: aktivt testslot (indebærer currentTestEnvironment().ok)
export function importAllowed(gate: ImportGate | null | undefined): boolean;
export function prepareImport(text: string, now: number, device: DeviceShopState): { raw: string; schema: SchemaMarker; stripped: string[] };
export function importSave(slot: TestSlotStorage, text: string, opts: { now: number; gate: ImportGate; deviceStorage: SaveStorage }): Promise<{ backupKey: string | null; schema: SchemaMarker }>;
export class TransferError extends Error {}
```

**Eksport:**
- Identifikatornøgler fjernes på **alle niveauer**. Mønstret er `receipt|purchase|entitle|transaction|wallet|revenue.?cat|ad.?free|remove.?ads|subscription|session|token|user.?id|device|install.?id|advertis|idfa|idfv|email|ledger|clawback` og dækker WP04's `SAVE_EXPORT_FORBIDDEN_FIELDS`.
- På top-niveau sættes `shopReceiptIds` til `[]` og `testAdClaimedAt` til `0`.

**Import (R1, R5):**
1. Gaten tjekkes (fail closed).
2. `slot.testSlot === true` kræves, ellers `TransferError`. Intet læses eller skrives før dette.
3. Enhedens købshistorik samles:
   - `shopReceiptIds` er **union** af `SAVE_KEY` og `BACKUP_KEY` i slottet og i `deviceStorage` (base-storage, kun læst; påkrævet) samt eventuelle id'er i filen. Den indeholder købs-id'er og anvendte clawback-id'er.
   - `testAdClaimedAt` sættes til den højeste fundne værdi.
   - Et ulæseligt primært save stopper importen. En ulæselig backup bidrager med intet.
4. `prepareImport`: `parseSave`, `migrateSave`, nyt tidsstempel, `parseSave` igen.
5. Det nuværende slot-save kopieres til `pre-import` og læses tilbage.
6. `SAVE_KEY` i slottet skrives.
7. Gamle pre-import-kopier ryddes op (best effort).

Køb krediteres aldrig fra filen. En kreditering eller clawback, som serveren sender igen, fordi den ikke er kvitteret, genkendes og anvendes ikke to gange.

### `game/savePersistence.ts`
```ts
// uændret: SAVE_KEY, BACKUP_KEY, UNREADABLE_PREFIX, UNREADABLE_LATEST_KEY, LEAGUE_QUARANTINE_PREFIX, PRE_LEAGUE_KEY,
//          SaveStorage, UnreadableSaveError, preserveLeagueCopies, preserveUnreadable
export { PRE_SCHEMA_PREFIX, SECTION_QUARANTINE_PREFIX };   // fra save/copies
export const MIGRATION_STAGING_KEY = 'club-empire/save/v1:migrating';
export type LoadOptions = { framework?: boolean; migrationSteps?: readonly MigrationStep[] };  // framework = flaget save.partASections
export type MigrationInfo = { from: string; to: string; applied: string[]; swapped: boolean };
export type LoadResult = { kind: 'new' } | { kind: 'loaded'; …; migration?: MigrationInfo };
export class NewerSaveError extends Error { readonly schemaId: string; readonly preservedKey: null }
export function loadSave(storage: SaveStorage, now: number, warn?: (m: string, e: unknown) => void, options?: LoadOptions): Promise<LoadResult>;
export function newClub(now: number, options?: LoadOptions): Game;   // flag ON: starter på CURRENT_SCHEMA (sch + clk)
export function startNewClub(storage: SaveStorage, now: number, options?: LoadOptions): Promise<{ game: Game; preservedKey: string | null }>;
```

**Altid, uanset flag (R2, R10):**
- `sch` læses **før** `parseSave`, både for det primære save og for backuppen.
- Kræver savet et nyere build (`min` > buildets `n`), kastes `NewerSaveError`. **Intet skrives**: ingen backup, ingen ulæselig-kopi, ingen migration. Backuppen bruges ikke i stedet.
- For RC-saves (uden `sch`) er tjekket en no-op. Skrivningerne er derfor identiske med RC 1.2.0.
- Eneste forskel ved ulæseligt primært save: backuppen læses én gang, før ulæselig-kopien skrives. I RC læses den bagefter.

**Med `framework: true` (flaget `save.partASections`):**
1. RC-stien kører uændret: `parseSave`, `BACKUP_KEY` = det umigrerede råsave og `preserveLeagueCopies`.
2. Migration i hukommelsen. Resultatet skal klare `parseSave`, have målmarkøren og have uændret `cash`, `shopReceiptIds` og `testAdClaimedAt`. Ellers bruges det umigrerede spil.
3. Ugyldige sektionsværdier lægges i karantæne og læses tilbage.
4. Ved skemaskifte skrives pre-schema-kopien under savets egen nøgle og læses tilbage. Derefter ryddes der op.
5. Kun for det primære save: staging skrives og læses tilbage, derefter `SAVE_KEY`, og til sidst sættes staging til `''`.
6. Fejler et skridt, bruges det umigrerede spil, og næste start prøver igen.

**Præcis sikkerhedsgaranti (R8):**
- `SAVE_KEY` erstattes først, når det migrerede save er valideret, og når hver kopi er skrevet og læst tilbage.
- Staging er kun en skriveprøve og bruges aldrig til gendannelse.
- **Den reelle beskyttelse mod en afbrudt eller revet skrivning af `SAVE_KEY` er RC's `BACKUP_KEY`.** Den indeholder det umigrerede råsave og skrives, før migrationen begynder. RC's loader falder tilbage til den, hvis `SAVE_KEY` ikke kan læses. `SAVE_KEY` læses ikke tilbage efter swappet.
- Antagelse: hvert `setItem` er atomart pr. nøgle (AsyncStorage).

Fra backup sker migrationen kun i hukommelsen; kalderen skriver savet, som i RC.

**Med `framework` slukket:** RC 1.2.0's sti. Ingen nye nøgler skrives, og RC-saves ændres ikke (A-TEK-22). `sch` og `clk` i et TF1-save bevares urørt (A-TEK-24).

### `game/saveCheckpoint.ts`
Uændret API.

## 4. Fejltyper

| Klasse | Modul | Betyder |
|---|---|---|
| `UnreadableSaveError` | savePersistence | uændret fra RC |
| `NewerSaveError` | savePersistence | savet kræver et nyere build; intet skrevet, intet overskrevet |
| `MigrationError` | save/migrations | intet trin fra skema n (fanges i `loadSave`) |
| `TransferError` | save/transfer | eksport/import afvist |

## 5. Bemærkninger til testagenten
- Mine interne checks: `game/save-framework.check.ts`, `game/save-persistence-framework.check.ts` og `game/save-transfer.check.ts`. De opdages af `run-checks.mjs`.
- 1.2.0-læseren i mine checks er `game/engine.ts`, som er uændret siden `390eac2`. Den frosne kopi i WP03 er oraklet.
- Kill-simulering: det n'te `setItem` sker aldrig, og alle senere kald kaster. "Løgnagtig disk": `setItem` lykkes, men gemmer kun halvdelen af værdien.

## 6. Ændringslog
- v1 (5.12.2026): første udgave.
- v1.1 (5.12.2026): kun tilføjelser. Checks flyttet til `game/save-*.check.ts`.
- **v2 (5.12.2026, review R1–R11):**
  - `prepareImport` kræver `device`. `importSave` kræver `TestSlotStorage` og `opts.deviceStorage`.
  - `transfer` er fjernet fra index.
  - `stripIdentifiers` arbejder rekursivt.
  - Pre-schema-nøglen er nu unik pr. save.
  - Nye nøgler og regler: `copies.ts` (indeks og oprydning) samt `SECTION_QUARANTINE_PREFIX`.
  - `MigrationResult.quarantine` og `SectionLoad.replaced` er tilføjet.
  - `migrateSave` har fået argumentet `steps`, og `LoadOptions` har fået `migrationSteps`.
  - `refuseNewer` kører altid, og `NewerSaveError` skriver intet.
  - `newClub` er ny, og `startNewClub` har fået `options`.
  - Budget og eksportgrænse er nu 400 000 og 250 000 bytes.
- v2, tilføjelse (5.12.2026): karantænekopier ryddes op til de 5 nyeste (`QUARANTINE_KEEP`, kopiindeksets `quarantine`-liste).
- **v2.1 (5.12.2026, additiv, testagentens fund):** affald under savets egen pre-schema-nøgle (indhold, der ikke hasher til nøglens sha) blokerede migrationen for altid. Det overskrives nu med den verificerede kopi; en værdi med passende hash overskrives aldrig; primærsaven røres først, når kopien er læst tilbage. Ny funktion `preSchemaContentMatches`.
