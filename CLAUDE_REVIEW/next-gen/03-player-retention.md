# 03 – Fastholdelse (next-gen): D1/D7/D30/D90

Rolle: Player Retention Specialist. Bygger videre på `CLAUDE_REVIEW/05-player-retention.md` (R-1…R-7) og
gentager det ikke. Kun analyse; ingen spilkode er ændret.

Mærkning: **Gennemført (simulering/kodeanalyse)** = målt/læst i denne gren · **Antagelse** = vurdering uden data ·
**Anbefaling** = forslag til ejeren.

---

## 1. Status og fund

### 1.1 Hvad er ændret siden 05 (Gennemført – kodeanalyse)

RC 1.2.0 har løst en del af 05's "tom klub"-problem uden at kalde det fastholdelse:

- **Ungdomsligaer (L1)** kører på samme ur som seniorligaen (`game/league/hook.ts`, `advance()` i `engine.ts`): fire
  afdelinger, op til 3 stigehold + Development League, Ladder Playoff. Det giver løbende titler, oprykninger og
  topscorere – også når seniorholdet står stille.
- **Permanente historier:** karrierer (`ls.car`), tidligere spillere (`ls.alu`), Top Scorer of the Season
  (`ls.tsc`), rekorder (`ls.rec`), trofæskab (`ls.arc.tro`) og sæsonbegivenheder (`ls.sev`), vist i `league.tsx`
  (trofæskab, rekordbog) og `squad.tsx`.
- **Ligamilepæle** ($5/$10/$20/$25/badge = $60, `league/config.ts:114-120`) og de 11 gamle `MILESTONES`
  (`engine.ts:733`) med faste beløb.

Uændret fra 05: **ingen push/lokale notifikationer** (ingen `expo-notifications`), offline-loft 2 t
(`MAX_OFFLINE_SECONDS = 7200`), kampe kun mens appen er åben, interstitial efter hver 2. seniorkamp
(`InterstitialPacer.tsx:24`), Welcome back-kortet viser kun penge (`app/(tabs)/index.tsx:76`), intet mål efter
Division 1.

### 1.2 Ny simulering: 4 sessionsmønstre i 90 dage (Gennemført – simulering)

Script: `CLAUDE_REVIEW/next-gen/simulations/03-retention-sessions.ts`
(kør: `npx tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.json CLAUDE_REVIEW/next-gen/simulations/03-retention-sessions.ts 90`),
output `simulations/out/03-retention-sessions.json` (dag-for-dag-log). Uændret motor (`advance`, `reconcile`) og
`sim.ts`-autopiloten hvert 10. s mens "appen er åben"; mellem sessioner afregnes offline præcis som appen.
Kalender starter en mandag. "Stort event" = milepæl, ny afdeling, stadion, ligastart, senioroprykning/-nedrykning,
ny bedste division (15/10/5/1), ungdomstitel. "Lille event" = rekord, ungdomsoprykning, topscorer kåret,
pensionering, sæsonafslutning, "første"-øjeblikke.

| Mønster | Aktive min i 90 d | Seniorliga | 1. senioroprykning | 1. ungdomstitel | Div 15 | Div 10 | Div 5 | Div 1 | Status D90 |
|---|---|---|---|---|---|---|---|---|---|
| Casual 3×5 min/dag | 1.350 | dag 1 | dag 5 | dag 4 | dag 37 | dag 69 | – | – | Div 6 |
| Aktiv 4×15 min/dag | 5.400 | dag 1 | dag 2 | dag 1 | dag 6 | dag 14 | dag 20 | **dag 31** | Div 2 (rykket ned dag 39) |
| Weekend (hverdag 1×5, lør/søn 3×30) | 2.575 | dag 3 | dag 6 | dag 6 | dag 19 | dag 28 | dag 42 | dag 69 | Div 1 |
| Bortfald (casual d1–10, væk d11–31, retur 2×10) | 1.330 | dag 1 | dag 5 | dag 4 | dag 52 | dag 76 | – | – | Div 8 |

**Store events pr. uge (uge 1→13):**
- Casual: 22 · 6 · 4 · 2 · 2 · 5 · 3 · 3 · 2 · 7 · 3 · 4 · 5
- Aktiv: 37 · 17 · 20 · 8 · 11 · 7 · 8 · 6 · 6 · 11 · 7 · 6 · 6
- Weekend: 28 · 6 · 11 · 8 · 7 · 9 · 6 · 3 · 5 · 8 · 4 · 3 · 3
- Bortfald: 22 · 2 · 0 · 0 · 4 · 5 · 3 · 5 · 3 · 5 · 7 · 4 · 4

**Andel sessioner uden nogen nyhed** (hverken stort eller lille event): casual **54 %**, aktiv 48 %, weekend 39 %,
bortfald 37 %. Kun 14 % af casual-sessionerne indeholder et stort event.

### 1.3 Fund

1. **Uge 1 er stærk, uge 3–9 er "midterørkenen" (Gennemført).** Casual falder fra 22 store events i uge 1 til 2–5
   pr. uge i uge 3–9. Længste døde zone: dag 46–52 (7 spilledage, 105 min) uden et eneste stort event. Det, der
   holder liv i midten, er næsten kun ungdomstitler (32 af casualens store events) og seniorop­rykninger hver
   4.–8. dag.
2. **Casual-spillerens økonomi går i nul midt i stigen (Gennemført, men autopilot-påvirket).** Dag 28–64 har casual
   en median-netto på **$1,4/min**, og **12 af 37 dage ≤ $0/min**. Offline-gulvet (`advance()`, `offlineFloor`)
   betyder, at Welcome back på de dage viser ~$0 for 2 timers fravær. 05's R-4 er altså ikke kun en dag 3–7-sag;
   for den mest casual spiller vender den tilbage i uge 4–9. *Forbehold:* autopiloten bruger alle penge på træning
   og lønninger; en rigtig spiller vil ofte have lidt mere luft (**Antagelse**).
3. **Offline-loftet rammes 100 % af tiden (Gennemført).** Alle fravær i alle mønstre er > 2 t. Bortfalds­spilleren
   kommer tilbage efter **519 timer** og får $7.574 – præcis det samme som efter en nat. Comebacket har ingen historie,
   intet "hvad er der sket", og klubben står i Division 18 som da hun forlod den.
4. **Efter Division 1 er der kun ungdomstitler (Gennemført).** Den aktive spiller når Div 1 på dag 31, rykker ned på
   dag 39 og har derefter **ingen næste milepæl** ("nextMilestone: ingen") i 59 dage. Ugerne 8–13 bæres af
   ungdomstitler (1–3 pr. dag). Weekendspilleren rammer samme mur på dag 69.
5. **Navngivne spillere er den uudnyttede guldåre (Gennemført).** Ved D90 har casual 25 pensioneringer, 44 kårede
   topscorere og en hjemmeavlet senior med 249 kampe/59 mål (aktiv: 862 kampe). Alle seniorer er hjemmeavlede
   (Children → Senior), så "hjemmeavlet" er normen, ikke en udmærkelse – tilknytning skal bygges på kampe, mål,
   titler og afsked. I dag forsvinder en 10-årig klubhelt som en event-linje ("X retired", `engine.ts:384`).
6. **Progression skalerer lineært med aktive minutter, ikke med dage (Gennemført).** Weekendspilleren (2.575 min)
   når Div 1 før casualen (1.350 min) når Div 5, selv om casualen åbner appen 270 gange mod 140. Hyppighed
   belønnes ikke i sig selv – det er sundt (ingen tvang), men betyder at korte sessioner sjældent "føles" som fremskridt.
7. **Reklametryk rammer de korte sessioner hårdest (Gennemført – kodeanalyse + simulering).** En 5-min-session er
   præcis én seniorkamp; med interstitial hver 2. seniorkamp ser casual en reklame i ca. hver anden session – ofte i
   en session uden andre nyheder (54 %).

---

## 2. Fastholdelsesmodel: hvad skal spilleren have at se frem til?

| Milepæl | Hvad simuleringen viser i dag | Ønsket følelse | Manglende krog |
|---|---|---|---|
| **D1** | Fra 1 spiller til 100+, alle afdelinger, første ungdomskampe, ofte seniorliga (casual/aktiv) | "Min klub lever" | Ingen afslutning på dagen: intet "i morgen sker X" |
| **D7** | 1–6 seniorsæsoner, 6–26 ungdomstitler, første topscorer | "Jeg kender mine spillere" | Spillerne er navne i lister; ingen kaptajn/stjerne/rival |
| **D30** | Casual Div 16 (netto ~$2/min), aktiv Div 2, bortfald Div 18 | "Jeg er på vej mod noget stort" | Midterørken; Welcome back ≈ $0; ingen kapitler mellem Div 15 og Div 10 |
| **D90** | Casual Div 6, weekend Div 1, aktiv Div 1↔2, 25–105 pensioneringer | "Min klub har en historie" | Intet efter Div 1; legender forsvinder; ingen årsrytme |

---

## 3. Forslag

### F1 – "Siden sidst"-kort i stedet for et regnestykke (Welcome back 2.0)
Welcome back viser i dag kun penge. Gør det til et kort med 2–3 **historier** fra data der allerede findes:
"Ungdom A vandt Division 4 – Emil Schäfer kåret topscorer (14 mål)", "Næste kamp: derby mod …", "3 point op til
oprykningsplads, 2 kampe tilbage", samt **én knap** til bedste næste handling (05 (a)2). Når nettoen er ≤ $0: vis
ikke "$0", men "Klubben holdt balancen – lønningerne er betalt" + den ikke-monetære status.
- Spillerværdi **5** · Udvikling **S–M** · Risiko **lav** · Indtjening **2** (flere sessioner → flere naturlige annoncer)
- Principtjek: ren præsentation, simpelt foran ✔. Ingen økonomiændring ✔.
- **Anbefaling** (data i `ls.tsc`, `ls.arc`, `ls.sev`, `league.table`; ingen save-ændring).

### F2 – Måltrappe i fire lag (goals ladder)
1. **Session (minutter):** eksisterende HUD-chips – virker (05).
2. **Sæson (dage):** "Sæsonmål"-kort efter ligastart: placering vs. oprykning, topscorer-ræs, ungdomshold tæt på
   titel. Bestyrelsens forventning (fra roadmap 1.3) kan bo her.
3. **Kapitler (uger):** navngivne kapitler for hver 3. division ("Kapitel 3: Regionens bedste – nå Division 14"),
   der lukker midterørkenen (casual dag 28–64). Belønning **ikke-monetær**: trofæ i kabinettet, badge, visuel
   ændring i klubområdet (V2-retningen fra `claude/visual-grounds`), evt. lille `moneyMult`-skaleret beløb.
4. **Æra (måneder):** efter Div 1: "Hold dig i toppen 3 sæsoner", "Vind ligaen med 11 hjemmeavlede", pokal/
   kontinental (roadmap 1.3–1.4) og klubbens 100. sæson.
- Spillerværdi **5** · Udvikling **M** · Risiko **lav–mid** (nye claim-nøgler i `g.claimed`, samme mønster som `ls.*`) · Indtjening **2**
- Principtjek: "byg en klub der har råd til at vinde" – kapitlerne beskriver klubbens vækst, ikke kun tabellen ✔.
- **Anbefaling.** Med kapitler for hver 3. division ville casual i uge 3–9 få ét ekstra stort event ca. hver 8.–16. dag (afledt af oprykningstempoet i simuleringen; **Antagelse**).

### F3 – Klubikoner: legender, afsked og trøjenumre
Brug karrieredata til følelser:
- **Afskedskamp:** når en senior med ≥ X kampe (fx top 3 i klubben) annoncerer pension (`engine.ts:391`), vises et
  kort i den sidste sæson ("Sidste sæson for William Edwards – 245 kampe, 55 mål") og et afskedsøjeblik ved
  sæsonslut. Kun for de største – casual har 25 pensioneringer på 90 dage; alle kan ikke være ceremonier.
- **Hall of Fame / "Klubbens 11 største":** udvalg fra `ls.alu` (findes, ringbuffer) + nuværende spillere.
- **Kaptajn og fast trøjenummer** (kosmetisk, ingen styrkeeffekt) og "trøjenummer pensioneret" for legender.
- Spillerværdi **5** · Udvikling **M** · Risiko **lav** (kosmetisk; `alu` er allerede cappet) · Indtjening **2**
- Principtjek: kompleksitet bagved (karrierer findes), simpelt foran (ét kort) ✔.
- **Anbefaling.**

### F4 – Rival og "klubhistorie" som tilbagevendende fortælling
Én fast fiktiv rival (10-innovation §rival), der også optræder i ungdomsrækkerne (pool-klubberne findes i
`league/clubs.ts`). Derbyregnskab på tværs af alle afdelinger ("Vi har vundet 7 af 12 derbyer i år"). Plus en
automatisk **klubkrønike** pr. sæson (én linje: placering, topscorer, største sejr), som Welcome back og et
delbart sæsonkort kan bruge – organisk markedsføring (TikTok/Instagram-skærmbillede).
- Spillerværdi **4** · Udvikling **M** · Risiko **mid** (rival skal bruge isoleret RNG, jf. 10-innovation §RNG) · Indtjening **2**
- Principtjek: ingen pay-to-win ✔; svært at optimere (rival er ikke et "mål", men en historie) ✔.
- **Anbefaling.**

### F5 – Sæsonrytme og respektfulde events
- **Spillets egen rytme er allerede god:** seniorsæson = 12 kampe/60 aktive min, ungdomssæson = 10 kampdage/50 min.
  Casual oplever en ny sæson hvert ~4. døgn. Byg events oven på **sæsoner**, ikke på kalenderen: "Sæsonens tema"
  (fx "Ungdomsuge: dobbelt topscorer-hæder"), som varer en hel sæson og starter når spilleren starter den.
- **Kalenderevents (lette, valgfrie):** fx juleturnering (venskabspokal) eller "sommer-pre-season" med
  kosmetiske præmier. Regler: altid ≥ 14 dages vindue, **altid kan indhentes senere** (præmien kommer tilbage
  næste år eller kan opnås på anden vis), aldrig købbar, aldrig styrke.
- Pokal som midtugekamp (roadmap 1.3) er den rigtige løsning: flere historier uden flere kampe/annoncer.
- Spillerværdi **4** · Udvikling **M–L** (kalenderevents kræver server-konfiguration eller app-opdatering) · Risiko **mid** · Indtjening **3**
- Principtjek: ✔ hvis reglerne ovenfor holdes; ✘ hvis events bliver tidsbegrænsede eksklusive belønninger.
- **Anbefaling** (sæsonbaserede først; kalenderevents senere).

### F6 – Notifikationspolitik (opt-in, lokale, maks. én om dagen)
Appen har ingen notifikationer. Indfør **kun lokale** (`expo-notifications`, ingen server, ingen konto):
- **Spørg ikke ved første start.** Spørg efter første senioroprykning med en forklaring ("Vil du have besked, når
  dine ungdomshold spiller om titlen?"). Afslag huskes; spørg højst én gang til efter 30 dage.
- **Kategorier (alle fra):** (1) offline-loftet på 2 t er nået, (2) "afgørende kamp venter" (titel/oprykning
  afgøres i næste kamp – data i tabellen), (3) ugentlig klubkrønike søndag. Standard: kun (2).
- **Grænser:** maks. 1 pr. døgn, stille tid 21–09 lokal tid, ingen tal om tab ("du mister …"), ingen badges på
  ikonet. Efter **3 ignorerede** i træk: halvér frekvensen; efter 14 dages fravær: én "Klubben venter"-besked, så
  stilhed. Aldrig notifikationer om køb, tilbud eller reklamebelønninger.
- Spillerværdi **4** · Udvikling **S–M** (12-udviklingsplan siger S; reelt + tilladelses-UX, privatlivstekst,
  App Store-privacy label, test på enhed) · Risiko **lav–mid** · Indtjening **3**
- Principtjek: respekterer "nemt at spille" ✔; ingen pres ✔.
- **Anbefaling** – kræver ejerens godkendelse (ny tilladelse og ny afhængighed).

### F7 – Comeback-flow for den der har været væk (≥ 3 dage)
Simuleringen viser, at et 3-ugers fravær i dag er usynligt. Forslag:
- **"Velkommen hjem, manager"-forløb** (én skærm): hvad stod klubben i, hvad var spilleren tæt på (fx "2 point fra
  oprykning"), hvem er stadig i truppen, hvem annoncerede pension – og én knap "Fortsæt sæsonen".
- **Ingen større gave end en almindelig nat.** En stor comeback-bonus lærer spilleren at blive væk og straffer de
  trofaste. I stedet: **"Træningslejr"** – en gratis, ikke-monetær genstartshjælp (fx de næste 3 kampe uden
  interstitials og en markering af den bedste handling), uanset fraværets længde ud over 3 dage.
- Offline-loftet bevares (03-økonomiens og ejerens offline-princip).
- Spillerværdi **4** · Udvikling **S–M** · Risiko **lav** · Indtjening **1** (kortvarigt færre annoncer, men genvundne spillere)
- Principtjek ✔. **Anbefaling.**

### F8 – Mod-rettet sessionsdesign for 5-minutters spilleren
Halvdelen af casual-sessionerne er "en kamp og en reklame". Forslag:
- **Hver session skal have én lille historie:** lad ungdomsresultater fra hele kampdagen præsenteres som en samlet
  "Kampdag"-ticker (de spilles allerede samtidig), og fremhæv næste topscorer-/rekordmulighed.
- **Interstitial-gulv i tid** (06-monetization M7): ingen annonce i en session under fx 4 min, og aldrig
  som første skærm efter Welcome back.
- Spillerværdi **4** · Udvikling **S** · Risiko **lav** (tekst/UI) / **mid** (annonceregel kræver ejer) · Indtjening **2–3** (bedre viewability, antagelse)
- Principtjek ✔. **Anbefaling.**

### Prioritering (Anbefaling)
1.3: F1, F7, F8 (UI) → F6 (efter ejergodkendelse) → F3 (afsked + HoF) → F2 (kapitler). 1.4: F4, F5, æra-mål.

---

## 4. Sessionskroge pr. spillertype (Anbefaling)

| Type | Hvad holder dem i dag | Hvad mangler | Vigtigste forslag |
|---|---|---|---|
| Casual 3×5 | Uge 1-eksplosion; ungdomstitler | Midterørken, $0-hjemkomst, reklame i halvdelen af sessionerne | F1, F2-kapitler, F8 |
| Aktiv 4×15 | Hurtig stige; Div 1 på dag 31 | Intet efter Div 1; nedrykning dag 39 uden mål | F2-æra, F3, pokal/kontinental |
| Weekend | Store weekendspring (op til 11 store events/uge) | Hverdagens 5 min er tomme (døde zoner på 5 hverdage) | F6 (kun "afgørende kamp"), F1 |
| Bortfald/retur | – | Fravær er usynligt; ingen genstart | F7, F6 (én besked efter 14 dage) |

---

## 5. Anti-mønstre der skal undgås (Anbefaling)

1. **Login-streaks med straf** ("dag 7 nulstilles hvis du misser én dag"). Hvis der kommer en serie, skal den være
   kumulativ (antal spilledage i alt), aldrig nulstillende.
2. **FOMO-events** med eksklusive, tidsbegrænsede præmier eller nedtællingsure på forsiden.
3. **Notifikationer om tab** ("Dine fans forlader dig!", "Dit lager er ved at løbe tør") – især når det ikke er sandt
   (offline sker der intet med fans eller lager).
4. **Comeback-gaver større end almindeligt spil** (straffer trofaste spillere, belønner fravær).
5. **Reklame for at "fordoble" offline-penge** eller betalt offline-loft – gør Welcome back til en betalingsmur og
   strider mod "forspring, ikke succes".
6. **Betalt genoplivning af pensionerede legender** eller købbare stjernespillere – pay-to-win og ødelægger
   historiens værdi.
7. **Kunstig ventetid der kan købes væk** (timere på bygninger). Spillet har i dag ingen – bevar det.
8. **Dark patterns i tilladelsesdialog** (falsk "Næste"-knap før iOS-dialogen, gentagen spørgen).
9. **Prestige-reset** der sletter klubben (allerede afvist i 11-roadmap §5.8) – modsat tilknytning.

---

## 6. Udfordringer til andre roller og eksisterende roadmap

1. **Monetisering:** en sandsynlig idé er "Season Pass" eller tidsbegrænsede tilbud ved events. Det kolliderer
   med F5's regler (altid kan indhentes, aldrig styrke) og med cash-shop-principperne. Et pass bør højst være
   kosmetisk og uden udløbsdato.
2. **Økonomi:** nye milepæle med faste dollarbeløb (som `div-1` på $50.000) bliver enten ligegyldige eller
   ødelæggende. Simuleringen viser også, at casual har ≤ $0 netto i 1/3 af dagene i uge 4–9 – det er en
   *økonomi*-fejl, som ingen fastholdelses-UI kan dække fuldt. Økonomirollen bør måle netto pr. casual-dag, ikke
   kun pr. aktiv time.
3. **Game design / roadmap 1.3 pokal:** hvis pokalen bliver separate kampdage (sæson 12 → 15 kampe), rykker Div 1
   ~25 % længere væk, og casual får flere reklamer pr. historie. Midtugeløsningen skal holdes.
4. **12-udviklingsplan vurderer notifikationer som "S".** Med tilladelses-UX, kategorier, stille tid,
   ignorer-logik, privatlivs-label og test på fysisk enhed er det realistisk **M**. Undervurdering fører til den
   "spørg ved første start"-genvej, som er det værste tidspunkt.
5. **Innovation/visuel (klubområde V2):** visuel vækst er en stærk tilbagevendingsgrund – men kun hvis den vises
   som *forandring* ("siden sidst er tribunen udvidet"). Uden F1 opdager spilleren den ikke.
6. **"Matches only while open" er stadig ejerens princip.** Alle forslag her respekterer det; men midterørkenen er
   delvist en følge af, at offline kun giver penge. Hvis ejeren genovervejer 05 (b)6 (op til 2 kampe indhentet ved
   hjemkomst), skal det simuleres mod reklamepacing og ligabalance først.

---

## 7. Måling (Antagelse/Anbefaling)

Der findes ingen analytics i appen, så D1/D7/D30/D90 kan ikke måles i dag. Forslag: TestFlight-spørgeskema ved
dag 7 og 30, App Store Connects anonyme "Sessions/Active devices" og evt. lokale, aggregerede tællere (antal
spilledage, sessionslængde) der kun deles med samtykke. Simuleringsscriptet her kan genbruges som regressionstest:
"andel casual-sessioner uden nyhed" (i dag 54 %) og "længste døde zone" (i dag 7 dage) er gode målinger at
forbedre mod.

**Filer:** `CLAUDE_REVIEW/next-gen/simulations/03-retention-sessions.ts`,
`CLAUDE_REVIEW/next-gen/simulations/out/03-retention-sessions.json`.
**Begrænsninger:** autopiloten er en grådig drømmespiller (handler hvert 10. s, bruger alle penge, køber ikke
kontorer, henter ikke sponsorbonus); ét seed; ingen reklamer simuleret. Rækkefølge og størrelsesorden er robuste,
præcise dage er det ikke.
