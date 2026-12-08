# Review af Shop "≈ N min of income"-hjælper

Reviewer: Review-2 (uafhængig) · Dato: 5.12.2026
Gren: `claude/wp-shop-income` @ `484b47f` (fra `d59662e`). Diff: kun nye filer: `game/shop/incomeEstimate.ts`, `game/shop-income.check.ts` og to dokumenter.

## Verdict: GODKEND

Det viste beløb beregnes med præcis de funktioner, købet bruger: `cashShopReferenceRate(game)` er klientens quote-rate (`CashShop.tsx:385`), og `calculateCashShopReward` er serverens kreditering (`shop.ts:586-588`). Gulvet og loftet på 2e9 arves derfor automatisk. `rewardMinutes` læses live fra `CASH_SHOP_PACKS`, så der er ingen kopi og ingen økonomiværdier. Der er **ingen ændring** af `CashShop.tsx`, `api-server/src/routes/shop.ts`, `lib/api-zod` eller de 5 produktionslåse (`git diff d59662e..484b47f` rører kun de 4 nye filer). Flaget `shop.minutesOfIncome` er OFF, og ingen eksisterende fil importerer hjælperen (testet).

## Fund

**R1 – Lav: gulvtilfældet giver en upræcis tekst**
- **Fil:** `incomeEstimate.ts:55-58`.
- **Problem:** Når `floored` er sand (netto ≤ $4,45/min, også ved negativ indtjening), er `minutesText` stadig "≈ 12 min of income". Beløbet er gulvsats × minutter, så pakken er reelt mere end 12 minutters indtjening værd, og ved negativ indtjening er udsagnet meningsløst. Kun `a11y` nævner "minimum rate", og indgangseksemplet i `shop-income-entry.md` viser `minutesText` ubetinget.
- **Forslag:** Lad hjælperen give en egen tekst, når `floored` er sand (fx "Minimum pack · ≈ $53"). Teksten skal godkendes af ejeren, men hjælperen bør ikke overlade sandheden til UI'et.

**R2 – Lav: lighed med serverkrediteringen er kun sikret med en source-regex**
- **Fil:** `shop-income.check.ts:19-26`.
- **Afprøvet:** Jeg ændrede serveren til `Math.min(req.body.referenceRate, 1e5)` før `calculateCashShopReward`. Det giver **PASS**, selvom visningen så afviger fra krediteringen hos store klubber.
- **Forslag:** Udtræk rate-parsingen i serveren til en ren funktion, som checken importerer, eller assert i shop-integrationstesten (`--require-db`), at krediteret = `packIncomeEstimate(...).cashAmount`.

**Info**
- **Ingen visning:** `null`, når beløbet ville overstige `CASH_SHOP_MAX_REWARD`. Serveren afviser samme køb, så UI'et falder konsistent tilbage til RC-teksten.
- **Formater:** `amountText` viser "$4560" uden tusindtalsseparator, mens `exactText` viser "$4,560". Det følger 4-betydende-cifre-reglen (A-DS-11, afventer §15 nr. 6). Grenen for ≥ 1e18 er død kode, fordi beløbet er ≤ 2e9 (mutationen overlever, uden betydning).
- **Den bindende værdi:** Det er fortsat den bekræftede quote før køb. Visningen er live og kan afvige fra en senere quote, hvis indtjeningen ændrer sig. Det er korrekt adfærd.

## Fokuspunkter

| Krav | Status |
|---|---|
| Vist = klient-quote = serverkredit | OK: 300 tilstande × 5 pakker inkl. `applyShopCredit`; R2 er et testhul |
| Gulvtilfælde | Beløbet er korrekt og testet (`floored > 0`); teksten, se R1 |
| Nul ændringer i købsvejen / 5 låse | OK (diff verificeret) |
| Ingen økonomiværdier / ny save-data | OK |
| Flag OFF = RC | OK |

## Mutationer (scratch, rullet tilbage)

5 mutationer i alt.

Fanget (3):
- egen formel uden gulv/loft;
- `floored` altid falsk;
- enhedscarry fjernet.

Ikke fanget (2):
- servercap på raten (R2);
- exponent-guard (død kode).

## Kørt af mig

- Worktree @ `484b47f`, `pnpm install --offline --frozen-lockfile`, `node scripts/run-checks.mjs --skip-shop` (inkl. typecheck): **45 bestået / 0 fejlet / 1 sprunget over**.
- Mutationer med `--only=shop-income`.
- Ikke kørt: shop-integrationstest (DB), enhed.
