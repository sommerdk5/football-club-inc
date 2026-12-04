# 05 · Visuelt design (next-gen): fra smukt anlæg til levende, personlig klub

Rolle: visuel design-specialist. Status: **kun design**. Der er ingen kodeændringer, ingen commits og ingen køb.
Bygger på (og gentager ikke): `claude/visual-research` (`CLAUDE_REVIEW/visual/05-sammenligning.md`: ejeren valgte retning A, bygget som A-lean med C's teksturer og detaljer) og `claude/visual-grounds` (V0 Skia-spike + A+C-spritekatalog og V2's organiske layout i `CLAUDE_REVIEW/visual-grounds/v2/01–03`). Begge er kun læst.

Mærkning: **Gennemført (kodeanalyse)** = verificeret i koden på RC-head. **Antagelse** = ikke målt eller verificeret. **Anbefaling** = mit forslag.

---

## 1. Status og fund

### 1.1 Hvad V2 allerede løser (gentages ikke)
Det er V2's design, og det er godt. Forslagene herunder lægger sig *oven på* det:
- Layout = f(spiltilstand), faste ankre, "alt købt er synligt" (83/83 OK).
- Distrikterne: klubhus-kvarter, campus, akademi, stadionkerne, fan street, transport, kontorpark og grønt bælte.
- Hverdag/kampdag via `groundsState()`.
- Klubidentitet med port, malet mærke, K/P/S-genfarvning og logo kun 4 steder.
- LOD i tre zoom-trin, frame-tids-regulator (klasse A/B/C), distrikts-Pictures, reduce motion og et hukommelsesloft på 40 MB. Alle tal er estimater; ingen er målt på iPhone endnu.

Mit bidrag er at gøre **next-gen-features** (pokal, internationale aftener, trofæer, legender, transfers, historik, sæson/vejr og fankultur) synlige i samme system. Hvert element skal følge V2's regel: *afledt af reel tilstand, fast anker, ingen falske bygninger*.

### 1.2 Fund i koden, der styrer designet
- **Gennemført (kodeanalyse):** Klubidentiteten er i dag `club: { name, shortName, primary, secondary, crest }` (`game/engine.ts:56`). Der er kun 3 crest-former (`CRESTS = ['shield','round','diamond']`, `components/ClubForm.tsx:13`), og crest tegnes som vektor (`ClubBrand.tsx`). Der findes ingen kit-mønstre, intet stadionnavn og ingen emblem-ikoner. Identiteten er altså tynd: alle klubber ligner hinanden bortset fra to farver.
- **Gennemført (kodeanalyse):** Data til trofæer og historik findes allerede og gemmes permanent:
  - `LeagueArchive.tro: Trophy[]` (`[teamId, kind, dept, division, count, firstSeason, lastSeason]`) og `best` pr. afdeling (`game/league/types.ts:135–148`).
  - `Records` med bigWin, winStreak, seasonPts, `scorer` m.fl. (`types.ts:119–131`).
  - Spillerkarrierer i `game/league/careers.ts` (`isHomegrown`, `careerTotals`, `seasonTopScorer`).

  Trofærum, historievæg og legender kan derfor bygges **uden nye save-felter** for liga-delen. Pokal og internationale titler kræver nye felter. Det ejer game design/arkitektur, ikke mig.
- **Gennemført (kodeanalyse):** Kampdag varer kort: `phase` er `arriving` de sidste 30 s før kampen og `matchday` kun 12 s efter rapporten (`game/grounds.ts:191–200`). V2's kampdagsbillede ses altså kun i få sekunder pr. kamp. Det er godt for performance, men for kort til et "screenshot-øjeblik". Det påvirker forslag 2 og 7.
- **Gennemført (kodeanalyse):** `ART_LICENSE.md` kræver original kunst, og crest, navn og skilte skal altid tegnes i kode. V0-kataloget er 100 % egen kode-genereret kunst (487 filer, 3,25 MB WebP). Kenney CC0-prøver ligger i `visual/assets-samples`, men blev bevidst fravalgt for at holde én stil.
- **Gennemført (kodeanalyse):** Appen har allerede `@shopify/react-native-skia` på `claude/visual-grounds` (ikke på RC). `makeImageSnapshot` er derfor tilgængelig til screenshots uden ny afhængighed. Til deling skal der bruges `expo-sharing` eller RN `Share` (gratis og open source; ikke installeret i dag).
- **Antagelse:** Ingen af V2's performance-tal er målt på enhed. Alle mine budgetter nedenfor er *andele af V2's estimerede budget* og skal kalibreres med `IPHONE-TEST.md`.

### 1.3 Designprincip for next-gen-visuals
> **Hver ny feature får præcis ét "hjem" på kortet, én UI-skærm og ét delbart øjeblik. Intet mere.**

Det beskytter mod kortrod (se udfordring 3.1) og holder "Kompleksitet bagved. Simplicitet foran."

---

## 2. Forslag

Skala: Spillerværdi 1–5 · Udviklingstid S (< 4 agent-t) / M (4–10) / L (10–25) / XL (> 25) · Risiko · Indtjening 1–5.
**Pris:** alt nedenfor er **gratis/egenproduceret** (kodegenereret kunst, open source-biblioteker med MIT/BSD-licens). Intet kræver køb. Afsnit 2.9 viser, hvad der *ville* kræve køb og er fravalgt.

### Forslag 1 · Klubbens hukommelse på kortet: trofæskab → museum, historievæg og legendestatuer
**Anbefaling.** Gør `archive` synligt i kernen, så historikken bliver noget man *går forbi*, ikke kun en liste.

| Element | Hjem på kortet (V2-anker) | Afledt af | Vækst |
|---|---|---|---|
| **Trofæskab** | vindue i klubhusets facade (kerne, 0.5/0.4): guld-glimt pr. trofæ | `archive.tro.length` | 1–5 trofæer: skab i klubhuset. ≥ 6: separat **Club Museum** på nyt kerneanker øst for porten (ca. 3×2) med tier-sprites 1/3/6/12 efter samlet trofætal |
| **Stjerner over crest** | port, forplads-mærke, HQ | antal ligatitler i bedste division (`kind=0, division=1`) | maks. 5 stjerner, derefter tal ("★×7") |
| **Historievæg** | langs concourse-ringens nordside (stadion) eller langs Club Road før stadion | én plade pr. afsluttet sæson (`archive.seasons`) | LOD nær: tekst ("S7 · 2nd · Div 3"). LOD mellem: farvet plade (guld = titel, sølv = oprykning). Oversigt: ingenting |
| **Legendestatue** | forpladsen, op til 3 sokler i en halvbue | karriere med flest seniormål/kampe, `isHomegrown` prioriteres | ny statue kun ved ny rekord. Navn på sokkel som vektortekst |

- **UI:** ny fane-sektion "Club history" (More → History), alternativt på League-skærmen:
  - trofæhylde med 3D-agtige pokaler i klubfarve (vektor/Skia),
  - tidslinje over sæsoner,
  - rekordtavle,
  - "Hall of Fame" med 3–10 legender.
  
  Tryk på museum eller statue på kortet åbner samme skærm (genbrug af `targets[]`).
- Spillerværdi **5** · Tid **M** (data findes; kunst: pokal-, statue- og plade-sprites + museum i 4 tiers ≈ 3–4 t) · Risiko **lav** · Indtjening **2** (indirekte: retention og deling).
- Principtjek: ✓ nemt (passivt), ✓ dybde i rekordjagt, ✓ intet betalt.

### Forslag 2 · Kampdagens fire stemninger: liga, pokal, derby og international aften
**Anbefaling.** V2 har én kampdag. Next-gen-kampe skal kunne *ses* forskellige, men via **præsets** (parametre) og ikke via nye scener.

| Præset | Lys / palet | Flag og bannere | Crowd | Særligt |
|---|---|---|---|---|
| Liga (V2) | dag | klubflag | 70/30 P/S, 12 % ude | – |
| **Pokal** | dag, let varmere | vimpelrækker i pokalens farve (sølv/blå) + "CUP"-banner på storskærm | ude-sektion 20 % | pokalen står på et podie på forpladsen i ugen op til finalen |
| **Derby** | dag | rivalens farve i ude-hjørnet, dobbelt flagrække | ude 25 % i rivalfarve | tifo på nordtribunen (se 5) |
| **International aften** | **skumring**: farvematrix-tint på distrikts-Pictures (−30 % lys, blå skygge), tændte master og glød | europæiske landeflag (stribe-vektor, intet varemærke) | ude-sektion i modstanderens kitfarve | lyskegler fra master, storskærm-glød, bus fra "airport road" |

- **Teknik:**
  - Skumring er **én `ColorMatrix` på lag 1–2** og ikke nye sprites. Det svarer til samme genoptag-regel som paletskift (V2 §4).
  - Glød fra master er eksisterende tændte sprites + én additiv radialgradient pr. mast. Der er 4–8 master.
- **Kampdagens varighed:** Ved pokal- og internationale kampe forlænges *den visuelle* fase:
  - `arriving` starter 60 s før,
  - `matchday` varer 20 s efter.

  Det er ren visning uden økonomieffekt. **Antagelse:** de 12 s i dag er for korte til at spilleren når at se det.
- Spillerværdi **4** · Tid **M** (præsets + matrix + 3 flagsæt ≈ 4–6 t) · Risiko **mid** (skumringsmatrix må ikke gøre UI-kontrast dårlig, og WCAG-tekst ligger i UI-laget, ikke i kortet) · Indtjening **2**.

### Forslag 3 · Transferankomst og "ny spiller"-øjeblik
**Anbefaling.** Når transfermarkedet kommer (game design/innovation 10 §2), skal en ny stjerne *ankomme*:
1. En taxa eller klubbil kører ad Club Road til porten.
2. Én figur i spillerens nationalitetsfarve (der findes allerede `PlayerNationality.tsx`) går til klubhuset.
3. Der vises et "flash" ved porten, og et kort "Welcome, [Name]!" glider ind nederst.

- Kun for spillere over en vis rating eller pris (maks. ca. 1 pr. 10 min). Signeringer af akademispillere giver kun den eksisterende toast.
- Ingen save-felter: afledes af "spiller-id > sidst sete id" i hukommelsen.
- **Delbart:** "Signing card" (forslag 7) med crest, spillerens trøje med nummer og nøgletal.
- Spillerværdi **4** · Tid **S** (bilsti + figur findes i atlas; kort i UI) · Risiko **lav** · Indtjening **2**.

### Forslag 4 · Sæson, vejr og døgn (deterministisk, billigt)
**Anbefaling.** Gør året synligt uden at koste fps.

- **Årstid fra spillets kalender** (`ls.cal.round / rounds`):
  - forår (blomstrende træer, som allerede findes som sprite),
  - sommer,
  - efterår (træ-tint mod okker + blade-prikker på stier),
  - vinter-pause (rimfrost: lys tint på græs, hvid kant på tage via en "sne-maske" bagt i samme K/P/S-pipeline).

  Da layoutet er deterministisk, er årstid bare endnu en paletparameter.
- **Vejr:** regn eller sne som **ét partikel-lag** i Atlas: maks. 150 partikler i klasse B, 0 i C og 0 ved reduce motion (så kun tint). Vejret vælges deterministisk pr. kampdag (`hash(seed, md)`) og påvirker **ikke** økonomien. Det er ren stemning. Senere kan game design vælge at lade regn påvirke tilskuere, men det er en balanceopgave og ikke en visuel.
- **Døgn:** der er ingen rigtig dag/nat-cyklus (det ville betyde et konstant genoptag). Der er kun to tilstande: dag og aften (internationale kampe og evt. sidste kampdag i sæsonen).
- **Lokale højtider (valgfrit):** lyskæder på klubhuset i december ud fra *enhedens* dato. De er rent kosmetiske og kan slås fra.
- Spillerværdi **3** · Tid **M** (≈ 5–7 t) · Risiko **mid** (performance ved partikler; skal måles) · Indtjening **1**.

### Forslag 5 · Fankultur der vokser med fans
**Anbefaling.** Fans er en af spillets kernevalutaer, men de er usynlige uden for kampdag. Tærsklerne er relative til den bedste division, og fortolkningen ligger hos game design.

| Fan-trin | Synligt |
|---|---|
| 1 | klubhalstørklæder på gående figurer (1 px-stribe i P/S) |
| 2 | **Supporters' pub** ved fan street (nyt anker syd for `staff`); hverdag: 3–6 figurer udenfor |
| 3 | bannere hænger *permanent* på nordtribunen (antal = log(fans)) |
| 4 | **Tifo** ved derby/finale/international: nordtribunens `-md`-sprite får et overlay med crest i P/S (vektor-mosaik, 1 Picture) |
| 5 | fan-vægmaleri på klubhusets gavl (crest + stiftelsesår) |

- Kobles til **fan-identitet i UI**: et lille "Supporters"-kort med fanklubnavn (autogenereret: "[Town] Ultras", "The [Nickname] Army") og fanstemning (😊 → 🔥 som ikon, ikke emoji i kort-UI).
- Spillerværdi **4** · Tid **M** · Risiko **lav** · Indtjening **2**.
- Principtjek: ✓ belønner at bygge klubben og ikke kun at vinde.

### Forslag 6 · Personlig klub: crest-, kit- og stadionnavn-editor
**Anbefaling.** Det er det billigste værktøj til personlig tilknytning, og det er alt sammen vektor, så det er gratis at producere.

- **Crest:**
  - 6 former (de 3 nuværende + castle, hexagon, roundel),
  - × 8 felt-mønstre (delt, kvarteret, skrå, chevron, striber, kors, ring, ensfarvet),
  - × 16 emblemer (bold, egetræ, løve, ørn, anker, tårn, stjerne, krone, ræv, ulv, bølge, bjerg, hammer, nøgle, hjerte, lyn), tegnet som egne SVG-paths,
  - + stiftelsesår.

  Det giver 768 kombinationer + farver. Ingen ligner rigtige klubber, og der tilbydes ikke frit upload (varemærke- og moderationsrisiko).
- **Kit:** mønster (ensfarvet, striber, hoops, halves, sash, pinstripe) × krave × ærmefarve. Hjemme- og udebanetrøje. Kittet bruges på figurer på banerne (atlas-figurerne har allerede en P/S-maske), i "Signing card" og på storskærmen.
- **Stadionnavn:**
  - Fritekst, maks. 24 tegn, med lokal blokliste.
  - Standardnavn er "[Town] Park".
  - Vises på buen/facaden (vektortekst, LOD nær), i kamprapport og ved international aften ("Welcome to …").
  - **Navngivningsret** kan senere blive en sponsor-mekanik (game design/økonomi), men kun fiktive sponsorer.
- **Vejnavne:** Club Road kan omdøbes til fx "[Legend] Avenue", når en legende opstår (forslag 1).
- **Monetisering (Anbefaling, skal godkendes af monetization-rollen):** Grundeditoren er gratis. Eventuelt kan et lille sæt "premium-kitmønstre" og "guld-crest-ramme" sælges for Club Cash. Det er rent kosmetisk ✓ og ikke pay-to-win. **Antagelse:** kosmetik konverterer svagt i idle-tycoons, så indtjeningen er moderat.
- Spillerværdi **5** · Tid **M** (editor-UI ≈ 4 t, crest-paths ≈ 3 t, kit-maske i atlas ≈ 2 t; validering i `engine.ts:819/1073` skal udvides med save-migration, som arkitektur ejer) · Risiko **lav–mid** (save-felter, tekstmoderation) · Indtjening **3**.

### Forslag 7 · Delbare øjeblikke ("Photo moments") til organisk markedsføring
**Anbefaling.** Spillet har i dag ingen deleknap. Hvert stort øjeblik skal give et **færdigkomponeret 9:16-kort** (1080×1920), der kan deles med ét tryk via iOS-delearket.

| Øjeblik | Trigger (reel tilstand) | Motiv |
|---|---|---|
| "From field to stadium" | stadion købt; hver 25. bane | **før/efter**: render af den første gemte grund vs. nu (layoutfunktionen er deterministisk, så "før" genskabes fra et lille snapshot af tællere, som gemmes ved milepæle; ca. 40 bytes, ejes af arkitektur) |
| Oprykning / titel | ligaresultat | kampdagsbillede + crest + stjerne + "Season 7 · Champions" |
| International aften | første internationale kamp | skumringsbillede af stadion (forslag 2) |
| Ny legende / ny signing | forslag 1/3 | statue- eller trøjekort |
| Årsrapport ("Club Wrapped") | sæsonslut | 3–5 kort: mål, tilskuere, nye baner, rekorder |

- **Teknik:**
  - `canvasRef.makeImageSnapshot()` (Skia) af en offscreen-komposition. UI-ramme, crest og tekst tegnes i Skia, ikke via screenshot af appen.
  - Deles med `expo-sharing` / RN `Share`. Begge er gratis og kræver ingen konto.
  - Diskret wordmark "Football Club Inc." + App Store-tekst. **Intet tracking-link** (privatliv; App Store-rollen vurderer).
  - Fotomode: skjul HUD, fri kamera (pinch) og "tag billede" for avancerede spillere.
- **Marketing-pipeline (egen produktion, gratis):**
  - V2-mocken (`v2/mock/render.js` + Playwright + Chrome) kan allerede rendere deterministiske billeder fra fixtures.
  - Udvidet med kameraspor kan den give **App Store-screenshots** og **9:16-timelapse-videoer** ("10 min → 100 h") via ffmpeg (LGPL/GPL-værktøj, gratis; bruges kun lokalt til at producere video).
  - Det giver TikTok/Reels/Shorts-materiale uden at købe noget.
  - **Antagelse:** timelapse "fra mark til stadion" er det stærkeste organiske format for tycoon-genren.
- Spillerværdi **4** · Tid **M** (in-app) + **S** (marketing-pipeline) · Risiko **lav** · Indtjening **4** (organisk installation).
- Principtjek: ✓ ingen betaling.

### Forslag 8 · Performancebudget for next-gen-visuals på iPhone
**Anbefaling.** Alle next-gen-elementer skal ligge *inden for* V2's budget (60 fps-mål, worst ≤ 33 ms i 99 %, ≤ 40 MB Grounds). Fordeling (**Antagelse**, estimat; kalibreres med V0-spikens iPhone-test):

| Feature | Draw-kald ekstra | Figurer/partikler (klasse B) | GPU-hukommelse | Genoptag-trigger | Klasse C / reduce motion |
|---|---|---|---|---|---|
| Museum, statuer, historievæg | 0 (i distrikts-Picture) | 0 | +0,6 MB sprites | nyt trofæ/ny sæson | uændret |
| Stjerner, tifo, bannere | 0–1 | 0 | +0,3 MB | fan-trin, kamptype | tifo statisk |
| Skumring (international) | 0 (matrix på Picture) | – | 0 | kamptype ind/ud | uændret |
| Vejr | +1 Atlas | ≤ 150 (A: 300, C: 0) | +0,2 MB | kampdag | kun tint |
| Transferankomst | 0 (i eksisterende Atlas) | +2 | 0 | event | bil teleporterer, kort vises |
| Fankultur (pub, tørklæder) | 0 | inden for figurbudget | +0,4 MB | fan-trin | – |
| Photo-moment-render | offscreen, 1 gang | – | +16 MB **midlertidigt** (1080×1920 RGBA ≈ 8 MB × 2) | ved tryk | frigives straks |
| **Sum** | **≤ +2 kald/frame** | **≤ +150** | **≤ +1,5 MB vedvarende** | | |

Regler:
1. Intet next-gen-element må køre per-frame React-state (04-ux-ui P2 skal være løst først).
2. Sæson- og vejrtint er palettparametre. De genoptager aldrig under gestus.
3. Photo-render sker kun, når kortet er i ro, og maks. 1 ad gangen.
4. Ved `memoryWarning` springes vejr og tifo over før figurer.
5. Ny måling i `IPHONE-TEST.md`: "international aften + regn + 100 t + kampdag" som worst case.

- Spillerværdi **3** (indirekte) · Tid **S** (budget og måling) · Risiko **mid** · Indtjening **1**.

### 2.9 Gratis vs. købt (krav: ingen køb)

| Behov | Valgt (gratis/egen) | Fravalgt (kræver køb/licens) |
|---|---|---|
| Sprites (museum, statue, pub, pokal) | egen kodegenereret A+C-pipeline (V0 `tools/grounds-art`) | asset-butikker, illustratorer |
| Crest-emblemer, kitmønstre | egne SVG-paths | ikon-pakker med kommerciel licens, fonte med licens |
| Partikler, lys | Skia (MIT) | Spine, betalte Lottie-pakker |
| Deling | `expo-sharing` / RN `Share` (MIT) | Branch/AppsFlyer-deeplinks (konto/betaling) |
| Marketingvideo | Playwright + Chrome + ffmpeg (lokalt) | stock-musik, betalte editorer. **Antagelse:** musik tilføjes i TikTok/Instagram's egne biblioteker ved upload, uden licens i appen |
| CC0 (Kenney o.l.) | *gratis, men fravalgt* af stilhensyn (én stil) | – |

Konklusion: **0 kr. i køb.** Hele forslaget kan produceres med eksisterende pipeline og open source.

---

## 3. Udfordringer til andre roller og til roadmap

1. **Til game design/innovation (nye bygninger for hver feature):** Hvis pokal, museum, community, scoutingcenter, træningscenter osv. alle får egne bygninger, eksploderer V2's ankertabel, og kernen bliver rodet. Krav: **maks. 2 nye ankre pr. release**. Alt andet skal udtrykkes som *varianter* af eksisterende ankre: trofæskab i klubhuset før museum, pokal på forpladsen og ikke en "cup building". Hver ny nøgle skal ind i `check.json` ("alt købt er synligt") og i kollisionstesten.
2. **Til roadmap (rækkefølge):** Next-gen-visuals giver ingen mening på den nuværende SVG-Grounds. Den re-renderer hele scenen hvert sekund (04-ux-ui P2), og den visuelle research konkluderede, at SVG ikke kan bære mere liv. **V2 (25–36 agent-t) og en målt iPhone-baseline skal komme før** forslag 1–5. Ellers bygger vi kunst to gange. Forslag 6 (editor) og 7 (deling af UI-kort) kan dog komme før V2, fordi de mest er UI.
3. **Til monetization:** Fristelsen er at sælge "stadion-skins" eller "premium-vejr". Kosmetik må kun sælges, hvis det ikke dækker over *købt* progression, for "alt købt er synligt" er en kerneværdi. Et skin, der får et tier-1-stadion til at ligne tier 4, ødelægger læsbarheden og den sociale værdi af screenshots ("han har betalt sig til det"). Kun crest-rammer og kitmønstre bør være til salg.
4. **Til App Store/marketing:** Screenshots og video skal vise reelt gameplay. Skumring, tifo og museum må først bruges i App Store-materiale, når de er shippet. Stadionnavne og klubnavne, som brugerne frit vælger (fx rigtige klubber), kan dukke op i delte billeder. Vi bør ikke kunne holdes ansvarlige for varemærker, så crest må **aldrig** være upload, og blokliste og "fictional clubs"-ansvarsfraskrivelse skal være på plads.
5. **Til retention ("kampdag hele tiden"):** Hvis kampdag gøres længere for at give mere liv, koster det fps og batteri hele tiden. Mit forslag forlænger den kun ved særlige kampe og lader resten af livet komme fra *permanente* tegn (bannere, pub, statuer), som ligger i statiske Pictures og koster ≈ 0.
6. **Til arkitektur:** "Før/efter"-kort og stjerner kræver små nye felter (titeltæller uden for den cappede `history`, milepæls-snapshots). De skal migreres og valideres i `engine.ts:1073`. Det er lille, men det er en save-ændring og skal planlægges med de andre next-gen-felter i én migration og ikke spredt over tre.

---

## 4. Prioriteret rækkefølge (Anbefaling)

| # | Forslag | Værdi | Tid | Risiko | Indtj. | Afhænger af |
|---|---|---|---|---|---|---|
| 1 | 6 · Crest/kit/stadionnavn | 5 | M | lav–mid | 3 | save-migration |
| 2 | 7 · Photo moments + marketing-pipeline | 4 | M+S | lav | 4 | (V2 for kortbilleder) |
| 3 | 1 · Trofæer, museum, historievæg, legender | 5 | M | lav | 2 | V2 |
| 4 | 5 · Fankultur | 4 | M | lav | 2 | V2 |
| 5 | 2 · Kampdagsstemninger | 4 | M | mid | 2 | V2, pokal/international |
| 6 | 3 · Transferankomst | 4 | S | lav | 2 | transfermarked |
| 7 | 4 · Sæson og vejr | 3 | M | mid | 1 | V2 + måling |
| løbende | 8 · Performancebudget | 3 | S | mid | 1 | iPhone-test |

Samlet estimat for forslag 1–7 oven på V2: **ca. 30–45 agent-timer** (**Antagelse**, ekskl. pokal- og transfermekanik og ventetid på ejer).
