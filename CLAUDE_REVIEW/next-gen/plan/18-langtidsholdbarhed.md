# Plan 18 – Langtidsholdbarhed: plateauet, krydsningspunkter og mål efter sæson 25–200

**Rolle:** game designer / økonomianalytiker · **Dato:** 6. dec 2026 · **Status:** kun analyse. Ingen motor-, økonomi- eller app-ændringer. Intet her er godkendt.
**Grundlag:** RC 1.2.0-motoren, som er uændret i 2.0.0 (`artifacts/club-empire/game/engine.ts`, `config.ts`, `sim.ts`), plan/02, 05, 07, 10, 11, 13, plan/17 og BESLUTNINGSLOG.
**Ny måling [G18]:** `simulations/plan18-plateau-probe.ts` kører RC-motoren med `sim.ts`-autopiloten "manager": 4 seeds × 220 seniorsæsoner, ca. 20 s pr. seed. Den skriver én linje pr. sæson med division, styrke, indtægt, forbrug, tribuner, kapacitet og efterspørgsel.
- **Forbehold:** "manager" er en enkel, grådig bot. Den sparer ikke op til dyre tribuner og vinder færre titler end managerPlus i plan/02/10 (0–3 Div 1-titler pr. 200 sæsoner mod ca. 12–13 % af Div 1-sæsonerne).
- **Det holder:** strukturen (hvad der mættes og hvornår) følger af formlerne og er den samme i alle seeds.
- **Det er usikkert:** de absolutte titeltal.

Mærkning: [K] kodelæsning · [G] simuleret (tidligere planbilag) · [G18] simuleret her · [A] antagelse/fornemmelse.

## 0. Resumé

- **Plateauet er en ligevægt, ikke en mangel på penge.** Indtægten vokser kun med divisionen (×1,3 pr. division; Div 1 = 1,3^19 ≈ 146×). Næsten alle omkostninger vokser derimod eksponentielt med *niveau*:
  - træning ×1,075 pr. spillerniveau;
  - tribuner, faciliteter og service ×1,35 pr. niveau.
- **Når Div 1–2 er nået, holder indtægten op med at vokse.** Det sker omkring sæson 30 (≈ 32 aktive timer, ca. 2 uger for en aktiv spiller med 2–3 t/dag). Al ny indtægt går derefter til at erstatte pensionerede seniorer (et "løbebånd"). Styrke, kapacitet og indtægt står stille [G18].
- **Spillet ender i yo-yo mellem Div 1 og Div 2.** Div 1-modstanderne har styrke 133 (loftet ved `growth` 1,6). Klubben ligger stabilt på 100–120 [G18].
- **Del B er den rigtige løsning:** stadionringe som pengemål, V2-rivaler og titelvinduer som sportsligt mål, alder og generationer som beslutningsdybde.
- **Del B kommer først efter plateauet.** Aktive spillere rammer det før 2.1. **2.0.x skal derfor bygge bro** med *synlige mål og historie på eksisterende data*. Ingen af forslagene her ændrer økonomien. Undtagelsen er rewarded-skalering (plan/17 #4), som kræver ejergodkendelse.

## 1. Konkrete årsager til plateauet (ca. 2 uger for aktive spillere)

| # | Årsag | Tal | Kilde |
|---|---|---|---|
| 1 | **Indtægtskurven stopper ved Div 1.** Kampdagsindtægt skaleres med `moneyMult` = 1,3^(20−div). Efter Div 1 er der ingen multiplikator tilbage. Fans skaleres med samme faktor, men kan ikke komme ind (#3) | Kampdagsnetto pr. sæson: s10 78k → s20 1,7 mio → s30 8,1 mio → derefter **konstant 8,30 mio (Div 2) / 10,79 mio (Div 1)** i alle seeds | [K `moneyMult`], [G18] |
| 2 | **Omkostninger er eksponentielle i niveau og uafhængige af division.** Træning koster 18 × 1,075^(niveau−15). Tribune/service koster pris × 1,35^niveau | +1 niveau til hele XI: s20 ≈ 3 min indtægt → s30 ≈ 9–13 min → s200 ≈ 10–20 min (ca. +7,5 % pr. niveau) | [K `upgradeCost`, `stadiumPrice`], [G18] |
| 3 | **Stadionet bliver udsolgt, og ekstra fans tjener ikke penge.** Efterspørgslen overstiger kapaciteten med 20 % fra sæson 23–24 og ligger senere på 30–36k mod 7.960 pladser (4×) | Næste tribuneniveau tjener sig hjem på 1,2 t (s20), 7–10 t (s30+), og hvert yderligere niveau koster 35 % mere | [G18] |
| 4 | **Pensionsløbebåndet.** Seniorer starter som 18-årige og går på pension fra 33 (senest 38). Fra ca. sæson 16 går ca. 1,4 seniorer på pension pr. sæson | XI-gennemsnit flader ud på 121–126 fra sæson 25–33. Træningsbudgettet erstatter kun tabet | [K `seasonCareers`], [G 02 T5], [G18] |
| 5 | **Modstanderne følger med.** `opponentMatch` 0,6 og `growth`-loftet 1,6 giver Div 1-modstandere med styrke ca. 133 og Div 2 ca. 107. Klubben ligger på 100–120 | Div 1-andel 24–62 % pr. 50 sæsoner. Op- og nedrykninger 5–8 pr. 50 sæsoner (yo-yo) | [K `seasonStrength`], [G18] |
| 6 | **Engangskøb er udtømt tidligt.** Kontorer har faste priser ($35–750), og SoMe-centret stopper ved niveau 14 (s≈28). Faste belønninger følger ikke med: sponsorbonus maks. $1.000, rewarded $20, sæsonpræmie 40 × mm | Ved Div 1 er sæsonpræmien ca. 0,05 % af sæsonens kampdagsindtægt | [K], [G18] |

**Hvorfor føles det som "2 uger"?**
- Div 1 nås ved sæson 31–56 (33–60 t) i [G18] og median 42 t i [G 02]. Selve mætningen (indtægt, kapacitet, XI) sker allerede ved sæson 25–33 (27–35 t).
- Med 2–3 aktive timer om dagen er det 10–16 dage. En casual-spiller (1 t/dag) rammer det efter ca. 4–6 uger.

## 2. Mekanikker, der mister mening undervejs

| Mekanik | Mister mening ca. | Hvorfor | Evidens |
|---|---|---|---|
| Rewarded-annonce ($20/24 t) | **time 1** | Indtægten er allerede 455/min aktiv i Div 20 | [K], [G plan/11] |
| Sponsorbonus (hver 60. aktive minut, loftet til $500–1.000) | sæson ≈ 10 (Div ≈ 13) | Kampdagsnetto 78k pr. sæson ved s10, 1,7 mio ved s20 | [K `sponsorAmount`], [G18] |
| Kontorer (faste priser) | første timer | Engangskøb, intet at vælge bagefter | [K `officePrices`] |
| Fans, marketing og kampagner | **sæson 23–24** | Udsolgt. Ekstra fans giver ingen billetindtægt | [G18] |
| Tribuner og service | sæson ≈ 30 | Tilbagebetalingen springer fra ~1 t til 7–10 t, og hvert niveau koster 35 % mere | [G18] |
| SoMe-center | sæson ≈ 28 | Niveau 14. Næste niveau tjener sig ikke hjem | [G18] |
| Træning (beslutningsværdi) | sæson ≈ 30 | Erstatter kun pensioner. Styrken flytter sig ikke | [G18] |
| Seniorrekorder | time ≈ 40 | 0,000 nye rekorder pr. time i t40–150. Rekorder sættes i de lave divisioner | [G plan/02 §3.2] |
| Sæsonpræmie og titelpræmie | Div ≈ 10 | Under 1 % af én kampdag | [K/G 02] |
| Badges "Title collector" (1/5/25/100) og "Climber" (1/10/50/200) | **100 titler ≈ sæson 70, 200 oprykninger ≈ sæson 115** | Tællerne inkluderer ungdomsholdenes automatiske titler og oprykninger (220 titler og 218 oprykninger ved s120, seed 2) | [G18], [K `views.ts:1149`] |
| Ungdomsligaerne | når hver afdeling er i Div 1 | Automatiske trofæer (ca. 3,6/t) bliver baggrundsstøj | [G 02 T5] |
| Pakkeværdi | Div 5 | Passiv/aktiv ≤ 0,8 %, Empire ≈ 3 min spil | [G plan/11] |
| Sæsonarkiv | sæson 121 | Ringen på 120 sæsoner: "Older seasons are no longer kept" | [K `engine.ts:610`] |

**Mønster:** Alt, der er *pengebaseret og fast* eller *niveaubaseret og eksponentielt*, dør mellem sæson 10 og 30. Tilbage efter sæson 30 er kun tre ting: Div 1/2-yo-yo, pensioner og automatiske ungdomstrofæer.

## 3. Krydsningspunkter: hvornår penge, investeringer og sportslige resultater mister værdi

| Krydsningspunkt | Definition | Sæson (time) | Konsekvens |
|---|---|---|---|
| **K1 Fans → penge** | Efterspørgsel > 1,2 × kapacitet | s23–24 (≈ 25 t) i alle 4 seeds | Fanvækst og marketing er værdiløse |
| **K2 Investering → afkast** | Næste tribune tjener sig ikke hjem inden for ca. 5 aktive timer | s28–31 (≈ 30–33 t): tilbagebetaling 6,9–7,3 t; s40+: 7,1–9,6 t, ×1,35 pr. niveau | Den eneste kapacitetsinvestering bliver "spar op i en arbejdsuge" og derefter "aldrig". Autopiloten stopper på 128–132 tribuneniveauer |
| **K3 Penge → styrke** | Al træning går til at erstatte pensioner (XI-gennemsnit uændret ±6 i 30 sæsoner) | s25–33 (27–35 t) | Ekstra penge giver ingen sportslig effekt. Styrken ligger fast på 100–120 mod Div 1's 133 |
| **K4 Sport → penge** | Sæsonpræmie/kampdag < 1 %. Div 1 mod Div 2 = +30 % indtægt | fra Div ≈ 10 | Titel og placering har næsten ingen økonomisk betydning. Kun divisionen betyder noget |
| **K5 Køb → handlefrihed** | Pakke < 5 min aktivt spil | Div 10 (Empire ≈ 11 min) → Div 5 (≈ 3 min) | Købet mister værdi lige der, hvor spilleren møder plateauet (→ del B F4/B6) |

**Del B flytter krydsningspunkterne [A, ud fra plan/11 §5.1]:**
- **K2 flyttes:** de 10 stadionringe (+10 % hver, kun for tjente penge) koster ved Div 1 ca. 7 mio, ved t100 286 mio og ved t500 1,78 mia. Ved en indtægt på 0,24–0,66 mio/min svarer det til ca. 0,5 → 7 → 45 aktive timer pr. ring. K2 flyttes fra ca. 30 t til ca. 150–250 t.
- **K3 får mening:** stjerner og gyldne årgange gør talent til styrke, og alder gør løbebåndet til planlægning.
- **Begrænsning:** når ringe og center er færdige, opstår K2 igen (plan/11: "efter t100 kun én stor investering"). Det er en del B-kalibreringsopgave, ikke en 2.0.x-opgave.

## 4. Meningsfulde mål efter sæson 25, 50, 100 og 200

En sæson er ca. 1 aktiv time. Målene skal kunne optjenes (ingen køb), må ikke nulstille noget og må ikke love funktioner, der ikke findes (beslutning 14).

| Horisont | Hvor er klubben [G18] | Mål, der kan bygges | Data | Passer med del B |
|---|---|---|---|---|
| **s25** (≈ 27 t) | Div 3–6, udsolgt | **"Sold out"-mål:** "Udvid stadion: efterspørgsel 18.000 mod 7.240 pladser · næste tribune tjener sig hjem på ≈ X t" (*nyt i 2.0.x*). **Vejen til Div 1:** "Division 4 af 20 · 3 oprykninger tilbage" | `matchdayForecast`, `L.best`, `stadiumPrice` | Fortsætter ind i del B's stadiontrin 6 og ringe |
| **s50** (≈ 52 t) | Div 1/2-yo-yo | **Div 1-rekorder og -tællere:** sæsoner i Div 1, længste Div 1-ophold, bedste Div 1-placering, hurtigste genoprykning (*2.0.x, kun view på `L.history`*). Med del B: titelvinduer, ærkerival, playoff | `L.history` (120) | Del B `rec`-sektion med backfill overtager tallene. Samme nøgler, ingen dobbelt sandhed |
| **s100** (≈ 100 t) | Div 1/2 | **Jubilæum "Season 100"** (badget findes allerede) som kapitelkort i History med klubbens 100 sæsoner i tal. **Æra- og årtikort** (plan/17 #11). Med del B: Hall of Legends og dynasti-milepæle | History-hub, `ls.car`, `L.history` | Æra-kortet er skelettet til del B's æraer |
| **s200** (≈ 200 t) | Div 1/2 | **Permanent klubbog** (plan/17 #12, arkiv > 120 sæsoner). Badge-trin ud over 100 titler/200 oprykninger (fx 250/500/1.000; kun stolthed). Senere: kontinental cup (parkeret) for top 2 i Div 1 | save-sektion (B5) | Hører til del B-migrationen |

## 5. Fastholdelse uden kunstige grænser

**Principper**
- Spillet har i dag ingen energi, ingen ventetimer mod betaling og intet dagligt loft. Offlineloftet på 2 t er ens for alle. Det skal blive sådan.
- Plateauet må ikke "løses" med:
  - tidsbegrænsede events (parkeret);
  - loginbelønninger eller daglige opgaver (afvist);
  - boosts til salg (06-monetization: "manglende passiv indtægt efter Div 1 må ikke løses med købbare boosts").
- Fastholdelse skal komme fra tre ting:
  - *en næste investering med rimelig tilbagebetaling* (del B-ringe);
  - *en sportslig fortælling* (del B V2 og generationer);
  - *synlig historie* (2.0.x og del B).

**Forslag (rangeret)**

| # | Forslag | Effekt | Tid (agent-t) | Risiko | Kategori | Motor/økonomi? |
|---|---|---|---|---|---|---|
| L1 | **"Sold out"-investeringsmål** i Næste mål-kortet: efterspørgsel mod pladser og tilbagebetaling for næste tribune (eksisterende `matchdayForecast` og `stadiumPrice`). Udvider plan/17 #6 | Høj [A]: K1/K2 bliver en synlig opsparingsbeslutning i stedet for stilstand. Det er den eneste investering, der stadig betaler sig ved s30–60 (7–10 t) | 4–6 | Lav (ren view) | **2.0.x** | Nej |
| L2 | **Div 1-rekorder og -tællere** (Div 1-sæsoner, længste ophold, bedste placering, hurtigste genoprykning) i Records og som Næste mål ("Hold Div 1 for 3. sæson i træk") | Middel-høj: rekordtavlen lever igen efter t40 (0 nye rekorder i dag) | 6–8 | Lav. Nøglerne skal koordineres med del B `rec` | **2.0.x** | Nej |
| L3 | **Truppens aldersprofil** i Squad: hvor mange seniorer stopper inden for 1, 3 og 5 sæsoner (fra `seniorAge` og `retirementFromAge`) | Middel: gør løbebåndet (K3) planlægbart. Forbereder del B's karriereprofiler | 3–4 | Lav | **2.0.x** | Nej |
| L4 | **Badge-trin forlænges** (titler 250/500/1.000, oprykninger 500/1.000). Ingen penge | Lav-middel: badges dør i dag ved ca. s70/s115 | 1–2 | Meget lav | **2.0.x** | Nej |
| L5 | **Rewarded følger klubbens størrelse** (plan/17 #4, beslutning 19) | Fairness: gratis spillere får en reel valgfri håndsrækning | 8–12 | Middel (server og kontrakt) | **2.0.x** (ejer-ja) | **Ja, økonomi** |
| L6 | **Jubilæum s100 + æra- og årtikort** | Middel [A]: kapitler i stedet for gentagelse | 6–8 | Lav | 2.1 (sammen med del B-æraer) | Nej |
| L7 | **Kalibrering af ringene i del B:** ringenes tilbagebetaling bør ligge i et bånd (fx 5–20 aktive t), så der altid er en næste investering. Ved ring 10 bør der være en plan (trin 6 + kontinental cup senere) | Høj: forhindrer at K2 vender tilbage ved t150–250 | 4–6 (simulering) | Lav (analyse) | **2.1 del B** | Ja (del B-kalibrering) |
| L8 | **Div 1 V2 skal bryde yo-yo'en:** tjek i kalibreringen, at udfordrer og titelvinduer giver storhedstider frem for 50/50 Div 1/Div 2. Mål som i ejerens dynasti-krav | Høj | indgår i del B | – | **2.1 del B** | Ja (del B) |
| L9 | **Permanent klubbog > 120 sæsoner** (plan/17 #12) | Middel. Rammer først ved ca. 120 t | 4–6 | Middel (save) | 2.1 (B5) | Save |
| L10 | **Valgfri lokal notifikation, når offlineloftet er nået** (beslutning 21: efter lancering, kun tilvalg, aldrig mere end én pr. fravær) | Middel [A]. Ingen pres: den fortæller kun, at loftet er nået | 6–8 | Middel (native modul, tilladelser) | Senere (2.1.x) | Nej |
| L11 | **Kontinental cup** for top 2 i Div 1 (parkeret i beslutning 14) | Høj for s100+ [A] | stor | Høj | Senere (2.2), kun hvis data viser frafald efter del B | Ja |

**Ikke anbefalet:**
- At hæve `growth`-loftet, ændre `opponentMatch` eller skalere tribunepriser med divisionen i 2.0.x. Det er økonomiændringer, som del B allerede kalibrerer samlet.
- At skalere sponsorbonus eller sæsonpræmie alene (inflation uden indhold, jf. 02 "A: kun nye kilder").

## 6. Anbefalet køreplan for de første 3 måneder efter lancering (lancering ≈ 10. dec)

| Periode | Indhold | Hvorfor nu | Forudsætning |
|---|---|---|---|
| **Uge 0–1** (10.–17. dec) | Kun stabilitet og hotfixes. Måleramme kører (plan/17 A5). Ingen nye funktioner | Lancering og App Review. Må ikke forsinke TF-A eller RC | – |
| **Uge 1–3** (17. dec–7. jan): **2.0.1** | L1 sold-out-mål + plan/17 #6 næste mål, L2 Div 1-rekorder, L3 aldersprofil, L4 badge-trin, plan/17 #5 rating-prompt, plan/17 #7 historisk kontekst. **L5 rewarded** som særskilt pakke med 20-seeds-regression og staging | De første aktive spillere rammer plateauet ca. 24.–28. dec | Ejergodkendelse pr. pakke. L5 kræver ejer-ja og prod-deploy-ja |
| **Uge 3–8** (jan–start feb): **2.1 del B** | Alder, positioner, talentrapport, F5/F2, stjerner og gyldne årgange, Div 1 V2 + pokal, legender, stadiontrin 6 og ringe, B5-migration. **L7 og L8 som eksplicitte kalibreringsporte** | Casual-spillere når plateauet efter 4–6 uger (ca. 10.–25. jan) | Del B-godkendelse og grøn kalibrering |
| **Uge 8–13** (feb–start mar): **2.1.x** | Tuning ud fra data (D7/D28, sessioner, rewarded/DAU, køb). L6 jubilæum og æra-kort, L9 permanent klubbog (hvis ikke i B5), L10 notifikation (tilvalg). Beslutning om kontinental cup (L11) ud fra D28-data | Første data efter del B | Ejergodkendelse |

**Målepunkter (fra plan/17 A5):**
- D7/D28-fastholdelse;
- sessioner pr. aktiv enhed;
- andel af spillere, der er aktive efter dag 14 (plateauet);
- rewarded-visninger pr. DAU;
- konvertering pr. pakke;
- anmeldelser, der nævner "boring", "nothing to do" eller "grind".

**Om datagrundlaget:** ASC-tal er forsinkede og kun opt-in, så de giver retning, ikke præcision.

## 7. Ærlighed om grundlaget

- Tidspunkterne for mætning (K1–K3) er robuste: de følger af formlerne og ligger tæt i alle 4 seeds.
- Titelrater og Div 1-tidspunkter afhænger af autopiloten. Brug plan/02/10's managerPlus-tal (Div 1 ≈ 42 t, ca. 12–13 % titler pr. Div 1-sæson) som reference.
- Effekterne af L1–L4, L6 og L10 er fornemmelser [A]. De skal vurderes med målerammen, ikke med simulering.
- Ingen kørsel brugte mere end ca. 20 s CPU pr. seed. TF-A er ikke berørt.
