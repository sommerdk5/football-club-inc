# 00 · Baseline: det nuværende spil ("før"-billeder)

Version: **1.2.0 release candidate**, commit `390eac2` (samme som TestFlight-testen). Branch `claude/design-team`. Ingen app-kode er ændret (`git diff -- artifacts` er tom).

**Formål:** et fælles og målbart udgangspunkt for designspecialisterne og kritikeren. Dokumentet indeholder kun fakta, ingen redesign-forslag.

## Indhold

| Sti | Hvad |
|---|---|
| `screens/<id>.png` | 76 skærmbilleder, 390×844 pt @2x (780×1688 px). Viser det, spilleren ser først |
| `full/<id>.png` | hele scroll-indholdet af samme visning, 1x (390 px bred, højst 16 000 pt). Findes kun når visningen scroller |
| `inventory.md` | tabel over alle skærme (tilstand, indhold, scroll-dybde, tap-mål < 44 pt, mindste font) og aggregerede tal |
| `inventory.json` | rådata pr. skærm, også stikprøver af små tap-mål og font-histogram |
| `contact-sheets/*.png` | ét ark pr. område: `onboarding`, `nav`, `squad`, `league`, `business`, `shop`. Desuden `scroll-depth.png` (alt indhold i samme skala, stiplet linje for hver telefonskærm). Alle ark er ≤ 3 MB |
| `existing-visual-work/` | 4 kontaktark fra tidligere visuelt arbejde, med kilde (se nedenfor) |
| `tools/` | scripts til at genskabe alt |

## Ægthed: hvad er rigtigt, og hvad er rekonstrueret

- **71 skærme er rigtige web-renders** af den rigtige app-kode (react-native-web, Playwright, Chromium). Det gælder de rigtige skærme, providers, motor og saves.
  - Appens egen web-rod (`app/_layout.web.tsx`) viser med vilje kun `MobileLanding`. Derfor bygger `tools/build-web.mjs` et midlertidigt Expo-projekt i en temp-mappe.
  - Ruterne i det projekt re-eksporterer den native `_layout.tsx` og fanerne. Det er samme metode som `artifacts/club-empire/scripts/screenshot-harness`.
- **5 skærme (`sh-02` … `sh-06`) er REKONSTRUEREDE.**
  - På web viser `CashShop` kun kortet "being tested on iOS first" (det er `sh-01`).
  - Til iOS-grenen (Apple sandbox) kopierer harnessen `CashShop.tsx`. Kopien er uændret, bortset fra at `Platform.OS` er gjort til en runtime-switch.
  - Kun for den fil mocker harnessen `react-native-purchases`, `apple-store-environment` og `shopApi` offline.
  - **Priserne ($0.99–$19.99, Remove ads $3.99) er pladsholdere**, ikke App Store Connect-tiers.
  - Layout, tekster og komponenter er appens egne.
- **Kan ikke vises på web (fakta):**
  - **Native Sponsor message:** AdMob og rewarded ad. Web viser stubben "Sponsor messages are available only in the native iOS app."
  - **Interstitial-reklamer.** De vises på iOS efter hver anden seniorkamp. På web er `InterstitialPacer.web.tsx` tom.
  - **Bekræftelser** (sælg spiller, "Let one go", Reset club):
    - På web er de `window.confirm`. Der kan ikke tages et skærmbillede af dem. Teksten er registreret i `inventory.md`/`dialogs`.
    - På iOS er de native `Alert` med rød destruktiv knap.
  - **Haptik.**
  - **Apple StoreKit-købsarket.**
  - **Load test save-panelet** (kun TestFlight build A).
  - **Udviklerkort på More.** Eksporten er en produktionsbuild, så `__DEV__` er false, ligesom i releasen.

### Forskelle mellem web-render og native iOS

- **Faneblade:**
  - Web viser Feather-ikoner på en hvid bar, 84 pt høj.
  - På iOS 26 med Liquid Glass bruger appen `NativeTabs` med SF Symbols. Ellers bruger den en blur-bar med SF Symbols.
- **Safe areas:**
  - Web bruger fast `top = 67` og `bottom = 84 + 12`.
  - iOS bruger rigtige insets: Dynamic Island ca. 59 pt og home-indikator ca. 34 pt.
- **Team-siden** (`team/[id]`): på web er headeren en react-navigation-header med en "Go back"-pil, målt til 79×24. På iOS er den en native stack-header.
- **Modaler:** onboarding-arket (`presentationStyle="pageSheet"`) fylder hele skærmen på web. På iOS er det et kort-ark med synlig kant foroven.
- **Skrift:** Inter (400/500/600/700) indlæses på begge platforme. Chromium og iOS rasteriserer forskelligt, så linjebrud kan flytte sig.
- **Grounds-kortet:** tegnes med `react-native-svg` og PNG-sprites (`assets/grounds/`) på begge platforme. Skia indgår ikke i 1.2.0, så kortet er sammenligneligt.
  - Animationer (Reanimated) kører. Skærmbillederne er derfor et øjebliksbillede.
  - Kampdags-tilstanden afhænger af timeren.
- **Tap-mål:**
  - Målingen bruger den **synlige DOM-boks**. `hitSlop` tæller ikke med, fordi react-native-web ikke udvider boksen.
  - Appen sætter `hitSlop` på 10 steder, fx `SLOP = {top: 6, bottom: 6}` på segment-knapper (31 → ca. 43 pt), 4 pt på farvefelter og 7 pt på HUD-pillen.
  - Det effektive native tapområde er derfor større end tallene her. Tallene beskriver den visuelle størrelse.

## Genskab

Fra `/home/user/fci-design` (alle tunge trin med `nice`):

```sh
pnpm install --offline --frozen-lockfile                                   # én gang
export FCI_BASELINE_WORK=/tmp/fci-baseline-harness                          # valgfri, default er tmpdir
nice -n 19 node CLAUDE_REVIEW/design/00-baseline/tools/build-web.mjs        # web-eksport (~2–4 min)
nice -n 19 node CLAUDE_REVIEW/design/00-baseline/tools/gen-saves.mjs        # spiltilstande (~10 s)
nice -n 19 node CLAUDE_REVIEW/design/00-baseline/tools/capture.mjs          # 76 skud (~7 min); --only <prefix>
nice -n 19 node CLAUDE_REVIEW/design/00-baseline/tools/contact-sheets.mjs   # kontaktark
node CLAUDE_REVIEW/design/00-baseline/tools/report.mjs                      # inventory.md
```

- Playwright er globalt installeret (`require('playwright')`), og siden må kun nå den lokale statiske server. Al anden trafik bliver afbrudt.
- Skudlisten ligger i `tools/shots.mjs` og består af rute, tilstand og handlinger (testID-klik, CSS-klik, tryk på koordinater på grounds-kortet og scroll).
- Nye "efter"-skud kan genbruge den samme liste.

### Spiltilstande (`tools/saves.ts`)

| id | kilde | aktiv tid | spillere | stadion |
|---|---|---|---|---|
| `fresh` | ingen save, ikke onboardet (førstegangsoplevelse) | 0 | (standardklub) | nej |
| `early-10min` | fixture `testtools/fixtures/early-10min.json` | 10 min | 15 | nej |
| `h1` | genereret som fixtures (autopilot, seed T0+3) | 1 t | 50 | nej |
| `mid-10h` | fixture `mid-10h.json` | 10 t | 105 | ja |
| `h100` | genereret (autopilot, 300 s-skridt, seed T0+4) | 100 t | 200 | ja |
| `late-1000h` | fixture `late-1000h.json` | 1000 t | 200 | ja |
| `teams-60` | fixture `teams-60.json` | 60 ungdomshold + Senior | 925 | ja |
| `*-matchday` | som ovenfor, men næste kampdag om 3 s (kampdagsbanner) | | | |

`lastSeen` sættes til "nu" ved indlæsning, så der ikke kommer offline-udbetaling. Undtagelsen er `ob-06`, hvor spilleren har været væk i 3 timer.

## Skærme

76 skud fordelt på 6 områder. Den fulde tabel ligger i `inventory.md`.

- **Onboarding (8):**
  - Found your club, før og efter redigering
  - ny klub efter "Skip"
  - FirstSteps
  - Welcome back
  - Squad og League for en ny klub
- **Navigation/home (14):**
  - Club-fanen ved 10 min, 1 t, 10 t, 100 t og 1000 t
  - "Finances and matchday" udfoldet
  - kampdagsbannere
  - More (identitet, milestones, danger zone)
  - redigering af klubidentitet
  - Reset-bekræftelse (kun tekst)
  - not-found
- **Squad & youth (17):**
  - alle 5 afdelinger
  - spillerkort
  - sælg-bekræftelse (kun tekst)
  - Team view lukket og åbnet
  - låst afdeling
  - sene og meget store klubber
- **League & match (16):**
  - Matchday hub på alle tidspunkter og med 60 hold, også udfoldet
  - Trophies
  - Senior-holdsiden: Table, Results og History
  - en ungdomsholdside og en børneholdside
  - Development League
- **Stadium/grounds/business (15):**
  - Stadium-fanen og Training ground-fanen ved 10 min, 10 t og 1000 t
  - kontorliste
  - 6 GroundUpgrade- og kontor-ark åbnet ved tryk på kortet: Ticket Office (ikke købt), North End-tribune, Clubhouse, Logistics Office, Recruitment Office (ejet, kører) og træningsbane
  - "Show whole club" ved 1000 t og med 60 hold
- **Shop & monetisation (6):** web-grenen (rigtig) og 5 rekonstruerede iOS-sandbox-skærme:
  - butik
  - bekræft cash-pakke
  - bekræft Remove ads
  - ad-free ejet
  - tidlig klub

**Ikke fanget:**
- Ladder-playoff-kampe. Ingen af tilstandene havde en aktiv playoff-fixture på skudtidspunktet. Hub-sektionen `hub-playoff-*` fandtes ikke i DOM'en.
- Et "build stadium"-ark åbnet fra kortet. Tryk på det tomme stadionfelt ved 10 min åbnede intet ark, så skuddet blev fjernet.
- Stadionbygning vises i stedet på `bz-01` og i FirstSteps.

## Målte fakta

**Scroll** (screens = indholdshøjde / synlig højde):
- Business er 3,8–5,8 skærme i alle tilstande:
  - Stadium: 3,8 ved 10 min, 4,7 ved 10 t, 5,0 ved 1000 t
  - Training ground: 4,8–5,3
  - Training ground med kontorlisten: 5,8
- Squad › Children ved 10 t er 14,8 skærme (9 264 pt, 79 spillere i én liste).
- Squad › Academy med 15 hold er 49,2 skærme (30 865 pt). Med Development League åbnet er den 50,4.
- Trophies er 4,5 skærme ved 10 t og 5,6 ved 1000 t. Squad › Senior er 3,2 ved 10 t og 5,1 ved 1000 t.
- Club-fanen er 1,4 skærme med stadion og 2,2–2,8 før (pga. "Senior league locked"-kortet, FirstSteps og Welcome back).
- Team-sider er 1,0–1,2 skærme, bortset fra History ved 1000 t: 3,1.
- Grounds-kortet fylder ca. 470 pt af de 627 pt synlig højde under headeren (390×844).

**Tekststørrelse** (beregnet `font-size`, pt):
- Mindste tekst er 8,28 pt (crest-label, størrelse × 0,24) og 9 pt på grounds-kortets overlay ("N FIELDS · N PLAYERS …" og afdelings-chips: 11 pt).
- Kildekoden bruger fontSize 9 (4×), 10 (12×) og 11 (41×).
- Andel af alle tekstnoder i de rigtige renders: 10 pt 464, 11 pt 2 395 og 12 pt 2 258, ud af ca. 11 300 noder. **Ca. 28 % af teksten er ≤ 11 pt.**
- SVG-tekst på grounds-kortet (bygningsnavne som "HR" og "Finance" på tomme kontorgrunde) er endnu mindre. Den er ikke talt med i fordelingen; den mindste `<text>`-boks måler ca. 3 pt i højden (se `nav-03`).

**Tap-mål under 44 pt** (synlig boks, uden hitSlop):
- Små mål findes på 65 af 71 rigtige skærme.
- De mest udbredte:
  - HUD-matchday-pillen: 224×30, på 56 skærme
  - segment-knapper: Children/Youth/…, Department/Team view, x1/x5/x10/Max, Matchday/Trophies og Business-fanerne, alle ca. 31 pt høje
  - Claim-knapper på More: 76×33
  - afdelings-chips i hub: 64×36
  - `dept-table-*`: 103×31
  - small-`Btn`: 33 pt høj (paddingVertical 7 + 13 pt tekst)
- ClubForm har 20 af 27 interaktive elementer under 44 pt (farvefelter på 30×30, hitSlop 4).

**Farver og ikoner:**
- Appen har én lys palet i kode (`constants/colors.ts`). Der er ingen dark-palet.
- Der findes 117 forskellige hex-literals i `app/` og `components/` uden for paletten, de fleste i grounds-kunsten.
- Ikonsæt: Feather (fanebar på web og Android), SF Symbols (iOS-faner) og Ionicons (zoom-knapper på kortet).
- Skrift: kun Inter i 4 vægte.

## Design tokens (eksisterende kode)

- **Palet "Floodlit Saturday"** (`constants/colors.ts`, `radius: 14`):
  - Navy `#14213D` (foreground/secondary) og navySoft `#24345E`
  - Gold `#F4C430` (accent) og goldSoft `#FFF0BF`
  - Turf/primary `#1B7A43`, edge `#12592F`, soft `#DDF2E3`, turf `#3FA35B`, turfDark/positive `#2E7F45`
  - Background `#EEF1E2`, card/chalk `#FFFBF0`, muted `#E3E3CF`, mutedForeground `#5E6253`, border `#D6D6BE`
  - Alert `#E4482F`, destructive `#B3261E`, unavailable `#CDD0C4`/`#B3B7A8`/`#4F5346`
  - Sky `#CFE6E0`, mint `#9BE5AE`, rose `#FFA594`, coralSoft `#FCE0D7`, turfSoft `#DCEFD2`
- **Afdelingsfarver** (`Grounds.tsx` `DEPT_COLORS`): Children `#F4C430`, Youth `#FF8A3D`, Talent `#E4482F`, Academy `#4F7CFF`, Senior `#14213D`.
- **Kortkunst** (`GroundsArt.tsx`): NAVY, CHALK, GOLD, CORAL som ovenfor. Banegræs efter tier: `#86A85A` → `#3FA35B`/`#4DB368` → `#2F9A4F` → `#2C9A50`.
- **Skrift** (`components/ui.tsx` `F`): `Inter_400Regular`, `500Medium`, `600SemiBold`, `700Bold`.
  - Brugte størrelser i koden: 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 24, 26, 28, 30 og 40 (de mest brugte er 12, 11 og 13).
  - Kicker-labels: 11 pt bold, letterSpacing 1,2–1,5, versaler.
- **Komponenter** (`components/ui.tsx`):
  - `Btn`: pille, radius 999. Normal har padding 11/16 og 15 pt tekst. Small har padding 7/12 og 13 pt tekst. Sub-linjen er 11 pt.
  - `Seg`: pille, padding 3, segment paddingVertical 8 og 12 pt tekst.
  - Desuden `Card`, `CostBtn`, `Stat`, `Bar`, `Muted`, `Screen` (navy header med crest, kicker, klubnavn, cash, HUD-piller), `MatchBanner` og `chip` (minHeight 44).

## Eksisterende visuelt arbejde (til teamet)

Kopierede kontaktark i `existing-visual-work/` (alle ≤ 3 MB, uændrede):

| Fil | Kilde |
|---|---|
| `research-retninger-A-B-C-trin1-4.png` | `claude/visual-research` @ `1dce3a6`, `CLAUDE_REVIEW/visual/sammenligning/kontaktark-retninger-trin1-4.png` |
| `grounds-AC-katalog-01-klubhus-omklaedning-akademi.png` | `claude/visual-grounds` @ `186b98b`, `CLAUDE_REVIEW/visual-grounds/sheets/01-…png` |
| `grounds-AC-katalog-04-tribuner.png` | samme, `sheets/04-tribuner.png` |
| `grounds-v2-organisk-landskab-og-naer.png` | samme, `v2/kontaktark-v2-landskab-og-naer.png` |

Resumé:
- **`claude/visual-research`** (`/home/user/fci-visual-research`) har dokumenterne `00`–`09` om de nuværende grounds, teknik/performance, vurderingsmodel, assets/licenser, etaper og revurdering.
  - Ejeren valgte **retning A**, bygget som "A-lean": bagte sprites og statisk cache.
  - `09` beskriver en **A+C-hybrid**: A's geometri, lys og palet plus C's ekstra geometri (sokler, brystninger, baldakiner, skilte). Den har hybrid-bake og renders i `hybrid/renders/`.
  - Desuden en reuse-audit. Den fandt 30 manglende sprites, bl.a. VIP, SoMe, WC, stewards og 9 særskilte kontorer.
- **`claude/visual-direction-a`**: "Clean modern isometric". Flad vektor- og blødt skygget 2.5D på et 2:1-grid, procedural omfarvning fra klubpalet og crest. HTML-prototype i 4 trin.
- **`claude/visual-direction-b`**: "Varm miniature-diorama". Forrenderede sprites, tilt-shift, dag/aften. Timeline og nærbilleder.
- **`claude/visual-direction-c`**: "Real-time low-poly 3D" i three.js. Dag/skumring/nat, instanserede tilskuere.
- **`claude/visual-grounds`** (`/home/user/fci-visual-grounds`):
  - **V0:** Skia-spike på en dev-route plus et A+C-spritekatalog. Kataloget er bagt WebP på spillets egne plots × `TIER_STEPS` [1, 3, 6, 12], med 9 kontaktark i `sheets/`.
  - **V2 (kun design):** organisk layout med distrikter langs "Club Road". Faste ankre, så intet flytter sig ved køb, og "alt købt er synligt" (83/83 OK). Ingen tom plot-grid. LOD- og performance-plan og estimat. Mock-renders i 390×844 og landskab.
  - Den nuværende Grounds er ikke erstattet.
- **Next-gen-prototyper** (ikke kopieret):
  - `/home/user/fci-nextgen/CLAUDE_REVIEW/next-gen/plan/prototypes/`, HTML og PNG: `01-siden-sidst`, `01b-siden-sidst-comeback`, `02-klubbog-kapitel`, `03-legendernes-mur`, `04-saesonmaal`, `05-rekorder`, `06-saesonkort`.
  - Undermappen `alder/` (aldersystem): `01-trup-senior` (+ `-lang`), `01b-sortering`, `02-hurtigsalg-bekraeft`, `03-efter-salg`, `04-massesalg`, `05-akademi-oprykning`, `06-plads-beslutning`, `07-overgangsgruppe`, `08-saesonafslutning` (+ `-lang`), `09-loes-alle-preview`, `10-spillerhistorik`, `11-tilgaengelighed-ax`, `12-rekruttering`, `13-ungdom-positioner`, `14-rekrutteringscenter`. Generatoren hedder `generer-prototyper.js`.
