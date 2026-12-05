# Review: WP06b HUD v2 / typografi / tokens — `claude/wp06b-hud-typo` 40b4e52 (fra daa2a74)

**Verdikt: GODKEND MED RETTELSER.** Med flagene OFF er alt som i RC, og fontlicensen er i orden. VoiceOver læser dog ikke det præcise beløb på knapper, hurtigknapper og NET, når `ui.typographyV2` er ON (R1). Manglende tabelcifre er en kendt opfølgning og blokerer ikke.

## Krav

| Punkt | Status |
|---|---|
| OFF = RC (fonte, størrelser, pengetekst, header, palet) | **Opfyldt.**<br>• `fs`/`numFont` er identitet med OFF; det er testet for 1–64 pt.<br>• `hudMoney` med OFF = `money`.<br>• `sig4Text` med OFF = identitet; testet med 5000 knaptekster.<br>• `useColors` med OFF = RC-objektet.<br>• `_layout` indlæser de fire Inter-fonte som i RC.<br>• Med `hudVariantFor(false, …)` er varianten `'rc'` på alle stier, og ellers-grenen er RC-headeren med `<Hud />` uændret.<br>• De øvrige 13 filer er kun mekaniske `fs(…)`-udskiftninger og `DEPT_COLORS` fra en token med RC-værdier. |
| 4 betydende cifre | **Delvist.** `moneySig4`: 400k tilfældige beløb inkl. decimaler giver **0** afvigelser ud over visningsafrundingen (egen probe). Knapperne runder dog `formatMoney`-tekst om igen, og det giver to problemer. Dobbeltafrundingen kan ramme op til 0,005 enhed ud over visningsafrundingen; det er dokumenteret og harmløst, se R2. Grænsetilfælde ender desuden med 5 cifre, se R2. |
| VoiceOver læser præcist | **Kun på kassen.** Kassen og "Shop fra saldo" har ", exactly $1,234,567". Se R1 for resten. |
| Fontlicens og bundling | **Opfyldt.**<br>• `BigShoulders-OFL.txt` (OFL 1.1) ligger ved fonten.<br>• Fontens `name`-tabel har copyright (ID 0) og licens + URL (ID 13/14); det opfylder OFL §2 i selve binærfilen.<br>• Fonten indlæses lokalt med `require`; der er ingen Google Fonts-pakke og ingen URL.<br>• Note: den statiske `require` betyder, at ttf-filen (94 KB) også ligger i OFF-builds, men den indlæses ikke. |
| Hurtigknapper kun på Club | **Opfyldt.** Med OFF har alle skærme den fulde RC-HUD, så ingen RC-handling forsvinder. Med ON har Club den fulde HUD og resten den kompakte. |

## Fund

- **R1 (Middel) – A-DS-15: VoiceOver-etiketter mister præcision med ON.**
  - `Btn` sætter `accessibilityLabel` til `sig4Text(label/sub)`. VoiceOver læser derfor "$123.5M", hvor RC læste "$123.45M".
  - Hurtigknapperne (`hudMoney(q.cost)`), NET-pillen og `NetLine` læser også kun den afrundede værdi.
  - Rettelse: brug den uafrundede tekst i `Btn`-etiketten (afrund kun den synlige tekst). Tilføj `exactMoneyText` i etiketterne for hurtigknapper og NET, som på kassen.
- **R2 (Lav) – grænsetilfælde med 5 cifre.** Fundet med egen probe; checkens fuzz bruger kun heltal og rammer dem ikke.
  - `sig4Text`: "$999.95M"…"$999.99M" bliver til **"$1000.0M"** (fx 999 950 000; `moneySig4` giver korrekt "$1.000B"). Det samme sker for B/T/Qa.
  - "$1000.0K" (RC-tekst for 999 950) slipper uændret igennem.
  - `moneySig4` giver "$10000" for 9 999,5–9 999,99.
  - Samme beløb kan derfor stå forskelligt i HUD og på en knap: 123 449 600 vises som "$123.4M" i HUD og "$123.5M" på knappen.
- **N1 (Lav) – huller i dækningen.** To mutationer overlever: fjernes ", exactly …" fra kassens etiket, og fjernes hurtigknapperne fra `Hud` (dvs. en RC-handling går tabt med OFF). Tilføj et kilde-scan for begge.
- Kendt og ikke blokerende: Big Shoulders mangler `tnum` (rapporten). Kill-switch slår først igennem på modul-`StyleSheet`s ved genstart.

## Egne kørsler

- `pnpm install --frozen-lockfile` og `run-checks --skip-shop` i en ren worktree: **46 bestået / 0 fejlet / 1 skip**. `wp06b-design` består med 35 assertions.
- Afrundingsprobe (esbuild-bundle): 400k beløb gennem `moneySig4` og 400k gennem knaptekst (`formatMoney` → `sig4Text`), plus grænsetilfælde.
- Fontens `name`-tabel er parset manuelt.
- Mutationer på `wp06b-design` + `wp06-nav`: **9 af 10 dræbt.** Én mutation virkede ikke og indgår ikke.
  - Dræbt: `hudMoney` altid sig4, `sig4Text` ikke identitet med OFF, `fs` uden flag, `numFont` uden flag, `useColors` altid v2, font altid, HUD-variant tvunget, K med 1 decimal.
  - Overlevede (N1): kassens præcise beløb og hurtigknapperne.

## Ikke verificeret

- Ingen render- eller enhedstest, ingen VoiceOver på en enhed og ingen `expo export`.
- A-DS-12-læsbarhedstesten på fysiske iPhones er ikke lavet.
- Højden af den kompakte HUD (~114 pt) er ikke målt.
