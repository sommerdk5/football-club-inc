# Runde 3: status pr. beslutning (2.0.0, TF-B)

Opdateret 6.12.2026 (TF-B-dokumentation, gren `claude/tfb-docs-r3`). Grundlag: `claude/next-integration` @ `4425ae2` (E, A1, D, C2, C1 og B integreret) og `claude/r3-league-squad` @ `890afc9` (A2, rettelser i gang, ikke integreret). Kilder: `00-FAELLES-BRIEF.md`, `../tfa-observationer.md` (årsagerne til TF-A-01..06), review-filerne i denne mappe og i `../reviews/`, merge-commits.

- "✔" = trinnet er nået. Tom = ikke nået. Tekst i cellen = kun den nævnte del.
- **Automatisk testet:** de nævnte checks er kørt med `node scripts/run-checks.mjs --skip-shop --only=<navn>` på `4425ae2` til dette dokument og var **PASS**. Den fulde suite er ikke kørt på `4425ae2` her; reviewerne kørte den på hver spor-gren før rettelserne.
- **Testet på fysisk iPhone:** intet. TF-B (2.0.0 (9)) er ikke bygget. Tjekliste: `../../testflight/32-tf-b-iphone-test.md`.
- **Endeligt godkendt af ejeren:** intet.

| Punkt | Indhold | Spor / flag | Beslutning godkendt | Implementeret | Automatisk testet | Uafhængigt gennemgået | Testet på fysisk iPhone | Endeligt godkendt af ejeren |
|---|---|---|---|---|---|---|---|---|
| D2 | Fjern 4 døde flag fra listerne; øvrige flag har effekt | E / – | ✔ | ✔ (merge `d446b11`) | ✔ `contracts-flags`, `tfa-profile`, `production-profile`, `flag-consumers` | ✔ `REVIEW-r3-release-d2bc1b7` (R1/R2 rettet) | | |
| D5 | Ungdomssæson ved siden af seniorsæson | E / `calendar.youthSeasonLabel` | ✔ | ✔ (`d446b11`; What's New er et udkast) | ✔ `calendar-youth-label` | ✔ `REVIEW-r3-release-d2bc1b7` | | |
| F1 | Road-first onboarding, næste-mål-kort, pris på knappen, Make room, Free rescue | B / `onboarding.roadFirst` | ✔ | ✔ (merge `4425ae2`) | ✔ `onboarding-road` | ✔ `REVIEW-r3-onboarding-5cc6e02` (R1–R4 rettet i `fafe3c0`). Ejerreglerne i `e20a82e` (Make room kun kapacitet, pris på hver knap) kom efter reviewet og er ikke gennemgået igen | | |
| F2 | Kompakt resultatbanner efter kampdag | B / `ui.matchdayBanner` | ✔ | ✔ (`4425ae2`) | ✔ `matchday-banner` | ✔ `REVIEW-r3-onboarding-5cc6e02` | | |
| F3 | Ensartet HUD | A1 / `ui.hudUnified` | ✔ | ✔ (merge `2c18378`) | ✔ `hud-unified` | ✔ `REVIEW-r3-hud-44235c5` (R1–R3 rettet) | | |
| F4 | Forenklet League | A2 / `league.simplified` | ✔ | på `claude/r3-league-squad`, ikke integreret | | ✔ (rettelser i gang) | | |
| F5 | Butik som produktkort, Best value fra faktiske priser | C1 / `shop.cardsV2` | ✔ | ✔ (merge `5f443f9`) | ✔ `shop-cards` | ✔ `REVIEW-r3-shop-settings-89f1fd2` (R0–R4 rettet) | | |
| F6 | Visuelt Trophy Room | C2 / `history.trophyRoomV2` | ✔ | ✔ (merge `eac1c25`) | ✔ `history-r3` | ✔ ifølge merge `eac1c25` (rettelser i `06fc22d`); reviewrapporten ligger ikke i repoet | | |
| F7 | Contact Support + version/build i Settings | C1 / `settings.support` | ✔ | ✔ (`5f443f9`) | ✔ `support-version` | ✔ `REVIEW-r3-shop-settings-89f1fd2` | | |
| L1 | Stadionmål med tilbagebetaling | D / `club.stadiumGoal` | ✔ | ✔ (merge `b37ec03`) | ✔ `stadium-goal` | ✔ `REVIEW-r3-stadium-a07a956` (R1–R5 rettet i `57be6eb`, `810cf73`) | | |
| L2 | Division 1-rekorder | C2 / `history.div1Records` | ✔ | ✔ (`eac1c25`) | ✔ `history-r3` | ✔ ifølge merge `eac1c25` (se F6) | | |
| L3 | Aldersprofil på Squad | A2 / `squad.ageProfile` | ✔ | på `claude/r3-league-squad`, ikke integreret | | ✔ (rettelser i gang) | | |
| L4 | Flere badge-trin + Senior-badges | C2 / `badges.extended` | ✔ | ✔ (`eac1c25`) | ✔ `history-r3` | ✔ ifølge merge `eac1c25` (se F6) | | |
| TF-A-01 | Youth League-boks sammenfoldet som standard | A2 / `squad.youthCollapse` | ✔ | på `claude/r3-league-squad`, ikke integreret | | ✔ (rettelser i gang) | | |
| TF-A-02 | Veje og parkering inden for grunden | D / `grounds.layoutV2` | ✔ | ✔ (`b37ec03`); overlap ved meget store stadioner er en kendt senere forbedring | ✔ `grounds-layout` | ✔ `REVIEW-r3-stadium-a07a956` | | |
| TF-A-03 | Statuslinje-kontrast | A1 / `ui.statusBarLight` | ✔ | ✔ (`2c18378`) | ✔ `hud-unified` | ✔ `REVIEW-r3-hud-44235c5` | | |
| TF-A-04 | Club-dock/skærmplads | A1 / `ui.hudUnified` | ✔ | ✔ (`2c18378`; auto-sign-bar allerede i `14edbcc`) | ✔ `hud-unified` | ✔ `REVIEW-r3-hud-44235c5` | | |
| TF-A-05 | Bundafstand på alle skærme | A1 / `ui.hudUnified` | ✔ | ✔ (`2c18378`) | ✔ `hud-unified` | ✔ `REVIEW-r3-hud-44235c5` | | |
| TF-A-06 | Lange navne læsbare, fuldt navn tilgængeligt | A2 / `ui.nameFit` (+ header-fit) | ✔ | delvist: klubnavn i HUD integreret (`9dd5661`); spiller-/holdnavne på `claude/r3-league-squad` | delvist: klubnavn (`header-fit`, kørt i review `cf7fca7`, ikke af mig) | delvist: klubnavn ✔ (`cf7fca7`); A2-delen ✔ (rettelser i gang) | | |

## Åbent før TF-B

- **A2** skal merges (F4, L3, TF-A-01, TF-A-06), de fire flag tilføjes i `tf-a` og `production`, og den fulde suite køres på `<TF-B-COMMIT>`.
- **Device-tjek fra reviewerne** (32, P2–P3): statuslinje på alle skærme og modaler, sidste række på Squad/League og dock-afstand (også iOS 26), Dynamic Type, VoiceOver, 320 pt.
- **Ejerspørgsmål** (32, "Spørgsmål til ejeren"): ordlyd "League spot playoff", "(B/C team)", "Development League"; nye badge-trin og tre Senior-badges; Shop-ordlyd (A-NAV-15).
