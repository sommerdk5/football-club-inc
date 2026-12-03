# 04 – Integrationsplan (ikke implementering)

Mål: En valgt retning erstatter/udvider `Grounds` uden at røre økonomi, saves, RNG, reklamer eller køb. Planen forudsætter anbefalingen i `02` (Skia + sprite-atlasser + RNGH). Den er uafhængig af L1 og skal først startes efter ejerens godkendelse af en prototype.

## 1. Den faste grænse (kontrakt)

`Grounds` har i dag én kontrakt, og den bevares 1:1:

```ts
<Grounds game={game}
  onPitch onBuilding(key) onOffice(key) onStadium(key?) onBuildStadium onAcademy onGestureActive(active) />
```

- Den nye visning modtager **kun** `game` (read-only) og kalder **kun** de eksisterende callbacks. Køb sker som i dag i `GroundUpgrade.tsx` → `dispatch(action)` → `engine.act`. Den nye visning importerer aldrig `dispatch`, `act`, `advance`, `rand`, `savePersistence`, `ads*`, `InterstitialPacer`, `revenueCatProducts`, `shopApi` eller `CashShop`.
- **Ingen nye save-felter.** Kameraposition, valgt zoom, "set trin-animation" osv. holdes i komponentstate eller i en separat UI-nøgle i AsyncStorage (ikke i `Game`). Trin og identitet *afledes* af `Game`.
- **Ingen ny RNG.** Variation (fx hvilke fans der vifter) bruges med deterministisk hash af id'er (som `playerPos` i dag), aldrig `rand(g)`.
- **Reklamefrekvens uændret.** `onGestureActive` bruges kun til at låse ScrollView som i dag. Den må ikke påvirke `InterstitialPacer`.

Det kan sikres med en ny check-test (`game/visual-boundary.check.ts`), der læser kildefilerne i `components/grounds2/**` og fejler, hvis de importerer de forbudte moduler, og en test der kører `clubStage`/`identityTheme` på `fixtures` og bekræfter, at `Game` er uændret (deep-equal før/efter).

## 2. Faser

### Fase 0 – Spike på fysisk iPhone (før 1.2, ca. 3–5 dage)
- Dev-build (EAS development profile, uden at ændre `eas.json`s produktionsprofiler) med Skia tilføjet bag et dev-flag.
- Testscene: trin 4 + kampdag med statisk lag som `Picture` og 150 Atlas-figurer, RNGH-kamera.
- Mål budgetterne i `02 §4`. **Go/no-go**: hvis frame-tid eller termik fejler, skaleres figurbudget og detaljeniveau ned, før kunst produceres i stor skala.

### Fase 1 – version 1.2: "Ny motor, samme verden + trin 1 og 4" (ca. 4–6 uger)
1. `game/grounds.ts`: tilføj `clubStage(g)` og `identityTheme(g)` (returnerer `emerging`, indtil L2 leverer identitet). Rene funktioner + check-tests. Ingen ændring af eksisterende funktioner.
2. `components/grounds2/`: Skia-canvas, RNGH-kamera (pan, pinch med anker, inerti, dobbelttryk-zoom, knapperne som i dag), RN-overlay til etiketter, genbrug af hit-test.
3. Kunst for **trin 1 og trin 4** fuldt ud, og trin 2–3 med eksisterende bygningstrin i ny stil (de fleste bygninger har allerede 4 trin via `TIER_STEPS`).
4. Spillere som figurer (atlas med 4–8 retninger × 2–4 gang-frames, tintet i afdelingsfarve), bold, trænere.
5. Feature flag `visualV2` (lokal UI-indstilling under More → Settings, default **fra** i første TestFlight, så den gamle `Grounds` er fallback). Den gamle `Grounds` slettes først i 1.3.
6. Club-fanen: valgfri "fuldskærmskort"-knap (modal), så verdenen kan opleves uden HUD/ligakort. Det er en ren layoutændring.

### Fase 2 – version 1.3: "Levende imperium" (ca. 4–6 uger)
1. Kunst for trin 2 og 3, overgangsanimation ved trinskift (én gang, kan springes over, respekterer Reduce Motion).
2. Omgivelser der vokser (landsby → forstad → by → skyline), trafiktyper pr. trin, aften-kampdag med flodlys.
3. Identitetssignaturer, koblet til rigtig L2-identitet, når den findes. Ellers forbliver de bag dev-flag.
4. Kompakt campus-layout for mange baner (kun præsentation).
5. Fjern gammel `Grounds` + `IsometricSprite` (eller behold som web/landing-fallback).

**Samlet estimat:** 9–14 udviklerugers arbejde inkl. kunstproduktion med gratis/egne assets (se `06`). Betalt kunst kan afkorte kunstdelen, men er ikke nødvendig. Retning-specifikke estimater vurderes i `05-sammenligning.md`.

## 3. Test

| Niveau | Hvad | Hvor |
|---|---|---|
| Enhed (Node, `*.check.ts`) | `clubStage` monoton over alle fixtures og simulerede forløb. Trin falder aldrig ved nedrykning/downsize. Grænsetest for imports. `Game` uændret efter visning | CI |
| Golden/regression | Eksisterende `engine.check`, `save-compat.check`, `offline.check`, `adPolicy.check` skal være uændret grønne (beviser, at intet i økonomi/saves/reklamer er rørt) | CI |
| Web-screenshots | Harness (`harness/`) for 4 trin × 3 farvesæt × kampdag. Kun visuel regression, ikke ydelse | Lokalt/CI |
| **Fysisk iPhone (krævet)** | FPS/frame-tid, termik, hukommelse, app-størrelse, Reduce Motion, Low Power Mode, VoiceOver, gestus-præcision, baggrund/forgrund, gamle saves (se `02 §6`) | TestFlight på iPhone 12-klasse + nyere |

## 4. Risici

| Risiko | Afbødning |
|---|---|
| Skia øger app-størrelse mere end forventet | Mål i fase 0. Komprimér kunst (WebP), drop @3x |
| Kunstproduktion bliver flaskehals | Pipeline-først (Blender-skabelon, fælles lys/kamera, batch-render). Start med trin 1 + 4 |
| Merge-konflikt med L1 (Club-fanen, `index.tsx`) | Grounds-kontrakten er uændret. Kun én linje i `index.tsx` (vælg komponent efter flag). Integrér efter L1-merge |
| Identitet findes ikke før L2 | Parameter med standard `emerging`. Ingen afhængighed i 1.2 |
| Tilgængelighed (tekst i canvas) | Al tekst i RN-overlay. `accessibilityLabel` på containeren bevares og udvides med trin |
