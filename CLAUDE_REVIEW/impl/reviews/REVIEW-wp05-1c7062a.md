# Review af WP05 – klubkalender, tællere og B1/B1b

Reviewer: uafhængig Review-agent · Dato: 5.12.2026
Gren: `claude/wp05-calendar-counters` @ `1c7062a`. Kun WP05's egen diff er reviewet: `3e143fd..40d4a75` + `7c1ca79..1c7062a` (WP04-mergen `7c1ca79` er reviewet separat). Desuden WP02-opfølgningen `e11287b`.

## Verdict: GODKEND MED RETTELSER

Med alle flag OFF er buildet RC 1.2.0. Det har jeg selv bekræftet mod den frosne RC. B1/B1b er implementeret i den rækkefølge, A-FIX-22 kræver, og `g.rng`/økonomi er urørt. `clk` er idempotent og kan ikke falde under normal drift. Ét fund skal rettes, før `fix.matchCounters` må tændes (R1).

## Fund

**R1 – Middel: tællerflag uden `clk` giver en ungdomstæller, der falder (A-FIX-11)**
- **Fil:** `calendar.ts:105-108`. Uden en udfyldt `clk` falder `youthMatchesPlayed` tilbage til Σ over dagens hold. `calendar.clubCalendar` og `fix.matchCounters` har ingen `requiresFlags` (`flagRegistry.ts:64-73`).
- **Scenarie:** `fix.matchCounters` er ON, men `save.partASections` er OFF, eller GameContext-integrationen (bølge 2) er ikke merget, så der findes ingen `clk`. Min probe brugte samme churn-fuzz som `calendar-counters`, men uden `clk`. Over 2000 kampdage faldt tælleren **90 gange, op til 1265 kampe ad gangen**. Kalenderen ekstrapolerer på samme måde uden checkpoints.
- **Rettelse:** Tilføj `requiresFlags: ['save.partASections']` til begge flag. Det skal ske i WP04's register og i `FLAG_DEPENDENCIES`, og forælderen kan ikke slukkes af serveren. Alternativt skal views bruge RC-formlerne, når `clk` mangler. Tilføj en test uden `clk`.

**R2 – Lav: hul i testen af catch-up**
- `clk.ts:147`: `Math.max(0, total - clk.yb)` beskytter mod et fald, når 1.2.0 har spillet videre og beskåret hold. Mutationen, der fjerner `max`, **overlevede**.
- **Rettelse:** Tilføj et tilfælde med en fremadrettet watermark og `total < yb`.

**R3 – Lav/info: "Matchday regular"-badgen kan falde et trin**
- Når tællerflaget tændes, tæller walkovers ikke længere med (A-FIX-12). Badgen kan derfor miste et trin, der allerede er nået. Kun "Club history" bevarer det gamle trin (`views.ts`, `ladderOf(..., kept)`). Der udbetales intet.
- **Rettelse:** Ejeren/koordinatoren afgør, om A-FIX-13's "opnåede milepæle bevares" også gælder her. Hvis ja: gem det gamle tal i `clk`, ligesom `hs`.

**Info:**
- WP05 ændrer WP02's sektionstest fra `cp: [[1,1,0]]` til 4-tupler (`save-framework.check.ts`), så `valid` bliver strengere uden rev-bump. Det er OK, fordi ingen build har skrevet 3-tupler. Reglen i `sections.ts` gælder fremover.
- `e11287b` mangler i WP05's base, men merger rent med `1c7062a`.

## Fokuspunkter

| Punkt | Status |
|---|---|
| B1/B1b-rækkefølge | **OK.** `core.ts:441-445` kører `syncCareers` → `creditMatch(xi)` → `syncSenior` → `retireMissing`. Snapshottet tages før `playMatchday` (`engine.ts`), gemmes ikke og bruges kun med `fix.lastMatchCredit`. Uden snapshot er adfærden som i RC. Testene (i)-(vi) dækker det. |
| Flag OFF = RC | **OK, uafhængigt bekræftet.** Jeg bundtede selv `calendarScenario.ts` mod `/home/user/fci-rc120` @ `390eac2` (kun læst). Hashene er identiske med `wp05-rc120-golden.json` (5 seeds × 4 checkpoints + views). RC's `engine.ts`/`league/**` er lig base `3e143fd`. |
| `clk` rev 1 | **OK.** Backfill sker én gang og er deterministisk, og `same` giver samme objekt. Tælleren stiger kun med delta pr. hold-id og falder aldrig. Kun en gyldig rev 1 vedligeholdes. Loftet er 32 checkpoints. Se dog R1 og R2. |
| Walkovers | **OK.** `teamPlayed` = resultater minus `fo`. Walkovers tæller med i W/L/point, men ikke som spillede kampe. |
| Økonomi/rng | **OK.** Med flag ON er alt uden for `ls` byte-identisk, og inde i `ls` ændres kun `car`/`alu`/`tsc` (5 seeds). Ingen nye `rng`-kald i engine. |
| `e11287b` | **OK.** `SAVE_BUDGET_TUNING` har de præcise WP04-navne og -værdier (400 000/16/50), og en check pinner dem. `targetBytes` er lokal, jf. koordinatorbeslutningen. |

## Mutationer (scratch, rullet tilbage)

10 mutationer prøvet, 9 fanget, 1 overlevede (R2).

Fanget:
- B1: retire før credit;
- B1b: retire før `syncSenior`;
- snapshot efter `playMatchday`;
- B1 ignorerer flaget;
- `clk`-vedligehold ignorerer flaget;
- `ym` = dagens total;
- walkovers talt som spillet;
- catch-up ikke idempotent;
- "Club history"-trin ikke bevaret.

Overlevede:
- catch-up uden `max` (R2).

## Kørt af mig

- Separat worktree @ `1c7062a`, `pnpm install --frozen-lockfile`, `node scripts/run-checks.mjs --skip-shop`: **51 bestået / 0 fejlet / 1 sprunget over** (`capture-office-baseline`), exit 0. Golden-regenerering mod den frosne RC og probe R1.
- Ikke kørt: UI (WP05 rører ikke `app/`), enhed og shop-DB. Intet netværk.
