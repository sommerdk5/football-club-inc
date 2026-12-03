# Ledelsesrapport – Football Club Inc. – Idle Football Tycoon

**Udgangspunkt:** commit `72d8c66`, version 1.1.0, iOS-build 6 · **Dato:** 3. december 2026 · **Team:** 10 specialistroller, heraf 7 analyseagenter og 3 implementeringsagenter, der arbejdede parallelt i isolerede worktrees.

Intet er publiceret eller merget til `main`. Databasen, RevenueCat, AdMob og Apple er ikke ændret, og der er hverken foretaget køb eller aktiveret live-reklamer. Al test er kørt på syntetiske data og en lokal Postgres eller en midlertidig Postgres i CI.

---

## 1. Hvad der er undersøgt

| Område | Rapport | Metode |
|---|---|---|
| Arkitektur, fejl, kompatibilitet med gemte spil | `01-architecture-and-bugs.md` | 44 historiske saves fra 8 gamle commits, 1.000 sæsoner, 40.000 save/load-fuzz |
| Spildesign: første 5/15/30/60 min, rekruttering, administration, stadion, kampe, ligaer | `02-game-design.md` | Seedede sessionssimuleringer |
| Spiløkonomi efter 5/10/25/50/100/500/1.000 timer, fastlåsning, offline | `03-game-economy.md` | 1.000 timer simuleret fuldt (ikke ekstrapoleret), flere strategier og seeds |
| UX/UI, tilgængelighed, performance | `04-ux-ui.md` | Kodegennemgang, kontrastberegning af 49 farvepar, web-screenshots |
| Fastholdelse | `05-player-retention.md` | Sessionsmønstre: casual og aktiv |
| Reklamer og køb | `06-monetization.md` | Produkt- og placeringskatalog. Alle omsætningstal er antagelser |
| Betalingssikkerhed og SSV | `07-security.md` | 14 egne prober mod lokal DB, hemmelighedsscan, `pnpm audit` |
| Test og QA | `08-qa-testing.md` | Baseline før ændringer og CI |
| App Store-parathed | `09-app-store.md` | Tjekliste ✅/⚠️/❌, `expo config introspect` |
| Nye muligheder | `10-innovation.md` | 11 kandidater og 5 egne idéer |
| Udviklingsplan | `11-roadmap-draft.md` → **`12-udviklingsplan.md`** | |

**Tidligere specialistresultater:** Resultater fra tidligere agenter fandtes som `.agents/memory/*.md` (12 notater), `VERSION_1_1_REPORT.md` og 5 dokumenter i `artifacts/club-empire/docs/`. Der fandtes ingen separate specialistrapporter, så de er genskabt fra en ny analyse af den aktuelle kode (01–11).

## 2. Hovedkonklusioner

1. **Motoren og gemte spil er robuste.** 44/44 historiske saves indlæses uden tab, og fuzz-testen gav 0 NaN og 0 afvisninger. Fejlene sad i kanterne: ingen backup ved en ulæselig save, v1-migrering, urhop og genindlæsning midt i sæsonen. Alle disse er rettet i PR #4.
2. **Betalingssikkerheden er solid i kernen:** timing-sikker sammenligning, idempotens, quotes bundet til wallet og signaturkontrol af SSV. Der er dog ét højt fund før go-live: sandbox-køb krediterer også, når produktion er slået til.
3. **Den største risiko er spiloplevelsen, ikke koden:**
   - Klubben bliver fattigere, når ligaen starter (netto fra ca. $45/min til $3–9/min).
   - Der er ca. 2 timer uden milepæle før første kamp.
   - Indtjeningen inflaterer ×17.000 mellem time 5 og 100.
   - Alle strategier ender i samme plateau fra ca. time 50.
   - **Der er intet mål efter Division 1**, som nås efter 25–44 aktive timer.
4. **Der findes en næsten permanent gældsfælde.** En klub med kun seniorer, casual-spil og en frosset liga kræver 1.200–5.900 dage eller 277–1.292 Empire-køb at komme ud af. Det er i praksis pay-to-escape og strider mod jeres principper. Rettelsen er en økonomiændring og afventer din godkendelse.
5. **Køb overholder "forspring, ikke garanti".** 1.000 Empire-pakker ender i samme plateau som 0 pakker. Til gengæld er pakkernes reelle værdi lav efter ca. time 20, og annoncebelønningen på $20 er næsten værdiløs.

## 3. Hvad der er forbedret (pull requests)

| PR | Indhold | Lokal test | CI |
|---|---|---|---|
| [#1](https://github.com/sommerdk5/football-club-inc/pull/1) Fase 1: testfundament | `pnpm test` (samlet), GitHub Actions med midlertidig Postgres, ZIP fjernet (ikke-refereret snapshot af `a4c5f4a`; historikken er ikke omskrevet) | 15 bestået / 0 fejlet / 1 sprunget over | ✅ grøn |
| [#2](https://github.com/sommerdk5/football-club-inc/pull/2) Tilgængelighed og UX | VoiceOver-roller og -labels, oplæsning af toasts, kontrast (fx 3,86→6,32), trykområder, bekræftelse af Sell/Release, memoiseret squad-liste | 15 / 0 / 2 (ingen DB lokalt) | ✅ grøn |
| [#3](https://github.com/sommerdk5/football-club-inc/pull/3) Backend og sikkerhed | DB-genstart dræber ikke API'en, JSON-fejl, sikkerhedsheaders, nedlukning, rate limiting, SSV-tidsvindue og nøglerotation, 12 nye tests | 15 / 0 / 1 (13 shop-tests) | ✅ grøn |
| [#4](https://github.com/sommerdk5/football-club-inc/pull/4) Gemte spil og motor | Backup og gendannelse af ulæselige saves, v1-migrering, urhop, modstanderløft én gang pr. sæson, tolerance på 2 s, gemmefejl synliggøres, ligapause-besked, 4 nye checks | 19 / 0 / 1 | kører ved rapportens udarbejdelse |
| Denne PR: `CLAUDE_REVIEW` | Alle rapporter, simuleringer og testlogs | – | – |

**Merge-rækkefølge:** #1 først. Derefter #2, #3 og #4 i vilkårlig rækkefølge; de bygger på #1 og konflikter ikke indbyrdes (tjekket med `git merge-tree`). Når #1 er merget, kan base for #2–#4 skiftes til `main`.

**Økonomien er uændret:** 100-sæsoners tabellen og `office-balance` er byte-identiske i alle PR'er.

## 4. Tests, der er bestået (faktisk kørt)

- Baseline (`72d8c66`): typecheck ✅, 12 af 13 spilchecks ✅ med den dokumenterede kommando, `ground-assets` ✅ som ESM, og shop-integration ✅ mod isoleret DB.
- GitHub Actions (PR #1–#3): ✅ grøn. PR #4: lokalt 19/0/1, CI kører.
- 14 sikkerhedsprober ✅ (`test-results/security-probes.log`).
- **Ikke testet og må ikke betragtes som bestået:** native iOS-build, TestFlight, StoreKit/RevenueCat-sandbox, AdMob på enhed, VoiceOver, FPS og varme på iPhone. Miljøet har ingen iOS-simulator.

## 5. Fejl, der fortsat findes

| Alvor | Fejl | Hvor |
|---|---|---|
| Kritisk (design) | Intet mål efter Division 1; plateau fra ca. time 50 | 02, 03 |
| Kritisk (release) | App Store-buildet viser testannoncer og "Paused"-køb, hvis flag og gate ikke sættes korrekt | 06, 09 |
| Høj | Gældsfælde / pay-to-escape | 03 F3 |
| Høj | Indtægtsfald ved ligastart; kontingentparadoks; 2 timer uden milepæle | 02 |
| Høj | Sandbox-køb krediterer i produktionstilstand | 07 F1 |
| Høj | Ubrugte tilladelsestekster til location, kamera og mikrofon; intet link til privatlivspolitik; test- og sandbox-tekster kan ses i release | 09 |
| Høj | GameContext gentegner alle faner hvert sekund | 04 |
| Middel | Refusioner trækkes ikke tilbage; RevenueCat-testnøgle i repo og historik; betalte køb kan ende uleverede ved tabt wallet | 07 |
| Middel | Hyperinflation; faste belønninger bliver værdiløse | 03 |
| Middel | Gamle 1.0.0-saves beholder forældede `promotion`-værdier; `offlineHours` bruges ikke | 01 |
| Lav | Afhængighedssårbarheder kun i udviklingsværktøjer (`cross-spawn`, `minimatch`) | 07 |

## 6. Beslutninger, der kræver din godkendelse

1. **Merge af PR #1–#4** og godkendelse af denne rapport-PR.
2. **Gældssikkerhedsnet** (anbefalet: offline-afregning kan ikke trække kassen under 0, plus en redningsrekrut). Skal seniorer også ældes, når ligaen er frosset?
3. **Rebalancering** `moneyGrowth 1,3` / `costGrowth 1,35` (simuleret) – til 1.2 eller allerede i 1.1?
4. **Sandbox-kreditering i produktionstilstand:** skal TestFlight-testere kunne kreditere på produktionsserveren?
5. **Refusionspolitik:** skal refunderede køb trækkes tilbage?
6. **Rotation af RevenueCat-testnøglen.** Skal gøres af dig i RevenueCat.
7. **CORS-begrænsning, fail-closed ved ens hemmeligheder, og om Googles demo-ad-unit skal fjernes fra serverens allow-liste.**
8. **Fjernelse af `expo-location` og `expo-image-picker`** og et link til privatlivspolitikken. Du skal levere den endelige politiktekst.
9. **Remove Ads-prisen:** 39 eller 49 DKK?
10. **GameContext-refaktorering for performance** (mellemstor ændring).
11. **Roadmap-valg:** pokal som midtugekamp, belønninger som trofæer frem for cash, transfermarked parkeret, træningskampe fravalgt. Se `12-udviklingsplan.md` og punkterne i `11-roadmap-draft.md` §5.
12. **Branch protection på `main`** med CI som krav. Det er en indstilling i GitHub.

## 7. Næste udviklingsfase

1. **Straks efter din godkendelse:** merge #1–#4 og implementér de godkendte punkter fra §6 (gældsnet, release-blokkere, fjernelse af ubrugte tilladelser) i nye PR'er.
2. **Afslutning af 1.1:** TestFlight-build med iPhone-verifikation efter tjeklisten i `08-qa-testing.md` §6 og derefter App Store-indsendelse. Kræver dig, da der ikke er adgang til enheder eller App Store Connect herfra.
3. **1.2:** rebalancering med nyt 6-seed-sweep, skalerede belønninger, bedre første time, kampoplevelse, rekorder, Hall of Fame og historikbog.
4. **1.3–1.4:** pokal, bestyrelsesmål, rival, notifikationer, og derefter kontinental turnering, Legacy-stige og VIP-kapacitet. Se `12-udviklingsplan.md`.
