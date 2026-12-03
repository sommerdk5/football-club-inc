# League UI screenshots (L1-b)

Web renders (react-native-web, Playwright, 390 x 844 pt @2x) of synthetic saves built by
`artifacts/club-empire/scripts/screenshot-harness/saves.ts` with the real engine and league core.
Not iOS device screenshots (fonts, blur and native tabs differ). Each PNG also has a tall
`-full.png` render of the whole scroll content. Regenerate:
`NODE_PATH=$(npm root -g) node artifacts/club-empire/scripts/screenshot-harness/run.mjs`.

| Screenshot | Route | What it shows | Errors |
|---|---|---|---|
| `01-early-matchday-hub.png` | `/league` | Early game: only Children A, no chips/grouping, Grow the matchday | 0 |
| `02-early-club-hud.png` | `/` | Club tab: HUD pill MATCHDAY n · m:ss, kicker CHILDREN A · DIV 5 | 0 |
| `03-early-banner.png` | `/` | Matchday banner with a single result | 0 |
| `04-mid-matchday-hub.png` | `/league` | Mid game (~10 h): all results, collapsed per department | 0 |
| `06-mid-trophies.png` | `/league?view=trophies` | Trophy cabinet + record book | 0 |
| `07-mid-department-youth.png` | `/squad?department=1` | Squad › Youth: League card, tables, next match | 0 |
| `08-mid-team-youth-a.png` | `/team/4` | Team page Youth A | 0 |
| `09-mid-team-senior.png` | `/team/13` | Team page Senior | 0 |
| `22-mid-team-view-player-card.png` | `/squad?department=1&view=team` | Team view: Talent opened from Youth, Talent A expanded, a player tapped: the card opens under the row (department follows) | 0 |
| `16-mid-squad-team-view.png` | `/squad?department=1&view=team` | Squad › Team view: overview, Youth A opened = the league allocation (starter/bench) with career lines | 0 |
| `05-mid-matchday-banner.png` | `/` | One banner per matchday: W/D/L, headline, consequence, Senior money only | 0 |
| `10-walkover-department-youth.png` | `/squad?department=1` | Walkover risk card on Squad › Youth (Youth B 6/8) | 0 |
| `11-large-matchday-hub.png` | `/league` | Large club (53 youth teams playing, 41 in the Development League, + Senior): collapsed list <= 12 rows | 0 |
| `12-large-department-academy.png` | `/squad?department=3` | Department card with many teams + Development League section | 0 |
| `17-large-hub-academy-expanded.png` | `/league` | Academy expanded (tap on its summary line), then its Development League row opened | 0 |
| `13-swap-team-page.png` | `/team/3` | Team page right after B became A (same id, "Was Youth B last season") | 0 |
| `14-swap-team-history.png` | `/team/3` | History tab: season changes listed with the reason | 0 |
| `15-career-player-rows.png` | `/squad?department=1` | Youth rows: HOMEGROWN chip + career trail (Children → Youth); older players say "Tracked from Youth" | 0 |
| `18-career-player-card.png` | `/squad?department=1` | Selected player: career trail per department, this season's goals | 0 |
| `20-overview-005-teams.png` | `/squad?department=1&view=team` | Team overview, 5 teams: departments collapsed except Youth (A–C + collapsed Development League) (extra renders in 5 s of ticks: dept-0 0, dept-1-open 0, dept-2 0, dept-3 0, dept-4 0) | 0 |
| `20-overview-020-teams.png` | `/squad?department=1&view=team` | Team overview, 20 teams: departments collapsed except Youth (A–C + collapsed Development League) (extra renders in 5 s of ticks: dept-0 0, dept-1-open 0, dept-2 0, dept-3 0, dept-4 0) | 0 |
| `20-overview-040-teams.png` | `/squad?department=1&view=team` | Team overview, 40 teams: departments collapsed except Youth (A–C + collapsed Development League) (extra renders in 5 s of ticks: dept-0 0, dept-1-open 0, dept-2 0, dept-3 0, dept-4 0) | 0 |
| `20-overview-060-teams.png` | `/squad?department=1&view=team` | Team overview, 60 teams: departments collapsed except Youth (A–C + collapsed Development League) (extra renders in 5 s of ticks: dept-0 0, dept-1-open 0, dept-2 0, dept-3 0, dept-4 0) | 0 |
| `20-overview-100-teams.png` | `/squad?department=1&view=team` | Team overview, 100 teams: departments collapsed except Youth (A–C + collapsed Development League) (extra renders in 5 s of ticks: dept-0 0, dept-1-open 0, dept-2 0, dept-3 0, dept-4 0) | 0 |
| `21-overview-100-dev-open.png` | `/squad?department=1&view=team` | 100 teams: Youth Development League opened (first 20, then "Show more") | 0 |
| `23-names-longest-team-page.png` | `/team/10` | Permanent names: longest full name in this club ("Hollyquay Academy Hedgehogs") on the team page at 390 pt, role chip + slot below | 0 |
| `23-names-department-tiles.png` | `/squad?department=3` | Permanent names on the department tiles (role chip + division above the name) | 0 |
| `24-dev-results-department.png` | `/squad?department=3` | Academy › Development League opened: every team with its latest score (core ls.dr), Dev chip | 0 |
| `25-dev-team-results.png` | `/team/43` | Development team page › Results: scores instead of form-only rows | 0 |
| `26-playoff-hub-season-end.png` | `/league` | Matchday hub on the matchday that ended Season 2: Ladder Playoff result card (challenger won 3–1) | 0 |
| `27-playoff-department.png` | `/squad?department=0` | Children department card: Ladder Playoff fixture (if the season ended now), Season 2 result, cooldown "can challenge again in 2 seasons" | 0 |
| `28-playoff-team-winner.png` | `/team/5` | Team page of the playoff winner (now a ladder team): result card, fixture if it is the lowest ladder team | 0 |
| `29-playoff-team-cooldown.png` | `/team/3` | Team page of the team that lost its ladder place: cooldown line in the header, playoff result | 0 |
| `29b-playoff-team-cooldown-history.png` | `/team/3` | Same team, History: honour "Lost the Ladder Playoff", season change with the reason | 0 |
| `30-blocked-honour-history.png` | `/team/1` | History tab: honour "Champions – promotion blocked" + the season change naming the team that took the place | 0 |
| `31-milestone-toast.png` | `/` | First matchday: one-time league milestone toast ("$5 added to your cash", no second "+$5" next to the HUD chip) above the matchday banner; non-blocking, no ad, banner timing unchanged | 0 |

Total: 36 screenshots, 0 page/console errors.
