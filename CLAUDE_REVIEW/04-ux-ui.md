# 04 – UX/UI-review: Football Club Inc. – Idle Football Tycoon

Rolle: UX/UI-designer · Omfang: `artifacts/club-empire` (Expo Router / React Native, iOS-først) · Dato: 2026-12-03
Kun analyse. Ingen eksisterende repo-filer er ændret.

---

## Sammenfatning (de vigtigste fund)

1. **Hele UI'et re-renderer hvert sekund (Høj, ydeevne).** `GameProvider` committer et nyt `game`-objekt hvert sekund (`context/GameContext.tsx:168-177`), og context-værdien afhænger af `game` (`:324-329`). Alle `useGame()`-forbrugere re-renderer: alle faner der har været åbnet (tab-skærme forbliver monteret), `Hud` på hver skærm (med `suggestions()`, der filtrerer og sorterer alle spillere), `InterstitialPacer` og især **`Grounds`**, som genopbygger hele det isometriske SVG-træ hvert sekund, også når Club-fanen ikke er synlig. React Compiler er slået til (`app.json` `experiments.reactCompiler`), men den hjælper ikke, når `game`-identiteten skifter på hvert tick.
2. **VoiceOver-dækningen er ufuldstændig (Høj, tilgængelighed).** Den centrale `Btn` (`components/ui.tsx:215-222`) har hverken `accessibilityRole="button"` eller `accessibilityState={{ disabled }}`. `Seg` (`ui.tsx:235`), `ReportRow` (`league.tsx:237`), kampbanneret (`ui.tsx:124`), farvevælgerne og våbenskjoldsvælgeren i `ClubForm` (`ClubForm.tsx:200, 216`) og knappen i `ErrorFallback` (`ErrorFallback.tsx:79`) har ingen rolle eller label. Farveprikkerne bliver derfor læst op som ingenting. Toasten, som er den eneste feedback på handlinger og forklaringen på deaktiverede knapper, bliver aldrig annonceret (`ui.tsx:178-182`).
3. **Spillets vigtigste handling ligger under folden ved første start (Høj, UX).** På en 390×844-skærm fylder headeren og HUD'en ca. 200 pt. Derefter kommer offline-tekst, kortet "League locked" og kortet over anlægget, som er **540 pt højt** (`grounds.ts:254-259`: `H = min(720, 0.64·height, 1.5·W)`). "Sign a player" (`index.tsx:165`) og guiden "Road to league football" (`FirstSteps`) kan først ses efter scroll. Samtidig opfanger kortet scroll-gesten (pan), fordi det dækker ca. 64 % af viewporten.
4. **Mange tap-mål er under 44 pt (Middel/Høj).** `Btn small` uden undertekst er ca. 33 pt høj, `Seg` ca. 31 pt, HUD-pillen "Kick-off" ca. 30 pt, `ReportRow` ca. 31 pt, farveprikker 30×30 pt og FirstSteps-knappen 36 pt. Ingen af dem har `hitSlop`.
5. **Kontrast: Alert-rød og turf-grøn bruges som tekstfarve under 4,5:1 (Middel).** `alert #E4482F` på card giver 3,86:1 og på background 3,48:1. `turf #3FA35B` giver 3,08:1. "W"-chippen (chalk på turf) giver 3,01:1. Indløste milepæle (opacity 0,55) giver 2,36:1. Hovedpaletten (navy/creme/primær grøn) består ellers AA. Den fulde tabel står nedenfor.
6. **Når man trykker på en spiller i Squad, dukker handlingskortet op i toppen af listen (Høj, UX).** Det sker uden for skærmen, når spilleren står længere nede (`squad.tsx:147-160` renderes før listen på `:183`). Feedbacken er kun en grå række. "Sell/Release" er irreversibel, har ingen bekræftelse og er stylet som `ghost` i stedet for rød/destruktiv (`squad.tsx:155-157`). Det strider mod ejerens farveregel.
7. **Dynamic Type skalerer, men layoutet er ikke bygget til det (Middel).** Der findes ingen `maxFontSizeMultiplier`, så iOS skalerer teksten. Men faste bredder giver afklipning ved store størrelser: ligatabellens kolonner er 20/26 pt (`league.tsx:316-330`), `Ring` er 84×84 (`league.tsx:218`), header-klubnavnet har `numberOfLines={1}`, og chips har `maxWidth: 130`. SVG-tekst i `Grounds` skalerer slet ikke. Det er ikke testet på en enhed.
8. **Taltformatet er inkonsekvent (Lav/Middel).** `money()` (`GameContext.tsx:340-347`) viser `$12.34` under 100, `$9999` uden tusindtalsseparator op til 10.000 og derefter `$10.0K`. Fans og tilskuere vises som rå tal via `String(...)` mange steder, men med `toLocaleString()` i `Grounds`. Quick-chippen viser `+$${reward}` uden om `money()` (`engine.ts:654`). Termerne "game cash", "club cash" og "Club Cash" blandes.

Positivt: Der er en gennemført semantisk farveregel med grå for utilgængelig og forklarende toast ved tryk på deaktiverede knapper. Animationen på anlægget kører på UI-tråden, ét delt ur, pauser ved blur/baggrund og respekterer **Reduce Motion** (`GroundsMotion.tsx:12-29`). `Gate` har gode loading- og fejltilstande, der fortæller at savet ikke er overskrevet. Haptik bruges konsekvent. Modaler bruger `accessibilityViewIsModal`. Safe-area insets bruges i header og ark. `CtlButton` på kortet er 44×44. Tal i HUD'en bruger `tabular-nums`.

---

## Metode

- **Kodegennemgang** af `app/` (`_layout.tsx`, `_layout.web.tsx`, `(tabs)/_layout.tsx`, `index`, `squad`, `league`, `business`, `more`, `+not-found`), `components/` (`ui.tsx`, `Grounds*.tsx`, `Stadium*.tsx`, `OfficePanel`, `CashShop`, `SponsorMessage`, `FirstSteps`, `GroundUpgrade`, `ClubForm`, `ErrorBoundary`, `ErrorFallback`, `InterstitialPacer`, `StockCard`, `MobileLanding`), `constants/colors.ts`, `hooks/useColors.ts`, `context/GameContext.tsx`, udvalgte dele af `game/engine.ts`, `game/grounds.ts` og `game/config.ts`, samt `.agents/memory/ui-colors.md`.
- **Kontrastberegning (kørt):** `CLAUDE_REVIEW/simulations/ux-contrast.js` beregner WCAG 2.x-kontrast for 49 farvepar ud fra `constants/colors.ts` og hardkodede værdier. Opacity og alfa er blandet ind mod den faktiske baggrund. Kør med `node CLAUDE_REVIEW/simulations/ux-contrast.js`.
- **Web-build (kørt):** `npx expo export --platform web --output-dir /var/tmp/fci-web` lykkedes (exit 0, 12 statiske routes). `CLAUDE_REVIEW/simulations/ux-screenshot.js` serverede eksporten statisk på port 8099 og tog screenshots med Playwright/Chromium i 390×844 @1x. Serveren og browseren blev lukket bagefter. **Begrænsning:** `app/_layout.web.tsx` erstatter bevidst hele appen med `MobileLanding` på web ("All browser routes deliberately remain a non-playable holding page"). Alle routes (`/`, `/squad` …) viser derfor kun landingssiden. Spilskærmene kan ikke screenshottes uden en iOS-simulator, som ikke findes i miljøet, eller uden at ændre repo-filer, hvilket ikke var tilladt. Alle vurderinger af spilskærmene bygger derfor på kode.
  - `CLAUDE_REVIEW/screenshots/web-landing-index.png`, `web-landing-squad.png` (identiske og bekræfter holding-siden). Landingssiden er ren og læsbar og har ingen konsolfejl.
- **Tap-mål** er estimeret fra styles: padding + border + Inter-linjehøjde ≈ 1,21 × fontSize. Det er estimater og ikke målinger på en enhed.
- Ikke kørt: profilering på enhed, VoiceOver-test og Dynamic Type-test. De bør gøres på en fysisk iPhone før release.

---

## Fund

Severity: **Kritisk** (blokerer brug eller App Store-risiko), **Høj** (væsentlig skade på oplevelse eller tilgængelighed), **Middel**, **Lav**.
Ingen fund er vurderet som Kritiske.

### A. Ydeevne

| # | Sev. | Fund | Sted |
|---|---|---|---|
| P1 | Høj | Et tick hvert sekund laver et nyt `game`, og context-værdien skifter. Alle forbrugere re-renderer. Der findes ingen selector eller opdelte contexts. | `context/GameContext.tsx:168-177, 324-329` |
| P2 | Høj | `Grounds` genberegner hele SVG-scenen pr. tick: sorterer synlige plots, bygger `pitchNodes`/`facNodes`/stadion, op til 48 `Mover`s (2 animerede SVG-elementer hver), fans, walkers og flag, og genopbygger hit-listen. `useGroundClock` stopper kun frame-callbacken ved blur. React-renderingen fortsætter, når Club-fanen er skjult, så længe skærmen er monteret. | `components/Grounds.tsx:120-260, 343-349, 552-605`; `GroundsMotion.tsx:12-29` |
| P3 | Middel | `Hud` findes i hver `Screen`, og hver monteret fane kører derfor `economy()`, `leagueEligibility()` og `suggestions()` pr. sekund. `suggestions` filtrerer og sorterer **alle** spillere (`engine.ts:651, 668`). Det skalerer som O(faner × n log n) pr. sekund. | `components/ui.tsx:63-106` |
| P4 | Middel | Squad-listen bruger `ScrollView` + `.map(row)` uden virtualisering og sorterer igen på hvert tick (`players…sort`). Antallet af hold pr. afdeling er ubegrænset (`teamSize` [10,15,15,20,25] pr. hold), så en sen-game-afdeling kan have hundredvis af rækker, der re-renderer hvert sekund. | `app/(tabs)/squad.tsx:82, 183, 187-195` |
| P5 | Lav | Hele `CashShop` (644 linjer), `StadiumPanel` og `OfficeList` re-renderer pr. tick, mens Business er monteret. `entering`-animationer med delay (`FadeInDown.delay(i*40)` på tabelrækker og stande) kører kun ved mount og er ikke et problem i sig selv. | `business.tsx`, `Stadium.tsx:34,132`, `league.tsx:322` |
| P6 | Lav | `CashTicker` "bouncer" ved ændringer over 2 % og ved negative ændringer over 0,5. Det er fint, men ved mere end x10 udviklerhastighed bliver det til konstant animation. Kun dev. | `ui.tsx:45-52` |

### B. Tilgængelighed (VoiceOver, kontrast, tap-mål, Dynamic Type)

| # | Sev. | Fund | Sted |
|---|---|---|---|
| A1 | Høj | `Btn` har ingen `accessibilityRole="button"` og ingen `accessibilityState={{disabled}}`. VoiceOver siger ikke "knap" eller "dæmpet". Komponenten bruges ca. 60 steder. | `components/ui.tsx:215-222` |
| A2 | Høj | Feedback (toast og `reason` på deaktiverede knapper) bliver ikke annonceret. Den mangler `accessibilityLiveRegion` og `AccessibilityInfo.announceForAccessibility`, og `pointerEvents="none"`. Blinde brugere får ikke at vide, hvorfor et køb fejler. | `ui.tsx:178-182, 217`; `GameContext.tsx:74-78` |
| A3 | Høj | Farveprikkerne i `ClubForm` er tomme `Pressable`s uden label eller valgt-tilstand, og våbenskjoldsvælgeren mangler også label og valgt-tilstand. Onboardingens identitetsvalg kan derfor ikke bruges med VoiceOver. Felterne har ikke `accessibilityLabel`, fordi labels er separate `Text`. | `components/ClubForm.tsx:200, 210, 212, 216` |
| A4 | Middel | `Seg` mangler `accessibilityRole` (`tab`/`button`) og `accessibilityState={{selected}}`. Den styrer afdelinger, visning, mængde og Business-faner. | `ui.tsx:235` |
| A5 | Middel | `ReportRow` (fold ud/ind) mangler rolle, label og `expanded`. Kampbanneret er en `Pressable` uden label, forsvinder automatisk efter 4,8/7 s og bliver ikke annonceret. | `league.tsx:237`; `ui.tsx:122-124`; `GameContext.tsx:249` |
| A6 | Middel | Kortets container har `accessibilityLabel` men ikke `accessible`, så den bliver sandsynligvis ikke læst op på iOS. Bygninger kan kun aktiveres med tryk på SVG-koordinater. Teksten henviser korrekt til Business som alternativ, men stadion og bygninger på kortet har ingen tilgængelig genvej. | `components/Grounds.tsx:552-556` |
| A7 | Middel | Tap-mål under 44 pt (estimeret): `Btn small` uden `sub` ≈ 33 pt ("Edit", "League", "Stadium", "Reduce one", "Retry bonus status", "Restore purchases"); `Seg`-segment ≈ 31 pt; HUD-pillen "Kick-off" ≈ 30 pt; `ReportRow` ≈ 31 pt; farveprikker 30×30; FirstSteps-CTA `minHeight: 36`; normal `Btn` uden `sub` ≈ 43 pt. Ingen af dem bruger `hitSlop`. Positivt: quick-chips, `toggle-details`, `CtlButton` og office-rækker er ≥ 44. | `ui.tsx:79-81, 219, 235`; `league.tsx:237`; `ClubForm.tsx:200`; `FirstSteps.tsx:72`; `more.tsx:259`; `index.tsx:214-215` |
| A8 | Middel | Kontrast under AA 4,5:1 for **tekst** (se tabellen nedenfor): `alert` som tekst på lyse flader (3,48–3,86), `turf` som tekst (3,08), W/L-chips (3,01/3,78), "WIN" 9 pt (3,01), deaktiveret knap-undertekst med opacity 0,85 (3,76), niveau-tal på Talent-rød (4,01) og Academy-blå (3,51), afsluttede FirstSteps (3,68), indløste milepæle (**2,36**). | se tabel |
| A9 | Middel | Dynamic Type: teksten skalerer (ingen `allowFontScaling={false}`, ingen `maxFontSizeMultiplier`), men faste bredder og højder klipper ved AX-størrelser. Det gælder ligatabellens kolonner 20/26 pt (`league.tsx:316, 324, 330`), `Ring` 84×84 (`league.tsx:218`), `Stat minWidth 90`, chips `maxWidth 130` og `numberOfLines={1}` på klubnavn og chip-labels. Meget tekst er 9–12 pt (73 forekomster af `fontSize` 9–12 mod 50 ≥ 13). | `ui.tsx:296-310`; `league.tsx` |
| A10 | Lav | Information kodes kun med farve: afdelingsfarverne (`DEPT_COLORS`) bruges som eneste kendetegn i kortets `DotBadge` og legend. Gul `#F4C430` og orange `#FF8A3D` mod creme giver 1,59 og 2,27 og består ikke WCAG 1.4.11 (3:1). Op-/nedrykningsmarkering i tabellen er kun en 3 pt farvet kant (den forklares dog i en legend). | `Grounds.tsx:24, 72-82`; `index.tsx:153-159`; `league.tsx:323` |
| A11 | Lav | `ErrorFallback`-knappen "Try Again" mangler `accessibilityRole`. Overskrifter (`Card` title, skærmtitel) mangler `accessibilityRole="header"`, undtagen i `GroundUpgrade` og `MobileLanding`. | `ErrorFallback.tsx:79`; `ui.tsx:161, 195` |

**Kontrasttabel (uddrag; fuld tabel genereres af `ux-contrast.js`)**

| Par | Forhold | AA tekst | Kilde |
|---|---|---|---|
| Brødtekst `#14213D` på `#EEF1E2` | 13,93 | OK | ui.tsx |
| Muted `#5E6253` på card | 6,07 | OK | ui.tsx:268 |
| Muted på muted (Seg inaktiv) | 4,83 | OK | ui.tsx:236 |
| Primær knap creme på `#1B7A43` | 5,09 | OK | ui.tsx:211 |
| Utilgængelig knap `#4F5346` på `#CDD0C4` | 5,05 | OK | ui.tsx:211 |
| Utilgængelig knap-sub (opacity 0,85) | **3,76** | FEJL | ui.tsx:225 |
| Gold knap navy på `#F4C430` | 9,73 | OK | ui.tsx:213 |
| HUD-labels gul på `#24345E` | 7,40 | OK | ui.tsx:76 |
| Alert `#E4482F` på card | **3,86** | FEJL | index.tsx:206, squad.tsx:123, OfficePanel.tsx:30 |
| Alert på background | **3,48** | FEJL | business.tsx:63 |
| Positive `#2E7F45` på card | 4,79 | OK | index.tsx:189 |
| Primary som kicker på primarySoft | 4,57 | OK (marginalt) | Stadium.tsx:115 |
| "W"-chip creme på turf `#3FA35B` | **3,01** | FEJL | league.tsx:239, ui.tsx:126 |
| "L"-chip creme på alert | **3,78** | FEJL | league.tsx:239 |
| Turf som tekst ("Covered") 11 pt | **3,08** | FEJL | Stadium.tsx:48 |
| Niveau-tal navy på Talent `#E4482F` | **4,01** | FEJL | squad.tsx:113 |
| Niveau-tal creme på Academy `#4F7CFF` | **3,51** | FEJL | squad.tsx:113 |
| Indløst milepæl (opacity 0,55) | **2,36** | FEJL (også 3:1) | more.tsx:270 |
| FirstSteps "done" (opacity 0,55) | **3,68** | FEJL | FirstSteps.tsx:60 |
| Plot-label navy 55 % på græs | **3,38** | FEJL | Grounds.tsx:83 |

### C. UX, informationshierarki, onboarding og feedback

| # | Sev. | Fund | Sted |
|---|---|---|---|
| U1 | Høj | Den primære CTA "Sign a player" og guiden "Road to league football" ligger under folden. Anlægskortet er 540 pt højt og overtager scroll-gesten (`scrollEnabled={!groundGesture}`), så siden er svær at scrolle forbi. Hierarkiet prioriterer kunst over handling. | `app/(tabs)/index.tsx:113, 144-176`; `game/grounds.ts:254-259` |
| U2 | Høj | Squad: når man vælger en spiller, renderes handlingskortet øverst. Står spilleren længere nede, sker der tilsyneladende ingenting. Listen sorteres efter niveau på hvert tick, så rækker kan hoppe under fingeren, når der trænes. | `squad.tsx:82, 147-160, 183` |
| U3 | Høj | Irreversible handlinger kræver ikke bekræftelse og kan ikke fortrydes: "Sell/Release" spiller (`squad.tsx:155-157`), "Let one go" træner (`business.tsx:95-97`) og "Reduce one" stewards/marketing (`Stadium.tsx:55-56`). "Sell" er stylet `ghost` og ikke `danger`, hvilket bryder `ui-colors.md` (rød = destruktiv). Kun "Reset club" har en bekræftelse (`more.tsx:302`). | se sted |
| U4 | Middel | Onboardingen er kun en identitetsformular ("Found your club"). Den forklarer ikke kerne-loopet (sign → train → promote gennem 5 afdelinger → 11 seniorer + stadion → liga), selv om loopet er lang før første kamp. Det forklares først i `FirstSteps`, som ligger under folden. | `index.tsx:221-229`; `FirstSteps.tsx` |
| U5 | Middel | Quick-chips i HUD'en dispatcher handlingen, selv når der ikke er råd (`can === false`). Den uaffordable chip bruger semitransparent hvid og ikke `unavailable`-tokenet, så farvereglen brydes. | `ui.tsx:92-98` |
| U6 | Middel | Fejl i butikken vises som grå `Muted`-tekst uden visuel vægt, og flere beskeder er tekniske og rettet mod udviklere ("…until the RevenueCat webhook is secured", "RevenueCat returned … instead of the configured … offering"). | `CashShop.tsx:101, 203, 534, 547`; `SponsorMessage.tsx:~246` |
| U7 | Middel | Teksten om offline-progression ("Offline income, costs and automatic recruitment count for up to 2 hours…") vises **altid** øverst på Club-fanen og skubber indhold ned. Den hører hjemme i "Welcome back"-kortet eller under "How it works". | `index.tsx:128` |
| U8 | Middel | `ErrorFallback` siger "Something went wrong / Please reload" uden at fortælle, at savet er intakt (det gør `Gate`). Der er kun én global `ErrorBoundary`, så en fejl i f.eks. `Grounds`-SVG'en vælter hele appen og ikke kun kortet. | `ErrorFallback.tsx:71-95`; `app/_layout.tsx:41-52` |
| U9 | Middel | Interstitial-annonce efter hver 2. seniorkamp med `matchMinutes: 5` giver en fuldskærmsannonce ca. hvert 10. minut i aktiv spilletid. Det er hyppigt for en idle-genre, hvor spilleren ofte bare kigger på. Pacingen (idle ≥ 4 s, efter banneret) er ellers gennemtænkt. | `adPolicy.ts:38-40`; `game/config.ts:51` |
| U10 | Lav | Talformatet er inkonsekvent (se Sammenfatning punkt 8). Små beløb viser cents, der flimrer hvert sekund i headeren. Over 1e12 bliver det "$1000.00B" (ingen T-suffiks). | `GameContext.tsx:340-347`; `engine.ts:654`; `index.tsx:202`; `Stadium.tsx:99` |
| U11 | Lav | Terminologien er inkonsekvent: "game cash" / "club cash" / "Club Cash" / "Club investments"; "Lockers" / "Locker room" / "Changing rooms"; "Kit" / "Kit & equipment"; "SoMe center" er dansk slang i ellers engelsk UI. | `business.tsx:15-37`; `GroundUpgrade.tsx:14-19`; `more.tsx:302`; `engine.ts:658` |
| U12 | Lav | Standenes niveau-visualisering har 8 søjler, så niveau > 8 kan ikke ses. | `Stadium.tsx:135-137` |
| U13 | Lav | `userInterfaceStyle: "automatic"`, men der findes kun en lys palet. I mørk tilstand bliver native-tabs og systemark mørke, mens indholdet er lyst. `BlurView tint="light"` er hardcodet. Paletten bør låses til `light`, eller der skal laves en mørk palet. | `app.json`; `hooks/useColors.ts`; `(tabs)/_layout.tsx:53` |
| U14 | Lav | Toast/banner placeres med en antaget tab bar-højde (`insets.bottom + 56`). Med `NativeTabs` (Liquid Glass, flydende tab bar) kan de overlappe. Det skal verificeres på iOS 26. | `ui.tsx:155`; `(tabs)/_layout.tsx:71-73` |
| U15 | Lav | `+not-found` bruger systemfont og standardstil ("Oops!", "Go to home screen!") og ikke appens visuelle sprog. Den kan dog ikke nås i praksis på native. | `app/+not-found.tsx` |

### D. Konsistens og visuel kvalitet (observationer)

- Visuelt sprog: "Floodlit Saturday"-paletten, Inter i 4 vægte, kort med 3 pt underkant og "pressed"-knapper, der sænker sig. Det er sammenhængende og har legetøjskarakter, som passer til genren.
- Farvereglen fra `ui-colors.md` følges i `Btn`, `GroundUpgrade` og `OfficePanel`. Undtagelserne er U3 (Sell ikke rød), U5 (chips) og `Stat` "Expenses", der altid er rød (`index.tsx:190`, `business.tsx:46`). Udgifter er ikke en advarsel, så rød er her en overreaktion i forhold til reglen.
- Mange inline styles (`style={{…}}` i JSX) i stedet for `StyleSheet`/tokens. Det gør typografien svær at holde ensartet: 18 forskellige fontstørrelser (9–40).
- Hardkodede farver uden om tokens: `'#FFF8ECB8'`, `'#9BE5AE'`, `'#FFA594'`, `'#ffffff1c'`, `'#0A1428'`, `'#7E1A14'`, `'#C99A12'` (`ui.tsx:82, 212`; `league.tsx:220, 305`; `Stadium.tsx:111`).

---

## Anbefalinger

### (a) Små, sikre rettelser (kan laves uden designbeslutning)

1. **`Btn`** (`ui.tsx:215`): tilføj `accessibilityRole="button"`, `accessibilityState={{ disabled: !!disabled }}`, `accessibilityLabel={sub ? \`${label}, ${sub}\` : label}` og `accessibilityHint={disabled ? reason : undefined}`. Giv `small` `minHeight: 44` (eller `hitSlop={{ top: 6, bottom: 6 }}`). Det løser A1, en del af A2 og A7 i ét hug.
2. **Toast** (`ui.tsx:178`): `accessibilityLiveRegion="polite"` på Android. På iOS kaldes `AccessibilityInfo.announceForAccessibility(m)` i `notify` (`GameContext.tsx:74`). Det samme gør sig gældende for kampbanneret.
3. **`Seg`** (`ui.tsx:235`): `accessibilityRole="tab"` (container `tablist`), `accessibilityState={{ selected: o === value }}` og `minHeight: 44`.
4. **`ClubForm`**: farveprikker får `accessibilityRole="radio"`, `accessibilityLabel` med farvenavn og `accessibilityState={{ selected }}`, størrelse 30 → 44 (eller `hitSlop={7}`). Crest-knapper får label og `selected`. `TextInput`s får `accessibilityLabel="Club name"` / `"Short name"`.
5. **`ReportRow`**, banner og `ErrorFallback`-knap: `accessibilityRole="button"`, label og `accessibilityState={{ expanded }}`. `Card`-titler får `accessibilityRole="header"`. `Grounds`-containeren får `accessible` med en egen, separat fokusérbar opsummering, så `CtlButton`s ikke skjules.
6. **Kontrast** (ændrer kun tekstbrug, ikke paletten):
   - Brug `destructive #B3261E` (6,32:1) i stedet for `alert` til **tekst** på lyse flader. `alert` kan blive til kanter, prikker og flader.
   - Brug `positive #2E7F45` (4,79:1) i stedet for `turf` til tekst (`Stadium.tsx:48`).
   - Giv W-/L-chips og score-boksen `turfDark #2E7F45` / `destructive` som baggrund.
   - Fjern `opacity: 0.85` på `Btn`-sub når den er disabled, og erstat `opacity: 0.55` på milepæle/FirstSteps med `mutedForeground` + ikon.
   - Niveau-tal på Talent/Academy: brug chalk på Talent, navy på Academy, eller tilføj en kontur.
7. **Tap-mål**: HUD-pille `minHeight: 44`, FirstSteps-CTA `minHeight: 44`, `ReportRow` `minHeight: 44`.
8. **Ydeevne, billigt**:
   - Wrap `Grounds` i `React.memo` med en sammenligner, der kun ser på visuelt relevante felter: pitch count, facilities, stadium, phase, og `playerCount` afrundet. Alternativt send kun et afledt "visual snapshot" (beregnet med `useMemo` i `index.tsx`) i stedet for hele `game`.
   - Brug `freezeOnBlur: true` i `Tabs` `screenOptions` (react-native-screens), så skjulte faner ikke re-renderer pr. tick.
   - Memoisér `suggestions(game)` på en billig nøgle, eller beregn den kun i én `Hud`.
9. **Squad**: render handlingskortet for den valgte spiller **inline under rækken** (eller i et bottom sheet). Sorter efter et stabilt kriterium (niveau, derefter id), og frys rækkefølgen, mens en spiller er valgt.
10. **Bekræftelse** (`Alert.alert`, samme mønster som `more.tsx:120`) på Sell/Release, Let one go og Reduce one. Giv Sell `kind="danger"`.
11. **Talformat**: lav én `formatNumber`/`money` med tusindtalsseparator (`toLocaleString`), ingen cents over $10, T-/Qa-suffikser, og send alle `String(fans)`/`attendance` og `engine.ts:654` igennem den.
12. **Tekster**: flyt den permanente offline-note (`index.tsx:128`) ind i "Welcome back"/"How it works". Omskriv tekniske fejl i `CashShop` til brugersprog, og log detaljen til konsollen. Tilføj "Your save is safe" i `ErrorFallback`. Lås `userInterfaceStyle` til `"light"`, indtil der findes en mørk palet.
13. **Quick-chips**: brug `c.unavailable`/`unavailableForeground` når `!can`, og vis `reason` via `notify` i stedet for at dispatche.

### (b) Større designændringer (kræver ejerens godkendelse)

1. **Ny opdeling af Club-fanen**: et kompakt "næste skridt"-panel (aktuel FirstSteps-opgave + Sign/Upgrade) øverst. Kortet skal være lavere (f.eks. 45 % af højden), eller der skal være en "tryk for at udforske"-fuldskærmstilstand, så siden kan scrolles frit. Det kræver en ny prioritering mellem kunst og handling.
2. **Opdelt state-arkitektur**: separate contexts (eller zustand/`useSyncExternalStore` med selectors) for statiske data (klub, config), langsomt skiftende data (faciliteter, spillere) og tick-data (cash, timer). Kun HUD og ticker skal opdateres pr. sekund. Det er den egentlige løsning på P1–P3.
3. **Virtualiseret spillerliste** (`FlatList`/FlashList) med filtre (klar til oprykning, veteraner, hold) og en grupperet "Team view". Det er nødvendigt, når afdelinger når hundredvis af spillere.
4. **Onboarding-flow**: 3–4 korte coach-marks eller en "første 5 minutter"-tutorial, der viser loopet (sign → train → promote → liga) og peger på kortet, HUD og faner. Identitetsformularen kan beholdes som trin 1.
5. **Annoncefrekvens**: overvej mindst 1 interstitial pr. 3–4 kampe eller en tidsbaseret cap (f.eks. ≥ 15 min), og ingen interstitials i den første session. Det er en forretningsbeslutning.
6. **Dynamic Type-strategi**: definér typografi-tokens (f.eks. `caption 12 / body 15 / title 20`) med min. 12 pt, lad tabeller og ringe vokse med `PixelRatio.getFontScale()`, og test ved AX1–AX3. Overvej `maxFontSizeMultiplier` ≈ 1,6 på kompakte HUD-elementer.
7. **Farveblind-sikker afdelingskodning**: tilføj forbogstav eller ikon (C/Y/T/A/S) til `DEPT_COLORS`-prikker og -badges, og justér gul/orange til en ikke-tekst-kontrast ≥ 3:1 mod creme.
8. **Lokalisering**: UI'et er på engelsk, mens udvikleren og bundle-id'et er danske. Beslut sprogstrategi (kun engelsk, eller i18n med da/en) og konsolidér terminologien (game cash vs. Club Cash osv.).
9. **Mørk tilstand**: design en mørk palet ("night match"), eller lås til lys som beskrevet i (a)12.

---

## Filer fra denne review

- `CLAUDE_REVIEW/04-ux-ui.md` (denne rapport)
- `CLAUDE_REVIEW/simulations/ux-contrast.js` (kontrastberegning, kørt)
- `CLAUDE_REVIEW/simulations/ux-screenshot.js` (statisk server + Playwright-screenshots af web-eksporten, kørt)
- `CLAUDE_REVIEW/screenshots/web-landing-index.png`, `CLAUDE_REVIEW/screenshots/web-landing-squad.png`
- Web-eksporten ligger uden for repoet i `/var/tmp/fci-web`.
