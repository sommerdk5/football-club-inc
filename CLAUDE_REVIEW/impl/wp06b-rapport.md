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

## Runde 2 (koordinatorbeslutninger)

- **Tabelcifre (A-DS-10):** fonten er ikke ændret. Med `ui.typographyV2` står hvert ciffer i et felt med fast bredde, som svarer til fontens bredeste ciffer. Det gælder kasse, NET-pille, netto/min, kampdagsur og ring. Bredderne er målt fra fontfilerne: Big Shoulders `986/2000`, Inter Bold `1385/2048`. Checken læser filerne og fejler, hvis tallene ikke passer. Bredden skalerer med Dynamic Type. Kassen er stadig ét VoiceOver-element med det præcise beløb, og de enkelte cifre læses aldrig op hver for sig.
- **12 pt-undtagelserne** er nu kun fanebaren og `Grounds` (A-UX-36). Club/stadion-filerne har fået `fs()` på `claude/wp15b-dock`.

## Review-runde (REVIEW-wp06b-40b4e52)

- **R1 (VoiceOver):** med `ui.typographyV2` læser VoiceOver nu det præcise beløb (", exactly $1,234,567") på kasse, NET-pille, netto/min og hurtigknapper (`moneyA11y`). Knapper læser RC-teksten (ikke den afrundede) og, for `CostBtn`, den præcise pris. Flag OFF: RC-labels uændret.
- **R2 (afrunding):** `moneySig4` runder nu på selve værdien til 4 cifre og fører over til næste enhed: 999,95M → "$1.000B", 9 999,5 → "$10.00K", 99,995 → "$100", også K/B/T/Qa. HUD og knapper bruger samme vej (`sig4Text` over RC-teksten), så samme beløb står ens. Checken har kanttilfælde, fuzz med decimaler (også lige under hver enhedsgrænse) og et HUD = knap-tjek.
- **N1:** to nye assertions dræber de to overlevende mutationer (", exactly" i kasse-labelen, hurtigknapperne i `Hud`). Begge er verificeret ved at indføre mutationen; knap-labelen er låst på samme måde.

## Åbne punkter

- **Big Shoulders har ikke tabelcifre** (løst i runde 2 med felter med fast bredde; teksten nedenfor er fra runde 1). Filen har ingen `tnum`-feature, og cifrene har forskellig bredde (fx "1" = 543 og "0" = 980 enheder). A-DS-10's krav om tabelcifre er derfor **ikke opfyldt**: kassen kan "hoppe", når den tæller. Det kræver en font-build med `tnum` (ejer/design). A-DS-12 (test på fysiske iPhones) er heller ikke lavet.
- **12 pt-gulvet** dækker ikke `index.tsx`, `Stadium`, `Grounds`, `StockCard`, `FirstSteps` og `GroundUpgrade` (Club/stadion = WP15) og heller ikke fanebaren (undtaget). Checken låser listen.
- **Knaptekster:** pengebeløb, der kommer ind som tekst, rundes igen. Fejlen er højst en halv enhed af tekstens sidste ciffer (VoiceOver læser RC-teksten).
- **Kill-switch:** typografi i modul-`StyleSheet`s skifter først ved genstart.
- **A-DS-03** (dok og kampbanner) ligger hos WP15 og er ikke lavet. A-DS-02 er uændret: indholdet har allerede bundpolstring.

## Tests kørt

- `node scripts/run-checks.mjs --skip-shop` (på `c7fa1ad`): 46 PASS, 0 FAIL, 1 SKIP (`capture-office-baseline`, efter design). Det dækker typecheck og den nye `wp06b-design` med 35 assertions.
- `node scripts/check-test-save-build.mjs --export` (separat trin): 200 assertions inkl. 9 expo-exports, alle PASS.
- Én lokal iOS `expo export` med `ui.typographyV2 ui.hudV2 ui.designTokensV2`: exit 0, og font-filen ligger i bundtet (samme hash).
- Ingen enheds- eller renderer-test.

## Tests efter review-rettelserne (`53e8c73`)

- `run-checks --skip-shop`: 46 PASS, 0 FAIL, 1 SKIP (`wp06b-design` 54 assertions). `check-test-save-build --export` som separat trin: 200 assertions inkl. 9 expo-exports, PASS.
