# TF-A: ejerens 6 iPhone-observationer, undersøgt

Dato 6.12.2026. Undersøgelsen er read-only. Der er ikke ændret eller committet kode, kun denne rapport og billedmappen.

- **TF-A** = `77794eb`, profil `tf-a` (21 flag).
- **TF-B-kandidat** = `origin/claude/next-integration` @ `b941a1a`.
- **Linjenumre** henviser til `b941a1a`, medmindre andet er angivet.

**Metode.** Jeg lavede tre web-exports (`expo export --platform web`) i en midlertidig worktree:

- TF-A med tf-a-flag;
- TF-B med tf-a-flag;
- TF-B med alle flag OFF (= RC 1.2.0-adfærd).

Hver export blev vist i Chromium (Playwright) ved 390×844 @2x og ved 375×812, med test-saves fra `testtools/fixtures`: early-10min, mid-10h og late-1000h. Som i produktreviewet flyttede jeg `app/_layout.web.tsx` midlertidigt væk, og den er lagt tilbage igen.

**Begrænsning.** Web bruger faste værdier: top-inset 67, bund 84 og en klassisk opak tab-bar. Statusbar, safe-area-insets og iOS 26's native liquid-glass tab-bar (`NativeTabs`, `app/(tabs)/_layout.tsx:73`) kan ikke ses på web. Punkt 3, 4 og 5 er derfor delvist **udledt af koden** og ikke set på device.

Billeder ligger i `tfa-observationer-billeder/`.

## Oversigt

| # | Årsag (kort) | Flag? / også med alle flag OFF? | Rettet i TF-B? | Mindste fix | Str. | Risiko | Ejerbeslutning? |
|---|---|---|---|---|---|---|---|
| 1 | Liga-heroen i `DepartmentLeague` viser alle ladder-hold som store kort og kan ikke foldes sammen | Ingen flag; ja, også RC | Nej | Gør hero-kortets holdgitter sammenfoldeligt, lukket som standard | S | Lav | **Ja** (lukket som standard er et designvalg) |
| 2 | Hårdkodede vejpolygoner går ud over land-planet; parkering vokser ind over vejen og kanten | Ingen flag; ja, også RC | Nej (D3 rører kun labels) | Klip vejene ved land-kanten (2 tal), lad bilerne starte ved kanten, begræns parkeringsdybden | S | Lav | Nej (kun hvis vejen bevidst skal "komme udefra") |
| 3 | Ingen `StatusBar`-styling nogen steder; iOS bruger mørk tekst i light mode oven på navy header | Ingen flag; ja, også RC | Nej | `<StatusBar style="light" />` (expo-status-bar er allerede en dependency) i `app/_layout.tsx` | S | Lav | Nej |
| 4 | Dockens bund-padding er `insets.bottom + 56 + 12` = 102 pt mod en tab-bar på ca. 83 pt. TF-A viser også en tom, umærket progress-bar under "Sign a player" | `club.stadiumCard` (docken findes kun i V2); med flag OFF er der ingen dock | Delvist: `14edbcc` skjuler/mærker baren, men paddingen er uændret | Brug den faktiske tab-bar-højde (49) og en lille margin i stedet for 56+12, kun for docken | S | Mellem (skal måles på device med både native og klassisk tab-bar) | Nej |
| 5 | Ingen overlap fundet: scroll-indholdet har `bottom + 40` = 142 pt bund-padding mod ca. 83 pt tab-bar | Ingen flag | – (ingen fejl) | Ingen. Evt. tjek på device, at sidste række går fri | – | – | Nej |
| 6 | Klubnavnet i HUD'en blev afkortet i TF-A. Spillernavne afkortes i HUD-chips ("Train Valdemar Tho…"), og holdnavne afkortes i tabel-segmenter og tabeller | Klubnavn: Part A-headerflag. Chips og segmenter: ingen flag | Klubnavn: **ja** (`9dd5661`). Chips og holdnavne: nej | Chip: 2 linjer eller kun efternavn. Segment: kort label (A/B/C) | S | Lav | Let (labelvalg) |

## 1. Den blå Youth League-boks på Squad

**Hvad det er.** Boksen er hero-kortet i `components/DepartmentLeague.tsx:38-75`. Det er et navy `Card` (`c.secondary` `#14213D`) med:

- en overskrift: liga · format · sæson, "8 teams · 79 players" og "Round x of y";
- ét stort, trykbart kort pr. ladder-hold (A/B/C …) i `ladder.map(...)` på linje 52-73. Hvert kort har `minHeight: 56` og 4 tekstlinjer.

Kortet vises på alle ungdomsafdelinger: `app/(tabs)/squad.tsx:200`. Med mid-10h-saven fylder det ca. 430 pt af 844 (billede 01), og det vokser med antallet af hold. Selve holdlisten er Squad-sidens vigtigste indhold, og den starter først omkring 3 skærmhøjder nede.

**Flag.** Der er ingen flag. Kortet er det samme med alle flag OFF; jeg har set det i flag-OFF-exporten, og filen findes uændret i RC 1.2.0 (`390eac2`).

**TF-B.** `DepartmentLeague.tsx` er ikke ændret mellem `77794eb` og `b941a1a`.

**Mindste fix (display).** Gør overskriftsrækken (linje 39-50) til en `Pressable` med `accessibilityState={{ expanded }}` og "Show/Hide". Det er samme mønster som Development League-sektionen i samme fil på linje 116-123 (`devOpen`). Holdgitteret (linje 51-74) rendres kun, når kortet er åbent.

- Sammenfoldet viser kortet stadig liga, format, sæson og "8 teams · 79 players". Man kunne også tilføje en kompakt linje med placeringer, fx "A 5th · B 5th · C 4th".
- Walkover-advarsler og ligatabellen ligger uden for boksen og bliver ikke påvirket.

**Størrelse og risiko.** S, lav risiko.

**Ejeren skal beslutte:**

- om kortet skal være lukket som standard;
- om tilstanden skal huskes (pr. session/afdeling eller gemt);
- om ændringen skal bag et nyt flag, så den kan slås fra (så bliver den M).

## 2. Veje og parkering uden for grunden på Club Grounds

Land-planet tegnes med `quad(-20, DISTRICT_TOP, landW, landD)` (`components/Grounds.tsx:608`, størrelse fra linje 581). Ved én række baner betyder det x ∈ [-20, -20+landW] og y ∈ [-18, 20]. Flere elementer ligger uden for:

- **Mørk adgangsvej** `quad(-27, 19, 26, 1.6)` (`Grounds.tsx:618`). Den starter ved x = -27, altså 7 enheder vest for land-kanten, og stikker ud i himlen. På kortet ses den som en mørk stribe til venstre (billede 02). De ankommende biler starter også udenfor (`x0={-26}`, linje 543).
- **Lys gangsti** `quad(-2.6, -1, 1.4, landD - 8)` (`Grounds.tsx:617`). Den slutter ved y = landD - 9, mens land-kanten ligger ved y = landD - 18. Stien går altid 9 enheder ud over sydkanten og ses som en beige "pind" nederst til venstre i alle saves.
- **Parkering** `SERVICE_PLOTS` parking ved y = 15, d = 3 (`game/grounds.ts:89`). Dybden vokser med `log2(lv+1)*0.8` (`Grounds.tsx:500`; `sp.d += …`). Fra ca. niveau 2 ligger pladsen oven på adgangsvejen (y = 19). Ved én række baner går den ud over sydkanten (y = 20) fra ca. niveau 5. Med flere rækker flytter kanten længere ud.
- **Mindre tilfælde.** Office-pladsen `quad(-19, -17.4, 30, 7.6)` (linje 612) og HQ-plottet (x 4.4–9.4) går ud over østkanten x = 9, når klubben kun har 1 bane. Det er sjældent.

**Flag.** Der er ingen flag. Linjerne er identiske i RC 1.2.0 (`390eac2`, Grounds.tsx:579-580).

**TF-B.** Ikke rettet. Diffet i `Grounds.tsx` (D3, `14edbcc` og `594f0ba`) rører kun labels: floor og clamping.

**Mindste fix (display, ren SVG).**

- Adgangsvejen: `quad(-20, 19, 19, 1.6)`.
- Gangstien: `quad(-2.6, -1, 1.4, landD - 17)`.
- Arriver: `x0 = -20`.
- Parkeringsdybden begrænses, så `sp.y + sp.d ≤ 19` (op ad vejen). Alternativt flyttes vejen.

Et alternativ er en `ClipPath` med land-polygonen omkring vejlagene.

**Størrelse og risiko.** S, lav risiko. Hit-arealet for parking følger `sp.d`, så det skal tjekkes, at tap stadig rammer.

**Ejerbeslutning.** Kun hvis vejen bevidst skal se ud, som om den kommer udefra.

## 3. Statusbarens kontrast

Appen sætter aldrig statusbar-stilen. Der er ingen `StatusBar` fra expo-status-bar eller react-native i `app/` eller `components/`, selv om `expo-status-bar` står i `package.json:38`. `app.json` har heller ingen `UIStatusBarStyle`.

Alle skærme har navy top:

- `Screen`-headeren `components/ui.tsx:522/541` (`backgroundColor: c.secondary` = `#14213D`, `paddingTop: top + 6`);
- stack-headerne i `settings.tsx:18`, `stadium.tsx:31` og `team/[id].tsx:35`.

`app.json:10` har `"userInterfaceStyle": "automatic"`, og paletten er kun light (`constants/colors.ts`). Derfor bruger iOS sin standardstil: **mørk tekst i light mode**. Det giver sort ur og batteri på navy, ca. 1,3:1 i kontrast. I dark mode bliver teksten hvid, og så er der ikke noget problem.

**Udledt, ikke set.** Web har ingen statusbar.

**Flag.** Der er ingen flag. Det samme gælder med alle flag OFF og i RC 1.2.0.

**TF-B.** Ikke rettet; der er stadig ingen `StatusBar` i `b941a1a`.

**Mindste fix.** Indsæt `import { StatusBar } from 'expo-status-bar'` og `<StatusBar style="light" />` én gang i `app/_layout.tsx` (RootLayout). Det er ren JS og kræver ingen ny native dependency. Valgfrit kan `ios.infoPlist.UIStatusBarStyle = UIStatusBarStyleLightContent` tilføjes for splash, men det kræver et nyt build.

Onboarding-arket (`pageSheet`, creme) dækker ikke statusbaren på iPhone, så det er ikke et problem.

**Størrelse og risiko.** S, lav risiko. Der kræves ingen ejerbeslutning.

## 4. Ubrugt plads under knapperne på Club

Med `club.stadiumCard` ON (i tf-a) bruger Club `ClubScreenV2` med en fast dock: "Sign a player" og "Upgrade" (`components/club/ClubScreenV2.tsx:79-97`).

**Dockens padding.** `Screen` giver docken `paddingBottom: bottom` (`components/ui.tsx:567`), hvor `bottom = insets.bottom + 56 + 12` (`ui.tsx:472`). På en iPhone med home indicator er det 34 + 68 = **102 pt**. Den klassiske tab-bar er 49 + 34 = **83 pt**. Det efterlader ca. 19 pt tom creme-flade med kant mellem knapperne og tab-baren.

**På iOS 26.** Her bruges native liquid-glass tab-bar (`NativeTabs`, `_layout.tsx:73`). Den er en flydende kapsel og visuelt lavere end 83 pt, så båndet bliver sandsynligvis større. **Det er udledt og ikke målt.**

**Den tomme bar i TF-A.** Under "Sign a player" står `RecruitProgress` uden label (`77794eb`: `{auto ? <RecruitProgress /> : null}`), også når truppen er fuld. Ved fuld kapacitet er den en tom grå streg, som læses som tom plads (billede 04-club-dock-tfa).

**Flag.** Problemet afhænger af `club.stadiumCard`. Docken findes kun der (`components/dockLayout.ts:1-3`). Med alle flag OFF ligger knapperne i scroll-indholdet, og der er ingen fast tom flade.

**TF-B.** Delvist rettet. `14edbcc` ("D3: … label the auto-signing bar") viser kun baren, når `auto && !full`, og mærker den "Auto-signing" (`ClubScreenV2.tsx:85-91`). Dockens padding (`ui.tsx:472/567`) er uændret, så båndet under knapperne er der stadig.

**Mindste fix.** Brug en dock-specifik bund i `dockLayout.ts`/`Screen`, kun når `dock !== undefined`: `insets.bottom + 49 + 6` i stedet for `+ 56 + 12`. Andre skærme bevarer RC-layoutet.

**Størrelse og risiko.** S. Risikoen er mellem: er tab-baren højere end antaget, kommer knapperne ind under den. Det skal måles på device med både iOS 26 (native tabs) og iOS 18 eller ældre (klassisk). Der kræves ingen ejerbeslutning.

## 5. Overlapper tab-baren indholdet på Squad?

**Nej, ikke ved scroll-slut.** Uden dock giver `Screen` scroll-indholdet `paddingBottom: bottom + 40` (`ui.tsx:561`). På iOS er det 34 + 56 + 12 + 40 = 142 pt mod ca. 83 pt tab-bar. Den sidste spillerrække går altså fri med ca. 59 pt. På web er det set direkte (billede 05).

Native tabs giver kun automatisk content-inset til den første ScrollView i "first descendant chain". Det sker i `react-native-screens` `RNSScrollViewFinder.mm` via `RNSTabsScreenComponentView.mm:166-170`. Hos os er det første barn headeren og ikke ScrollView'en, så der kommer ingen dobbelt inset og intet overlap. Under scroll glider indholdet ind under den gennemsigtige tab-bar; det er iOS-design.

**Flag.** Der er ingen flag. Det samme gælder i RC.

**TF-B.** Ingen ændring nødvendig.

**Fix.** Ingen; tjek blot på device. Hvis ejeren har set overlap, er det sandsynligvis match-banneret eller toasten (`MatchBanner bottom={bannerAt}`, `ui.tsx:571`). De ligger bevidst over indholdet og forsvinder af sig selv.

## 6. Afkortede navne

- **Klubnavnet i HUD'en (TF-A).** Med tf-a-flag blev det afkortet: "Testbridge R…" og kicker "CLUB GROUNDS · …" (billede 04-club-dock-tfa, `77794eb` ui.tsx `numberOfLines={1}`). Med flag OFF vises hele navnet. **Rettet i TF-B** af `9dd5661` ("D1: header identity fits instead of truncating"): `components/headerFit.ts` plus `ui.tsx:495-528` skrumper teksten, bryder den over 2 linjer eller stabler den. Billede 04-club-dock-tfb viser "Testbridge Rovers" på 2 linjer.
- **Spillernavne i HUD'ens quick-action-chips.** "Train Valdemar Tho…" (`ui.tsx:250`, `numberOfLines={1}`, set med early-10min). Det sker uden flag og også i RC. Ikke rettet i TF-B. *Fix:* `numberOfLines={2}`, eller label `Train ${efternavn}`. S, lav risiko.
- **Spillernavne i Squad-listen.** De afkortes ikke i de testede saves: `squad.tsx:59` har `numberOfLines={2}`. Lange navne som "Felipe Rodríguez Medina" brydes over 2 linjer, fordi HOMEGROWN-badget og flaget tager ca. 120 pt. Ved stor Dynamic Type eller på 320 pt-skærme kan 3-ordsnavne blive afkortet efter 2 linjer (udledt). *Fix, hvis ønsket:* flyt HOMEGROWN-badget ned på detaljelinjen. S.
- **Holdnavne.** I tabel-segmentet på Squad afkortes de: "Frostwick Beac…", "Meadowcross …" (`DepartmentLeague.tsx:86` → `Seg`, `ui.tsx:663`, `numberOfLines={1}`). Det sker også i ligatabeller (`components/league.tsx:223`) og TeamOverview (`TeamOverview.tsx:109`). Ingen flag, og ikke rettet i TF-B. *Fix:* brug slot-bogstavet (A/B/C) som segment-label. Det fulde navn står allerede i tabellen og heroen. S, lav risiko. Ejeren skal godkende labelvalget.

## Hvad TF-B ændrer i forhold til observationerne

`git diff 77794eb b941a1a -- artifacts/club-empire` (30 filer). Relevante ændringer:

- `9dd5661`: D1 header-fit. Løser klubnavnet i punkt 6.
- `14edbcc` og `594f0ba`: D3 labels på kortet og auto-sign-baren. Løser punkt 4 delvist, punkt 2 ikke.

Season banner, shop-tekster og kalender-fix berører ingen af de 6 observationer.
