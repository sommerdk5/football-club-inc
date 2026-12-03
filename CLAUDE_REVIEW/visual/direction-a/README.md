# Visuel retning A – "Clean modern isometric"

**Football Club Inc. – Idle Football Tycoon** · prototype af klubområdet i 4 udviklingstrin
Branch: `claude/visual-direction-a` · Alt i denne mappe er nyt; ingen app-kode er ændret.

> Sprøde, fladt-vektor/blødt-skyggede 2.5D-isometriske bygninger på et 2:1-grid, lys og letlæselig
> palet, stærke klubfarve-accenter. Al grafik genereres i kode og omfarves procedurelt fra klubbens
> palet og crest. Målrettet Skia/Canvas-rendering i React Native.
> Klart forskellig fra B (varm håndmalet miniature-diorama) og C (real-time low-poly 3D).

---

## 1. Sådan åbnes prototypen

Åbn `prototype/index.html` direkte i en browser (ingen server, ingen CDN, ingen eksterne filer).

| Kontrol | Funktion |
|---|---|
| **1–4** | Udviklingstrin: *Small grassroots club → Growing talent club → Professional football club → International football empire* |
| **Identity** | Talent Factory · Academy Powerhouse · Community Club · Commercial Powerhouse · Sporting Giant |
| **Colours** | 5 paletter (Crimson/White, Navy/Gold, Emerald/Black, Violet/Lime, Sky/Navy) + 3 crest-former (shield/round/diamond, samme som appens `CrestMark`) |
| **Matchday** | Tilskuere på tribuner (inkl. "Mexican wave"), fans der går fra P-plads/busser til indgangene, fyldte P-pladser, busser, holdbus, tændte lysmaster, storskærm med score |
| **Reduce motion** | Fryser al animation og renderer kun ved ændringer (respekterer også OS'ets `prefers-reduced-motion`) |
| Pan / pinch / wheel / +−⤢ | Kamera. Tryk på bygning/tribune/bane/P-plads → infopanel med "Now → Next"-forhåndsvisning og *Upgrade*-knap (opgraderer lokalt i prototypen med en lille "pop"-animation) |

URL-parametre (til screenshots/test): `stage=1..4`, `md=1`, `id=talent|academy|community|commercial|giant`,
`pal=0..4`, `crest=shield|round|diamond`, `rm=1`, `sel=<id>` (fx `clubhouse`, `shop`, `standN`, `pitch`),
`zoom=`, `cx=&cy=` (tile-koordinater), `ui=min|none`, `t=<sek>` (fastfrys tid), `debug=1` (frametid).

**Trin-definitioner**: Team lead leverede de præcise navne. Branch `claude/visual-research` fandtes ikke på
origin da jeg startede, så indholdet pr. trin er mit eget forslag (afsnit 3) og bør afstemmes med lead-researcheren.

## 2. Hvad er renderet – og hvad er ikke

**Renderet** (Playwright + headless Chromium, `deviceScaleFactor: 2`, 390×844 iPhone-størrelse med
touch-emulering, plus 1280×800 landscape/overview) – 25 PNG'er i `screenshots/`:

| Fil | Indhold |
|---|---|
| `01-stage1-grassroots.png` … `04-stage4-international-empire.png` | De 4 trin, ikke-kampdag (Talent Factory, Crimson) |
| `05-stage1-matchday.png`, `06-stage3-matchday.png`, `07-stage4-matchday.png` | Kampdag vs. 01/03/04 |
| `08-identity-community-s3.png`, `09-identity-commercial-s3.png`, `10-identity-academy-s3.png`, `11-identity-giant-s3-matchday.png` (+ 03 = Talent Factory) | Alle 5 identiteter på trin 3 |
| `12-colour-navy-gold-diamond-s3-matchday.png`, `13-colour-emerald-black-round-s3.png`, `14-colour-violet-lime-s2-matchday.png` | Farve-/crest-varianter |
| `15-zoom-clubhouse-upgrade-panel-s3.png`, `16-zoom-megastore-panel-s4-commercial.png`, `17-zoom-stand-panel-s3-matchday.png` | Zoom + tryk på bygning → panel med upgrade-preview |
| `18-closeup-matchday-forecourt-s3.png`, `19-closeup-training-pitches-s3-academy.png` | Nærbilleder af "liv": fans, flag, food court, træningsøvelser |
| `20`–`23-landscape-overview-*.png` | 1280×800 oversigter (S4 Commercial kampdag, S1 Community, S3 Giant kampdag, S2 Academy) |
| `24-interaction-tap-clubhouse-stage2.png`, `25-interaction-after-upgrade-stage2.png` | Ægte touch-tap via Playwright → panel → *Upgrade*-klik (Lv 2 → Lv 3) |

Automatisk verificeret: ingen JS-fejl i nogen af visningerne; tap-hit-test åbner korrekt bygning; upgrade
skifter niveau; wheel-zoom virker. **Ikke testet**: fysisk iPhone/Android, ægte multi-touch pinch på en enhed
(koden er skrevet med Pointer Events og testet med mus/emuleret touch), GPU-rendering på mobil, batteri/termik,
React Native-port. Animationer ses kun live i browseren – PNG'erne er stillbilleder (fastfrosset `t`).

## 3. Trin og bygningskatalog

Kortet er en 44×44-tile ø. Det ejede område vokser pr. trin (16×21 → 28×31 → 39×39 → 44×44); næste
udvidelse vises som stiplet omrids med "EXPAND PLOT"-skilte på blegt, låst land. Bygninger står på **faste
plots** så hver opgradering ses på samme sted.

| Bygning (plot) | Lv1 | Lv2 | Lv3 | Lv4 |
|---|---|---|---|---|
| Main pitch | Worn grass (pletter, falmede linjer) | Maintained + sprinklere | Professional (skarpe striber) | Elite hybrid (striber+tern) |
| Stands | Rail + dugouts (S1) | Overdækket N-tribune + S-terrasse (S2) | 4 tribuner, åbne hjørner, storskærm (S3) | Lukket bowl, hjørneblokke, landmark-bue (S4) |
| Clubhouse | Træ-pavillon m. veranda | 2-etagers murstensklubhus | Moderne glas/hvid kube, solceller | Flagship: glasbånd, udkraget tag, tagterrasse, stor crest |
| Changing rooms | 2 containere | Murstensblok | Moderne omklædning | Performance centre m. tag-pool |
| Youth academy | Akademihus | Akademibygning | Talent centre (2 volumener) | Elite campus (3 volumener + glasbro) |
| Fan shop | Merch-telt m. halstørklæder | Kiosk m. markise | Club store (glasfacade) | Megastore (crest-facade, kæmpe trøje på taget) |
| Food & drink | Food cart | 3 boder + parasoller | Food court | Food hall (savtakket glastag) |
| Car park | Grus | Asfalt m. båse | Belyst + busbåse | Multi-storey (3 dæk, biler synlige) |
| Offices | – | Portakabin | Kontorblok | Global HQ-tårn (helipad, blinkende lys) |
| Indoor hall | – | – | – | Tøndehvælvet træningshal |
| Træningsbaner | 0 | 2 | 4 | 6 (+lysmaster) |

**Identiteter** (synlig vægt, ikke kun en label):

| Identitet | Ekstra/ændret |
|---|---|
| Talent Factory | Scouting & data lab (roterende parabol, skærmvægge), +1/+2 småbaner, kegle-baner, Performance lab på S4 |
| Academy Powerhouse | Akademi +1 niveau, Academy residence (kollegium m. farvede altaner), annex, +1/+2 ungdomsbaner |
| Community Club | Community hub (café → foundation campus), markedsboder, legeplads med gynge, køkkenhaver, guirlander, flere træer |
| Commercial Powerhouse | Shop +1 niveau, billboards langs vejen, LED-totem, klubhotel, ekstra flagship megastore |
| Sporting Giant | Højere tribuner (+rækker), fyldigere crowd, Hall of fame m. guldpokal, statue, ekstra lysmaster og flag |

## 4. Stilregler (art bible)

- **Projektion**: ægte 2:1 dimetrisk ("pixel-iso"): tile 64×32 px ved zoom 1, 1 højdeenhed = 34 px. Kun akse-
  parallelle kasser, skrå tage og flade decals – ingen fri rotation. Kamera fast (ingen rotation) → tegningen kan caches.
- **Lys**: sol fra øverst-venstre. Top = base +6 % lys, venstre/forside (+y) = −6 %, højre side (+x) = −26 %.
  Mørkning blandes mod kølig navy `#1B2340`, lys mod varm hvid `#FFFAF0` (aldrig ren sort/hvid → rene farver).
  Skygger: footprint strakt mod +x, 16 % navy-alpha, ingen blur.
- **Linjer**: ingen sorte outlines. 0,6 px kant i facens egen mørke tone + 0,9 px hvid "rim light" på de to
  forreste topkanter (giver det sprøde vektor-look). Linjebredder skaleres med zoom.
- **Palet**: miljø er lyst og afdæmpet (græs `#86C96B`, sti `#EFE7D6`, vej `#5A6472`, glas `#93CFEE`, hvid puds
  `#F6F3EC`); **kun klubfarverne er mættede** (tage, tribunesæder, facade-finner, flag, busser, trøjer) → klubbens
  identitet "popper" på alle trin. Låst land er afmættet `#DCE6CC` med tile-grid.
- **Skala** (stiliseret): 1 tile ≈ 4 m for bygninger; baner komprimeret (hovedbane 12×8 tiles, træningsbane 5×4);
  spillere ≈ 0,5 højdeenhed (17 px ved zoom 1) – ca. 1,5× realistisk ift. bygninger for læsbarhed på mobil.
- **Typografi på bygninger**: system-UI 800, kun versaler, lagt i facadens plan via affine transform (ikke billboards).
- **Branding**: crest-former identiske med appens `ClubBrand.tsx`; klubnavn på tribunefacader; to-farvet flag overalt.
  Ingen rigtige klubnavne/logoer; landeflag er opfundne tre-/tofarvede.

## 5. Animationer og performance-budget

| Animation | Hvor | Pris |
|---|---|---|
| Kamp 22+dommer+linjedommere følger bolden, bold hopper | Hovedbane (kampdag) | ~26 sprites |
| Træning: rondo m. pasninger, kegleslalom, småkamp, afslutninger m. målmand, træner m. kasket | Alle træningsbaner | ~9 sprites/bane |
| Groundsman med græsslåmaskine (bane for bane), roterende sprinklere | Hovedbane (ikke-kampdag, Lv2+) | lav |
| Siddende crowd m. bobbing + periodisk Mexican wave | Tribuner (kampdag) | **dyrest**: op til ~2.000 rects |
| Fans går P-plads/bus → zebra → indgange; fan zone med storskærm | Kampdag | 18–120 sprites |
| Trafik i begge retninger, busser, holdbus | Veje | 2–16 biler |
| Flag (bølgende strimler), guirlander, træer svajer let, gynge | Overalt | lav |
| Storskærm/LED-totem skifter, HQ-blink, lysmaster-glød, roterende parabol | Bygninger | lav |
| Skyskygger og fugleflok | Over kortet | lav |
| Upgrade-"pop", markør over valgt bygning | Interaktion | lav |

Loop er cappet til **30 fps** (idle-spil, batteri). Reduced motion = 0 fps (render-on-change).
Målt JS-tid pr. frame i prototypen (headless Chromium, software-rendering på sandbox-CPU, 390×844@2x –
**ikke** en telefon, kun relativt sammenligneligt):

| Visning | Ground | Objekter+sprites | I alt |
|---|---|---|---|
| S1 | 1,0 ms | 1,0 ms | ~2 ms |
| S3 / S3 kampdag | 2,1 / 3,0 | 4,3 / 10,1 | ~6 / ~13 ms |
| S4 / S4 kampdag | 2,4 / 3,6 | 8,0 / 21,6 | ~10 / ~25 ms |

**Produktionsbudget (mål)**: ≤ 8 ms CPU + ≤ 6 ms GPU pr. frame på iPhone 11 / mid-range Android ved 30 fps;
≤ 400 aktive sprites; ≤ 60 MB tekstur. Det kræver (planlagt, ikke i prototypen):
1. **Statisk lag cachet**: jord + alle ikke-animerede bygninger optages én gang som Skia `SkPicture`
   (eller rasteriseres til tiles pr. zoom-niveau) og blittes ved pan; gen-optag kun ved upgrade/trinskift/palette.
2. **Sprites via atlas**: spillere/fans/biler forrenderes (8 retninger × 3 gangfaser × kit-farvemaske) til ét
   atlas og tegnes med `drawAtlas` i én draw call; kit-farve via farvefilter/ColorMatrix.
3. **Crowd som tekstur** pr. tribune (2–3 forrenderede frames + wave som shader/maskeforskydning) i stedet for
   tusindvis af rects.
4. Sprites der står bag høje bygninger: dybdesortering pr. frame er O(sprites × bygninger); i produktion
   pre-bucketes pr. bane/zone (sprites forlader ikke deres bane).
5. LOD: under zoom 0,35 skjules personer/biler individuelt og erstattes af "myldre-prikker".

## 6. Mapping til React Native

| Mulighed | Vurdering |
|---|---|
| **react-native-skia (anbefalet)** | Prototypens Canvas 2D-kald (paths, fill, affine `transform`, gradients, text) mapper næsten 1:1 til Skia (`Path`, `Paint`, `Canvas.concat`, `drawText`). `SkPicture` til statisk lag, `drawAtlas` til sprites, Reanimated/`useFrameCallback` til loop. GPU-accelereret på iOS (Metal) og Android. Gestures via react-native-gesture-handler (pan/pinch/tap) – hit-test-koden (konveks hull + punkt-i-polygon) kan genbruges direkte. Kræver nyt native-dependency + EAS-build (ikke gjort her). |
| react-native-svg (som i dag i `GroundsArt.tsx`) | Fin til statiske, få elementer; bliver langsom ved hundredvis af animerede noder (hver frame = React-reconcile). Kan bruges som **fallback/low-end** eller til ikoner i panelet. Prototypens tegnefunktioner kan genereres til SVG-strenge, men animationslaget bør ikke være SVG. |
| Forrenderede PNG-sprites (bake) | Hybrid: kør samme tegnekode i et build-script (node-canvas/Playwright) og bag hver bygning × niveau × palet til PNG. Billigt at vise, men eksploderer i antal (15 bygninger × 4 lv × N paletter) – kun hvis paletten låses til få valg. Skia-tilgangen undgår det. |

Integration med eksisterende spilstate: `game/grounds.ts → visualStages()` leverer allerede tiers (1/3/6/12-trin →
1–4); de mapper direkte til prototypens `lv`. Klubidentiteterne (Talent Factory m.fl.) findes ikke i `game/*.ts` i dag –
de skal defineres i spil-designet før identitets-landmarks kan kobles på.

## 7. Estimeret produktionsindsats (estimater, 1 erfaren RN-udvikler + designer-tid)

| Arbejdspakke | Uger |
|---|---|
| Skia-motor: projektion, kamera/gestures, dybdesortering, SkPicture-cache, hit-test | 2–3 |
| Port + finpudsning af bygningskatalog (≈15 bygningstyper × 4 niveauer + 5 identitets-landmarks) | 4–6 |
| Sprite-atlas (personer/biler), træningsøvelser, kampdagsflow, crowd-teksturer | 2–3 |
| Kobling til `visualStages`/økonomi, upgrade-panel, udvidelses-plots | 1–2 |
| Performance-tuning på low-end Android, LOD, reduced motion, tilgængelighed | 1–2 |
| QA på fysiske enheder, screenshot-regressionstest | 1 |
| **I alt** | **≈ 11–17 person-uger** |

## 8. Vurdering af retningen

| Kriterium | Vurdering |
|---|---|
| **Grafisk kvalitet** | Rent, moderne, "premium app"-look (tænk moderne city-builders/infografik). Meget læsbart på lille skærm, stærk klubfarve-identitet, tydelige upgrade-trin. Svaghed: mindre "varme"/håndværksfølelse end et håndmalet diorama; uden ekstra detaljearbejde kan det virke lidt "diagram". Prototypen viser niveauet uden nogen køb. |
| **Mobil-performance** | God, *hvis* statisk lag caches og sprites atlas'es (afsnit 5). Vektor = skarpt på alle DPI'er uden store PNG-bundles; app-størrelse +≈0 MB for art. Risiko ved fuld crowd + mange sprites på low-end Android. |
| **Udviklingstid** | Mellem: alt er kode, så én udvikler kan producere art uden illustrator, men hver bygning er håndskrevet tegnekode (≈0,5–1,5 dag pr. bygning × niveau-sæt). |
| **Vedligehold** | Stærk: én kilde, procedurel omfarvning (uendelige paletter/crests gratis), nye niveauer = parametre. Kræver en udvikler med visuel sans; designere kan ikke bare levere PNG'er ind i samme pipeline (men kan levere skitser/farvespec). |
| **Omkostninger** | 0 kr. i assets (alt selvproduceret, ingen licenser). Valgfrit senere (kun estimater): freelance iso-illustratør til at polere "hero"-bygninger (stadion, klubhus, HQ) som vektor-reference: ca. 150–400 USD pr. bygning/niveau-sæt → ca. 3–10 k USD for hero-sættet; komplet katalog ca. 8–20 k USD. Ingen løbende licensomkostninger. |

## 9. Risici

1. **"Clean" kan blive "kedeligt"** – kræver løbende tilførsel af små detaljer (props, skilte, liv) for at matche
   kommercielle tycoon-spil. Prototypen viser, at det kan lade sig gøre, men katalogbredden er produktionsarbejde.
2. **Dybdesortering** af lange tribuner vs. sprites er heuristisk (topologisk sortering af footprints); enkelte
   overlap-glitches kan forekomme ved nye layouts → kræver faste plot-regler (min. 0,4 tile mellemrum).
3. **Performance på low-end Android** ved S4-kampdag uden caching (målt ~25 ms JS i prototypen) – caching er ikke
   valgfri i produktion.
4. **Ny native dependency** (react-native-skia) → EAS-build, app-størrelse +≈3–6 MB, test på begge platforme.
5. **Portræt-format**: 2:1-diamanten er bred; på telefon zoomes ind (kernen fylder skærmen, siderne panoreres).
   Oversigten fungerer bedst i landscape/pinch-ud.
6. **CC0-assets**: kenney.nl og opengameart.org er blokeret fra sandkassen (proxy 403), så licenser kunne ikke
   verificeres – der er derfor **ingen** tredjeparts-assets (se `LICENSES.md`). CC0-rasterpakker passer desuden
   dårligt til procedurel omfarvning; de kunne højst bruges til neutrale fyld-props (træer, biler) efter manuel
   licenstjek.
7. Identiteterne findes ikke i spillets data endnu (spil-design-afhængighed).

## 10. Filer

```
CLAUDE_REVIEW/visual/direction-a/
├── README.md          (dette dokument)
├── LICENSES.md        (ingen tredjeparts-assets)
├── prototype/
│   ├── index.html     (UI-skal, HUD, dock, info-panel)
│   ├── engine.js      (iso-projektion, farve/lys-model, primitiver, face-transform, crest)
│   ├── art.js         (personer, køretøjer, natur, baner, tribuner, bygninger Lv1–4)
│   ├── scene.js       (layout pr. trin × identitet, jordlag, dybdesortering)
│   └── app.js         (kamera, gestures, render-loop, liv/animation, hit-test, panel, upgrade-preview)
└── screenshots/       (25 PNG'er, se afsnit 2)
```
