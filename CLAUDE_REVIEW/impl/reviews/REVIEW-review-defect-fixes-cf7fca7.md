# Review af fejlrettelser fra produktgennemgangen (D1, D3, D4)

Gren: `claude/review-defect-fixes` @ `cf7fca7`, diff `31c5796..cf7fca7` (3 commits, 13 filer). Grundlag: `CLAUDE_REVIEW/impl/produktreview-2.0.0.md` pkt. 3, 7 og 8, og BESLUTNINGSLOG ("fejlrettelser fra produktgennemgangen" skal på TF-B/fysisk iPhone). Uafhængig reviewer. Dato: 6.12.2026.

## Verdict: GODKEND MED RETTELSER

Ændringerne er ren visning, og alt ligger bag eksisterende flag. Med alle flag OFF renderes RC. Engine, saves, købsstier og den gemte fejltilstand er uændrede (`git diff` rører kun `components/` og nye eller ændrede `*.check.ts` under `game/`). Testene er reelle: 10 af 11 mutationer fanges.

### Rettelser

| # | Alvor | Fund | Rettelse |
|---|---|---|---|
| R1 | Bør | **D3 clamper kun vandret.** `clampLabelX` holder Tag, TeamTag, Plot og OfficeLot inden for det synlige korts venstre og højre kant. Den lodrette akse clampes ikke: et pitch-tag tegnes `h` over sit anker, så ved over- og underkanten (og under info-boksen øverst til venstre) kan det stadig skæres. Bijteksten "N training · M coaches" (`mapFont`) clampes slet ikke. En label, der er bredere end kortet, centreres, men går ud over begge kanter (kun patologisk). Kravet "inden for kortet ved alle skalaer" er altså kun opfyldt vandret. Det var også den vandrette klipning, produktreviewet viste ("l site", "+ SoMe"). | Tilføj en tilsvarende `clampLabelY` med `view.y`/`view.height` for tags, eller lad tagget flippe under ankeret ved overkanten. Clamp også bijteksten. Lås det i `map-labels.check.ts`. |
| R2 | Bør | **D4 fanger ikke knap-begrundelserne.** `Btn reason` på "Review"-knappen (`CashShop.tsx` ca. linje 526 og 530) viser stadig "The locked reward service is not ready" og "Cash packs are limited to Test Store and Apple sandbox". Begge kan ses i et App Store-build, når quote-API'et ikke er klar, eller i `apple_read_only`. "locked reward service" står ikke i `DEVELOPER_TERMS`, og `reason` går ikke gennem `shown()`. Checken scanner literals, men kun for de termer, der står på listen. | Send `reason` gennem `shown()`, og tilføj "locked reward service" (og eventuelt "Test Store") til listen med en spillertekst, fx "Cash packs are not available right now." Udvid scanningen med disse. |
| R3 | Anbefaling | **Flagvalget for D4.** At bruge `shop.minutesOfIncome` kobler to uafhængige ting. Slukker serveren minut-estimatet (fx af ærlighedshensyn, plan/17 §2), kommer udviklerteksten tilbage. Det modsatte gælder også. | Et eget flag, fx `shop.playerMessages` (WP17, `serverMayDisable: true`, TF2), i register, `flagBuildPolicy`, `tf-a`, `production` og kontrakttabellen. Hvis tiden ikke rækker, er det acceptabelt at beholde det nuværende flag, men så skal koblingen dokumenteres i `flag-oversigt.md`. |
| R4 | Ved merge | **Konflikt i `CashShop.tsx`** mod `next-integration` @ `721d515` (banner og produktionsprofil er merged). Én hunk: integration har `const passiveText = useFeatureFlag('shop.passiveIncomeText');`, grenen har `const shown = (text: string) => playerShopText(text, minutesOn);` på samme sted. `ui.tsx` merger automatisk. | Behold begge linjer. Afprøvet: integration (simuleret som `e6d4186`-linjen + `d0639c8` + `c24eb17` + produktionsflagene) plus `cf7fca7` med denne løsning giver **77 bestået / 0 fejlet / 1 sprunget over** i hele suiten. |

### Info

- **I1 – A-UX-36** i MASTER siger "`Grounds*.tsx` ændres ikke". D3 ændrer `Grounds.tsx` og `OfficeArt.tsx` (bag `ui.typographyV2`) og fjerner Grounds fra 12 pt-undtagelsen. Det er i tråd med A-DS-13 og produktreviewets pkt. 8, men MASTER bør få en note om, at D3 erstatter den del af A-UX-36.
- **I2 – RC-header:** med flagene OFF er den renderede tekst identisk, men kickeren er nu ét string-barn (`fullKicker(...)`) i stedet for RC's to (`{title.toUpperCase()}{…}`). Der er ingen forskel i visning eller VoiceOver. Stilarrayet får et `null`-element, som RN flader ud. `IdentityGroup` er et fragment, `onLayout` er `onTitle` og `numberOfLines` er 1. De nye hooks (`useWindowDimensions` og to `useGameSelector`) giver konstante værdier ved OFF, så der kommer ingen ekstra renders.
- **I3 – Patologisk navn:** 28 × "W" uden mellemrum ved 1,3× på 320 pt. `headerFit` returnerer 12 pt og 2 linjer (`fitsFully: false`). iOS ombryder midt i ordet, og så kan sidste tegn ende med "…". Realistiske navne (alle 7 i checken, op til formularens grænse på 28 tegn) står fuldt ud ved ≥ 12 pt på ≤ 2 linjer.
- **I4 – Testhul:** mutationen "stacked room +60 pt" (`identityRoom`) består. Geometrikonstanterne er låst mod `ui.tsx`, men formlen er ikke. Det er lav risiko, fordi estimatet har 5 % + 2 pt sikkerhedsmargin.
- **I5 – `storeModeReason`** (ca. linje 463) går ikke gennem `shown()`. Teksterne har ingen udviklertermer ("Apple production purchases remain paused until separately approved." er dog lidt teknisk).

## 1. D1: header

- `fitOn = variant !== 'rc' || tabsV2 || shopPlus || cashFitOn`. Med alle fire header-flag OFF er `fit` lig `null`, og RC-træet renderes (se I2). Låst med kildescanninger.
- **Aldrig under 12 pt:** begge løkker i `fitIn` stopper ved `TEXT_FLOOR` (= 12, `constants/tokens.ts`), og fallback er også 12. Mutationen "floor 10" **fanges**.
- **Navnet klippes ikke:** først forkortes kickeren til "DIV n", derefter skrumper navnet højst 4 pt på én linje, så ombrydes det til 2 linjer, og til sidst får identiteten sin egen række (`stacked`). Bredden estimeres fra Inter Bold-advance-tabellen, som checken genlæser fra TTF-filen, og med sikkerhedsmargin. Checken dækker 320 og 390 pt, Club og compact, skala 1 og 1,3, 7 navne op til 28 tegn og den bredeste kasse. Undtagelse: I3.

## 2. D3: kortlabels

- `mapFont`, `tagSize` og `plotLabelSize` giver ≥ 12 pt på skærmen ved skala 0,05–3,0, når flaget er ON. Ellers erstattes labelen af et ikon (hængelås på låste grunde, "+" på plots) eller skjules (flydende tags, når gulvet ville kræve over 48 verdensenheder, dvs. skala < ca. 0,25). OFF giver RC-værdier (testet på alle skalaer).
- Clamping sker mod `cameraViewport(cam, W, H)`, som er det synlige kort, ikke det 2×-SVG. Det er korrekt, men kun vandret (R1).
- `MapLabels.Provider` har default `{ on: false }`. Overlay-teksterne bruger `fs(9)`/`fs(11)`. Ratchet-checken behandler nu Grounds som alle andre filer.

## 3. Auto-signing-baren

`full = count(game) >= capacities(game).total` er præcis motorens stopbetingelse (`recruitReason`). Motoren nulstiller `recruitProgress`, når auto er stoppet, så baren står ellers på 0 for evigt. Ved for lidt kasse løber progress videre (den nulstilles ved intervallet), så baren bevæger sig, og det er rigtigt at vise den. Ændringen er kun i `ClubScreenV2.tsx` (`club.stadiumCard`). RC-`index.tsx` er uændret og låst. **Engine er uændret** (ingen diff i `game/engine.ts` eller andre ikke-check-filer under `game/`). Baren har nu en synlig label, "Auto-signing", og `accessibilityLabel`.

## 4. D4: shoptekster

Kun visning: `setError` gemmer stadig originalteksten (≥ 10 kald uden `shown`). `shown()` bruges kun 4 steder, alle i JSX. Ingen købs-, quote- eller restore-sti er rørt, og `pendingVerification` og `status` er uændrede. Med OFF returnerer `playerShopText` teksten uændret (testet for hver fundet besked). Mapping og fallback er rene (ingen termer, stort begyndelsesbogstav og punktum). Server-fejltekster (> 20) og `shopApi.ts`-throws scannes. Mangler: R2 og R3.

## 5. `wp06b-design.check.ts`

| Ændring | Vurdering |
|---|---|
| `variant`-linjen `\n  const header` → `\n[\s\S]*?\n  const header` | Lidt løsere (tillader kode imellem, nu D1-blokken), men påstanden "variant fra flaget, header bygget af variant" holder stadig. Ikke svækket i substans. |
| `titleMargin`-regex `onTitle` → `onIdentity` | Ækvivalent, følger omdøbningen. |
| Optælling: `onTitle` ×2 → `onIdentity` ×2 + stacked-spacer med `onTitle` ×2 + `const onIdentity = stacked ? undefined : onTitle;` | **Strammere**: låser både den normale og den stablede sti. |
| `components/Grounds.tsx` fjernet fra `EXEMPT` | **Strammere**: Grounds skal nu overholde 12 pt-ratchet'en (gør det via `fs()`). |

## 6. Mutationer (lokalt, alle rullet tilbage)

| # | Mutation | Resultat |
|---|---|---|
| 1 | Header-gulv 10 pt | **Fanget** (`header-fit`) |
| 2 | Sikkerhedsfaktor 0,6 | **Fanget** |
| 3 | `fitOn = true` (også OFF) | **Fanget** |
| 4 | Intet kortgulv | **Fanget** (`map-labels`) |
| 5 | Ingen clamp | **Fanget** |
| 6 | Baren vist ved kapacitet | **Fanget** |
| 7 | "RevenueCat"/"webhook" fjernet fra listen | **Fanget** (`shop-error-text`) |
| 7b | Mapping indeholder "webhook" | **Fanget** |
| 8 | Fejllinje ikke via `shown()` | **Fanget** |
| 9 | Omskrivning også ved OFF | **Fanget** |
| 10 | Stablet bredde overvurderet med 60 pt | **Ikke fanget** → I4 |

## Kørt af mig

- Egen worktree med `pnpm install --offline --frozen-lockfile` (egne `node_modules`, ingen symlinks og intet netværk).
- `node scripts/run-checks.mjs --skip-shop` @ `cf7fca7`: **75 bestået / 0 fejlet / 1 sprunget over** (`capture-office-baseline`), inklusive typecheck. 1 PENDING (A-SAV-22). Køretid 4 min 5 s.
- Testmerge: `git merge-tree` mod `origin/claude/next-integration` @ `721d515` gav én konflikt (R4). Simuleret integration (+ banner `d0639c8`, + produktionsprofil `c24eb17`, + produktionsflag) med `cf7fca7` og løsningen fra R4: hele suiten **77 / 0 / 1**.
- 11 mutationer (tabellen ovenfor).
