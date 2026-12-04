# Plan 06 – ASO: den internationale butiksside

**Rolle:** App Store Optimization-specialist · **Gren:** `claude/next-gen-design` · **Dato:** 2026-12-04
**Bygger på (gentages ikke):** `08-market-research.md` (konkurrentmatrix, positionering, segmenter), `09-marketing-growth.md` (Apple-regler verificeret 4/12, rating-politik F4, In-App Events F5, videokoncepter F6, community F7, måling uden tracking F8), `00-UDVIKLINGSPLAN-V2.md`, `plan/04-lanceringsplan.md` (lanceringsscope §1), `BESLUTNINGSLOG.md` (nr. 22: navn "Football Club Inc: Idle Tycoon", dansk butiksside, Simulation primær, intet årstal, den internationale side skal prioriteres).
**Status:** Kun plan. Ingen kode, intet login og ingen ændringer i App Store Connect (ASC). Alle tekster er **kladder**, som ejeren skal godkende (§7).

**Mærkning:** **[G]** Gennemført: hentet fra kilde eller verificeret med script/kode i denne session · **[A]** Antagelse: ikke verificeret, fra genreerfaring, ASO-leverandører eller søgeuddrag · **[R]** Anbefaling.

**Kildeforbehold [G]:** Kun `developer.apple.com` kunne hentes direkte. `apps.apple.com`, `appgoblin.info`, `9to5mac.com` og `gamedevreports.substack.com` blev blokeret af sessionens netværk (DNS). Butiksdata om konkurrenter (ratings, antal, versioner) stammer derfor fra **søgemaskineuddrag**, er mærket **[uddrag]**, og kan være forældede eller regionale. Verificér dem i ASC eller et ASO-værktøj før beslutninger.

---

## 0. Resumé

1. **English (U.K.) er den vigtigste internationale lokalisering, ikke kun en "britisk" side [G].** Ifølge Apples storefront-tabel er English (U.K.) *standardsprog* i Danmark og Norge og *ekstra sprog* i Tyskland, Spanien, Mexico, Brasilien, Frankrig, Italien, Holland, Sverige og Australien. En stærk en-GB-side rammer altså det meste af Europa på én gang. **[R]** Lav både **en-US ("soccer")** og **en-GB ("football")**, og overvej en-GB som primært sprog (§1.3).
2. **Prioritet ved lancering [R]:** Bølge 1 = en-US, en-GB, da (godkendt), de-DE, es-MX, pt-BR. Bølge 2 (inden for 30 dage) = fr-FR, it, es-ES, nl, sv. Japan, Korea og Kina fravælges (lav genretilpasning, dyr lokalisering, licenskrav i Kina [A]).
3. **Søgeord [G-verificeret med script]:** 11 lokaliseringer med undertitel ≤ 30 tegn og nøgleordsfelt ≤ 100 bytes, uden gentagelse af navnets eller undertitlens ord og uden varemærker (§2). "Tycoon/idle/academy/cup" ejes. "Manager" bruges kun som enkeltord i feltet.
4. **Konkurrence [uddrag]:** Idle-nichen er tynd, men ikke tom. Idle Eleven (Gaminho, 4,7 ★/≈14K US) er den eneste stærke idle-fodboldtitel, og den lokaliserer navnet pr. land ("Soccer Tycoon" US, "Football Tycoon" UK/FR, "Fußball Tycoon" DE, "Magnate de fútbol" MX). Det bekræfter strategien med soccer/football-opdeling. Ingen idle-konkurrent sælger **akademi → generationer → klubhistorie**. Det er vores vinkel (§3).
5. **Beskrivelse og promo-tekst** i EN og DA, kun med lanceringsfunktioner, ærlig om idle-reglerne (kampe kun med appen åben, begrænset fraværsindtjening) og med fair play-løftet. Kontinentalcup og sæsonpas nævnes ikke (2.3.7) (§4).
6. **Screenshots [G-specifikation]:** Appen er kun til iPhone og i portræt (`supportsTablet: false`, `orientation: portrait` i `app.json`). Upload 8 rammer i **1320 × 2868** (Dynamic Island, stor) og **1206 × 2622** (Dynamic Island, medium). Den sidste er efter Apples nuværende tekst den eneste udtrykkeligt krævede iPhone-størrelse. Preview er 886 × 1920, 15–30 s (§5).
7. **Organisk vækst:** In-App Events kun som **Major Update** om permanent indhold, fordi tidsbegrænsede udfordringer er parkeret af ejeren. Tre PPO-tests. Fire Custom Product Pages til TikTok/YouTube/Reddit. Featuring-nominering mindst 3 uger før, anbefalet 6–8 uger. Spillets UI forbliver **kun engelsk ved lancering**. Butikssiden lokaliseres, og beskrivelsen siger ærligt, at spillet er på engelsk (§6).

---

## 1. Markeds- og lokaliseringsprioritet

### 1.1 Apples storefront-sprog (det, der faktisk afgør rækkevidden) [G]

Kilde: Apple, *App Store localizations* (hentet 2026-12-04): https://developer.apple.com/help/app-store-connect/reference/app-information/app-store-localizations

| Storefront | Standardsprog | Ekstra understøttede sprog |
|---|---|---|
| USA | English (US) | Arabic, Chinese (Simpl./Trad.), French, Korean, **Portuguese (Brazil)**, Russian, **Spanish (Mexico)**, Vietnamese |
| UK | English (U.K.) | – |
| Danmark | **English (U.K.)** | Danish |
| Norge | **English (U.K.)** | Norwegian |
| Tyskland | German | English (U.K.) |
| Spanien | Spanish (Spain) | Catalan, English (U.K.) |
| Mexico | Spanish (Mexico) | English (U.K.) |
| Brasilien | Portuguese (Brazil) | English (U.K.) |
| Frankrig / Italien / Holland / Sverige | French / Italian / Dutch / Swedish | English (U.K.) |
| Canada | English (Canada) | French (Canada) |
| Australien | English (Australia) | English (U.K.) |

**Konsekvenser:**
- **[G]** I Danmark er *English (U.K.)* standard. Den godkendte danske side er det ekstra sprog, som danske enheder med dansk sprog ser. Uden en en-GB-lokalisering falder DK-storefronten tilbage til appens primære sprog.
- **"Ekstra-locale-tricket" [A, leverandørkilder, ikke Apple]:** ASO-leverandører (AppTweak, Mobile Action, Sensor Tower, Appfigures) skriver, at en storefront **indekserer nøgleord fra både standard- og ekstrasprogene**. Fx skulle US indeksere en-US + es-MX + pt-BR + fr + flere, og DK skulle indeksere en-GB + da. Apples egen tabel siger kun "supported languages" og nævner ikke søgeindeksering. Apples søgeside nævner det heller ikke [G]. Det er derfor mærket **Antagelse**.
  - Kilder (søgning 2026-12-04): https://www.apptweak.com/en/aso-blog/how-to-benefit-from-cross-localization-on-the-app-store · https://www.mobileaction.co/blog/app-store-cross-localization/ · https://sensortower.com/blog/ios-keyword-localization-guide · https://app.appfigures.com/resources/guides/extend-keyword-list
  - Ord kombineres efter leverandørerne kun *inden for* én lokalisering. "soccer" i en-US og "tycoon" i es-MX giver altså ikke "soccer tycoon" [A, ASOmobile-uddrag].
- **[R] Vi bruger tricket ærligt, ikke som "keyword stuffing".** es-MX og pt-BR får rigtig spansk/portugisisk metadata, fordi Mexico og Brasilien er reelle fodboldmarkeder, og fordi de samme ord rammer spansk- og portugisisktalende søgere på US-storefronten. Vi lægger **ikke** engelske ekstraord i fr/es-MX. Det ville ødelægge siderne i Frankrig og Mexico, og 2.3.7 kræver, at metadata beskriver appen korrekt.

### 1.2 Prioritering

Grundlag (alle **[A]**, medmindre andet er angivet):
- **iOS-omsætning:** USA er klart største spilmarked. Sensor Tower-uddrag (dec. 2025): USA 32 %, Kina (kun iOS) 13,6 %, Japan 12,7 % af mobilspilsomsætningen **[uddrag]**. Kilde: https://sensortower.com/blog/top-10-worldwide-mobile-games-by-revenue-and-downloads-in-december-2025 (søgning 2026-12-04). Global mobilspilsomsætning 2025 ≈ $81,8 mia. **[uddrag]**, https://respawn.outlookindia.com/gaming/gaming-news/mobile-games-82-billion-revenue-2025-sensor-tower-report.
- **Fodbold:** Sensor Towers kvartalsvise top-5 for fodboldspil viser størst ugentlig omsætning i USA og Europa samlet, og markante tal i Tyrkiet og UK **[uddrag]** (fx https://sensortower.com/blog/2025-q4-unified-top-5-sports-games-units-europe-6058d8b0241bc16eb8555111). Der blev ikke fundet en kildebelagt landefordeling for fodboldinteresse. Tyskland, Spanien, Italien, Brasilien, Mexico, UK og Holland er derfor **[A]** kernemarkeder for fodbold.
- **Idle/tycoon:** Sensor Towers idle-top-5 findes for mange lande, men der er ingen samlet genrefordeling **[uddrag]**. Idle-hits er **[A]** stærkest i USA, UK, DE og Japan.
- **iOS-andel:** UK ≈ 45 % iOS **[uddrag, udateret]** (https://www.demandsage.com/iphone-use). **[A]** Andelen er høj i USA, UK, DK/Norden og CH, lavere i DE, og lav i ES, IT, BR og MX, hvor iOS-brugerne til gengæld har højere købekraft.

| Bølge | Locale | Dækker storefronts | Begrundelse | Status |
|---|---|---|---|---|
| **1 (lancering)** | **en-US** | USA (+ standard for mange øvrige lande [A]) | Største iOS-omsætning. "soccer" er det amerikanske søgeord | [R] |
| **1** | **en-GB** | UK, **DK, NO** (standard), DE/ES/MX/BR/FR/IT/NL/SE/AU (ekstra) | "football"-sproget. Europas fællesnøgle [G-tabel] | [R] |
| **1** | **da** | DK (ekstra) | Godkendt (nr. 22). Hjemmemarked og lav konkurrence | Godkendt |
| **1** | **de-DE** | DE (+ AT/CH [A]) | Stort fodbold- og betalingsmarked. Top Eleven har sin højeste uge-omsætning i DE (08 §2) | [R] |
| **1** | **es-MX** | MX + **ekstra i US** | To markeder for én oversættelse | [R] |
| **1** | **pt-BR** | BR + **ekstra i US** | Fodboldnation. To markeder for én oversættelse | [R] |
| 2 (≤ 30 dage) | fr-FR, it, es-ES, nl, sv | FR, IT, ES, NL, SE | Fodboldmarkeder med en-GB som backup allerede fra dag 1 | [R] |
| 3 (efter data) | tr, pl, nb, fi, ja, ko | – | Tyrkiet: stor fodboldomsætning [uddrag], men lav iOS-ARPU [A]. Norge og Finland dækkes af en-GB. Asien: lav genretilpasning [A] | [R] |
| Fravalg | zh-Hans (Kina) | – | Kræver spillicens (ISBN) i Kina [A] | [R] |

**Omkostning [A]:** Kun metadata (undertitel, nøgleord, beskrivelse ≈ 2.000 tegn (EN 2.029 · DA 1.989, verificeret), promo-tekst, 8 screenshot-tekster, IAE-tekster) ≈ 450–600 ord pr. sprog. Professionel oversættelse ≈ €60–120 pr. sprog. Maskinoversættelse plus en indfødt korrekturlæser fra netværket ≈ €0. Screenshots skal genrenderes med oversatte tekster. Det er en skabelon og derfor billigt, når filen er sat op.

### 1.3 Primært sprog [R]

Det primære sprog bruges, når en storefront ikke har en af appens lokaliseringer [A, ud fra Apples beskrivelse af sprogvalg]. Spillet hedder "Football", og resten af verden siger football. **[R] en-GB som primært sprog** og en-US som egen lokalisering. Det kræver ejerens godkendelse, fordi det er en ASC-ændring. Det nuværende primære sprog i ASC er **ikke set** (intet login).

---

## 2. Søgeordsresearch pr. locale

### 2.1 Regler, der er brugt [G]
- Navn og undertitel ≤ 30 tegn. Nøgleord ≤ 100 bytes i ASC (Apples søgeside siger "100 characters". Vi bruger den strengeste: bytes). Kommaer, ingen mellemrum. Ingen gentagelse af ord fra navn, undertitel eller kategori. Ingen flertal af eksisterende ord, ingen "app/game", ingen fyldord. Promotional text påvirker ikke søgning. Kilde: https://developer.apple.com/app-store/search/ (hentet 2026-12-04) og 09 §1.
- Rangering = tekstrelevans (titel, undertitel, nøgleord, primær kategori) + brugeradfærd (downloads, ratings og anmeldelser) [G, samme kilde].
- **Navnet er fast i alle locales:** `Football Club Inc: Idle Tycoon` (30 tegn [G]). Ordene *football, club, inc, idle, tycoon* gentages derfor ikke i noget felt. "Simulation" er primær kategori og gentages heller ikke. "simulator", "simulación" osv. er andre tokens og er bevidst med [A: Apple matcher ikke stammer fuldt].
- **Varemærker undgået:** FIFA, Premier League, liganavne (fx Bundesliga, Brasileirão), klubnavne, "Football Manager", "Top Eleven", "eleven", "OSM", "Chairman" og andre konkurrentnavne. **Restrisiko [A]:** "manager" (generisk) kan kombineres algoritmisk med "Football" fra navnet. Det er genrens normale ord (Top Eleven bruger "Fußballmanager" i sin DE-titel [uddrag]), men vi skriver det aldrig som frase i synlig tekst.
- **"cup"/"pokal" er nu tilladt,** fordi seniorpokalen er SKAL i lanceringsscopet (04 §1.2). Det løser 09's forbehold. "transfer" undgås, fordi fuldt transfervindue kommer **efter** lanceringen. "offline" undgås, indtil spil i flytilstand er testet på lanceringsbuild (L4).

### 2.2 Konkurrencevurdering af kerneord

Skala: **Lav / Mellem / Høj / Meget høj.** Alle vurderinger er **[A]**, baseret på antallet af dedikerede titler i søgeuddrag 2026-12-04 og 08 §7 (AppGoblin).

| Ord / frase | Locale | Konkurrence | Relevans | Placering |
|---|---|---|---|---|
| idle football · football tycoon | en-GB | **Lav–mellem** (Idle Eleven, Idle Football Tycoon, Idle Soccer Story) | Meget høj | Navn |
| idle soccer · soccer tycoon | en-US | **Mellem** (+ Idle Soccer, Soccer Tycoon, Idle Draft Soccer Tycoon) | Meget høj | Navn + "soccer" i undertitel |
| soccer/football manager | alle EN | **Meget høj** (Top Eleven, OSM, SM 2026, Be the Manager 2026, Top Football Manager 2026) | Mellem | Kun "manager" i nøgleord |
| youth academy · soccer academy | EN | **Lav** | Høj | Undertitel / nøgleord |
| stadium builder · club builder | EN | **Lav–mellem** (generiske sports-tycoons, fx Sports City Tycoon [uddrag]) | Høj | Undertitel / nøgleord |
| incremental · clicker | EN | **Høj** generisk, lav intention | Mellem | Nøgleord (billig volumen) |
| legends · rivals · cup | EN | **Mellem** (også andre genrer) | Mellem | Nøgleord. Kombinationer med "football"/"soccer" er lavere |
| fodbold manager · fodboldspil | da | **Lav–mellem** (få danske lokaliseringer [A]) | Høj | Undertitel + nøgleord |
| Fußball Tycoon · Fußballverein | de | **Lav** (kun Idle Eleven har "Fußball Tycoon" [uddrag]) | Meget høj | Undertitel |
| Fußballmanager | de | **Høj** (Top Eleven, OSM, Hattrick, Be the Manager [uddrag]) | Mellem | Kun ord i nøgleord |
| magnate de fútbol · cantera | es | **Lav** (Idle Eleven MX "Magnate de fútbol" [uddrag]) | Høj | Undertitel / nøgleord |
| futebol magnata · categorias de base | pt-BR | **Lav** [uddrag: kun Idle Eleven og Idle Soccer lokaliseret] | Høj | Undertitel / nøgleord |
| jeu de foot gestion | fr | **Mellem** [A] | Høj | Nøgleord |
| gestionale calcio | it | **Mellem** [A] | Høj | Nøgleord |

### 2.3 Anbefalede felter pr. locale [G: længder verificeret med script]

Script: `python3` med `len(str)` for undertitel (tegn) og `len(str.encode('utf-8'))` for nøgleord (bytes). Det tjekker også, at intet nøgleord gentager et ord fra navn eller undertitel, og at der ikke er dubletter eller mellemrum. Kørt 2026-12-04, alle **OK**.

| Locale | Undertitel (tegn) | Nøgleordsfelt | Bytes |
|---|---|---|---|
| **en-US** | `Soccer Academy & Stadium Sim` (28) | `manager,team,league,cup,youth,legends,rivals,builder,incremental,clicker,coach,simulator,career` | 95 |
| **en-GB** | `Academy, Stadium & Cup Glory` (28) | `soccer,manager,team,league,youth,legends,rivals,builder,incremental,clicker,coach,simulator,career` | 98 |
| **da** | `Byg din fodboldklub fra bunden` (30) | `fodbold,manager,stadion,akademi,ungdom,liga,pokal,hold,træner,spillere,simulator,legender,talent` | 97 |
| **de-DE** | `Fußballverein & Stadion bauen` (29) | `fußball,fussball,manager,verein,akademie,jugend,liga,pokal,mannschaft,trainer,spieler,simulation` | 97 |
| **es-MX** | `Fútbol: de cantera a estadio` (28) | `futbol,manager,entrenador,liga,copa,equipo,jugadores,simulador,magnate,juvenil,leyendas,rivales,dt` | 98 |
| **pt-BR** | `Futebol: da base ao estádio` (27) | `manager,técnico,clube,time,liga,copa,jogadores,simulador,magnata,lendas,rivais,treinador,elenco` | 96 |
| fr-FR | `Foot : du centre au stade` (25) | `manager,entraineur,formation,ligue,coupe,equipe,joueurs,simulation,gestion,legendes,rivaux,jeunes` | 97 |
| it | `Calcio: dal vivaio allo stadio` (30) | `manager,allenatore,squadra,lega,coppa,giocatori,simulatore,gestionale,leggende,rivali,giovani` | 93 |
| es-ES | `Fútbol: de cantera a estadio` (28) | `futbol,manager,entrenador,liga,copa,equipo,jugadores,simulador,gestion,juvenil,leyendas,rivales` | 95 |
| nl | `Voetbal: van jeugd tot stadion` (30) | `manager,trainer,academie,competitie,beker,team,spelers,simulatie,legendes,rivalen,talent,elftal` | 95 |
| sv | `Fotboll: akademi till arena` (27) | `manager,tränare,ungdom,liga,cup,lag,spelare,simulator,legender,rivaler,klubb,talang` | 84 |

Noter:
- **en-US/en-GB-opdelingen** er bevidst. "soccer" står i US-undertitlen (højeste vægt [A]) og i GB-feltet (for amerikanske søgninger i en-GB-storefronts). "Cup Glory" i GB-undertitlen kan kombineres med navnet til "football cup" [A].
- **da:** "fodboldklub" er et sammensat ord. Apple deler **[A]** ikke danske sammensætninger, så "fodbold" står separat i feltet. Æ/ø/å fylder 2 bytes [G]. I DK indekseres **[A]** både en-GB- og da-feltet, altså ≈ 200 bytes i alt.
- **de:** "fussball" er medtaget for søgninger uden ß [A].
- **es/pt/fr:** accentfrie varianter ("futbol", "entraineur", "equipe", "legendes") bruges, fordi Apple **[A]** matcher uden accent. Det sparer bytes. Det accentuerede ord står i undertitlen.
- **"dt"** (director técnico) er almindelig MX-forkortelse [A].
- **Resterende bytes** (2–16 pr. locale) holdes fri til "offline", hvis flytilstandstest i L4 er grøn.
- **Revision:** Efter 4–6 uger skal ord, der ikke giver impressions i ASC App Analytics (Sources → App Store Search), skiftes ud. Én ændring pr. version kræver en ny indsendelse. Nøgleord kan **ikke** ændres uden en ny version [A, ASC-praksis].

---

## 3. Konkurrence

### 3.1 Søgning pr. term og locale [uddrag, 2026-12-04]

Søgninger: "idle football / idle soccer tycoon" (EN), "Fußball Manager Verein aufbauen idle Tycoon" (DE), "juego de fútbol idle tycoon" (ES), "jogo de futebol idle tycoon" (PT), "jeu de gestion club de foot idle" (FR), "football club tycoon". Rating-tal er kun de tal, der var synlige i uddrag.

| Titel (udgiver) | Set i locales | Positionering | Rating [uddrag] | Opdatering [uddrag] | Navn-lokalisering |
|---|---|---|---|---|---|
| **Idle Eleven** (Gaminho) | US, UK, DE, MX, BR, FR, FI, KR | "Manager og business tycoon", idle-indtjening offline, træn spillere, kort-/albumsamling | 4,7 ★ / ≈14K (US) | v1.35.2 "collect cards / new albums". © 2025. Tredjepart melder opdatering 16/2-2026 | **Ja:** Soccer Tycoon (US) · Football Tycoon (UK/FR) · Fußball Tycoon (DE) · Magnate de fútbol (MX) |
| **Idle Soccer Story** (Gaminho) | US, UK, ES-MX, FI, IL | Idle-RPG, anime-stil, transfermarked, offline | ≈2,6K ratings (US) | Ukendt | Delvist |
| **Idle Football Tycoon** (Lazy Boy) | US, BG, SG | Køb og opgradér rigtige klubber verden over, prestige, "No intrusive ads" | 4,4 ★ / 555 | Ukendt | Nej |
| **Idle Draft Soccer Tycoon** | US | Klubejer, design farver og våbenskjold, "ingen live-kampe" | 4,4 ★ | Ukendt | Nej |
| **Idle Soccer** (Texas PFCG, BR) | AU, DK, BE, JP | Klub-tycoon, prestige for at stige i liga | Blandet. Anmeldelser om stop i indtjening og tabt fremskridt | Ukendt | Nej. Ét uddrag tilskriver fejlagtigt Wildlife, så data er usikre |
| **Soccer Tycoon: Football Game** (Top Drawer) | Global | Køb en lille klub, byg stadion og faciliteter. Strategi, ikke ren idle | Ukendt | Ukendt | Nej |
| **Sports City Tycoon** | BR | Generisk idle-sportsby | Ukendt | Ukendt | Ja (BR) |
| **American Football Inc Tycoon** | US | Amerikansk fodbold, idle | 4,5 ★ / 129 | Ukendt | – |
| Manager-lejren: Top Eleven 2026, OSM, Be the Manager 2026, Football Chairman Pro 2, Football Club Management 2025/2026, Top Football Manager 2026, Hattrick, Football Master | DE, MX, ES, BR | Taktik, transfers, PvP, ofte årstal i navnet (08 §7) | Se 08 §2 | **Årlige udgaver** (navne med 2025/2026) | DE-titler fx "Top Eleven 2026 Fußballmanager" |

URL'er (alle søgeuddrag 2026-12-04): Idle Eleven https://apps.apple.com/us/app/-/id1458335828 · https://apps.apple.com/DE/app/id1458335828 · https://apps.apple.com/MX/app/id1458335828 · https://apps.apple.com/mt/app/id1458335828?l=en-gb · Idle Soccer Story https://apps.apple.com/app/id1639381096 · Idle Football Tycoon https://apps.apple.com/us/app/id1489088529 · Idle Draft Soccer Tycoon https://apps.apple.com/us/app/-/id1575201187 · Idle Soccer https://apps.apple.com/au/app/idle-soccer/id1388117629 · Soccer Tycoon https://apps.apple.com/app/id1367544612 · Sports City Tycoon https://apps.apple.com/BR/app/id1504518575 · American Football Inc Tycoon https://apps.apple.com/us/app/id6448527212 · Be the Manager 2026 https://apps.apple.com/DE/app/id1667109943 · Top Eleven https://apps.apple.com/DE/app/id459035295 · Hattrick https://apps.apple.com/de/app/hattrick-fu%C3%9Fballmanager-spiel/id483569714 · Football Club Management 2026 https://apps.apple.com/es/app/6752708527 · Top Football Manager 2026 https://apps.apple.com/mx/app/top-football-manager-2026/id1068396437

### 3.2 Screenshot-stil hos konkurrenterne [A]

Billederne kunne ikke hentes. Følgende er genreerfaring og ikke verificeret:
- **Idle-fodbold (Gaminho):** 3D-figurer og stadionvisning med store, farverige bannere. Fokus på "tal der vokser" og kort/samling.
- **Manager-lejren:** fotorealistiske spillerkort, taktiktavler og "rigtige ligaer"-claims, ofte med årstal i hjørnet.
- **Konsekvens [R]:** Ingen af dem viser *tid*: før/efter, en spiller der bliver ældre, en klubhistorie. Vores screenshots skal sælge **forvandling og fortælling**, ikke menuer og ikke styrketal.

### 3.3 Differentiering (til tekst og screenshots) [R]

| Konkurrentens vinkel | Vores modsvar (kun lanceringsfunktioner) |
|---|---|
| "Træn kort og tryk på kamp" (idle) | Ét forbundet system: akademi → førstehold → stadion → økonomi |
| Spillere er statiske kort | **Spillere bliver ældre**, finder deres position, topper og stopper. Generationsskifte hver sæson |
| Ingen historie | **Klubbog, Legendernes mur, rekorder.** Din klubs historie forsvinder aldrig (ingen nulstilling, A1) |
| Tilfældige modstandere | **Navngivne Division 1-rivaler og ærkerival** med deres egen op- og nedtur |
| Pay-to-win / tokens (manager) | **Ingen lootboxes, ingen abonnement. Køb giver et forspring, aldrig sejren** (A1, A6) |
| Årstal i navnet | Ingen årstal. Én klub, der lever videre |

**Navnerisiko [A]:** "Idle Football Tycoon", "Football Club Management 2026" og "American Football Inc Tycoon" ligner vores navn. Ikonet skal være klart forskelligt (klubvåben og egne farver, se `06-saesonkort.png`), og undertitlen skal bære differentieringen.

---

## 4. Spilbeskrivelse og promotional text

**Regler [G/R]:** Kun funktioner i lanceringsscopet (04 §1). Ingen kontinentalcup, ingen sæsonpas, intet transfervindue, ingen notifikationer, ingen deling (deling er SKAL-HELST: tilføj først linjen, når den er i build), ingen priser og ingen varemærker. Idle-mekanikken beskrives ærligt: kampe spilles kun, mens appen er åben (nr. 3), og fraværsindtjening tælles i en begrænset periode (prototype `01-siden-sidst.png`: "2 H COUNTED"). Det nøjagtige loft nævnes ikke, fordi det kan ændres i kalibreringen.

**Tjek før indsendelse:**
- linjen om stadion/anlæg kun, hvis det synlige klubområde er i lanceringsbuild;
- "Records" og "Season goals" kun, hvis M1-skærmene er med.

Begge er SKAL ifølge 04, men skal bekræftes ved L4.

### 4.1 Engelsk (en-GB-version. en-US: erstat "football" med "soccer" i brødteksten, men behold navnet)

```
Start with one pitch and a handful of kids. Finish with a stadium, a trophy cabinet and a club history that is yours alone.
Football Club Inc is an idle tycoon where everything connects: your academy feeds your first team, your first team fills your stadium, and your stadium pays for the next generation.
Easy to start, hard to master – and purchases give you a head start, never the trophy.

RAISE YOUR OWN PLAYERS
• Recruit players and develop them through Children, Youth, Talent and Academy teams to your Senior side
• Players grow older, find their best position, peak and retire – every season brings a new generation
• Upgrade your recruitment centre to find better talent as your club grows
• Sell players at the right moment and reinvest in the club

BUILD THE CLUB
• Expand facilities and your stadium step by step
• Balance wages, income and investment – your financial decisions matter
• Make mistakes, hit setbacks, and fight your way back

CLIMB 20 DIVISIONS
• Promotion and relegation all the way to Division 1
• Meet named Division 1 rivals with their own rise and fall – and one arch-rival
• Win the promotion playoff and chase the title
• Enter the cup: 16 clubs from across the divisions, where small clubs can cause big upsets

WRITE YOUR CLUB'S STORY
• The Club Book records your history chapter by chapter
• The Legends Wall honours your greatest homegrown players
• Club records and season goals give every season a purpose
• Come back to a short recap of what happened while you were away

PLAY AT YOUR OWN PACE
• Your club keeps earning for a limited time while you are away
• Matches are played while the app is open – no rush, no energy bars to wait for

FAIR PLAY
• No loot boxes. No subscriptions.
• Purchases can give you a head start, but never guarantee success
• Fictional clubs and players – your club, your colours, your story

Football Club Inc is free to play with optional in-app purchases and ads. An optional purchase removes interstitial ads.
The game is currently available in English.
```

> **Tjek "no energy bars" [A]:** Spillet har så vidt vides ingen energimekanik. Bekræft ved L4, ellers fjernes ordene.

### 4.2 Dansk

```
Start med én bane og en håndfuld børn. Slut med et stadion, et trofæskab og en klubhistorie, der kun er din.
Football Club Inc er et idle-tycoonspil, hvor alt hænger sammen: akademiet fodrer førsteholdet, førsteholdet fylder stadion, og stadion betaler for næste generation.
Let at gå til, svært at mestre – og køb giver et forspring, aldrig trofæet.

UDVIKL DINE EGNE SPILLERE
• Rekruttér spillere og udvikl dem gennem Children-, Youth-, Talent- og Academy-holdene til seniortruppen
• Spillerne bliver ældre, finder deres bedste position, topper og stopper – hver sæson kommer en ny generation
• Opgradér rekrutteringscentret og find bedre talenter, efterhånden som klubben vokser
• Sælg spillere på det rigtige tidspunkt, og geninvestér i klubben

BYG KLUBBEN
• Udbyg anlæg og stadion trin for trin
• Balancér løn, indtægter og investeringer – dine økonomiske valg betyder noget
• Begå fejl, oplev modgang, og kæmp dig tilbage

KÆMP DIG OP GENNEM 20 DIVISIONER
• Op- og nedrykning hele vejen til Division 1
• Mød navngivne rivaler i Division 1 med deres egne op- og nedture – og én ærkerival
• Vind oprykningsplayoffet, og jagt mesterskabet
• Spil pokalturneringen: 16 klubber fra alle divisioner, hvor små klubber kan skabe store sensationer

SKRIV KLUBBENS HISTORIE
• Klubbogen samler din historie kapitel for kapitel
• Legendernes mur hylder dine største egne spillere
• Klubrekorder og sæsonmål giver hver sæson et formål
• Kom tilbage til et kort overblik over, hvad der skete, mens du var væk

SPIL I DIT EGET TEMPO
• Klubben tjener penge i en begrænset periode, mens du er væk
• Kampene spilles, mens appen er åben – ingen hast og ingen energibjælker

FAIR PLAY
• Ingen lootboxes. Ingen abonnementer.
• Køb kan give et forspring, men garanterer aldrig succes
• Fiktive klubber og spillere – din klub, dine farver, din historie

Football Club Inc er gratis at spille med valgfrie køb i appen og reklamer. Et valgfrit køb fjerner mellemreklamer.
Spillet er i øjeblikket på engelsk.
```

Afdelingsnavnene (Children/Youth/Talent/Academy) står på engelsk i den danske tekst, fordi UI'et er engelsk. Teksten skal svare til det, spilleren ser [R].

### 4.3 Promotional text (≤ 170 tegn, kan skiftes uden ny version) [G: længder verificeret]

| Brug | EN | DA |
|---|---|---|
| Lancering | `Raise a generation, beat your Division 1 rivals and chase a cup upset. Purchases give a head start – never the trophy.` | `Udvikl en ny generation, slå dine rivaler i Division 1, og jagt en pokalsensation. Køb giver et forspring – aldrig trofæet.` |
| Efter 4 uger | `Every season writes a new chapter in your Club Book. Who will be the first name on your Legends Wall?` | `Hver sæson skriver et nyt kapitel i Klubbogen. Hvem bliver det første navn på Legendernes mur?` |

### 4.4 What's New (lanceringsversion)

Kun det, der er i build. Ingen "coming soon". Eksempel EN: `A new generation: players now age, have positions and retire. Upgrade your recruitment centre, sell players, meet your Division 1 rivals, play the cup and start your Club Book.`

---

## 5. Screenshots og app preview

### 5.1 Specifikationer [G]
Kilde: https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications og …/app-preview-specifications (hentet 2026-12-04).

- **Appen er kun til iPhone og i portræt** [G: `artifacts/club-empire/app.json`: `supportsTablet: false`, `orientation: "portrait"`]. iPad-screenshots er derfor ikke nødvendige.
- **Påkrævet:** "At least one screenshot for iPhone with Dynamic Island (medium display)" = **1206 × 2622** eller 1179 × 2556 px.
- **Anbefalet:** også "Dynamic Island (large display)" = **1320 × 2868** (eller 1290 × 2796 / 1260 × 2736). Mindre størrelser skaleres ned automatisk.
- **[R]** Lever begge størrelser fra samme master (1320 × 2868), fordi Apples tekst om krævet størrelse og skaleringsrækkefølge er ny og ikke helt entydig.
- 1–10 pr. størrelse og sprog. `.png/.jpg`, ingen alfakanal.
- **Kommende krav:** "iPhone Duo" (1398 × 2034 ydre / 2007 × 2853 indre) bliver krævet fra april 2027 for apps bygget med iOS 27.1 SDK. Det rammer en senere build, ikke lanceringen [G-tekst, konsekvens A].
- **Preview:** 15–30 s, op til 3 pr. størrelse og sprog. **886 × 1920 portræt**, maks. 30 fps, H.264 eller ProRes 422 HQ, ≤ 500 MB. Poster frame er som standard ved 5 s og kan vælges.

### 5.2 Visuel retning
Følg prototyperne i `plan/prototypes/`:
- mørk navy topbar med gul accent og grøn bane (`01-siden-sidst.png`, `03-legendernes-mur.png`);
- portrætkortet `06-saesonkort.png` som stilreference for overskriftsrammer: stor gul versal-label, hvid fed overskrift og klubvåben;
- trupskærme fra `prototypes/alder/` (`05-akademi-oprykning`, `08-saesonafslutning`, `14-rekrutteringscenter`).

**Opbygning af hver ramme [R]:** Overskrift (2–5 ord, ≥ 80 pt på master) øverst på navy. Nedenunder **ægte** spilbillede, skåret til på det vigtige element. Ingen falske UI-elementer. Spilbilleder skal vise appen i brug (09: 2.3.3, [A]). Brug fiktive klubber som "Harbourside FC".

### 5.3 Ramme for ramme

| # | Overskrift EN | Overskrift DA | Spiløjeblik | Prototype/kilde |
|---|---|---|---|---|
| 1 | **From one pitch to a packed stadium** | **Fra én bane til fyldt stadion** | Delt billede: dag 1-anlæg øverst, fuldt stadion på kampdag nederst | `06-saesonkort.png` (stadionillustration) + V2-klubområde. **Kræver, at klubområdet er i build. Ellers byttes med #2** |
| 2 | **Raise players from kids to stars** | **Fra børnehold til stjerner** | Holdoversigt med afdelinger og en spiller, der rykker op til Academy/Senior | `alder/05-akademi-oprykning.png`, `alder/13-ungdom-positioner.png` |
| 3 | **Every season, a new generation** | **Hver sæson en ny generation** | Sæsonafslutning: oprykninger, LAST SEASON-veteran og et farvel | `alder/08-saesonafslutning.png` |
| 4 | **Upgrade scouting, find better talent** | **Opgradér rekrutteringen – find større talenter** | Rekrutteringscenter med niveau og tre spillerkort | `alder/14-rekrutteringscenter.png` |
| 5 | **20 divisions. One arch-rival.** | **20 divisioner. Én ærkerival.** | Division 1-tabel med navngivne rivaler og playoff-markering | plan/02 §2.3 (ingen prototype: lav en mockup) |
| 6 | **Cup nights: small clubs, big upsets** | **Pokalaften: små klubber, store sensationer** | Pokalresultat, hvor lavere rangeret klub vinder (16-holds bracket) | plan/03 §6 (ingen prototype: lav en mockup) |
| 7 | **Your club writes its own history** | **Din klub skriver sin egen historie** | Klubbog-kapitel + Legendernes mur | `02-klubbog-kapitel.png`, `03-legendernes-mur.png` |
| 8 | **Fair play: a head start, never the trophy** | **Fair play: et forspring, aldrig trofæet** | "Since you left"-kortet med ærlig tekst om fravær ("No matches are played while you are away") og en diskret butiksvisning uden priser | `01-siden-sidst.png` |

- **Rækkefølge:** De første 3 rammer ses i søgeresultatet [A]. Derfor kommer forvandling → akademi → generation først.
- **Fravalgt:** ramme med "sell players" (kan virke kynisk som tredje billede [A]). Salg vises i #3.
- **Oversættelse:** de, es, pt og fr bruger samme layout med oversat overskrift. Tjek tekstlængde, fordi tysk typisk er ca. 30 % længere [A].

### 5.4 App preview-storyboard (≈ 28 s, 886 × 1920, uden speak, tekstskilte, licensfri musik)

| Sek. | Billede (ægte gameplay) | Skilt EN / DA |
|---|---|---|
| 0–3 | Timelapse af klubområdet: græsplæne → stadion. Kamera og HUD skjult via dev-save pr. fase (09 udfordring 5) | "Start with one pitch" / "Start med én bane" |
| 3–7 | Rekrut ankommer til Children og rykker op gennem afdelingerne (hurtig klipning) | "Raise your own players" / "Udvikl dine egne spillere" |
| 7–11 | Sæsonafslutning: veteran tager afsked, en ung rykker op | "Every season, a new generation" / "Hver sæson en ny generation" |
| 11–15 | Kampdag: fuld tribune, resultat, oprykning | "Climb 20 divisions" / "20 divisioner" |
| 15–19 | Pokal: lavt rangeret klub slår favorit | "Cause a cup upset" / "Skab en pokalsensation" |
| 19–24 | Klubbog-kapitel bladres. Legendernes mur | "Write your club's story" / "Skriv klubbens historie" |
| 24–28 | Slutbillede: fuldt stadion + klubvåben + navn | "Football Club Inc: Idle Tycoon" |

- **Poster frame [R]:** Vælg ca. 26 s (slutbilledet med fuldt stadion) i stedet for standarden 5 s, så den statiske visning viser resultatet.
- Ingen hænder, ingen tekst der lover ikke-eksisterende funktioner og ingen priser.

---

## 6. Organisk vækst

### 6.1 In-App Events ved lancering [G-regler, R-indhold]
**Regler [G]:**
- badges: Challenge, Competition, Live Event, Major Update, New Season, Premiere, Special Event;
- maks. 31 dage, promovering op til 14 dage før;
- maks. 10 publicerede og 15 godkendte ad gangen;
- kan indsendes uafhængigt af en ny version;
- vises på produktsiden, i søgning og i redaktionelle og personlige anbefalinger;
- gentagne daglige opgaver er ikke gode kandidater.

Kilde: https://developer.apple.com/app-store/in-app-events/ (hentet 2026-12-04).

**Begrænsning fra ejeren [G]:** "Sæsonevents og tidsbegrænsede udfordringer" er **parkeret** (beslutningslog). Badges som Challenge, Competition og Live Event kræver tidsbegrænset indhold og er derfor **udelukket**. Kun **Major Update** passer: ægte, permanent nyt indhold, med et tidsvindue der alene gælder promoveringen.

| # | Navn (≤ 30) | Kort beskrivelse (≤ 50) | Badge | Vindue | Deep link [A] |
|---|---|---|---|---|---|
| E1 | `A New Generation` (16) | `Players now age, find positions and retire.` (43) | Major Update | Lancering + 31 dage (promo 14 dage før) | `club-empire://` (squad) |
| E2 | `Your Club Book Opens` (20) | `Every season becomes a chapter of your history.` (47) | Major Update | Uge 5–9 | `club-empire://club-book` |
| E3 | `The Cup: Small Clubs Dream` (26) | `16 clubs, all divisions, room for upsets.` (41) | Major Update | Uge 10–14 | `club-empire://` (league) |

- Længderne er verificeret med script [G].
- DA-versioner: "En ny generation", "Klubbogen åbner" og "Pokalen: små klubber drømmer".
- **Forbehold [A]:** Apple kan afvise E2/E3 som "ikke nye", hvis de ligger efter lanceringen af det samme indhold. Indsend E1 først, og vurdér E2/E3 efter svaret.
- Deep links kræver, at rute-stierne findes i build. Det er ikke verificeret, og app-schemet `club-empire` er fra 09.
- Billeder: 16:9 og 9:16 uden tekst og logo (09 F5).
- "Kræver køb?" = Nej.

### 6.2 Product Page Optimization (PPO) [G-regler]
Op til 3 varianter mod originalen, én test ad gangen, op til 90 dage, valgbar trafikandel og lokaliseringer. Ikon-tests kræver alle ikonvarianter i den publicerede binære fil. Tests uden ikon kan indsendes uden ny version. Vent på ≥ 90 % konfidens. Kilde: https://developer.apple.com/app-store/product-page-optimization/ (hentet 2026-12-04).

| Test | Hypotese | Varianter | Hvornår |
|---|---|---|---|
| **T1 Første screenshot** | Forvandling konverterer bedre end akademi | A: #1 "From one pitch…" · B: #2 "Raise players…" · C: #7 "Your club writes its own history" | Fra uge 2. Kun en-US + en-GB for at nå volumen |
| **T2 Fair play-placering** | Fair play tidligt løfter konvertering hos manager-trætte spillere [A] | A: #8 sidst · B: #8 som ramme 3 | Efter T1 |
| **T3 Ikon** | Klubvåben mod stadion i ikonet | 2 alternative ikoner | **Kræver alternative ikoner i lanceringsbuild. Det er en kodeændring og ejerbeslutning.** Ellers springes testen over til 1. opdatering |

**Volumenforbehold [A]:** Ved < 1.000 sidevisninger/uge når PPO sjældent 90 % konfidens på 90 dage. Kør derfor kun én variant mod originalen (50 % trafik), indtil trafikken vokser.

### 6.3 Custom Product Pages (CPP) til TikTok, YouTube og Reddit [G-regler]
Op til 70 sider. Screenshots, preview og promo-tekst kan variere. **Søgeord kan tildeles en CPP**, så den vises i søgning i stedet for standardsiden. Deep link kræver iOS 18+. Kan gennemgås uden ny version. App Analytics viser konvertering pr. side. Kilde: https://developer.apple.com/app-store/custom-product-pages/ (hentet 2026-12-04). Apple oplyser i gennemsnit +2,5 procentpoint konvertering mod en standardkonvertering på 1,6 % [G, Apples egne tal].

| CPP | Trafikkilde | Screenshot-rækkefølge | Promo-tekst (EN) | Søgeord [R] | Campaign `ct` |
|---|---|---|---|---|---|
| **Stadium** | TikTok/Reels "græs → stadion" (09 F6 #1, #2, #7) | 1, 5, 3, 2, 7, 8 | Watch a pitch become a stadium – then do it yourself. | "stadium builder" | `tt_stadium` |
| **Academy** | YouTube "fra akademi til legende" (09 F6 #3, #6) | 2, 3, 4, 7, 1, 8 | Raise a kid from the Children team to your Legends Wall. | "youth academy" | `yt_academy` |
| **Cup** | Shorts/Reels om sensationer | 6, 5, 1, 2, 7, 8 | Small club, big night. Can you pull off a cup upset? | – | `tt_cup` |
| **Fair Play** | Reddit/forum om p2w-træthed | 8, 1, 2, 3, 7 | No loot boxes. No subscriptions. A head start, never the trophy. | – | `rd_fairplay` |

- Alle CPP'er lokaliseres i mindst en-US, en-GB og da.
- Campaign links med `pt` + `ct` (09 F8) måler uden tracking.

### 6.4 Rating-prompt: timing for lanceringsscopet [R]
09 F4's regler gælder uændret: kun den officielle API, systemet viser højst prompten 3 gange pr. 365 dage, ingen belønning og intet "kan du lide spillet?"-filter. Apples dokumentationsside kunne ikke læses i fuld tekst [G]. Opdatering til de nye øjeblikke:

| Spørg lige **efter** (når dialogen er lukket) | Spørg **aldrig** |
|---|---|
| Første pokalsejr mod højere rangeret hold | Efter nedrykning, pokalexit eller gældsproblemer |
| Seniorholdets første oprykning | Efter salg eller karrierestop af en spiller (følelsesmæssigt negativt [A]) |
| Første kapitel i Klubbogen er skrevet (efter ≥ 2 dages spil) | Efter en reklame, i købsflow, ved appstart, i de første 2 sessioner |
| Første titel i Division 1 / sejr i playoff | Inden for 60 s af en interstitial ("fredet zone", 09 udfordring 2) |

Lokalt loft: én gang pr. 120 dage. Rating-prompten er SKAL-HELST (04 M4). Uden den mangler den største brugeradfærdsfaktor i søgning [G: ratings påvirker rangering].

### 6.5 Apple-featuring: nominering via ASC [G-proces]
Kilde: https://developer.apple.com/help/app-store-connect/manage-featuring-nominations/nominate-your-app-for-featuring (hentet 2026-12-04).

1. **Hvem:** rolle Account Holder, Admin, App Manager eller Marketing.
2. **Hvor:** Apps → appen → sidebar *Featuring* → *Nominations* → "+" → *Create Nomination*.
3. **Type:** *App Launch* (lancering/pre-order), *App Enhancements* (nye funktioner) eller *New Content* (indhold, tilbud, events). **[A]** Appen findes allerede i butikken (1.1.0), så *App Enhancements* er den sikre type. *App Launch* kan begrundes med "første offentlige lancering". Vælg én og forklar i beskrivelsen.
4. **Felter:**
   - navn;
   - beskrivelse (formål, prioritet, konkrete detaljer);
   - publiceringsdato eller -interval;
   - *Additional Information*: relaterede apps, platforme, lande og regioner, lokaliseringer, tilknyttet In-App Event (E1, "så tidligt som muligt"), op til 5 URL'er (TestFlight-link, presskit, trailer) og *Helpful Details* (tilgængelighed, inklusion, det unikke ved appen og teamet).
5. **Frist:** **mindst 3 uger** før. **[R] 6–8 uger** før lanceringsdatoen, dvs. ved start af L4.
6. **Pitch-vinkler [R]:**
   - indie-studie fra Danmark;
   - generationer og klubhistorie i et idle-spil (ny i genren, §3.3);
   - fair monetisering (ingen lootboxes, ingen abonnement, ingen tracking-SDK, `NSPrivacyTracking: false`, 09 §1);
   - tilgængelighed (Reduce Motion, 04 M2).
7. Gem som kladde, så ejeren kan godkende før *Submit*. **Featuring er aldrig garanteret.**

### 6.6 Presskit, community og creators (0 kr.) [R]
- **Presskit (én statisk side på eget domæne, samme sted som privatlivspolitikken, som er SKAL i 04):**
  - faktaark (studie, platform, pris "Free with IAP", sprog EN, lanceringsdato);
  - beskrivelse på 50 og 200 ord;
  - 8 screenshots, trailer (MP4 og YouTube) og 3–5 GIF'er (græs → stadion, pokalsensation, farvel til legende);
  - logo og ikon i PNG og SVG;
  - fair play-afsnit og kontakt.

  Ingen embargo-gimmicks.
- **Presse:**
  - internationale mobilspilsredaktioner med "submit your game"-formular (fx Pocket Gamer [A]);
  - danske spilredaktioner og lokale medier med indie-vinklen "dansk enmandsstudie" [A];
  - nævn TestFlight-adgang 4 uger før.
- **Community (09 F7):**
  - Discord som eneste hjemmebase;
  - Reddit-devlogs i incremental- og iOS-gaming-fora efter hver subreddits regler for selvpromovering [A];
  - ingen offentlig chat i appen (nr. 23).
- **Creators:**
  - 20–30 mikro-creators (1K–50K følgere) inden for idle-, tycoon- og "FM-light"-indhold på YouTube og TikTok;
  - tilbyd tidlig TestFlight-adgang og et dev-save pr. fase til timelapse;
  - ingen betaling og intet krav om positiv omtale;
  - bed om #ad/"gifted"-mærkning, hvis de modtager noget af værdi [A, platformsregler];
  - promo-koder til Remove Ads kun efter ejerens godkendelse, og aldrig som betaling for anmeldelser (5.6.3).
- **Timing:** presskit og creator-mails ved L4-start, featuring-nominering samme uge, CPP'er og IAE E1 indsendt 14 dage før lancering.

### 6.7 Lokalisering af selve spillets UI [G/A/R]
- **Status [G]:** UI'et er kun på engelsk med hardcodede strenge og ingen i18n-bibliotek (09 §1, grep 2026-12-04: 0 hits på i18n/i18next/expo-localization). Grep fandt ≈ 480 unikke flerords-strenge + ≈ 100 JSX-tekstnoder i `app/`, `components/`, `game/` og `constants/` på RC 1.2.0-koden. Lanceringsscopet (Klubbog, alder, pokal, rivaler) tilføjer ifølge **[A]** lige så meget igen.
- **Omkostning [A]:**
  - **Engangs-ingeniørarbejde:** udtræk af alle strenge, i18n-fundament, flertal, tal- og datoformat, tekstudvidelse (DE +30 %) og QA af layout. Det er **M (2–4 uger)** og et nyt binært build med testmatrix.
  - **Pr. sprog:** ≈ 6.000–9.000 ord. Professionelt ≈ €700–1.300. Maskine + korrektur ≈ €100–300. UI-QA pr. sprog ≈ 2–3 dage.
  - **Løbende:** hver opdatering med ny tekst skal oversættes i alle sprog, før den kan udgives.
- **[R] Kun engelsk UI ved lancering**, i tråd med 04 §1.3 ("dansk UI EFTER") og idéstoppet. Lokalisér butikssiden (billigt, stor rækkevidde), og skriv ærligt i hver lokaliseret beskrivelse, at spillet er på engelsk. Det mindsker risikoen for 1-stjernes "ikke på mit sprog"-anmeldelser [A].
- **Trigger for UI-lokalisering efter lancering [R]:** når én ikke-engelsk storefront står for ≥ 15 % af downloads i 60 dage (ASC App Analytics). Rækkefølge efter data, sandsynligvis **de → es → pt-BR** før **da** ud fra markedsstørrelse. Dansk UI kan dog vælges af hensyn til hjemmemarkedet. Det er en ejerbeslutning.

---

## 7. Tjekliste: kræver ejerens godkendelse

Intet af nedenstående er udført. Hver linje er en ASC-handling eller ekstern handling.

| # | Handling | Afhænger af | Status |
|---|---|---|---|
| 1 | Primært sprog i ASC → English (U.K.), samt en-US som separat lokalisering (§1.3) | Se nuværende indstilling | ☐ |
| 2 | Bølge 1-lokaliseringer: en-US, en-GB, da, de-DE, es-MX, pt-BR (§1.2) | Oversættelse og korrektur | ☐ |
| 3 | Bølge 2: fr-FR, it, es-ES, nl, sv inden for 30 dage | Data fra bølge 1 | ☐ |
| 4 | Undertitler og nøgleordsfelter fra §2.3 | Endelig lanceringsscope (L3-frys) | ☐ |
| 5 | Beskrivelse EN/DA §4.1–4.2 inkl. fair play-linje og "spillet er på engelsk" | Bekræftet ved L4: klubområde, ingen energimekanik, rekorder og sæsonmål i build | ☐ |
| 6 | Promotional text og What's New §4.3–4.4 | – | ☐ |
| 7 | Produktion af 8 screenshots (1320 × 2868 + 1206 × 2622) og ét preview (886 × 1920) i EN og DA | Optagebar L4-build, dev-saves pr. fase, mockup af ramme 5 og 6 | ☐ |
| 8 | In-App Event E1 (og evt. E2/E3) med deep link | Rute-stier i build | ☐ |
| 9 | PPO-test T1 (og T2). T3 kun hvis alternative ikoner kommer med i binæren (kodeændring) | Trafikvolumen | ☐ |
| 10 | 4 Custom Product Pages + campaign links | Screenshots færdige | ☐ |
| 11 | Featuring-nominering (type, dato, tekst, URL'er), kladde til godkendelse | 6–8 uger før lancering | ☐ |
| 12 | Presskit-side på eget domæne og creator-/presseudsendelse | Privatlivspolitik-domæne (SKAL i 04) | ☐ |
| 13 | Promo-koder (Remove Ads) til creators/presse, hvis ønsket | Separat godkendelse af produkter (nr. 20) | ☐ |
| 14 | Beslutning: UI kun på engelsk ved lancering. Trigger for UI-lokalisering efter data (§6.7) | – | ☐ |
| 15 | Rating-prompt-timing §6.4 (indgår i M4, SKAL-HELST) | Build | ☐ |
| 16 | "offline" i nøgleord, kun hvis flytilstandstest på L4 er grøn | L4-test | ☐ |

---

## 8. Gennemført, antagelser og anbefalinger

**Gennemført [G]**
- Læst 08, 09, 00-V2 (ASO-relevante dele), plan/04 §0–1 og §6, BESLUTNINGSLOG og prototyperne `01`, `03` og `06`.
- Hentet 7 Apple-sider (2026-12-04): localizations, screenshot- og preview-specifikationer, search, PPO, CPP, In-App Events og featuring-nominering.
- `app.json`: kun iPhone, portræt. Grep: ingen i18n.
- Længder for alle undertitler, nøgleordsfelter og IAE-tekster er verificeret med script. Promo-teksterne er verificeret med script (alle ≤ 170).

**Antagelser [A]**
- Indeksering af ekstra locale-nøgleord (leverandørkilder, ikke Apple).
- Accent- og sammensætningsmatching.
- Konkurrencegrader.
- Konkurrentdata fra søgeuddrag.
- Markedsrangering uden fuld landedata.
- Oversættelses- og i18n-omkostninger.
- IAE-godkendelse af E2/E3.
- Valg af featuring-type.

**Anbefalinger [R]:** §1.2, §1.3, §2.3, §4–6 og tjeklisten §7. Den vigtigste enkeltanbefaling er **en stærk en-GB-side**. Den er standard i DK og NO og ekstra i næsten hele Europa og Latinamerika.

**Kilder (hentet/søgt 2026-12-04):**
- Apple: https://developer.apple.com/help/app-store-connect/reference/app-information/app-store-localizations · https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications · https://developer.apple.com/help/app-store-connect/reference/app-information/app-preview-specifications · https://developer.apple.com/app-store/search/ · https://developer.apple.com/app-store/product-page-optimization/ · https://developer.apple.com/app-store/custom-product-pages/ · https://developer.apple.com/app-store/in-app-events/ · https://developer.apple.com/help/app-store-connect/manage-featuring-nominations/nominate-your-app-for-featuring
- ASO-leverandører (cross-localization): https://www.apptweak.com/en/aso-blog/how-to-benefit-from-cross-localization-on-the-app-store · https://www.mobileaction.co/blog/app-store-cross-localization/ · https://sensortower.com/blog/ios-keyword-localization-guide · https://app.appfigures.com/resources/guides/extend-keyword-list · https://medium.com/app-store-optimization-aso/spanish-keywords-on-the-united-states-app-store-48fe0cac978a
- Marked [uddrag]: https://sensortower.com/blog/top-10-worldwide-mobile-games-by-revenue-and-downloads-in-december-2025 · https://respawn.outlookindia.com/gaming/gaming-news/mobile-games-82-billion-revenue-2025-sensor-tower-report · https://sensortower.com/blog/2025-q4-unified-top-5-sports-games-units-europe-6058d8b0241bc16eb8555111 · https://sensortower.com/blog/2025-q1-android-top-5-soccer%20games-revenue-us-60129cb7241bc16eb8b7b23c · https://www.demandsage.com/iphone-use
- Konkurrenter: se URL'er under §3.1.
- Blokeret i sessionen: apps.apple.com, appgoblin.info, 9to5mac.com, gamedevreports.substack.com.
