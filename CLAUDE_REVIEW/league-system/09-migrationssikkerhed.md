# 09 – Migrationssikkerhed for ungdomsligaen (L1-a)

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

## 5. Refuse-to-downgrade

- **`ls`:** en build læser aldrig en ligarevision, den ikke kender (`ls.rev > LS_REV`). Værdien er "frosset". Den kopieres med uændret frem og tilbage, `leagueStep`/`leagueSyncSlots` returnerer den uændret, og milepælslogikken ignorerer den. Den sættes heller ikke i karantæne, fordi den ikke er defekt, bare nyere. Når brugeren igen åbner den nyere build, fortsætter ligaen.
- **Top-level:** `parseSave` accepterer kun `version: 2`. Et save med højere version afvises og bevares som ulæselig kopi. Spillet overskriver ikke data, det ikke forstår.

---

## 6. Hvornår skal versionen hæves?

### `ls.rev` (ligaskemaet)

`LS_REV` **skal** hæves med 1, og der **skal** tilføjes en forward-migration i `LS_MIGRATIONS`, ved **enhver** ændring af `ls`' skema eller betydning:

- et nyt felt (også valgfrit), et fjernet felt eller et omdøbt felt;
- ændret betydning eller enhed for et eksisterende felt, fx at division 0 nu betyder "Development League" (R3: `ClubTeam.t`, `DivState.ref`);
- nye tilladte værdier, som den nuværende validering afviser.

Begrundelse: rev-1-reparationen genopbygger hold og grupper felt for felt. En ældre L1-build ville derfor "reparere" nye felter væk. Med en rev-bump fryser den i stedet savet (§5). Migrationen fra rev 1 til 2 kan godt være en no-op, men den skal findes og testes mod alle fixtures (`league-migrate`).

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
| `league-corrupt` | 26 korruptioner: 19 repareret felt for felt, 7 i karantæne. Gendan/fortryd, frossen rev, forward-migrationsrammen, lagernøgler og pre-league-kopi. |
| `league-fuzz` | 300 tilfældige sekvenser. |
| `league-rng` | Intet uden for `ls` ændres, og motoren er byte-identisk med og uden liga. |
| `league-milestones` | Ø1: $60 i alle udnyttelsesscenarier, $0 for migreret save, frossen liga ignoreres. |
| `league-budget` | Savestørrelse ved 1, 100 og 1.000 timer samt stress. Indlæsningstid. |

---

## 10. Åbne punkter

- **`registerAtLeagueStart`:** migrationen tolkes som "ligasæson 1 starter nu", så eksisterende hold med fuldt format tilmeldes straks. 07 §8 kan læses som "træningskampe indtil næste sæson". Ejeren bør bekræfte.
- **Development League (R3):** felterne `ClubTeam.t` og `DivState.ref` er kun reserveret. Indførelsen sker som rev 2 efter reglerne i §6.
- **`version`-afvisning:** et `version: 3`-save i en ældre build falder tilbage til backup. Det er eksisterende adfærd og ikke ændret her.
