# Uafhængig review – `claude/r3-shop-settings` @ `89f1fd2` (spor C1: F5 butik, F7 support)

**Diff:** `86b2565..89f1fd2` (4 commits). **Reviewer:** uafhængig agent, egne worktrees (`/home/user/fci-rev-r3c1`, `/home/user/fci-rev-r3c1-mut`), detached på `89f1fd2`.
**Grundlag:** `CLAUDE_REVIEW/impl/runde3/00-FAELLES-BRIEF.md`, BESLUTNINGSLOG (`claude/next-gen-design`) "Masterbestilling runde 3" og "F7 supportmail ændret".
**Status:** Implementeret · Automatisk testet · **Uafhængigt gennemgået** (dette dokument). Ikke testet på fysisk iPhone. Ikke godkendt af ejeren.

## Dom: **GODKEND MED RETTELSER**

Købsstierne er urørte, og det har jeg selv verificeret. "Best value"-reglen er ærlig, og F7 er korrekt. Inden grenen integreres, skal R0–R3 rettes. R4 er lille.

### Rettelser (skal)
- **R0 – Den fulde suite er rød: `check:wp06-hooks` FAIL** (`game/wp06-hooks.check.ts:83`, "estimate is shown, never fed into a purchase path").
  - **Årsag:** checket kræver præcis 5 forekomster af `\best\b` i `CashShop.tsx`, men grenen har 9. De nye forekomster er `contents={est ? …}` og `contentsA11y={est?.a11y}`, plus kommentarer, der indeholder ordet "best value".
  - **Vurdering:** det er ikke en købsregression. Ingen `est.cashAmount`/`rewardMinutes`/`referenceRate` bruges.
  - **Ret det sådan:**
    - Opdatér checket, så det tæller uden kommentarer og med det nye antal.
    - Behold forbuddet mod `est.(cashAmount|rewardMinutes|referenceRate)`, så checket ikke svækkes.
    - Bekræft med `--only=wp06-hooks` og én fuld `--skip-shop`.
  - **Ejerskab:** `wp06-hooks` er en anden WP's check. Nævn ændringen i rapporten.
- **R1 – Kortlayout ved 320 pt / Dynamic Type 1,3× (beregnet, ikke set på enhed).** I `ShopPackCard` har højrekolonnen (pris i 17 pt bold og Review-knap) hverken `maxWidth` eller `flexShrink`. Midterkolonnen har `flex: 1` og får kun resten. Ved 320 pt bredde er der til midterkolonnen og højrekolonnen tilsammen ≈ 172 pt (320 − 28 skærm − 30 kort − 24 padding − 4 kant − 40 ikon − 24 mellemrum). Bredderne er målt med Inter_700Bold:
  - "179,00 kr." fylder 81 pt ved 1,0× og 106 pt ved 1,3×.
  - "Price unavailable" fylder 142/185 pt. Den tekst vises, mens butikken loader eller mangler en pris.
  - Knappen "Checking receipt…" fylder 121/158 pt plus 24 pt padding.

  Navnet ("Empire Investment" er 135 pt ved 1,0×) deler sin række med SizeBars (33 pt + 8 pt gap). Det får derfor ≈ 25 pt i DKK ved 1,3× og ≈ 0 pt i tilstanden "Price unavailable". Resultatet er brud midt i ordet eller et kollapset navn. Selv ved 375 pt og 1,0× knækker "Investment" i tilstanden "Price unavailable".

  Ret det med en maksimal bredde på højrekolonnen (fx `maxWidth: '45%'`) og/eller ved at stable pris og knap under navnet ved smal bredde eller stor fontScale. Overvej en kortere tekst end "Price unavailable" i kortet; RC-teksten bevares i OFF. Verificér i en simulator med iPhone SE og Display Zoom (320 pt) ved 1,3×.
- **R2 – VoiceOver: kortets label mangler prisen.** Det samlede label er `navn[, best value…]. indhold`. Prisen er et separat element, og Review-knappen læses kun som "Review", uden pakkenavn og pris. Ejerens krav (label med pris og indhold) er derfor ikke opfyldt.
  - Læg `price ?? 'price unavailable'` ind i kortets `accessibilityLabel`. Gør det i `ShopPackCard`, ikke i `Btn`, så OFF og købsknappen er uændrede.
  - Skjul badge-teksten "BEST VALUE" for VoiceOver. Den står uden for den accessible gruppe, og labelet siger allerede "best value", så den læses i dag to gange.
- **R3 – shop-cards-checket har huller.** Det fangede 5 af mine 8 mutationer, men ikke disse 3 (alle kun i ON):
  1. Sponsor message-indholdet (`{sponsorBody}`) fjernet fra Sponsor-kortet.
  2. `pausedNote` fjernet ("Cash packs are available only in …").
  3. `readOnlyNote` fjernet ("Live purchases are paused. Existing App Store purchases can still be restored.").

  Årsagen er to ting. Tjekket "every RC shop text is still reachable" kører kun på scenariet `tfbShop/restore`, og `SponsorMessage` er en host uden strenge. Desuden har harnessen ingen scenarier med `apple_live`/`apple_read_only`, fordi `getAppleStoreEnvironment` altid er `sandbox`. Ret det sådan:
  - Kør tekst-reachability for alle scenarier, inklusive `webhookPaused` og `initError`.
  - Assert, at `SponsorMessage` findes i ON.
  - Tilføj scenarier med `getAppleStoreEnvironment: 'production'`, med `appleProductionPurchasesEnabled` true og false. De er netop den App Store-sti, Apple tester.

### Rettelse (bør)
- **R4 – Testpriserne er ikke de rigtige.** USD-fixturen ($0.99/1.99/4.99/9.99/19.99) og DKK-fixturen (7/15/35/75/1.149 kr.) svarer ikke til den fastlagte prisstige.
  - Tilføj den rigtige DKK-stige 9/19/39/79/179 som et fast case, der asserter `null`.
  - Skriv i kommentaren, at USD-casen er hypotetisk.

  Ellers viser testen "Empire = best value" ved priser, appen ikke har.

## 1. Købsstier (verificeret selv)
- **Koden:** `reviewButton`, `adReviewButton`, `restoreButton`, `confirmModal` og `purchase`/`restorePurchases`/`reviewCashPack` er de samme elementer og handlers i ON og OFF, bare placeret forskelligt. Der er ingen nye kald til shopApi eller RevenueCat. `useFeatureFlag('shop.cardsV2')` kaldes ubetinget sammen med de øvrige hooks, så hook-rækkefølgen er stabil. `bestValuePackId` er ren visning. `ShopCards.tsx` og `bestValue.ts` importerer hverken shopApi eller purchases.
- **OFF = RC:** Jeg regenererede `game/fixtures/shop-cards-rc.json` selv fra `86b2565:components/CashShop.tsx` med den dokumenterede kommando. Resultatet er byte-identisk med den committede fixture, så OFF sammenlignes reelt mod RC.
- **Priser:** De vises som rå store-strenge. `Btn raw` er bevaret på Review og Confirm, `ShopCards` bruger aldrig `sig4Text`/`money`, og `ad-removal-price` er rå.
- **Tilgængelighed af funktioner:** Remove Ads, Sponsor message, annoncesamtykke (via `SponsorMessage`, uændret) og Restore Purchases er alle synlige i ON. Restore ligger i Remove Ads-kortet uden for vilkårssektionen.
- **Mine mutationer** (kørt med `--only=shop-cards` i en separat worktree og rullet tilbage):

  | Mutation (ON) | Resultat |
  |---|---|
  | M1 køber en anden pakke (`purchasePackage`) | fanget (ON≠OFF-log) |
  | M2 pris omformateret (`,00` fjernet) | fanget (rå pris) |
  | M5 Restore kun inde i den sammenfoldede vilkårssektion | fanget (knap ikke fundet) |
  | M6 best value efter pakkestørrelse i stedet for pris | fanget |
  | M8 Confirm-label med omskrevet pris (`$`→`US$`) | fanget |
  | M3 Sponsor message-indhold fjernet | **ikke fanget** |
  | M4 pausedNote fjernet | **ikke fanget** |
  | M7 readOnlyNote fjernet | **ikke fanget** |

  Købs- og prisregressioner fanges altså. Fjernede informationstekster og fjernet sponsorindhold fanges ikke (R3).

## 2. "Best value"
- Reglen bruger rigtige værdier: club cash fra `calculateCashShopReward` divideret med den viste store-pris. Den viste streng skal stemme med `product.price`, alle priser skal være i én valuta, og føringen skal være mindst 5 %. Ellers vises intet badge. Ved manglende pris, manglende cash, blandede valutaer eller én pakke vises heller intet badge.
- **Med de rigtige DKK-priser** (9/19/39/79/179) og gulvraten 4,45 er cash 53/134/312/668/1.513. Det giver cash pr. krone på 5,89/7,05/8,00/**8,456**/**8,453**. Elite og Empire står reelt lige: Empire er 0,04 % *dårligere*. Resultatet er **intet badge**, og det er korrekt. Rangordenen er den samme ved raterne 37,3, 1.234,5 og 98.765.
- Ved realistiske USD/EUR-stiger (≈ 1.29/2.99/5.99/10.99–11.99/24.99–26.99) vises heller intet badge. Badgen er kun synlig i et storefront, hvor én pakke reelt fører med 5 % eller mere.
- Den er ikke vildledende. Den er heller ingen rabat og intet tidspres, og forklaringen står i vilkårssektionen. **Til ejeren:** Med dagens pakker og priser vil "Best value" i praksis næsten aldrig blive vist. Skal den vises, kræver det en ændring af økonomien (06-monetization M4), og det er ikke tilladt i denne runde.
- En lille note: badgen kan vises på en pakke i tilstanden "Paused" (read-only). Det er harmløst.

## 3. Apple-review
- **Restore:** synlig i alle butikstilstande i ON.
- **"Purchase info and terms":** én tryk-flade på 44 pt, foldet sammen som standard. Ingen tekst er fjernet, hvilket checket verificerer for restore-scenariet.
- **Info uden for den foldede sektion:** "one-time" står fortsat i Remove Ads-kickeren, og bekræftelsesarket viser stadig pris og live/sandbox-tekst.
- **Juridiske links:** Butikken har ingen EULA- eller privatlivslink, men det havde RC heller ikke. Det kræves ikke for consumables/non-consumables. Privacy policy ligger i Settings (`settings.privacyPolicy`, kun på produktionslisten; det er eksisterende adfærd).
- **Dark patterns:** ingen fundet – ingen timer, ingen rabat, ingen forvalgt pakke. Mit tekstfilter på alle renderede strenge er grønt.

## 4. F7 Support
- **mailto:** `mailto:kontakt@as-studio.dk?subject=Football%20Club%20Inc.%20%E2%80%93%20Support`. Tankestregen er korrekt UTF-8-kodet, og strengen round-tripper. Der er ingen body, cc/bcc eller vedhæftning, og Settings læser ingen data fra save, klub eller enhed. Adressen findes ét sted (`supportContact.js`) og passer til ejerbeslutningen.
- **Version:** læses fra `Constants.expoConfig.version` og build fra `Constants.platform.ios.buildNumber` (CFBundleVersion) med fallback. Intet er hardcodet. Typen findes i den installerede expo-constants 58.
- **Produktionsspærre** – offline `npx expo config --type introspect` med hver profils env fra `eas.json` og `EAS_BUILD_PROFILE`:

  | Profil | Som committet | `SUPPORT_EMAIL_VERIFIED=false` | Anden adresse |
  |---|---|---|---|
  | staging-a | OK (1.2.0/7) | OK | – |
  | tf-a | OK (2.0.0/9) | OK | OK |
  | production | OK (2.0.0/10) | **afvist** `[support contact guard]` | **afvist** |

  Spærren rammer altså kun production. Den udløses kun af `EAS_BUILD_PROFILE=production`; lokale release-builds uden EAS spærres ikke, og det er dokumenteret.

## 5. `more.tsx`
To linjer: en valgfri prop `beforeDanger` og `{beforeDanger}` før Danger zone. Fanen More kalder `MoreScreen` uden proppen, og `{undefined}` renderer intet. Med intet sendt med er skærmen derfor identisk. Settings sender kun kortet, når `settings.support` er slået til.

## 6. Tilgængelighed
- **VoiceOver:** se R2. Ikonerne og SizeBars er korrekt skjult.
- **Tryk-flader:** vilkårs-toggle har `minHeight` på 44 pt. Review-knapperne er de uændrede RC-`Btn small` med hitSlop (≈ 46 pt). Contact Support er en normal `Btn`.
- **Kontrast (lyst tema):**
  - Badge #14213D på #F4C430: 9,7:1.
  - Kicker #1B7A43 på kort: 5,2:1.
  - Muted tekst: 6,1:1.
  - Guldkanten på best value-kortet er 1,6:1. Den er ikke-tekst, og informationen bæres af badgen.
- **Dynamic Type:** teksterne har `maxFontSizeMultiplier` 1,3, men layoutet ved 320 pt holder ikke (R1).

## Tests faktisk kørt (reviewer)
- Fuld `node scripts/run-checks.mjs --skip-shop` på `89f1fd2` (ren worktree, `EXPO_PUBLIC_FCI_FLAGS` unset): **79 passed, 1 failed (`check:wp06-hooks`, R0), 1 skipped** (`capture-office-baseline`, som skippes efter design). Typecheck og typecheck:checks er PASS, `shop-cards` og `support-version` er PASS, og der er 1 PENDING (A-SAV-22, afventer TF1).
- `--only=shop-cards`: PASS (187 assertions), plus 8 mutationer (5 fanget, 3 ikke) og fixture-regenerering fra RC (identisk).
- **shop-integration med `--require-db`** mod en isoleret lokal Postgres 16 (egen klynge på 127.0.0.1:55491, database `heliumdb`, skema via `lib/db` `drizzle-kit push`): **PASS, 28/28**.
- `npx expo config --type introspect` offline for staging-a, tf-a og production, plus de negative varianter ovenfor.
- Beregning af best value med den rigtige `bestValuePackId` og rigtige `calculateCashShopReward` for DKK og USD/EUR ved fire rater.
- **Ikke verificeret:** fysisk iPhone, rigtig VoiceOver-gennemgang, rendering ved 320 pt (R1 er beregnet ud fra fontmål) og RevenueCat/StoreKit live.
