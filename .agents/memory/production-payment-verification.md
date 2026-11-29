---
name: Verifikation af betalingsserver i produktion
description: Skeln mellem publiceret hovedapp, opgavegren og ufuldstændige konfigurationsmetadata.
---

Vurder den publicerede betalingsserver ud fra dens egen status, direkte HTTP-kald og tidsafgrænsede produktionslogs. Manglende secret- eller Authorization-metadata i en opgavegren er ikke bevis for, at de mangler i den kørende hovedapp.

**Why:** Brugeren havde konfigureret hemmelighed og webhook korrekt i produktion, mens opgavegrenens metadata gav indtryk af det modsatte. Hovedappen havde samtidig fået et nyere betalingsflow.

**How to apply:** Sammenhold den publicerede hovedapps kilde med runtime-adfærd, før en ældre opgavegren foreslås indflettet. Et TEST-event med HTTP 200 bekræfter forbindelsen, ikke at et køb er krediteret én gang; hold disse kontroller adskilt.

Kontrollér hele slutdiffen mod den seneste hovedkode efter afstemning af en gammel opgavegren, ikke kun konfliktmarkeringerne.

**Why:** Gamle betalingscommits kunne genindføre en forældet, ikke-konfliktramt nøgleprioritering, mens nyere hovedprojektarbejde fortsatte parallelt. Opgaveafslutning genafspiller commits; rettelser gemt alene i lokale mergecommits kan falde ud.

**How to apply:** Bevar en entydig afsluttende ændring oven på den aktuelle hovedkode. Kontrollér især også automatisk sammenflettede filer, eksisterende produkt-ID'er, gemmeformater og nye samtidige funktioner.
