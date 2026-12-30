# 54 · Designrunde: manager-modellen (3.0)

Dato: 30.12.2026. Bygger på fil 53 og dine svar:
- figuren går rundt;
- en station uden ansat står helt stille;
- prototypen må komme i TestFlight.

Status: **forslag, AFVENTER EJER**. Der er ingen spilkode endnu. Tallene er startværdier til prototypen, ikke endelige.

## 1. Hvad jeg målte i spillet i dag

Jeg kørte spillets egen motor (2.0.2 med den nye løn) med en "engageret spiller", der spiller i 60 timer.

**Pengene kommer næsten kun fra kampdagene:**

| Spilletid | Division | Løbende indtægt pr. min (kontingent, sponsor, SoMe) | Kampdag netto pr. min (billetter, mad, merch) | Spillerløn pr. min |
|---|---|---|---|---|
| Sæson 5 | 17 | 89 | 116 | 35 |
| Sæson 15 | 12 | 188 | 2.761 | 185 |
| Sæson 30 | 2 | 1.096 | 134.541 | 552 |

Det har to konsekvenser:

1. **Boderne og billetlugerne er der, hvor pengene er.** Det gør manager-modellen stærk: at bemande en bod er en rigtig beslutning.
2. **Rettelse til det, jeg skrev om 2.0.2-lønnen.** Jeg skrev, at lønnen ender på omkring halvdelen af indtægten. Det gælder kun den løbende indtægt. Regnet med kampdagene er lønnen en lille del sent i spillet (under 1 %).
   - Lønnen virker mest midt i spillet. Med den nye løn er man i division 7 efter 20 sæsoner mod division 4 før, og begge når division 2 omkring sæson 30.
   - Pengene kan altså stadig ikke rigtig falde sent i spillet. Det kræver manager-modellen.

**Den store udgift i dag er træning:** sent i spillet bruges op til 110.000 $/min på at træne spillere. I 3.0 skal opgradering af trænere overtage den rolle.

## 2. Stationerne

Manageren (figuren) tæller som **én medarbejder** der, hvor figuren står, men kun mens appen er åben. Ellers arbejder kun ansatte.

| Station | Låses op | Uden ansat | Ansat | Pris (× divisionens pengeniveau) |
|---|---|---|---|---|
| Træningsbane pr. afdeling (Children → Senior) | Når afdelingen åbner | Ingen træning | Træner | Første træner 32. Opgradering ×1,30 pr. niveau. Løn 0,05 × niveau^1,5 pr. min |
| Billetluge: hovedindgang + én pr. tribune og VIP | Med tribunen | Tribunens billetter sælges ikke | Billetsælger | Ansættelse 40, provision 20 % af salget |
| Madboder: vand, sodavand, lemonade, hotdog, burger | Med madboden | Varen sælges ikke (lageret bliver liggende) | Sælger | Ansættelse 40, provision 20 % |
| Merchandise-boder: tørklæder, kasketter, trøjer | Med fanshoppen | Varen sælges ikke | Sælger | Ansættelse 40, provision 20 % |
| Senere: spejder, banemester, sponsor-/SoMe-kontor | – | – | – | Kommer efter prototypen |

Sælgere får **provision** i stedet for fast løn. Så kan en bemandet bod aldrig give underskud, og udgiften vokser med klubben. Trænere får **fast løn**, og det er dér, man kan ansætte sig i minus.

## 3. Træning og talent

- **Ingen betaling pr. spillerniveau.** Træneren giver hver spiller træningspoint hvert minut. En niveau-1-træner giver 1 point i minuttet, og hvert trænerniveau giver ×1,40.
- **Et niveau koster 2 × dagens dollarpris i træningspoint.** Samme kurve som i dag, så fremgangen er sammenlignelig.
- **Talent** (stjerner) ganger træningen:

  | Stjerner | Træningsfaktor | Andel af spillerne |
  |---|---|---|
  | 1★ | 0,6 | 20 % |
  | 2★ | 0,8 | 30 % |
  | 3★ | 1,0 | 30 % |
  | 4★ | 1,3 | 15 % |
  | 5★ | 1,7 | 5 % |

- **Seniortruppen har plads til 16.** Er der flere, skal man sælge eller løslade. Det er sorteringen.

## 4. Hvad simuleringen viser

Jeg simulerede modellen oven på spillets rigtige motor, med de startværdier der står ovenfor.

| | I dag (2.0.2) | Model |
|---|---|---|
| Fuldt seniorhold | ca. 4 t | ca. 1¼ t |
| Division efter 8 t | 16 | 15 |
| Division efter 16 t | 11 | 9 |
| Division efter 32 t | 2 | 3 |
| Division efter 60 t | 1 | 2 |

Fremgangen ligner altså dagens, bortset fra at seniorholdet bliver fuldt langt hurtigere (se punkt 4 nedenfor).

**Fire ting skal løses i designet, før prototypen bygges:**

1. **Figuren betyder for lidt efter de første minutter.** I simuleringen tjener man næsten det samme med og uden manager, fordi det hurtigt kan betale sig at ansætte. Forslag, så figuren altid har noget at lave:
   - **"Hjælp til":** står figuren ved en bemandet station, kører den ×2. Tryk for at holde det i gang.
   - **Opgaver, kun manageren kan:** genbestille lager, ringe til sponsorer (giver penge med det samme) og give en kampdagstale (flere fans den næste kamp).
   - Ansættelserne er sat 4 gange dyrere end i første udkast, så starten med manuelt arbejde varer lidt længere.
2. **Fast trænerløn plus automatisk træning kan løbe løbsk.** Spillerne stiger af sig selv, og lønnen (niveau²) følger med.
   - Uden loft over truppen og et lønloft på træneropgraderingerne gik klubben i minus i simuleringen.
   - Løsning: trup på maks 16 seniorer. Opgraderingsknappen viser "løn efter opgradering".
   - Offline-reglen fra i dag gælder også trænerløn: offline kan kassen aldrig gå under 0.
3. **Pengene hober sig stadig op sent i spillet** (ca. 0,9 mio. efter 32 t og 6,6 mio. efter 60 t). Der skal flere ting at bruge penge på sent, f.eks. niveauer på boderne (flere salg pr. kamp) og opgradering af sælgere. Det justeres i prototypen.
4. **Talent giver ingen fordel, hvis man ikke sorterer efter det.** Stjernerne skal være synlige, og der skal vises "forventet niveau om en sæson", så det er tydeligt, hvem man skal beholde.

Desuden når modellen et fuldt seniorhold på ca. 1¼ time mod ca. 4 timer i dag. Starten skal derfor gøres lidt langsommere.

## 5. Eksisterende klubber

Det er uændret fra fil 53:
- alle stationer, klubben har, får automatisk en ansat;
- trænernes niveau sættes ud fra spillernes niveau i dag;
- løn og provision indfases over 3 sæsoner, ligesom den nye spillerløn;
- ingen mister penge, spillere, trofæer eller køb.

## 6. Prototype (TestFlight 3.0.0 (1))

**Anbefaling:** prototypen skal dække både starten og boderne, så du kan mærke begge dele:
1. **Children-træningsbanen.** Figuren træner selv, og så ansætter du den første træner. Det er det første, en ny spiller møder.
2. **3 merchandise-boder** (tørklæder, kasketter, trøjer) med én sælger og "hjælp til".
3. **Figuren går rundt** på det klubkort, der findes i forvejen.
4. **En testknap**, der springer frem til, at stadion og fanshop er bygget, så du kan prøve boderne med det samme.

Prototypen bygges på sin egen gren bag et flag og kommer kun i TestFlight. Version 2.0.x i App Store er ikke berørt.

Tegninger af figur og boder er endnu ikke lavet. Jeg starter med enkle figurer i spillets stil og viser dig skærmbilleder, før der bygges.

## 7. Spørgsmål til dig
1. Er det i orden, at sælgere får **20 % provision** i stedet for fast løn, så kun trænere kan give underskud?
2. Skal prototypen være **Children-træning + 3 merchandise-boder** (min anbefaling) eller kun de 3 boder?
3. Er **"hjælp til" (×2) og manager-opgaver** (lager, sponsoropkald, kampdagstale) den rigtige vej, så figuren altid har noget at lave?

Simuleringen kan køres igen: `CLAUDE_REVIEW/launch/sim-54/`.
