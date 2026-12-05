# WP15b – rapport (Dev-2): Club-dok og 12 pt-gulv på Club/stadion

Grenen `claude/wp15b-dock` er lavet fra `claude/wp15-club-screen` `b349a30`.

## Udført

| Krav | Flag | Hvad |
|---|---|---|
| A-DS-03 | `club.stadiumCard` (der findes intet dok-flag i registret) | `ClubScreenV2` sender de eksisterende knapper Sign og Upgrade som `dock` til `Screen`. Dokken ligger fast over fanebaren, i normal flow og uden overlejring. Kampbanneret og toasts flyttes over dokkens overkant med 8 pt mellemrum (højst 72 pt), så de aldrig dækker knapperne. Dokken findes kun på Club V2: checken låser, at kun `ClubScreenV2` sender `dock`. |
| A-DS-13 | `ui.typographyV2` | `fs()` på alle tekster under 12 pt i `index.tsx`, `Stadium`, `StockCard`, `FirstSteps`, `GroundUpgrade`, `ClubScreenV2` og `StageBadge`. `Grounds*.tsx` er ikke ændret (A-UX-36). |

## Til samling

- **Ændring uden for `components/club/**`:** `Screen` i `components/ui.tsx` har fået en valgfri `dock`-prop. Uden prop'en er bannerposition, toast og scroll-polstring som i RC.
  - Det skal der til, fordi banneret placeres af `Screen`, og det kan `components/club` ikke ændre.
  - WP06b ændrer også `Screen` (HUD v2), så forvent en lille tekstkonflikt i `ui.tsx`.
- **Kopierede filer:** `components/typography.ts` og `constants/tokens.ts` er byte-identiske kopier fra WP06b (`typography.ts` fra `53e8c73`, efter review-rettelsen af afrundingen; `tokens.ts` fra `5f9b636`). De samles derfor uden konflikt, så længe ingen af grenene ændrer dem.
- **WP06b-checken:** undtagelseslisten for 12 pt-gulvet er nu kun fanebaren og `Grounds`. Club/stadion-filerne står som "pending WP15b", indtil grenene er samlet.

## Tests kørt

- På `502e2f4`: `run-checks --skip-shop` 46 bestået / 0 fejl / 1 sprunget over (capture-office-baseline, som altid). Bundle-export-guarden (`check-test-save-build --export`) bestået: 200 assertions, 9 exports.
- Efter synkroniseringen af `typography.ts`: se handback-rapporten.
- Der er ingen test på enhed og intet screenshot-overlap-tjek (A-UX-37-harnessen).
