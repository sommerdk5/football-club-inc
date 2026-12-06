# Re-review: sæsonbanner og passiv-indtægtstekst (rettelser)

Gren: `claude/wp-season-banner` @ `d0639c8`, diff `d32824d..d0639c8` (3 commits). Sammenlignet med `REVIEW-wp-season-banner-d32824d`. Dato: 6.12.2026.

## Verdict: GODKEND

| Fund | Status |
|---|---|
| R1 Dynamic Type og præmie | **Lukket.** Alle fire tekster i `SeasonBanner` har `maxFontSizeMultiplier={textCap}` (= `HUD_MAX_FONT_SCALE`, 1,3). Præmien står nu **først** på den linje, der bærer den (detail eller den nedtonede linje), og begge linjer må fylde 3 linjer. Den længst mulige præmie fra `formatMoney` er "Prize $999.99Qa" eller "Prize $1.00e+18", 15 tegn. Ved 1,3× (15,6 pt, ca. 8,9 pt pr. tegn) fylder den ca. 134 pt, mens spalten ved 320 pt er ca. 198–208 pt. Præmien ligger altså altid helt på første linje og kan ikke afkortes. Mutationerne "cap fjernet" og "præmie efter titel" **fanges**. |
| R2 ledningsføring | **Lukket.** Mutation G (GameContext-haptik tilbage til RC) og mutation H (`ui.tsx` sender `undefined` i stedet for `banner.match`) **fanges** nu begge. |
| R3 produktionsprofil | Uændret (ved merge). Tilføj `,ui.seasonBanner,shop.passiveIncomeText` sidst i `production`-listen, som beskrevet i forrige review. |
| R4 dokumentation | **Lukket.** A-UX-60–62 (ny §6.7) og A-NAV-14 er registreret i MASTER. TF-A-guiden §4 har fået to rækker. |
| R5 sidste kamp | **Lukket.** "Last match: <titel>" står på den nedtonede linje efter en eventuel nedtonet præmie og er også med i VoiceOver. Mutationen "linjen fjernet" **fanges**. |
| R6 A3-tekst ved gulvsats | **Lukket.** Teksten er nu "≈ N min at min. passive rate", og a11y-teksten er uændret lang. Den længste linje er 2 linjer ved 320 pt. Mutationen "gammel tekst" **fanges**. |

## Kontroller

- **Flag OFF = RC:** diffen rører kun `SeasonBanner` (flag ON), `seasonBanner.ts`, ON-grenen af `minutesWording` og dokumentation. `SingleBanner`, `GameContext` og OFF-strengene er uændrede, og kildescanningerne af RC-`SingleBanner` er grønne.
- **Højde ved 1,3×** (info): i værste fald 1 + 2 + 3 + 3 linjer, ca. 230 pt (før ca. 195 pt). Banneret lukkes med et tryk og står højst 7 s. Det skal ses på en iPhone SE.
- **Merge af `30-tf-a-hjemme.md`:** `git merge-tree` mod `next-integration` (`2c86a92`, som indeholder `e6d4186`) giver ingen konflikter. Hovedlinjerne fra `e6d4186` (TF-A-commit `77794eb`, build 8) bevares, og de to rækker lander i §4. **Info:** guiden fastlåser TF-A til `77794eb`, hvis `eas.json` *ikke* har de to flag. Rækkerne bør derfor først merges sammen med en ny TF-pin og et nyt buildnummer. Ellers beskriver guiden flag, som build 8 ikke har.

## Kørt af mig

- `node scripts/run-checks.mjs --skip-shop` @ `d0639c8`: **73 bestået / 0 fejlet / 1 sprunget over** (`capture-office-baseline`), inklusive typecheck. 1 PENDING (A-SAV-22). Køretid 4 min 38 s.
- 6 mutationer (G, H, R1-cap, R1-rækkefølge, R5, R6): **alle fanget** og rullet tilbage.
- `git merge-tree` af `d0639c8` mod `origin/claude/next-integration`: ren.
