# Runde 3 – regressionsmatrix (spor F, QA)

**Formål:** Matrixen mapper hvert område i masterbestillingens afsnit 8 (Kvalitetssikring) til automatiske checks og til det, der kræver fysisk iPhone (TF-B). Den er input til TF-B-iPhone-guiden (`CLAUDE_REVIEW/testflight/32-tf-b-iphone-test.md` udvides i fase 2).
**Base:** `claude/next-integration` @ `86b2565`. **Gren:** `claude/r3-qa`.
**Statusbegreber:** Beslutning godkendt · Implementeret · Automatisk testet · Uafhængigt gennemgået · Testet på fysisk iPhone · Endeligt godkendt af ejeren. Intet i denne matrix er "endeligt godkendt af ejeren".

Signaturforklaring: **E** = eksisterende check (`node scripts/run-checks.mjs --only=<navn>`), **NY** = skrevet af spor F i fase 1, **F2** = skrives/køres af spor F i fase 2 på den integrerede TF-B-kandidat, **Spor X** = forventes leveret af sporet sammen med flaget, **iPhone** = kun på fysisk enhed (TF-B).

## 0. Fælles porte (fase 2, på TF-B-kandidaten)
| Port | Kommando | Krav |
|---|---|---|
| Fuld suite | `node scripts/run-checks.mjs --skip-shop` | 0 FAIL; typecheck- og allowlist-tal uændrede |
| Butik mod DB | `node scripts/run-checks.mjs --only=shop` med lokal `heliumdb` (hvis DB findes, ellers SKIP med begrundelse) | PASS |
| Langtidsmotor | `node CLAUDE_REVIEW/simulations/r3-longrun.mjs --worktree <kandidat> --seasons 250 --checkpoints 1,10,25,50,100,200,250 --compare CLAUDE_REVIEW/impl/runde3/qa-longrun-baseline.json` | OK: motor- og økonomital identiske med baselinen, både OFF og alle flag ON |
| Opgraderingssti | `--only=upgrade-path` | PASS i alle 3 flagmiljøer (off / tfb / on) |
| Fixtures aktuelle | `node artifacts/club-empire/game/fixtures/generate-upgrade-saves.mjs --check` og `node artifacts/club-empire/scripts/test-saves/generate.mjs --check` | ok |
| Flag har effekt | `--only=contracts-flags`, `--only=tfa-profile`, `--only=production-profile` (Spor E udvider) | PASS; alle runde 3-flag findes i `tf-a`- og `production`-listen, D2-flagene er fjernet |
| Hemmeligheder | `--only=signing-secrets-guard` + manuel scanning (afsnit 7) | PASS, ingen nye fund |

## 1. Nye spillere
| Område | Automatisk | iPhone (TF-B) |
|---|---|---|
| Ny klub, startbeløb uændret | E `engine`, `engine.rules`, `save-gamecontext` (newClub med/uden framework); NY baseline sæson 1 (kasse 356–358 efter sæson 1, `--compare`) | Slet app → installér → ny klub: startkasse og første skærm |
| Første handlinger / Road to League (F1, `onboarding.roadFirst`) | Spor B: headless check af "næste skridt"-modellen (altid ét mål, låste handlinger forklaret); F2: kør 5/15/30/60 min-simulering med flag ON/OFF → identisk økonomi (`r3-longrun --checkpoints` med `activeHours`) | Praktiske tests 5/15/30/60 min (Spor B's protokol): kan en ny spiller finde næste skridt uden hjælp? |
| Første kampdag + resultatbanner (F2, `ui.matchdayBanner`) | E `season-banner` (ingen overlap med sæsonbanner); Spor B: banner-model (resultat, kampdagsindtægt, S/U/T, ingen kø efter fravær); F2: banner ændrer ikke `g` (ren visning) | Banner vises kort og blokerer ikke; Reduce Motion; ingen kø efter 2 timers lukning |
| Første sæsonafslutning | E `season-banner`, `calendar-counters`, `league-milestones`; NY baseline sæson 1 (division 19, historik 1) | Sæsonbanner + What's New (D5) ved første sæsonskift |
| Progression | NY `r3-longrun` (division, kasse, stadion pr. checkpoint); E `office-balance`, `softlock`, `league-budget` | – |

## 2. Eksisterende spillere (opgradering)
| Område | Automatisk | iPhone (TF-B) |
|---|---|---|
| 1.2.0 → TF-B: klub, kasse, spillere, historik, trofæer, badges | **NY `upgrade-path`**: RC 1.2.0-fixtures `rc120-s25-mid`, `rc120-s125-mid` (historikring fuld) og de 5 Build A-saves (`early-10min`, `mid-10h`, `late-1000h`, `teams-60`, `teams-100`) indlæses via `loadSave` med flag off/tfb/on; E `save-compat`, `save-roundtrip`, `save-migration`, `rc120-oracle` | Opdatér en telefon med 1.2.0 (App Store/TF-build 7) til TF-B: klubnavn, kasse, trup, Trophy Room, sæsonnummer |
| TF-A → TF-B | **NY `upgrade-path`**: `tfa-new-10min`, `tfa-new-s25-mid`, `tfa-new-s125-mid`, `tfa-from-rc120-s25` (1.2.0 → TF-A → nu), skrevet af 77794eb med TF-A's flag | Ejerens TF-A-telefon opdateres til TF-B: alt bevaret, intet "nyt" migreringsvindue |
| Sæsonvisning korrekt (D5) | NY `upgrade-path` (kalender ON: `current` = skriverens / seniorsæson); E `calendar-b1`, `calendar-flags-off`, `calendar-clk`; Spor E: `calendar.youthSeasonLabel`-check; F2: probe mod `ref`/`display.seasonLabel` | "Season N" = seniorsæson på Club/League/History; ungdomssæson vises separat |
| Nye datafelter håndteres | NY `upgrade-path` (framework ON → `CURRENT_SCHEMA` + byte-identisk pre-schema-kopi; OFF → gemt save urørt, ukendte felter `sch`/`clk` bevaret; genindlæsning = no-op); E `save-framework`, `save-persistence-framework`, `save-budget`. **Runde 3 tilføjer ingen savefelter** (brief); F2: `upgrade-path` fejler, hvis et spor alligevel ændrer savet | – |
| Badges/trofæer aldrig lavere (L4 `badges.extended`) | NY `upgrade-path` (trin ≥ det skrivende build viste); NY `r3-longrun` `display.cabinet.badges` + probe for L4; Spor C2: check for nye trin (ingen økonomisk belønning: `claimed`/kasse uændret) | Trophy Room: tidligere optjente badges står der stadig |

## 3. Mobil (layout)
| Område | Automatisk | iPhone (TF-B) |
|---|---|---|
| Skærmstørrelser 320/375/390/430 pt | E `header-fit` (320 pt), `club-dock`, `club-stages`, `wp06b-design`; Spor A1: HUD-model for alle 5 tabs | iPhone SE-størrelse (hvis tilgængelig) og ejerens iPhone |
| Safe areas, statuslinje (TF-A-03, `ui.statusBarLight`) | Spor A1: statuslinjestil pr. skærm (headless); E `wp18-a11y` (kontrast) | **Kun iPhone:** statuslinjekontrast på alle skærme, Dynamic Island/notch |
| Tab bar / scroll-afstand (TF-A-05) | Spor A1: `dockLayout`/bundafstand; E `wp06-nav` | Sidste element synligt over tab bar på Club/Squad/League/Business/History |
| Lange navne (TF-A-06, `ui.nameFit`) | E `header-fit`, `league-names`; Spor A2: navnetilpasning + adgang til fuldt navn | Længste klub- og holdnavne; tryk for fuldt navn |
| Sammenfoldelige kort (TF-A-01, L3) | Spor A2: standardtilstand foldet (`squad.youthCollapse`), aldersprofil-model; F2: L3-probe mod `ref.L3` (sikkert/forventet) | Fold ud/ind, tilstand efter genstart |
| Modaler/bannere | E `season-banner`; Spor B: matchday-banner kø/overlap | Banner + modal samtidig; ingen overlap med HUD |
| Reduce Motion | E `wp18-a11y`, `accessibility` (flag `a11y.reduceMotion`) | Indstillinger → Reduce Motion ON: bannere/animationer |
| Dynamic Type (loft 1,3×) | E `wp18-a11y`, `wp06b-design` (12 pt gulv) | Største tekststørrelse: ingen afklip på Club/Shop |
| Baggrund og genåbning | E `offline`, `clock`, `league-calnext` (fix-cal-next), `save-gamecontext` | Luk app 5 min / 2 t / natten over → åbn: ingen kampe mens lukket, ingen bannerkø |
| Stadion L1 + veje/parkering (TF-A-02) | E `grounds`, `ground-assets`, `map-labels`; Spor D: L1-model; **F2: L1-probe mod `ref.L1`** (kapacitet, efterspørgsel, udsolgt, næste tribunepris; ærlig når tilbagebetaling ikke kan beregnes) | Veje/parkering tilpasset, ikke beskåret; L1-kort ved udsolgt stadion (sen save `tfa-new-s125-mid`) |

## 4. Køb og reklamer
| Område | Automatisk | iPhone (TF-B, sandbox) |
|---|---|---|
| Produkter og priser uændrede (F5 `shop.cardsV2`) | E `revenueCatProducts`, `shop-income`, `shop-error-text`; F2: diff af `CASH_SHOP_PACKS`/produkt-id'er mod 86b2565 = tom | Butik: priser fra App Store vist, "bedste værdi" dokumenterbar, juridisk link |
| Sandbox-køb, afbrudt køb, fejl | E `shopSession`, `shopSync`, `shopCredit`, `league-purchase`; E (DB) `shop.integration`, `hardening.integration`, `ownership.integration` | Køb i sandbox; afbryd i Face ID-dialog; flytilstand under køb; **A-NAV-15-fejlbeskeder (ikke endeligt godkendt)** |
| Restore og entitlements | E `shopSync` (restore), `shopCredit` (refusion/clawback) | Restore på samme Apple-ID; geninstallation |
| Reklamer og belønninger | E `adPolicy`, `adConsent`, `adContentRating`, `testAdsNotice`; F2: reklamefrekvens uændret (diff af `components/adPolicy.ts` mod 86b2565) | Sponsorbesked: belønning udbetales én gang; ingen live-reklamer i TF-B |
| Support/version (F7 `settings.support`) | Spor C1: version/build fra config, ingen automatisk afsendelse | Contact Support åbner mail med accept; support@as-studio.dk **skal oprettes og godkendes af ejeren før produktion** |

## 5. Langtid (sæson 1, 10, 25, 50, 100, 200, 250)
| Område | Automatisk | iPhone |
|---|---|---|
| Stadionkapacitet/efterspørgsel | **NY `r3-longrun`** `engine.stadium` + `ref.L1` | – (sen save på enheden: `tfa-new-s125-mid` via "Load test save" kun i interne builds) |
| Generationsskifte | NY `r3-longrun` `engine.squad` (aldre, pensioneret i alt, `retiringNow`) + `ref.L3` | – |
| Div 1-rekorder | NY `r3-longrun` `engine.league` + `ref.L2` (historikvindue: ring på 120 sæsoner) | – |
| Badges | NY `r3-longrun` `display.cabinet.badges` + `ref.L4` | – |
| Økonomi | NY `r3-longrun` `engine.income`, kasse, sæsonkæde-hash; E `office-balance`, `softlock`, `money` | – |
| Historik/arkiv | NY `r3-longrun` `engine.archive` (save-bytes, trofæer, alumni); E `save-budget`, `league-fuzz` | – |

## 6. Teknik
| Område | Automatisk | Manuelt |
|---|---|---|
| Typecheck | E `typecheck`, `typecheck:checks` (allowlist 9 fejl i 3 RC-filer, uændret) | – |
| Regression | Fuld suite (afsnit 0); NY `upgrade-path`; NY `r3-longrun --compare` | – |
| Sikkerhed | E `api-security`, `signing-secrets-guard`, `security.test` | Hemmelighedsscanning (afsnit 7) gentages på kandidaten |
| Ydelse | E `gameStore`, `save-budget` (T2: `SAVE_TIER=T2`); NY `r3-longrun` save-bytes | Kold start og tab-skift på enheden |
| Dataintegritet | E `league-determinism`, `league-corrupt`, `league-migrate`, `save-transfer`, `save-exportimport`; NY `upgrade-path` | – |
| Build-config og flag | E `contracts-flags`, `contracts-tuning`, `tfa-profile`, `production-profile`, `test-save-build-guard` (+ `--with-bundle-export`, når expo er tilladt) | `eas.json`-diff mod 86b2565 gennemlæses (kun flaglister ændret) |
| Ingen eksponerede hemmeligheder | E `signing-secrets-guard`; manuel scanning (afsnit 7) | – |

## 7. Hemmelighedsscanning (fase 1, 86b2565)
Kun fil og linje er angivet, aldrig værdier. Scannet: sporede filer, alle refs' historik for filtyper, og indhold efter mønstre (appl_/goog_/sk_/rcb_/strp_, private keys, AKIA, AIza, gh*_, xox*, ca-app-pub, postgres-URI med credentials, SECRET/TOKEN/PASSWORD/API_KEY-tildelinger).
- **Signeringsfiler** (.p12, .p8, .mobileprovision, .pem, .key, .cer, .jks, credentials.json, .env): ingen i træet. `signing-secrets-guard` er PASS (873 sporede filer). `credentials.json` og `.env` er ignoreret i `.gitignore`.
- **`.replit:25`:** RevenueCat **test**-nøgle (`test_`-præfiks). Allerede kendt.
- **`.replit:30`, `artifacts/club-empire/eas.json:15, 27, 41`, `game/tfa-profile.check.ts:54`:** `appl_`-nøgle, samme ene værdi alle 5 steder. Det er RevenueCats **offentlige iOS SDK-nøgle**, som er tilladt i klienten. Ingen `goog_`-nøgle.
- **RevenueCat secret keys (`sk_`/`rcb_`/`strp_`):** ingen.
- **Webhook-secrets i testkode** (`artifacts/api-server/tests/ownership.integration.ts:16-17`, `run-security-tests.mjs:30-31`, `shopSessionDomains.integration.ts:63`, `scripts/qa/legacy-110-client.ts:16-17`): de bruges kun mod lokale testservere (127.0.0.1 / `.invalid`-DB). Linjerne 16-17 i ownership-testen ligner tydeligt dummyværdier. De øvrige er ikke klassificeret ud fra selve værdien. **Ejeren bør bekræfte, at ingen af dem er de rigtige staging- eller produktions-webhook-secrets.**
- **AdMob-id'er** (`app.json:53-54`, `components/adPolicy.ts`, dokumentation): app-/unit-id'er er offentlige. Der er to præfiks-familier: Googles test-id'er (`3940…`) og klubbens egne.
- **`postgres://`-URI'er** i `.github/workflows/ci.yml:47` og `nightly-t2.yml:74` peger på en lokal CI-database (localhost).
- **`ascAppId`** i `eas.json:52, 57, 62` er App Store-app-id'et. Det er ikke en hemmelighed.
- **Fund uden for remote:** commit `9143eb2` ("Add new project assets and data files") findes **kun lokalt** på grenen `main` og tre `worktree-agent-*`-grene, ikke på nogen `origin/*`-gren. Den tilføjer `.env.laererlab-export/` med en databasedump (`LaererLab-Database.dump`, 0,56 MB) og en zip (2,5 MB) fra et andet projekt. **Den må ikke pushes.** Ejeren bør afgøre, om de lokale grene skal ryddes.

## 8. Upgrade-fixtures (fase 1)
| Fixture | Skrevet af | Indhold |
|---|---|---|
| `rc120-s25-mid`, `rc120-s125-mid` | RC 1.2.0 (390eac2), midlertidig worktree | mid-game og late-game (historikring fuld), midt i sæsonen |
| `tfa-new-10min`, `tfa-new-s25-mid`, `tfa-new-s125-mid` | TF-A (77794eb) med TF-A's flagliste, `newClub` med framework | ny klub tidligt/midt/sent |
| `tfa-from-rc120-s25` | RC 1.2.0 → TF-A `loadSave` (framework) → 3 sæsoner til | rigtig opdateringssti for testere |
| Build A `early-10min`, `mid-10h`, `late-1000h`, `teams-60`, `teams-100` | RC 1.2.0 (fastlåst sha256 i `tests/save/corpus.ts`) | eksisterende testsaves |

Generator: `artifacts/club-empire/game/fixtures/generate-upgrade-saves.mjs` (deterministisk; `--check`). Check: `artifacts/club-empire/game/upgrade-path.check.ts`.
