# WP04 – offentlig API: feature-flag, kill-switch og TUNING

Ejer: Dev-2 (WP04), gren `claude/wp04-flags-config`. Kode: `artifacts/club-empire/game/config/**`.
Krav: MASTER-del-A §2.3 (A-TEK-20–25), §2.4 (A-TEK-30–32), §3 (A-CFG-01–20).
Status: **udkast til review**, ikke merget. Navne på flag og nøgler ændres ikke efter merge (kun tilføjes).

Importér fra `game/config` (barrel `game/config/index.ts`) eller fra de enkelte moduler.

## 1. Feature-flag

### Sådan læses et flag

```ts
import { isFeatureEnabled } from '../game/config';   // eller '@/game/config'
if (isFeatureEnabled('nav.shopFromBalance')) { /* ny adfærd */ } else { /* RC 1.2.0-adfærd, uændret */ }
```

- `isFeatureEnabled(name: FlagName): boolean`. Ukendt navn → `false` (fail closed).
- Flag OFF skal give RC 1.2.0-adfærd; byte-identisk save og `g.rng` (A-TEK-22). Den kode, der læser flaget, har ansvaret for det. Flaget selv gemmer intet.
- I React: `subscribeFeatureFlags(listener) → unsubscribe` ved kill-switch-ændringer. Flaget kan kun gå fra ON til OFF under kørsel, aldrig omvendt.
- Diagnostik: `featureFlagSnapshot()` og `compiledFlagRefusals`.

### Sådan sættes et flag

| Lag | Mekanisme | Kan |
|---|---|---|
| Kompileret standard | `FLAG_REGISTRY[name].defaultValue` | Altid `false` i del A |
| Build | `EXPO_PUBLIC_FCI_FLAGS="a,b"` (komma og/eller mellemrum) ved bundling | Tænde kendte flag for én build |
| Server (kill-switch) | `applyKillSwitch({ version: 1, disable: [...] })` | Kun slukke flag med `serverMayDisable: true`. Ligger kun i hukommelsen; efter genstart eller uden server gælder build-værdien |

Regler ved build:
- Ukendt navn: ignoreres af runtime. I et EAS-build (`EAS_BUILD`/`EAS_BUILD_PROFILE`) **fejler** buildet i `app.config.js` (`game/config/flagBuildPolicy.js`).
- `internalOnly`-flag (`save.exportInternal`): kun i builds, der har bestået D7-test-save-vagten (`EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD === 'passed'`). I et EAS-build uden for D7 fejler buildet.
- Flag med `requiresTuning`, hvor en nøgle mangler værdi, forbliver OFF (A-CFG-03).
- `eas.json` sætter ingen flag. Ejeren beslutter flaglisten pr. TF-build.

### Flagregister (A-TEK-20)

| Flag | Ejer | Server må slukke | TF | Kræver TUNING | Krav |
|---|---|---|---|---|---|
| `save.partASections` | WP02 | nej¹ | TF1 | – | A-SAV-01–03, 06, 07, 10–13 |
| `save.exportInternal` | WP02 | ja | TF1 | – (internalOnly) | A-SAV-40–43 |
| `calendar.clubCalendar` | WP05 | ja | TF1 | – | A-UX-50–52, A-FIX-01–05 |
| `fix.matchCounters` | WP05 | ja | TF1 | – | A-FIX-10–13 |
| `fix.lastMatchCredit` | WP05 | ja | TF1 | – | A-FIX-20–24 |
| `nav.shopFromBalance` | WP06 | ja | TF1 | – | A-NAV-10, 11, 13 |
| `settings.privacyPolicy` | WP04 | nej² | TF1 | – | A-TEK-30 |
| `nav.tabsV2` | WP06 | ja | TF2 | – | A-NAV-01–04 |
| `ui.hudV2` | WP06 | ja | TF2 | – | A-DS-01–03 |
| `ui.typographyV2` | WP06 | ja | TF2 | – | A-DS-10–15 |
| `ui.designTokensV2` | WP06 | ja | TF2 | – | A-DS-20–24 |
| `ui.winChanceTiers` | WP06 | ja | TF2 | `ui.winChanceBands` | A-DS-30–31 |
| `shop.minutesOfIncome` | WP17 | ja | TF2 | `shop.rewardMinutes` | A-NAV-12 |
| `a11y.reduceMotion` | WP18 | ja | TF2 | – | A-DS-40 |
| `a11y.dynamicType` | WP18 | ja | TF2 | – | A-DS-41 |
| `club.stadiumCard` | WP15 | ja | TF2 | – | A-UX-35–38 |
| `club.stadiumStages` | WP15 | ja | TF2 | `stadium.visualStageRules` | A-UX-40–43 |
| `history.hub` | WP14 | ja | TF2 | – | A-NAV-05–06 |
| `squad.directActions` | WP16 | ja | TF2 | – | A-UX-01–04, 10–12 |
| `squad.multiSelectUndo` | WP16 | ja | TF2 | `ui.undoWindowSeconds` | A-UX-20–26 |
| `ui.consequences` | WP16 | ja | TF2 | – | A-UX-30–32 |

¹ Migrationen kører ved indlæsning, før et serversvar kan nå frem; at slukke midt i en session giver ingen veldefineret tilstand. Dev-1 kan bede om ændring.
² Privatlivspolitikken skal altid kunne nås (App Review).

"FC Inc." (A-NAV-20) er et build-navn i app-konfigurationen, ikke et runtime-flag (WP06).

Nyt flag: tilføj i `flagRegistry.ts` **og** `flagBuildPolicy.js` (`KNOWN_FLAGS`, evt. `INTERNAL_ONLY_FLAGS`), og opdatér denne tabel. `game/config-flags.check.ts` fejler, hvis de to lister afviger, eller hvis et krav-ID gates af to flag.

## 2. TUNING

Struktur: `game/config/tuningSchema.ts`. Værdier: `game/config/tuningValues.ts` (del B udfylder økonomiske nøgler her). Tabellen er kode, ikke save (A-CFG-02).

```ts
getTuning<K extends TuningKey>(key: K): TuningValueMap[K] | undefined   // ukendt nøgle → throw
requireTuning<K extends TuningKey>(key: K): TuningValueMap[K]            // ingen værdi → throw
isTuningSet(key: TuningKey): boolean
tuningDef(key: TuningKey): TuningKeyDef      // unit, type, category, owner, source, status, lastChangedIn, reqIds
validateTuningSchema(), validateTuningValues(values), unsetTuningKeys()
```

| Nøgle | Kategori | Enhed | Del A-værdi | Status |
|---|---|---|---|---|
| `ui.winChanceBands` | display | percent | `{ thresholds: [75, 60, 40, 25], labels: [Strong favourite, Favourite, Even, Underdog, Big underdog] }` | provisional |
| `stadium.visualStageRules` | display | ruleTable | 1 `stadiumNotOwned`; 2–5 `visualStadiumAtLeast` 1–4; 6 `unreachable` | provisional |
| `ui.undoWindowSeconds` | fixed | seconds | 5 | locked |
| `shop.rewardMinutes` | packData | minutes | læses live fra `@workspace/api-zod` `CASH_SHOP_PACKS` (ingen kopi) | locked |
| `save.maxBytes` | budget | bytes | 400 000 (400 KB, 1 KB = 1000 B; se åbne spørgsmål) | locked |
| `perf.clubYearRolloverMs` | budget | ms | 50 | provisional |
| `perf.saveWriteMs` | budget | ms | 16 | provisional |
| `economy.saleValueCurve` | economic | usd | **ingen** | provisional |
| `economy.wageBudget` | economic | usdPerMinute | **ingen** | provisional |
| `economy.squadCapacityRules` | economic | count | **ingen** | provisional |

De tre `economy.*`-nøgler er reserverede navne foreslået af WP04. Del B (SPEC/WP00) må omdøbe dem før første brug. `game/config-tuning.check.ts` sikrer, at ingen kildefil uden for `game/config` nævner dem i del A.

`stadiumStage(game)` (A-UX-40) skrives af WP15 og fortolker `stadium.visualStageRules` mod `visualStages(g).stadium` fra `game/grounds.ts`.

## 3. Udbydere (A-CFG-13–16)

```ts
saleValue(g: Game, p: Player): number          // RC: engine.saleValue
wagePerMin(g: Game, p: Player): number         // RC: engine.seniorWage (juniorer: 0)
capacity(g: Game, department: number): { total, used }   // RC: capacities(g).total, count(g); afdelingen ændrer intet i del A
promoteSuggestion(g: Game, department: number): { playerIds, explanation }  // RC: canPromote, højeste niveau først
installProviders(partial: Partial<Providers>)  // del B / tests
resetProviders()
```

UI skal læse disse størrelser gennem udbyderne, aldrig direkte fra motoren og aldrig som tal i UI'et (A-UX-30).

## 4. Registre (A-CFG-17–18)

- `CALENDAR_EVENT_TYPES`: `seniorMatchday`, `youthRound`, `seasonStart`, `seasonEnd`.
- `CONSEQUENCE_KINDS`: `cash`, `wagePerMin`, `capacity`.

Del B tilføjer. Del B fjerner eller omdøber ikke.

## 5. Privatliv (A-TEK-30–32)

- `PRIVACY_POLICY_URL` (bag `settings.privacyPolicy`; WP06 placerer linket i indstillinger).
- `SAVE_EXPORT_FORBIDDEN_FIELDS` og `findForbiddenIdentifiers(value)`: input til Dev-1's eksport (A-SAV-41). Eksporten skal give en tom liste.

## 6. Bemærkninger til andre WP'er

- **Placering:** A-CFG-01 nævner `game/contracts/`. Filejerskabet i bølge 1 gav WP04 `game/config/**`, så tabellen ligger dér. Koordinatoren kan flytte eller re-eksportere den.
- **Checks:** `run-checks.mjs` finder kun `game/*.check.ts`, og `tsconfig` udelukker kun det mønster fra typecheck. WP04's checks ligger derfor som `game/config-flags.check.ts` og `game/config-tuning.check.ts`.
- **Metro-cache:** se `wp04-metro-flag-cache.md`.
- **Kill-switch-endpoint:** se `wp04-killswitch-endpoint.md` (api-server, kræver deploy-godkendelse).
