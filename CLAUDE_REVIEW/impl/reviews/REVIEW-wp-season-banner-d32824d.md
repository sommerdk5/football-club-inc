# Review af plan/17 A1–A4 (sæsonbanner og passiv-indtægtstekst)

Gren: `claude/wp-season-banner` @ `d32824d`, diff `31c5796..d32824d` (5 commits, 12 filer). Grundlag: plan/17 §0b A1–A4 og den seneste ejerbeslutning i `BESLUTNINGSLOG.md` ("Forbedringer før lancering godkendt", 6.12.2026; A4 med justeringen "nedtones, ikke skjules"). Uafhængig reviewer. Dato: 6.12.2026.

## Verdict: GODKEND MED RETTELSER

Ændringen er ren visning. Motoren, hændelserne og deres rækkefølge, præmier, saves, reklamer, køb og bannerets timer (7000/6000/4800 ms, som pacer læser) er uændrede. Med flag OFF er output og haptik identiske med RC. Testene er reelle: 6 af 8 mutationer fanges. De to, der ikke fanges, er ledningsføring (R2).

### Rettelser

| # | Alvor | Fund | Rettelse |
|---|---|---|---|
| R1 | Skal | **Dynamic Type har intet loft i `SeasonBanner`.** Ingen `Text` har `maxFontSizeMultiplier`. `detail` og `muted` har `numberOfLines={2}`. En normal præmie står *efter* titlen på detail-linjen (`Season N finished: 12th · prize $X · regroup and bounce back`). Ved store AX-størrelser (> ca. 1,6×) kan præmien derfor afkortes med "…". Den er stadig i VoiceOver, men ikke synlig. Det strider mod ejerens krav om, at præmien aldrig skjules. Ved 1,3× passer det (se §5), men kun med lille margin ved nedrykning. | `maxFontSizeMultiplier={HUD_MAX_FONT_SCALE}` (1,3) på alle fire tekster i `SeasonBanner`, eller `useHudFontScale()`, hvis det skal følge `a11y.dynamicType`. Gælder kun flag ON, så RC påvirkes ikke. Alternativt kan præmien stå først på linjen. Lås det med en kildescanning. |
| R2 | Skal | **To ledninger er ikke testet.** (G) GameContext-haptik sat tilbage til RC (`kind === 'promoted' ? 'success' …`), så CHAMPIONS kun får let haptik: `season-banner` **består stadig**. (H) `ui.tsx` sender `undefined` i stedet for `banner.match?.amount` som netto, så præmien aldrig nedtones: **består stadig**. Den rene funktion er testet, men ikke at appen bruger den. | Tilføj to kildescanninger i `season-banner.check.ts`: `const seasonFeel = pick && !combined ? seasonHaptic(pick.kind) : null;` og `seasonBannerView({ … }, banner.match?.amount, money)`. |
| R3 | Ved merge | **Produktionsprofilen (`claude/production-profile` @ `c24eb17`)** merger tekstuelt rent (`git merge-tree`), men to checks bliver røde: `contracts-flags` ("production flags = register minus save.exportInternal, in register order") og `production-profile` ("flags = tf-a set − save.exportInternal + settings.privacyPolicy"). Verificeret på en lokal simuleret merge. | Tilføj `,ui.seasonBanner,shop.passiveIncomeText` sidst i `build.production.env.EXPO_PUBLIC_FCI_FLAGS`. Det er registerrækkefølgen, fordi de to flag står sidst i `KNOWN_FLAGS`. Afprøvet lokalt: `contracts-flags`, `production-profile` og `tfa-profile` er da grønne. Ejeren godkender listen (jf. production-profile-checken). Den merge, der lander sidst, skal bære rettelsen. |
| R4 | Dok | Kravs-ID'erne `A-UX-60–62` og `A-NAV-14` findes ikke i `MASTER-del-A-1.0.md` (heller ikke på `next-integration`). TF-A-guiden `CLAUDE_REVIEW/testflight/30-tf-a-hjemme.md` §4 (tabellen "Hvorfor ON") nævner ikke de to nye flag. | Registrér ID'erne i MASTER (eller i et plan/17-tillæg) og tilføj en række i TF-A-tabellen. |

### Info (ingen handling krævet)

- **I1 – RC-fejl, som flaget retter:** I RC/`SingleBanner` er `fg = c.secondary` på `bg = c.secondary` for kind `season` ("Staying in Division N"). Overskrift, titel og *præmie* står navy på navy, **1,0:1**, så de er reelt usynlige. Kickeren er grøn på navy, 2,98:1. Det er også i RC 1.2.0 (`fci-rc120` ui.tsx:202–203). Med flaget OFF består fejlen (korrekt, OFF = RC). Det er et stærkt argument for at have `ui.seasonBanner` ON i TF-A og produktion: kun så kan spilleren se "hvad klubben har modtaget" i almindelige sæsoner.
- **I2 – Sidste kamps resultat forsvinder fra sæsonbanneret med flaget ON.** RC viser scoreboksen (fx 2–1 WIN) fra `banner.match`. `SeasonBanner` viser i stedet et ikon. Kampen findes stadig i hændelseslisten og under League › Matchday. Det er acceptabelt, men bør nævnes i iPhone-testen.
- **I3 – Reduce Motion** læses med Reanimateds `useReducedMotion()`, som er en værdi fra appstart. Det er samme kilde som `useA11y`, så en ændring midt i en session kræver genstart. Det er konsistent med resten af appen.
- **I4 – Ring-buffer:** `game.events` holder 30 hændelser. Hvis "Season N finished" var skubbet ud af bufferen af mange efterfølgende hændelser i samme batch, falder `pickSeasonEvent` tilbage til RC. Der går intet tabt, og situationen er urealistisk (kræver over 29 hændelser efter sæsonslut).
- **I5 – Flagskift midt i et banner** (serveren slukker): et `champions`-banner tegnes da af `SingleBanner` som "SEASON COMPLETE" i højst 7 s. Det er harmløst.

## 1. Flag OFF = RC

- `pickSeasonEvent(fresh, false)` er RC-udtrykket ordret: nyeste `season`-hændelse og kind ud fra tekstpræfikset. `retired` er altid `[]`. `GameContext` sætter kun `retired` på banneret, når `seasonV2` er sand.
- Haptik OFF: `seasonHaptic(rcKind)` giver success/warning/light præcis som RC's `kind === 'promoted'` / `'relegated'` / ellers. `seasonFeel` er `null` ved `combined` (matchday), og RC-grenen for match/matchday + sejr er uændret. Kombinationerne er gennemgået, og de er ækvivalente.
- `MatchBanner`: med OFF bruges `SingleBanner` (uændret, låst med kildescanning). Den eneste nye ting er et `useFeatureFlag`-hook, der kaldes ubetinget før de tidlige returns, så hook-rækkefølgen er stabil.
- `CashShop`: `passiveText` bruges kun inde i `minutesOn`-grenen. OFF-strengene og a11y-teksten er byte-identiske (testet). Hvis parent `shop.minutesOfIncome` er OFF, betyder barnet intet.
- Intet nyt i engine, saves, `adPolicy`/pacer eller køb (diff-stat: kun `components/`, `context/GameContext.tsx`, `game/shop/incomeEstimate.ts`, kontrakter og checks).

## 2. A1: hændelsesvalg

Motorens rækkefølge (`engine.ts:623–625`): match → "Season N finished: X" → `seasonCareers` ("<navn> retired", også `kind: 'season'`) → nye "Retirement announced"-advarsler.

| Tilfælde | Resultat ON | Vurdering |
|---|---|---|
| Oprykning, nedrykning eller titel + pensioneringer | finished-hændelsen vinder; pensioneringer på den nedtonede linje | Korrekt (testet både syntetisk og med den rigtige motor) |
| To sæsonslut i én opdatering | Nyeste finished og kun *dens* pensioneringer (`e.id > finished.id`) | Korrekt (testet). RC viser også kun den nyeste |
| Save indlæst midt i et banner | `eventId < seen` → reset og return. Det gamle banner udløber på sin timer. Højere `eventId` → batchen fra det indlæste save vises | Samme sti som RC. Banner-objektet er selvstændigt (`retired` ligger i React-state, ikke i save), så intet blandes |
| Navn, der ligner en finished-titel | Regex er forankret (`^…\d+(st\|nd\|rd\|th)$`), så "Season 3 finished: 1st retired" matcher ikke | Korrekt (testet) |
| CHAMPIONS | Kræver 1.-plads **og** "Staying in Division 1." | Korrekt. 2.-plads i Div 1 og 1.-plads med oprykning er ikke titler (testet) |
| Pluralisering af pensioneringslinjen | 1: "Ann retired", 2: "Ann and Bo retired", ≥ 3: "3 players retired" | Korrekt (alle tre testet). Motorens "after 1 senior seasons" kan ikke opstå (pension tidligst ved 33, start 18) og vises ikke længere med ON |

## 3. A4: 1 %-reglen

- `prizeIsSmall` giver kun `true`, når `0 < prize < 0,01 × net` og nettoen er endelig og > 0. **Netto ≤ 0, NaN eller manglende → aldrig nedtonet** (præmien står på den normale linje). Præmie 0 vises ikke (som RC).
- **Altid synlig:** når den er nedtonet, står præmien *først* på den nedtonede linje ("Prize $10,000 · 3 players retired") og ikke på detail-linjen. Mutationen "skjul lille præmie" fanges.
- **Altid i VoiceOver:** `a11y` indeholder `prize $X`, når beløbet er > 0, uanset nedtoning. Den bruges både som `accessibilityLabel` og i `useAnnounce`.
- **En stor præmie nedtones aldrig:** reglen er relativ, så alt ≥ 1 % af sidste kamps netto står normalt. Et Div 1-mesterskab ($10K mod ca. 1,1 mio.) nedtones som tilsigtet.
- Forbehold: synligheden ved ekstrem Dynamic Type, se R1.

## 4. Reduce Motion

Med OS-indstillingen ON: `FadeIn`/`FadeOut` på 120 ms (`REDUCED_FADE_MS`), ingen `springify`, og ikonet starter i 1,0 uden `withSpring`. Indstillingen respekteres også, selvom `a11y.reduceMotion` er OFF (strengere end RC, kun med flaget ON). Testen fastslår, at der kun er de to beskyttede springs. Mutationen "ignorér calm" fanges. Haptik er ikke bevægelse og er uændret.

## 5. Tilgængelighed

**Kontrast** (WCAG, alfa-blandet på bannerets baggrund, lyst tema; appen har intet mørkt tema):

| Banner | Baggrund | Nedtonet linje (fg 0,7) | Detail (0,85) | Kicker |
|---|---|---|---|---|
| CHAMPIONS | navy #14213D | creme → **8,05:1** | 11,25:1 | guld 9,73:1 (også overskrift) |
| PROMOTED | guld #F4C430 | navy → **4,79:1** | 7,08:1 | navy 9,73:1 |
| SEASON OVER | kridt #FFFBF0 | navy → **5,90:1** | 9,75:1 | mutedForeground 6,07:1 |
| SEASON COMPLETE | navy | creme → **8,05:1** | 11,25:1 | guld 9,73:1 |

Alle tekster er ≥ 4,5:1 (12 pt er ikke "stor tekst"). Guld/navy er tættest på grænsen med 4,79:1, så opaciteten må ikke sænkes under 0,7. Til sammenligning har RC "SEASON COMPLETE" 1,0:1 (I1).

**Dynamic Type ved 1,3×, 320 pt** (bannerbredde 296, tekstspalte ≈ 198 pt ved stort ikon, ≈ 208 pt ved lille): kicker 1 linje, overskrift 27 pt 2 linjer, detail 15,6 pt 2 linjer, nedtonet linje 2 linjer. Det giver 4 tekstblokke og op til 7 linjer, ca. 195 pt høje (RC ca. 110 pt). Det passer og kan lukkes med et tryk. Ved nedrykning fylder detail-linjen ca. 2,8 linjer og afkortes efter præmien ("… · prize $800 · regroup and bo…"), så præmien er synlig. Over 1,3× er der intet loft → R1.

## 6. A3-tekst ved 320 pt

Den længste reelle linje (største pakke, gulvsats 4,45/min): `≈ 340 min of passive income at minimum rate · ≈ $1,513`, 53 tegn. Det giver ca. 3 linjer i pakkespalten (≈ 23 tegn pr. linje). `Muted` afkorter ikke, så intet skjules, men rækken bliver høj, og "at minimum rate" og "passive" konkurrerer. **Anbefaling (valgfri, ikke ændret):** `≈ 340 min at min. passive rate · ≈ $1,513` (40 tegn, 2 linjer), uden gulv `≈ 340 min of passive income · ≈ $X`. a11y-teksten kan forblive lang. Ingen blokering.

## 7. Flagregister, build-policy, eas.json og kontrakttabel

Konsistent: begge flag findes i `flagRegistry.ts` (default OFF, `serverMayDisable: true`, TF2), i `KNOWN_FLAGS` i samme rækkefølge, med afhængigheden `shop.passiveIncomeText → shop.minutesOfIncome` i både register og `FLAG_DEPENDENCIES`, sidst på `tf-a`-listen (= register − `settings.privacyPolicy`) og i kontrakttabellen `wp04-config-api.md`. `contracts-flags`-checken (605 assertions) er grøn. Produktionsprofilen: se R3. Bemærk desuden: `tf-a` står stadig på build 8. Hvis build 8 allerede er bygget og uploadet uden disse flag, skal næste TF-build have nyt nummer (hører til TF-A-planen).

## 8. `wp06-hooks.check.ts`

Den ændrede linje fastholder nu den nye kaldsform `packIncomeEstimate(game, pack.identifier, { passive: passiveText })`. Den kræver stadig `minutesOn && game ?` og `useFeatureFlag('shop.minutesOfIncome')`. Forventningen er strengere end før, ikke svækket: hele udtrykket skal matche ordret. De to øvrige assertions (RC-linjen ved OFF, `est` bruges aldrig i købsstien, nøjagtigt 5 forekomster) er uændrede og grønne.

## 9. Mutationer (kørt lokalt i en midlertidig worktree, alle rullet tilbage)

| # | Mutation | Resultat |
|---|---|---|
| A | `GameContext`: `pickSeasonEvent(fresh, false)` (altid RC) | **Fanget** (`season-banner`) |
| B | `pickSeasonEvent`: `finished = newest` (RC-fejlen) | **Fanget** ("promotion + retirement: kind") |
| C | Lille præmie fjernet fra den nedtonede linje | **Fanget** ("small prize still shown") |
| D | CHAMPIONS-haptik = light | **Fanget** |
| E | Reduce Motion ignoreret | **Fanget** |
| F | A3-tekst tilbage til "of income" | **Fanget** (`shop-income`) |
| G | GameContext-haptik tilbage til RC-ledning | **Ikke fanget** → R2 |
| H | `ui.tsx` sender ingen netto (aldrig nedtonet) | **Ikke fanget** → R2 |

## Kørt af mig

- `node scripts/run-checks.mjs --skip-shop` @ `d32824d`: **73 bestået / 0 fejlet / 1 sprunget over** (`capture-office-baseline`, som er designet til ikke at køre), inklusive typecheck. 1 PENDING (A-SAV-22, afventer TF1). Køretid 4 min 33 s.
- `--only=typecheck:checks`: **bestået** (9 allowlistede RC-fejl, uændret).
- Simuleret merge `d32824d` + `c24eb17` (lokalt, ingen ref): `contracts-flags` og `production-profile` **røde**, `tfa-profile` grøn. Med de to flag tilføjet produktionslisten er alle tre grønne.
- 8 mutationer (tabellen ovenfor).
- Skærmbillede via Expo web export: **ikke forsøgt**. Banneret kræver en bestemt spiltilstand ved sæsonslut, og det ville ikke kunne nås inden for de ca. 15 minutter. Kontrast og layout er beregnet (ovenfor) og skal bekræftes på iPhone (SE 320 pt, 1,3× og AX-størrelse, Reduce Motion til og fra).
