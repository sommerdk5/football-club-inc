# Plan 01 – Historiefunktioner: funktionelle specifikationer for "din egen fodboldhistorie"

**Rolle:** Lead product designer · **Gren:** `claude/next-gen-design` · **Dato:** 2026-12-04
**Grundlag:** `00-BRIEF.md`, `00-SAMLET-RAPPORT.md`, specialistrapport 01, 03, 04, 05, 09 og 10 (især 10 §3, 03 F1/F2/F7, 04 F3b/F8, 09 F3), samt kodelæsning af RC 1.2.0.
**Kodebasis:** Alle kodehenvisninger er relative til `/home/user/fci-rc120/artifacts/club-empire/`. Worktreen står på `390eac2`, og `git diff d33e6e6` viser ingen ændringer i `game/`, `app/`, `components/` og `context/`. Koden er altså RC-head `d33e6e6`.
**Status:** Kun design. Ingen app-kode, økonomi eller saves er ændret. Ingen builds. Prototyperne er HTML/PNG i `plan/prototypes/`.

**Mærkning:** **[G]** = Gennemført (kodelæst med fil:linje, eller renderet) · **[A]** = Antagelse · **[R]** = Anbefaling.

> **Ejerens nye ledetråd:** *"Spilleren skal ikke bare opbygge en fodboldklub. Spilleren skal skabe sin egen fodboldhistorie."*
> Eksisterende principper: *Nemt at spille. Svært at optimere. Kompleksitet bagved. Simplicitet foran. Betaling skal give et forspring – ikke garantere succes.*
> Bekræftede fravalg: ingen lootboxes, ingen abonnementer, ingen prestige-reset, ingen serverranglister nu, ingen øget reklamefrekvens.

---

## 0. Resumé

Spillet *gemmer* allerede en fodboldhistorie, men *fortæller* den ikke [G]. L1 gemmer 300 navngivne tidligere spillere (`ls.alu`, `game/league/types.ts:190`, loft i `game/league/config.ts:134`), karrierer pr. afdeling (`ls.car`, `types.ts:188`), et permanent trofæarkiv (`ls.arc`, `types.ts:143-149`), rekorder (`ls.rec`, `types.ts:175`), topscorere (`ls.tsc`, `types.ts:194`) og klubbens "første gang"-øjeblikke (`ls.ms`, `types.ts:178`). Ingen skærm i `app/` eller `components/` læser `ls.alu` [G, grep].

Planen her specificerer seks funktioner. De fem første kan bygges i **M1 uden én eneste save-ændring og uden økonomiændring**:

| # | Funktion | Hjem (04's IA) | Første milepæl | Save-ændring i første milepæl | Økonomi | Størrelse |
|---|---|---|---|---|---|---|
| 1 | **Siden sidst** (Welcome back 2.0) | Club, øverst (erstatter `app/(tabs)/index.tsx:76-88`) | M1 | Ingen. Én valgfri lokal UI-nøgle *uden for* savet (§2.5) | Ingen | **S** |
| 2 | **Klubbogen** (krønike i kapitler) | More → "Club Book" (senere fanen "Klub") | M1 | Ingen | Ingen | **M** |
| 3 | **Legendernes mur** | Klubbog › Legends + link fra Squad | M1 | Ingen (fase B "Induct" = `LS_REV` 2, ejerbeslutning) | Ingen | **S–M** |
| 4 | **Sæsonmål** | Club-kort under handlingerne (04's "I dag") + League › Matchday | M1 | Ingen | Ingen i M1. Belønning = ejerbeslutning (§5.6) | **S–M** |
| 5 | **Rekorder** | Klubbog › Records (League › Trophies beholder teaser) | M1 (afledt) + M5 (`rec`) | Ingen i M1. M5: ny `rec`-sektion | Ingen | **S** (M1) / **M** (M5) |
| 6 | **Delbart sæsonkort** (9:16) | Sæsonslut-banner "Share ›", Klubbog › Seasons | M4 | Ingen. Nye native afhængigheder | Ingen, ingen belønning for deling | **M** |

**Vigtigste designbeslutninger [R]:**
1. **Alt er afledt og deterministisk.** Én ren motor (`game/story/*`) beregnes memoiseret ved fokus og bruger aldrig `g.rng`. Tekstskabeloner vælges med `identityHash` (`game/playerIdentity.ts:12`).
2. **Ærlighed over drama.** Kampe spilles ikke offline (`game/engine.ts:641`). "Siden sidst" må derfor aldrig sige "mens du var væk vandt …". Data, der er skåret af et loft, mærkes ("Last 120 seasons"), og spillere med ukendt fortid mærkes "Tracked from …", som L1 allerede gør (`game/league/views.ts:1132`).
3. **Fortællingen hænger på spillere og afdelinger, ikke på holdbogstaver.** Bogstaver skifter ofte under merit-reglen (10 §1 pkt. 4).
4. **Ingen penge.** Ingen funktion giver cash i M1. Det følger badges' eksisterende linje: "Badges are for pride only: no cash, no ads." (`app/(tabs)/league.tsx:284`).

**Visuelle prototyper (renderet med Playwright, 390×844 @2x og 1080×1920):**

| Fil | Viser |
|---|---|
| `prototypes/01-siden-sidst.png` | Siden sidst-kortet efter en nat med netto ≈ $0 |
| `prototypes/01b-siden-sidst-comeback.png` | Comeback-varianten efter ≥ 3 dages fravær |
| `prototypes/02-klubbog-kapitel.png` | Klubbogens kapitelside |
| `prototypes/03-legendernes-mur.png` | Legendernes mur (top 10) |
| `prototypes/04-saesonmaal.png` | Sæsonmål-panelet på Club |
| `prototypes/05-rekorder.png` | Rekorder (Senior-segment med herkomst-mærker) |
| `prototypes/06-saesonkort.png` | Delbart sæsonkort 9:16 (1080×1920) |

Hver PNG har sin HTML-kilde ved siden af. HTML-filerne er selvstændige og bruger appens farver fra `constants/colors.ts` ("Floodlit Saturday"), skrifttypen Inter (`components/ui.tsx:15-20`), Card-, Btn- og Seg-stilen fra `components/ui.tsx:282-375` og afdelingsfarverne `DEPT_COLORS` fra `components/Grounds.tsx:22`. Alle klub- og spillernavne er syntetiske. Modstandernavnene er fra spillets egen fiktive pulje (`game/league/clubs.ts`).

---

## 1. Fælles fundament

### 1.1 Princip-tjek for hele pakken

| Princip | Hvordan pakken opfylder det |
|---|---|
| **"Skab din egen fodboldhistorie"** | Historien er 100 % *spillerens*. Den bygges af hans egne oprykninger, egne hjemmeavlede spillere og egne rekorder. Intet er scriptet. Kapitler og legender opstår af det, der faktisk skete. |
| **Nemt at spille** | Intet nyt at styre. Alt er læsning. Det eneste nye tryk er "Share" og navigation. |
| **Svært at optimere** | Legendescore, kapitler og rekorder belønner ikke én strategi. Der er ingen bonus at jagte, så der opstår ingen dominerende strategi. Sæsonmål viser konsekvens og status, aldrig "bedste valg" (04 F5-princippet). |
| **Kompleksitet bagved, simplicitet foran** | Kapitelmotor, kalenderafstemning og herkomst-mærker ligger bagved. Foran: én overskrift, 2–3 linjer og én knap. |
| **Betaling = forspring, ikke succes** | Intet kan købes. Club Cash rører ikke historien. En betalende spiller får samme bog. Delekort viser intet om køb. |
| **Fravalg** | Ingen lootbox, intet abonnement, ingen reset, ingen server og ingen ekstra reklamer. Siden sidst og fejringer er reklamefri zoner (§2.7). |

### 1.2 Dataopgørelse: hvad findes i dag [G]

| Data | Kilde (fil:linje) | Levetid / loft | Bruges af |
|---|---|---|---|
| Klubidentitet `club: { name, shortName, primary, secondary, crest }` | `game/engine.ts:56` | Permanent | Alle (header, delekort) |
| Seniorsæsoner `SeasonRecord { season, division, position, promoted, relegated, prize }` | `game/engine.ts:44`, push `:609` | **Ring 120 sæsoner** (`:610`) | Klubbog, rekorder, sæsonkort |
| Senior: nuværende tabel, runde, division, `best` | `game/engine.ts:45-47`, `sortTable` `:166` | Løbende | Sæsonmål, Siden sidst |
| Kampreferater `MatchReport` (gf/ga, attendance, net, season) | `game/engine.ts:34-43`, push `:592` | **Ring 12** (`:593`) = præcis én sæson ved sæsonslut (`matchesPerSeason: 12`, `game/config.ts:53`) | Sæsonkort (W-D-L, publikumsrekord) |
| Hændelser `GameEvent` (fx "X retired") | `game/engine.ts:52`, `addEvent` `:121` | **Ring 30** (`:123`) | Sæsonkort (afsked) |
| Spiller `retiring`-flag (annonceret pension) | `game/engine.ts:22`, sat `:389-391` | Løbende | Siden sidst ("Farewell season"), Legender |
| Offline-opgørelse (seconds, amount, income, expenses, recruited, waived, clockChanged, discarded) | `reconcile` `game/engine.ts:702-727`; `OfflineSummary` `:728` | Kun i UI-state | Siden sidst |
| Trofæarkiv `ls.arc.tro` (team, kind, dept, div, count, first, last) | `types.ts:135`, `:143-149`; Senior spejles i `core.ts:171-172` | **Permanent** | Klubbog, rekorder |
| Bedste placering pr. afdeling `ls.arc.best` | `types.ts:140`, `archive.ts:44-47`, Senior `core.ts:174` | **Permanent** | Rekorder |
| Ungdomsrekorder pr. afdeling `ls.rec[0..3]` (bigWin, bigLoss, winStreak, unbeaten, seasonPts, seasonGoals, scorer) | `types.ts:119-131`, `:175`; sat i `archive.ts:77-83`, `:107-115`, `careers.ts:126-130` | **Permanent**, kun ungdom (d < 4) | Rekorder, sæsonmål |
| Holdets totaler `ttl` [titler, oprykninger, nedrykninger], `stk`, `tot`, `hist` (40), `top` (3) | `types.ts:74-87`, `config.ts:128`, `:146` | ttl/stk/tot permanente; hist ring 40 | Rekorder (Senior-holdets `ttl` er permanent, `core.ts:171-173`) |
| CLUB FIRSTs `ls.ms` (id → kampdag) | `types.ts:178`, `archive.ts:50-54` | **Permanent**, vokser kun | Klubbog (kapitelankre) |
| Karrierer `ls.car` (id, navn, nationalitet, `k`, `o`, peak, stints) | `types.ts:228-245`, `careers.ts:48-75` | Nuværende spillere | Legender, kapitler |
| Tidligere spillere `ls.alu` (navn, sæson fra–til, `k`, peak, path mask, kampe, mål, seniorkampe, seniormål, `o`) | `types.ts:250`, `careers.ts:29-41` | **Ring 300** (`config.ts:134`), de bedste beholdes (`alumnusScore`, `careers.ts:24-27`) | Legender |
| Aggregat for udskiftede tidligere spillere `ls.alg` [antal, kampe, mål] | `types.ts:192`, `careers.ts:38-39` | Permanent | Legender ("…and 1,734 others") |
| Sæsonens topscorer `ls.tsc` (sæson, dept, id, mål, kampe, hold, navn) | `types.ts:255`, `careers.ts:121-131` | **Ring 200** (`config.ts:136`), delt mellem 5 afdelinger | Legender, rekorder, sæsonkort |
| Sæsonbegivenheder `ls.sev`, playoffs `ls.po` | `types.ts:196-198`, `:266` | Ring 120 / 40 (`config.ts:138-140`) | Klubbog (én linje pr. sæson) |
| Ambition pr. hold ("Win the group to reach Division 3") | `teamAmbition` `core.ts:761-783`; i views `views.ts:846` | Afledt | Sæsonmål |
| Topscorer-ræs | `topScorerRace` `views.ts:1156` | Afledt | Sæsonmål |
| Junior Double/Treble/Crown og badges | `views.ts:1069-1083` | Afledt | Rekorder/Klubbog |
| Gamle saves: `leagueFromOldSave` (`cm = -1`), `o = 1` på alle førligaspillere | `milestones.ts:29-31`, `careers.ts:49,59` | Permanent | Ærlige "Before the book"-kapitler |
| Frosset `ls` (nyere revision) læses ikke | `migrate.ts:331`, `usableLeague` `views.ts:42` | — | Alle: fald tilbage til senior-only |

### 1.3 Faldgruber i data, som specifikationen skal håndtere [G]

1. **To kalendere.** Ungdom tæller i `ls.cal.season` (`types.ts:151-161`). Senior tæller i `g.league.season`. Karrierer og alumner gemmer *ungdomssæsoner*, også for seniorstints (`careers.ts:31`, `:58`, `:67`). `ls.tsc` gemmer seniorsæsonen for afdeling 4 (`types.ts:252-254`). En ungdomssæson er 10 runder (`rounds()`, `config.ts:162`, `teamsPerGroup: 6`, `:22`). En seniorsæson er 12 kampe. Når Senior spiller, er hver seniorkamp én fælles kampdag (`hook.ts:39-45`), så kalenderne glider fra hinanden. Der findes ingen gemt afbildning fra seniorsæson til kampdag.
   → **Afstemning uden nye felter [R]:** `ls.tsc` er en kronologisk ring (`pushRing`, `archive.ts:19-22`). Senior-linjer skubbes ved seniorsæsonslut (`core.ts:175`) og ungdomslinjer ved ungdomssæsonslut. Ungdomslinjerne mellem to Senior-linjer er altså de ungdomssæsoner, der sluttede i den seniorsæson. Hjælperen `seniorSeasonWindow(ls, s)` bruger det. Den fejler ærligt (giver `null`), hvis en sæson er uden seniormål, eller hvis ringen er rullet. UI'et viser så ungdomsdelen med egne sæsonnumre.
   **Fund [G]:** Eksisterende UI viser *begge* kalendere som "S…". Trofæskabet bruger `S${first}–S${last}` for både ungdom og Senior (`views.ts:1027`). Klubbogen foreslår "Season 44" for Senior og "Youth season 31" (kort: "Y31"), hvor begge optræder samtidig. Det er en UX-beslutning (§9, B4).
2. **120-sæsoners loftet.** `g.league.history` beskæres til 120 (`engine.ts:610`). Trofæer, bedste placering og Senior-holdets `ttl` er permanente. Afledte seniorrekorder (fx "hurtigste vej til Div 1") er det ikke.
   → Herkomst-mærke "LAST 120 SEASONS", kun vist når ringen faktisk er beskåret (`history[0].season > 1`).
   **Fund [G]:** `trophyCabinet` tæller seniorkampe som `history.length × matchesPerSeason + round` (`views.ts:1037`). Efter 120 sæsoner tæller den derfor for lavt. Den korrekte afledning er `(g.league.season − 1) × matchesPerSeason + g.league.round`. Det er en lille rettelse i views og ingen save-ændring.
3. **Senior har ingen rekorder i `ls`.** `ls.rec` gælder kun ungdom (`archive.ts:77`, `:108`). Senior-sæsoner spejles med `noResults` uden W/D/L (`core.ts:167-170`). Publikumsrekord, største seniorsejr og seniorstime findes kun i de seneste 12 referater.
   → M1 viser **ikke** sådanne rekorder (en "rekord" over 12 kampe ville være vildledende). De kommer i M5 med `rec`-sektionen (00 K7).
4. **Alumner har ingen afgangsårsag.** `Alumnus` skelner ikke mellem pensioneret, solgt og løsladt (`types.ts:247-250`, `careers.ts:73`). Teksten skal derfor være "Former player · Y12–Y41", aldrig "retired", medmindre en `GameEvent` "X retired" (`engine.ts:384`) stadig ligger i ringen.
5. **Alumner har ingen hold pr. stint.** Kun path mask (`types.ts:249`). Legendescoren kan derfor ikke krydse trofæer for tidligere spillere (10 §3.4's led "+20 · trofæer" udgår, §4.2).
6. **1.1.0-migrerede saves:** Ligaen oprettes med `cm = -1` (`migrate.ts:328`, `core.ts:792-809`). Alle eksisterende spillere får `o = 1` (`careers.ts:49`, `:59`), og `syncSenior` spejler op til 120 seniorsæsoner ind i arkivet (`core.ts:166-177`).
   → Ingen er "homegrown" fra start, ungdomsdetaljer før ligaen findes ikke, og ms-milepæle er badges uden "first"-øjeblik (`views.ts:575-578`). Kapitel 1 hedder ærligt "Before the Club Book".
7. **Frosset eller karantæneret `ls`:** `usableLeague` returnerer `null` (`views.ts:42`). Efter karantæne geninitialiseres `ls`, og milepæle reddes (`migrate.ts:344`).
   → Klubbogen falder tilbage til senior-only fra `g.league.history`, med linjen "Youth history is not available on this device version."

### 1.4 Fælles motor [R]

Én mappe `game/story/` med rene funktioner, memoiseret med det eksisterende `memoBy` (`views.ts:64-75`), der nøgler på referencer (`g.ls`, `g.league.history`, `g.league.reports`, `g.players`, `g.club`):

| Funktion | Output | Bruges af |
|---|---|---|
| `seniorSeasonWindow(ls, s)` | ungdomssæsoner afsluttet i seniorsæson `s`, eller `null` | 2, 4, 6 |
| `chronicle(g)` | `{ chapters: Chapter[]; seasons: SeasonLine[] }` | 2, 6 |
| `legends(g)` | `Legend[]` (top 10 + aggregat) | 1, 2, 3, 6 |
| `clubRecords(g)` | `{ club, senior, youth, players }` med herkomst | 4, 5 |
| `seasonGoals(g)` | ≤ 3 mål + status + seneste sæsonopgørelse | 1, 4 |
| `sinceLast(g, summary, seen?)` | overskrift, ≤ 3 historier, 1 handling | 1 |
| `seasonCard(g, season)` | datamodel for kortet | 6 |

**Faste regler [R]:**
- Ingen funktion skriver til `g`. Ingen bruger `g.rng` eller `Math.random`. Skabelonvalg sker med `identityHash(\`${ls.seed}:chap:${start}\`)`.
- Beregning kun når en skærm er i fokus (`PauseWhenBlurred`-mønstret, `app/(tabs)/index.tsx:18`), aldrig pr. tick.
- Budget: < 2 ms på en 1.000-timers-save (samme metode som `league-budget.check.ts`) [A: skal måles].
- Tekster på engelsk, som UI'et i øvrigt.

### 1.5 Hvad kræver save-ændringer? (oversigt)

| Milepæl | Ændring | Type |
|---|---|---|
| **M1** | Ingen felter i `Game` eller `ls`. **Byte-identisk save** efter load → spil → gem | — |
| M1 (valgfrit, §2.5) | Lokal nøgle `club-empire/story/seen/v1` i AsyncStorage, *uden for* savet (samme mønster som `ONBOARD_KEY`, `context/GameContext.tsx:22`, og `PACING_KEY`, `components/adState.ts:5`) | UI-tilstand, ikke save |
| M4 | Nye native afhængigheder `react-native-view-shot` og `expo-sharing`, nyt binært build. Muligvis `NSPhotoLibraryAddUsageDescription` (§7.9) | Build, ikke save |
| M5 | `rec`-sektion (seniorrekorder siden stiftelse, backfill fra history). Evt. sæsonmåls-ring. Evt. `ls.hof` (fase B, `LS_REV` 1 → 2 via `LS_MIGRATIONS`, `migrate.ts:40`) | **Save-ændring, ejergodkendelse** |

### 1.6 Placering i informationsarkitekturen (konsistent med 04 F3)

```
Club (index)      Siden sidst-kort øverst · Sæsonmål-kort ("I dag") under handlingerne
Squad             Spillerkort: "Legend #3"-chip · link "Legends Wall ›"
League            Matchday: sæsonmål-chip i resultatkortet · Trophies: uændret + "Open Club Book ›"
                  · Sæsonslut-banner: "Share season ›"
Business          uændret
More (→ "Klub")   ★ Club Book (øverst): Chapters | Legends | Records | Seasons
                  · Club identity · Milestones (→ "Badges") · indstillinger · Danger zone
```
- Club Book er en stack-skærm `app/club-book.tsx` med `Seg`-faner (`components/ui.tsx:349-361`), samme mønster som `/team/[id]` (04: "ét mønster at lære").
- **Ingen ny fane** (04 §2 pkt. 2). Omdøbning af More → "Klub" er 04's F3 og ikke en forudsætning.

---

## 2. Siden sidst (Welcome back 2.0)

![Siden sidst](prototypes/01-siden-sidst.png) ![Comeback](prototypes/01b-siden-sidst-comeback.png)

### 2.1 Formål og princip
Den første skærm ved hver hjemkomst er i dag et regnestykke på op til 7 linjer (`app/(tabs)/index.tsx:76-88`). Efter en nat i midterørkenen viser det "$0" (03 §1.3 pkt. 2: 12 af 37 casual-dage med netto ≤ $0/min [G, simulering]). Siden sidst gør hjemkomsten til et **kapitel i historien**: hvor vi slap, hvad der står på spil, og hvem der siger farvel.
Princip: ren præsentation, ingen økonomi, én handling (simpelt foran). Dette er funktionen med højest score i 00 (12,0).

### 2.2 Regler og triggere [R]
- **Trigger:** Samme som i dag. Kortet vises, når `offlineSummary` sættes: ved koldstart (`context/GameContext.tsx:241`) og ved genoptagelse, hvis `seconds ≥ 60` eller uret er flyttet (`:302`). Ingen nye triggere.
- **Overskrift (1 linje), første match vinder:**
  1. `clockChanged` → "Your clock moved backwards" + den eksisterende ærlige tekst.
  2. `amount > 0` → "Welcome back: +$1.2K".
  3. `amount ≤ 0` → **"The club held its balance"** + "Wages are paid" (og "Offline costs were capped: $X waived" når `waived > 0`, `engine.ts:727`). **Aldrig "$0".**
- **Undertekst:** nye spillere (`recruited`) + den faste sandhed "No matches are played while you are away." Den erstatter den permanente offline-note (`index.tsx:90`, 04 S2).
- **Chip "2 H COUNTED"**, når `discardedSeconds > 0`.
- **Historier (maks. 3, én pr. kategori, i denne prioritet):**

| Kategori | Kicker | Kilde | Vises når |
|---|---|---|---|
| A. Seneste store øjeblik | `LAST TIME` | Største anker siden "seen"-digest (§2.5): titel (`ls.arc.tro` med `last` > digest), CLUB FIRST (`ls.ms` md > digest, rang som `FIRST_RANK`, `views.ts:565`), senior op/ned (`history`), ny legende i top 10, rekord. Uden digest: seneste anker overhovedet | Altid, hvis der findes et anker |
| B. Hvad står på spil | `UP NEXT` | Senior: `sortTable(g.league.table)` (`engine.ts:166`), point til zonen, kampe tilbage = `matchesPerSeason − round`. Ellers ungdomshold tættest på titel/oprykning (`departmentLeague`, `views.ts:813`, `ambition` `:846`) | ≤ 4 kampe tilbage *og* ≤ 3 point fra en zone; ellers "Next: {opponent} · win chance {winChance}" (`engine.ts:156-165`) |
| C. Farvel | `FAREWELL SEASON` | Senior med `retiring` (`engine.ts:22`) og legendescore i top 10 (§4) | Der findes mindst én |
| (D. reserve) | `RECORD IN REACH` | Sæsonmål "chase" (§5) | Hvis A–C ikke fylder 3 |

- **Én handling (primær knap):**
  1. Senior ikke spilleberettiget → "Build your Senior squad 8/11" (`leagueEligibility`, `engine.ts:289`).
  2. Ellers den første `suggestions(g)` med `cost === 0` (`engine.ts:747`, fx "Promote 3").
  3. Ellers "Continue" med underteksten "Kick-off in 4:57".
  Knappen lukker altid kortet. "Details" folder det nuværende regnskab ud.
- **Comeback-variant** (`elapsedSeconds ≥ 3 × 86 400`): mørkt kort "Welcome home, manager · 21 days away" med 3 tal (placering, point fra zonen, kampe tilbage) og "Your squad right now" (længst tjenende spiller, bedste ungdomshold, spillere klar til oprykning). **Ingen gave større end en almindelig nat.** Offline-loftet `MAX_OFFLINE_SECONDS = 7200` (`engine.ts:627`) er uændret. 03 F7's "Træningslejr" (færre interstitials) er en reklamebeslutning og indgår ikke her.

### 2.3 Edge cases
| Tilfælde | Adfærd |
|---|---|
| Tom historie (ny klub, ingen liga endnu) | Kun overskrift, undertekst og handling. Ingen tomme historie-pladser |
| `ls` frosset eller mangler (`usableLeague` = null) | Kun A fra `g.league.history` og B for Senior |
| 1.1.0-migreret save, første åbning efter opdatering | Badges fra gamle saves er ikke "firsts" (`leagueFromOldSave`, `milestones.ts:29`). A = "Your Club Book is ready: 47 seasons, 6 titles" med link til Klubbog |
| Ingen digest (ny installation, nøglen slettet) | Fald tilbage til "seneste anker" |
| Ur flyttet | Ingen historie-ændring; overskrift 1 |
| Meget lang save (300 alumner, 120-loft) | Uændret omkostning: A kigger kun på diff eller seneste anker |
| Kortet lukkes, og et kampdagsbanner kommer | Banneret er uændret (6 s). Kortet påvirker ikke `InterstitialPacer` |

### 2.4 UI-placering
Club-fanen, øverst i `Screen` (samme plads som i dag). Guldkant (`accent`) ved positive historier, mørk variant ved comeback. Én samlet `accessibilityLabel` og annoncering via `useAnnounce` (`components/ui.tsx:26`).

### 2.5 Data i dag vs. nye felter
- **I dag [G]:** alt i tabellen ovenfor.
- **Ny lokal UI-nøgle (valgfri, ikke save) [R]:** `club-empire/story/seen/v1` = `{ md, seniorSeason, histLen, troHash, msCount, aluCount }`, ca. 60 bytes. Skrives når kortet *lukkes*. Ved næste hjemkomst er diffen derfor præcis det, der skete i forrige session. Uden nøglen vises "seneste anker". Den ligger uden for `SAVE_KEY` (`game/savePersistence.ts:12`) og påvirker derfor ikke save-kompatibilitet, golden tests eller backup.
- **Ingen** felter i `Game`/`ls`.

### 2.6 Brugerrejse
| Tidspunkt | Oplevelse |
|---|---|
| **Første gang** (dag 1, anden session) | "Welcome back: +$84 · 2 new Children players". A: "First league win – Children A 3–1". Handling: "Promote 2" |
| **Dag 7** (casual: Div ~17, første ungdomstitler, 03 §1.2) | A: "Youth A won Division 10 – Emil … top scorer". B: "Senior 2nd, 1 pt behind, 3 left" |
| **Dag 30** (casual i midterørkenen, netto ≈ 0) | "The club held its balance". C: "Last season for Theo Whitlock – 212 matches". Ingen "$0". Comeback-varianten for bortfaldsspilleren (03: 21 dages fravær) |
| **Efter Division 1** | A: "Division 1 reached – Chapter 6 begins" eller "Record: longest spell in Division 1". B bruger titel-/nedrykningsstakes. C bærer følelsen, når tabellen ikke rykker sig |

### 2.7 Økonomi
Ingen. Ingen nye beløb og ingen "fordobl offline" (00 K9 afviser det). **Reklamer:** kortet er en fredet zone. Ingen interstitial må vises, mens det er åbent, eller som første skærm efter lukning. Det kræver ingen ændring, fordi `InterstitialPacer` kun læser `banner` (00 §7 M1-gate). Det skal bevares i testen.

### 2.8 Accept og testcases
- **AC1:** Ved `amount ≤ 0` indeholder kortet aldrig strengen "$0" eller "-$0" i overskriften.
- **AC2:** Ingen tekst påstår, at en kamp er spillet offline. Unit-test: `sinceLast` på en save, hvor `ls` er identisk før og efter `reconcile`, giver ingen historie med verber i datid om kampe *siden* digest.
- **AC3:** Maks. 3 historier og præcis 1 primær knap.
- **AC4:** Byte-identisk save før og efter visning og lukning (nøglen ligger uden for savet).
- **AC5:** Determinisme: samme save + summary + digest giver identisk output. `g.rng` er uændret.
- **Testcases:** ny klub; 1.1.0-fixture (`game/fixtures`); frosset `ls` (`rev = LS_REV + 1`); ur bagud; fravær på 3 dage, 21 dage og 519 t (03 §1.3 pkt. 3); netto < 0 med `waived > 0`; retiring-legende; ingen digest.
- **Måling:** TestFlight-spørgsmål "Do you know what your club is playing for right now?" (dag 7).

### 2.9 Størrelse og risici
**S** (3–4 dage inkl. test) [A].
**Risici:**
- Historie-valget kan føles gentaget. Afbødning: diff mod digest og ingen gentagelse af samme anker 2 gange.
- Comeback-teksten må ikke lyde som skyld ("you were gone too long").
- Lukkeknappen skal være tydelig (VoiceOver).

---

## 3. Klubbogen (Club Book / krønike)

![Klubbog kapitel](prototypes/02-klubbog-kapitel.png)

### 3.1 Formål og princip
Klubbogen er hjemmet for "din egen fodboldhistorie": en automatisk skrevet bog i **kapitler** med tidslinje pr. sæson, som samler det, der i dag ligger spredt over More (milestones), League › Trophies og holdsider (04 S8). Den fortæller om *egne* spillere og afdelinger. Den er 100 % afledt (10 §3, fase A).

### 3.2 Funktionel beskrivelse [R]
**Ankre** (sorteret på en fælles tidsnøgle, se §1.3 pkt. 1):

| Anker | Kilde | Vægt |
|---|---|---|
| Stiftelse og første kamp | `ls.ms['first-match']` (`archive.ts:89`) | Kapitelstart 1 |
| Første Senior-sæson | `g.league.history[0]` (hvis `season === 1`) | Høj |
| Senior op/ned | `history[i].promoted/relegated` (`engine.ts:606-609`) | Høj |
| Ny "æra" | Senior-division krydser bånd **20–15 / 14–10 / 9–5 / 4–2 / 1** | **Kapitelgrænse** |
| Første titel pr. liga, mesterskab i Division 1 | `ls.ms` `title-dN`, `champion-dN` (`core.ts:608-611`), `ls.arc.tro` | Høj |
| Playoff vundet | `ls.po` (`types.ts:207`) | Mellem |
| Legende debuterer / stopper | `legends(g)` × stint-start / alumne `to` | Mellem |
| Rekord sat | `ls.rec` (sæson-felt), seniorrekord afledt (§6) | Lav (fodnote) |

**Kapitelregler:**
1. Nyt kapitel, når Senior skifter æra-bånd. Op og ned *inden for* et bånd bliver i kapitlet.
2. Ellers nyt kapitel, når et kapitel passerer **15 seniorsæsoner**, eller ved første titel i en ny liga.
3. Før Senior findes: Kapitel 1 "The Founding Years" bygges af ungdomsankre (`ls.ms`, `ls.arc.tro`) og lukkes ved første Senior-sæson.
4. Højst **12 kapitler** vises. De ældste slås sammen til "The Early Years" (10 §3.3).
5. **Merit-støj:** blokerede oprykninger, bogstavskift og playoff-flytninger (`ls.sev`, `SEASON_EVENT` `types.ts:267`) samles til højst én linje pr. sæson og aldrig i brødteksten.

**Titel:** vælges fra ca. 40 skabeloner pr. kapiteltype (Climb, Fall, Golden Era, Academy, Legend, Founding) med `identityHash(seed + ':chap:' + startSeason)`. Eksempler: "The Climb from Division {d}", "{Legend}'s Years", "The Academy Takes Over", "Back from the Brink".
**Brødtekst:** 2–4 sætninger fra de stærkeste ankre (titel > first > oprykning > legende > rekord). Kun tal, der findes. Spillere med `o = 1` skrives "tracked from {dept}".
**Fakta-række:** division start → slut, oprykninger, titler (Senior + ungdom i kapitlets vindue).
**"Faces of the chapter":** op til 3 spillere med flest seniorkampe/-mål i kapitlets vindue. Kun nuværende spillere (`ls.car` stint-sæsoner) og alumner (`from/to`) med overlap. Præcisionen er begrænset af kalenderafstemningen, og *ingen* tal om kapitel-specifikke mål for alumner (de har kun karrieretotaler) [G, `types.ts:250`].
**Sæson-for-sæson:** én linje pr. Senior-sæson (`Div 4 · 1st · CHAMPIONS · PROMOTED`) og en ungdomslinje pr. kapitel ("Academy in this chapter (Youth seasons 31–37): 6 titles").

**Faner i Club Book:** `Chapters` (pager med ‹ ›) · `Legends` (§4) · `Records` (§6) · `Seasons` (fuld tabel over alle seniorsæsoner, nyeste først, + "Youth seasons" sammenfoldet). Hver sæsonlinje har "Share ›" fra M4.

### 3.3 Edge cases
| Tilfælde | Adfærd |
|---|---|
| **Tom historie** (ingen liga, ingen Senior) | Indgang synlig fra første kamp. Indtil da et tomt kort: "Your Club Book starts with your first match." Ingen tomme kapitler |
| Kun ungdom (Senior låst) | Kapitel 1 "The Founding Years" vokser. Ingen Senior-fakta |
| **1.1.0-migreret save** | Kapitel 0 "Before the Club Book" bygges af `g.league.history` (op til 120 sæsoner, uden ungdom og navne): "47 seasons, Division 20 → 9, 6 titles." Derefter normale kapitler. Spillere med `o = 1` står som "Tracked from Senior" |
| **> 120 seniorsæsoner** | Sæsoner før `history[0].season` findes kun i `ls.arc.tro` (first/last-sæson, antal) og `ls.arc.best`. De samles i "The Early Years" med trofæoversigt og "Detailed seasons are kept for the last 120 seasons." Senior-holdets `hist` er kun 40 (`config.ts:128`) og bruges ikke som primærkilde |
| **300 alumner + `alg`** | Faces vælges blandt dem. Aggregatet nævnes i Legends |
| `ls.tsc`-ring rullet (> ~40 seniorsæsoner) | Kalenderafstemning `null` → ungdomslinjen viser egne Y-sæsoner |
| Frosset `ls` | Senior-only-bog + linjen fra §1.3 pkt. 7 |
| Klubnavn ændret (`club` action) | Bogen bruger altid det nuværende navn (der gemmes ingen historik over navne) |
| Ping-pong (op/ned hver sæson i samme bånd) | Ét kapitel. Brødteksten bruger skabelonen "Between two divisions" |

### 3.4 UI-placering
More → kort "Club Book" øverst (over "Club identity", `app/(tabs)/more.tsx:160`) med seneste kapiteltitel + 1 linje → stack-skærm `app/club-book.tsx`. Fra League › Trophies: "Open Club Book ›". Kampdagsbanneret får højst én gang pr. Senior-sæson noten "New chapter: {title}" i stedet for en record-note (10 §3.6). Fra M4 har hvert kapitel "Share chapter".

### 3.5 Brugerrejse
| Tidspunkt | Oplevelse |
|---|---|
| **Første gang** (første kamp, ~5 min) | "NY"-prik på More. Kapitel 1 "The Founding Years": "Harbourside played its first match on matchday 1." |
| **Dag 7** | Kapitel 1–2. 6–26 ungdomstitler (03 §2) samlet i ungdomslinjen. Første Senior-oprykninger på tidslinjen |
| **Dag 30** (casual Div ~16, aktiv Div 1–2) | 3–5 kapitler. Første "Faces" med hjemmeavlede seniorer. Casual-midterørkenen får et nyt kapitel ved hvert bånd (15 → 14) |
| **Efter Division 1** | Kapitlet "The Top Flight" (bånd 1). Pr. 15 sæsoner i Div 1 starter et nyt kapitel ("The {Legend} Years"), så bogen fortsætter, selv om tabellen står stille. Fejringen ved Div 1 linker til kapitlet |

### 3.6 Data i dag vs. nye felter
- **I dag [G]:** se §1.2. Alt nødvendigt findes.
- **Nye felter:** ingen i M1.
- **M5 (valgfrit) [R]:** en lille ring `ls.ssn: [seniorSeason, md][]` (≈ 8 bytes pr. sæson, loft 120) gør kalenderafstemningen eksakt. Det kræver `LS_REV` 2 og en forward-migration (`migrate.ts:34-40`). Bundtes med andre `ls`-ændringer (04 udf. 6: én migration, ikke tre).

### 3.7 Økonomi
Ingen.

### 3.8 Accept og testcases
- **AC1:** `chronicle(g)` er deterministisk. `g.rng`, `g` og `JSON.stringify(g)` er uændrede før og efter.
- **AC2:** Alle 43 fixtures + 1.1.0-saves giver 0 kast (10 §3.7).
- **AC3:** Ingen tal i en kapiteltekst, som ikke kan spores til en kilde. Test: hver sætning bærer et `sourceRef`. Snapshot-test på kendte fixtures.
- **AC4:** ≤ 12 kapitler. "Early Years" ved > 12. Ingen kapitel uden mindst ét anker.
- **AC5:** Ydelse < 2 ms på 1.000-timers-save (memoiseret, kun ved fokus) [A].
- **AC6:** VoiceOver: hvert kapitel har én samlet label.
- **Testcases:** tom liga; kun ungdom; 1.1.0-migreret med 47 sæsoner; ping-pong 20 sæsoner; 130 seniorsæsoner (loft); `ls.tsc` rullet; frosset `ls`; karantæne (milepæle reddet, arkiv nyt).

### 3.9 Størrelse og risici
**M** (motor + skabeloner ~4 dage, UI ~4 dage, test ~2 dage) [A].
**Risici:**
- Kalenderafstemningen kan give forkert placering af ungdomslinjer. Afbødning: hellere "Youth seasons 31–37" end en forkert sammenkobling.
- Skabelontekster kan blive gentagne efter 30+ kapitler. Afbødning: 40+ skabeloner og "brugt"-filter pr. bog.
- Tekstlængde ved AX3: kapiteltekster på maks. 4 sætninger.

---

## 4. Legendernes mur (Legends Wall)

![Legendernes mur](prototypes/03-legendernes-mur.png)

### 4.1 Formål og princip
De 300 navngivne tidligere spillere er spillets største uudnyttede følelseskapital (03 §1.3 pkt. 5: en hjemmeavlet senior med 249 kampe "forsvinder som en event-linje"). Muren giver dem et varigt sted. Princip: fortjent, ikke købt. Ingen styrke, ingen cash. Statuer på kortet følger senere med V2 (05 F1).

### 4.2 Legendescore [R]
For nuværende spillere (`Career`) og tidligere spillere (`Alumnus`) ens:

```
score = sApps + 2·sGoals + 0,5·(apps − sApps) + (goals − sGoals)
      + 15·homegrown + 10·topScorerAwards
```
- `apps/goals` = `careerTotals(c)`, `sApps/sGoals` = `careerTotals(c, 4)` (`careers.ts:21-22`). For alumner er felterne 8–11 (`types.ts:250`).
- `homegrown` = `isHomegrown` (`careers.ts:20`: `k === 0 && o !== 1`). For alumner: `a[5] === 0 && a[12] !== 1`.
- `topScorerAwards` = antal `ls.tsc`-linjer med spillerens id. Ringen er 200 (`config.ts:136`). Når den er rullet, mærkes chippen "Top Scorer (recent)".
- **Afvigelse fra 10 §3.4:** leddet "20 · trofæer i spillerens stints" udgår, fordi alumner ikke har hold pr. stint (§1.3 pkt. 5). Det ville ellers favorisere nuværende spillere.
- **Orden:** score ↓, så `sApps` ↓, så id ↑ (deterministisk).
- **"Legend"-status** (bruges til Siden sidst C, kapitel-"Faces" og senere statuer): score ≥ 150 [A: tærsklen skal kalibreres, så der findes ~1 legende efter ~5 t og 5–8 efter ~25 t, 10 §3.4].
- **Ringens retfærdighed [G]:** `alumnusScore` beholder hjemmeavlede seniorer med +1.000.000 (`careers.ts:24-27`). Muren mister derfor ikke sine legender, før der er mere end 300 hjemmeavlede seniorer.

### 4.3 Visning
- **Podie (top 3)** i mørkt kort + liste 1–10: navn, nationalitet, **path dots** C·Y·T·A·S i `DEPT_COLORS` med bogstav (farveuafhængigt, 04 F7 pkt. 3). Path mask kommer fra `pathMask` (`careers.ts:18`) eller `a[7]`.
- Linje 2: "Senior 388 apps · 140 goals · Y9–Y41" (tidligere) eller "At the club · since Y12" (nuværende).
- Chips: `HOMEGROWN`, `n× TOP SCORER`, `CURRENT`, `FAREWELL SEASON` (`retiring`), `TRACKED FROM {DEPT}` (`o = 1`).
- Bund: "…and {alg[0] + resten} other former players ({alg[1]} matches, {alg[2]} goals)" fra `ls.alg` (`types.ts:192`) + alumner uden for top 10.
- Tryk på en nuværende spiller åbner det eksisterende spillerkort (`careerOf`, `views.ts:1123`). Tryk på en tidligere spiller åbner et nyt, enkelt read-only kort.

### 4.4 Edge cases
| Tilfælde | Adfærd |
|---|---|
| Færre end 3 spillere med ligakampe | Tom tilstand: "Legends are made in league matches. Your first will appear here." |
| 1.1.0-migreret | Ingen er homegrown. Alle får "Tracked from …". Tal tæller kun fra liga-start. Det står i fodnoten |
| 300 alumner + 10.000 i `alg` | O(n) over ≤ 300 + `car`. Ingen ydelsesrisiko |
| Spiller solgt/løsladt (ikke pensioneret) | Står som "Former player". Ingen "retired"-tekst (§1.3 pkt. 4) |
| Navneændring (`c.n` følger spilleren, `careers.ts:63`) | Det nye navn vises overalt |
| To spillere med samme navn | Nationalitet + sæsoninterval skiller dem. Navneunikhed sikres i forvejen af `playerIdentity.ts` (10 I6) |
| Frosset `ls` | Muren skjules med en forklaring |

### 4.5 UI-placering
Club Book › Legends. Fra Squad: chip "Legend #3" på spillerkortet og et link "Legends Wall ›" øverst i afdelingslisten (10 §3.6 foreslog Squad. 04 placerer Hall of Fame i Klub. Løsning: hjem i Klubbog, genvej fra Squad).

### 4.6 Brugerrejse
| Tidspunkt | Oplevelse |
|---|---|
| **Første gang** | Efter de første ligakampe: 3 navne med få kampe. Fodnoten "Legends are for pride only." |
| **Dag 7** | Første topscorere (`ls.tsc`) får chips. Første ungdomsspiller rykker op og får prik nr. 2–3 |
| **Dag 30** | Hjemmeavlede seniorer med C→S-bane dominerer. Første pensionering af en top 10-spiller vises i Siden sidst som "Farewell season" |
| **Efter Division 1** | Muren er det, der ændrer sig, når tabellen står stille: nye rekordholdere og afsked med klubikoner. Fase B "Induct" (§4.8) giver en følelsesmæssig beslutning pr. sæson |

### 4.7 Data, økonomi, accept
- **Data:** alt findes (`ls.car`, `ls.alu`, `ls.alg`, `ls.tsc`). Ingen nye felter i M1.
- **Økonomi:** ingen. Statuer (V2) og legender kan aldrig købes (10 §4 pkt. 4).
- **AC1:** Top 10 er deterministisk og stabil ved lige score.
- **AC2:** Alle chips kan spores til en kilde. `HOMEGROWN` vises aldrig for `o = 1`.
- **AC3:** Ingen "retired"-tekst for alumner uden en matchende retire-event.
- **AC4:** < 1 ms for 300 + 200 spillere [A].
- **Testcases:** tom; 1.1.0; lang save med fuld ring og `alg > 0`; to legender med lige score; `retiring`-spiller i top 10; spiller solgt midt i sæsonen.

### 4.8 Fase B "Induct" (ejerbeslutning, ikke M1)
Uændret fra 10 §3.5. Efter hver Senior-sæson kan spilleren optage én nyligt stoppet spiller. Lagres i `ls.hof?: number[]` (loft 50, `LS_REV` 2). Optagne fritages fra `alumniKeep`-udskiftningen. Det er en save-ændring og hører til M5.

### 4.9 Størrelse og risici
**S–M** (deler motor med Klubbogen; UI ~2 dage) [A].
**Risici:**
- Vægtene er ukalibrerede (skal tunes på `design-long-arc`-saves).
- Path dots ved AX-størrelser (bogstaverne skal kunne læses).
- Følelsen af "uretfærdig" rangering. Afbødning: "How legends are ranked ›" forklarer formlen i ord.

---

## 5. Sæsonmål

![Sæsonmål](prototypes/04-saesonmaal.png)

### 5.1 Formål og princip
03 F2 viser hullet mellem minutter (HUD-chips) og måneder (Division 1): midterørkenen, hvor casual-spilleren ikke ved, hvad sæsonen handler om. Sæsonmål giver **tre mål pr. sæson**, afledt af tabellerne. Det er en læsning af den historie, der er ved at blive skrevet, ikke en tjekliste. Princip: vis konsekvens og status, aldrig "bedste valg" (svært at optimere).

### 5.2 Regler [R]
**Tre pladser, hver højst ét mål:**

| Plads | Kilde | Eksempel |
|---|---|---|
| **Senior** | `teamAmbition` for Senior (`core.ts:764-767`) + `sortTable(g.league.table)` | "Finish 1st to reach Division 8" · "2nd · 1 pt behind Ironvale Town · 5 left" |
| **Ungdom** | Det registrerede stigehold med størst "spænding": titel/oprykningszone inden for 3 point, færrest kampe tilbage, højeste afdeling. `departmentLeague` (`views.ts:813`), `ambition` (`:846`), `zoneOf` (`:81`) | "Academy A: win the Academy League" · "1st · 4 pts clear · 3 left" |
| **Rekord/ræs** | Den nærmeste rekord inden for rækkevidde: `topScorerRace` (`views.ts:1156`) mod `ls.rec[d].scorer`; `stk[0]` mod `rec.winStreak`; Junior Double/Treble-progress (`views.ts:1069-1077`). Efter Div 1 også seniorrekorder (§6) | "Club record: most goals in a season · 9 of 14" |

**Status (beregnet, aldrig valgt):**
- `ON TRACK`: i målzonen nu.
- `CLOSE`: ≤ 3 point eller 1 plads fra zonen, og mindst én kamp tilbage.
- `CHASE`: rekord/ræs, der stadig er muligt.
- `NEXT SEASON`: matematisk umuligt (afstand > 3 × kampe tilbage). Målet tones ned og omformuleres.
- `DONE ✓`: sikret matematisk (fx oprykning sikret).

**Progress-bar:** Senior = `round / matchesPerSeason` farvet efter status. Rekord = `værdi / rekord`.
**Senior ikke spilleberettiget:** Senior-pladsen viser "Field 11 Seniors to resume league football" (`core.ts:766`) med `8/11`.
**Senior i Division 1:** "Win the Professional League" (`core.ts:767`). Når titlen er urealistisk (`NEXT SEASON`), skifter pladsen automatisk til "Beat your best Division 1 finish (3rd)" fra `ls.arc.best[4]`. Det giver et ærligt mål efter toppen uden ny økonomi.

**Sæsonopgørelse "Last season" (M1, afledt):** Senior-målet kan genskabes 100 % (divisionen ved sæsonstart står i `history[i].division`; opnået ⇔ `position === 1`, eller ved Div 1 ⇔ forbedret `best`). Ungdomsdelen vises som "Academy in the same stretch: …" via `seniorSeasonWindow` (§1.3). **Begrænsning [G]:** *hvilke* ungdoms- og rekordmål der blev vist, er ikke gemt, så en "2 af 3"-score kan ikke genskabes uden et nyt felt. Den kommer kun med M5 (ring `[season, goalMask]`, ≤ 1 KB). Prototypen viser M1-versionen.

### 5.3 Edge cases
| Tilfælde | Adfærd |
|---|---|
| Ingen liga endnu | Kortet skjules. FirstSteps (`components/FirstSteps.tsx`) dækker starten |
| Kun ungdom | Senior-pladsen viser "Build your Senior squad 8/11". De to andre fyldes af ungdom |
| Alle hold midt i tabellen | Ungdomspladsen viser det højeste hold uden zone-tekst ("Academy A · 3rd · Division 2"). Status `—` |
| Development League | Mål = "Win the Development group" (`core.ts:772-776`) |
| Sidste runde spillet, ny sæson ikke startet | Viser "Last season"-opgørelsen |
| 1.1.0-save | Ingen forskel (mål er nutid) |
| Ingen rekorder endnu | Rekordpladsen udelades. Maks. 2 mål |

### 5.4 UI-placering
- **Club:** kort under "Sign a player/Upgrade" (i dag `index.tsx:126-136`; i 04's dok-layout = "I dag"-kortet, 04 F2).
- **League › Matchday:** én kompakt linje i resultatkortet "Season goal: 2nd · 1 pt behind".
- **Siden sidst:** B-historien genbruger samme beregning.

### 5.5 Brugerrejse
| Tidspunkt | Oplevelse |
|---|---|
| **Første gang** | Efter første ligasæsonstart: 1–2 mål (Children-holdet, "Build your Senior squad") |
| **Dag 7** | 3 mål. Første `CLOSE`-oprykning i Senior. Første topscorerræs |
| **Dag 30** (midterørken) | Hver sæson (~4 døgn for casual, 03 F5) har et navngivet mål. "Last season: promoted ★" giver en afslutning |
| **Efter Division 1** | "Win the Professional League" eller "Beat your best Division 1 finish". Rekord-pladsen fyldes af seniorrekorder ("Longest spell in Division 1: 6 of 9") |

### 5.6 Økonomi og belønning
- **M1: ingen belønning [R].** Teksten "Goals are for pride: no cash, no ads, nothing to buy." følger badges (`league.tsx:284`).
- **Ejerbeslutning, hvis der ønskes belønning (ikke anbefalet i 1.3):**
  - **Beløb, relativt til indtjening:** 0,25 ME pr. opnået Senior-mål, maks. 1 pr. Senior-sæson. ME (kampdagsækvivalent) = gennemsnitlig `net` af `g.league.reports` (≤ 12, `engine.ts:592-593`), jf. 02 §1 og E8. Det svarer til ≈ 2 % af en sæsons kampdagsnetto (0,25 af 12 kampdage) [A, regnet]. Det er synligt, men uden betydning for balancen. Ved ME ≤ 0 (casual-midten) gives 0. Belønningen må aldrig være negativ eller forsvinde i "$0".
  - **Konsekvenser:**
    1. Det kræver en idempotent claim pr. sæson. `g.claimed` er en ubegrænset liste af strenge (`milestones.ts:9-13`) og må ikke få én nøgle pr. sæson. Det kræver et nyt felt (fx `lastGoalSeason`) = save-ændring (M5).
    2. Det kræver et sweep (E6-gates) med belønningen slået til.
    3. Ungdomsmål må aldrig give penge. Det følger L1's Ø1-princip "no money from youth matches" (`milestones.ts:1`).
  - Betaling påvirker ikke målene.

### 5.7 Accept og testcases
- **AC1:** ≤ 3 mål, aldrig to i samme afdeling.
- **AC2:** Status er korrekt ved matematisk sikker/umulig (unit-test med konstruerede tabeller: 7 hold, `teamsPerDivision: 7`, `config.ts:55`).
- **AC3:** Teksten genbruger `teamAmbition` ordret (én kilde til ordlyd, `core.ts:761` kommentar "the ONE source of the wording").
- **AC4:** Ingen ændring af `g`. Ingen cash i M1.
- **Testcases:** ingen liga; kun ungdom; Development; Senior i Div 1 med og uden titelchance; sidste runde; uafgjort på point med målforskel (sortering som `sortTable`).

### 5.8 Størrelse og risici
**S–M** (logik ~2 dage, UI ~1–2 dage) [A].
**Risici:**
- "Close" for ofte (casual ser altid "close"). Afbødning: kalibrér på 03-simuleringens tabeller.
- Mål, der skifter midt i sæsonen (ungdomspladsen hopper mellem hold). Afbødning: hold fast i samme hold, til målet er `DONE`/`NEXT SEASON` (afledt af sæsonstart-tabellen, ikke gemt).

---

## 6. Rekorder

![Rekorder](prototypes/05-rekorder.png)

### 6.1 Formål og princip
Rekorder er klubbens "fodnoter" og det mest naturlige langtidsmål efter Division 1 ("svært at optimere": mange små, uafhængige mål). I dag ligger 5–9 ungdomsrekorder i League › Trophies (`league.tsx:312-323`, `views.ts:1039-1058`), og Senior har kun "Highest Senior finish". Rekordsiden samler alt med **ærlig herkomst**.

### 6.2 Indhold i M1 (alt afledt) [R]
Segmenter: `Club | Senior | Youth | Players`.

| Segment | Rekord | Kilde | Herkomst-mærke |
|---|---|---|---|
| Club | Sæsoner (Senior + ungdom), kampe i alt | `g.league.season`, `round` (rettet formel, §1.3 pkt. 2); `ls.arc.seasons` (`types.ts:148`) | PERMANENT |
| Club | Trofæer pr. afdeling, Junior Double/Treble/Crown | `ls.arc.tro`, `views.ts:1069-1077` | PERMANENT |
| Club | CLUB FIRSTs med kampdag | `clubMilestones` (`view.ts:22`) | PERMANENT |
| Senior | Højeste placering | `ls.arc.best[4]` (`core.ts:174`) | PERMANENT |
| Senior | Titler pr. division, oprykninger | `ls.arc.tro` dept 4 (`core.ts:171-172`) | PERMANENT |
| Senior | Nedrykninger | Senior-holdets `ttl[2]` (`core.ts:173`) | PERMANENT |
| Senior | Hurtigste vej til Div 15/10/5/1 (sæsoner) | `g.league.history` | LAST 120 SEASONS* |
| Senior | Længste periode i Div 1 / top 5 | `history` (fortløbende) | LAST 120 SEASONS* |
| Senior | Flest oprykninger i træk | `history` | LAST 120 SEASONS* |
| Senior | Flest seniormål i en sæson (spiller) | `ls.tsc` dept 4 (`careers.ts:125`) | TOP SCORER LIST* |
| Youth | Største sejr/nederlag, sejrs-/ubesejret-stime, point/mål i en sæson pr. afdeling | `ls.rec[d]` (`types.ts:119-131`) | PERMANENT |
| Youth | Flest mål i en sæson (spiller) | `ls.rec[d].scorer`, navn via `playerNameIn` (`views.ts:1181`) | PERMANENT |
| Players | Flest seniorkampe/-mål (karriere), flest kampe i alt, flest Top Scorer-titler | `ls.car` + `ls.alu` (+ `ls.tsc`) | NAMED PLAYERS* |

\* Mærket vises kun, når kilden faktisk er beskåret: `history[0].season > 1`, `tsc.length === 200` eller `alg[0] > 0`. Ellers vises intet mærke.

- **Ikke i M1 (bevidst) [R]:** publikumsrekord, største seniorsejr/-nederlag, seniorstime, flest point i en seniorsæson. Kilderne er kun de 12 seneste referater (`engine.ts:593`), og `history` har ingen point. Det kommer i **M5 `rec`-sektionen** med backfill fra det, der findes (00 K7, 07 §7.4).
- **"NEW"-markør:** en rekord sat i den seneste afsluttede sæson. Ungdom bruger reglen fra `matchdayMoments` (`views.ts:584-596`, inkl. "første værdi er ikke nyhed"-tærsklerne). Senior beregnes som `derive(history)` mod `derive(history.slice(0, -1))`.
- **"Rekord slået"-banner** for Senior (01 F5 pkt. 2): ved sæsonslut tilføjes én record-note i det eksisterende banner. Ingen ny skærm, ingen længere varighed (04 udf. 5).

### 6.3 Edge cases
| Tilfælde | Adfærd |
|---|---|
| Ingen rekorder | "Records are set as your teams play. Walkovers and friendlies never count." (genbrug `league.tsx:313`) |
| Klubben startede i Div 20 før history-vinduet | "Fastest climb" vises kun, hvis start-sæsonen er i vinduet. Ellers skjules den (ingen gætteri) |
| 1.1.0-migreret | Senior-rekorder fra `history` virker (spejlet). Ungdomsrekorder starter ved ligastart. Players: kun tal siden tracking, med "Tracked since league start" i fodnoten |
| Udskiftede alumner (`alg`) | "Most Senior goals" kan teoretisk have tilhørt en udskiftet spiller. Ringen beholder de bedste efter `alumnusScore`, så risikoen er lille [G]. Mærket "NAMED PLAYERS" dækker den |
| Frosset `ls` | Kun Senior-segmentet fra `history`, resten skjult |

### 6.4 UI-placering
Club Book › Records. League › Trophies beholder kortet "Club records" som teaser (top 3) med "All records ›" (04 F3b: trofæer flyttes ikke væk fra Kampe).

### 6.5 Brugerrejse
| Tidspunkt | Oplevelse |
|---|---|
| **Første gang** | Første ungdomskampe: "Biggest win 3–0" (vises først fra 3 måls forskel, som i dag) |
| **Dag 7** | 10–15 rekorder. Første "NEW" efter en sæson |
| **Dag 30** | Senior-segmentet bliver interessant: "Most promotions in a row: 3". Rekorder fodrer sæsonmålenes 3. plads |
| **Efter Division 1** | "Longest spell in Division 1", "Highest finish" og spillerrekorder er de nye mål, ikke tabellen. M5 tilføjer publikumsrekord, som vokser med stadionringene (1.4) |

### 6.6 Data, økonomi, accept
- **Data:** M1 ingen nye felter. **M5:** `rec` rev 1 (≤ 15 KB, 00 §7) med seniorrekorder siden stiftelse. Backfill fra history + referater. Mærkes "since {version}" for det, der ikke kunne backfilles.
- **Økonomi:** ingen.
- **AC1:** Hver rekord har en kilde og et korrekt herkomst-mærke (unit-test pr. rekord).
- **AC2:** Ingen rekord vises på grundlag af ≤ 12 referater.
- **AC3:** Seniorkamp-tælleren er korrekt efter 130 sæsoner (regressionstest for `views.ts:1037`).
- **AC4:** "NEW" vises kun for rekorder fra seneste sæson.
- **Testcases:** tom; 1.1.0; 130 seniorsæsoner; ping-pong; uafgjorte rekorder (første holder beholder, som `better()` i `archive.ts:56`).

### 6.7 Størrelse og risici
**S** for M1 (UI + afledninger ~2–3 dage). **M** for M5 `rec` (save-sektion, migration, backfill, tests) [A].
**Risici:**
- For mange rekorder (støj). Afbødning: maks. 8 pr. segment og "Show all".
- Forveksling af de to kalendere i "S"-labels (§1.3 pkt. 1).

---

## 7. Delbart sæsonkort (9:16)

![Sæsonkort](prototypes/06-saesonkort.png)

### 7.1 Formål og princip
Ét billede, der fortæller *din* sæson, klar til Stories/TikTok/Shorts (09 F3, 05 F7, 08 F2). Det er spillets eneste organiske vækstkanal uden server. Princip: aldrig automatisk, aldrig belønnet, ingen tracking. Det viser kun fiktive data.

### 7.2 Indhold og kilder [R]
| Felt | Kilde | Fallback |
|---|---|---|
| Crest, klubnavn, farver | `g.club` (`engine.ts:56`). Crest tegnes i kode (`CrestMark`, `components/ClubBrand.tsx:8-20`; `ART_LICENSE.md:5-8`) | — |
| "Season 44" | `history[i].season` | — |
| Resultat-banner | `position === 1` → "CHAMPIONS · DIVISION d" (Div 1: "PROFESSIONAL LEAGUE CHAMPIONS", `config.ts:169`); `promoted` → "Promoted to Division d−1"; `relegated` → "Relegated"; ellers "{ordinal} in Division d" (`ordinal`, `engine.ts:622`) | — |
| W-D-L, point, top crowd | `g.league.reports` filtreret på `season` (`engine.ts:34-43`, `:592`). Ved sæsonslut er de 12 referater præcis sæsonen (`config.ts:53`) | Under 12 referater for sæsonen → feltet udelades. Ingen delvise tal |
| Top scorer | `ls.tsc` dept 4, sæson = Senior-sæsonen (`careers.ts:125`) | Udelades |
| Academy-linje | Bedste ungdomstrofæ i `seniorSeasonWindow` (§1.3) | Udelades |
| Farewell | `GameEvent` "X retired" i sæsonens slut (`engine.ts:384`, ring 30) eller `retiring` ved sæsonslut | Udelades |
| Wordmark | "Football Club Inc. · Idle Football Tycoon · on the App Store" (ingen QR og ingen sporingslink i billedet) | — |

**Varianter:**
- **Sæsonkort** (9:16, 1080×1920).
- **Kapitelkort** (samme format; kapiteltitel + fakta + 3 "Faces"). 10 §3.6 foreslog 1:1. Jeg anbefaler 9:16 for begge (Stories-format, 09 F3) [R].
- **Ældre sæsoner** fra Club Book › Seasons får det reducerede kort (placering, top scorer, ingen W-D-L), fordi referaterne er rullet.

### 7.3 Triggere og flow
- **Tilbud, aldrig automatisk:** sæsonslut-banneret får "Share season ›" (04 F6 niveau 2–3 "Fejr ›"). Det tilbydes kun ved oprykning, titel eller rekord, og ellers via Klubbog. Kortet åbnes som et ark med preview og knappen "Share". Først derefter `captureRef` → `expo-sharing` (iOS-delearket).
- **Ingen interstitial** før eller efter delearket (fredet zone, 04 udf. 4).
- **Sharing-tekst** (valgfri, ejerbeslutning): "My club just won Division 4 in Football Club Inc." + App Store-URL med campaign-parameter `ct=share_season` (09 F3, ingen enheds-id). Uden URL, hvis ejeren vil holde det helt rent.

### 7.4 Edge cases
| Tilfælde | Adfærd |
|---|---|
| Første sæson, 0 point | Kortet tilbydes ikke automatisk. Fra Klubbog: "Season 1 · 7th in Division 20 · The journey starts here." |
| Klubnavn med emoji/meget langt | Autoskalér til 2 linjer. Shortname i crest maks. 3 tegn (som i dag) |
| Senior ikke spilleberettiget hele sæsonen | Intet seniorkort. Kapitelkort er muligt |
| `ls` frosset | Kun seniorfelter |
| Delearket annulleret | Intet sker. Ingen gemt tilstand |
| Gammel iOS / view-shot fejler | Fald tilbage til RN `Share` med tekst (ingen ny afhængighed) |

### 7.5 UI-placering
Sæsonslut-banner ("Share season ›"), Club Book › Seasons (hver linje), Club Book › Chapters ("Share chapter"), Legends (senere "Share legend"). Ingen deleknap på forsiden.

### 7.6 Brugerrejse
| Tidspunkt | Oplevelse |
|---|---|
| **Første gang** | Første senioroprykning (casual dag 5, 03 §1.2): banner → "Share season ›" → preview |
| **Dag 7** | Første titel. Kortet med Top Scorer og Academy-linje |
| **Dag 30** | Kapitelkort "The Climb from Division 9" |
| **Efter Division 1** | "PROFESSIONAL LEAGUE · 2ND" eller titel. Kapitelkort "The Top Flight". Legende-farvel som kort |

### 7.7 Data og økonomi
- **Data:** ingen save-felter. Afledt og flygtigt.
- **Økonomi:** ingen. **Ingen belønning for deling**, heller ikke kosmetisk i 1.3 (00 §8 pkt. 11; Apple 3.2.2(x)/5.6.3-risiko undgås helt).

### 7.8 Accept og testcases
- **AC1:** PNG præcis 1080×1920, genereret < 1 s på iPhone [A: skal måles på enhed].
- **AC2:** Ingen netværkskald ved generering. Intet personligt ud over klubnavnet.
- **AC3:** Intet felt med delvise data (W-D-L kun ved 12 referater for sæsonen).
- **AC4:** Annullering ændrer intet. Ingen reklame ved deling.
- **AC5:** Snapshot-test af datamodellen `seasonCard(g, s)` for fixtures. Visuel test via Playwright på web-build (samme pipeline som disse prototyper).
- **Testcases:** titel i Div 1; oprykning; nedrykning; midt i tabellen; sæson med 0 seniormål (ingen top scorer); ældre sæson (reduceret); langt klubnavn; frosset `ls`.

### 7.9 Størrelse og risici
**M** (komponent + capture + deling + test på enhed ~5–7 dage) [A].
**Risici:**
- **Nye native afhængigheder** (`react-native-view-shot`, `expo-sharing`) betyder nyt binært build og ejerbeslutning (00 §8 pkt. 11). Alternativ uden ny afhængighed: Skia `makeImageSnapshot` findes kun på `claude/visual-grounds`, ikke på RC (05 §1.2).
- **[A, skal verificeres] "Save Image" i iOS-delearket:** Den kræver efter min erfaring en `NSPhotoLibraryAddUsageDescription`-tekst i Info.plist, ellers kan appen lukke, når brugeren vælger "Save Image". `app.json` har i dag ingen sådan nøgle (`app.json:11-35`). Det modsiger 00's "ingen nye tilladelser" en smule. Det er kun en formålstekst (prompten vises først ved brug), men det skal testes på en fysisk iPhone og nævnes i privacy-gennemgangen.
- Klubnavn er fritekst (07 R9). Spilleren deler sit eget indhold, og der er ingen server, så der er ingen moderationspligt [A, App Store-rollen bekræfter].

---

## 8. Samlet rækkefølge og estimat [R]

| Trin | Indhold | Milepæl (00 §7) | Estimat [A] | Gate |
|---|---|---|---|---|
| 1 | `game/story/` motor: `seniorSeasonWindow`, `legends`, `clubRecords`, `seasonGoals`, `sinceLast` + `story.check.ts` | M1 | 4–5 dage | Byte-identisk save, `g.rng` uændret, 43 fixtures + 1.1.0 uden kast, < 2 ms |
| 2 | Siden sidst (erstatter Welcome back) | M1 | 2 dage | AC1–AC5 §2.8 |
| 3 | Sæsonmål-kort | M1 | 2–3 dage | §5.7 |
| 4 | Club Book-skærm: Legends + Records | M1 | 3–4 dage | §4.7, §6.6 |
| 5 | `chronicle` + kapitler + Seasons | M1 | 4–5 dage | §3.8 |
| 6 | Delekort (sæson + kapitel) | M4 | 5–7 dage | §7.8, test på enhed |
| 7 | `rec`-sektion, sæsonmåls-ring, evt. `ls.ssn`, evt. `ls.hof` | M5 | 1,5–2 uger (inkl. migration) | 00 M5-gates, én samlet migration |

**M1 i alt: ca. 3–3,5 uger** for én udvikler (00 anslog 2–3 uger for M1 inkl. Klub-DNA; Klub-DNA er ikke specificeret her). Trin 2–4 kan leveres, før kapitlerne er færdige.

---

## 9. Ejerbeslutninger

| # | Beslutning | Min anbefaling |
|---|---|---|
| B1 | Godkend M1-pakken (Siden sidst, Sæsonmål, Legends, Records, Klubbog) uden save- og økonomiændringer | **Ja** |
| B2 | Lokal UI-nøgle `club-empire/story/seen/v1` uden for savet (gør "Last time" præcis) | **Ja** (ikke en save-ændring) |
| B3 | Sæsonmål med belønning (0,25 ME pr. Senior-mål, maks. 1/sæson, kræver nyt felt og sweep) | **Nej i 1.3.** Revurdér med E8 i 1.4 |
| B4 | Kalendersprog: "Season 44" (Senior) og "Youth season 31" / "Y31" (ungdom) i Klubbog. Evt. også i Trophies, som i dag skriver "S" for begge | **Ja**, med UX-test i TestFlight |
| B5 | Nye native afhængigheder til delekort (`react-native-view-shot`, `expo-sharing`) + evt. `NSPhotoLibraryAddUsageDescription` | **Ja i M4**, efter test på enhed |
| B6 | Delingstekst med App Store-URL og `ct=share_season` | Ja (ingen enheds-id), eller udelad URL |
| B7 | Fase B "Induct" (`ls.hof`, `LS_REV` 2) | Senere (M5), samlet med `ls.ssn` |
| B8 | M5 `rec`-sektion med seniorrekorder (publikum, største sejr, stime) | **Ja**, i samme migration som pokalen |
| B9 | Rettelse af seniorkamp-tæller i `trophyCabinet` (`views.ts:1037`) | Ja (ren view-rettelse) |

---

## 10. Gennemført, antagelser, ikke verificeret

**Gennemført [G]:**
- Kodelæsning af `game/league/{types,config,archive,careers,core,milestones,views,view,hook,migrate}.ts`, `game/engine.ts`, `context/GameContext.tsx`, `app/(tabs)/{index,league,more,_layout}.tsx`, `components/{ui,ClubBrand,Grounds}.tsx`, `constants/colors.ts`, `app.json` og `ART_LICENSE.md`. Hver datakilde er citeret med fil:linje.
- `git diff d33e6e6` på kodemapperne er tom.
- Grep bekræfter, at `ls.alu` ikke læses i `app/` eller `components/`.
- 7 HTML-prototyper genereret og renderet til PNG med Playwright/Chromium (390×844 @2x; sæsonkort 540×960 @2x = 1080×1920). Jeg har visuelt kontrolleret alle 7.
- Fund:
  - kalenderforskydningen (§1.3 pkt. 1), inkl. at Trophies allerede viser begge kalendere som "S";
  - seniorkamp-undertælling efter 120 sæsoner (`views.ts:1037`);
  - at alumner hverken har afgangsårsag eller hold pr. stint;
  - at de 12 referater præcis dækker én sæson ved sæsonslut.

**Antagelser [A]:**
- Alle estimater.
- Ydelsestal (< 2 ms, < 1 s billede).
- Legendetærsklen (150) og vægtene.
- Statusgrænserne i sæsonmål (3 point / 1 plads).
- At `ls.tsc`-interleaving er tilstrækkelig til kalenderafstemning i praksis. Den er korrekt efter koden, men ikke kørt på rigtige saves.
- At "Save Image" i delearket kræver `NSPhotoLibraryAddUsageDescription`.
- At Siden sidst forbedrer D7/D30 (der findes ingen analytics).

**Ikke verificeret:**
- Ingen tests, builds eller simuleringer er kørt.
- Intet er testet på iPhone (VoiceOver, Dynamic Type AX3, Reduce Motion, delearket).
- Prototyperne er web-renders med Inter-skrift og approksimerer RN-layoutet. Header og tab bar er forenklet.

**Ændrede filer (kun i `CLAUDE_REVIEW/next-gen/plan/`):**
- `01-historie-funktioner.md` (denne fil)
- `prototypes/01-siden-sidst.{html,png}`
- `prototypes/01b-siden-sidst-comeback.{html,png}`
- `prototypes/02-klubbog-kapitel.{html,png}`
- `prototypes/03-legendernes-mur.{html,png}`
- `prototypes/04-saesonmaal.{html,png}`
- `prototypes/05-rekorder.{html,png}`
- `prototypes/06-saesonkort.{html,png}`

Generatorscriptet ligger kun i den midlertidige scratchpad og er ikke en del af leverancen.
