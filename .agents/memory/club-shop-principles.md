---
name: Club Empire cash shop principles
description: User-defined limits for paid club cash and rewarded ads
---

For Club Empire skal køb kun give et beskedent tidsmæssigt forspring, aldrig sportslig succes. Alle sportsmål og faciliteter skal fortsat kunne opnås gratis. Køb skal være frivillige uden tilfældige betalte belønninger, købspres eller obligatoriske abonnementer.

Club Empire skal være en mobilapp, ikke en browserudgave.

Internationale priser skal vises direkte fra StoreKit i brugerens lokale valuta uden krav om DKK. De danske priser er katalogvalg for Danmark, ikke en begrænsning af andre butikkers valuta.

**Why:** Brugeren krævede lokal StoreKit-valuta uden DKK-krav.

**How to apply:** Brug butikkens uændrede lokaliserede prisstreng i både oversigten og købsbekræftelsen. Manglende pris skal blokere køb; en anden valuta må ikke blokere dem.

De godkendte cash rewards følger 12/30/70/150/340 minutter af klubbens netto driftsindtægt. Brug en lokal median af aktive, ét-minuts indkomstmålinger fra den seneste aktive time, med et gulv på $4.45 pr. minut. Udelad engangsindtægter fra kampdage og sæsoner. Udjævningen dæmper kortvarige udsving, men kan ikke beskytte mod redigerede lokale saves.

**Why:** Brugeren skrev: “Enig er forspring. Ikke succes.”, krævede gratis sportslige mål og faciliteter, og præciserede: “Den skal ikke være i browser kun app”.

**How to apply:** Hold produktet og dets nye funktioner i mobilappen. Vurder mængden og tilgængeligheden af betalte spilpenge og belønningsannoncer mod disse grænser, før pengebutikken ændres.

**Why:** Brugeren godkendte den justerede 12/30/70/150/340-minutters ladder og lokal glatning frem for en serverbaseret indkomstmåling.

**How to apply:** Bevar denne ladder og minimumsindtægt ved ændringer af reward-beregningen. Vær tydelig om, at lokal glatning ikke forhindrer bevidst redigering af save-data.

Empire Investment koster 179 DKK, ikke 169 DKK. Alle fem Apple-consumables er oprettet af ejeren.

**Why:** Brugeren bekræftede oprettelsen og valgte 179 DKK for Empire.

**How to apply:** Bevar de eksisterende Apple- og RevenueCat-identifikatorer. Hent den viste pris fra butikken; ændr ikke automatisk belønningens godkendte 340 minutter.
