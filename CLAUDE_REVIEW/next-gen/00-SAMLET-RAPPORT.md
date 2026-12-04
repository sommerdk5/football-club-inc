# 00 – Samlet next-gen-rapport: Football Club Inc. efter RC 1.2.0

> **Note (2026-12-04):** Denne v1-rapport er bevaret uændret. Den reviderede plan med alderssystem, positioner, rekrutteringscenter, mekaniksimuleringer, ny versionsplan og én samlet beslutningsliste står i [`00-UDVIKLINGSPLAN-V2.md`](00-UDVIKLINGSPLAN-V2.md). Hvor de to er uenige, gælder V2.

**Rolle:** Synteseansvarlig · **Gren:** `claude/next-gen-design` (forgrenet fra RC-head `d33e6e6`) · **Dato:** 2026-12-04
**Grundlag:** `00-BRIEF.md` og de ti specialistrapporter `01`–`10` i denne mappe, plus simuleringsoutputs i `simulations/out/` (`summary.md`, `stress.md`, `gd-arc-flattening.txt`, `monetization-paygap.txt`, `monetization-revenue-model.txt`, `qa-threat-sims.txt`, `03-retention-sessions.json`).
**Status:** Kun analyse. Ingen spilkode, økonomi, køb, reklamer eller gemte spil er ændret. Ingen builds, ingen merge.

**Mærkning:** **[G]** = Gennemført (simulering eller kodeanalyse, med kilde) · **[A]** = Antagelse · **[R]** = Anbefaling.

> Ejerens principper, som alt nedenfor er målt imod: *Nemt at spille. Svært at optimere. Kompleksitet bagved. Simplicitet foran. Man skal ikke bare vinde ligaen – man skal bygge en klub, der har råd til at vinde ligaen. Betaling skal give et forspring – ikke garantere succes.*

---

## 1. Ledelsesresumé

**Den korte version:** RC 1.2.0 er et stærkt fundament. Ligaen L1 gemmer allerede en hel klubhukommelse, saves er robuste, og betaling giver i dag kun et forspring, ikke sejren. Det er målt [G]. Spillet har dog tre strukturelle huller, som simuleringerne viser entydigt:

1. **Der er intet at spille for efter Division 1** [G]. I 26–78 Division 1-sæsoner pr. seed vinder autopiloten 0–1 mesterskab. Beslutninger pr. time falder 73–81 %, og den aktive spiller har ingen næste milepæl i 59–60 dage. De engagerede spillere rammer muren inden for **den første måned** (dag 16–31), altså længe før en 1.4 "efter toppen" efter planen ville udkomme.
2. **Midten er tom for casual-spilleren** [G]. 54 % af casual-sessionerne har ingen nyhed, og i uge 4–9 har 12 af 37 dage en netto ≤ $0/min. Velkommen tilbage-kortet viser så "$0".
3. **Klubbens historie er gemt, men usynlig** [G]. `ls.alu` (300 tidligere spillere), `ls.car`, `ls.rec`, `ls.arc` og `ls.tsc` findes, men spilleren ser næsten intet af det.

**Anbefalingen [R]:** 1.3 skal starte med en milepæl, der **kun er præsentation af eksisterende data** og ikke ændrer saves eller økonomi: "Siden sidst"-kortet, Klubbogen/krøniken, Legendernes mur og sæsonmål. Derefter kommer de tekniske fundamenter (save-korpus, kompatibilitetsmatrix i CI, sektionsloader, afledt RNG og kill-switch). Først når de er på plads, følger senior-pokalen (midtuge, ingen ekstra kampdage, ingen ekstra reklamer) og et "vindbart" Division 1. Begge kræver ejerens godkendelse af økonomien. 1.4 bringer kontinentalcuppen og den nye økonomiske bue (lønbudget og stadionringe). Transfermarkedet hører til 2.0 og kun med lønbudget, ikke-købbar omdømmevaluta og Club Cash holdt adskilt.

**Den vigtigste advarsel [G]:** Den største pay-to-win-risiko i hele materialet er ikke et nyt system, men en **ændring af Club Cash-pakkernes prisgrundlag**. Prissættes pakkerne efter brutto- i stedet for passiv indtjening, bliver 85 % af klubbens penge købt, og whale-klubben ligger i Division 1 98 % af tiden (`summary.md` T4). Pakkeprisen skal låses til passiv netto, indtil lønbudgettet er live og testet.

Reklamefrekvensen stiger ikke i noget forslag. Flere forslag sænker den.

---

## 2. Top 20 forbedringer

**Skala:** spillerværdi og indtjening 1–5. Tid S (≤ 3 dage), M (1–2 uger), L (3–5 uger), XL (> 5 uger). Risiko lav/mid/høj. **Score** = (2 × spillerværdi + indtjening) × risikofaktor / tidsvægt (forklaret i §6). Princip-tjek: N = nemt at spille, O = svært at optimere, K = kompleksitet bagved/simpelt foran, R = "har råd til at vinde", P = ingen pay-to-win.

| # | Forslag | Kilde-roller | Værdi | Tid | Risiko | Indtj. | Score | Princip-tjek | Version |
|---|---|---|:-:|:-:|:-:|:-:|:-:|---|---|
| 1 | **"Siden sidst"-kort** (Welcome back 2.0 som avisforside: 2–3 historier og én handling; ved netto ≤ 0 vises "Klubben holdt balancen" i stedet for "$0"; comeback-forløb efter ≥ 3 dages fravær, uden gave større end en almindelig nat) | 03 F1/F7, 04 F8, 02 udf. 5 | 5 | S | lav | 2 | 12,0 | N K P ✔ – ren præsentation | 1.3 (M1) |
| 2 | **Klubbog og krønike + Legendernes mur** (tidslinje, trofæhylde, rekordtavle og top 10-legender fra `ls.alu/car/arc/rec/tsc`; kapitler afledt med `identityHash`, aldrig `g.rng`) | 10 I1, 01 F5, 03 F3, 04 F3b, 05 F1 (UI), 08 F5 | 5 | M | lav | 2 | 6,0 | N K P ✔ – ingen save-ændring i fase A | 1.3 (M1) |
| 3 | **Delbart sæson-/kapitelkort** (1080×1920 med crest, sæson, placering og legender via iOS-delearket; ingen tracking og ingen belønning for deling) | 09 F3, 05 F7, 08 F2, 10 I1 | 4 | M | lav | 4 | 6,0 | N P ✔ – organisk vækst | 1.3 (M4) |
| 4 | **Måltrappe: sæsonmål-kort + kapitler for hver 3. division** (ikke-monetære belønninger som trofæ, badge og krønikekapitel) | 03 F2, 04 F5, 01 F6 (æra-del → 1.4) | 5 | M | lav–mid | 2 | 5,4 | N O K ✔ – lukker midterørkenen | 1.3 (sæsonmål M1, kapitler M5) |
| 5 | **Senior-pokal i ligarunderne** (16 hold, runde 3/6/9/12 i samme kampdag; præmier i kampdagsækvivalenter (ME); afledt RNG; resultat gemt før visning) | 01 F1, 02 E3, 04 F3a, 07 P2, 10 udf. 6 | 5 | M | mid | 2 | 4,8 | N O P ✔ – ingen ekstra kampe eller reklamer | 1.3 (M5, ejergodkendelse) |
| 6 | **Vindbart Division 1** (titelvinduer via langsom random walk i modstanderstyrke; navngivne, faste Div 1-klubber og én ærkerival; mål 15–25 % titelchance for en veldrevet klub) | 01 F7, 02 F3, 03 F4 | 5 | M | mid | 2 | 4,8 | O R ✔ – kræver sweep og godkendelse | 1.3 hvis sweep grøn, ellers 1.4 |
| 7 | **Handlingsdok i bunden + kompakt HUD + Club-kort som "vindue"** (primær handling fra y≈925 til tommelzonen; kort på 42 % af højden og fuldskærm ved tryk) | 04 F1/F2 | 5 | M | mid | 2 | 4,8 | N K ✔ – banner- og annoncetiming uændret | 1.3 (M2) |
| 8 | **FTUE "første 5 minutter"** (én handling pr. trin i dokken, crest låses op efter 5 min; ingen interstitials i FTUE) | 04 F4 | 5 | M | lav–mid | 3 | 5,9 | N K ✔ | 1.3 (M2) |
| 9 | **Rewarded og interstitial-hygiejne** ($20 → 10 min reference-rate; loft 1/døgn uændret; interstitial-gulv på 4 min, dagligt loft, ingen i FTUE og fredet zone ±60 s ved milepæle). **Antal reklamer stiger ikke** | 06 P3, 08 F3, 03 F8, 09 udf. 2, 02 E8 | 3 | S | lav | 3 | 9,0 | P ✔ – simuleret harmløs (0,14 % af cash) | 1.3 (M6, ejergodkendelse) |
| 10 | **Fair-shop-charter + pay-gap-porte G1–G5 og balance-gates E6 i CI + lås pakkepris til passiv netto (E7)** | 06 P7/§3, 02 E6/E7, 08 F1 | 3 | S | lav | 2 | 8,0 | P ✔✔ – gør princippet målbart | 1.3 (M3/M6) |
| 11 | **Teknisk fundament** (frys 1.2.0-save-korpus; kompatibilitetsmatrix i CI uden absolutte stier; `--with-bundle-export` i CI; generisk `loadSection`; afledt RNG pr. begivenhed; kill-switch; størrelsesbudget) | 07 P1/P2/P3/P7 | 3 | M | lav | 1 | 3,5* | K ✔ | 1.3 (M3) – *gate, går foran scoren |
| 12 | **Lokale notifikationer, opt-in** (spørg efter første senioroprykning, maks. 1/døgn, stille tid, kun sandfærdige kategorier, aldrig om køb) | 03 F6, 10 I5, 08 F6, 09 udf. 3 | 4 | M | lav–mid | 3 | 5,0 | N P ✔ – ingen FOMO | 1.3 (M6, ejergodkendelse) |
| 13 | **"Opvarmning": træningskampe før ligaen** (fra 7 seniorer, ingen pengepræmie, kun lille form- og fanbonus; genbruger L1's `friendlies`) | 01 F2a | 3 | S | lav | 1 | 7,0 | N ✔ – lukker hullet før ligaen | 1.3 (M5) |
| 14 | **Rating-prompt-politik + ASO-pakke** (officiel StoreKit-API efter positive øjeblikke; navn "Football Club Inc: Idle Tycoon", DA-butiksside, 6 screenshots og preview) | 09 F1/F2/F4, 08 §5/§7 | 2 | S | lav | 3 | 7,0 | ✔ – lover ikke sejr | Før lancering (ASO) / 1.3 (prompt, M4) |
| 15 | **Stadionringe** (12 komplette tribuneudvidelser med service; lang bue efter Div 1; synlig ombygning i V2) | 02 E2, 05 (V2), 01 udf. 5 | 5 | M | lav–mid | 3 | 5,9 | O R ✔ | 1.4 (sammen med E1) |
| 16 | **Lønbudget (E1) + sponsorniveauer (E4) + relative belønninger (E8)** (markedsløn pr. kampdag, bestyrelsesloft på 40 % af kampdagsindtægten, offline uændret) | 02 E1/E4/E8 | 4 | L | mid | 2 | 2,7 | R P ✔✔ – "har råd til at vinde" bogstaveligt | 1.4 |
| 17 | **Klubidentitet: crest-, kit- og stadionnavn-editor + kosmetik-IAP (Klubgarderoben)** (gratis grundsæt; betalt kosmetik som server-verificerede entitlements, ikke i savet) | 05 F6, 06 P1/P5, 07 P5 | 5 | M–L | lav–mid | 4 | 5,0 | P ✔ – kun kosmetik | 1.4 |
| 18 | **Kontinentalcup + koefficient-rangliste + æra-mål og legacy-landemærker** (ny stige efter Div 1; ingen prestige-reset) | 01 F4/F6, 02 E3, 04 R5, 05 F2 | 5 | L | mid | 3 | 3,5 | N O P ✔ | 1.4 |
| 19 | **Transfervindue med Omdømme (⭐, kan ikke købes) under FFP** (1 køb/sæson, salg af akademioverskud, lejeaftale; Club Cash ringfenced) | 01 F3, 02 E5, 04 F3c, 06 udf. 1, 07 §2 | 5 | L | høj | 2 | 2,4 | P ✔ **kun** med E1 og ⭐ | 2.0 |
| 20 | **Udfordringskort P2P** (deling af et snapshot via link, venskabskamp lokalt, ingen server, ingen præmie) | 10 I4, 07 P6 | 4 | M | mid | 3 | 4,4 | P ✔ – kræver UGC-vurdering | 2.0 |

Uden for top 20, men anbefalet senere: Klub-DNA uden bonus (10 I2, slås sammen med #2), supporterstemmer og fankultur (10 I3, 05 F5), kampdagsstemninger og legendestatuer på kortet (05 F1/F2, efter V2), sæsonkort uden FOMO (06 P2, 2.0), widget "Klubtavlen" (10 I5, ≥ 1.4 efter stabil signering), tilgængelighedspakke 2.0 (04 F7, løbende fra M2) og dansk UI (09, efter i18n-fundament).

---

## 3. De 10 største svagheder i spillet i dag

| # | Svaghed | Evidens | Status |
|---|---|---|---|
| 1 | **Intet mål efter Division 1.** Klubben bliver en elevator mellem Div 1 og 2. | `gd-arc-flattening.txt` (4 seeds, 150 t): 0–1 titel i 26–78 Div 1-sæsoner, gennemsnitsplads 4,6–5,6 af 7, beslutninger/time −73 til −81 %, længste periode uden nyhed 2,5–4,2 t. `03-retention-sessions.json`: aktiv spiller har "nextMilestone: ingen" i 59 dage. Strukturel årsag: `opponentMatch 0.6` (`config.ts:61`, verificeret af mig). | **Gennemført** (autopilot = nedre grænse for tid) |
| 2 | **De bedste spillere rammer slutningen i første måned.** | `gd-arc-flattening.txt` del B: engaged 1×90 min når Div 1 inden dag 30. `03-retention-sessions.json`: aktiv 4×15 min når Div 1 på dag 31 og rykker ned på dag 39. | **Gennemført** |
| 3 | **Sent-spils-plateau: intet at købe, der ændrer klubben.** | `summary.md` T1: indtægt t1000/t100 = 0,89×, kapacitet låst på 7.960 fra t≈50, styrke 115 → 115. Træning er det eneste dræn (89,8 % i design A, T2). | **Gennemført** |
| 4 | **Midterørken og "$0-hjemkomst" for casual.** | `03-retention-sessions.json`: 54 % af casual-sessionerne uden nyhed, længste døde zone 7 spilledage (dag 46–52), 12 af 37 dage med netto ≤ $0/min i uge 4–9. Offline-loftet på 2 t rammes i 100 % af fraværene. | **Gennemført** (autopiloten bruger alle penge; en rigtig spiller har mere luft = **Antagelse**) |
| 5 | **Indtægtsfald ved ligastart findes stadig.** | `gd-arc-flattening.txt` del B: $77–87/min på dag 1 → $9–15/min på dag 7. | **Gennemført** |
| 6 | **L1's historikdata er usynlige.** | Kodeanalyse (10 §1): `ls.alu` (300 tidligere spillere, `alumniKeep: 300` i `league/config.ts:134`, verificeret af mig) læses kun til et topscorernavn. Historik er spredt over tre steder (04 S8). | **Gennemført** (kodeanalyse) |
| 7 | **Forsiden prioriterer kunst over handling.** | 04 S1: header+HUD slutter ved ~216 pt, kortet er 540 pt (`grounds.ts:257-258`), "Sign a player" ligger ved ~925 pt under folden. Den 4. quick-chip er skåret af. | **Gennemført** på web-render (390×844). **Antagelse** for iOS (Liquid Glass-tab bar kan afvige) |
| 8 | **Ingen daglige udløsere, ingen deling, ingen rating-prompt, ingen måling.** | Kodeanalyse 03 §1.1, 09 §1: ingen `expo-notifications` (verificeret af mig i `package.json`/`app.json`), ingen `Share`, ingen `expo-store-review`, ingen analytics-SDK. | **Gennemført** (kodeanalyse) |
| 9 | **Faste belønninger og pakker mister værdi; pay-to-win-værnet er skrøbeligt.** | `monetization-paygap.txt`: 6 Elite-pakker = 0,18 % af tjent cash efter 60 t. Rewarded er fast $20. `summary.md` T4: hvis pakkerne prissættes efter brutto ("whaleGross"), er 85 % af cashen købt, whale-klubben er i Div 1 98 % af tiden, og sejrsprocenten stiger 38 → 52 %. | **Gennemført** (whaleGross er en hypotetisk variant, ikke nuværende kode) |
| 10 | **Klient-autoritet og RC-driftsrisici.** | `qa-threat-sims.txt`: 360 urspring i flytilstand giver +712 t på én time. `parseSave` accepterer `cash = 1e300` og `config.moneyGrowth = 1e6`. Rate limiteren nøgler på første `X-Forwarded-For` og har en grænse på 50.000 nøgler (`rate-limit.ts:38-50`), CORS er `cors()` uden origin-liste (`app.ts:37`), og kompatibilitetstests importerer absolutte stier (`scripts/qa/old-builds-paid.ts:6-9`). Alle fire er verificeret af mig. | **Gennemført**. Konsekvensen er lav lokalt og høj ved enhver social funktion eller rangliste |

---

## 4. De 5 mest innovative muligheder

1. **Klubbens krønike med Legendernes mur og statuer** (10 I1, 05 F1, 03 F3). En automatisk, kapitelopdelt fortælling om klubben, bygget 100 % af L1-data, der allerede gemmes: karrierebaner fra Children til Senior, topscorere, trofæer og playoff-dramaer. Legender får statue på forpladsen, når V2 er klar. Ingen af konkurrenterne i 08's matrix har varige, navngivne karrierer på tværs af fem afdelinger [A, delvist understøttet af 08 §4]. Det er billigt, fordi data findes, og det forstærker USP'en "fra akademi til legende".
2. **Et fair transfermarked, hvor betalingsvalutaen ikke kan købes** (01 F3 + 02 E1/E5). Omdømme (⭐) optjenes kun sportsligt, og købet styres af et lønbudget, der afhænger af *optjent* kampdagsindtægt. Det gør "byg en klub, der har råd til at vinde" bogstavelig. Simuleringen viser, at lønbudgettet neutraliserer selv 81 % købt cash (styrke 118–119 mod 114–117 gratis, samme sejrsprocent, `summary.md` T4). Genren klager mest over netop pay-to-win-markeder (08 §3). Det er derfor et markedsføringsargument.
3. **En kontinental koefficient som "den nye stige" efter Division 1, med legacy i stedet for reset** (01 F4/F6, 08 F4 tilpasset). Spillerne kender allerede stigen fra 20 → 1. En permanent rangliste over 32 fiktive klubber og æra-mål, der låser landemærker op i klubområdet, får byen til at vokse videre, når økonomien har nået sit loft. Ingen sæsonreset, som Top Eleven får klager over.
4. **Udfordringskort uden server** (10 I4). Et lille snapshot deles som link, og modtageren spiller én deterministisk venskabskamp lokalt. Der er ingen konti, ingen rangliste og ingen præmie. Det giver den sociale følelse og en invitation pr. deling uden GDPR-server, moderationspligt eller købt ranglistefordel. Kræver UGC-vurdering (klubnavne er fritekst, 07 R9).
5. **"Fra græsplæne til stadion"-timelapse og fotomomenter** (05 F7, 08 F2, 09 F3/F6). V2's layout er en ren funktion af spillets tilstand. Klubbens anlæg kan derfor gentegnes deterministisk for enhver tidligere milepæl ud fra ca. 40 bytes tællere, og før/efter-billeder og 9:16-klip kan laves med eksisterende pipeline (Playwright + ffmpeg lokalt). 08 fandt ingen konkurrent med delbare øjeblikke af denne type. Det er den mest direkte kanal til TikTok, Reels og Shorts.

Nævneværdig: **Klub-DNA** (10 I2). En identitet, der beregnes af, hvordan man faktisk har spillet ("Akademiklub", "Folkets klub"), uden spilmæssig bonus, så der ikke opstår en dominerende strategi. Den er svær at optimere, fordi der intet "rigtigt" svar er.

---

## 5. Konkrete forslag til 1.3, 1.4 og 2.0

### 1.3 – "Klubbens hukommelse og første pokal"

**Scope:**
- **M1 (præsentation, ingen save- eller økonomiændring):** #1 Siden sidst-kort, #2 Klubbog/krønike/Legendernes mur (fase A), sæsonmål-kortet fra #4 (afledt af tabellen), Klub-DNA uden bonus. Rekorder vises fra `ls.rec` og fra `g.league.history` med ærlig mærkning "seneste 120 sæsoner".
- **M2 (UX uden saves):** #7 handlingsdok, HUD og Club-vindue, #8 FTUE, de vigtigste tilgængelighedspunkter (Reduce Motion i banner og CashTicker, typografi-tokens og "dit save er i sikkerhed" i `ErrorFallback`).
- **M3 (teknisk fundament):** #11 plus pay-gap- og balance-gates i CI (#10).
- **M4 (deling og rating):** #3 delbart kort og rating-prompten fra #14. Nye native afhængigheder (`react-native-view-shot`/`captureRef`, `expo-sharing`, `expo-store-review`) betyder nyt binært build, men ingen nye tilladelser.
- **M5 (gameplay, save- og økonomiændringer):** #5 senior-pokal, #6 titelvindue og navngivne Div 1-klubber (hvis sweep er grøn), #13 opvarmning, kapitler fra #4 og seniorrekorder i egen `rec`-sektion med backfill.
- **M6 (ejerbeslutninger om annoncer, køb og retention):** #9, #10 (charter og eventuelt Empire 400 min), #12 notifikationer.

**Hvorfor:**
- M1 og M2 rammer svaghed 4, 6 og 7 med lav risiko og bruger L1-investeringen.
- M5 giver de engagerede spillere noget at kæmpe for i Div 1 inden for den første måned (svaghed 1 og 2).
- Pokalen kører i samme kampdag og ændrer derfor hverken spilletid eller reklameantal.

**Afhængigheder:**
- M5 forudsætter M3: sektionsloader, afledt RNG, kill-switch og compat-matrix.
- Delekortet (M4) bygger på krønikens data (M1).
- Notifikationer kræver privacy label og tilladelses-UX.
- 1.3 skal indeholde en generisk besked om "save fra nyere version", *før* der nogensinde laves `version: 3` (07 §3.9).

**Kræver særskilt ejergodkendelse:**
- **økonomi:** pokalpræmier i ME, titelvindue/`opponentMatch`, opvarmningens formbonus, rewarded-beløb, Empire-minutter;
- **saves:** nye sektioner `cup` og `rec`, nye claim-nøgler;
- **reklamer:** gulv, loft og fredet zone. Antallet må kun falde;
- **tilladelser:** notifikationer;
- **nye native afhængigheder.**

Offline-kampafvikling ændres **ikke**.

### 1.4 – "Efter toppen" (mål: højst 6–8 uger efter 1.3)

**Scope:**
- #16 lønbudget E1 + sponsorniveauer E4 + relative belønninger E8, samlet i én ny `BALANCE_REVISION` med indfasning over 10 sæsoner for gamle saves.
- #15 stadionringe.
- #18 kontinentalcup (genbruger pokalmotoren) + koefficient + æra-mål og legacy-landemærker.
- #17 klubidentitet-editor + kosmetik-IAP via en generel entitlement-tabel.
- Visuelle følgeelementer (museum, statuer, kampdagsstemninger), hvis V2 og iPhone-baseline er leveret.

**Hvorfor:**
- Design B (ringe + lønbudget + FFP) er det eneste testede design, der løser plateauet uden ny hyperinflation: disponibel indtægt ×1,5 fra t100 til t1000 mod 0,89× i baseline, 0 trin i gæld i alle 40 B-kørsler (`summary.md` T1, 02 §2.5).
- Kontinentalcuppen giver en ny stige.

**Afhængigheder:**
- Ringe og lønbudget er kun testet *sammen* (B). Ringe alene kræver et nyt sweep.
- Kosmetik kræver entitlement-tabellen (07 P5) og V2's skin-slots (06 udf. 5).
- Kontinentalcuppen kræver pokalmotoren fra 1.3, designet generisk fra start.

**Kræver ejergodkendelse:** hele E1/E2/E4/E8 (stor økonomiændring, påvirker eksisterende spillere), nye IAP-produkter og priser, nye save-sektioner (`intl`, `cup` rev 2).

### 2.0 – "Klubben i verden"

**Scope:**
- #19 transfervindue med ⭐, FFP og lejeaftale.
- #20 udfordringskort.
- Sæsonkort uden FOMO (06 P2), når der er en indholdspipeline til mindst 3 kapitler.
- Widget "Klubtavlen".
- Dansk UI efter i18n-fundament.
- Eventuelt Game Center-vennelister på metrikker, der ikke kan købes (07 P6).

**Hvorfor:** Det er de mest risikable systemer: arbitrage, pay-to-win, UGC og ny capability. De skal bygges oven på et lønbudget, der er i drift, og en moden testharness.

**Afhængigheder:**
- Transfermarkedet kræver E1 i produktion, P8-arbitrage-invariant, en `league-purchase`-lignende test og pay-gap-porte kørt med markedet slået til.
- Udfordringskort kræver App Store-UGC-vurdering.
- Widgetten kræver App Group og ny provisioning-profil efter mindst én stabil App Store-release med egen signering.

**Kræver ejergodkendelse:** markedets økonomi, UGC/børn/GDPR-beslutning, ny capability og eventuelt sæsonkortets cash-indhold.

---

## 6. Samlet prioritering og afgørelse af konflikter

### 6.1 Scoremodellen

**Score = (2 × spillerværdi + indtjening) × risikofaktor / tidsvægt**

- **Spillerværdi vægtes dobbelt.** Ejerens principper handler om spilleroplevelse, og alle omsætningstal er antagelser (§9).
- **Tidsvægt:** S = 1, S–M = 1,5, M = 2, M–L = 2,5, L = 3, XL = 5.
- **Risikofaktor:** lav 1,0 · lav–mid 0,9 · mid 0,8 · mid–høj 0,7 · høj 0,6.
- **To tilsidesættelser af scoren:**
  - **(a) Gates går foran.** Teknisk fundament (#11) scorer kun 3,5, men skal ligge før enhver save-ændring.
  - **(b) Afhængigheder går foran.** Transfermarkedet kan ikke komme før lønbudgettet, uanset score.
- Scoren er et sorteringsværktøj og ikke en facitliste, samme forbehold som i `11-roadmap-draft.md`.

**Resultat:** De højeste scorer (Siden sidst 12,0, reklamehygiejne 9,0, fair-shop 8,0, opvarmning og ASO 7,0) er alle små og sikre og samler sig naturligt i 1.3. De store systemer (lønbudget 2,7, transfer 2,4) har lav score og høj afhængighed og havner sent. Det stemmer med princippet "simplicitet foran".

### 6.2 Konflikter mellem specialisterne og mine afgørelser

**K1 – Pokalpræmiens størrelse: 01 (game designer) mod 02 (økonomi).**
- 01 foreslår 15–75 % af sæsonens ligapræmie for 1.-pladsen. 02 viser, at sæsonpræmien i Div 1 er ≈ 40 × moneyMult ≈ $5.800 mod ~0,9 mio pr. kampdag, altså **< 1 % af én kampdag** [G, 02 §2.6].
- **Afgørelse:** 02 har ret om enheden. Præmier i kampdagsækvivalenter (E3: 0,3 ME pr. runde + 0,4 ME hjemmegate + 0,6 ME for titlen). 01's format beholdes: 16 hold, runde 3/6/9/12, samme kampdag, ingen ekstra interstitials, separat RNG, laveste rangerede hold har hjemmebane.
- **Begrundelse:** En usynlig præmie gentager fejlen med faste beløb (03 F2). Omvendt viser design A, at nye kilder uden dræn giver inflation (Div 1-andel 71 %). Pokalen må derfor kun shippes, når E6-gaten "Div 1-andel t200–1000 ≤ 70 %" er grøn med pokalen slået til.

**K2 – Træningscenter: 02 kalder det et dødt køb.**
- **Afgørelse:** Enig med 02. Ingen træningscenter, medicinsk center eller andre rabatter på styrke.
- **Begrundelse [G]:** Under lønloft giver det samme styrke som B (121) og kun kontanter. Uden lønloft blev det en direkte penge→styrke-forstærker: første udkast nåede styrke 140 og 90 % Div 1 (02 §2.6, `summary.md` T1 "B + træningscenter"). Nye faciliteter skal give **kapacitet, indtægt eller fortælling** (ringe, museum, fankultur), ikke styrke. Det strider ellers mod både "svært at optimere" og "har råd til at vinde".

**K3 – Pakkepriser: 06 P4 mod 02 E7.**
- **Afgørelse:**
  - **(a)** At rette Empire fra 340 til 400 min er tilladt, fordi grundlaget stadig er *passiv* netto. Det kræver en ny pay-gap-kørsel med 20 seeds (G1–G5) før release.
  - **(b)** At lade reference-raten tage højde for kampdagsindtjening ("pakkeværdi efter time 10") **afvises**, indtil E1-lønbudgettet er i produktion *og* whaleGross-testen er kørt igen med grønne porte.
- **Begrundelse [G]:** whaleGross i baseline gav 85 % købt cash, 98 % Div 1 og +14 procentpoint sejr. Med B's lønbudget forblev styrke og sejrsprocent neutrale. 06's eget krav (whale-andel ≤ 10 %) holder kun med passiv prissætning. Langsigtet omsætning skal komme fra kosmetik og identitet (06 §1.2 pkt. 3), ikke fra større cash-pakker.

**K4 – Streaks og notifikationer: retention/game designer mod innovation.**
- Kampe spilles ikke offline (`cal.next` er en deadline i aktiv tid [G]).
- **Afgørelse:**
  - **(a)** Ingen login-streaks med straf og ingen daglige cash-login-belønninger. Højst en kumulativ tæller ("spilledage i alt") uden valuta.
  - **(b)** Kun lokale, opt-in notifikationer med sandfærdige kategorier: "offline-kassen er fuld" (sand, tidsbaseret) og "din næste kamp kan afgøre oprykningen – den spilles, når du åbner appen" (aldrig "kampen er i gang").
  - **(c)** Estimatet er **M**, ikke S (03 udf. 4: tilladelses-UX, stille tid, ignorer-logik, privacy label, test på enhed).
  - **(d)** Live Activities fravælges. Widgetten kommer først ≥ 1.4 (10 I5).
- **Begrundelse:** Notifikationer, der lover noget, der ikke sker, er utroværdige og bryder Apples "trick"-formulering (06 §4). FOMO straffer netop casual-spilleren, som simuleringen viser er den mest sårbare.

**K5 – Transfermarked som pay-to-win-risiko (02, 06, 07).**
- **Afgørelse:** Intet transfermarked før 2.0, og kun hvis alle fem betingelser er opfyldt:
  1. E1-lønbudget i produktion;
  2. købsvalutaen (⭐) kan ikke købes og gives ikke i reklamer;
  3. Club Cash er ringfenced og kan aldrig finansiere transfers eller lønbudget;
  4. deterministiske priser og arbitrage-invariant (07 P8);
  5. pay-gap-portene er kørt med markedet slået til.
- UI som scouting-segment i Squad med 3 kort (04 F3c), ikke en ny fane.
- **Begrundelse [G]:** Design C (marked uden lønloft) var sikkert med nutidens pakkepriser (3 % købt cash), men **katastrofalt** sammen med en højere pakkeværdi (93 % Div 1). Lønsum/ME nåede 1,23, og 162 mio i lønninger ville være endt i minus. 02's konklusion "de to beslutninger må aldrig tages hver for sig" er bindende.

**K6 – "1.4 efter toppen" kommer for sent (01).**
- **Afgørelse:** Enig med 01. 1.3 skal have et minimumssvar på "hvad nu efter Div 1":
  - pokalen er åben for alle divisioner inklusive Div 1;
  - titelvindue og navngivne Div 1-klubber (hvis sweep er grøn);
  - kapitler og Klubbog.
- 1.4 planlægges højst 6–8 uger efter 1.3, ikke et kvartal efter. Pokalmotoren designes generisk fra start, så kontinentalcuppen genbruger den.
- **Begrundelse [G]:** Engagerede spillere når Div 1 på dag 16–31. Det er dem, der skriver anmeldelser og laver TikToks. Samtidig når casual-spilleren først Div 1 efter ~40 dage og weekendspilleren på dag 69, så 1.3's midterørken-forslag hjælper flere spillere end efter-toppen-forslagene. Begge dele skal derfor med.

**K7 – Roadmap-udkastets Hall of Fame, rekorder og historikbog er forældede (10).**
- **Afgørelse:** Enig med 10. Stryg `g.hallOfFame = []` (snapshot ved pension, cap ~50) og `g.records` som nye datalag (`11-roadmap-draft.md` linje 24–26 og 68–71, verificeret af mig). De ville dublere `ls.alu` (300) og `ls.rec`. Byg præsentation (#2).
- **Præcisering fra 07 §7.4:** `league.history` er loftet til 120 sæsoner (`engine.ts:610`), og `events` til 30. Seniorrekorder "siden stiftelsen" (tilskuerrekord, hurtigste oprykning) kræver derfor en lille, aggregeret `rec`-sektion med backfill. Den lægges i M5, *ikke* i M1. M1 viser kun det, der kan afledes, og mærker det ærligt.

**K8 – Prestige: 08 F4 ("frivillig ny æra med modifikator") mod 01 F6, 03 og 10.**
- **Afgørelse:** Ingen reset, heller ikke en frivillig, i 1.x. Legacy-stige og æra-mål i stedet.
- **Begrundelse:** Permanente holdnavne og karrierer er spillets tilknytningskapital. Reset er et dokumenteret klagetema (Top Eleven, 08 §3). Kan genovervejes i 2.0 som en *ny klub ved siden af*, ikke i stedet for.

**K9 – Rewarded: "fordobl offline-afregningen" (06 P3-alternativ, 08 F3) mod 03's anti-mønster 5.**
- **Afgørelse:** Kun varianten "10 min reference-rate". "Fordobl offline" afvises.
- **Begrundelse:** Det gør Velkommen tilbage til en reklamemur og lærer spilleren, at hjemkomsten er halv værd uden annonce. Beløbet er simuleret harmløst (0,14 % af cash), men oplevelsen er forkert. Ét samlet rewarded-budget på 1/døgn. Nye "se annonce for X"-idéer skal erstatte den eksisterende placering, ikke komme oveni (06 udf. 4).

**K10 – Sæsonkort (06 P2, 01 F8) mod "ingen abonnementer" og anti-FOMO (03, 10).**
- **Afgørelse:** Tilladt i 2.0 som non-consumable pr. kapitel (ikke abonnement), kun kosmetik, intet udløb, med tilbagevirkende køb og først når der er indhold til 3 kapitler.
- Cash-indholdet (≤ 150 min reference-rate, < 1 % af indtægten ifølge 02 udf. 2) er en særskilt ejerbeslutning. Min anbefaling er at udelade det.

**K11 – Rækkefølge for visuelt: 05 (V2 og iPhone-baseline først) mod 04 (dok og vindue nu).**
- **Afgørelse:** Begge dele. UI-arbejdet (dok, vindue, Klubbog-skærme) bygges nu, fordi det ligger i UI-laget. Alt, der tegnes *på kortet* (museum, statuer, historievæg, kampdagsstemninger, vejr), venter på V2 og en målt iPhone-baseline. Ellers bygges kunsten to gange.

---

## 7. Konkret udviklingsplan

Estimater er i udviklerdage/-uger for én agent eller udvikler og er **antagelser** (§9).

| Milepæl | Indhold | Estimat | Gates (skal være grønne) | Tests |
|---|---|---|---|---|
| **M0 – Før lancering (ingen kode)** | ASO-pakke (navn, undertitel, nøgleord EN/DA), screenshots og preview, campaign links, App Store-kategori Simulation | 3–5 dage | Ingen varemærker i metadata (2.3.7); screenshots viser rigtigt gameplay | Manuel gennemgang i App Store Connect (ejer) |
| **M1 – Præsentation på eksisterende data** *(ingen save-ændringer, ingen økonomiændringer)* | Siden sidst-kort; Klubbog (tidslinje, trofæer, rekorder fra `ls.rec`, topscorere); Legendernes mur (legendescore over `ls.car`/`ls.alu`); krønikekapitler (`game/chronicle.ts`, ren memoiseret funktion); sæsonmål-kort; Klub-DNA uden bonus | 2–3 uger | **Byte-identisk save** efter load → spil → gem (ingen nye felter); `g.rng`-tilstand før/efter identisk; golden `office-baseline.json` og 6-seed-tabellen uændrede; annoncepacing uændret (`InterstitialPacer` læser kun `banner`) | `chronicle.check.ts` (determinisme, 43 fixtures + 1.1.0-saves uden kast, tomt og frosset `ls` skjuler kortet); ydelse < 2 ms på 1.000 t-save, kun ved fokus; `pnpm test` |
| **M2 – UX-fundament** | Handlingsdok + kompakt HUD; Club-vindue 42 %; FTUE; Reduce Motion i banner og CashTicker; typografi-tokens; stabil Squad-sortering; "save i sikkerhed" i ErrorFallback | 2–3 uger (parallelt med M1) | Ingen save-ændring (FTUE-tilstand i UI-laget); banneret beholder 6 s; ingen interstitial i FTUE (kræver ejer-ok, se §8) | Snapshot-/render-tests; **VoiceOver, Dynamic Type AX3 og Reduce Motion på fysisk iPhone** (tester/ejer) |
| **M3 – Teknisk fundament** | Frys 1.2.0-save-korpus (frisk, 10 t, 100 t, 1.000 t, 60 hold); engine-bundles pr. tag i `game/fixtures/engines/`; compat-matrix i CI uden absolutte stier; `--with-bundle-export` i CI; `loadSection(key, REV, …)`; afledt RNG `hash(ls.seed, sæson, runde, konkurrence)`; kill-switch `/api/config` (fail-closed); størrelsesbudget pr. sektion; pay-gap G1–G5 og balance-gates E6 som natlig CI | 1,5–2 uger (parallelt) | Matrix 1.1.0/1.2.0 ↔ HEAD grøn i CI; korruptions- og fremtidsfuzz pr. sektion: 0 kast, 0 ændringer uden for sektionen | Parametriserede `league-migrate`/`league-corrupt`-tests pr. sektion; re-roll-test (vilkårlig handlingsrækkefølge giver samme resultat) |
| **M4 – Deling og rating** | Delbart sæson-/kapitelkort (`captureRef` + `expo-sharing`); rating-prompt via `expo-store-review` efter positive øjeblikke (aldrig efter reklame, nedrykning eller i køb) | 1–1,5 uge | Ingen nye tilladelser (ingen fotobibliotek); privacy label uændret (`NSPrivacyTracking: false`); kortet < 1 s på iPhone; ingen belønning for deling | Enhedstest af promptregler; manuel delings-test på enhed |
| **M5 – Pokal, titelvindue, opvarmning, kapitler** *(save- og økonomiændringer, ejergodkendelse)* | Sektion `cup` rev 1; `rec` rev 1 med backfill; claim-nøgler til kapitler; opvarmning før liga; titelvindue og navngivne Div 1-klubber (bag flag, kun ved grøn sweep) | 3–4 uger inkl. sweep | **Flag OFF = byte-identisk RC** (golden hash 1.000 t × 6 seeds); ON − OFF = Σ deklarerede belønninger; E6: Div 1-median 28–45 t, Div 1-andel t200–1000 ≤ 70 %, 0 trin i gæld over 1.000 t, offline-beløb bit-identisk; **interstitials pr. aktiv time ≤ i dag**; højst én pokal pr. sæson; tur-retur 1.3 → 1.2 → 1.3 uden dobbelt præmie | Langtidsharness (07 P8) 1.000 t × manager/expert/casual/idle × 6 seeds; handlingsfuzz ≥ 300 sekvenser; savestørrelse `cup` ≤ 10 KB, `rec` ≤ 15 KB |
| **M6 – Annoncer, køb og retention** *(ejergodkendelse)* | Rewarded 10 min reference-rate; interstitial-gulv på 4 min, dagligt loft og fredet zone; fair-shop-side og købsloft; eventuelt Empire 400 min og Klubstart 19 DKK; lokale notifikationer opt-in | 2 uger | Annonceantal ≤ i dag (målt i sim med 12 kampe/t); pay-gap G1–G5 med **20 seeds**; nye IAP virker i sandbox-økonomien | Notifikationsregler (maks. 1/døgn, stille tid, ignorer-logik); StoreKit sandbox og restore |
| **Release 1.3** | — | — | TestFlight ≥ 7 dage med opgradering fra 1.2.0-save; crash-free ≥ 99,5 %; phased release 7 dage; rollback = 1.2.0 (matrixen garanterer save) | 08 §6.2-tjeklisten |
| **M7 – 1.4** | E1 + E2 + E4 + E8 (én `BALANCE_REVISION`, indfasning over 10 sæsoner); kontinentalcup (`intl`, `cup` rev 2); æra-mål og legacy; crest-/kit-editor; kosmetik-entitlements; V2-elementer hvis V2 er leveret | 6–9 uger | Alle E6-gates; whale-styrke ≤ +5 % af gratis; stress "tab af 11 bedste" uden gæld; compat 1.4 ↔ 1.3 ↔ 1.2 | `ng-stress.ts`-mønster i CI; entitlement-tests (køb, gendan, refusion → fjernet) |
| **M8 – 2.0** | Transfervindue (⭐, FFP, lejeaftale); udfordringskort; sæsonkort; widget; dansk UI | 8–12+ uger | Arbitrage-invariant; `league-purchase`-test med marked; pay-gap med marked slået til; UGC-/GDPR-gate (07 G8) | Payload-fuzz af udfordringskort med samme strenghed som `parseSave` |

**Kritisk vej:** M3 → M5 → Release 1.3 → M7. M1, M2 og M4 kan starte straks og parallelt, fordi de hverken rører saves eller økonomi.

---

## 8. Ejerbeslutninger

1. **Godkend 1.3-scope og rækkefølgen**, herunder at M1 (præsentation uden save-ændringer) og M2/M3 starter straks.
2. **Pokalens økonomi:** format (16 hold, runde 3/6/9/12, samme kampdag) og præmier i ME (0,3/0,4/0,6 ME). Det er en økonomiændring og godkendes særskilt efter sweep.
3. **Vindbart Division 1:** titelvinduer og navngivne Div 1-klubber, herunder tuning af `opponentMatch`/`opponentGrowthCap` og re-baseline af golden tests. Det er en økonomiændring og godkendes særskilt.
4. **Save-ændringer:** nye sektioner `cup` og `rec` (rev 1) via én generisk sektionsloader, claim-nøgler til kapitler, og en "save fra nyere version"-skærm i 1.3. Det er en save-ændring og godkendes særskilt.
5. **Offline-kampafvikling:** bekræft at kampe kun spilles, mens appen er åben (ingen ændring foreslås). En eventuel "indhent op til 2 kampe" (03 udf. 6) kræver separat simulering og godkendelse.
6. **Rewarded:** $20 → 10 minutters reference-rate. Loftet på 1/døgn er uændret, og "fordobl offline" fravælges (K9).
7. **Interstitials:** gulv på 4 min, dagligt loft, ingen i FTUE og fredet zone ±60 s ved milepæle. **Antallet må kun falde, aldrig stige.**
8. **Club Cash:** lås prisgrundlaget til passiv netto (E7). Afgør derudover Empire 340 → 400 min (ja/nej), Klubstart 19 DKK (ja/nej) og Remove Ads-prisen (06 F-08: 39 eller 49 DKK).
9. **Gør pay-gap-portene G1–G5 og balance-gates E6 til faste release-kriterier.**
10. **Lokale notifikationer:** ja/nej. Det betyder ny tilladelse, ny afhængighed og ny privacy-tekst. Standardkategori er kun "afgørende kamp venter".
11. **Deling og rating:** godkend nye native afhængigheder (`react-native-view-shot`, `expo-sharing`, `expo-store-review`) i 1.3-buildet, og at deling ikke belønnes (højst kosmetisk).
12. **1.4-økonomien:** lønbudget E1, stadionringe E2, sponsorniveauer E4 og relative belønninger E8 som én samlet balance-revision med indfasning. Det er den største økonomiændring i planen.
13. **Transfermarkedets retning (2.0):** kun med E1 i drift, ikke-købbar ⭐ og ringfenced Club Cash (K5).
14. **Bekræft fravalg:**
    - træningscenter og andre styrkerabatter;
    - prestige-reset;
    - abonnement (indtil cloud-save);
    - Live Activities og Apple Watch;
    - serverbaserede ranglister;
    - lootboxes og tilfældige betalte genstande.
15. **Klub-DNA kun som identitet** (ingen bonus) og **fase B "Induct"** (`ls.hof`, `LS_REV` 1 → 2): ja/nej.
16. **1.4-timing:** højst 6–8 uger efter 1.3.
17. **RC 1.2.0-risici fundet af 07** (ikke rettet her, kun til beslutning):
    - **(a)** rate limiteren nøgler på klientstyret første `X-Forwarded-For`-værdi og slipper alt igennem over 50.000 nøgler (`rate-limit.ts:38-50`);
    - **(b)** CORS er åben (`app.use(cors())`, `app.ts:37`);
    - **(c)** kompatibilitetstests mod gamle builds importerer absolutte stier i `/home/user/fci-rc120/...` (`scripts/qa/old-builds-paid.ts:6-9`) og kan ikke køre i CI;
    - **(d)** CI kører ikke `--with-bundle-export`;
    - **(e)** RevenueCat Test Store-nøglen ligger stadig i `.replit` (07 R10).

    Afgør for hvert punkt, om det rettes i 1.2.x eller i 1.3 (M3).
18. **UGC og børn:** godkend, at sociale funktioner kun kommer som udfordringskort (P2P) eller Game Center, og at fritekst-klubnavne aldrig vises offentligt uden filter.
19. **Widget og App Group** først efter mindst én stabil App Store-release med egen signering.
20. **ASO:** navnet "Football Club Inc: Idle Tycoon", DA-butiksside nu, primær kategori Simulation, ingen årstalsmærkning.

---

## 9. Gennemført mod ikke verificeret

### 9.1 Simuleringer kørt af specialisterne (outputs ligger i repoet)

Jeg (syntese) har **ikke** kørt simuleringerne igen. Jeg har læst deres outputs og kontrolleret, at filerne findes. Kommandoer køres fra repo-roden. Worktreen har ingen `node_modules`. Flere specialister har derfor bundlet med esbuild fra `/home/user/fci-rc120`, som beskrevet i filhovederne.

| Script | Output | Reproduktion | Rolle |
|---|---|---|---|
| `simulations/gd-arc-flattening.ts` | `out/gd-arc-flattening.txt` | `npx tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json CLAUDE_REVIEW/next-gen/simulations/gd-arc-flattening.ts all 1,2,3,4 150 90` | 01 |
| `simulations/ng-econ-lib.ts`, `ng-run.ts`, `ng-batch.mjs`, `ng-report.ts`, `ng-stress.ts` | `out/summary.md`, `out/stress.md`, `out/runs.tar.gz` (135 kørsler) | `node CLAUDE_REVIEW/next-gen/simulations/ng-batch.mjs all` (~70 min på 4 kerner), derefter `npx tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.json CLAUDE_REVIEW/next-gen/simulations/ng-report.ts` og `… ng-stress.ts`. Til at genskabe `summary.md` fra de gemte data: `tar -xzf CLAUDE_REVIEW/next-gen/simulations/out/runs.tar.gz -C CLAUDE_REVIEW/next-gen/simulations/out` først | 02 |
| `simulations/03-retention-sessions.ts` | `out/03-retention-sessions.json` | `npx tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.json CLAUDE_REVIEW/next-gen/simulations/03-retention-sessions.ts 90` | 03 |
| `simulations/monetization-paygap.ts` | `out/monetization-paygap.{txt,json}` | `npx tsx CLAUDE_REVIEW/next-gen/simulations/monetization-paygap.ts 60 0,1,2,3,4` | 06 |
| `simulations/monetization-revenue-model.ts` | `out/monetization-revenue-model.txt` | `npx tsx CLAUDE_REVIEW/next-gen/simulations/monetization-revenue-model.ts` | 06 (**ren antagelsesmodel**) |
| `simulations/qa-threat-sims.ts` | `out/qa-threat-sims.txt` | `npx tsx CLAUDE_REVIEW/next-gen/simulations/qa-threat-sims.ts > CLAUDE_REVIEW/next-gen/simulations/out/qa-threat-sims.txt` (kræver node_modules eller esbuild-bundle) | 07 |

**Forbehold for alle motorsimuleringer [A]:**
- Autopiloten (`sim.ts`) er en grådig bot. Den køber ikke kontorer og henter ikke sponsorbonus.
- Effekter under ±5–10 t på Div 1 ligger inden for dens kaotiske spredning.
- Tallene viser struktur, ikke præcise oplevelsestider.
- Baselines varierer mellem harnesses: Div 1-median 42,1 t (02, 3 seeds/1.000 t), 38,7 t (02, 6 seeds/200 t) og 37,7 t (06, 5 seeds/60 t, `managerPlus`). De er ikke indbyrdes modstridende, men skal ikke blandes.

### 9.2 Kodelæsning, som jeg selv har udført i denne syntese

Verificeret ved grep og læsning på `d33e6e6`:
- `artifacts/api-server/src/middlewares/rate-limit.ts:38-50` (X-Forwarded-For som nøgle, `maxKeys = 50_000`);
- `artifacts/api-server/src/app.ts:37` (`app.use(cors())`);
- `artifacts/club-empire/game/engine.ts:627` (`MAX_OFFLINE_SECONDS = 7200`);
- `scripts/qa/old-builds-paid.ts:6-9` (absolutte stier til `/home/user/fci-rc120/...`);
- `game/config.ts:59,61` (`opponentGrowthCap: 1.6`, `opponentMatch: 0.6`);
- `game/league/config.ts:134` (`alumniKeep: 300`);
- `components/InterstitialPacer.tsx` (interstitial efter hver anden seniorkamp);
- ingen `expo-notifications` i `artifacts/club-empire/package.json` og `app.json`;
- `CLAUDE_REVIEW/11-roadmap-draft.md:24-26,68-71` (HoF og rekorder som nye datalag).

Alle andre kodehenvisninger i rapporten stammer fra specialisternes kodeanalyse og er ikke genlæst af mig.

### 9.3 Ikke kørt og ikke verificeret

- **Ingen test er kørt i denne runde:** ikke `pnpm test`, golden tests, DB-tests eller CI. Ingen test er påstået bestået.
- **Intet er målt på en fysisk iPhone:** FPS, hukommelse, save-skrivetid, VoiceOver, Dynamic Type, Reduce Motion, StoreKit, refusion, delekort-renderingstid. V2's og 05's performancebudgetter er estimater.
- **Omsætningstal er antagelser:** 4.400 → 7.600 DKK/md pr. 1.000 DAU, ARPDAU, konverteringer og eCPM (06's model med 24 low/base/high-parametre). De er til at sammenligne forslag, ikke til budgettering.
- **Markedsdata (08)** stammer fra søgemaskine-uddrag. `apps.apple.com` og `sensortower.com` kunne ikke hentes direkte. Ratings, omsætning og benchmarks skal verificeres i App Store Connect eller et ASO-værktøj.
- **Apple-regler** citeret af 06 og 09 er rapporteret hentet 2026-12-04 og ikke genverificeret af mig. Review-promptens grænse på 3 gange pr. 365 dage er velkendt, men ikke hentet i fuld tekst.
- **Udviklingsestimater** (S/M/L, uger i §7) er vurderinger.
- **Windows- og macOS-trin** (signering, P12, EAS) indgår ikke i denne analyse og er ikke verificeret.
- **Platformpraksis** for TikTok, Instagram, YouTube, Reddit og Discord er erfaringsbaseret.
- **Effekt af UX-ændringer** (dok → flere køb, FTUE → D1-retention) er hypoteser, der skal A/B-testes i TestFlight. Der findes ingen analytics.

### 9.4 Anbefalinger

Alt i §2, §4–§8 er **anbefalinger [R]**. Intet er implementeret, og intet er godkendt af ejeren.

### 9.5 Oprydning i denne mappe

- `simulations/out/runs/` (135 JSON-filer, ca. 11 MB) er pakket til `simulations/out/runs.tar.gz` (ca. 2,7 MB, under 3 MB-grænsen), og mappen er fjernet. En note om udpakning og regenerering er tilføjet nederst i `out/summary.md`.
- Der fandtes ingen midlertidige probe-filer (fx `_probe.ts`) i mappen.
- Grep efter private nøgler, `appl_`-, `sk_`- og `test_`-nøgler samt password-lignende strenge gav 0 fund i `CLAUDE_REVIEW/next-gen/`, inklusive arkivet.
- Ingen filer uden for `CLAUDE_REVIEW/next-gen/` er ændret.
