# Master Game Design & Development Specification – mappe

Football Club Inc.'s autoritative specifikation ("Football Club Inc. – Master Game Design & Development Specification") godkendes i to dele (BESLUTNINGSLOG, "Plan/12c godkendt" og "Plan/12d godkendt", 5.12.2026).

| Fil | Indhold | Status |
|---|---|---|
| `MASTER-del-A.md` | Teknisk fundament, savearkitektur og migration (rammeværk), navigation og designsystem, brugeroplevelse, eksisterende funktioner og nødvendige rettelser, testapp, TF1–TF5, arbejdsmodel | Udkast A-0.1, afventer ejer |
| `MASTER-del-B.md` (kommer) | Nye mekanikker, økonomi, alder og generationsskifte, talentudvikling, transfers, dynasti, pokal, stadionudvikling, købsværdi | Ikke skrevet |

## Regler for opdelingen

- Del A må implementeres, når ejeren har godkendt del A **og** givet særskilt implementeringsgodkendelse. Del B kan færdiggøres sideløbende.
- Del A indeholder ingen økonomiske værdier eller mekanikregler, der kalibreres i del B. Del B udfylder kun de grænseflader, del A definerer (konfigurationstabellen og udbyderfunktionerne i del A §3, registrene for kalender og konsekvenser).
- Del B må ikke ændre godkendte del A-krav. Er en ændring nødvendig, sker det som en ny version af del A med ejergodkendelse.

## Versionering

- Version `A-<major>.<minor>`: minor ved præciseringer, major ved ændrede eller udgåede krav efter godkendelse.
- Krav-ID'er (`A-<område>-<nr>`) ændres aldrig; udgåede krav markeres "udgået".
- Ved godkendelse noteres dato og version i `BESLUTNINGSLOG.md`, og dokumentets status ændres til "Godkendt <dato>".
- Godkendelsespakker henviser til krav-ID'er, så hver ændring kan spores til specifikationen.
