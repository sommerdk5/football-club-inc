# Uafhængig review – runde 3 spor B (`claude/r3-onboarding` @ `5cc6e02`)

**Verdict: GODKEND MED RETTELSER** (R1–R2 før TF-B-build; R3–R5 polish/dok.).
Status efter denne review: Implementeret · Automatisk testet · **Uafhængigt gennemgået**. Ikke testet på fysisk iPhone, ikke endeligt godkendt af ejeren.

Gennemgået: diff `5e3e8c7..5cc6e02` (16 filer, +1109/−47), commits a877f78, bdfc01b, 0c659e9, c40c1db, merge 5077766 og 5cc6e02. `git show --remerge-diff 5077766` er tom: mergen er konfliktfri og uden skjulte ændringer. Læst: fælles brief runde 3, Masterbestilling runde 3 (F1, F2) i BESLUTNINGSLOG og sporets rapport `f1-foerste-time.md`.

## Tests jeg selv har kørt
| Test | Resultat |
|---|---|
| Fuld `node scripts/run-checks.mjs --skip-shop` (egen worktree @ 5cc6e02, inkl. typecheck) | **80 passed, 0 failed, 1 skipped** (capture-office-baseline, som tilsigtet), 1 PENDING (save-roundtrip, venter på TF1). EXIT 0. De to tidligere fejl er dermed løst. |
| `--only=onboarding-road` / `--only=matchday-banner` | PASS (544 assertions / PASS) |
| Differentialkørsel flag OFF vs ON (`EXPO_PUBLIC_FCI_FLAGS=onboarding.roadFirst,ui.matchdayBanner`), 5 seeds × 3 t motor sekund for sekund, samme handlingsfølge (next-goal-CTA + dock) | **Identisk motorstate**: SHA-256 af hele `Game` er ens for alle 5 seeds |
| Prisparitet i samme kørsel: kontantfradrag fra `act()` mod den pris, kortet viser | 1092 handlinger, **0 afvigelser** |
| "Make room" mod motorens HUD-chip `suggestions().cap` (nøgle og pris) | 1411 tilstande ved fuld trup, **0 afvigelser** |
| Mutationstest: 5 mod onboarding-road, 5 mod matchday-banner | 9/10 dræbt, 1 overlevede (se R1) |
| Visuel kontrol: `expo export --platform web` (tf-a-flagliste, begge flag ON), Chromium 390×844 og 320×568 @2x, ny klub, fake clock | Udført (se nedenfor) |

## 1. Økonomi og regler: uændret ✔
- Ingen fil under `game/` ud over checks og flag-kontrakter er ændret. Ingen `isFeatureEnabled('onboarding.roadFirst'|'ui.matchdayBanner')` i motoren. Begge flag læses kun i `components/` og `context/`.
- `nextGoal()` sender kun eksisterende motorhandlinger: `upgrade` (amount 1), `buy`, `unlock`, `promote`, `recruit` og `build-stadium`, via samme `dispatch` som HUD-chips og Business. `actionCost()` bruger motorens egne prisfunktioner (`upgradeCost`, `facilityPrice`, `unlockPrice`, `config.prices.stadium`, `config.recruitCost`). Det er bekræftet empirisk: 0 afvigelser i 1092 handlinger.
- `actionBlock()` kalder `act()` på en kopi med `cash = MAX_SAFE_INTEGER`. `act()` kloner altid input (`cloneSharingLeague`), og de anvendte handlinger rører hverken league-objektet eller global tilstand. RNG ligger i `g.rng` på klonen. Kaldet har derfor ingen sideeffekter. Det memoiseres på `game` med `sameIgnoringTick`, så det ikke kører hvert tick.
- Rækkefølgen med flaget ON (Senior før stadion) findes kun i `roadSteps()` (præsentation). Flag OFF er paritetstestet mod `clubModel.clubSteps`, og en mutation, der bytter OFF-rækkefølgen, bliver dræbt. Unlocks og `leagueEligibility` er urørte. Differentialkørslen bekræfter det.

## 2. "Make room" ✔ med forbehold (R1)
- **Den sælger eller frigiver ikke spillere.** Den sender `{ type: 'buy', key: bottleneck }`, altså samme køb af kapacitetsfacilitet til samme pris som HUD-chippen "+ Coaches" og Business. Der er ingen `sell`/`release` i diffen. En spiller kan ikke gå tabt ved et fejltryk.
- Den værste konsekvens af et fejltryk er et utilsigtet køb af f.eks. "+ Coach" til $8. En coach har også løn (`coachWage`), som kan fjernes igen via Business › downsize, men uden refusion.
- **Risiko:** knappen skifter *på samme sted* fra "Sign a player" til "Make room", i det øjeblik truppen bliver fuld. En spiller, der hurtigt trykker "Sign a player" flere gange, rammer næste gang "Make room" og køber en facilitet uden at have set knappen. Ved start skal alle tre faciliteter (coach, balls, kit) hæves, før der er plads. Et tryk giver derfor stadig 5/5, hvilket kan ligne en fejl. Teksten forklarer det dog: "raise each one".
- **Anbefaling, sikreste adfærd:** ingen modal bekræftelse. Det er et almindeligt køb som HUD-chippen, og en dialog ville gøre det første minut tungere. I stedet en **tryk-spærre på ca. 800–1000 ms lige efter skiftet** fra Sign til Make room (knappen er synlig, men ignorerer tryk/viser ingen handling i den tid). Eller kræv, at knappen har været vist mindst 1 s, før den kan aktiveres. Tilføj desuden en source-scan-assertion om, at Make room sender `{ type: 'buy', key: r.key }`: mutationen, der byttede den til `recruit`, overlevede (O5).

## 3. Kampdagsstriben ✔
- **Flytning ordret:** `selectBanner()` er linje for linje den gamle inline-kode fra GameContext (5e3e8c7, l. 356–381). Banner-objektet, nøglen, `retired`, haptic-mappingen (success/warning/light) og timeren 7000/6000/4800 er de samme. `matchday-banner.check.ts` sammenligner med en ordret kopi på rigtige motorstrømme (OFF og ON, seasonV2 begge veje). B2 (timer 4800 → 5000) og B5 (ældste kamp i stedet for nyeste) bliver dræbt.
- **Sæsonbanneret vinder:** `mayReplace` returnerer false for et resultat, mens et sæsonbanner er < 7 s gammelt. B1 bliver dræbt. Begge bannere bruger samme `bottom`-slot, og der vises kun ét banner ad gangen, så de kan ikke overlappe.
- **Ingen kø:** Der vælges ét banner pr. opdatering (det nyeste), og intet akkumuleres. Et resultat ældre end 3,5 s vises ikke. `AppState`-lytteren tjekker igen ved tilbagekomst, fordi iOS pauser timere i baggrunden. B4 bliver dræbt.
- **Offline viser intet:** `reconcile` spiller ingen kampe (testet efter 2 t), og `seenRef` nulstilles ved indlæsning.
- **Ad pacing:** InterstitialPacer tæller kampe fra events (uændret) og venter, mens `banner` er sat. Banner-state og timer er uændrede. Striben skjuler sig efter 3,5 s, men state lever 4,8/6/7 s, så pausen før en annonce bliver snarere længere end kortere. `adPolicy.interstitialDecision` er uændret. Nuance (R4): med flaget ON bliver et resultat, der kommer inden for 7 s efter et sæsonbanner, droppet. Der sker ingen `setBanner`, ingen timer-nulstilling og ingen haptic, så banner-state slutter med sæson-timeren i stedet for 4,8 s efter resultatet. Annoncen kan derfor i det sjældne sammenfald komme op til ca. 4,8 s tidligere, men stadig først når banneret er lukket og spilleren er inaktiv. Det er acceptabelt, men "uændret" i rapporten bør præciseres.
- **Ignorerer tryk:** `pointerEvents="none"` på roden, og der er ingen `setBanner`/`dismissBanner` i komponenten. B3 bliver dræbt. Skærmlæseren får teksten via `announceForAccessibility`, én gang pr. banner-key.
- **Reduce Motion:** `useReducedMotion()` (OS) → kun FadeIn/FadeOut (`REDUCED_FADE_MS`). Det er samme kilde som `SeasonBanner` (ui.tsx l. 324).

## 4. Indgreb i andre spors filer ✔ ingen svækkede guards
- `ui.tsx` (A1): +5 linjer, der kun er gated af `ui.matchdayBanner` og kun gælder `match`/`matchday`. OFF-grenene er uændrede.
- `ClubScreenV2.tsx` (D/WP15): Next-step-kortet og RC-dockknappen er uændrede med flaget OFF. ON flytter målet over stadionkortet. Source-scans dækker begge.
- `season-banner.check.ts`: assertions er flyttet til den nye placering (`matchdayBanner.ts`), og der er tilføjet en, der binder GameContext til `selectBanner` og `spec.durationMs`. Disse er bevaret: `pickSeasonEvent(fresh, flag)`, `retired` kun med flag, haptic fra `seasonHaptic`, "RC kind-haptic væk" (scanner nu ctx + gc) og timer 7000/6000/4800. Ingen guard er svækket. Haptic-mappingen er nu en enkelt ternær, men stadig eksakt assertet.
- Flagregistrering: registry, buildPolicy, WP04-tabellen og eas.json `tf-a` + `production` er alle tilføjet sidst, som briefen kræver.

## 5. Visuel kontrol (web-export, flag ON)
- **390 pt:** Next-goal-kortet sidder direkte under HUD og ser professionelt ud: kicker, fremdriftslinje, titel, én sætning og én mørk CTA. Det matcher designsproget. Striben (score-chip WIN grøn / LOSS rød, "MATCHDAY 1", headline) er kompakt, læsbar og ligger diskret over kortet lige over docken. Den skjuler sig selv.
- **320 pt (320×568):**
  - Kortets titel og detaljelinje er synlige, men CTA'en ligger under den faste dock og kræver scroll.
  - Dockens "Make room"-undertekst brydes til to linjer ("+ Coach $8.00 · 5/5 / full"), og knappen bliver høj.
  - Striben dækker kortets nederste del i 3,5 s. Det er acceptabelt, fordi den ikke tager tryk.
  - Ingen afklipning af tekst ud over ellipse i stribens headline.
- Samme handling vises tre gange ved fuld trup: HUD "+ Coaches $8.00", kortet "+ Coach · $8.00" og docken "Make room + Coach $8.00". Mærkaterne er inkonsistente (Coaches/Coach).
- Stribens venstre kant (`borderLeftWidth` 5 + `borderRadius` 14) giver en lille halvmåne-kant på web. Det skal tjekkes på iPhone.
- Ikke set: native haptics, VoiceOver, Dynamic Type 1,3×, ægte safe area og iOS-animationer.

## Rettelser
- **R1 (før TF-B):** tryk-spærre på ca. 1 s, når docken skifter fra "Sign a player" til "Make room". Tilføj en assertion om Make room-dispatch (`buy`, `r.key`). Ingen modal.
- **R2 (før TF-B):** fejlvisning ved gæld.
  - Problem: med under $0 i kassen og plads i truppen viser kortet "Sign a player · $2.00", knappen er grå, og låselinjen siger "Cash is below $0 …". Motoren rekrutterer imidlertid **gratis** (rescue recruit), og docken viser korrekt "Free rescue". Verificeret: `act` trækker $0.
  - Rettelse: beregn recruit-prisen live i viewet (`rescueRecruitAvailable ? 0 : recruitCost`), eller vis "Free rescue" som docken.
  - Det er kun præsentation. Motoren er korrekt.
- **R3 (polish):** forkort dockens undertekst ved fuld trup til "+ Coach $8.00 · 5/5". Overvej `numberOfLines={2}` på kortets detalje ved smal eller lav skærm, så CTA'en er over docken på 320×568. Ensret "Coach"/"Coaches".
- **R4 (dok.):** præcisér i `f1-foerste-time.md`/flagbeskrivelsen, at flaget ON dropper et resultat, der kommer inden for 7 s efter et sæsonbanner (inkl. haptic), med den lille konsekvens for pausen beskrevet ovenfor.
- **R5 (iPhone):** tjek stribens venstre kant og kortets højde med Dynamic Type 1,3× i TF-B.

## Åbent spørgsmål til ejeren (uændret fra sporet)
Må kortets knap udføre handlingen direkte, som HUD-chippen gør i dag? Reviewer anbefaler ja. Det er samme handling og pris som eksisterende knapper, og det er det, der fjerner blindgyderne (A-OFF sidder fast på 5/5 i 55 min, A-ON aldrig > 3 min).
