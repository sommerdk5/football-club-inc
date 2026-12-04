# S3 · Trup og spillere: ungdom, senior, spillerkort, transfer og overgangsgruppe

**Status:** Kun prototyper (HTML/CSS → Playwright/Chromium, 390×844 pt @2x). Intet er testet på iPhone. Ingen app-kode er ændret. Alle tal (værdi, løn, stjerner, positioner) er **pladsholdere**. Navne, niveauer, aldre og klubdata kommer fra baseline-saves (`late-1000h`, `mid-10h`, `teams-60`).
**Grundlag:** BESLUTNINGSLOG gruppe 2, 6 og 7, `plan/alder/00–02`, `plan/09` (legendemærker) og S1 `tokens.css` v1. Følgende er taget fra S1: Big Shoulders til tal, Talent-farven `#D9467A`, homegrown-ikonet, stjernefarver, `--mat-navy` og den svævende fanebar.

## Leverancer (PNG ≤ 1,5 MB)
| Fil | Indhold |
|---|---|
| `01-foer-efter-senior-1000h.png` | Senior ~1000 t: før (sq-14) og efter, plus fuld længde |
| `02-foer-efter-children-10h.png` | 79 spillere / 8 hold: før (sq-02) og efter |
| `03-foer-efter-academy-60hold.png` | 15 hold / 300 spillere: før (sq-15) og efter |
| `04-foer-efter-spillerkort.png` | Før (sq-07) og efter i 3 versioner: talent 14 år, senior 30 år i sin bedste alder, veteran 36 år i Farewell Season |
| `05-foer-efter-salg-og-oprykning.png` | Før (sq-08). Efter: salg med 2 tryk og konsekvenser, Undo-toast, massesalg, positionsbevidst oprykning |
| `06-ny-stort-talent.png` | **NY:** "A rare talent has joined your academy" |
| `07-ny-overgangsgruppe.png` | **NY:** gammel prototype 07 (forældet) mod 6×6-gruppen, fuld gruppe ved årgangsskifte og auto-salg i historikken |
| `08-ny-saesonafslutning-generationer.png` | **NY:** generationsoverblik ved sæsonslut (debutanter, afsked, aldersfordeling) |
| `screens/*.png`, `screens/full/*.png` | Enkeltskærme @2x og fulde længder @1x |
| `src/` | Generator: `node src/gen.js` laver skærme, `node src/sheets.js` laver ark. Kør med `nice -n 19` |

## Bevar
- **Navy header, kridtkort, pilleknapper med bundkant og niveau-cirklen i afdelingsfarve.** De er genkendelige og fungerer.
- **Navy ligakortet øverst i ungdomsafdelinger.** Det er gjort kompakt, ikke fjernet.
- **HOMEGROWN og karrierespor** (C1). Begge er løftet frem som ikon og rejse-tidslinje.
- **Automatisk startopstilling.** "Starting XI · picked automatically" er kun en visning. Der er ingen taktik, ingen opstilling og intet attributgitter.

## Ændr, og hvorfor
1. **Rækken er arbejdsfladen.** Hver række viser navn, flag, homegrown, status, position, alder, potentiale (★), løn og en **Sell-knap med fast pris**. Salg, oprykning og overblik kræver ikke kortet. (Beslutning 7.)
2. **Trupkort i stedet for tekstvægge.** Kortet viser 25 pladser, styrke pr. linje (GK/DEF/MID/FWD), den tyndeste linje fremhævet, **én** anbefaling og en overgangsgruppe-linje. De 6 `Muted`-afsnit flyttes til "Tips". "Upgrade amount" og "Train all" samles under listen i "Development".
3. **Mange spillere:** "Needs you" (klar eller ved aldersgrænsen) står øverst, og holdene vises som sammenklappede rækker med division, placering, form og antal klar. Alle spillere kan stadig nås med ét tryk.
4. **Spillerkortet bliver et ark ved rækken.** Før blev det vist over listen og uden for skærmen. Arket viser niveau, ★-potentiale, alder og aldersbånd, karrierefase, værdi, løn, rejsen C→Y→T→A→S med kampe·mål, og hæder som medaljer (Club servant, One-club legend m.fl. fra plan/09).
   - Veteranen får **Farewell Season** som en positiv milepæl: antal kampe tilbage, sidste kamp og kvalifikation til Hall of Legends. Ejeren optager selv.
   - **S4 genbruger kortet** i Club History › Former Players.
5. **Salg:** *Sell* i rækken, derefter *Confirm sale* i et ark med pris og konsekvenser: kontanter, trup, løn, hvem der overtager pladsen, og hvem der rykker op fra overgangsgruppen. Derefter kommer **Undo 5 s**. Ved massesalg vælger hurtigvalg kun spillere; de sælger aldrig. Bekræftelse sker én gang.
6. **Oprykningsforslag** bygger på niveau, potentiale og den position, Senior mangler. Hvert forslag har en synlig grund ("FWD is your thinnest line"), og brugeren kan ændre valget.
7. **Overgangsgruppe 6 × 6 (retter 07):**
   - Alle spillere kommer ind ved sæsonslut, så der er **ét fælles ur** for gruppen.
   - Hver række viser plads i køen, aktuel værdi og "If you do nothing: auto-sold after MD 6 for $X – same fair price".
   - Fuld gruppe: 2 → Senior, 6 venter, 1 uden plads får tre tydelige valg og et standardudfald.
   - Auto-salg får sit eget mærke i sæsonloggen, med årsag, pris og spillerens rejse. **Ingen forsvinder ubemærket.**
8. **Stort talent er en begivenhed** (beslutning 31): fuldskærm én gang, med spotlight, samlekort og forklaring af, hvorfor talentet betyder noget. Der er ingen odds, ingen købslink og ingen reklame, og ved Reduce Motion er visningen statisk.
9. **Sæsonafslutning:** Fejringen kommer først (debutanter og afsked), derefter aldersfordelingen i Senior, næste års sandsynlige farvel og "No one left unnoticed". Der er kun én knap: *Start Season 45*.

## Målte forbedringer (samme definition som baseline: indholdshøjde / 627 pt)
| | Før (rigtig render) | Efter (prototype) |
|---|---|---|
| Senior ~1000 t, scroll | 5,1 skærme | **3,2** |
| Senior, spillere synlige på første skærm | 0 | **3 hele + 1 delvis** |
| Children ~10 t (79 sp.), scroll | 14,8 | **2,7** (ét hold åbent) |
| Academy 60 hold (300 sp.), scroll | 49,2 | **2,5** (holdrækker; spillere 1 tryk væk) |
| Sælg 1 senior | 3 tryk + scroll, ingen konsekvenser | **2 tryk**, 4 konsekvenser, Undo |
| Sælg 3 seniorer | 9 tryk + 3× scroll | **4 tryk** (Select → hurtigvalg → Sell 3 → Confirm) |
| Mindste tekst | 8,28–9,6 pt | **≥ 11 pt** (alt UI-tekst; crest-monogram undtaget) |
| Sell/Promote i rækker | – | 70–80 × 44 pt |

Ikke målt: VoiceOver, Dynamic Type AX, rigtig iOS-rendering. Segmentknapperne er 40 pt visuelt, så de forudsætter `hitSlop` for at nå 44 pt, ligesom i dag.

## Indsatsskøn (**skøn**, kun UI, uden aldersmotor og økonomi)
| Del | Dage |
|---|---|
| Rækker, sortering/filter, Seg med tal, sammenklappede hold | 5–8 |
| Spillerkort-ark (afhænger af data for alder, position og ★) | 3–5 |
| Salgsark, Undo og massesalg (inkl. de undo-tests, beslutning 8 kræver) | 4–6 |
| Oprykningsforslag | 2–3 |
| Overgangsgruppe-UI og auto-salgsposter | 4–5 |
| Talent-begivenhed | 2 |
| Sæsonafslutning, generationer | 4–6 |
| **I alt** | **≈ 24–35 udviklerdage** |

## Åbne spørgsmål til ejeren / kritikeren
1. **Hvor ofte vises talent-begivenheden?** Når rekrutteringscentret er på højt niveau, er op til 12 % af rekrutterne 5★ (plan/alder/01). Forslag: fuldskærm kun for 5★, der ankommer i Talent eller Academy, og højst én gang pr. klubår. Andre får et banner og "Siden sidst".
2. **Auto-salgspris = "Sell now"-pris (fair værdi)?** Den gamle 07 brugte 75 %. Det skal bekræftes i økonomimodellen.
3. **Fælles ur:** Prototypen antager, at alle kommer ind ved klubårets slut (plan/alder/01 §2.3). Hvis spillere kan komme ind midt i en sæson, skal hver række have sin egen nedtælling.
4. **Positions-chip** er et monokromt mini-banemærke og ikke farvekodet (plan 02 brugte farver). Det er valgt for ikke at kollidere med afdelingsfarverne. Er det acceptabelt?
5. **Skal ★-potentiale vises allerede i Children (5–8 år)?** Prototypen viser det. Alternativet er "?" indtil Youth.
6. **Talent-farven `#D9467A`** er S1's forslag, og S3 har fulgt det. Den skal godkendes samlet.
7. **Headerens HUD fylder 208 pt.** Den hører under S2 og er ikke ændret her. En kompakt header vil give 2–3 rækker mere.
