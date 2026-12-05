# Re-review af WP18 – rettelser (Review-2)

Gren: `claude/wp18-a11y` @ `0d7595c` (`02d6a48`). Sammenlignet med `REVIEW-wp18-a9cf4ae`. Dato: 5.12.2026.

## Verdict: GODKEND

| Fund | Status |
|---|---|
| R1 chip-kontrast | **Lukket.** Chip-prisen har fuld opacitet med `ui.designTokensV2`. RC er uændret med OFF. Checken alfa-blander nu på de rigtige baggrunde (turf, guld, uoverkommelig chip, navySoft) for 9 HUD-par, som alle er ≥ 4,5:1. RC-værdien 0,85 er dokumenteret som < 4,5:1. Mutationen "opacitet 0,9" **fanges**. |
| R2 dækning | **Lukket.** Hook-kilderne, chippens `minHeight: 44` og pillens slop plus højde ≥ 44 er låst. Mutationerne "reduceMotion ignorerer flag" og "chip 36 pt" **fanges** begge. |
| N1 ur og kasse | **Lukket.** Ringens tekst kan højst skaleres 1,1× og skrumper desuden til ringen; "59:59" ved 12 pt × 1,1 < 44 pt. Kassen holdes på én linje og skrumper ned til 0,6, kun med `a11y.dynamicType` (RC-props med OFF). Mutationerne "ring-cap 1,3" og "kasse-shrink også OFF" **fanges** begge. |

## Fund

- **Info:** Kontrastrettelsen hænger på `ui.designTokensV2`, ikke på et a11y-flag. Med a11y ON og tokens OFF er chip-prisen stadig 4,15:1 (som i RC). Det er acceptabelt, hvis flagene tændes samlet.
- **Info (samlet gren):** I `claude/wp06-ui-combined` er WP06b's `TabNum` udvidet med `maxScale`/`fit`, så HUD-cappen og ringens tilpasning også gælder tabelcifrene. Kassen i `TabNum` har ingen `fit`. Ved 1,3× er den beregnede bredde (≈ 129 pt Big Shoulders) under SE-pladsen (≈ 136 pt), men skal ses på en enhed.

## Kørt af mig

- `run-checks --skip-shop` @ `0d7595c`: **47 bestået / 0 fejlet / 1 sprunget over**.
- 5 mutationer på `wp18-a11y`: alle fanget og rullet tilbage.
- `claude/wp06-ui-combined` @ `8472696`: **49 bestået / 0 fejlet / 1 sprunget over**.
