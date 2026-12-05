# Review: WP18 tilgængelighed — `claude/wp18-a11y` a9cf4ae (fra c7fa1ad)

**Verdikt: GODKEND MED RETTELSER.** Med flagene OFF er alt som i RC, og logikken er korrekt. Ét HUD-tekstpar ligger dog under 4,5:1 (R1), og hooks og trykflader er ikke dækket af checken (R2).

## Krav

| Punkt | Status |
|---|---|
| Dynamic Type 1,3× afkorter ikke penge | **Opfyldt for afkortning.** Ingen pengetekst (kasse, NET, chip-beløb, netto/min) har `numberOfLines`, så den bliver aldrig til "…". Kun kicker, klubnavn, chip-titel og ring/kampdag afkortes. Med OFF er `maxFontSizeMultiplier` `undefined`, ligesom i RC. Se dog N1. |
| Reduce Motion kræver både flag og system | **Opfyldt i koden.** `useReduceMotion` = `reduceMotion(flag, useReducedMotion())` = flag ∧ system. Hooken er dog ikke dækket af checken (R2). Se N2 om Reanimateds standard. |
| Kontrast ≥ 4,5:1 | **Ét brud.** Jeg har selv genberegnet med WCAG-formlen, inkl. alfa-blanding: guld/navy 9,73, mint/navy 10,81, tier `turfDark`/kort 4,79, positiv v2/baggrund 4,68. Det svarer til checken. Par, checken ikke har: NET-pillens tekst på `navySoft` (guld 7,40, mint 8,23, rose 6,40), ventende kampdags-label `#FFF8ECB8`/`navySoft` 6,78 og creme på grøn chip 5,09. **Chip-beløbet (creme med opacity 0,85 på `primary`) er 4,15:1** (R1). |
| 44 pt-mål | **Opfyldt (beregnet).** Tandhjul og ring er 44×44. Chips har `minHeight` 44. Kampdagspillen er ca. 30 pt + 14 pt slop. Saldoen er ca. 29 pt + 16 pt slop. Kun tandhjul og ring er låst af checken (R2). |

## Fund

- **R1 (Middel) – chip-beløbet ligger på 4,15:1.** `chipS` har `opacity: 0.85` på `c.primary` #1B7A43, og 12 pt er ikke stor tekst. Fejlen findes allerede i RC, men den sidder i HUD'en, som WP18 dækker.
  - Rettelse: fjern opacity, når chippen er grøn, eller gør teksten mørkere eller lysere.
  - Checken skal beregne parret med alfa-blanding og på den rigtige baggrund (`navySoft`/`primary`, ikke kun `secondary`).
- **R2 (Lav) – huller i dækningen.** Fire mutationer overlever:
  - `useHudFontScale` ignorerer flaget;
  - `useReduceMotion` returnerer kun `os` (altså uden flagkravet);
  - chip `minHeight` sat til 36;
  - pillens `hitSlop` fjernet.

  De rene funktioner er testet, men hooks kan omgå dem. Tilføj kilde-scan af `hooks/useA11y.ts` og af chip-/pille-målene.
- **N1 (Lav) – bredder målt fra fontmetrik (Inter Bold advance widths).**
  - Ringens ur ved 12 pt × 1,3 er 42–45 pt bredt ("59:59" = 44,9 pt), mens ringen er 44 pt. Det kan afkortes til "59:…", når `ui.typographyV2`, `a11y.dynamicType` og `ui.hudV2` alle er ON.
  - Kassen "-$123.45M" er 168 pt (Inter) eller 129 pt (Big Shoulders) ved 1,3×. I den kompakte HUD på 320 pt (SE) er der ca. 136 pt til titel og kasse, så beløbet kan bryde over to linjer midt i tallet.
  - Forslag: `numberOfLines={1}` + `adjustsFontSizeToFit` på ur og kasse. SE-testen skal laves.
- **N2 (Info) – Reanimated 4.7.1 respekterer allerede systemindstillingen.**
  - Hvor der ikke er angivet `reduceMotion`, bruger animationerne `ReduceMotion.System`. Det gælder `withTiming`/`withSpring` (`getReduceMotionFromConfig()`) og `BaseAnimationBuilder.reduceMotionV`. Appen har ingen `ReducedMotionConfig`.
  - Derfor springes RC-banner, bounce og `FadeInDown` allerede over, når systemets Reduce Motion er slået til. WP18's fade på 120 ms bliver også sprunget over.
  - A-DS-40 er altså opfyldt. Rapportens note om, at andre RC-animationer ikke er ændret, er mindre alvorlig end skrevet, for så vidt angår Reanimated-animationer.

## Egne kørsler

- `pnpm install --frozen-lockfile` og `run-checks --skip-shop` i en ren worktree: **47 bestået / 0 fejlet / 1 skip** (`capture-office-baseline`). `wp18-a11y` består med 25 assertions.
- Kontrast genberegnet uafhængigt (14 par, inkl. alfa).
- Tekstbredder målt fra `hmtx`/`cmap` i Inter Bold og Big Shoulders Bold.
- Reanimateds standard for reduce motion læst i kildekoden.
- Mutationer på `wp18-a11y`: **6/10 dræbt.**
  - Dræbt: flag ∨ system, loft uden flag, én fjernet `maxFontSizeMultiplier`, tandhjul 40 pt, tier uden ombrydning, loft 1,5.
  - Overlevede: hook-flag ×2, chip-højde og pille-slop (R2).

## Ikke verificeret

- Ingen enhedstest: Dynamic Type xxxLarge, VoiceOver og Reduce Motion er ikke prøvet på en iPhone, og layout på SE er ikke målt i et render.
- Tabelcifre: opfølgning på WP06b, blokerer ikke.
