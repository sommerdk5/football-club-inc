# Re-review af fix-cal-next @ `82daba2` (R1 + merge med integration)

Gren: `claude/fix-cal-next` @ `82daba2`. Forrige review: `REVIEW-fix-cal-next-fe9c04e.md` (GODKEND MED RETTELSER, R1). Dato: 6.12.2026.

## Verdict: GODKEND

| Punkt | Status |
|---|---|
| (a) R1, `7b9613e` | **Rettet.** Stale-klausulen kræver nu tre ting: deadline er forældet, kun `cal.next` ændres (`strip` sammenligner `ls` med `next: 0`), og `next` rykker frem. Klausulen er kun ændret dér; resten af invarianten er uændret. **Bevist ved mutation:** `staleDeadline` ændret til også at øge `nextTeamId`. Den løse klausul fra `fe9c04e` lader mutationen passere, den nye fanger den (sekvens 1300: "… stale deadline moved forward"). |
| (b) Merge `82daba2`, `--remerge-diff` | **Korrekt løst.** Konfliktmarkørerne er kun opløst; ingen andre ændringer. |
| `xi` og `stepStart` ombyttet? | **Nej.** Signaturen er `(…, cfg = LEAGUE_CONFIG, xi?: readonly Player[], stepStart?: number)`. Der er ét kaldested i hele træet (`engine.ts` l. 699, også efter testmerge): `…, LEAGUE_CONFIG, xi, g.activeSeconds - remaining - step)`. Typerne (`Player[]` mod `number`) gør en ombytning til en typefejl, og typecheck består. At sende `LEAGUE_CONFIG` eksplicit er det samme som default. |
| `prevLs`/`clkAfterStep` bevaret | **Ja**, uændret fra integration. |
| En ren deadline-nulstilling og `clk` | **Tilføjer aldrig et checkpoint, og det er korrekt.** Se nedenfor. |
| Ikke-forældede tilfælde = RC | **Identisk.** Se "Differential-harness". |

## Deadline-nulstilling og `clk`-sektionen

- **Hvor nulstillingen sker:**
  - I `leagueSyncSlots`, efter løkken. Den rører ikke `clk`.
  - I `leagueStep`'s gren uden Senior. Her bliver `g.ls !== prevLs`, så `clkAfterStep` kaldes.
- **Hvorfor `clkAfterStep` intet ændrer:**
  - Den tilføjer kun et checkpoint, når `now.md > prevMd`. En nulstilling ændrer ikke `cal.md`, og grenen spiller ingen Senior-kamp. Watermark (`md`, `season`, `round`) er derfor uændret.
  - `youthPlayedDelta` er 0, og `yb` = total er uændret.
  - Resultatet er et nyt objekt, men json-identisk.
- **Korrekt for save-sektionen:** checkpoints beskriver, hvordan ungdoms-`md` følger Senior-uret. En flyttet deadline ændrer hverken `md` eller Senior-position. Den kan derfor ikke kræve et checkpoint, og `predictAt` er upåvirket.
- **Probe** (flag `all`, `clk: {rev:1}` udfyldt, `next = now − P − 1`, `advance(1)`), med Senior aktiv og med Senior stoppet:
  - `cp` er uændret, og `clk` er json-identisk.
  - Load er en no-op for både `ls` og `clk`.
  - Efter 3 perioder er `clk` identisk med en kopi, der blev genindlæst før skridtet. Ved stoppet Senior tilføjes `[3,1,3,0]`, dvs. checkpointet for skiftet af Senior-status, og det er det samme i begge kopier.
- **Harness med injiceret forældet deadline og `clk`:** 0 checkpoints tilføjet uden kampdag. De `clk`-ændringer uden kampdag, der findes (`wm`/`ym`/`yb`), stammer fra `clkCatchUp` efter `matchdays`- og `oldbuild`-operationer. De forekommer på samme måde i basiskoden.

## Differential-harness (seed 4242, 300 sekvenser × 14 operationer + 300 lang-skridt-sammenligninger)

| Sammenligning | Resultat |
|---|---|
| `82daba2` mod `2c86a92` (integration uden fixet), flag `none`, hele `json(g)` | identisk |
| `82daba2` mod `2c86a92`, flag `all` (inkl. `fix.lastMatchCredit`/`xi`) med udfyldt `clk` | identisk |
| `82daba2` mod RC `390eac2` (`/home/user/fci-rc120`, kun læst), flag `none`: `ls`, `league`, `cash`, `md` | identisk |
| Injiceret forældet deadline, flag `all` | ny: 0 bursts, 0 offline-overtrædelser, 0 forældede tilstande efter `advance`/tick/offline/reload/oldbuild. Basis: 101 bursts |

Lange skridt mod ticks: 299/300 ens i alle builds. Den ene afvigelse findes identisk i RC.

## Testmerge

`82daba2` er merget med `origin/claude/next-integration`, først `a3bc3d4` (som indeholder `721d515`: wp-season-banner og production-profile) og derefter `92078f6` (review-defect-fixes; kun UI og flag-registry, intet i `game/engine.ts` eller `game/league`). Begge merges var konfliktfri. `engine.ts` og `league/**` er identiske med `82daba2`.

## Kørt af mig

- `node scripts/run-checks.mjs --skip-shop`:
  - på testmerge med `a3bc3d4`: **75 bestået / 0 fejlet / 1 sprunget over**;
  - på testmerge med `92078f6`: **78 / 0 / 1**.
  - Det sprungne er `capture-office-baseline`, efter design. `calendar-*`, `league-calnext`, `league-fuzz`, `rc120-oracle`, `save-compat` og typecheck består.
- `LEAGUE_FUZZ=2000` på testmerge (`a3bc3d4`), sekventielt, seeds n = 2, 7, 13 (`LEAGUE_FUZZ_SEED` 15838, 55433, 102947): alle grønne, 24.012 operationer hver.
- **Mutationer på testmerge**, rullet tilbage:
  - M1 (ekstra felt i `staleDeadline`) fanges af den nye klausul og ikke af den gamle.
  - M2 (`stepStart` fjernet i `engine.ts`) fanges af `league-calnext` (`0 !== 4`).
- Differential-harness og `clk`-probe som beskrevet ovenfor.
- Ikke kørt: shop-integration (DB), enhed, de øvrige T2-seeds og fuld suite direkte på `82daba2` uden merge.
