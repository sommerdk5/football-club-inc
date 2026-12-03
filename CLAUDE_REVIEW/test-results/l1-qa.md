# L1 QA – godkendelseskandidat (ungdomsliga L1 + åbne PR'er)

Dato: 3. december 2026. Rolle: QA-lead. Alt nedenfor er enten **kørt** i dette miljø (Linux, Node v22.23.5, pnpm 10.26.1) eller udtrykkeligt markeret **ikke kørt**. Ingen iPhone/iPad er brugt.

## 1. Grene og SHA'er

| Gren | SHA |
|---|---|
| `origin/main` (urørt) | `cff952c` |
| `origin/claude/integration-candidate` (main + #6 + #9 + #8 + #10 + #7) | `e526567` (indeholder #7 `238e840`) |
| `origin/claude/league-l1-core` | `4b5d8cd` (er forfader til l1-ui) |
| `origin/claude/league-l1-ui` | `31ff887` |
| merge-base integration-candidate ↔ l1-ui | `17f8012` |
| **`claude/l1-qa-candidate`** (merge-commit) | `ed3fc9e` (forældre `e526567` + `31ff887`) + denne rapport |

Ingen push til main, ingen PR, ingen ændring af eksisterende PR-grene, ingen produktions-/RevenueCat-/AdMob-/Apple-konfiguration rørt.

## 2. Merge og konflikter

`git merge --no-ff origin/claude/league-l1-ui` på `claude/l1-qa-candidate` (fra integration-candidate): **0 tekstkonflikter**, 95 filer, +6810/−224.

Eneste fil ændret på begge sider siden merge-base: `artifacts/club-empire/context/GameContext.tsx` – auto-merget. Gennemgået manuelt:

- #7-siden: `applyVerifiedShopCredit(..., kind?: ShopLedgerKind)` (clawback/restore) – linjer i interface + callback.
- L1-siden: `Banner.kind 'matchday'` + `summary`, `seenMdRef`, kombineret matchday-banner i event-effekten.
- Hunks er disjunkte; resultatet indeholder begge ændringer uændret. Typecheck af den mergede gren: PASS.

Semantisk kontrol af de forventede konfliktpunkter (ingen tekstkonflikt, men kontrolleret):

- **adPolicy / InterstitialPacer**: L1 tilføjer kun `matchdaySummaryVisible` (udsætter et interstitial, mens Liga › Matchday er åben). Tælleren er stadig `countNewSeniorMatches(game.events)` – kun senior-`match`-events. Det syntetiske banner-event (`id: -md`) ligger kun i banner-state, aldrig i `game.events`, så det tælles ikke.
- **shopApi/ShopSync (#7) vs gameStore-selectors (L1)**: ingen overlappende filer; ShopSync bruger `applyVerifiedShopCredit` uændret. `check:shopSync`, `check:shopSession`, `check:shopCredit`, `check:gameStore` og shop-integration: PASS.

## 3. Regression (trin 2)

| Kommando | Resultat |
|---|---|
| `pnpm install --frozen-lockfile` | OK (lockfile uændret) |
| `DATABASE_URL=postgres://postgres@localhost:5434/heliumdb pnpm --filter @workspace/db run push` | OK ("Changes applied") |
| `DATABASE_URL=… pnpm test --require-db` | **36 passed, 0 failed, 1 skipped** (typecheck + 34 checks + shop-integration med 14/14 subtests; skipped = `capture-office-baseline`, bevidst ekskluderet) |
| `node scripts/check-migrations.mjs` uden `DATABASE_URL` | afviser ("DATABASE_URL is required") – exit 0 |
| `DATABASE_URL=… node scripts/check-migrations.mjs` | PASS: "Migrations match the drizzle schema (1 up, 1 down; up is idempotent)" |
| `npx expo export --platform ios` | OK, 2381 moduler, `entry-….hbc` 8,3 MB |
| `npx expo export --platform web` | OK, 1820 moduler, alle ruter inkl. `/(tabs)/league` |
| `npx expo config --type introspect` | 0 × `*UsageDescription`, ingen location/camera/microphone. Output er **identisk** med integration-candidate (diff kun i absolutte stier). Android-permissions uændret (READ/WRITE_EXTERNAL_STORAGE, INTERNET – som før). |

Liga-checks i kørslen (alle PASS): league-budget, league-careers, league-corrupt (34 korruptioner: 27 repareret, 7 i karantæne), league-determinism, league-forfeit, league-fuzz, league-migrate (39 fixtures, 1591 assertions), league-milestones, league-purchase, league-rng, league-table, league-ui-data (942 assertions), leagueStatus.

## 4. Golden/regression-bevis (trin 3)

`node scripts/run-checks.mjs --skip-typecheck --skip-shop --only=<check>` kørt på **både** `/home/user/fci-integration` (e526567) og QA-grenen; output diffet (kun varighed fjernet):

| Check | Diff QA vs integration-candidate |
|---|---|
| engine (sæsontabel s1–s100, balance sweep 6 seeds, purchases/cash/strength) | **identisk** (eneste forskel: linjen `sim ms 6273` → `8316`, ren køretid) |
| office-balance (begge politikker + matchday-bonusser) | **identisk** |
| offices | identisk |
| offline | identisk |
| engine.rules | identisk |

`LEAGUE_CONFIG.milestonePayouts = false` (game/league/config.ts:110) – ingen milepæls-kontanter.

## 5. Migrationskontrol (trin 4)

Smid-væk-scripts i `/var/tmp/fci-qa/scripts` (ikke i repo), bundlet med esbuild mod hver worktree.

**Fixtures (43):** 29 historiske (`game/fixtures/historic-saves.json`), 4 office-baselines, 4 v1-saves (samme 4 varianter som save-compat), 6 saves **produceret af integration-candidate-buildet** (fresh, 30 min autopilot, 5 sæsoner manager, 30 sæsoner manager, 5 sæsoner + 2 shop-kvitteringer, 30 sæsoner + 8 t offline-advance) – ingen har `ls`.

Metode: hver rå save → `parseSave` på integration-candidate **og** på QA. QA-resultatet med `ls`/`lsq` fjernet sammenlignes byte for byte med integration-candidates resultat.

| Kontrol | Resultat |
|---|---|
| Afvisninger | **0/43** (begge builds) |
| QA-parse (uden `ls`) == IC-parse byte-identisk | **43/43** (cash, players, offices, shopReceiptIds, testAdClaimedAt, cashShopRateHistory, league (senior), claimed, config m.m.) |
| Felter tilføjet af QA ud over IC | kun `ls` |
| IC-producerede saves: ændringer i forhold til rå save | **ingen** felter ændret; kun `ls` tilføjet (6/6) |
| Ældre saves: ændringer i forhold til rå save | samme som på IC: eksisterende dokumenterede migrationer (`balanceRevision`/config, offices, identity-navne, stock osv.) – ingen ny forskel fra L1 |
| Liga-invarianter efter load | 0 fejl (43/43) |
| Idempotent andet load (`parseSave(stringify(parseSave(raw)))` == første) | **43/43** |
| `club-empire/save/v1:pre-league` skrevet = rå save | 43/43; uændret efter andet load med `ls` 43/43 |
| Remove Ads | gemmes ikke i save (AsyncStorage `club-empire/ads/ad-free/v1`); ingen af liga-nøglerne kolliderer |

**Korrupt `ls`** (2 baser: league-rich 37 kampdage og IC-30-sæsoner migreret + 25 kampdage): 217 + 223 cases (22 håndskrevne, 3 pr. top-level-nøgle i `ls` (slet/"garbage"/null), 150 seedede fuzz-mutationer af tilfældige blade).

| Udfald | league-rich | IC-30-sæsoner |
|---|---|---|
| repareret | 199 | 205 |
| karantæne | 15 | 15 |
| frosset (rev 999, holdt byte-identisk) | 1 | 1 |
| ok (kun `lsq`-cases) | 2 | 2 |
| parseSave kastede | **0** | **0** |
| klubdata ændret (alt uden for `ls`/`lsq`) | **0** | **0** |
| invariantfejl efter load | 0 | 0 |
| andet load ikke idempotent | 0 | 0 |
| karantæne-storage-nøgle mangler/forkert | 0 | 0 |
| gendannelse af rettet karantænekopi → nøjagtig original `ls` | 15/15 | 15/15 |
| mislykket gendannelse ændrede spillet | 0 | 0 |

**Kompatibilitet med gammelt build:** 4 QA-saves (league-rich, IC-migreret + 25 kampdage, med karantæne, med frosset rev 2) → integration-candidate `parseSave` → `advance(600 s)` → `act(recruit)`: `ls` og `lsq` bevaret byte-identisk i 4/4 efter parse, advance og act. Reload på QA bagefter: 4/4 ok, invarianter 0 (frosset: ikke valideret, som designet), `ls` identisk, `lsq` bevaret, klubdata fra det gamle build bevaret.

## 6. Økonomi og annonce-tælling (trin 5)

`econ.ts` (samme kilde bundlet mod begge builds). Tæller pr. step præcis det, InterstitialPacer tæller (`countNewSeniorMatches`). Sammenligner slut-cash, division, sæson, fans, spillere, annonce-tal, events, hash af sæsonhistorik, hash af cash/division-spor (sample hvert 10.–60. step) og hash af hele klub-staten uden `ls`.

| Kørsel | Aktive timer | Slut-cash | Div | Annonce-berettigede IC / QA | Ungdomskampdage | Ungdomshold | Diff |
|---|---|---|---|---|---|---|---|
| seed 0 manager, 4000 × 300 s (sæson 332, ≥100 sæsoner) | 333 | 912 405,15 | 1 | 3976 / 3976 | 4000 | 29 | **ingen** |
| seed 1 | 333 | 701 836,93 | 2 | 3976 / 3976 | 4000 | 29 | ingen |
| seed 2 | 333 | 701 830,87 | 2 | 3976 / 3976 | 4000 | 30 | ingen |
| seed 3 | 333 | 701 887,32 | 2 | 3976 / 3976 | 4000 | 29 | ingen |
| seed 4 | 333 | 701 797,86 | 2 | 3976 / 3976 | 4000 | 29 | ingen |
| seed 5 | 333 | 701 866,04 | 2 | 3976 / 3976 | 4000 | 29 | ingen |
| seed 42 manager, 12 000 × 300 s | **1000** | 703 736,05 | 2 | 11 976 / 11 976 | 12 000 | 30 | ingen |
| seed 42 idle | 1000 | 267 025,00 | 20 | 0 / 0 | 12 000 | 1 | ingen |
| seed 7 manager, 7200 × **1 s ticks** | 2 | 3,11 | 20 | 0 / 0 | 24 | 8 | ingen |
| stor klub 40 ungdomshold, manager | 200 | 915 723,01 | 1 | 2400 / 2400 | 2400 | 69 | ingen |
| stor klub 40 ungdomshold, idle | 1000 | 53 295 387,83 | 14 | 204 / 204 | 12 000 | 40 | ingen |
| stor klub 60 ungdomshold, manager | 200 | 705 336,16 | 2 | 2400 / 2400 | 2400 | 101 | ingen |
| stor klub 60 ungdomshold, idle | 1000 | 80 257 238,96 | 14 | 204 / 204 | 12 000 | 60 | ingen |

Konklusion: indkomst, cash, division og hele klub-staten er bit-identiske; flere hold giver **aldrig** flere annonce-berettigede events (13/13 kørsler identiske). Køretid: QA 0–20 % langsommere i manager-kørsler; idle stor klub 3,5× (11 s → 40 s for 1000 t), fordi ligaen spiller 12 000 kampdage.

## 7. Ydelse (trin 6) – kun Node, **ingen iPhone målt**

`perf.ts`, median / p95 i ms (300 gentagelser for tick, 100 for kampdag, 30 for parse):

| Save | Spillere | Ungd.hold | Save KB (heraf `ls`) | 1 s tick m/ liga | 1 s tick u/ liga | Kampdag (kun liga) | advance 300 s m/ / u/ liga | parseSave |
|---|---|---|---|---|---|---|---|---|
| typisk manager 1 t | 55 | 9 | 17,5 (8,0) | 0,062 / 0,102 | 0,058 | 0,166 / 0,395 | 0,22 / 0,06 | 0,54 |
| typisk manager 100 t | 198 | 23 | 104,8 (61,4) | 0,296 / 0,340 | 0,297 | 0,385 / 0,641 | 1,19 / 0,62 | 1,30 |
| typisk manager 1000 t | 200 | 30 | 128,4 (82,3) | 0,307 / 0,399 | 0,307 | 0,448 / 1,04 | 0,92 / 0,47 | 1,75 |
| league-rich syntetisk 1000 t | 186 | 12 | 81,4 (50,0) | 0,391 / 0,492 | 0,449 | 0,635 / 1,05 | 1,12 / 0,43 | 1,77 |
| stress 40 hold, 12 000 kd (uden churn) | 625 | 40 | 162,2 (106,2) | 0,355 / 0,415 | 0,321 | 1,03 / 1,93 | 1,58 / 0,41 | 1,72 |
| stress 60 hold, 12 000 kd (uden churn) | 925 | 60 | **226,6** (145,7) | **0,884 / 1,186** | 0,480 | 1,49 / 2,24 | 3,01 / 0,54 | 2,19 |

Fra `check:league-budget` (med holdchurn og spilleromsætning): 40 hold 185,9 KB, **60 hold 255,8 KB** (`ls` 168,7 KB), typisk 1000 t 81,4 KB; parse 1000 t 1,81 ms; kampdag 0,47 / 0,85 / 1,25 ms; tick-overhead 0,000 ms.

Mål: typisk 1000 t ≤ 160 KB → OK (128,4). Stress ≤ 200 KB → **ikke opfyldt** for hele saven ved 60 hold (226,6 uden churn, 255,8 med churn; `ls` alene er under 200). 1 s tick-overhead ≤ 1 ms → OK, men ved 60 hold måles ~0,4 ms ekstra pr. tick (needsSync-løkken i `leagueSyncSlots`); i typiske saves er overhead ≈ 0.

**React-renders** (målt, web-render, ikke iPhone): screenshot-harnessen kørt med en midlertidig, ikke-committet kopi (`run-qa.mjs`, slettet bagefter) med `--no-minify`, en `__REACT_DEVTOOLS_GLOBAL_HOOK__`, der tæller renderede komponent-fibre pr. commit, og 10 s tomgang (spillet tikker 1/s):

| Skærm | Commits / 10 s | Renders af LeagueTable / ResultRow / DepartmentLeague / MatchdayHub / LeagueScreen / TeamScreen / Trophies | Re-render hvert sekund |
|---|---|---|---|
| Liga › Matchday (tidlig, mid, stor klub) | 10 | **0** | Hud, MatchdayPill, MatchdayRing (10 hver – tilsigtet) |
| Liga › Trophies | 10 | **0** | Hud, MatchdayPill |
| Squad › Youth / Academy (liga-kort, walkover, karrierer) | 10 | **0** | Hud, MatchdayPill |
| Holdside (Youth A, Senior, swap) | 10 | **0** | kun GameProvider, ShopSync |
| Klub med banner | 11–12 | – | Hud/MatchdayPill; Grounds-kortet 3 gange (banner vist/skjult, ikke pr. tick) |

Tabellerne re-renderer **ikke** på 1 s-tikket.

## 8. UI-sanity (trin 7)

Harness kørt to gange på den mergede gren (med probe og uden): 18/18 skærme, **0 page errors, 0 console errors/warnings**. Pixel-diff mod de committede PNG'er (`CLAUDE_REVIEW/league-system/screenshots-l1`): 0,00–0,18 % (ur/animation), bannerskud 0,01–0,06 % i kørslen uden probe. (I probe-kørslen var bannerne udløbet, før der blev taget billede – det skyldtes målingens 10 s ventetid, ikke en fejl.) Ingen nye PNG'er committet.

## 9. Fund og resterende problemer (efter alvor)

Ingen blokerende fejl fundet. Ingen regression i økonomi, saves, shop eller annonce-tælling.

**Medium**
1. **iPhone ikke målt.** Al ydelse er Node/web. FPS, hukommelse, AsyncStorage-skrivetid for 100–250 KB saves og VoiceOver er **ikke kørt**. Det skal ske før TestFlight-godkendelse.
2. **60-holds-save > 200 KB stressmål**: 255,8 KB med churn (226,6 KB uden). `ls` (168,7 KB) er under målet, men hele saven er ikke; careers står for 89,6 KB. Kun syntetisk (se 4) – men stressmålet er ikke nået.
3. **Interstitials udsættes, så længe Liga › Matchday er fokuseret** (`app/(tabs)/league.tsx:62` standard-view = `'matchday'`, `:69` `matchdaySummaryOpen`). En spiller, der står på Liga-fanen i tomgang, får aldrig et interstitial (tælleren venter, maks. 99). Det giver færre annoncer, ikke flere, så det er politik-konformt, men det er en ejerbeslutning om indtægt.

**Lav**
4. **"+ Balls" med absurd pris – ikke en motorfejl og ikke nåbar for spillere.** Årsag: `price()` (`game/engine.ts:424-429`) bruger eksponenten `balls/5 − 1` med `costGrowth` 1,35, og quick-chippen (`suggestions`, `game/engine.ts:760-764`) vælger den laveste kapacitet. Målt pris for næste køb, når kapaciteten er lig antal spillere: 100 sp. $899, 200 sp. $363 194, 300 sp. $1,47·10⁸, 625 sp. $4,35·10¹⁶, 925 sp. $2,9·10²⁴. Alle manager-sims (6 seeds × 333 t og 1000 t) flader ud på præcis 200 spillere og omkring 30 ungdomshold, så 40–60-holds-klubber (625–925 spillere) er **syntetiske og ikke nåbare** i den nuværende økonomi. `money()` (`context/GameContext.tsx:516`) har intet T/Qa-trin, så værdien vises som "$43501932.29B". Kosmetisk; kræver ingen rettelse før L1. Konsekvens: stresstests af 40–60 hold er rene sikkerhedsmarginer.
5. **Senior-mål tilskrives top-11 efter niveau** (`game/league/core.ts:438`, `deptPlayers(g,4).slice(0,11)`) – ikke de faktiske spillere i matchen. Karrierestatistik for seniorer er derfor en tilnærmelse.
6. **Development-kampe har ingen score** (kun `ls.dsm` + form); UI viser resultat og placering uden score.
7. **"Next ambition"-teksterne er duplikeret**: UI bruger `ambitionFor`/inline-tekster i `game/league/views.ts:752-758, 875, 907`, mens core har `teamAmbition` (`game/league/core.ts:631`). Formuleringerne afviger, fx "Finish in a promotion place…" mod "Win the group to reach…". De bør samles ét sted.
8. **Junk-elementer i `lsq` bevares** (nyt fund): `migrateLeagueOnLoad` normaliserer kun et `lsq`, der ikke er et array (`game/league/migrate.ts:305`). Et array som `[1, null]` beholdes i saven (målt), og `preserveLeagueCopies` (`game/savePersistence.ts:55`) kaster på `null.at`. Det fanges af try/catch, men senere gyldige karantænekopier i samme liste får så ikke deres storage-nøgle. Kan kun opstå i en håndredigeret eller ødelagt save; klubdata påvirkes ikke.
9. **Ydelse:** engine-check-simulationen er ~33 % langsommere (6,3 → 8,3 s), og den idle 1000-timers-kørsel med stor klub er 3,5× langsommere i Node (ligakampdage). Tick-overhead ~0,4 ms ved 60 hold. Alt er inden for budget, men iPhone er ikke verificeret.

## 10. Ikke kørt

- Fysisk iPhone/iPad (FPS, hukommelse, AsyncStorage-latens, VoiceOver, Dynamic Type).
- EAS/TestFlight-build, rigtig AdMob/RevenueCat (bevidst – må ikke røres).
- Android-build.
- Ægte React Native-render-tælling (kun react-native-web via harness).

## 11. Reproduktion

Scripts (ikke i repo): `/var/tmp/fci-qa/scripts/{build.mjs,common.ts,qa-migrate.ts,qa-reload.ts,econ.ts,perf.ts}`. Data og logs: `/var/tmp/fci-qa/{data,logs}`. Screenshots: `/var/tmp/fci-qa/shots`, `/var/tmp/fci-qa/shots2`. Byg: `node build.mjs <worktree> <script.ts> <out.mjs>`, kør fra `<worktree>/artifacts/club-empire`.
