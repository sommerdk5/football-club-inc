# V2 · 02 Dynamisk detaljeniveau (LOD) og performance

> **Alle tal her er estimater.** De er ikke målt på enhed. V0-spikens web-FPS (17–34 på swiftshader) siger intet om iPhone. Tallene skal bekræftes med iPhone-testen (`README.md` og `IPHONE-TEST.md`), før de låses.

## Mål
- Stabil **60 fps** på 60 Hz-iPhones og **aldrig under ca. 45 fps** (worst frame ≤ 33 ms i 99 % af frames) på iPhone 12-klassen.
- ProMotion: 120 Hz kun ved pan og pinch. Ellers capper vi til 60. Det sparer batteri.
- Stabilitet går forud for mængden: 300 animerede figurer er **ikke** et krav. Figurtallet er et budget, der justeres af målt frame-tid.

## 1. Zoom-trin (skala = css-px pr. spil-px)

| Trin | Skala | Tegnes | Tegnes ikke |
|---|---|---|---|
| **Oversigt** | < 0.35 | statisk lag (land, veje, stier, hække, baner, bygninger, træer); crowd som **densitetsprikker** (1 rect pr. fan, eller én tilet tekstur pr. zone); flag som stænger; P-pladsbiler som farvede firkanter; campusblokke | figur-sprites, bolde, niveau-pynt, vejstriber, skilttekst, flag-animation |
| **Mellem** | 0.35–0.9 | + figur-sprites efter budget (crowd > budget → prikker), flag animeret (3 fps-trin), vejstriber, skilte | bolde ved < 0.5, niveau-pynt ved < 0.5, vektortekst på facader < 0.6 |
| **Nær** | ≥ 0.9 | alt, også bolde, pynt, facadetekst og fuld flag-animation (6 frames); over budget **droppes** figurer længst fra skærmens midte i stedet for at blive prikker | – |

Overgange har en hysterese på ±8 %, så trinene ikke blinker under pinch. Skift af trin sker først ved gestus-slut (committed camera), ligesom den eksisterende `detail`-flag.

## 2. Culling
- **Statisk lag:** pr. distrikt et `SkPicture` (se §4) med kendt bbox. Distrikter uden for viewport + 25 % margin springes over (`drawPicture` kaldes ikke).
- **Dynamiske lag:** figurer, biler og flag ligger i et spatial grid (celle 8×8 verdensenheder). Kun celler i viewport + margin itereres. Kostprisen er O(synlige celler), ikke O(alle actors). Det er samme princip som nuværende `visiblePitchPlots()`.
- **Baner over loftet:** campusblokke er ét Picture pr. blok. Over 10 blokke vises kun synlige.
- I mocken viser bundlinjen `culled` (fx 100 t hjem: 4–12 objekter culled; ved oversigt 0, fordi alt er i billedet).

## 3. Figurbudget pr. enhedsklasse (frame-tids-feedback, ikke modellister)

| Klasse | Startbudget figurer (synlige) | Flag animeret | Crowd-prikker |
|---|---|---|---|
| **A** (høj) | 320 | alle synlige | ubegrænset (billige) |
| **B** (standard, startværdi) | 160 | ≤ 24 | ja |
| **C** (lav, Low Power Mode / termisk) | 60 | ≤ 8, 2 fps | ja |

Sådan styres budgettet:
- **Start i B.** Mål UI-trådens frame-tid (Reanimated `useFrameCallback` delta) i et glidende vindue på 2 s.
  - p95 > 20 ms i 2 vinduer i træk → **ned** én klasse (eller −25 % budget).
  - p95 < 13 ms i 10 s → **op** (+15 %, loft 320).
- Asymmetrisk: hurtigt ned, langsomt op. Ingen enhedsmodel-lister.
- Budgettet huskes pr. session i hukommelsen (intet save-felt). Det må gerne gemmes i AsyncStorage som en ikke-spil-præference.
- **Prioritet inden for budget:**
  1. stewards og forpladsens crowd tættest på midten,
  2. spillere på synlige baner (≤ 6 pr. bane),
  3. resten.

  Trænere og bolde vises altid som mindst én figur pr. synlig bane, så købet kan ses.
- `ProcessInfo.thermalState ≥ serious` eller Low Power Mode → klasse C.

## 4. Statisk lag-caching (Skia Picture)
- **Lag 0, "Omgivelser":** marker og trægrupper uden for landet. Optages én gang pr. landomrids.
- **Lag 1, "Grund":**
  - land-celler, sokkel, veje, stier, fliser, hække, hegn,
  - bane-sprites, seniorbane, flade P-pladser,
  - campusblokke, malet mærke.
- **Lag 2, "Bygninger":** depth-sorterede bygnings-sprites, træer, niveau-pynt, port og skilte. Det dækker både hverdag og kampdag, fordi `-md`-tribuner og tændte master er sprite-varianter.
- Lag 1 og 2 opdeles i **distrikts-Pictures** (kerne, campus pr. klynge, stadion, fan street, transport, kontorpark), så et køb kun genoptager ét distrikt.
- **Genoptag kun ved:**
  1. køb eller niveaustigning (relevant distrikt),
  2. kampdag-toggle (stadion, transport og fan street),
  3. palet-ændring (alle),
  4. LOD-trinskift (kun pynt og tekst er LOD-afhængige: to Picture-varianter pr. distrikt, lazy).

  Aldrig pr. frame.
- **Dybde-fletning af dynamik:**
  - Figurer bag en bygning tegnes i et Atlas-pass *før* distriktets bygningspicture.
  - Figurer foran tegnes efter. Det sker pr. distrikt, så der kun er 2 Atlas-kald pr. synligt distrikt.
  - Fejl inden for et distrikt er acceptable: crowd står på fliser, ikke inde i bygninger.
- **Budget:**
  - Optagelse af et distrikt: < 8 ms (est.). Det sker uden for gestus. Ved køb vises den gamle Picture, til den nye er klar (1 frame).
  - Hele scenen ved fixture-skift: < 40 ms (est.).

## 5. Animation, throttling og baggrund
- **Ét frame-callback** driver flag, figurer og biler. Ingen React-state pr. frame.
- **Idle:** ingen gestus i 8 s og ingen kampdag → 30 fps for animationer. Pictures tegnes stadig kun, når kameraet ændrer sig.
- **Idle-crowd:** når kampdagsfasen er `quiet`, bevæger kun spillere sig (langsom vandring). Biler parkerer, så de er statiske og kan gå ind i lag 2.
- **Baggrund:** `AppState !== 'active'` → frame-callback stoppes helt. Tab ikke fokuseret (Grounds-tab skjult) → stoppes.
- **Ude af syne:** animationer for distrikter uden for viewport opdateres ikke. Deres tid fryses og fortsætter deterministisk ud fra `t`.

## 6. Reduce motion (`AccessibilityInfo.isReduceMotionEnabled`)
- Flag står stille på frame 0, figurer står stille, og der er ingen bilkørsel.
- Kampdag vises udelukkende statisk: `-md`-tribuner, tændte master og crowd-prikker/-sprites.
- Kamera-fly-to bliver til et øjeblikkeligt skift. Landudvidelsens "græs ruller ud" bliver til en fade på 150 ms.
- Fps capper til 30 uden for gestus.

## 7. Hukommelsesbudget (estimat)

| Post | Estimat | Kommentar |
|---|---|---|
| Farvede sprite-teksturer, *kun brugte tiers* | 12–20 MB | V0 loadede alle 487 filer (~30 MB GPU ved Showcase). V2 loader pr. synlig nøgle og tier. 100 t bruger ca. 45 unikke sprites. |
| Atlas: figurer, biler, bus, flag-frames | 4–5 MB | som V0 (4.4 MB) |
| Pictures (distrikter × 2 LOD-varianter) | 2–6 MB | display lists, ikke bitmaps |
| Campusblokke (vektor) | < 1 MB | |
| **I alt Grounds V2** | **≈ 20–32 MB** | loft 40 MB; over loftet: fjern teksturer for tiers, der ikke er i brug, og andet LOD-sæt |

Fallback: ved hukommelsesadvarsel (`memoryWarning`) skal tekstur-cachen tømmes til det synlige, og budgettet sættes til klasse C. Ved gentagelse inden for 60 s skiftes der til den nuværende SVG-Grounds (flag i hukommelsen; ingen save-felter).

## 8. Forventet belastning (100 t, kampdag, hjem-visning, klasse B)
- Draw-kald: ca. 8 distrikts-Pictures + 2–4 Atlas-kald + 1 kald til prikker ≈ **15 kald/frame** (est.).
- Mocken tegnede 39 sprites og 160 figurer (+754 som prikker) i samme udsnit; se `renders/report.json`.
- **Hypotese:** UI-tråd 6–10 ms/frame på iPhone 12 (A14). Skal **måles**.

## 9. Måleplan (inden V2-implementering låses)
1. Kør V0-spiken med 0/150/300/600 figurer (IPHONE-TEST.md) for at kalibrere klassegrænser.
2. Prototype af distrikts-Pictures + spatial grid i spiken (bag dev-route). Mål fps ved pan og pinch på 100 t kampdag og på stresstest (90 baner).
3. Kør 5 min stresstest for termisk drosling. Bekræft, at budget-regulatoren falder til C i stedet for at hakke.
4. Lås tallene i dette dokument, og fjern "est."-mærkerne.
