# 07 – Implementeringsplan og beslutninger til ejeren

**Rolle:** Teamleder (samler 01–06) · **Dato:** 3. december 2026 · **Branch:** `claude/league-system-design`
**Status:** Kun plan. Der er ikke ændret i appens kode, og intet er merget eller publiceret. **Den fulde implementering starter først, når du har godkendt beslutningerne i §9.**

Grundlag:
- `00-ejerens-brief.md` (inkl. dit tillæg om 5v5/8v8/11v11, walkover og stillinger på afdelingssiden)
- 01 spildesign · 02 kampmotor · 03 økonomi og monetisering · 04 UX/UI · 05 datamodel, migration og performance · 06 teststrategi

Specialisterne var uenige på fire punkter: holdstørrelse pr. gruppe, oprykning fra bunden, seniorens kalender og senior under 11. Teamlederens afgørelse står i §1 og §2 og er markeret **[TL]**.

---

## 1. Samlet anbefaling i én sætning

Indfør ungdomsligaerne i to trin:

- **L1** tilføjer ligaer for Children, Youth, Talent og Academy med egne tabeller på hver afdelingsside. De belønnes med trofæer og historik, ikke med penge, og den nuværende seniorliga, økonomi og reklamefrekvens er uændret.
- **L2** retter seniorligaen ind efter samme kalender og indfører omdømmeeffekter. L2 kræver en ny økonomikørsel og en særskilt godkendelse.

**[TL] Begrundelse for opdelingen:** Alt i L1 kan bygges additivt:
- De nuværende golden tests (`engine.check.ts`, `office-balance`) forbliver byte-identiske.
- Gamle builds kan stadig åbne savet.
- Økonomien flytter sig målt med højst $60 (03 §9).

Alt, der ændrer seniorens kampe, `g.rng`-forbrug eller pengestrømme, samles i L2. Så kan det simuleres og godkendes for sig.

---

## 2. Ligastruktur (anbefalede værdier)

| Parameter | Children | Youth | Talent | Academy | Senior |
|---|---|---|---|---|---|
| Liga (UI-navn) | Local League | Youth League | Talent League | Academy League | Professional League |
| Format (din beslutning) | **5v5** | **8v8** | **11v11** | **11v11** | **11v11** |
| Divisioner | 5 | 10 | 10 | 10 | 20 (uændret) |
| Hold pr. gruppe | 6 | 6 | 6 | 6 | L1: 7 som i dag · L2: 6 |
| Kampdage pr. sæson | 10 (dobbeltturnering) | 10 | 10 | 10 | L1: 12 · L2: 10 |
| Sæsonlængde (aktive min) | 50 | 50 | 50 | 50 | L1: 60 · L2: 50 |
| Op/ned | 1/1. **2 op fra bunddivisionen** | 1/1, 2 op fra bund | 1/1, 2 op fra bund | 1/1, 2 op fra bund | 1/1 (uændret) |
| Maks. ligahold i afdelingen | 3 (A–C) | 3 | 3 | 3 | 1 |
| Modstandere | Fast stige 1,0 → 3,6 | 1,0 → 4,8 | 1,0 → 6,0 | 1,0 → 7,2 | L1: uændret (løft 0,6) · L2: løft 0,8 |

Øvrige regler:

- **Kampdag:** hvert 5. aktive minut, fælles for alle hold. Den første kampdag kommer efter **5 minutter**, med de 5 startspillere i Children. I dag tager det 135–191 minutter, før den første kamp spilles.
- **Ingen kampe offline.** Det er uændret. Ungdomskampe spilles kun, når appen er aktiv.
- Teamlederens afgørelser:
  - **[TL] 6 hold pr. gruppe (spildesign) frem for 8 (kampmotor).** Den første sæsonfinale med oprykning og trofæ kommer inden for den første time, efter 50 minutter. Prisen er mere held, fordi et medianhold rykker ned i 7 % af sæsonerne mod 3 % med 8 hold. Med 6 hold er der et lige antal, så der er ingen "står over"-runder. I dagens seniorliga med 7 hold giver det ulige antal en forkert tabel. Det rettes i L2.
  - **[TL] 2 op fra bunddivisionen, ellers 1/1.** Kampmotoren advarer om, at 2/2 overalt giver for store udsving. Spildesignets kompromis gælder kun indgangen, så et nyt hold hurtigere kommer op af "kælderen".
  - **[TL] Stærkere ungdomsstige ("tuned") og højst 3 ligahold pr. afdeling.** Det halverer antallet af titler og fjerner mætningen (02 §6.5). Overskydende spillere spiller i udviklingsgrupper uden kampe.
- **Egne hold mødes aldrig.** Over bunddivisionen har klubben højst ét hold pr. division, og B kan ikke rykke op i A's division. I bunden spiller hvert eget hold i sin egen parallelle gruppe.
- **Fiktive klubber:** en stabil pulje på ca. 120 klubber, som beregnes ud fra savets `identitySeed` og derfor ikke fylder i savet. De klubber, der rykker op eller ned sammen med dit hold, møder du igen. Fiktive navne bruger aldrig rigtige klub- eller turneringsnavne.
- **Tiebreak:** point → målforskel → scorede mål → navn.

## 3. Kampformater, hold og walkover

1. **Holdsammensætning sker automatisk.** De bedste spillere kommer på holdet i den højeste division, så der er ingen manuel opstilling og intet at manipulere.
2. **Hold registreres kun ved sæsonstart og kun med fuldt format.** Et nyt hold spiller træningskampe uden tabel og præmie, indtil næste sæson starter, dvs. højst 50 minutter.
3. **Walkover 0–3:** Hvis et registreret hold kommer under formatet midt i sæsonen, fx fordi spillere er rykket op, taber det kampen 0–3. Kampen tæller i tabellen, men ikke i rekorder og stimer. Der er ingen bøder.
4. **Ved sæsonstart:** Et hold, der ikke kan stille fuldt format, trækkes ud og starter senere i bunden. Det sparer spilleren for en sæson fuld af 0–3.
5. **Advarsel før skaden:** Knappen *Promote* viser fx "Children A will have 4/5 players – next match is a walkover". Afdelingssiden viser et rødt advarselskort før kampdagen. Der er ingen hård lås, fordi den målt gav flere walkovers, ikke færre (02 §5).
6. **Senior under 11:** I L1 gælder den nuværende regel (ligaen pauser), fordi senior ikke ændres. I L2 anbefales walkover, så senior følger samme regel som alle andre (se B6).
7. **Tilstopning i Academy:** Overskydende Academy-spillere tømmer Talent og giver mange walkovers i nogle strategier (03 E6). L1 løser det med reglerne ovenfor plus loftet på 3 ligahold. Kampmotorens "tuned"-kørsel gav 0 walkovers for Balanceret. Automatisk frigivelse eller udlejning tages op igen i L2, hvis TestFlight-data viser behov.

## 4. Holdstyrke (gennemskuelig, uden taktik)

- **Styrke:** gennemsnittet af de bedste 5/8/11 spillere, ganget med en trænerbonus (loft +15 %) og en facilitetsbonus for bane, klubhus og udstyr (loft +15 %).
- **Køb kan derfor højst give ×1,32.** Ved ×1,32 vinder et hold mesterskabet i ca. 40 % af sæsonerne, så køb hjælper uden at garantere noget.
- **Ungdomsspillere kan ikke trænes over afdelingens oprykningsniveau.** Det koster $1.160 at gøre alle A-hold "maks.". Det er mindre end én pakke, men pengene kan ikke gøre et hold stærkere end maks., og stigen kræver mindst én sæson pr. division.
- **Mål pr. kamp:** `goalBase` 1,7/1,55/1,4/1,4/1,35. Små formater giver flere mål.
- **Holdsiden viser styrken som tal**, bl.a. "Strength 3.4 · Division average 3.1", så spilleren kan se, hvorfor holdet vinder eller taber.

## 5. Belønninger og økonomi

Hovedprincip: **Senior tjener pengene. Ungdom giver status, historik og muligheder.**

| Element | L1 | L2 |
|---|---|---|
| Kampdagsindtægt fra ungdomskampe | **Ingen** | Ingen |
| Præmiepenge for ungdomstitler | **Ingen** | Ingen |
| Engangsmilepæle i første time | $5 + $10 + $20 + $25 = **$60** | – |
| Trofæer | Kun A-holdets titler i trofæskabet. B- og C-titler vises som "Reserve titles" | Som L1 |
| Club Reputation (0–1.000, 5 stjerner) | **Beregnes og vises, uden effekt** | Effekter: rekruttering +25 %, rekrutkvalitet 20 %, sponsor +10 %, positiv fanvækst +10 % |
| Salgstilbud på "Ready"-spillere (B7) | – | 1 pr. afdeling pr. sæson, kræver ny simulering |
| Holdafgift / bøder | Ingen | Ingen |
| Cash packs | **Uændrede.** Kun cash, aldrig trofæer, omdømme eller divisioner | Uændrede |

**Målt effekt af L1 på økonomien (03 §9):**
- Ligaerne giver $60 over 1.000 timer.
- Indtjeningen i time 500–1.000 ligger inden for ±4 % af i dag. Det er støj og har ingen fast retning.
- Kassen gik aldrig under $25 i nogen af de 54 kørsler.
- Ingen nye omkostninger og ingen nye veje ind i gæld.
- Reference-raten for pakker er uændret.

**Misbrug af mange hold ("holdfarm"):** En ren Children-farm tjener 6,5k/t mod 25–29 mio/t for en seniorklub. Uden regler kunne den nå 2.068–2.633 i omdømme. Med reglerne (A 100 %, B 25 %, C+ 0 %, loft og aftagende værdi) ender den på 109.

**Ligaen løser ikke plateauet i sen-spillet.** Den tilføjer mål at samle på, men ikke økonomisk variation. Talentfabrikken mangler stadig en egen gevinst, og et forslag til den står i E10. Målet efter Division 1 (Pyramid Crown, pokal, kontinental turnering) ligger i 1.3–1.4 (§8).

## 6. Reklamer (ingen frekvensændring)

- **Interstitial-tælleren tæller fortsat kun seniorkampe.** Hver kampdag tæller højst +1, og kun hvis seniorholdet spillede.
- **Ungdomsresultater gemmes i ligatilstanden og bliver aldrig `kind: 'match'`-events.** Ellers ville spilleren få 24–30 annoncer i første time mod 0 i dag og ca. 12× flere i alt.
- **Kampdagsoversigten tæller som "banner synligt",** så der aldrig vises en reklame mellem resultaterne.
- **Før seniorholdet findes, er der fortsat 0 interstitials.** Det er verificeret i koden.
- Ny testcase i `adPolicy.check.ts`: "1 senior + 12 ungdomsresultater ⇒ +1; ingen senior ⇒ +0".
- **Reklameoplevelsen før seniorholdet er undersøgt særskilt, som du bad om (03 §7):**
  - Ungdomskampe fra minut 5 skaber nye naturlige pauser.
  - Anbefalingen er **ikke** at bruge dem til annoncer.
  - Den eneste mulighed, der er nævnt, er at gøre den frivillige rewarded sponsor message mere synlig før senior, med uændret cooldown. Den ændres ikke uden din godkendelse.

## 7. UI-struktur

Mockups: `mockups/*.png`, beskrevet i 04-ux-ui.md.

| Sted | Indhold |
|---|---|
| **Squad → afdelingsside** (dit krav) | Afdelingens eget **League-kort** øverst: format ("8v8"), A/B/C-tabeller, næste kamp, form og walkover-advarsel. Hver afdeling føles som sin egen enhed. Den eksisterende spillerliste står nedenunder. |
| **League-fanen** | Bliver klubbens kampdagshub med `Seg`: **Matchday** (alle resultater, med filter pr. afdeling) og **Trophies** (trofæskab og rekordbog). Der kommer ingen ny fane. |
| **Holdside `/team/[id]`** | Tabel med op/ned-zoner, form, styrke, næste kamp, resultater og sæsonhistorik. Den kan åbnes fra begge steder. |
| **MatchBanner** | Ét banner pr. kampdag: W/D/L-tælling, ét highlight og seniorindtægten. Et tryk åbner resultaterne. |
| **HUD** | "KICK-OFF" bliver til "MATCHDAY n · m:ss". "SENIOR XI x/11"-låsen forsvinder. |
| **Tidligt spil** | Med kun Children A skjules filtre og grupperinger, og et "Grow the matchday"-kort viser vejen til næste liga. |
| **Tilgængelighed** | W/D/L og op/ned vises altid med både bogstav eller pil og farve. Hver resultatrække er én VoiceOver-sætning. Tap-mål er mindst 44 pt. Alle nye farvepar består AA. |

## 8. Teknik: datamodel, migration og performance

Kilder: 05 og 06. Prototypen ligger i `prototype-migration/`.

- **Data:** Ét nyt felt `ls` i den eksisterende save. Savet forbliver `version: 2`, og `ls.rev` angiver ligaens revision.
  - `g.league` er stadig den kanoniske seniorliga og bliver uændret i L1.
  - **Ingen versionsbump.** Målt: Med `version: 3` afviser en ældre build savet og ruller tilbage til backuppen, hvilket tabte 3 sæsoner (inkl. eventuelle køb). Med `version: 2 + ls` åbner den ældre build savet og bevarer `ls` byte-identisk.
- **Migration:** Additiv, idempotent og deterministisk.
  - Eksisterende ungdomshold starter i bunddivisionen og spiller træningskampe frem til næste sæsonstart.
  - Testet mod alle 37 fixtures og 3.600 fuzz-migrationer: 4.471 assertions, 0 fejl.
- **Defekt `ls`:** `ls` geninitialiseres, og den defekte kopi bevares. Klubben, købene og kontorerne røres aldrig (A4).
- **RNG:** Ligaen bruger sin egen tilstandsløse hash og læser eller skriver aldrig `g.rng`. Den eksisterende motor er målt byte-identisk med og uden liga.
- **Save-størrelse:** 16 KB efter 1 time, 106 KB efter 100 timer og 129 KB efter 1.000 timer (flader ud). Stresstesten nåede 141 KB. Historikken har et loft på 40 sæsoner pr. hold, og aggregater gemmes for altid.
- **Performance:**
  - Målt i Node: en kampdag tager 0,1–0,3 ms og en indlæsning 0,7–3,2 ms.
  - **Krav:** `advance()` skal dele `ls` i stedet for at deep-klone den. Det holder et 1 s-tick på 0,33 ms, hvor en klon ville give 1,42 ms.
  - Selectors bygger på #8's `gameStore`, så tabeller kun gentegnes på kampdage.
  - **iPhone-tal er ikke målt.** Ekstrapolationen giver 1–5 ms pr. tick. Det skal måles på enhed, før L1 sendes til App Store.

### 8.1 Pull requests (L1), i rækkefølge

Hver PR får sin egen branch, CI og din godkendelse. Ingen af dem merges uden dig.

| PR | Indhold | Afhænger af |
|---|---|---|
| **L1-a Ligakerne** | `game/league/*`: typer, fiktiv klubpulje, kampmotor, kampdag, sæsonskifte, op/ned, walkover, migration, validering og delt `ls` i `advance`. Ingen UI. Nye checks fra 06 §2: migrate, rng, determinism, forfeit, corrupt, fuzz (300), budget, table og adPolicy-case. | main med **#8, #9, #10** merget |
| **L1-b UI** | League-kort på afdelingssiden, kampdagshub, holdside, kampdagsbanner, HUD, advarsel på Promote og `league-ui-data.check.ts`. | L1-a |
| **L1-c Trofæer og omdømme** | Trofæskab, rekordbog, reserve-titler, milepæle ($60), Club Reputation som visning uden effekt, opdatering af `gameplay-principles.md` (B13). | L1-a (parallelt med L1-b) |
| **L1-d QA** | iPhone-måling af tick, kampdag og indlæsning med en 1.000-timers save. Opgradering fra seneste TestFlight-save. VoiceOver og Dynamic Type. Kræver dig og TestFlight, fordi der ingen enhed er her. | L1-b, L1-c |

Bemærk følgende:

- **Hvorfor L1-a skal vente på #8, #9 og #10:** De rører `engine.ts`, `GameContext` og `index.tsx`. Ligaen bygget oven på dem undgår en tredje konflikt.
- **Anbefalet merge-rækkefølge for de åbne PR'er:** #6 → #9 → #8 (her løses konflikten i `index.tsx`) → #10. #7 er uafhængig og venter på din separate beslutning.
- **Golden tests:** `engine.check.ts` og `office-balance` skal være uændrede gennem hele L1. Hvis de flytter sig, er det en fejl.

### 8.2 L2 (separat godkendelse senere)

Indhold:
- Senior på den fælles kalender (6 hold, 10 kampdage, ét fælles sæsonskifte).
- Modstanderløft 0,8.
- Walkover for senior.
- Omdømmeeffekter i `economy()`.
- Salgstilbud på ungdomsspillere.
- Evt. automatisk frigivelse fra Academy.

L2 ændrer seniorens kampe og golden-tallene og kræver derfor:
1. Et nyt 6-seed balance-sweep med #9 og #10.
2. En bevidst re-baseline af `engine.check.ts`, som du accepterer.
3. Migration af en igangværende seniorsæson.

## 9. Beslutninger til godkendelse

Anbefalingen står med **fed**. Svar fx "Godkend alle anbefalinger" eller angiv afvigelser pr. nummer.

### Spilmekanik

| # | Beslutning | Anbefaling | Alternativ |
|---|---|---|---|
| G1 | Opdeling | **L1 nu (ungdomsligaer, senior uændret), L2 senere med ny økonomikørsel** | Alt på én gang (større risiko, ny re-baseline med det samme) |
| G2 | Divisioner | **5 / 10 / 10 / 10 / 20** | 4 / 8 / 8 / 8 / 20 (kortere mellemmål) |
| G3 | Hold pr. gruppe og sæson | **6 hold, 10 kampdage, 50 min** | 8 hold, 14 kampdage, 70 min (mindre held, senere første finale) |
| G4 | Op/ned | **1/1, men 2 op fra bunddivisionen** | 1/1 overalt |
| G5 | Ligahold pr. ungdomsafdeling | **Højst 3 (A–C)**, resten i udviklingsgrupper | Intet loft |
| G6 | Ungdomsstige | **"Tuned": 3,6 / 4,8 / 6,0 / 7,2 i Division 1** | Prototypens 3,2 / 4,4 / 5,4 / 6,4 (titler kommer ca. dobbelt så ofte) |
| G7 | Registrering | **Kun ved sæsonstart og med fuldt format.** Træningskampe indtil da | Hold spiller med det samme og taber på walkover |
| G8 | Walkover midt i sæsonen | **0–3, tæller i tabellen, ingen bøder, advarsel før Promote, ingen lås** | Lås for oprykning, der giver walkover (målt: flere walkovers) |
| G9 | Fiktive klubber | **Stabil pulje på ca. 120 klubber + let kontinuitet** | Nye navne hver sæson |
| G10 | Holdstyrke og købs-loft | **Bonusser med loft på +15 % + 15 % (maks. ×1,32)** | Højere loft (mere pay-to-win) |
| G11 | Senior under 11 (B6) | **L1: uændret pause. L2: walkover** | Walkover allerede i L1 |
| G12 | Modstanderløft for senior | **0,8, men først i L2 efter ny økonomikørsel** | Uændret 0,6 (oprykning i 67–95 % af sæsonerne) |

### Økonomi og monetisering

| # | Beslutning | Anbefaling | Alternativ |
|---|---|---|---|
| Ø1 | Penge fra ungdomsligaer | **Ingen kampdagsindtægt og ingen præmiepenge. Kun $60 i engangsmilepæle** | Udviklingstilskud pr. A-titel (+4–8 % tidligt, ingen effekt sent) |
| Ø2 | Club Reputation | **L1: kun visning. L2: effekter med loft (+25 / 20 / +10 / +10 %)** | Ingen omdømmestat (kun trofæer) |
| Ø3 | Hvem tæller | **A 100 %, B 25 %, C+ 0 %. Trofæskab kun med A-titler** | Alle hold tæller (giver omdømmefarm) |
| Ø4 | Holdafgift og bøder | **Ingen** | Registreringsgebyr (ny vej ind i gæld) |
| Ø5 | Cash packs | **Uændrede, kun cash** | – |
| Ø6 | Salgstilbud på "Ready"-spillere (B7) og talentfabrikkens gevinst (E10) | **L2 med simulering. L1 giver rekorder og omdømme for spillere udviklet fra Children til Senior** | Ingen salg nogensinde |

### Reklamer (ingen frekvensændring)

| # | Beslutning | Anbefaling |
|---|---|---|
| R1 | Tælling | **Uændret: kun seniorkampe, højst +1 pr. kampdag. Ungdomsresultater er ikke match-events** |
| R2 | Før seniorholdet | **Fortsat 0 interstitials.** Ingen ændring af rewarded sponsor message uden ny beslutning |
| R3 | Under kampdagsoversigten | **Ingen reklame mellem resultater** |

### UI

| # | Beslutning | Anbefaling |
|---|---|---|
| U1 | Placering | **Tabeller på afdelingssiden i Squad + League-fanen som kampdagshub (Matchday / Trophies)** |
| U2 | Banner | **Ét pr. kampdag, tryk åbner resultaterne** |
| U3 | Mange hold | **Afdelinger uden nyheder foldes sammen ved mere end 8 hold** |
| U4 | Walkover-visning | **"0–3 W/O · only 4 of 5 players" + advarselskort før kampdagen.** Nye hold er automatisk fritaget, fordi de først registreres med fuldt format (G7) |
| U5 | HUD | **"MATCHDAY n · m:ss"** |
| U6 | Header-kicker | **Seniorens division, ellers det bedst placerede hold** |
| U7 | Penge i banneret | **Kun seniorindtægt** |
| U8 | Kommende turneringer i trofæskabet | **Skjules, indtil de findes** (spildesignet foreslog "Coming later"; teamlederen fraråder løfter i UI) |

### Data og teknik

| # | Beslutning | Anbefaling |
|---|---|---|
| T1 | Save-format | **Additivt felt `ls`, `version: 2` (intet bump)** |
| T2 | Eksisterende ungdomshold | **Starter i bunddivisionen** (alternativ: placeres efter styrke) |
| T3 | Defekt ligadata | **`ls` geninitialiseres, og en kopi bevares. Savet afvises aldrig pga. ligaen** |
| T4 | Historik | **40 sæsoner pr. hold + aggregater for altid** |
| T5 | Krav før App Store | **iPhone-måling (L1-d) skal være gennemført og under budget** |
| T6 | `gameplay-principles.md` | **Opdateres i L1-c ("ligaer for alle afdelinger")** |

## 10. Risici

| Risiko | Afbødning |
|---|---|
| Ydeevne på ældre iPhones (ikke målt) | Delt `ls`, kampdag i ét synkront skridt, budget-check i CI, L1-d på enhed |
| Konflikt med åbne PR'er | L1-a startes først, når #8, #9 og #10 er merget |
| Walkover-frustration tidligt | Registrering kun med fuldt format, advarsel før Promote, 2 op fra bunden |
| Ungdomsligaen føles "gratis" uden effekt | L1 viser omdømme og trofæer. Effekterne kommer i L2 |
| Strategierne mødes sent (plateau) | Erkendt. Løses af 1.3–1.4-indholdet (pokal, kontinental, Legacy) og ikke af ligaen |
| Ældre build åbner en ny save | Testet: `ls` bevares byte-identisk (version 2) |

## 11. Hvad der faktisk er kørt i denne fase

| Kørsel | Resultat | Kilde |
|---|---|---|
| Kampmotorprototype, selvtest | Bestået | 02 §12 |
| Kalibrering + 84 strategikørsler (op til 1.000 t) | Kørt, tabeller i `simulations/engine-out/` | 02 |
| Spildesignets formatkørsler (A/B/C) | Kørt | 01 §12 |
| Økonomi: 54 strategikørsler, 42 farm, 108 tidlige, 36 køb | Kørt, `simulations/economy-out/` | 03 §11 |
| Migrationsprototype: 37 fixtures, 3.600 fuzz, 4.471 assertions | 0 fejl | 05 §10 |
| Save-størrelse og nedgradering | Kørt | 05 |

**Ikke kørt:**
- Appens egne `game/*.check.ts` er ikke kørt i denne fase, fordi ingen app-kode er ændret. De er grønne på main.
- Intet er kørt på iPhone, simulator eller TestFlight.
- Ungdomsligaerne i økonomikørslen bygger på specialistens egen dokumenterede model, ikke på kampmotorprototypen (03 §2.1). Konklusionerne afhænger ikke af stigens tal, men L1-a skal genkøre økonomitjekket med den rigtige kode.
