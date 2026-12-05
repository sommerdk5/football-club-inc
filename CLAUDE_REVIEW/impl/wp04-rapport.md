# WP04 – rapport: feature-flag/kill-switch, TUNING, privatliv, deploy-forberedelse

Dato: 5.12.2026 · Udvikler: Dev-2 · Gren: `claude/wp04-flags-config` (fra `claude/next-integration` `ed38419`) · Ikke merget.
Runde 2 (samme dag): reviewrettelser R1–R5 + info-punkter, `metro.config.js`, WP02's save-flag afklaret.

## 1. Hvad er ændret

Ny kode i `artifacts/club-empire/game/contracts/`. Mappen hed tidligere `game/config/` og blev omdøbt i runde 2 (review R1, A-CFG-01).

| Fil | Indhold |
|---|---|
| `flagRegistry.ts` | Flagregister med 21 flag. Hvert flag har standard OFF, ejer-WP, om serveren må slukke det, TF-build, `internalOnly`, `requiresTuning`, `requiresFlags` og krav-ID'er. Alle arrays er frosset |
| `featureFlags.ts` | `isFeatureEnabled(name)`. Build-flag via `EXPO_PUBLIC_FCI_FLAGS`. Kill-switch, der kun slukker og hvor hvert svar erstatter det forrige. Isolerede listeners. `createFeatureFlagStore` til tests |
| `flagBuildPolicy.js` | CommonJS-vagt til `app.config.js`. Et EAS-build fejler ved ukendt flag, ved flag uden sine påkrævede flag og ved internt flag uden D7-test-build |
| `tuningSchema.ts` / `tuningValues.ts` / `tuning.ts` | TUNING: 10 nøgler med enhed, ejer, status og validator. **Ingen økonomiske værdier**. Pakkeminutter læses live fra api-zod |
| `providers.ts` | `saleValue`, `wagePerMin`, `capacity` og `promoteSuggestion` = RC-formlerne. `installProviders` er til del B |
| `registries.ts` | `CALENDAR_EVENT_TYPES`, `CONSEQUENCE_KINDS` |
| `privacy.ts` | URL til politikken, forbudte identifikatorer i eksport (nu inkl. `token`) og en scanner |
| `index.ts` | Samlet API. Importeres som `@/game/contracts` |

Øvrige ændringer:
- `app.config.js`: kalder flagvagten efter den uændrede D7-vagt.
- `metro.config.js`: flaglisten indgår i Metros `cacheVersion`. Filen blev tildelt WP04 den 5.12.2026.
- Checks: `game/contracts-flags.check.ts` og `game/contracts-tuning.check.ts` (omdøbt fra `config-*`).
- Dokumenter: `kontrakter/wp04-config-api.md`, `kontrakter/wp04-killswitch-endpoint.md` (udskudt), `kontrakter/wp04-metro-flag-cache.md` (løst), `wp04-privatliv.md` og `wp04-deploy-forberedelse.md`.

Ingen ændringer i `engine.ts`, `league/**`, save-filer, RC's `game/config.ts`, `components/**`, `app/**`, `context/**`, api-server, `eas.json`, `app.json`, køb eller annoncer. Ingen synlig ændring for spilleren: alle flag er OFF, og intet appmodul importerer `game/contracts` endnu.

### Runde 2 i detaljer

| Punkt | Rettelse | Test |
|---|---|---|
| R1 | `game/config/` → `game/contracts/`. Alle stier, checks og kontrakten er opdateret. RC-filen re-eksporterer intet | `tsc` (`pnpm run typecheck`) med en midlertidig probe, der importerer `@/game/contracts`, `@/game/contracts/featureFlags` og `@/game/config` (RC) side om side: exit 0. Proben er slettet igen |
| R2 | Semantik låst: hvert svar **erstatter** det forrige. Tomt svar eller `clearKillSwitch()` sætter flag tilbage til build-værdien, men aldrig over den. Skrevet i kontrakten | Nye store-tests. Mutationerne "forening i stedet for erstatning" og "clear nulstiller ikke" **fanges** begge |
| R3 | Hver listener-kald i `try/catch`, også fejlrapportøren | Kastende listener i midten: de øvrige får besked, ingen exception når kalderen. Mutationen "uden try" **fanges** |
| R4 | Scanningen springer kun `game/contracts/` (med separator) og `game/contracts-*.check.ts` over. RC's `game/config.ts` og `engine.ts` scannes nu, og det tjekkes. Fanger også backtick-strenge og dynamisk sammensatte `economy.`-navne | Mutationen "spring `game/con*` over" **fanges** |
| R5 | `requiresFlags` i registeret, i `resolveCompiledFlags`, i runtime (transitivt, også efter kill-switch) og spejlet i `flagBuildPolicy.js` (`FLAG_DEPENDENCIES`). Afhængigheder: `club.stadiumStages` → `club.stadiumCard`, `squad.multiSelectUndo` → `squad.directActions`. **Alternativ for privatliv/eksport:** de kræver ikke `nav.tabsV2`, fordi begge skal kunne være tændt i TF1 (A-TF-01; M1/A-SAV-51), mens tandhjulet kommer i TF2. Indgang i TF1 er den eksisterende More-skærm og testpanelet; fra TF2 indstillinger bag tandhjulet (kontrakten, fodnote ²) | Barn uden forælder er OFF (build og runtime). Når forælderen slås fra med kill-switch, er barnet OFF. Transitive kæder virker. EAS-build fejler. Afhængighederne er acykliske, og ingen forælder er planlagt til en senere TF end barnet. Mutationen "afhængighed ignoreres i runtime" **fanges** |
| Info | `token` tilføjet til de forbudte felter. `requiresTuning`/`requiresFlags` fryses | Løs `token` findes. Et nyt RC-spil giver stadig 0 fund. Frosne arrays testes |
| R9 | Proben i `app/_layout.tsx` blev aldrig committet. Den blev kun brugt lokalt under eksport-verifikationen og er rullet tilbage (`git diff -- app` er tom) | – |
| R6 | Uændret: forelægges ejeren | – |
| Save-flag | Koordinatoren bad først om et nyt `save.framework` (A-SAV-01–16) og trak det derefter tilbage. **Endelig:** intet nyt flag. WP02 bruger det eksisterende `save.partASections` (`serverMayDisable: false`, uændrede krav-ID'er). `save.framework` blev kortvarigt tilføjet lokalt, men fjernet igen før commit | Testen fastholder, at `save.partASections` er WP02/TF1/OFF og ikke kan slukkes af serveren, og at der ikke findes et `save.framework` |

## 2. Krav-ID'er

**Dækket i kode og testet:**
- A-TEK-20, A-TEK-21, A-TEK-22 (import af `game/contracts` efterlader motoroutput og `g.rng` byte-identisk), A-TEK-24, A-TEK-31, A-TEK-32.
- A-CFG-01 (nu `game/contracts/`), A-CFG-02–05, A-CFG-10–20.
- A-SAV-43: kun byggevagten.
- A-BEV-04: D7-vagten er intakt og testet igen gennem `app.config.js`.
- Gating af A-SAV-01–03, 06, 07 og 10–13 via `save.partASections`: kun flaget. Implementeringen er WP02's.

**Delvist:**
- A-TEK-23: proces.
- A-TEK-30: URL og flag findes. Flaget forbliver OFF, indtil ejeren har udgivet politikken. UI'et laves af WP06.
- A-TEK-40–43: kun dokumentation.

**Ikke dækket:**
- A-TEK-25: endpointet er udskudt til en senere api-server-WP.
- A-APP-*: testappen er ikke oprettet.
- Per-funktion "flag OFF = RC"-tests laves af funktions-WP'erne og testagenten.

## 3. Tests (faktisk kørt)

### 3a. Runde 1
`node scripts/run-checks.mjs --skip-shop` på `d1aea9a`: 44 bestået / 0 fejlet / 1 sprunget over.

### 3b. Metro-cache-verifikation (runde 2, kun lokalt)

Metode:
- `npx expo export --platform ios` **uden `--clear`**, med `EXPO_OFFLINE=1`, `CI=1` og `EXPO_PUBLIC_DOMAIN=fci-staging.example.app` (ingen netværkskald, intet EAS).
- Intet appmodul importerer flaglaget endnu. Derfor blev en midlertidig import af `featureFlags.ts` indsat i `app/_layout.tsx` under eksporterne og rullet tilbage straks bagefter. Den er ikke committet.
- Flaglisterne indeholdt hver sin unikke markør (`probeAlpha`/`probeBeta`). Hermes-bundlet blev undersøgt for markørerne.

| Kørsel | metro.config | `EXPO_PUBLIC_FCI_FLAGS` | Bundle (navnet = indholds-hash) | probeAlpha | probeBeta |
|---|---|---|---|---|---|
| origA | **før** ændringen | `nav.tabsV2,probeAlpha` | `entry-ec091560…` | 1 | 0 |
| origB | før | `ui.hudV2,probeBeta` | `entry-afd3c100…` | 0 | 1 |
| newA | **efter** | `nav.tabsV2,probeAlpha` | `entry-ec091560…` | 1 | 0 |
| newB | efter | `ui.hudV2,probeBeta` | `entry-afd3c100…` | 0 | 1 |
| newA2 | efter | `nav.tabsV2,probeAlpha` | `entry-ec091560…` (= newA) | 1 | 0 |
| finA | efter, på `game/contracts` | `nav.tabsV2,probeAlpha` | `entry-a69b346c…` | 1 | 0 |
| finB | efter, på `game/contracts` | `ui.hudV2,probeBeta` | `entry-80aae20f…` | 0 | 1 |

Konklusion:
- Bundlerne afviger med flaglisten og indeholder kun den aktuelle liste. Den samme liste giver den samme JS-hash.
- **Bundlerne afveg også uden ændringen** (origA/origB). Expo SDK 58 genbrugte altså ikke en forældet transform. Metro-ændringen er derfor en ekstra sikring, ikke en fejlrettelse.

### 3c. Endelige fulde kørsler (runde 2)

`node scripts/run-checks.mjs --skip-shop --with-bundle-export` på det endelige træ (= commit nedenfor), som den eneste kørsel i worktree'et:

- **44 bestået / 0 fejlet / 1 sprunget over.** Den sprungne er `capture-office-baseline`, som springes over med vilje.
- Kørslen indeholdt alt fra `--skip-shop`: typecheck, alle `game/*.check.ts`, `signing-secrets-guard` og `api-security`.
- Desuden `test-save-build-guard` med eksport: 200 assertions inkl. 9 `expo export` (iOS), ca. 751 s. Ingen test-save-feature-strenge i produktionsdomæne-bundlerne.
- `contracts-flags`: 561 assertions. `contracts-tuning`: 895 assertions.
- En separat kørsel med kun `--skip-shop` blev ikke lavet. Den er en delmængde af kørslen ovenfor.

To tidligere fulde kørsler i runde 2 overlappede med hinanden og med mine redigeringer. Den ene viste en fejl i `check:engine`, fordi den delte byggemappe blev slettet af den anden kørsel. Begge er kasseret og tæller ikke med.

### 3d. Mutationsprøver (manuelle, rullet tilbage)

| Mutation | Resultat |
|---|---|
| Kill-switch uden `serverMayDisable`-tjek (runde 1) | fanget |
| Ukendt flag accepteres (runde 1) | fanget |
| R2: kill-switch som forening i stedet for erstatning | fanget |
| R2: `clearKillSwitch` nulstiller ikke | fanget |
| R3: listener-kald uden `try/catch` | fanget |
| R5: `requiresFlags` ignoreres i runtime | fanget |
| R4: scanning springer `game/con*` over (inkl. `config.ts`) | fanget |

**Ikke kørt:** shop-integration (ingen DB; shop er ikke berørt), EAS-build, iPhone, staging.

Assertion-antallet i `contracts-tuning` afhænger af antallet af scannede kildefiler. Tallet er derfor kun reproducerbart på samme træ.

## 4. Kendte fejl og risici

- **Navne på økonomiske nøgler** og **flagopdelingen** er WP04's forslag. Efter merge er de låst.
- **WP02-budget afviger** (se kontrakten §2):
  - `SAVE_BUDGET.hardLimitBytes = 409 600` mod `save.maxBytes = 400 000`. Det er koordinatorens beslutning, og reviewet har bekræftet den. WP02 skal rette til 400 000;
  - `save.targetBytes` (256 000) findes ikke i TUNING;
  - WP02's ønskede nøglenavne `perf.saveMs`/`perf.yearChangeMs` svarer til `perf.saveWriteMs`/`perf.clubYearRolloverMs` her.
  - Værdierne 16 ms og 50 ms stemmer.
- **WP02's integrationsønske pkt. 1** foreslog `saveFramework` og "server må slå fra". Koordinatoren besluttede, at WP02 bruger `save.partASections` uden server-slukning. WP02's integrationsdokument skal rettes til det.
- **Kill-switchen kan sætte flag tilbage til ON** (op til build-værdien) i en session. Det er nu den kontraktfæstede semantik, og UI'et skal tåle det.
- **R6:** intern eksport er koblet til D7-importen. Ejeren skal tage stilling i godkendelsespakken.
- `providers.capacity` ignorerer afdelingen. `wagePerMin` er 0 for juniorer. `promoteSuggestion` tager ikke højde for plads i næste afdeling (som RC).
- Modulglobal tilstand for singleton-flag og udbydere. Tests bruger `createFeatureFlagStore` og `resetProviders`.
- Ændringen i `metro.config.js` gør den eksisterende lokale Metro-cache ugyldig én gang.

## 5. Konsekvenser for eksisterende saves

Ingen. Skemaversionen er uændret, og der er ingen migration. Laget skriver hverken til save eller lager, og tabellen ligger ikke i `g.config`.

## 6. Afklaret af koordinatoren (5.12.2026)

1. Tabellen ligger under `game/contracts/`. Det følger reviewets R1, som afløser det første svar om `game/config/`.
2. 400 KB = 400 000 bytes.
3. Kill-switch-endpointet er udskudt.
4. `metro.config.js` er tildelt WP04 og lavet.
5. Privatlivsflaget forbliver OFF, indtil ejeren har udgivet politikken.
6. Ingen søgning i undermapper.

## 7. Åbne spørgsmål

1. Skal `save.targetBytes` (256 000 bytes, `provisional`) tilføjes som TUNING-nøgle, eller forbliver målet i WP02?
2. R6: skal intern eksport have sin egen byggevagt i stedet for D7-import-vagten (ejeren)?
3. Accepteres alternativet til R5 (indgangen til privatliv og eksport i TF1 er More/testpanelet), eller skal de to flag kræve `nav.tabsV2` og flyttes til TF2?
