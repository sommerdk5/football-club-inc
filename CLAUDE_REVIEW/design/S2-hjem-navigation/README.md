# S2 · Hjem, navigation, førstegang, læsbarhed og scroll

**Status:** alt her er en prototype: HTML/CSS renderet med Playwright (Chromium) i 390×844 pt @2x. Intet er testet på en iPhone, og ingen app-kode er ændret.

- **"Før"** er de rigtige baseline-renders af 1.2.0 RC fra `00-baseline/`.
- **Tokens** er S1's `tokens.css` v1: farver, Big Shoulders til tal, radier og kicker-tracking. S2 holder en strengere tekstgrænse på 12 pt, hvor S1 tillader 11 pt til kickers.
- **Grounds-kunst:** kortvinduet bruger beskårne udsnit af spillets egne grounds-renders fra baseline. Al øvrig grafik er egne vektorer.

## Hovedfiler

| Fil | Indhold |
|---|---|
| `png/club-evolution.png` | Club-fanen ved 10 min, 1 t (efter fravær), 10 t og 1000 t: samme skelet med voksende indhold |
| `png/nav-map.png` | Fanestruktur i dag og i forslaget, og hvor lanceringsfunktionerne skal ligge |
| `png/onboarding/storyboard.png` | Storyboard med 7 billeder for de første ca. 5 minutter, med dagens forløb nedenunder |
| `png/compare/*.png` | 10 før/efter-par side om side med målinger |
| `png/scroll/*.png` | Fuld scroll-længde før og efter i samme skala (Business ×2, Children, Academy med 60 hold) |
| `png/after/`, `png/onboarding/`, `png/full/` | Enkeltskærme @2x og fulde længder @1x |
| `proto/*.html`, `src/` | Kilde. Kør `nice -n 19 node src/render.js && nice -n 19 node src/compose.js` |
| `metrics.json` | Målinger af prototyperne (scroll, mindste font, trykflader) |

## Bevar (virker allerede)

- **Paletten:** navy-HUD, kridtkort med bundkant og chunky grønne knapper.
- **Grounds-kunsten** som klubbens hjerte.
- **Kampdagsbanneret:** timing og 6 s er uændret.
- **Fem faner.**
- **Matchday-hubben i League.**
- **Indholdet i Club guide:** de 5 trin i FirstSteps.
- **Afdelingssegmenterne i Squad.**
- **Butikken:** produkter, priser og annoncefrekvens er uændret.

## Ændr, og hvorfor

1. **Kompakt HUD med handlingsdok.**
   - **Club-fanen:** HUD'en har én identitetslinje og to piller på 44 pt (indtægt/min og kampdag med ring). I dag er pillerne 30 pt, og kampdagspillen er det mest udbredte lille trykmål (56 skærme).
   - **Quick-chips** flytter fra HUD'en (y ≈ 190 pt) til et dok over fanebjælken, dvs. i tommelzonen. Dokket har én primær og én sekundær handling.
   - **Utilgængelig handling** vises grå med "need $X" i stedet for semi-transparent.
   - **Øvrige faner** får én HUD-række (mærke, navn, cash, kampdagsring). Det giver ca. **+110 pt indhold** på hver skærm.
2. **Club-fanen svarer på "hvad gør jeg nu?"** Rækkefølgen er:
   1. "Since you left", kun efter fravær.
   2. Kortvindue på 236–300 pt med udvid-knap til fuldskærm. Det fanger ikke scroll-gesten.
   3. **Ét** kort med næste skridt: Club guide tidligt, næste kamp senere.
   4. Sæsonmål (lanceringsfunktion).
   5. Genveje til Finances og Club History.

   Den permanente offline-note og kortet "Senior league locked" forsvinder fra forsiden: noten indgår i "Since you left", og kortet i guiden.
3. **Navigation: 5 faner, More får ny rolle som History** (`nav-map.png`).
   - Club History får egen fane: Trophy Room, Hall of Legends, Club Records, Season Archive, Former Players og Milestones.
   - Identitet og indstillinger ligger bag et tandhjul og nederst i History.
   - **Trophies flytter fra League til History.** League bliver "Matchday | Cup". Cup-segmentet vises først, når Senior er registreret.
   - Transfers, overgangsgruppe og rekrutteringscenter bliver rækker eller ark inde i Squad-afdelingerne (detaljer: S3).
   - **Regel:** nye systemer får rækker og segmenter, ikke nye faner.
4. **Førstegang** (`storyboard.png`): man lærer ved at gøre.
   - Højst ét tip ad gangen. Ingen tutorial-skærme og ingen tvungen rækkefølge.
   - Første tryk er "Train Nathan André" i dokket.
   - Første belønning er niveau 2. Derefter følger "make room", og kortet viser købet.
   - Første kamp spilles automatisk ved 4:57 (børneligaen kører fra start i 1.2.0) og giver banneret "First win".
   - Først derefter vises hele "Road to league football", med tid til man har råd ("about 26 min at +$4.45/min").
   - "Found your club": alle trykflader er 44 pt eller mere, kortnavnet udfyldes automatisk, og Skip hedder "use a ready-made club".
5. **Mindre scroll med tre genbrugelige mønstre:**
   - **(a) Flaskehals øverst:** Business viser de begrænsende ressourcer med køb direkte i kortet.
   - **(b) Rækker i stedet for kort:** en række er 56–64 pt, mod ca. 170 pt for et kort. Sjældne og destruktive handlinger som "Let one go" og "Reduce one" flytter til rækkens detaljeark.
   - **(c) Fold sammen:** lager, kontorer, udviklingshold og hold-accordion i Squad, hvor kun ét hold er åbent ad gangen.
6. **Tekst og trykflader:**
   - Mindste tekst i spillet er 12 pt. I dag er den 8,28–9 pt, og ca. 28 % af teksten er 11 pt eller mindre. Kicker-labels er også 12 pt.
   - Fanebjælken er native og er ikke talt med.
   - Alle segmenter, piller, rækker og knapper er 44 pt eller mere.

## Målt forbedring (prototype mod baseline)

| Visning | Scroll-skærme før → efter | Indhold pt før → efter | Mindste tekst | Trykflader < 44 pt |
|---|---|---|---|---|
| Business › Training ground 10 t | **5,0 → 1,6** | 3143 → 1032 | 9,6 → 12 | 4/33 → 0/27 |
| Business › Stadium 10 t | **4,7 → 2,4** | 2960 → 1537 | 9,6 → 12 | 7/51 → 0/31 |
| Squad › Children 10 t (79 spillere) | **14,8 → 1,8** (ét hold åbent) | 9264 → 1193 | 8,28 → 12 | 16/108 → 0/42 |
| Squad › Academy, 60-holds-klub | **49,2 → 1,4** (lukket) / **3,1** (ét hold åbent) | 30865 → 930 / 1987 | 8,28 → 12 | 16/331 → 0/22 |
| Club 10 min | 2,2 → 1,2 | 1381 → 602 | 9 → 12 | 2/17 → 0/13 |
| Club 10 t | 1,4 → 1,8 ¹ | 886 → 950 | 9 → 12 | 1/15 → 0/12 |
| Club 1000 t | 1,4 → 1,7 ¹ | 886 → 864 | 9 → 12 | 1/16 → 0/14 |
| Welcome back → Since you left | 2,8 → 1,2 | 1730 → 603 | 9 → 12 | 2/18 → 0/11 |
| More → History 10 t | 1,6 → 1,3 | 1002 → 714 | 9,6 → 12 | 13/21 → 0/13 |
| Found your club | 1,0 → 1,0 | – | 11 → 12 | 20/27 → 0/25 |

Sådan er der målt:

- "Før" kommer fra `inventory.json`. "Efter" er målt i prototypen på samme måde: synlig boks uden hitSlop.
- Synlig højde er 627 pt i baseline (web-insets). I prototypen er den 651 pt på faner med kompakt HUD og 523 pt på Club, hvor dokket ligger.
- Tallene er tal fra prototypen. Den rigtige app vil afvige med indhold, Dynamic Type og iOS-insets.

¹ Club-fanen ved 10 t og 1000 t scroller lidt mere, fordi der er **lagt lanceringsindhold til**: sæsonmål, Club History og pokal. Næste kamp og den primære handling ligger nu på første skærm. I dag er næste kamp skjult under "Finances and matchday", og handlingen ligger i HUD'en øverst.

**Hvor handlingen sidder:** den primære handling flytter fra y ≈ 190 pt (HUD-chip) til y ≈ 700–760 pt (dok, tommelzonen).

## Indsats (estimat, én udvikler; overlapper M2 "handlingsdok + kompakt HUD + Club-vindue + FTUE" på 2–3 uger)

| Del | Estimat |
|---|---|
| Kompakt HUD (alle faner), dok, ny Club-rækkefølge, kortvindue med fuldskærm | 1,5–2,5 uger |
| "Since you left" i stedet for Welcome back og offline-noten (indholdet kommer fra M1) | 2–3 dage |
| FTUE: én tip-komponent med 3–4 tip, tilstand kun i UI-laget, ingen save-ændring | 4–6 dage |
| ClubForm med 44 pt og automatisk kortnavn | 1 dag |
| More → History-skal; flyt Trophies og Milestones (sektionernes indhold: S4) | 3–5 dage |
| Business: rækker, flaskehals-kort, foldede lister og detaljeark | 4–6 dage |
| Squad: hold-accordion (rækkedesign afstemmes med S3) | 5–8 dage |
| Tekstgrænse 12 pt i koden (fontSize 9/10/11: ca. 57 steder) og re-baseline af snapshots | 2–3 dage |
| **I alt** | **ca. 5–7 uger** |

Risiko og afhængigheder:

- Ingen økonomi- eller save-ændringer.
- Bannerets timing og `InterstitialPacer` er uændret.
- Golden- og snapshot-tests skal re-baselines.

## Åbne spørgsmål til ejeren

1. Må **More blive til History** (5. fane), med indstillinger bag et tandhjul? Alternativet er at beholde More og lægge History som en række på Club.
2. Skal **dokket** kun vises på Club, som foreslået, eller også på Squad?
3. Er det i orden, at **grounds-kortet bliver et vindue** på 236–300 pt med fuldskærm ved tryk? I dag fylder det ca. 470 pt.
4. Må **Trophies flytte fra League til History** › Trophy Room?
5. FTUE: er **højst 3–4 tip i alt** acceptabelt, og skal de kunne slås fra? Skal første session være uden interstitials? Det kræver ejerens godkendelse og ændrer ikke frekvensen bagefter.
6. Tekstgrænse: **12 pt (S2) eller 11 pt til kickers (S1)?** S2 anbefaler 12 pt, fordi spillet bruges i korte stunder, ofte på armslængde.

## Afgrænsning og ægthed

- **Data** er kopieret fra baseline-renders og fixtures. Eksempler: Testbridge Rovers, $2587, +$91.83/min, Matchday 121, Marston Athletic 74 %, 556/580 og spillernavne fra `mid-10h.json`.
- **Illustrativt (findes ikke i 1.2.0):**
  - sæsonmål-tekster, pokalrække, "Since you left"-layoutet og History-sektionerne;
  - i onboarding: resultatet 1–0, cash-tallene i billede 3–6 og prisen $3.00 for niveau 3.
- **Udviklingsholdenes navne:** 4 er fra baseline. "8 more teams" er ikke navngivet.
- **Spillerkort, overgangsgruppe og salg** hører til S3. **Pokal, trofæer, legender og butik** hører til S4. S2 leverer kun indgange, hierarki og scroll-mønstre.
