# WP02 – offentlig API for save-rammeværket (kontrakt)

| Felt | Værdi |
|---|---|
| Ejer | Dev-1 (WP02), gren `claude/wp02-save-framework` |
| Kontraktversion | **1.1** (kun tilføjelser i forhold til v1; ændres kun med besked i commit-beskeden: "contract wp02-save-api vN") |
| Krav | A-SAV-01–03, 05, 07, 10–14, 20–21, 30–32, 40–41, 44–45 (se `wp02-rapport.md` for dækning) |

Alle stier er relative til `artifacts/club-empire/`. Alle funktioner i `game/save/**` er rene (ingen React Native, ingen I/O) undtagen dem, der tager en `SaveStorage`. Importér fra `game/save` (index) eller fra de enkelte moduler.

## 1. Hvor skemaversionen ligger

- `Game.version` forbliver **2** (RC 1.2.0 afviser alt andet). Den ændres aldrig.
- Skemaversionen ligger i en ny top-level-nøgle **`sch`** (`SCHEMA_KEY`):
  `{ "id": "TF1", "n": 1, "min": 0 }`
  - `id`: navngivet skemaversion-id (A-SAV-03), `n`: ordinal (RC 1.2.0 = 0, TF1 = 1, TF2 = 2 …), `min`: laveste skema-ordinal, der sikkert kan spille savet (RC 1.2.0 = 0).
  - Mangler `sch` (eller er den ugyldig), er savet RC 1.2.0 (`n = 0`).
- Sektioner er top-level-nøgler med eget `rev` **inde i** sektionen, fx `clk: { "rev": 1 }` (A-SAV-01). `ls`, `Career`, `Alumnus`, `Stint`, `g.config` og `LS_REV` røres ikke.
- RC 1.2.0 bevarer ukendte top-level-nøgler ved indlæsning og lagring (RC `engine.ts` `migrate`/`parseSave` muterer det rå objekt), så `sch` og `clk` overlever ny → 1.2.0 → ny (A-SAV-21).

Skematabel (`SCHEMAS` i `game/save/schema.ts`):

| id | n | min | sektioner |
|---|---|---|---|
| `RC1.2.0` | 0 | 0 | – |
| `TF1` | 1 | 0 | `clk` rev 1 |

`clk` rev 1 er en **tom ramme**: `{ rev: 1 }`. WP05 tilføjer felter (checkpoints, ungdomstæller, vandmærke) til rev 1 før TF1 frigives; valideringen kræver kun `rev === 1` og et almindeligt objekt og bevarer ukendte felter.

## 2. Moduler og signaturer

### `game/save/schema.ts`
```ts
export const SCHEMA_KEY = 'sch';
export type SchemaMarker = { id: string; n: number; min: number };
export type SchemaDef = { id: string; n: number; min: number; sections: Readonly<Record<string, number>> };
export const SCHEMAS: readonly SchemaDef[];
export const RC_SCHEMA: SchemaDef;       // RC1.2.0, n 0
export const CURRENT_SCHEMA: SchemaDef;  // TF1, n 1 (det nyeste, dette build kender)
export function readSchema(save: unknown): SchemaMarker;          // manglende/ugyldig => RC
export function schemaByN(n: number): SchemaDef | undefined;
export function isTooNewForBuild(marker: SchemaMarker, build?: SchemaDef): boolean; // marker.min > build.n
export function markerOf(def: SchemaDef): SchemaMarker;   // v1.1
```

### `game/save/sections.ts`
```ts
export type SectionValue = { rev: number } & Record<string, unknown>;
export type SectionDef = { name: string; rev: number; create(save: Record<string, unknown>): SectionValue; valid(value: unknown): boolean };
export const SECTIONS: Readonly<Record<string, SectionDef>>;   // pr. navn, nyeste rev dette build kender
export type SectionLoad =
  | { state: 'ok'; value: SectionValue }
  | { state: 'created'; value: SectionValue }   // manglede eller var ugyldig; genskabt
  | { state: 'newer'; value: null };            // rev > kendt rev: bevares urørt, læses ikke
/** Ren: returnerer et NYT save-objekt (input muteres aldrig). Idempotent. */
export function loadSection<T extends Record<string, unknown>>(save: T, name: string, rev: number): { save: T; load: SectionLoad };
export function sectionRev(value: unknown): number | null;   // v1.1
```
`state: 'ok'` returnerer samme objekt (`save` uændret, ===). En ugyldig sektion genskabes; det ugyldige indhold gemmes ikke (se åbent spørgsmål i rapporten).

### `game/save/clk.ts`, `game/save/watermark.ts` (v1.1)
```ts
export type ClkV1 = { rev: 1 } & Record<string, unknown>;
export const CLK_SECTION: { name: 'clk'; rev: 1; create(): ClkV1; valid(v: unknown): boolean };
export type Watermark = { md: number; season: number; round: number };   // ls.cal.md, league.season, league.round
export function currentWatermark(save: unknown): Watermark;
export function validWatermark(value: unknown): value is Watermark;
export function sameWatermark(a: Watermark, b: Watermark): boolean;
export function compareWatermark(stored: unknown, now: Watermark): 'same' | 'ahead' | 'unknown';
```
Ukendt sektionsnavn eller `rev` ≠ den registrerede → `throw new Error` (programmeringsfejl).

### `game/save/migrations.ts`
```ts
export type MigrationStep = { id: string; from: number; to: number; apply<T extends Record<string, unknown>>(save: T): T };
export const MIGRATION_STEPS: readonly MigrationStep[];   // [ 'rc120-to-tf1' (0 -> 1) ]
export type MigrationResult<T> = { save: T; from: SchemaMarker; to: SchemaMarker; applied: string[] };
/** Ren og idempotent. Kører trinene fra readSchema(save).n op til target.n i rækkefølge og
 *  genskaber derefter manglende/ugyldige sektioner i target-skemaet ("repair:<navn>").
 *  Et save med n >= target.n migreres aldrig ned; markøren bevares. Input muteres aldrig. */
export function migrateSave<T extends Record<string, unknown>>(save: T, target?: SchemaDef): MigrationResult<T>;
export class MigrationError extends Error {}  // name 'MigrationError'
```
Garanti (A-SAV-11/14): `saveHash(migrateSave(migrateSave(x).save).save) === saveHash(migrateSave(x).save)`; `cash`, `shopReceiptIds`, `testAdClaimedAt`, `rng`, `ls`, `config` ændres aldrig af et trin.

### `game/save/hash.ts`
```ts
export function sha256Hex(text: string): string;            // ren JS, UTF-8
export function saveHash(save: unknown): string;            // sha256Hex(JSON.stringify(save)); en streng hashes som den er
```

### `game/save/budget.ts`
```ts
export const SAVE_BUDGET: { hardLimitBytes: 409600; targetBytes: 256000; saveMs: 16; yearChangeMs: 50 };
export function utf8ByteLength(text: string): number;
export type SaveMeasurement = { bytes: number; serializeMs: number; overHardLimit: boolean; overTarget: boolean; overSaveMs: boolean };
/** Serialiserer og måler. clock er injicerbar (standard: performance.now / Date.now). */
export function measureSave(save: unknown, clock?: () => number, budget?: typeof SAVE_BUDGET): { text: string; m: SaveMeasurement };
export const SECTION_MAX_BYTES = 1024;                                     // v1.1, A-SAV-32
export function sectionSizes(save: Record<string, unknown>): Record<string, number>;  // v1.1, bytes pr. top-level-nøgle
```
Værdierne er del A-budgetter (A-SAV-30/31, §15 nr. 5: 400 KB hård grænse, 250 KB mål). De flyttes til TUNING (`save.maxBytes`, `perf.*`, A-CFG-20), når WP04's tabel findes; signaturen bevares.

### `game/save/transfer.ts` (kun testbuilds, A-SAV-40–45)
```ts
export const EXPORT_FORMAT = 'fci-save-export';
export const EXPORT_FORMAT_VERSION = 1;
export const EXPORT_MAX_BYTES = 409600;
export const PRE_IMPORT_PREFIX = 'club-empire/save/v1:pre-import:';   // v1.1; + now (ms), ved kollision + '-' + 8 hex
export type BundleVariant = 'test-app' | 'internal' | 'production';
export type ExportEnvelope = { format: 'fci-save-export'; formatVersion: 1; schemaVersion: string; appVersion: string;
  bundleVariant: BundleVariant; createdAt: number; sha256: string; save: string /* save-JSON som tekst */ };
export function stripIdentifiers(save: Record<string, unknown>): { save: Record<string, unknown>; stripped: string[] };
export function buildExport(game: object, meta: { appVersion: string; bundleVariant: BundleVariant; now: number }): string; // kuvert-JSON
export function parseExport(text: string): { envelope: ExportEnvelope; save: string };   // tjekker format, størrelse, sha256
export type ImportGate = { buildGuardPassed: boolean; importFlag: boolean; environmentOk: boolean };
export function importGateFromEnv(env?: Record<string, string | undefined>, environmentOk?: boolean): ImportGate;
export function importAllowed(gate: ImportGate): boolean;   // fail closed: alle tre skal være true
export function prepareImport(text: string, now: number): { raw: string; schema: SchemaMarker; stripped: string[] }; // ren
export function importSave(storage: SaveStorage, text: string, opts: { now: number; gate: ImportGate }): Promise<{ backupKey: string | null; schema: SchemaMarker }>;
export class TransferError extends Error {}  // name 'TransferError'; alle afvisninger
```
- Eksport udelader `shopReceiptIds` (sættes til `[]`; indeholder både købs-id'er og clawback-ledger `<id>=<beløb>`), `testAdClaimedAt` (→ 0) og alle top-level-nøgler, der ligner købs-/identitetsdata (`receipt|purchase|entitle|transaction|wallet|revenue.?cat|ad.?free|remove.?ads|subscription|session|token|user.?id|device`). Remove Ads ligger ikke i savet.
- Import: gate → `parseExport` (sha256) → `stripIdentifiers` → `parseSave` (RC) → `migrateSave` → `parseSave` igen → automatisk backup af nuværende `SAVE_KEY` til `club-empire/save/v1:pre-import:<now>` (læses tilbage) → skriv `SAVE_KEY`. Køb krediteres aldrig fra filen. Ingen netværk.

### `game/savePersistence.ts` (udvidet, bagudkompatibelt)
```ts
// uændret: SAVE_KEY, BACKUP_KEY, UNREADABLE_PREFIX, UNREADABLE_LATEST_KEY, LEAGUE_QUARANTINE_PREFIX, PRE_LEAGUE_KEY,
//          SaveStorage, UnreadableSaveError, preserveLeagueCopies, preserveUnreadable, startNewClub
export const PRE_SCHEMA_PREFIX = 'club-empire/save/v1:pre-schema:';   // + kilde-skema-id, fx '…:pre-schema:RC1.2.0'; skrives én gang, aldrig overskrevet
export const MIGRATION_STAGING_KEY = 'club-empire/save/v1:migrating';  // midlertidig; '' når ingen migration er i gang
export type LoadOptions = { framework?: boolean };                      // standard false = præcis RC 1.2.0-adfærd
export type MigrationInfo = { from: string; to: string; applied: string[]; swapped: boolean };
export type LoadResult =
  | { kind: 'new' }
  | { kind: 'loaded'; game: Game; source: 'primary'; migration?: MigrationInfo }
  | { kind: 'loaded'; game: Game; source: 'backup'; preservedKey: string | null; primaryError: string | null; migration?: MigrationInfo };
export class NewerSaveError extends Error { readonly schemaId: string; readonly preservedKey: null } // name 'NewerSaveError'
export function loadSave(storage: SaveStorage, now: number, warn?: (m: string, e: unknown) => void, options?: LoadOptions): Promise<LoadResult>;
```
Med `framework: true`:
1. Savets `sch` læses **før** `parseSave`. Er `min` > buildets skema → `NewerSaveError`; intet skrives, backup bruges ikke (A-SAV-05).
2. RC-stien (`parseSave`, backup, `preserveLeagueCopies`) kører uændret.
3. Skal savet migreres (n < CURRENT): før-migrationskopi under `PRE_SCHEMA_PREFIX + from.id` (kun hvis tom; læses tilbage) → migration i hukommelsen → `parseSave` af resultatet + invariant-tjek (cash, købshistorik) → skriv `MIGRATION_STAGING_KEY` og læs tilbage → **først derefter** `SAVE_KEY` (write-then-swap) → `MIGRATION_STAGING_KEY = ''`. Fejler et skridt, returneres det umigrerede spil (RC-adfærd) og næste start prøver igen. Et kill på et vilkårligt tidspunkt efterlader `SAVE_KEY` som enten det gamle eller det fulde migrerede save; begge kan indlæses (A-SAV-12).
4. Fra backup: samme migration, men kun i hukommelsen (kalderen skriver, som i RC).

Med `framework` udeladt/false: koden er RC 1.2.0's sti; ingen nye nøgler skrives, og savet ændres ikke (A-TEK-22).

### `game/saveCheckpoint.ts`
Uændret API (`saveCheckpoint`, `persistSettlement`).

## 3. Fejltyper (samlet)

| Klasse | Modul | Betyder |
|---|---|---|
| `UnreadableSaveError` | savePersistence | uændret fra RC |
| `NewerSaveError` | savePersistence | savet kræver et nyere build; intet overskrevet |
| `MigrationError` | save/migrations | et trin gav et ugyldigt resultat (fanges i `loadSave`) |
| `TransferError` | save/transfer | eksport/import afvist (gate, format, checksum, størrelse, validering) |

## 4. Ændringslog
- v1 (5.12.2026): første udgave.
- v1.1 (5.12.2026): kun tilføjelser: `markerOf`, `sectionRev`, `clk`/`watermark`-moduler, `SECTION_MAX_BYTES`, `sectionSizes`, `PRE_IMPORT_PREFIX`; præcisering af `saveHash` for strenge.
- v1.1, dokumentrettelse (5.12.2026): checks flyttet fra `game/save/*.check.ts` til `game/save-*.check.ts`. Intet API ændret.

## 5. Bemærkninger til testagenten
- Mine egne interne checks ligger i `game/save-framework.check.ts`, `game/save-persistence-framework.check.ts` og `game/save-transfer.check.ts` (tildelt WP02 af koordinatoren). De opdages automatisk af `run-checks.mjs`. Der ligger ingen checks under `game/save/`.
- Mine checks bruger `game/engine.ts`'s `parseSave` som 1.2.0-læser. Den er uændret i forhold til `390eac2` på denne gren, men den frosne kopi i WP03's fixtures er det rigtige orakel.
- Kill-simulering: en `SaveStorage`, hvis n'te `setItem` aldrig sker, og hvor alle senere kald kaster. Hvert `setItem` antages atomart pr. nøgle (AsyncStorage).
