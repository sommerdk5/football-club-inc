# WP02 – save-rammeværk: rapport (Dev-1)

| | |
|---|---|
| Gren | `claude/wp02-save-framework` |
| Grundlag | `MASTER-del-A-1.0.md` §4 |
| API | `kontrakter/wp02-save-api.md` (**v2**) |
| Ønsker til andres filer | `kontrakter/wp02-integration.md` |
| Review | `reviews/REVIEW-wp02-517f856.md` (GODKEND MED RETTELSER). R1–R11 er rettet efter koordinatorens beslutninger, se afsnittet nedenfor |

## Hvad er ændret

Nye filer i `artifacts/club-empire/game/save/`:

| Fil | Indhold |
|---|---|
| `schema.ts` | Skematabel med `RC1.2.0` (n 0) og `TF1` (n 1, sektion `clk` rev 1). Skemaversionen ligger i top-level-nøglen `sch` = `{ id, n, min }`. `Game.version` forbliver 2 |
| `sections.ts` | `loadSection`: en manglende eller ugyldig sektion genskabes, og den ugyldige værdi gives tilbage til karantæne. En højere `rev` bevares urørt. Filen indeholder også reglen om rev-bump |
| `clk.ts` | `clk` rev 1 som tom ramme. WP05 fylder den |
| `watermark.ts` | Hjælpere til vandmærker |
| `migrations.ts` | Kæden `rc120-to-tf1` og `migrateSave`: ren og idempotent, migrerer aldrig ned og rapporterer, hvad der skal i karantæne |
| `hash.ts` | SHA-256 i ren JS |
| `budget.ts` | Budgetter i bytes (400 000 / 250 000) og ms (16 / 50), samme værdier som WP04's TUNING. Målekrog `measureSave` |
| `copies.ts` | Nøgleformater for før-migrations-, pre-import- og karantænekopier samt kopiindeks og oprydning |
| `transfer.ts` | Eksport/import kun til testbuilds. Er ikke i index |
| `index.ts` | Samlet eksport (uden `transfer`) |

Nye checks, tildelt WP02: `game/save-framework.check.ts`, `game/save-persistence-framework.check.ts` og `game/save-transfer.check.ts`.

Ændret: `game/savePersistence.ts`.
- `loadSave(..., { framework })` svarer til flaget `save.partASections`.
- Nyt: `NewerSaveError`, `newClub`, `startNewClub(..., options)` og `MIGRATION_STAGING_KEY`.
- `PRE_SCHEMA_PREFIX` og `SECTION_QUARANTINE_PREFIX` re-eksporteres herfra.

`game/saveCheckpoint.ts` er uændret.

**Rammeværket er ikke koblet på.** Appen opfører sig som RC 1.2.0. GameContext-integrationen tildeles i bølge 2 (`wp02-integration.md` pkt. 3).

## Rettelser efter review

| Fund | Rettelse | Test |
|---|---|---|
| R1 dobbelt kreditering/clawback | Importen overtager enhedens købshistorik. `shopReceiptIds` er union af slot- og base-storages `SAVE_KEY`/`BACKUP_KEY` og filen; feltet tømmes aldrig. `testAdClaimedAt` sættes til den højeste værdi. Kan det nuværende saves historik ikke læses, afvises importen | Fejlen genskabes (1099 → 1599 og 9700 → 9400 med den gamle adfærd). Med rettelsen bliver kassen 1099 og 9700. Det er tjekket for nuværende save i base, i slot og kun i backup |
| R2 nyere save uden flag | `refuseNewer` kører altid. For RC-saves er det en no-op. Ét flag: `save.partASections` (serveren kan ikke slukke det) | `NewerSaveError` med 0 skrivninger for flag udeladt, `false` og `true`. Flag OFF med RC-save giver præcis samme skrivninger som RC (kun `BACKUP_KEY`) |
| R3 nye klubber og nøgle pr. save | `newClub`/`startNewClub` giver `sch` og `clk` straks, når flaget er ON. Pre-schema-nøglen er `pre-schema:<fra>:<identitySeed>:<sha256[12]>` (låst i kontrakten) | Ny klub på TF1 migreres ikke og kopieres ikke. Tre klubber giver tre nøgler. En fremmed værdi på nøglen stopper migrationen |
| R4 karantæne | Den ugyldige værdi skrives under `section-quarantine:<navn>:<hash>` og læses tilbage, før sektionen genskabes. Fejler det, migreres der ikke. Reglen om rev-bump står i kontrakten og i `sections.ts`, og `SECTION_SHAPE_SAMPLES` i checken håndhæver den | Karantæne skrives før swap. Fejlende karantæneskrivning efterlader savet urørt |
| R5 kun test-slot | `importSave` kræver `slot.testSlot === true` (type og runtime), før noget læses eller skrives | Base-storage og en falsk brand afvises med 0 skrivninger. En gyldig import skriver kun slot-nøgler |
| R6 index og budget | `transfer` er fjernet fra `game/save/index.ts`. 400 000 / 250 000 bytes | Checken bekræfter, at barrel-filen ikke eksporterer transfer-funktioner, og at budgettet = TUNING-værdierne |
| R8 mutationer og garanti | Test med "løgnagtig disk" for staging og pre-schema. Injiceret trin, der ændrer kasse, kvitteringer eller ad-claim, afvises af loaderen. Kontrakten siger nu præcist, at den reelle beskyttelse mod en revet `SAVE_KEY`-skrivning er RC's `BACKUP_KEY` | Se mutationsprøver nedenfor |
| R9 rekursiv fjernelse | `stripIdentifiers` fjerner nøgler på alle niveauer (også WP04's liste: ledger, clawback, appUserId osv.) | Indlejrede `sessionToken` og `walletId` fjernes, øvrige felter bevares. Et normalt save har 0 fund |
| R10 backup-stien | En nyere backup afvises, før ulæselig-kopien skrives | 0 skrivninger (primært save ulæseligt eller manglende) |
| R11 oprydning | Kopiindeks `club-empire/save/v1:copies`. Højst de 2 nyeste pr. type plus den aktive klubs pre-schema-kopier. Den nye kopi slettes aldrig, og et manipuleret indeks kan ikke slette andet end kopier af typen | 3 klubber: den ældste slettes. Den aktive klub er beskyttet. 4 importer: 2 pre-import-kopier tilbage |
| R12 | Kommentar i `migrations.ts` henviser nu til den rigtige check | – |

## Krav-ID'er

| ID | Status | Bemærkning |
|---|---|---|
| A-SAV-01, 02, 03 | Dækket | |
| A-SAV-04 | Ejer | `sch` og `clk` lægges i godkendelsespakken (koordinatoren) |
| A-SAV-05 | Delvist | `NewerSaveError` kører altid og skriver intet. Den forklarende skærm kommer i bølge 2 |
| A-SAV-06, 07 | Ramme | Indhold i WP05 |
| A-SAV-08 | Overholdt | Ingen del B-felter |
| A-SAV-10, 11, 12 | Dækket | Kill ved hver skrivning testet |
| A-SAV-13 | Dækket | Kopi pr. save, læst tilbage, overskrives aldrig. Oprydning efter koordinatorbeslutning |
| A-SAV-14 | Dækket | På trin-niveau og i loaderens invariant (mutationstestet) |
| A-SAV-15 | Delvist | Fuldt korpus hos WP03 |
| A-SAV-16 | Dækket (design) | |
| A-SAV-20, 22 | WP03 | |
| A-SAV-21 | Dækket | |
| A-SAV-30, 31 | Krog | Værdier = TUNING |
| A-SAV-32 | Dækket | |
| A-SAV-40 | Dækket | Maks. 400 000 bytes |
| A-SAV-41 | Dækket | Rekursiv fjernelse. Ved import overtages enhedens købshistorik (R1) |
| A-SAV-42, 43 | Ikke kode | UI og transport, bølge 2+ |
| A-SAV-44 | Kerne | Gate + kun test-slot. Bundle-guard hos WP03 |
| A-SAV-45 | Dækket | |
| A-SAV-50 | Delvist | M0 i mine checks |
| A-SAV-51–54 | Ikke WP02-kode | |
| A-TEK-22, 24 | Dækket for loaderen | |

## Tests, der faktisk er kørt

- `node scripts/run-checks.mjs --skip-shop`: **45 bestået, 0 fejlet, 1 sprunget over** (`capture-office-baseline`, som altid). Typecheck bestået. Shop-integration er ikke kørt, fordi ingen shop-kode er ændret. Mine tre checks er med i tallet.
  - En mellemkørsel fejlede `check:testSave`, fordi en kommentar i `transfer.ts` igen nævnte mappenavnet for testværktøjerne. Kommentaren er rettet, og den endelige kørsel er grøn.
- Mine tre checks er typetjekket strengt med `tsc` og Node-typer via en midlertidig tsconfig: 0 fejl.
- **Mutationsprøver** (kode ændret midlertidigt, check kørt, kode gendannet): 9 af 9 fanget.
  - Loaderen: ingen read-back af staging, ingen read-back af pre-schema, ingen `sameShop`, ingen karantæne, `refuseNewer` kun med flag (primært save), `refuseNewer` kun med flag (backup).
  - Transfer: kvitteringer tømt ved import, intet slot-tjek, ikke-rekursiv fjernelse.
- Måling fra første runde (Node): 10/50/120 sæsoner = 54/94/121 KB, serialisering ≤ 0,7 ms.

## Kendte fejl og risici

- **Ikke koblet på**, før bølge 2 laver GameContext-integrationen. Indtil da får en ny klub ikke `sch` ved første start; `newClub` skal bruges (pkt. 3c).
- `NewerSaveError` vises i dag af den generiske fejlskærm. Det er sikkert, men ikke den forklarende skærm.
- Kopier: højst 2 pre-schema-kopier pr. type plus den aktive klubs (én pr. skemaskifte) og 2 pre-import-kopier. Hver kan være op til 400 KB.
- Karantænekopier: højst de 5 nyeste (koordinatorbeslutning), samme indeks og regler som R11.
- Skrivesikkerheden antager, at `setItem` er atomart pr. nøgle. Den reelle beskyttelse mod en revet skrivning er RC's `BACKUP_KEY`.
- **Ny adfærd med flaget OFF:** et save med `sch.min` højere end buildets skema afvises nu, også med flaget slukket. Ingen RC- eller TF1-save har det, så adfærden er uændret for alle saves, der findes i dag.
- R1-rettelsen forudsætter, at UI'et sender `deviceStorage` = base-storage med til `importSave`. Det er påkrævet i API'et.

## Konsekvenser for eksisterende saves

- **Flag OFF:** ingen. RC-saves skrives byte-identisk.
- **Flag ON:**
  - Et RC-save får `clk` og `sch` sidst i objektet.
  - Én kopi skrives under `pre-schema:RC1.2.0:<identitySeed>:<hash>`, og kopiindekset skrives.
  - RC 1.2.0 kan fortsat indlæse, spille og gemme savet.

## Åbne spørgsmål

1. **A-SAV-04:** godkendelse af `sch` og `clk` går via godkendelsespakken.
2. **Nyere-save-politik:** hvert senere skema skal fastsætte `min`.
3. Eksport-UI kræver nye Expo-afhængigheder og derfor ejergodkendelse.

**GameContext-integration** (gren `claude/wp02-gamecontext` fra `a425c92`): load/ny klub via `context/clubLoad.ts` med `save.partASections` (adapter, OFF), første start `newClub`, `NewerSaveError`-skærm uden "Start new club", import-ledning med base-storage som `deviceStorage` (kun testbuilds), WP16-kald før tik og ved baggrund (identitet indtil kombineret). Check `save-gamecontext`: flag OFF = RC-skrivninger byte for byte (6 lagertilstande × load/ny klub), nyere save afvises uden skrivninger, første start. Adapterne skal byttes ved kombination (se `wp02-integration.md`).
