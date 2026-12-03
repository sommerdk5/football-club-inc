# 01 – Arkitektur, korrekthed og save-kompatibilitet

Reviewer: Lead Developer / Software Architect · Dato: 2026-12-03 · Kodebase: HEAD `72d8c66` (app 1.1.0, iOS build 6)
Kun analyse. Ingen repo-filer er ændret; alle scripts ligger i `CLAUDE_REVIEW/simulations/arch-*`.

---

## Sammenfatning

Spilmotoren (`artifacts/club-empire/game/engine.ts`) er i god stand: den er ren og funktionel, deterministisk via seedet RNG og stramt valideret. Den del, som 1.1.0 skal leve af, holder:

- **44 af 44 historiske saves indlæses** i den nuværende kode uden tab af penge, spillere, levels, faciliteter, stadion eller liga. Det gælder 40 saves genereret med den ægte gamle kode fra 8 commits (1.0.0 → 1.0.1) og de 4 pre-1.1-fixtures i `office-baseline.json`. Alle overlever også offline-afregning, 2 kampe og to save→load-runder uden ikke-endelige tal.
- **1000 sæsoner** gav 0 round-trip-fejl og 0 NaN/Infinity. Save-størrelsen stabiliserer sig på ca. 45 KB, og et 1 s-tick koster ca. 0,25 ms.
- **40.000 tilfældige handling/tid/urskift-cyklusser** gav 0 saves, som `parseSave` afviser.

De reelle risici ligger **rundt om** motoren: hvad der sker, når en save *ikke* kan læses, ur-logikken, at liga-sværhedsgraden afhænger af genstart, gemt balance-config og backendens driftsstabilitet.

| # | Fund | Sværhedsgrad | Reproduceret |
|---|---|---|---|
| F1 | En ulæselig save låser spillet permanent. Der er ingen backup, ingen nulstilling og ingen "nyere version"-sti, og købt Club Cash går tabt ved geninstallation | **Høj** | ja (C/D i arch-save-compat) |
| F2 | `pg.Pool` har ingen `error`-lytter. En DB-genstart eller failover dræber hele API-processen | **Høj** | ja (arch-pg-pool-crash, exit=1) |
| F3 | Uret stillet frem én gang (eller forkert enhedsur) slår offline-progression fra i op til lige så lang tid, med "clock moved backwards"-modal ved hver åbning | **Middel** | ja (E3: 0 af 216.000 s krediteret over 30 dage) |
| F4 | `liftOpponents` kører kun i `parseSave`. En app-genstart midt i en sæson gør modstanderne op til 4,5× stærkere | **Middel** | ja (E1: winChance 0,95 → 0,60) |
| F5 | Migreringen af `version: 1` er i stykker (4 af 4 syntetiske v1-saves afvises) og er utestet | **Middel** (Lav hvis der ikke findes v1-saves i det fri) | ja (B) |
| F6 | Gemt config vinder over `DEFAULT_CONFIG`, så balance-ændringer når aldrig eksisterende saves; `offlineHours` er død config | **Middel** (arkitektur) | ja (A: 1.0.0-saves beholder `promotion=[10,25,50,100]`) |
| F7 | Falsk "clock moved backwards"-modal ved afbrydelser under 1 s (Face ID, købsark, ATT-prompt) | **Lav–Middel** | ja (25,4 % ved 0,2 s) |
| F8 | Fejl ved skrivning af save sluges tavst (`.catch(() => {})`) | **Lav–Middel** | kodelæsning |
| F9 | NaN tvinges tavst til 0 af JSON-klonen; en fejlet `act` på en NaN-tilstand gemmer `null` og låser savet | **Lav** (latent) | ja (E4) |
| F10 | Dev-config kan skrive saves, som `parseSave` selv afviser | **Lav** (kun `__DEV__`) | ja (E6/E6b) |
| F11 | Robusthed i små kanttilfælde: `"null"` giver TypeError, `""` overskrives, uklar fejltekst ved nyere save | **Lav** | ja (C) |
| F12 | Backend: ingen error-middleware (HTML-svar på 500/400), ingen graceful shutdown, ubrugt `cookie-parser` | **Lav** | ja (arch-api-errors) |

---

## Metode

Alle kommandoer er kørt fra repo-roden `/home/user/football-club-inc`. TS bundles med `artifacts/api-server/node_modules/.bin/esbuild … --bundle --platform=node` og køres med Node 22.

Rå output fra kørslerne ligger i `CLAUDE_REVIEW/simulations/arch-output/*.out`.

| Script | Hvad det gør | Kørt | Tid |
|---|---|---|---|
| `simulations/arch-save-compat.ts` | `git archive` af `game/` for 8 historiske commits. Bundler en generator mod **den gamle** engine + sim (fresh, 10 min, 5 sæsoner, 20 sæsoner, midt i sæson). Kører alle saves og `office-baseline.json` gennem nuværende `parseSave → reconcile(+3 t) → advance(2 kampe) → parseSave ×2` og sammenligner felt for felt. Derefter syntetiske v1-saves, 17 korrupte/fremtidige saves og en downgrade (1.1.0-save åbnet af gammel kode) | ja | 9 s |
| `simulations/arch-long-run.ts 1000` | 1000 sæsoner med manager-autopilot; `parseSave`-round-trip hver 25. sæson; måler cash, id'er, save-bytes, tick-tid | ja | 57 s |
| `simulations/arch-fuzz-actions.ts 20 2000` | 20 × 2000 skridt med tilfældige handlinger, autopilot, `advance` og baggrund/resume med urspring (20 % baglæns). Efter hvert skridt `saveCheckpoint → JSON → parseSave` | ja | 26 s |
| `simulations/arch-clock-skew.ts` | Den ægte `gameClock.ts`, `saveCheckpoint.ts` og `reconcile`, med falsk `fetch` (HTTP `Date` med sekundopløsning, 80 ms RTT) og falsk `performance.now()`. 2000 forsøg pr. fraværslængde | ja | <2 s |
| `simulations/arch-engine-edges.ts` | E1–E6 kant-tilfælde (se fund) | ja | ~3 s |
| `simulations/arch-pg-pool-crash.ts` | `lib/db`'s pool mod en **lokal, isoleret** Postgres 16 (initdb i `/var/tmp/arch-pg`, port 5499, slettet bagefter); `pg_terminate_backend` på den idle pool-forbindelse | ja | 1 s |
| `simulations/arch-api-errors.ts` | Express-appen med DB nede (port 5498 uden server), `NODE_ENV=production` | ja | <1 s |

Eksempel:
```sh
artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/simulations/arch-save-compat.ts --bundle --platform=node --outfile=/tmp/a.cjs && node /tmp/a.cjs
```

Git-historik: `git log -- artifacts/club-empire/game/engine.ts` giver 9 commits fra 2026-11-28 til 2026-11-30. Allerede den første (`292a67e`, app 1.0.0) skriver `version: 2`. **Formen på `version: 1` findes ikke i git.** v1-testene er derfor afledt af 1.0.0-formen med `version: 1`.

Skemaændringer, udledt af diffs af `Game`-typen og `config.ts`:

| Commit | App | Ændring |
|---|---|---|
| 292a67e | 1.0.0 | Basis; `facilities.scouts`; `promotion [10,25,50,100]`; ingen `stadiumOwned` |
| ca5edd3 | 1.0.0 | `stadiumOwned`; `promotion [3,6,10,15]`; `prices.stadium` |
| 021fa82 | 1.0.0 | `opponentMatch` |
| c067dce | 1.0.0 | `stock`, senior `age/retiring`, `goods*`; fjernet `foodSpend…` |
| 9f88976 | 1.0.0 | `scouts → social`, `prices.scout → social` |
| b775192 | 1.0.0 | `cashShopRateHistory` |
| 97927a4 | 1.0.1 | `offlineHours 4 → 2` |
| 239267c | 1.0.1 | `identitySeed`, `nationality`, navnemigrering |
| 08434d0 | 1.1.0 | `offices`, `recruitmentPaused`, `officePrices/Effects` |

---

## Fund

### F1 – En ulæselig save låser spillet permanent (Høj)

**Hvor:**
- `components/ui.tsx:271-286`: `Gate` viser kun "Try again".
- `context/GameContext.tsx:154-159`: load-fejl giver `status='error'`.
- `game/engine.ts:936-960`: streng validering.
- `game/engine.ts:45`: `version: 2` er konstant.

**Problem:** Når `parseSave` kaster en fejl, ser brugeren "Your save could not be read" med kun én knap, "Try again". Den læser den samme save igen og fejler igen. "Reset club" ligger i More-fanen *bag* `Gate`. Den eneste vej videre er at geninstallere. Det sletter AsyncStorage og dermed også købt Club Cash: `shopReceiptIds` ligger kun i savet, og kreditterne er allerede ack'et på serveren.

Det skærpes af fire forhold:
1. **Forward-compat:** `engine.ts:941-942` afviser ukendte kontor-nøgler. En save fra en fremtidig build med et nyt kontor (stadig `version: 2`) giver i 1.1.0 fejlen "Office ownership is invalid" (målt, C). Det samme sker for nye `STADIUM_KEYS`/`GOODS` eller ændrede array-længder i config ("config.retirementRisk længde 6 → Saved settings are invalid", målt).
2. **Ingen skema-version:** Schemaet har ændret sig 8 gange uden versionsbump. Migreringen sker ved at gætte formen. En ældre build kan ikke se, at savet er "for nyt", og giver en vildledende fejl. 1.0.0-build `292a67e` afviser 1.1.0-saves med "Facilities are invalid" (D).
3. **Ingen sidst-kendt-god kopi:** Der skrives til én nøgle (`club-empire/save/v1`).
4. **Asymmetrisk validering:** Skrivning validerer intet, mens læsning validerer alt. En hvilken som helst fremtidig motorfejl, der producerer en værdi `parseSave` ikke accepterer, låser savet permanent. F9 og F10 viser to konkrete veje.

**Målt (arch-save-compat C):** tom/afkortet JSON, `"null"`, `version: 3`, ukendt kontor, `cash` = NaN/Infinity/streng, `fans` som ikke-heltal og `matchTimer` = NaN bliver alle afvist uden overskrivning (godt). Men der er ingen udvej for brugeren.

**Forslag (kræver ejergodkendelse, UX):**
```ts
// GameContext.tsx – gem sidst-kendt-god kopi og marker hvem der skrev den
const SAVE_KEY = 'club-empire/save/v1', BACKUP_KEY = 'club-empire/save/v1.bak';
const write = async (g: Game) => {
  const raw = JSON.stringify({ ...g, writtenBy: APP_SCHEMA /* fx 3 */ });
  parseSave(raw);                                   // valider FØR skrivning (fanger F9/F10)
  const prev = await AsyncStorage.getItem(SAVE_KEY);
  if (prev) await AsyncStorage.setItem(BACKUP_KEY, prev);
  await AsyncStorage.setItem(SAVE_KEY, raw);
};
// Load: prøv SAVE_KEY, ellers BACKUP_KEY; ved fejl i begge → Gate med
//  [Try again] [Copy save to clipboard] [Start new club (keeps the broken save under …/quarantine)]
// parseSave: if (raw.writtenBy > APP_SCHEMA) bad('This save was made by a newer version. Update the app.');
```
For forward-compat bør ukendte kontor-, stadion- og vare-nøgler **bevares og ignoreres** i stedet for at blive afvist, og array-længder i config bør tolereres eller migreres.

---

### F2 – API-processen crasher ved DB-genstart: `pg.Pool` uden `error`-lytter (Høj)

**Hvor:** `lib/db/src/index.ts:13`. `grep -rn "pool.on"` giver 0 hits i `lib/db` og `artifacts/api-server`.

**Reproduktion (arch-pg-pool-crash.ts, kørt mod en isoleret lokal Postgres):**
```
pool-forbindelse pid=6447 er nu idle i puljen; listeners på 'error': 0
    throw er; // Unhandled 'error' event
error: terminating connection due to administrator command
exit=1
```

**Effekt:** Enhver DB-genstart, failover, idle-timeout i en proxy eller vedligeholdelse dræber API'en. Det rammer også `/api/healthz`, som appen bruger som **tidskilde** (`components/gameClock.ts:18`). Klienterne falder så tavst tilbage til enhedsuret (se F3).

**Forslag (sikker):**
```ts
export const pool = new Pool({ connectionString: process.env.DATABASE_URL, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 5_000 });
pool.on('error', (err) => { console.error('pg pool idle client error', err.message); /* puljen kasserer klienten selv */ });
```

---

### F3 – Én ur-fremstilling slår offline-progression fra i lang tid (Middel)

**Hvor:**
- `game/engine.ts:615-628`: `reconcile` holder `lastSeen = max(lastSeen, now)` som "high-water mark".
- `game/saveCheckpoint.ts:4-6`: samme max ved hver skrivning.

**Reproduktion (arch-engine-edges E3):** Uret stilles 1 år frem, appen åbnes (får 7200 s), og uret stilles tilbage. Derefter 30 daglige besøg:
```
krediteret 0 s i alt (forventet 216000), "clock moved backwards"-modal vist 30/30 gange; lastSeen ligger stadig 335 dage i fremtiden
```

Det samme sker uden snyd, hvis enhedsuret går for stærkt, og appen én gang åbnes uden net (fallback til enhedsuret, `gameClock.ts:25-27`). Når serveren er tilbage, er "nu" mindre end `lastSeen`.

High-water-mærket beskytter ikke meget: offline er alligevel loftet til 2 t, og 2 t kan opnås direkte ved at stille uret frem.

**Forslag (kræver ejergodkendelse, anti-snyd-politik):**
```ts
// engine.ts reconcile(): ved et baglæns spring rebaseres lastSeen uden kredit.
// Genafspilning er begrænset af MAX_OFFLINE_SECONDS.
const backwards = Number.isFinite(now) && now < g.lastSeen;
game.lastSeen = backwards ? now : Math.max(g.lastSeen, safeNow);
// og saveCheckpoint(): brug now direkte, når now < game.lastSeen - 5 * 60_000 (uret er bevidst sat tilbage)
```

---

### F4 – Genstart midt i sæsonen gør modstanderne flere gange stærkere (Middel)

**Hvor:** `game/engine.ts:114-118` (`liftOpponents`), kaldt **kun** fra `parseSave` (`engine.ts:965`).

**Reproduktion (arch-engine-edges E1):** Midt i sæsonen trænes seniorerne (lovlig handling, klubstyrke 261). Uden genstart er modstandernes gennemsnit 34,6. Efter `parseSave` (= app-genstart) er det **156,8**, og winChance falder **0,95 → 0,60**, mens tabellen er uændret.

Sværhedsgraden afhænger altså af, om OS'et tilfældigvis har dræbt appen. Funktionen var tænkt som en engangsmigrering af gamle saves ("raise … once"), men den kører ved hver indlæsning.

**Forslag (sikker, bevarer intentionen):**
```ts
// Kør kun løftet én gang som migrering, markeret i savet:
if (!g.opponentsLifted) { liftOpponents(g); g.opponentsLifted = true; }
// (eller kald liftOpponents fra newSeason(), så sæsonstarten altid bruger seasonStrength)
```
Feltet skal tilføjes `Game`, `createGame` (`true`) og `migrate` (`undefined` → kør løft).

---

### F5 – Migreringen af `version: 1` er i stykker og utestet (Middel / Lav)

**Hvor:** `game/engine.ts:894-904`. Grenen returnerer **før** de migreringer, der står på linje 914-933 (`scouts → social`, senior-`age`, `stock`-fletning, `goods*`-config).

**Reproduktion (arch-save-compat B):**
```
v1 = 292a67e/20 sæsoner med version:1            -> FEJL: Facilities are invalid.
v1 = 292a67e/fresh med version:1                 -> FEJL: Facilities are invalid.
v1 = fresh, facilities uden scouts/social        -> FEJL: Facilities are invalid.
v1 = 20 sæsoner, social sat, seniorer uden age   -> FEJL: Senior careers are invalid.
```
Ingen `*.check.ts` tester `version: 1` (`grep "version: 1" game/*.check.ts` giver 0 hits). Om der findes v1-saves hos brugere, kan ikke afgøres ud fra git, da v1 er ældre end historikken. Gør der, er de låst (F1).

**Forslag (sikker):** lad v1-grenen falde igennem til de fælles migreringer.
```ts
function migrate(raw: AnySave): Game {
  let g = raw as unknown as Game;
  if (raw && raw.version === 1) { /* nuværende v1-opbygning */ g = v1ToV2(raw); }
  // … ALLE efterfølgende normaliseringer (config-merge, scouts→social, age, stock, offices …) kører for både v1 og v2
  return g;
}
```
Tilføj en check med en v1-fixture.

---

### F6 – Gemt config fryser balancen pr. save (Middel, arkitektur)

**Hvor:** `game/engine.ts:897` og `engine.ts:909`, `{ ...DEFAULT_CONFIG, ...savedConfig }`.

Hele `config` gemmes i hver save, og de gemte værdier vinder.

**Målt (arch-save-compat A):** Alle 1.0.0-saves fra `292a67e` indlæses med `promotion=[10,25,50,100]` og `upgradeBase=[2,6,15,35,70]`, mod nu `[3,6,10,15]` og `[2,4,7,10,18]`. Alle saves før 1.0.1 beholder `offlineHours=4`. Den værdi er i øvrigt **død**: `reconcile` bruger altid `MAX_OFFLINE_SECONDS = 7200` (E5: `offlineHours=0.5 → seconds=7200`). Rebalanceringer i nye builds når dermed aldrig eksisterende spillere, og to spillere på samme build har forskellige regler.

**Forslag (kræver ejergodkendelse):** gem kun dev-overrides, ikke hele config.
```ts
// Game.configOverrides?: Partial<Config>  (kun i __DEV__)
const cfg = (g: Game) => __DEV__ && g.configOverrides ? deepMerge(DEFAULT_CONFIG, g.configOverrides) : DEFAULT_CONFIG;
// migrate: drop gemt config for v2-saves uden 'configOverrides'
```
Bevidste afvigelser for gamle saves, fx 1.0.0's `promotion`, skal i så fald migreres eksplicit. Fjern `offlineHours` fra `Config`, eller brug den.

---

### F7 – Falsk "clock moved backwards" ved korte afbrydelser (Lav–Middel)

**Hvor:**
- `components/gameClock.ts:21`: HTTP `Date` har sekundopløsning.
- `context/GameContext.tsx:187-209`: `inactive` udløser `save()` med præcis `gameNow()`. Ved `active` hentes tiden igen (afkortet), og `clockChanged = now < lastSeen` (`engine.ts:616`).

**Reproduktion (arch-clock-skew.ts, 2000 forsøg pr. række):**

| fravær | falsk `clockChanged` / modal |
|---|---|
| 0,2 s | **25,4 %** |
| 0,5 s | **9,0 %** |
| ≥1 s | 0 % |

På iOS giver Face ID, kontrolcenter, App Store-købsarket og ATT- og annonce-samtykke-prompter netop `inactive` i under 1 s. Brugeren får en offline-modal med "The clock moved backwards…" midt i et køb.

**Forslag (sikker):**
```ts
// engine.ts reconcile(): tolerér opløsning/latens
const CLOCK_TOLERANCE_MS = 2_000;
const clockChanged = !Number.isFinite(now) || now < g.lastSeen - CLOCK_TOLERANCE_MS;
// og/eller gameClock.refreshGameClock(): behold monoton tid, hvis den nye servertid kun er < 2 s bagud:
// epoch = Math.max(now, gameNow() - 0) når |now - gameNow()| < 2000
```

---

### F8 – Fejl ved skrivning af save sluges tavst (Lav–Middel)

**Hvor:** `context/GameContext.tsx:86-92`, `.catch(() => {})`.

Hvis lageret er fuldt, eller AsyncStorage fejler, mister spilleren fremskridt uden besked. `lastSave` opdateres alligevel, så der går 5 s før næste forsøg. `saveImmediately` (køb) håndterer det korrekt.

**Forslag (sikker):**
```ts
.catch((e) => { saveFailures.current++; if (saveFailures.current === 1) notify('Progress could not be saved. Free some storage space.'); console.warn('save failed', e); });
// nulstil saveFailures ved næste succes
```

---

### F9 – NaN tvinges tavst til 0, og en fejlet handling kan gemme `null` (Lav, latent)

**Hvor:**
- `game/engine.ts:85`: `clone = JSON.parse(JSON.stringify(g))`.
- `engine.ts:696`: `fail` returnerer `input` uklonet.
- `GameContext.tsx:260`: `commit(r.game, true)` gemmer også ved fejl.

**Reproduktion (E4):** `cash = NaN`:
- `advance(1 s).cash = 2.44`: NaN → `null` → `null + indtægt`, så pengene er tavst væk.
- `act(campaign)` fejler og returnerer input med `cash = NaN`. GameContext gemmer det, og savet indeholder `"cash":null`, som `parseSave` afviser ("Save numbers are invalid"). Det fører til F1.

I nuværende produktionskode er der **ikke fundet** nogen vej til NaN (fuzz: 40.000 cyklusser, 0 `null` i skrivninger). Risikoen er latent for fremtidige ændringer.

**Forslag (sikker):**
```ts
// GameContext.dispatch: gem kun hvis handlingen lykkedes
if (r.game !== g) commit(r.game, true);
// engine: assertFinite(g) i advance()/act() før return i dev-builds; i prod: fail i stedet for at returnere NaN-state
```

---

### F10 – Dev-config kan skrive saves, som `parseSave` afviser (Lav, kun `__DEV__`)

**Hvor:** `engine.ts:676-693` (`validConfig`) mod `engine.ts:956-959`.

**Reproduktion (E6/E6b):**
- `seniorStartAge=61` accepteres, men promote + genindlæsning giver "Senior careers are invalid" (alder ≤ 60).
- `teamSize[4]=5` med 17 seniorer accepteres, men genindlæsning giver "Player data is invalid" (`organizeTeams` sætter `team=1..3` med `teams[4]=1`).

Testere/QA på dev-builds kan låse deres save.

**Forslag (sikker):** i `validConfig` tilføjes
```ts
&& c.seniorStartAge >= 14 && c.retirementFromAge + c.retirementRisk.length <= 60
&& c.teamSize[4] >= 25
```
Validér desuden hele savet via `parseSave(JSON.stringify(g))`, før `config`-handlingen accepteres.

---

### F11 – Små robusthedsfejl i load-stien (Lav)

1. **`"null"`:** `parseSave('null')` kaster `TypeError: Cannot read properties of null (reading 'version')` (`engine.ts:894`). Brugeren ser en teknisk fejltekst.
   Forslag: `if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Save data is not a club save. …')`.
2. **`""`:** `GameContext.tsx:133` `if (raw)` behandler en tom streng som "ingen save" og overskriver den med en ny klub. Det er en lille risiko, men den bryder princippet "never overwrite".
   Forslag: `if (raw !== null)`.
3. **Fejltekst ved fremtidig save:** `version: 3` giver "unsupported version", men en nyere build med samme `version: 2` giver vildledende fejl (se F1).

---

### F12 – Backend-robusthed (Lav)

**Målt med arch-api-errors, `NODE_ENV=production`, DB nede:**
```
GET  /api/healthz       -> 200 application/json
POST /api/shop/session  -> 500 text/html  "<!DOCTYPE html>…Internal Server Error"
POST /api/shop/quotes   -> 400 text/html  (ugyldig JSON)
```

- **Ingen error-middleware** (`artifacts/api-server/src/app.ts:32`): API'et svarer HTML i stedet for `{error}`. Klienten tåler det (`shopApi.ts:60-71`). Men Express' standardhandler skriver hele `DrizzleQueryError` med SQL-parametre til stderr, udenom pino og redaction. Her indgik `token_hash` for wallet'en.
  ```ts
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    req.log?.error({ err: err instanceof Error ? { name: err.name, message: err.message } : err }, 'request failed');
    if (res.headersSent) return;
    const status = (err as { status?: number }).status ?? 500;
    res.status(status).json({ error: status >= 500 ? 'Internal error.' : 'Bad request.' });
  });
  ```
- **Ingen graceful shutdown** (`src/index.ts`): ved deploy afbrydes igangværende transaktioner. Postgres ruller dem tilbage, så der sker ikke datatab, men klienten får fejl.
  Forslag: `process.on('SIGTERM', () => server.close(() => pool.end()))`.
- **`DATABASE_URL` er påkrævet allerede ved import** (`lib/db/src/index.ts:8`). Uden DB starter selv `/healthz` (tidskilden) ikke. Det er acceptabelt, men bør dokumenteres.
- **Transaktioner:** `shop.ts` bruger `db.transaction` og `pg_advisory_xact_lock` korrekt omkring kredit, refundering og ack (linje 431, 515, 572, 650, 733, 893, 945). `/shop/quotes` (268-339) håndterer et race med `onConflictDoNothing` og genlæsning. Jeg fandt ingen transaktionsfejl; detaljeret betalingslogik er overladt til sikkerhedsreviewet.
- **Oprydning:** `cookie-parser` står i `package.json`, men bruges ikke.

---

### Verificeret – ikke fejl

- **Historiske saves (A):** 44 af 44 indlæses, og cash, spiller-id'er, levels, afdelinger, faciliteter, stadion, liga, tabel og claims bevares. Ændringer der er tilsigtede:
  - 70-165 legacy-navne omdøbes (identitetsmigrering) i saves fra før `239267c`.
  - `stadiumOwned` udledes for `292a67e`-saves; for "10min"-savet giver det `true`, fordi ligaen allerede var startet.
  - Modstanderløft i én save (`ca5edd3`/5 sæsoner: gennemsnit 4,44 → 17,62, se F4).
- **Downgrade (D):** En 1.1.0-save med 11 kontorer og `recruitmentPaused` indlæses af 1.0.1-builds (`97927a4`, `239267c`), og felterne overlever save → genåbning i 1.1.0 (de passerer uændret igennem). Den gamle kode *ignorerer* dog `recruitmentPaused` og kontor-effekter, mens den kører. 1.0.0 (`292a67e`) afviser savet (låst, ikke overskrevet).
- **Langtidskørsel:** 1000 sæsoner; cash stabil (~3,4e6), `eventId` vokser ~63 pr. sæson (overløb af `MAX_SAFE_INTEGER` først efter ~1,4e14 sæsoner), `history` loftes på 120, `reports` på 12 og `events` på 30.
- **Fuzz:** 40.000 save/load-cyklusser med tilfældige handlinger, negativ cash og baglæns urspring gav 0 afvisninger.
- **Ingen dobbelt-kreditering af tid** mellem forgrund og offline. Forgrunds-ticks opdaterer ikke `lastSeen`, men hver gemning gør, og `active=false` stopper ticks før baggrundsgemningen. `settling` blokerer handlinger under resume, og `resumeGeneration` håndterer hurtig baggrund/forgrund.
- **Kampe:** Alle hold har samme antal kampe efter hver runde, også med ulige antal øvrige hold (E2).
- **Flydende tal:** `matchTimer`/`recruitProgress` bruger en tolerance på 1e-8, og der er ingen drift i 1000 sæsoner.

### Andre observationer (ikke reproduceret, lav prioritet)

- **Race i `claimSponsorMessage`** (`GameContext.tsx:300-315`): `settling` tjekkes *før* `await getLiveAdsEnabled()`. Et resume, der starter under await'en, kan i teorien overskrive belønningen med en `reconcile` af den ældre tilstand. Forslag: tjek `settling` igen efter await.
- **`advance` deep-kloner hele savet hvert sekund** (`engine.ts:568`, JSON). Det koster 0,25 ms ved 45 KB og er fint nu, men det skalerer lineært med truppen.
- **`upgrade 'max'`** (`engine.ts:787`) kører op til 10.000 runder × N spillere i én JS-task. Ved stor kassebeholdning og mange spillere kan det fryse UI'et kortvarigt.

---

## Testdækning

Der findes **ingen testrunner, CI eller `test`-script** for appen. `*.check.ts` køres manuelt (dokumenteret i `docs/testflight-1.0.1.md`), og `pnpm build` kører kun typecheck. `ground-assets.check.ts` fejler, når den bundles som CJS (`import.meta.url`, se `test-results/ground-assets-cjs-bundle-failure.log`), så dens resultat afhænger af, hvordan den køres.

| Modul | Test | Mangler |
|---|---|---|
| `context/GameContext.tsx` (load, skrivekø, AppState, settling, fejlstier) | **ingen** | Alt. Det er her F1, F7, F8, F9 og F11 bor. Bør trækkes ud i en ren `persistence.ts` / `lifecycle.ts`, der kan testes med falsk AsyncStorage og AppState |
| `engine.ts` `migrate`, gren `version === 1` | **ingen** | F5 |
| `engine.ts` `parseSave` forward-compat / korruption | delvis (2 `assert.throws` i `engine.rules.check.ts:124-125`) | Fixtures fra hver historisk commit (brug `arch-save-compat.ts` som skabelon) |
| `components/gameClock.ts` | indirekte i `offline.check.ts` | Sekundopløsning / RTT (F7), fallback mellem server og enhed |
| `components/shopApi.ts`, `ads.ts`, `adState.ts`, `InterstitialPacer.tsx`, `CashShop.tsx` (købsflow) | ingen (kun `adPolicy`, `adConsent`, `revenueCatProducts` har checks) | Købsflow, genforsøg, pending-tilstande |
| `game/sim.ts` | kun indirekte | ok som værktøj |
| `game/grounds.ts`, `offices.ts`, `officePreview.ts`, `playerIdentity.ts`, `shopCredit.ts`, `saveCheckpoint.ts` | ja | – |
| `api-server/src/routes/shop.ts` | 1 stor integrationstest (`tests/shop.integration.ts`) | Fejlstier ved DB nede (F12), webhook-genlevering |
| `api-server/src/app.ts`, `index.ts`, `routes/health.ts`, `lib/db` | **ingen** | Startup-config, error-middleware, pool-fejl (F2) |
| UI-komponenter (`app/`, `components/*.tsx`) | ingen | Mindst røgtest af `Gate` i fejltilstand |

---

## Arkitekturvurdering

**Styrker**
- Motoren er en ren funktion (`act`/`advance`/`reconcile` returnerer en ny tilstand), deterministisk via seedet RNG og uden I/O. Det gør den let at teste, og 14 checks udnytter det.
- Der er klar adskillelse mellem motor og præsentation (`grounds.ts` er read-only), og der er gode kommentarer om designvalg.
- "Never overwrite an unreadable save" og den serialiserede skrivekø med "latest state wins" er korrekte principper.

**Svagheder**
- `engine.ts` er 968 linjer. Validering og migrering ligger i meget lange enkeltlinjer (`engine.ts:944-960`), som er svære at læse, gennemgå og give præcise fejlbeskeder ud fra (brugeren får kun "Player data is invalid").
- Der er ingen eksplicit skema-version. Migrering gætter ud fra formen, og v1-grenen er ikke integreret (F5).
- Config ligger i savet, så balancen fryses (F6).
- `GameContext.tsx` blander persistens, ur, offline-afregning, banner-UI, haptics, annoncer og IAP i én komponent på 360 linjer uden tests.
- Valideringen er asymmetrisk (læsning streng, skrivning ingen), og der er ingen gendannelsesvej (F1).

---

## Anbefalinger

### (a) Sikre fejlrettelser (lav risiko, ingen produktbeslutning)

1. **F2:** `pool.on('error', …)` og timeouts i `lib/db/src/index.ts`.
2. **F4:** kør `liftOpponents` én gang (flag) eller i `newSeason`, ikke ved hver indlæsning.
3. **F5:** lad v1-grenen gå gennem de fælles migreringer, og tilføj en v1-fixture-check.
4. **F7:** tolerance på 2 s i `clockChanged`.
5. **F8:** vis en besked, når en save ikke kan skrives.
6. **F9:** `dispatch` gemmer kun, når `r.game !== g`; fang ikke-endelige tal i dev.
7. **F10:** stram `validConfig`, eller validér det resulterende save, før config accepteres.
8. **F11:** guard mod `null`/ikke-objekter i `migrate`; `if (raw !== null)` i GameContext.
9. **F12:** JSON error-middleware, SIGTERM-håndtering, fjern `cookie-parser`.
10. **Tests:** gør `arch-save-compat.ts` (historiske fixtures) til en permanent check. Tilføj et `test`-script, der kører alle `*.check.ts`, så `pnpm build` eller CI fanger regressioner.

### (b) Ændringer der kræver ejergodkendelse

1. **F1 – Gendannelse og forward-compat:** backup-nøgle, validering før skrivning, Gate-knapper ("start ny klub, men behold den gamle save i karantæne" / eksport). Ukendte nøgler fra nyere builds bevares i stedet for at blive afvist, og der indføres et `writtenBy`/skema-felt med fejlteksten "opdater appen". Det påvirker UX og købt valuta.
2. **F3 – Ur-politik:** rebase `lastSeen` ved baglæns urspring. Det er et bevidst valg om anti-snyd (genafspilning er alligevel loftet på 2 t).
3. **F6 – Config uden for savet:** stop med at gemme hele `config`, og migrér eksisterende saves til den nuværende balance. Det ændrer balancen for eksisterende 1.0.x-spillere: tidligere `promotion [10,25,50,100]` og `upgradeBase`.
4. **Refaktorering:** udskil validering og migrering i `game/save.ts` med versionerede trin (`v2 → v3 …`) og felt-præcise fejlbeskeder. Udskil persistens og livscyklus fra `GameContext.tsx`, så de kan testes.
