# Review – runde 3, spor A2 (League/Squad) – `claude/r3-league-squad` @ `890afc9`

Reviewer: uafhængig reviewer (Claude), 6.12.2026. Status: **Uafhængigt gennemgået** (kode, headless checks og mutationer). Ikke testet på fysisk iPhone, og der er ikke lavet web-eksport/visuelt tjek.

## Verdikt: **GODKEND MED RETTELSER**

Der er ingen blockers. Alle ændrede render-stier er gatet bag de fire flag, og med flagene OFF er RC-grenen bevaret tekstuelt. Kodelæsningen viser ingen ændringer i motor, økonomi, save, trupper eller divisioner. L3 bruger motorens egen `retirementChance` og `config`, og en Monte Carlo-kørsel gennem den rigtige `endSeason`/`seasonCareers` bekræfter tallene. Merge mod integration `596f773` giver kun de forventede konflikter i flagfilerne, og den sammenflettede kodebase består hele suiten (se nedenfor). Rettelserne gælder primært testdækningen af gating og VoiceOver (fund 1). Resten er nits og spørgsmål til ejeren.

## Fund

### 1. should-fix: OFF-checks fanger ikke un-gating eller et fjernet fuldt navn til VoiceOver
- **Fil:** `artifacts/club-empire/game/league-squad-r3.check.ts:246-258` (sektion 6). Sektionen tjekker kun, at RC-strengene stadig *findes* i kilden. Den tjekker ikke, at grenen vælges af flaget.
- **Mutationer, der IKKE blev fanget af nogen check:**
  - M1: `app/(tabs)/league.tsx:98` `const simple = true`. Det F4-forenklede hero vises dermed altid i RC. Ingen af `league-squad-r3`, `flag-consumers`, `wp06-hooks`, `wp18-a11y`, `wp06b-design` eller `league-ui-data` fejler. `flag-consumers` består også, fordi `league.simplified` har andre forbrugere.
  - M7: `components/TeamOverview.tsx:102` `const nameFit = true`. Ikke fanget.
  - M4: `components/DepartmentLeague.tsx:141`, hvor `a11yLabels={tabs.map((t) => t.full)}` fjernes. VoiceOver læser så kun "A · Div 3" og ikke holdets fulde navn. Ikke fanget.
- **Fejlscenarie:** en senere sammenfletning eller refaktorering lader en sti stå ugatet, og RC-paritet med flag OFF brydes stille. Eller VoiceOver mister det fulde navn, som TF-A-06 lover.
- **Forslag:**
  - Assert at hver flaglæsning i de berørte filer er præcis `useFeatureFlag('<flag>')`, fx regex på `const (simple|nameFit|collapse|agesOn) = useFeatureFlag\('…'\)` med det forventede antal pr. fil.
  - Assert `a11yLabels={tabs.map((t) => t.full)}` og `a11y: tabs[i].full`.
  - Assert at chip-labelen bruger `${q.label}` (M3 blev kun fanget tilfældigt af `wp06b-design`, "quick chips: exact amount for VoiceOver").
  - Bedre: en lille render-test med react-test-renderer, der renderer med flag OFF og ON.

### 2. nit (A1-grænseflade): HUD-chips kan nu blive 2 linjer høje; A1's geometrimodel antager 44 pt
- **Fil:** `components/ui.tsx` QuickChips. Efter merge ligger A2's linjer i A1's `QuickChips`, ca. linje 252-262 i det sammenflettede træ. Se også `components/nameFit.ts:46-56` (`chipTitleFit` → `lines: 2`) og A1's `components/hudShell.ts` `HUD_V.quick = 44`.
- **Fejlscenarie:** med `ui.nameFit` ON og Dynamic Type 1,3× ombrydes fx "Train V. Thomsen" (≈150 pt ved 15,6 pt mod `maxWidth` 130) til 2 linjer. Chippen bliver ≈56 pt høj, og Club-headeren vokser tilsvarende.
  - Det overlapper ikke noget: quick-rækken er sidste header-række, og `hudSlots` bruges kun i checks.
  - Men A1's model og check (`hud-unified`) beskriver ikke længere den reelle højde.
- **Forslag:** enten `HUD_V.quick` som maks. (2-linjers chip) når `ui.nameFit` er ON, eller en note i A1's model. Koordinér med A1.

### 3. nit / spørgsmål til ejeren: det forenklede hero fjerner "MATCHDAY N" og seniorsæsonen
- **Fil:** `app/(tabs)/league.tsx:145-146`.
- **Hvad sker der:**
  - Med `calendar.clubCalendar` ON er kickeren kun `hubSeasonLabels`. "MATCHDAY N" er væk, også fra VoiceOver-labelen, fordi `kicker.a11y('', …)` får tomt præfiks.
  - Med `calendar.clubCalendar` OFF falder "SEASON N" bort.
  - Ringen viser nedtælling, ikke matchday-nummeret.
- **Forslag:** bekræft med ejeren, at matchday-nummeret må forsvinde fra League-heroet. Ellers så behold `MATCHDAY ${nextMd} · ` som præfiks; `useSeasonKicker` falder selv tilbage til den korte form.

### 4. nit (a11y): udfoldet Youth-boks mister heading-rolle og sæson/runde for VoiceOver
- **Fil:** `components/DepartmentLeague.tsx:95-100` (og `:69`).
- **Fejlscenarie:** med `squad.youthCollapse` ON og boksen åben pakkes `heroHead` ind i en Pressable med `accessibilityRole="button"`. Så forsvinder `accessibilityRole="header"` på "N teams · M players" fra rotorens overskriftsnavigation. Labelen ("Local League, 4 teams, 23 players") mangler også format, sæson og runde, som kickeren ellers leverer.
- **Forslag:**
  - Læg kicker-a11y og runden ind i labelen.
  - Eller gør kun chevronen og titelrækken til knap (≥ 44 pt), og lad headeren stå som header.

### 5. nit (a11y): "≈" i VoiceOver-labelen på aldersprofilen
- **Fil:** `components/squadView/AgeProfileCard.tsx:24` (`ageSummary` → `expectedText` med "≈").
- **Fejlscenarie:** VoiceOver læser "almost equal to 4". `rowA11y` bruger allerede "about".
- **Forslag:** en a11y-variant af summary med "about".

### 6. nit (UI): FitSeg i scroll-tilstand scroller ikke den valgte fane frem
- **Fil:** `components/squadView/FitSeg.tsx:20-36`.
- **Fejlscenarie:** ved 320 pt og 1,3× bliver afdelingsfanerne vist i scroll-tilstand. Åbnes Squad med `department=4` (knappen "Open squad" på holdsiden), står den valgte "Senior"-fane uden for skærmen.
- **Forslag:** `onLayout` på den valgte fane plus `scrollTo`. Alternativt start-offset mod slutningen ved `value === options.at(-1)`.

### 7. nit: kort stack-titel for Development-hold
- **Fil:** `app/team/[id].tsx:39`.
- **Hvad sker der:** med `ui.nameFit` ON får Dev-hold kun afdelingsnavnet ("Youth") som titel, så flere Dev-hold kan ikke skelnes i navigationsheaderen. Kortet nedenfor viser dog fuldt navn.
- **Forslag:** "Youth · Dev" eller holdets korte navn.

### 8. nit (dok.): `CLAUDE_REVIEW/impl/runde3/flag-effekt.md` nævner ikke de 4 nye flag
Det gælder også de øvrige runde 3-spor; det er E's/koordinatorens dokument. `flag-consumers` består med disse forbrugere:
- `league.simplified`: 7 forbrugere
- `squad.youthCollapse`: 1
- `ui.nameFit`: 7
- `squad.ageProfile`: 1

**Forslag:** tilføj fire linjer ved integration.

## Verificeret uden fund
- **Hårde rammer:**
  - `git diff b37ec03...890afc9` rører ingen motor-, økonomi-, save- eller trupfiler. I `game/` er kun `contracts/flagRegistry.ts`, `contracts/flagBuildPolicy.js` og den nye check ændret.
  - Ingen nye savefelter: åben/lukket-tilstand ligger i modul-hukommelse (`youthSummary.ts` Map, `AgeProfileCard.tsx` `let openInSession`).
- **Gating:** alle ændringer i `league.tsx`, `components/league.tsx`, `DepartmentLeague.tsx`, `squad.tsx`, `team/[id].tsx`, `TeamOverview.tsx` og `ui.tsx` er betinget af de fire flag. RC-grenene er bevaret ordret; hub-grenen er kun genindrykket.
  - De eneste ubetingede tilføjelser er hooks (`useWindowDimensions`, `useState`), som står før tidlige `return`, og beregningen af `tabs`, som er ren.
  - `PlayoffLines` har samme hook-rækkefølge før `if (simple) return`.
- **E:** `hooks/useSeasonKicker.ts` er uændret. RC-kaldene med `kicker.a11y/text` er uændrede, og det tomme præfiks i ON-grenen virker med `pickSeasonKicker`.
- **A1:**
  - `git merge-tree` mod `596f773` auto-merger `ui.tsx`. A2's chip-linjer lander korrekt i A1's nye `QuickChips` med `nameFit` og `fontScale` i samme komponent.
  - `hud-unified` (497 assertions), `club-dock`, `header-fit` og `wp06b-design` består i det sammenflettede træ.
- **L3 spejler motoren:**
  - `seasonCareers` (engine.ts:389-401): annoncerede seniorer forlader klubben; resten bliver ældet med +1 og annoncerer med `retirementChance(age+1)`.
  - `leaveProbability` = 1 − Π_{j=1..k−1}(1 − chance(age+j)), og annoncerede = 1. Det er korrekt.
  - Konstanter kopieres ikke: `retirementChance`, `seniorAge`, `config.retirementFromAge` og `config.retirementRisk` læses fra motoren.
  - "certain" er kun q ≥ 1, dvs. annonceret eller et chance-1-alder nås. Det er eksakt, fordi produktet indeholder (1−1)=0.
  - Teksten "Expected = average … the real number can differ" er ærlig.
  - Monte Carlo i checken: 30 kørsler × 3 snapshots gennem den rigtige motor. Min ≥ certain, max ≤ possible og middel ≈ expected.
- **Flagregistrering:** de 4 flag er konsistente i `flagRegistry.ts` (append, `owner` R3-A2, `serverMayDisable`, TF2), `flagBuildPolicy.js` (append), WP04-tabellen og begge `eas.json`-lister (append sidst). Hvert flag har en levende forbruger (`flag-consumers` PASS).
- **UI ved kodelæsning:**
  - Trykflader på 44 pt: InfoNote, youth-header (collapsed), age-profile-header og playoff-linjer.
  - FitSeg har samme geometri som RC `Seg` (8 pt padding + hitSlop 6).
  - Navne-tekster har 1,3×-loft (`NAME_SCALE_CAP`, `SEG_MAX_SCALE`) og er mindst 12 pt (`TEXT_FLOOR`).
  - Kolonnen på 54 pt passer "S999" ved 14 × 1,3.
  - "COOLDOWN"-ordbruddet er væk (labels står på egen linje).
  - VoiceOver: fuldt navn i chip-label, tabel-faner (`a11yLabels`) og `youthSummary.a11y`. Fold-tilstand annonceres via `accessibilityState.expanded` og skiftende hint.
  - Ingen fold-animation, så Reduce Motion er ikke relevant.

## Kommandoer og resultater
Worktree: `git worktree add /home/user/fci-rev-a2 890afc9`, derefter `pnpm install --frozen-lockfile --prefer-offline` (rc 0).

1. **Gren:** `node scripts/run-checks.mjs --skip-shop` i `/home/user/fci-rev-a2` @ 890afc9, log `review-a2/full-890afc9.log`
   → **Summary: 83 passed, 0 failed, 1 skipped**
   - SKIP: `check:capture-office-baseline`, som er udelukket af design.
   - 1 PENDING: save-roundtrip [awaits TF1], ikke talt som bestået.
   - `league-squad-r3`: 895 checks ok. `flag-consumers`: 77 assertions.
2. **Merge-konflikter:** `git merge-tree --write-tree --name-only origin/claude/next-integration 890afc9` (read-only) → konflikter KUN i:
   - `wp04-config-api.md`
   - `eas.json`
   - `flagBuildPolicy.js`
   - `flagRegistry.ts`

   `ui.tsx` auto-merger.
3. **Sammenflettet træ:** `git archive <merge-tree>` udpakket til `review-a2/merged/`. Flagfilerne er løst som union (integration først, A2 sidst), og `node_modules` er symlinket fra reviewer-worktreen. Derefter `node scripts/run-checks.mjs --skip-shop`, log `review-a2/full-merged-596f773+890afc9.log`
   → **Summary: 86 passed, 1 failed, 1 skipped**
   - Den ene FAIL er `signing-secrets-guard`: `git ls-files` fejler, fordi den udpakkede mappe ikke er et git-repo. Det er et miljøartefakt; den består på grenen i kørsel 1.
   - `league-squad-r3`: 895 ok. `hud-unified`: 497. `flag-consumers`: 91. `contracts-flags`: 861. Alle PASS.
4. **Mutationer** (`review-a2/mut/`; hver fil blev gendannet med `git checkout --`, og `git status` var ren bagefter):

| # | Mutation | Fanget? |
|---|---|---|
| M1 | `league.tsx` hub `simple = true` (un-gate F4) | **Nej** (`league-squad-r3`, `flag-consumers`, `wp06-hooks`, `wp18-a11y`, `wp06b-design`, `league-ui-data` består) |
| M2 | L3 off-by-one (`j <= k`) | Ja, `league-squad-r3` ("within 1: announced only") |
| M3 | HUD-chip VO-label = kort navn | Ja, men kun af `wp06b-design` ("quick chips: exact amount for VoiceOver"), ikke af A2's check |
| M4 | fjern `a11yLabels` (fuldt navn) på tabelfaner | **Nej** |
| M5 | `squad.youthCollapse` un-gatet (`collapse = true`) | Ja, `flag-consumers` (ingen levende forbruger) |
| M6 | L3 "certain" ved q ≥ 0.5 | Ja, `league-squad-r3` ("within 5: 7 certain, 9 possible") |
| M7 | `TeamOverview` `nameFit = true` | **Nej** |

Ikke udført: web-eksport/visuelt tjek ved 320/390 (valgfrit) og test på fysisk iPhone.
