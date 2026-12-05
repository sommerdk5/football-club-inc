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

## Reviewrunde (REVIEW-wp18-a9cf4ae)

- **R1:** Prisen på hurtigknapperne har fuld opacitet med `ui.designTokensV2` (A-DS-23 hører under det flag). Creme på grøn giver 5,09:1; RC med 0,85 i opacitet gav 4,15:1. Checken alfa-blander nu tekst og baggrund og regner på de rigtige baggrunde: grøn, guld og "har ikke råd"-chip samt `navySoft`. Det giver 9 par, alle ≥ 4,5:1.
- **R2:** Checken låser nu kilden i `useHudFontScale` og `useReduceMotion` (flag og system skal begge være sat), at chips er mindst 44 pt høje, og kampdagspillens slop (7+7, i alt ≥ 44 pt).
- **N1:** Ringens ur er begrænset til 1,1× ("59:59" ≈ 38 pt < 44) og krymper desuden for at passe. Kassen holdes på én linje og krymper ned til 0,6× ved Dynamic Type. Med flaget OFF har begge RC-props.
- **N2:** Bevaret uændret. Reanimated respekterer allerede systemindstillingen; flaget gør fade på 120 ms eksplicit.

## Ikke udført / bemærk

- A-DS-42 (re-baseline af snapshots) hører til QA. A-DS-43 (fuld VoiceOver-runde, AX > xxxLarge) er del C.
- Reduce Motion dækker HUD og bannere i `ui.tsx`. Andre RC-animationer (fx `FadeInDown` på skærme) er ikke ændret.
- Indgangene på `claude/wp06-hooks` (History-link, shop-linje) er ikke på denne gren. De bruger `Btn` (etiket og 44 pt med slop).
- Ingen test på enhed: Dynamic Type xxxLarge og VoiceOver er ikke afprøvet på en iPhone.

## Tests kørt

- `node scripts/run-checks.mjs --skip-shop` (på `3763cf3`): 47 PASS, 0 FAIL, 1 SKIP (`capture-office-baseline`). Det dækker typecheck og den nye `wp18-a11y` med 25 assertions.
- `node scripts/check-test-save-build.mjs --export` (separat trin): 200 assertions inkl. 9 expo-exports, alle PASS.
- Efter review-rettelserne (på `02d6a48`): `run-checks --skip-shop` 47 PASS, 0 FAIL, 1 SKIP (`wp18-a11y` nu 45 assertions). `check-test-save-build --export` som separat trin: 200 assertions inkl. 9 expo-exports, PASS.
