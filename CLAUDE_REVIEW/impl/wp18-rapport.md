# WP18 – rapport (Dev-2): tilgængelighed på del A-UI'en

Gren `claude/wp18-a11y` fra WP06b-commit'en `c7fa1ad`. Flagene `a11y.dynamicType` og `a11y.reduceMotion` (WP18) er OFF som standard. Med flagene OFF er opførslen som i RC: `maxFontSizeMultiplier` er `undefined`, og animationerne er uændrede.

## Udført

| Krav | Flag | Hvad |
|---|---|---|
| A-DS-41 Dynamic Type | `a11y.dynamicType` | Al HUD-tekst er begrænset til 1,3×. Det gælder 14 tekster i både RC- og kompakt-HUD: kicker, klubnavn, kasse, NET, kampdag, chips, netto/min og ring. Ordet for sejrschancen ombrydes i stedet for at blive afkortet. Klubnavnet afkortes (`numberOfLines={1}`). |
| A-DS-40 Reduce Motion | `a11y.reduceMotion` + systemindstillingen | Kassen laver én fade på 120 ms uden "bounce". Bannere toner ind og ud på 120 ms uden spring, glid eller "pop". |
| A-DS-23 kontrast | – | Checken måler kontrasten for de 10 farvepar, den nye UI bruger. Alle ligger på ≥ 4,5:1; laveste er sejrschancens trin på kort med 4,79:1. |
| A-DS-23 trykflader | – | Tandhjul og kampdagsring er 44 × 44. Saldoen er 24 pt tekst plus 16 pt slop. |
| VoiceOver | – | Alle nye knapper har rolle og etiket. Tandhjulet har fået et hint, og netto/min læses som en sætning. Sejrschancens trin er ét element med ordet, ikke et tal. |

## Ikke udført / bemærk

- A-DS-42 (re-baseline af snapshots) hører til QA. A-DS-43 (fuld VoiceOver-runde, AX > xxxLarge) er del C.
- Reduce Motion dækker HUD og bannere i `ui.tsx`. Andre RC-animationer (fx `FadeInDown` på skærme) er ikke ændret.
- Indgangene på `claude/wp06-hooks` (History-link, shop-linje) er ikke på denne gren. De bruger `Btn` (etiket og 44 pt med slop).
- Ingen test på enhed: Dynamic Type xxxLarge og VoiceOver er ikke afprøvet på en iPhone.

## Tests kørt

- `node scripts/run-checks.mjs --skip-shop` (på `3763cf3`): 47 PASS, 0 FAIL, 1 SKIP (`capture-office-baseline`). Det dækker typecheck og den nye `wp18-a11y` med 25 assertions.
- `node scripts/check-test-save-build.mjs --export` (separat trin): 200 assertions inkl. 9 expo-exports, alle PASS.
