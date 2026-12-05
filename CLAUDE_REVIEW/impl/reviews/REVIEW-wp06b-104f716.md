# Re-review af WP06b – rettelser (Review-2)

Gren: `claude/wp06b-hud-typo` @ `104f716` (`5f9b636` tabelcifre, `53e8c73` rettelser). Sammenlignet med `REVIEW-wp06b-40b4e52`. Dato: 5.12.2026.

## Verdict: GODKEND MED RETTELSER

R1, R2 og N1 er lukket. Rettelsen af R2 har dog indført en ny fejl, der viser en forkert butikspris på købsknappen, når `ui.typographyV2` er ON (N2). Den skal rettes, før flaget tændes. Med flaget OFF er alt som i RC.

## Opfølgning

| Fund | Status |
|---|---|
| R1 VoiceOver præcist | **Lukket.** `Btn` læser den uafrundede RC-tekst plus ", exactly …" (`CostBtn` sender `exact`). Hurtigknapper, NET og net/min bruger `moneyA11y`. Mutationerne "Btn-etiket afrundet igen" og "CostBtn uden `exact`" **fanges**. |
| R2 overføring/5 cifre | **Lukket for pengetekst.** `moneySig4` runder på værdien med overføring. Min probe med 200k beløb (inkl. lige under enhedsgrænser), både direkte og via `formatMoney` → `sig4Text`, giver 0 tilfælde over 4 cifre. HUD og knap bruger samme formatter (`hudMoney = sig4Text(money(n))`). Mutationen "carry fjernet" **fanges**. |
| N1 dækning | **Lukket.** Kassens ", exactly", hurtigknapperne i `Hud` og cellerne, der aldrig læses enkeltvis, er låst. Mutationen "celler læsbare" **fanges**. |
| Tabelcifre | `DIGIT_EM` aflæses fra ttf-filerne i checken. Cellerne bruges kun med flaget, og OFF giver RC-teksten. |

## Nye fund

**N2 – Høj (kun med `ui.typographyV2` ON): `sig4Text` ødelægger butikspriser i knaptekster**
- **Fil:** `components/typography.ts` (`sig4Text`-regex) via `Btn` (`ui.tsx` synlig `label`/`sub`).
- **Problem:** Den nye regex matcher ethvert `$tal` i stedet for kun `formatMoney`-formen. `CashShop.tsx:662` viser butiksprisen i knappen: `` `Confirm purchase · ${pendingPurchase.price}` ``.
- **Probe:**
  - `$149.99` → **"$150"**;
  - `$1,299.00` / `MX$1,299.00` → **"$1.00,299.00"**;
  - `$4.900` (CLP) → **"$4.90"**.
  - `$0.99`–`$99.99` er uændrede. VoiceOver læser den rå tekst og er derfor korrekt.
- **Konsekvens:** Forkert pris på bekræftelsesknappen for køb med rigtige penge (fx butikker i Mexico og Chile). Købsvejen ændres ikke. Var ikke tilfældet i `40b4e52`.
- **Rettelse:** Lad `sig4Text` kun matche `formatMoney`-form, dvs. ingen `,` eller ekstra `.`-gruppe efter tallet, og tilføj checktilfælde for butikspriser. Eller giv `Btn` en `raw`-mulighed og brug den på butiksknapperne.

**N3 – Lav: beløb sidst i en sætning**
- **Problem:** `"$123.45M."` bliver til `"$123M."`. Lookahead'en afviser enheden før `.`, så tallet læses som $123.45.
- **Vurdering:** I dag sendes ingen knaptekst, der slutter med "beløb + punktum", gennem `sig4Text`. Kan dækkes af samme regex-stramning.

## Kørt af mig

- `run-checks --skip-shop` @ `104f716`: **46 bestået / 0 fejlet / 1 sprunget over**.
- 5 mutationer på `wp06b-design`: alle fanget og rullet tilbage.
- Probe: esbuild-bundle af `typography.ts`.
- `claude/wp06-ui-combined` @ `8472696`: **49 bestået / 0 fejlet / 1 sprunget over**. N2 findes også dér (`ui.tsx:512-513`).
