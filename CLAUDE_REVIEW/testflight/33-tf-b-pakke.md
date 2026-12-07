# 33 – TF-B-pakke: 2.0.0 (9) til godkendelse

**Dato:** 7. december 2026. **Til:** ejeren.
**Status:** klar til din beslutning. **Der bygges intet før dit svar "godkendt build TF-B".**

## 1. Hvad der bygges

| | |
|---|---|
| Commit | **`1bbaaff`** på `claude/next-integration` |
| Version | **2.0.0 (9)**, EAS-profil `tf-a`: staging, Apple sandbox, testreklamer, "Load test save" |
| Flag | 36 flag, som i tabellen i [31](31-tf-b-hjemme.md). Det er præcis `launchFlags('tf-a')`. |
| Produktion senere | 2.0.0 (10), profil `production`: de samme flag plus `settings.privacyPolicy` og live-reklamer. Kræver din særskilte godkendelse. |
| Indhold | D2, D5, F1–F7, L1–L4, TF-A-01..06. Alt er bag flag. Med flagene OFF opfører appen sig som RC/TF-A. |

Build-vejledning: [31](31-tf-b-hjemme.md). iPhone-tjekliste: [32](32-tf-b-iphone-test.md), prioriteret i P1, P2 og P3.

## 2. Gennemførte tests

Alle tests er faktisk kørt, med logfiler.

| Test | Commit | Resultat |
|---|---|---|
| Fuld suite `run-checks --skip-shop` | `1bbaaff` | **90 bestået, 0 fejlet, 1 sprunget over** (`capture-office-baseline`, bevidst); 1 afventende (A-SAV-22, venter på TF1-orakel) |
| Fuld suite med database og bundle-eksport (T2-full) | `4f3ecb0` | **91 bestået, 0 fejlet, 1 sprunget over**; shop-integration 28/28; migrationer OK |
| T2-seeds 1–20 (league-fuzz og save) | `4f3ecb0` | **60/60 bestået** |
| Langtidskørsel, 250 sæsoner, 3 seeds, alle flagmiljøer, mod RC 1.2.0 og TF-A | `4f3ecb0` | **0 afvigelser** i motor, økonomi og ligatilstand |
| Opgraderingssti for saves (RC 1.2.0 og TF-A → TF-B), 4 flagmiljøer | `4f3ecb0` | **272/272 pr. miljø** |
| Køb, reklamefri status og clawback ved opgradering | `4f3ecb0` | **99/99 pr. miljø**; køb- og reklamekode uændret siden RC |
| Regressionsmatrix, 6 seeds × 4 miljøer × 3.000 trin | `4f3ecb0` | **24/24 identiske** med flag OFF |
| Reklametiming, 6 seeds × 4 miljøer, ca. 22 sæsonskift | `4f3ecb0` | **0 afvigelser** fra RC |
| Samlet flagliste, røgtest (45 saves × 4 flagsæt) | `1bbaaff` | bestået (4.209 assertions) |
| Visuel kontrol, web, 320/390/430 pt, 3 klubtilstande | `4f3ecb0` (+ N1 ved `1bbaaff`) | alle 8 rettelser bekræftet; kun kosmetiske fund tilbage |
| Uafhængig slutgennemgang (integration, 5 krav) | `71ff7f0`, delta `4f3ecb0` og `1bbaaff` | **GO med kendte fejl**; ingen blokerende og ingen større fejl tilbage |

Mellem `4f3ecb0` og `1bbaaff` er der kun ændret visning: dockprisen vises først, og tap-spærrens nøgle inkluderer nu mål og pris. Ingen motor-, save-, økonomi-, eas.json- eller flagfiler er ændret. Den fulde suite og røgtesten er kørt igen på `1bbaaff`.

**Ikke testet:** fysisk iPhone, VoiceOver, Dynamic Type, iOS 26's native fanebjælke, Mail-vinduet og de rigtige butikskort i StoreKit-sandkassen. Det sker i P1–P3.

## 3. Dine fem krav til slutgennemgangen

1. **Sporene virker sammen:** Club, League/Squad, Shop og History er gennemgået med den fulde flagliste. Bannere stables ikke. Fundne overlap er rettet.
2. **Alle senere rettelser er uafhængigt gennemgået:** ét slutreview og to delta-reviews.
3. **Saves, økonomi og køb er uændrede:** se tabellen. Der er ingen nye save-felter.
4. **Produktion og test er adskilt:**
   - build 9 bruger staging og testreklamer; build 10 bruger produktion og live-reklamer;
   - test-save-import blokeres i produktion;
   - produktionsdomænet blokeres i tf-a;
   - testappen kan ikke gennemføre rigtige produktionskøb.
5. **Fejl er klassificeret:** se punkt 4.

## 4. Kendte fejl

Ingen er blokerende for TF-B.

| # | Alvor | Hvad | Plan |
|---|---|---|---|
| K1 | Mindre (kun på enhed) | Ved de største tilgængelighedsstørrelser (> 2×) kan dockprisen løbe ud over kolonnen. Den bliver ikke afkortet. | P3-tjek på iPhone |
| K2 | Mindre (ejervalg) | HUD-genvejsknapperne skifter handling uden 1 s-spærre, som i RC 1.2.0. De kan kun købe, aldrig sælge, og viser altid pris. | Dit valg efter TF-B |
| K3 | Kosmetisk (ejervalg) | Samme pladskøb kan stå op til 3 steder på Club. Sent i spillet kan der stå to "Next:"-mål. | Spørgsmål i [32](32-tf-b-iphone-test.md) |
| K4 | Kosmetisk | Fodnoten under tilbagebetalingstid nævner ikke tilfredshedseffekter (i langtidskørslen havde de ingen effekt). | Spørgsmål i 32 |
| K5 | Kosmetisk | Dock-undertekst afkortes efter prisen; sen klub på 320 × 568 har en højere top. | Efter TF-B |
| K6 | Kosmetisk (findes også i RC/TF-A) | Små tekstfejl ("Needs 1 more players", "1 COACHES"); fanenavne afkortes på 320 pt; kontrast 4,15:1 på små knapundertekster. | Efter lancering |
| K7 | Senere forbedring | Stadion og parkering overlapper ved meget store stadioner. | Godkendt som senere forbedring |
| K8 | Info | `fci-staging.replit.app` og `cdp.expo.dev` blev forsøgt kontaktet under testkørsler i sandkassen. Det blev afvist, og intet blev sendt. Testene selv brugte kun lokal trafik. | Ingen handling |

## 5. Anbefaling

**GO for TF-B fra `1bbaaff`.**

- Alle automatiske, visuelle og uafhængige kontroller er grønne.
- Spilmotor, økonomi, saves, køb og reklametiming er bevist uændrede.
- Dine regler (Make room, pris før handling, ærlig tilbagebetalingstid) er implementeret og testet.

Den endelige godkendelse af funktionerne sker først efter din iPhone-test.

**Næste skridt efter dit "godkendt build TF-B":** du bygger efter [31](31-tf-b-hjemme.md) og tester efter [32](32-tf-b-iphone-test.md), P1 først. Produktion (build 10), App Store Connect, privatlivspolitik, AdMob og migrationer kræver hver især din særskilte godkendelse.

## Dokumentation

- Reviews og visuelle rapporter: `CLAUDE_REVIEW/impl/runde3/tfb/`
- Status pr. beslutning: `CLAUDE_REVIEW/impl/runde3/status.md`
- Flageffekter: `CLAUDE_REVIEW/impl/runde3/flag-effekt.md`
