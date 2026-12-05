# WP06b – rapport (Dev-2): HUD v2, tokens, typografi

Gren `claude/wp06b-hud-typo` fra `daa2a74`. Den bruger de eksisterende WP06-flag `ui.hudV2`, `ui.typographyV2` og `ui.designTokensV2`; ingen nye flag. De er alle OFF som standard. Med flagene OFF er størrelser, skrifttyper, pengetekst, header og palet som i RC; det er sikret af checks.

## Udført

| Krav | Flag | Hvad |
|---|---|---|
| A-DS-01 | `ui.hudV2` | Club-fanen (`/`) beholder den fulde HUD: identitet, NET-pille, kampdagspille og hurtigknapper. Alle andre skærme får en kompakt HUD med crest, titel og klubnavn, kampdagsring (44 pt), tandhjul samt kasse med netto/min under. Hurtigknapperne vises kun på Club. |
| A-DS-10/11 | `ui.typographyV2` | Big Shoulders Bold til tal fra 15 pt: kasse, score, beløb i banner og Stat-værdier. Under 15 pt bruges Inter. Penge i HUD og på knapper vises med højst 4 betydende cifre (`moneySig4` / `sig4Text`). |
| A-DS-13 | `ui.typographyV2` | 12 pt-gulv via `fs()` på 36 steder i ejede filer plus `ui.tsx`. |
| A-DS-15 | `ui.typographyV2` | Præcist beløb i VoiceOver-etiketten på kassen (i tillæg til WP06). |
| A-DS-14, 20–24 | `ui.designTokensV2` | `constants/tokens.ts`: typeskala, display-størrelser, semantiske farver, del B-farver og `contrastRatio`. `useColors` giver RC-objektet med flaget OFF; med ON er positiv = `#1B7A43`. `DEPT_COLORS` læser fra tokenen; værdierne er RC, og Talent er uændret. |

**Skrifttypen:** `assets/fonts/BigShoulders-Bold.ttf` er identisk med design-teamets fil (sha256 `b43bcd19…`). Licensen ligger ved siden af i `BigShoulders-OFL.txt` (SIL OFL 1.1, tillader indlejring). Fonten indlæses kun med flaget; der er intet netværkskald.

## Åbne punkter

- **Big Shoulders har ikke tabelcifre.** Filen har ingen `tnum`-feature, og cifrene har forskellig bredde (fx "1" = 543 og "0" = 980 enheder). A-DS-10's krav om tabelcifre er derfor **ikke opfyldt**: kassen kan "hoppe", når den tæller. Det kræver en font-build med `tnum` (ejer/design). A-DS-12 (test på fysiske iPhones) er heller ikke lavet.
- **12 pt-gulvet** dækker ikke `index.tsx`, `Stadium`, `Grounds`, `StockCard`, `FirstSteps` og `GroundUpgrade` (Club/stadion = WP15) og heller ikke fanebaren (undtaget). Checken låser listen.
- **Knaptekster:** pengebeløb, der kommer ind som tekst, rundes igen. Fejlen er højst 0,05 af sidste enhed.
- **Kill-switch:** typografi i modul-`StyleSheet`s skifter først ved genstart.
- **A-DS-03** (dok og kampbanner) ligger hos WP15 og er ikke lavet. A-DS-02 er uændret: indholdet har allerede bundpolstring.

## Tests kørt

- `node scripts/run-checks.mjs --skip-shop` (på `c7fa1ad`): 46 PASS, 0 FAIL, 1 SKIP (`capture-office-baseline`, efter design). Det dækker typecheck og den nye `wp06b-design` med 35 assertions.
- `node scripts/check-test-save-build.mjs --export` (separat trin): 200 assertions inkl. 9 expo-exports, alle PASS.
- Én lokal iOS `expo export` med `ui.typographyV2 ui.hudV2 ui.designTokensV2`: exit 0, og font-filen ligger i bundtet (samme hash).
- Ingen enheds- eller renderer-test.
