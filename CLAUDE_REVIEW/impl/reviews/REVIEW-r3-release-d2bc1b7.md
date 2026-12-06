# Review: runde 3, spor E (release), D2, flag-consumers og D5

Gren: `claude/r3-release` @ `d2bc1b7`, diff `86b2565..d2bc1b7` (5 commits, 15 filer). Grundlag: `CLAUDE_REVIEW/impl/runde3/00-FAELLES-BRIEF.md` og BESLUTNINGSLOG (D2 og D5, 6.12.2026). Uafhængig reviewer. Dato: 6.12.2026.

## Verdict: GODKEND MED RETTELSER

Omskrivningen af flagchecks er **strammere end før**. Alle 8 ønskede mutationer og 3 ekstra policy-mutationer fanges, og D7 er urørt. D5 er korrekt, OFF giver samme output som før, og der skrives intet til save. Hele suiten er grøn. Rettelsen gælder den nye `flag-consumers`-check: den er for løs, fordi en død fil eller en løs streng tæller som consumer.

### Rettelser

| # | Alvor | Fund | Rettelse |
|---|---|---|---|
| R1 | Bør | **`flag-consumers` tæller døde filer og løse strenge.** En fil tæller, hvis den *et sted* nævner `isFeatureEnabled`/`useFeatureFlag` og *et sted* har flagnavnet som string literal. Mutationer, hvor den rigtige consumer af `calendar.youthSeasonLabel` er fjernet, men checken **stadig består**: (B) en ny, ikke-importeret `components/DeadFlag.tsx` med `useFeatureFlag('calendar.youthSeasonLabel')`; (C) en død `game/deadFlag.ts`, hvor navnet kun står i et array (`['calendar.youthSeasonLabel']`) og et andet flag læses; (D) samme fil med `const unused = 'calendar.youthSeasonLabel'` ved siden af. Kun (A), consumer fjernet uden erstatning, fanges. | Kræv (1) at literal'en er argumentet i et kald: `(isFeatureEnabled\|useFeatureFlag\|wp05Flag\|<kendte wrappers>)\(\s*'flag'`, og (2) at filen kan nås fra app-indgangen (`app/**`) via import-grafen. Det er nok at følge relative/`@/`-imports transitivt. Tilføj (B)–(D) som selvtest. |
| R2 | Anbefaling | **D5-teksten bliver én linje længere ved 320 pt.** Ca. bredde (Inter Bold 12 pt, versaler, letter-spacing 1,6): League-hub `MATCHDAY 12 · SEASON 44 · YOUTH SEASON 61 · ROUND 4/10` ≈ 484 pt (før 380); afdelingskort `LOCAL LEAGUE · 5V5 · SEASON 44 · YOUTH SEASON 61 · ROUND 4/10` ≈ 540 pt (før 437), "Development League … 11V11 … 10/10" ≈ 617 pt. Med ca. 230–250 pt tekstbredde er det 3 linjer mod 2 (ved 1,3× 3–4). Intet afkortes (ingen `numberOfLines`), men kickeren bliver tung. | Overvej den kompakte form, som beslutning 6 allerede godkender: `SEASON 44 · Y61 · ROUND 4/10` (≈ 2 linjer). What's New-sætningen bruger stadig den lange form. Ellers verificeres det på iPhone SE i TF-B. |

### Info

- **I1:** `contracts-flags` tillader nu `owner` = `R3-<spor>` og reqIds `R3-D5`/`R3-F1`/`R3-L2`/`R3-TFA-0x`. Det er en lille, mønsterbegrænset udvidelse, ikke en svækkelse. R3-ID'erne krydstjekkes dog ikke mod et register; overvej en liste i `runde3/status.md`.
- **I2:** `BUILD_TIME_FLAGS` (`brand.shortName`) kan dokumentere sig via `app.config.js` eller en fil, den kræver med `parseFlagList`. Det er rimeligt.
- **I3:** What's New del 1 nævner ingen D2-funktioner. Privatlivslinjen gælder kun produktion, og det er dokumenteret.

## 1. Flag-lister og checks (D2)

Semantikken: `launchFlags(p) = KNOWN_FLAGS − LAUNCH_EXCLUDED − PROFILE_EXCLUDED[p]` i registerrækkefølge, og listerne skal matche *præcist*. Før kendte checken kun "register minus privacy" og "register minus exportInternal". Nu kræves desuden: en begrundelse på mindst 20 tegn pr. udelukkelse, intet overlap, `INTERNAL_ONLY` ⊂ `LAUNCH_EXCLUDED`, at forælderflag ikke er udelukket, at EAS-guarden accepterer listen, og et simuleret nyt flag skal stå sidst. Mutationer i `eas.json` og policy (rullet tilbage), status for `contracts-flags` / `tfa-profile` / `production-profile`:

| # | Mutation | Resultat |
|---|---|---|
| 1 | Ukendt flag `x.bogus` i production | **FAIL** / pass / **FAIL** |
| 2 | Manglende flag (`ui.hudV2` fjernet i tf-a) | **FAIL** / **FAIL** / **FAIL** |
| 3 | Ekstra, udelukket flag (`ui.consequences` i production) | **FAIL** / pass / **FAIL** |
| 4 | Forkert rækkefølge i tf-a | **FAIL** / **FAIL** / pass |
| 5 | Forælder mangler (`shop.minutesOfIncome` fjernet i production) | **FAIL** / pass / **FAIL** |
| 6 | `save.exportInternal` i production | **FAIL** / pass / **FAIL** |
| 7 | `settings.privacyPolicy` i tf-a | **FAIL** / **FAIL** / pass |
| 8 | `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT=true` i production | pass / pass / **FAIL**, og `test-save-build-guard` (D7) **FAIL** |
| 9 | Forælder `calendar.clubCalendar` udelukket i policy og fjernet fra begge lister (barnet bliver) | **FAIL** / **FAIL** / **FAIL** |
| 10 | `save.exportInternal` fjernet fra `LAUNCH_EXCLUDED` og sat i begge lister | **FAIL** / **FAIL** / **FAIL** (+ `flag-consumers`) |
| 11 | Privacy udelukket fra production via `PROFILE_EXCLUDED` og fjernet fra listen | **FAIL** / pass / **FAIL** |

Hver mutation fanges af mindst to checks. **D7 er urørt:** ingen diff i `testSaveBuildPolicy*`, `app.config.js`, `scripts/` eller test-save-filerne. `app.config.js`-rækkefølgen (D7 → flag → version) er stadig låst i både `contracts-flags` og `tfa-profile`. Commit `d2bc1b7` ændrer kun en kommentar i `calendar-youth-label.check.ts` (navngiver ikke test-save-mappen), og den fulde suite er nu kørt (nedenfor).

## 2. `flag-consumers`

Den søger i `app`, `components`, `hooks`, `context` og `game` og udelader `game/contracts`, `fixtures` og check-/testfiler. Den fjerner kommentarer (med selvtest), og alle 22 launch-flag (foreningen af tf-a og production) har consumers. Men den er ikke streng nok, se R1.

## 3. D5 (`calendar.youthSeasonLabel`, kræver `calendar.clubCalendar`)

- **OFF = før:** `youthPartLabel(..., false)` giver `youthRoundLabel(...)` uændret, i både hub og afdelingskort. Med `calendar.clubCalendar` OFF er labelen altid OFF. Mutationerne "label også OFF", "forælderflag ignoreret" og "seniortal vist som ungdomstal" **fanges** alle.
- **Korrekte tal:** "Season N" er `currentClubSeason` (senior, eller "Pre-season"), og "Youth season N" er `ls.cal.season` som gemt, aldrig omnummereret. Checken indlæser alle RC 1.2.0 Build A-saves (5 med liga) og 5 TF-A-formede saves (skrevet af dette build med `sch`/`clk`, spillet videre) gennem den rigtige `loadSave`. Historik, arkiv, trofæer og rekorder er uændrede.
- **Ingen save-skrivning:** labels er rene funktioner, og `JSON.stringify(game)` er uændret efter beregning (testet). Der er ingen nye savefelter, og flaget er `serverMayDisable: true`.
- **Længde ved 320 pt:** se R2. Ingen afkortning.

## Kørt af mig

- Egen worktree med `pnpm install --offline --frozen-lockfile`.
- `node scripts/run-checks.mjs --skip-shop` @ `d2bc1b7`: **80 bestået / 0 fejlet / 1 sprunget over** (`capture-office-baseline`), inklusive typecheck. 1 PENDING (A-SAV-22). `calendar-youth-label`: 186 assertions. Køretid 10 min 50 s (delt CPU).
- 11 flagliste-mutationer, 4 `flag-consumers`-mutationer (1 fanget, 3 ikke) og 3 D5-mutationer (alle fanget), i en separat worktree, alle rullet tilbage.
