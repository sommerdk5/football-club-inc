# WP06 – indgange til WP15, WP05, WP14a og shop-income (gren `claude/wp06-hooks`)

Grenen er lavet fra WP06-hovedet `daa2a74`. Den indeholder kun indgangs-commits, én pr. featuregren i rækkefølgen nedenfor. Hver commit kræver, at den tilsvarende featuregren er med, når batchene samles. Alene på WP06 går typecheck ikke igennem, fordi `components/club`, `game/calendar`, `components/history` og `game/shop/incomeEstimate` mangler.

| Commit | Kræver | Filer | Flag (OFF = RC) |
|---|---|---|---|
| WP15-indgang | `claude/wp15-club-screen` | `app/(tabs)/index.tsx` | `club.stadiumCard` |
| WP05 UI | `claude/wp05-calendar-counters` | `app/(tabs)/league.tsx`, `app/(tabs)/squad.tsx`, `app/team/[id].tsx`, `components/DepartmentLeague.tsx`, `components/league.tsx`, `game/leagueStatus.ts`, ny `components/seasonText.ts`, ny `game/wp06-hooks.check.ts` | `calendar.clubCalendar`, `fix.matchCounters` |
| WP14a-indgang | `claude/wp14a-history-basis` | `app/(tabs)/more.tsx`, `app/(tabs)/league.tsx`, `components/navShell.ts`, `game/wp06-hooks.check.ts` | `nav.tabsV2` + `history.hub` |
| Shop-indtjening | `claude/wp-shop-income` | `components/CashShop.tsx` (kun visning i pakkelisten), `game/wp06-hooks.check.ts` | `shop.minutesOfIncome` |

## Tre linjer, der skal ind ved samling

Check-filerne findes kun på featuregrenene. Derfor kan rettelsen ikke ligge i samme commit på denne gren. Ret dem i samme trin, som commit'en anvendes:

`game/club-stages.check.ts` (WP15):
```diff
-    if (file.startsWith(join('components', 'club')) || file === join('app', 'stadium.tsx')) continue;
+    if (file.startsWith(join('components', 'club')) || file === join('app', 'stadium.tsx') || file === join('app', '(tabs)', 'index.tsx')) continue;
```

`game/history-hub.check.ts` (WP14a):
```diff
-  const own = (f: string) => ... || f === join('app', 'history.tsx') || f === join('game', 'history-hub.check.ts');
+  const own = (f: string) => ... || f === join('app', 'history.tsx') || f === join('app', '(tabs)', 'more.tsx') || f === join('game', 'history-hub.check.ts');
```

`game/shop-income.check.ts` (Shop):
```diff
-    if (file.startsWith(join('game', 'shop')) || file === join('game', 'shop-income.check.ts')) continue;
+    if (file.startsWith(join('game', 'shop')) || file === join('game', 'shop-income.check.ts') || file === join('components', 'CashShop.tsx')) continue;
```

## Afvigelser fra forslagene

- **WP14a: ingen `app/(tabs)/history.tsx`.** Hubben vises i `more`-fanepladsen, som allerede er History-pladsen i WP06 (`moreSlotFor`). Begrundelse: classic `Tabs` (uden liquid glass) viser alle filer i `(tabs)` som faner. En ny fil ville derfor give en sjette fane, også med flagene OFF. Den tilladte importør er dermed `app/(tabs)/more.tsx` og ikke `history.tsx`.
- **Ingen dubletter:**
  - Med `history.hub` ON forsvinder Milestones-kortet i RC-More (tabsV2 OFF). I stedet vises kortet "History" med en knap til `/history`, så milestones stadig kan nås (A-BEV-01).
  - Med `history.hub` ON viser League kun Matchday; Trophies-segmentet er væk.
  - Med tabsV2 ON viser History-pladsen hubben i stedet for WP06's Milestones-skærm.
- **WP05-lint:** `ls.cal.season` står stadig to steder i `league.tsx`, nemlig i flag-OFF-grenene, der skal give RC-teksten. Grænsen i `calendar-flags-off.check.ts` kan derfor ikke sænkes til 0 og forbliver 2.
- **Shop:** visningen bruger kun `est.a11y`, `minutesText` og `amountText`. Køb, quote, de 5 produktionslåse og priser er uændrede. Med flaget OFF står RC-teksten uændret i OFF-grenen. Shop-integrationstestene er ikke kørt (`--skip-shop`).
- **WP05 S3:** før første seniorkamp er kickeren "LEAGUE PAUSED · PRE-SEASON". Detaljen er `PRE_SEASON_DETAIL` efterfulgt af mangel-teksten (fx "…: 11 Senior players (5/11 now).").

## Verificeret

Verificeret i en lokal, ikke-pushet kombination: WP06 + WP15 + WP05 + WP14a + shop-income + de fire commits + de tre linjer ovenfor. Kommandoen var `node scripts/run-checks.mjs --skip-shop`. Resultat: 54 PASS, 2 FAIL (typecheck: `game` kan være null i CashShop; en for bred regex i wp06-hooks) og 1 SKIP. Begge fejl er rettet. Bagefter blev typecheck kørt igen sammen med `wp06-hooks`, `wp06-nav`, `shop-income`, `shopCredit`, `shopSession`, `shopSync` og `revenueCatProducts`: alle PASS. Uden shop-commit'en gav kombinationen 55 PASS og 0 FAIL. Der er intet bundle-export og ingen shop-integrationstest på kombinationen.
