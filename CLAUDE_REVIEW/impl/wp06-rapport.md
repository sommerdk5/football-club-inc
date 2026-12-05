# WP06 – rapport (Dev-2)

Gren `claude/wp06-nav-shell` fra d59662e (WP04). Motor og økonomi er uændret (RC 1.2.0). Alle flag er OFF som standard. Med flagene OFF er opførslen RC: det er sikret af kildetests og tabel-identitet i `game/wp06-nav.check.ts`.

## Udført

| Krav | Flag | Hvad |
|---|---|---|
| A-NAV-01/02 | `nav.tabsV2` | Fanerne er Club · Squad · League · Business · History. League har et tabel-ikon. History genbruger `more`-ruten, så der kommer ingen ny fane-fil. |
| A-NAV-04/05 | `nav.tabsV2` | Tandhjul i `Screen`-headeren åbner `/settings`. Indholdet fra More er fordelt efter tabel 5.1.1: Milestones ligger i History, resten i Settings. Intet indhold er mistet (A-BEV-01). `/settings` omdirigerer, når flaget er OFF. |
| A-NAV-10/13 | `nav.shopFromBalance` | Saldoen i headeren er en knap med "+", der åbner den eksisterende Club shop-fane (`/business?tab=shop`). Det er kun navigation; `shop.ts` og købslogik er ikke rørt. |
| A-DS-15 | `nav.shopFromBalance` | Interaktionsform: VoiceOver læser det præcise beløb efter kortformen ("Cash $1.20M, exactly $1,203,456"). |
| A-NAV-20 | `brand.shortName` (nyt, build-tid, TF1) | `CFBundleDisplayName` sættes til "FC Inc." via `app.config.js` (`appDisplayName.js`). `app.json`, navn, slug og bundle-id er uændrede. Appikonet er ikke skiftet. |
| A-DS-30/31 | `ui.winChanceTiers` | Fem trin (ord og 5 pips) i `app/team/[id].tsx` og `components/DepartmentLeague.tsx`, også i VoiceOver-etiketter. Trin-grænser og trin-navne læses fra TUNING `ui.winChanceBands`. |
| WP02-søm | – | Søm markeret i `Gate` (`components/ui.tsx`). Integrationen er ikke koblet på; se `kontrakter/wp06-gamecontext-seam.md`. |

## Ikke udført / udskudt

- **`app/(tabs)/index.tsx:163`** ("Win chance"-stat): Club-skærmen hører til WP15. Når WP15 tager den, skal den bruge `WinChanceTier` / `winChanceTierText`.
- **A-DS-01–03 (HUD v2, bundinset, dok):** kræver Club-skærmen og dokken (WP15) og har status [Afventer ejer]. Ikke startet.
- **A-DS-10–14 (Big Shoulders, 12 pt-gulv, typeskala):** fontpakken er ikke installeret. Den kræver netværk og en lockfile-ændring, og A-DS-12 kræver test på fysiske iPhones, før skrifttypen låses. Ikke startet.
- **A-DS-20–24 (tokens v1.1):** [Afventer ejer]. Ikke startet. A-DS-22: Talent-farven er uændret.
- **A-NAV-10 "alle skærme":** saldo-knappen findes i `Screen`-headeren. `team/[id]` bruger en Stack-header og har ingen saldo, ligesom i RC.
- **A-NAV-03/06/11/12:** A-NAV-03 er uændret i del A. A-NAV-06 er History-indhold (WP14, `history.hub`). A-NAV-11/12 hører til WP17.

## Tests kørt

- `node scripts/run-checks.mjs --skip-shop`: 45 PASS, 0 FAIL, 1 SKIP (`capture-office-baseline`, som springes over efter design). Det dækker typecheck og `check:wp06-nav` med 72 assertions.
- `node scripts/run-checks.mjs --skip-shop --with-bundle-export` (på 890615c): alle game checks PASS; `test-save-build-guard` 200 assertions inkl. 9 expo exports PASS. Kørslen blev stoppet af værktøjets grænse på 30 min., efter at guarden var færdig, men før de to sidste trin og summary. `signing-secrets-guard` og `api-security` er dækket af den første kørsel.
- Intet build og ingen renderer-/enhedstest. UI'et med flagene ON er ikke set på en enhed.
