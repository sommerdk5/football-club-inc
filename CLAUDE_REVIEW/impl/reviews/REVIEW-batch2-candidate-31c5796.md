# Review: batch 2-kandidat — `claude/batch2-candidate` 31c5796

**Verdikt: GODKEND.** Jeg har kun gennemgået kandidatens egne ændringer: konfliktløsningerne (isoleret med `git show --remerge-diff` på hver first-parent-merge) og de egne commits. Feature-hovederne er reviewet tidligere. Intet blokerer for TF-A.

## Konfliktløsninger

| Merge | Fil(er) | Vurdering |
|---|---|---|
| 55ac6c3 wp06-hooks | `index.tsx`, `league.tsx`, `team/[id].tsx`, `DepartmentLeague.tsx` + 3 checks | **OK.** Union af begge sider: `fs(…)` fra WP06b plus WP05/hooks-teksterne (`hubSeasonLabel`, `seasonCaps`, `seasonText`). Ingen linje er tabt. Undtagelserne i `club-stages`/`history-hub`/`shop-income` dækker præcis de entry-filer, hooks kobler på (`index.tsx`, `more.tsx`, `CashShop.tsx`). |
| 75e90f1, 5f7b797, 34c7e0f, 3a2911b, e4f6c21 | `ui.tsx` (ui-combined) | **OK.** Alle grene er bevaret: dock-state, `tabsV2`, `TabNum` med `maxScale`, WP18-loftet, `moneyA11y` (WP06b R1) og ring/cash-fit. Med `typographyOn()` falsk er det RC-grenen, kun udvidet med `maxFontSizeMultiplier={scale}` og fit-attributter, der alle er `undefined` med `a11y.dynamicType` OFF. Låst af `wp06b-design` ("flag OFF: the RC cash text") og `wp18-a11y`. |
| d228dd6, 79f3cf0 | `app.config.js`, `contracts-flags.check.ts` | **OK.** Rækkefølgen er D7-guard → flag-guard → `releaseVersion` → `applyAppDisplayName`. I `contracts-flags` blev den strenge variant valgt: kun `tf-a` har flag, og listen er lig registret minus privatlivsflaget. Det er den rettelse, jeg bad om i R2 (tfa-review). |

## Egne commits

- **cb84b74 – adapter-swap:** præcis de to dokumenterede one-liners. Guarden i `save-gamecontext` er grøn, og typecheck er grøn (R1 fra cb41079 holder).
- **7bf84eb – reconcile:**
  - `ui.tsx`: kun placeringen af `maxScale` er flyttet; ingen adfærd ændret.
  - `squad-queue`: undtagelsen dækker adapteren og `save-gamecontext`.
  - `contracts-flags`: kun `tf-a` (strammet yderligere i 79f3cf0).
  - `wp06b-design`: regex'et tillader WP18-loftet.
  - Typecheck-allowlist-indgangen er fjernet igen i cd2c5c5. `typecheck:checks` er grøn med 9 tilladte fejl, alle i 3 RC-filer.
- **5fce7d8 – aktivering af A-SAV:**
  - A-SAV-30 måles på klubkalenderen med asserteret udfyldt `clk`.
  - A-SAV-07 har en uafhængig sandhed fra RC-ligatyperne.
  - A-SAV-05: "newer" giver ingen ny klub og 0 skrivninger med flag ON/OFF, en beskadiget save klassificeres ikke som "newer", og skærmen er kilde-scannet.
  - Resultat: `save-budget`/`save-migration` har ingen pending; `save-roundtrip` har kun A-SAV-22 (afventer TF1).
- **cf9344c – `guardedConfig()` + `brand.shortName`:** adfærden er uændret (samme rækkefølge, `applyAppDisplayName` til sidst). `brand.shortName` er nu med i `tf-a`, og listen er lig `KNOWN_FLAGS` minus `settings.privacyPolicy`.

## Sikkerhed og RC-identitet

- **`eas.json` mod RC 390eac2:** den eneste ændring er en ny `tf-a`-build- og submit-profil. `staging-a` er uændret, og der findes ingen `production`-profil.
- **Introspect** (offline, ANSI fjernet):
  - `tf-a`: 2.0.0 / 8, samme bundle-ID og display name **"FC Inc."**.
  - `staging-a` og `production` uden flag: 1.2.0 / 7, "Football Club Inc".
- **Guards:**
  - `tf-a` med produktionsvært afvises af D7-guarden.
  - `production` med test-save afvises: "not a test-save profile".
  - `production` med `tf-a`-flaglisten men uden test-save afvises af flagvagten (`save.exportInternal`).
  - Test-save kan altså ikke slås til i release.
- **Flag OFF = RC:** `rc120-oracle` er grøn (20 filer byte-identiske med 390eac2), og `engine`/`offices` (golden 1.0.1) er grønne. Min egen RC-probe mod den frosne 390eac2 viser identiske resultater og skrivninger i alle 20 tilfælde (10 lagertilstande × load/ny klub).

**Note (Lav):** guide 30 trin 4 sætter ikke `EXPO_PUBLIC_FCI_FLAGS`. Ejerens introspect viser derfor "Football Club Inc", mens selve TF-A-builden viser "FC Inc." under ikonet. Det kan nævnes i guiden, så det ikke ligner en fejl.

## Egne kørsler

- `pnpm install --frozen-lockfile` og `run-checks --skip-shop`: **72 bestået / 0 fejlet / 1 skip** (`capture-office-baseline`, efter design). League-fuzz seed 15838 dukkede ikke op.
- Introspect i 6 varianter.
- RC-probe 20/20.

## Ikke verificeret

- Ingen `eas build`/`submit` og ingen enhedstest.
- Feature-hovederne er ikke reviewet igen; jeg har kun set på deres sammenfletning.
