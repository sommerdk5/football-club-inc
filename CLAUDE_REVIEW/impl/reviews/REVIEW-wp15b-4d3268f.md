# Review af WP15b – Club-dok og 12 pt-gulv (Review-2)

Gren: `claude/wp15b-dock` @ `4d3268f` (fra WP15 `b349a30`). Dato: 5.12.2026.

## Verdict: GODKEND

| Krav | Status |
|---|---|
| Dok (A-DS-03) | De eksisterende knapper Sign/Upgrade er flyttet (ikke kopieret) til `Screen`-prop'en `dock`. Dokken ligger i normal flow med `paddingBottom` = fanebar-afstand, så den ikke er en absolut overlejring. Banneret placeres over dokkens målte overkant + 8 pt (≤ 72), og toasts følger (`pointerEvents="none"` som i RC). Kun `ClubScreenV2` sender `dock` (låst). |
| 12 pt-gulv | `fs()` på alle tekster under 12 pt i de 7 Club/stadion-filer plus `components/club/**`. `Grounds*.tsx` er urørt. `fs` er identitet med OFF (testet). |
| Flag OFF = RC | `Screen` uden `dock` har samme scroll-polstring, bannerposition og toast som RC (låst). RC-Club-skærmen ændrer kun `fs(11)`, som er identitet. `typography.ts`/`tokens.ts` er byte-identiske med WP06b (blob-hash verificeret). Ingen ændring i `game/` ud over checken, ingen i shop/api. |
| Ingen absolutte overlejringer over trykflader | Dokken er i flow (mutationen "dok som absolute" **fanges**). Det eneste absolutte er RC's banner og toast, som nu ligger over dokken. |

## Fund

- **Info:** `ClubScreenV2` er endnu ikke koblet på `app/(tabs)/index.tsx` (checken accepterer begge former). Dokken er derfor først synlig, når WP15-indgangen laves. Når det sker, skal checken skærpes til `card ? <ClubScreenV2 /> : <ClubScreen />`.
- **Lav:** Før `onLayout` bruges estimatet 72 pt. Dokken med `sub` + `RecruitProgress` kan være lidt højere, så banneret kan overlappe dokkens top i det første billede. Det kan undgås ved at skjule banneret, indtil dokken er målt.
- **Arvet:** `typography.ts` indeholder `sig4Text`-fejlen fra WP06b (N2 i `REVIEW-wp06b-104f716`: butikspriser i knaptekster med `ui.typographyV2`). Rettes i WP06b og synkroniseres hertil.

## Kørt af mig

- `run-checks --skip-shop` @ `4d3268f`: **46 bestået / 0 fejlet / 1 sprunget over**.
- 5 mutationer på `club-dock`: alle fanget og rullet tilbage. De dækkede banner uden dokhøjde, ændret RC-scroll-polstring, rå 10 pt, dok som absolute og dok tilbage i scroll.
- `claude/wp06-ui-combined` @ `8472696`: **49 bestået / 0 fejlet / 1 sprunget over**.
- Ikke kørt: enhed og screenshot-overlap-harness.
