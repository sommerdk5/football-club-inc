# Review: WP02 GameContext-integration — `claude/wp02-gamecontext` 80878d5 (fra a425c92)

**Verdikt: GODKEND MED RETTELSER.** Load/save-stien er RC-identisk med flaget OFF, og A-SAV-05 holder. Den dokumenterede adapter-swap kompilerer dog ikke (R1), og intet fanger en glemt swap (R2). Begge skal ind senest ved kombinationen.

## Krav

| Punkt | Status |
|---|---|
| Flag OFF giver byte-identiske RC-skrivninger ved load og ny klub | **Løst.** Uafhængig probe mod det frosne RC 390eac2 (`/home/user/fci-rc120`, bundlet med esbuild): 10 lagertilstande × {load, ny klub} = 20 tilfælde. Tilstandene er tom, rc, rc+backup, korrupt+god backup, korrupt, korrupt+korrupt backup, v1, uden liga, version 99 og kun backup. Resultat og skrivninger (nøgle, værdi, rækkefølge) er identiske, 0 diff. Branchens check sammenligner kun med `loadSave` uden options på samme branch. Proben lukker det hul. `reset` bruger `newClub(…, saveOptions())`, hvilket er det samme som `createGame` med flaget OFF (check §3). |
| NewerSaveScreen | **Løst.** `classifyLoadError` giver `canStartNewClub:false`, og der skrives 0 gange med flaget både ON og OFF. Skærmen erstatter børnene, så der ikke findes nogen "Start new club"-sti, og den har kun "Try again". `gameRef` er null ved fejlen, så baggrunds-`save()` er en no-op. Bevidst afvigelse fra RC: en nyere save afvises nu også med flaget OFF (A-SAV-05). |
| Første start | **Løst.** `createClub(…, false)` kalder `newClub`. Med flaget ON får klubben `sch` + `clk{rev:1}` og består `parseSave`. |
| Import | **Løst.** `importIntoTestSlot` ligger bag samme konstant-foldede gate som `testSaveGate.ts` og bruger `require` inde i gaten. `deviceStorage: base` (AsyncStorage) bruges, og der er ingen statisk import. |
| WP16-kald | **Løst.** `applySquadPreTick` kaldes før begge `advance`. Ved baggrund kører `flushSquadQueue`, derefter `commit(…, false)` og straks `save()`. `commit` sætter `gameRef` synkront, så det er den flushede tilstand, der gemmes. Signaturerne er de samme som i `game/squad/preTick.ts` på wp16-lite 4b4aca8, og WP16 rører ikke GameContext. |

## Fund

- **R1 (Middel) – den dokumenterede swap typechecker ikke.** Jeg har lagt WP04's `game/contracts` (d59662e) ind i en scratch-kopi og byttet til `export { isFeatureEnabled } from '@/game/contracts'`. Det giver TS2322 i `clubLoad.ts:9`. Årsagen er, at `saveOptions(flag: (name: string) => boolean = isFeatureEnabled)` ikke kan tage `(name: FlagName) => boolean`. Fejlen er højlydt, ikke stille, men kontraktens løfte om "én linje, callers uændret" holder ikke.
  - Rettelse: parametertypen `(name: 'save.partASections') => boolean`. Verificeret: typecheck er grøn, og checken er grøn.
  - End-to-end med `EXPO_PUBLIC_FCI_FLAGS=save.partASections` når flaget frem til `saveOptions()`, som returnerer `framework:true`.
- **R2 (Middel) – en glemt swap fanges ikke.** Står adapteren tilbage, er alle checks grønne, og TF-A kører med `partASections` OFF.
  - Forslag til check i `save-gamecontext.check.ts` (prototype verificeret: stub + WP04 = **FAIL** "still the stub", swappet = PASS, stub uden WP04 = PASS):
    ```ts
    const body = (f: string) => readFileSync(f, 'utf8').replace(/^\s*\/\/.*$/gm, '').trim();
    if (existsSync('game/contracts/featureFlags.ts')) assert.equal(body('context/featureFlagAdapter.ts'), "export { isFeatureEnabled } from '@/game/contracts';", 'featureFlagAdapter is still the stub although WP04 is present');
    if (existsSync('game/squad/preTick.ts')) assert.equal(body('context/squadQueueAdapter.ts'), "export { applySquadPreTick, flushSquadQueue } from '@/game/squad/preTick';", 'squadQueueAdapter is still the identity although WP16 is present');
    ```
  - Checken skal sammenligne kilden og ikke bruge `import()`. Runneren bundler med esbuild, så en dynamisk import af et modul, der ikke findes, fejler allerede ved bundling.
- **N1 (Lav).** Checkens §0 (`isFeatureEnabled(...) === false`) fejler, hvis checks køres med TF-A's flagmiljø. Gate den på, at `EXPO_PUBLIC_FCI_FLAGS` ikke er sat.
- **N2 (Lav).** I `saveImport.ts` er `environmentOk` sat til `isSlot` og ikke `currentTestEnvironment().ok`, som kontrakten §5 foreskriver. Det er reelt det samme, fordi `resolveSaveStorage` kun returnerer slottet, når `env.ok`. Ret kontrakten eller koden, så de stemmer overens.

## Egne kørsler

- `run-checks --skip-shop`: **46 bestået / 0 fejlet / 1 skip**. Den nye `save-gamecontext` er med.
- RC-probe: 20/20 identiske.
- Mutationer på `save-gamecontext`: **12/12 dræbt**.
  - Flaget tvunget ON.
  - "newer" tilbyder ny klub.
  - Knappen "Start a new club" på skærmen.
  - Slot som `deviceStorage`.
  - Baggrund uden `save()`.
  - Gem før flush.
  - `devAdvance` uden pre-tick.
  - Load ignorerer options.
  - Første start med framework.
  - Skærmen fjernet.
  - Ny klub læser den gamle save.
  - `reset` med framework.
- Adapter-swap mod WP04: R1 reproduceret, rettelsen verificeret.
- Guard-prototypen (R2) testet i 3 tilstande.

## Ikke verificeret

- React-ledningerne (skærm-render, AppState, tik) er kun dækket af kilde-scan, ikke af en runtime-test, og der er ikke kørt nogen enhedstest.
- At `transfer.ts` er fraværende i produktionsbundtet er ikke eksporteret eller verificeret (ingen builds).
- `importIntoTestSlot` har endnu ingen kalder.
