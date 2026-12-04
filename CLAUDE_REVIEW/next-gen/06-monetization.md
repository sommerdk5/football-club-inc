# 06 – Monetisering (next-gen): fair og bæredygtig indtjening uden pay-to-win

**Rolle:** Monetization Specialist · **Gren:** `claude/next-gen-design` (fra RC 1.2.0, d33e6e6) · **Dato:** 2026-12-04
**Bygger på:** `CLAUDE_REVIEW/06-monetization.md` (F-01–F-13, M1–M9), `03-game-economy.md` (F5, F6), `artifacts/club-empire/docs/payments-app-review-and-activation.md`, `docs/economy-rebalance-1.2.md`, `11-roadmap-draft.md`, `12-udviklingsplan.md`, `10-innovation.md`.
**Intet ændret** i spilkode, økonomi, priser, produkter, RevenueCat, AdMob eller App Store Connect.

**Mærkning:** **Gennemført (simulering/kodeanalyse)** = målt eller læst i kode i dag · **Antagelse** = planlægningstal uden live-data · **Anbefaling** = mit forslag, kræver ejerens beslutning.

> Alle omsætningstal i dette dokument er **antagelser**. Der findes ingen live-data. Tallene er til at sammenligne forslag, ikke til at budgettere.

---

## 1. Status og fund

### 1.1 Hvad 1.2.0 sælger (Gennemført: kodeanalyse)

| Element | Mekanik | Kilde |
|---|---|---|
| Club Cash (5 consumables, 9/19/39/79/179 DKK, ejeroplyst) | 12/30/70/150/340 min × passiv netto/min (gulv $4,45). Quote låses server-side før StoreKit. | `lib/api-zod/src/shop.ts`, `components/revenueCatProducts.ts` |
| Remove Ads (non-consumable) | Fjerner interstitials. Daglig sponsorbonus uden annonce, én pr. **køber** pr. døgn, overlever restore via `TRANSFER` | payments-doc §2 |
| Rewarded "sponsor message" | Fast **$20** pr. 24 t (`TEST_AD_REWARD_CASH`), stadig uændret | `shop.ts:55`, api `shop.ts:1341` |
| Interstitial | Hver 2. seniorkamp, kun ved naturlig pause. 12 kampe/aktiv time → **højst 6 pr. aktiv liga-time**, 0 før ligaen | `adPolicy.ts:38-77`, sim (12 kampe/t) |
| Isoleret sandbox-økonomi | Wallet bindes til SANDBOX/PRODUCTION ved første verificerede køb. Kontanter flyttes aldrig mellem wallets. Live-køb kræver 5 kontakter og app ≥ 1.2.0 | payments-doc §1, §3 |

Status for de gamle fund: **F-07** (ad-free efter geninstallation) er løst med `TRANSFER`-genafspilning og `purchaser_key`. **F-03** ($20) og **F-04** (Empire har samme min/DKK som Elite) er uændrede. **F-08** (Remove Ads 39 eller 49 DKK) er stadig ikke bekræftet fra App Store Connect. F-05/F-06 (interstitial-idle og intet tidsloft) er ikke genverificeret her.

### 1.2 "Forspring, ikke succes" målt på den rigtige motor (Gennemført: simulering)

`next-gen/simulations/monetization-paygap.ts` genbruger `economy-lib.ts` og den rigtige `calculateCashShopReward`. Balance 1.2 (`moneyGrowth 1,3`). 5 seeds × 60 aktive timer. Basisspiller: `managerPlus` (engageret gratis spiller). Output: `simulations/out/monetization-paygap.txt`.

| Profil | Betalt (DKK) | Liga (t) | Div 10 (t) | Div 5 (t) | **Div 1 (t), median (spænd)** | Købt cash / tjent cash |
|---|---:|---:|---:|---:|---|---:|
| Gratis | 0 | 2,8 | 15,1 | 20,9 | **37,7** (29–46) | 0 % |
| Gratis + skaleret rewarded (forslag R) | 0 | 3,3 | 15,8 | 21,8 | **37,8** (28–45) | 0,14 % |
| Starter (Club-pakke 19 DKK) | 19 | 2,3 | 15,0 | 20,2 | **31,7** (31–43, 1 seed ikke nået) | ~0 % |
| Empire ved start | 179 | **1,5** | 13,4 | 20,4 | **35,4** (28–57) | ~0 % |
| "Dolphin": Elite hver 10. time | 474 | 2,9 | 14,4 | 22,4 | **43,4** (34–56) | 0,18 % |
| "Whale": Empire hver time | 10.740 | 1,2 | 13,1 | 22,1 | **40,1** (34–48) | 4,8 % |

Fund:
1. **Forspringet er reelt, men kortvarigt.** Empire fremrykker ligastart med ca. 1,3 t og Division 10 med ca. 1,7 t (−11 %).
2. **Ingen garanteret succes.** Division 1 afgøres af trup og træning. Spredningen mellem seeds (±9 t) er større end effekten af selv 10.740 DKK. Princippet holder med god margin.
3. **Pengeværdien kollapser.** Seks Elite-pakker (474 DKK) svarer til 0,18 % af den cash, klubben selv tjener på 60 t. Det bekræfter 03 F5 på 1.2-balancen. Pakker giver mening de første ~10 timer og næsten ingen bagefter. **Konsekvens:** Club Cash kan ikke bære langsigtet omsætning uden at blive enten værdiløs (dårlige anmeldelser, refusioner) eller pay-to-win (hvis den skaleres op). Det langsigtede salg skal derfor være værdi uden kraft: identitet, indhold og bekvemmelighed.

### 1.3 Omsætning i dag og med forslag (Antagelse: model)

`next-gen/simulations/monetization-revenue-model.ts`: pr. 1.000 DAU, netto efter 25 % moms og 15 % Apple-provision (Small Business Program antaget). Annoncer er rapporteret eCPM omregnet til DKK. Alle 24 parametre har low/base/high og står i `out/monetization-revenue-model.txt`.

| Scenarie | Low | **Base** | High | ARPDAU base |
|---|---:|---:|---:|---:|
| Nuværende 1.2.0-model | 1.300 | **4.400 DKK/md** | 14.100 | 0,15 DKK (≈ $0,023) |
| + forslag P1–P5 (uden abonnement) | 2.800 | **7.600 DKK/md** | 20.600 | 0,25 DKK |
| + supporterklub-abonnement (P6) | 2.900 | 7.900 DKK/md | 21.200 | 0,26 DKK |

Fordeling i base, nuværende model: Club Cash 41 %, interstitials 35 %, Remove Ads 13 %, rewarded 11 %.

De største følsomheder (tornado, base 7.550): Club Cash-konvertering (6.650–9.050), sæsonkort-tilknytning (6.550–8.900), interstitial-eCPM (6.800–8.700) og Club Cash-ARPPU. Modellen holder DAU fast, så lavere DAU/MAU giver flere månedlige brugere og dermed mere IAP. Det er en modelartefakt og ikke et argument for lav stickiness.

**Vurdering (Antagelse):** Base-ARPDAU på ca. $0,02–0,04 er lav for genren. Den største løftestang er ikke flere annoncer, men produkter, der stadig har værdi efter time 10.

---

## 2. Forslag

Fælles regler for alle forslag:
- **Annonceantallet stiger ikke:** højst 6 interstitials pr. aktiv liga-time og højst 1 rewarded pr. døgn. Ændringer kræver ejerens beslutning.
- **Ingen tilfældige betalte belønninger.**
- **Ingen nedtællinger eller "kun i dag".**
- **Al købt fremgang skal bestå pay-gap-testen i afsnit 3.**

### P1 – Klubgarderoben: kosmetik for klubidentitet (crest, trøjer, stadiontemaer)

- **Hvad:** Direkte køb til fast pris, uden virtuel mellemvaluta:
  - **Crest-sæt:** nye former og rammer, fx "Grundlægger" og "Mesterstjerne".
  - **Trøjedesign:** striber, krave og udebanetrøje.
  - **Stadiontemaer:** sædefarver, lysmaster, bannere, klubhus-facade og dag/nat-belysning.
- **Byggegrundlag:** Spillet har allerede `club.crest/primary/secondary` (`engine.ts:56`), og crest tegnes på klubhus og kontorer (`GroundsArt.tsx:141-210`).
- **Fri og optjent kosmetik:** Et gratis grundsæt plus kosmetik, der optjenes via milepæle og trofæer. Det følger anbefalingen i `10-innovation.md`: prestige frem for cash. Identitet bliver dermed aldrig en betalingsmur.
- **Teknik:** Non-consumables med Restore. Det løser også en del af F-09 ("køb forsvinder ved ny enhed"). Ejerskab læses fra RevenueCat-entitlements, ikke fra den lokale save. Gratis og optjent kosmetik ligger i save. Kosmetisk tilfældighed bruger kun afledt hash og aldrig `g.rng`.
- **Pris (Anbefaling):** enkeltdele 9–19 DKK, temapakker 29–39 DKK. Højst 8–12 produkter ved start.

Spillerværdi **4** · Udvikling **M** (kode) / **L** (grafik) · Risiko **lav** · Indtjening **3** · Principtjek: ✅ ingen effekt på økonomi eller resultater.

### P2 – Sæsonkort uden FOMO ("Klubbens kapitel")

- **Struktur:** Kapitler på 4 uger. Hvert kapitel har et gratis spor og et premium-spor til **29 DKK**. Premium er et non-consumable pr. kapitel, ikke et abonnement.
- **Fremgang:** Kommer fra normalt spil: kampe, milepæle, trofæer og klubbeslutninger. Ikke fra annoncer, ikke fra login-streaks og ikke fra daglige "kom tilbage"-opgaver.
- **Omfang:** Et kapitel kan gennemføres på ca. 10–12 aktive timer. En casual-spiller (4 × 15 min/dag) bliver færdig på ca. 2–3 uger.
- **Ingen straf ved fravær:**
  - Ufuldført fremgang og købt premium forsvinder aldrig. Kapitlet kan gøres færdigt senere fra "Klubmuseet".
  - Premium kan købes med tilbagevirkende kraft.
  - Eksklusive genstande kommer tilbage til direkte køb efter ca. 6 måneder.
  - Ingen nedtælling i shoppen. Kapitlets slutdato står kun i kapitlet.
- **Belønninger:**
  - Gratis spor: trofæer og små kosmetiske genstande.
  - Premium-spor: 1 trøje, 1 stadiontema, crest-ramme og **højst 150 minutters reference-rate i cash pr. kapitel** (= én Elite-pakke).
  - Cash-loftet er bevidst lavere end "dolphin"-profilen i 1.2 (6 Elite på 60 t), som ikke gav forspring i Division 1.

Spillerværdi **4** · Udvikling **L** (indholdspipeline hver 4. uge) · Risiko **mid** (indholdsbyrde) · Indtjening **4** · Principtjek: ✅ hvis cash-loftet holdes, og fremgangen aldrig kræver køb.

### P3 – Rewarded-annoncer med respekt (samme antal, mere værdi)

- **Behold** loftet på 1 pr. døgn.
- **Erstat** $20 med **10 minutters reference-rate**, eller alternativt "fordobl denne offline-afregning", én gang dagligt på "Velkommen tilbage"-skærmen.
- **Simulering:** Den skalerede bonus udgør 0,14 % af den samlede cash over 60 t og ændrer ikke Division 1 (37,8 mod 37,7 t). Den er harmløs for balancen, men opleves som værdifuld.
- **Remove Ads-ejere** får samme skalerede bonus uden annonce. Det løfter værdien af Remove Ads uden at gøre gratisspillere fattigere.
- **Interstitial-hygiejne** (reducerer kun): mindst 4 min mellem annoncer, et dagligt loft (fx 20) og al touch registreret som aktivitet (F-05/F-06).
- **Effekt:** Opt-in ×1,5 er antaget i modellen og giver +240 DKK/md pr. 1.000 DAU (Antagelse).

Spillerværdi **3** · Udvikling **S** · Risiko **lav** · Indtjening **2** · Principtjek: ✅ · Kræver ejerens beslutning om $20 (`admob-decisions`).

### P4 – Starter- og værdipakker, og en ærlig værdistige

- **Klubstart (engangskøb, 19 DKK):** Club-pakke (30 min) + eksklusiv "Grundlægger"-crest og -trøje.
  - **Uden** Remove Ads, så 39 DKK-produktet ikke kannibaliseres.
  - Vises i shoppen fra første session, men aldrig som pop-up og uden udløb.
  - Simulering: ligastart 2,3 t mod 2,8 t gratis. Et mærkbart lille forspring.
- **Ret Empire:** 179 DKK → **400 min** (2,23 min/DKK mod Elite 1,90). Valgfrit: Elite 150 → 160 min. Det løser F-04.
- **Pakkeværdi efter time 10** (koordineres med økonomi):
  - Lad reference-raten tage højde for kampdagsindtjening med loft, fx `max(passiv, 0,25 × kampnetto/min)`.
  - **Eller** omdøb til "passiv indtjening", så forventningen bliver ærlig.
  - Krav: whale-andelen i pay-gap-testen må højst stige til 10 % (i dag 4,8 %), og Division 1-medianen må ikke falde med mere end 10 %.
- **Blødt dagligt loft:** 3 store pakker pr. døgn (spillerbeskyttelse, jf. 06 §4.1).

Spillerværdi **3** · Udvikling **S–M** (nye Apple-produkter) · Risiko **lav** · Indtjening **3** · Principtjek: ✅ (simuleret).

### P5 – Prisstige i DKK og USD (Anbefaling, skal verificeres i App Store Connect)

| Trin | DKK (moms inkl.) | USD (ekskl. sales tax) | Netto DKK* | Produkter |
|---|---:|---:|---:|---|
| 1 | 9 | 0,99 | 6,1 | Small, enkelt crest |
| 2 | 19 | 1,99–2,99 | 12,9 | Club, Klubstart, trøje |
| 3 | 29 | 2,99–3,99 | 19,7 | Sæsonkort premium, temapakke |
| 4 | 39 | 4,99–5,99 | 26,5 | Major, Remove Ads (F-08 afklares) |
| 5 | 79 | 9,99–11,99 | 53,7 | Elite, stor temapakke |
| 6 | 179 | 24,99 | 121,7 | Empire |

\*Netto = pris / 1,25 × 0,85. Brug Apples automatiske prisudligning fra USD-basen, og kontroller DKK-punkterne. Hold **hele kataloget under 15 produkter**. Det hjælper både reviewer og spiller.

### P6 – Supporterklub-abonnement? **Nej, ikke nu**

- **Konflikt med principper:** Roadmappen har allerede reglen "ingen abonnementer" (`11-roadmap-draft.md:141`, `12-udviklingsplan.md:91`).
- **Apple 3.1.2(a):** Et abonnement kræver "ongoing value", mindst 7 dages periode og at det er "available across all of the user's devices". Saves er lokale pr. enhed. Det kan RevenueCat-entitlements opfylde, men spilleren mister klubben ved enhedsskift. Det er en dårlig kombination med en løbende betaling.
- **Lille gevinst:** Modellen giver kun **+310 DKK/md (+4 %)** i base (Antagelse).
- **Hvis det overvejes senere:** først efter cloud-save (M8) og en stabil indholdskadence. Kun som "Supporterklub" (sæsonkort inkluderet + månedlig trøje), aldrig med cash, boosts eller offline-forøgelse.

Spillerværdi **2** · Udvikling **M** · Risiko **høj** (tillid, review, principbrud) · Indtjening **1–2**.

### P7 – Fair-shop-charter (tillid som konkurrencefordel)

Tiltag:
- En fast side "Sådan tjener vi penge": ingen lootboxes, ingen nedtællinger, købt cash ≤ 5 % af en klubs indtjening (afsnit 3), og annonceloftet.
- Købshistorik i appen.
- **Selvvalgt månedligt købsloft**, som spilleren kan sætte under More. Det er sjældent i genren og kan bruges i ASO og på sociale medier ("No pay-to-win, promise").
- "Hvad du får"-tekst ved hvert produkt.

Spillerværdi **3** · Udvikling **S** · Risiko **lav** · Indtjening **2** (indirekte: konvertering og anmeldelser) · Principtjek: ✅.

### Samlet prioritering (Anbefaling)

| # | Forslag | Værdi | Tid | Risiko | Indtj. | Hvornår |
|---|---|:-:|:-:|:-:|:-:|---|
| P3 | Rewarded-redesign + interstitial-hygiejne | 3 | S | lav | 2 | 1.2.x/1.3 (ejerbeslutning) |
| P4 | Klubstart + Empire 400 min + loft | 3 | S–M | lav | 3 | 1.3 |
| P7 | Fair-shop-charter, købsloft | 3 | S | lav | 2 | 1.3 |
| P1 | Klubgarderoben | 4 | M/L | lav | 3 | 1.3–1.4 (følger visuel V2) |
| P2 | Sæsonkort uden FOMO | 4 | L | mid | 4 | 1.4+ (når der er indhold til 3 kapitler) |
| P5 | Prisstige | – | S | lav | – | Sammen med P1/P4 |
| P6 | Abonnement | 2 | M | høj | 1–2 | Ikke nu |

---

## 3. Princippet i tal: forskellen mellem betalt og gratis fremgang (Anbefaling + Gennemført)

Jeg foreslår, at "forspring, ikke succes" bliver til **målbare porte**. De køres med `monetization-paygap.ts` før hvert nyt produkt eller ændring i belønninger. Økonomirollen bør eje tallene sammen med mig.

| Port | Grænse | 1.2.0 i dag (målt) |
|---|---|---|
| G1 Tidligt forspring er tilladt | Engangskøb ≤ 179 DKK må fremrykke ligastart og Division 10 med højst 50 % / 20 % | Empire: −46 % / −11 % ✅ |
| G2 Ingen købt succes | Median for Division 1 må for alle betalende profiler ikke ligge mere end 10 % før gratis-medianen | Bedste: Starter 31,7 mod 37,7 (seed-støj, n=5). Empire 35,4, whale 40,1 ✅ (se note) |
| G3 Købt cash er ikke motoren | Købt cash / tjent cash efter 60 t: ≤ 1 % for ≤ 500 DKK/md, ≤ 10 % for whale | 0,18 % / 4,8 % ✅ |
| G4 Gratisspillerens vej | Gratis profil når Division 1 inden for samme spænd som betalende (seed-spænd overlapper) | 29–46 mod 28–57 ✅ |
| G5 Ingen pay-to-escape | Ingen tilstand, hvor kun køb løser problemet | ⚠️ Gældsfælden (03 F3) skal være lukket af sikkerhedsnettet. Ikke genmålt her |

**Note om G2:** Med n=5 er Division 1-tiderne meget støjfyldte. Et køb ændrer RNG-forløbet, så hver kørsel er en ny "sæsonhistorie". Før beslutninger bør porten køres med 20 seeds (ca. 4 min).

---

## 4. Apple-risici (Gennemført: guidelines hentet 2026-12-04, "Last Updated: October 16, 2026")

| Guideline (ordret uddrag) | Betydning for os | Risiko |
|---|---|---|
| 3.1.1: "Apps offering 'loot boxes' or other mechanisms that provide randomized virtual items for purchase must disclose the odds … prior to purchase." | Vi sælger ingen tilfældige genstande. **Anbefaling: aldrig**, heller ikke "mystery kit". Gratis tilfældig kosmetik via afledt hash er ok | Lav |
| 3.1.1: "Any credits or in-game currencies purchased via in-app purchase may not expire, and you should make sure you have a restore mechanism for any restorable in-app purchases." | Sæsonkortets cash må ikke udløbe. Det understøtter P2's "intet forsvinder". Kosmetik og premium skal kunne gendannes | Lav (med P2-design) |
| 3.1.2(a): "…must provide ongoing value … at least seven days and be available across all of the user's devices." | Abonnement på lokale saves er en risiko, derfor P6 = nej | Høj, hvis P6 gennemføres |
| 3.1.2(c): "clearly describe what the user will get for the price" | Gælder også P2 og P7 ("Hvad du får") | Lav |
| 5.6 / "Apps should never prey on users … trick them into making unwanted purchases" | Ingen nedtællinger, ingen skjult FOMO, starterpakke uden udløb | Lav med charteret |
| 2.1(b): IAP "complete, up-to-date, visible to the reviewer and functional" | Hvert nyt produkt skal virke i sandbox-økonomien (payments-doc §1.4) og have en RevenueCat-package **før** indsendelse | Mid (driftsrisiko) |

Desuden:
- **Nye non-consumables** (kosmetik, sæsonkort) skal følge samme miljøisolering som Remove Ads: ejerskab pr. `purchaser_key` og miljø, og flytning kun via `TRANSFER`.
- Det kræver en udvidelse af `club_empire_shop_ad_free_owners`-modellen til en generel entitlement-tabel. Det er en sikkerheds- og arkitekturopgave (07/01).

---

## 5. Udfordringer til andre roller og til roadmappen

1. **Transfermarked (game design/innovation) kan gøre Club Cash til pay-to-win med det samme.**
   - Hvis cash kan købe færdige topspillere, går købt cash direkte til sportslig styrke. G2 og G3 brydes, og "byg en klub, der har råd" bliver til "køb en klub".
   - **Krav:** Transferkøb skal begrænses af noget, der ikke kan købes: lønloft i forhold til *tjent* omsætning, scoutingtid eller omdømme.
   - Pay-gap-testen skal køres med et transfermarked.
2. **Økonomi: faste beløb og skalering trækker i hver sin retning.**
   - Rebalance 1.2 gør faste belønninger ~4× mere værd sent i spillet, og pakkerne ~4× mindre værd (passiv reference-rate).
   - Foreslår økonomi at skalere reference-raten op (P4) eller at give nye cash-milepæle, stiger whale-andelen. Hold G3 ≤ 10 %.
   - Den manglende passive indtægt efter Division 1 må ikke løses med købbare "boosts".
3. **Retention må ikke løses med FOMO.**
   - Daglige login-kalendere med streak-tab, tidsbegrænsede events med eksklusive belønninger og "kom tilbage inden 4 t"-notifikationer er standard i genren. De strider mod P2's anti-FOMO-design og mod Apples "trick"-formulering.
   - **Krav:** Streaks må gerne belønne, men aldrig straffe et brud.
4. **"Se annonce for X"-forslag fra andre roller** (fx hurtigere træning, ekstra pokalkamp eller offline-forøgelse) øger annonceantallet indirekte.
   - **Regel:** Ét samlet rewarded-budget på 1 pr. døgn, indtil ejeren beslutter andet. Nye ideer skal erstatte den eksisterende placering, ikke komme oveni.
5. **Visuelt (A+C, organisk klubområde V2):** Kosmetik kræver faste "skin-slots" (sæder, lysmaster, bannere, facade) i layoutet. Ellers bliver P1 en dyr efterrationalisering. Det bør bestilles nu, mens V2 designes.
6. **Roadmappen (11/12) mangler indholdskadence.** P2 og P1 kræver en pipeline med nye trøjer og temaer hver 4. uge. Uden den bliver sæsonkortet et løfte, der ikke holdes. Det er værre end intet sæsonkort.
7. **Markedsføring/ASO:** Påstanden "No pay-to-win" skal kunne dokumenteres. Brug G1–G4-tallene, ikke slogans. App Store viser de mest solgte IAP'er, så navnene skal være forståelige ("Club Investment" siger intet. Forslag: "Klubkasse +30 min").

---

## 6. Beslutninger til ejeren (Anbefaling)

1. Rewarded: erstat $20 med 10 min reference-rate eller "dobbelt offline 1×/døgn". Loftet på 1/døgn uændret (P3).
2. Interstitials: tidsgulv 4 min og dagligt loft. Antallet falder eller er uændret (P3).
3. Empire 340 → 400 min og Klubstart 19 DKK som nyt Apple-produkt (P4).
4. Bekræft Remove Ads-pris (F-08) og prisstigen (P5).
5. Godkend pay-gap-portene G1–G5 som fast release-kriterium for alt, der giver købt fremgang.
6. Kosmetik og sæsonkort som retning for langsigtet indtjening. Abonnement fravælges, indtil der er cloud-save (P6).

**Filer (Gennemført):**
- `CLAUDE_REVIEW/next-gen/simulations/monetization-paygap.ts` → `out/monetization-paygap.{txt,json}`
- `CLAUDE_REVIEW/next-gen/simulations/monetization-revenue-model.ts` → `out/monetization-revenue-model.txt`
- Kørsel: `npx tsx <fil>` fra repo-roden. Alternativt esbuild-bundle + node som i `03` (paygap: 60 t × 5 seeds ≈ 2 min).
