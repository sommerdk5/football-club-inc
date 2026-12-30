# WP04 – offentligt API: feature-flag, kill-switch og TUNING

Ejer: Dev-2 (WP04), gren `claude/wp04-flags-config`. Kode: `artifacts/club-empire/game/contracts/**` (A-CFG-01).
Krav: MASTER-del-A §2.3 (A-TEK-20–25), §2.4 (A-TEK-30–32), §3 (A-CFG-01–20).
Status: **godkendt med rettelser (review R1–R5 rettet), ikke merget.** Efter merge ændres navne på flag og nøgler ikke; der kan kun tilføjes nye.

## 0. Importsti (review R1)

```ts
import { isFeatureEnabled, getTuning, saleValue } from '@/game/contracts';          // samlet API
import { isFeatureEnabled } from '@/game/contracts/featureFlags';                    // eller enkelt modul
```

- `@/game/config` er fortsat RC's `game/config.ts` (`DEPARTMENTS`, `Config` …). WP04-API'et findes **ikke** dér.
- RC-filen re-eksporterer intet fra contracts.
- Stierne er kontrolleret med `tsc` (`pnpm run typecheck`) i en midlertidig probe, der importerer `@/game/contracts`, `@/game/contracts/featureFlags` og `@/game/config` side om side. Proben blev ikke committet.

## 1. Feature-flag

### Læsning

```ts
if (isFeatureEnabled('nav.shopFromBalance')) { /* ny adfærd */ } else { /* RC 1.2.0-adfærd, uændret */ }
```

- `isFeatureEnabled(name: FlagName): boolean`. Et ukendt navn giver `false` (fail closed).
- Flag OFF = RC 1.2.0-adfærd: save og `g.rng` er byte-identiske (A-TEK-22). Den kode, der læser flaget, har ansvaret for det.
- I React bruges `subscribeFeatureFlags(listener) → unsubscribe`, som kaldes ved kill-switch-ændringer. Hver listener er isoleret: en listener, der kaster, stopper ikke de øvrige og når ikke kalderen (R3).
- Diagnostik: `featureFlagSnapshot()`, `compiledFlagRefusals`.
- Tests/værktøj: `createFeatureFlagStore(compiled, registry?, onListenerError?)` giver en selvstændig tilstand.

### Hvordan et flag får sin værdi

| Lag | Mekanisme | Hvad det kan |
|---|---|---|
| Kompileret standard | `FLAG_REGISTRY[name].defaultValue` | Altid `false` i del A |
| Build | `EXPO_PUBLIC_FCI_FLAGS="a,b"` (komma og/eller mellemrum) ved bundling | Tænde kendte flag for én build ("build-værdien") |
| Afhængighed | `requiresFlags` | Et flag tæller som OFF, så længe et af dets påkrævede flag er OFF (efter build og kill-switch, transitivt) |
| Server (kill-switch) | `applyKillSwitch({ version: 1, disable: [...] })` | Kun slukke flag med `serverMayDisable: true`. Kun i hukommelsen |

### Kill-switch-semantik (review R2, låst)

- Hvert accepteret serversvar **erstatter** det forrige; svarene lægges ikke sammen. Svaret `{disable:["A"]}` efterfulgt af `{disable:["B"]}` giver A = build-værdien og B = OFF.
- `{ version: 1, disable: [] }` og `clearKillSwitch()` sætter alle flag tilbage til build-værdien. Et flag kan altså gå fra OFF til ON igen i en session, **men aldrig over build-værdien**. Et flag, som buildet har OFF, kan ingen serversvar tænde.
- UI'et skal tåle begge retninger (ON → OFF → ON) via `subscribeFeatureFlags`.
- Et svar i forkert format ignoreres helt, og den nuværende tilstand bevares. Felter som `enable` ignoreres.
- Uden serverforbindelse eller efter genstart gælder build-værdien (A-TEK-21). Save-data røres aldrig (A-TEK-24).
- Testet i `contracts-flags.check.ts`. Mutationerne "forening i stedet for erstatning" og "clear nulstiller ikke" fanges begge.

### Build-regler

- Ukendt navn: ignoreres af runtime. I et EAS-build (`EAS_BUILD`/`EAS_BUILD_PROFILE`) **fejler** buildet i `app.config.js` (`game/contracts/flagBuildPolicy.js`).
- Et flag uden sine `requiresFlags`: OFF i runtime, og et EAS-build fejler.
- `internalOnly` (`save.exportInternal`): kræver en build, der har bestået D7-test-save-vagten (`EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD === 'passed'`). Ellers fejler EAS-buildet. (Koblingen til D7-import, review R6, forelægges ejeren.)
- `requiresTuning`-nøgle uden værdi: flaget forbliver OFF (A-CFG-03).
- `eas.json`: kun lanceringsprofilerne `tf-a` (TF-B) og `production` sætter flag. Ejeren beslutter listen.
- **Lanceringslister (runde 3, ejerbeslutning D2 6.12.2026):** hver liste skal være præcis `launchFlags(profil)` i `flagBuildPolicy.js` = `KNOWN_FLAGS` minus `LAUNCH_EXCLUDED` minus `PROFILE_EXCLUDED[profil]`, i registerrækkefølge. Et nyt flag skal derfor tilføjes **sidst i begge lister**, medmindre det står i `LAUNCH_EXCLUDED`/`PROFILE_EXCLUDED` med en skriftlig begrundelse (at holde en synlig funktion ude kræver ejerbeslutning). `LAUNCH_EXCLUDED`: `save.exportInternal`, `squad.directActions`, `squad.multiSelectUndo`, `ui.consequences` (D2; flag og kode bevares). `PROFILE_EXCLUDED['tf-a']`: `settings.privacyPolicy`. Interne flag skal stå i `LAUNCH_EXCLUDED`; et flag, hvis forælder er udelukket, skal også udelukkes. Kontrolleres af `contracts-flags`, `tfa-profile`, `production-profile`.
- **Effekt (runde 3, skærpet efter review R1):** hvert flag i en lanceringsliste skal have en *levende* forbruger: et kald, hvor flagnavnet er første argument som streng-literal, `isFeatureEnabled('x.y')`/`useFeatureFlag('x.y')` (eller en kendt wrapper i `flag-consumers.check.ts` `KNOWN_WRAPPERS`, kun i sin egen fil), i en fil uden for `game/contracts/` og tests, som kan nås via (ikke-type) imports fra `app/` (expo-router-indgangene). Navnet i et array, en ubrugt konstant, en kommentar eller en død fil tæller ikke. Build-flag (`BUILD_TIME_FLAGS`, fx `brand.shortName`): en fil, som `app.config.js` når via `require`, der tester `parseFlagList(...).includes(<flag>)` direkte eller via en konstant. Krævede TUNING-nøgler skal have en værdi. Kontrolleres af `flag-consumers`.
- **Runde 3-flag:** `owner` = sporet (`R3-A1`, `R3-B`, `R3-C2`, `R3-E` …), `reqIds` = beslutningen (`R3-D5`, `R3-F1`, `R3-L2`, `R3-TFA-01` …), `enableInTF: 'TF2'`. Et krav-ID må kun gates af ét flag.
- `metro.config.js` har flaglisten med i `cacheVersion` (se `wp04-metro-flag-cache.md`).

### Flagregister (A-TEK-20)

| Flag | Ejer | Server må slukke | TF | Kræver flag | Kræver TUNING | Krav |
|---|---|---|---|---|---|---|
| `save.partASections` | WP02 | **nej**¹ | TF1 | – | – | A-SAV-01–03, 06, 07, 10–13 |
| `save.exportInternal` | WP02 | ja | TF1 | –² | – (internalOnly) | A-SAV-40–43 |
| `calendar.clubCalendar` | WP05 | ja | TF1 | – | – | A-UX-50–52, A-FIX-01–05 |
| `fix.matchCounters` | WP05 | ja | TF1 | – | – | A-FIX-10–13 |
| `fix.lastMatchCredit` | WP05 | ja | TF1 | – | – | A-FIX-20–24 |
| `nav.shopFromBalance` | WP06 | ja | TF1 | – | – | A-NAV-10, 11, 13 |
| `settings.privacyPolicy` | WP04 | nej³ | TF1 | –² | – | A-TEK-30 |
| `nav.tabsV2` | WP06 | ja | TF2 | – | – | A-NAV-01–04 |
| `ui.hudV2` | WP06 | ja | TF2 | – | – | A-DS-01–03 |
| `ui.typographyV2` | WP06 | ja | TF2 | – | – | A-DS-10–15 |
| `ui.designTokensV2` | WP06 | ja | TF2 | – | – | A-DS-20–24 |
| `ui.winChanceTiers` | WP06 | ja | TF2 | – | `ui.winChanceBands` | A-DS-30–31 |
| `shop.minutesOfIncome` | WP17 | ja | TF2 | – | `shop.rewardMinutes` | A-NAV-12 |
| `a11y.reduceMotion` | WP18 | ja | TF2 | – | – | A-DS-40 |
| `a11y.dynamicType` | WP18 | ja | TF2 | – | – | A-DS-41 |
| `club.stadiumCard` | WP15 | ja | TF2 | – | – | A-UX-35–38 |
| `club.stadiumStages` | WP15 | ja | TF2 | `club.stadiumCard` | `stadium.visualStageRules` | A-UX-40–43 |
| `history.hub` | WP14 | ja | TF2 | – | – | A-NAV-05–06 |
| `squad.directActions` | WP16 | ja | TF2 | – | – | A-UX-01–04, 10–12 |
| `squad.multiSelectUndo` | WP16 | ja | TF2 | `squad.directActions` | `ui.undoWindowSeconds` | A-UX-20–26 |
| `ui.consequences` | WP16 | ja | TF2 | – | – | A-UX-30–32 |
| `ui.seasonBanner` | WP06 | ja | TF2 | – | – | A-UX-60–62 (plan/17 A1, A2, A4) |
| `shop.passiveIncomeText` | WP17 | ja | TF2 | `shop.minutesOfIncome` | – | A-NAV-14 (plan/17 A3) |
| `shop.playerMessages` | WP17 | ja | TF2 | – | – | A-NAV-15 (produktreview 2.0.0 D4; registreret i MASTER) |
| `calendar.youthSeasonLabel` | R3-E | ja | TF2 | `calendar.clubCalendar` | – | R3-D5 (runde 3: ungdomssæson vist separat i League-etiketter) |
| `club.stadiumGoal` | R3-D | ja | TF2 | – | – | R3-L1 (runde 3: stadionmål-kort på Club) |
| `grounds.layoutV2` | R3-D | ja | TF2 | – | – | R3-TFA-02 (runde 3: veje/parkering inden for grunden) |
| `shop.cardsV2` | R3-C1 | ja | TF2 | – | – | R3-F5 (runde 3: butikskort, bedste værdi, vilkår sammenfoldet; kun visning) |
| `settings.support` | R3-C1 | ja | TF2 | – | – | R3-F7 (runde 3: Contact Support til kontakt@as-studio.dk (emne "Football Club Inc. – Support", én redigerbar bodylinje "App version 2.0.0 (10)", intet andet) + version/build; production-build afvises, hvis adressen ikke er den ejergodkendte eller ikke er verificeret, se `supportContact.js`) |
| `history.trophyRoomV2` | R3-C2 | ja | TF2 | `history.hub` | – | R3-F6 (runde 3: visuelt Trophy Room) |
| `history.div1Records` | R3-C2 | ja | TF2 | `history.hub` | – | R3-L2 (runde 3: Division 1-rekorder) |
| `badges.extended` | R3-C2 | ja | TF2 | `history.hub` | – | R3-L4 (runde 3: flere badge-trin) |
| `ui.hudUnified` | R3-A1 | ja | TF2 | – | – | R3-F3, R3-TFA-04, R3-TFA-05 (runde 3: ensartet HUD, Club-dock, bundafstand) |
| `ui.statusBarLight` | R3-A1 | ja | TF2 | – | – | R3-TFA-03 (runde 3: statuslinje-kontrast) |
| `onboarding.roadFirst` | R3-B | ja | TF2 | – | – | R3-F1 (næste mål over kortet, låste handlinger forklaret, Make room) |
| `ui.matchdayBanner` | R3-B | ja | TF2 | – | – | R3-F2 (kompakt resultatstribe). ON: et resultat inden for 7 s efter et sæsonbanner vises ikke og giver ingen haptic, men banner-timeren genstartes som før (annonce-pacing uændret) |
| `league.simplified` | R3-A2 | ja | TF2 | – | – | R3-F4 (runde 3: League/Squad/hold-tekster forenklet, info-tap, ingen ordbrud) |
| `squad.youthCollapse` | R3-A2 | ja | TF2 | – | – | R3-TFA-01 (runde 3: Youth League-boks foldet sammen som standard, kun session-hukommelse) |
| `ui.nameFit` | R3-A2 | ja | TF2 | – | – | R3-TFA-06 (runde 3: lange spiller-/holdnavne læsbare, fuldt navn til VoiceOver) |
| `squad.ageProfile` | R3-A2 | ja | TF2 | – | – | R3-L3 (runde 3: aldersprofil med karrierestop inden for 1/3/5 sæsoner; kun visning) |
| `review.prompt` | R4-201 | ja | TF2 | – | – | R4-201-1 (2.0.1, ejerordre 17.12.2026: Apples egen StoreKit-bedømmelsesprompt ved Promoted/Champions-banneret, maks. én gang pr. version, tidligst 3. session; kun iOS; `components/reviewPrompt.ts`) |
| `settings.rateApp` | R4-201 | ja | TF2 | `settings.support` | – | R4-201-2 (2.0.1: "Rate Football Club Inc" i Support-kortet åbner App Store-bedømmelsessiden for app 6840331126) |
| `ads.everyMatch` | R4-202 | ja | TF2 | – | – | R4-202-1 (2.0.2, ejerbeslutning 30.12.2026: mellemreklame efter hver seniorkamp, mindst 5 min imellem, ikke de første 3 min efter start) |
| `economy.wageCurveV2` | R4-202 | ja | TF2 | – | – | R4-202-2 (2.0.2, ejerbeslutning 30.12.2026: seniorløn 0,0015 × niveau², indfaset over 3 sæsoner fra `Game.wageCurveFrom`; ændrer økonomien, ikke kun visning) |
| `sponsor.incomeReward` | R4-202 | ja | TF2 | – | – | R4-202-3 (2.0.2: sponsorbeskeden giver 10 min indtægt i stedet for 20 $; serveren verificerer stadig reklamen og holder sin nedkøling) |
| `daily.reward` | R4-202 | ja | TF2 | – | – | R4-202-4 (2.0.2: daglig belønning i en 7-dages serie, 5–60 min indtægt, gemt i `Game.daily`) |
| `manager.prototype` | R4-301 | ja | TF2 | – | – | R4-301-1 (3.0-prototype: manager-figur, Children-træningsbane, 3 merchandise-boder; kun særskilt TestFlight-build, ikke i 2.0.x) |

¹ **`save.partASections`** er WP02's save-flag (koordinator 5.12.2026; der oprettes intet separat `save.framework`). Når et save er migreret, må kill-switchen ikke forsøge at "rulle tilbage". Er flaget OFF, læser den gamle loader stadig migrerede saves, fordi `sch`/`clk` blot er ekstra top-level-nøgler. WP02's integrationsønske (`wp02-integration.md` pkt. 1) foreslog `saveFramework` og "server må slå fra". Koordinatorens beslutning gælder: WP02 bruger `save.partASections`, som serveren ikke må slukke.

² **Indgang i TF1 (review R5, valgt alternativ):** de to flag kræver **ikke** `nav.tabsV2`. Begge skal kunne være tændt i TF1: privatliv er en del af TF1 (A-TF-01), og eksport kræves til M1 "TF1-orig" (A-SAV-51). Tandhjulet (`nav.tabsV2`) kommer først i TF2. Placering:
- `nav.tabsV2` OFF (TF1): privatlinket står på den eksisterende More-skærm. Eksportknappen står i det eksisterende testpanel i More, kun i D7-builds.
- `nav.tabsV2` ON (TF2+): begge står i indstillinger bag tandhjulet (A-NAV-04, tabel 5.1.1).

WP06 implementerer begge placeringer og vælger ud fra `isFeatureEnabled('nav.tabsV2')`.

³ Privatlivspolitikken skal altid kunne nås (App Review). Flaget forbliver OFF, indtil ejeren har udgivet den endelige politik (koordinator 5.12.2026).

"FC Inc." (A-NAV-20) er et navn i build-konfigurationen, ikke et runtime-flag (WP06).

**Nyt flag:** tilføj det i `flagRegistry.ts` **og** i `flagBuildPolicy.js` (`KNOWN_FLAGS`, evt. `INTERNAL_ONLY_FLAGS`, `FLAG_DEPENDENCIES`), og opdatér tabellen ovenfor. `contracts-flags.check.ts` fejler, hvis listerne afviger, hvis et krav-ID gates af to flag, hvis afhængighederne danner en cyklus, eller hvis et forælderflag er planlagt til en senere TF end barnet.

## 2. TUNING

Strukturen ligger i `game/contracts/tuningSchema.ts`, værdierne i `game/contracts/tuningValues.ts`; del B udfylder de økonomiske nøgler. Tabellen er kode, ikke save (A-CFG-02).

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
| `save.maxBytes` | budget | bytes | 400 000 (400 KB, 1 KB = 1000 B; koordinatorbeslutning 5.12.2026) | locked |
| `perf.clubYearRolloverMs` | budget | ms | 50 | provisional |
| `perf.saveWriteMs` | budget | ms | 16 | provisional |
| `economy.saleValueCurve` | economic | usd | **ingen** | provisional |
| `economy.wageBudget` | economic | usdPerMinute | **ingen** | provisional |
| `economy.squadCapacityRules` | economic | count | **ingen** | provisional |

**Afvigelser fra WP02's `game/save/budget.ts` og `wp02-integration.md` pkt. 2.** Afvigelserne er ikke rettet her; WP02 skal skifte til TUNING-nøglerne.

| WP02 | WP04 TUNING | Afvigelse |
|---|---|---|
| `SAVE_BUDGET.hardLimitBytes = 400 * 1024` (409 600); ønsket `save.maxBytes = 409600` | `save.maxBytes = 400000` | **Værdi.** Koordinatoren har besluttet 400 000. WP02 skal rette til 400 000 eller læse nøglen |
| `targetBytes = 250 * 1024` (256 000); ønsket `save.targetBytes` | findes ikke | **Manglende nøgle.** Ikke tilføjet (ikke bestilt). Koordinatoren afgør, om den skal tilføjes som `provisional` (§15 nr. 5: målet vurderes i del B) |
| `saveMs = 16`; ønsket navn `perf.saveMs` | `perf.saveWriteMs = 16` | Kun navnet. WP02 bruger `perf.saveWriteMs` |
| `yearChangeMs = 50`; ønsket navn `perf.yearChangeMs` | `perf.clubYearRolloverMs = 50` | Kun navnet. WP02 bruger `perf.clubYearRolloverMs` |

**Økonomiske nøgler:** de tre `economy.*`-nøgler er reserverede navne. Del B/SPEC må omdøbe dem før første brug. `contracts-tuning.check.ts` sikrer, at ingen kildefil uden for `game/contracts/` nævner dem i del A, heller ikke RC's `game/config.ts` (R4), og at nøglenavnene ikke sammensættes dynamisk.

`stadiumStage(game)` (A-UX-40) skrives af WP15 og fortolker `stadium.visualStageRules` mod `visualStages(g).stadium` fra `game/grounds.ts`.

## 3. Udbydere (A-CFG-13–16)

```ts
saleValue(g: Game, p: Player): number          // RC: engine.saleValue
wagePerMin(g: Game, p: Player): number         // RC: engine.seniorWage (juniorer: 0)
capacity(g: Game, department: number): { total, used }   // RC: capacities(g).total, count(g); afdelingen ændrer intet i del A
promoteSuggestion(g: Game, department: number): { playerIds, explanation }  // RC: canPromote, højeste niveau først (tager ikke højde for plads i næste afdeling, som RC – note til WP16)
installProviders(partial: Partial<Providers>)  // del B / tests
resetProviders()
```

UI'et læser disse størrelser gennem udbyderne. Det læser dem aldrig direkte fra motoren og skriver dem aldrig som tal i UI'et (A-UX-30).

## 4. Registre (A-CFG-17–18)

- `CALENDAR_EVENT_TYPES`: `seniorMatchday`, `youthRound`, `seasonStart`, `seasonEnd`.
- `CONSEQUENCE_KINDS`: `cash`, `wagePerMin`, `capacity`.

Del B tilføjer. Del B fjerner og omdøber ikke.

## 5. Privatliv (A-TEK-30–32)

- `PRIVACY_POLICY_URL` (bag `settings.privacyPolicy`; placering: se fodnote ² ovenfor).
- `SAVE_EXPORT_FORBIDDEN_FIELDS` (inkl. `token`) og `findForbiddenIdentifiers(value)`: input til Dev-1's eksport (A-SAV-41). Eksporten skal give en tom liste.

## 6. Bemærkninger

- **Checks:** `game/contracts-flags.check.ts` og `game/contracts-tuning.check.ts`. De ligger i `game/`, fordi run-checks ikke søger i undermapper (koordinatorbeslutning).
- **Kill-switch-endpoint:** udskudt til en senere api-server-WP (`wp04-killswitch-endpoint.md`).
