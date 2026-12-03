# 09 – Migrationssikkerhed for ungdomsligaen (L1)

**Status:** teknisk kerne implementeret på `claude/league-l1-core`. Ingen UI. Dokumentet beskriver, hvordan ligadata (`ls`) indlæses, migreres, repareres, sættes i karantæne og rulles tilbage. Det indeholder også reglerne for, hvornår `ls.rev` og savets top-level `version` skal hæves (T1, T3).

Kode: `artifacts/club-empire/game/league/migrate.ts` (pipeline), `game/league/hook.ts` (motorkroge), `game/savePersistence.ts` (lagernøgler), `game/engine.ts` (markeret `League (L1)`).

---

## 1. Datamodel i savet

| Felt | Type | Betydning |
|---|---|---|
| `version` | `2` (uændret) | Savets top-level format. Ligaen ændrer det **ikke**. |
| `ls` | valgfrit objekt | Hele ungdomsligaens tilstand. Additivt felt: builds uden ligasystem bevarer det som ukendt nøgle. |
| `ls.rev` | heltal, nu `1` (`LS_REV`) | Ligaskemaets revision. Styrer forward-migrationer og refuse-to-downgrade. |
| `ls.pv` | heltal, nu `1` | Antal navneblokke i klubpuljen. Blokke tilføjes kun i enden (append-only), så pulje-indeks i altid giver samme navn. |
| `lsq` | valgfri liste | Karantænekopier af defekte `ls` (`{ at, errors, ls }`), højst `quarantineKeep` (1) i savet. |
| `claimed` (eksisterende) | `string[]` | Engangsflag for ligamilepæle (`ls.kickoff`, `ls.youth-win`, `ls.two-leagues`, `ls.first-trophy`, `ls.four-leagues`). Flagene ligger med vilje **uden for** `ls` (Ø1, R3 §10). |

Nye felter i `ls` med Development League og spillerhistorik (alle i rev 1, se §6 om, hvorfor der ikke er hævet):

| Felt | Betydning | Loft |
|---|---|---|
| `ClubTeam.t?: 1` | Holdets niveau. Fraværende = stigehold (A–C), `1` = Development-hold (D+). Gemmes ved sæsonstart, så en config-ændring aldrig flytter et hold midt i en sæson. | – |
| `ClubTeam.div = 0` | Development League (præcis når `t === 1`). | – |
| `ClubTeam.dw?` | Development-gruppesejre (permanent tæller). | – |
| `DivState.div = 0` + `ref` | Development-gruppe. `ref` = holdets styrke ved sæsonstart × 1000. Modstanderne regenereres ud fra den. | én gruppe pr. Development-hold |
| `TeamSeason.flags` 128 | Development-gruppesejr. Development-sæsoner har division 0 i `hist` (højst `devHistSeasons` = 10) og kommer aldrig i `top`. | 10 |
| `arc.tro` kind 2 | Development-gruppesejre i arkivet (permanent, aldrig i trofæskabet). | hold × afdelinger |
| `ls.dsm?` | Development-resultater, én opsummering pr. afdeling og kampdag. De er **ikke** i `recent`, så en stor klub ikke skubber stigens resultater ud. | 40 |
| `ls.car?` | Karriere for hver nuværende spiller: navn, nationalitet, afdeling sporet fra (`k`), `o = 1` hvis spilleren fandtes før ligaen, peak, stints `[afd, hold, fra-sæson, kampe, mål]`, sæsontællere. | én pr. spiller |
| `ls.alu?` / `ls.alg?` | Tidligere spillere (bedste bidrag først) og tællere for resten. | 300 |
| `ls.tsc?` | Top Scorer of the Season pr. afdeling og sæson (med navn). | 200 |
| `ls.sev?` | Sæsonhændelser: blokeret oprykning (med det hold, der holder pladsen), flyttet ned, trukket fra start, niveau-skift og nye bogstaver. | 120 |
| `rec[d].scorer?` | Flest ligamål af én spiller i en sæson (stigekampe). | 1 pr. afdeling |
| `ClubTeam.cd?` | Ladder Playoff-karantæne: sidste sæson, hvor holdet **ikke** må udfordre (sat, når et stigehold taber playoff; `sæson + devSwapCooldown`). | – |
| `ls.po?` | Ladder Playoff-resultater: `[sæson, afd, udfordrer, indehaver, udfordrerens mål, indehaverens mål, straffespark (1 = uafgjort afgjort på straffe), vinder]`. | 40 |
| `ls.dr?` | Development-resultater **med score** pr. hold: samme tupel som `recent` (`[md, hold, mål for, mål imod, puljeklub, flag]`). | 80 |
| `ls.dsm` (udvidet) | Nye opsummeringer har 8 tal: `[md, afd, V, U, T, walkovers, mål for, mål imod]`. Ældre har 6 og er stadig gyldige. | 40 |
| `TeamSeason.flags` 256 / 512 | 256 = vandt Ladder Playoff (sat på Development-sæsonen), 512 = tabte Ladder Playoff og rykkede til Development (sat på stigesæsonen). | – |
| `SEASON_EVENT.playoff` (7) | `[sæson, 7, udfordrer, afd, 1 = udfordreren vandt / 0, indehaver]`. Scoren står i `ls.po`. | i `sev` |
| Holdnavne | **Gemmes ikke.** Navnet afledes af `(ls.seed, hold-id)` (`names.ts`), så alle saves har det med det samme, også saves fra tidligere grenhoveder. Ordlisterne er frosne (fingeraftryk i `league-careers`). | – |

Alle nye `ls`-lister er valgfrie (fraværende = tom). Et save fra 4244ff0 eller 4b5d8cd er derfor stadig gyldigt uden reparation (testet i `league-migrate` med de samme 39 save-former). Ingen af disse felter kræver en `ls.rev`-bump, fordi L1 ikke er udgivet (§6), og fordi de alle er valgfrie og additive. Karrierer oprettes ved første kampdag med `o = 1` for alle, så der ikke opfindes et spor. Ved migration fra et gammelt save gælder det samme: alle eksisterende spillere får `o = 1` ("Tracked from Talent").

`ls` indeholder aldrig `null`. "Ingen værdi" gemmes som `[]`, fordi save-compat-kontrollen tolker `null` som et tabt `NaN`.

---

## 2. Rækkefølge ved indlæsning

`parseSave(raw)` i `engine.ts`:

1. JSON parses. Top-level `version: 1` migreres til 2 som hidtil. Et v1-save har ingen liga, så en eventuel `ls` fjernes her og oprettes i trin 4.
2. Alle eksisterende felter valideres og udfyldes som før. Et save med `version` ≠ 2 afvises som hidtil.
3. Hvis `lsq` ikke er en liste, sættes den til `[]`.
4. `migrateLeagueOnLoad(g, matchSeconds(g))` kører som **sidste trin**:
   1. **`ls` mangler** (save fra før ligasystemet): ligaen oprettes. Holdpladserne får `cm = -1` ("fandtes før ligaen"), og sæson 1 starter nu. Første kampdag ligger 5 aktive minutter fremme.
   2. **`ls.rev > LS_REV`** (save fra en nyere build): **frosset** (se §5). Intet læses, ændres eller spilles.
   3. **`ls.rev < LS_REV`**: forward-migrationer køres rev for rev (`LS_MIGRATIONS`). En manglende eller fejlende migration behandles som "uoprettelig".
   4. **Validering** (`validateLeague`). Uden fejl beholdes værdien.
   5. **Feltreparation** (`repairLeague`) på en kopi, efterfulgt af ny validering. Kun defekte dele rettes eller fjernes: et ugyldigt hold, en ugyldig gruppe, kalender, rekorder, arkiv og milepæle. Kun rev = `LS_REV` repareres. En ukendt revision gættes der aldrig på.
   6. **Uoprettelig**: den defekte værdi lægges i `lsq` med tidsstempel (`at = g.lastSeen`) og fejlliste. Derefter geninitialiseres ligaen, og `ls.ms` (opnåede milepæle) reddes over.
   7. **Synkronisering**: holdpladser (nye får id, forsvundne opløses), Senior-spejl og kalender. Kalenderens deadline nulstilles kun, hvis den ligger urimeligt (mere end 1 periode bagud eller mere end 10 perioder fremme).
5. `savePersistence.load` kalder derefter `preserveLeagueCopies` (best effort, kan ikke få indlæsningen til at fejle):
   - hver karantænekopi i `lsq` skrives til sin egen nøgle `club-empire/save/v1:league-quarantine:<at>`;
   - første gang et save uden `ls` indlæses, gemmes den rå tekst under `club-empire/save/v1:pre-league` (kun hvis nøglen er tom).

**Pipelinen skriver kun `g.ls` og `g.lsq`.** Klub, kontanter, spillere, køb (`shopReceiptIds`, `cashShopRateHistory`, `testAdClaimedAt`), `claimed`, kontorer og `g.league` røres aldrig. Savet afvises aldrig på grund af ligadata. Dette er testet (`league-migrate`, `league-corrupt`, `league-rng`).

---

## 3. Idempotens

- At indlæse et save, som denne build har skrevet, er en **no-op**. Holdpladser og Senior-spejl synkroniseres hændelsesdrevet i slutningen af `advance()`/`act()` (`leagueSyncSlots`), så et skrevet save altid allerede er synkroniseret. Testet: `parseSave(stringify(g))` er deepEqual med `g` for alle fixtures (`league-migrate`, `playerIdentity`).
- `migrateLeague(migrateLeague(x)) == migrateLeague(x)` for alle 39 kendte save-former: 29 historiske builds 1.0.0–1.0.1, 4 kontor-baselines 1.1.x, 2 v1-genopbygninger og 4 saves fra denne build.
- Forward-migrationer er rene funktioner på en kopi. Hver migration hæver `rev` med præcis 1 og kan ikke springe over.
- Reparation er deterministisk og konvergerer: et repareret `ls` validerer uden fejl, og en ny indlæsning ændrer intet.
- Fuzz: 300 tilfældige sekvenser (3.600 handlinger, gennemløb af gem/indlæs, ældre build, korruption, tidsspring) holder alle invarianter og er idempotente (`league-fuzz`).

---

## 4. Kompatibilitetsmatrix

Rækker: hvem **skrev** savet. Kolonner: hvem **læser** det.

| Skrevet af ↓ / læst af → | Build uden liga (≤ 1.2, base `17f8012`) | L1-a (`ls.rev` 1) | Fremtidig L1 (`ls.rev` 2+) |
|---|---|---|---|
| **Build uden liga** | Uændret. | `ls` oprettes, og alle hold starter i bunddivisionen (T2). Rå tekst gemmes én gang under `pre-league`. Milepæle bliver badges uden udbetaling. | Som L1-a, derefter rev-migrationer. |
| **L1-a** | Indlæses normalt. `ls`/`lsq` bevares uændret som ukendte nøgler, og ligaen står stille. Tilbage i L1-a synkroniseres hold og kalender. Ingen kampe for den tid, der gik i den gamle build, og ingen dobbelt indhentning (testet: præcis én gang). | No-op. | Forward-migration 1 → 2 (+ …). |
| **Fremtidig L1 (rev 2+)** | Som rækken over: `ls` bevares. | **Frosset**: `ls` bevares byte-identisk, spilles ikke, synkroniseres ikke, repareres ikke, sættes ikke i karantæne, og milepæle læses ikke. Resten af spillet kører normalt. | Normal. |
| **Fremtidig build med `version: 3`** | Afvises ("unsupported version"). Den ulæselige tekst gemmes under `unreadable:<tid>`, og loaderen falder tilbage til backup. | Samme. | Samme, hvis den ikke kender `version: 3`. |

---

### 4.1 Ældre builds må ikke overskrive eller fjerne ligadata (genverificeret ved L1-afslutningen)

To niveauer af bevis:

1. **Rigtige ældre motorer** (`simulations-core/old-builds.ts`, kører motorkoden fra git): 1.0.0 (`292a67e`), 1.0.1 (`97927a4`), 1.1.0 (`08434d0`) og main før ligaen (`cff952c`) åbner et save fra denne build, spiller 3 timer og gemmer. Tre saves: ligarigt midt i sæsonen, med karantænekopi i `lsq` og med en frossen nyere `ls.rev`.

   | Build | Resultat |
   |---|---|
   | 1.0.0 | Afviser savet ("Facilities are invalid ... has not been overwritten"). Gælder alle saves fra 1.1+ og har intet med ligaen at gøre. Intet overskrives. |
   | 1.0.1, 1.1.0, main-basen | `ls` og `lsq` byte-identiske, `ls.*`-flag i `claimed` bevaret. Denne build indlæser bagefter uden fejl (invarianter ok), spejler de Senior-sæsoner, den gamle build spillede, præcis én gang (`sen` 3 → 6), og spiller videre fra næste kampdag uden indhentning. |

2. **Permanente checks** (emuleret ældre build, kører i `pnpm test`):
   - `league-migrate`: alle 39 save-former. Den ældre build holder `ls` byte-identisk, spiller præcis som uden `ls`, og denne build indhenter én gang (idempotent).
   - `league-corrupt` (lagerscenarie): primær = ligasave, `:backup` = ligasave, `:pre-league` = gammelt save. Den ældre build skriver backup (= råt primært) og gemmer efter 3 timer. Bagefter: `ls`, `lsq` og `ls.*`-flag er byte-identiske i både primær og backup, og `:pre-league` er urørt. Denne builds `loadSave` indhenter korrekt, skriver en backup med ligadata, og næste indlæsning er en no-op.

Konklusion: ingen ældre build kan fjerne ligadata. Den værste ældre build (1.0.0) afviser savet uden at skrive.

---

## 5. Refuse-to-downgrade

- **`ls`:** en build læser aldrig en ligarevision, den ikke kender (`ls.rev > LS_REV`). Værdien er "frosset". Den kopieres med uændret frem og tilbage, `leagueStep`/`leagueSyncSlots` returnerer den uændret, og milepælslogikken ignorerer den. Den sættes heller ikke i karantæne, fordi den ikke er defekt, bare nyere. Når brugeren igen åbner den nyere build, fortsætter ligaen.
- **Top-level:** `parseSave` accepterer kun `version: 2`. Et save med højere version afvises og bevares som ulæselig kopi. Spillet overskriver ikke data, det ikke forstår.

---

## 6. Hvornår skal versionen hæves?

### `ls.rev` (ligaskemaet)

`LS_REV` **skal** hæves med 1, og der **skal** tilføjes en forward-migration i `LS_MIGRATIONS`, ved **enhver** ændring af `ls`' skema eller betydning:

- et nyt felt (også valgfrit), et fjernet felt eller et omdøbt felt;
- ændret betydning eller enhed for et eksisterende felt, fx hvis division 0 fik en ny betydning;
- nye tilladte værdier, som den nuværende validering afviser.

Begrundelse: rev-1-reparationen genopbygger hold og grupper felt for felt. En ældre L1-build ville derfor "reparere" nye felter væk. Med en rev-bump fryser den i stedet savet (§5). Migrationen fra rev 1 til 2 kan godt være en no-op, men den skal findes og testes mod alle fixtures (`league-migrate`).

**L1 er ikke udgivet.** Development League og spillerhistorik er derfor tilføjet i rev 1. Det eneste save med en ældre rev-1-form er udviklingsgrenen 4244ff0, og de nye felter er valgfrie. Fra den første udgivne build gælder reglen ovenfor uden undtagelse.

Nye **navneblokke** i klubpuljen kræver ikke rev-bump. De styres af `ls.pv`, og blokke tilføjes kun i enden. Blok 1 er frosset med fingeraftryk i `league-table`.

### Top-level `version`

Savets `version` **skal** hæves, når **betydningen af et eksisterende top-level felt** ændres, så en ældre build ville misforstå savet og kunne skrive forkerte data tilbage. Eksempler: ny enhed for `cash`, ny struktur for `players` eller `league`, eller at et eksisterende felt får en ny fortolkning.

Den skal **ikke** hæves for rent additive, valgfrie felter, som ældre builds bevarer uændret og trygt kan ignorere (som `ls`, `lsq`, `rescueRecruitAt`, `balanceRevision`).

Ejerens krav gælder: *"Undgå at omgå nødvendig versionsstyring alene for at understøtte ældre builds."* Hvis en ændring opfylder kriteriet ovenfor, hæves `version`, selv om ældre builds så ikke længere kan åbne savet. L1-a opfylder ikke kriteriet: intet eksisterende felt ændrer betydning, og `ls` er nyt og selvstændigt versioneret.

---

## 7. Backup og gendannelse

| Lager | Indhold | Skrives |
|---|---|---|
| `club-empire/save/v1` | Det aktuelle save. | Ved hver gemning. |
| `club-empire/save/v1:backup` | Seneste save, der kunne indlæses. | Efter hver vellykket indlæsning af primærsavet. |
| `club-empire/save/v1:pre-league` | Rå tekst af savet, som det var før ligasystemet. | Én gang, første gang et save uden `ls` indlæses. Overskrives aldrig. |
| `club-empire/save/v1:league-quarantine:<at>` | En defekt `ls`, der blev sat i karantæne. | Når `lsq` indeholder en ny kopi. |
| `lsq` i savet | Seneste karantænekopi (`quarantineKeep` = 1). | Ved karantæne og ved gendannelse. |
| `club-empire/save/v1:unreadable:<tid>` | Saves, der slet ikke kunne indlæses (eksisterende mekanisme). | Ved afvisning. |

Rene hjælpefunktioner (til support og en senere build, der kan læse en kopi):

- `restoreQuarantinedLeague(game, period, index?)`: sender kopien gennem samme pipeline. Lykkes det, kommer den nuværende `ls` i karantæne i stedet, så gendannelsen selv kan fortrydes. Er kopien stadig uoprettelig, ændres intet. Testet: gendan, fortryd, og uoprettelig kopi (`league-corrupt`).
- `discardQuarantinedLeague(game)`: fjerner `lsq`.

---

## 8. Tilbagerulning (rollback)

1. **App-version rulles tilbage til en build uden liga:** sikkert. `ls`/`lsq` bevares som ukendte nøgler, og ligaen står stille. Når den nye build kommer tilbage, fortsætter ligaen uden indhentning af kampe for perioden.
2. **Ligaen skal slås fra i en hotfix:** fjern motorkrogene, men **slet aldrig `ls`**. En build uden kroge opfører sig som række 1.
3. **Defekt `ls` i felten:** pipelinen reparerer eller sætter i karantæne automatisk. Support kan gendanne via `restoreQuarantinedLeague`, når en rettet build kan læse kopien.
4. **Fuld tilbagerulning til før ligaen:** `pre-league`-kopien kan lægges tilbage som primærsave. Det kræver manuel support, fordi alt fremskridt efter migrationen går tabt. Ingen automatik gør det.
5. **Milepæle efter tilbagerulning:** flagene ligger i `claimed` sammen med kontanterne i samme save (atomisk). En backup-gendannelse ruller derfor begge tilbage, og et flag kan ikke overleve uden sin udbetaling eller omvendt.

---

## 9. Testdækning (alle i `game/league-*.check.ts`, auto-opdaget af `pnpm test`)

| Check | Dækker |
|---|---|
| `league-migrate` | 39 save-former: additivt, idempotent, genindlæsning er no-op, holdpladser, bunddivision (T2), Senior-spejl, ældre build frem og tilbage med præcis én indhentning, frosset nyere revision. |
| `league-corrupt` | 36 korruptioner (inkl. Development-felter, karrierer, alumner, hændelser, playoff-karantæne, `po` og `dr`): 29 repareret felt for felt, 7 i karantæne. Gendan/fortryd, frossen rev, forward-migrationsrammen, lagernøgler, pre-league-kopi og ældre build på lagerniveau (§4.1). |
| `league-table` | Op/ned, A2 med `capPriority` 'merit' (B overtager pladsen, A viger med årsag) og 'letter' (B blokeret), uundgåelig blokering ("Champions – promotion blocked"), bogstaver efter placering, Development League med score (`dr`, mål i `dsm`), lofter kun på stigehold. |
| `league-careers` | Karrierer, homegrown-spor, mål og kampe stemmer med resultaterne, Senior-mål, alumner, Top Scorer, ambition, Ladder Playoff (ingen i første sæson, straffe kun ved uafgjort, niveauskift, flag, hændelser, karantæne i 2 sæsoner, 'none') og permanente holdnavne (unikke, uafhængige af bogstav, frosne ordlister, ikke gemt). |
| `league-purchase` | Styrke og hele `ls` er identiske med og uden købsdata (permanent, A11). |
| `league-fuzz` | 300 tilfældige sekvenser. |
| `league-rng` | Intet uden for `ls` ændres. Motoren er byte-identisk med og uden liga (udbetalinger slået fra). Med udbetalinger slået til er de eneste forskelle `cash` (+ præcis belønningerne) og `ls.*`-nøglerne i `claimed` (B2). |
| `league-milestones` | Ø1: $60 i alle udnyttelsesscenarier, $0 for migreret save, frossen liga ignoreres. Udbetalinger er slået til (14-milepaele-oekonomi.md). |
| `league-budget` | Savestørrelse ved 1, 100 og 1.000 timer samt stress med 40 og 60 ungdomshold. Indlæsnings- og kampdagstid. |

---

## 10. Åbne punkter

- **Division 1-prioritet giver ping-pong:** med `capPriority: 'merit'` skifter klubbens Division 1-hold ofte, og mange skift bliver vendt inden for 5 sæsoner. Tal og et forslag til en rent sportslig tie-break står i 15-division1-prioritet.md. Forslaget er **ikke** implementeret.
- **Stress-save:** 60 hold over 1.000 timer med churn er nu 207 KB `ls` (mål hævet fra 200 til 220 KB). Ladder Playoff giver flere hold en lang stigehistorik. Tuple-karrierer ville spare 28–32 KB (§12).
- **Senior-mål** fordeles på de 11 bedste seniorer ud fra kampens score. Motoren ved ikke, hvem der spillede.
- **Hall of Fame** er ikke bygget. Alumner (300) og tællere dækker historikken indtil videre.
- **`version`-afvisning:** et `version: 3`-save i en ældre build falder tilbage til backup. Det er eksisterende adfærd og ikke ændret her.

---

## 11. Ændringer for UI-grenen (L1-b, `claude/league-l1-ui` fra 4244ff0)

**Nyt ved L1-afslutningen (efter 4b5d8cd):**

8. **Permanente holdnavne:** `teamIdentityName(ls, t)` → fx "Oldwharf Oaks", `teamIdentityFullName(ls, t)` → "Oldwharf Youth Oaks". Navnet bærer identitet, historik, trofæer og rekorder. Bogstavet er kun rollen. Senior giver `null` (klubben selv).
9. **Ladder Playoff:**
   - resultater i `ls.po` (se §1);
   - hændelser `SEASON_EVENT.playoff` (7), `toLadder` (4) og `toDevelopment` (5) med makkerhold; de har nu den **afsluttede** sæsons nummer;
   - flag 256/512 i `hist`;
   - `playoffEligible(t, season)`;
   - `ClubTeam.cd` (karantæne).

   Tekstforslag: "Ladder Playoff: Oldwharf Oaks (Development group winners) vs Lockside Kites".
10. **Development-score:**
    - `ls.dr` har én linje pr. Development-kamp med score (samme tupel som `recent`);
    - nye `dsm`-linjer har mål for og imod i felt 6–7.

    UI'en kan nu vise rigtige resultater (3–1) i stedet for "result from form".
11. **Division 1:**
    - `capPriority: 'merit'` er default: et hold, der rykker op, får pladsen, og søsterholdet i Division 1 viger (`movedDown`-hændelse, b = holdet der tog pladsen);
    - `blocked` sker kun, når to egne hold begge rykker op;
    - `seasonHonours(t)` giver bl.a. 'champions-blocked' = "Champions – promotion blocked".
12. **Fjernet:** `ladderSwap`/`ladderSwapMargin`. Nøglen `'earn-ladder-place'` findes stadig i typen, men bruges ikke. Development-ambitionen er nu "Win the Development group to reach the Ladder Playoff" eller "... (Ladder Playoff from season N)". Nøglen er stadig `'win-dev-group'`.
13. **Bogstaver:** inden for samme division beholder holdene sidste sæsons rækkefølge. Development-hold sorteres efter alder (id).
14. **`lsq`:** core har **ikke** rørt `lsq`-håndteringen i `migrate.ts`. UI-grenens sanitering bevares.

**Fra 4244ff0:**

Typerne er udvidet, men ingen eksisterende felter har skiftet navn. Disse ændringer skal UI'en kende:

1. **Bogstaver følger placeringen.** `ClubTeam.s` kan ændre sig ved hver sæsonstart: A = klubbens højest placerede hold. Holdets `id` og historik er stabile. Brug `id` som nøgle, aldrig `s`. Skift ses i `ls.sev` (kind 6).
2. **Development League:**
   - `t === 1`, `div === 0` og grupper med `div === 0` og `ref`;
   - `standings()` og `pairings()` virker uændret;
   - `LEAGUE_NAMES[d]` gælder stigen. Kald Development-grupperne "Development League".
3. **`recent` indeholder kun stigehold** (kampe og træningskampe). Development-resultater ligger i `ls.dsm` som `[md, afd, V, U, T, walkovers]`. Det passer til den sammenfoldede række (A7).
4. **`maxLeagueTeamsPerDept` er nu antal stigehold, ikke et loft.** Alle hold med fuldt hold spiller. Defaults er ændret:
   - `allocation` = `'format-first'`;
   - `friendlyStrength` = 0,8;
   - `maxClubTeamsPerDivision` = Infinity;
   - nyt `maxClubTeamsTopDivision` = 1.
5. **Nye eksporter:**
   - fra core: `teamAmbition(ls, t, cfg)` ("Next ambition", C2), `tierOf`, `divisionCap`, `groupPoolStrength`;
   - fra careers: `isHomegrown`, `pathMask`, `careerTotals`, `seasonTopScorer`;
   - fra view: `clubFirsts` (C5), `clubMilestones`;
   - konstanter: `SEASON_EVENT`, `SEASON_FLAGS.devGroupWin`, `TROPHY_KIND.devGroup`.
6. **Blokerede oprykninger:** `SEASON_FLAGS.blocked` i `hist` plus en hændelse `[sæson, 1, hold, afd, division opnået, eget hold der holder pladsen]`. UI'en kan vise årsagen ærligt.
7. **Karrierer** (`ls.car`, C1/C4) opdateres kun på kampdage. En ny spiller har først en karriere efter næste kampdag, så UI'en skal tåle, at en karriere mangler. `o === 1` betyder "sporet fra afdeling k", ikke homegrown.

---

## 12. Lagring: effektiv kodning (undersøgt, ikke implementeret)

Målt på stress-savet (60 ungdomshold, 925 spillere, 1.000 timer med churn):

| Del | Nu | Alternativ | Besparelse |
|---|---|---|---|
| `car` (karrierer) | 90,2 KB som objekter | tupler `[id, navn, nat, k, o, pk, stints, cs]`: 62,0 KB; flade tupler: 58,4 KB | 28–32 KB (31–35 %) |
| `teams[].hist` | 48,3 KB (1.964 linjer, `histSeasons` 40) | `histSeasons` 30: teams 68,1 → 57,5 KB | 10,6 KB |

Ingen af delene er implementeret:
- **Tuple-karrierer** ændrer formen på `ls.car`, som UI-grenen læser direkte. Det kræver en koordineret ændring af UI og en konvertering af saves fra tidligere grenhoveder.
- **Kortere detaljeret historik** ville gøre den synlige sæsonhistorik kortere.

Ingen permanente data (trofæer, titler, rekorder, milepæle, `top`, `tot`, `ttl`, arkiv) er berørt af nogen af mulighederne.

Målt ved L1-afslutningen (Node, `league-budget`; iPhone ikke målt):

| Scenarie | Hele savet | `ls` |
|---|---|---|
| Typisk, 1 time | 53,2 KB | 25,1 KB |
| Typisk, 100 timer | 79,4 KB | 47,9 KB |
| Typisk, 1.000 timer | 81,5 KB | 50,0 KB |
| Stress, 40 hold, 1.000 timer | 206,1 KB | 147,0 KB |
| Stress, 60 hold, 1.000 timer | 294,0 KB | 206,9 KB (før: 168,7 KB) |

Typiske saves er langt under budgettet (≤ 160 KB). Kun stress-saves er vokset (se §10).
