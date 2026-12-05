# Review af WP06 core – navigationsskal

Reviewer: uafhængig Review-agent · Dato: 5.12.2026
Gren: `claude/wp06-nav-shell` @ `daa2a74` (fra `d59662e`). Indgangene (`claude/wp06-hooks`) er reviewet separat i `REVIEW-wp06-hooks-269a3c6.md`.

## Verdict: GODKEND

Med flagene OFF er hver berørt skærm identisk med RC i kode og tekst:
- **Faner:** `RC_TABS` er en ordret kopi.
- **More:** samme sektioner i samme rækkefølge. Den eneste OFF-forskel er indpakning i `sections.includes(...)`.
- **League/DepartmentLeague og `team/[id]`:** OFF-grenen er RC's procent-tekst, uændret.
- **CashShop:** ikke rørt i core.

Jeg har ingen fund over info-niveau.

| Krav | Status | Belæg |
|---|---|---|
| `brand.shortName` | **OK** | `appDisplayName.js`: kun når flaget står i `EXPO_PUBLIC_FCI_FLAGS` ved build, og kun `ios.infoPlist.CFBundleDisplayName`. Ellers returneres samme `config`-objekt. `name`, slug og bundle-id er urørte. Flaget er registreret med `serverMayDisable: false`, og registeret og `KNOWN_FLAGS` er i sync (WP04-checken består). |
| Shop fra saldo | **OK, kun navigation** | `ui.tsx` `ShopFromBalance` laver `router.push({pathname:'/business', params:{tab:'shop'}})`. `business.tsx` understøtter allerede `tab=shop`. Ingen køb, quote eller kreditering. Med flaget OFF er det RC's `CashTicker`. VoiceOver læser det præcise beløb (A-DS-15). |
| Settings-redirect | **OK** | `app/settings.tsx` → `<Redirect href="/">`, når `nav.tabsV2` er OFF. Tandhjulet vises kun med flaget ON. |
| History-pladsen | **OK** | Pladsen genbruger `more`-ruten, så der kommer ingen ny `(tabs)`-fil. Med flag OFF har classic `Tabs` stadig 5 faner. |
| Vindertiers | **OK** | `ui.winChanceTiers` kræver `ui.winChanceBands`. Afrundingen er den samme som RC's procent. Motoren er urørt. |

**Info:**
- WP06 ændrer WP04's filer `flagRegistry.ts`/`flagBuildPolicy.js` (`brand.shortName`). Koordinatoren bør registrere ejerskabet.
- `Gate`-sømmen for `NewerSaveError` er kun en kommentar. A-SAV-05-skærmen kommer med GameContext-integrationen.

## Mutationer (scratch, rullet tilbage)

Alle 7 blev fanget af `wp06-nav` (72 assertions):
- visningsnavn sat ubetinget;
- More-rækkefølge ændret;
- settings-redirect fjernet;
- shop fra saldo altid ON;
- forkert shop-faneblad;
- tandhjul altid vist;
- RC-faneikon ændret.

## Kørt af mig

- Separat worktree @ `daa2a74`, `pnpm install --frozen-lockfile`, `node scripts/run-checks.mjs --skip-shop` (inkl. typecheck): **45 bestået / 0 fejlet / 1 sprunget over** (`capture-office-baseline`), exit 0.
- Ikke kørt: enhed/simulator, `expo export`, EAS (ingen builds). Flag-OFF-identiteten af UI er vurderet ud fra kode og headless checks, ikke ud fra skærmbilleder.
