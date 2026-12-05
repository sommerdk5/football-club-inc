# Review af WP03 – CI og uafhængige save-tests

Reviewer: uafhængig Review-agent · Dato: 5.12.2026
Reviewet commit: **`21fad16`** (`claude/wp03-ci-tests`). Base `ed38419`. Scratch-merge mod WP02 `d79e7b5`.
Spec: `MASTER-del-A-1.0.md` §2.2 (A-TEK-10–18) og §4 (A-SAV-15/20/22/30/31/50). Rapport: `wp03-rapport.md`.

## Verdict: GODKEND MED RETTELSER

Arbejdet er solidt:
- Det frosne orakel er byte-identisk med `390eac2`. Det har jeg tjekket selv for alle 20 filer.
- Der er ingen produktkode i diff'en.
- `--require-db` er bevaret, og der er ingen hemmeligheder eller deploy.
- Typecheck-allowlisten fejler korrekt, når fejltallet stiger.
- Rapportens tal kan reproduceres præcist, både alene (48/0/1, 20 afventer) og i merge med WP02 (11/13/4/6 bestået).

Fem ting bør rettes:
- **R1:** Kontrakt-cases kan stille gå tilbage til PENDING efter merge og skjule fejl.
- **R2:** T2 kører reelt aldrig, heller ikke manuelt, før filen ligger på standardgrenen.
- **R3:** Orakelvagten kan omgås ved at indsætte kode i header-blokken.
- **R4:** Perf-budgettet håndhæves dermed kun ved 10×.
- **R5:** Kendte huller i WP02, som WP03 heller ikke fanger.

---

## Fund (efter alvor)

### R1 – Middel: Kontrakt-cases kan stille blive PENDING efter WP02-merge, og kørslen er grøn

**Filer:** `tests/save/wp02.ts:44-46` (`WP02_PRESENT` = `game/save/index` findes og eksporterer `migrateSave`, og `PRE_SCHEMA_PREFIX` findes); `tests/save/harness.ts:89-93` (`gated` → PENDING uden kørsel); `harness.ts:104-106` (kun `failed` eller strict + unexpected pass giver exit 1).

**Scenarie (reproduceret i scratch-merge):** WP02 er merget. Senere flytter eller omdøber nogen barrel-filen, fx `game/save/index.ts` → `api.ts`, eller hele mappen til `game/contracts/`, som jeg foreslog i WP04-reviewet. API'et er intakt, men `WP02_PRESENT` bliver `false`. Resultat:
- `save-migration`: 6 bestået, 8 pending;
- `save-exportimport`: 0 bestået, 6 pending;
- `save-roundtrip`: 9 bestået, 4 pending.

Alle tre er **✔ PASS**. 18 kontrakt-cases kører ikke længere, og en fejl i rammeværket ville ikke blive opdaget. Rapportens påstand "Den kan altså ikke skjule en fejl efter merge" holder kun, så længe stien er uændret.

**Forslag:**
- (a) Når WP02 er på integrationsgrenen, skal CI fejle, hvis `WP02_PRESENT` er `false`, fx med env `SAVE_EXPECT_WP02=1` i `ci.yml`/`nightly-t2.yml` på `claude/next-integration`.
- (b) Alternativt fejler checken, hvis mappen `game/save/` eller `savePersistence.PRE_SCHEMA_PREFIX` findes, men API'et ikke kan findes.
- (c) Slå `SAVE_PENDING_STRICT=1` til i CI efter merge.

Mindre: resuméet kalder alle afventende cases "awaiting WP02", men 4 af dem afventer WP05, WP06 eller en frigivet TF1. Ret teksten, så ingen tror, de bliver aktive ved WP02-merge.

### R2 – Middel: T2 kører i praksis aldrig, heller ikke manuelt

**Fil:** `.github/workflows/nightly-t2.yml:17-20` (kun `schedule` og `workflow_dispatch`).

- GitHub starter `schedule` **og** `workflow_dispatch` kun for workflow-filer, der findes på standardgrenen. Workflowets egen note siger, at man indtil da kan bruge "Run workflow". Ifølge GitHubs dokumentation kræver også `workflow_dispatch`, at filen ligger på standardgrenen, så det virker heller ikke. Det har jeg ikke kunnet afprøve, da intet må køres på GitHub, men jeg er ret sikker på dokumentationen.
- Reglerne forbyder PR mod `main`. Derfor kører T2 (20 seeds, fuzz, 400/1000-timers-korpus, perf ved 1×, bundle-export) slet ikke.

**Konsekvens:** A-TEK-11 er reelt ikke opfyldt, og perf-budgettet håndhæves kun ved 10× (R4).

**Forslag:** Tilføj `push: branches: [claude/next-integration]` i `nightly-t2.yml`. `push`-hændelser bruger filen fra den pushede commit, og integrationsgrenen ændres kun ved ejer-godkendte batches, så det giver en T2-kørsel pr. batch. Alternativt kan koordinatoren køre T2 lokalt pr. batch (`SAVE_TIER=T2 node scripts/run-checks.mjs --require-db`) og dokumentere det. Den natlige `schedule` kan blive til senere.

### R3 – Middel-lav: Orakelvagten kan omgås ved at indsætte kode i header-blokken

**Fil:** `game/rc120-oracle.check.ts:34-43`.

Kun header-linje 1 (`startsWith`) og "Verbatim copy"-linjen (`includes`) tjekkes. Alt *over* `// @rc120-oracle-end-header` er ellers fri.

**Mutation (afprøvet):** Jeg indsatte `(globalThis as any).__injected = 1; export const INJECTED = true;` som linje 4 i `fixtures/rc120/game/engine.ts`, lige før slutmarkøren. Resultat: **✔ PASS** og "rc120 oracle intact: 20 files byte-identical". Kode, der ændrer orakelets opførsel (fx monkey-patching af `JSON.parse` eller `Array.prototype`), kan altså sniges ind uden at blive opdaget.

En ændring i selve indholdet opdages (afprøvet), og det samme gør en ekstra fil (afprøvet).

**Forslag:** Sammenlign hele headeren byte for byte med `header(f.source)` fra `vendor-rc120.mjs`, eller hash hele filen inkl. header i manifestet.

### R4 – Lav-middel: Perf-tolerancen på 10× i T1 er for løs, når T2 ikke kører

**Fil:** `game/save-budget.check.ts:86-88` (`factor = enforcePerf ? 1 : 10`).

T1 fejler først ved lagring ≥ 160 ms eller klubårsskifte ≥ 500 ms. Målt lokalt: 1,1 ms og cirka 6 ms (median). Et 30-dobbelt fald i ydeevnen passerer T1. Med R2 håndhæves 1× aldrig automatisk.

**Forslag:** Brug 3× i T1. Det giver stadig rigelig margen til langsommere GitHub-runnere i forhold til de målte værdier. Behold 1× i T2 og ret R2. Alternativt kan T1 også fejle ved en relativ stigning mod en registreret basislinje.

### R5 – Lav (koordinering): WP03 fanger heller ikke de huller, jeg fandt i WP02

Mine WP02-mutationer i scratch-merge, kørt mod WP03's tests:

| Mutation i WP02 | WP03 |
|---|---|
| `sameShop`-invarianten i loaderen fjernet | overlevede (`save-migration`, `save-roundtrip`) |
| read-back af staging fjernet | overlevede (`save-migration`) |
| `refuseNewer` fjernet | **fanget** (`save-migration` 1 fejl) |

Hullerne er de samme som i WP02's egne checks (WP02-review R8). WP03's `FakeStorage` kender "kill" og "torn", men ikke en storage, der svarer OK og gemmer noget andet.

**Forslag:** Tilføj en tredje fejlmodel, `lie`, hvor `setItem` resolver men gemmer en afkortet tekst. Tilføj også en test, der injicerer et migrationstrin, som ændrer `cash`, og forventer, at loaderen afviser det. WP02-reviewets R1 (dobbelt kreditering ved import) dækkes heller ikke. Rapportens §6 pkt. 5 nævner risikoen, og det er korrekt.

### R6 – Lav: Detaljer i `run-checks.mjs`

1. **Regex for typecheck-fejl** (`run-checks.mjs`, `/^([^\s(][^(]*)\(\d+,\d+\): error TS\d+/`): den matcher ikke stier med parentes, fx `app/(tabs)/index.tsx(3,5): error …`. Det har jeg afprøvet. Fejl i sådanne filer tælles ikke. Er der samtidig allowlistede fejl, bliver resultatet PASS. Risikoen er lille, fordi hoved-`typecheck` dækker `app/**`. Forslag: `^(.+?)\(\d+,\d+\): error TS\d+`.
2. **Bundles fra undermapper:** `game/save/x.check.ts` bundles til `.check-build/save/x.<pid>.mjs`. Her peger `new URL('../…', import.meta.url)` på `.check-build/`, ikke `game/`. Påstanden i kommentaren om "resolve exactly as they do from the source file" gælder kun checks på øverste niveau. Ingen nuværende check rammes, fordi WP02 har flyttet sine checks. Rettelse: læg bundles under `.check-build/game/<sti>`, eller dokumentér begrænsningen.
3. **Opdagelse:** `fixtures` og `node_modules` udelades på alle niveauer. Det er korrekt; oraklet indeholder ingen `.check.ts`.
4. **Oprydning:** Startoprydningen af `.check-build` er fjernet. Filer fra en afbrudt kørsel (Ctrl-C eller crash) bliver liggende for altid. De er git-ignorerede og harmløse, men bør ryddes, fx ved at slette filer ældre end 24 timer ved start.
5. **api-zod-omdirigeringen** gælder kun importer inde i `fixtures/rc120/`. Isolationstesten i vagten bekræfter, at oraklet ikke når uden for mappen, og nuværende kode får den rigtige `@workspace/api-zod`. Ingen lækage.

### R7 – Info

- `save-budget` bruger 400 000 bytes. WP04's TUNING bruger også 400 000, mens WP02's `SAVE_BUDGET` bruger 409 600. Se WP02-review R7. Koordinatoren bør vælge ét tal.
- A-TEK-10 er ikke fuldt dækket: mini-sim 3 seeds × 60 t og golden-diff som separate gates samt screenshot-regression i T2 (A-TEK-18) mangler. Rapporten erkender det selv (§6 pkt. 1).
- Ingen produktkode er ændret. `ci.yml` beholder `--require-db` (via `pnpm test --require-db`), `ENABLE_APPLE_PRODUCTION_PURCHASES=false` og `permissions: contents: read`. Der er ingen secrets, ingen build og ingen deploy. Triggerne `pull_request` (alle grene) og `push` (`main` og `claude/next-integration`) er korrekte. T2-jobbene giver reelle fejl (`set -euo pipefail`, og `run-checks` returnerer exit 1 ved FAIL).

---

## Tests jeg har kørt

| Kørsel | Resultat |
|---|---|
| `node scripts/run-checks.mjs --skip-shop` på `21fad16` | **48 bestået / 0 fejlet / 1 sprunget over** (`capture-office-baseline`), exit 0. 20 afventende save-cases. `typecheck:checks` med 9 allowlistede fejl. `save-roundtrip` 8 bestået/5 afventer, `save-migration` 6/8, `save-budget` 4/1, `save-exportimport` 0/6. Perf: lagring 1,11 ms (319 KB), klubårsskifte median 5,8 ms |
| Shop-integration (`--require-db --only=shop`), isoleret engangs-Postgres 16 under `/var/tmp`, port 55471, database `heliumdb`, skema via `pnpm --filter @workspace/db run push` | **28/28 bestået**. Databasen er stoppet og slettet bagefter |
| Scratch-merge `21fad16` + WP02 `d79e7b5` (`--no-commit`, slettet bagefter) | `typecheck:checks` ✔; `rc120-oracle` ✔; `save-roundtrip` 11/0/2; `save-migration` 13/0/1; `save-budget` 4/0/1; `save-exportimport` 6/0/0; WP02's `save-framework`, `save-persistence-framework`, `save-transfer` ✔. Stemmer med rapporten |
| Orakel byte for byte (eget script mod `git show 390eac2:<fil>`) | 20/20 identiske; headeren er præcis 4 linjer |
| Egne mutationer, nuværende kode | header-injektion i oraklet: **overlevede** (R3). Indholdsændring: fanget. Ekstra fil: fanget. Ekstra typefejl i allowlistet fil (4 > 3): fanget. Typefejl i en ny check-fil: fanget |
| Egne mutationer, scratch-merge med WP02 | barrel omdøbt: **18 kontrakt-cases skjult, PASS** (R1). `sameShop` fjernet: overlevede. Staging read-back fjernet: overlevede. `refuseNewer` fjernet: fanget |

## Hvad jeg ikke har verificeret

- GitHub Actions er ikke kørt. Workflow-syntaks og runner-adfærd er kun læst, og R2's påstand om `workflow_dispatch` bygger på GitHubs dokumentation, ikke på en kørsel.
- T2-tilstanden (`SAVE_TIER=T2`, 400/1000-timers-korpus, 20 seeds) og `--with-bundle-export` er ikke kørt af mig. Det er rapportens tal.
- At korpusset reelt dækker Build A-saves fra enheder. Jeg har kun set, at sha256 er låst i `tests/save/corpus.ts`, ikke de bagvedliggende enhedsdata.
- At hver test i `save-*.check.ts` tester præcis det, dens navn siger. Jeg har stikprøvet pending-cases (alle er placeholders uden kode, så de kan ikke skjule en fejl) og verificeret via mutationer. Jeg har ikke gennemgået alle cases linje for linje.
