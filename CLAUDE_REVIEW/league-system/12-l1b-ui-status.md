# 12 – L1-b UI-status (ungdomsliga-UI)

Branch: `claude/league-l1-ui` (bygget oven på `claude/league-l1-core`; core var uændret ved sidste fetch).
Intet er merget, ingen PR, ingen produktions-/config-ændringer, annoncefrekvensen er uændret.

## Hvad er bygget

| # | Krav | Status | Hvor |
|---|------|--------|------|
| 1 | League-kort på Squad › afdeling | Bygget: navy hero (liga · format · sæson, hold, spillere, runde), hold-fliser (placering, zone-pil, form, NEXT-ambition), walkover-kort med "Promote N ready from …", tabel (Seg ≤3 hold, ellers chips), minitabel ±vindue, NEXT-række med vindersandsynlighed, kompakt Development League-sektion | `components/DepartmentLeague.tsx`, `app/(tabs)/squad.tsx` |
| 2 | League-fanen som hub (Matchday \| Trophies) | Bygget: hero med kick-off-ring, overskrift, Senior-tabelknap, afdelingschips, resultater grupperet pr. afdeling, sammenklapning ≤12 rækker, pengefod (kun Senior) | `app/(tabs)/league.tsx`, `components/league.tsx` |
| 3 | Holdside `/team/[id]` | Bygget: header (liga/format/div/sæson, placering, point, form, styrke vs. divisionsgennemsnit, spillere, titler, NEXT AMBITION, walkover-alarm), Next up, Table \| Results \| History | `app/team/[id].tsx` |
| 4 | MatchBanner matchday-variant | Ét banner pr. matchday: W/D/L-bokse (eller én score), headline, konsekvens, kun Senior-penge, "All results ›" → hub på den matchday | `components/ui.tsx`, `context/GameContext.tsx` |
| 5 | HUD `MATCHDAY n · m:ss`, SENIOR XI-lås fjernet, kicker | Bygget. Før første hold: `LOCAL LEAGUE x/5`. Kicker: `DIV n` når Senior findes (kortet fra "SENIOR DIV n" pga. afkortning), ellers bedst placerede hold, fx `YOUTH A · DIV 7` | `components/ui.tsx`, `views.ts` |
| 6 | Promote-advarsel | "Youth B will have 6/8 players – next match is a walkover" ved promote-all og enkeltspiller | `app/(tabs)/squad.tsx` |
| 7 | Tidligt spil | Kun Children A: ingen chips/gruppering, enkelt resultat, minitabel + "Grow the matchday" | `app/(tabs)/league.tsx` |
| 8 | Tilgængelighed | Én VoiceOver-sætning pr. resultatrække, form-chips som ét element, 44 pt touch (chips 36 pt + hitSlop), kontrast AA (tabel nedenfor) | alle nye komponenter |
| 9 | Annoncer | Matchday-oversigt tæller som banner-synlig (udsætter interstitial, `matchdaySummaryOpen` → 'wait'); kun Senior-resultater tæller; adPolicy-check udvidet ("1 Senior + ≥12 youth ⇒ +1; ingen Senior ⇒ +0") | `components/adState.ts`, `components/adPolicy.ts`, `InterstitialPacer.tsx`, `game/adPolicy.check.ts` |

Klubfølelse (C-features, godkendt af ejer), bag `UI_EXTRAS` i `game/league/views.ts` (alle slået til):
- **C2 Next Ambition**: på hold-fliser og holdside (fx "Win the Youth League", "Promotion to Division 6").
- **C3 Matchday-headlines + rekorder**: headline-prioritet titel > CLUB FIRST > oprykning > rekord > Senior > største sejr; Record book på Trophies.
- **C5 CLUB FIRST + låste mål**: hver milepæl vises præcis én gang (på den matchday den skete); Club goals (Junior Double/Treble/Crown) vises låst/oplåst.
- **C6 Pengefri badges**: stiger for titler [1,5,25,100], oprykninger [1,10,50,200], kampe [100,1000,10000,50000], sæsoner [5,25,100,500].
- **C1 HOMEGROWN + karrierespor** og **C4 "Top Scorer of the Season"**: IKKE bygget – se åbne punkter.

Alle beregninger ligger i rene funktioner i `game/league/views.ts` (ingen skrivning til `g.ls`); UI-filerne er tynde.

## Beslutninger

- **Ruter via hold-id, aldrig bogstav (A2)**: bogstaver A/B/C kan omfordeles hver sæson; `/team/[id]` og historik bruger `ClubTeam.id`, bogstavet er kun label.
- **Sammenklapning**: en afdeling med >8 rækker foldes til bedste hold + nyhedsrækker (walkover/finale/debut) + summary-række ("Youth · 4 teams · 3W 1D"); hele listen ≤12 rækker selv med 60 hold eller 160 Development-hold (testet). Tryk folder ud.
- **Development League**: genkendes generisk (div 0-grupper eller `ClubTeam.t===1`), vises som kompakt, udfoldelig sektion; ingen zoner, tæller ikke i W/D/L-toppen. Klar til core-arbejdet, men core har endnu ikke landet Development League.
- **Forrige placering** rekonstrueres eksakt ved at re-simulere puljekampe med den tilstandsløse RNG (≥30 verificeret i check).
- **Banner**: kombineret matchday-banner kun når `ls.cal.md` stiger og der ikke samtidig er en Senior-sæsonbegivenhed; 6 s timeout. Penge kun for Senior.
- **Kicker**: `DIV n` (Senior) for at undgå "CLUB GROUNDS · SENIOR D…" på 390 pt.
- **Performance**: `memoBy` (enkelt-slot referencememo) så tick-opdateringer ikke genberegner liga-views; HUD-pill har én selector med `shallowEqual`. Check: results+hub+summary <5 ms, HUD <0,5 ms, memo rammer på tværs af ticks.
- **Kontrast**: `turfDark` fejlede på lyse flader (4,09/4,36) → ny `primaryEdge #12592F` for små grønne tekster/pile.

### Kontrast (WCAG, alle ≥4,5 for brødtekst)

| Forgrund / baggrund | Ratio |
|---|---|
| W-chip | 4,69 |
| D-chip | 5,94 |
| L-chip | 6,19 |
| turfDark / card | 4,79 |
| primaryEdge / turfSoft · goldSoft · card | 6,94 · 7,40 · 8,14 |
| destructive / card · coralSoft · goldSoft | 6,32 · 5,22 · 5,75 |
| mutedForeground / card · muted | 6,07 · 4,83 |
| primary / card | 5,19 |
| accent / secondary · navySoft | 9,73 · 7,40 |
| mint / secondary · navySoft | 10,81 · 8,23 |
| rose / secondary · navySoft | 8,41 · 6,40 |
| FFF8EC / navySoft | 11,51 |

## Verifikation

- `DATABASE_URL=postgres://postgres@localhost:5434/heliumdb pnpm test --require-db`: **33 PASS, 0 FAIL, 1 SKIP** (SKIP = `capture-office-baseline`, by design). Ny `check:league-ui-data`: 830 assertions.
- `npx expo export --platform ios` (CI=1, EXPO_OFFLINE=1): exit 0.
- `npx expo export --platform web` (CI=1, EXPO_OFFLINE=1): exit 0. Screenshot-harness/saves findes ikke i nogen af bundlerne (grep).

## Screenshots (web-renders, IKKE iOS-device-screenshots)

Mappe: `CLAUDE_REVIEW/league-system/screenshots-l1/` (hver også som `-full.png` i fuld højde; `index.json` med rute/note/konsolfejl – 0 fejl).
Lavet med et dev-only harness (`artifacts/club-empire/scripts/screenshot-harness/`, ikke en del af app-bundlen): et midlertidigt Expo-projekt re-eksporterer de rigtige skærme, renderes med react-native-web, Playwright 390×844 @2x, syntetiske saves (fiktive klubber) indlæst via localStorage. Fonte/skygger/safe-area kan afvige fra iOS.

| Fil | Indhold |
|---|---|
| 01-early-matchday-hub | Tidligt spil: kun Children A, minitabel, Grow the matchday |
| 02-early-club-hud | Club-fanen: HUD `MATCHDAY n · m:ss`, kicker `CHILDREN A · DIV 5` |
| 03-early-banner | Matchday-banner med ét resultat |
| 04-mid-matchday-hub | Midtspil (~10 t): resultater pr. afdeling, chips, W/D/L |
| 05-mid-matchday-banner | Ét banner pr. matchday: W/D/L, headline, Senior-penge |
| 06-mid-trophies | Trofæskab, Club goals, badges, Record book |
| 07-mid-department-youth | Squad › Youth: League-kort, tabeller, NEXT |
| 08-mid-team-youth-a | Holdside Youth A |
| 09-mid-team-senior | Holdside Senior |
| 10-walkover-department-youth | Walkover-kort (Youth B 6/8) + Promote-handling |
| 11-large-matchday-hub | Stor klub (63 hold i save): sammenklappet liste ≤12 rækker |
| 12-large-department-academy | Afdelingskort med mange hold |

Bemærk: i den store save spiller kun 13 hold (core: maks 3 ligahold pr. afdeling); de øvrige kommer først i spil når core lander Development League. Sammenklapning med 60/160 spillende hold er dækket i check, ikke i screenshot.

## Ikke testet

- Fysisk iPhone/iPad (kun web-render + iOS-export).
- VoiceOver i praksis, Dynamic Type/større tekst, reduceret bevægelse.
- FPS/jank på device (kun JS-tidsmålinger i check).

## Åbne punkter

1. **C1 HOMEGROWN + karrierespor** og **C4 "Top Scorer of the Season"** ("12 goals in 10 matches") kræver nye core-felter: core gemmer ingen målscorere og ingen spiller-karrierehistorik (hold/titler pr. spiller); alle rekrutter starter i Children, så "homegrown" er i dag trivielt sandt for alle. Skal designes i core (save-felter + migration) før UI.
2. **Development League + bogstav-omfordeling** er ikke landet i `claude/league-l1-core`; UI håndterer det generisk, men skal re-testes og screenshots (11/12) regenereres når core flytter sig.
3. Quick-chip "+ Balls" viser absurd pris i den store syntetiske save – eksisterende motoradfærd ved syntetiske facilitetstal, ikke ligarelateret.
4. Squad-afdelingens holdvisning bruger motorens `p.team`, mens ligaen allokerer "bedste spillere spiller" – kan opleves forskelligt; bør afstemmes.
5. Lange rekord-headlines afkortes med "…" i hero (2 linjer); fuld tekst står i Record book.
