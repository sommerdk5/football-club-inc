# 05 – Datamodel, migration og performance for ligasystemet

Ansvarlig: Software-arkitekt (datamodel, migration, performance) + QA. 3. december 2026, branch `claude/league-system-design`.
Grundlag: ejerens brief §3, §9 og §12, `game/engine.ts`, `game/savePersistence.ts`, `context/GameContext.tsx`, `game/fixtures/historic-saves.json`, `game/office-baseline.json`, `01-architecture-and-bugs.md`, `08-qa-testing.md` og spildesignets `01-game-design.md` i denne mappe.

**Ingen eksisterende filer er ændret.** Alle tal nedenfor er målt med de kommandoer, der står i §10. Tal for iPhone er **ikke målt**. De er en ekstrapolation og er markeret som sådan.

---

## 0. Kort fortalt

| Spørgsmål | Svar |
|---|---|
| Hvor ligger de nye data? | I **ét nyt top-niveau-felt `ls`** i den eksisterende save. Savet forbliver `version: 2`, og en revision står i `ls.rev`. |
| Bliver seniorligaen flyttet? | Nej. `g.league` forbliver den kanoniske seniorliga med uændret form og kode, så golden tests består. `ls` spejler kun seniorens historik. |
| Hvor stor bliver savet? | Målt: **15,9 KB** efter 1 time, **106 KB** efter 100 timer og **128,7 KB efter 1.000 timer**. Størrelsen flader ud efter ca. 250 timer, fordi alle lister har loft. Stresstest med ≥ 40 ungdomshold: **141 KB**. Til sammenligning er nutidens saves 3,5–34,1 KB (fixtures), og den nuværende motor når ca. 45 KB efter 1.000 sæsoner. |
| Hvor lang tid tager indlæsning? | `parseSave` + migration + validering tager **0,7–3,2 ms** i Node (stress: 8,3 ms). |
| Hvad koster en kampdag? | Én fælles ungdomskampdag for alle divisioner tager **≈ 0,11 ms** (32 hold) og 0,32 ms ved stress. |
| Hvor er den største performancerisiko? | `advance()` deep-kloner hele savet hvert sekund. Med `ls` stiger 1 s-tick fra **0,31 → 1,42 ms** ved 1.000 timer. Hvis `advance` deler `ls` i stedet for at klone den (en lille ændring, foreslået i §6.3), er prisen **0,33 ms**, altså uændret. |
| Er migrationen sikker? | Prototypen er testet på **alle 37 fixtures** (29 historiske + 4 office-baseline + 2 v1 + 2 nye) og **3.600 fuzz-migrationer**: 4.471 assertions, 0 fejl. Den er additiv (ingen eksisterende byte ændres), idempotent (byte-lig ved 2. kørsel) og deterministisk. |
| Skal versionen bumpes? | **Nej.** Målt: med `version: 3` afviser en ældre build savet og falder tilbage til backuppen. I testen blev **3 sæsoners fremskridt rullet tilbage** (inkl. evt. køb i perioden). Med `version: 2 + ls` åbner den ældre build savet direkte og bevarer `ls` byte-identisk. |
| Hvad med RNG? | Ligaen bruger en **tilstandsløs tæller-hash** (`hashInts(seed, dept, div, gruppe, sæson, runde, kamp)`) og læser eller skriver aldrig `g.rng`. Det er målt for alle fixtures, og den eksisterende motor giver byte-identisk resultat med og uden `ls`. |

---

## 1. Udgangspunkt i koden (fakta, som designet bygger på)

1. **Save-format:** `Game` med `version: 2` gemmes som én JSON-streng under `club-empire/save/v1`. `parseSave` = `migrate` + streng validering + reparation efter validering (`organizeTeams`, `liftOpponents`). En anden version end 2 afvises (`engine.ts:982`; testet i `save-compat.check.ts` C "version 3").
2. **Ukendte felter overlever.** `parseSave` fjerner ikke ukendte nøgler, og `advance`/`act` kloner med `JSON.parse(JSON.stringify(g))`, som bevarer dem (testet i `save-compat.check.ts` D med `futureField`). **Det er fundamentet for additiv migration.**
3. **Hvor den gamle validering er streng**, og hvor nye data derfor ikke må ligge: `teams.length === 5`, `teams[4] <= 1`, kendte `offices` skal være booleans, `facilities`/`stadium`/`stock` skal være naturlige tal, og `config` valideres (`validConfig`). Et andet seniorhold i `g.teams[4]` eller et nyt element i `teamSize` ville derfor få ældre builds til at afvise savet. **Alt nyt skal ligge i `ls`.**
4. **Hold har i dag ingen identitet.** `g.teams[d]` er et *antal*, og `p.team` er et positionelt indeks, som `organizeTeams` beregner forfra ved hver `advance`, `act` og indlæsning (`players.forEach((p, i) => p.team = floor(i/size))`). Spillere glider derfor mellem A og B, når nogen forlader holdet. Til gengæld **falder `g.teams[d]` aldrig for juniorafdelinger** (`Math.max(g.teams[d], …)`), og Senior er 0 eller 1. **Holdpladsen (afdeling, indeks) er derfor stabil og kan bære et stabilt hold-id.**
5. **Spiller-id'er er stabile.** `nextId` vokser monotont, og id'er genbruges aldrig. Men spillere *fjernes* fra `players[]` ved salg, pension og frafald, og så er navnet væk. Karriereloggen skal derfor selv gemme navn og nationalitet.
6. **Eksisterende lofter:** `league.reports` ≤ 12, `league.history` ≤ 120, `events` ≤ 30, `cashShopRateHistory` ≤ 60. `SeasonRecord` indeholder ikke W/D/L.
7. **Skrivefrekvens** (`GameContext.tsx`): hvert 5. sekund i forgrunden (`JSON.stringify` af hele savet), ved skift til baggrund, efter køb (`saveImmediately`) og efter offline-afregning. Tick: `advance(g, dt)` hvert sekund, og **hver tick deep-kloner hele savet** (`engine.ts:85`).
8. **Backup** (`savePersistence.ts`): ved hver *vellykket indlæsning* gemmes den rå primary som `…:backup`. En ulæselig primary bevares under `…:unreadable:<ts>`, og så indlæses backuppen.
9. **Seniorkampen bruger `g.rng`** (7 kaldsteder: `poisson`, `makeOpponents`, `seasonCareers` …). Golden-tallene i `engine.check.ts` afhænger af præcis den rækkefølge.

---

## 2. Foreslået save-skema

Den fulde, typecheckede definition ligger i `prototype-migration/league-schema.ts`. Kort version:

```ts
// Game får ét nyt, valgfrit felt. version forbliver 2.
type Game = /* uændret */ & { ls?: LeagueSystem };

type LeagueSystem = {
  rev: number;                 // additiv skemarevision inde i version 2 (prototype: 1)
  seed: number;                // identityHash('league:' + identitySeed): deterministisk for gamle saves, aldrig g.rng
  cal: { season: number; round: number; md: number }; // fælles kalender; md = global, monoton kampdagstæller (tidsstempel)
  nextTeamId: number;          // id'er genbruges aldrig
  teams: ClubTeam[];           // alle hold nogensinde (opløste beholdes til historikken)
  divs: DivState[];            // kun divisioner/grupper med mindst ét eget hold i denne sæson
  recent: RecentResult[];      // ring, 80: seneste resultater på tværs af klubben (kampdagsoversigt)
  rec: Records[];              // rekorder PR. AFDELING (index = dept), så hver afdelingsside har sin rekordbog
  cab: Trophy[];               // aggregeret trofæskab: [teamId, kind, div, count, first, last]
  car: Career[];               // karriere for hver nuværende spiller
  alu: Alumnus[];              // ring/top 300: bemærkelsesværdige tidligere spillere
  aluAgg: [number, number, number]; // øvrige tidligere spillere, kun tællere
  hof: HallOfFame[];           // top 100 frosne snapshots
  book: [number, string][];    // historiebog: kun begivenheder (titel/op/ned) pr. sæson, ring 200
  sen: [number, number, number]; // senest spejlede senior [report-sæson, report-runde, historik-sæson]
};

type ClubTeam = {
  id: number; d: number; s: number;   // stabilt id + afdeling + holdplads (bogstav afledes: A..Z, AA..)
  c: number; cm: number; x?: number;  // createdAt (sæson, kampdag; -1 = fandtes før ligasystemet), dissolvedAt (sæson)
  div: number; best: number; pend?: 1;// nuværende/bedste division; pend = venter på sæsonstart (registrering)
  row: Row5;                          // indeværende sæson [w,d,l,gf,ga] (Senior: g.league.table er kanonisk)
  form: string;                       // "WWDLF" – sidste 5; F = tabt uden kamp, X = vundet uden kamp
  tot: Row5; fo: [number, number];    // all-time; [forfeits tabt, walkovers vundet]
  stk: [number, number, number, number]; // aktuel/bedste sejrsstime og ubesejrede stime
  ttl: [number, number, number];      // mesterskaber, oprykninger, nedrykninger
  hist: TeamSeason[];                 // ring, sidste 20 sæsoner: [sæson, div, pos, w, d, l, gf, ga, flags]
  top: TeamSeason[];                  // holdets 3 bedste sæsoner nogensinde
};
type DivState = { d: number; div: number; grp: number; m: number[]; r: number[]; partial?: 1 };
//   m: fast medlemsrækkefølge. >0 = eget hold-id, <0 = fiktiv modstander -(i+1), REGENERERES fra seed.
//   r: flade rækker, 5 tal pr. medlem. Kampprogrammet lagres ikke: det er et cirkel-round-robin over m.
type Career = { id; n; na; j; k; pk; st: Stint[]; sg };  // st: [dept, teamId, fraSæson, kampe, mål]
type Alumnus = [id, navn, nat, fra, til, k, peakLevel, pathMask, kampe, mål, seniorKampe, seniorMål];
type HallOfFame = [id, navn, nat, optagetSæson, pathMask, kampe, mål, seniorKampe, seniorMål, peakLevel, titler];
```

### 2.1 Designregler

- **Ét navnerum (`ls`).** Det gør migration, validering, forward-compat og "ældre build bevarer feltet" trivielle at teste.
- **Senior forbliver i `g.league`.** `ls` gemmer kun det, `g.league` mangler: holdets hold-id, form, totaler, stimer, trofæer og spejlet historik. Seniorens tabel og modstandere lagres ikke to gange.
- **Fiktive modstandere, kampprogram og modstander-mod-modstander-resultater lagres ikke.** `opponent(seed, d, div, grp, season, i)` giver altid samme navn, farve og styrke. Kampprogrammet er en ren funktion `pairings(n, round)`. Kun tabelrækkerne (5 tal pr. hold) gemmes, fordi egne holds resultater afhænger af spillerniveauer på kampdagen og ikke kan genberegnes.
- **Alt, der vokser med spilletid, er enten en tæller eller en ring med loft** (`CAP` i skemaet). Validatoren afviser saves over lofterne.
- **Tuples for lange, sjældent læste lister** (sæsoner, trofæer, alumner, HoF og resultater), objekter for få og ofte læste elementer (hold, divisioner).
- **Forfeits er særskilte overalt** (ejerens krav: Children 5v5, Youth 8v8, resten 11v11, og et hold uden nok spillere taber):
  - I `form` vises de som `F` og `X`.
  - I `recent` har de flag 1/2.
  - I tabellen tæller de som 0–3.
  - `fo` tæller dem særskilt.
  - De **tæller aldrig** i `bigWin`, `bigLoss`, `winStreak` eller `unbeaten`. Et forfeit nulstiller det tabende holds stimer, og en walkover forlænger ikke vinderens.
  - Testet i prototypen (afsnit E).
- **Afdelingsvisninger er billige.** Stillingen for en afdeling er `ls.divs.filter(D => D.d === dept)` (højst ~3–15 grupper à 6–8 rækker). Rekorder ligger allerede pr. afdeling (`rec[dept]`), og holdsiden er `ls.teams.find(id)`. Ingen visning skal gennemløbe historik for at tegne en stilling.

### 2.2 Stabil holdidentitet (brief §3)

- `ClubTeam.id` er et tal fra `nextTeamId`, som aldrig genbruges. `(d, s)` er holdpladsen. Spildesignet (`01-game-design.md` §3.2) foreslår id = `dept:index`. Det virker i dag, fordi pladser aldrig forsvinder, men **et tal koster intet og overlever en fremtidig opløsning, sammenlægning eller et loft over ligahold** (fx "maks. 3 ligahold, D+ er udviklingsgrupper"). Så kan en ny "Children D" få en ny identitet, i stedet for at arve en gammel holdhistorik.
- Holdet ejer sin historik. Spillernes vandring mellem A og B (positionel sortering i `organizeTeams`) **er ikke et klubskifte**. Karriereloggen starter kun et nyt "stint" ved afdelingsskifte og husker det hold, spilleren først spillede for i afdelingen. (Første prototypeversion lavede et stint ved hvert A/B-skift. Det gav 34,9 KB karrierer ved 1.000 timer mod nu 23,0 KB; se `simulations/arch-league-save-size-v1-stints-per-team.out`.)
- Nye hold: `pend: 1`, og de går ind i ligaen ved næste sæsonstart i bunddivisionen. Det matcher spildesignets "registreres kun ved sæsonstart".
- Flere egne hold i samme division: datamodellen understøtter parallelle grupper (`grp`) og et loft `MAX_CLUB_TEAMS_PER_GROUP`. Prototypen bruger 4. Spildesignet anbefaler 1 (egne hold mødes aldrig). Med 1 bliver hver gruppe mindre, men der kommer flere grupper. Lagringen pr. eget hold er den samme (én gruppe ≈ 6–8 × 5 tal).
- **Flags, spildesignet kræver** og som allerede er plads til i `TeamSeason.flags`: 1 mester, 2 op, 4 ned, 8 åbningssæson, 16 W/D/L ikke registreret (senior før migration). Reserveret: 32 "promotion blocked" og 64 "moved down by sibling".

### 2.3 Historiebog (brief §9) – hvad der gemmes, og hvordan

| Brief-krav | Lagring | Loft |
|---|---|---|
| Kampe, W/D/L, mål | `ClubTeam.tot` + `row` + `DivState.r` | fast (5 tal pr. hold) |
| Mesterskaber, op- og nedrykninger | `ttl` + `cab` (aggregeret pr. hold/type/division) + `book` (begivenheder pr. sæson) | `cab` ≤ hold × 2 × divisioner, `book` 200 sæsoner |
| Største sejre, længste stimer | `rec[dept]` (forfeits undtaget) | 7 pr. afdeling |
| Mest succesfulde hold | afledes af `ttl`/`tot`/`top` | – |
| Topscorere | `Career.st[].goals`, `rec[dept].topScorerSeason`, alumni/HoF | – |
| Spillere fra Children til Senior | `Career.k === 0` + `pathMask` (bit pr. afdeling) | 1 pr. nuværende spiller, 300 alumner |
| Legender / Hall of Fame | `hof` (frosne snapshots med navn) | 100 |
| Historiske sæsoner | holdets `hist` (20), `top` (3), `book` (200), senior: `g.league.history` (120, eksisterende) | se kolonnen |

**Ærlighed om data før migrationen:** Gamle saves har ingen W/D/L pr. sæson, ingen målscorere og ingen spillerhistorik. Migrationen opfinder intet:
- Senior-sæsoner fra `g.league.history` får flag 16 ("W/D/L ikke registreret").
- Karrierer får `k` = den afdeling, spilleren var i ved migrationen ("sporet fra Talent").
- Rekorder får `since` = migrationssæsonen.

**Kold lagring (valgfri, ikke nødvendig ved de målte størrelser):** Ønsker ejeren *hele* sæsonhistorikken for alle hold i 1.000+ timer (25–40 hold × 1.000 sæsoner ≈ 0,5–1 MB), skal den ikke ligge i hovedsavet, der klones hvert sekund. Den skal så ligge i en separat AsyncStorage-nøgle (`…:history:<sæsonblok>`), der skrives append-only ved sæsonslut og indlæses lazily på historikskærmen. Ulempen er, at backuppen kun dækker hovedsavet og at to nøgler ikke skrives atomisk. Det kan løses med idempotente skrivninger pr. sæsonblok og de seneste 3 sæsoner inline. **Anbefaling: start uden kold lagring.** Lofterne ovenfor dækker briefens behov, og målingen i §4 viser, at hovedsavet holder sig under 150 KB.

---

## 3. Migration fra version 2

### 3.1 Strategi: additiv, ingen versionsbump

`migrateLeague(g)` = **init** (kun hvis `ls` mangler) + **sync** (altid). Den kaldes i `parseSave` *efter* validering og `organizeTeams` (samme sted som `migratePlayerIdentities`). I den rigtige implementering kaldes sync også fra de hændelser, der ændrer hold og spillere (promote, sell, pension, rekruttering), så den ikke skal deep-klone.

**Init:**
1. `seed = identityHash('league:' + identitySeed)`. `identitySeed` sættes i forvejen deterministisk for legacy-saves ud fra klubnavnet. Der bruges ingen `Date.now()` og ingen `g.rng`.
2. **Hold-id'er:** for hver afdeling `d = 0..4` og hver plads `s < g.teams[d]` oprettes et hold i fast rækkefølge (afdeling, plads). Id'erne bliver derfor de samme på alle enheder og ved hver kørsel. `cm = -1` betyder "fandtes før ligasystemet".
3. **Startdivision:**
   - Ungdomshold starter i **bunddivisionen** (5/10/10/10), som briefen kræver ("nye hold starter i laveste division").
   - Senior beholder `g.league.division`. Den er ikke kopieret, men spejlet ved hver sync.
   - *Alternativ til godkendelse:* seed store eksisterende akademier højere efter styrke. Det er fravalgt i prototypen, fordi det er en spilbalancebeslutning, og fordi bunddivisionen giver veteraner nye mål.
4. **Kalender:** `cal.season = g.league.season`, `round = 0`. Ungdomsligaerne starter en frisk sæson, og seniorens igangværende sæson røres ikke (se §8 om fælles kalender).
5. **Karrierer:** én pr. nuværende spiller, med `k` = nuværende afdeling og navn og nationalitet kopieret.
6. **Seniorhistorik:** `g.league.history` (≤ 120) spejles til seniorholdets `hist`, `ttl` og `cab`. `g.league.reports` (≤ 12) spejles til form, totaler og rekorder. `sen` markerer, hvad der er spejlet.

**Sync (idempotent):**
- Nye holdpladser får nye id'er. Pladser, der forsvinder, får `x` (opløst). Ingen sletning.
- Nye spillere får karrierer. Afdelingsskift giver et nyt stint. Spillere, der er væk, flyttes til alumner, HoF eller tællere.
- Seniorrapporter og -historik nyere end `sen` spejles én gang.

**Det bevares uændret (målt byte-identisk for alle fixtures):** spillere (id, navn, nationalitet, afdeling, hold, niveau, alder, pensionsflag), `teams`, `unlocked`, `cash`, `facilities`, `stadium`, `stadiumOwned`, `offices`, `stock`, `fans`, hele `league` (division, sæson, runde, tabel, modstandere, rapporter, historik, best, liftedSeason), `events`, `claimed`, `shopReceiptIds`, `testAdClaimedAt`, `cashShopRateHistory`, `config`, `rng`, `identitySeed`, `nextId`, `lastSeen` og `clockDebtSeconds`. Remove Ads ligger ikke i savet (RevenueCat-entitlement), så migrationen kan ikke røre det.

### 3.2 Bevis: prototype mod alle fixtures (kørt)

`prototype-migration/league-migrate.check.ts` → `simulations/arch-league-migrate.out`:

```
fuzz: 300 sequences, 3600 migrations, all idempotent + valid
LEAGUE MIGRATION PROTOTYPE: 37 fixtures (29 historic + 4 office-baseline + 2 v1 + 2 current), 4471 assertions passed in 30.7 s
```

For hver af de 37 fixtures er følgende kontrolleret:
- Inputtet muteres ikke.
- `migrate(migrate(x))` er dybt og byte-lig `migrate(x)`.
- Savet uden `ls` er byte-lig `parseSave(input)`.
- `validateLeague` giver ingen fejl.
- Der er én hold-id pr. holdplads, og id'erne er unikke.
- Ungdomshold står i bunddivisionen, og senior står i `g.league.division`.
- Der er én karriere pr. spiller.
- Oprykninger og rapporter er spejlet præcis én gang.
- **Den nuværende `parseSave` (ældre build) accepterer savet, bevarer `ls` byte-identisk og spiller nøjagtig som uden `ls`.**
- Reload + migrate er en no-op.
- `g.rng` er uændret efter 30 ungdomskampdage, og intet uden for `ls` ændres.

Derudover er følgende kontrolleret:
- **B:** den eksisterende motor giver byte-identisk resultat over 3 sæsoner med og uden `ls`, og den skriver aldrig til `ls`.
- **C:** en ældre build spiller 1 sæson på en migreret save. Bagefter er præcis 12 seniorkampe og 1 historiklinje indhentet, nye spillere har fået karrierer, og hold-id'er er ikke genbrugt.
- **D:** determinisme (200 kampdage, reload, andet frø).
- **E:** forfeit (`FFFFF`, `fo[0] = 5`, 0–3, ingen rekord).
- **F:** 13 slags korrupte `ls` afvises, og et højere `rev` tolereres.
- **G:** fuzz, hvor en tilfældig fixture får 12 tilfældige operationer (gammel `advance`, `autopilot`, ungdomskampdage, reload, `promote`, `sell`). Efter hver operation tjekkes idempotens, gyldighed, monotone hold-id'er, aktive hold = pladser og karrierer = spillere.

Den samlede prototype (`league-core.ts`, `league-schema.ts`) typechecker med `strict`.

### 3.3 Nedgradering: ældre build åbner en nyere save (målt)

`simulations/arch-league-downgrade.ts` bruger den ægte `loadSave` og `parseSave` med falsk AsyncStorage:

```
A additiv (version 2 + ls): loaded from primary; senior season 9 (new build was at 9, 0 seasons rolled back); ls kept=true; cash identical
B versionsbump (version 3): loaded from backup; senior season 6 (new build was at 9, 3 seasons rolled back); ls kept=false; cash DIFFERENT;
  unreadable primary preserved as club-empire/save/v1:unreadable:1700000000001
```

- **Ved versionsbump** afviser den ældre build savet, bevarer det som "unreadable" og indlæser backuppen. Backuppen er den *rå save fra seneste vellykkede opstart* af det nye build, dvs. en v2-save fra *før* den nye build havde skrevet. Spilleren mister dermed alt siden den opstart, inklusive Club Cash-køb, hvis receipts kun står i den tabte save. Der står en meddelelse, men progressionen er rullet tilbage.
- **Ved additiv `ls`** indlæses savet normalt, og `ls` bevares. Den ældre build kan spille senior videre. Ungdomsligaerne står stille imens (de findes ikke i den build), og ved næste opgradering indhenter sync seniorens fremskridt (testet i C).
- **Kendt begrænsning:** spiller den ældre build mere end 12 seniorkampe, kan kun de sidste 12 W/D/L-resultater spejles (`reports`-ringen). Historiklinjer (≤ 120) spejles fuldt. Det kan accepteres for en sjælden nedgradering.

**Regler for fremtidige revisioner af `ls`:**
1. `ls.rev > LS_REV` (nyere revision): validér kun de felter, denne build kender, og **lad resten være urørt**. Behandl ligaen som "skrivebeskyttet", til appen opdateres (prototypens `validateLeague` gør det første).
2. Tilføj felter i `ls`, og omdøb eller fjern aldrig. Skal noget ændre betydning, så tilføj et nyt felt.
3. Gem `ls.minReader` (laveste `rev`, der må *skrive* savet), hvis en ændring engang ikke kan tolereres af ældre builds. Det giver en ærlig "Update the app"-meddelelse i stedet for et tilbagerul.
4. `version: 3` bruges kun, hvis en ældre build *ikke* må åbne savet (fx hvis `g.league` en dag omdannes). Det kræver samtidig en ny backupregel (se næste afsnit).

### 3.4 Backup

- Der skrives backup ved hver vellykket indlæsning. Første opstart af liga-buildet gemmer altså den **præ-liga-save** som backup, før migrationen skriver noget. Det er godt: fejler migrationen, kan backuppen indlæses af *begge* builds.
- **Anbefaling:**
  - Gem desuden **én gang** en permanent `…:pre-league`-kopi af den rå save ved første migration. Det er en nøgle, der aldrig overskrives og koster ≤ 35 KB.
  - Validér `ls` i `parseSave` **efter** den eksisterende validering. Fejler kun `ls`, skal savet ikke afvises (`ls` er afledt data). Bevar i stedet den defekte `ls` under `…:unreadable:<ts>`, sæt `ls` til `undefined`, og kør init igen.
  - Spilleren beholder dermed altid klub, penge og køb. Kun ungdomshistorikken kan gå tabt, og den er bevaret til support.
  - Det adskiller sig fra den nuværende regel ("never repair") og kræver ejerens godkendelse.

---

## 4. Save-størrelse over 1.000 timer (målt)

`simulations/arch-league-save-size.ts` (`.out` i samme mappe):
- 12.000 kampdage à 5 min = 1.000 timer, med den ægte motor (manager-autopilot + `advance`).
- Efter hver seniorkampdag kører `migrateLeague` (sync) og én ungdomskampdag for alle divisioner.
- Ungdomsformat i prototypen: 8 hold pr. gruppe, 14 runder og maks. 4 egne hold pr. gruppe. Spildesignets anbefaling (6 hold, 1 eget hold) gør `divs` mindre, men ændrer ikke størrelsen pr. hold.

| Timer | Hold C/Y/T/A/S | Spillere | **Save KB** | heraf `ls` | `g.league` | `ls.teams` | karrierer | alumner | HoF | book | parse+migrate+validate | 1 s-tick med `ls` | uden `ls` | **`ls` delt** | ungdomskampdag |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 5/1/1/1/0 | 50 | **15,9** | 6,7 | 1,3 | 1,3 | 4,2 | 0 | 0 | 0 | 0,73 ms | 0,12 ms | 0,06 | 0,06 | 0,08 ms |
| 10 | 6/1/1/1/1 | 65 | **34,9** | 13,6 | 8,0 | 3,8 | 6,3 | 0 | 0 | 0,1 | 0,84 | 0,35 | 0,16 | 0,17 | 0,13 |
| 25 | 13/1/1/1/1 | 155 | **61,9** | 29,3 | 11,7 | 9,0 | 14,8 | 0,3 | 0,3 | 0,6 | 1,29 | 0,58 | 0,32 | 0,34 | 0,12 |
| 100 | 15/5/3/8/1 | 180 | **106,0** | 64,2 | 18,2 | 21,9 | 23,8 | 5,3 | 3,0 | 3,4 | 2,40 | 1,14 | 0,29 | 0,29 | 0,11 |
| 250 | 15/5/3/8/1 | 180 | **127,3** | 82,9 | 20,8 | 22,6 | 23,0 | 16,5 | 5,3 | 8,2 | 3,20 | 2,05 | 0,44 | 0,45 | 0,11 |
| 1.000 | 15/5/3/8/1 | 180 | **128,7** | 84,2 | 20,8 | 22,7 | 23,0 | 17,4 | 5,4 | 7,8 | 3,00 | 1,42 | 0,31 | 0,33 | 0,11 |

- **Til sammenligning:** nutidens fixtures er 3,5 / 17,9 / 34,1 KB (min/median/max). Den nuværende motor uden liga ligger på ca. 45 KB efter 1.000 sæsoner (`01-architecture-and-bugs.md`; her 128,7 − 84,2 = 44,5 KB).
- **Stress** (≥ 40 ungdomshold, 15/10/10/10/1, 12.000 ekstra kampdage, alle ringe fulde): **141,1 KB**, `ls` 96,6 KB. Parse+migrate+validate 8,3 ms, tick 1,77 ms og ungdomskampdag 0,32 ms. Gyldig.
- **Kørsel:** 382 s i alt, hvoraf den eksisterende motor + autopilot brugte 359 s. Prototypens sync inkl. `structuredClone` tager 1,62 ms pr. kampdag. Den implementerede version skal synce event-drevet og uden kloning (§3.1).
- Savet **flader ud efter ca. 250 timer.** Fra 250 til 1.000 timer vokser det kun 1,4 KB, fordi alle lister har loft (alumner 300 + 1.040 aggregeret, HoF 100, trofælinjer 200, `nextId` 1.521).

**Hvad lofterne og kodningen sparer (målt):**

| Tiltag | Effekt |
|---|---|
| Fiktive modstandere, kampprogram og deres indbyrdes resultater regenereres | Der gemmes 5 tal pr. hold pr. gruppe i stedet for navne, styrker og kampe. Uden regenerering ville kampprogrammet (8 hold × 14 runder × 4 kampe) og modstanderprofiler fylde ~2–4 KB *pr. gruppe* (estimat, ikke målt) |
| `book` gemmer kun begivenheder i stedet for hver holdlinje | Stress: **81,3 → 8,1 KB** (målt i prototypens 1. version) |
| Stint kun ved afdelingsskift, ikke ved A/B-sortering | Karrierer ved 1.000 timer: **34,9 → 23,0 KB**, og hele savet **139,7 → 128,7 KB** |
| Tuple-kodning af karrierer og hold (ikke indført, målt ved 100 timer) | Karrierer **24,3 → 15,9 KB** og hold **22,4 → 18,1 KB**, i alt −12,7 KB. Prisen er dårligere læsbarhed og migrerbarhed. *Anbefaling:* indfør kun for karrierer, hvis budgettet strammes |
| Holdets `hist` er 20 sæsoner | Det er den største post i `teams` (14,6 af 22,4 KB ved 100 timer). Med 10 sæsoner halveres den |

**Ekstrapolation til flere hold:** Pris pr. eget hold med fuld `hist` er ≈ 0,7 KB (stress: 33,8 KB / 46 hold), og pris pr. spiller ≈ 0,13 KB. Med spildesignets loft (maks. 3 ligahold pr. juniorafdeling = 13 ligahold) bliver `teams` mindre end målt her (32 hold, fordi prototypen lader alle hold spille).

---

## 5. RNG-isolation

- **Den nye liga bruger aldrig `g.rng`.** Al tilfældighed kommer fra `stream(hashInts(ls.seed, kind, dept, div, grp, season, round, match))`. Det er en mulberry32-strøm, hvis tilstand kun lever i en lokal closure og aldrig gemmes. Der er derfor **ingen RNG-tilstand i savet**, og en kampdag kan genberegnes isoleret (nyttigt til support og til "replay" af en kampdag i UI).
- Konsekvenserne er målt:
  - `g.rng` er uændret efter migration og 30 ungdomskampdage for alle 37 fixtures.
  - Den eksisterende motor giver byte-identisk resultat med og uden `ls`.
  - **Golden-tallene i `engine.check.ts` m.fl. forbliver gyldige**, så længe seniorkampen ikke ændres.
- `seed` afledes af `identitySeed` med en anden præfiks-streng (`'league:'`), så spillernavne og ligaresultater ikke er korrelerede.
- Vagt i CI: `grep "rand(g)" game/league*.ts` = 0 (se 06 §2.3).
- **Advarsel:** flyttes seniorkampen ind i den fælles kampdag med et andet format (spildesignets 6 hold / 10 kampe), ændres `g.rng`-forbruget og `config.matchesPerSeason`. Så *skal* golden tests rebaselines, og det skal være en bevidst, godkendt ændring med egen PR. Dette dokument forudsætter, at senior forbliver 7 hold / 12 kampe, til ejeren beslutter andet.

---

## 6. Performancebudget

### 6.1 Målt i Node 22 (container, V8 JIT)

| Operation | Hyppighed | Målt (1.000 timer) | Målt (stress) |
|---|---|---|---|
| `parseSave` + `migrateLeague` + `validateLeague` | kold start | 3,0 ms | 8,3 ms |
| `JSON.stringify(save)` | hvert 5. s + baggrund + køb | 0,68 ms | – |
| JSON deep-clone (`advance` gør det hvert sekund) | 1 Hz | 1,37 ms ved 129 KB, 2,09 ms ved 203 KB, 3,76 ms ved 362 KB | – |
| 1 s-tick `advance(g,1)` med `ls` | 1 Hz | **1,42 ms** | 1,77 ms |
| 1 s-tick uden `ls` / med delt `ls` | 1 Hz | **0,31 / 0,33 ms** | – |
| Ungdomskampdag (alle divisioner, regenerering af modstandere, karrierer, rekorder) | hvert 5. min | **0,11 ms** | 0,32 ms |

### 6.2 Ekstrapolation til iPhone (ikke målt)

Expo 58 / RN 0.88 kører Hermes. Hermes har ingen JIT for almindelig JS, men `JSON.parse`/`stringify` er native. Erfaringsmæssigt er ren JS-beregning 3–15× langsommere end Node/V8 på en desktop-CPU, og JSON 2–5× langsommere. Det giver følgende **estimater**:

| Operation | Node | iPhone-estimat | Budget (forslag) |
|---|---|---|---|
| Kold start: parse + migrate + validate | 3 ms | 10–45 ms | ≤ 50 ms |
| 1 s-tick med deep-klonet `ls` | 1,4 ms | 4–20 ms | **≤ 4 ms** |
| 1 s-tick med delt `ls` | 0,33 ms | 1–5 ms | ≤ 4 ms |
| Save-skrivning (stringify + AsyncStorage) | 0,7 ms + I/O | 3–10 ms + I/O | ≤ 10 ms, maks. hvert 5. s |
| Ungdomskampdag | 0,1–0,3 ms | 0,5–5 ms | ≤ 16 ms (én frame) |

**Det skal måles på en fysisk iPhone** (06 §5 D) med en 1.000-timers save. Tallene ovenfor er kun til planlægning.

### 6.3 Anbefalinger

1. **Del `ls` i `advance()` i stedet for at deep-klone den.** `ls` ændres kun på kampdage og ved sync. Målt: tick 1,42 → 0,33 ms ved 1.000 timer, altså uden merpris i forhold til i dag. Implementering: `clone({...input, ls: undefined})` og genvedhæft `input.ls`. Liga-koden ændrer `ls` immutabelt (kopi af den ændrede gruppe/hold) på kampdagen, så React-sammenligning fortsat virker. Ændringen ligger i engine-kernen og skal i liga-PR'en med test af, at `ls` aldrig muteres in place uden for kampdagen.
2. **Skrivefrekvens uændret** (5 s). Ved 129 KB koster stringify < 1 ms i Node. AsyncStorage på iOS skriver ≤ 2 MB pr. nøgle uden problemer. Der er ingen grund til en separat nøgle ved de målte størrelser.
3. **Kampdagen beregnes i ét synkront skridt** (< 1 ms). Resultaterne *vises* derefter trinvist i UI'et (animation), ikke beregnes trinvist.
4. **Render:**
   - Appen bruger i dag kun `ScrollView` (ingen `FlatList`).
   - Tabeller (6–8 rækker), kampdagslisten (≤ 13–40 linjer) og formkurver kan forblive `View`/`ScrollView`.
   - Lister, der kan blive lange, skal bruge `FlatList` med `getItemLayout` (fast rækkehøjde) og `initialNumToRender ≈ 12`. Det gælder alumner (300), HoF (100), historiebog (200 sæsoner), trofæskab og karrierelister.
   - Selectors memoiseres på `ls`-referencen. Med delt `ls` ændres referencen kun på kampdage, så der er ingen re-render hvert sekund.
5. **Sync event-drevet**, ikke med `structuredClone` ved hver kampdag som i prototypen (1,6 ms). Sync i `parseSave` er stadig sikkerhedsnettet for nedgradering og fejl.

---

## 7. Validering (det, `parseSave` skal udvides med)

Prototypens `validateLeague` afviser bl.a.:
- dublerede eller for store hold-id'er
- `null`/NaN i rækker
- ugyldige formtegn
- division uden for ligaen
- ukendte medlemmer i en gruppe
- forkert rækkelængde
- historik over loft
- karriere-id ≥ `nextId`
- runde uden for sæsonen
- forkert `sen`
- rekorder, der ikke er pr. afdeling

Alt dette er testet. Det kører på ca. 0,1–0,5 ms. Se §3.4 for, hvad der bør ske ved en defekt `ls` (geninit + bevaring frem for afvisning; kræver godkendelse).

---

## 8. Åbne beslutninger (kræver ejerens/spildesignets godkendelse)

| # | Beslutning | Arkitekturens anbefaling |
|---|---|---|
| A1 | Versionsbump eller additiv | **Additiv (`version: 2` + `ls.rev`)**. Målt tilbagerul ved bump. |
| A2 | Fælles kalender, også for senior? | Datamodellen understøtter begge. At flytte senior til et nyt format ændrer `g.rng`-forbrug og golden tests, så det skal være en særskilt PR. |
| A3 | Startdivision for eksisterende ungdomshold | Bunddivisionen (brief). Alternativ: seed efter styrke. |
| A4 | Defekt `ls`: afvis hele savet eller geninit `ls` | Geninit + bevar kopien (spilleren mister aldrig klub og køb). |
| A5 | Fuld historik i kold lagring | Nej, ikke nu. Lofterne giver ≈ 130–140 KB. |
| A6 | Tuple-kodning af karrierer | Kun hvis budgettet strammes (−8 KB). |
| A7 | Antal egne hold pr. gruppe | Spildesignet: 1. Datamodellen: parameter (prototypen brugte 4). |

---

## 9. Filer

| Fil | Indhold |
|---|---|
| `prototype-migration/league-schema.ts` | Typer og lofter (forslaget til save-skema) |
| `prototype-migration/league-core.ts` | `migrateLeague` (init + sync), `validateLeague`, `playYouthMatchday`, regenererede modstandere, tilstandsløs RNG |
| `prototype-migration/league-migrate.check.ts` | Test mod alle fixtures + golden-sikkerhed + nedgradering + determinisme + forfeit + korrupte data + fuzz |
| `simulations/arch-league-migrate.out` | Resultat: 37 fixtures, 4.471 assertions, 3.600 fuzz-migrationer, 0 fejl |
| `simulations/arch-league-save-size.ts` / `.out` | 1.000-timers-måling + stress + klon-omkostning |
| `simulations/arch-league-save-size-v1-stints-per-team.out` | Samme måling med første karrieredesign (til sammenligning) |
| `simulations/arch-league-downgrade.ts` / `.out` | Ældre build åbner ny save: additiv mod versionsbump |
| `simulations/arch-league-encoding.ts` / `.out` | Tuple- mod objekt-kodning |

## 10. Kommandoer (kørt fra `/home/user/fci-league`, Node 22.23.5)

```bash
B="--banner:js=import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);"
E=artifacts/api-server/node_modules/.bin/esbuild
$E CLAUDE_REVIEW/league-system/prototype-migration/league-migrate.check.ts --bundle --platform=node --format=esm --outfile=/var/tmp/league-migrate.check.mjs --log-level=error "$B"
node /var/tmp/league-migrate.check.mjs 300
$E CLAUDE_REVIEW/league-system/simulations/arch-league-save-size.ts --bundle --platform=node --format=esm --outfile=/var/tmp/arch-league-save-size.mjs --log-level=error "$B"
node /var/tmp/arch-league-save-size.mjs 1000        # ca. 6,5 min
$E CLAUDE_REVIEW/league-system/simulations/arch-league-downgrade.ts --bundle --platform=node --format=esm --outfile=/var/tmp/arch-league-downgrade.mjs --log-level=error "$B"
node /var/tmp/arch-league-downgrade.mjs
$E CLAUDE_REVIEW/league-system/simulations/arch-league-encoding.ts --bundle --platform=node --format=esm --outfile=/var/tmp/arch-league-encoding.mjs --log-level=error "$B"
node /var/tmp/arch-league-encoding.mjs
# strict typecheck af prototypen (tsconfig i /var/tmp/lstc: strict, noEmit, moduleResolution Bundler,
# resolveJsonModule, skipLibCheck, files = league-core.ts + league-schema.ts):
cd artifacts/club-empire && ./node_modules/.bin/tsc -p /var/tmp/lstc/tsconfig.json
```

**Ikke kørt:** de eksisterende `game/*.check.ts`, fordi ingen eksisterende fil er ændret, og alt på iPhone eller simulator.
