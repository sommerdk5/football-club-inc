# Visuel retning B – "Varm miniature-diorama"

*Football Club Inc. – Idle Football Tycoon · visuel prototype · designer B · branch `claude/visual-direction-b`*

Klubområdet vises som en **håndbygget modeljernbane-agtig diorama** på en træsokkel: tilt-shift-dybdeskarphed, blødt varmt lys, ambient occlusion, teksturgræs og chunky, letlæselige bygninger. Om eftermiddagen gyldent sollys med lange bløde skygger; på kampdage blå-time aften med projektører, oplyste vinduer, billygter og blitzlys i tribunerne. Stilen er bevidst forskellig fra A (ren flad vektor-isometri) og C (realtids-low-poly 3D): B er **forudrenderede, lagdelte sprites komponeret i 2.5D**, med vægt på stoflighed og hygge frem for skarp grafik.

> Klubnavn, logo og alle farver er fiktive ("Kestrel Bay FC"). Ingen rigtige klubber, ingen tredjeparts-grafik.

## 0. Opdatering 2026-12-03 – færdiggørelse til sammenligning med A

**Kort:** fejl rettet og verificeret (248 sidevisninger, 0 fejl, alle bygninger til stede), samme klub vist efter 10 min / 1 t / 10 t / 100 t fra den rigtige motor, nærbilleder af alle hovedbygninger i niveau 1–4, mere detaljerede bygninger, og mappen er skåret fra ca. 47 MB til ca. 13 MB.

### Hvad er ændret
| Område | Ændring |
|---|---|
| **TypeError / manglende bygninger** | Årsag: Ved første `requestAnimationFrame` kunne `now` ligge før `lastNow`, så animationsuret blev negativt. Det gav et negativt array-indeks (driller-animation) eller en negativ bueradius. Fejlen blev kastet midt i `render()`, *før* forgrundslaget med bygningerne var tegnet. Fordi `requestAnimationFrame(frame)` først blev kaldt efter `render()`, døde løkken, og billedet stod uden bygninger. Rettelse: `dt` klampes til ≥ 0, alle cykliske indeks bruger positiv modulo, og `requestAnimationFrame` kaldes først i `frame()`, så én fejl aldrig kan stoppe løkken. |
| **Screenshot 22** | Hed `22-overview-stages-1-3-desktop-s3.png`, men viste kun stage 3. Det hedder nu `22-overview-stage3-desktop.jpg`. |
| **Mappestørrelse** | Alle screenshots er renderet igen som JPEG (q88). Oversigter er i 1440×900 @1x, telefon i 390×844 @2x. Gamle PNG'er er slettet. Mappen er nu ca. 13 MB (før ca. 47 MB). Pipeline-demoens `out/` er uændret. |
| **Tidslinje** | `?state=10min|1h|10h|100h` eller chip-rækken "Played" i UI'et indlæser den rigtige motor-state (`prototype/timeline.js`). Kilde: `claude/visual-research` → `harness/timeline/state-*.json`, autopilot med seed 7, klubben "Evergreen FC". Når du klikker på stage eller identitet, forlades tidslinjen. |
| **Nærbilleder** | `?closeup=<bygning>&lvl=1-4` viser én bygning på en dioramaflise uden UI. Den tegnes med præcis samme tegnekode som kortet. |
| **Detaljer på bygninger** | Nyt "detail kit v2" i `art.js`: vinduer med overliggere, sålbænke, skodder og blomsterkasser, tagrender og nedløb, sokkelbånd, plantekasser, ventilations- og ventilatoraggregater, solceller, glasværn, baldakiner, væglamper, cykelstativer, skraldespande, kasser og tagskilte. Det bruges på clubhouse, akademi, shop og kontorer. Træningsanlægget har fået en servicestribe (container, udstyr), og banegitteret følger det faktiske antal baner (maks. 8 tegnet, ellers skiltet "N PITCHES"). Nyt: **portakabin-kontor** (offices niveau 2) og en **"TEAS · TICKETS"-hytte** ved banen på stage 1–2. |
| **Sweep** | `prototype/sweep.js` kører 4 stages × 6 identiteter (inkl. ny "balanced") × kampdag til/fra × 4 urtider (inkl. t=0) + 4 tidslinje-states × kampdag × urtider + 10 bygninger × 4 niveauer som nærbilleder. For hver visning tjekkes konsolfejl, og at hvert objekt-id fra `buildWorld()` faktisk er tegnet. **Resultat: 248 sidevisninger, 0 fejl.** |

### Sådan mappes den rigtige state til B (`world.js → stateView`)
- **Stage og visuelle niveauer:** stage og `visualStages` (clubhouse, lockers, pitch, academy, food, shop, parking) bruges direkte. Niveau 0 betyder, at bygningen ikke er bygget.
- **Tribuner:** tegnes kun på de sider, hvor `stands.N/S/E/W` er større end 0, og antallet af rækker skaleres med niveauet. På stage 2 får tidslinjen ekstra pladser til øst- og sydtribunen.
- **Stadion-udstyr:** lysmaster tegnes kun, hvis `floodlights` er købt. LED-bander kræver stadion ≥ 3 og storskærm stadion ≥ 4.
- **Træningsanlæg:** niveauet kommer fra antal baner (0 → 0, 1 → 2, ≤ 3 → 3, ellers 4).
- **Kontorer:** et portakabin-kontor vises, når der er købt kontorer på stage 2. HQ, hal og ekstra kontorrække vises kun, hvis staten har dem. Ved 100 t er det kun recruitment office, så de er skjult, og træer fylder pladsen.
- **Identitet:** identitets-features tegnes ikke i tidslinje-visning, fordi motoren endnu ikke har nogen identitet.

### Hvad er faktisk renderet (Playwright, headless Chromium, ingen GPU)
- `screenshots/timeline/`:
  - `tl-{10min,1h,10h,100h}-portrait.jpg` (390×844 @2x)
  - `tl-*-landscape.jpg` (1440×900)
  - `tl-100h-matchday-portrait.jpg`
  - **kontaktark** `contact-timeline.jpg`
- `screenshots/closeups/`:
  - `clubhouse|stadium|academy|training|shop-L1..L4.jpg`, `offices-L2..L4.jpg`, `hq-L4.jpg` (600×600 @2x)
  - **kontaktark** `contact-{clubhouse,stadium,academy,training,shop,offices}.jpg`
- `screenshots/01–22, 30`: de oprindelige visninger, renderet igen som JPEG.
- **Ikke** renderet eller målt: ingen telefon, ingen GPU, ingen React Native-integration, ingen ægte sprite-bake af andet end clubhouse-demoen.

### Sammenligningstal (B)
| | Værdi | Note |
|---|---|---|
| Udviklingstid, prototype | ca. 2 agent-dage i alt (første version + denne runde) | faktisk forbrug |
| Udviklingstid, produktion | **estimat:** 16–24 uger (1 udvikler + 1 3D-generalist), eller 6–8 uger udvikling + bestilt kunst | se §7 |
| Omkostninger, denne prototype | **0 kr.** | ingen køb, ingen betalte tjenester, ingen tredjeparts-assets |
| Licensomkostninger, produktion | 0 kr. (Blender, three.js MIT, kun CC0) | valgfri bestilt kunst: **estimat** 11.500–29.000 USD |
| Tekniske risici | dybdesortering af liv og bygninger; atlas-hukommelse og downloadstørrelse; låst kameravinkel; post-effekter (tilt-shift) på ældre Android | se §8 |
| Forventet mobil-ydelse | **Estimat, ingen enhed målt:** 60 fps på mellemklassetelefoner (2021+) med statiske lag og ≤ 300 sprites. Tilt-shift skal køre som GPU-shader i Skia. | Målt kun i headless Chromium uden GPU: 17 ms/frame på stage 1, 38–50 ms på stage 4 kampdag. |
| Asset-størrelse i prototypen | 0 KB billedfiler. Al kunst er kode (`art.js` 97 KB). | |

---

## 1. Hvad ligger her

| Sti | Indhold |
|---|---|
| `prototype/index.html` (+ `art.js`, `world.js`, `app.js`) | Selvstændig interaktiv webprototype. Åbn direkte i browser (file://). Ingen CDN, ingen eksterne assets – al grafik genereres i kode. |
| `prototype/shoot.js` | Playwright-script der renderer alle screenshots (`node shoot.js`). |
| `pipeline/bake.html` + `run-bake.js` | **Proof-of-concept af produktions-pipelinen**: three.js renderer 3D-modeller offscreen til isometriske sprites i 3 pass (farve, holdfarve-maske, emissive) → atlas-PNG + JSON, og viser runtime-omfarvning. |
| `pipeline/out/` | Genereret `clubhouse-atlas.png`, `clubhouse-atlas.json`, `pipeline-preview.png`. |
| `pipeline/vendor/` | three.js r170 (MIT) – kun til bake-demoen, ikke til appen. |
| `prototype/timeline.js`, `sweep.js`, `contact-sheets.py` | Tidslinje-states, fejl-sweep, kontaktark (Pillow). |
| `screenshots/` | 21 JPEG-visninger + `timeline/` + `closeups/` med kontaktark (se §0 og §9). |
| `LICENSES.md` | Licensoversigt. |

### Prototype-funktioner (alle implementeret og testet i Chromium)
- **Stage-skifter 1–4**: 1 Small grassroots club · 2 Growing talent club · 3 Professional football club · 4 International football empire (lead'ens endelige labels).
- **Matchday til/fra**: tilskuere (rækværk på stage 1–2, fyldte tribuner på 3–4 med udeholdets sektor), flere parkerede biler, fan-busser, fans der går fra vej til stadion, 22 spillere + dommer i kamp, projektører, aftenlys.
- **Klubfarver**: 5 paletter + 3 crest-former (shield / round / badge). Farverne slår igennem på tagfacader, sæder, flag, awnings, busser, skilte, facader, LED-bander, crest på bygninger.
- **Identitetsskifter (5)** – synlige forskelle:
  - *Talent Factory*: Talent ID-center med scoutinghytte + parabol, indhegnet kunstgræs-minibane med børn i lime-veste, flere spillere i træning, træningsanlæg +1 niveau.
  - *Academy Powerhouse*: akademi +1 niveau, "Academy Residence" (kostskole) med bænke og flag.
  - *Community Club*: kolonihaver, legeplads, markedsboder med guirlander, flere familier/børn i mængden, food +1.
  - *Commercial Powerhouse*: shop & parkering +1, klubhotel med neonskilt, LED-billboards, sponsor-blimp der flyver over området.
  - *Sporting Giant*: ekstra tribunerække, guld-trim, "Hall of Fame" med guldkuppel, legende-statuer, kæmpe-pokal med glimt.
- **Pan + pinch/wheel-zoom** (+ knapper og "Fit"). Ved zoom re-bages de statiske lag i højere opløsning (debounced).
- **Tap på bygning** → info-panel: navn, niveau-navn, beskrivelse, thumbnail *nu → næste niveau*, effekt, pris/byggetid, **"Preview on map"** (viser næste niveau direkte i verdenen) og markering (pulserende stiplet footprint + pil).
- **Subtile animationer** (se §5) + **Reduce motion**-toggle (respekterer også `prefers-reduced-motion`) + Tilt-shift-toggle.
- **Sæsoner** (summer / autumn / winter): træfarver, græs, sne på tage.
- **Dynamisk udvidelse**: dioramaets plade vokser pr. stage, og næste udvidelsesgrund ses som et lavere, uopdyrket engområde med pæle, stiplet opmåling og skiltet "EXPANSION PLOT – Stage N+1". Messingskiltet på soklen viser klubnavn + stage.

### Hvad er IKKE lavet / begrænsninger (ærligt)
- Grafikken i prototypen er **procedural canvas-tegning der efterligner** forudrenderede sprites. Det er ikke færdig produktionskunst; detaljeniveau og lys er "god prototype", ikke "App Store-feature".
- Pipeline-demoen (three.js) er kun lavet for **én bygning (clubhouse, 4 niveauer)**. Den beviser teknikken (lagdelt bake + runtime-omfarvning), ikke det samlede asset-sæt.
- **CC0-asset-biblioteker (Kenney, Quaternius, KayKit, Poly Pizza, ambientCG) kunne ikke hentes** – netværks-proxyen blokerer de domæner (HTTP 403). Jeg har derfor ikke kunnet verificere licenssider og har **ikke vendoreret nogen tredjeparts-modeller/teksturer**. Pipelinen er bygget så de kan sættes ind senere (se §6).
- Ingen integration i React Native-appen (bevidst – ingen app-ændringer).
- Ydelse er kun målt i headless Chromium med software-rendering (ingen GPU) – se §5; rigtige mobilmålinger mangler.
- Dybdesortering mellem levende figurer og bygninger er løst med to bake-lag (bag/forgrund). Enkelte kanttilfælde (fans der går bag en forgrundsbygning) kan stadig tegnes forkert.
- Vintersæson er subtil (træer/tage), ikke fuld sne-dækket grund.

---

## 2. Stil-regler (art bible, kort)

1. **Miniature, ikke realisme.** Alt skal ligne en håndmalet model: let afrundede kanter (lys kant-highlight på øverste kanter), mættede men varme farver, ingen ren sort – skygger trækker mod varm umbra (`#281812`), lys mod creme (`#fffaeb`).
2. **Projektion:** 2:1 dimetrisk isometri (kamera 30° elevation, 45° azimut). Tile = 48×24 px @1x; højdeenhed 26 px. Ét kamera for alt – aldrig roterbart.
3. **Lys kommer fra øverst-venstre.** Venstre facade (+y) lys (0.84–0.9), højre facade (+x) mørk (0.5–0.66), top 1.04. Lodret AO-gradient på alle vægge (mørkere nederst).
4. **Chunky silhuetter.** Bygninger læses på 1× zoom ved form + tagfarve alene. Tagudhæng, skorstene, markiser, flagstænger giver genkendelighed. Minimum detalje: ~6 px.
5. **Holdfarve er accent, ikke fyld.** 10–25 % af en bygnings areal (tag, markise, fascia, døre, sæder, flag). Resten er naturlige materialer: tegl, kalksten, træbeklædning, skifer, glas.
6. **Tekstur via mønster, ikke støj:** mursten, brædder, skiferrækker, klippede græsstriber, grus. Teksturer males ind i bake – aldrig i runtime.
7. **Dioramaramme:** synlig jordprofil (lagdelt jord + græskant) og valnøddesokkel med messingskilt. Baggrund = varm "bordplade"-gradient; vignet; tilt-shift top/bund.
8. **Figurer:** 9–10 px høje, 3-delte (ben/bukser, trøje, hoved), altid med lille skygge-ellipse. Kun 2 animations-tilstande nødvendige (løb-bob, stå).
9. **Tekst i verden** kun på skilte/facader i versaler, rundet sans-serif; altid fiktive navne.

## 3. Lys og tid på dagen

| Tilstand | Hvornår | Opskrift |
|---|---|---|
| **Gylden eftermiddag** (default) | Ikke-kampdag | Sollys fra venstre, lange bløde skygger (blur, 30 % multiply, mod højre-ned), soft-light varm gradient (rav → kobber), drivende sky-skygger over pladen, fugle. |
| **Blå time / projektørlys** | Kampdag | Multiply-overlay `#7c82bb`, emissive-lag (vinduer, lygter, LED-bander, scoreboard, tag-lysbånd) lagt på med `lighter`, projektør-kegler, lys "wash" over banen, billygter, blitzlys i tribunerne. Kun AO-skygger. |
| Sæson | Valgfri | Summer / autumn (orange løv) / winter (frostgræs, sne på tage). |

I produktion: 2 belysningsvarianter pr. sprite er **ikke nødvendige** – emissive-laget + global grading klarer aften. Vil man have ægte aftenlys (fx lys der falder på facader) bages en ekstra "night key"-variant for kun de ~10 vigtigste bygninger.

## 4. Bygningskatalog pr. stage

Niveaunavne følger appens eksisterende `game/grounds.ts` (PITCH_STAGE, CLUBHOUSE_STAGE, ACADEMY_STAGE, PARKING_STAGE, SHOP_STAGE, FOOD_STAGE) hvor de findes.

| Bygning | Stage 1 – Grassroots | Stage 2 – Growing talent | Stage 3 – Professional | Stage 4 – Empire |
|---|---|---|---|---|
| Main pitch | Worn grass (slidte felter, falmede linjer) | Maintained (striber) | Professional (14 striber, bander) | Elite floodlit (skakternet-klip) |
| Stadium | Rope & rail + træbænke + dugouts | Covered stand (3 rækker, tag) + terrasse + 4 lave master | Four-stand ground (N 5 / V 4 m. tag, Ø/S lave facader), 4 høje master, LED-bander | International arena: 8/6-rækkers tribuner, hjørnefyld, tagring med lysbånd, storskærm |
| Clubhouse | Club pavilion (træ, veranda, ur-tårn) | Brick clubhouse (2 etager, skorsten, markise) | Modern clubhouse (glas + træbeklædning, tagterrasse) | Flagship club centre (glastårn, crest, taghave) |
| Changing rooms | Container i holdfarve | Mursten-blok | (integreret i stadion) | (integreret) |
| Academy | – (Academy-identitet: hus) | Academy house | Talent centre (blok + indendørs hal) | Elite talent campus (+ glasbro) |
| Training | Training grid (kegler, små mål) | 1 træningsbane | 2 baner, hegn, master | 4 baner (1 kunstgræs) + Performance centre (buet hal) |
| Fan shop | Merch stall | Kiosk | Club store | Megastore (LED-facade) |
| Food | Food cart (damp) | 3 stalls | Food court (parasoller) | Food hall (savtakket tag) |
| Parking | Gravel lot | Asphalt car park | Lit car park | Multi-storey (3 dæk, "P"-tårn) |
| Transport | – | Bus stop | Coach bays | Transit hub |
| Offices | – | – | Office row (Scouting/Finance/Marketing) | Business district + HQ tower |
| Fan plaza | – | – | – | Plaza med springvand og statue |
| Identitets-feature | lille | mellem | stor | landmark |

**Upgrade-niveauer vises tre steder:** (1) i verdenen (bygningen skifter sprite), (2) i panelets *nu → næste* thumbnails, (3) som "Preview on map" (ghost-upgrade). I produktion anbefales 4 visuelle niveauer pr. bygning (matcher `TIER_STEPS = [1, 3, 6, 12]`) – købsniveauer mellem trinene vises med små props (flag, bænke, lamper, skilte) i stedet for nye sprites.

## 5. Animationer og ydelsesbudget

| Animation | Hvor | Omkostning |
|---|---|---|
| Kamp: 22 spillere + dommer + bold (formation følger bolden, nærmeste presser) | Hovedbane, kampdag | 23 små sprites |
| Træning: rondo (bold-afleveringer), shuttle-løb, træner | Hovedbane + træningsbaner | ~10–14 pr. bane |
| Børnehold der jagter bolden | Stage 1 / Talent-minibane | ~12 |
| Græsslåmand / banemand | Hovedbane, ikke-kampdag | 1 |
| Vandspredere | Træningsbaner, eftermiddag | 2 × 14 dråber |
| Fans/gående på ruter vej → stadion | Altid (få) / kampdag (26–80) | ≤ 80 |
| Biler og busser på vejen, billygter om aftenen | Altid | ≤ 9 |
| Vajende flag (holdfarver) | Alle flagstænger | ~3–10 |
| Halstørklæde-"bølge" i tribunerne | Kampdag | ≤ 160 rects |
| Blitzlys | Kampdag-aften | 4 |
| Damp fra madboder, springvand, pokal-glimt | Stage-afhængigt | små |
| Sky-skygger, fugle | Eftermiddag | 3 + 4 |
| Sponsor-blimp | Commercial-identitet | 1 |
| Markeringspuls + pil | Valgt bygning | 1 |

**Budget (forslag til produktion):** ≤ 300 dynamiske sprites pr. frame, ≤ 3 statiske lag (bag, forgrund, emissive) pr. visning, 1 full-screen post-pass (tilt-shift) der kan slås fra, mål 60 fps på mellemklasse-telefon (2021+), automatisk fald til 30 fps og deaktiveret tilt-shift i batterisparetilstand. Reduce motion fryser al ambient bevægelse.

**Målt i prototypen** (headless Chromium, software-rendering uden GPU, 390×844 @2×): stage 1: 16,7 ms/frame (60 fps-loft); stage 4 kampdag: 50 ms med tilt-shift / 38 ms uden. Statisk bake: 20–150 ms ved oversigt, 0,5–1 s ved max zoom. Tallene er pessimistiske (ingen GPU), men viser at **tilt-shift og fuldskærms-compositing er de dyre dele** – i en RN-app bør de laves i Skia/GPU-shader, ikke canvas 2D.

## 6. Sprite-atlas-pipeline og omfarvning

```
3D-model (Blender eller three.js-scene; egne eller CC0-modeller)
   │  fast iso-kamera (30°/45°, ortografisk), fast lysrig "golden afternoon"
   ├─ Pass 1  BASE      – farve + bløde skygger + AO; holdfarve-dele i NEUTRAL lysegrå
   ├─ Pass 2  MASK      – hvid = holdfarve-flade, sort = resten (samme dybdebuffer)
   ├─ Pass 3  EMISSIVE  – vinduer/skærme/lamper, sort resten
   └─ (valgfri) Pass 4  SHADOW – skyggesilhuet på jorden, separat så den kan blødgøres/fades
          ▼
   Pakning: TexturePacker-lignende (eller eget script) → atlas.png (+ @2x/@3x) + atlas.json
            (frame-rect, anker-punkt i footprint-hjørne, footprint i tiles, højde til tap-hull)
          ▼
   Runtime (Skia i RN / canvas på web):
      farve  = BASE  ⊕ (BASE × holdfarve) maskeret af MASK          ← "multiply-tint"
      aften  = farve × natfarve  +  EMISSIVE (additiv, let blur-glow)
      skygge = SHADOW, multiply 30 %, blur
```

- **Omfarvning på forudrenderet kunst** sker ved at rendere holdfarvefladerne i neutral grå i base-passet og gange holdfarven på via masken. Det bevarer al skygge/AO/tekstur fra bake'en. Til tofarvede elementer (fx stribet markise) bruges en RGB-maske: R = primær, G = sekundær, B = accent → 3 farver fra én maske.
- **Crest/logo** placeres som separat decal-sprite på forudbestemte ankre pr. bygning (fx facadeskilt), så spilleren kan skifte logo uden re-bake.
- Demoen i `pipeline/` viser præcis dette (base → maske → 3 paletter → aftenversion) for clubhouse niveau 1–4, renderet i headless Chromium med three.js. Bake af én bygning × 4 niveauer × 3 pass tager få sekunder; et fuldt sæt (~45 bygningsvarianter + props) kan bages i CI på minutter.
- **Hvorfor ikke real-time 3D i appen?** Pre-renderet giver "dyr" belysning (bløde skygger, AO, GI) gratis på svage telefoner, lavt batteriforbrug og forudsigelig ydelse i en idle-app der står åben længe. Prisen er fast kameravinkel og større downloadstørrelse.

### Asset-kilder og licens (anbefaling)
1. **Egen modellering** (som i demoen) til alle signatur-bygninger (stadion, clubhouse, akademi) – klubbens identitet bør være unik.
2. **CC0-modeller** (Kenney, Quaternius, KayKit, Poly Pizza-items markeret CC0) til generiske props: biler, træer, bænke, lamper, hegn. **Krav:** licensen verificeres på kildesiden ved download, kildesti + licens noteres i `LICENSES.md`, kun CC0 (ingen CC-BY-NC, ingen "free for personal use"), ingen assets fra kommercielle spil. *Status: ikke hentet – domænerne er blokeret i dette miljø.*
3. **CC0-teksturer** (ambientCG) til mursten/skifer/asfalt i Blender-bake.
4. **AI-assisteret** kun til koncept/moodboards og evt. teksturvariationer, ikke som endelige sprites (uklar ophavsret/inkonsistens, og vanskeligt at få lagdelte masker ud). Endelig kunst bør være modelleret/renderet, så masker og niveauer er konsistente.
5. **Bestillingskunst** (freelance 3D-artist) til polering af hero-bygninger, med kontrakt der overdrager alle rettigheder (work-for-hire / fuld overdragelse inkl. kildefiler).

## 7. Vurdering af retning B

| Kriterium | Vurdering | Begrundelse |
|---|---|---|
| **Grafisk kvalitet** | ★★★★☆ (potentiale ★★★★★) | Varm, taktil, "premium cozy"-look der skiller sig ud blandt flade tycoon-spil; forudrenderet lys giver AO/bløde skygger som realtid på mobil ikke kan matche billigt. Kræver dygtig art-direction for ikke at virke "støvet". |
| **Mobil-ydelse** | ★★★★☆ | Statiske lag = næsten gratis rendering; dynamisk liv er små sprites. Risici: hukommelse til store atlas (stage 4 ved høj zoom) og fuldskærms-post-effekter. Løsning: tilede atlaser, mip-niveauer, Skia-shader til tilt-shift. |
| **Udviklingstid** | ★★★☆☆ | Motor (2.5D compositor i Skia, kamera, tap-hulls, lagsortering, ambient-system): ca. 4–6 uger for én udvikler. Asset-pipeline: 1–2 uger. Kunst: se nedenfor – den dominerende post. |
| **Vedligehold** | ★★★☆☆ | Nye bygninger kræver model + re-bake (automatiseret), ikke håndtegning. Men ændring af kameravinkel/lys = re-bake af alt. Holdfarver/crest/identitet er data-drevne og billige. |
| **Omkostninger** | Middel | Se estimat. |

### Estimat – produktion (kun estimater)
| Post | Indhold | Egen produktion | Med bestillingskunst |
|---|---|---|---|
| Hero-bygninger | Stadion (4 niveauer × 4 tribunesider), clubhouse, akademi, træningsanlæg – 4 niveauer hver | 5–7 uger (modellering + bake) | ca. 6.000–15.000 USD (freelance, 3D-artist) |
| Øvrige bygninger | Shop, food, parking, transport, offices, HQ, hal, plaza, 5 identitets-features | 4–6 uger | ca. 4.000–10.000 USD |
| Props & figurer | Biler, busser, træer (3 sæsoner), lamper, hegn, flag, spillere/fans (2-frame) | 2–3 uger (eller CC0) | 1.500–4.000 USD |
| Pipeline + tools | Blender-/three.js-bake-script, maske-pass, atlas-pakker, CI | 1–2 uger | – |
| Motor i appen | Skia-compositor, kamera, input, ambient-system, LOD | 4–6 uger | – |
| **I alt** | | **ca. 16–24 uger** (1 udvikler + 1 3D-generalist) | **eller 11.500–29.000 USD kunst + ~6–8 uger dev** |

Licensomkostninger: 0 (Blender GPL-værktøj, three.js MIT, CC0-assets). Ingen abonnementer kræves.

## 8. Risici
1. **Downloadstørrelse/hukommelse:** 4 niveauer × mange bygninger × @3x × 3 pass. Afbødning: ASTC/WebP, kun @2x på de fleste telefoner, lazy-load pr. stage, emissive i halv opløsning.
2. **Låst kameravinkel:** ingen rotation; tilføjelse senere = komplet re-bake.
3. **Dybdesortering af liv vs. bygninger** (ses i kanttilfælde i prototypen). Kræver lag-split eller per-sprite occlusion-masker.
4. **Konsistens på tværs af kunstnere** – en bake-pipeline med fast lys/kamera mindsker problemet, men materialebibliotek og stilguide skal håndhæves.
5. **"Hyggelig" kan blive "lille"**: stage 4 skal føles som et imperium – kræver flere etager, tættere bebyggelse og mere liv end stage 1 (prototypen viser retningen, men stage 4 kan bære mere højde og flere landmarks).
6. **Licens:** tredjeparts-assets kun CC0 med dokumenteret kilde; AI-genererede endelige sprites frarådes.
7. **Ydelse af post-effekter** på ældre Android (tilt-shift/vignet bør kunne slås fra automatisk).

## 9. Screenshots (renderet med Playwright, Chromium; JPEG q88)

Mobil 390×844 medmindre andet er angivet. Fast animationstid (`t=14.2`) for reproducerbarhed.

| Fil | Viser |
|---|---|
| `screenshots/01-stage1-grassroots-day.jpg` | Stage 1, eftermiddag (Community) |
| `screenshots/02-stage2-growing-day.jpg` | Stage 2, eftermiddag (Talent Factory) |
| `screenshots/03-stage3-professional-day.jpg` | Stage 3, eftermiddag |
| `screenshots/04-stage4-empire-day.jpg` | Stage 4, eftermiddag |
| `screenshots/05-stage1-grassroots-matchday.jpg` | Stage 1, kampdag/aften – tilskuere ved rækværket |
| `screenshots/06-stage2-growing-matchday.jpg` | Stage 2, kampdag |
| `screenshots/07-stage3-professional-matchday.jpg` | Stage 3, kampdag |
| `screenshots/08-stage4-empire-matchday.jpg` | Stage 4, kampdag |
| `screenshots/09-identity-community-stage3.jpg` | Identitet: Community Club (grøn/guld) |
| `screenshots/10-identity-commercial-stage3.jpg` | Identitet: Commercial Powerhouse (royal blue) |
| `screenshots/11-identity-giant-stage3.jpg` | Identitet: Sporting Giant (claret/sky) |
| `screenshots/12-colour-royalblue-stage3-matchday.jpg` | Farvevariant: Royal Blue, round crest, kampdag |
| `screenshots/13-colour-amber-stage3.jpg` | Farvevariant: Amber & Black, badge crest |
| `screenshots/14-building-tap-clubhouse-zoom.jpg` | Zoom + tap på clubhouse → panel med nu/næste |
| `screenshots/15-building-preview-academy-zoom.jpg` | Zoom + "Preview on map" af akademi-upgrade |
| `screenshots/16-stage4-winter-commercial.jpg` | Vinter, Commercial, Claret (blimp) |
| `screenshots/17-stage2-autumn-academy.jpg` | Efterår, Academy Powerhouse |
| `screenshots/20-overview-stage4-desktop.jpg` | Oversigt 1440×900, stage 4, Sporting Giant |
| `screenshots/21-overview-stage4-matchday-desktop.jpg` | Oversigt 1440×900, stage 4 kampdag, Commercial |
| `screenshots/22-overview-stage3-desktop.jpg` | Oversigt 1440×900, stage 3, Community |
| `screenshots/30-pipeline-threejs-sprite-bake.jpg` | Pipeline-demo: three.js-bake (base/maske), runtime-omfarvning ×3, aftenversion |

## 10. Sådan køres det
```bash
# Prototype: åbn prototype/index.html i en browser (eller):
cd prototype && node shoot.js               # renderer alle screenshots til ../screenshots
node sweep.js && python3 contact-sheets.py ../screenshots B   # fejl-sweep + kontaktark
# URL-parametre: ?state=10min|1h|10h|100h  ?closeup=<bygning>&lvl=1-4  ?ui=0
#                ?stage=1-4&match=0|1&id=talent|academy|community|commercial|giant&pal=0-4
#                &crest=shield|round|badge&season=summer|autumn|winter&motion=0&tilt=0&sel=<id>&z=<zoom>
# Pipeline-demo (kræver lokal server pga. ES-modules – scriptet starter selv en):
cd pipeline && node run-bake.js             # skriver out/clubhouse-atlas.png/.json + out/pipeline-preview.png
```
Begge scripts bruger den forudinstallerede `playwright` – intet er installeret i appen.
