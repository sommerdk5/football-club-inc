# Review af WP04 – feature-flag/kill-switch og TUNING

Reviewer: uafhængig Review-agent · Dato: 5.12.2026
Gren: `claude/wp04-flags-config` @ `a897118` (base `claude/next-integration` `ed38419`)
Spec: `MASTER-del-A-1.0.md` §1, §2.3–2.5, §3, §12; `00-KOORDINERING.md`.

## Verdict: GODKEND MED RETTELSER

Kernen er solid. Alle flag er OFF, ukendte flag fejler lukket, kill-switchen kan ikke tænde noget, rører ikke save og laver ingen netværkskald. D7-vagten er intakt og kører først. Ingen økonomiske værdier, og udbyderne er RC-formlerne. Køb, annoncer, `app.json` og privatlivsmanifestet er urørte. Jeg har selv bekræftet, at motor- og save-output er byte-identisk med base `ed38419`.

Én ting bør rettes før merge, fordi den ikke kan ændres bagefter: mappen `game/config/` kolliderer med den eksisterende varme fil `game/config.ts` (R1). Resten er små rettelser eller afklaringer.

---

## Fund (efter alvor)

### R1 – Middel (ret før merge): `game/config/` kolliderer med `game/config.ts`, og kontrakten anviser en forkert importsti

- **Fil:** `artifacts/club-empire/game/config/index.ts:1` (ny mappe ved siden af RC-filen `game/config.ts`); `CLAUDE_REVIEW/impl/kontrakter/wp04-config-api.md` §1, kodeeksemplet: `import { isFeatureEnabled } from '../game/config';   // eller '@/game/config'`.
- **Problem:** `@/game/config` og `../game/config` peger på RC's `game/config.ts`, ikke på den nye barrel. Filen kommer før mappen i opslaget. Seks eksisterende filer importerer allerede `DEPARTMENTS`/`Config` fra `@/game/config`. Jeg har afprøvet kontraktens eksempel med `tsc`. Resultatet blev `TS2305: Module '"@/game/config"' has no exported member 'isFeatureEnabled'` for begge stier.
- **Fejlscenarie:** WP05/WP06 følger kontrakten og får typefejl. Det mest nærliggende "fix" er at re-eksportere den nye barrel fra `game/config.ts`. Den fil er en varm fil med én ejer (A-TEK-03), og re-eksporten giver en cirkulær import, fordi `providers.ts` importerer `engine`, som importerer `config.ts`. Alternativt ender koden med to næsten ens stier (`@/game/config` og `@/game/config/index`), som let forveksles. Navnet låses ved merge, fordi alle senere WP'er importerer det.
- **Forslag:** Omdøb mappen før merge, fx til `game/contracts/`. Det er også den placering, A-CFG-01 angiver, og det løser afvigelse 1 i rapporten. Alternativet er `game/flags/` + `game/tuning/`. Ret kontraktens importeksempler, og tilføj en check, der fejler, hvis `@/game/config` bruges til flag/TUNING-symboler. Kræver koordinatorens accept af stien.

### R2 – Lav-middel: Kill-switch-semantikken er uklar, og kontrakten siger noget andet end koden

- **Fil:** `game/config/featureFlags.ts:102-117`; kontrakten §1: "Flaget kan kun gå fra ON til OFF under kørsel, aldrig omvendt".
- **Problem:** `applyKillSwitch` *erstatter* den slukkede mængde, og `clearKillSwitch` nulstiller den. Et flag kan derfor gå OFF → ON under kørsel, dog aldrig ud over build-værdien (A-TEK-21 er overholdt). Testen låser ikke semantikken fast. Min mutation, der laver erstatningen om til en forening (`new Set([...killed, ...r.disabled])`), **overlevede** `config-flags`.
- **Fejlscenarie:** Serveren svarer `{disable:["ui.hudV2"]}` ved start og `{disable:[]}` ved næste forgrund. HUD'en skifter tilbage midt i en session. UI, der er skrevet ud fra kontraktens løfte om "aldrig omvendt", håndterer ikke skiftet.
- **Forslag:** Beslut semantikken. Enten skrives det i kontrakten, at serverens svar erstatter det forrige og et flag kan vende tilbage til build-værdien, og det testes. Eller kill-switchen gøres "klistret" for sessionen (forening), og det testes. Uanset valget skal der være en test, der fanger den anden variant.

### R3 – Lav: En listener, der kaster, stopper de øvrige

- **Fil:** `game/config/featureFlags.ts:108` og `:116`.
- **Scenarie:** Én React-komponents listener kaster. `killed` er allerede opdateret, men de resterende listeners får ikke besked, og `applyKillSwitch` kaster op til kalderen (netværkskoden). Dele af UI'et viser så den gamle flagtilstand.
- **Forslag:** Kald hver listener i `try/catch`, og test med en kastende listener.

### R4 – Lav: Scanningen for økonomiske nøgler springer også RC's `game/config.ts` over

- **Fil:** `game/config-tuning.check.ts:98`: `rel.startsWith(join('game', 'config'))`.
- **Scenarie:** Præfikset matcher også `game/config.ts`, så en reference til `'economy.wageBudget'` i den varme økonomifil opdages ikke. Det er netop den fil, del B's økonomi ligger i. Scanningen finder desuden kun citerede bogstavelige navne. En skabelonstreng som `` `economy.${x}` `` slipper igennem.
- **Forslag:** Spring kun `game/config/` (med separator) og `game/config-*.check.ts` over.

### R5 – Lav (forslag): Afhængigheder mellem flag er ikke modelleret

- **Fil:** `game/config/flagRegistry.ts:19-38` (`FlagDef`).
- **Problem:** `settings.privacyPolicy` (TF1) og `save.exportInternal` (TF1) skal ifølge A-TEK-30 og A-SAV-43 ligge i indstillinger bag tandhjulet (A-NAV-04). Tandhjulet hører under `nav.tabsV2` (TF2). Andre oplagte afhængigheder er `club.stadiumStages` → `club.stadiumCard` og `squad.multiSelectUndo` → `squad.directActions`. En build kan tænde et barn uden dets forælder.
- **Scenarie:** TF1 med `settings.privacyPolicy` ON. Der findes endnu intet tandhjul, så det er uklart, hvor linket står (More?), og WP06 må gætte.
- **Forslag:** Tilføj nu et felt `requiresFlags` (registerets felter er svære at ændre efter merge), afvis det i `resolveCompiledFlags`, og spejl det i `flagBuildPolicy.js`. Ellers skal det i kontrakten stå, hvor privatlinket placeres i TF1.

### R6 – Lav (afklaring): Intern eksport er koblet til D7-*import*

- **Fil:** `game/config/flagBuildPolicy.js:38`, `game/config/featureFlags.ts:47`.
- **Problem:** `save.exportInternal` kræver, at D7-vagten er bestået. Det kræver `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT=true`. Enhver build med intern eksport får altså også "Load test save"-import bundlet. M1 (A-SAV-51, "TF1-orig" på det oprindelige bundle-ID med eksport slået til) bliver derfor også en import-build. A-SAV-44 tillader import i D7-vagtede testbuilds, så det er formelt i orden. Det er dog et valg, der bør træffes bevidst. Der er tale om fail closed, så det er ikke en sikkerhedsfejl.
- **Forslag:** Koordinator/ejer bekræfter koblingen eller beder om en separat intern-build-vagt efter samme mønster.

### R7 – Info: `SAVE_EXPORT_FORBIDDEN_FIELDS` mangler `token`

- **Fil:** `game/config/privacy.ts:20-23`. RC's shop-session er `{ appUserId, token }` (`game/shopSessionCore.ts:27`).
- Sessionen ligger i dag uden for save'et. Et helt sessionsobjekt vil blive fanget via `appUserId`, men et løst `token` vil ikke. Overvej at tilføje `token` og `retired`, og tjek for falske positiver.

### R8 – Info: `promoteSuggestion` tager ikke højde for plads i næste afdeling

- **Fil:** `game/config/providers.ts:41-47`. `promote`-handlingen springer stille spillere over, som der ikke er plads til (`teamWithSpace`, Senior-loftet på 25, `engine.ts:445-446, 899-907`). RC's "Promote eligible" gør det samme, så det svarer til RC. Det er kun noteret til WP16.

### R9 – Info: Ikke-committet arbejde i Dev-2's worktree

- `/home/user/fci-wp04-flags-config` har ikke-committede ændringer: `metro.config.js` (cache-nøglen fra kontrakten) og **`app/_layout.tsx`** med en probe: `import { featureFlagSnapshot as __wp04Probe } … (globalThis as any).__wp04Probe = …`.
- `app/**` ejes ikke af WP04 i bølge 1, og proben må ikke committes. `metro.config.js` er heller ikke tildelt WP04, og ændringen kræver koordinatorens tildeling (`kontrakter/wp04-metro-flag-cache.md`). Jeg har ikke reviewet ændringerne som leverance. De skal reviewes, hvis de pushes.

### R10 – Småting

- `flagRegistry.ts:40-41`: `requiresTuning`-arrays, der gives eksplicit, fryses ikke (kun `reqIds`). De kan muteres under kørsel. Frys dem også.
- Rapporten angiver `config-tuning` til 775 assertions. Min kørsel gav 763. Antallet afhænger af antallet af scannede kildefiler (3 assertions pr. fil), så det er ikke en fejl, men rapportens tal er ikke reproduceret.

---

## Hvad jeg har verificeret (bestået)

| Punkt | Resultat |
|---|---|
| Alle flag OFF som standard | `defaultValue: false` er typelåst. `isFeatureEnabled` er `false` for alle 21 flag uden build-variabel |
| Byte-identitet med RC | Eget script: 5 seeds × 40 × (advance 900 s + promote) + 2 t offline, `JSON.stringify(g)`, `parseSave`-tur-retur og `g.rng`. **Base `ed38419`:** sha256 `9620dc2c…3d91d`. **Gren med `game/config/index` importeret, kill-switch anvendt og TUNING læst:** samme sha256, 87 896 bytes. `engine.ts`, `league/**`, `savePersistence.ts`, `config.ts` og `scripts/` er uændrede (`git diff --stat` er tom) |
| Ukendte flag fejler lukket | Runtime ignorerer dem. Et EAS-build fejler. `__proto__`, `constructor` og forkert store/små bogstaver testes |
| Kill-switch | Kan ikke tænde noget (`COMPILED && !killed`). Kun `serverMayDisable`. Forkert format ignoreres. Ingen save-/lager-/netværkskode i `game/config/**`. Intet modul i appen importerer laget endnu |
| `app.config.js` | D7-vagten kaldes først og er uændret (`testSaveBuildPolicy.js` er ikke ændret). Flagvagten kaster i EAS-kontekst (`EAS_BUILD` eller `EAS_BUILD_PROFILE`). Config returneres uændret. Det interne flag kræver, at metro har sat vagtvariablen `passed`, og metro sletter variablen, hvis D7 ikke er bestået, så den kan ikke forfalskes via env |
| Økonomiske TUNING-nøgler | Tre `economy.*`-nøgler uden værdi. Ingen kode uden for laget læser dem (med forbeholdet i R4). `tuningValues.ts` indeholder kun visnings-, fast- og budgetværdier, som spec'en godkender (A-CFG-10/12/20; §15 nr. 2 og 5 er godkendt) |
| Udbydere = RC | `saleValue` = `engine.saleValue` (`floor(level × transferPerLevel 0.5)`), `wagePerMin` = `seniorWage`, `capacity` = `capacities(g).total`/`count(g)`, `promoteSuggestion` = `canPromote`, højeste niveau først |
| Køb, annoncer, privatliv | Ingen ændringer i `api-server`, `lib`, `components`, `app`, `app.json` eller `eas.json`. Manifestet er låst i en check |
| Krav-ID'er | Alle krav-ID'er i registeret og skemaet findes i MASTER |

## Tests jeg har kørt

1. **`node scripts/run-checks.mjs --skip-shop`** i min egen worktree på `a897118`: ****44 bestået / 0 fejlet / 1 sprunget over** (`capture-office-baseline`, sprunget over med vilje). Kørslen omfattede typecheck, alle `game/*.check.ts` (`config-flags` 486 assertions, `config-tuning` 763), `test-save-build-guard` (kører `expo config` gennem det nye `app.config.js`), `signing-secrets-guard` og `api-security`. Exit 0. Tallene stemmer med rapportens §3a.**
2. **Byte-identitet base mod gren:** se tabellen ovenfor. Identisk.
3. **Mutationsprøver** (i en scratch-worktree, rullet tilbage, bundlet og kørt enkeltvis). 11 af 12 blev fanget:

| # | Mutation | Resultat |
|---|---|---|
| M1 | `promoteSuggestion` uden sortering | fanget |
| M2 | `promoteSuggestion` stigende | fanget |
| M3 | `capacity.used` pr. afdeling | fanget |
| M4 | intern vagt `!== undefined` i stedet for `=== 'passed'` | fanget |
| M5 | kill-switch som forening i stedet for erstatning | **overlevede** (R2) |
| M6 | `requiresTuning` ignoreret | fanget |
| M7 | byggepolitik bruger `d7.flagSet` i stedet for `d7.enabled` | fanget |
| M8 | EAS genkendes kun via `EAS_BUILD_PROFILE` | fanget |
| M9 | værdi på `economy.wageBudget` | fanget |
| M10 | flagvagten fjernet fra `app.config.js` | fanget |
| M11 | ukendt flagnavn → `true` | fanget |
| M12 | `wagePerMin` afviger for juniorer | fanget |

4. **Importsti-probe:** `tsc --noEmit` med `import { isFeatureEnabled } from '@/game/config'` gav TS2305 (R1).

## Hvad jeg ikke har verificeret

- Shop-integration (`--skip-shop`, ingen DB). Shop er ikke berørt ifølge diff'en.
- Rigtig bundling: ingen `expo export`, ingen EAS-build. Det er derfor ikke verificeret, at babel-preset-expo faktisk inliner `EXPO_PUBLIC_FCI_FLAGS` i `featureFlags.ts`, og heller ikke om Metro-cache-problemet er reelt (Expo kan allerede have env-variablerne med i cache-nøglen; uvist).
- Om `eas build` evaluerer `app.config.js` lokalt med et andet env end på build-workeren.
- Fysisk iPhone, staging og URL'en til privatlivspolitikken. Jeg har ikke lavet netværkskald.
- Dev-2's ikke-committede `metro.config.js`/`_layout.tsx` (R9).
- Kill-switch-endpointet (A-TEK-25) findes ikke. Kun forslaget er læst.
- Deploy-forberedelsesdokumentet er kun læst, ikke afprøvet mod staging.
