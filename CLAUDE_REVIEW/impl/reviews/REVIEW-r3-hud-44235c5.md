# Review: claude/r3-hud @ 44235c5 (runde 3, spor A1: F3, TF-A-03/04/05)

Uafhængig reviewer, 6.12.2026. Diff `86b2565..44235c5` (23 filer, +453/−40). Flag: `ui.hudUnified`, `ui.statusBarLight`.
Grundlag: `runde3/00-FAELLES-BRIEF.md`, BESLUTNINGSLOG "Masterbestilling runde 3" (F3, TF-A-01..06), `tfa-observationer.md` punkt 3–5.

**Dom: GODKEND MED RETTELSER.** Ingen blokerende fejl. Én test-rettelse (R1) bør laves før merge; R2–R4 er små.

Status: Implementeret · Automatisk testet · Uafhængigt gennemgået. **Ikke** testet på fysisk iPhone (statusbar og iOS 26 native tabs kan ikke ses på web).

## Tests jeg faktisk kørte

| Test | Resultat |
|---|---|
| Fuld suite `node scripts/run-checks.mjs --skip-shop` på 44235c5 (egen worktree, ren `pnpm install --frozen-lockfile`) | **79 passed, 0 failed, 1 skipped** (capture-office-baseline, som altid); typecheck og typecheck:checks PASS; 1 PENDING (TF1-orakel, som før) |
| `--only=hud-unified` | PASS, 491 assertions |
| Mutationstest, 7 mutationer (se nedenfor) | 6 dræbt, **1 overlever** (R1) |
| Web-export (`expo export --platform web`, `_layout.web.tsx` midlertidigt fjernet, kun lokalt) × 5: r3 tf-a-flag (ON), r3 tf-a uden de 2 nye flag, r3 alle OFF, base 86b2565 tf-a uden de 2 nye, base alle OFF | Playwright/Chromium (`/opt/pw-browsers/chromium`), fixture `mid-10h`, fast ur, 5 tabs × 320/390/430 (+375×667 for Club) |
| OFF-identitet: DOM-layoutdiff (tag, testID, box, tekst med cifre maskeret) base ↔ r3, 5 tabs × 320/390, både "tf-a uden nye flag" og "alle OFF" | Eneste forskelle: ny `testID="hud-quick"` og bredden på ét cash-ciffer (tick). **Layout identisk.** |
| OFF-identitet: pixeldiff samme par (30 billeder pr. par) | Kun forskelle i tidsafhængige felter (cash-ciffer, timer-ring, kortanimation); støjniveauet er målt med base ↔ base |
| `git merge-tree` 44235c5 mod integration b37ec03 (read-only) | Kun de forventede flag-tabel-konflikter (eas.json, flagRegistry, flagBuildPolicy, wp04-tabellen). Kodefiler auto-merger; ingen nye `<Modal>` fra D |

## 1. Flag OFF = som i dag

- `rcBottomSpace` giver præcis den gamle formel: base `(web ? 84 : inset+56)+12`, scroll `base+40`, docked `24`, dock `base`. `kind`/`measured` ignoreres, når flaget er OFF.
- `hudRows(variant, false, …)` → `shell` er `compact` præcis når `variant === 'compact'`, ellers `rc`. Header-grenen, `netText`-betingelsen og headerFit-varianten (`'club'`/`'compact'`) er derfor uændrede. `headerFit.identityRoom`/`fitIn` med `'club'`/`'compact'` er uændret.
- QuickChips-splittet: chips rendres som fragment i samme forælder (`View gap 8, marginTop 10`) som før, så træet er det samme. Den eneste forskel er `testID="hud-quick"`, og `style={undefined}` påvirker ikke layoutet. `Hud` vælger nu kun `net`. Teksten er den samme, og der er færre re-renders.
- De nye hooks (`useFeatureFlag('ui.hudUnified')`, 2 × `useContext`, `usePathname` én gang) kaldes ubetinget, så hook-rækkefølgen er stabil.
- `SurfaceStatusBar` returnerer `null` med flaget OFF, så der findes ingen StatusBar nogen steder (RC).
- Bekræftet i render (DOM-diff ovenfor).

## 2. HUD-konsistens (flag ON, målt i web-export, pt)

| Bredde | Cash/Shop (`hud-shop`) | Net/min (`hud-net`) | Matchday-strip (`hud-league`) | Club: quick-række |
|---|---|---|---|---|
| 320 | 219,78 | 227,107 | 14,134 · 292×30 | 14,172 |
| 390 | 289,73 | 297,102 | 14,125 · 362×30 | 14,163 |
| 430 | 329,73 | 337,102 | 14,125 · 402×30 | 14,163 |

- **Identisk på alle 5 tabs** ved hver bredde. Quick actions ligger kun på Club og under de fælles rækker.
- Til sammenligning (flaget OFF, ui.hudV2): Club har pillen ved x=166, de andre tabs har ringen ved x=185, og cash-linjen ligger 3–30 pt forskudt (produktreview issue 4). F3 er løst.
- Ved 320 er identiteten stablet (2 linjer) på alle tabs ens.

**Al information er bevaret:**
- net/min under cash (`NetLine`, mint/rose);
- timer og progress i stripen (`MatchdayPill`);
- walkover-advarslen ⚠ (`warn` i `MatchdayPill`);
- `nav.shopFromBalance` (`HeaderCash` → `ShopFromBalance` med "+");
- gear (`nav.tabsV2`);
- sæson- og kampbanneret, som bruger samme mekanisme (`bannerBottom(bottom, …)`). Basen er nu bar+12 (classic/native 95, web 96), mod RC 102/96. Banneret ligger stadig over tab-baren.

Ikke-Club-headeren bliver 29 pt højere ved 390 (138 → 167), fordi stripen er en hel række. Det opvejes af 35 pt mindre bundpadding (142 → 107). Club-headeren er uændret (219 mod ca. 221).

## 3. Safe areas

**`bottomSpace()`:**
- *Classic:* bruger den målte `BottomTabBarHeightContext`. Jeg har verificeret i `node_modules`, at `expo-router/tabs` re-eksporterer samme context-instans, som `Tabs` bruger (`build/react-navigation/bottom-tabs`). Værdien 0 (ved anden tabBarPosition) og `undefined` falder tilbage til `home+49` (web 84). Tab-baren er `position: 'absolute'`, så skærmen ligger under den, og clearance = barens højde er korrekt.
- *Native (iOS 26):* `max(inset, home+49)` dækker begge UIKit-tilfælde: inset med eller uden baren. **Ikke målt på device.** Er liquid-glass-baren højere end 49+home, *og* rapporterer UIKit den ikke i tabbens inset, kan sidste række/dock komme op til forskellen ind under baren. Det skal tjekkes på iOS 26 (se R4).
- *Uden for tabs:* `TabBarKindContext` har default `'none'`. Provideren omslutter kun `TabLayout`, og stack-skærme er søskende i root-Stack. `BottomTabBarHeightContext` er `undefined` der og bliver ignoreret, fordi `kind` er `'none'`. Det er sikkert.

**Hvem bruger `Screen`, og hvor er sidste række?**
- `Screen` bruges af Club, Squad, League, Business, More/History-tab og `/history`.
- Settings, Grounds-fuldskærm og team-sider bruger ikke `Screen`, så deres bundafstand er uændret: `insets.bottom+40` og `+8`.
- **Målt, sidste række → tab-barens top**, ON, alle 3 bredder:
  - Squad (lang, 9457 px), League (kort), Business og History-tab: **25 pt** fri.
  - Club-dock: knapperne slutter **≈ 9 pt** over baren (RC ca. 19). TF-A-04 er løst.
- OFF giver 53 pt (web).
- Intet ligger skjult bag baren. 142 → 107 på iOS betyder stadig 24 pt fri over en 83 pt bar.
- `/history` (stack, `kind 'none'`): `inset+24` = 58. Det er korrekt, fordi der ikke er nogen bar.
- Ved 375×667 giver ON Club 4 pt mere kortplads end OFF. Ved 320×568 er Club-kortet kun ca. 180 pt højt (header 228 + dock 162). Det er acceptabelt og bedre end OFF.

## 4. Statusbar

- **Mapningen er korrekt:** light over navy header/side, over dimmede modaler og over pageSheet (sort baggrund bag kortet); dark over den creme ErrorFallback. Checken regner kontrasten.
- **Mekanik:** expo-status-bar 58 renderer React Natives `StatusBar` (props-stack: sidst mountede vinder, unmount genskaber den forrige). Modaler unmountes ved `visible=false`, så stilen genskabes, når de lukker. Rækkefølgen betyder i praksis kun noget for ErrorFallback, da alle andre er `light`.
- **Plist:** Expo's standard-Info.plist har `UIViewControllerBasedStatusBarAppearance: false` (`@expo/config-plugins` withIosBaseMods). Den globale stil virker derfor uden ny native ændring.
- **ErrorBoundary:** root-`SurfaceStatusBar` ligger *inde i* boundary'en. Ved fejl unmountes den, og ErrorFallback mounter `creamPage` (dark). Ved reset genmountes light. Det er korrekt, og placeringen er låst af checken (mutation M5 dræbt).
- **Dækning:** alle 6 produkt-modaler (`<Modal>` i app/ og components/) har deres egen `SurfaceStatusBar` som første barn. Kun ErrorFallbacks `__DEV__`-modal er undtaget, med rette.
- **Bemærkning (R3):** `SCREEN_SURFACES` kalder `/history` "navyHeader". Ruten har dog ingen `Stack.Screen`-options og viser derfor root-Stackens standardheader (lys systemflade) over den navy HUD. Ruten kan kun nås med `nav.tabsV2` OFF + `history.hub` ON, hvilket ikke er en leveret profil, men kan opstå ved server-kill af tabsV2. Så bliver det hvid tekst på lys header. Det samme gælder `+not-found` (kun teoretisk).

## 5. Indgreb i andre spors filer

- **Alle er minimale:** én import plus én linje pr. modal.
  - `app/(tabs)/index.tsx` (B): +2.
  - `CashShop.tsx` (C1): +2.
  - `components/club/ClubScreenV2.tsx` og `StageSheet.tsx` (D): +2 hver.
  - `GroundUpgrade.tsx` (D): +3, to modaler. Den 2. linje er indrykket med 6 i stedet for 4, kosmetisk (R2).
  - `ErrorFallback.tsx`: +2.
- Ingen logik er ændret.
- Flag-filerne (registry, policy, eas.json tf-a + production sidst, WP04-tabellen) er registreret efter briefen.

## 6. Ændrede regex-checks

Ingen er svækket.

- **club-dock:** den gamle literal-regex er erstattet af en wiring-regex (`space.scrollDocked/space.scroll`, `bottom = space.base`, `paddingBottom: space.dock`) plus en *funktionel* OFF = RC-test over web × inset {0, 20, 34}. Det er strengere end før (mutation M4 dræbt her).
- **header-fit:** `unified` er tilføjet i `fitOn`. Resten er uændret.
- **wp06b-design:** regexen følger den nye `pathname`/`hudRows`-kæde. Der er tilføjet en assertion om, at `hudRows` OFF er lig de gamle rækker. RC-grenen med `<Hud />` er stadig låst.
- **wp18-a11y:** `useHudFontScale`-tælleren går fra 6 til 7, fordi QuickChips er splittet ud. `maxFontSizeMultiplier={scale}` er stadig 13, så ingen HUD-tekst har mistet sit loft.

## 7. Mutationstest

| # | Mutation | Resultat |
|---|---|---|
| M1 | `dock: clear + 20` | dræbt (hud-unified) |
| M2 | quick actions på alle tabs | dræbt (hud-unified) |
| M3 | StageSheet uden `SurfaceStatusBar` | dræbt (hud-unified) |
| M4 | RC-scroll `base+30` (OFF-regression) | dræbt (hud-unified **og** club-dock) |
| M5 | root-statusbar uden for ErrorBoundary | dræbt (hud-unified) |
| M6 | unified-stripen fjernet | dræbt (hud-unified) |
| M7 | `<QuickChips />` fjernet fra RC-`Hud` (OFF-regression: RC mister quick actions) | **overlever** alle 9 checks, der læser ui.tsx, og typecheck |

## Rettelser

- **R1 (bør, før merge):** lås OFF-stien for quick actions. Tilføj fx i hud-unified eller wp06b en assertion om, at `function Hud()` indeholder `<QuickChips />`, eller at RC-grenen rendrer den. Det dræber M7.
- **R2 (kosmetisk):** indrykningen af 2. `<SurfaceStatusBar …>` i `GroundUpgrade.tsx:79`.
- **R3 (lille):** ret `SCREEN_SURFACES['History route (/history)']`, eller giv `/history` navy header-options (`headerShown:false` eller navy `headerStyle`, som Settings). Alternativt dokumentér, at kombinationen ikke leveres.
- **R4 (device, før TF-B-godkendelse):** på iPhone med iOS 26 (native tabs) og med iOS ≤ 18 (classic): mål sidste række på Squad/League og dock-afstanden på Club. Tjek statusbaren på alle tabs, i onboarding-sheet, købsreview, upgrade-modal og Grounds-fuldskærm.

**Efter integration:** D (stadion) er allerede merget i integration. Efter A1-merge skal hud-unified, club-dock og et visuelt Club-tjek køres igen med `club.stadiumGoal`-kortet.

## Visuel vurdering

Billederne ligger i `r3-hud-billeder/` (web; top-inset 67 er web-emulering):

| Fil | Indhold |
|---|---|
| 01 | Squad 390, før (ring) og efter (strip) |
| 02 | Club 390, før og efter, med dock |
| 03 | League og Business 390: samme HUD |
| 04 | Club og History 320: stablet navn |
| 05 | League 430 |
| 06 | Scroll-slut på Squad 390 og Business 320 |

HUD'en er nu én rolig, professionel struktur: identitet til venstre, økonomi øverst til højre og matchday som fuld bredde række 2. Elementerne står stille ved tab-skift.

Docken sidder tæt og korrekt over baren, og den tomme creme-stribe fra TF-A er væk. Stripen er mere læsbar end ringen.

**Uden for A1's scope:** League-heroen har sin egen timer-ring ud over HUD-stripen (dobbelt information, A2's område). Segmentlabels afkortes stadig (TF-A-06, A2).
