# 01 – Game Designer (next-gen): kerneløkke, mid/late game og "hvad nu efter Division 1?"

**Rolle:** Game Designer · **Grundlag:** RC 1.2.0 (d33e6e6), gren `claude/next-gen-design` · **Kun analyse og design.** Ingen ændringer i spilkode, økonomi, køb, reklamer eller saves.

**Bygger på:**
- `02-game-design.md` (Kritisk: "intet spil efter Division 1"; tomgang før ligaen);
- `10-innovation.md` §1–4 og §11–12 (pokal, træningskampe, transfer, kontinental, legacy, bestyrelsesmål);
- `12-udviklingsplan.md` (1.3 pokal/bestyrelse, 1.4 kontinental/legacy, transfer parkeret);
- `league-system/15–16` (merit-ping-pong).

Jeg gentager ikke de analyser. Dette dokument giver **nye målinger på RC 1.2** og **konkrete regler** for de features, som de tidligere dokumenter kun nævner som idéer.

Mærkning: **[Gennemført]** = målt med simulering eller kodeanalyse · **[Antagelse]** = vurdering · **[Anbefaling]** = mit forslag.

---

## 1. Status og fund

### 1.1 Simulering: hvor flader buen ud? [Gennemført]

- **Script:** `CLAUDE_REVIEW/next-gen/simulations/gd-arc-flattening.ts`
- **Output:** `simulations/out/gd-arc-flattening.txt`
- **Kørsel:** `npx tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json CLAUDE_REVIEW/next-gen/simulations/gd-arc-flattening.ts all 1,2,3,4 150 90`

**Metode:**
- Motorens egen `manager`-autopilot (`sim.ts`), 4 seeds, 150 aktive timer.
- Autopiloten handler hvert 10. sekund før ligaen og én gang pr. kampdag efter.
- Del B kører kalenderdage med `reconcile` (offline-loft på 2 t, ingen kampe offline).

**Definitioner:**
- **Nyhedshændelse:** milepæl, ny bedste division, seniortitel, oprykning eller ungdomstrofæ (`ls.arc.tro`).
- **Beslutning:** en handling, der ændrer andet end spillerniveau og kontanter, altså køb, afdeling, rekruttering eller forfremmelse. Ren træning tælles for sig.

**Første gang i aktive timer:**

| Seed | Senior åben | Ligaberettiget | Div 15 | Div 10 | Div 5 | **Div 1** |
|---|---|---|---|---|---|---|
| 1 | 1,24 | 2,22 | 7,1 | 12,1 | 19,1 | **32,1** |
| 2 | 1,24 | 2,22 | 7,1 | 12,1 | 18,1 | **44,1** |
| 3 | 1,24 | 2,22 | 8,1 | 13,1 | 20,1 | **29,1** |
| 4 | 1,28 | 3,45 | 11,4 | 16,4 | 22,4 | **35,4** |

Buen er hurtig og jævn frem til Division 5 (ca. 5 divisioner pr. 5 timer). De sidste 4 divisioner (Div 5 → 1) tager 10–22 timer, næsten lige så lang tid som de første 15 (ca. 16–19 timer).

**Pr. aktiv time, før og efter Division 1 (4 seeds):**

| Mål | Før Div 1 | Efter Div 1 | Ændring |
|---|---|---|---|
| Beslutninger/time | 25–35 | 6,5–7,2 | **−73 til −81 %** |
| Seniortitler/time | 0,45–0,68 | 0,06–0,09 | ca. −88 % |
| Nyhedshændelser/time | 6,2–7,9 | 2,9–3,7 | ca. −50 % |
| …heraf ungdomstrofæer | ca. 70 % | **ca. 90–95 %** | automatiske, uden beslutning |
| Rene træningshandlinger/time | 30–40 | 30–40 | uændret |
| Længste periode uden nyhed | 1,0 t | **2,5–4,2 t** | |

**I Division 1** (26–78 sæsoner pr. seed):
- **0–1 mesterskab i alt.**
- 5–9 nedrykninger.
- Gennemsnitlig placering 4,6–5,6 af 7.

Klubben bliver altså ikke en topklub i Division 1, men en elevator mellem Division 1 og 2. Nettoindtjeningen svinger mellem ca. $2.050/min (Div 2) og $2.700/min (Div 1). Kontanterne lander på samme loft i alle seeds ($7,02e5), fordi autopiloten kun kan bruge dem på tribuner.

**Konklusion [Gennemført]:**
- Efter Division 1 er der kun én løkke tilbage: træn → op/ned mellem Div 1 og 2.
- L1-ungdomsligaerne holder nyhedsstrømmen kunstigt oppe, men de giver ingen beslutninger.
- *Begrænsning:* autopiloten køber aldrig kontorer (10/11 ukøbt) og er ikke et menneske. Tallene viser derfor strukturen, ikke den præcise oplevelse.

### 1.2 Kalenderrejser (Del B, seed 1) [Gennemført]

| Mønster | Dag 1 | Dag 7 | Dag 30 | Dag 90 |
|---|---|---|---|---|
| Casual 3×10 min | 11 seniorer, ingen sæson, $87/min | Div 18, $51/min | Div 9 | Div 2 (bedste: 1) |
| Regular 2×30 min | 14 seniorer, ingen sæson | Div 17, **$15/min** | Div 3 | **Div 1, 60 dage uden mål** |
| Engaged 1×90 min | 2 seniorer | Div 17, **$9/min** | **Div 1 nået** | Div 2, 2 måneder på plateauet |

- **Første 10 aktive minutter:** 15 spillere, 2 afdelinger, $25/min og 5 claims (heraf `ls.kickoff` og `ls.youth-win` fra L1-venskabskampe). Det fungerer godt.
- **Indtægtsfaldet ved ligastart findes stadig i 1.2:** dag 1 giver $77–87/min, dag 7 kun $9–15/min (02 fund 1).
- **Kampe spilles ikke offline.** Casual-spilleren rykker derfor kun op i aktiv tid. Hun er i Div 9 på dag 30 og når aldrig de sene mål inden for 90 dage.
- **De engagerede rammer slutningen inden for 30 dage.** "Efter toppen" er altså ikke et 1.4-problem. Det rammer de bedste spillere, som skriver anmeldelser og laver TikToks, i den første måned efter lancering.

### 1.3 Kodeanalyse: hvad findes allerede? [Gennemført]

- **L1 har allerede en historikmotor:**
  - `ls.arc` (trofæer, bedste placeringer), `ls.rec` (rekorder: største sejr, stime, point, topscorer);
  - `ls.tsc` (topscorere), `ls.alu`/`ls.car` (karrierer, 300 tidligere spillere), `ls.sev`, `ls.po`.
  - Seniorhistorikken spejles ind (`ls.sen`).
  - **Klubhistorik er derfor især et præsentationsjob, ikke ny datamodel.**
- **Senior-ligaen** (`engine.ts:600–620`):
  - Kun førstepladsen rykker op, kun sidstepladsen ned.
  - Præmien er `prizeBase × moneyMult × placering` plus sponsor ved top 3.
  - Division 1 har ingen særregler. Milepælen "Top flight" ($50.000) svarer til ca. 20 min indtjening.
- **Der findes ingen modstanderidentitet i seniorligaen.** Tabellen genskabes hver sæson (`newSeason`), så der er ingen rivaler, der kan huskes.

---

## 2. Kerneløkken som fire tidsskalaer [Anbefaling]

| Løkke | Varighed | I dag | Mangler |
|---|---|---|---|
| **Minut** | 10 s–3 min | Træn, rekruttér, kapacitet, forfremmelse | Ok. Efter Div 1 er ca. 80 % af handlingerne rene træningstryk |
| **Kampdag** | 5 min | Resultat, lager, fans | Ingen indsats ud over ligapoint. **Pokalrunden hører til her** |
| **Sæson** | 60 min | Op/ned, præmie | Sæsonslut-ceremoni, transfervindue, bestyrelsesmål |
| **Æra** | 3–10 sæsoner | **Findes ikke** | Kontinental rangliste, legacy, dynastier |

Designreglen er, at hver løkke skal have **én synlig ting at vinde** og **én ting at vælge**. Efter Division 1 er sæsonløkken tømt, og æraløkken findes ikke. Forslagene nedenfor fylder netop disse to huller og ændrer ikke minutløkken.

---

## 3. Forslag

### F1 · Pokalen ("Club Cup"), afviklet i ligarunderne

**Regler foran (det spilleren ser):** "Pokalkamp i dag!" fire gange pr. sæson. Vind, og du er videre. Finalen spilles ved sæsonslut.

**Dybde bagved:**
- **Format:** 16 hold, knockout. Runder i ligarunde 3, 6, 9 og 12. Pokalkampen spilles i **samme kampdag** og samme 5 minutter som ligakampen. Der er ingen ekstra spilletid og ingen ekstra interstitials (10-innovation §3a, som jeg støtter).
- **Lodtrækning:** modstandere fra division `d−4 … d+3`, vægtet mod højere divisioner. Det giver "giant killing" i begge retninger.
- **Hjemmebane:** det lavest rangerede hold har hjemmebane. Der er ingen ekstra billetindtægt (kun ligakampen fylder stadion), så stadionøkonomien bliver ikke dobbelt.
- **Uafgjort:** straffespark (50/50 justeret med ±10 % for styrke).
- **Præmie:**
  - engangsbeløb pr. runde = 15/25/40/75 % af sæsonens ligapræmie for 1.-pladsen;
  - trofæ i klubbogen (F5);
  - rekorder: "største pokaleventyr" (sejr over højeste division).
- **RNG:** separat strøm (`identityHash(seed+'cup'+sæson+runde)`), så ligaens golden tests står.
- **Efter Division 1:** pokalvinderen kvalificerer sig til F4.

| Spillerværdi | Udviklingstid | Risiko | Indtjening | Principtjek |
|---|---|---|---|---|
| 5 | M | Lav–mid (RNG-isolation, save-felt `league.cup?`) | 2 (indirekte: fastholdelse og flere sessioner) | Nemt ✔ (automatisk) · svært at optimere ✔ (rotation/lager før finale) · ingen p2w ✔ |

---

### F2 · Træningskampe: "Opvarmning" (før ligaen) og "Sommerturné" (mellem sæsoner)

Roadmappen (12) fravælger træningskampe. Jeg er uenig i begrundelsen og foreslår en snæver variant.

**F2a Opvarmning:**
- Fra **7 seniorer** og indtil ligaen er åben kan seniorholdet spille én træningskamp hvert 5. minut. Resten af holdet fyldes op med akademispillere.
- Ingen penge.
- En sejr giver +2 % "form" til første ligasæson (maks. +10 %) og +5 fans.
- Det udfylder ventetiden mellem Senior-afdelingen og ligaen (1,0–2,2 aktive timer målt i 1.2), og spilleren *ser* holdet før ligaen.
- L1 gør allerede det samme for ungdomshold (`friendlies: true`, `friendlyStrength 0.8`). Funktionen kan genbruges direkte.

**F2b Sommerturné:**
- Ved sæsonskifte vælger spilleren 1 af 3 turnéer:
  - **Lokal** (gratis): +fans;
  - **Regional** ($ = 10 % af sæsonpræmien): +fans og +2 % form;
  - **Udland** (kun Div 1–5, $ = 25 %): +5 % kontinental koefficient (F4) og afslører en transferspiller (F3).
- Turnéen afgøres med det samme som 3 resultatlinjer. Ingen ventetid og ingen reklamer.

| Spillerværdi | Udviklingstid | Risiko | Indtjening | Principtjek |
|---|---|---|---|---|
| 3 | S (F2a) / M (F2b) | Lav (ingen pengepræmie = ingen pengemaskine) | 1 | Nemt ✔ (én knap / 1 af 3) · svært ✔ (turné-valg er en investering) · ingen p2w ✔ |

---

### F3 · Fair transfermarked: "Transfervinduet" med Omdømme

**Problem:** Club Cash kan købes, så "kontanter → spillere" bliver pay-to-win (10 §2). Jeg foreslår derfor et marked, hvor **betalingsvalutaen ikke kan købes**.

**Regler foran:**
- Ved hvert sæsonskifte åbner et vindue med **3 spillere til salg** og **bud på dine egne**.
- Du kan hente 1 og sælge op til 2.

**Dybde bagved:**
- **Omdømme (⭐) er en ny valuta, der kun optjenes sportsligt:**
  - +1 pr. ligatitel/oprykning (senior);
  - +1 pr. 5 ungdomstrofæer;
  - +3 pr. pokal;
  - +5 pr. kontinentalt gruppeavancement;
  - **+X når en egenudviklet spiller sælges** (X = spillerens niveau / divisionens medianniveau).
  - Omdømme kan aldrig købes og gives aldrig i reklamebelønninger.
- **Pris:** en spiller koster ⭐ (efter niveau over din medianspiller) **plus** kontanter (signing fee, skaleret med `moneyMult`).
  - Kontanterne alene giver ingen adgang. Købt Club Cash hjælper altså kun med den del, du også selv kunne have tjent.
- **Lønnen** er 1,5× normal seniorløn. Kontrakten er 3 sæsoner, og spilleren er 27–31 år. **Han kan ikke trænes** (han er "færdig"). Han er altså en genvej til styrke *nu*, som koster fremtid.
- **Salg:** AI-klubber byder på dine bedste ungdoms- og talentspillere. Det giver "Selling club" som legitim strategi: akademiet bliver en eksportfabrik med ⭐ og kontanter. Kontingentparadokset (02 fund 2) får dermed en sportslig modvægt.
- **Lejeaftale** (fra 10 §2): én veteran på 1-sæsonskontrakt, kun til at dække huller op til 11 seniorer.
  - Koster 0 ⭐ og høj løn.
  - Det fjerner ligafrysningen ved pensioneringer (02 fund 5).

| Spillerværdi | Udviklingstid | Risiko | Indtjening | Principtjek |
|---|---|---|---|---|
| 5 | L | Mid–høj (balance, `playerIdentity`, 25-loft; kræver sweep) | 2 | Nemt ✔ (3 kort, 1 valg) · svært ✔ (nu vs. fremtid, løn, ⭐-økonomi) · **ingen p2w ✔, fordi ⭐ ikke kan købes** |

---

### F4 · Internationale turneringer: "Kontinentalcuppen" og klubkoefficienten

**Kernen:** Division 1 skal være en **ny stige**, ikke en slutstreg. Stigen er en permanent rangliste over 32 fiktive kontinentale klubber. Du starter som nr. 32.

**Regler foran:**
- Top 2 i Division 1 og pokalvinderen deltager året efter.
- Gruppespil med 4 hold → kvartfinale → semifinale → finale.

**Dybde bagved:**
- **Afvikling:** gruppespillet (6 kampe) i ligarunde 2, 4, 6, 8, 10 og 12, i samme kampdag som ligakampen og uden ekstra tid. Knockout-runderne spilles i sæsonafslutningen som "Europa-aftenen": 3 kampe, der vises i sekvens med en ticker.
- **Modstanderstyrke:** median for Division 1 × 1,1 (gruppe) til 1,5 (finale).
- **Koefficient:**
  - point pr. sejr/avancement, rullende over 5 sæsoner;
  - **ranglisteplaceringen er "den nye division"**, med milepæle ved top 16, top 8, top 4 og nr. 1;
  - et stigesystem, som spillere allerede forstår fra 20→1.
- **Belønning:** engangspræmier (ikke en løbende indtægt, så cash-shop-referenceraten ikke påvirkes, jf. 10 §13.5), ⭐ og et landemærke i klubområdet: flagstang med kontinentale flag, senere et trofærum (F6).
- Klubber, navne og flag er fiktive. Der bruges ingen rigtige turneringsmærker.

| Spillerværdi | Udviklingstid | Risiko | Indtjening | Principtjek |
|---|---|---|---|---|
| 5 | L (M med F1-motoren) | Mid (sent-spil-balance; kræver dev-hop til Div 1) | 3 (fastholdelse af de mest betalingsvillige) | Nemt ✔ · svært ✔ (koefficient = langsigtet trup-planlægning) · ingen p2w ✔ |

---

### F5 · Klubbogen: historik, rekorder og "rekord slået!"

**Regler foran:**
- En fane **"Klubben"** med en tidslinje (én linje pr. sæson: division, placering, trofæer, topscorer), en trofæhylde, en rekordtavle og Hall of Fame.
- **Dybde bagved:** data findes allerede i `ls.arc/rec/tsc/alu/car` [Gennemført, kodeanalyse]. Det nye er:
  1. **Seniorrekorder** i samme format: højeste tilskuertal, flest point, længste stime, største sejr, hurtigste oprykning.
  2. **"Rekord slået"-banner** i kampdagens resultat. Det er billigt og giver meget.
  3. **Hall of Fame:** pensionerede seniorer med ≥ 8 sæsoner eller ≥ 100 mål optages automatisk, med navn og årstal.
  4. **Delbart sæsonkort** (billede: klubfarver, sæson, placering, trofæ) til organisk markedsføring.
- **Lager:** ny historik skal have et loft (`histSeasons 40` findes). Seniorhistorikken er allerede begrænset til 120 sæsoner i `g.league.history`. Arkivet skal derfor bære de permanente tal (det gør L1 allerede).

| Spillerværdi | Udviklingstid | Risiko | Indtjening | Principtjek |
|---|---|---|---|---|
| 4 | S–M | Lav (kun læsning og ny UI; seniorrekorder er et lille additivt felt) | 2 (delbare kort giver organisk vækst) | Nemt ✔ · ✔ · ✔ |

---

### F6 · Prestige og legacy: "Klubbens æra" (ingen nulstilling)

**Princip:** Ingen prestige-reset. Spillerne har personlig tilknytning til navne og historie (L1 har netop gjort holdnavne permanente), og en reset ville ødelægge det. I stedet bruges en **legacy-stige** plus **æra-mål**.

**Regler foran:**
- Hver 5. sæson (fra Division 5) giver bestyrelsen et **æra-mål**. Spilleren vælger 1 af 3, fx:
  - "Vind ligaen inden for 5 sæsoner";
  - "Nå top 16 i Kontinentalcuppen";
  - "Vind pokalen med ≥ 6 egne akademispillere i XI".
- Et opnået mål giver en æra-titel i klubbogen (fx "Akademiets guldalder 34–38") og en **legacy-stjerne**.

**Dybde bagved:**
- Legacy-stjerner låser **kosmetik og landemærker** op i klubområdet (V2's organiske distrikter, ingen økonomieffekt):
  - 1: statue af klubbens topscorer;
  - 3: museum;
  - 5: lysanlæg på stadion;
  - 10: "Legendernes Allé" med Hall of Fame-navne.
- Klubområdet vokser altså videre, når økonomien har nået sit loft. I dag går den visuelle udvikling i stå samtidig med stigen.
- **Dynasti-milepæle:** 3 titler i træk, "Double" (liga + pokal), "Treble" (+ kontinental).
- Æra-mål kombinerer det med 10-innovation §12A (Board Brief), men det bindes til 5-sæsoners horisonten i stedet for hver sæson, så det ikke bliver en tjekliste.

| Spillerværdi | Udviklingstid | Risiko | Indtjening | Principtjek |
|---|---|---|---|---|
| 4 | M | Lav (kosmetik og flag i `g.claimed`-mønstret) | 3 (kosmetik kan *også* sælges direkte, se §4) | Nemt ✔ (1 af 3) · svært ✔ (målet kræver trupplanlægning) · ingen p2w ✔ |

---

### F7 · Division 1 skal kunne vindes: titelkamp med navngivne rivaler

**Målt problem:** 0–1 titel i 26–78 Division 1-sæsoner og gennemsnitsplads 4,6–5,6 af 7 [Gennemført]. Når det ikke kan lade sig gøre at vinde Division 1, bliver alt ovenfor (F4, F6) uopnåeligt for de fleste.

**Regler foran:**
- Division 1 har 6 **faste** modstanderklubber med navn og farver, der overlever fra sæson til sæson.
- Hver klub har en "form" og op- og nedture.
- Én er "ærkerivalen", og derbyet giver dobbelt efterspørgsel.

**Dybde bagved:**
- **Modstandernes styrke** følger en langsom random walk i ±15 % om ligaens median. Én klub er i "storhedstid" (×1,25) i 3–6 sæsoner, og så skifter det. Det giver vinduer, hvor titlen er realistisk.
- **Spillerens løftestænger:**
  - trupdybde (25 seniorer);
  - F3-transfers;
  - lejeaftaler;
  - stadionindtjening, der betaler løn.
- **Målet** for en veldrevet klub er ca. **15–25 % titelchance pr. sæson** (en god klub vinder hver 4.–7. sæson), ikke 1 %. Det skal måles med et sweep og kræver ejerens godkendelse (økonomien ændres).
- `opponentMatch 0.6` og `opponentGrowthCap 1.6` er de oplagte knapper. Jeg ændrer intet. Det er et forslag til tuning.

| Spillerværdi | Udviklingstid | Risiko | Indtjening | Principtjek |
|---|---|---|---|---|
| 5 | M | Mid (balance-sweep og golden tests re-baselines; ejerbeslutning) | 2 | Svært at optimere ✔ (vinduer skal udnyttes) · byg en klub der har råd ✔ · ingen p2w ✔ |

---

### F8 · Æra-sæsoner i realtid (28 dage, kun kosmetik)

**Regler foran:**
- Hver 4. uge starter en "Sæson" med et tema (fx "Akademimåned": dobbelt ⭐ for solgte egne spillere, eller "Pokalfeber").
- Der er 5 trin med kosmetiske belønninger: trøjer, banemønstre, flag.

**Dybde bagved:**
- Ren klientlogik med dato (offline-sikker med `clockDebt`-mønstret). Ingen server, ingen ranglister mod andre spillere i første version.
- **Formål:** returårsag på dag 30 og 90 for spillere, der er på plateauet, og indhold til TikTok og Instagram ("denne måneds trøje").
- **Betaling:** et valgfrit "Supporterpas" (kun kosmetik) er muligt. Det giver aldrig styrke, ⭐ eller kontanter.

| Spillerværdi | Udviklingstid | Risiko | Indtjening | Principtjek |
|---|---|---|---|---|
| 3 | M | Mid (urmanipulation, indholdsproduktion hver måned) | 4 | Nemt ✔ · ✔ · **kun kosmetik, ingen p2w ✔** |

### Prioritering [Anbefaling]

| # | Feature | Værdi | Tid | Hvorfor i denne rækkefølge |
|---|---|---|---|---|
| 1 | F5 Klubbogen | 4 | S–M | Data findes, lav risiko, delbar |
| 2 | F7 Vindbar Division 1 | 5 | M | Forudsætning for F4 og F6 |
| 3 | F1 Pokal | 5 | M | Motoren genbruges i F4 |
| 4 | F2a Opvarmning | 3 | S | Lukker hullet før ligaen |
| 5 | F4 Kontinentalcup | 5 | L | Ny stige efter Division 1 |
| 6 | F6 Æra og legacy | 4 | M | Mål på 5-sæsoners horisont |
| 7 | F3 Transfervindue | 5 | L | Kræver ⭐-økonomi og sweep |
| 8 | F8 Realtidssæsoner | 3 | M | Først når der er indhold at rotere |

---

## 4. Brugerrejser: i dag og målbillede [Gennemført / Anbefaling]

| Tidspunkt | I dag (målt, regular 2×30 min) | Målbillede med F1–F8 |
|---|---|---|
| **Første 10 min** | 15 spillere, 2 afdelinger, 5 claims, $25/min. Godt tempo | Uændret. Tilføj kun "din klub er grundlagt"-sæsonkort (F5), som kan deles |
| **Dag 1** | 13–14 seniorer, **ingen seniorkamp spillet**. Hullet mellem Senior og liga er 1–2 aktive timer | F2a: træningskampe fra 7 seniorer. Første "rigtige" resultat og første rekord ("første sejr") på dag 1 |
| **Dag 7** | Div 17, netto **$15/min**, tomgang (indtægtsfald) | Første pokalrunde (F1), måske en "giant killing"-historie. Første sommerturné-valg (F2b). Klubbogen har 6 linjer |
| **Dag 30** | Div 3 (engaged: Div 1 nået, intet mere at gøre) | Titelkamp i Div 1 med en kendt rival (F7). Første transfervindue med ⭐ (F3). Første æra-mål valgt (F6) |
| **Dag 90** | Div 1 sammen med Div 2, **60 dage uden mål** | Kontinental koefficient som rangliste (F4). Legacy-landemærker i klubområdet (F6). Månedlig sæson (F8). Hall of Fame med egne legender |
| Casual (3×10 min) | Div 9 på dag 30, Div 2 på dag 90 | Pokal og klubbog giver mål *undervejs*, også uden Division 1 |

---

## 5. Udfordringer til andre roller og til roadmappen

1. **Til økonomien ("flere pengeslugere"):** [Gennemført] Efter Division 1 ligger kontanterne kun på ca. 330–750 minutters nettoindtjening. Problemet er ikke ophobede penge, men at **der ikke er noget meningsfuldt at bruge dem på**. Nye pengeslugere uden sportslig eller visuel effekt (fx dyrere tribuner) forlænger blot tomgangen. Dræn bør bindes til F3 (løn) og F7 (trupdybde).
2. **Til monetarisering (sæsonpas, pokalbilletter, "transferpakker"):** Alt, der lader kontanter eller Club Cash købe adgang til spillere, turneringer eller ⭐, er pay-to-win. F3 virker kun, fordi ⭐ ikke kan købes. Supporterpas og legacy-kosmetik er det rigtige sted at tjene penge.
3. **Til retention (push og daglige login-belønninger):** [Gennemført] **Kampe spilles ikke offline.** "Kampen er klar"-notifikationer lover derfor noget, der ikke sker, mens appen er lukket. Daglige kontantbelønninger inflaterer, og faste beløb mister værdien efter ca. 15 timer (12). Returårsager bør være *begivenheder*: pokalrunde, transfervindue og månedens sæson.
4. **Til roadmappen (1.3 pokal, 1.4 kontinental):** [Gennemført] Engagerede spillere når Division 1 på **dag 16–30**. "Efter toppen" kommer derfor flere måneder for sent, hvis 1.4 udkommer et kvartal efter lancering. F7 og F5 bør med i 1.3, og F4 bør planlægges, før pokalmotoren låses.
5. **Til visuelt (organisk klubområde V2):** Klubområdets vækst er bundet til økonomi og faciliteter, som flader ud ved ca. time 50. Uden legacy-landemærker (F6) holder byen op med at vokse lige når spilleren er mest investeret. V2 bør reservere et "legacy-distrikt".
6. **Til ligaen ('merit'):** 45 % ping-pong i Division 1-skift (15–16) gør ungdomshistorikken svær at fortælle i Klubbogen (F5). Det taler for "top-half hold". Ellers bør klubbogen skrive historien pr. **trup/afdeling** og ikke pr. holdbogstav.

---

## 6. Antagelser og begrænsninger

- **[Antagelse]** Autopiloten svarer til en optimerende spiller. Rigtige spillere køber kontorer og spiller langsommere. Tiderne er derfor nedre grænser.
- **[Antagelse]** Sessionsmønstrene (3×10, 2×30, 1×90 min, 16 vågne timer) er de samme som i `design-sessions.ts`.
- **[Antagelse]** Alle procentsatser i F1–F8 (præmier, titelchance 15–25 %, ⭐-satser) er startværdier og skal køres gennem 6-seed/100-sæsoners sweepet og godkendes af ejeren.
- **[Gennemført]** Ingen spilkode, økonomi eller saves er ændret. Simuleringen bruger kun motorens offentlige funktioner.
