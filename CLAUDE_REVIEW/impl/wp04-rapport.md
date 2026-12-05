# WP04 – rapport: feature-flag/kill-switch, TUNING, privatliv, deploy-forberedelse

Dato: 5.12.2026 · Udvikler: Dev-2 · Gren: `claude/wp04-flags-config` (fra `claude/next-integration` `ed38419`) · Ikke merget.

## 1. Hvad er ændret

Ny kode i `artifacts/club-empire/game/config/`:

| Fil | Indhold |
|---|---|
| `flagRegistry.ts` | Flagregister med 21 flag for del A-funktionerne. Hvert flag har standard OFF, ejer-WP, om serveren må slukke det, TF-build, `internalOnly`, `requiresTuning` og krav-ID'er |
| `featureFlags.ts` | `isFeatureEnabled(name)`. Build-flag via `EXPO_PUBLIC_FCI_FLAGS`. Kill-switch (`applyKillSwitch`), der kun kan slukke, kun i hukommelsen. Abonnement og diagnostik |
| `flagBuildPolicy.js` | CommonJS-vagt til `app.config.js`. Et EAS-build fejler ved ukendt flagnavn eller ved internt flag uden D7-test-build |
| `tuningSchema.ts` | TUNING-struktur: 10 nøgler med enhed, type, kategori, ejer, kilde, status, build, krav-ID'er og validator |
| `tuningValues.ts` | Værdier: foreløbige visningsværdier, fast Undo = 5 s, budgetter. **Ingen økonomiske værdier** |
| `tuning.ts` | `getTuning`, `requireTuning`, `isTuningSet`, `tuningDef` og validering. Pakkeminutter læses live fra `@workspace/api-zod` |
| `providers.ts` | `saleValue`, `wagePerMin`, `capacity` og `promoteSuggestion`, der i del A peger på RC-formlerne. `installProviders` er til del B |
| `registries.ts` | `CALENDAR_EVENT_TYPES` og `CONSEQUENCE_KINDS` |
| `privacy.ts` | URL til privatlivspolitikken, liste over forbudte identifikatorer i eksport og en scanner |
| `index.ts` | Samlet offentligt API |

Øvrige ændringer:
- `artifacts/club-empire/app.config.js`: kalder flagvagten efter den uændrede D7-test-save-vagt og returnerer stadig config uændret.
- Checks: `game/config-flags.check.ts` og `game/config-tuning.check.ts`. De ligger i `game/`, fordi `run-checks.mjs` kun finder `game/*.check.ts`, og `tsconfig` kun undtager det mønster fra typecheck.
- Dokumenter: `kontrakter/wp04-config-api.md` (offentligt API), `kontrakter/wp04-killswitch-endpoint.md`, `kontrakter/wp04-metro-flag-cache.md`, `wp04-privatliv.md` og `wp04-deploy-forberedelse.md`.

Ingen ændringer i `engine.ts`, `league/**`, save-filer, `components/**`, `app/**`, `context/**`, api-server, `eas.json`, `app.json`, køb eller annoncer. Ingen synlig ændring for spilleren: alle flag er OFF, og intet eksisterende modul importerer `game/config` endnu.

## 2. Krav-ID'er

**Dækket i kode og testet:**
- A-TEK-20: flagregister med alle felter.
- A-TEK-21: kompilerede standardværdier; serveren kan kun slukke; uden server gælder build-værdien.
- A-TEK-22: standard OFF; import af `game/config` efterlader motoroutput og `g.rng` byte-identisk (testet).
- A-TEK-24: kill-switchen rører ingen save-data, intet lager og intet netværk (kildescan).
- A-TEK-31: privatlivsmanifestet er låst til RC; SponsorMessage og ads er uændrede.
- A-TEK-32: config-laget sender og gemmer intet; scanneren til eksporten.
- A-CFG-02: tabellen er kode og findes ikke i save eller `g.config` (testet).
- A-CFG-03, -04, -05.
- A-CFG-10–12, A-CFG-13–16 (udbydere = RC, testet på 3 seeds), A-CFG-17–19.
- A-CFG-20: `save.maxBytes`, `perf.*`.
- A-SAV-43 (byggevagt for intern eksport): kun vagten. Selve eksporten er WP02.
- A-BEV-04: D7-vagten er intakt og testet igen gennem `app.config.js`.

**Delvist:**
- A-TEK-23: processen er beskrevet; ejeren beslutter flaglisten pr. TF.
- A-TEK-30: URL og flag findes. UI-linket er WP06, og politikken er stadig "Draft".
- A-CFG-01: placeret i `game/config/` i stedet for `game/contracts/`.
- A-TEK-40–43: kun dokumentation (runbook og config-diff).

**Ikke dækket:**
- A-TEK-25 (endpoint i api-server): kun forslag. Filen er ikke tildelt WP04, og endpointet kræver deploy-godkendelse.
- A-APP-*: testappen oprettes ikke (kræver godkendelse; nye bundle-ID'er). `APP_VARIANT` (A-APP-09) er ikke lavet.
- T1-testen "flag OFF = RC byte-identisk" for hver enkelt funktion skal laves af de WP'er, der bygger funktionerne, og af testagenten.

## 3. Tests (faktisk kørt)

- `node scripts/run-checks.mjs --skip-shop` (første fulde kørsel): 43 bestået / 1 fejlet / 1 sprunget over. Fejlen var `check:testSave`: min nye check indeholdt ordet `testtools` og blev derfor talt som importør. Det er rettet, og `testSave`, `config-tuning` og `config-flags` er kørt igen enkeltvis: alle PASS.
- `config-flags`: 486 assertions. `config-tuning`: 775 assertions.
- Mutationsprøve (manuel, rullet tilbage): 1) kill-switch uden `serverMayDisable`-tjek og 2) ukendt flag uden `continue`. Begge blev fanget af `config-flags`.
- `test-save-build-guard` (kører `expo config` gennem det nye `app.config.js`): PASS.
- Ikke kørt: shop-integration (`--skip-shop`, ingen DB; shop er ikke berørt), `--with-bundle-export`, iPhone, staging.

### 3a. Endelig fuld kørsel
`node scripts/run-checks.mjs --skip-shop` på `d1aea9a`: **44 bestået / 0 fejlet / 1 sprunget over**. Den sprungne er `capture-office-baseline`, som springes over med vilje. Kørslen omfattede typecheck, alle `game/*.check.ts` inkl. de to nye, `test-save-build-guard`, `signing-secrets-guard` og `api-security`.

## 4. Kendte fejl og risici

- **Metro-cache:** lokale eksporter med skiftende `EXPO_PUBLIC_FCI_FLAGS` kan genbruge en gammel transform. Ændringen er foreslået i `kontrakter/wp04-metro-flag-cache.md`; indtil da bruges `--clear`. Ikke verificeret med en eksport.
- **Navne på økonomiske nøgler** (`economy.saleValueCurve`, `economy.wageBudget`, `economy.squadCapacityRules`) er WP04's forslag. SPEC/del B kan omdøbe dem.
- **Flagopdelingen** pr. WP er WP04's forslag ud fra §12. Senere WP'er kan bede om at dele eller samle flag. Navnene er låst efter merge.
- `providers.capacity` ignorerer afdelingen (RC har én fælles kapacitet; 25-loftet for Senior ligger i `engine.ts` og ændres ikke).
- `wagePerMin` = RC `seniorWage`. Juniorer giver 0, fordi de betaler kontingent i stedet for at få løn.
- Global tilstand: kill-switch og `installProviders` er modulglobale. Tests bruger `resetProviders`/`clearKillSwitch`.
- `save.maxBytes` = 400 000 bytes. Om "400 KB" betyder 400 000 eller 409 600 bytes er ikke afklaret.

## 5. Konsekvenser for eksisterende saves

Ingen. Skemaversion uændret (1.2.0). Ingen migration. Config-laget skriver hverken til save eller lager, og tabellen ligger ikke i `g.config`. 1.2.0-tur-retur er ikke relevant for denne ændring, og testagenten har ikke kørt den for WP04.

## 6. Åbne spørgsmål

1. Skal TUNING ligge i `game/contracts/` (A-CFG-01) i stedet for `game/config/`?
2. 400 KB = 400 000 eller 409 600 bytes?
3. Hvem får api-server-endpointet til kill-switchen (A-TEK-25), og hvornår må klienten kalde det?
4. Koordinatoren bedes tildele ændringen i `metro.config.js` (cache-nøgle).
5. Skal `settings.privacyPolicy` vente på, at ejeren udgiver den endelige politik? (Anbefalet: ja.)
6. Skal `run-checks.mjs` også finde checks i undermapper (WP03)? Så kan WP04's checks flyttes til `game/config/`.
