# R1b – Academy-valg (Promote/Sell/Release), Talent Factory-økonomi og identiteter uden dominans

Opfølgning på R1 efter ejerens beslutninger. Development League er godkendt, geometrisk vægtning er godkendt (R1-8), og omdømme giver sportslige fordele, ikke penge (R1-7). Ejeren har afvist automatisk udstrømning (R1-2): **ingen spiller forsvinder uden spillerens godkendelse.**

> **Model, ikke den rigtige motor.** Alle tal kommer fra 03-modellen (`economy-league-lib.ts`) med R1-laget (`research-r1-lib.ts`) og det nye R2-lag (`research-r2-lib.ts`, `research-r2-youth.ts`). Seniormotoren (`engine.ts`) kører uændret. Ungdomsligaer, salgstilbud, Release, magneter, identitet og fokus-bonus findes kun i modellen. Kun aktiv spiller, main-økonomi. Tallene viser retning og størrelsesorden, ikke endelige værdier. Alle tabeller: `simulations/research-out/tables-r2.md`.
>
> **Kontrol:** Når alle nye flag er slået fra, reproducerer `research-r2-lib.ts` r1-base og r1b fra R1 felt for felt (balanced base og talent r1b, 100 t, alle checkpoints ens).

---

## 0. Kort fortalt

1. **Promote/Sell/Release kan erstatte automatisk udstrømning uden at noget går i stykker.** Når en spiller aldrig handler ("idle"), stopper Academy op som i 03: 155–160 Academy-spillere, tomme C/Y/T-hold og flere walkovers. Indtjeningen falder dog ikke under 03-niveau (Talentfabrik idle 25–100 t: 37,11 mio/t, 03: 38,17 mio/t). Det er altså **fair at gøre ingenting** som standard. Prisen er sportslig, ikke økonomisk, og det er netop det, nudges skal gøre synligt.
2. **Talent Factory er økonomisk bæredygtig, men salg er ikke en pengemaskine. Det skal de heller ikke være.** Kassen går aldrig under $25 i nogen kørsel. Salg plus sell-on udgør højst **1,0–1,1 %** af bruttoindtjeningen over 500–1.000 t og påvirker ikke reference-raten, så packs bliver ikke større af salg. Sæsonloftet (40 min reference-rate) blev **aldrig ramt**. Det er et sikkerhedsnet, ikke en bremse. **Ét reelt problem:** tidlige salgspriser ligger **under træningsomkostningen** (fx $4 for en Children-spiller, der koster $7). Det gør Talentfabrikken svagest netop dér, hvor salg burde betyde noget. Et prisgulv på 1,5× træningsomkostning hjælper i 5–25 t og koster intet sent i spillet.
3. **Balanceret er ikke længere automatisk bedst i ungdomsrækkerne, men er det stadig over for Senior og Kommerciel.** Med fokus-bonus og Talent Network-cap går Balanceret fra at føre på **7 af 9 akser** (r1b, 100 t) til **2–4** (r2, 100 t, seed 0–1) og **3** ved 1.000 t. Ungdom, Talent og Elite har nu hver deres egne akser. Ved 1.000 t er **Senior og Kommerciel dog stadig Pareto-dominerede af Balanceret** (9/9 akser). Det skyldes hovedsageligt, at deres bots aldrig bruger Release. Når de gør, mindskes problemet, men det forsvinder ikke (§3.4).
4. **Sporting Giant er nu opnåelig.** Senior-strategien er SG i 80–99 % af sæsonerne mod "sjælden" i r1b. Der er dog en designfejl, som skal rettes: en klub, der ignorerer ungdom, scorer også højt (idle-kørsler bliver SG).
5. **De +6–15 % sen indtjening (r1b mod 03) kommer ikke fra salg eller packs.** De kommer fra højere kampdagsindtjening i samme division (70–97 %) og lidt mere tid i Division 1 (3–30 %). Variationen følger **udstrømning/Release**, ikke salg: Senior og Kommerciel faldt fra +6,2/+9,7 % til −1,2/+1,6 %, da deres bots mistede den tvungne udstrømning i r2. Effekten opstår, når Academy-proppen fjernes. Den er ikke købt og ikke solgt.

---

## 1. Promote / Sell / Release (L2 Academy)

### 1.1 Øjeblikket for valget: "Graduation Day"

- **Hvornår:** ved hver ungdomssæsons afslutning (hver 60. aktive minut), samme skærm som sæsonopsummeringen. Kun for Academy-spillere, der er **Ready** (på dept-loftet). Spillere, der ikke er Ready, vises ikke.
- **Kort pr. spiller** med tre knapper:
  - **Promote** (aktiv, når der er en ledig Senior-plads; ellers gråt med "Senior full 25/25"). Det er i dag den eneste vej, og den ændres ikke.
  - **Sell** viser sæsonens tilbud: beløb, klub og "udløber ved næste sæsonslut". Højst ét tilbud pr. afdeling pr. sæson i C/Y/T. Academy får flere tilbud efter Youth Development (§1.2).
  - **Release** (bekræftelsesdialog: "Spilleren forlader klubben gratis. Det kan ikke fortrydes."). Giver ingen penge, kun goodwill (§1.4).
- **Lukker spilleren skærmen uden at vælge, sker der ingenting.** Spilleren bliver i Academy. Det er standardvalget, og det fjerner aldrig nogen.
- Salg og Release er **altid manuelle**. En valgfri "auto-sell surplus"-indstilling kan komme senere, men kun som eksplicit opt-in med default **fra**. Den er ikke simuleret og ikke nødvendig.

### 1.2 Salgspris (modellens formel, kalibreret i R1, uændret i r2 bortset fra gulvet)

`tilbud = max(ref × M[d] × divFactor, gulv × træningsomk[d]) × U(0,85; 1,15)`

| Parameter | Værdi | Begrundelse |
|---|---|---|
| `ref` | `cashShopReferenceRate(g)` ($/min) | Skalerer med spillets fase som packs. Sent ~10–12k/min, tidligt 29–76/min (Talentfabrik 1–10 t). |
| `M[d]` C/Y/T/A | 2 / 4 / 6 / 8 minutter | Et Academy-salg i toppen ≈ 8 min passiv indtjening. Det mærkes, men slår ikke en kampdag. |
| `divFactor` | 0,25 + 0,75 × (A-holdets placering i afdelingens divisioner) | Et A-hold i øverste division giver fuld pris, nederste division 25 %. Belønner sportsligt arbejde, ikke antal hold. |
| Sell-on (valgfri klausul) | 65 % nu + chance for 80 % senere (indekseret, ≤ ×2) efter 2 sæsoner; p = 0,35 + 0,30 × YD/100 (+0,10 med Talent Factory-perk) | Risiko-/belønningsvalg. Udbetalt/bortfaldet i Talentfabrik 1.000 t: 4.358 / 2.546. |
| Academy-tilbud pr. sæson | 1 + ⌊YD/40⌋ (+2 med Talent Factory-perk), dvs. 1–5 | Talentfabrikken får flere salgsvinduer, ikke højere priser. |
| **Sæsonloft** | samlet salg pr. sæson ≤ 40 × `ref` | Sikkerhedsnet. Teoretisk maks. uden loft ≈ (2+4+6+8×5) × 1,15 ≈ 60 min. **Loftet blev aldrig ramt** (0 hits, 0 blokerede tilbud i alle 53 kørsler). |
| **Prisgulv (nyt, anbefalet)** | 1,5 × kumuleret træningsomkostning til Ready: C/Y/T/A $7/$21/$54/$114 → gulv $10,5/$31,5/$81/$171 | Uden gulv er tidlige tilbud **under kostprisen**: $4 for Children (koster $7), $19 for Youth (koster $21), $117 for Academy (koster $114, og med sell-on får man kun 65 % nu). Gulvet er i faste USD og forsvinder derfor helt sent i spillet (ref × 8 ≈ $80.000). |

**Hvorfor salg ikke kan blive en inflationskanal:**
- Salg indgår ikke i `economy()`/passiv netto og dermed **ikke i reference-raten**, så cash packs vokser ikke af salg.
- Antal tilbud er begrænset pr. sæson (sæson = 60 aktive min). Offline/sporadisk spil giver ikke flere tilbud.
- Prisen er bundet til `ref`, så den inflaterer ikke uafhængigt. Sæsonloftet fanger ekstreme kombinationer.
- Målt: salgsandel af brutto, kumuleret ved 1.000 t: Ungdom 1,03 %, Talent 1,00 %, Senior 0,41 %, Kommerciel 0,35 %, Balanceret 0,44 %, Elite 0,01 %.

### 1.3 Nudges i stedet for tvang

| Nudge | Mekanik | Ingen penge, ingen tvang |
|---|---|---|
| **Ready-spiller beder om at komme videre** | Efter 2 sæsoner som Ready uden Promote: ikon "Wants a move" og en linje i sæsonopsummeringen. Ingen moral-straf i L2. | Kun information. |
| **Udløbende tilbud** | Tilbuddet vises med "udløber ved næste sæsonslut". Et nyt tilbud kommer kun, hvis der stadig er en Ready-spiller. | Et udløbet tilbud koster intet. Man mister kun muligheden. |
| **Kapacitetstryk som tal** | "Academy 34/30 Ready · Senior 25/25 · 0 pladser til nye Children". Samme tal som `capacities()` i dag. | Viser konsekvensen (tomme C/Y/T-hold → walkovers) uden at handle for spilleren. |

### 1.4 Hvad Release giver

- **Ingen penge** (ellers bliver Release et salg uden pris).
- **Goodwill:** +0,1 Community Club-score pr. frigivet spiller over de seneste 5 sæsoner, maks. +10. Kun identitet/omdømme, ingen kontanter. I modellen flytter det ikke identiteter mærkbart. Release bruges for at få plads, ikke for goodwill.
- **Plads:** den reelle gevinst. Academy får luft, C/Y/T fyldes op igen, ungdomsholdene kan stille hold.

### 1.5 Hvad sker der, hvis spilleren ingenting gør? (idle-kørsler, 100 t, seed 0)

| | Talentfabrik r2 | Talentfabrik idle | Senior r2 | Senior idle |
|---|---:|---:|---:|---:|
| Indtjening 25–100 t | 40,34 mio/t | 37,11 mio/t | 33,65 mio/t | 36,63 mio/t |
| Afdelinger C/Y/T/A/S | 0/5/8/27/25 | 0/0/0/160/25 | 5/6/9/135/25 | 0/0/0/155/25 |
| A-titler C/Y/T/A | 6/1/0/46 | 4/2/2/34 | 16/16/11/32 | 4/9/7/29 |
| Walkovers (kumuleret) | 3.004 | 3.529 | 3.237 | 3.738 |

03-model Talentfabrik 25–100 t: 38,17 mio/t.

**Konklusion:** At gøre ingenting fører til samme tilstand som i dag (03): Academy proppet og tomme ungdomshold. Pengene holder sig på 03-niveau. Spillet går ikke i stå, og ingen spiller forsvinder. Prisen er sportslig (færre titler, flere walkovers), og nudges viser den. **Det er det fair standardvalg, ejeren bad om.**

---

## 2. Talent Factory som bæredygtig økonomisk strategi

### 2.1 Indtjening pr. fase (seed 0, gns. pr. aktiv time i vinduet)

| Talentfabrik | 0–5 t | 5–25 t | 25–100 t | 100–500 t | 500–1.000 t | mod 03 (500–1.000) |
|---|---:|---:|---:|---:|---:|---:|
| 03 base | 4.409 | 3,01 mio | 38,17 mio | 37,22 mio | 37,37 mio | – |
| r1b | 4.105 | 2,80 mio | 38,68 mio | 41,02 mio | 40,40 mio | +8,1 % |
| **r2** | 4.105 | 2,81 mio | 40,34 mio | 41,12 mio | 41,77 mio | +11,8 % |
| r2 uden salg | 4.421 | 4,14 mio | 40,15 mio | – | – | (500 t-kørsel) |
| r2 + prisgulv 1,5× | 3.981 | 5,69 mio (10–25 t) / 40,3k (5–10 t) | 36,62 mio | – | – | (100 t-kørsel) |

Fra rådata, 5–10 t: r2 26.957/t, uden salg 30.596/t, med gulv 40.339/t. 10–25 t: 3,74 / 5,52 / 5,69 mio/t.

**Læsning:**
- **Sent i spillet:** Talentfabrikken klarer sig mindst lige så godt som de andre. Den ender i D1 og har den højeste eksport (6.911 salg over 1.000 t). Den kommer aldrig i gæld (minCash $25 = startbeløbet) og har salg/udviklingsomkostning = 27,9×. Salg dækker altså udviklingen mange gange.
- **Tidligt (0–25 t) er den svagest.** Uden gulv tjener r2 mindre end "uden salg" i 0–5 t (−7 %), 5–10 t (−12 %) og 10–25 t (−32 %). Talentfabrikken sælger spillere under kostpris og sender pipelinen ud ad døren, før den har tjent sig hjem.
- **Med prisgulv 1,5×** ligger 5–25 t på eller over "uden salg" (5–10 t: +32 %, 10–25 t: +3 %). 0–5 t er stadig −10 %, fordi bot'en også sælger Children/Youth helt tidligt. 25–100 t er lavere i den ene seed (36,62 mio). Det svarer til D1/D2-pendlingens støj (03: ±3–4 %), men kørslen er kun én seed og skal **gentages med flere seeds**, før gulvet låses.
- Gulvet ændrer intet for strategier, der ikke sælger (Balanceret er identisk med og uden gulv).

### 2.2 Pay-to-win (r2, 50 t, 1 Empire-pakke pr. aktiv time)

| | Seed | Køb | A-titler | Cups | Solgt | Identitet 10/50 t | Senior-div 10/50 t |
|---|---:|---|---:|---:|---:|---|---|
| Talentfabrik | 0 | nej / ja | 30 / 38 | 9 / 2 | 304 / 315 | TF/TF begge | 14/2 → 14/1 |
| Talentfabrik | 1 | nej / ja | 28 / 36 | 7 / 11 | 315 / 306 | TF/TF begge | 14/1 → 14/1 |
| Balanceret | 0 | nej / ja | 53 / 63 | 14 / 17 | 40 / 60 | EC/CP → SG/CP | 16/1 → 12/2 |
| Balanceret | 1 | nej / ja | 74 / 58 | 20 / 24 | 60 / 58 | SG/CP → CP/CP | 13/1 → 14/1 |

Køb giver et forspring (A-titler højere i 3 af 4 par, lavere i 1). Antallet af salg ændrer sig ikke systematisk (salgstilbud er sæsonbegrænsede), og identiteten skifter ikke. **Ingen garanteret succes.** Princippet holder.

### 2.3 Holdfarm (exploit-kontrol)

Holdfarm r2, 100 t: omdømme 152 (r1b 154), mod 768–997 for de rigtige strategier. Talent Network-cap og geometrisk vægtning gør det stadig nytteløst at farme hold.

---

## 3. Forskellige og attraktive identiteter, ingen automatisk bedste

### 3.1 Håndtag, der er afprøvet

| Håndtag | Mekanik (model) | Isoleret effekt (100 t, seed 0, antal førerakser Ung/Tal/Eli/Sen/Kom/Bal) |
|---|---|---|
| **Fokus-bonus (opmærksomhedsbudget)** | Klubben vælger fokusafdelinger. Samlet +0,20 holdstyrke fordeles ligeligt (maks. +0,10 pr. afdeling). Bredde betaler, fordi Balanceret får +0,05 på fire afdelinger, Ungdom +0,10 på to og Talent +0,10 på Academy. | Uden: 2/1/0/0/0/**6** · med: 3/3/2/0/1/**2**. **Det er hovedhåndtaget.** |
| **Talent Network-cap** | Summen af de fire Talent Magnets ≤ 250 (af 400). Klubbens scoutnetværk er fælles, så man kan ikke være stærk overalt. | Alene (r2noatt: cap uden fokus) 2/1/0/0/0/**6**, dvs. som helt uden håndtag (r2nolever: 3/1/0/0/0/6). Det er et værn mod "alt på 100", ikke en balancemotor. (r2nocap blev ikke kørt.) |
| **Academy-kvote efter YD** | 1 + ⌊YD/40⌋ Academy-tilbud (+2 med TF-perk) | Giver Talentfabrikken eksport-aksen (6.911 mod 4.383 for Ungdom ved 1.000 t). |
| **Sporting Giant v2** | SG-score = 0,5 × Sporting Success + 0,5 × (100 − gns. ungdomsmagnet C/Y/T). Senior-titler tælles over de seneste 10 sæsoner. SG er en almindelig specialisering, ikke en reserve. | Senior er SG i 99 % (seed 0) / 80 % (seed 1) af sæsonerne mod "sjælden" i r1b. |

Ved 1.000 t (seed 0) førte Balanceret på 7 akser i r1b (R1-pakken uden fokus/cap). I r2 fører den på 3. Der er ingen 1.000 t-kørsel af r2nolever.

### 3.2 Hvem fører hvor (1.000 t, seed 0)

| | r1b | r2 |
|---|---|---|
| Ungdomsfokus | senior-titler, aY, aA (3) | senior-titler, aC, aY (3) |
| Talentfabrik | aA, eksport (2) | aA, eksport (2) |
| Eliteakademi | – (0) | aT, aA (2) |
| Seniorfokus | senior-titler (1) | – (0) |
| Kommerciel | indtjening, omdømme (2) | – (0) |
| Balanceret | **aC, aY, aT, aA, indtjening, omdømme, cups (7)** | indtjening, omdømme, cups (3) |
| Pareto-dominerede | Eliteakademi | **Seniorfokus, Kommerciel** |
| Distinctness | 0,423 | 0,415 |

### 3.3 Dominansmatrix r2, 1.000 t

Antal af 9 akser, hvor **rækken** er strengt bedre end kolonnen:

| | Ung | Tal | Eli | Sen | Kom | Bal |
|---|---:|---:|---:|---:|---:|---:|
| Ungdomsfokus | – | 6 | 7 | 7 | 7 | 4 |
| Talentfabrik | 3 | – | 3 | 5 | 5 | 2 |
| Eliteakademi | 2 | 5 | – | 6 | 6 | 3 |
| Seniorfokus | 2 | 4 | 3 | – | 5 | **0** |
| Kommerciel | 2 | 4 | 3 | 4 | – | **0** |
| Balanceret | 5 | 7 | 6 | **9** | **9** | – |

Ungdom, Talent og Elite slår hver især Balanceret på 2–4 akser og bliver selv slået på 5–7. **Det er et reelt valg.** Senior og Kommerciel taber derimod på alle akser.

### 3.4 Hvorfor Senior og Kommerciel stadig taber, og hvad der hjælper

- **Release-effekten:** Senior- og Kommerciel-bots bruger aldrig Release (de passer ikke ungdom), så deres Academy proppes. I r1b fik de gratis udstrømning og lå +6–10 % over 03. I r2 ligger de på −1,2/+1,6 %. Når de i stedet bruger Release (r2rel, 100 t), stiger indtjeningen 50–100 t med +8,2 %/+0,8 % (Senior) og +6,6 %/+4,2 % (Kommerciel) i seed 0/1. Omdømmet stiger fra ~800 til 905–973, og Senior slipper for at være domineret i begge seeds. **Kommerciel er stadig uden egen førerakse og domineret i seed 1.**
- **Den egentlige årsag:** Ungdomsarbejde er gratis sent i spillet. Udviklingsomkostningen for alle juniorer over 1.000 t er 0,4–14,5 mio, dvs. ≤ 0,04 % af bruttoindtjeningen. Det gør "gør det hele" billigt, og det er kun fokus-bonussen, der giver bredden en pris.
- **Hvad der ikke virker:** Omdømme som pengekilde er allerede slået fra (R1-7). En CP-perk på sponsor rammer kun passiv indtjening, som er 1,4 % af bruttoen. Selv +10 % flytter mindre end 0,2 %. Kampdag udgør 98,3–98,5 % af indtjeningen, og den ændres ikke uden en ny økonomisk motor.
- **Anbefaling (ikke simuleret, til beslutning R1b-9):** Udvid opmærksomhedsbudgettet med én **Senior-/Kommerciel-fokusplads** i L2, så Balanceret også betaler for bredde dér. Eller definér Kommerciel som "mindst opmærksomhed": samme økonomi med færre beslutninger, ikke højere output. Begge kræver en ny simuleringsrunde. Senior-fokus kræver ændringer i seniormotoren og hører derfor til L2's senior alignment-godkendelse.

### 3.5 Identitetsfordeling r2 (andel af sæsoner EC/TF/AP/CC/SG/CP)

| Strategi | Seed 0 (1.000 t) | Seed 1 (100 t) | Skift |
|---|---|---|---:|
| Ungdomsfokus | TF 97 % | TF 73 %, CC 22 % | 1 / 1 |
| Talentfabrik | TF 100 % | TF 96 % | 0 / 0 |
| Eliteakademi | AP 98 % | AP 82 %, SG 10 % | 1 / 1 |
| Seniorfokus | SG 99 % | SG 80 %, AP 13 % | 0 / 2 |
| Kommerciel | CP 97 % | CP 83 %, SG 10 % | 1 / 1 |
| Balanceret | CP 98 % | CP 86 % | 1 / 1 |

Fem af seks identiteter forekommer, stabilt (højst 2 skift). Der er to nye problemer, som er dokumenteret, men ikke rettet:
- **Ungdom og Talent lander begge på TF.** Med den højere Academy-kvote accepterer Ungdom-bot'en 4 Academy-tilbud pr. sæson, og TF-scoren mætter på 100 for begge. Forslag: TF-scoren bør måle **eksportandel** (solgte / (solgte + promoverede + frigivne)) frem for absolut antal. Så bliver en klub, der sælger 4 men promoverer 20, ikke TF. Ikke simuleret.
- **SG v2 belønner at ignorere ungdom.** Idle-kørsler (Senior og Talent) bliver SG, fordi lave ungdomsmagneter giver point. Forslag: SG kræver mindst 1 senior-titel inden for de seneste 10 sæsoner og Sporting Success ≥ 60. Ikke simuleret.
- Community Club optræder kun kortvarigt (Ungdom 25 t, seed 1 22 %). Goodwill fra Release (+maks. 10) var for svagt til at flytte noget.

---

## 4. Forklaring af +6–15 % sen indtjening

Præcisering: R1-tallet (+6–15 %) er **r1b mod 03-base, uden packs**. Det har intet med packs at gøre. Dekomponeringen er kørt for Balanceret og Ungdom (500–1.000 t, seed 0), base og r1b i samme lib:

| | Brutto/t | Tid i D1 / D2 / D3 | Brutto/t i D1 / D2 | Kampdag | Passiv | Salg | Præmie |
|---|---:|---|---|---:|---:|---:|---:|
| Balanceret base | 47,52 mio | 75,7 / 23,7 / 0,6 % | 51,13 / 36,53 mio | 98,5 % | 1,4 % | 0,0 % | 0,0 % |
| Balanceret r1b | 52,33 mio | 85,2 / 14,8 / 0 % | 54,64 / 39,05 mio | 98,5 % | 1,4 % | 0,1 % | 0,0 % |
| Ungdom base | 35,92 mio | 58,6 / 39,8 / 1,6 % | 40,88 / 29,21 mio | 98,3 % | 1,6 % | 0,0 % | 0,1 % |
| Ungdom r1b | 40,70 mio | 60,0 / 38,5 / 1,6 % | 46,12 / 32,96 mio | 98,3 % | 1,5 % | 0,1 % | 0,0 % |

| Forskel | i alt | mix-effekt (mere tid i bedre division) | sats-effekt (mere pr. time i samme division) | salg |
|---|---:|---:|---:|---:|
| Balanceret | +4,81 mio/t (+10,1 %) | 1,45 mio (30 %) | 3,36 mio (70 %) | 0,045 mio (0,9 %) |
| Ungdom | +4,78 mio/t (+13,3 %) | 0,16 mio (3 %) | 4,63 mio (97 %) | 0,039 mio (0,8 %) |

- **Salg, præmier, omdømmesponsor og packs forklarer under 1 %.** Omdømmets sponsor- og fan-effekter er slået fra i R1-pakken (R1-7), og ingen kørsel her har packs.
- Hovedparten er **højere kampdagsnetto i samme division**, dvs. billetter/mad/shop/TV fra flere fans og større tilskuertal. Det skyldes ikke flere titler: Balanceret r1b vandt **færre** senior-titler i vinduet (39 mod 57).
- **Det, der varierer sammen med gevinsten, er Academy-proppen:** base har spillere = kapacitet (185/185, 180/180) med 136–142 Academy-spillere fastlåst. r1b har fri kapacitet (195/200) og fyldte C/Y/T-hold, og reference-raten er +6,5 %/+10 % højere. Senior og Kommerciel mistede gevinsten i r2, da deres bots ikke frigiver. Med Release (r2rel) kommer en del af gevinsten tilbage.
- **Mekanismen inde i motoren er ikke isoleret.** Sandsynligvis frigør fri kapacitet pipelinen og bot'ens indkøb (stadion/fans) i stedet for at binde dem i fastlåste spillere. Det er en hypotese. Spørgsmålet skal afgøres i den rigtige motor, før tallet bruges i balancering.
- **Konsekvens:** Gevinsten er ikke inflation fra nye pengestrømme. Den er "dagens Academy-prop fjernet af spillerens egne valg". Den ligger over 03's acceptbånd (−3,6 til +3,9 %) og hæver reference-raten med 6–10 %, så **cash packs bliver tilsvarende større**. Det er beslutning R1b-6.

---

## 5. Integration i L1 `ls` (L2/L3, forsinker ikke L1)

- `ls.car` (Career) har allerede `dept` og `pathMask`. Tilføj `exit: 'promoted' | 'sold' | 'released'`, `fee`, `sellOn?: {due, p, value}`. Det er L2-felter med default `undefined`.
- `ls.acad`: `{ quota, seasonSaleCash, offers: [{pid, value, expires}] }` nulstilles ved sæsonslut. Ingen ændring i L1's sæsonloop, kun et hook efter `endYouthSeason`.
- Fokus-bonus: `ls.focus: number[]` (0–0,1 pr. afdeling) lægges til `teamStrength` i ungdomskampe. Ét tal pr. afdeling.
- Talent Network-cap og identitet ligger i omdømmeberegningen (R1's `ls.rep`-dimensioner), som allerede er L2.
- Alle nye kontanter (salg, sell-on) går gennem den eksisterende `act({type:'sell'})`-vej plus et eksplicit tillæg. Gem/indkøb beskyttes som i dag, og intet påvirker `cashShopReferenceRate`.

---

## 6. Risici og begrænsninger

- Én seed ved 1.000 t (seed 0) og 1–2 seeds ved 100 t. r2nocap og seed 2 blev droppet for at holde CPU-budgettet. Spredningen mellem seeds er stor (fx Kommerciel 25–100 t: 37,3 mio (seed 0) mod 46,9 mio (seed 1, 50–100 t)).
- Bots er grove. "Senior/Kommerciel bruger aldrig Release" er en bot-politik, ikke en spillerregel, og afgør meget af dominansbilledet.
- Walkovers er stadig høje i alle varianter (G7-reglen findes ikke i modellen).
- Prisgulv, eksportandel i TF-scoren, SG-gate og Senior-/Kommerciel-fokus er **ikke** simuleret med flere seeds (gulvet: 1 seed, 100 t; resten slet ikke).
- CPU: 53 kørsler, 77,7 proces-minutter vægur på en delt maskine (andre agenter kørte samtidig). Den reelle CPU-tid skønnes til 40–55 min, dvs. **over budgettet på ~40 min**. Hovedårsagen er, at 1.000 t-kørsler uden tvungen udstrømning tager ~3× længere (proppet Academy = flere spillere at simulere).

---

## 7. Beslutninger til ejeren

| # | Beslutning | Anbefaling | Alternativer |
|---|---|---|---|
| R1b-1 | **Graduation Day:** Promote/Sell/Release ved sæsonslut for Ready Academy-spillere. Lukkes skærmen, forbliver spilleren i Academy. | Ja | Valg når som helst i sæsonen (mere UI, samme økonomi) |
| R1b-2 | **Salgspris:** ref × [2,4,6,8] min × divFactor (0,25–1) × ±15 %, sell-on 65 % + 80 % senere (sandsynlighed via YD) | Ja (uændret fra R1) | Faste USD-priser (inflaterer ikke, men bliver ligegyldige sent) |
| R1b-3 | **Prisgulv** 1,5 × træningsomkostning (C/Y/T/A $10,5/$31,5/$81/$171) | Ja, foreløbig. Gentag med flere seeds før lås. | 1,0× (break-even) eller intet gulv (TF svag tidligt) |
| R1b-4 | **Sæsonloft** på salg = 40 min ref pr. sæson | Ja, som sikkerhedsnet (aldrig ramt) | Intet loft (identisk i simuleringen) |
| R1b-5 | **Release:** gratis, ingen penge, lille Community-goodwill (maks. +10 identitetsscore) | Ja | Lille fan-bonus (ny økonomisk kanal, frarådes) |
| R1b-6 | **Accepter +8–14 % sen indtjening og +6–10 % større cash packs** for spillere, der rydder Academy (via Release/Sell/Promote) | Ja. Det er dagens prop, der fjernes, ikke en ny pengestrøm. Verificér i den rigtige motor. | Kompensér ved at nedskalere kampdagsindtægten (frarådes uden motor-test) |
| R1b-7 | **Nudges:** "Wants a move" efter 2 Ready-sæsoner, udløbende tilbud, kapacitetstal | Ja | Moral-straf (frarådes, føles som tvang) |
| R1b-8 | **Fokus-bonus** (opmærksomhedsbudget +0,20 holdstyrke fordelt på valgte afdelinger, maks. +0,10 pr. afdeling) og **Talent Network-cap** 250 | Ja. Fokus er det håndtag, der virker. Capen er et værn. | Kun cap (virker ikke alene) |
| R1b-9 | **Senior/Kommerciel stadig domineret ved 1.000 t:** (a) Senior-/Kommerciel-fokusplads i opmærksomhedsbudgettet (kræver senior alignment-godkendelse), (b) Kommerciel defineres som "lav opmærksomhed", (c) acceptér | (a), med ny simulering før lås | (b) eller (c) |
| R1b-10 | **Sporting Giant v2** som almindelig specialisering + gate (≥ 1 senior-titel i 10 sæsoner, SS ≥ 60) | Ja. Gaten skal simuleres. | Behold SG som reserve (sjælden) |
| R1b-11 | **TF-score efter eksportandel** i stedet for absolut antal salg (adskiller Ungdom fra Talent) | Ja, skal simuleres | Behold (Ungdom og Talent deler TF) |
| R1b-12 | Valgfri "auto-sell surplus" som opt-in, default fra | Senere / ikke nødvendigt | Ingen automatik overhovedet |

---

## 8. Filer og kommandoer

**Nye filer** (ingen eksisterende filer ændret):
- `CLAUDE_REVIEW/league-system/research/R1b-academy-valg-og-identiteter.md` (denne rapport)
- `CLAUDE_REVIEW/league-system/simulations/research-r2-youth.ts`: kopi af 03's ungdomslag med fokus-bonus (`BONUS`)
- `CLAUDE_REVIEW/league-system/simulations/research-r2-lib.ts`: R2-laget (Academy-kvote, sæsonloft, idle, Release, goodwill, Talent Network-cap, fokus, SG v2, prisgulv, `allRelease`, udviklingsomkostninger, indtjeningsdekomponering). Varianter: `r2`, `r2nolever`, `r2noatt`, `r2nocap`, `r2nosale`, `r2idle`, `r2nocapsale`, `r2floor`, `r2rel`.
- `CLAUDE_REVIEW/league-system/simulations/research-r2-run.ts`, `research-r2-report.ts`, `research-r2-run-all.sh`
- `CLAUDE_REVIEW/league-system/simulations/research-out/r2-*.json` (53 kørsler) og `research-out/tables-r2.md`

**Kommandoer** (fra repo-rod, bundles kun i `/var/tmp/fci-research`):
```
bash CLAUDE_REVIEW/league-system/simulations/research-r2-run-all.sh      # bundler run2.cjs og kører batchen (xargs -P 3)
node /var/tmp/fci-research/run2.cjs <strategy> <variant> <seed> <hours> [none|hourly]
artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/simulations/research-r2-report.ts --bundle --platform=node --format=cjs --outfile=/var/tmp/fci-research/report2.cjs
node /var/tmp/fci-research/report2.cjs > CLAUDE_REVIEW/league-system/simulations/research-out/tables-r2.md
```
