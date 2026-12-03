# Ejerens brief – Klubbens samlede ligasystem (modtaget 3. december 2026)

Denne fil gengiver ejerens opgave, så alle specialister arbejder ud fra samme krav.

## 1. Vision
Spilleren skal bygge en hel fodboldklub. Alle afdelinger får eget sportsligt liv: ambitioner, resultater, ligaer, op- og nedrykning og historik.

Grundprincipperne bevares:
- Nemt at spille. Svært at optimere.
- Kompleksitet bagved. Simplicitet foran.
- Man skal bygge en klub, der har råd til at vinde ligaen.
- Køb giver forspring, men garanterer ikke succes.
- Der er altid noget meningsfuldt at gøre.

## 2. Ligasystemer (foreløbige divisionstal skal simuleres og vurderes)
| Afdeling | Liga | Divisioner |
|---|---|---|
| Children | Local League | 5 |
| Youth | Youth League | 10 |
| Talent | Talent League | 10 |
| Academy | Academy League | 10 |
| Senior | Professional League | 20 |

Alle ligaer skal have stillinger, kampprogram, resultater, point, målscore, op- og nedrykning, sæsonafslutning, mesterskaber, trofæer, historik, rekorder og fiktive modstandere. Modstandernes styrke skal afspejle afdeling og division. Oprykning hver sæson må ikke være en selvfølge.

## 3. Flere hold pr. afdeling
Det eksisterende system for automatisk oprettelse af hold bevares og integreres med ligaerne. Eksempel: Children A div 2, Children B div 4. Hvert hold har sin egen udvikling og historik. Nye hold starter i laveste division. Undersøg, hvordan flere hold fra samme klub kan være i samme division uden problemer med kampafvikling, manipulation eller unødig kompleksitet. Kapacitetsreglerne for spillere, trænere, baner og udstyr bevares.

## 4. Fodbold fra begyndelsen
Første kamp skal komme inden for cirka 5 minutters aktiv spilletid. Children-holdet med 5 spillere skal kunne spille uden store investeringer. Undersøg kampformater og minimumskrav pr. afdeling. Den første halve time skal have flere sportslige oplevelser og milepæle.

## 5. Fælles kampdage
Alle aktive hold spiller på en fælles automatisk kampdag ("MATCHDAY 8" med en samlet resultatliste). Der skal ikke være individuelle kampure. Spilleren skal hurtigt kunne overskue kampdagen og klikke ind på det enkelte hold. Princippet om aktive kampdage og offline-indtjening bevares. Ændringer i offline-kampafvikling kræver særskilt godkendelse.

## 6. UX/UI
- Næste kampdag med nedtælling, samlet kampdagsoversigt og seneste resultater.
- Stillinger, afdelingsfiltre, holdoversigter, formkurver, sæsonhistorik og trofæer.
- W/D/L-markeringer og markering af op- og nedrykningspladser.
- Undgå unødige menuer, popups og lange lister.
- Bevar den visuelle identitet, det engelske sprog og den mobilvenlige brugerflade.

## 7. Strategiske dilemmaer
Eksempel: Youth A fører med to kampe tilbage, og den bedste spiller er klar til Talent. Spilleren kan beholde ham for at sikre mesterskabet, rykke ham op for at styrke Talent eller sælge ham for at finansiere klubben. Der skal være reelle fordele og ulemper ved hvert valg. Spillerudvikling, trænerkvalitet, holdstyrke, faciliteter og udstyr skal påvirke resultaterne på en gennemskuelig og balanceret måde. Der skal ikke være manuel holdopstilling eller taktik.

## 8. Økonomi og belønninger
Ligaerne må ikke forværre de kendte balanceproblemer. Senior forbliver den kommercielle motor. Øvrige afdelinger belønner primært med trofæer, sportslig succes, omdømme, milepæle, rekorder, rekrutteringsmuligheder og adgang til turneringer. Små, nøje balancerede pengebeløb er en mulighed, men ingen store præmiepenge i ungdomsligaerne. Undersøg risikoen for, at spilleren opretter mange hold for at tjene penge.

Simulér seks strategier: børne- og ungdomsfokus, talentfabrik, eliteakademi, seniorfokus, kommerciel klub og balanceret klub. Strategierne skal give forskellige veje til succes.

## 9. Historiebog (fundament)
Kampe, W/D/L, mesterskaber, op- og nedrykninger, største sejre, længste stimer, mest succesfulde hold, topscorere, spillere udviklet fra Children til Senior, legender, Hall of Fame, trofæskab og historiske sæsoner. En spiller skal kunne følges fra Children til største senior gennem tiden, så spiller- og hold-id'er skal være stabile. Lagringen skal være effektiv, så tusinder af spilletimer ikke giver langsom indlæsning eller store saves.

## 10. Fremtidige turneringer (kun langsigtet plan)
Lokale børneturneringer, ungdomspokaler, talentturneringer, akademimesterskaber, nationale pokaler, internationale og kontinentale turneringer og VM for klubhold. De skal give mål efter Division 1.

## 11. Reklamer og køb
- Ingen flere reklamer som følge af flere kampe, ingen reklame efter ungdomskampe og ingen reklame mellem resultaterne på en kampdag.
- Bevar reklamepolitik, beskyttelse af købssituationer, Remove Ads, RevenueCat og AdMob.
- Køb må ikke garantere sportslig succes.
- Undersøg reklameoplevelsen før seniorholdet er etableret, men ændr ingen frekvens uden godkendelse.

## 12. Gemte spil
Alle saves skal virke. Spillere, hold, seniorens ligaplacering, økonomi, faciliteter, køb, rettigheder og historik bevares. Migrationen skal være sikker, reproducerbar og idempotent, uden dubletter eller datatab.

## 13. Analyse og simuleringer
Teamet dækker spildesign, progression, økonomi, kampmotor, UX/UI, langtidsholdbarhed, performance, datamigration, monetisering og QA.

Simulér efter 5, 15 og 30 minutter, 1, 5, 10, 25, 50, 100, 500 og 1.000 timer, for både aktive og sporadiske spillere. Vurdér, om ligasystemet forbedrer den første time, skaber variation mellem strategier og giver ambitioner efter mange timer.

## 14. Proces
Implementeringsplanen skal dække:
- divisioner, hold pr. liga, kampformater og sæsonlængder
- op- og nedrykning, modstandsstyrke og holdstyrke
- belønninger og økonomiske konsekvenser
- UI, migration, performancekrav og teststrategi

Spilmekaniske og økonomiske beslutninger fremlægges til godkendelse før den fulde implementering. Eksisterende PR'er må ikke overskrives eller merges.

## 15. Regler
- Kun sommerdk5/football-club-inc. Separate branches og PR'er. Ingen merge til main uden godkendelse.
- Ingen publicering og ingen ændringer i produktionsdatabasen.
- Ingen betalinger eller live-reklamer og ingen økonomisk bindende handlinger.
- Bevar funktioner og køb, og dokumentér alt.
- Brug isolerede testmiljøer, og angiv præcist, hvilke tests der er kørt.

## Tillæg fra ejeren (3. december 2026)
- **Kampformater:**
  - Children spiller 5 mod 5.
  - Youth spiller 8 mod 8.
  - Talent, Academy og Senior spiller 11 mod 11.
- **Afbud:** Et hold uden nok spillere til formatet taber kampen på walkover. Kampen springes ikke over.
- **Afdelingssider:** Hver afdeling skal føles som sin egen enhed, og afdelingens stillinger skal kunne ses direkte på dens egen side (fx Youth-siden).
