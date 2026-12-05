# Review af WP02 – save-rammeværk (reviewer + kritiker)

Reviewer: uafhængig Review-agent · Dato: 5.12.2026
**Reviewet commit: `517f856`**, efterfølgende kontrolleret på **`d79e7b5`** (nyeste, pushet under reviewet). Base `ed38419`.

`d79e7b5` flytter kun de tre checks til `game/save-framework.check.ts`, `game/save-persistence-framework.check.ts` og `game/save-transfer.check.ts`, retter importstierne, fjerner `@ts-nocheck` og opdaterer dokumenterne. Assertions er uændrede (diff gennemset). Alle tre checks består på `d79e7b5` via `run-checks.mjs --only=…`, og `pnpm run typecheck` består (exit 0). Fundene nedenfor gælder uændret for `d79e7b5`.

Spec: `MASTER-del-A-1.0.md` §1 og §4. Kontrakter: `wp02-save-api.md` v1.1 og `wp02-integration.md`. Rapport: `wp02-rapport.md`.

## Verdict: GODKEND MED RETTELSER

Selve rammeværket er godt lavet, og jeg har ikke fundet noget, der kan ødelægge et save:

- Rundturen ny → RC 1.2.0 → ny virker mod den frosne kode i `/home/user/fci-rc120`, og migrationen kører ikke to gange.
- Et kill ved hver skrivning efterlader altid et læsbart primært save, og ved genstart ender savet med samme hash.
- Migrationen er idempotent og kan ikke gå nedad. `NewerSaveError` på det primære save skriver intet.
- Med `framework` slukket er loaderen byte-identisk med RC (resultat og hver eneste storage-operation).

To ting skal dog afklares eller rettes, før rammeværket må tændes:

- **R1:** A-SAV-41. Når `shopReceiptIds` tømmes ved import, kan en ikke-kvitteret kreditering blive krediteret igen, og en clawback trukket igen. Jeg har afprøvet begge.
- **R2:** Beskyttelsen mod nyere saves (A-SAV-05) afhænger af flaget, og flaget foreslås at kunne slukkes af serveren.

Resten er mellem eller lav.

---

## Fund (efter alvor)

### R1 – Middel-høj (afklar før import tændes): tomme `shopReceiptIds` ved import kan give dobbelt kreditering og dobbelt clawback

**Filer:**
- `game/save/transfer.ts:64-66, 158`: `shopReceiptIds` sættes til `[]`.
- `game/shopCredit.ts`: dedup sker kun via `shopReceiptIds`.
- `game/shopSyncCore.ts:30-46, 55-79`: anvender alt, serveren leverer.
- `api-server/src/routes/shop.ts:786, 800`: `/credits` leverer alle rækker med `acknowledgedAt IS NULL`.

**Sådan virker det:** Serveren gensender en kreditering, indtil klienten har kvitteret (`/credits/ack`). Klienten gemmer krediteringen *før* kvitteringen. Det eneste, der forhindrer dobbelt kreditering mellem "gemt" og "kvitteret", er transaktions-id'et i `shopReceiptIds`.

**Konkret scenarie (afprøvet i min lab-kørsel):**
1. I en D7-testbuild eller testappen køber spilleren en pakke (sandbox).
2. `applyShopCredit` gemmer kreditten (+500), men kvitteringen fejler (netværk) eller appen dræbes inden ack.
3. Spilleren eksporterer savet. Kassen indeholder de 500, og id'et fjernes.
4. Spilleren importerer filen på samme enhed. Shop-sessionen/wallet ligger uden for savet og er den samme.
5. Næste ShopSync gensender den ikke-kvitterede kreditering. `applyShopCredit` finder ikke id'et og krediterer igen.

Målt resultat: kasse 1099 → importeret 1099 → **1599 efter genudsendt kreditering**. Det samme gælder en clawback, der er anvendt, men ikke kvitteret. Den trækkes igen: 9700 → **9400**.

**Vurdering:** Begrænset til testbuilds og staging-penge, og kun når en kvittering mangler. Men det modsiger A-SAV-11 ("ingen kreditering udbetales to gange"). A-SAV-45 ("køb krediteres aldrig fra filen") er formelt opfyldt, fordi pengene kommer fra serveren, men i praksis giver importen to krediteringer. Samme latente risiko findes i RC's D7-import (`testtools/testSave.ts:100-125`), så det er ikke en ny klasse fejl. Den er bare ikke vurderet i nogen af dem.

**Forslag (et af følgende):**
- (a) Det importerede save får den *nuværende* aktive saves `shopReceiptIds`. Dedup-mængden hører til enhedens wallet, ikke til filen. Det løser både samme-enhed- og fremmed-fil-tilfældet uden at krediteres fra filen.
- (b) Importen afvises, hvis der er ikke-kvitterede ledger-poster. Kør en sync først, og kræv tom kø.
- (c) Det dokumenteres udtrykkeligt som accepteret testrisiko med ejerens godkendelse.

Tilføj under alle omstændigheder en test med en ikke-kvitteret kreditering og en ikke-kvitteret clawback.

### R2 – Middel: A-SAV-05-beskyttelsen kan slås fra med flaget, og flaget foreslås server-slukbart

**Filer:**
- `game/savePersistence.ts:232, 260`: `if (framework) refuseNewer(...)`.
- `kontrakter/wp02-integration.md` pkt. 1: flaget `saveFramework`, "Serveren må slå det fra".

**Scenarie:**
1. TF1 er installeret, og savet er fra en senere build med `sch.min > 1`, fx efter en TestFlight-nedgradering til TF1 fra TF3.
2. Serverens kill-switch slukker `saveFramework`.
3. Loaderen springer `refuseNewer` over og indlæser savet med RC-stien.
4. Spillet kører, og det nyere save overskrives hvert 5. sekund af en build, der ikke forstår det.

Målt: med `framework` slukket giver et `min: 5`-save `kind: 'loaded'`.

**Forslag:** Kør `refuseNewer` uanset flaget. For RC-saves uden `sch` er det en no-op, så flag OFF-byte-identiteten bevares for alle saves, RC 1.2.0 kan skrive. Ellers skal flaget være `serverMayDisable: false`.

Koordineringsfejl: WP04's register har allerede `save.partASections` med `serverMayDisable: false`. WP02 beder om et *nyt* flag `saveFramework` med `true`. Koordinatoren skal vælge ét flag og én politik.

### R3 – Middel: En ny klub i TF1 får først `sch`/`clk` ved anden start, ligner et RC 1.2.0-save og får ingen egen før-migrationskopi

**Filer:**
- `game/savePersistence.ts:282-286` (`startNewClub` → `createGame` uden `migrateSave`) og `:184-186` (`pre-schema:<from.id>` skrives kun, hvis nøglen er tom).
- Integrationsønske 3d er markeret "valgfrit".

**Afprøvet:** Et rigtigt RC-save migreres og optager `pre-schema:RC1.2.0`. Derefter startes en ny klub i TF1. Første session har hverken `sch` eller `clk`. Ved anden start migreres klubben `from RC1.2.0`, og der skrives **ingen** før-migrationskopi af den, fordi nøglen allerede er optaget.

**Konsekvenser:**
1. WP05's vandmærkelogik (A-SAV-07) ser en TF1-klub som et save, der er spillet i 1.2.0. Hændelser fra første session kan blive mærket "ukendt", selv om de er spillet i TF1.
2. A-SAV-13 ("før første trin skrives en kopi") er kun opfyldt for den første save pr. kilde-skema. I TF1 er trinnet rent additivt, så det er ufarligt i dag. Ved del B's ikke-trivielle trin (TF2→TF3, M2) er det en reel huldækning, hvis spilleren har startet en ny klub.

**Forslag:**
- Gør 3d obligatorisk: kør `migrateSave` på `createGame`-resultatet, når `framework` er tændt, både ved første start og i `startNewClub`.
- Gør nøglen unik pr. save, fx `pre-schema:<fra-id>:<sha256-præfiks>`, i stedet for én pr. skema-id. Det er en navneændring, som bør laves før merge.

### R4 – Middel-lav: Ugyldig sektion genskabes, og dens indhold kasseres uden kopi

**Fil:** `game/save/sections.ts:50-55` og `migrations.ts:67-71`.

**Scenarie:**
1. WP05 udvider `clk` rev 1 med felter og strammer `valid()` i en senere TF1-build, uden at hæve `rev`.
2. Et `clk`, som en tidligere TF1-build har skrevet, er nu "ugyldigt".
3. Det genskabes som `{rev:1}`, og tællerne er tabt. Der findes ingen kopi, fordi pre-schema-kopien kun skrives ved skemaskifte.

Dev-1 nævner selv risikoen.

**Forslag:** Gem den ugyldige værdi under en egen storage-nøgle, før den genskabes (mønster som `LEAGUE_QUARANTINE_PREFIX`). Kræv desuden, at enhver formændring i en sektion hæver `rev`, og at checken afviser en strammere `valid` uden ny rev.

### R5 – Middel-lav: `importSave` kan skrive produktionsnøglen direkte

**Fil:** `game/save/transfer.ts:172-185`.

`importSave(storage, …)` skriver `SAVE_KEY` i den storage, kalderen giver. Integrationsønske 5 siger, at importen skal gå gennem test-slottet, men intet i API'et håndhæver det.

**Scenarie:** UI'et (WP06 eller testværktøj) kobles på med base-storage i en D7-build. Så skrives produktionssavet `club-empire/save/v1` direkte. Det bryder D7's model ("produktionsnøglen røres aldrig, mens en test-save er aktiv"). Backuppen findes, men RC's byte-identiske restore-garanti er væk.

**Forslag:** Lad importen gå via D7's `PENDING_SAVE_KEY`/`resolveSaveStorage`-mekanisme, eller kræv en test-slot-storage (typebrand eller nøgletjek, der afviser `club-empire/save/`).

### R6 – Lav: Barrel-filen `game/save/index.ts` re-eksporterer `transfer`

**Fil:** `game/save/index.ts:11`. Kontrakten siger "Importér fra `game/save` (index)".

**Scenarie:** WP05 importerer `migrateSave` fra `@/game/save`. Så kommer `transfer.ts` med strengene `fci-save-export` og `…:pre-import:` i produktionsbundtet. Gaten er konstant-foldet til `false`, så det kan ikke misbruges, men det bryder kravet i integrationsønske 6 (strengene må ikke findes i et produktionsbundt).

**Forslag:** Fjern `transfer` fra index, og importér den kun direkte bag D7-gaten.

### R7 – Lav: Budgettallet er forskelligt i WP02 og WP04

`game/save/budget.ts:19-24` og `transfer.ts:23` bruger `400 * 1024 = 409600`. WP04's TUNING `save.maxBytes` er `400000`. En save på mellem 400 000 og 409 600 bytes består i den ene check og fejler i den anden.

**Forslag:** Koordinatoren vælger ét tal. Det er reelt §15 nr. 5's spørgsmål om KB-definitionen. WP02 læser derefter fra TUNING.

### R8 – Lav: Tests, der ikke fanger fejl (mutationsprøver)

Tre af 15 mutationer overlevede Dev-1's checks:

| Mutation | Resultat | Betydning |
|---|---|---|
| Ingen read-back af staging (`savePersistence.ts:206`) | overlevede | Read-back er kun testet mod kast, ikke mod en storage, der "lykkes" men gemmer noget andet |
| Ingen read-back af pre-schema-kopien (`:186`) | overlevede | Samme. En stille fejlskrivning giver en tom eller forkert før-migrationskopi, og migrationen fortsætter |
| `sameShop`-invarianten i loaderen fjernet (`:198`) | overlevede | Loaderens sidste værn for kasse og kvitteringer er utestet. Trin-niveauet er testet: en mutation, der ændrer kasse i trinnet, blev fanget af `framework` |

**Forslag:** Tilføj en "løgnagtig" storage, hvor `setItem` resolver men gemmer en afkortet tekst. Tilføj også en test, der injicerer et trin, som ændrer `cash`, og forventer, at loaderen afviser det.

**Kritikerbemærkning:** Staging-nøglen læses aldrig ved gendannelse. "Write-then-swap" er i praksis et "skriv-prøve, så skriv"-mønster. Den reelle sikkerhed mod en revet skrivning af `SAVE_KEY` er RC's `BACKUP_KEY`, der indeholder det umigrerede råsave, fordi backup skrives før migrationen. Det har jeg verificeret i kill-testen. `SAVE_KEY` læses ikke tilbage efter swappet. Det er acceptabelt med backuppen, men kontrakten (§2, pkt. 3) bør sige det præcist.

### R9 – Lav: Fjernelsen af identifikatorer gælder kun top-level

`transfer.ts:60-76`. Indlejrede nøgler (fx `{ nested: { token } }`) eksporteres; det har jeg afprøvet. RC's `Game` har ingen indlejrede identifikatorer i dag. Del B kan tilføje nogen.

**Forslag:** Lad eksporten også køre WP04's `findForbiddenIdentifiers` (rekursiv), og afvis eksporten ved fund.

### R10 – Lav: `NewerSaveError` fra backup-stien skriver alligevel

Hvis det primære save er ulæseligt og backuppen er nyere, skrives `…:unreadable:<t>` og `…:unreadable-latest`, før `NewerSaveError` kastes. Det er harmløst (kun en bevaringskopi), men kontrakten siger "intet skrives". Præcisér kontrakten, eller tjek backuppen før `preserveUnreadable`.

### R11 – Lav: Før-migrationskopierne vokser uden grænse

Én kopi pr. skema-id (i dag ca. 50–120 KB, op til 400 KB), aldrig slettet. Hertil kommer `:backup`, `:pre-league` og `:pre-import:<t>` (også en pr. import, uden grænse). Efter TF1…TF4 kan det blive 1–2 MB.

På iOS er det acceptabelt; der er ingen hård AsyncStorage-grænse, og filerne ligger pr. nøgle. Det bør alligevel have en oprydningsregel før RC 2.0, fx "slet `pre-schema:*` ældre end to skemaer efter verificeret indlæsning". Kræver en ejerbeslutning, da A-SAV-13 siger "aldrig overskrives".

### R12 – Info: Proces og hygiejne

- Rettet i `d79e7b5`: checks opdages nu af `run-checks.mjs`. Den fulde `run-checks`-kørsel (42/0/1) er lavet på `517f856`, hvor de endnu ikke var med. På `d79e7b5` er de tre kørt enkeltvis (3/3 bestået) plus typecheck.
- `game/save/migrations.ts:7` henviser til `game/save/migrations.check.ts`, som ikke findes.
- A-SAV-04: `sch` og `clk` skal godkendes enkeltvis af ejeren før merge. Det er ikke sket.
- A-SAV-20 (frosset `parseSave` i fixtures) ligger hos WP03. Mine egne lab-kørsler nedenfor dækker det midlertidigt mod `/home/user/fci-rc120`.

---

## Hvad jeg har verificeret (bestået)

| Fokus | Resultat |
|---|---|
| **1. Rundtur mod frosset RC 1.2.0** | 3 seeds. Ny build migrerer, og det primære save får `sch` TF1 og `clk` rev 1. Pre-schema-kopien er lig original RC-tekst. Staging er ryddet. Jeg lagde WP05-lignende data i `clk`. RC 1.2.0's `loadSave` (fra `/home/user/fci-rc120`) indlæser, `advance`/`act` spiller en time plus offline, og `saveCheckpoint` + `JSON.stringify` skriver. `sch` og `clk` inkl. data overlever. Derefter ny build igen: **ingen ny migration**, det primære save skrives ikke om, ingen ny pre-schema-kopi, og `clk`-data er intakt |
| **2. Afbrudt migration** | Ren migration har 5 skrivninger (`backup`, `pre-schema`, `migrating`, `save`, `migrating`). For hver skrivning har jeg både dræbt og ladet `setItem` fejle én gang (10 scenarier). Det primære save er altid RC-parsbart og enten det gamle eller det fuldt migrerede. Efter genstart: samme hash som en uafbrudt kørsel, ingen efterladt `…:migrating`, og pre-schema er originalen |
| **3. Idempotens og nedgradering** | Samme hash ved gentagelse. Anden kørsel anvender intet. Et TF9-save migreres ikke ned. `NewerSaveError` på det primære save: **0 skrivninger** (backup-stien: se R10) |
| **4. Flag OFF = RC** | 5 seeds × 4 tilstande (primært save, ødelagt primært → backup, tomt, TF1-save). Branch-`loadSave` uden option og RC-`loadSave` fra `/home/user/fci-rc120` gav identisk resultat-JSON **og** identisk log over hver `getItem`/`setItem` (nøgle + sha256 af værdien) |
| **5. Eksport og gate** | Kvitteringer, clawback-ledger, `testAdClaimedAt`, `walletId`, `shopSession`/`token` og device-felter lækker ikke (top-level). Gaten er fail closed: uden env, med `environmentOk` som standard `false`, med truthy ikke-boolean og med `process.env` i Node. Backup før import skrives og læses tilbage, og den er lig det gamle save. A-SAV-41: se R1 |
| **6. Før-migrationskopi og nye klubber** | Se R3 og R11 |

## Tests jeg har kørt

1. **`node scripts/run-checks.mjs --skip-shop`** på `517f856`: **42 bestået / 0 fejlet / 1 sprunget over** (`capture-office-baseline`, sprunget over med vilje), exit 0. Tallet stemmer med Dev-1's rapport. Bemærk, at WP02's egne checks *ikke* er med i de 42 på `517f856`. På `d79e7b5` har jeg kørt dem via `--only` (3/3 bestået) og `pnpm run typecheck` (exit 0).
2. **Dev-1's egne checks** (bundlet med esbuild som i `run-checks.mjs`, fordi de ikke opdages automatisk): `framework` (31 korpus-saves), `persistence` og `transfer`. **Alle 3 bestået.**
3. **Egne lab-scripts** (ikke committet, slettet med worktree'en):
   - rundtur/kill/idempotens/nyere-save mod frosset RC: **0 fejl** (3 rundture, 10 kill- og fejlscenarier, idempotens, 2 nyere-save-stier);
   - flag OFF: **40 sammenligninger, 0 fejl** (resultat- og storage-log for 5 × 4);
   - eksport, gate og A-SAV-41-scenarierne: 0 lækager top-level, gate fail closed. Dobbelt kreditering og dobbelt clawback er **reproduceret** (R1);
   - ny klub i TF1: R3 reproduceret.
4. **Mutationsprøver mod Dev-1's checks**: 15 mutationer, **12 fanget, 3 overlevede** (R8).
   - Fanget: ingen backup før import; ikke-idempotent trin; primær før staging; pre-schema overskrives; `refuseNewer` fjernet; kvitteringer beholdes ved eksport; gate ignorerer miljø; `framework` som standard tændt; staging ryddes ikke; ingen pre-schema-kopi; trin ændrer kasse; ingen checksum.
   - Overlevede: ingen staging read-back, ingen pre-schema read-back, ingen `sameShop`.

## Hvad jeg ikke har verificeret

- En fuld `run-checks.mjs`-kørsel på `d79e7b5` (kun de tre flyttede checks og typecheck er kørt der) og eventuelle commits efter `d79e7b5`.
- Shop-integration (`--skip-shop`, ingen DB). R1 er vist på klient-niveau med `applyShopCredit`/`applyShopClawback`. Serverens `/credits` er kun læst (`isNull(acknowledgedAt)`), ikke kørt mod staging.
- Om ShopSync i en D7-build faktisk anvender krediteringer på test-slot-savet. Det følger af D7-dokumentet (`09-load-test-save.md:46`, "shop-kredit … går gennem testSlotStorage"), men det er ikke kørt i en app.
- Ægte AsyncStorage-atomicitet pr. nøgle (antaget, som i RC). Hermes-ydeevne og fysisk iPhone.
- UI, flag-wiring og GameContext (ikke en del af WP02).
- Korpus på 400/1000 timer (WP03).
