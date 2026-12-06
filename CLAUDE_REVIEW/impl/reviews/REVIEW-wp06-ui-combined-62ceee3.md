# Re-review af den samlede UI-gren – N2/N3 og cash-fit (Review-2)

Gren: `claude/wp06-ui-combined` @ `62ceee3` (`2c297b2` cash-fit, `62ceee3` N2/N3). Sammenlignet med `8472696`. Dato: 5.12.2026.

## Verdict: GODKEND MED RETTELSER

Butikspriser vises nu uændret, og købsvejen er urørt. Cash-fit-checken er meningsfuld for 375 pt, men dækker ikke 320 pt-bredden (M1).

## Opfølgning

| Punkt | Status |
|---|---|
| N2 butikspriser | **Lukket.** Alle 6 `Btn` i `CashShop.tsx` har `raw` og viser derfor teksten præcis som givet. `sig4Text` matcher desuden kun `formatMoney`-former. Min probe gennemgik 29 priser/lokaler i "Confirm purchase · …" uden `raw` (`$0.99`–`$999.99`, `$1,299.00`, `$1.299,99`, `$ 1.299,99`, `R$ 5,90`, `R$5.90`, `NZ$`, `HK$`, `NT$90`, `MX$`, `$4.900`, `$12.990`, `COP`, `₹`, `¥`, `€0,99`, `99,00 $US` …). Kun de kunstige heltal `$12999`/`$45000` ville ændres, og App Store formaterer ikke sådan. Med `raw` ændres intet. |
| Hvor kan en butikspris vises? | `priceString` kommer kun fra `components/revenueCatProducts.ts`, som kun importeres af `CashShop.tsx`. `adRemovalPrice` og `pendingPurchase.price` findes også kun dér. Andre `Btn`/`CostBtn` (business, stadion, kontorer osv.) viser `formatMoney`-beløb. Scannet dækker derfor i dag alle relevante steder. |
| N3 tegnsætning | **Lukket.** `"$123.45M."` bliver til `"$123.5M."` (testet). |
| Købsvej | **Uændret.** `CashShop.tsx`-diffen består kun af syv `raw`-linjer. `api-server`, `lib/api-zod` og `shopApi` er ikke rørt. |

## Fund

**M1 – Middel: cash-fit er kun modelleret for 375 pt**
- **Fil:** `wp06b-design.check.ts` (SE-blokken), `hudShell.ts:17-18`.
- **Problem:** 320 pt logisk bredde findes på SE 2/3 og 12/13 mini med Display Zoom og på SE 1. gen (iOS 15). Her har titel + kasse ≈ 110 pt, og titlen beholder `HEADER_TITLE_MIN = 72`, så kassen får 38 pt.
- **Beregning (Big Shoulders, egne tal):**

| Beløb | Skala ved 1× | Skrift |
|---|---|---|
| `$1.235M` | k = 0,46 | ≈ 11 pt |
| `-$999.9Qa` | k = 0,36 | ≈ 8,6 pt |

  Begge ligger under 12 pt-gulvet (A-DS-13). Ved 375 pt er k ≥ 0,67, så dér er det OK.
- **Forslag:**
  - Tilføj 320 pt i checken.
  - Lad titlen give mere plads (min ≈ 32 pt eller kun crest), eller skjul `NetLine` i den kompakte HUD ved smal bredde.
  - Hæv gulvet, så k aldrig går under 12/24.

**M2 – Lav: Dynamic Type uden `a11y.dynamicType`**
- **Problem:** Med `ui.typographyV2` ON og `a11y.dynamicType` OFF er `maxScale` undefined, så `fontScale` (op til ~3× ved AX-størrelser) bruges ucappet. `fitText` skrumper så kassen til langt under 12 pt. Checken antager cap 1,3.
- **Forslag:** Tænd flagene samlet, eller cap `TabNum` uafhængigt.

**M3 – Lav: dækningshuller**
- **Problem:** Scannet finder kun filer med "Shop" i navnet. Mutationen "venstre-guard i `FORMAT_MONEY_RE` fjernet" overlever (harmløst, fordi `raw` dækker shoppen).
- **Forslag:** Scan alle filer, der importerer `revenueCatProducts` eller bruger `priceString`/`.price`.

**Info:** `fitScale` returnerer 1, når `room = 0` (`maxWidth > 0`). Så vokser kassen ud over i stedet for at skrumpe. Det kan kun ske ved ekstrem bredde.

## Kørt af mig

- `run-checks --skip-shop` @ `62ceee3`: **49 bestået / 0 fejlet / 1 sprunget over**.
- 5 mutationer på `wp06b-design`, alle rullet tilbage:
  - fanget: confirm-knap uden `raw`, højre-guard svækket, `raw` ignoreret, titel-min 150;
  - overlevede: venstre-guard (M3).
- Lokale-probe via esbuild-bundle. 320 pt-tallene er beregnet ud fra layoutværdierne i `ui.tsx`.
- Ikke kørt: enhed/Display Zoom.
