# Next-gen 04 – UX/UI: plads til pokal, historik, transfers og international uden rod

Rolle: UX/UI-designer · Gren `claude/next-gen-design` (RC 1.2.0, d33e6e6) · 2026-12-04
Bygger på `CLAUDE_REVIEW/04-ux-ui.md` (gentages ikke), `league-system/12-l1b-ui-status.md`, screenshots i `league-system/screenshots-l1/`, roadmap `11`/`12` og visual-grounds V2 `01-layout-design.md`. Ingen spilkode er ændret.

Mærkning: **[G]** = Gennemført (kodeanalyse/måling på screenshots) · **[A]** = Antagelse · **[R]** = Anbefaling.

---

## 1. Status: hvad er løst siden 04, og hvad står tilbage

**Løst i RC (kodelæst) [G]:** `Btn` har rolle, disabled-state, hint og `hitSlop` (`components/ui.tsx:316-320`); toast og banner annonceres for VoiceOver én gang (`useAnnounce`, `ui.tsx:24-33`); `Seg` er `tablist/tab` med `selected` (`ui.tsx:352-356`); `ClubForm` har radio-grupper og labels (`ClubForm.tsx:26-47`); Sell/Let go/Reduce bekræftes via `confirmDestructive` og Sell er `danger` (`squad.tsx:156`, `business.tsx:104`, `Stadium.tsx:59`); spillerkortet åbner under rækken (`squad.tsx:140`); `Grounds` re-renderer kun ved visuelle ændringer (`index.tsx` `groundsViewEqual`). L1-UI'en har ny AA-kontrast (W-chip 4,69, `primaryEdge`) og 0 ekstra renders pr. tick ved 100 hold. Det er et solidt fundament.

**Stadig åbent [G]:**

| # | Fund | Sted |
|---|---|---|
| S1 | **Kortet dominerer første skærm.** Målt på `02-early-club-hud.png` (390×844 @2x): header+HUD slutter ved ~216 pt, tab bar starter ved ~760 pt → **~544 pt synligt indhold**. Offline-note (~45 pt) + "Senior league locked" (~80 pt) skubber kortet til ~373 pt, og kortet er 540 pt (`game/grounds.ts:257-258`, `0.64·height`). "Sign a player" ligger ved ~925 pt: **helt under folden**, og kortet overtager scroll-gesten. | `app/(tabs)/index.tsx:74-118` |
| S2 | Den permanente offline-note står stadig øverst på Club (også i screenshot 05 ved matchday 118). | `index.tsx:90` |
| S3 | **Handlinger ligger i den sværeste tommelfingerzone.** Quick-chips sidder i HUD'en ved y≈160–205 pt; den 4. chip er skåret af (screenshot 04/07: "Train Player B"). Bannerets "All results ›" og tab bar ligger nederst (godt). | `ui.tsx:120-135` |
| S4 | Quick-chips dispatcher stadig uden råd og bruger `'#FFF8EC24'` i stedet for `unavailable`-tokenet. | `ui.tsx:127-130` |
| S5 | Reduce Motion respekteres kun i `GroundsMotion`; bannerets spring-pop og `CashTicker`-bounce kører altid. | `ui.tsx:60-70, 152-154` |
| S6 | Typografi: 133 forekomster af `fontSize` 9–12 mod 91 ≥ 13 (grep over `app/` + `components/`). Ingen tokens, ingen `maxFontSizeMultiplier`; ligatabeller afkorter klubnavne allerede ved standardstørrelse (screenshot 08: "Dunhollow Athl…"). | hele UI'et |
| S7 | Squad sorterer kun på niveau (ustabil rækkefølge ved lige niveau); `userInterfaceStyle: "automatic"` uden mørk palet; `ErrorFallback` siger ikke "dit save er i sikkerhed". | `squad.tsx:94`, `app.json:10`, `ErrorFallback.tsx` |
| S8 | **Informationsarkitekturen er fuld.** 5 faner (Club, Squad, League, Business, More). League har allerede to lag (Matchday \| Trophies) plus holdsider `/team/[id]` med Table \| Results \| History. Milestones bor i More, badges/rekorder i League › Trophies, sæsonhistorik på holdsiden. Historik er altså spredt over tre steder, før historikbogen (roadmap 1.2) overhovedet findes. | `(tabs)/_layout.tsx:11-17`, `more.tsx:166`, `league.tsx:240-312` |
| S9 | Onboarding er stadig kun identitetsformularen ("Found your club") + `FirstSteps` (5 trin) under folden. Kerne-loopet forklares ikke i de første 60 sekunder. | `index.tsx:183-190`, `FirstSteps.tsx:17-43` |

**Konklusion:** L1 viste, at "kompleksitet bagved" kan lykkes (≤12 rækker ved 160 hold). Problemet nu er **forsiden og indgangene**: hver ny feature (pokal, rival, bestyrelse, historik, international) har i dag ingen naturlig plads, og den første skærm prioriterer kunst over handling.

---

## 2. Designprincipper for next-gen (ledetråd for alle forslag)

1. **Én skærm, ét spørgsmål.** Club = "Hvad gør jeg nu?", Squad = "Hvem er mine spillere?", Kampe = "Hvad skete der / hvad venter?", Business = "Hvordan tjener jeg penge?", Klub (nu More) = "Hvem er vi?".
2. **Nye systemer får rækker, ikke faner.** Pokal og international er *kampe* og hører i Kampe-feedet. Historik er *identitet* og hører i Klub. Transfers er *rekruttering* og hører i Squad.
3. **Vis kun det, der er relevant nu.** En feature er usynlig, indtil den kan bruges, og har én "NY"-markering første gang.
4. **Tommelfingeren først.** Alt, man gør flere gange pr. session, ligger i nederste 40 % af skærmen.
5. **Fejring står i forhold til begivenheden.** Almindelig kampdag = 6 s banner; titel = et øjeblik man husker.

---

## 3. Forslag

### F1 – Handlingsdok i bunden + kompakt HUD
**[R]** Flyt quick-chips fra HUD'en til et **"Næste træk"-dok** lige over tab bar (samme plads som matchday-banneret, som allerede bruger `bottom`). HUD'en bliver én linje: crest · cash · kickoff-ring. Banneret glider *over* dokken i 6 s og forsvinder igen.

```
NU (390 pt)                         FORSLAG
┌──────────────────────────┐        ┌──────────────────────────┐
│[HAR] CLUB GROUNDS·DIV 5… │        │[HAR] Harbourside  $195 ◔4:57│ ← 64 pt
│      Harbourside FC $195 │        ├──────────────────────────┤
│[NET +$6/min][MD 4  4:57] │        │                          │
│[First steps][+Coach][Tr…]│ 216pt  │   (indhold: 640 pt)      │
├──────────────────────────┤        │                          │
│ (indhold: 544 pt)        │        │                          │
│                          │        ├──────────────────────────┤
│                          │        │ ▶ Sign a player  $12 ·7/8│ ← dok 56 pt
├──────────────────────────┤        │ [Train Jakob $2][+Coach] │   (tommelzone)
│ Club Squad League Bus Mo │        │ Club Squad Kampe Bus Klub│
└──────────────────────────┘        └──────────────────────────┘
```
- Dokken viser **én primær handling** (stor, 56 pt) + højst 2 sekundære chips. Uden råd: grå med "mangler $X" (løser S4).
- NET/min flyttes til et tryk på cash (popover med indtægt/udgift) – progressive disclosure.
- Gevinst **[G, estimeret fra screenshots]**: +~150 pt synligt indhold, og den vigtigste handling flytter fra y≈180 til y≈730 pt.

Spillerværdi 5 · Tid M · Risiko mid (berører alle skærme; banner/annonce-timing må ikke ændres – banneret beholder 6 s og `InterstitialPacer` læser fortsat kun `banner`) · Indtjening 2 (flere køb pr. session) · Principtjek: ✔ simpelt foran; ✔ ingen P2W.

### F2 – Club-fanen: "vindue til klubben" + fuldskærm ved tryk
**[R]** Kortet bliver et **vindue på 42 % af højden** (≈350 pt), der ikke fanger scroll. Ét tryk → fuldskærms-"Udforsk" med pan/zoom og bygninger (eksisterende `GroundUpgrade`-ark). Under vinduet: ét **"I dag"-kort** (aktuel FirstSteps-opgave *eller* næste ambition), derefter "Finances and matchday" som i dag. Offline-noten flyttes ind i "Welcome back" (S2).

```
┌──────────────────────────┐
│ HUD (64)                 │
├──────────────────────────┤
│ ┌──────────────────────┐ │
│ │  ISO-KORT (350 pt)   │ │  ← tap = Udforsk (fuldskærm)
│ │  ⤢           Lv-pins │ │
│ └──────────────────────┘ │
│ I DAG ─────────────────  │
│ ● Byg et Senior-hold 6/11│
│   [Åbn Squad ›]          │
│ ▸ Finances and matchday  │
├──────────────────────────┤
│ DOK: ▶ Sign a player     │
└──────────────────────────┘
```
Kortet er stadig skærmens hjerte (V2 "organisk klubområde" taber ikke), men det er en *belønning man kigger på*, ikke en barriere. V2-layoutet vokser over tid (flere distrikter), hvilket gør vinduet endnu vigtigere: en større verden i 540 pt bliver kun mere uoverskuelig.

Spillerværdi 4 · Tid M · Risiko lav · Indtjening 2 · Principtjek ✔.

### F3 – Informationsarkitektur 2.0: 5 faner, nye systemer som rækker
**[R]** Fanerne bevares (iOS native tabs viser 5; en 6. fane ryger ind i "More"). De omdøbes og får klare ansvar:

| Fane | I dag | Next-gen | Nye systemer her |
|---|---|---|---|
| **Club** | kort + FirstSteps + finanser | vindue + "I dag" | bestyrelsesmål (kort i "I dag"), lokalsamfundsprojekter (bygninger på kortet) |
| **Squad** | afdelinger, Team view | uændret + **Scouting**-segment | transfers/scouting som rekrutteringskilde (se F3c) |
| **Kampe** (League) | Matchday \| Trophies | **Kalender \| Tabeller \| Trofæer** | pokal-, derby- og internationale kampe som rækker i samme kampdag |
| **Business** | økonomi, kontorer, stadion | uændret | kampdagsprofil (Familie/Standard/Premium) under Stadion |
| **Klub** (More) | identitet, milestones, indstillinger | **Klubbog**: identitet, historik, rekorder, Hall of Fame, indstillinger nederst | historikbog, legacy-stige |

**F3a – Kampe-feedet med pokal og international (wireframe)**
```
┌ KAMPE ───────────────────┐
│ [Kalender][Tabeller][Trofæer]
│ ┌ KAMPDAG 118 · 4:57 ───┐│
│ │ Senior vs Copperton   ││
│ │ 🏆 POKAL · 1/8-finale ││ ← pokalrunde = samme kampdag
│ │ Senior vs Rivermouth  ││    (roadmap: runde 3/6/9/12)
│ └───────────────────────┘│
│ RESULTATER KAMPDAG 117   │
│ ■ Senior 4–0  W  2nd   › │
│ 🏆 Pokal  2–1  ↗ videre › │
│ ▸ Academy 3 hold  2W 1L  │
│ ▸ Youth 3 hold    1W 2D  │
│ PÅ VEJ ─────────────────  │
│ Pokal 1/4-finale · MD 120│
│ 🌍 Continental · låst    │ ← vises først fra Div 3
│   "Slut top-3 i Div 1"   │
└──────────────────────────┘
```
- Pokal og international bruger **samme rækkekomponent** som ligaen (L1's `ReportRow`/`SummaryRow`) med et ikon og en kicker. Ingen ny skærm, før man trykker.
- Tryk på pokalrækken åbner en **turneringsside** (samme skabelon som `/team/[id]`: header, Next up, segment "Lodtrækning \| Resultater \| Historik"). Ét mønster at lære.
- **International vises som låst teaser** først når Senior er i Div ≤3 [A: tærskel], ikke fra start. Det giver et synligt langsigtet mål uden at fylde for nye spillere.

**F3b – Klubbog (historik samlet ét sted)**
```
┌ KLUB · Harbourside FC ───┐
│ [crest]  Grundlagt S1    │
│ ★★★ 3 mesterskaber       │
│ ┌ TIDSLINJE ────────────┐│
│ │ S12 Div 14 · 2nd  ↑   ││
│ │ S11 Pokal 1/4  ·  Youth││
│ │     A mester          ││
│ │ S9  Første Senior-kamp││
│ └───────────── Se alle ›┘│
│ Rekorder ›  Hall of Fame ›│
│ Topscorere › Badges ›    │
│ ─────────────────────────│
│ Identitet · Indstillinger│
│ Køb/gendan · Fare-zone   │
└──────────────────────────┘
```
Trofæer (L1 C3–C6) flyttes *ikke* væk fra Kampe; Klubbogen linker dertil. Milestones fra More flyttes ind som "Badges". Det samler S8's tre steder til ét indgangspunkt, mens holdsidens History bliver.

**F3c – Transfers: kun som scouting, ikke marked [R]** – roadmap parkerer et fuldt marked (P2W-risiko). Hvis noget kommer: et **Scouting-segment i Squad** med 3 kandidater pr. sæson (købes for game cash, aldrig Club Cash), vist som almindelige spillerrækker med "Ankommer til Youth". Ingen budrunder, ingen ny fane.

Spillerværdi 4 · Tid L (IA + navigation + migrering af More) · Risiko mid · Indtjening 3 (klubbog og trofæer driver deling/screenshots) · Principtjek ✔ (forsiden bliver enklere selv om systemerne vokser).

### F4 – FTUE: "første 5 minutter" uden tekstvægge
**[R]** Erstat "formular → kort → scroll for at finde FirstSteps" med et guidet forløb, hvor hvert trin er én handling i dokken (F1):

| Tid | Skærm | Spilleren gør | UI |
|---|---|---|---|
| 0:00 | Navngiv klub (kun navn + 1 farve; crest senere) | skriver navn | "Åbn portene" |
| 0:20 | Club, kortet zoomer ind på 1 bane | **Sign a player** (dok pulserer) | coach-mark peger på dokken |
| 0:40 | Spilleren går ind på banen (animation) | **Train** | +1 niveau, haptik `success` |
| 1:30 | Første Children-kamp (lokal liga) | ser banner | "Dine børn spiller hver 5. min" |
| 3:00 | "I dag"-kort: Byg trænerfaciliteter | åbner Business | Business-fanen får "NY"-prik |
| 5:00 | Crest/farver låses op som belønning | vælger crest | identitet = første milepæl |

- Coach-marks: maks. én pr. skærm, altid lukbar, aldrig mens et banner vises, og læses af VoiceOver som almindelig tekst.
- Faner skjules **ikke** (det forvirrer og gør VoiceOver-navigation uforudsigelig); i stedet "NY"-prik én gang.
- Annoncer: ingen interstitials i FTUE (anbefales allerede i 04 b5; forretningsbeslutning).

Spillerværdi 5 · Tid M · Risiko lav–mid (saves skal ikke ændres; FTUE-state i UI-lag) · Indtjening 3 (dag-1-retention) · Principtjek ✔.

### F5 – Beslutningskort: én standard for meningsfulde investeringer
**[R]** Alle valg med afvejning (bestyrelsesmål 1-af-3, kampdagsprofil, stadionfacilitet, lokalsamfundsprojekt, scouting) bruger **samme ark**:

```
┌ VÆLG SÆSONENS MÅL ───────────────┐
│ ○ Rykke op         ★★☆  +$2.1K  │
│   Kræver: top 2 · du er 4th      │
│ ● Pokalens 1/4     ★☆☆  +$900   │
│   Kræver: 2 sejre mere           │
│ ○ Fuldt stadion 5× ★★★  +$3.4K  │
│   Kræver: 5.000 pladser (du 3.2K)│
│ ──────────────────────────────── │
│ Effekt nu → efter                │
│   Fans/kamp   1.840 → 1.840      │
│   Tid tilbage  8 kampdage        │
│ [ Vælg Pokal ]   (kan ikke byttes)│
└──────────────────────────────────┘
```
- **Vis konsekvens, ikke svar:** krav, nuværende status og belønning – aldrig "bedste valg". Det holder "svært at optimere".
- **Før → efter-delta** for de 2–3 tal, valget påvirker (net/min, kapacitet, vinderchance). Genbrug `economy()`-beregninger; ingen nye formler i UI.
- Irreversibilitet står *i knappen*, og destruktive valg går gennem `confirmDestructive`.
- Arket er et bottom sheet (tommelzone), ikke en modal der blokerer banneret.

Spillerværdi 4 · Tid S–M (komponent) · Risiko lav · Indtjening 2 · Principtjek ✔ (beslutninger ses, men løses ikke for spilleren).

### F6 – Juice-stige for kampøjeblikke
**[R]** Fire niveauer, så pokal, derby og titler *føles* større uden flere afbrydelser:

| Niveau | Hvornår | Visuelt | Haptik | Lyd [A: findes ikke i dag] | Varighed |
|---|---|---|---|---|---|
| 0 Tick | almindelig kampdag uden nyhed | eksisterende banner | `selection` | – | 6 s |
| 1 Øjeblik | sejr i derby/pokal, rekord, CLUB FIRST | banner + 2–3 målminutter (roadmap 1.2 ticker) + jubel på kortet | `success` | publikumsbrus | 6 s |
| 2 Milepæl | oprykning, pokalfinale, Ladder Playoff | banner i guld + crest-stjerne animeres på kortet | `success`×2 | | 6 s + "Fejr ›" |
| 3 Legende | titel, Div 1, international pokal | fuldskærms-fejring (skipbar, maks. 4 s), delbart kort (1080×1920) | `notificationSuccess` | | spillerstyret |

- Niveau 3 er **opt-in via "Fejr ›"**, ellers ender det som en blokerende popup hver sæson. Et interstitial må aldrig følge direkte efter niveau 2–3 (samme regel som L1: banneret udsætter annoncer).
- **Reduce Motion:** spring/bounce → fade; kort-jubel → statisk flag. **VoiceOver:** én sætning pr. niveau via `useAnnounce`. Løser S5.
- Delbart kort ved niveau 3 er organisk markedsføring (TikTok/Instagram) uden betaling.

Spillerværdi 5 · Tid M (niv. 0–2) / L (niv. 3 + delingskort) · Risiko mid (annonce-timing, performance på kortet) · Indtjening 3 · Principtjek ✔.

### F7 – Tilgængelighed og en-hånds-pakke 2.0
**[R]** Konkrete punkter, der skal være på plads *før* nye skærme bygges, ellers ganges gælden:
1. **Typografi-tokens**: `caption 12 · body 15 · title 20 · display 28`, intet under 12 pt; `maxFontSizeMultiplier 1.4` kun i HUD/dok; tabeller får "kompakt/udvidet" ved AX-størrelser (klubnavn på egen linje).
2. **Reduce Motion** i banner og `CashTicker` (S5).
3. **Farveuafhængig afdelingskodning**: bogstav (C/Y/T/A/S) i alle afdelingsprikker – vigtigt når pokal/international tilføjer endnu flere farvede chips.
4. **Lås lys tilstand** indtil mørk palet findes; stabil Squad-sortering (niveau, id); "Dit save er i sikkerhed" i `ErrorFallback` (S7).
5. **En hånd**: alle ark som bottom sheets med detents; "tilbage" via swipe; holdsiden får en sticky bundknap ("Træn holdet") i stedet for den gule knap øverst (screenshot 08).
6. **VoiceOver-rotor**: overskrifter (`header`) på alle kort, så rotoren kan hoppe mellem "Resultater", "Pokal", "Tabel".
7. Test på fysisk iPhone ved AX3 + VoiceOver før 1.3 (stadig ikke gjort, jf. `12-l1b-ui-status.md` "Ikke testet").

Spillerværdi 3 (5 for de berørte) · Tid M · Risiko lav · Indtjening 1 · Principtjek ✔.

### F8 – "Velkommen tilbage" som dagens nyhedsforside
**[R]** Erstat det tekstlange "Welcome back"-kort (op til 7 `Muted`-linjer, `index.tsx:76-88`) med en **avisforside** på 3 linjer: overskrift ("Mens du var væk: +$1.2K, 3 nye spillere"), én historie fra klubben ("Youth A er stadig 2nd"), og én handling ("Promote 34 klar ›"). Detaljerne bag "Se regnskab ›". Det er dag-7/30-retentionens første skærm.

Spillerværdi 4 · Tid S · Risiko lav · Indtjening 2 · Principtjek ✔.

**Prioritering:** F1 → F2 → F4 → F7 (fundament, 1.1/1.2) → F8, F6 niv. 0–2 (1.2) → F3 + F5 (samtidig med pokal/bestyrelse i 1.3) → F6 niv. 3 + international (1.4).

---

## 4. Brugerrejser (nøgleflows)

**R1 – Ny spiller, dag 1 (F4, F1, F2)**
Installér → navngiv klub (20 s) → dokken: Sign → Train → første Children-kamp ses i banner → "I dag": byg faciliteter → Business-prik → crest låses op ved 5 min → spilleren lukker appen med en klar næste opgave i "I dag". *Succesmål:* første handling < 30 s, ingen scroll nødvendig de første 3 min.

**R2 – Tilbagevendende spiller, dag 7 (F8, F1)**
Åbn → avisforside (3 linjer) → tryk "Promote 34 klar" → Squad med afdelingen åben → tilbage til Club → dokken foreslår næste køb → tjekker Kampe-feed (resultater siden sidst). *Succesmål:* ≤3 tryk til første meningsfulde handling.

**R3 – Pokalrunde (F3a, F6)**
Kampe-feed viser "🏆 1/8-finale · MD 120" i "På vej" → kampdag: banner niveau 1 med målminutter → "Videre ↗" i resultatrækken → tryk → turneringsside med lodtrækning. Ingen ekstra kampdag, ingen ekstra annonce (roadmap-regel).

**R4 – Sæsonstart med beslutning (F5)**
Sæsonens første kampdag → "I dag"-kortet: "Bestyrelsen har 3 mål" → bottom sheet → vælg → målet vises som progress-chip i "I dag" hele sæsonen → sæsonslut: resultat i banner og i Klubbogen.

**R5 – Efter Division 1 (F3a, F3b, F6)**
Titel → niveau 3-fejring ("Fejr ›") → delbart kort → Kampe-feedet: "🌍 Continental låst op" → første internationale kamp som række med flag → Klubbogens tidslinje får et nyt kapitel. Det er svaret på "interesse efter toppen": nye *rækker og kapitler*, ikke nye faner.

---

## 5. Udfordringer til andre roller og roadmap

1. **Game design/innovation – "flere systemer" uden indgangsbudget.** Pokal, rival, bestyrelse, kampdagsprofil og lokalsamfund er hver M i roadmappen, men ingen har et UI-budget eller en placering. Hvis hvert system får sit eget kort på Club eller egen route, er forsiden fuld efter 1.3. **Krav:** hver ny feature skal angive (a) hvilken fane, (b) hvilken eksisterende komponent, (c) hvornår den bliver synlig.
2. **Visual-grounds V2 – større verden forværrer S1.** Flere distrikter (fan street, kontorpark, parkering) i et 540 pt-vindue med pan giver mere at lede efter og mere gestus-konflikt. V2 bør designes til *både* et 350 pt-vindue (oversigt, ikke-interaktivt scroll) og fuldskærm (F2); ellers betaler UX for grafikken.
3. **Retention – notifikationer og daglige belønninger.** Push-tilladelse må ikke bedes om i FTUE; spørg efter første Senior-kamp eller første titel ("Vil du vide, når pokalfinalen spilles?"). Daglige login-belønninger som popup-kæde strider mod "simpelt foran" – brug avisforsiden (F8).
4. **Monetization – fejringer som salgsflade.** Det er fristende at vise Club Cash-tilbud efter en titel. Det skal ikke ske: niveau 2–3-øjeblikke skal være annonce- og tilbudsfri, ellers bliver de bedste minutter i spillet til friktion (og opleves som P2W-pres).
5. **Roadmap 1.2 "live-ticker"** – hvis tickeren bliver en separat skærm eller forlænger banneret ud over 6 s, ændrer det annoncetimingen, som QA lige har målt og ejeren har godkendt. Tickeren skal leve *inden for* det eksisterende banner (F6 niveau 1).
6. **Transfermarked** – selv som "light" kræver det sammenligning, priser og forhandling: den mest UI-tunge feature på listen og i direkte konflikt med "udviklingspipeline = identitet". Kun scouting (F3c), hvis noget.

---

## 6. Antagelser og ikke-verificeret

- **[A]** Pixel-/pt-målinger er fra web-renders (react-native-web, 390×844 @2x), ikke fra iOS; Liquid Glass-tab bar kan være lavere/flydende.
- **[A]** Tærsklen "international teaser fra Div ≤3" og lydeffekter er designforslag; der findes ingen lyd i appen i dag.
- **[A]** At en bund-dok øger køb pr. session er en hypotese, der bør A/B-testes i TestFlight (fx tryk pr. session før/efter).
- **[G]** Alle "stadig åbent"-punkter i §1 er verificeret ved kodelæsning af `artifacts/club-empire` på denne gren.
- Ikke kørt: VoiceOver, Dynamic Type og Reduce Motion på fysisk enhed.
