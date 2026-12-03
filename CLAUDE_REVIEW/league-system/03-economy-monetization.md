# 03 – Økonomi og monetisering i det samlede ligasystem

**Rolle:** Game Economy + Monetization Specialist · **Dato:** 3. december 2026 · **Branch/worktree:** `claude/league-system-design` (`/home/user/fci-league`)
**Afgrænsning:** Kun analyse. Ingen eksisterende fil er ændret, og intet er committet. Mine filer: denne rapport, `simulations/economy-*.ts`, `simulations/economy-run-all.sh` og outputs i `simulations/economy-out/`. Bundles er bygget til `/var/tmp/fci-econ/`, ikke i repoet. Alle tal herunder kommer fra kørsler, jeg selv har lavet (kommandoer i §11). Hvor et tal er en antagelse eller en øvre grænse, står det udtrykkeligt.

---

## 1. Sammenfatning

1. **Ungdomsligaerne kan indføres uden at forværre inflation eller soft-lock, hvis de belønner uden penge.** Med det anbefalede belønningsdesign er ligaernes samlede kontantbidrag over 1.000 timer **$60** (fire engangsmilepæle). Omdømmets sponsorbonus udgør **0,06–0,09 %** af bruttoindtjeningen for aktive spillere og **0,48–0,73 %** for sporadiske. Gennemsnitsindtjeningen pr. time i timerne 500–1.000 ligger inden for **−3,6 % til +3,9 %** af i dag. Det er inden for støjen fra Division 1↔2-pendlingen. Kassen gik aldrig under startbeløbet ($25) i nogen af de 54 strategikørsler, hverken på nuværende main eller med rebalanceringen.
2. **Senior forbliver den kommercielle motor.** 98–99 % af indtjeningen kommer stadig fra seniorkampdage (se 03-game-economy.md). En ren "holdfarm", der aldrig rykker spillere op fra Children, tjener **6,5k/t** mod **25–29 mio/t** for en seniorklub efter 100 timer. Det er 4.000 gange mindre.
3. **Den reelle udnyttelsesrisiko er omdømme, ikke penge.** Hvis hvert hold tæller fuldt uden loft, når en ren Children-farm **2.068–2.633 i omdømme** (mere end 2× det foreslåede loft) uden nogensinde at have et seniorhold. Med reglerne "kun A-hold tæller fuldt, B tæller 25 %, C+ tæller 0" plus loft og aftagende værdi ender den på **109**. Det giver ca. +1 % effekt.
4. **Strategierne divergerer tidligt og i trofæer/omdømme, men konvergerer økonomisk i sen-spillet.** I time 5–25 er forskellen i indtjening op til **2,4–6,8×**. Første trofæ kommer efter 60–300 min, første seniorkamp efter 110–290 min. Efter 1.000 timer har ungdomsfokus og balanceret **860–1.095 A-holdstitler** mod 295–574 for de andre, og omdømmet ligger fra **521 til 815**. Men senior-divisionen ender i 1–2 for alle seks strategier, og indtjeningen ligger inden for 1,5–1,8× (Kommerciel er højest pga. VIP). Ligasystemet løser **ikke** sen-spillets plateau (03-game-economy F1). Det tilføjer samlemål, men ikke økonomisk variation.
5. **Reklamer: Den nuværende tæller er sikker, så længe ungdomsresultater ikke bliver `kind: 'match'`-events.** I dag vises **0 interstitials før seniorligaen** (verificeret i kode og simulering). Hvis hvert resultat på en fælles kampdag talte som en kamp, ville spilleren få **24–30 interstitials i første time** og **~6.600–7.300 efter 100 timer** mod 572–589 i dag. Det er et krav, at hver kampdag tæller højst 1, og kun hvis seniorholdet spillede.

---

## 2. Metode og antagelser

### 2.1 Hvad er rigtig motor, og hvad er model
- **Rigtig, uændret motor** (`artifacts/club-empire/game/engine.ts`): seniorligaen, kampdagsøkonomien, kontingenter, løn, træning, kontorer, offline-afregning (`reconcile`, loft på 2 t, ingen kampe offline) og reference-raten for cash packs (`cashShopReferenceRate` + `calculateCashShopReward`).
- **Simuleret ungdomslag ovenpå** (`economy-league-lib.ts`). Match Engine-prototypen (`prototype/league.ts`) dukkede først op, mens mine kørsler var i gang, så jeg har **ikke** importeret den. I stedet bruger jeg en simpel, dokumenteret model:
  - Ligaer: Children 5, Youth 10, Talent 10, Academy 10 divisioner. 7 hold pr. division, 12 runder, så en sæson varer 60 aktive minutter, ligesom senior.
  - **Formater (ejerens beslutning): 5v5, 8v8, 11v11, 11v11.** Et hold, der ikke kan stille med sit format, taber 0–3 på walkover.
  - Kampdag hvert 5. aktive minut, fælles for alle hold, **fra minut 5**, også før der findes et seniorhold. Ingen ungdomskampe offline.
  - Hold = afdelingens spillere sorteret efter niveau og delt op i `teamSize`-portioner (A = de stærkeste). Nye hold starter i laveste division.
  - Holdstyrke = 0,5 + gennemsnitlig "modenhed" for de bedste `format` spillere. Modenhed er (niveau − indgangsniveau)/(oprykningsniveau − indgangsniveau) og ligger mellem 0 og 1. Dertil kommer op til +0,1 for bane og trænere. Modstandernes styrke = 0,55 (bund) til 1,45 (top) × 0,85–1,15. Målmodellen er den samme som `expectedGoals` i engine.ts.
  - 1 op og 1 ned. B-hold kan ikke rykke op i A-holdets division (blokeringsregel).
- **Forskelle fra prototypen:** Prototypen bruger andre gruppestørrelser og stiger, plus begreber som "registered/withdrawn". Mine økonomiske konklusioner afhænger ikke af stigens præcise tal, fordi den anbefalede belønning er ikke-monetær. De afhænger kun af, *hvor mange* titler/hold der findes, og det dækker reglerne i §4 uanset stigen.

### 2.2 Strategier (egne bots, `STRATEGIES` i lib)
En kopi af `sim.ts`-autopilotens logik med knapper. `sim.ts` selv er uændret.

| Strategi | Holder (ikke oprykket) A-holdets kerne | Træningsfokus | Kontorer / VIP / sponsor |
|---|---|---|---|
| Børne-/ungdomsfokus (`youth`) | 5 Children + 8 Youth | Children/Youth først | – |
| Talentfabrik (`talent`) | ingen, rykker alt op hurtigst muligt | alle juniorer (op til 30) | rekruttering, scouting, HR, vedligehold |
| Eliteakademi (`elite`) | 11 Talent + 11 Academy (når ≥ 11 seniorer) | Talent/Academy først | rekruttering, HR, scouting (3× reserve) |
| Seniorfokus (`senior`) | ingen | top-11 seniorer (= `sim.ts`) | – |
| Kommerciel klub (`commercial`) | ingen | top-11 seniorer | alle kontorer (3×), VIP < 50 % af kassen, sponsorbonus |
| Balanceret klub (`balanced`) | 5/8/11/11, kun når ≥ 16 seniorer | top-11 seniorer | alle kontorer (3×), VIP < 20 %, sponsorbonus |
| Holdfarm (`farm`, kun exploit-test) | alle Children, rykker aldrig op | Children | rekruttering, scouting |

Spillere, der holdes tilbage, frigives (rykkes op) ved hver ungdomssæsons afslutning. Det svarer til dilemmaet i briefens §7.

### 2.3 Profiler og varianter
- **Aktiv:** Appen er åben hele tiden. **Sporadisk:** 4 × 15 min om dagen. Hvert fravær på ~5 t 45 m afregnes med loftet på 2 t (samme profil som 03-game-economy.md). N timer svarer altså til N dage.
- **Nuværende main** vs. **rebalancering**: `moneyGrowth` 1,4→1,3, `costGrowth` 1,45→1,35, **plus gældssikkerhedsnet**. Sikkerhedsnettet er modelleret som (a) offline-afregning kan ikke trække kassen under min(før, 0) og (b) gratis redningsrekrut, når kassen er < 0 og der ikke er nogen juniorer. Begge PR'er er ejergodkendte, men ikke merget. Jeg har modelleret dem i simuleringen ud fra beskrivelsen, ikke ud fra PR-koden.
- Checkpoints: 5, 15, 30 min samt 1, 5, 10, 25, 50, 100, 500, 1.000 aktive timer. Hele 1.000 t er simuleret, intet er ekstrapoleret.
- Seed 0 for hele matrixen. Seeds 0–2 for robusthed (100 t) og for tidlige/køb-kørsler.

### 2.4 Begrænsninger (vigtige)
- Bots er ikke mennesker. `senior`-botten (= `sim.ts`) er langsom før ligaen (kendt fra 03-game-economy F10). Små tidlige pengebeløb flytter derfor bottens første seniorkamp meget (§6). Det er en følsomhedsindikator, ikke en præcis forudsigelse for mennesker.
- Indtjening pr. enkelt time svinger med ±30 % i sen-spillet, fordi klubben pendler mellem Division 1 og 2. Til sammenligninger bruger jeg derfor **vinduesgennemsnit** (tabellen nederst i `tables.md`).
- Omdømmeeffekterne er påført *uden for* motoren som multiplikatorer på eksisterende strømme (sponsor, auto-rekruttering, positiv fanvækst). En rigtig implementering bør ligge i `economy()`/`advance` (se §8 om reference-raten).
- Gældssikkerhedsnettet blev **aldrig udløst** i disse strategier (laveste kasse = $25 i alle kørsler). Simuleringerne siger derfor intet om selve nettet, kun at ligasystemet ikke skaber nye gældsveje.

---

## 3. Belønningsdesign for ungdomsligaerne (anbefaling, konkrete tal)

**Princip:** Ungdom belønnes med *status, historie og muligheder*, ikke med penge. Penge kommer fra senior. Alle effekter er multiplikatorer på strømme, der allerede findes, og har et loft. Ingen effekt hæver lofter (fanloft, kapacitet, holdstyrke).

### 3.1 Trofæer og historik (ingen penge)
- **Mesterskab** pr. liga og division (fx "Youth League Division 4 Champions"), **oprykning**, **op-/nedrykningsmarkering**, sæsonhistorik pr. hold.
- **Kun A-hold får "rigtige" trofæer i klubbens trofæskab.** B/C-holds titler registreres som "Reserve titles" i holdets egen historik.
  - Begrundelse: Når B ikke kan rykke op i A's division, vinder B den samme division igen og igen. I simuleringen giver det **1.892–6.111 B+-titler efter 1.000 t** mod 283–1.165 A-titler. Uden adskillelse bliver trofæskabet meningsløst.
- **Rekorder** (største sejr, længste stime, flest titler i træk, spiller fra Children til Senior): kun historik, ingen penge.

### 3.2 Club Reputation (ny stat, 0–1.000, vises som 0–5 stjerner à 200)

| Komponent | Beregning | Loft |
|---|---|---:|
| **Senior-standing** | 400 × (20 − division)/19, *nuværende* division. 0 før seniorligaen. | 400 |
| **Ungdoms-standing** | Pr. afdeling: 75 × (D − division)/(D − 1) for A-holdet. B-hold 25 %, C+ 0 %. | 300 |
| **Legacy (trofæer)** | Senior-titel 20 + 2 × (20 − div). Ungdomstitel (A): Children 6, Youth 8, Talent 10, Academy 12. B 25 %, C+ 0. Oprykning +5. Gentaget titel i samme liga+division: × 0,5ⁿ (min. 10 %). Henfald 2 % pr. sæson (60 aktive min). | 300 |
| **I alt** | | **1.000** |

**Effekter** (lineære, fuld effekt ved 1.000):

| Effekt | Maks. | Hvad den *ikke* gør |
|---|---:|---|
| Auto-rekrutteringstempo | +25 % | Ingen ekstra kapacitet. Rekruttering kræver stadig plads. |
| Rekrutkvalitet: andel nye Children-rekrutter på niveau 2 | 20 % | Sparer ~$2 træning pr. spiller. Ingen direkte styrke. |
| Passive sponsorer + sæsonsponsorat | +10 % | Ingen effekt på billetter, varer, TV, præmier, packs eller annoncer. |
| Positiv fanvækst | +10 % | Fanloftet er uændret, og tab er uændrede (samme princip som Marketing Office). |
| (Senere) adgang til turneringer | fx ≥ 3 stjerner | Briefens §10, kun langsigtet plan. |

Effekterne stabler multiplikativt med kontorerne, men da kontorerne kun giver +10 %/+20 %, er samlet maks. ca. +21 % sponsor og +50 % rekrutteringstempo.

**Simuleret omdømme** (forslag, main, aktiv, seed 0):

| | 1 t | 5 t | 10 t | 25 t | 50 t | 100 t | 1.000 t |
|---|---:|---:|---:|---:|---:|---:|---:|
| Børne-/ungdomsfokus | 30 | 313 | 583 | 897 | 913 | 782 | 736 |
| Talentfabrik | 30 | 208 | 365 | 723 | 703 | 649 | 521 |
| Eliteakademi | 30 | 29 | 224 | 749 | 855 | 738 | 630 |
| Seniorfokus | 0 | 122 | 398 | 731 | 882 | 725 | 560 |
| Kommerciel | 0 | 30 | 307 | 717 | 836 | 679 | 555 |
| Balanceret | 0 | 30 | 307 | 864 | 966 | 863 | 815 |
| Holdfarm (100 t) | – | – | 143 (10 t) | – | 120 (50 t) | 109 | – |

Omdømmet stiger hurtigst for ungdomsfokus. Det topper omkring 50 t og falder derefter, når legacy henfalder og gentagne titler giver mindre. Det betyder, at sen-spillet kræver vedligehold og ikke kan "låses" på maks. Ingen strategi sidder fast på 1.000.

### 3.3 Milepæle (engangs, små faste beløb kun i første time)
Simuleret (`YOUTH_MILESTONES`): *First kick-off* $5 · *First youth win* $10 · *Two leagues playing* $20 · *First trophy* $25 · *All four youth leagues playing* $0 (badge). I alt **$60**. Til sammenligning giver de eksisterende tidlige milepæle $5–40 hver. Senere milepæle (fx "Youth League Division 1", "Treble", "Spiller fra Children til Senior") bør **kun være badges/omdømme**.

### 3.4 Rekrutteringsmuligheder
Omdømmets rekrutteringseffekter (§3.2) plus en ikke-monetær "Scouting invitation" pr. ungdomssæson fra 2 stjerner: én ekstra gratis Children-rekrut på niveau 2, som kræver ledig kapacitet. Det er ikke simuleret særskilt. Værdien er højst $2 + én træning.

### 3.5 Små kontante beløb?
**Anbefaling: nej, ud over milepælene.** Det testede alternativ "udviklingstilskud" giver 10 min × reference-rate pr. A-holdstitel, højst én pr. afdeling pr. sæson:
- Tidligt fylder tilskuddet mærkbart: holdfarmen får **4,3–8,0 %** af sin (lille) indtjening fra det, og ungdomsfokus får +$421 i første time mod $60.
- Sent er tilskuddet ligegyldigt: 0,05–0,13 % af indtjeningen.

Det giver altså mest der, hvor balancen er mest skrøbelig (første timer), og intet der, hvor spilleren kunne mærke det. Hvis ejeren alligevel vil have det, så kun for A-hold og med loft.

---

## 4. Exploit-analyse: mange hold for at høste belønninger (`economy-farm.ts`, 100 t, aktiv)

**Baggrund:** Holdene oprettes automatisk (`organizeTeams`). Et nyt hold opstår, når en afdeling har flere spillere end `teamSize` (Children 10, Youth/Talent 15, Academy 20), og det koster intet ud over spillernes kapacitet. "Flere hold" betyder derfor "flere spillere". Children-spillere betaler allerede $1/min i kontingent (det kendte kontingentparadoks).

| Regel | Farm: indtjening/t (100 t) | Farm: omdømme | Farm: liga-kontanter / andel | Seniorklub: liga-kontanter / andel |
|---|---:|---:|---|---|
| Ingen ligabelønning | 6.498 | 0 | 0 | 0 |
| **Forslag** (A fuldt, B 25 %, C+ 0, lofter, aftagende) | 6.503 | **109** | 0 | 0 |
| Forslag + udviklingstilskud | 6.886 | 108 | 33,4k / 4,85 % | 1,40 mio / 0,05 % |
| Omdømme uden lofter (alle hold 100 %) | 6.503 | **2.068** | 0 | 0 |
| Naiv: $2 pr. sejr pr. hold | 6.646 | 2.155 | 12,7k / 1,91 % | 8,4k / 0,00 % |
| Naiv: ungdoms-gate (fans-baseret) | – | 2.153 | 4,4k / 0,67 % | **22,2 mio / 0,82 %** |
| Naiv: 25 % af seniorpræmie pr. hold | – | 2.096 | 9,5k / 1,43 % | 2,9 mio / 0,10 % |

(main. Rebalancering giver samme billede: farm 7.964/t, omdømme 109 med forslag mod 2.633 uden lofter.)

**Konklusioner**
1. **Kontantfarming er ikke en reel trussel i den nuværende økonomi.** Seniorindtjeningen (×595 pengestige) overdøver alt. Farmen når 14–17 Children-hold og vinder **1.090–1.364 titler på 100 t**, mest B+-hold i bunddivisionen, men tjener stadig kun 6,5–8k/t.
2. **Omdømmefarming er den reelle risiko.** Uden holdvægtning og lofter giver mange hold 2× maks. omdømme helt uden seniorhold. Det ville betyde +50 % rekrutteringstempo og +20 % sponsor osv. **Lofter og vægtning er nødvendige.**
3. **Fans-/kampdagsbaserede ungdomsindtægter skalerer med senior** (22 mio over 100 t). De bliver dermed endnu en inflationskanal. Frarådes.

**Foreslåede værn** (alle med i "forslag" og simuleret, undtagen det sidste punkt):
- Kun A-hold tæller fuldt. B tæller 25 %, C+ tæller 0 for omdømme. Trofæskabet viser kun A-holdets titler.
- Lofter på hver komponent og i alt. Aftagende værdi for gentagne titler i samme liga+division. Henfald.
- Blokeringsregel: B kan ikke rykke op i A's division.
- Ingen kontanter pr. hold, pr. kamp eller pr. fan i ungdomsligaerne.
- Holdomkostninger: **ingen ny holdafgift.** Holdene oprettes automatisk, så spilleren ville betale for noget, han ikke har valgt. En afgift er også en ny gældskilde (soft-lock-risiko). Spillerne betaler allerede gennem kapacitetsomkostninger (trænere, bolde, udstyr, omklædning).
- *(Ikke simuleret, anbefales)* Ungdomstitlens legacy-værdi bør skaleres med divisionen, fx × (D − div + 1)/D. Så kan det ikke betale sig at nedrykke A-holdet med vilje for at samle bundtitler. Allerede i den simulerede model koster det mere i standing (op til −75 pr. afdeling) end titlen giver (6–12 legacy, aftagende).

### 4.1 Forfeits (ejerens input: walkover ved for få spillere)
- **Omfang i simuleringen:** Forfeits er hyppige: **2.651–47.203 over 1.000 t** pr. strategi. De kommer fra (a) nye B-hold, der opstår med 1 spiller (fx Children-spiller nr. 11), og (b) **Academy-tilstopningen** (03-game-economy F1). I sen-spillet står 130–160 Academy-spillere på loftet, kapaciteten er fuld, og Talent-afdelingen er tom (0 spillere). Talent A-holdet taber så **hver kamp på walkover i hundredvis af timer**. Ligasystemet gør altså en eksisterende flaskehals synlig. Balanceret klub (som holder spillere tilbage) har på main 9–15× færre forfeits.
- **Økonomisk anbefaling:**
  1. **Ingen bøder eller gebyrer for forfeits.** Det ville straffe automatisk oprettede hold og skabe en ny gældsvej.
  2. Et hold, der ikke kan stille med sit format ved sæsonstart, **tilmeldes ikke** ("withdrawn", som prototypen allerede har som event). Forfeits midt i sæsonen tæller som 0–3-nederlag (ejerens regel).
  3. Forfeits påvirker kun omdømmet gennem holdets placering/nedrykning. Kun A-holdet vejer fuldt, så tomme B/C-hold kan hverken skade eller hjælpe omdømmet nævneværdigt.
  4. **Manipulation:** Et tomt B-hold, der taber på walkover til A-holdet i samme division, giver A 3 gratis point. Det fjernes af blokeringsreglen. Hvis A og B undtagelsesvis står i samme bunddivision, bør interne walkover-kampe annulleres (0 point til begge) eller placeres i hver sin gruppe.
  5. Academy-tilstopningen bør løses i designet: auto-frigivelse eller en lille, loftbelagt "udlejning" af overskydende Academy-spillere. Ellers vil sen-spillet vise permanente walkovers.

---

## 5. De seks strategier over tid

Komplette tabeller: `simulations/economy-out/tables.md`. Uddrag (forslag, seed 0):

**Senior-division og indtjening/t, nuværende main, aktiv**

| Strategi | 1 t | 5 t | 10 t | 25 t | 50 t | 100 t | 1.000 t | Gns. indtj./t 500–1.000 t |
|---|---|---|---|---|---|---|---|---:|
| Børne-/ungdomsfokus | – · 2,6k | D18 · 7,4k | D13 · 98k | D3 · 19,0 mio | D1 · 40,6 mio | D2 · 29,2 mio | D2 · 29,2 mio | 35,9 mio |
| Talentfabrik | – · 2,5k | D18 · 6,3k | D15 · 48k | D4 · 13,3 mio | D2 · 30,0 mio | D1 · 40,8 mio | D2 · 29,2 mio | 37,4 mio |
| Eliteakademi | – · 2,7k | D20 · 3,4k | D17 · 15k | D6 · 4,7 mio | D1 · 40,6 mio | D1 · 40,9 mio | D1 · 40,9 mio | 36,1 mio |
| Seniorfokus | – · 2,5k | D18 · 4,5k | D13 · 78k | D3 · 14,4 mio | D1 · 40,6 mio | D1 · 40,8 mio | D1 · 32,1 mio | 37,1 mio |
| Kommerciel | – · 2,0k | D20 · 3,1k | D15 · 39k | D4 · 13,4 mio | D1 · 51,4 mio | D1 · 51,7 mio | D1 · 51,7 mio | 47,3 mio |
| Balanceret | – · 2,0k | D20 · 3,1k | D15 · 39k | D3 · 24,1 mio | D2 · 36,3 mio | D2 · 36,5 mio | D1 · 51,1 mio | 47,5 mio |

**Med rebalancering + sikkerhedsnet, aktiv:** Division 1–3 efter 50 t for alle. Plateau **8,3–11,3 mio/t** (gennemsnit 500–1.000 t) mod 36–48 mio/t. Inflationen er altså ~4× lavere, og ligaen ændrer ikke på det.

**Sporadisk (main):** Første seniorkamp efter 45–50 aktive min for ungdomsfokus/senior/kommerciel/balanceret (offline-kontingenter finansierer opstarten). Plateau 43–56 mio/t (gennemsnit 500–1.000 t).

**Trofæer efter 1.000 t (senior / A-ungdom), main aktiv:** Ungdomsfokus 124 / 860 · Talentfabrik 115 / 295 · Elite 106 / 574 · Senior 106 / 295 · Kommerciel 118 / 297 · Balanceret 120 / 1.095.

**Første hændelser (main, aktiv, seed 0):** Første ungdomskamp **5 min**, første ungdomssejr **10 min** for alle. Første trofæ efter 60 min (ungdom/talent/elite) til 300 min (kommerciel/balanceret). Første seniorkamp efter 110 / 130 / 290 / 170 / 280 / 280 min.

**Robusthed (3 seeds, 100 t):** Divisionen ved 50 t er 1–2 for alle strategier og seeds. Indtjening ved 100 t: Kommerciel 51,7 mio i alle seeds. Rangordenen af A-titler holdes på tværs af seeds: Balanceret 110–114 > Ungdom 89–103 > Elite 64–68 > Senior/Kommerciel/Talent 36–53.

**Vurdering**
- **Forskellige veje:**
  - Ungdomsfokus: tidligste trofæer, tidligste seniorstart og hurtigst omdømme. Til gengæld laveste sen-indtjening (35,9 mio).
  - Kommerciel: højeste indtjening (+26 %, VIP), men få ungdomstitler.
  - Elite: Talent+Academy A i Division 1, men langsomst i gang.
  - Balanceret: flest titler og højest omdømme, men sent første trofæ.
- **Ingen strategi dominerer i de første 50 timer.** **I sen-spillet er Balanceret dog tæt på dominant:** Den tjener lige så meget som Kommerciel og vinder flest titler, fordi det ikke længere koster noget at holde ungdomsspillere tilbage, når økonomien er mættet. Det er et symptom på plateauet (F1), ikke på ligasystemet.
- **Talentfabrikken har ingen unik gevinst i sen-spillet.** Den har lavest omdømme, og juniorer har ingen salgsværdi. Hvis strategien skal være en reel vej, kræver det et særskilt designvalg, fx rekorder/omdømme for "spillere udviklet til Senior" eller små, loftbelagte transfers. Det kræver ejergodkendelse.
- **Senior er stadig motoren:** Ligaens kontanter = $60, og omdømmets sponsorbonus = 0,06–0,09 % (aktiv) eller 0,48–0,73 % (sporadisk) af bruttoindtjeningen i alle seks strategier.

---

## 6. Kampdagsindtjening og timing: skal ungdomskampe give penge?

**I dag:** `MatchReport.youth` er tom, og `youthGate` er altid 0 (`engine.ts` playMatchday: "Kept as zero/empty fields for compatibility"). `config.youthGate = 0.3` er dødt.

**Første 30 min / 6 t** (`early.md`, gennemsnit af 3 seeds, main):

| Strategi · variant | Brutto 5 / 15 / 30 / 60 min | Brutto 6 t | Liga+milepæle-kontanter 60 min | Første seniorkamp (min) |
|---|---|---:|---:|---|
| Senior · i dag | 68,8 / 219 / 583 / 2.020 | 15,2k | 0 | > 360 (0/3 seeds) |
| Senior · ligaer uden belønning | identisk | 15,2k | 0 | > 360 |
| Senior · **forslag** | 77,1 / 256 / 627 / 2.563 | 19,5k | 43 | 212 |
| Senior · naiv $2/sejr/hold | 77,8 / 265 / 665 / 2.789 | 23,1k | 78 | 195 |
| Balanceret · i dag | 68,8 / 219 / 536 / 1.848 | 20,0k | 0 | 245 |
| Balanceret · forslag | 77,1 / 256 / 622 / 1.920 | 20,9k | 43 | 232 |

**Konklusioner**
- Ungdomskampe uden penge ændrer intet i økonomien (identiske tal), men giver første kamp efter **5 min** og første sejr efter **10 min**. Det dækker briefens krav om "første kamp inden for ~5 minutter".
- Den tidlige økonomi er **meget følsom over for små beløb**: En ny klub tjener $4,45/min (≈ $267/t) netto passivt ved start (5 × $1/min kontingent − træner, vedligehold og drift). Selv $43 i milepæle flytter bottens seniorstart fra > 6 t til ~3½ t. Den effekt er sandsynligvis mindre for mennesker, men retningen er klar.
- **Anbefaling:** Ungdomskampe giver **ingen kampdagsindtægt**. Belønninger er ikke-monetære. De eneste penge er de få engangsmilepæle (≤ $60 i alt), og de bør afstemmes med spildesignets mål for første time.

---

## 7. Reklamer

### 7.1 Status i dag (verificeret i kode)
- `countNewSeniorMatches` (`components/adPolicy.ts:45-47`) tæller events med `kind === 'match'`. Kun seniorens `playMatchday` laver sådanne events (`engine.ts`, `addEvent(g, 'match', …)`), og `playMatchday` returnerer straks, hvis `!leagueEligibility(g).eligible`.
- **Før seniorligaen vises der derfor 0 interstitials.** Den eneste annonce er den frivillige rewarded "Sponsor message" i shoppen ($20, 24 t cooldown).
- I simuleringen (main, aktiv) kommer første seniorkamp efter 110–290 aktive minutter, og der er 0 interstitials før.

### 7.2 Hvad sker der, hvis tællingen ændres (simuleret, main, aktiv, seed 0)

| Tælleregel | Annoncer efter 1 t / 10 t / 100 t |
|---|---|
| **Nuværende: kun seniorkampe** | 0 / 31–49 / 571–589 |
| Hvert kampresultat (senior + ungdom) tæller | 24–30 / 381–517 / 6.614–7.330 |
| Hver kampdag tæller én gang | 6 / 60 / 600 (og 6 pr. time før senior) |

### 7.3 Krav og anbefalinger (ingen frekvensændring)
1. **Ungdomsresultater må aldrig være `kind: 'match'`-events.** Brug ét samlet `matchday`-event pr. kampdag, eller gem resultaterne i ligatilstanden. Tælleren skal fortsat kun tælle seniorkampe. En kampdag giver +1, hvis seniorholdet spillede, ellers 0.
2. **Ingen reklame mellem resultaterne på en kampdag:** Kampdagsoversigten skal tælle som `matchBannerVisible` (pause → `wait`), så interstitialen tidligst kommer, når oversigten er lukket og spilleren har været inaktiv i ≥ 4 s.
3. **Ingen reklame efter ungdomskampe:** følger af punkt 1. Det bør dækkes af en ny case i `adPolicy.check.ts`: "kampdag med 1 senior + 12 ungdomsresultater ⇒ +1; kampdag uden senior ⇒ +0".
4. **Event-loft:** `g.events` holder kun 30 events. Hvis ungdomsresultater blev events, kunne en enkelt kampdag skubbe seniorens kampevent ud. Så misser `GameContext` kampbanneret, og tælleren tæller for lidt. Det er endnu en grund til punkt 1.
5. **Før seniorholdet findes:** Behold 0 interstitials. Med ungdomskampe fra minut 5 får spilleren nu flere "naturlige pauser", men de skal ikke bruges til annoncer uden en særskilt beslutning. Hvis ejeren senere vil se på det, er den mindst invasive mulighed at gøre den rewarded sponsor message mere synlig før senior (opt-in, uændret cooldown). Det er kun en anbefaling.
6. Remove Ads, købsbeskyttelse (`purchaseInProgress`), samtykke og RevenueCat/AdMob berøres ikke af ligasystemet, så længe punkt 1 overholdes.

---

## 8. Køb: kan cash packs købe titler? Reference-raten

**Træningsloft:** Ungdomsspillere kan ikke trænes over afdelingens oprykningsniveau.
- At træne hele A-holdet til loftet koster **$25 (Children 5v5) + $112 (Youth 8v8) + $363 (Talent 11v11) + $660 (Academy 11v11) = $1.160** (beregnet ud fra `upgradeBase`/`upgradeGrowth`).
- Det er mindre end én Empire-pakke på gulvet ($1.513).
- Penge kan altså hurtigt gøre et ungdomshold "maks.", men **ikke stærkere end maks.**, og stigen tager mindst én sæson pr. division (Children ≥ 4 sæsoner til Division 1, de andre ≥ 9).

**Simuleret** (`packs.md`, 3 seeds, 50 t; "start" = 1 Empire ved start, "hourly" = 1 Empire pr. aktiv time):

| Strategi · variant | A-ungdomstitler ved 10 t (none / start / hourly) | ved 50 t | Senior div 50 t |
|---|---|---|---|
| Ungdomsfokus · main | 14,13,17 / 18,17,15 / 25,24,23 | 49–54 / 55–67 / 57–64 | 1–2 i alle |
| Balanceret · main | 2,3,4 / 6,1,5 / 2,2,2 | 56–60 / 58–67 / 49–63 | 1–2 i alle |
| Ungdomsfokus · rebalancering | 20,13,15 / 18,17,17 / 23,23,20 | 55–58 / 54–62 / 49–60 | 1–2 |

**Konklusion:** Køb giver **forspring**. En whale med ~40 mio i pakker får ca. 1,6× flere A-titler ved 10 t (sum over 3 seeds: 72 mod 44) og ca. +13 % ved 50 t (178 mod 157). Køb **garanterer** ikke noget: Spredningen mellem seeds er af samme størrelse som købseffekten, Balanceret har ingen målbar effekt, og ingen titel kan købes direkte. Princippet "køb giver forspring, men garanterer ikke succes" holder.

**Reference-raten** (`cashShopReferenceRate` = median af passiv netto/min, gulv $4,45):
- Med anbefalingen (ingen kampdagspenge fra ungdom) **ændres reference-raten ikke**. Ungdomsmilepæle er engangsbeløb, og kampindtægter indgår ikke i den passive rate.
- Hvis omdømmets sponsoreffekt implementeres i `economy().sponsors` (anbefalet, så den er synlig), stiger reference-raten med **højst +10 % af sponsordelen** af passiv netto. Det er en øvre grænse, ikke simuleret, fordi effekten i simuleringen blev påført uden for motoren. Pakkernes værdi stiger tilsvarende lidt. Det er acceptabelt og konsistent med, at Sponsorship Office allerede påvirker raten.
- Et udviklingstilskud beregnet som "10 min × reference-rate" ville gøre en ungdomstitel = 10 min passiv indtjening, også når en spiller lige har købt (raten er medianen af den seneste time og påvirkes ikke af køb). Endnu en grund til at undlade tilskuddet.
- Pakkerne må aldrig sælge trofæer, omdømme, divisionsoprykning eller "holdstyrke". Kun cash, som i dag.

---

## 9. Inflation og soft-lock: forværrer ligasystemet noget?

| Kontrol | Resultat |
|---|---|
| Ligaernes kontantbidrag over 1.000 t (forslag) | $60 (milepæle) |
| Omdømmets sponsorbonus, andel af brutto | 0,06–0,09 % aktiv · 0,48–0,73 % sporadisk |
| Indtjening/t 500–1.000 t, ligasystem vs. i dag (senior/kommerciel/balanceret) | −3,6 % … +3,9 % (støj, ingen systematisk retning) |
| Laveste kasse i alle strategikørsler (main + rebalancering, aktiv + sporadisk) | $25 (= startkassen). Aldrig negativ. |
| Nye løbende omkostninger fra ligaerne | Ingen (ingen holdafgift, ingen bøder, ingen rejseudgifter) |
| Nye kampe offline | Ingen. Ungdomskampe spilles kun aktivt, som senior i dag. |

**Vurdering:** Ligasystemet tilføjer ingen nye pengestrømme af betydning og ingen nye omkostninger. Det kan derfor hverken forværre hyperinflationen eller skabe nye soft-lock-veje. To forbehold:
1. **Fixed-cash-belønninger** (fx $2/sejr) ville i dag være ligegyldige sent og mærkbare tidligt, og fans-baserede ungdomsindtægter ville skalere med inflationen.
2. **Academy-tilstopningen** bliver synlig som permanente walkovers (§4.1).

Rebalanceringen sænker plateauet ~4× (8–13 mio/t) uden at ændre konklusionerne. Sikkerhedsnettet blev ikke udløst, fordi ingen af de seks strategier gik i gæld.

---

## 10. Beslutninger til ejeren

| # | Beslutning | Anbefaling | Alternativer | Konsekvenser |
|---|---|---|---|---|
| E1 | **Penge i ungdomsligaerne** | Ingen kampdagsindtægt og ingen præmiepenge. Kun 4 engangsmilepæle i første time, i alt ≤ $60. | (a) Udviklingstilskud 10 min × ref-rate pr. A-titel. (b) Små faste beløb pr. sejr. (c) Ungdoms-gate efter fans. | Anbefalingen: 0 inflation, intet farm-incitament. (a): +4–8 % for farm/tidligt spil, 0,05 % sent. (b): mærkbart i første time, ligegyldigt sent, skalerer med antal hold. (c): skalerer med senior-fans (22 mio/100 t), altså en ny inflationskanal. |
| E2 | **Club Reputation** (0–1.000, 5 stjerner) | Indføres med komponenterne og lofterne i §3.2. Effekter: rekruttering +25 %, rekrutkvalitet 20 %, sponsor +10 %, fanvækst +10 %. | (a) Ingen omdømmestat, kun trofæer. (b) Omdømme kun som display uden effekter. (c) Højere lofter (fx sponsor +25 %). | Anbefalingen giver ungdomsarbejdet en mærkbar, men lille værdi (≤ 0,7 % af indtjeningen). (a)/(b) er enklere, men ungdom føles "gratis" uden betydning. (c) gør omdømme til en ny økonomisk motor og kræver ny simulering. |
| E3 | **Hvem tæller** | A-hold 100 %, B 25 %, C+ 0 %. Trofæskab = kun A-titler. B-titler vises som "Reserve titles". | (a) Alle hold tæller. (b) Kun A-hold. | (a) giver omdømmefarm (2.068–2.633 uden senior). (b) er enklest, men B-holdet har intet at spille for. |
| E4 | **Omkostning for hold** | Ingen holdafgift. Kapacitet er prisen. | Registreringsgebyr pr. hold pr. sæson | Et gebyr straffer automatisk oprettede hold og skaber en ny gældsvej (soft-lock). |
| E5 | **Forfeits** | Ingen bøder. Hold uden fuldt format tilmeldes ikke ved sæsonstart. Interne walkovers annulleres. B kan ikke rykke op i A's division. | Bøder / omdømmestraf pr. forfeit | Bøder giver gæld og straffer noget, spilleren ikke valgte. Uden blokering kan tomme B-hold give A gratis point. |
| E6 | **Academy-tilstopning** (bliver synlig som permanente walkovers i Talent) | Løses i designet: auto-frigivelse eller lille, loftbelagt udlejning af overskydende Academy-spillere. | Lad være | Uden løsning: 23.000–47.000 walkovers over 1.000 t i 4 af 6 strategier. |
| E7 | **Reklametælling** | Uændret: kun seniorkampe, maks. +1 pr. kampdag. Ingen reklame mellem resultater eller efter ungdomskampe. Ungdomsresultater er ikke `match`-events. Ny testcase. | Tæl kampdage. Tæl resultater. | Pr. kampdag: 6/t før senior (i dag 0). Pr. resultat: 24–30 i første time og ~12× flere i alt. Begge er frekvensændringer, der kræver godkendelse og frarådes. |
| E8 | **Reklamer før senior** | Behold 0 interstitials. Overvej evt. en mere synlig rewarded sponsor message (uændret cooldown). | Interstitials ved ungdomskampdage | Den første time er der, hvor fastholdelsen afgøres. Annoncer her vil ramme nye spillere hårdest. |
| E9 | **Cash packs** | Uændrede. Kun cash, ingen trofæer, omdømme eller divisioner. Hvis omdømmets sponsoreffekt bygges ind i `economy()`, accepteres ≤ +10 % af sponsordelen i reference-raten. | Omdømme-boosts til salg | Køb giver i dag kun forspring (sim.: +0–60 % titler tidligt, ingen garanti). Salg af omdømme ville købe sportslig status direkte og bryde princippet. |
| E10 | **Talentfabrik som strategi** | Giv den en ikke-monetær gevinst: rekorder og omdømme for spillere udviklet fra Children til Senior (allerede i briefens §9). | Små, loftbelagte ungdomstransfers | Uden ændring har talentfabrikken ingen unik sen-gevinst (lavest omdømme). Transfers er en ny pengekilde og kræver ny simulering. |
| E11 | **Rebalancering + sikkerhedsnet** | Merges som planlagt. Ligasystemet ændrer ikke konklusionerne. | – | Plateau 8–13 mio/t mod 36–56 mio/t. Ligaerne ændrer det ikke. |

---

## 11. Reproduktion (fra repo-roden)

```bash
bash CLAUDE_REVIEW/league-system/simulations/economy-run-all.sh   # ~45 min på 4 kerner (54 strategikørsler + farm + early + packs + tabeller)
```

Scriptet bundler med esbuild til `/var/tmp/fci-econ/*.cjs` og skriver til `CLAUDE_REVIEW/league-system/simulations/economy-out/`:
- `strat-*.json` (checkpoints pr. strategi/regel/variant/profil/seed)
- `tables.md` (alle tabeller i §3, §5, §7 og §9)
- `farm.md`/`.json` (§4)
- `early.md`/`.json` (§6)
- `packs.md`/`.json` (§8)

Enkeltkørsel:
```bash
node /var/tmp/fci-econ/strategies.cjs <youth|talent|elite|senior|commercial|balanced|farm> <proposal|proposalGrant|none|repUncapped|naiveWin|naiveGate|naivePrize> <main|rebalance> <active|sporadic> <seed> <timer> [sikkerhedsnet 0|1] [ungdomsligaer 1|0]
```

**Kørt i denne session:**
- 54 strategikørsler (42 à 1.000 t og 12 à 100 t)
- `economy-farm` (42 kørsler à 100 t)
- `economy-early` (108 kørsler à 6 t)
- `economy-packs` (36 kørsler à 50 t)
- `economy-report`

`packs.cjs` blev kørt separat efter batchen, fordi scriptet fik tilføjet trinnet undervejs. Repoets egne tests (`*.check.ts`) er **ikke** kørt, da ingen kode er ændret.

Filer: `simulations/economy-league-lib.ts` (model, belønninger, strategier, runner) · `economy-strategies.ts` · `economy-farm.ts` · `economy-early.ts` · `economy-packs.ts` · `economy-report.ts` · `economy-run-all.sh`.
