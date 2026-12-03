# 02 – Kampmotor og simulering af det samlede ligasystem

Rolle: Match Engine + Simulation. Afgrænsning: kun prototype og analyse. Ingen eksisterende fil i repoet er ændret. `engine.ts`, `sim.ts` og `config.ts` er kun importeret. Alle tal herunder kommer fra kørsler, jeg selv har lavet i denne session (kommandoer i afsnit 12). Seeds er faste, så alle tal kan genskabes.

Filer:
- `prototype/league.ts` – selvstændigt ligamodul i ren TS (≈ 520 linjer). Det importerer intet fra spillet og bruger egen RNG.
- `prototype/league.check.ts` – 9 grupper af selvtests (skema, styrke, walkover, pause, ny-hold, søskenderegel, determinisme, RNG-isolation, fordeling).
- `simulations/engine-lib.ts` – kobler prototypen til den eksisterende `createGame/advance/act/reconcile` og definerer seks strategi-autopiloter plus en stresstest.
- `simulations/engine-run.ts`, `engine-calibrate.ts`, `engine-perf.ts`, `engine-report.ts`, `engine-run-all.sh`.
- Output: `simulations/engine-out/` – `tables.md` (alle tabeller), `calibration.md`, `perf.md`, `run-*.json` (84 kørsler).

---

## 1. Sammenfatning

1. **Første kamp kommer efter 5 aktive minutter i alle 6 strategier og begge profiler.** Children-holdet med de 5 startspillere spiller 5v5 på den første fælles kampdag. Inden for 30 minutter spiller klubben 6 ligakampe og 0–5 venskabskampe. Første sejr kommer efter 10 min, og "3 sejre i træk" nås efter 20–30 min i 4 af 6 strategier. Første mesterskab og oprykning kommer ved sæsonslut efter **70 min** (8 hold pr. gruppe) eller **50 min** med 6 hold pr. gruppe. I dag kommer første kamp efter 186–191 min (02-game-design.md).
2. **Holdstyrke = gennemsnit af de bedste N spilleres rating × trænerbonus × facilitetsbonus.** N er formatet (5/8/11/11/11). Hver bonus er loftet på +15 %, så køb højst giver ×1,32. Med en 8-holds-gruppe er P(mester) **6–7 % ved lige styrke, 25–27 % ved +20 % og 52 % ved +40 %** (2.000 sæsoner pr. celle). Oprykning er altså ikke en selvfølge, når man møder jævnbyrdige hold.
3. **Juniorligaerne mætter med de foreløbige værdier.** Junior-levels er loftet (3/6/10/15), og spillere når loftet på minutter. Hold-strategier vinder derfor Children og Youth Division 1 inden for 5–25 t. Desuden lagres Academy-overløbet (op til 155 spillere, fordi Senior er loftet på 25) som 7–8 reservehold, der vinder deres division næsten hver sæson. Det giver **0,57–0,72 titler pr. holdsæson og 250–5.000 "blokerede" oprykninger**. **Anbefalet tuning** (`juniorTop` 3,6/4,8/6,0/7,2 og maks. 3 ligahold pr. afdeling) halverer titelraten til **0,22–0,44** og blokeringerne til **51–72 pr. 100 t**, uden flere walkovers.
4. **Senior rykker op i 67–95 % af sæsonerne under opstigningen (op til ~25 t).** Derefter står holdet fast i Division 1 fra ~50 t (0,23 op pr. sæson over 100 t, fordi det ikke kan rykke længere op). Det er arvet fra den eksisterende stige (løft 0,6 × egen styrke). Med `opponentMatch` **0,8** falder opstigningsraten til **0,41–0,56 pr. sæson**, og Division 1 nås ved 50–100 t. Med 0,9 når klubben slet ikke op (Division 7–9 efter 100 t). Ændringen kræver en ny økonomikørsel, fordi den eksisterende `moneyMult` hænger på divisionen.
5. **Walkovers (ejerens regel: hold under format taber 0–3) rammer især strategier, der rykker spillere op med det samme.** Over 100 t: youth/elite 0,1 %, balanced 0,4 %, commercial 0,8 %, senior (nuværende autopilot) 1,1 % og talentfabrik 4,7 % (sporadisk 21 %) af alle ligakampe. Inden for Children-ligaen er det **37–93 % af kampene** for de strategier, der ikke holder spillere tilbage. Senior kom aldrig under 11 i de seks strategier. I stresstesten med præcis 11 seniorer gav "forfeit" **20 walkovers** og "pause" **20 udsatte kampe** over 100 t, med samme divisionsforløb.
6. **Strategierne adskiller sig i juniorligaerne, men lander samme sted i Senior.** Youth vinder Children/Youth, Elite vinder Talent/Academy, Balanced vinder titler i alle fem ligaer, og Senior/Commercial har næsten ingen tilmeldte juniorhold. Alle undtagen talentfabrikken står i Senior Division 1 efter 50 t. Talentfabrikken (sælg seniorer, træn juniorer først) er **ikke levedygtig** i den nuværende økonomi: Senior står i Division 20 i 1.000 t, og kassen er < $500.
7. **Determinisme og isolation er verificeret.** Samme seed giver et identisk resultat. Engine-staten (inkl. `g.rng`) er byte-identisk med og uden prototype-kampdage over 600 min. De eksisterende golden tests påvirkes derfor ikke.
8. **Performance.** En normal kampdag tager **70–130 µs** i node (V8 JIT), fra 5 til 41 klubhold, og et sæsonskifte 0,5–1,0 ms. Med et konservativt skøn på 10–20× langsommere Hermes på en mellemklasse-telefon giver det **≈ 0,7–2,6 ms pr. kampdag og 5–20 ms pr. sæsonskifte** (hvert 70. minut). Målet på 2 ms holder for realistiske klubber (≤ 11 hold). Det er ikke målt på en telefon.

---

## 2. Model

### 2.1 Struktur
| Afdeling | Liga | Divisioner (config) | Format (ejerbeslutning) | Minimum for at spille |
|---|---|---:|---|---:|
| Children | Local League | 5 | 5v5 | 5 |
| Youth | Youth League | 10 | 8v8 | 8 |
| Talent | Talent League | 10 | 11v11 | 11 |
| Academy | Academy League | 10 | 11v11 | 11 |
| Senior | Professional League | 20 | 11v11 | 11 |

- **Grupper:** Hvert tilmeldt klubhold spiller i en gruppe på `teamsPerGroup` = 8 hold (konfigurerbart, skal være lige). Resten af gruppen er fiktive modstandere med navn, farve og styrke ud fra afdeling og division. Fiktive hold genereres ved hver sæsonstart, som den nuværende engine allerede gør. Kun klubhold rykker op og ned, så save-filen kun skal rumme klubbens hold og den aktuelle sæsons tabeller.
- **Kampprogram:** Dobbelt round-robin med cirkelmetoden, 2(n−1) = **14 kampdage = 70 aktive minutter**. Alle grupper har samme antal runder, så én fælles kampdag spiller runde k i alle ligaer, og alle ligaer slutter samme dag ("MATCHDAY 8"-modellen). Med 6 hold pr. gruppe bliver det 10 kampdage = 50 min.
- **Nederste division** kan have vilkårligt mange parallelle grupper, én pr. klubhold. Derfor kan nye hold altid starte i laveste division, uanset hvor mange der er.
- **Tabel:** P/W/D/L/GF/GA/Pts og form (sidste 5). Sortering: point → målforskel → scorede mål → navn. Klubben får ingen fordel ved lige stilling.

### 2.2 Kampmodel
Samme Poisson-model som `engine.ts`, men med egen RNG:
`λ = clamp(goalBase[afd] × (S_eget / S_modst)^0,9, 0,08, 6)`. `goalBase` = 1,7/1,55/1,4/1,4/1,35, fordi små formater giver flere mål. Hjemmeholdet ganges med 1,05. Kampe mellem to fiktive hold i en gruppe med et klubhold simuleres også, så tabellen er ægte. Grupper uden klubhold simuleres ikke.

### 2.3 Holdstyrke (gennemsigtig formel)
```
rating(spiller)  = min(level, loft[afd]) − entry[afd] + 1        entry = 1/3/6/10/15, loft = 3/6/10/15/∞
Q                = gennemsnit af rating for de bedste N = format[afd] spillere på holdet
trænerbonus      = 1 + min(0,15; 0,20 × max(0, trænerkapacitet/spillere − 1))
facilitetsbonus  = 1 + min(0,15; 0,02×(pitch−1) + 0,01×(clubhouse−1) + 0,10×clamp(equipment/spillere − 1, 0, 1))
S                = Q × trænerbonus × facilitetsbonus      (null hvis færre end N spillere → walkover)
```
- Senior-ratingen er den samme som `clubStrength` (level − 14), så Senior-stigen kan genbruge engine-tallene.
- Junior-ratingen spænder kun over 1–3 (C), 1–4 (Y), 1–5 (T) og 1–6 (A). Det er hele kernen i dilemmaet: en spiller på loftet er holdets bedste, og at rykke ham op svækker holdet.
- Spillere fordeles **automatisk**: holdet i den højeste division får de bedste spillere (`allocate`). Der er ingen manuel opstilling og derfor intet at manipulere.

### 2.4 Modstanderstyrke
- Junior: geometrisk stige fra `juniorBottom` = 1,0 i nederste division til `juniorTop` i Division 1. Spredning i gruppen er ±25 % × (0,92–1,08).
- Senior: `1,2 × 1,25^(20−div) × growth` (vækst +5 % pr. sæson, loft 1,6), løftet til mindst `opponentMatch × egen styrke`, præcis som `seasonStrength` i engine.ts.

| Stige (median) | Bund | Midt | Division 1 |
|---|---:|---:|---:|
| Children (5 div) | 1,00 | 1,79 (D3) | 3,20 → **3,6 anbefalet** |
| Youth (10) | 1,00 | 2,28 (D5) | 4,40 → **4,8** |
| Talent (10) | 1,00 | 2,55 (D5) | 5,40 → **6,0** |
| Academy (10) | 1,00 | 2,80 (D5) | 6,40 → **7,2** |
| Senior (20) | 1,20 | 11,2 (D10) | 83,3 × vækst ≤ 133 |

Med de anbefalede værdier har et hold, hvor alle er på loftet, r ≈ 1,0 i Division 1 ved bonus 1,2. Det kræver altså både tilbageholdte spillere og over-middel trænere og faciliteter at vinde Division 1 (≈ 6–25 % titelchance).

---

## 3. Kalibrering: oprykning afhænger af relativ styrke
`engine-calibrate.ts`, 2.000 sæsoner pr. celle. r = egen styrke / divisionens median.

| r | 6 hold P(mester) | 8 hold P(mester) | 8 hold P(top 2) | 8 hold P(sidst) | 10 hold P(mester) |
|---:|---:|---:|---:|---:|---:|
| 0,8 | 1,4–2,2 % | 0,4–0,9 % | 1,9–3,1 % | 25 % | 0,2–0,3 % |
| 1,0 | 11–12 % | 5,8–7,0 % | 18–19 % | 5 % | 4,0–4,5 % |
| 1,2 | 29–30 % | 25–27 % | 47–50 % | 0,5–0,7 % | 22–23 % |
| 1,4 | 52–53 % | 52 % | 75 % | 0,1 % | 50–51 % |
| 1,6 | 69–72 % | 71–74 % | 89–93 % | 0 % | 73–76 % |
| 1,8 | 81–86 % | 85–89 % | 97 % | 0 % | 87–90 % |

(Intervallet er Children-goalBase 1,7 mod Senior 1,35.)

**1 op/1 ned mod 2 op/2 ned.** Med fast styrke ender holdet i samme gennemsnitlige division (f.eks. Senior S=60: 4,4 mod 4,3, Youth S=3: 3,1 mod 3,1). 2/2 gør bevægelsen hurtigere og mere svingende. I fuld simulering (100 t) giver 2/2 15–60 % flere op- og nedrykninger (youth 111/38 mod 97/23, elite 101/31 mod 74/4) og senior-oprykning 0,24–0,29 mod 0,23–0,26 pr. sæson. **Anbefaling: 1 op/1 ned** i 8-holds-grupper. Med 2/2 flytter 25 % af gruppen hver sæson, og et nyt hold kan ryge fra Division 5 til 1 på fire sæsoner på ren tilfældighed. 2/2 kan overvejes for Senior alene, hvis ejeren vil have en kortere opstigning gennem 20 divisioner.

**6 mod 8 hold pr. gruppe.** 6 hold giver første titel efter 50 min i stedet for 70 og 41 % flere sæsoner (120 mod 85 på 100 t), men ±1 placering betyder mere, og tabellen bliver tyndere. **Anbefaling: 8**. 6 er et godt alternativ, hvis første mesterskab skal ligge inden for den første time. Det er et UX-valg, som ejeren bør tage.

---

## 4. Flere hold fra samme klub (brief §3)

Implementeret som `maxClubPerGroup`/`maxClubPerDivision` (+ `maxLeagueTeamsPerDept`). Testet ved 100 t, seed 0 (tables.md §6):

| Regel | Titler (balanced / senior) | Blokeret | Derbys | Vurdering |
|---|---|---:|---:|---|
| **block** (1 pr. division, nederste division har parallelle grupper) | 390 / 477 | 253 / 374 | 0 | Ingen derbys, ingen manipulation. Men reservehold stables A=D1, B=D2, C=D3 … og vinder ofte uden at kunne rykke op. |
| cap2 (maks. 2) | 265 / 262 | 89 / 141 | 347 / 480 | Derbys giver garanterede point til klubben. Halvt problem. |
| allow (op til 4 i samme gruppe) | 214 / 167 | 0 | 771 / 1.059 | Alle 6–8 Academy-hold står i Division 1 efter 100 t. Ligaen er meningsløs, og klubben spiller mod sig selv ~10 gange pr. sæson. |
| **block + maks. 3 ligahold (tuned)** | 164 / 134 | 56 / 51 | 0 | **Anbefalet.** Hold D, E, … er træningstrupper, der ikke er tilmeldt en liga. |

**Anbefaling:** "Reserveholdsreglen". Et B-hold kan aldrig spille i samme eller en højere division end et søskendehold uden for nederste division. Rykker A ned i B's division, flyttes B en division ned. Kun A–C tilmeldes ligaen. UI'et bør vise "Reserve rule: max Division X" i stedet for en oprykningspil, så en blokeret oprykning ikke opleves som en fejl. Manipulation er udelukket, fordi fordelingen af spillere er automatisk og sker efter division. Spilleren kan kun påvirke styrken via træning, op- og nedrykning af spillere og salg.

---

## 5. Walkover og Senior under 11 (ejerens beslutning)

Implementeret: et hold med færre end `format` spillere taber 0–3, og kampen tæller i tabellen. Et juniorhold, der **ved sæsonstart** ikke kan stille format, melder fra i den sæson og starter igen i nederste division. Uden den regel ville et udtømt hold tabe 14 kampe i træk.

Walkovers i andel af alle klubbens ligakampe (aktiv, seed 0):

| Strategi | 10 t | 100 t | 1.000 t | Hvor? |
|---|---:|---:|---:|---|
| Børne-/ungdomsfokus | 2,0 % | 0,1 % | 0,0 % | 9 i Talent (passeres ikke-holdt) |
| Talentfabrik | 10,4 % | 4,7 % | 8,3 % | Children 93 %, Youth 86 %, Talent 93 % af kampene |
| Eliteakademi | 2,9 % | 0,1 % | 0,0 % | 9 i Children |
| Seniorfokus (nuv. autopilot) | 11,0 % | 1,1 % | 0,2 % | Children 37–42 %, Youth 79 % |
| Kommerciel | 18,2 % | 0,8 % | 0,1 % | Children 44–65 %, Talent 86 % |
| Balanceret | 0,0 % | 0,4 % | 0,9 % | Academy-reservehold |
| (sporadisk talentfabrik) | 16,8 % | 21,1 % | 20,5 % | |

Mekanikken bag: en klub, der rykker spillere op, så snart de når loftet (den nuværende autopilot), tømmer Children- og Youth-holdet midt i sæsonen. Walkovers opstår også, når engine'en smider den laveste spiller ud ved kapacitetsmangel. **Variant "lock"** (ingen oprykning midt i sæsonen, hvis et tilmeldt hold så kommer under format) gav **flere** walkovers (senior 4,6 % mod 1,1 %, commercial 4,2 % mod 0,8 %), fordi afdelingen ovenover sulter. Den anbefales ikke. Anbefalet i stedet: (1) tjek ved sæsonstart (implementeret), (2) en UI-advarsel på Promote: "Children A will have 4/5 players – next match is a walkover", (3) ingen hård lås.

**Senior: forfeit mod pause.** Med de seks strategier kom Senior **aldrig** under 11 (0 walkovers og 0 udsatte kampe), fordi de holder 16–25 seniorer. Stresstesten "lean" (præcis 11 seniorer, overskud sælges) over 100 t:

| Regel | Senior-kampe spillet | Walkovers | Udsat | Sæsoner / op / ned | Division (proto / engine) |
|---|---:|---:|---:|---|---|
| forfeit | 1.144 | 20 | 0 | 81 / 22 / 3 | 1 / 3 |
| pause (nuværende regel) | 1.124 | 0 | 20 | 81 / 20 / 1 | 1 / 3 |

**Anbefaling: forfeit.** Forskellen i sport er lille (1,7 % af kampene). Pause efterlader tabeller med ulige antal kampe, bryder den fælles kampdag og er den mekanik, der i dag "fryser" ligaen (GD-5 i 02-game-design.md). Forfeit holder sæsonen kørende og gør konsekvensen synlig. Bemærk, at engine'en i dag også stopper **økonomien** fra kampdage under 11. Det er ikke ændret her og er et separat økonomivalg.

---

## 6. Simuleringer med den rigtige økonomi

Opsætning: `createGame(1.7e12+seed)`. Policy hvert 15./60./300. aktive sekund (før 2 t / før 50 t / efter). Fælles kampdag hvert 300. aktive sekund. Den sporadiske profil er 4 × 15 min pr. dag, og hvert fravær (5 t 45 m) afregnes med `reconcile` (2 t-loft, ingen kampe offline). Prototypen giver **ingen penge**, så økonomien er præcis den eksisterende, og strategierne adskiller sig kun gennem deres valg.

Strategier (`engine-lib.ts`):
| Strategi | Definition |
|---|---|
| Børne- og ungdomsfokus | Holder spillere på loftet i Children/Youth under sæsonen (rykker kun overskud op ved sæsonstart). Træner C/Y først, trænere til 1,6× behov, +3 pitch/clubhouse. |
| Talentfabrik | Rykker op med det samme, træner juniorer først, sælger seniorer over 16. |
| Eliteakademi | Som youth, men for Talent/Academy. |
| Seniorfokus | **Den uændrede `sim.ts`-autopilot.** |
| Kommerciel | Autopilot-logik med dobbelt budget til stadion, marketing, shop, VIP og SoMe. Ingen ekstra trænere. |
| Balanceret | Holder alle juniorafdelinger fuldtallige, trænere 1,25×, +1 pitch. Træner Senior → Children. |

### 6.1 De første 30 minutter (aktiv, seed 0)
| Strategi | Første kamp | Klubkampe ≤ 30 min (venskab) | Sejre | Milepæle |
|---|---:|---:|---:|---|
| Youth | 5 min | 10 (4) | 8 | første kamp, mål (5), clean sheet, sejr (10), 3 sejre i træk (20) |
| Talent | 5 | 11 (5) | 5 | … sejr (10) |
| Elite / Senior / Commercial | 5 | 6 (0) | 4 | … sejr (10), 3 i træk (30) |
| Balanced | 5 | 8 (2) | 5 | … sejr (10) |

Eksempel på kampdagsfeed (balanced): 5 min Children A 1–3, 10 min 6–0 (første sejr), 25 min første Youth-venskabskamp, 30 min 8–1 (rekordsejr). **Første mesterskab og oprykning kommer efter 70 min** i alle aktive kørsler undtagen talentfabrikken (140 min). Første Youth-ligakamp kommer efter 75 min, Talent efter 75–215 min og Senior efter 215–285 min (aktiv) eller 75 min (sporadisk, hvor offline-indtjening fremskynder stadion). Youth og Talent kommer kun i ligaen ved første sæsonskifte. Før da spiller de venskabskampe.

### 6.2 Divisioner over tid (aktiv, seed 0, default-værdier; "C1 Y7 A9×2 S18" = bedste hold pr. afdeling, ×n tilmeldte hold)
| Tid | Youth-fokus | Talentfabrik | Elite | Senior | Kommerciel | Balanceret |
|---|---|---|---|---|---|---|
| 5/15/30 min, 1 t | C5 | C5 | C5 | C5 | C5 | C5 |
| 5 t | C1 Y7 A9 S18 | A7×2 S20 | T7 A8 S19 | T10 A7 S20 | T10 S20 | C2 Y7 T7 A8 S19 |
| 10 t | C1 Y4 A5×3 S15 | A4 S20 | T3 A5×2 S17 | A5 S17 | C5 A7 S16 | C1 Y3 T3 A4 S16 |
| 25 t | C1 Y1 A1×7 S4 | A5 S19 | T1 A1×6 S6 | A1×7 S7 | A1×7 S4 | C1 Y1 T1 A1×5 S6 |
| 50 t | C2 Y2 A1×7 S1 | A5 S20 | T2 A1×7 S1 | A1×8 S1 | A1×8 S1 | C1 Y1 T1 A1×7 S1 |
| 100 t | C1 Y1 A1×7 S1 | A2×2 S20 | T1 A1×7 S1 | A1×8 S1 | A1×8 S1 | C1 Y3 T3 A1×6 S1 |
| 500 / 1.000 t | uændret | C5 A2 S20 / A2×2 S20 | uændret | uændret | uændret | C1 Y1 T1 A1×6 S1 |

Den sporadiske profil følger samme mønster med 1–2 sæsoner forskydning (Senior S13–S15 efter 10 t, Division 1 ved 50 t). Den eneste forskel er talentfabrikken, hvor Children-holdene lever videre, men ofte går walkover (§5). Seeds 1–2 bekræfter forløbet (Senior S2–S7 ved 25 t, S1–S2 ved 100 t).

### 6.3 Op/nedrykning, titler og Senior
| Strategi (aktiv) | 10 t titler / op | 100 t titler / op / ned / blokeret | Senior op pr. sæson 0–25 t | Senior i Division 1 fra | 1.000 t Senior titler |
|---|---|---|---:|---|---:|
| Youth | 22 / 22 | 470 / 97 / 23 / 332 | 16/19 = 0,84 | ~25–50 t | 199 (23 %) |
| Talent | 9 / 8 | 26 / 25 / 12 / 1 | 1/17 = 0,06 | aldrig | 1 |
| Elite | 16 / 16 | 441 / 74 / 4 / 338 | 14/18 = 0,78 | ~50 t | 193 |
| Senior | 11 / 11 | 477 / 79 / 12 / 374 | 13/17 = 0,76 | ~50 t | 221 |
| Commercial | 10 / 10 | 483 / 76 / 11 / 381 | 16/17 = 0,94 | ~50 t | 235 |
| Balanced | 28 / 28 | 390 / 108 / 23 / 253 | 14/18 = 0,78 | ~50 t | 211 |

Senior-mesterskabsraten i Division 1 er 22–27 % pr. sæson. Det passer til P(mester) ved r ≈ 1,2, hvor løftet 0,6 holder modstanden nede.

### 6.4 Afviger strategierne? (titler pr. afdeling efter 100 t, aktiv)
| Strategi | Children | Youth | Talent | Academy | Senior |
|---|---|---|---|---|---|
| Youth | **17** (D1) | **16** (D1) | 0 | 402 | 35 |
| Talent | 0 (D5) | 0 | 0 | 25 (D2) | 1 (D19) |
| Elite | 1 (D4) | – | **15** (D1) | 390 | 35 |
| Senior | 3 (D4) | 0 | 2 (D8) | 436 | 36 |
| Commercial | 1 (D4) | 0 | 0 | 444 | 38 |
| Balanced | **10** (D1) | **14** (D1) | **12** (D1) | 320 | 34 |

**Ja i juniorligaerne, nej i Senior.** Hvilke juniortrofæer klubben vinder, afhænger tydeligt af strategien. Senior-forløbet er næsten ens (Division 1 ved ~50 t, 34–38 titler på 100 t), fordi Senior-styrken styres af den eksisterende økonomi, som ligaen ikke ændrer. Det vigtigste fund om dilemmaet i brief §7: **at holde stjerner tilbage koster næsten intet i Senior.** Youth-fokus var faktisk først i Division 1. Pipelinen er ikke flaskehalsen, fordi Children→Academy tager minutter. For at dilemmaet skal blive reelt, skal oprykning til Senior og senior-niveauer være knappe (det er et økonomi- og spildesignvalg, ikke en kampmotorparameter). Academy-tallene (300–440 titler) er overløbsartefakten fra §4. Med "tuned" er de 1/3 så store.

### 6.5 Anbefalet tuning mod default (tables.md §6b)
| | Titler pr. holdsæson 100 t | 1.000 t | Blokeret pr. 100 t | Walkovers 100 t (balanced) |
|---|---:|---:|---:|---:|
| default | 0,49–0,73 (talent 0,12) | 0,48–0,72 | 253–420 | 41 |
| tuned | 0,29–0,44 (talent 0,10) | 0,22–0,25 | 51–72 | 0 |

Med tuned er det typiske mønster efter 1.000 t (balanced) C1 Y2 T2 A2 S1: holdene står i top-2, men skifter mellem Division 1 og 2 (370 op / 310 ned på 1.000 t). Det giver bevægelse og noget at kæmpe for, også efter mange timer.

### 6.6 Senior-løft (opponentMatch, med tuned juniorværdier)
| opponentMatch | Senior op pr. sæson 0–25 t (senior / balanced / youth / commercial) | Division efter 50 t | efter 100 t |
|---:|---|---|---|
| 0,6 (nu) | 0,94 / 0,67 / 0,95 / 0,94 | 1 / 1 / 1 / 1 | 1 |
| **0,8** | 0,76 / 0,56 / 0,53 / 0,47 | 1 / 4 / 5 / 5 | 1–2 |
| 0,9 | 0,06 / 0,28 / 0,26 / 0,18 | 15 / 15 / 13 / 15 | 7–9 |

Løftet er et elastikbånd: Modstanderne skaleres med klubbens egen styrke, så ved 0,9 bliver r næsten konstant (≈ 1,1), og opstigningen går i stå. **Anbefaling: 0,75–0,8** for Senior, eventuelt med en loftet stige i stedet for et rent elastikbånd. Bemærk, at prototypens Senior-division hidtil har fulgt engine'ens division tæt (±0–4). Hvis 0,8 indføres, ændrer det `moneyMult`-forløbet, og økonomien skal simuleres igen (økonomi-specialisten).

---

## 7. Anbefalede parametre (config-forslag)

| Parameter | Værdi | Begrundelse |
|---|---|---|
| `divisions` | 5/10/10/10/20 | Som briefet. Med tuned juniorværdier er der stadig bevægelse efter 1.000 t. |
| `teamsPerGroup` | **8** (alt. 6) | 14 kampdage = 70 min. P(mester) 6 % ved lige styrke. |
| `promote/relegate` | **1/1** | 2/2 gør ligaen svingende uden at ændre ligevægten. |
| `format` | 5/8/11/11/11 | Ejerbeslutning. |
| `goalBase` | 1,7/1,55/1,4/1,4/1,35 | Flere mål i små formater. Giver rekordsejre som 8–1. |
| `juniorBottom/juniorTop` | 1,0 / **3,6/4,8/6,0/7,2** | Division 1 kræver spillere på loftet og bonus > 1,2. |
| Senior-stige | engine-værdier, **opponentMatch 0,8** | Opstigning 0,5–0,75 pr. sæson i stedet for 0,9. |
| Træner-/facilitetsbonus | 0,20 pr. ekstra trænerplads/spiller, loft 0,15; pitch 0,02, clubhouse 0,01, udstyr 0,10, loft 0,15 | Maks. ×1,32. Køb hjælper, men garanterer intet (r = 1,32 → P(mester) ≈ 40 %). |
| `maxClubPerGroup/Division` | **1/1** + `maxLeagueTeamsPerDept` **3** | Reserveholdsregel. Ingen derbys, ingen stabling. |
| `forfeitGoals` | 3 | 0–3 walkover, tæller i tabellen. |
| `seniorShortRule` | **forfeit** | Se §5. |
| `friendlies` | true | Nye hold spiller fra første kampdag, før de er tilmeldt ligaen. |
| `historyLimit` | 40 sæsoner pr. hold + aggregater for evigt | Se §10. |

---

## 8. Kanttilfælde (alle håndteret i prototypen, de fleste testet i `league.check.ts`)

| Situation | Adfærd |
|---|---|
| Nyt hold midt i sæsonen | Venskabskamp hver kampdag (resultat på kampdagslisten, ingen tabel). Tilmeldes ved næste sæsonstart i nederste division, hvis det kan stille format (test 7). |
| Hold opløses eller tømmes midt i sæsonen | Bliver i gruppen og taber resterende kampe 0–3. Tabellens integritet bevares. Melder fra ved sæsonstart (historik bevares) og starter forfra i nederste division, når det kan stille format igen. Engine'en sletter aldrig juniorhold (`organizeTeams` beholder `teams[d]`), så "opløst" betyder i praksis "tomt". |
| Spillere flyttes eller rykkes op midt i sæsonen | Styrken beregnes ved hver kampstart ud fra den aktuelle trup. Fordelingen er deterministisk (bedste spillere til holdet i den højeste division). Falder holdet under format → walkover (test 5). |
| Færre end minimum | Walkover 0–3. Mangler begge hold spillere (kun muligt i et derby), tæller det som nederlag for begge. Senior kan i stedet sættes til `pause` (test 6). |
| Søskende i samme division | Umuligt over nederste division med 1/1. Blokeret oprykning og tvungen nedrykning logges som events (test 8). |
| Flere klubhold end pladser i nederste division | Ekstra parallelle grupper ("Division 5 – group 2"). |
| Senior-ligaen åbner | Tilmeldes ved første sæsonstart efter, at engine-reglen (11 seniorer, stadion, kapacitet) er opfyldt første gang. Spiller venskabskampe indtil da. Bagefter gælder forfeit/pause. |
| Config-ændring midt i sæsonen | Gruppestørrelsen og antallet af runder ligger fast i den igangværende sæsons skema. Ændringer slår igennem ved næste sæsonstart. (Ikke testet, men følger af designet.) |
| Klubnavn lig et fiktivt navn | Fiktive navne har aldersmærke (U10/U14/U17/U19). Navnekonflikter undgås inden for en gruppe. |

---

## 9. Determinisme og RNG-isolation
- Prototypen bruger sin egen mulberry32-tilstand i `LeagueState.rng`, seedet med FNV-hash af `league:<seed>`. Den kalder aldrig `Math.random`, `Date` eller `g.rng`.
- **Test:** balanced/aktiv/seed 3 i 25 t kørt to gange gav identisk output (alle checkpoints, tabeller og events) (`perf.md` §3).
- **Isolation:** 600 aktive minutter med `sim.ts`-autopiloten gav **byte-identisk** `JSON.stringify(game)` med og uden en prototype-kampdag hvert 5. minut (`perf.md` §4 og `league.check.ts` test 4). Eksisterende golden tests og `engine.check.ts` påvirkes ikke. `engine.check.ts` bestod i denne session, før arbejdet startede ("engine checks passed").
- Anbefaling til implementeringen: gem `league.rng` i save-filen ved siden af `g.rng`, og seed det ved migrering fra `identitySeed`, så gamle saves får en stabil, reproducerbar liga.

---

## 10. Performance og lagring
Målt i node v22 (V8 med JIT) i en CI-container med 4 vCPU (`perf.md`). Ingen telefon er målt.

| Klubhold | Grupper | Kampe pr. kampdag | µs pr. kampdag | µs ved sæsonskifte |
|---:|---:|---:|---:|---:|
| 5 | 5 | 20 | 83 | 702 |
| 13 | 13 | 52 | 70 | 473 |
| 25 | 25 | 100 | 80 | 596 |
| 41 (stresstest) | 41 | 164 | 127 | 958 |

- Snapshot (fordeling af 175 spillere + bonusfaktorer): **44 µs**.
- I de lange kørsler lå gennemsnittet på 0,13–1,0 ms pr. kampdag med maks.-spidser på 5–230 ms. Spidserne er GC-pauser i en proces, der samtidig kloner hele `Game` med JSON hvert step, og fire processer kørte parallelt. Tallet er derfor et øvre skøn, ikke ligaens egen pris.
- **Ekstrapolation:** Hermes uden JIT er typisk 10–20× langsommere end V8 til denne slags talkode. Det giver ≈ 0,7–1,6 ms for en realistisk klub (≤ 11 klubhold, som er det maksimale efter 1.000 t med tuned) og ≈ 1,3–2,6 ms for 41 hold. Et sæsonskifte giver 5–20 ms én gang pr. 70 min. Det kan køres i en `InteractionManager`/idle-callback eller fordeles over to frames. **Mål på en rigtig mellemklasse-Android før beslutning.**
- **Antal kampe ved 1.000 t:** 12.000 fælles kampdage, 10–11 klubkampe pr. kampdag og 40–44 simulerede kampe (inkl. fiktive). Det svarer til ≈ 0,5 mio. kampe pr. 1.000 t, simuleret i ≈ 2–4 s CPU i alt i node.
- **Lagring:** League-state på **35–38 KB** efter 1.000 t (10 klubhold, historyLimit 40). Stresstest med 41 hold over 860 sæsoner: **121 KB** med loft og 798 KB uden. Anbefaling: detaljeret historik for de seneste 40 sæsoner pr. hold, aggregater for evigt (titler, op/ned, rekorder, bedste division), og "store sæsoner" (titler, oprykninger) i en separat, komprimeret liste. Kampresultater gemmes kun for den aktuelle kampdag og sæson.

---

## 11. Begrænsninger og åbne beslutninger
- Autopiloterne er grådige bots. Talentfabrikkens fiasko viser, at der ikke findes en økonomisk vej uden et marked for juniorspillere (salgsværdi 0). Det er et designfund, ikke kun en svag bot.
- Ligaen giver ingen penge i simuleringerne (brief §8). Præmier og omdømme skal lægges oven på af økonomi-specialisten og simuleres igen.
- Senior-ligaen i prototypen kører parallelt med engine'ens Senior-liga (som stadig betaler kampdagsøkonomien). Divisionerne fulgtes ad (±0–4) med `opponentMatch` 0,6. Ved implementering skal den ene erstatte den anden.
- **Beslutninger til ejeren:** (a) 8 eller 6 hold pr. gruppe, (b) forfeit eller pause for Senior, (c) reserveholdsregel + maks. 3 ligahold, (d) `opponentMatch` 0,8 (kræver ny økonomikørsel), (e) om det skal koste noget at holde en stjerne tilbage (§6.4).

---

## 12. Kørte kommandoer (fra repo-roden; bundles kun i /var/tmp)
```bash
ESB=artifacts/api-server/node_modules/.bin/esbuild
# Prototype-selvtest (bestod: "league prototype checks passed")
$ESB CLAUDE_REVIEW/league-system/prototype/league.check.ts --bundle --platform=node --outfile=/var/tmp/lc.cjs && node /var/tmp/lc.cjs
# Alt: kalibrering, 84 kørsler (4 parallelt, ~35 min), performance, tabeller
bash CLAUDE_REVIEW/league-system/simulations/engine-run-all.sh
# Enkelt kørsel: strategi profil seed minutter regel
$ESB CLAUDE_REVIEW/league-system/simulations/engine-run.ts --bundle --platform=node --outfile=/var/tmp/er.cjs && node /var/tmp/er.cjs balanced active 0 6000 tuned
```
Regler: `default | pause | updown2 | allow | cap2 | groups6 | lock | tuned | tunedpause | match08 | match09`. Strategier: `youth | talent | elite | senior | commercial | balanced | lean`. Den længste kørsel (talentfabrik, sporadisk, 1.000 t) tog 996 s, typisk 3–6 min pr. 1.000 t og 15–35 s pr. 100 t.
