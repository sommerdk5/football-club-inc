# Runde 3: status pr. beslutning (2.0.0, TF-B)

Opdateret 7.12.2026 (TF-B-dokumentation, gren `claude/tfb-docs-r3`). Grundlag: `claude/next-integration` @ `4f3ecb0`, hvor alle syv spor er integreret (A2 i merge `71ff7f0`). Kilder: `00-FAELLES-BRIEF.md`, `../tfa-observationer.md` (årsagerne til TF-A-01..06), review-filerne i denne mappe og i `../reviews/`, merge-commits.

- "✔" = trinnet er nået. Tom = ikke nået.
- **Automatisk testet:** de nævnte checks er kørt med `node scripts/run-checks.mjs --skip-shop --only=<navn>` på `4f3ecb0` til dette dokument og var **PASS**. Det gælder også `launch-flags-smoke` (hele `tf-a`- og `production`-listen samlet). Den fulde suite er ikke kørt her.
- **Uafhængigt gennemgået:** spor-review (fil nævnt) + slutreviewet af integrationen @ `71ff7f0`. Det dækker B's ejerregler og alle rettelser efter spor-reviewene. Rettelser lavet **efter** `71ff7f0` (M1, m1, I-1..I-8, C2/C3) og de sidste (N1, N2, N-2, c-new) er gennemgået i to delta-reviews (`4f3ecb0`, `1bbaaff`), begge GO med kendte fejl. Rækkerne med sådanne rettelser står som "✔ (slutreview 71ff7f0; delta-reviews 4f3ecb0 + 1bbaaff)".
- **Testet på fysisk iPhone:** TF-B 2.0.0 (9) fra `1bbaaff`, testet af ejeren på sin iPhone efter `../../testflight/32-tf-b-iphone-test.md` (meldt 8.12.2026).
- **Endeligt godkendt af ejeren:** alle punkter, 8.12.2026 ("Jeg godkender det hele … ok for det hele og endelig godkendt"). Ejerspørgsmålene i 32 er besvaret "ok": formuleringer, badge-trin og Senior-badges, A-NAV-15, D · Dev / A · Div 3, gentagne Club-knapper og fodnote beholdes som de er; HUD-genvejsknapper beholdes som i RC (ingen ekstra spærre).

| Punkt | Indhold | Spor / flag | Beslutning godkendt | Implementeret | Automatisk testet | Uafhængigt gennemgået | Testet på fysisk iPhone | Endeligt godkendt af ejeren |
|---|---|---|---|---|---|---|---|---|
| D2 | Fjern 4 døde flag fra listerne; øvrige flag har effekt | E / – | ✔ | ✔ (merge `d446b11`) | ✔ `contracts-flags`, `tfa-profile`, `production-profile`, `flag-consumers`, `launch-flags-smoke` | ✔ `REVIEW-r3-release-d2bc1b7` + slutreview `71ff7f0` | ✔ TF-B 2.0.0 (9), 8.12.2026 | ✔ 8.12.2026 |
| D5 | Ungdomssæson ved siden af seniorsæson; kicker inden for 2 linjer | E / `calendar.youthSeasonLabel` | ✔ | ✔ (`d446b11`, I-2 i `4e38b61`; What's New er et udkast) | ✔ `calendar-youth-label` | ✔ (slutreview 71ff7f0; delta-reviews 4f3ecb0 + 1bbaaff) | ✔ TF-B 2.0.0 (9), 8.12.2026 | ✔ 8.12.2026 |
| F1 | Road-first onboarding, næste-mål-kort, pris på knappen, Make room, Free rescue, tryk-spærre | B / `onboarding.roadFirst` | ✔ | ✔ (`4425ae2`, M1/I-6 i `e87b750`) | ✔ `onboarding-road` | ✔ (slutreview 71ff7f0; delta-reviews 4f3ecb0 + 1bbaaff) | ✔ TF-B 2.0.0 (9), 8.12.2026 | ✔ 8.12.2026 |
| F2 | Kompakt resultatbanner efter kampdag | B / `ui.matchdayBanner` | ✔ | ✔ (`4425ae2`, m1 i `e87b750`) | ✔ `matchday-banner` | ✔ (slutreview 71ff7f0; delta-reviews 4f3ecb0 + 1bbaaff) | ✔ TF-B 2.0.0 (9), 8.12.2026 | ✔ 8.12.2026 |
| F3 | Ensartet HUD | A1 / `ui.hudUnified` | ✔ | ✔ (`2c18378`, C2/C3/I-1/I-3/I-4 i `3a5cf40`) | ✔ `hud-unified` | ✔ (slutreview 71ff7f0; delta-reviews 4f3ecb0 + 1bbaaff) | ✔ TF-B 2.0.0 (9), 8.12.2026 | ✔ 8.12.2026 |
| F4 | Forenklet League | A2 / `league.simplified` | ✔ | ✔ (merge `71ff7f0`) | ✔ `league-squad-r3` | ✔ `REVIEW-r3-league-squad-890afc9` (rettelser merget) + slutreview `71ff7f0` | ✔ TF-B 2.0.0 (9), 8.12.2026 | ✔ 8.12.2026 |
| F5 | Butik som produktkort, Best value fra faktiske priser | C1 / `shop.cardsV2` | ✔ | ✔ (`5f443f9`) | ✔ `shop-cards` | ✔ `REVIEW-r3-shop-settings-89f1fd2` + slutreview `71ff7f0` | ✔ TF-B 2.0.0 (9), 8.12.2026 | ✔ 8.12.2026 |
| F6 | Visuelt Trophy Room | C2 / `history.trophyRoomV2` | ✔ | ✔ (`eac1c25`, I-7 i `2736437`) | ✔ `history-r3` | ✔ (slutreview 71ff7f0; delta-reviews 4f3ecb0 + 1bbaaff). Spor-review: `REVIEW-r3-history-714df2b` | ✔ TF-B 2.0.0 (9), 8.12.2026 | ✔ 8.12.2026 |
| F7 | Contact Support + version/build i Settings | C1 / `settings.support` | ✔ | ✔ (`5f443f9`) | ✔ `support-version` | ✔ `REVIEW-r3-shop-settings-89f1fd2` + slutreview `71ff7f0` | ✔ TF-B 2.0.0 (9), 8.12.2026 | ✔ 8.12.2026 |
| L1 | Stadionmål med tilbagebetaling | D / `club.stadiumGoal` | ✔ | ✔ (`b37ec03`) | ✔ `stadium-goal` | ✔ `REVIEW-r3-stadium-a07a956` + slutreview `71ff7f0` | ✔ TF-B 2.0.0 (9), 8.12.2026 | ✔ 8.12.2026 |
| L2 | Division 1-rekorder | C2 / `history.div1Records` | ✔ | ✔ (`eac1c25`, I-8 i `2736437`) | ✔ `history-r3` | ✔ (slutreview 71ff7f0; delta-reviews 4f3ecb0 + 1bbaaff). Spor-review: `REVIEW-r3-history-714df2b` | ✔ TF-B 2.0.0 (9), 8.12.2026 | ✔ 8.12.2026 |
| L3 | Aldersprofil på Squad | A2 / `squad.ageProfile` | ✔ | ✔ (`71ff7f0`) | ✔ `league-squad-r3` | ✔ `REVIEW-r3-league-squad-890afc9` + slutreview `71ff7f0` | ✔ TF-B 2.0.0 (9), 8.12.2026 | ✔ 8.12.2026 |
| L4 | Flere badge-trin + Senior-badges | C2 / `badges.extended` | ✔ | ✔ (`eac1c25`) | ✔ `history-r3` | ✔ `REVIEW-r3-history-714df2b` + slutreview `71ff7f0` | ✔ TF-B 2.0.0 (9), 8.12.2026 | ✔ 8.12.2026 |
| TF-A-01 | Youth League-boks sammenfoldet som standard | A2 / `squad.youthCollapse` | ✔ | ✔ (`71ff7f0`) | ✔ `league-squad-r3` | ✔ `REVIEW-r3-league-squad-890afc9` + slutreview `71ff7f0` | ✔ TF-B 2.0.0 (9), 8.12.2026 | ✔ 8.12.2026 |
| TF-A-02 | Veje og parkering inden for grunden | D / `grounds.layoutV2` | ✔ | ✔ (`b37ec03`); overlap ved meget store stadioner er en kendt senere forbedring | ✔ `grounds-layout` | ✔ `REVIEW-r3-stadium-a07a956` + slutreview `71ff7f0` | ✔ TF-B 2.0.0 (9), 8.12.2026 | ✔ 8.12.2026 |
| TF-A-03 | Statuslinje-kontrast | A1 / `ui.statusBarLight` | ✔ | ✔ (`2c18378`) | ✔ `hud-unified` | ✔ `REVIEW-r3-hud-44235c5` + slutreview `71ff7f0` | ✔ TF-B 2.0.0 (9), 8.12.2026 | ✔ 8.12.2026 |
| TF-A-04 | Club-dock/skærmplads (inkl. 320×568) | A1 / `ui.hudUnified` | ✔ | ✔ (`2c18378`, I-3 i `3a5cf40`) | ✔ `hud-unified` | ✔ (slutreview 71ff7f0; delta-reviews 4f3ecb0 + 1bbaaff) | ✔ TF-B 2.0.0 (9), 8.12.2026 | ✔ 8.12.2026 |
| TF-A-05 | Bundafstand på alle skærme | A1 / `ui.hudUnified` | ✔ | ✔ (`2c18378`) | ✔ `hud-unified` | ✔ `REVIEW-r3-hud-44235c5` + slutreview `71ff7f0` | ✔ TF-B 2.0.0 (9), 8.12.2026 | ✔ 8.12.2026 |
| TF-A-06 | Lange navne læsbare, fuldt navn tilgængeligt | A2 / `ui.nameFit` (+ header-fit) | ✔ | ✔ (klubnavn `9dd5661`; spiller-/holdnavne og kort titel-skema `71ff7f0`) | ✔ `league-squad-r3`, `header-fit` | ✔ `REVIEW-r3-league-squad-890afc9` + slutreview `71ff7f0` | ✔ TF-B 2.0.0 (9), 8.12.2026 | ✔ 8.12.2026 |

## Åbent før TF-B

- Delta-reviewet af rettelserne efter `71ff7f0` afsluttes; derefter fastlægges `<TF-B-COMMIT>`, og den fulde suite køres på den.
- **Device-tjek** (32, P2–P3): statuslinje på alle skærme, sidste række på Squad/League, Club-dock og Club på lille skærm (også iOS 26), Dynamic Type, VoiceOver, 320 pt.
- **Ejerspørgsmål** (32, "Spørgsmål til ejeren").
