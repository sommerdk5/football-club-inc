# 03 – Vurderingsmodel (til ejerens valg af retning)

Hver retning (A, B, C) scores 1–5 på hvert kriterium. Vægtet total = Σ(score × vægt) / 5, maks. 100. Scoren skal begrundes med henvisning til konkrete skærmbilleder/målinger fra retningens branch. "Ikke vist" giver 1.

| # | Kriterium | Vægt | 1 = | 3 = | 5 = | Hvordan måles det |
|---|---|---:|---|---|---|---|
| 1 | **Grafisk kvalitet og "levende verden"** | 20 | Diagram/dashboard | Pæn, men statisk | Detaljeret, sammenhængende stil, tydeligt liv (figurer, trafik, vind) | Skærmbilleder af alle fire trin + kort video/GIF hvis muligt |
| 2 | **Læsbarhed på telefon** (390 × 844 pt) | 15 | Bygninger kan ikke skelnes. Tekst for lille | Hovedbygninger kan genkendes | Alle tapbare bygninger kan identificeres på 1 sek. i hjemmevisning. Tekst ≥ 11 pt | Skærmbillede i 100 %, "squint test", 5 tap-mål ≥ 44 pt |
| 3 | **Følelse af progression** (de fire trin) | 15 | Trin ligner hinanden | Forskel i bygninger | Fire tydeligt forskellige verdener (terræn, omgivelser, trafik, prestige). Man kan gætte trinnet fra et thumbnail | Fire hjemmevisninger side om side |
| 4 | **Brand/farvefleksibilitet** | 10 | Ser forkert ud med mange farvesæt | Virker med de fleste | Virker med alle 10 kit-farver inkl. hvid/sort som primær. Crest/navn tydelig | Mindst 3 farvesæt renderet |
| 5 | **Identitetsforskel** (TF/AP/CC/CP/SG) | 5 | Ikke vist | 1–2 identiteter med detaljer | Alle fem har en signatur, der ses fra hjemmevisning | Dev-vælger, 5 skærmbilleder |
| 6 | **Mobil ydelse / risiko** | 15 | Realtids-3D eller > 2.000 animerede elementer | Plausibel med optimering | Matcher anbefalet stak (Skia + atlas). Budgetter i `02` overholdes på papiret. Klar plan for iPhone-test | Arkitekturgennemgang + evt. web-profilering |
| 7 | **Udviklingstid** | 10 | > 12 uger | 6–8 uger | ≤ 4 uger til 1.2-MVP | Retningens egen estimering, krydstjekket |
| 8 | **Vedligehold** | 5 | Hver ny bygning kræver kunstner + kode | Middel | Nye bygninger/trin tilføjes via data + skabelon/pipeline | Antal filer/trin pr. ny bygning |
| 9 | **Omkostning (kunst, evt. betalt senere)** | 5 | > 100.000 kr. i betalt kunst nødvendig | Kan klares gratis, men betalt anbefales | 0 kr. nødvendigt. Betalt er en valgfri forbedring | Estimat (kun overslag, intet købes) |

**Licensfilter (skal bestås, ingen point):** Alle assets er egne, CC0 eller tydeligt licenseret med gemt kilde-URL og licenstekst. Intet kopieret fra eksisterende spil. AI-genereret kunst dokumenteres med værktøj, dato og prompt og efterbehandles af et menneske (se `06`). Fejler en retning filteret, kan den ikke vælges uden udskiftning af de pågældende assets.

**Distinkthed vs. konkurrenter (kvalitativ note, ingen point):** Genren (mobile idle/tycoon-byggespil) bruger typisk lys isometrisk 2.5D, mættede farver, bløde skygger, et "diorama på en ø"-greb, flydende indtægtsikoner og konstant mikrobevægelse. Det giver genkendelighed, men også ensartethed. Fodbold-tycoons har ofte stadion i centrum. Hver retning skal angive, hvad der gør *dens* look genkendeligt (fx klubfarve-drevet palet, dag/aften-kampdag, by der vokser i baggrunden), uden at efterligne et konkret spils udseende eller assets.

**Beslutningsregel:** Højeste vægtede total vinder, medmindre den har score 1 i *mobil ydelse* eller *læsbarhed*. I så fald vælges nummer to, eller retningen skal revideres. Ved under 5 points forskel vælges den billigste/hurtigste.
