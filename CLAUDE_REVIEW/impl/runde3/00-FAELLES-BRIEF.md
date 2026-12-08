# Runde 3 – fælles brief for alle agenter (2.0.0, TF-B)

**Kilde:** ejerens masterbestilling 6.12.2026 (BESLUTNINGSLOG på `claude/next-gen-design`, sektion "Masterbestilling runde 3"). Beslutningsgrundlag: `CLAUDE_REVIEW/impl/tfa-observationer.md`, `CLAUDE_REVIEW/impl/produktreview-2.0.0.md`, `claude/next-gen-design:CLAUDE_REVIEW/next-gen/plan/17-forbedringsforslag.md` og `plan/18-langtidsholdbarhed.md`.

## Base og arbejdsgang
- Base: `origin/claude/next-integration` @ `1a25ebe` (= TF-B-kandidat + rapporter). TF-A = `77794eb` (build 8), RC 1.2.0 = `390eac2` (frosset worktree `/home/user/fci-rc120`, MÅ IKKE ændres).
- Hver agent: egen gren `claude/r3-<spor>` og egen worktree `/home/user/fci-r3-<spor>` (`git worktree add`), `pnpm install --frozen-lockfile --prefer-offline` i worktreen (ingen symlinks).
- Du må synkronisere din egen gren fra integration med `git merge origin/claude/next-integration` (det er tilladt). Du må IKKE merge andre agenters grene, og intet ind i andre grene.
- Ingen `git stash`, ingen `git add -A`, ingen force-push. Commits på engelsk, små og fokuserede, med afslutningen:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_014CLaRi6fpJNBo5Mb8yTucu`
- Ingen builds, ingen eas-/Expo-/Apple-kommandoer, intet netværk til staging/produktion, ingen hemmeligheder i kode eller dokumenter.
- CPU deles af 8 agenter: kør målrettede checks (`--only=`) under udvikling og **én** fuld `node scripts/run-checks.mjs --skip-shop` til sidst.

## Ufravigelige rammer
- Ingen utilsigtet ændring af: spilmotor, kampberegning, økonomi, priser/køb, reklameøkonomi/-frekvens, spillernes klubber, kasse, trupper, divisioner/turneringsstatus, historik, optjente trofæer/badges, gemte spil, bundle identifier, signering. Offline-princippet (ingen kampe mens appen er lukket) er uændret.
- **Nye savefelter:** undgå dem. Kan noget ikke udledes af eksisterende data, så STOP og beskriv forslaget (felt, migration, bagudkompatibilitet, test) i din rapport, før du implementerer. Ingen destruktive migreringer, ingen opdigtede historiske værdier.
- Ingen nye betalte funktioner, ingen ændring af monetisering. L5, L7, L8 er IKKE godkendt.
- Opdager du, at en opgave kræver ændring af økonomi, motor eller monetisering: stop den del og rapportér.

## Feature flags
- Alt nyt bag et flag (default OFF; OFF = som i dag). Registrér dit flag i `game/contracts/flagRegistry.ts` (append sidst), `flagBuildPolicy.js` (append), WP04-tabellen i `CLAUDE_REVIEW/impl/kontrakter/wp04-config-api.md`, og **tilføj det sidst** i både `tf-a`- og `production`-listen i `artifacts/club-empire/eas.json`. Konflikter i disse filer løser koordinatoren ved integration (union, i integrationsrækkefølge).
- Tildelte flagnavne står under hvert spor nedenfor. Brug præcis dem.

## Design
Ét sammenhængende, professionelt produkt: ensartet typografi (ui.typographyV2, min. 12 pt), designtokens v1.1, tydelige hierarkier, kompakte kort, meningsfulde ikoner, kontrast ≥ 4,5:1 (3:1 for stor tekst), trykflader ≥ 44 pt, begrænset scrolling, sammenfoldelige sektioner hvor det giver mening, Reduce Motion respekteret, Dynamic Type-loft 1,3×, korrekt safe area. Enkelt at spille. Engelsk UI-tekst.

## Spor og ejerskab af filer (rør ikke andres primære filer uden at skrive det i rapporten)
| Spor | Indhold | Primære filer | Flag |
|---|---|---|---|
| A1 HUD | F3 ensartet HUD, TF-A-03 statuslinje, TF-A-04 Club-skærmplads/dock, TF-A-05 bundmenu/scrollafstand | `components/ui.tsx` (HUD/Screen/dock), `hudShell.ts`, `dockLayout.ts`, `app/_layout.tsx`, `app/(tabs)/_layout.tsx` | `ui.hudUnified`, `ui.statusBarLight` |
| A2 League/Squad | F4 League-forenkling + COOLDOWN, TF-A-01 sammenfoldelig Youth League-boks, TF-A-06 lange navne, L3 aldersprofil (sammenfoldeligt kort på Squad) | `app/(tabs)/league.tsx`, `components/league.tsx`, `DepartmentLeague.tsx`, `app/(tabs)/squad.tsx`, `components/squad/*`, `app/team/*` | `league.simplified`, `squad.youthCollapse`, `ui.nameFit`, `squad.ageProfile` |
| B Ny spiller + kampdag | F1 introduktion/Road to League, F2 resultatbanner efter kampdag, praktiske tests 5/15/30/60 min | `FirstSteps.tsx`, `app/(tabs)/index.tsx` (Club-indhold), `context/GameContext` (bannerdel), nyt `matchdayBanner.ts` | `onboarding.roadFirst`, `ui.matchdayBanner` |
| C1 Butik + Settings | F5 butiksdesign, F7 support (kontakt@as-studio.dk, emne "Football Club Inc. – Support") + version/build | `CashShop.tsx`, `SponsorMessage*.tsx` (kun layout), `app/settings.tsx` | `shop.cardsV2`, `settings.support` |
| C2 Historik | F6 Trophy Room, L2 Division 1-rekorder, L4 flere badge-trin | `components/history/*`, `app/history.tsx`, `app/(tabs)/more.tsx` (History-del), badge-definitioner | `history.trophyRoomV2`, `history.div1Records`, `badges.extended` |
| D Stadion | L1 kapacitet/efterspørgsel/tilbagebetaling, TF-A-02 veje/parkering | `Grounds.tsx`, `GroundsArt.tsx`, `game/grounds*`, `components/club/*` (nyt kort), `Stadium*.tsx` | `club.stadiumGoal`, `grounds.layoutV2` |
| E Release | D2 fjern 4 flag fra lister, D5 ungdomssæson + What's New, verificér at alle flag har effekt, flag/profil-checks, release-dok. | `eas.json` (fjernelse), checks `contracts-flags`, `tfa-profile`, `production-profile`, `game/league/views.ts`/`calendar.ts` (kun label), `CLAUDE_REVIEW/launch/*` | `calendar.youthSeasonLabel` |
| F QA | Uafhængig kvalitetssikring: langtidssimuleringer s1–s200, regressionsmatrix, efter integration fuld test | `CLAUDE_REVIEW/impl/runde3/qa-*`, `simulations/` | – |

**Overlap:** Club-skærmen (`index.tsx`) deles af B (indhold/onboarding), D (L1-kort som separat komponent + én linje i index) og A1 (HUD/dock). HUD-ændringer sker i `ui.tsx`, ikke i `index.tsx`. Hold indgreb i andres filer minimale og nævn dem i rapporten.

## Integrationsrækkefølge (koordinatoren)
E → A1 → D → C2 → C1 → A2 → B. Senere spor synkroniserer fra integration før deres afsluttende review.

## Statusbegreber (brug dem præcist i al dokumentation)
Beslutning godkendt · Implementeret · Automatisk testet · Uafhængigt gennemgået · Testet på fysisk iPhone · Endeligt godkendt af ejeren. Markér aldrig noget som godkendt af ejeren, fordi det er implementeret eller testet.

## Rapport (ved afslutning, ≤ ½ side)
Gren + head, hvad er ændret (filer), flag, tests faktisk kørt (tal), hvad er ikke verificeret (ingen enhed), åbne spørgsmål til ejeren, evt. savefelt-forslag.
