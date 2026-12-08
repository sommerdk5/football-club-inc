# Review af fix-cal-next: én regel for en forældet `ls.cal.next`

Gren: `claude/fix-cal-next` @ `fe9c04e` (fra `claude/next-integration` `600caaf`). Diff `600caaf..fe9c04e`. Dato: 6.12.2026.
Grundlag: `CLAUDE_REVIEW/impl/analyse-cal-next.md` (på `claude/wp03-ci-tests`), §4–§5.

## Verdict: GODKEND MED RETTELSER

Der er én rettelse, og den gælder kun testen (R1). Produktionskoden godkendes som den er.

| Punkt | Status |
|---|---|
| 1. Offline spiller ingen kampe; load indhenter intet | **OK.** `leagueStep` kaldes stadig kun med `!offline` (linjen er uændret bortset fra det ekstra argument). `leagueSyncSlots` efter et offline-`advance` bruger `g.activeSeconds`, som ikke flytter sig offline. Den kan derfor kun nulstille en deadline, der allerede var forældet, og spiller aldrig en kamp. `syncCalendar` er semantisk uændret (`staleDeadline(...) !== ls` ⇔ `next < now − period`, også for NaN-perioder). I harness: 0 offline-overtrædelser over 525 + 400 offline-skridt (`md`, Senior-rapporter og `activeSeconds` uændrede). Test 4 (gammel build i 3 dage) indhenter 0 kampdage. |
| 2. Online-spil uændret, når deadline ikke er forældet | **OK, byte-identisk.** `engine.ts`, `league/hook.ts` og `league/migrate.ts` er identiske mellem RC `390eac2` og `600caaf`, så `600caaf` er RC-adfærd. Differential-harness (se nedenfor): 400 sekvenser × 14 operationer plus 400 lang-skridt-sammenligninger, i alt 6.000 hash-linjer af hele `json(g)` og `json(g.ls)`. Alle er **identiske** mellem gammel og ny kode. Kampdagsantal, rækkefølge, periode og `maxMatchdaysPerAdvance` er urørte; Senior-grenen i `leagueStep` er uændret. |
| 3. Lange enkeltskridt = 1-sekunds-ticks | **OK.** Det er netop derfor, `stepStart` er nødvendig. Uden den ville et `advance(g, 1260)` med stoppet Senior se deadline som forældet ved skridtets *slut* og spille 0 kampdage i stedet for 4. Det er bevist ved mutation (`0 !== 4`). I harness er ticks og lange skridt ens i 399/400 tilfælde, både gammelt og nyt. Den ene afvigelse (sekvens 12, `long301`, samme `md`) findes identisk i RC og er ikke introduceret her. |
| 4. Ingen burst efter død tid | **OK.** Med injiceret forældet deadline (300 sekvenser, `STALE=1`, plus `oldbuild`-operationen) giver den gamle kode 101 bursts (flere kampdage end `floor(s/P)+1`). Den nye giver **0**. Efter hvert `advance`/tick/offline/reload/oldbuild er tilstanden aldrig forældet (0 tilfælde), og load er en no-op. |
| 5. Fuzz-invarianten | **Udvidet, men bredere end den angivne klausul. Se R1.** |
| 6. RC-saves indlæses uændret | **OK.** `rc120-oracle`, `save-compat`, `save-roundtrip`, `save-migration`, `engine`, `engine.rules` og `offline` består. Ingen fixtures eller golden-filer er ændret (diffen rører kun de 5 nævnte filer). |
| 7. Testene er ægte og fejler på gammel kode | **OK, bevist.** Se "Mutationer". |

## `engine.ts`-linjen (ejerforbud: ingen engine-/økonomiændring)

```ts
leagueStep(g, g.activeSeconds - remaining, matchSeconds(g), leagueActive, seniorPlayed, undefined, g.activeSeconds - remaining - step)
```

- Linjen tilføjer kun et argument. Den skriver stadig kun `g.ls`, og kaldet er uændret bag `!offline && g.ls`.
- `stepStart` = `now − step` er korrekt, fordi det beregnes efter `remaining -= step`.
- Uden et forældet `ls` ved skridtets start returnerer `staleDeadline` samme objekt, og koden går præcis den gamle vej (`base === ls` → `cloneLeague(ls)`).
- Den rører ikke økonomi, rekruttering, `matchTimer` eller Senior-kampe.
- `cal.next` læses ellers kun af UI-nedtællingen (`views.ts` l. 241/689). En nulstilling påvirker altså kun visningen, og kun i den forældede situation.
- **Konklusion:** linjen er en nødvendig del af den godkendte rettelse (punkt 3) og ingen engine-ændring ud over den.

## Fund

- **R1 (Middel, kun test; skal rettes):** `league-fuzz.check.ts` måler `stale` mod tiden **efter** operationen: `before.ls.cal.next < g.activeSeconds − P`.
  - For en `advance` på 60–1260 s er det sandt, hver gang deadline blot faldt tidligt i skridtet. I de tilfælde accepterer invarianten *enhver* ændring af `ls`, ikke kun en flyttet deadline. Det er bredere end analysens klausul ("eller deadline var mere end én periode gammel").
  - Målt: med `LEAGUE_FUZZ=2000` (seed 15838 og 39595) er `stale` den eneste begrundelse i kun 2 operationer pr. kørsel. Begge opfylder en strammere form: kun `cal.next` ændres, og den rykker frem.
  - **Ret:** begræns klausulen, så den ikke bliver en fribillet. For eksempel:
    ```ts
    const strip = (l) => json({ ...l, cal: { ...l.cal, next: 0 } });
    … || (stale && strip(g.ls) === strip(before.ls) && g.ls.cal.next > before.ls.cal.next)
    ```
    Den strammere form bestod begge kørsler med 2000 sekvenser.
- **Info:** `act()` returnerer `input` uændret ved fejl (fx `recruit` uden plads), så `leagueSyncSlots` kører ikke der. Det er harmløst, fordi `act` ikke flytter `activeSeconds` og derfor ikke kan gøre en deadline forældet. Kommentaren "after every advance()/act()" gælder altså kun gennemførte handlinger.
- **Info:** `leaguePeriod` dublerer `matchSeconds`, fordi `hook.ts` ikke må importere værdier fra `engine.ts` (cyklus). Ligheden låses af test 0. Det er acceptabelt.
- **Info:** Test 1 (regression) ligger i `league-fuzz` som fast `runSequence(15838, 1300)`, der kører uanset env. Nummereringen i `league-calnext.check.ts` springer derfor fra 0 til 2.

## Mutationer (lokalt, rullet tilbage)

| Mutation | Fanget af |
|---|---|
| Hele rettelsen tilbage (`engine.ts`, `hook.ts`, `migrate.ts` = `600caaf`) | `league-fuzz`: "sequence 1300 … loading a save written by this build is a no-op". `league-calnext`: "deadline restarts at now + period" |
| Kun `stepStart` fjernet i `engine.ts` | `league-calnext`: long step = ticks (`0 !== 4`) |
| `staleDeadline` fjernet i `leagueStep` | `league-calnext`: "advance(1): 0 matchdays (was 2)" |
| `staleDeadline` fjernet i `leagueSyncSlots` | `league-calnext` og `league-fuzz` (sekvens 1300) |

## Kørt af mig

- `node scripts/run-checks.mjs --skip-shop` @ `fe9c04e`: **54 bestået / 0 fejlet / 1 sprunget over** (`capture-office-baseline`, efter design). Typecheck og typecheck:checks indgår.
- `LEAGUE_FUZZ=2000` på T2-seeds n = 2, 5, 11, 17, 20 (`LEAGUE_FUZZ_SEED` 15838, 39595, 87109, 134623, 158380), sekventielt: alle grønne, 24.012 operationer hver.
- Differential-harness `600caaf` mod `fe9c04e` (esbuild-bundle af samme `harness.ts`; seed 4242):
  - Ikke-forældet tilstand: N = 400, identisk output.
  - Injiceret forældet tilstand: N = 300. Gammel: 101 bursts, 495 forældede tilstande efter skridt, 662 load-ikke-no-op. Ny: 0 bursts. Den nye kodes resterende "forældede"/"ikke-no-op" tilfælde stammer alle fra den kunstigt injicerede starttilstand, efter operationer der ikke kalder `advance`, `act` eller `parseSave` (`matchdays`, `stopSenior`, mislykket `act`). Efter `advance`, tick, offline, reload og oldbuild er der 0.
  - Operationer: `advance` (1–20.000 s), tick, offline (≤ 90.000 s), reload, promote, sell, recruit, autopilot, matchdays, stop Senior og old-build.
- Den strammere fuzz-invariant (R1) med `LEAGUE_FUZZ=2000`, seed 15838 og 39595: grøn.
- RC-worktree `/home/user/fci-rc120` er ikke ændret. Ingen mutationer er committet.
- Ikke kørt: shop-integration (DB), enhed og alle 20 T2-seeds.
