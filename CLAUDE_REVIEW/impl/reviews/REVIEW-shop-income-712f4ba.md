# Re-review af Shop "≈ N min of income" – rettelser (Review-2)

Gren: `claude/wp-shop-income` @ `712f4ba`. Sammenlignet med `484b47f`, som jeg reviewede først. Dato: 5.12.2026.

## Verdict: GODKEND

**R1 (ordlyd ved gulvet) er lukket.** `minutesText` = "≈ N min at minimum rate", når `floored` er sand. Kontrakten siger "brug altid `minutesText`". Ordlyden kan ejeren stadig ændre i hjælperen.

**R2 (lighed med serveren ved runtime) er lukket.**
- Checken udskærer serverens egne quote-linjer i `routes/shop.ts` (fra `productId`-parsing til `calculateCashShopReward`) og kører dem uændret via `new Function`.
- Resultatet sammenlignes med visningen for 300 tilstande × 5 pakker.
- Det asserteres desuden, at den gemte quote er `reward.cashAmount`.
- `routes/shop.ts`, `CashShop.tsx` og `lib/api-zod` er stadig uændrede (diff verificeret). Købsvejen og de 5 låse er ikke rørt.

## Mutationer (scratch, rullet tilbage)

4 mutationer, alle **fanget**:
- serveren capper raten (`Math.min`);
- serveren afrunder raten;
- gulvteksten er tilbageført;
- det gemte quote-beløb er ændret.

## Info

Checken dækker kun quote-linjerne. Ændres `req.body` før routen (middleware/zod), eller tilføjes TS-syntaks i de linjer, fejler den enten sikkert eller ser det ikke. Shop-integrationstesten med DB (`--require-db`) er stadig det endelige værn og er ikke kørt af mig.

## Kørt af mig

`node scripts/run-checks.mjs --skip-shop` @ `712f4ba` (inkl. typecheck): **45 bestået / 0 fejlet / 1 sprunget over**. Mutationer med `--only=shop-income`.
