# S1 tokens – kort vejledning (PROTOTYPE v1, 4. dec 2026)

Fil: `S1-identitet/tokens.css` (CSS custom properties). Brug i jeres HTML-prototyper:
`<link rel="stylesheet" href="../S1-identitet/tokens.css">` (juster stien). Fonten `FCI Display` loades relativt fra `S1-identitet/fonts/`.

**Grundregel:** paletten "Floodlit Saturday" (navy · guld · græs · kridt) bevares 1:1. v1 tilføjer kun manglende trin og retter roller. Senere ændringer er kun additive og noteres her.

## Farver – roller
| Rolle | Token | Note |
|---|---|---|
| Header/HUD, mørke kort | `--c-navy` / `--mat-navy` | gradient + svag "græsslåning" (`--mat-mow`) = signatur |
| Kickers, highlight, trofæer | `--c-gold` | på navy. Guld-TEKST på lys baggrund: `--c-gold-ink` |
| Handling/køb | `--c-turf` + `--edge-turf` | uændret "chunky" knap med bundkant |
| Penge + på lys | `--c-positive` (#1B7A43) | ÆNDRET fra #2E7F45 (4,3:1 på baggrund → 4,7:1) |
| Penge − på lys | `--c-negative` (#B3261E) | `--c-alert` (#E4482F) kun som fyld/prik, ikke tekst (3,9:1) |
| Penge på navy | `--c-mint` / `--c-rose` | uændret (10,8:1 / 8,4:1) |
| Brødtekst / sekundær | `--c-ink` / `--c-ink-2` | 15,6:1 / 6,1:1 på kridt |

**Afdelinger:** `--c-dept-*` er prik/stribe-farver; tekst bruger `--c-dept-*-ink` (alle ≥ 5:1). **Forslag:** Talent flyttes fra #E4482F (= alarm-rød) til #D9467A, så rød kun betyder advarsel/tab.
**Divisioner:** 4 bånd (`--c-tier-1..4`: guld Div 1, sølv 2–5, bronze 6–10, græs 11+). Badge viser altid "DIV n" – farven er kun ekstra signal.
**Stjerner:** altid guld/grå; `--c-elite` (guldgradient) kun til 5★/legender. Ingen regnbue-rarity.

## Typografi – 7 størrelser (i dag 18)
| Token | pt / linje | Vægt | iOS-stil | Brug |
|---|---|---|---|---|
| caption | 11/14 | 600 | caption2 | kun labels, kickers (VERSALER, +0,08em). Aldrig brødtekst |
| footnote | 13/18 | 400–500 | footnote | **mindste løbende tekst** |
| body | 15/21 | 400–500 | subheadline | standard |
| headline | 17/22 | 600–700 | headline | rækketitler, knapper |
| title3 | 20/25 | 700 | title3 | korttitler |
| title2 | 24/30 | 700 | title2 | skærm/ark-titler |
| title1 | 32/38 | 800 | title1 | onboarding, fejring |

Tal (kasse, score, nedtælling): `--font-display` = **Big Shoulders Bold (SIL OFL 1.1)**, størrelser `--t-num-s/m/l/xl` (22/30/44/64). Kun tal og wordmark. Dynamic Type: alle UI-størrelser skalerer; HUD/tal låses ved maks. 1,3×.

## Mål
Spacing 4-pt (`--s-1..8`), skærmmargin 16. Radier: 6 tag · 10 chip · 14 indre · 20 kort · 28 header/hero · pille. Trykflade min. 44 pt (`--tap-min`) – også segmenter og HUD-piller.

## Elevation
0 flad · kort = 1 px kant + `--edge-card` (bevaret kridt-kant) · `--shadow-2` ark/bannere · `--shadow-3` modal/fejring. Knapper: farvet bundkant (`--edge-turf|gold|muted|red`), trykket = kant 1 px + translateY 3 px.

## Bevægelse
`--dur-tap` 90 ms · `--dur-quick` 160 · `--dur-base` 240 · `--dur-reward` 600 (fjeder kun til belønninger). **Reduce Motion:** alt bliver til fades ≤ 120 ms; ingen skalering/hop, ingen partikler.

## Ikoner
24-pt grid, 2 pt streg, runde ender (svarer til SF Symbols "regular/medium"). Spil-ikoner (penge, trofæ, ungdom, stadion …) har en udfyldt "badge"-variant. Se `png/02-ikonsaet.png` og `src/icons.js` (genbrug gerne SVG-stierne).
