# WP05 – ønskede UI-ændringer (filer WP05 ikke ejer)

Ejer af ønsket: Dev-1 (WP05), gren `claude/wp05-calendar-counters`. Koordinatoren tildeler.
Al logik ligger i `game/calendar.ts` (rene formatere) og `game/league/views.ts`. UI'en skal kun vise strenge/tal derfra. Alt bag `calendar.clubCalendar` (via `game/calendarFlags.ts`: `clubCalendarOn()`); flag OFF = RC 1.2.0-tekst uændret.

| # | Fil (ejer) | Ændring | Krav |
|---|---|---|---|
| 1 | `app/(tabs)/league.tsx:118` (S1) | Hubbens header: erstat `SEASON ${ls.cal.season} · ROUND x/10` med `hubSeasonLabel(g).toUpperCase()` → "SEASON 8 · YOUTH ROUND 4/10" / "PRE-SEASON · YOUTH ROUND 4/10". `MATCHDAY {n}` kan blive stående foran. | A-FIX-01–03, §15 nr. 1 |
| 2 | `app/(tabs)/league.tsx:167` (S2) | Ladder Playoff-kicker: brug `ladderPlayoffView(g, d).last.season` (allerede klubsæson) med `seasonLabel(n)` i stedet for `ls.cal.season - 1`. | A-FIX-01, 04 |
| 3 | `components/DepartmentLeague.tsx:38` (S4) | Vis `v.seasonText` når feltet findes ("Season 8 · Youth round 4/10"), ellers som i dag. | A-FIX-01–03 |
| 4 | `app/team/[id].tsx:51/142/155/166`, `components/league.tsx:93`, `app/(tabs)/league.tsx:294/304`, `app/(tabs)/squad.tsx:174` (S5, S6, S9) | Tallene i view-modellerne er allerede klubsæsoner, når flaget er ON. Erstat dog `SEASON {n}` / `S{n}` / `Season {n}` med `seasonLabel(n)` / `seasonShort(n)`, så sæson 0 vises som "Pre-season"/"Pre" og ikke "Season 0". | A-FIX-01, 03 |
| 5 | `game/leagueStatus.ts:46` (S3) | Før første seniorkamp (`!seniorStarted(g)`): "LEAGUE PAUSED · PRE-SEASON" og detaljen `PRE_SEASON_DETAIL` ("Season 1 starts when your senior team is ready") i stedet for "SEASON 1 · ROUND 1/12". | A-FIX-03 |
| 6 | `app/team/[id].tsx` (totals) | Når `totals.walkovers` findes (flag `fix.matchCounters`): vis "P {played} · W/D/L … · {walkovers} walkovers"; W+D+L = played + walkovers. | A-FIX-12 |
| 7 | Ny visning (bølge 2+, fx History-hub WP14) | Klubkalender: `clubCalendar(g, { limit, youthRounds })` giver en sorteret hændelsesliste (`type` ∈ `CALENDAR_EVENT_TYPES`). Kun spillede kampdage (A-UX-52). | A-UX-50–52 |
| 8 | `context/GameContext.tsx` | Ingen ændring nødvendig: `advance()` vedligeholder `clk`, når `save.partASections` har skrevet rammen. Kill-switch midt i sessionen er sikker (watermark indhenter). | A-SAV-06/07 |

Lint (`game/calendar-flags-off.check.ts`): `cal.season` må ikke forekomme i flere `app/`-, `components/`- eller `context/`-filer end i dag (kun `league.tsx`, 2 steder). Når #1 og #2 er lavet, sænkes grænsen til 0.
