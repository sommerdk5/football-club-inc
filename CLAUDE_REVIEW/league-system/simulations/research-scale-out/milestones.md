# R3 – Ø1-milepæle: beskyttelse mod gentagen udbetaling (prototype-test)

Ledger "claimed" = forslaget: engangs-id'er `ls.<id>` i det eksisterende `g.claimed` (uden for `ls`), klubniveau, claim og kontanter i samme tilstandsovergang.
"inLs" = naiv: ledger inde i `ls`. "perTeam" = naiv: nøgle pr. holdplads/oprettelse. Maks. tilladt pr. klub: $60.

| Scenarie | Ledger | Kampdage | Udbetalt | OK (≤ $60, F = $0) |
|---|---|---:|---:|---|
| A normal spil (4 afdelinger, 25 t) | claimed | 300 | $60 | ja |
| B opløs/genopret hold hver 2. kampdag (25 t) | claimed | 300 | $60 | ja |
| C genindlæsning + gentaget claim hver kampdag | claimed | 300 | $60 | ja |
| D ls defekt og geninitialiseret hver 50. kampdag | claimed | 300 | $60 | ja |
| E afmelding/genregistrering hver 2. sæson | claimed | 300 | $60 | ja |
| A normal spil (4 afdelinger, 25 t) | inLs | 300 | $60 | ja |
| B opløs/genopret hold hver 2. kampdag (25 t) | inLs | 300 | $60 | ja |
| C genindlæsning + gentaget claim hver kampdag | inLs | 300 | $60 | ja |
| D ls defekt og geninitialiseret hver 50. kampdag | inLs | 300 | $360 | **nej** |
| E afmelding/genregistrering hver 2. sæson | inLs | 300 | $60 | ja |
| A normal spil (4 afdelinger, 25 t) | perTeam | 300 | $160 | **nej** |
| B opløs/genopret hold hver 2. kampdag (25 t) | perTeam | 300 | $240 | **nej** |
| C genindlæsning + gentaget claim hver kampdag | perTeam | 300 | $160 | **nej** |
| D ls defekt og geninitialiseret hver 50. kampdag | perTeam | 300 | $160 | **nej** |
| E afmelding/genregistrering hver 2. sæson | perTeam | 300 | $160 | **nej** |
| F migreret save (100 t før ligaen): badges, ingen kontanter | claimed | 300 | $0 | ja |
| F2 ældre build: g.claimed er stadig gyldig (ja) | claimed | 0 | $0 | ja |

Forslaget ("claimed") holder i alle scenarier: **ja**.

