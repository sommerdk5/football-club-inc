# 13 – Beslutninger, runde 5: L1-afslutning, L2 og 1.2

**Rolle:** teamleder · **Dato:** 3. december 2026.

**Grundlag:**
- `research/R3b-d-hold-overtager-c.md`
- `research/R1b-academy-valg-og-identiteter.md`
- `research/R2b-season-challenge.md`
- `research/R2c-spillerhistorik-og-legender.md`
- QA: `CLAUDE_REVIEW/test-results/l1-qa.md` på branch `claude/l1-qa-candidate`

Teamleder og specialist anbefaler det samme i alle punkter, medmindre andet står.

---

## Del 1 – L1-afslutning (bør afgøres nu)

| # | Beslutning | Anbefaling | Begrundelse (målt) |
|---|---|---|---|
| L1 | Kan et D-hold overtage C's plads? | **Ja, via Ladder Playoff.** Den bedste Development-gruppevinder spiller én kamp mod klubbens lavest placerede ligahold. Vinderen overtager pladsen | Byt efter styrke og fri adgang gav 0 byt, fordi de bedste spillere altid går til ligaholdene (A4). Playoff: D vinder 46 %, 0–21 byt pr. 100 t |
| L2 | Karantæne efter nedrykning til Development | **2 sæsoner** | Højst 9 skift pr. hold pr. 100 t mod 15 uden karantæne |
| L3 | Hvem får pladsen ved loftet i Division 1 | **Oprykkeren går forud, medmindre søsterholdet sluttede i top 3** | "Oprykkeren altid": 63 % af byttene byttes tilbage efter 1.000 t. Intern playoff er et rent møntkast |
| L4 | Uundgåelig blokering | **Titlen tæller og vises som "Champions – promotion blocked". Det næstbedste fiktive hold rykker op** | Ærligt over for spilleren og uden penge |
| L5 | Bogstaver | **Kun ligaholdene (A–C) får nyt bogstav efter division ved sæsonstart. Står holdene i samme division, beholdes sidste sæsons rækkefølge** | Færre bogstavskift end ved en samlet rangering (op til ca. 4 pr. sæson). Varianten er ikke simuleret |
| L6 | Permanent holdnavn | **Ja.** Navnet bærer historikken. Bogstavet angiver kun rollen | Historikken "hopper" ikke mellem holdene |
| L7 | Development-ambitioner | **Development Shield, Ladder Playoff, Graduates, kosmetiske sæsonmål og 10 sæsoners historik. Ingen penge** | Giver alle hold sportslige mål (dit krav) |
| L8 | Følger spillerne pladsen? | **Ja i L1/L2.** Holdudtagelsen er automatisk som i A4 | Faste trupper kræver et større redesign |
| L9 | Milepæle og omdømme ved byt | **Kun klubflag (Ø1) og vægt efter rang (A5). Ingen belønning pr. holdidentitet** | Byt kan ikke udnyttes |
| L10 | Udbetaling af de $60 i milepæle (Ø1) | **Slås til i en separat commit med en bevidst og dokumenteret re-baseline af golden-tallene** | Ø1 er godkendt, men ændrer motorens faste testtal. Derfor skal du give accept |
| L11 | Interstitials og League-fanen | **Ingen beslutning.** QA fandt, at reklamer aldrig blev vist, mens League › Matchday var åben. Det er en ændring af frekvensen. Rettes, så kun det nye kampdagsbanner udsætter reklamen, som i dag | Holder dit krav om uændret reklamefrekvens |

## Del 2 – L2: Academy, Talent Factory og identiteter (kan vente)

| # | Beslutning | Anbefaling |
|---|---|---|
| R1b-1 | Graduation Day | Ved sæsonslut vælger spilleren Promote, Sell eller Release for akademispillere, der er klar. Lukkes skærmen, bliver spilleren i Academy (ingen forsvinder uden din accept) |
| R1b-2 | Salgspris | Reference-rate × 2/4/6/8 min × divisionsfaktor 0,25–1, med en sell-on-klausul som valg |
| R1b-3 | Prisgulv | 1,5 × træningsomkostning. **Foreløbig, til den er gentaget med flere seeds.** Uden gulv tjener Talent Factory 7–32 % mindre i de første 25 t |
| R1b-4 | Sæsonloft for salg | 40 min reference-rate. Et sikkerhedsnet, der aldrig blev ramt |
| R1b-5 | Release | Gratis, ingen penge, lidt goodwill til Community-identiteten |
| R1b-6 | Sen indtjening | **Acceptér +8–14 % indtjening og +6–10 % større pengepakker for spillere, der rydder Academy.** Det er fjernelsen af dagens tilstopning, ikke en ny pengestrøm. **Skal bekræftes i den rigtige motor før L2** |
| R1b-7 | Nudges | "Wants a move" efter 2 sæsoner som klar, tilbud der udløber, og kapacitetstal. Ingen moralstraf |
| R1b-8 | Fokusbonus | Et opmærksomhedsbudget (+0,20 holdstyrke fordelt på valgte afdelinger) og et Talent Network-loft på 250. **Det er det, der får strategierne til at adskille sig** (Balanceret fører på 2–4 af 9 områder mod 7 før) |
| R1b-9 | Senior og Kommerciel er stadig domineret efter 1.000 t | Fokusplads for Senior/Kommerciel. **Ny simulering før beslutning** |
| R1b-10 | Sporting Giant v2 | Krav om mindst 1 seniortitel på 10 sæsoner. Skal simuleres |
| R1b-11 | Talent Factory-score efter eksportandel | Skiller Ungdom fra Talent. Skal simuleres |
| R1b-12 | Automatisk salg af overskud | Ikke nu |

## Del 3 – version 1.2: Season Challenge og spillerhistorik (kan vente)

| # | Beslutning | Anbefaling |
|---|---|---|
| S1 | Tre udfordringer pr. sæson | Safe / Stretch / Identity. Eraudfordringer højst hver 10. sæson |
| S2 | Sværhed vises som ord | "Likely / Even chance / Long shot", ikke procent |
| S3 | Gennemførelsesmål | Ca. 50 % (målt 49,5–53,6 %, ingen strategi har lettere udfordringer) |
| S4 | Belønning | Badge, historiebog, plakette og Club History. **Ingen penge** |
| S5 | Fiasko | Ingen straf |
| S6 | Inaktive spillere | Safe vælges automatisk, og valget låses ved første kampdag |
| S7 | Køb | Ingen mål kan købes. Udviklingsmål først fra sæson 13 |
| S8 | Comeback-regel | Lettere tilbud efter 4 fiaskoer i træk. Implementeres og måles |
| S9 | Kategorikvote | Højst ét rent sportsligt tilbud pr. sæson |
| S10 | Identitet | Følger R1b's identitet |
| S11 | Kendte fejl | 4 skabeloner er fejlkalibrerede og rettes før implementering |
| P1 | Spillerhistorik | Statistik pr. ophold og pr. spiller i 1.2 (anslået +9–13 KB, højst +20 KB) |
| P2 | Hall of Fame | Pointformel i stedet for kun kampe og mål |
| P3 | Club Legend | Status og Legends Wall (11 pr. Era) i L2 |
| P4 | "Where are they now" | Kosmetisk historie for solgte spillere |
| P5 | Præstationsbadges | Uden penge |
| P6 | Personudfordringer | Fx at jage en rekord. I 1.3+ |

## QA-status for L1 (kørt)

| Område | Resultat |
|---|---|
| Regression | `pnpm test --require-db` 36 bestået / 0 fejlet / 1 sprunget over (med vilje). Migrations, iOS- og web-export grønne. Ingen nye tilladelser |
| Golden | Engine, office-balance, offices, offline og engine.rules er identiske med integrationsbranchen |
| Migration | 43 saves: 0 afvisninger, byte-identiske uden `ls`, idempotente. 440 korrupte varianter: 0 tab af klubdata. Alle karantænekopier kan gendannes. En ældre build åbner nye saves og bevarer `ls` |
| Økonomi og reklamer | 13 kørsler (op til 1.000 t og 101 hold): kontanter, division og antal reklameberettigede kampe er bit-identiske |
| Performance (kun Node) | 1 s-tick ≤ 0,31 ms typisk og 0,88 ms ved 60 hold. Kampdag ≤ 1,5 ms. Indlæsning ≤ 2,2 ms. Tabeller gentegnes 0 gange pr. tick |
| Save-størrelse | Typisk 128 KB efter 1.000 t. 60 hold: 256 KB (over stressmålet på 200 KB, men kan ikke nås i normalt spil) |
| Ikke kørt | iPhone (FPS, hukommelse, VoiceOver, Dynamic Type), TestFlight, rigtig AdMob/RevenueCat, Android |

**Rettes nu:**
- Reklameudsættelsen i League-fanen (L11).
- En fejl i karantænelisten, der kun kan opstå i ødelagte saves.
- "Next ambition"-teksterne samles ét sted.
- Beløbsformatet over B.
