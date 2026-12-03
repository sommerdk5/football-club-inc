# Visual Grounds V0: Skia-spike og A + C-spritekatalog

Branch: `claude/visual-grounds` (fra origin/main). Den er separat fra L1/TestFlight. Den er ikke merget, der er ingen PR, og intet er udgivet.
**Nuværende Grounds er IKKE erstattet.** Intet eksisterende skærmbillede importerer de nye filer, og den eneste vej ind er en dev-route uden link.

## Hvad er lavet

| Del | Filer |
|---|---|
| Bake-værktøj (kun build-time, importeres ikke af appen) | `artifacts/club-empire/tools/grounds-art/` (se README der) |
| Bagt katalog (WebP lossless + manifest) | `artifacts/club-empire/assets/grounds-v2/{sprites/*.webp, sprite-manifest.json, LICENSES.md}` |
| Statisk require-map til Metro | `artifacts/club-empire/components/grounds-v2/spriteSources.ts` (genereret) |
| Layout fra rigtig spiltilstand (read-only) | `artifacts/club-empire/components/grounds-v2/layout.ts` |
| Rigtige tidslinje-saves (seed 7) | `artifacts/club-empire/components/grounds-v2/fixtures/state-{10min,1h,10h,100h}.json` |
| Skia-spike | `artifacts/club-empire/components/grounds-v2/SkiaSpike.tsx`, `SpikeHost.tsx`, `SpikeHost.web.tsx` |
| Dev-route | `artifacts/club-empire/app/dev/grounds-skia.tsx` (redirect til `/` i prod uden flag) |
| Web-bypass for `/dev/*` (kun når `EXPO_PUBLIC_GROUNDS_SPIKE=1`) | `artifacts/club-empire/app/_layout.web.tsx` |
| Afhængighed | `@shopify/react-native-skia` 2.14.0 i `artifacts/club-empire/package.json` og `pnpm-lock.yaml` |

Der er ingen ændringer i økonomi, saves, køb, reklamer eller app.json/eas.json.

### Katalog (A + C)
- **Stil:**
  - A's geometri, lys og palet.
  - C's ekstra geometri: sokler, brystninger, sprosser, tagaggregater, baldakiner og skilte.
  - Kun overflader der kan læses på telefon-zoom: murstensforbandt, tagsten, brædder og vinduesrammer.
  - Ingen mikro-teksturer (puds-prik, pladefuger, fine ribber og tag-grus er slået fra; `?micro=1` slår dem til igen).
- **Mål:** Bagt på spillets egne plots: `GROUND_FACILITIES`, `OFFICE_PLOTS`, `ACADEMY_PLOT` og `SERVICE_PLOTS` × `TIER_STEPS` [1,3,6,12].
  - Tribunedybden følger `standGeometry`.
- **Omfang:**
  - 105 bygningsindgange, heraf 33 nye.
  - 11 kontorer: 10 forskellige, men sammenhængende kontorer plus HQ, samt 4 tomme grunde.
  - VIP-boks, SoMe-center, toiletter, stewards, marketing-stand, rekruttering, hjørner, storskærm, bue og lysmaster (slukket/tændt).
  - Kampdagsvarianter af alle tribuner.
  - 10 flag-animationer (6 frames) og 19 figur/bil/bus-sprites.
  - 487 filer, **3,25 MB WebP** i alt.
- **Genfarvning efter klubfarver:**
  - Hver sprite bages tre gange (K/P/S), og runtime beregner `K + p·(P−K) + s·(S−K)`.
  - Valideret mod en direkte gengivelse i Navy/Guld: middelfejl 0,05/255, maks 10/255 (1 pixel i shop@4).
- **Vektor i stedet for billeder:**
  - Klubmærke, klubnavn, al skilttekst og flag ligger ikke i billederne. De gemmes som vektor (`vec`) og tegnes af appen, i overensstemmelse med ART_LICENSE.md.
- **Licens:** Alt er egen kunst, genereret med kode. Der er ingen tredjeparts- eller CC0-filer (`assets/grounds-v2/LICENSES.md`).

### Spike (Skia)
- **Statisk verden:** Hele den statiske verden er ét optaget `SkPicture`.
- **Farvning:** Sprites farves én gang pr. palet med en SkSL-shader. På native sker det på GPU-offscreen; på web sker det på CPU, fordi CanvasKit ellers opretter en WebGL-kontekst pr. surface.
- **Flag og figurer:** Tegnes i ét `Atlas` og animeres af `useFrameCallback`.
- **Kamera:** Pan og pinch med RNGH (pan og pinch samtidigt, fokuspunkt bevares).
- **FPS-overlay:**
  - UI-tråd: fps og værste frame-tid i ms.
  - JS-tråd: fps.
  - Antal sprites, flag og figurer, farvningstid, MB for farvede teksturer og atlas, samt indlæsningstid.
- **Knapper:**
  - 10min / 1h / 10h / 100h (rigtige saves, trin 1/2/2/4).
  - Kampdag.
  - Showcase (VIP niveau 12 og alle kontorer ejet).
  - 0 / 150 / 300 / 600 figurer.

## Verifikation (i denne session)
- `pnpm run typecheck` (rod): OK for alle projekter.
- `expo export -p ios`: OK (3117 moduler, 24 MB inkl. assets).
- `EXPO_PUBLIC_GROUNDS_SPIKE=1 expo export -p web`: OK. Spiken renderer i headless Chrome; se skærmbilleder nedenfor.
- FPS på web var 17–34 i denne container. Det er software-GL (swiftshader) på en delt maskine og siger **intet** om iPhone. Det er derfor, testen på en rigtig enhed nedenfor er nødvendig.

## Leverancer (absolutte stier)

### Kontaktark (alle bygninger, alle niveauer, nærbillede)
- /home/user/fci-visual-grounds/CLAUDE_REVIEW/visual-grounds/sheets/01-kerne-klubhus-omklaedning-akademi.png
- /home/user/fci-visual-grounds/CLAUDE_REVIEW/visual-grounds/sheets/02-service-shop-mad-parkering.png
- /home/user/fci-visual-grounds/CLAUDE_REVIEW/visual-grounds/sheets/03-nye-smaabygninger.png
- /home/user/fci-visual-grounds/CLAUDE_REVIEW/visual-grounds/sheets/04-tribuner.png
- /home/user/fci-visual-grounds/CLAUDE_REVIEW/visual-grounds/sheets/05-tribuner-kampdag.png
- /home/user/fci-visual-grounds/CLAUDE_REVIEW/visual-grounds/sheets/06-stadion-ekstra.png
- /home/user/fci-visual-grounds/CLAUDE_REVIEW/visual-grounds/sheets/07-baner.png
- /home/user/fci-visual-grounds/CLAUDE_REVIEW/visual-grounds/sheets/08-kontorer.png
- /home/user/fci-visual-grounds/CLAUDE_REVIEW/visual-grounds/sheets/09-genfarvning-4-paletter.png

### Trin 1–4-oversigt fra rigtige tidslinje-tilstande
- /home/user/fci-visual-grounds/CLAUDE_REVIEW/visual-grounds/oversigt/kontaktark-trin-1-4-oversigt.png
- /home/user/fci-visual-grounds/CLAUDE_REVIEW/visual-grounds/oversigt/oversigt-10min.png
- /home/user/fci-visual-grounds/CLAUDE_REVIEW/visual-grounds/oversigt/oversigt-1h.png
- /home/user/fci-visual-grounds/CLAUDE_REVIEW/visual-grounds/oversigt/oversigt-10h.png
- /home/user/fci-visual-grounds/CLAUDE_REVIEW/visual-grounds/oversigt/oversigt-100h.png
- /home/user/fci-visual-grounds/CLAUDE_REVIEW/visual-grounds/oversigt/oversigt-100h-md.png
- /home/user/fci-visual-grounds/CLAUDE_REVIEW/visual-grounds/oversigt/oversigt-100h-showcase-md.png

### Web-skærmbilleder af selve Skia-spiken
- /home/user/fci-visual-grounds/CLAUDE_REVIEW/visual-grounds/web-spike/web-01-100h-kampdag-showcase-oversigt.png
- /home/user/fci-visual-grounds/CLAUDE_REVIEW/visual-grounds/web-spike/web-02-100h-kampdag-stadion-zoom.png
- /home/user/fci-visual-grounds/CLAUDE_REVIEW/visual-grounds/web-spike/web-03-100h-kontorkvarter-showcase-zoom.png
- /home/user/fci-visual-grounds/CLAUDE_REVIEW/visual-grounds/web-spike/web-04-10h-trin2-zoom.png
- /home/user/fci-visual-grounds/CLAUDE_REVIEW/visual-grounds/web-spike/web-05-1h-trin2-zoom.png
- /home/user/fci-visual-grounds/CLAUDE_REVIEW/visual-grounds/web-spike/web-06-10min-trin1-zoom.png

## Expo Go-testvejledning (iPhone)

> Enkel trin-for-trin-version for ikke-udviklere (separat Repl, ingen builds): [IPHONE-TEST.md](IPHONE-TEST.md).

Formål: at måle FPS på trin 4 på kampdag, hukommelse, varme og pinch-følelse på en rigtig iPhone.

### 1. Start
```sh
git fetch origin && git checkout claude/visual-grounds
pnpm install
cd artifacts/club-empire
npx expo start --tunnel          # eller uden --tunnel, hvis iPhone og Mac er på samme Wi-Fi
```
1. Scan QR-koden med iPhone-kameraet, så appen åbner i **Expo Go** (SDK 58).
2. Åbn spiken. Er Metro startet med `EXPO_PUBLIC_GROUNDS_SPIKE=1` (dev-mode), åbner appen selv spiken ved start (`app/_layout.tsx`, kun `__DEV__`). Ellers:
   - Ryst telefonen og vælg Dev Menu. Kopiér serveradressen, og åbn `exp://<host>/--/dev/grounds-skia` i Safari.
   - Lav en QR-kode til det link.
3. Skærmen hedder "Grounds V0 · Skia spike". Første indlæsning tager et par sekunder (dekodning og farvning); se "load" og "tint" i overlayet.

**Produktionslignende JS (anbefalet til FPS-tal):** stop Metro og start igen med
```sh
EXPO_PUBLIC_GROUNDS_SPIKE=1 npx expo start --tunnel --no-dev --minify
```
I dev-mode er JS-tallet lavere end i en rigtig build. UI-tallet (Skia/Reanimated) er det vigtigste.

**Hvis Expo Go melder fejl om Skia:** notér fejlteksten. Så kræver det en dev-build, som **ikke** skal laves nu.

### 2. FPS-matrix (trin 4, kampdag)
Vælg **100h**, slå **Kampdag** og **Showcase** til (gul = til). Kør hver række i cirka 10 sekunder, og aflæs overlayets første linje: "UI x fps · worst y ms · JS z fps".

| Figurer | Stille | Pan (kontinuerligt træk) | Pinch ind/ud |
|---|---|---|---|
| 0 | | | |
| 150 | | | |
| 300 | | | |
| 600 | | | |

Gentag rækken med 300 figurer for **10h** (trin 2) og **10min** (trin 1).

Godkendelseskriterier:
- UI ≥ 55 fps (60 Hz-iPhone) og worst ≤ 33 ms ved 300 figurer.
- På ProMotion-iPhones (Pro-modeller) kan UI vise op til 120 fps. Notér telefonmodel og iOS-version.

### 3. Hukommelse
Instruments kan ikke kobles på Expo Go, så brug disse stedfortrædere:
- **Overlayets MB-tal:** "tinted X MB + atlas Y MB". Ved 100h Showcase forventes cirka 30 + 4,4 MB GPU-teksturer.
- **Fixture-skift:** skift hurtigt frem og tilbage mellem 10min, 100h, Kampdag og Showcase cirka 10 gange. Notér om appen genstarter, lukker eller hakker (det tyder på hukommelsespres).
- **Systemoverblik (valgfrit):** Indstillinger → Generelt → iPhone-lagerplads viser ikke RAM. Brug i stedet "app lukket i baggrunden" som signal: gå til Hjem i 30 s og tilbage. Bliver spiken genindlæst fra bunden?
- Præcise tal kræver en senere EAS dev-build med Xcode Instruments (ikke nu).

### 4. Varme og batteri
1. Notér batteriprocenten.
2. Vælg 100h, Kampdag, Showcase og **600** figurer. Lad den stå i 5 minutter med skærmen tændt, og pan lidt ind imellem.
3. Notér herefter:
   - FPS ved start og efter 5 minutter (falder den = termisk drosling).
   - Om bagsiden af telefonen er kold, lun eller varm.
   - Batterifald i %.
4. Gentag kortere (2 minutter) med **Strømsparetilstand** slået til. iOS begrænser så ofte til 30 fps.

### 5. Pinch-følelse (subjektivt, 1–5)
- **Fokuspunkt:** bliver punktet mellem fingrene stående under pinch, eller "glider" verden?
- **Overgange:** er der hop, når én finger løftes midt i en pinch, eller ved overgangen fra pinch til pan?
- **Skarphed:** sprites er bagt til cirka 1,3× zoom på @3x-skærme, så forvent blødhed ved maks zoom. Er det acceptabelt?
- **Responstid:** føles pan "klæbet" til fingeren?

Send tabellen, model/iOS og noter tilbage. Skærmbilleder af overlayet er nok.

## Kendte begrænsninger i V0 (bevidst)
- **Lagdeling:** Flag og figurer tegnes oven på alle bygninger. Der er ingen dybde-fletning endnu (V1).
- **Flagfarver:** Flag med tre farver bruger kun A/B, når C ≠ A.
- **Tribunedybde:** Tribunedybden er pr. tier (1/3/6/12), ikke kontinuerlig pr. niveau.
- **VIP og storskærm:** VIP-boksens højde følger ikke nordtribunens højde, og storskærmens placering er tilnærmet.
- **Tekst:** Skilttekst tegnes med Inter Bold som tilnærmelse.
- **Indlæsning:** Spiken loader og farver alle 487 filer ved start (worst case). V1 bør loade pr. synlig sprite/tier.
- **Ingen interaktion:** Der er ingen tryk på bygninger eller previews. Spiken er kun til render og performance.

## Tidsforbrug og estimat
- **Brugt agent-tid på V0:** cirka 1 agent-time vægur (13:12–14:05 UTC). Det omfatter katalog, bake, spike, ark, oversigter, eksporter og docs.
- **Revideret estimat (agent-timer, ekskl. ventetid på ejer og enhedstest):**

| Fase | Indhold | Estimat |
|---|---|---|
| V1 | Skia-Grounds bag feature-flag i den rigtige tab:<br>- dybde-flettede figurer og flag<br>- tryk på bygning, preview og upgrade-hooks fra den eksisterende Grounds<br>- lazy load pr. tier<br>- kontinuerlig tribunedybde<br>- VIP på nordtribunen<br>- tekst-/mærkeparitet med den nuværende Grounds<br>- tests | 6–9 t |
| V2 | Polish og performance:<br>- @2x/@3x-varianter eller vektor-overlay ved høj zoom<br>- kampdags-crowd og trafik<br>- dag/nat og vejr fra den eksisterende Grounds<br>- hukommelsesbudget pr. enhed<br>- fallback til den nuværende Grounds på svage enheder | 5–8 t |
| V3 | Udrulning:<br>- A/B bag remote flag<br>- fjern den gamle Grounds efter godkendelse<br>- art-QA på alle 11 kontorer × paletter<br>- App Store-skærmbilleder | 3–5 t |
| **I alt** | | **14–22 agent-timer** |

Den største usikkerhed er iPhone-målingerne ovenfor. Ligger UI under 50 fps ved 300 figurer, skal V2 have cirka 3 timer ekstra (færre figurer eller instancing pr. tier).
