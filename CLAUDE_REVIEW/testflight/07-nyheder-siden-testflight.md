# 07 – Nyt siden den nuværende TestFlight-version

**Til:** ejeren. **Formål:** et samlet overblik over alt, der er nyt i release-kandidaten (forslag: 1.2.0) i forhold til den TestFlight-build, du har i dag. Kan bruges som grundlag for release notes og TestFlight "What to Test".
**Status:** intet af dette er merget, bygget eller testet på en iPhone. Alt er på branches/PR'er (06 §1).

## Baseline: hvad er "den nuværende TestFlight-version"?

**Brugt som baseline: version 1.1.0, build 6, kode ca. som `main` @ `72d8c66` (2026-12-02 22:21, sidste "Published your App" før PR #1–#5).**

Sådan er det bestemt:
- `artifacts/club-empire/app.json` på `main` siger `version 1.1.0`, `buildNumber "6"`. Det blev sat i `db21bb5` ("Set iOS build number 6 for version 1.1.0", 2026-12-01 20:56). Ingen senere commit ændrer `app.json`.
- Native builds laves via Replit/Expo Launch fra det **publicerede** Replit-checkpoint (`docs/testflight-1.0.1.md`, 01 §1). Publiceringer efter `db21bb5`: `420e210` (12-01 21:03), `9201d9d` (12-01 21:57), `72d8c66` (12-02 22:21).
- PR #1–#5 blev merget i `main` 2026-12-03, **efter** sidste publicering. De er derfor ikke i build 6 og står som nyheder nedenfor.

**Usikkerhed:** repoet viser ikke, hvilket checkpoint build 6 faktisk blev bygget fra. Er den bygget før 2026-12-02 22:21, er også `a4c5f4a`/`529f331` (AdMob-samtykke/UMP, sponsorbesked, shop-API) nyt for dig. Tjek upload-tidspunktet for build 6 i App Store Connect → TestFlight. Hvis der findes en build 7+, er baseline en anden.

---

## Gameplay: ungdomsligaer (L1)
Kilde: `claude/league-l1-core` `878e031` + `claude/league-l1-ui` `f72b966`.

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

## Økonomi
- **Milepæls-udbetalinger**: $5 første kamp, $10 første sejr, $20 hold i to ligaer, $25 første titel. **$60 i alt, én gang pr. klub.** Gamle saves får badges uden penge. Kilde: L1 core `a7fcefe`, `14-milepaele-oekonomi.md`.
- **Sikkerhedsnet mod gæld**: offline-tid kan ikke længere trække kassen under 0 (eller gøre en gæld større). **Gratis redningsrekrut** (højst én pr. 5 aktive min), når klubben sidder fast. Kilde: PR #9.
- **Rebalancering**: `moneyGrowth 1,4 → 1,3`, `costGrowth 1,45 → 1,35`. Tempoet til Division 1 i aktive timer er stort set uændret, men **igangværende saves tjener op til ~4× mindre** midt i forløbet. Migreres én gang pr. save. Kilde: PR #10.

## Ydeevne
- **Kun HUD'en opdateres hvert sekund**: skærme gentegnes 2 i stedet for 600 gange pr. 600 ticks; skjulte faner er sat på pause. Kilde: PR #8.
- **Ligaskærme med mange hold** er memoiserede: 0 ekstra renders pr. tick op til 100 hold. Kilde: L1 UI.
- Squad-rækker tegnes ikke om hvert sekund. Kilde: PR #2.

## Betalinger og integritet
- **I produktion krediterer kun rigtige App Store-køb**; sandbox/TestFlight ignoreres, når serverflaget er slået til. Kilde: PR #7.
- **Refusioner trækkes tilbage** (præcis én gang, kassen går aldrig under 0). Genindsat refusion giver beløbet tilbage. Remove Ads fjernes ved refusion og gendannes ved genindsættelse. Kilde: PR #7.
- Kun refusioner med `cancel_reason = CUSTOMER_SUPPORT` giver tilbagetrækning; misbrugsflag ved ≥ 2 refusioner på 90 dage (kun log). Kilde: PR #7 `d4ab2fa`.
- **Shop-sessioner pr. server-domæne**: staging og produktion deler ikke wallet. Kilde: PR #7 `238e840`.
- Ligaen kan **ikke** påvirkes af køb (ingen køb af kampe, point eller spillere i ligaen). Kilde: L1 core (`league-purchase`-check).

## UI og tilgængelighed
- **League-fanen som hub** (Matchday | Trophies), ét **matchday-banner** pr. kampdag, **holdsider**, ligakort på hver afdeling i Squad. Kilde: L1 UI.
- **Skalerbart holdoverblik** (Squad › Team view) til 5–100 hold, med "Train <hold>" på hvert hold. Kilde: L1 UI.
- **Engangs-toast for milepæle** ("Club milestone: first match · +$5"). Kilde: L1 UI.
- **VoiceOver**: knapper/faner med roller, labels og tilstand; resultater læses op én gang. **Større trykflader** og **bedre kontrast**. Kilde: PR #2 + L1 UI.
- **Bekræftelse** før Sell/Release og andre irreversible handlinger. Kilde: PR #2.
- "LEAGUE PAUSED"-besked med vejledning, når der er under 11 seniorer. Kilde: PR #4.
- Store beløb vises læsbart (T/Qa, derefter videnskabelig notation). Kilde: L1 UI.

## Saves og sikkerhed
- **Backup af saven** efter hver vellykket indlæsning. En ulæselig save gemmes som kopi, og backuppen indlæses. Kilde: PR #4.
- **Pre-league-backup**: saven fra før ligaen gemmes én gang og overskrives aldrig. Kilde: L1 core.
- **Nedgradering er sikker**: 1.0.1/1.1.0 bevarer ligadata uændret; 1.0.0 afviser 1.1+-saves uden at skrive. Kilde: L1 core, `09-migrationssikkerhed.md` §4.1.
- Uret: en enkelt urændring slår ikke længere offline-indtjening fra; modstandere løftes højst én gang pr. sæson; v1-saves migreres korrekt; gemmefejl vises. Kilde: PR #4.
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
- Testsaves kan ikke indlæses på en TestFlight-build ("Load test save" er ikke bygget). Kilde: 06 §7.
- Refusions-event-navne fra RevenueCat er ikke bekræftet med en rigtig refusion. Kilde: PR #7, R12.

## Ikke med i denne version
- **L2** (næste ligatrin) og alt, der ikke er i L1.
- **Visuelle opgraderinger** (ny grafik, animationer, stadionvisuals).
- "Top-half hold"-reglen for Division 1 (kun et forslag).
- "Load test save"-import.
- Live-annoncer og produktionskøb slået til: det er separate ejerbeslutninger (Gate 3, R12).

## Beslutninger, der påvirker indholdet
Se `06-release-candidate-plan.md` §9: Division 1-regel (D1), balance-re-baseline (D2), tidlige $15 milepæle (D3), save-grænse 220 KB (D4), R11 (D5), R12 (D6), "Load test save" (D7), merge af PR #7 (D8), annoncetiming (D9).
