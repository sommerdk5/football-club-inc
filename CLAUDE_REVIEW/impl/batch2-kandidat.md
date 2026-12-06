# Batch 2 – kandidat (`claude/batch2-candidate`)

| Felt | Værdi |
|---|---|
| Dato | 5.12.2026 |
| Udført af | Test (WP03). Rigtige merges, intet pushet til `claude/next-integration` |
| Gren | `claude/batch2-candidate` @ `f8a3bd9`. Kan fast-forwardes fra `next-integration` og fra den tidligere pushede `5fce7d8`. Træet er lig med `claude/batch2-candidate-v2` `afa832c` plus to review-dokumenter |
| v2 | `afa832c` er bygget i koordinatorens rækkefølge og derefter merget ind i kandidaten uden omskrivning af historikken |
| Resultat | **Ikke grøn:** 2 fejl i T1/T2, se åbent punkt 1. T1 med tf-a-flag giver 14 fejl, se afsnit 2 |

## 1. Merge-rækkefølge, heads og konflikter

| # | Gren | Head | Resultat |
|---|---|---|---|
| 0 | `claude/next-integration` (basis) | `a5ed3bf` | – |
| 1 | WP05 `wp05-calendar-counters` | `92f714b` | ren |
| 2 | WP15 `wp15-club-screen` | `4773385` | ren |
| 3 | WP14a `wp14a-history-basis` | `bab2c26` | ren |
| 4 | shop-income `wp-shop-income` | `712f4ba` | ren |
| 5 | WP16 `wp16-lite-squad` | `7c4ea7c` | ren |
| 6 | WP06 kerne `wp06-nav-shell` | `daa2a74` | ren |
| 7 | `wp06-ui-combined` (WP06b `104f716` + WP18 `0d7595c` + wp15b-dock `4d3268f`, inkl. cash fit og butikspriser) | `62ceee3`, derefter `28e505d` | ren; ejerens egen `ui.tsx`-løsning |
| 8 | `wp06-hooks` | `269a3c6` | **konflikt**, se a |
| 9 | `wp02-gamecontext` | `9dd8732` | ren, plus adapter-skift (b) |
| 10 | `launch-fixes` | `ae950a2` | ren |
| 11 | `tfa-build-prep` | `a44da04` | **konflikt**, se c |
| 12 | WP03-aktivering + check-afstemning (d) | – | – |
| 13 | `claude/next-integration` | `049a7c1` | ren (kun review-dokumenter) |

**a. wp06-hooks.** fs()-konflikter i `app/(tabs)/index.tsx`, `app/(tabs)/league.tsx`, `app/team/[id].tsx` og `components/DepartmentLeague.tsx`.
- Løsning: hooks-indholdet med WP06b's `fontSize: fs(N)`; importerne er slået sammen.
- De tre importer-undtagelser fra `kontrakter/wp06-hooks.md` er indsat i `club-stages`, `history-hub` og `shop-income`.

**b. Adapter-skift** (`wp02-gamecontext`):
- `context/featureFlagAdapter.ts` → `export { isFeatureEnabled } from '@/game/contracts'`.
- `context/squadQueueAdapter.ts` → `export { applySquadPreTick, flushSquadQueue } from '@/game/squad/preTick'`.

**c. tfa-build-prep / `app.config.js`.** Jobs i denne rækkefølge, intet fjernet:
1. D7-guard.
2. WP04-flagguard.
3. `releaseVersion`.
4. WP06's `applyAppDisplayName` (`brand.shortName`); a44da04 er ældre end det job.

Verificeret med tf-a-miljøet: `app.config` giver 2.0.0 (8), og flaglisten er uændret. Den når `isFeatureEnabled` via det inlinede `EXPO_PUBLIC_FCI_FLAGS`.

**d. Check-afstemning** (ejerne bør bekræfte):
- `squad-queue`: adapteren og `save-gamecontext.check.ts` er tilladte importører af `game/squad`.
- typecheck-allowlist: `wp06b-design.check.ts`, 2 fejl (TS2367, TS2869), til Dev-2.
- `contracts-flags.check.ts`: a44da04's strengere tf-a-regel er taget.

WP03 har aktiveret **A-SAV-07** (clk-indhentning efter 1.2.0-spil), **A-SAV-30** (klubårsskifte under budget) og **A-SAV-05** (nyere save → `NewerSaveScreen`, ingen skrivning). Kun A-SAV-22 venter fortsat (TF1).

## 2. Kørsler

Kørt efter hinanden med `tests/batch1/candidate.sh` (`SKIP_MERGE=1`) og `SAVE_EXPECT_WP02=1 RC120_REQUIRE_GIT=1`. Postgres var en engangs-klynge under `/var/tmp` (port 55451/55452, `heliumdb`), slettet bagefter. `check-migrations` gav PASS.

| Kørsel | Bestået / fejlet / sprunget over | Tid |
|---|---|---|
| T1 `--require-db` (inkl. shop) | 71 / 2 / 1 (`contracts-flags`, `tfa-profile`) | 290 s |
| T2 `--require-db --with-bundle-export` | 71 / 2 / 1 (samme to) | 1032 s |
| T1 med tf-a `EXPO_PUBLIC_FCI_FLAGS` | 59 / 14 / 1 | 258 s |

Kørt på `afa832c`; `f8a3bd9` adskiller sig kun ved review-dokumenter.

**Om T1 med tf-a-flag:**
- Mange checks afviser bevidst at køre med flag sat ("unset EXPO_PUBLIC_FCI_FLAGS before running checks", fx `club-dock` og `wp06-nav`). Suiten er altså skrevet til flag OFF.
- `save-framework` ("sections survive play in 1.2.0"), `squad-queue` og `shop-income` fejler med assertions. De er ikke klassificeret endnu.
- `expo config --type introspect` for tf-a er ikke kørt endnu.

`capture-office-baseline` springes altid over (historisk fixture-generator). Det er den sprungne check i hver kørsel.

## 3. Åbne punkter

1. **Blokerer: `brand.shortName` mod tf-a-listen.**
   - `contracts-flags` og `tfa-profile` kræver "tf-a = register minus `settings.privacyPolicy`".
   - WP06 har tilføjet `brand.shortName` til registeret, men tf-a-listen i `eas.json` nævner det ikke. De to checks fejler derfor, også når de køres alene.
   - Det kræver en ejerbeslutning, om TF-A skal vise "FC Inc." under ikonet:
     - **ja:** tilføj flaget i `eas.json`;
     - **nej:** undtag det i begge checks (tfa-build-prep).
   - Jeg har hverken ændret listen eller checkene.
2. **league-fuzz, seed 15838: kendt fejl fra RC.** Den findes også på `390eac2`. Se `CLAUDE_REVIEW/impl/analyse-cal-next.md` på `claude/wp03-ci-tests` (`2e6a9fa`). Den rammer kun T2-seeds-jobbet (`LEAGUE_FUZZ=2000`), ikke T1/T2-kørslerne her. Checken er hverken svækket eller sprunget over.
3. Allowlist-posten for `wp06b-design` er fjernet (Dev-2 rettede den i `3d1137b`).
4. Ejerne skal bekræfte check-afstemningen i 1d.
5. A-SAV-22 venter på TF1.

## 4. Opfølgning 6.12.2026 (`cf9344c`)

- **`brand.shortName`:** slået til i tf-a (ejerbeslutning) og indsat i `eas.json` i registerrækkefølge. Checkene er ikke ændret.
- **`app.config.js`:** guards og `releaseVersion` ligger nu i `guardedConfig()`, og WP06's display-name-job pakker den ind. Adfærd og rækkefølge er uændret.
  - Det var nødvendigt, fordi `tfa-profile` (a44da04) leder efter den bogstavelige tekst `return releaseVersion(process.env, config)`.
- **Offline `expo config --type introspect`** med tf-a-miljøet (uden RevenueCat-nøglen): 2.0.0 / 8 / `CFBundleDisplayName` "FC Inc.".

**T1 med tf-a-flag: klassifikation.** Alle 14 fejl skyldes checks, der forudsætter flag OFF. Ingen af dem er en produktfejl.

| Check | Fil:linje | Årsag | Mulig flag-bevidst rettelse (ejer) |
|---|---|---|---|
| `save-framework` | `game/save-framework.check.ts:154-156` | "1.2.0-spil" bruger den aktuelle `advance`. Med `calendar.clubCalendar` ON opdaterer WP05 `clk` legitimt | Spil i `fixtures/rc120`-motoren, eller kør under `withWp05Flags(false, …)` (WP02). Den rigtige 1.2.0-sti dækkes af A-SAV-07 med RC-oraklet |
| `save-persistence-framework` | `game/save-persistence-framework.check.ts:317-322` | Samme årsag | Samme rettelse (WP02) |
| `squad-queue` | `game/squad-queue.check.ts:259-260` | Afsnit "flag off = RC" kræver default OFF | Behold flag OFF i CI (WP16) |
| `shop-income` | `game/shop-income.check.ts:105` | Samme | Samme (shop-income) |
| `club-stages` | `game/club-stages.check.ts:130-131` | Samme | Samme (WP15) |
| `history-hub` | `game/history-hub.check.ts:113` | Samme | Samme (WP14a) |
| `league-ui-data` | `game/league-ui-data.check.ts:446` | Forventer RC-teksten "2 seasons". Med `clubCalendar` ON er teksten "2 youth seasons" (`views.ts:1375`), hvilket er tilsigtet | Forvent `youth season` når `clubCalendarOn()` (WP05) |
| `club-dock`, `contracts-flags`, `wp06-hooks`, `wp06-nav`, `wp06b-design`, `wp18-a11y` | – | Afviser bevidst at køre ("unset EXPO_PUBLIC_FCI_FLAGS before running checks") | Kører kun med flag OFF i CI |
| `tfa-profile` | – | Fejlede på grund af `brand.shortName` | Løst |

**T1 `--require-db` (flag OFF, inkl. shop-integration) på `cd2c5c5`:** 73 bestået / 0 fejlet / 1 sprunget over, 255 s. `check-migrations` PASS.
- Kørslen indeholder `3d1137b`, og allowlist-posten for `wp06b-design` er fjernet.
- T2 er ikke kørt igen efter `afa832c`. Ændringerne siden da er `eas.json`, `app.config.js`, én linje i en check-fil og allowlisten.
