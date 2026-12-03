# 07 – Nyt siden den nuværende TestFlight-version

**Til:** ejeren. **Formål:** et samlet overblik over alt, der er nyt i release-kandidaten (forslag: 1.2.0) i forhold til den TestFlight-build, du har i dag. Kan bruges som grundlag for release notes og TestFlight "What to Test".
**Status:** intet af dette er merget, bygget eller testet på en iPhone. Alt er på branches/PR'er (06 §1).
**Opdateret 2026-12-03:** L1 RC-rettelser (D11) plus D12/D1/D2 (`claude/league-l1-ui` `e15ee92`), betalinger fase 2 (PR #7 `d57d005` + `3b36889`) og "Load test save" (`claude/test-save-loader` `5d3431d`, kun build A).

## Baseline: hvad er "den nuværende TestFlight-version"?

**Brugt som baseline: version 1.1.0, build 6, kode ca. som `main` @ `72d8c66` (2026-12-02 22:21, sidste "Published your App" før PR #1–#5).**

Sådan er det bestemt:
- `artifacts/club-empire/app.json` på `main` siger `version 1.1.0`, `buildNumber "6"`. Det blev sat i `db21bb5` ("Set iOS build number 6 for version 1.1.0", 2026-12-01 20:56). Ingen senere commit ændrer `app.json`.
- Native builds laves via Replit/Expo Launch fra det **publicerede** Replit-checkpoint (`docs/testflight-1.0.1.md`, 01 §1). Publiceringer efter `db21bb5`: `420e210` (12-01 21:03), `9201d9d` (12-01 21:57), `72d8c66` (12-02 22:21).
- PR #1–#5 blev merget i `main` 2026-12-03, **efter** sidste publicering. De er derfor ikke i build 6 og står som nyheder nedenfor.

**Usikkerhed:** repoet viser ikke, hvilket checkpoint build 6 faktisk blev bygget fra. Er den bygget før 2026-12-02 22:21, er også `a4c5f4a`/`529f331` (AdMob-samtykke/UMP, sponsorbesked, shop-API) nyt for dig. Tjek upload-tidspunktet for build 6 i App Store Connect → TestFlight. Hvis der findes en build 7+, er baseline en anden.

---

## Gameplay: ungdomsligaer (L1)
Kilde: `claude/league-l1-core` `878e031` + `claude/league-l1-ui` `f72b966`, rettelser i `e15ee92` (se næste afsnit).

- **Fire ungdomsligaer**: Children (5v5), Youth (8v8), Talent og Academy (11v11). Divisioner, 6 hold pr. gruppe, op- og nedrykning. Senior-ligaen er uændret.
- **Fælles kampdag hver 5. aktive minut**. HUD viser `MATCHDAY n · m:ss`. Kampe spilles **kun, mens appen er åben**, aldrig offline.
- **Alle klubbens hold spiller**: A–C er "stigehold" i ligaen. Alle øvrige hold spiller **Development League** (kampe mod jævnbyrdige modstandere, ingen op/ned, ingen penge).
- **Development-resultater med rigtige scorer** (fx 3–1).
- **Playoff-prognose** ("if the season ended now") på afdelingskort og holdside; bruger samme regler som selve playoff'en. Kilde: L1 UI `f72b966`.
- **Ladder Playoff**: ved sæsonslut møder den bedste Development-gruppevinder klubbens lavest placerede stigehold. Vinderen får stigepladsen. Taberen skal vente **2 sæsoner**, før den kan udfordre igen.
- **Permanente holdnavne** (fx "Oldwharf Oaks"). Navnet følger holdet og dets historik; bogstavet A/B/C er kun en rolle, der følger placeringen.
- **Division 1-regel 'merit'**: det hold, der rykker op, får pladsen; søsterholdet viger. "Champions – promotion blocked" kun når to egne hold rykker op samtidig. *Ikke endelig, se beslutninger.*
- **Walkover**: et hold med for få spillere taber 0–3, men får ingen bøde. Advarsel og "Promote N ready"-knap før det sker.
- **Klubfølelse**: CLUB FIRST-øjeblikke, Next Ambition, pengefri badges, Record book, Top Scorer of the Season, HOMEGROWN-spillere med karrierespor.

## L1 RC-rettelser til 1.2.0 (D11) og D12/D1/D2
**D11** er ejerbeslutningen "alle fem små rettelser + robust perf-test uden at skjule rigtige problemer": L1 (perf-test måles relativt og med selvtest, så et rigtigt 2× langsommere matchday fejler), L2, L3, L6 og L8 nedenfor.
Kilde: `CLAUDE_REVIEW/league-system/12-l1b-ui-status.md` afsnittet "1.2.0 RC-rettelser" (`claude/league-l1-ui` `e15ee92`). Ingen ny gameplay; annoncefrekvens, offline-regler og RevenueCat/AdMob/EAS-config er urørte.

- **Omdøbte holdnavne (D12):** 24 ord i navnelisten er udskiftet, fordi de var varemærker, rigtige stednavne eller kendte klubbers kælenavne (fx "Elmstead" → "Hollyquay", "Stillwater" → "Starlingford", "Stags" → "Hedgehogs", "Greens" → "Rowans"). 42 % af navnene er uændrede; de øvrige ændres kun i det ene ord. Spillere fra en tidligere L1-testbuild vil se nye navne. Kilde: `names.ts` `REPLACED_WORDS`, check `league-names`.
- **Dobbelt walkover i Ladder Playoff (L2):** kan ingen af holdene stille hold, spilles playoff'en ikke: "Ladder Playoff not played: neither … could field …", 0–0, stigeholdet beholder pladsen, intet møntkast. Enkelt walkover har sin egen tekst. Kilde: check `league-forfeit` §E.
- **Ét milepælsbudskab (L8):** "League milestone: first match. $5 added to your cash" i stedet for toast + ekstra "+$5" ved HUD-chippen. Kilde: `league-ui-data`.
- **Holdbogstav bevares ved tilbagetrækning (L3)** og **robust karantæne-backup** (`lsq` valideres og trimmes, L6).
- **D1:** `capPriority: 'merit'` er målt over 1.000 timer mod 'letter' og "top-half hold" (kun simulering). Ingen regelændring. Kilde: `16-merit-konsekvenser.md`.
- **D2:** det skrøbelige balancetjek ("3 af 6 seeds når Division 1") er erstattet af et bånd over 48 seeds og et eksakt "blind-autopilot"-tjek. Konklusion: faldet var et autopilot-artefakt, ikke en ændring i spillet. Kilde: `14-milepaele-oekonomi.md` §6.
- Verifikation ifølge 12-status: `pnpm test --require-db` 37 PASS / 0 FAIL / 1 SKIP på en isoleret Postgres, `expo export` ios/web exit 0. Ikke kørt på en iPhone.

## Økonomi
- **Milepæls-udbetalinger**: $5 første kamp, $10 første sejr, $20 hold i to ligaer, $25 første titel. **$60 i alt, én gang pr. klub.** Gamle saves får badges uden penge. Kilde: L1 core `a7fcefe`, `14-milepaele-oekonomi.md`.
- **Sikkerhedsnet mod gæld**: offline-tid kan ikke længere trække kassen under 0 (eller gøre en gæld større). **Gratis redningsrekrut** (højst én pr. 5 aktive min), når klubben sidder fast. Kilde: PR #9.
- **Rebalancering**: `moneyGrowth 1,4 → 1,3`, `costGrowth 1,45 → 1,35`. Tempoet til Division 1 i aktive timer er stort set uændret, men **igangværende saves tjener op til ~4× mindre** midt i forløbet. Migreres én gang pr. save. Kilde: PR #10.

## Ydeevne
- **Kun HUD'en opdateres hvert sekund**: skærme gentegnes 2 i stedet for 600 gange pr. 600 ticks; skjulte faner er sat på pause. Kilde: PR #8.
- **Ligaskærme med mange hold** er memoiserede: 0 ekstra renders pr. tick op til 100 hold. Kilde: L1 UI.
- Squad-rækker tegnes ikke om hvert sekund. Kilde: PR #2.

## Betalinger og integritet
- **Isoleret testøkonomi (F-01):** serveren binder hver wallet til miljøet i dens første verificerede køb. Sandbox-køb (TestFlight, Apples App Review) leveres i en testøkonomi og krediterer **aldrig** en produktions-wallet. Kontanter flyttes aldrig mellem wallets. Ingen særregler for revieweren. Sandbox-køb er slået til som standard i alle builds. Kilde: PR #7 `3b36889`, `payments-app-review-and-activation.md` §1.
- **Remove Ads følger køberen:** ejerskab pr. køb (`MILJØ:original_transaction_id`), flyttes kun af en autentificeret RevenueCat `TRANSFER` (restore efter geninstallation eller på en anden enhed). **Sponsorbonus højst én gang pr. køber pr. døgn**, uanset wallets/enheder. Kilde: samme, §2.
- **Live-køb kræver fem kontakter:** `ENABLE_APPLE_PRODUCTION_PURCHASES`, `REVENUECAT_PRODUCTION_WEBHOOK_SECRET`, ejerens aktiveringspost i DB'en (`scripts/shop-activation.mjs … --confirm ACTIVATE-LIVE-PURCHASES`), verificeret Production-webhook og app-version ≥ minimum (header `x-club-empire-app-version`). 1.1.0 får HTTP 426 før Apple-arket åbnes; **hvad 1.1.0 viser brugeren, afventer QA**. Kræver DB-migration 0002 (11 §0.2). Kilde: samme, §3, og `08-betalinger-raekkefoelge.md` §8.
- **Refusioner trækkes tilbage** (præcis én gang, kassen går aldrig under 0). Genindsat refusion giver beløbet tilbage. Remove Ads fjernes ved refusion og gendannes ved genindsættelse. Kilde: PR #7.
- Kun refusioner med `cancel_reason = CUSTOMER_SUPPORT` giver tilbagetrækning; misbrugsflag ved ≥ 2 refusioner på 90 dage (kun log). Kilde: PR #7 `d4ab2fa`.
- **Shop-sessioner pr. server-domæne og pr. store-miljø**: staging og produktion deler ikke wallet. Kun `club-empire.replit.app` overtager 1.1.0's gamle session (R11 løst); TestFlight bruger en separat sandbox-slot. Kilde: PR #7 `238e840`, `d57d005`, `3b36889` (08 §10).
- Ligaen kan **ikke** påvirkes af køb (ingen køb af kampe, point eller spillere i ligaen). Kilde: L1 core (`league-purchase`-check).

## UI og tilgængelighed
- **League-fanen som hub** (Matchday | Trophies), ét **matchday-banner** pr. kampdag, **holdsider**, ligakort på hver afdeling i Squad. Kilde: L1 UI.
- **Skalerbart holdoverblik** (Squad › Team view) til 5–100 hold, med "Train <hold>" på hvert hold. Kilde: L1 UI.
- **Engangs-toast for milepæle** ("League milestone: first match. $5 added to your cash"). Kilde: L1 UI `e15ee92` (L8).
- **VoiceOver**: knapper/faner med roller, labels og tilstand; resultater læses op én gang. **Større trykflader** og **bedre kontrast**. Kilde: PR #2 + L1 UI.
- **Bekræftelse** før Sell/Release og andre irreversible handlinger. Kilde: PR #2.
- "LEAGUE PAUSED"-besked med vejledning, når der er under 11 seniorer. Kilde: PR #4.
- Store beløb vises læsbart (T/Qa, derefter videnskabelig notation). Kilde: L1 UI.

## Saves og sikkerhed
- **Backup af saven** efter hver vellykket indlæsning. En ulæselig save gemmes som kopi, og backuppen indlæses. Kilde: PR #4.
- **Pre-league-backup**: saven fra før ligaen gemmes én gang og overskrives aldrig. Kilde: L1 core.
- **Nedgradering er sikker**: 1.0.1/1.1.0 bevarer ligadata uændret; 1.0.0 afviser 1.1+-saves uden at skrive. Kilde: L1 core, `09-migrationssikkerhed.md` §4.1.
- Uret: en enkelt urændring slår ikke længere offline-indtjening fra; modstandere løftes højst én gang pr. sæson; v1-saves migreres korrekt; gemmefejl vises. Kilde: PR #4.
- **"Load test save" (kun build A):** et kort på More i den interne testbuild kan indlæse fem syntetiske saves (op til 100 hold) eller indsat JSON i et separat test-namespace (`club-empire/test-slot/v1/`). Egen save sikkerhedskopieres og skrives aldrig; "Restore previous save" kontrollerer, at den er uændret. Kræver `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT=true` **og** en ikke-produktions-`EXPO_PUBLIC_DOMAIN`; findes ikke i den offentlige build. Ikke til release notes. Kilde: `claude/test-save-loader` `5d3431d`, `09-load-test-save.md`.
- **Ubrugte iOS-tilladelser fjernet** (lokation, kamera, mikrofon, fotos, motion). Kilde: PR #6.
- **Backend**: overlever DB-genstart, JSON-fejl uden lækager, sikkerheds-headers, rate limits, pæn nedlukning. Kilde: PR #3.

## Annoncer (politik uændret)
- **Samme antal interstitials** som før: kun Senior-kampe tæller (hver 2. Senior-kamp, ≥ 4 s uden tryk). Ungdomskampe tæller aldrig. Kilde: L1 UI, `adPolicy.check` (59→59, 29→29, 19→19).
- **Ingen annonce oven på matchday-banneret**: en forfalden annonce venter, til banneret (6 s) er væk. Typisk **+1 s** senere end før; hos en aktiv spiller kan en enkelt annonce komme op til ~40 s senere. Foreløbigt accepteret af dig.
- Ingen ændring af AdMob-units, live-ads-flag eller samtykke.

## Kendte begrænsninger
- Intet er testet på en fysisk iPhone; screenshots er web-renders. Kilde: `12-l1b-ui-status.md`.
- Playoff-prognosen er en prognose: én runde før sæsonslut rammer den ~88 %; på sluttabellen 100 %. Kilde: 12-status, `league-playoff-forecast`.
- Division 1 med 'merit' giver hyppige skift af klubbens Division 1-hold (ping-pong, ~50 % af sæsonerne i simuleringer). Kilde: `15-division1-prioritet.md`.
- Flere hold kan få samme kælenavn; lange navne afkortes i den fulde tabel.
- Stor stress-save (60 hold, 1.000 t) er 207 KB ligadata; grænsen er hævet til 220 KB. Gemmetid på iPhone er ikke målt.
- Rebalancen gør igangværende klubber langsommere midt i forløbet; bør stå i release notes. Kilde: PR #10.
- `ShopSync` gentegner shop-skærmen oftere end nødvendigt (lille perf-tab). Kilde: integrationsrapport.
- "Load test save" er bygget, men UI'en er ikke klikket igennem på en enhed (09 §5.1). Et sandbox-køb, mens en test-save er aktiv, lander i test-saven. Kilde: `09-load-test-save.md` §3.5.
- Refusions-event-navne fra RevenueCat er ikke bekræftet med en rigtig refusion; det sker først efter aktivering (08 §9, fase G). Kilde: PR #7.
- Ældre spillere fra en L1-testbuild ser andre holdnavne efter D12.

## Ikke med i denne version
- **L2** (næste ligatrin) og alt, der ikke er i L1.
- **Visuelle opgraderinger** (ny grafik, animationer, stadionvisuals).
- "Top-half hold"-reglen for Division 1 (kun et forslag).
- "Load test save" i den offentlige version (kun build A).
- Live-annoncer og aktivering af live-køb: separate ejerbeslutninger (Gate 3; aktivering først efter Apples godkendelse, 08 §8).

## Beslutninger, der påvirker indholdet
Se `06-release-candidate-plan.md` §9: Division 1-regel (D1), balance-re-baseline (D2), tidlige $15 milepæle (D3), save-grænse 220 KB (D4), R11 (D5), R12 (D6), "Load test save" (D7), merge af PR #7 (D8), annoncetiming (D9), samt L1 RC-rettelser (D11 = ejerbeslutningen "alle fem små rettelser + robust perf-test uden at skjule rigtige problemer": L1 perf-test, L2 dobbelt walkover, L3 bogstav efter tilbagetrækning, L6 `lsq`-validering, L8 ét milepælsbudskab) og D12 (omdøbte navne), begge i `e15ee92`. Ifølge `08-betalinger-raekkefoelge.md` §10 er D5 løst i koden og D6 løst af de fem kontakter og testøkonomien; 06 opdateres separat.
