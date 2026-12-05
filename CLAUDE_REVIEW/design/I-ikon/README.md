# I · App-ikon – nye, mere professionelle bud

**PROTOTYPE – ikke testet på en rigtig iPhone.** Håndtegnet SVG (ingen billed-AI, ingen betalte tjenester). Ingen tekst i ikonet; navnet under ikonet er "FC Inc.".

Se først: `ark/01-ikon-sammenligning.png` (eller `.pdf`) – nuværende ikon mod de tre bud i stort format, faktiske størrelser (180/120/80/58 px), lys og mørk hjemmeskærm, Spotlight/Indstillinger og iOS 18 mørk/tonet.

## De tre bud (runde 2)

| | Bud | Hvad det er |
|---|---|---|
| 1 | **E · Kronet skjold** (`E2-kronet-skjold`) | Videreudvikling af dagens ikon: guldskjold, krone, bold. Kun de tre ting, tegnet rent med ét lys fra venstre. |
| 2 | **K · Kronebolden** (`K2-kronebolden`) | Kun en stor bold med krone: "den største klub". Stærkeste silhuet i små størrelser. |
| 3 | **A · Projektørskjold** (`A2-projektoerskjold`) | Retning A gjort ordentligt: guldskjold med oplyst bane, to projektører og en guldstjerne. |

## Rangering

1. **E · Kronet skjold – anbefales.** Spillerne genkender det (skjold, krone, bold, guld), men uden tekst, rod og dobbeltramme. Tydeligt ned til 58 px. Mørk og tonet iOS 18-udgave findes (`E2-kronet-skjold-dark`, `E2-kronet-skjold-tinted`).
2. **K · Kronebolden.** Mest "spil-agtig" og tydeligst i de mindste størrelser. Vælg den, hvis I hellere vil skille jer ud end bevare genkendelsen. Siger mindre "klub/firma".
3. **A · Projektørskjold.** Bedst til stemningen "aftenkamp på stadion", men flest små dele (projektørerne bliver til prikker ved 58 px) og mindst genkendelse.

## Min egen gennemgang

Runde 1 havde seks idéer (`runde1/`). Jeg så dem selv i 120 px og 58 px:

- **Fravalgt:** T · Lystårnet (tydeligt, men ligner et hvilket som helst sportsapp), M · Klubmønten (læses som mønt/casino; guld-på-guld forsvinder småt), S · Guldstadion (bliver en flad oval "tallerken" ved 58 px).
- **Rettet i runde 2:** bolden havde en tegnefejl i kanten (rettet: ægte 3D-bold med korrekt kant), lysere hvide felter, ny krone (buet bånd, guldkugler, facetter i stedet for flad), mindre grå "tåge" i baggrunden, større bold i E, rigere bane og renere horisont i A.
- **Tilbage som svagheder:** bolden er stadig lidt "glat vektor" sammenlignet med en malet illustration; kronens facetter er svage; A's projektører er for små til de mindste størrelser.

## Runde 3 – kun retning A (ejeren valgte A, ingen bold)

Se `ark/02-retning-A.png` (PDF udeladt: den blev 9,8 MB).

| Variant | Fil | Status |
|---|---|---|
| **A3b · Kun stråler** | `A3b-kun-straaler` (+ `-dark`, `-tinted`) | **Anbefales.** Lyset kommer fra hjørnerne, ingen små lamper. Roligst og tydeligst ved 58 px. |
| A3a · To master | `A3a-to-master` | Godt alternativ: to store projektører med 4 lamper og tynde master – man ser projektørerne, men lidt mere uro. |
| A3c · Krone | `A3c-krone` | Fravalgt: kronens takker bliver uro ved 58 px og trækker mod det gamle ikon. |

Ændret fra A2: hele skjoldet er nu bane (ingen tribune/himmel inde i skjoldet), så det grønne læses småt; stribet græs med lys i midten og mørkere kanter; guldkant med ét lys fra øverst venstre; skarp facetteret stjerne med mørk kontur; ren nattehimmel med svage stjerner, ingen grå tåge; brede, bløde lyskegler i stedet for små lamper.
Begrænsninger som før: håndtegnet SVG, ikke set på en rigtig iPhone; græs og lys er stadig lidt "glat vektor" i 1024 px. Kilde: `src/variants.js`, ark: `src/sheetA.js`.

## Runde 4 – endeligt bud: A3c (ejeren valgte kronen)

Se `ark/03-A3c-endelig.png`.

- **Anbefales: `A3c2-krone-3takker`** (+ `-dark`, `-tinted` til iOS 18). Samme udtryk som A3c (krone på guldskjold, grøn bane, lyskegler), men kronen er gjort kraftig: tre store takker med dybe hak, bredt bånd, mørk kontur og skygge mod guldkanten, ingen små ædelsten. Kan ses som krone helt ned til 40 px.
- Alternativ: `A3c2-krone-5takker` – mere "kongelig" i stort format, men ligner en kam ved 40 px.
- Begrænsninger som før: håndtegnet SVG, ikke set på en rigtig iPhone; en illustrator bør male den endelige 1024-fil. Kilde: `src/variants.js` (`crown3`), ark: `src/sheet03.js`.

## Ærlige begrænsninger

- Tegnet som SVG af en kodeassistent – ikke en bestilt illustration. Kvaliteten er tydeligt over prototyperne i `H-opfoelgning`, men ikke på niveau med en professionel spilillustrator.
- **Ikke set på en rigtig iPhone.** Størrelser og afrundede hjørner er efterlignet i browseren (Chromium). Farver på en OLED-skærm kan se anderledes ud.
- Mørk/tonet udgave er lavet efter Apples princip (mørk = uden baggrund, tonet = grå udgave, som telefonen farver), men ikke kørt igennem Xcode/Icon Composer.
- Ikke juridisk tjekket for lighed med andre mærker. Motiverne er generiske (skjold, krone, bold) og tegnet fra bunden, men en varemærkesøgning bør laves før lancering.

## Hvad et endeligt ikon stadig mangler

1. En illustrator maler den valgte retning færdig i 1024 px (bold med syninger og læder-glans, krone og guld i højere detalje, finere lys) – brug E2-SVG'en som skitse/målfast forlæg.
2. Endelige mørk- og tonet-udgaver lavet i Apples værktøj (Icon Composer / Xcode asset catalog).
3. Test på 2–3 rigtige iPhones (lyst/mørkt baggrundsbillede, 58 px Indstillinger) og en A/B-test i App Store (produktsideoptimering) mod det nuværende ikon.
4. Udskift `artifacts/club-empire/assets/images/icon.png` (og evt. app.json) – **ikke gjort her** med vilje.

## Filer

- `svg/` – 1024 × 1024 SVG-masters runde 2 (fuld firkant, ingen egen ramme/hjørner).
- `png/` – PNG-render af samme + `_review-r2.png` (alle i 120/58 px på lys og mørk).
- `runde1/` – alle seks idéer fra runde 1 (SVG, PNG, kildekode) til sammenligning.
- `ark/01-ikon-sammenligning.html/.png/.pdf` – sammenligningsarket.
- `src/` – kildekode: `lib.js` (bold, krone, stjerne, skjold, guld), `concepts.js` (runde 2), `build.js` (SVG→PNG), `sheet.js` (arket). Kør `node build.js r2 && node sheet.js` i `src/`.
