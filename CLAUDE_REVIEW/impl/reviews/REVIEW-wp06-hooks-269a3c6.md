# Review af WP06-hooks – indgange til WP15, WP05, WP14a og shop-income

Reviewer: uafhængig Review-agent · Dato: 5.12.2026
Gren: `claude/wp06-hooks` @ `269a3c6` (oven på WP06 core `daa2a74`). Kontrakt: `kontrakter/wp06-hooks.md`.

## Verdict: GODKEND

**Hvad jeg testede:** Jeg byggede selv kombinationen i en scratch-worktree:
- `269a3c6` merget med WP15 `0d3cf9f`, WP05 `92f714b`, WP14a `4685169` og shop-income `484b47f`. Alle fire merges var rene.
- Dertil kontraktens tre "samlings-linjer" i `club-stages`-, `history-hub`- og `shop-income`-checks.

**Resultat:** `node scripts/run-checks.mjs --skip-shop` gav **56 bestået / 0 fejlet / 1 sprunget over** (`capture-office-baseline`), exit 0. Det inkluderer typecheck, `calendar-flags-off` (golden mod RC 1.2.0), `wp06-hooks` (34 assertions), `club-stages`, `history-hub` og `shop-income`.

## Fokuspunkter

| Krav | Status | Belæg |
|---|---|---|
| Flag OFF = RC på de berørte skærme | **OK** | Hver indgang har RC-teksten som OFF-gren, valgt kun af flaget:<ul><li>`index.tsx`: `card ? V2 : ClubScreen`.</li><li>`league.tsx`: S1/S2-teksterne. Trophies-segmentet forsvinder kun med `history.hub`.</li><li>`squad.tsx`, `team/[id].tsx`, `components/league.tsx` og `DepartmentLeague.tsx`: `seasonWord/Caps/Abbr(false, n)` giver RC-tekst for sæson 0-500 (testet). `v.season`/`t.season` er WP05's `sd.current`, som er lig `ls.cal.season` med flaget OFF.</li><li>`leagueStatus.ts`: kickeren og detaljen er uændrede med OFF.</li><li>`more.tsx`: samme sektioner. Uden `history.hub` er det RC-More.</li></ul>`calendar-flags-off`-golden består i kombinationen. |
| Intet køb ændret i CashShop-hooket | **OK** | I hele kombinationen mod `d59662e` ændres i shop-stien kun `components/CashShop.tsx` med +11 linjer, og de er kun visning (`est` → tekst/a11y). Desuden er der to nye filer: `game/shop/incomeEstimate.ts` og dens check. `api-server`, `lib/` og shop-session/-sync er urørte. Checken bekræfter, at `est.cashAmount/rewardMinutes/referenceRate` aldrig bruges i en købsvej, og `shop-income` viser, at det viste beløb = quote = krediteret (300 tilstande × 5 pakker). |
| Ingen ekstra fane med flag OFF | **OK** | Der er ingen `app/(tabs)/history.tsx`. Hubben vises i `more`-pladsen. Det er en korrekt begrundet afvigelse, fordi classic `Tabs` viser alle filer i `(tabs)`. |
| Ingen dubletter, og milestones kan stadig nås | **OK** | `history.hub` ON: More viser et "History"-link i stedet for Milestones-kortet. Claim sker via WP14a med den eksisterende `claim`-handling, som er idempotent i engine (`engine.ts:941-944`), så der er ingen dobbelt udbetaling. |

**Info:**
- Hooks-checken er for en stor del kildetekst-match (regex på JSX). Det er skrøbeligt ved omformatering, men acceptabelt indtil der findes en UI-harness.
- Mutationen "walkovers ignorerer flaget" i `team/[id].tsx` overlever. Den er ækvivalent, fordi `totals.walkovers` kun sættes af WP05, når `fix.matchCounters` er ON.
- De tre samlings-linjer skal med i samme batch-commit som deres featuregren. Uden dem fejler `club-stages`, `history-hub` og `shop-income` på importørlisten. Det står i kontrakten.

## Mutationer (i kombinationen, rullet tilbage)

5 prøvet, 4 fanget af `wp06-hooks`, 1 overlevede.

Fanget:
- V2 altid;
- indtjeningslinjen ignorerer flaget;
- pre-season ignorerer flaget;
- sæsontekst i Squad ignorerer flaget.

Overlevede (info):
- walkovers ignorerer flaget: ækvivalent.

## Ikke kørt

Enhed/simulator, `expo export`, EAS og shop-integrationstest med DB (`--skip-shop`). Ingen netværkstrafik. Scratch-kombinationen er ikke pushet og er slettet.
