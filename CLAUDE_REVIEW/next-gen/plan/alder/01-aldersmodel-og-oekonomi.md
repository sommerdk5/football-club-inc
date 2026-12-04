# Plan alder 01 – Aldersmodel, positioner, rekrutteringscenter og en levende transferøkonomi

**Rolle:** Lead systems & economy designer · **Gren:** `claude/next-gen-design` · **Dato:** 2026-12-04
**Grundlag:** ejerens brief inkl. Tillæg 1 (positioner) og Tillæg 2 (rekrutteringscenter) i `plan/alder/00-EJER-BRIEF.md`; `00-SAMLET-RAPPORT.md`; `02-economy-balancing.md` (E1 lønbudget, E2 stadionringe, sikkerhedsregler, `ng-econ-lib.ts`); `plan/02-klubrejse-og-division-1.md` (V2-rivaler, playoff, æraer, `plan-div1-lib.ts`); `plan/03-mekanik-dossierer.md` §4 (transferdossier, læst, ikke ændret); `07-qa-security.md` §3 (sektionsregler).
**Kodebasis:** RC 1.2.0 read-only i `/home/user/fci-rc120/artifacts/club-empire/game` (identisk med worktreens `artifacts/club-empire/game`, verificeret med `diff -rq`). Alle kodehenvisninger er relative til `game/`.
**Status:** Kun design og simulering. Ingen spilkode, økonomi, køb, reklamer eller saves er ændret. Ingen builds, ingen commits. Offline-afregningen (`reconcile`) er motorens egen i alle kørsler.

**Mærkning:** **[G]** = Gennemført (kodelæst med fil:linje, eller simuleret med kilde i `simulations/out/plan-age-*`) · **[A]** = Antagelse · **[R]** = Anbefaling.

> "Ungdomsafdelingen bliver klubbens produktionsapparat. Seniorholdet bliver klubbens flagskib." – Nemt at spille, svært at optimere, kompleksitet bagved, simplicitet foran.

---

## 0. Resumé

1. **Kalenderproblemet løses med ét "klubår" [R, G].** Ungdomsligaen har 10 kampdage pr. sæson, seniorligaen 12, og ungdomskampdagen spilles lige efter seniorkampdagen (`league/config.ts:22,162`, `config.ts:53`, `league/hook.ts:39–47`). Efter 100 aktive timer er klubben i seniorsæson 98 og ungdomssæson 121 [G, probe]. Forslag: **alle bliver ét år ældre ved seniorsæsonens slutning**; før seniorligaen er aktiv (eller hvis den falder ud), tæller klubåret 12 fælles kampdage (`ls.cal.md`). Ingen ældes offline. Ungdomssæsonen forbliver en ren turneringskalender.
2. **Ejerens aldersbånd holder, men kun med aldersfordelt rekruttering [G].** Hvis alle rekrutter starter i Children som i dag (`engine.ts:455`), tager vejen fra 5 til 19 år 14 klubår ≈ 14 aktive timer, og ligastart (i dag 2,2 t) bliver umulig. Med rekruttering fordelt over de åbne afdelinger (45/25/17/13 %) og indgang på afdelingens startniveau når klubben Division 1 på **38 t (median, 4 seeds)** mod 42 t i dag (T5).
3. **Generationsskiftet bliver en reel flaskehals – næsten hvert år [G].** Med 25-loftet har klubben flere klar-til-senior end ledige pladser i **96–99 % af klubårene** (gennemsnitligt 8–12 spillere for mange, maks. 18–25; T2). Det er ejerens ønskede "strategiske styrke", men den kræver tre værn: behovsstyret auto-rekruttering, en lille tidsbegrænset **overgangsgruppe** og et afgangsgebyr. Uden dem mister en klub **3.132 spillere uden værdi på 250 t** (A_min) mod **92** med værnene (heraf 26 med 4–5 stjerner).
4. **Ingen kaskade [G].** Juniorafdelinger har ubegrænset antal hold (`engine.ts:301–309`), så kun Senior har et hårdt loft. To afdelinger blokeret samtidig: **0 klubår** i alle kørsler.
5. **Transferværdi = investeret udvikling × restkarriere [R, G].** `V = min(0,6·R(L); 0,45·R(L)·A(alder)·T(stjerner)·mætning)`, hvor R(L) er motorens egen træningspris fra niveau 15 til L. Billigste produktion af samme spiller koster mindst 0,86·R(L). **Højeste salg/produktion i hele gitteret: 0,654; køb-billigt-sælg-dyrt: 0,647** – enhver cyklus taber ≥ 35 % [G, `plan-age-exploits.txt`]. I motoren gav et træn-og-sælg-loop 58 % tilbage af træningsudgiften.
6. **Juniorsalg er bevidst småpenge med loft [R, G].** Et potentialegebyr (kvote 6/klubår, ≥ 2 år i klubben) og et afgangsgebyr (12/klubår) er tilsammen loftet til **0,67 ME pr. klubår = 5,6 % af kampdagsindtægten**, uanset hvor mange rekrutter klubben pumper ud. Øjeblikkeligt videresalg af nye rekrutter er værd **0**.
7. **Fire strategier, ingen dominerer [G, efter kalibrering].** Første udkast (k = 0,6) lod Handelsklubben dominere (styrke 140 mod 130, flest titler, mest kasse). Med k = 0,45 og en stejlere alderskurve ligger titlerne pr. Div 1-sæson på 18–23 % ved 1000 t, og ingen strategi er Pareto-domineret. Storklubben ligger 3–4 pp foran, men simuleringen tjekker ikke køb mod E1-lønbudgettet, se §6.4. Forskellene ligger i **beslutninger pr. time, transferandel (HK ≈ 27 % mod 2–3 %), legender og hjemmeavlede spillere** (T2/T3).
8. **Positioner virker – mærkbart, ikke dominerende [G].** Positionsvægtet XI (1 GK, 4 DEF, 4 MID, 2 FWD, reserve uden for position ×0,85, udespiller i mål ×0,55, GK-vægt 1,5): ingen målmand koster **−2,7 pp sejr og titelchance 15,6 → 12,0 %**; 25 angribere −7,9 pp. Ingen permanent blokering: reserve-løsningen spiller altid, og et målrettet køb lukker hullet på ét klubår.
9. **Rekrutteringscentret skal give kvalitet som stjerner, ikke som niveau [G].** Juniortræning fra niveau 1 til 15 koster i alt **$114** (`upgradeCost`), så et højere startniveau er økonomisk ubetydeligt efter de første timer. Centret skal derfor hæve **stjernefordelingen** (5 % → 12 % 5-stjernede ved niveau 10) og startniveauet med et loft på 60 % af afdelingens spænd. Prisen skal skaleres i ME, ellers er niveau 10 "gratis" (5,2 mio samlet ≈ 25 min indtægt i Div 1).
10. **Styrkebalance – udfordring til os selv [G].** Den fulde pakke gør en gratis autopilot-klub stærkere (S 129 mod 121 ved 250 t; titler 19,5 % mod 12,1 %). Kilden er stjernernes træningsrabat + centret (uden stjernerabat: 12,1 %, præcis som i dag). Plan 02's D1-gate (titler 8–15 %) kræver derfor **max 5 % stjernerabat** [R].
11. **E1 ændrer billedet [G].** Med E1-lønbudget falder styrken til 104–113 og titler til 2–8 %, og kassen hober sig op (130–200 mio i TF/BAL/Auto). Køb skal tjekkes mod lønbudgettet (det gjorde simuleringen ikke → Storklubben og Handelsklubben favoriseres) [A].
12. **Migration er sikker med udfasning [G].** Uden udfasning mister et 400–1000-timers save 168–171 spillere uden værdi i de første 30 t; med "højst 8 migrerede pr. klubår + afgangsgebyr til alle migrerede" **0–14 (0–5 med 4–5 stjerner)**. Ingen lønchok (seniorernes gemte alder bevares). **Fund:** RC 1.2.0's validator afviser saves, hvis `config.retirementRisk` får en anden længde (`engine.ts:776–791`); alderstabellen til 40 må derfor ligge i en ny sektion.
13. **Placering [R]:** Alder + positioner + transferværdi som **ét samlet 1.4-tema** sammen med E1 (lønbudget) – ikke før. 1.3 M1/M5a kan vise *alder som visning* (afledt, ingen save-ændring) og bruge `ls.car` til Klubbog/legender.

---

## 1. Fakta fra RC 1.2.0 [G]

| Emne | I dag | Kilde |
|---|---|---|
| Afdelinger | 0 Children, 1 Youth, 2 Talent, 3 Academy, 4 Senior | `config.ts:1` |
| Holdstørrelse | `teamSize [10, 15, 15, 20, 25]` | `config.ts:9` |
| **Antal hold pr. afdeling** | Juniorer: ubegrænset, hold oprettes gratis efter behov (`organizeTeams`). Senior: præcis 1 hold à max 25 (`teamWithSpace` returnerer −1; validatoren afviser > 25) | `engine.ts:301–309`, `:445–450`, `:1083` |
| Ungdomsligaer | 4 ligaer, divisioner `[5, 10, 10, 10]`, grupper á 6 → 10 kampdage pr. sæson; A–C på stigen, D+ i Development League | `league/config.ts:20–22, 49, 162` |
| Oprykning | Kun niveau: `atCap` = niveau ≥ `promotion [3, 6, 10, 15]`; `canPromote` kræver næste afdeling åben | `config.ts:11`, `engine.ts:443–444` |
| Alder | Kun seniorer har `age`; sættes til `seniorStartAge 18` ved oprykning; juniorer ældes ikke | `engine.ts:20`, `:907`, `config.ts:41` |
| Karrierestop | Ved seniorsæsonens slut: annoncerede stopper, resten +1 år, træk mod `retirementRisk [0,1 0,2 0,35 0,6 1]` fra 33 år → ingen spiller efter 37 | `engine.ts:383–394`, `config.ts:43–46` |
| Løn | Seniorløn = niveau × 0,02 × 1,05^(alder−18) pr. minut; juniorer betaler kontingent `fees [1, 3, 2, 0,5, 0]` pr. minut | `engine.ts:369–373`, `:312`, `config.ts:8, 34, 42` |
| **Salg** | `act 'sell'`: senior = ⌊niveau × 0,5⌋ $ (fx $57 for niveau 115), junior = "released", $0. Én knap, ingen bekræftelse i motoren | `engine.ts:442`, `:912–918`, `config.ts:37` |
| Rekruttering | Manuel $2 eller automatisk hvert 45 s / niveau (Rekrutteringskontor = engangskøb $60); altid Children niveau 1 | `engine.ts:455–460, 485, 664–676`, `offices.ts:21–23`, `config.ts:16, 47–48` |
| Kalendere | Senior 12 kampdage/sæson; ungdom 10. Ungdomskampdag efter seniorkampdag (`seniorActive`) eller hver 5. aktive minut | `config.ts:53`, `league/hook.ts:39–52`, `league/core.ts:487, 637` |
| Karrierer | `ls.car` (stints med "fra ungdomssæson"), `ls.alu` (300 tidligere spillere) | `league/types.ts:228–250` |

**Målt i baseline (managerPlus-autopilot, `plan-age-probe.ts`) [G]:**
- Klubben er i seniorsæson 98 og ungdomssæson 121 efter 100 aktive timer (1 seniorsæson ≈ 1 aktiv time, 1,2 ungdomssæsoner).
- Juniorer hober sig op, fordi de aldrig ældes: 97–154 Children efter 40–100 t, og **60–180 Academy-spillere står på loftet (niveau 15) og venter** efter 100–400 t, mens Senior er fuld (25). Det skjulte lager er i dag usynligt, gratis og uden beslutninger.
- 1,4 karrierestop pr. aktiv time i senspillet (som plan 02 T5).

---

## 2. Aldersmodellen

### 2.1 Aldersbånd og rekruttering [R, G]

| Afdeling | Alder (ejer) | Rekrutteringsvægt (blandt åbne afd.) | Startniveau (center 1 → 10) | Behold ejerens forslag? |
|---|---|---|---|---|
| Children | 5–8 | 45 % | 1 → 2 (spænd 1–2) | Ja |
| Youth | 9–12 | 25 % | 3 → 4 (3–5) | Ja |
| Talent | 13–15 | 17 % | 6 → 7 (6–8) | Ja |
| Academy | 16–18 | 13 % | 10 → 12 (10–13) | Ja |
| Senior | 19–40 | (køb) | 15 | Ja, men "40" som loft, ikke som normal (§2.5) |

- **Rekrutteringsalder:** uniform inden for båndet for den afdeling, rekrutten trækkes til. Kun åbne afdelinger. Ekstraomkostning for ældre rekrutter = juniorvejen ($0/4/13/38), så en ældre rekrut aldrig er billigere end at udvikle selv.
- **Hvorfor fordelingen er nødvendig [G]:** Med ren Children-rekruttering ville den første senior tidligst komme efter 14 klubår. Med fordelingen: Division 1 på 38 t (A) mod 42 t i baseline; første ligastart uændret ~2–3 t.
- **Spil-op-regel:** Oprykning kræver niveaulofte **og** alder ≥ næste afdelings minimum − spil-op. Simuleret med 2 (A) og 0 (A_strict): begge holder tempoet (Div 1 38 / 35 t). **[R] 1 år** ("talenter må rykke op ét år før") – enkelt at forklare og giver lidt slæk i flaskehalsen.

### 2.2 Ét klubår løser de to kalendere [R]

| Mulighed | Problem |
|---|---|
| Juniorer ældes ved ungdomssæsonens slut, seniorer ved seniorsæsonens | En spiller, der rykker op, skifter "årstakt": 1,2 år pr. time som junior, 1,0 som senior. Ungdomssæsonen slutter midt i en seniorsæson, så sæsonafslutnings-overblikket kommer to gange |
| Alle ældes ved ungdomssæsonens slut | Seniorkarrierer følger ikke seniorsæsoner; karrierestop sker midt i en seniorsæson |
| **Alle ældes ved seniorsæsonens slut (klubåret)** [R] | Før seniorligaen er aktiv (de første 2–4 t) eller hvis klubben mister ligastatus, skal der være en reserve: **12 fælles kampdage** (`ls.cal.md`) |

**Regel:** Klubåret slutter, når seniorsæsonen slutter. Er seniorligaen ikke aktiv, slutter det hver 12. fælles kampdag. Spilles der ingen kampe (offline), ældes ingen. Ét samlet sæsonafslutnings-overblik (brief §6) vises ved klubårets slut. Ungdomssæsonen forbliver en turneringskalender for trofæer, uden alderseffekter. Simuleringen bruger netop denne regel (`plan-age-lib.ts` → `runAge`).

### 2.3 Aldersgrænse for kampe [R]

- **Tjekkes kun ved klubårets slut** – aldrig midt i en sæson. En spiller, der bliver for gammel, flytter i sæsonafslutnings-overblikket. Ungdomsligaens opstilling (`allocate`) behøver ingen ændring, fordi ingen spiller er for gammel *under* en sæson.
- Rækkefølge for en for gammel junior: (1) ryk op, hvis niveau og alder tillader det; (2) under niveauloftet → automatisk træning til loftet (koster < $60) og ryk op; (3) Academy-spiller uden seniorplads → **overgangsgruppe** (§3.2); (4) overgangsgruppe fuld → automatisk salg til fair værdi.

### 2.4 Oprykning: alder + niveau + kapacitet [R]

- **Juniorafdelinger:** automatisk (som i dag), når niveau + alder tillader det. Der er ingen kapacitetsgrænse mellem juniorafdelinger, så her er intet valg.
- **Senior:** altid et valg. Spilleren vælger i sæsonafslutnings-overblikket, hvem af de klar-til-senior der får de ledige pladser. Standard (forudfyldt): bedst rangeret = niveau + 4 × stjerner + 12 for en manglende position − 2 pr. år over 30.
- Kapacitet: fælleskapaciteten (`capacities().total`) gælder uændret.

### 2.5 Seniorkarriere: top, tilbagegang og karrierestop [R, G]

| Alder | Udvikling | Karrierestop-risiko pr. klubår (A) | I dag (RC) |
|---|---|---|---|
| 19–30 | Kun træning (ingen naturlig vækst; "top" = når klubben stopper med at træne) | 0 | 0 |
| 31–32 | −0,5 % niveau pr. klubår | 0 | 0 |
| 33–34 | −1 % | 8 % / 12 % | 10 % / 20 % |
| 35–36 | −2 % | 18 % / 25 % | 35 % / 60 % |
| 37–39 | −2 % | 35 % / 50 % / 70 % | 100 % ved 37 |
| 40 | −2 % | 100 % (spiller sæsonen, stopper) | – |

- **Tilbagegangen er den vigtigste balanceknap [G]:** uden den stiger styrken fra 129 til 137 og titlerne fra 19,5 % til 26,1 % (A_nodecl, T5), fordi trænede niveauer så aldrig forsvinder før karrierestop. Første udkast (1/2/3 %) gjorde salg ved toppen så meget bedre end at beholde spillere, at Handelsklubben dominerede.
- **40 år som loft [G/R]:** Med ejerens 40-års-loft og den bløde tabel er gennemsnitsalderen i seniortruppen 22,6–27,9 år (Handelsklubben yngst, Storklubben ældst; T2). Med motorens tabel (max 37, A_rc37) er styrken stort set den samme (128,7 mod 129,1). **[R]** Behold 40 som *loft* (det er en historie: "klubikonet på 39"), men lad tabellen gøre 34–36 til normal afslutning.
- **Lønnen** bør regnes fra seniorindgang (`se`), ikke fra 18 år, fordi indgangsalderen nu er 17–19. Med E1 er lønnen alligevel niveaubaseret.

### 2.6 Hvad sker der, når en junior bliver for gammel uden plads? [R]

Ingen tabes automatisk uden værdi, så længe værnene i §3 er på:
1. Overgangsgruppe (op til 5 spillere, 6 kampdage) – løses af en ledig seniorplads, et salg eller …
2. … automatisk salg til fair værdi: potentialegebyr (inden for kvoten) eller afgangsgebyr (0,01 ME × stjernefaktor, 12 pr. klubår).
3. Først når begge lofter er brugt, frigives spilleren uden værdi. Det skete **0,37 gange pr. klubår** i A (92 på 250 t), heraf 26 med 4–5 stjerner [G, T5].

---

## 3. Generationsskifte og kapacitet

### 3.1 Flaskehalsen i tal [G]

Gratis aktiv, 1000 t, 3 seeds (median; T2). Flaskehals = flere klar-til-senior end ledige seniorpladser ved klubårets slut. Størrelse = overskud.

| Strategi | Flaskehals-år | Gns. overskud (maks.) | Tabt u. værdi pr. klubår (4–5 stj.) | Karrierestop i alt | Hjemmeavlede seniorer i alt |
|---|---|---|---|---|---|
| Auto | 99,1 % | 12,3 (23) | 0,37 (0,10) | 1.262 | 1.287 |
| Talentfabrikken | 98,3 % | 9,0 (19) | 0,43 (0,11) | 692 | 2.254 |
| Storklubben | 99,0 % | 12,5 (25) | 0,40 (0,11) | 1.148 | 945 |
| Handelsklubben | 97,3 % | 8,3 (18) | 0,45 (0,10) | 5 | 2.119 |
| Balanceret | 99,0 % | 10,0 (21) | 0,42 (0,11) | 787 | 1.646 |
| Baseline RC | – (skjult lager på 60–180 i Academy) | – | 0 | 1.328 | – |

**Fortolkning:** Med behovsstyret rekruttering (5 juniorer pr. aldersår) produceres ca. 5 spillere pr. årgang, mens Senior kun har plads til 1,5–3 om året (karrierestop + salg). Det giver den flaskehals, ejeren ønsker: **hvert klubår skal man vælge**. Valget er forudfyldt, så casual-spilleren ikke tvinges til at handle (§6.4).

### 3.2 Overgangsgruppen [R, G]

| Regel | Værdi | Hvorfor (anti-misbrug) |
|---|---|---|
| Hvem | Kun spillere, der netop er blevet for gamle til deres afdeling og ikke kan rykke op | Kan ikke bruges som parkeringsplads for vilkårlige spillere |
| Pladser | **5** | Loft på "ekstra trup" |
| Varighed | **6 kampdage** (halv sæson), én gang pr. spiller | Ingen permanent ekstra kapacitet |
| Kampe | **Ingen** (hverken ungdom eller senior) | Ingen sportslig gevinst |
| Økonomi | Betaler intet kontingent, koster vedligehold; tæller i fælleskapaciteten | Ingen løn-/kapacitetsomgåelse |
| Udløb | **Automatisk salg til fair værdi** (potentialegebyr/afgangsgebyr) | Spilleren tabes ikke |
| Løsning | Ledig seniorplads (salg/karrierestop) → rykker op med forrang | Giver et reelt valg: "sælg én senior og få talentet med" |

**Effekt [G, T5]:** Uden gruppen (A_notg) frigives 112 spillere uden værdi på 250 t mod 92 med gruppen; flaskehals-årene falder til 77 % (fordi spillerne straks forsvinder). I simuleringen blev gruppen sjældent løst med en seniorplads, fordi strategierne allerede har solgt for at give plads ved klubårets slut. **[R]** Gruppen er et sikkerhedsnet, ikke en mekanik spilleren skal lære. Den vises som "Venter på seniorplads (4 kampdage tilbage)".

**Maks. misbrug [G]:** 5 pladser × 6 kampdage = 30 spiller-kampdage pr. klubår uden kampe, kontingent eller aldersnulstilling.

### 3.3 Kaskade: kan flere afdelinger blokeres samtidig? [G]

Nej. Juniorafdelinger har ubegrænset antal hold (`engine.ts:301–309`, ungdomsligaens Development League tager alle hold ud over A–C, `league/config.ts:49`). En for gammel junior kan derfor altid rykke op til næste juniorafdeling, og kun Academy → Senior kan blokere. Målt: **0 klubår med ≥ 2 blokerede afdelinger** i alle kørsler (`multiBlock`). **[R]** Bevar "ingen hårde juniorlofter". Indføres der senere holdlofter i juniorafdelinger, skal kaskaden genmåles.

### 3.4 Behovsstyret auto-rekruttering er et krav, ikke et tilvalg [G]

| Model (250 t) | Tabt uden værdi | heraf 4–5 stj. | Juniorer (C/Y/T/A) |
|---|---|---|---|
| A (behovsstyret: pause ved 5 juniorer pr. aldersår) | 92 | 26 | 1/22/19/30 |
| A_noneed (auto-rekruttering fylder kapaciteten som i dag) | 685 | 161 | 6/40/40/95 |
| A_min (ingen værn: ingen behovsstyring, ingen afgangsgebyr, ingen stjerner) | 3.132 | 371 | 24/51/47/63 |

I dag fylder auto-rekrutteringen kapaciteten (`recruitReason`, `engine.ts:451–454`). Med alder bliver en fuld kapacitet til en konstant strøm af spillere, der må forlade klubben. **[R]** Auto-rekruttering pauser selv, når juniortallet når *behovet*, og viser det: "Akademiet er fuldt bemandet". Det kobler direkte til Tillæg 2 ("automatisk rekruttering efter klubbens behov") og til positioner (§7.3).

---

## 4. Levende klubøkonomi

### 4.1 Pengestrømme [G]

Gratis aktiv, 1000 t (T2/T3):
- **Transferandel af optjent indtægt:** Auto 1,9 %, TF 2,7 %, SK 2,1 %, **HK 26,7 %**, BAL 2,1 %.
- **Transferindtægt i alt:** 0,21–0,31 mia (HK: 4,76 mia).
- **Gæld:** 0 gældstrin i alle 72 kørsler.
- **Kasse ved checkpoints:** 0,99–1,2 mio i alle strategier. Autopiloten bruger alt over en buffer på træning, så kassen viser ikke formuen; den ligger i truppen. Casual-HK når 3,5 mio ved 1000 t.

| Strøm | Størrelsesorden i Division 1 (fra kørslerne) | Kommentar |
|---|---|---|
| Kampdag (ME) | ~0,9–1,2 mio pr. kampdag; optjent ~11–12 mio pr. aktiv time | Uændret motor |
| Kontingent | Children $1/min … ubetydeligt efter ~15 t | `config.ts:8` |
| Rekruttering | $2 + juniorvej $114 pr. senior | Ubetydeligt; tid og kapacitet er den reelle pris |
| Udvikling (seniortræning) | R(130) ≈ 1,0 mio, R(160) ≈ 8,6 mio pr. spiller | Det store dræn (02 F2) |
| Stjernerabat (netto) | 80–137 mio på 250 t (≈ 3–5 % af optjent) | Balanceknap (§0 pkt. 10) |
| Transferindtægt | Balanceret/Talentfabrik/Storklub 2–3 % af optjent; Handelsklub ~25 % | Kapitalgenvinding, ikke gratis penge |
| Potentiale- + afgangsgebyr | ≤ 0,67 ME/klubår (loft) | Småpenge med vilje |
| Køb (Storklubben) | ~1 køb/år, 0,3–1,2 mio | FFP 30 % af sidste klubårs optjente |
| Løn frigjort ved karrierestop | RC-løn er ubetydelig; med E1: 50 × mm × 1,08^(L−100) pr. kampdag pr. senior | Derfor hører alderssystemet sammen med E1 |

### 4.2 Samspil med E1 (lønbudget) [G, T6]

Gratis, 250 t, 3 seeds (median; `out/plan-age-report.txt` T6). Uden E1 (A, samme strategier): S 124–132, titler 17–23 %.

| A + E1, strategi | S 250 t | Titler/Div1-sæson | Løn betalt / optjent | Transferandel | Gæld | Min. kasse |
|---|---|---|---|---|---|---|
| Auto | 108,1 | 4,0 % | 40,0 % | 1,9 % | 0 | $50 |
| Talentfabrikken | 104,0 | 2,1 % | 39,8 % | 1,8 % | 0 | $50 |
| Storklubben | 113,0 | 8,2 % | 55,1 % | 2,3 % | 0 | $0 |
| Handelsklubben | 110,3 | 8,2 % | 56,4 % | 3,4 % | 0 | $1 |
| Balanceret | 105,3 | 3,6 % | 40,2 % | 1,8 % | 0 | $50 |

**Fortolkning:**
- E1 sænker styrken (≈ −20) og titelchancen markant, og kassen hober sig op (130–200 mio) i de strategier, der ikke køber. Det er samme mønster som 02/03 (E1 → Div 1-andel 20–30 %). Alderssystemet giver de ophobede penge et formål: **salg frigør lønbudget**, og køb kræver lønplads.
- **[A] Modelhul:** simuleringens køb blev ikke tjekket mod lønbudgettet (03 §4.3 kræver det). Storklubben og Handelsklubben er derfor lidt favoriseret under E1 (S 113/110 mod 104–108).
- **[A] Modelhul:** baseline + E1 (BASE_e1) nåede aldrig ligaen, fordi min E1-port mangler 02's undtagelse før ligastart. Brug 02/03's tal for baseline + E1.
- **[R]** Når alder og E1 kommer sammen: (1) køb blokeres, hvis de sprænger lønbudgettet; (2) karrierestop og salg vises som "frigjort lønbudget" i sæsonafslutningen; (3) lønnen pr. senior skal være niveaubaseret (E1), ikke anciennitetsbaseret (RC 5 %/år), så ældre spillere ikke bliver dyrere af alder alene.

### 4.3 Samspil med stadionringe (E2) [A/R]

Ringene (02 E2: 2e4 × mm × 1,9^k, ring 12 ved ~600–750 t) er klubbens langsigtede investering. Transferindtægt (2–25 % af optjent) må ikke tælle i ME (som 03 §0.1), ellers løfter salg lønbudgettet og bliver til styrke. **[R]** Transferindtægt går i kassen (kan bruges på ringe), aldrig i ME og aldrig i FFP-grundlaget. Ringe er det naturlige "dræn" for Handelsklubbens ekstra kasse.

---

## 5. Transfermarked og salgsværdi

### 5.1 Værdikurven [R, G]

**Senior:** `V = max(⌊L × 0,5⌋; min(0,6 · R(L); 0,45 · R(L) · A(alder) · T(stjerner) · M))`
- R(L) = motorens træningspris fra niveau 15 til L (sum af `upgradeCost`, `engine.ts:438–441`).
- A(alder): 1,0 til og med 23 år, derefter 0,95 / 0,90 / 0,82 / 0,74 / 0,65 / 0,56 / 0,47 / 0,38 / 0,30 / 0,22 / 0,15 / 0,10 (24–35 år), 0,06 fra 36. **Ikke-stigende** – det er hele forsvaret mod køb-og-vent-arbitrage.
- T(stjerner 1–5): 0,85 / 0,95 / 1,0 / 1,1 / 1,25.
- M (markedsmætning): 1,0 for de første 4 seniorsalg i klubåret, derefter ×0,85 pr. salg.
- Gulv: dagens RC-værdi (niveau × 0,5) – ingen spiller bliver mindre værd end i dag.

Udsnit fra `out/plan-age-curve.txt` (3 stjerner):

| Niveau | R(L) | 19–23 år | 26 år | 29 år | 32 år | 35 år | 38 år |
|---|---|---|---|---|---|---|---|
| 100 | 112k | 50k | 41k | 28k | 15k | 5k | 3k |
| 130 | 982k | 442k | 362k | 247k | 133k | 44k | 27k |
| 160 | 8,6 mio | 3,87 mio | 3,17 mio | 2,17 mio | 1,16 mio | 387k | 232k |

**Karrierekurve (hjemmeavlet, L129 ved 25 år):** 19 år $7 · 22 år $7k · 25 år **$370k (top)** · 28 år $267k · 31 år $145k · 34 år $46k · 37 år $11k. En gammel spiller kan stadig være sportsligt vigtig (niveau 118 ved 37) med næsten ingen salgsværdi – præcis ejerens ønske.

**Junior og ung senior (≤ 21 år, niveau < 40):** *potentialegebyr* = ME × {Talent 0,03; Academy/ung senior 0,06} × T × (4 stj. ×1,4; 5 stj. ×2) × aftagende (1 / 0,8 / 0,6 / 0,45 / 0,35 / 0,25), maks. **6 pr. klubår**, kun efter **≥ 2 klubår i klubben**.
**Afgangsgebyr:** et automatisk salg ved aldersgrænsen ud over kvoten giver 0,01 ME × T (maks. 12 pr. klubår).

### 5.2 Anti-uendelige-penge-regler [R] og beviser [G]

| # | Regel | Bevis |
|---|---|---|
| T1 | **Salg ≤ 0,6 · R(L) < billigste produktion 0,86 · R(L)** (5 stj. 0,90 × 3 legendetrænere 0,955) + juniorvej | Gitter 15–260 × 1–5 stj. × 17–40 år: max 0,654 (`plan-age-exploits.txt` X1) |
| T2 | **A(alder) ikke-stigende; købspris ≥ 1,15 · R(L) · max(A; 0,45) · T + 0,05 ME** | Gitter køb 20–31 år × hold 2–10 sæsoner × +0–40 niveauer: max 0,647 (X3) |
| T3 | **Karantæne:** købt spiller kan ikke sælges i 2 klubår (kun frigives for $0) | Køb-og-straks-salg giver højst 0,52 tilbage |
| T4 | **Potentialegebyr kræver ≥ 2 klubår i klubben + kvote 6** | Nye rekrutter = $0; loft 0,52 ME/klubår (X2) |
| T5 | **Afgangsgebyr loftet til 12/klubår** | Loft 0,15 ME/klubår |
| T6 | **Markedsmætning** (> 4 seniorsalg/klubår: ×0,85 pr. salg) | Massesalg giver aftagende pris |
| T7 | **Transferindtægt tæller ikke i ME, FFP eller lønbudget**; Club Cash kan ikke købe spillere | Som 02 E5/E7 og 03 §4.2 |
| T8 | **Centret hæver ikke R(L)** (startniveau kun inden for juniorspænd) | Senior-værdien starter ved niveau 15 uanset center |

**Motor-replay fra et 100-timers save (25 t) [G, X1/X2]:**

| Forløb (25 aktive timer fra et 100-timers save; A, gratis, seed 1) | Optjent/t | Transferindtægt/t (andel) | Styrke efter | Div 1-titler |
|---|---|---|---|---|
| Normalt spil (Balanceret) | 11,89 mio | 252k (2,1 %) | 129,9 | 3 |
| X1 træn-og-sælg-loop | 11,89 mio | 494k (4,2 %) | 117,5 | 4 |
| X2 rekrutter-og-sælg-farm (ubegrænset rekruttering) | 11,47 mio | 232k (2,0 %) | 123,5 | 2 |

- **X1:** salg 8,51 mio mod træning af de solgte 14,79 mio = **−6,29 mio** (58 % genvundet). Styrken falder 12 point. Titelforskellen (4 mod 3) er støj fra én seed.
- **X2:** farmen giver **−19,6k/t** (−0,2 %) mod normalt spil. Det analytiske loft er 5,6 %.

### 5.3 Udfordring til transferdossieret (plan 03 §4) [R]

Plan 03 foreslår salg til **0,8 × træningsværdi × aldersfaktor** (≤ 24: 1,0; 25–29: 0,8; ≥ 30: 0,5) og købte spillere, der ikke kan trænes. Uden alder er det sikkert (0,8 < 1,0). **Med alderssystemet er 0,8 for højt:**
- (a) Med stjernerabat er billigste produktion 0,86–0,90 · R; marginen bliver 6–10 %.
- (b) Mit første udkast med kun k = 0,6 lod allerede Handelsklubben dominere (S 140 mod 130 og mest kasse), fordi salg ved toppen + tilbagegang gør "sælg ved 28" klart bedre end "behold til karrierestop".
- **[R]** Brug den fælles kurve i §5.1 (k = 0,45, loft 0,6, glidende aldersfaktor) i begge dossierer, og behold 03's ⭐-omdømme, FFP og "købt spiller kan ikke trænes" som ekstra lag.

---

## 6. Strategier: simuleret med den rigtige motor

### 6.1 Politikker [G: `plan-age-lib.ts` clubYearEnd]

Alle bygger på samme managerPlus-autopilot som plan 02 (kopi af `sim.ts` `choose()`, gjort alders- og positionsbevidst) og V2-rivaler + playoff.

| Strategi | Seniorsalg | Køb | Junior/kvote | Idé |
|---|---|---|---|---|
| **Baseline (RC)** | – | – | – | Dagens model (ingen alder) |
| **Auto** | Kun automatisk | – | Kun automatisk | Casual-standard: kun ét forudfyldt sæsonoverblik |
| **Talentfabrikken (TF)** | Ikke-XI ≥ 25 år for at give plads | – | Kvotesalg af overskud ≤ 3 stj. | Ung trup, egen produktion |
| **Storklubben (SK)** | Ældste ikke-XI ≥ 31 for at give plads til køb | 2/år (FFP) | Automatisk | Køb færdige spillere |
| **Handelsklubben (HK)** | Ikke-XI ≥ 26; XI ≥ 28 når afløser er klar | 2/år, ≤ 23 år | Fuld kvote | Sælg ved toppen |
| **Balanceret (BAL)** | Svageste ikke-XI ≥ 29 for hvert klar 3+-stjernet talent | 1/år ved hul i XI | 3 svage (≤ 2 stj.) | "Gør det fornuftige" |

### 6.2 Horisonter 10–1000 timer, gratis aktiv [G, T1]

Median over 3 seeds: division / styrke S (T1; kasse udeladt, se §4.1).

| Strategi | 10 t | 25 t | 50 t | 100 t | 250 t | 500 t | 1000 t |
|---|---|---|---|---|---|---|---|
| Baseline RC | D20 / 32 | D7 / 77 | D2 / 110 | D2 / 122 | D1 / 126 | D1 / 118 | D2 / 117 |
| Auto | D17 / 40 | D7 / 81 | D2 / 119 | D1 / 131 | D1 / 129 | D1 / 127 | D1 / 131 |
| Talentfabrikken | D19 / 38 | D11 / 71 | D1 / 119 | D1 / 129 | D1 / 131 | D1 / 129 | D1 / 128 |
| Storklubben | D17 / 40 | D6 / 96 | D1 / 132 | D1 / 131 | D1 / 129 | D1 / 130 | D1 / 130 |
| Handelsklubben | D20 / 32 | D10 / 73 | D1 / 123 | D2 / 125 | D1 / 123 | D1 / 132 | D1 / 126 |
| Balanceret | D19 / 40 | D7 / 82 | D1 / 121 | D1 / 131 | D1 / 129 | D1 / 128 | D1 / 128 |

- Storklubben er hurtigst i start-midtspillet (køb).
- Handelsklubben er langsomst i starten (sælger det, den bygger), men har mest kasse.
- Talentfabrikken er langsom til 25 t og indhenter derefter.

### 6.3 Sport, økonomi, flaskehalse og beslutninger ved 1000 t [G, T2]

| Strategi | Div 1 nået (t) | Titler/Div1-sæson (spænd) | Ned fra Div 1 | S 250 / 1000 t | Transferandel | Krævede/t | Valgfri/t | Senioralder |
|---|---|---|---|---|---|---|---|---|
| Baseline RC | 42,2 (39–64) | 12,1 % (11,9–12,7) | 12,4 % | 126 / 117 | 0 % | 0 | 0 | 18,0* |
| Auto | 39,1 (37–49) | 19,2 % (16,8–20,3) | 6,9 % | 129 / 131 | 1,9 % | 1,7 | 0 | 27,6 |
| Talentfabrikken | 42,1 (40–49) | 20,8 % (20,4–21,4) | 6,2 % | 131 / 128 | 2,7 % | 1,4 | 1,8 | 24,0 |
| Storklubben | 37,1 (34–38) | 22,7 % (22,0–24,8) | 5,4 % | 129 / 130 | 2,1 % | 1,8 | 1,6 | 27,9 |
| Handelsklubben | 44,1 (41–47) | 18,5 % (16,8–18,9) | 6,6 % | 123 / 126 | 26,7 % | 1,3 | 2,8 | 22,6 |
| Balanceret | 39,1 (36–44) | 18,4 % (17,3–20,9) | 6,7 % | 129 / 128 | 2,1 % | 1,5 | 1,6 | 25,4 |

\* Baseline måler ikke senioralder i overlayet.

Alle alder-strategier ligger over baseline på titler (18–23 % mod 12 %). Det er R1 (styrkeinflation, §0 pkt. 10). Med stjernerabat ≤ 5 % (A_nostars: 12,1 %) og E1 (2–8 %) lander niveauet igen i D1-gatens område.

Casual (4 × 15 min/dag):

| Strategi | Div 1 nået (t) | Titler/Div1-sæson | S 250 / 1000 t | Transferandel | Tabt u. værdi i alt (4–5 stj.) |
|---|---|---|---|---|---|
| Baseline RC | 35,8 | 12,4 % | 113 / 109 | 0 % | 0 |
| Auto | 34,0 | 20,0 % | 128 / 119 | 1,7 % | 389 (103) |
| Talentfabrikken | 39,0 | 22,5 % | 129 / 127 | 2,5 % | 435 (107) |
| Storklubben | 35,5 | 24,1 % | 134 / 133 | 2,0 % | 364 (92) |
| Handelsklubben | 42,0 | 19,4 % | 130 / 125 | 26,5 % | 430 (91) |
| Balanceret | 35,0 | 20,3 % | 126 / 127 | 1,9 % | 435 (115) |

Casual-spilleren taber intet ved alderssystemet. Auto (kun ét forudfyldt overblik pr. klubår) ligger på niveau med de aktive strategier, fordi de tvungne salg sker automatisk til fair værdi.

### 6.4 Pareto: ingen strategi dominerer [G, T3]

| Strategi | Titler/Div1-sæson | Transferindtægt 1000 t | Valgfri beslutninger/t | Karrierestop (legendekandidater) | Hjemmeavlede |
|---|---|---|---|---|---|
| Auto | 19,2 % | 0,21 mia | **0** | **1.262** | 1.287 |
| Talentfabrikken | 20,8 % | 0,31 mia | 1,8 | 692 | **2.254** |
| Storklubben | **22,7 %** | 0,24 mia | 1,6 | 1.148 | 945 |
| Handelsklubben | 18,5 % | **4,76 mia** | 2,8 | 5 | 2.119 |
| Balanceret | 18,4 % | 0,24 mia | 1,6 | 787 | 1.646 |

- Ingen strategi er domineret på akserne titler / kasse / færre beslutninger / legender (`plan-age-report.ts` T3).
- Storklubben har den højeste titelrate (+3–4 pp, uden overlap i seed-spændet med Balanceret). Prisen er færrest hjemmeavlede og flest beslutninger efter HK. Fordelen kommer fra køb uden E1-lønbudgetcheck; under E1 er SK og HK lige (8,2 %).
- **[R]** Gentag T3 med køb mod lønbudgettet før release. Balanceret er bevidst "ingen ekstremer". Den er tæt på Auto, hvilket er ønsket: casual-spilleren mister intet.

### 6.5 Administrative handlinger [G]

- **Krævede beslutninger** = ét forudfyldt sæsonafslutnings-overblik pr. klubår + et ekstra tryk, når et tvunget salg sker: **1,3–1,8 pr. aktiv time**. Det er ejerens "ingen popup-regn".
- **Valgfrie** (salg, køb, centerniveau, massesalg tælles som én): 0 (Auto) til 2,8 (Handelsklubben) pr. time afhængigt af strategi. Handelsklubben er den travleste – det er dens pris.
- Til sammenligning har autopiloten ~8 strukturelle beslutninger og ~35 træningstryk pr. time i dag (plan 02 T5).

### 6.6 Gratis mod betalende [G, T4]

250 t, 3 seeds (T4). Pakker som plan 02: dolphin = Elite hver 10. time (1.975 kr), whale = Empire hver time (44.750 kr; købt cash ≈ 7 % af optjent).

| Strategi | Titel/Div1-sæson gratis → dolphin (gap) | → whale (gap) | Div 1 nået gratis → whale (t) |
|---|---|---|---|
| Baseline RC | 12,4 → 11,0 % (−1,4) | 18,1 % (+5,7) | 42,2 → 36,2 |
| Auto | 15,8 → 17,1 % (+1,3) | 20,6 % (+4,7) | 39,1 → 36,0 |
| Talentfabrikken | 18,3 → 17,6 % (−0,7) | 22,2 % (+3,9) | 42,1 → 40,0 |
| Storklubben | 23,4 → 20,0 % (−3,4) | 18,5 % (−5,0) | 37,1 → 31,0 |
| Handelsklubben | 13,3 → 22,2 % (+8,9) | 17,1 % (+3,8) | 44,1 → 41,0 |
| Balanceret | 21,9 → 19,1 % (−2,8) | 20,7 % (−1,2) | 39,1 → 29,8 |

**Fortolkning:** - Alderssystemet **øger ikke** betalingsforspringet. Whale-gappet er −5,0 til +4,7 pp mod +5,7 pp i baseline; whale når Div 1 1–9 t før.
- Penge kan ikke købe tid i alderskalenderen (klubåret følger kampe, ikke kasse), og Club Cash kan ikke købe spillere (T7).
- Dolphin-Handelsklubbens +8,9 pp er én seed-kombination (whale-HK: +3,8), dvs. seed-støj med 3 seeds.
- Både G6 (forspring) og G7 (ingen garanti: betalte seed-spænd overlapper gratis) holder i alle strategier.
- **[A]** Kør 20 seeds før release.

---

## 7. Positioner (Tillæg 1)

### 7.1 Regler [R]

- **Fire positioner:** GK, DEF, MID, FWD. Tildeles ved rekruttering og beholdes hele karrieren.
- **Én undtagelse:** Én gratis "omskoling" ved oprykning fra Youth til Talent, foreslået af auto-balance. Børn spiller alle steder; det giver frihed i de yngste afdelinger uden at gøre positionen ligegyldig senere.
- **Indfasning pr. afdeling:**

| Afdeling | Positionens effekt |
|---|---|
| Children, Youth | Ingen (kun etiket) |
| Talent | Halv straf |
| Academy, Senior | Fuld |

- **Rekruttering:** tilfældig (andele 12/32/32/24 %), **auto-balance** (standard; vælger den position, pipelinen mangler mest, med vægt på Talent+) eller **målrettet** (spilleren vælger position; manuel rekrut eller målrettet akademi-scouting 0,05 ME, maks. 2/klubår).
- **Ingen formationer, taktik, manuel opstilling, attributter, udskiftninger eller kontrakter.**

### 7.2 Kampmotoren: positionsvægtet holdstyrke [R, G]

I dag: `clubStrength` = gennemsnit af (niveau − 15 + 1) for de 11 bedste seniorer × √(n/11) (`engine.ts:145–154`).

**Forslag:**
1. Motoren vælger selv en XI med 1 GK, 4 DEF, 4 MID og 2 FWD, den bedste på hver position.
2. Tomme pladser fyldes med de bedste tilbageværende spillere uden for position:
   - udespiller på anden udeposition × 0,85;
   - udespiller i mål eller målmand i marken × 0,55.
3. Styrke = vægtet gennemsnit (GK-vægt 1,5, øvrige 1) × √(n/11).

Det er den eneste ændring i kampformlen. Da `expectedGoals` kun bruger forholdet mellem styrkerne, svarer det præcist til at skalere modstanderen. Simuleringen gør netop det pr. kampdag.

**Ablation [G, `out/plan-age-positions.txt` A1]** (samme 25 niveauer; modstander = dagens RC-styrke):

| Trup (GK/DEF/MID/FWD) | Styrke / RC | Huller i XI | Sejr % | Titelchance V2 (S 125) |
|---|---|---|---|---|
| Balanceret 3/8/8/6 | 0,972 | 0 | 35,4 | 15,6 % |
| Tilfældig 2/9/7/7 | 0,948 | 0 | 34,0 | 14,5 % |
| 1 GK | 0,945 | 0 | 33,8 | 13,7 % |
| **Ingen GK** | 0,927 | 1 | **32,7** | **12,0 %** |
| Kun 2 DEF | 0,941 | 2 | 33,4 | 12,6 % |
| Ingen MID | 0,938 | 4 | 33,3 | 13,2 % |
| 25 FWD (ekstrem) | 0,839 | 9 | 27,5 | 5,2 % |

**Mærkbart, ikke dominerende:**
- Ingen målmand koster −2,7 pp sejr og en femtedel af titelchancen.
- Et fuldstændigt skævt hold koster −8 pp.
- Følsomheden (A2) viser, at målmandsstraffen er den knap, der betyder mest: 0,4 → −3,7 pp; 0,7 → −1,4 pp.
- **[R]** Start på 0,85 / 0,55 / 1,5.

### 7.3 Ingen permanent blokering: genopretning i motoren [G, B]

Fra et 100-timers save (A, Balanceret, gratis, seed 1), hvor truppen ødelægges, og der spilles 20 aktive timer videre (`out/plan-age-positions.txt` B). Forhold = positionsstyrke / RC-styrke. Normalt: 0,97–0,99 og sejr 45,8 %.

| Scenarie | Forhold t0 → 1 t → 5 t → 9 t | Første klubår uden hul | Sejr % (20 t) |
|---|---|---|---|
| Ingen GK, auto-balance (reserve-løsning) | 0,88 → 0,95 → 0,98 → 0,99 | straks (reserve-GK fra Academy) | 47,1 |
| Ingen GK, tilfældig rekruttering | 0,94 → 0,94 → 0,94 → 0,96 | efter 6 t | 47,9 |
| Ingen GK, auto-balance + målrettet scouting | 0,94 → 0,88 → 0,96 → 0,98 | efter 1 t | 45,8 |
| Ingen GK, målrettet køb | 0,94 → 0,99 → 0,99 → 1,00 | efter 1 t | 47,5 |
| Kun 2 DEF, auto-balance | 0,94 → 0,90 → 0,97 → 0,99 | efter 2 t | 40,4 |
| Kun 2 DEF, målrettet køb | 0,94 → 0,91 → 0,97 → 1,00 | efter 1 t | 39,6 |

Sejrsprocenten over 20 t er domineret af støj og af, at truppen samtidig mister niveau (2-DEF-scenariet erstatter 6 trænede spillere). Forholdet viser genopretningen.

- Reserve-løsningen spiller altid. Auto-balance finder en naturlig målmand i pipelinen inden for 1 klubår, men han starter på niveau 15 og skal trænes op (forhold 0,88 → 0,98 over ~8 klubår).
- Et målrettet køb lukker hullet straks (forhold 0,99 efter 1 klubår).
- Det skaber præcis den beslutning, ejeren beskriver: "prioritér udviklingen af en målmand".

### 7.4 Positioner i generationsskiftet [G, T8]

Gratis aktiv, 1000 t (T8):

| Strategi | Klubår med positionshul i XI | Kampdage uden naturlig GK | S / positionsvægtet S |
|---|---|---|---|
| Auto | 1,3 % | 1,2 % | 130,8 / 129,0 |
| Talentfabrikken | 0,4 % | 0,2 % | 128,1 / 126,8 |
| Storklubben | 0,4 % | 0,3 % | 130,4 / 131,1 |
| Handelsklubben | 2,2 % | 1,1 % | 126,4 / 126,4 |
| Balanceret | 0,3 % | 0,2 % | 127,5 / 126,0 |

Med auto-balance-rekruttering og positionsbevidst senior-rangering opstår huller sjældent (≤ 2 % af klubårene) og varer ét klubår. Handelsklubben har flest, fordi den sælger på toppen uden at tænke position. Det er en ægte omkostning ved strategien. Positionsvægtningen koster 0–2 point styrke i gennemsnit.

### 7.5 Økonomi: skal salgsværdi afhænge af knaphed på positionen? [R]

**Nej.** Markedsværdien er positionsneutral. Begrundelse:
- (a) Knaphed i *egen* trup kan styres af spilleren selv (sælg alle målmænd og "køb" knaphedspræmie) og er en exploit-vej uden sportslig mening.
- (b) Global knaphed (fx GK × 1,2) giver kun støj.

Positionen påvirker i stedet **beslutningen** gennem holdstyrken og senior-rangeringen (+12 for en manglende position).

### 7.6 Migration af positioner [R, G]

Deterministisk fra `hash(id)` over andelene 12/32/32/24 % (`migrateMeta`). Fordelingen pr. afdeling ligger statistisk tæt på målet. **[R]** Implementeringen bør i stedet sortere hver afdelings spillere efter `hash(identitySeed, id)` og tildele positioner i kvoteorden, så hver afdeling er *præcis* balanceret (±1).

---

## 8. Rekrutteringscentret (Tillæg 2)

### 8.1 I dag [G]

- Rekrutteringskontoret er et **engangskøb** ($60). `facilities.recruitment` > 1 findes kun i gamle saves.
- Niveauet deler intervallet (45 s / niveau / Scouting-kontor 1,2) og hæver vedligeholdet (`engine.ts:485`, `:323`).
- Det påvirker ikke kvaliteten.

### 8.2 Design [R]

| Center | Stjerner (andel 4–5 stj.) | Startniveau (median, spænd) Academy | Children | Pris (simuleret, $) | **Pris [R] (ME)** |
|---|---|---|---|---|---|
| 1 | 15 % | 10 (10–11) | 1 | – | – |
| 3 | 22 % | 11 (10–12) | 1 | 960 | 0,5 × 1,6² = 1,3 ME |
| 6 | 29 % | 11 (10–12) | 2 | 61k | 5,2 ME |
| 10 | 34 % | 12 (10–13) | 2 | 15,7 mio | 34 ME |

- **Effekt pr. niveau:** s(k) = 1 − 0,85^(k−1) (aftagende, max 0,77).
- **Startniveau:** entry + 45 % af afdelingens spænd × s ± 20 % trekantfordelt, **aldrig over entry + 60 % af spændet**, altså aldrig ved oprykningsloftet. Udvikling er stadig nødvendig.
- **Stjerner:** fordelingen glider fra 25/35/25/12/3 % til 5/20/35/28/12 %. Selv på niveau 10 er 88 % af rekrutterne ikke 5-stjernede: ingen garanti.
- **Samspil:**
  - Trænere og faciliteter (fælleskapacitet) er uændrede.
  - Individuel træning er stadig hele vejen fra 15 til 130+.
  - Legendetrænere (§11) giver ≤ 4,5 % ekstra rabat.
  - Positioner: centret rekrutterer efter behov (auto-balance) og kan målrettes.

### 8.3 Investeringsstrategier [G, T7]

Balanceret, gratis, 250 t, 3 seeds (median). ROI-kolonnen er Δ titel-pp mod "intet center" pr. 1 mio centerudgift (`out/plan-age-report.txt` T7):

| Strategi (profil) | Centerplan | Niveau | Udgift i alt | S 100 t / 250 t | Titler/Div1-sæson | Stjernerabat netto | Transferindtægt |
|---|---|---|---|---|---|---|---|
| Ingen (gratis) | none | 1 | 0 | 122,7 / 126,1 | 16,5 % | 81 mio | 45 mio |
| Udviklingstung | dev | 2 | $60 | 124,3 / 126,4 | 16,3 % | 86 mio | 46 mio |
| Balanceret | balanced | 6 | $20k | 131,2 / 128,5 | 21,9 % | 123 mio | 54 mio |
| Centertung | heavy | 8 | $328k | 130,0 / 132,0 | 18,8 % | 137 mio | 54 mio |
| Balanceret + legendetrænere | balanced | 6 | $20k | 130,7 / 134,4 | 22,8 % | 235 mio | 60 mio |
| Handelsfokus (HK) | heavy | 10 | $5,2 mio | 109,5 / 125,6 | 20,5 % | −13 mio | 977 mio |
| Whale, intet center | none | 1 | 0 | 127,0 / 124,3 | 18,0 % | 84 mio | 49 mio |
| Whale, centertung | heavy | 9 | $1,3 mio | 127,5 / 127,8 | 19,5 % | 159 mio | 59 mio |
| ME-pris balanceret | meBal | 6 | $73 | 131,9 / 129,8 | 20,0 % | 125 mio | 52 mio |
| ME-pris centertung | meHeavy | 9 | $494 | 129,3 / 129,0 | 18,4 % | 143 mio | 56 mio |
| Whale, ME-pris centertung | meHeavy | 10 | $6k | 123,9 / 130,3 | 22,2 % | 148 mio | 59 mio |
| HK, ME-pris centertung | meHeavy | 9 | $615 | 125,2 / 130,7 | 16,1 % | −9 mio | 955 mio |

"Stjernerabat netto" er den samlede træningsrabat fra stjerner og trænere (negativ for HK, fordi HK køber og træner flere 1–2-stjernede). Centret forøger salgsværdien lidt via stjernefaktoren: transferindtægt +7–9 mio over 250 t (< 0,5 % af optjent).

**Fortolkning:**
- **Med dagens $-priser er centret et "gratis" køb.** Niveau 6 koster $20k i alt, niveau 10 $5,2 mio – under en halv times Div 1-indtægt.
- Effekten er reel, men lille: titler 16,5 % → 19–22 %, S +2–6.
- "Udviklingstung" (center 2) er lig med "intet center".
- Whale vs. gratis med samme plan: ingen målbar forskel (19,5 % mod 18,8 %).
- **ME-pris alene er heller ikke nok [G, `centre2`]:** Med 0,5 ME × 1,6^(k−1) købte simuleringen stadig niveau 6–10 i de første timer for under $1k i alt, fordi ME er lille, mens klubben er lille. Resultatet var det samme som $-prisen: titler 18–22 %, S 129–130, whale 22,2 % mod gratis 18,4 % (inden for støj).
- **[R]** Lås centerniveauer op efter klubbens fremskridt (niveau k kræver bedste division ≤ 21 − 2k, dvs. niveau 10 først i Division 1). Pris dem derefter i ME (0,5 ME × 1,6^(k−1)), målt *på oplåsningstidspunktet*. Så bliver niveau 8–10 en mærkbar Div 2–1-investering (ca. 2–17 ME pr. niveau) og ikke et engangskøb i starten. Den kombinerede regel er ikke simuleret [A]. Effektloftet (titler +2–6 pp) gør risikoen lav.

### 8.4 Exploit: auto-rekrut med højt startniveau + straks-salg [G]

- Værdi = **$0** (kræver ≥ 2 klubår i klubben).
- Efter 2 klubår gælder potentialegebyrets kvote, og den er uafhængig af startniveau.
- Centret flytter kun stjernefaktoren (maks. ×1,25 × 2 for 5 stj.), og loftet 0,67 ME/klubår gælder stadig (X2/X4).

---

## 9. Udfordringer til ejerens forslag og justerede værdier [R]

| Ejerens forslag | Hvad simuleringen viser | Justeret forslag |
|---|---|---|
| Bånd 5–8 / 9–12 / 13–15 / 16–18 / 19–40 | Holder tempoet, men kun med aldersfordelt rekruttering | Behold. Rekruttering 45/25/17/13 % over åbne afdelinger; spil-op 1 år |
| "Alle ét år ældre ved sæsonafslutning" | To sæsonkalendere | Klubår = seniorsæson; reserve 12 fælles kampdage |
| Max 40 år | Styrke som med 37 (128,7 mod 129,1); **men** en længere `retirementRisk`-tabel gør savet ulæseligt for RC 1.2.0 | Behold 40 som loft i en ny sektion; risiko fra 33 år (8 % → 100 % ved 40) |
| 25-loftet | Flaskehals 96 % af klubårene; uden værn op til 3.132 spillere tabt/250 t | Behold 25. Kræver behovsstyret rekruttering + overgangsgruppe (5 × 6 kampdage) + afgangsgebyr |
| "Faldende niveau hos ældre" | Uden tilbagegang S +8 og titler 26 %; med 1/2/3 % dominerer salg-ved-toppen | 0,5 / 1 / 2 % fra 31 / 33 / 35 år |
| "Spilleren skal ikke beskyttes mod udskiftning" | Enig. Men casual skal ikke straffes | Forudfyldt standard i sæsonoverblikket; tvungne salg altid til fair værdi |
| Hurtigt salg "Sell → Confirm" | Motorens salg er i dag ét kald uden pris for juniorer | Pris vist på forhånd = V eller gebyr; massesalg med samlet værdi og "frigjort løn/plads" |
| Rekrutteringscenter → startniveau | Startniveau er økonomisk ligegyldigt (juniorvej $114) | Kvalitet = stjerner + moderat startniveau; ME-pris |
| Positioner "reel betydning" | GK-hul −2,7 pp, skævt hold −8 pp | 0,85 / 0,55 / GK-vægt 1,5; ingen positionsknaphed i pris |

---

## 10. Migration af eksisterende saves [R, G]

### 10.1 Sektion og revision (som 07 §3)

- Ny top-level sektion **`age`** (rev 1) via den generiske sektionsloader (`loadSection('age', REV, …)`):

  ```
  age: { rev: 1, y: <klubår>, md: <sidste klubårs-kampdag>,
         p: [[id, alder, pos, stjerner, indmeldt år, se?, købt år?, tg?], …],
         tg: …, q: [potentialesalg, afgangssalg, seniorsalg i år],
         mig: { y0, wave }, cen: <centerniveau>, co: [trænere] }
  ```

- `players[i]` ændres ikke (07 regel 4). Spillere uden post i `age.p` (fx oprettet af en ældre build) får deterministisk tildeling ved indlæsning.
- **Alderstabellen ligger i `age`, ikke i `g.config`.** RC 1.2.0's validator kræver samme array-længde som `DEFAULT_CONFIG` (`engine.ts:776–791`). Simuleringen gemte en tabel med 8 værdier i `g.config.retirementRisk`, og RC 1.2.0's `parseSave` afviste savet ("Saved settings are invalid"). Med tabellen uden for `config` accepteres savet i alle 18 tilfælde [G, `out/plan-age-migration.txt`].
- **Størrelse [A]:** ~8 tal × ~100 spillere ≈ 4–6 KB (budget ≤ 10 KB).

### 10.2 Deterministisk tildeling [R, G]

- **Alder (juniorer):** båndets minimum + ⌊0,75 · hash + 0,25 · niveaufremskridt⌋ × båndbredde. Spredningen dæmper den første bølge.
- **Seniorer** beholder gemt alder.
- **Position** og **stjerner** fra hash af id.
- **[R]** Hvor `ls.car` findes, bruges "fra ungdomssæson" for den aktuelle stint som ekstra signal for tid i afdelingen (ærligt; intet opfindes).
- Migrerede spillere regnes som ≥ 2 år i klubben.

### 10.3 Simuleret på syntetiske gamle saves [G]

Gamle saves = RC-modellen spillet til 5/40/100/400/1000 t, migreret og spillet 30 t videre (`out/plan-age-migration.txt`):

| Punkt | Juniorer over bånd ved første klubår | A: tabt u. værdi (4–5 stj.) | **A_mig: tabt u. værdi (4–5 stj.)** | Seniorløn/min før → efter |
|---|---|---|---|---|
| 5 t (2 seeds) | 1–2 | 8–10 (2–3) | 4–6 (0–1) | 5,2–5,7 → 6,6–6,9 (normal vækst) |
| 40 t (Div 2–3) | 9 | 95–102 (15–16) | **0–3 (0–2)** | 56,7–62,7 → 60,0–64,6 |
| 100 t (Div 1–2) | 18–29 | 81–99 (12–13) | **0–14 (0–5)** | 73,6–81,3 → 76,4–78,7 |
| 400 t (180 i Academy) | 65–71 | 169–171 (20) | **9–12 (1–4)** | 72,1–89,8 → 69,3–73,3 |
| 1000 t | 93 | 168 (22) | **2 (0)** | 77,9 → 79,0 |

**A_mig (anbefalet):**
- 2 klubårs udsættelse;
- derefter højst 8 migrerede for gamle juniorer pr. klubår (ældste og bedste først);
- alle migrerede, der skal forlade klubben, får afgangsgebyret uden loft.

Ingen lønchok: seniorernes gemte alder bevares, og RC-lønnen ændres ikke. Styrke og division efter 30 t svinger inden for seed-støj (fx 100 t s1: 124,5 → 106,8 i A_mig mod 121,0 i A, begge Div 1) [A: én seed pr. punkt].

**[R] Indfasning:**
- **Klubår 1:** alder vises; ingen tvungne flytninger.
- **Klubår 2–3:** "Overgang": højst 8 pr. år med gebyr.
- Tilbagegang og ny karrierestoptabel gælder kun spillere, der *bliver* 31 eller ældre efter migrationen. En 36-årig i et gammelt save får altså ikke tilbagegang med tilbagevirkende kraft.

---

## 11. Legender som trænere [R, G]

- **Mekanik:**
  - En hjemmeavlet senior med ≥ 10 seniorsæsoner, der stopper, bliver trænerkandidat.
  - Klubben kan ansætte højst **3 legendetrænere**.
  - Hver giver **1,5 % rabat på træning** (i alt ≤ 4,5 %) og koster **0,01 ME pr. kampdag** i løn.
  - Vises på Legendernes mur som "Træner".
- **Afgrænsning:** rabatten indgår i T1-uligheden (billigste produktion 0,9 × 0,955 = 0,86 · R > værdiloft 0,6 · R).
- **Effekt [G, T7]:** Balanceret + trænere: titler 22,8 % mod 21,9 % uden, S 134 mod 128 ved 250 t (3 seeds, støjfyldt). Det er lille, men synligt. **[R]** Behold som historie (Klubbog: "Kaptajnen kom hjem som træner"), med effektloft på 4,5 %.
- Handelsklubben får næsten ingen legender (sælger før karrierestop) – en ægte trade-off.

---

## 12. Risici og exploits

| # | Risiko | Status | Værn |
|---|---|---|---|
| X1 | Træn-og-sælg-loop | Lukket [G] | V ≤ 0,6 R < 0,86 R; replay 58 % tilbage |
| X2 | Auto-rekruttering + videresalg | Lukket [G] | ≥ 2 år + kvote + loft 0,67 ME/klubår |
| X3 | Køb-billigt-sælg-dyrt | Lukket [G] | A ikke-stigende, købspris ≥ 1,15 R, 2-års karantæne |
| X4 | Centret som pengemaskine | Lukket [G] | Startniveau påvirker ikke R; stjernefaktor inden for kvoten |
| X5 | Overgangsgruppe som ekstra trup | Lukket [G] | 5 × 6 kampdage, ingen kampe |
| X6 | Positionsknaphed i pris | Undgået [R] | Positionsneutral pris |
| X7 | Club Cash → spillere | Lukket [R] | Ringfence + FFP på optjent (02/03) |
| R1 | **Styrkeinflation** fra stjernerabat + center | Åben [G] | Max 5 % stjernerabat; genkør D1-gate |
| R2 | **Juniorflod** uden behovsstyring | Lukket [G] | Behovsstyret rekruttering (§3.4) |
| R3 | **Saves ulæselige for RC 1.2.0** ved ændret config-array | Fundet [G] | Al ny data i `age`-sektionen |
| R4 | Migrationsbølge | Lukket [G] | A_mig-udfasning |
| R5 | For mange beslutninger | Lav [G] | 1 krævet pr. klubår; resten forudfyldt |
| R6 | Handelsklubben dominerer | Lukket ved k = 0,45 [G] | Hold k ≤ 0,45 og tilbagegang ≤ 2 % |
| R7 | E1 + køb uden lønbudget-tjek | Åben [A] | Køb blokeres over lønbudget |
| R8 | Autopiloten er en grådig bot; titelrater svinger ±5 pp mellem seeds | Kendt [A] | 20 seeds før release (06/plan 02) |

---

## 13. Ejerbeslutninger (nummererede, med anbefalet standard)

1. **Klubåret:** alle ældes ved seniorsæsonens slut, reserve 12 fælles kampdage, ingen aldring offline. *Standard: ja.*
2. **Aldersbånd** 5–8 / 9–12 / 13–15 / 16–18 / 19–40 med rekruttering fordelt over åbne afdelinger (45/25/17/13 %). *Standard: ja.*
3. **Spil-op:** talenter må rykke op 1 år før båndets minimum. *Standard: 1.*
4. **Karrierekurve:** tilbagegang 0,5/1/2 % fra 31/33/35 år; karrierestop-tabel 33–40 (8 % → 100 %); 40 år som loft. *Standard: ja.*
5. **25-loftet bevares** med behovsstyret auto-rekruttering (5 juniorer pr. aldersår). *Standard: ja.*
6. **Overgangsgruppe:** 5 pladser, 6 kampdage, ingen kampe, automatisk salg til fair værdi. *Standard: ja.*
7. **Værdikurve:** k = 0,45, loft 0,6 · R, aldersfaktor som §5.1, markedsmætning efter 4 salg. *Standard: ja – og samme kurve i transferdossieret (03 §4), dvs. 0,8 erstattes.*
8. **Juniorgebyrer:** potentialegebyr (kvote 6, ≥ 2 år) + afgangsgebyr (12/klubår); samlet loft 0,67 ME/klubår. *Standard: ja.*
9. **Stjerner (potentiale) 1–5:** værdifaktor 0,85–1,25 og træningspris højst ±5 % (1,04 / 1,02 / 1,00 / 0,98 / 0,95). *Standard: ja (A's ±10 % bryder D1-gaten).*
10. **Positioner:** GK/DEF/MID/FWD; auto-XI 1-4-4-2 uden formationer; straf 0,85 / 0,55, GK-vægt 1,5; ingen effekt i Children/Youth, halv i Talent; én gratis omskoling ved Talent. *Standard: ja.*
11. **Rekruttering:** auto-balance som standard; målrettet rekruttering (manuel) og målrettet akademi-scouting (0,05 ME, 2/klubår). *Standard: ja.*
12. **Positionsneutral markedsværdi.** *Standard: ja.*
13. **Rekrutteringscenter i niveauer 1–10** med stjerner + moderat startniveau (≤ 60 % af afdelingsspændet). Niveau k låses op ved bedste division ≤ 21 − 2k og koster 0,5 ME × 1,6^(k−1). *Standard: ja.*
14. **Legendetrænere:** max 3, 1,5 % træningsrabat hver, 0,01 ME/kampdag. *Standard: ja (lille, historiebærende).*
15. **Save:** ny sektion `age` rev 1; intet i `players[i]` eller `config`; migration A_mig (2 års udsættelse, 8/år, gebyr til alle migrerede). *Standard: ja.*
16. **Placering:** alder + positioner + værdi + center som ét 1.4-tema sammen med E1; 1.3 viser kun afledt alder/legender. *Standard: ja.*
17. **E1-afhængighed:** køb blokeres over lønbudgettet; salg viser "frigjort lønbudget". *Standard: ja.*

---

## 14. Versionsplacering [R]

| Version | Hvad | Hvorfor |
|---|---|---|
| **1.3 M1** (historie, ingen save-ændring) | Klubbog, legender og "alder ved afsked" (seniorernes alder findes allerede) og `ls.car`-forløb | Ingen ny mekanik; forbereder legendetrænere |
| **1.3 M5a** (Div 1-pakken) | **Intet** fra alderssystemet. V2-rivaler, playoff, rekorder | M5a skal kalibreres alene (G6/G7, D1-gate). Alderspakken flytter styrke ±8 og titler ±7 pp og må ikke blandes ind i samme sweep |
| **1.4** (økonomi-temaet) | **Alder + generationsskifte + positioner + værdikurve + juniorgebyrer + rekrutteringscenter + E1 lønbudget** som ét samlet tema; derefter (1.4.x) transfervinduet fra 03 med den fælles kurve | Alderssystemet giver E1 mening (salg frigør løn), og E1 holder alderspakkens styrkeinflation nede. Hver for sig er de svagere eller farligere |
| 2.0 | Udvidet marked (bud fra AI-klubber, ⭐ omdømme) | Som 00/03 |

Ejeren spurgte, om alder og transfermarked kan fremrykkes samlet. **Ja, men samlet med E1**, ikke før. Et transfermarked uden alder har ingen naturlig værdikurve. Alder uden E1 giver styrkeinflation (T5: titler 19,5 % mod 12,1 %).

**Testporte før release (tillæg til plan 02 §4.4):**
- D1-gate (gratis titel 8–15 %, Div 1-andel ≥ 55 %);
- G1–G7 med 20 seeds;
- **"tabt uden værdi ≤ 0,5 pr. klubår"**;
- **"0 klubår med ≥ 2 blokerede afdelinger"**;
- **exploit-gitre X1/X3 < 1,0**;
- **migrationskorpus (5/40/100/400/1000 t) med tabt-uden-værdi ≤ 15 og RC 1.2.0-parseSave grøn**.

---

## 15. Gennemført, antagelser og reproduktion

### 15.1 Gennemført [G]
- Kodelæsning: `config.ts:1–106`, `engine.ts:20, 145–154, 301–323, 369–394, 438–460, 485, 574–585, 599–620, 664–676, 776–791, 898–918, 1036, 1083–1084`, `offices.ts:21–23`, `league/config.ts:18–49, 162`, `league/hook.ts:39–52`, `league/core.ts:487, 637`, `league/types.ts:228–250`, `league/strength.ts`.
- Simuleringer (alle med uændret RC-motor; overlay i `plan-age-lib.ts`):
  - main 72 kørsler: 6 strategier × gratis/casual (1000 t) + dolphin/whale (250 t) × 3 seeds;
  - ablation 56 (14 modeller × 4 seeds × 250 t);
  - E1 18;
  - center 24 + 12 (ME-pris);
  - exploits (gitre + replays);
  - positioner (ablation 100k kampe pr. celle + 6 motor-replays);
  - migration 18 (9 gamle saves × 2 modeller).

### 15.2 Antagelser [A]
- **Autopiloten:** managerPlus er en grådig bot og nedre grænse for menneskelig styrke. Strategierne er regelbaserede politikker, ikke optimale spillere.
- **Støj:** effekter under ±5 pp titler eller ±5 S er inden for seed-støjen (3–4 seeds).
- **Positioner i motoren:** simuleret ved at skalere modstanderne (matematisk ækvivalent for egne kampe). Ungdomsligaens positioner er ikke simuleret.
- **Køb:** syntetiske tilbud (6/klubår, niveau 85–110 % af XI). Simuleringen tjekker ikke køb mod E1.
- **BASE_e1** er et modelhul (se §4.2).
- **Rekrutteringscentrets ME-pris** er simuleret i `centre2` (12 kørsler) uden oplåsningsgate. Gaten er ikke simuleret.
- **Casual:** 1 aktiv time = 1 dag (som plan 02).
- **Club Cash-pakker:** samme model som plan 02 (`calculateCashShopReward`, passiv netto).

### 15.3 Reproduktion (fra `/home/user/fci-nextgen`)

```bash
TSX=/home/user/fci-rc120/scripts/node_modules/.bin/tsx
CFG=CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json
S=CLAUDE_REVIEW/next-gen/simulations
$TSX --tsconfig $CFG $S/plan-age-probe.ts 1 100                     # baseline-probe (7 s)
rm -f $S/out/plan-age-{main,ablation,e1,centre}.jsonl
node $S/plan-age-batch.mjs all                                       # main + ablation + e1 + centre (~2-3 t på 4 kerner)
node $S/plan-age-batch.mjs centre2                                   # ME-prissat center
$TSX --tsconfig $CFG $S/plan-age-report.ts                           # -> out/plan-age-report.txt (T1-T8)
$TSX --tsconfig $CFG $S/plan-age-curve.ts > $S/out/plan-age-curve.txt
$TSX --tsconfig $CFG $S/plan-age-exploits.ts                         # -> out/plan-age-exploits.txt
$TSX --tsconfig $CFG $S/plan-age-positions.ts                        # -> out/plan-age-positions.txt
$TSX --tsconfig $CFG $S/plan-age-migration.ts                        # -> out/plan-age-migration.txt
# Rådata: out/plan-age-{main,ablation,e1,centre}.jsonl (hver < 1 MB, ukomprimeret)
# Én kørsel: $TSX --tsconfig $CFG $S/plan-age-runs.ts job <model> <strategi> <profil> <seed> <timer> [centerplan] [fil]
```

**Filer:**
- `simulations/plan-age-lib.ts`: model, overlay, strategier;
- `plan-age-runs.ts`, `plan-age-batch.mjs`, `plan-age-report.ts`, `plan-age-curve.ts`, `plan-age-exploits.ts`, `plan-age-positions.ts`, `plan-age-migration.ts`, `plan-age-probe.ts`;
- outputs `out/plan-age-*.txt` og rådata `out/plan-age-*.jsonl`.

**Kørselshistorik:**
- Første kalibrering (k = 0,6, A ≤ 24 = 1, tilbagegang 1/2/3 %, stjernerabat op til 15 %) gav Handelsklub-dominans og titler 25–28 %. Den blev forkastet (§5.3, A_gen i T5).
- Behovsstyret rekruttering og afgangsgebyr blev tilføjet efter første kørsel (1.087 spillere tabt på 100 t uden dem).
- Migrationsudfasningen (`migWave`) og ME-centerprisen blev tilføjet som flag uden effekt på de øvrige modeller.
