# 11 – Samlet beslutningsliste efter de seks undersøgelser og L1-a

**Rolle:** teamleder · **Dato:** 3. december 2026.

Kilder:
- `research/R1-talent-strategi-dilemmaer-omdoemme.md` (undersøgelse 1–4 og ejerens tillæg A–D)
- `research/R2-fastholdelse-og-klubfoelelse.md` (undersøgelse 5–6)
- `research/R3-skalerbare-ligaer.md` (G5, G7, Ø1)
- `09-migrationssikkerhed.md` og L1-a på branch `claude/league-l1-core`

Hver beslutning er sorteret efter, **hvornår der skal svares.** Del A blokerer L1. Del B og C kan vente til L2/L3.

## Status efter ejerens svar, runde 4: alle A1–A13 er godkendt

| Punkt | Status og præcisering |
|---|---|
| A1 | ✅ |
| A2 | ✅ med justering: højst ét eget hold pr. afdeling i Division 1. Rykker A ned, og B kvalificerer sig til oprykning, overtager B pladsen. Det er præstationen, der tæller, ikke bogstavet, så bogstaverne fordeles efter placering ved hver sæsonstart. Håndteringen af blokerede oprykninger undersøges (R3b) |
| A3 | ✅ Development League skal være et meningsfuldt sportsligt tilbud med resultater, historik og gruppesejre |
| A4, A5, A6, A8, A9, A11, A13 | ✅ |
| A7 | ✅ Brugerfladen skal også kontrolleres ved meget store klubber |
| A10 | ✅ som udgangspunkt. Værdierne forbliver konfigurerbare, og balancen kontrolleres med flere simuleringer |
| A12 / C1–C6 | ✅ Alle seks indgår i L1. **Højst prioriteret: C1, C2, C3 og C5.** C4 hedder "Top Scorer of the Season", og kriteriet vises, indtil der findes flere spillerstatistikker |
| Langsigtet | En egentlig spillerhistorik (karriere, kampe, mål, titler, personlige rekorder og præstationer) og klublegender (R2b/R2c) |

## Status efter ejerens svar (3. december 2026, runde 3)

| Punkt | Status |
|---|---|
| A1 Development League | ✅ Princippet er godkendt. A–C spiller i stigen, resten i Development League. Ingen loft ud over ressourcekravene. Undersøges: kan et stærkt D-hold overtage C's plads? (R3b) |
| A3 Development League-detaljer | ◐ Alle hold skal have resultater, historik og sportslige ambitioner. Modstandsniveau og øvrige detaljer afventer |
| A5 Aftagende omdømmevægt | ✅ |
| A13 Omdømme giver sportslige, ikke økonomiske fordele | ✅ |
| A2, A4, A6–A12 | ⬜ Afventer |
| B2 Automatisk udstrømning fra Academy | ❌ Afvist. Spillere må ikke forsvinde gratis uden spillerens godkendelse. Erstattes af valget **Promote / Sell / Release** (L2, R1b) |
| B5/B6 Identiteter | ✅ Arbejdet fortsætter (R1b): strategierne skal være reelt forskellige, og ingen må være automatisk bedst |
| B7 Season Challenge | ✅ Godkendt til konceptudvikling for 1.2 (R2b) |

---

## Del A – skal afgøres for at L1 kan færdiggøres

| # | Beslutning | Anbefaling | Begrundelse (målt) |
|---|---|---|---|
| A1 | Erstat G5 (loft på 3 hold) | **A–C spiller i ligastigen. D og flere spiller i en Development League. Ingen øvre grænse for antal hold** | Alle hold spiller. Blokerede oprykninger 0 mod 0–108 pr. 100 t med G5. Med G5 fik 22 af 55 nye, fulde hold aldrig en kamp (R3) |
| A2 | Egne hold i Division 1 | **Højst ét eget hold pr. afdeling i Division 1** (`par3devt1`). B kan i stedet vinde Division 2 | Én klar mester pr. liga. Prisen er 0–119 blokeringer ved Division 1-grænsen. Alternativet giver 2–3 egne hold i Division 1 samtidig |
| A3 | Development League | **Modstandere på holdets eget niveau, ingen op/ned, gruppesejr kun i holdets historik, ingen penge, aftagende omdømme (A5)** | Gruppesejr i 9–13 % af sæsonerne. Den naive variant (bunddivision) gav 97–100 % |
| A4 | Fordeling af spillere | **"Format først"**: hvert tilmeldt hold får sit startformat, før bænkene fyldes | Ventetid fra nyt hold til fuldt hold: median 58 → 4 min. Ingen walkovers fra Development-hold i de aktive kørsler |
| A5 | Ø3, vægtning af hold i omdømmet | **Geometrisk 1 / 0,5 / 0,25 … med afdelingsloft 1,5 × A-holdets maks., også for titler.** Alle hold tæller | Holdfarm 150–154 mod rigtige klubber på 779–979. Med 1/√n: 247. Alle hold fuldt: 3.201 (R1) |
| A6 | G7, træningskampe | **Mod 0,8 × egen styrke, med navngivne modstandere.** Ingen rekorder, omdømme, penge eller reklamer | Med prototypens modstandere vandt ungdomshold 90–97 %. Med 0,8: 52–58 % |
| A7 | Kampdagslisten | **Sammenfoldet pr. afdeling, højst 12 rækker, ét tryk folder ud.** Banneret tæller kun stigehold og senior | 5–10 rækker med den rigtige motor. 15 rækker ved 60 hold mod 60 uden sammenfoldning |
| A8 | Ø1 for eksisterende spillere | **Gamle saves får milepælene som badges uden udbetaling** | Engangsflag i `g.claimed`. Målt: præcis $60 i alle snydescenarier. Er implementeret i L1-a |
| A9 | Eksisterende ungdomshold ved opdateringen | **Tilmeldes med det samme i bunddivisionen** (opdateringen starter liga-sæson 1) | Ingen ventetid ved opdatering. Alternativet er træningskampe i op til 50 min |
| A10 | G6, ungdomsstige | **"Tuned" 3,6 / 4,8 / 6,0 / 7,2** (se `10-G6-G10-forklaring.md`) | Et fuldt udviklet hold ligger omkring Division 2. Division 1 kræver investering, og titlen er ikke sikker |
| A11 | G10, styrkeformel | **Loft +15 % for trænere og +15 % for faciliteter. Styrken læser aldrig købsdata** (bevist med en test i L1-a) | Penge giver kun et indirekte forspring, og kun det samme, som optjente penge giver |
| A12 | Medløbere i L1-b/c (R2 C1–C6) | **Ja, som valgfrie opgaver, der droppes ved tidspres:** Homegrown-markering, "Next ambition", overskrifter, Player of the Season, låste Double/Treble/Crown-mål, badges uden penge | Ingen nye save-felter. Ingen påvirkning af økonomi, RNG eller reklamer |
| A13 | R1-7, omdømmets effekter (justerer det godkendte Ø2) | **Ingen indtægtsmultiplikatorer.** 03's sponsor +10 % og fan +10 % udgår. Effekterne bliver i stedet talentindtag, turneringsadgang og bestyrelsesmål | Følger dit krav om at give omdømmet sportslig betydning uden at ødelægge økonomien |

## Del B – L2 (separat godkendelse senere, kræver økonomikørsel)

| # | Emne | Anbefaling | Kilde |
|---|---|---|---|
| B1 | Talenttiltrækning | En "Talent Magnet" pr. afdeling giver bedre rekrutter (højst 30 % på niveau 2) og 1 Scouting invitation pr. sæson ved magnet ≥ 60 | R1-1 |
| B2 | Tilstopning i Academy | "Ready"-spillere ud over 22 forlader klubben gratis ved sæsonslut, når Senior er fuld. **Kun sammen med G7** | R1-2 |
| B3 | Salg eller fastholdelse | 1 salgstilbud pr. afdeling pr. sæson + valgfri sell-on-klausul (65 % nu, eller en chance for 80 % senere) | R1-3/4 |
| B4 | Homegrown | Legacy for spillere, der debuterer for seniorholdet (højst 3 pr. sæson) | R1-5 |
| B5 | Flerdimensionelt omdømme | Seks dimensioner: Youth Development, Sporting Success, Facilities, Financial Stability, Fan Engagement, Club History. Kun Youth Development, Fan Engagement og Sporting Success giver effekter. Facilities og Financial Stability giver ingen, fordi de kan købes eller mættes | R1-9 |
| B6 | Klubidentitet | Udledes af spillerens valg. Krævet score: ind ≥ 65, ud < 55, i 3 sæsoner. Målt højst 3 skift pr. 1.000 t. Kun visning i L2, perks i L3 | R1-10/11 |
| B7 | Season Challenge | Vælg 1 af 3 mål ved sæsonstart. Rykkes fra 1.3 til 1.2/L2 | R2-5 |
| B8 | Club-fanen | "Club pulse" øverst. Økonomien foldes sammen til én linje | R2-8 |
| B9 | Senior i fælles kalender, modstanderløft 0,8, walkover for senior | Som godkendt til simulering (G11/G12) | 07 |
| B10 | Navn på hjemmebanen, Eras på 25 sæsoner uden nulstilling | Godkend princippet | R2-6/9 |

## Del C – senere eller procesbeslutninger

| # | Emne | Anbefaling |
|---|---|---|
| C1 | Designkrav | Højst ca. 7 aktive timer uden et nyt synligt mål (R2-1). **Målt i dag: hullet er 12,5–34 t fra time 10, og der er intet nyt efter 50 t.** Det er det vigtigste fund for 1.2–1.4 |
| C2 | Prestige | Ingen nulstilling og ingen ekstra save-slots (R2-7) |
| C3 | Næste simuleringer før L2 | "Talent Network"-loft mod Balanceret-dominans (R1-12). Forklar, hvorfor køb giver +6–15 % indtjening i 500–1.000 t (R1) |
| C4 | L3 | Ungdomscups (R1-15), identitets-perks, redesign af Sporting Success (R1-13), pokal, rival og kontinental turnering |
| C5 | Måling efter TestFlight | Anonyme, aggregerede målinger af hvor mange der vender tilbage (D1/D7/D30), kun hvis privatlivspolitikken tillader det (R2-12) |
| C6 | Stjernekrav om kontrakt | Ikke nu (R1-6) |
| C7 | Trænere og Hall of Fame | Navngivne trænere er kun kosmetiske. Hall of Fame har plads til 100 og en "Legends wall" pr. Era (R2-10/11) |

## Det vigtigste fund på tværs

**Strategierne konvergerer, fordi Academy stopper til** (130–160 spillere sidder fast, når Senior er fuld). Indtil B2 eller A1/A3 løser det, kan ingen identitets- eller omdømmemekanik skabe reelt forskellige klubber.

L1 med A1–A4 fjerner den sportslige blokering. Den økonomiske udstrømning (B2) hører til L2.
