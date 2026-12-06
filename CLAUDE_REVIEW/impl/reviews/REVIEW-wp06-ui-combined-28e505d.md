# Verifikation af den samlede UI-gren – M1–M3 (Review-2)

Gren: `claude/wp06-ui-combined` @ `28e505d`. Sammenlignet med `62ceee3` / `REVIEW-wp06-ui-combined-62ceee3`. Dato: 6.12.2026.

## Verdict: GODKEND

| Fund | Status |
|---|---|
| M1 kasse ≥ 12 pt ved 320/375 pt | **Lukket.** `HEADER_TITLE_MIN` er sænket fra 72 til 44 pt. `cashRoom` medregner nu slot-/linjebredden (kolonnen med net/min og shop-"+"). Checken modellerer 320 og 375 pt × skalering 0,82–3,1 for `-$999.9Qa`: ved 1,3× er 320 pt → room 64 pt (≈ 14,4 pt skrift) og 375 pt → room 119 pt. `TabNum` har desuden et køretids-gulv: `fitText` går aldrig under `TEXT_FLOOR / (size·scale)`, og har kassen ikke plads, giver titlen (flex, `minWidth: 0`) resten. Mutationerne "titel-min 72" (checken melder 8,1 pt ved 320) og "gulv fjernet" **fanges**. |
| M2 cap uden `a11y.dynamicType` | **Lukket.** `cap = maxScale ?? HUD_MAX_FONT_SCALE` gælder celler og tekst (3× `maxFontSizeMultiplier={cap}`). Ringen bruger `ringTextScale(scale ?? 1.3)`. Det gælder kun cifferceller (`ui.typographyV2`). Med OFF er RC-`Text` uændret. Mutationen "cap 99" **fanges**. |
| M3 scan og venstre-guard | **Lukket.** Butiksscannet tager nu alle `app/`- og `components/`-filer, der matcher `*Shop*.tsx`, importerer `revenueCatProducts` eller bruger `priceString`/`product.price`. Venstre-guarden har 8 negative og 3 positive tilfælde. Mutationen "venstre-guard svækket" **fanges** nu. |

## Info

- Ved 320 pt og 1,3× afkortes titlen til få tegn med "…". Det er bevidst: kassen prioriteres. Ses på en enhed med Display Zoom.
- Ingen ændring i `CashShop.tsx`, købsvejen eller api-server siden `62ceee3`.

## Kørt af mig

- `run-checks --skip-shop` @ `28e505d`: **49 bestået / 0 fejlet / 1 sprunget over**.
- 4 mutationer på `wp06b-design`: alle fanget og rullet tilbage.
- Ikke kørt: enhed/Display Zoom.
