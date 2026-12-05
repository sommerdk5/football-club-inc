# "≈ N min of income" – indgang i Shop-UI (til Dev-2)

Ejer af ønsket: Dev-1, gren `claude/wp-shop-income` (fra `d59662e`). Ny kode: `game/shop/incomeEstimate.ts` (ren hjælper) + `game/shop-income.check.ts`. Ingen ændring af `components/CashShop.tsx`, købslogik, de 5 produktionslåse, priser eller `rewardMinutes`.

## Flag

`shop.minutesOfIncome` findes i WP04-registret (OFF, kræver TUNING `shop.rewardMinutes`, som læses live fra `lib/api-zod`). Intet nyt flag.

## Hjælperen

`packIncomeEstimate(game, pack.identifier)` → `{ minutesText: '≈ 12 min of income', amountText: '≈ $1.235M', exactText: '$1,234,567', a11y, floored, cashAmount, rewardMinutes, referenceRate }` eller `null` (ukendt pakke / intet gyldigt beløb). Beløbet beregnes med præcis de funktioner, købet bruger: `cashShopReferenceRate(game)` (klientens quote-rate) → `calculateCashShopReward` (serverens kreditering). Checken sammenholder visning, quote og `applyShopCredit` i 300 tilstande × 5 pakker og kører serverens egne quote-linjer (`routes/shop.ts`, uændret) ved runtime, så en ændring af rate-parsingen fanges.

## Indgang (én ændring i `components/CashShop.tsx`, kun præsentation)

I pakkelisten (`CASH_SHOP_PACKS.map`), i stedet for teksten "Income-based cash · exact reward shown before purchase", når flaget er ON:

```tsx
const est = minutesOn ? packIncomeEstimate(game, pack.identifier) : null;
<Muted>{est ? `${est.minutesText} · ${est.amountText}` : 'Income-based cash · exact reward shown before purchase'}</Muted>
// accessibilityLabel={est?.a11y}; præcis værdi (A-DS-15) = est.exactText
```

`minutesOn` = `isFeatureEnabled('shop.minutesOfIncome')` via `useSyncExternalStore(subscribeFeatureFlags, …)` (kill-switch). Flag OFF → teksten præcis som i RC. Når indgangen laves, tilføjes `components/CashShop.tsx` som tilladt importør i `game/shop-income.check.ts` (én linje, samme commit). Den bekræftede quote før køb er stadig den bindende værdi.

## Bemærk

- `floored: true` = klubbens indtjening ligger på/under butikkens gulvsats: `minutesText` er da "≈ N min at minimum rate" (review R1; endelig ordlyd kan ejeren ændre i hjælperen). Brug altid `minutesText`, aldrig egen tekst.
- Afrunding: højst 4 betydende cifre (A-DS-11, afventer ejer §15 nr. 6).
