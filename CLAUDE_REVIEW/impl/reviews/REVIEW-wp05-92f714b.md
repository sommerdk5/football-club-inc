# Re-review af WP05, runde 2

Reviewer: uafhængig Review-agent · Dato: 5.12.2026
Gren: `claude/wp05-calendar-counters` @ `92f714b` (rettelser oven på `1c7062a`). Mine fund: `REVIEW-wp05-1c7062a.md`.

## Verdict: GODKEND

R1-R3 er løst, og hver rettelse er låst af en test, der fanger mutationen. Der er ingen nye fund over info-niveau.

| Punkt | Status | Belæg |
|---|---|---|
| R1 tæller falder uden `clk` | **Løst (alternativ løsning)** | `views.ts:1104`: `counters = matchCountersOn() && countersHaveClk(g)`. Uden udfyldt `clk` viser trofæskabet præcis RC's formler, også for Club history og badges. Jeg kørte min 2000-kampdages churn-probe igen uden `clk` og med `fix.matchCounters` ON: **0 afvigelser fra RC**. WP05 tilføjer altså intet fald (RC's eget fald ved beskæring er uændret). Valgt frem for `requiresFlags`, hvilket mit review tillod. |
| R2 catch-up uden `max` | **Løst** | Ny test med fremadrettet watermark og `total < yb`. Mutationen fanges nu. |
| R3 "Matchday regular" kan falde | **Løst** | `clk.hm` (valgfrit felt, rev 1, `nat`-valideret) gemmer RC-værdien ved backfill og tilføjes ved næste catch-up, hvis feltet mangler. Badget bruger det som gulv. Ingen udbetaling. Den nye form er tilføjet `SECTION_SHAPE_SAMPLES`. |

**Info:**
- Uden `clk` beregner `clubClock` en ny backfill ved hver visning. Sæsonetiketter efter en seniorpause er derfor ekstrapolerede, indtil `save.partASections` og GameContext-integrationen er på. Det er dokumenteret, og ingen tæller påvirkes. Når de to flag tændes i TF1, bør `save.partASections` være tændt i samme build.
- `clkCatchUp` returnerer nu et nyt objekt én gang for gamle filled-`clk` uden `hm`. Det sker kun med flag ON og påvirker ikke flag-OFF-identiteten (golden-checken består).

## Mutationer (scratch, rullet tilbage)

Alle 4 blev fanget:
- R1-fallbacken fjernet;
- `max` fjernet i catch-up;
- `hm`-gulvet fjernet fra badget;
- `hm` sættes ikke ved backfill.

## Kørt af mig

- Separat worktree @ `92f714b`, `pnpm install --frozen-lockfile`, `node scripts/run-checks.mjs --skip-shop`: **51 bestået / 0 fejlet / 1 sprunget over** (`capture-office-baseline`), exit 0.
- Desuden probe uden `clk`, se R1.
- Ikke kørt: enhed og DB. Intet netværk.
