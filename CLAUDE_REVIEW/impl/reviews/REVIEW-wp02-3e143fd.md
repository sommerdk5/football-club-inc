# Re-review af WP02, runde 2

Reviewer: uafhængig Review-agent · Dato: 5.12.2026
Gren: `claude/wp02-save-framework` @ `3e143fd` (rettelser i `7af4318` + `3e143fd` oven på `d79e7b5`). Mine fund: `REVIEW-wp02-517f856.md`.

## Verdict: GODKEND

Alle 12 fund er rettet eller afklaret, og hver rettelse er låst af en test. Alle 14 mutationer, jeg prøvede, blev fanget. To punkter afhænger af, at bølge 2-integrationen følger kontrakten (R1, R3). De står som obligatoriske i `wp02-integration.md`.

## Punkt for punkt

| Punkt | Status | Belæg |
|---|---|---|
| R1 dobbelt kreditering/clawback ved import | **Løst** | `transfer.ts:231-244, 205, 211`. `shopReceiptIds` er foreningen af slottets og base-storagens `SAVE_KEY`/`BACKUP_KEY` og filen. Feltet tømmes aldrig, og `testAdClaimedAt` tager det højeste. Ulæselig købshistorik stopper importen. Mutationerne "kun slottets save" og "ignorer backups" fanges. *Forudsætning:* UI'et skal sende base-storage som `deviceStorage` (integration pkt. 5). |
| R2 `refuseNewer` kun med flag | **Løst** | `savePersistence.ts:269` kører uanset flag og er en no-op for RC-saves. Ét flag, `save.partASections`, `serverMayDisable: false`, som WP04. Med flag OFF ender `NewerSaveError` i dag på RC's fejlskærm uden "Start new club" (`GameContext.tsx:250`). Det er sikkert. |
| R3 ny klub uden `sch`/`clk`, delt pre-schema-nøgle | **Løst i API** | `newClub`/`startNewClub(…, {framework})` (`savePersistence.ts:321-336`). Nøglen er `pre-schema:<fra>:<identitySeed>:<sha12>`, og en fremmed værdi på nøglen stopper migrationen. `GameContext` bruger stadig `createGame`, indtil bølge 2 (integration pkt. 3c, obligatorisk). |
| R4 ingen karantæne | **Løst** | `migrations.ts:70-76` + `savePersistence.ts:209-221`: kopien skrives og læses tilbage før genskabelse. Fejler det, migreres der ikke. Reglen om rev-bump er i `sections.ts` og håndhæves af `SECTION_SHAPE_SAMPLES`. |
| R5 import kan skrive produktions-`SAVE_KEY` | **Løst** | `transfer.ts:36, 230`: kræver `testSlot === true` (type + runtime). Kun `testSlotStorage` (`testtools/testSave.ts:85`) sætter mærket. |
| R6 barrel re-eksporterer `transfer` | **Løst** | `save/index.ts` eksporterer ikke `transfer`. Det tjekkes. |
| R7 409600 vs 400000 | **Løst** | `budget.ts`: 400 000 / 250 000 bytes, lig WP04's `save.maxBytes`. |
| R8 overlevende mutationer | **Løst** | `writeVerified` (staging og pre-schema) og `sameShop` er nu dækket. Se mutationer. Kontrakten siger nu korrekt, at `BACKUP_KEY` er beskyttelsen mod en revet skrivning. |
| R9 kun top-niveau | **Løst** | `stripIdentifiers` er rekursiv (`transfer.ts:71-98`). |
| R10 ulæselig kopi af nyere backup | **Løst** | `savePersistence.ts:287-288`: den nyere backup afvises, før der skrives noget. |
| R11 ubegrænsede kopier | **Løst** | `copies.ts`: indeks; 2 pr. type, 5 karantæner, den aktive klubs pre-schema-kopier og den nye kopi beskyttes. Et manipuleret indeks kan kun slette kopier af samme type. |
| R12 proces/kommentar | **Løst** | |

**Info (ny, ingen handling krævet før merge):**
- `migrations.ts:18-24`: en sektion med *lavere* rev end buildet karantæneres, også når den er gyldig for sin egen rev. Det er ufarligt i dag, hvor alt er rev 1. Ved første rev-bump giver det en ekstra kopi pr. migration. WP12 bør vide det.
- `importSave` kan ikke selv se, om `deviceStorage` virkelig er base-storage. Hvis UI'et ved en fejl sender slottet, mangler base-kvitteringerne. En check i UI-WP'et anbefales.

## Mutationer (scratch-worktree, alle rullet tilbage)

Alle 14 blev fanget:
- `savePersistence.ts`:
  - read-back i `writeVerified` (staging og pre-schema) fjernet;
  - `sameShop` slået fra;
  - `refuseNewer` gjort afhængig af flaget igen;
  - R10-afvisningen fjernet;
  - fremmed pre-schema-nøgle accepteret;
  - karantæne ikke skrevet;
  - `newClub` uden `sch`.
- `transfer.ts`:
  - kun slottets kvitteringer;
  - ingen backups;
  - intet slot-tjek;
  - strip kun på top-niveau.
- `copies.ts`:
  - aktiv klub ikke beskyttet;
  - manipuleret indeks kan slette fremmede nøgler.
- `migrations.ts`: ingen karantæne rapporteret.

## Kørt af mig

- Separat detached worktree @ `3e143fd`, `pnpm install --frozen-lockfile`, `node scripts/run-checks.mjs --skip-shop`: **45 bestået / 0 fejlet / 1 sprunget over** (`capture-office-baseline`, med vilje), exit 0.
- Ikke kørt: shop-integration (DB), `expo export`, enhed og opfølgningen `e11287b` (den reviewes sammen med WP05). Intet netværk til staging/prod.
