# Designteam – brief (ejerens bestilling 4. dec 2026)

**Branch:** `claude/design-team` (oprettet fra `390eac2` = RC 1.2.0). Kun designmateriale under `CLAUDE_REVIEW/design/`. Ingen ændringer i produktionskode, ingen merges, ingen builds. Arbejdet må ikke forsinke Build A eller de økonomiske simuleringer (CPU-tunge kørsler med `nice -n 19`).

## Ejerens mål
Spillet skal fremstå som et **professionelt, gennemarbejdet og internationalt mobilspil** – ikke som en hjemmeside pakket ind i en app eller generiske AI-designede skærme. **Bevar det, der allerede fungerer visuelt; ingen redesign for redesignets skyld.** Leverancen er **konkrete visuelle prototyper og før/efter-sammenligninger** – en skriftlig rapport alene er ikke nok.

## Emner
Visuel identitet og genkendelighed · farver, typografi, ikoner, grafisk sammenhæng · hjemmeskærm og navigation · visuel udvikling af stadion og faciliteter · ungdomsafdelinger og seniorhold · spillerkort, alder, potentiale, karrierehistorik · transfermarked · kampoplevelse · pokalturnering · trofæer, rekorder, klublegender · animationer og visuelle belønninger · førstegangsoplevelse · butik og præsentation af køb · mobilvenlighed, læsbarhed, unødvendig scrolling.

## Organisering
| Fase | Rolle | Leverance |
|---|---|---|
| 0 | Baseline | Rigtige "før"-skærmbilleder af alle skærme og tilstande, målinger (scroll, tekststørrelser, trykflader), eksisterende visuelt arbejde samlet (`00-baseline/`) |
| 1 (parallelt) | S1 Identitet og designsystem | Farver, typografi, ikoner, komponenter, logo/klubmærke; før/efter på tværs af skærme |
| 1 | S2 Hjem, navigation, førstegang, læsbarhed | Hjemmeskærm, faneblade, onboarding, scroll-reduktion |
| 1 | S3 Trup og spillere | Ungdomsafdelinger, seniorhold, spillerkort (alder, potentiale, position, karriere), transfermarked, overgangsgruppe |
| 1 | S4 Stadion, kamp, pokal, historie og belønninger | Stadion/faciliteter (bygger på A+C/grounds V2), kampoplevelse, pokal, trofæer/rekorder/legender, animationer, butikspræsentation |
| 2 | Uafhængig designkritiker | Kvalitetssikring af alle forslag mod ejerens principper; godkend / ret / afvis pr. forslag |
| 3 | Samling | Én visuel oversigt (før/efter-galleri) til ejerens vurdering |

## Faste rammer for alle forslag
- Følger ejerens godkendte beslutninger (`fci-nextgen` → `CLAUDE_REVIEW/next-gen/BESLUTNINGSLOG.md`) og principper: nemt at spille, svært at optimere; ingen tung Football Manager-stil; ingen manuel taktik/opstilling.
- Butik: kun præsentation. Ingen ændring af produkter, priser, RevenueCat/AdMob eller annoncefrekvens; ingen manipulerende mønstre (falsk knaphed, nedtællinger, skjulte priser).
- Spillets UI forbliver engelsk; tilgængelighed (kontrast ≥ 4,5:1, trykflader ≥ 44 pt, Dynamic Type, Reducer bevægelse).
- Alt markeres som prototype; ingen påstand om, at noget er testet på iPhone, hvis det ikke er.

## Tillæg (ejeren, 4. dec 2026): Club History som særlig identitet
Klubhistorikken kan blive en af spillets særlige identiteter og skal tænkes ind i det samlede visuelle design. Foreløbigt designforslag (ikke implementering): en samlet **Club History**-sektion med **Trophy Room, Hall of Legends, Club Records, Season Archive, Former Players**, inkl. **Farewell Season og afskedskort** (positiv, følelsesladet milepæl – ikke en straf), og ejerens mulighed for selv at optage kvalificerede spillere i Hall of Legends.
Grundlag (branch `claude/next-gen-design`, worktree `/home/user/fci-nextgen`): `CLAUDE_REVIEW/next-gen/plan/08-klubhistorik-eksisterende-data.md` (hvad data kan bære i dag), `plan/09-klubhistorik-uddybning.md` (under udarbejdelse: legendekriterier, fuld historik, målfordeling efter position), eksisterende prototyper i `plan/prototypes/` (Klubbog, Legendernes mur, Sæsonkort, Rekorder). Designet skal vise tomme tilstande for nye klubber og vækst over 10 min / 10 t / 100 t / 1000 t. Ansvar: S4 (historie og belønninger) med S3 (spillerkort/karriere).
