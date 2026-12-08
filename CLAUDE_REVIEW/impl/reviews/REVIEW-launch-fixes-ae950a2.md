# Review af launch-fixes (4+ / eksport / testannonce-notits / annoncerating)

Reviewer: Review-2 (uafhængig) · Dato: 5.12.2026
Gren: `claude/launch-fixes` @ `ae950a2` (fra `c758910`). Commits: `b2e01d2`, `b118594`, `c74a7e7` og den 4. commit `ae950a2` (AdMob-rating PG → G). Den 4. commit var landet ved `git fetch` og er derfor taget med. Filnavnet bærer den nyeste hash.

## Verdict: GODKEND

Ingen af de fire commits ændrer økonomi, save-format, købsvej, annoncefrekvens, placering, enheder eller live/test-skiftet. Kun lave fund.

## Pr. commit

- **`b2e01d2` "Beer" → "Lemonade"**
  - `engine.ts`: præcis én linje er ændret (`name`). `key: 'beer'`, rækkefølgen i `GOODS`, `emptyStock`, `config.goods*` og priserne er uændrede.
  - Navnet påvirker ikke rng eller beregninger (kun beskeder og advarselstekst).
  - `league-determinism` (golden hashes) og save/compat-checks består. Ingen fixture er ændret.
- **`b118594` `isProductionBuild()`**
  - Bruges kun til notitsen i `SponsorMessage.tsx` (grep: ingen anden brug). `ads.ts`, `getLiveAdsEnabled`, `liveAdsApproved` og shop/køb er urørt.
  - `game/shopSessionCore.ts` har ingen imports og ingen kode på topniveau ud over konstanter og funktioner. Importen har derfor ingen RN-sideeffekter.
  - Værtsmatch er eksakt efter normalisering (`…replit.app.evil.test` afvises; testet og mutation fanget).
  - **Staging:** `staging-a` (`fci-staging.replit.app`, uden live-flag) giver `false`, så notitsen vises.
- **`c74a7e7`** `ios.config.usesNonExemptEncryption: false` i `app.json`. Rørt: kun den nøgle.
- **`ae950a2`** `MaxAdContentRating.PG` → `.G`. Rørt: kun den linje (plus doc). `tagForChildDirectedTreatment`/`tagForUnderAgeOfConsent` er uændrede. `adPolicy`-checken består.

## Fund

**R1 – Lav: alkohol-scanningen ser kun strengliteraler**
- **Fil:** `age-rating-content.check.ts:38-45`.
- **Afprøvet:** JSX-tekst som `<Text>Cold beer</Text>` i `StockCard.tsx` giver **PASS**. I dag er der ingen sådan tekst (grep: kun `config.ts`-nøglerne `beer:`).
- **Forslag:** Scan også JSX-tekstnoder, fx tekst mellem `>` og `<`, eller hele kildefilen minus nøgle-identifikatorer.

**R2 – Info: TestFlight af release-binæren skjuler notitsen**
- **Problem:** Den samme binær (produktionsdomæne) skjuler notitsen i TestFlight/App Review og viser samtidig Googles testannoncer (sandbox → `liveAdsApproved` = false). Det er bevidst (F-04: App Review må ikke se "Test ads only").
- **Konsekvens:** En staging- eller TF-build med staging-domæne viser altid notitsen. Kun binæren med produktionsdomæne skjuler den. Det bør ejeren kende.

**R3 – Lav: live-flaget alene gør en build til "produktion"**
- **Problem:** `isProductionBuild('true', 'fci-staging.replit.app')` er `true` (det står i testen).
- **Scenarie:** En staging-build, hvor `EXPO_PUBLIC_ADMOB_LIVE_ADS=true` er sat via EAS-secret/shell, skjuler notitsen, mens den i TF serverer testenheder.
- **Afbødning:** Allerede afbødet for `eas.json`-profiler (`check-test-save-build.mjs:151` forbyder flaget).
- **Forslag:** Lad produktion kræve produktionsværten, eller flag + vært.

**R4 – Lav/info: gamle saves bevarer "beer" i historiske tekster**
- **Problem:** `short.push(x.name.toLowerCase())` skriver varenavnet ind i advarsler og hændelser, som gemmes i rapporter (≤ 12) og hændelseslog. Eksisterende installationer viser "…beer" i gammel historik, indtil den ruller ud. Nye saves og App Review (frisk installation) er ikke berørt.
- **Forslag:** Kun hvis ejeren ønsker det: erstat ved visning. Der må ikke migreres save-data.

**Info**
- `isProductionBuild` ignorerer `__DEV__`. Dev-builds peger på `REPLIT_DEV_DOMAIN` og viser derfor notitsen. OK.

## Mutationer (scratch, rullet tilbage)

7 mutationer i alt.

Fanget (6):
- prefix-værtsmatch;
- notits uden produktionsflag;
- save-nøglen omdøbt;
- 🍺 i en literal;
- `usesNonExemptEncryption: true`;
- rating tilbage til PG.

Ikke fanget (1):
- JSX-tekst "Cold beer" (R1).

## Kørt af mig

- Worktree @ `c74a7e7`, `pnpm install --offline --frozen-lockfile`, `node scripts/run-checks.mjs --skip-shop` (inkl. typecheck): **45 bestået / 0 fejlet / 1 sprunget over** (`capture-office-baseline`). Heriblandt `age-rating-content`, `exportCompliance`, `testAdsNotice` og `league-determinism`.
- @ `ae950a2` (diff mod `c74a7e7` = `ads.ts`, en doc og en ny check): `--only=adContentRating` og `--only=adPolicy` består. Jeg har ikke kørt hele suiten igen.
- Ikke kørt: `expo config --type introspect`, builds, enhed og shop-DB-test.
