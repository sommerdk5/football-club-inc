# Beslutningslog – next-gen (ejerens beslutninger)

Kun beslutninger, ejeren selv har truffet. Numre henviser til `00-UDVIKLINGSPLAN-V2.md` §8.

## Allerede besluttet før gruppegennemgangen (A1–A7)
Ingen lootboxes · ingen abonnementer · ingen prestige-reset · ingen serverranglister p.t. · ingen øget reklamefrekvens · betaling = forspring, ikke garanti · ledetråd: "Spilleren skal ikke bare opbygge en fodboldklub. Spilleren skal skabe sin egen fodboldhistorie."

## Gruppe 1 – Rammerne (besvaret 4. dec 2026)
1. **Ja, med ændret lanceringsstrategi** (se nedenfor).
2. **Ja** – ingen save-ændring i første etape; senere som versionerede sektioner, godkendes enkeltvis; "save fra nyere version"-skærm.
3. **Ja** – kampe kun mens appen er åben; ingen "indhent kampe" nu.
4. **Ja** – Klub-DNA kun som identitet uden bonus; Hall of Fame-optagelse senere.
5. **Ja** – deling og rating-prompt; deling belønnes ikke (højst kosmetisk).

## Lanceringsstrategi (ejeren, 4. dec 2026)
- Idéfasen afsluttes: beslutninger samles, kernespillet færdiggøres, kvalitetssikres og lanceres.
- **Alder, spillerpositioner, rekrutteringscenter med stigende spillerkvalitet, generationsskifte og spillersalg er centrale mekanikker, der som udgangspunkt skal være med ved første offentlige lancering.**
- Udvikling må gerne ske i separate versioner/etaper af hensyn til kvalitetssikring; **versionsnumre er ikke nødvendigvis offentlige lanceringer**.
- Planen skal undersøges for effektivisering uden kompromis med økonomisk balance, sikkerhed, savekompatibilitet eller kvalitet.
- **Idéstop**, når de 50 beslutninger er gennemgået.
- **Parkeret til senere** (må ikke forsinke lanceringen; undgå arkitektur der unødigt vanskeliggør dem):
  - Webversion med fælles spilmotor
  - Synkronisering mellem mobil og web
  - Sæsonevents og tidsbegrænsede udfordringer
  - Globale fælles udfordringer
  - Administratorkontrolpanel til oprettelse af events
  - Yderligere funktioner baseret på den faktiske spillerbase
- **Sæsonpas er ikke godkendt** – fortsat uafklaret idé.
- Spillet udvikles i takt med dets faktiske succes; ingen investering i et omfattende eventunivers før spillerbasens størrelse kendes.
- Ingen implementering, merge, build eller produktionsændring på baggrund af dette alene. Build A og RC 1.2.0 beskyttes.

## Gruppe 2 – Kvalitet og porte (besvaret 4. dec 2026)
6. **Ja** – "Season 44" (senior) / "Youth season 31"/"Y31" (ungdom), også i trofæskab.
7. **Ja, med tilføjelse** – Sell i hver række (2 tryk), promote "bedste" med forklaring, rettelse af seniorkamp-tæller. Niveau er standardsortering; den kommende holdoversigt skal også kunne sortere efter alder, position, salgsværdi og løn. Når positioner implementeres, skal automatiske oprykningsforslag tage hensyn til både niveau og den modtagende afdelings positionsbehov; brugeren skal fortsat selv kunne vælge spillere. Golden re-baseline godkendes i den samlede re-baseline.
8. **Ja** – undo 5 s. Fortrydelse skal gendanne spilleren og økonomien korrekt uden mulighed for dobbeltbetaling, overskridelse af trupkapacitet eller andre økonomiske smuthuller (kræver dedikerede tests).
9. **Ja, med præcisering** – automatiserede simuleringer med 20 seeds og faste kvalitetskrav. Skeln mellem hurtige udviklingstests (pr. ændring, lav omkostning) og fulde frigivelsestests. Alle relevante frigivelseskrav skal være grønne før en ny TestFlight-kandidat eller offentlig udgivelse.
10. **Ja** – sikkerhedsrettelser (rate limiter, CORS), stagingtest og derefter særskilt godkendelse af produktionsændringer. Øvrige punkter (compat-tests i CI, bundle-export i CI, Test Store-nøgle) i fundamentsetapen.

## Gruppe 3 – Division 1-pakken (besvaret 4. dec 2026)
11. **Ja, med præcisering** – V2 (6 navngivne rivaler + ærkerival, titelvinduer, udfordrer). Rivalernes udvikling skal opleves naturlig og troværdig; storhedstid, forfald og comeback må ikke fremstå som kunstigt manipulerede resultater, der alene skal sikre spilleren en titel. Relevante rivalbegivenheder bevares i Klubbogen, så rivaliseringerne bliver en del af klubbens langsigtede historie.
12. **Ja** – oprykningsplayoff (Div 2 nr. 2 mod Div 1 nr. 6), ingen ekstra reklame.
13. **Ja** – save-sektioner for rivaler, playoff, rekorder (backfill mærket), claim-nøgler; indgår i den samlede lanceringsmigration.
14. **Ja, med præcisering** – æraer, dynastier og langsigtede mål uden nulstilling. Kontinentalcup kommer først efter lanceringen; spilleren må derfor ikke se en kvalifikation til en turnering, der ikke eksisterer. Kriterierne forberedes teknisk, men der vises kun mål, titler og funktioner, der faktisk er tilgængelige.
15. **Ja** – kun trofæer, badges, kapitler og kosmetiske landemærker; ingen cash ved lancering.

## Gruppe 4 – Pokal og økonomi (besvaret 4. dec 2026)
16. **Ja, med præcisering** – 16 hold, deltagelse på tværs af divisionerne, hjemmebane til lavest rangerede, ingen ekstra reklamer. Udvælgelsen af de 16 deltagere i et system med 20 divisioner skal afklares: alle divisioner skal have mulighed for deltagelse, og spillerens klub skal kunne deltage uanset division. Pokalsensationer skal være mulige, men sportslig styrke skal have reel betydning.
17. **Ja** – præmier efter runde og titel, sikker lagring (resultat gemt før visning). Pokalens indtægter, præmier og evt. kampudgifter indgår i den samlede økonomiske simulering.
18. **Ja, efter lanceringen** – træningskampe/opvarmning.
19. **Ja, med præcisering** – eksisterende reklamefrekvens er MAKSIMUM: én interstitial efter hver anden seniorkamp (ca. 10 aktive spilleminutter). Minimumsgrænsen på 4 min er kun en ekstra sikkerhedsregel og må aldrig øge frekvensen. Ja til dagligt loft, beskyttelse af nye spillere, ingen reklamer omkring store sportslige/historiske øjeblikke. Ja til frivillig reklamebelønning = 10 minutters relevant klubindtjening, højst én gang pr. rullende 24 timer; belønningen skal være positiv og afbalanceret, også ved midlertidigt underskud. Remove Ads-købere skal kunne modtage den tilsvarende belønning direkte uden reklame. Ingen fordobling af offline-indtjening.
20. **Delvist ja, med præcisering** – ja til at undersøge og balancere pakkeværdier ud fra passiv indtjening; forspring, aldrig garanti. Starterpakke 19 kr. er IKKE godkendt – skal sammenlignes med eksisterende produkter og dens selvstændige værdi forklares; ingen unødvendigt mange købsmuligheder. Empire 340 → 400 min godkendes først efter samlet økonomisk simulering. Remove Ads-pris afgøres separat. Eksisterende køb og rettigheder bevares. Ingen ændring af eksisterende App Store-produkter, priser, RevenueCat- eller AdMob-konfiguration uden særskilt godkendelse.

### Opfølgning gruppe 4 (4. dec 2026)
- **Pokal (16/17): godkendt retning.** Alle divisioner repræsenteret i lodtrækningen (forslag: spillerens klub altid med + 3 hold fra hvert af 5 bånd à 4 divisioner, fast/gemt lodtrækning). Mindre klubber skal kunne skabe sensationer; pokalen skal være et spændende afbræk og noget ekstra at drømme om; en sensation skal føles som en stor præstation. Præmier attraktive uden at ødelægge balancen. **Endeligt format godkendes efter den samlede simulering.**
- **Klubstart droppes.** Ingen produkter blot fordi vi kan; alle køb skal have tydelig selvstændig værdi.

## Gruppe 5 – Platform, fastholdelse, fravalg (besvaret 4. dec 2026)
21. **Godkendt** – lokale notifikationer efter lanceringen, kun som tilvalg; skal give lyst til at vende tilbage uden at være påtrængende eller manipulerende.
22. **Godkendt** – "Football Club Inc: Idle Tycoon", dansk butiksside, Simulation primær, intet årstal. **Den internationale butiksside skal også prioriteres** (ikke kun danske spillere). Undersøg søgeord, konkurrence, spilbeskrivelse, screenshots og organisk vækst. Ingen ændringer i App Store Connect uden godkendelse.
23. **Godkendt** – ingen offentlig chat eller funktioner, der kræver omfattende moderation; sociale funktioner ikke prioritet ved lancering.
24. **Godkendt** – widget udskydes til efter stabil lancering.
25. **Godkendt** – intet købbart styrke-træningscenter, ingen Live Activities, ingen Apple Watch.

## Grundprincipper for den videre udvikling (ejeren, 4. dec 2026)
- Spilleren skal kunne spille i længere tid uden at blive tvunget til at vente.
- Det skal føles tilfredsstillende at bygge klubben op fra bunden.
- Oprykninger, stadionudvidelser, økonomisk fremgang og pokalsensationer skal føles som reelle milepæle.
- Nemt at forstå, svært at mestre.
- Økonomiske beslutninger skal have betydning.
- Spilleren skal kunne begå fejl og opleve modgang, men også kunne rette op på dem.
- Køb for rigtige penge må give et forspring, men aldrig garantere succes.
- Reklamer og køb må ikke ødelægge spiloplevelsen.
- Prioritér dybde i eksisterende funktioner frem for konstant at tilføje nye.

## Gruppe 6 – Samlet revision og stadion (besvaret 4. dec 2026, grundlag plan/05)
26. **Godkendt** – én samlet økonomisk revision med indfasning over 10 sæsoner. Eksisterende spilleres klubber og tidligere investeringer skal respekteres.
27. **Godkendt** – lønbudget 40 % af kampdagsindtægten (ligakampdage) **med blødt lønloft**, forudsat at den nye simulering bekræfter balancen. Ejeren foretrækker økonomiske konsekvenser frem for kunstige begrænsninger.
28. **Godkendt** – 10 stadionringe, +10 % pr. ring, prisfaktor 2,5. Funktionsflaget fastholdes.
29. **Godkendt** – stadionringe kun for tjente penge. Stadionudvikling skal være et resultat af spillerens arbejde med klubben.
30. **Godkendt** – klubåret med én ekstra plads i overgangsgruppen (6 pladser).
- **Pokal: godkendt** – båndet format med 16 hold, sensationsmuligheder og præmiestruktur som foreslået i plan/05. Store pokalsensationer skal registreres i klubbens historik (Klubbog).
- **Empire 340 → 400: godkendt til planen.** Ingen ændringer i App Store Connect uden særskilt godkendelse.
- **De fire tuningrettelser** (blødt lønloft, højere salgsværdi for 4–5★ i bedste alder, +1 plads i overgangsgruppen, rewarded = 0,5 kampdagsindtægt) **godkendt til fornyet simulering** (ikke implementering).

### Supplerende krav til den fornyede simulering (ejeren)
Undersøg: selvforstærkende økonomisk spiral (stadion/løn/succes); modgang og svære generationsskifter for en dominerende Div 1-klub; rewarded attraktiv uden at være nødvendig; Handelsklub som reelt alternativ; konkurrencedygtig Talentfabrik; meningsfuld progression i sessioner på 2–5 min; tydelig værdi for betalende spillere; attraktive investeringer og beslutninger efter 40/100/250/500 t; særskilt langtidssimulering ved 50/100/200 sæsoner.
- Seks måneder til Division 1 for den afslappede spiller er ikke i sig selv et problem; problemet er, hvis spilleren keder sig undervejs.
- **Division 1 er ikke slutningen, men begyndelsen på en ny æra, hvor spilleren forsøger at skabe et dynasti.**
- Problemer løses ikke ved ukritisk at tilføje funktioner; undersøg først, om eksisterende mekanikker kan justeres til mere dybde, variation og langsigtet spilleglæde.
- Resultat: `plan/07-fornyet-simulering.md` (under udarbejdelse).

## Gruppe 7 – Aldersmodellen (besvaret 4. dec 2026)
31. **Godkendt** – aldersbånd og rekruttering. Spillerne udvikler sig gennem ungdomsafdelingerne; særligt talentfulde kan rykke op før tid. **Det skal føles som en særlig begivenhed, når et stort talent dukker op i akademiet.**
32. **Godkendt** – karrierekurve. Generationsskifter skal være en naturlig del af spillet; samme stærke trup kan ikke fastholdes for evigt. **Undersøg individuel variation i karrierekurven inden for den eksisterende model** (tidlig top vs. højt niveau langt op i 30'erne). Spilleren skal kunne forberede sig på et generationsskifte; aldring og pension må ikke føles som vilkårlig straf. → indgår i `plan/07`.
33. **Godkendt** – maks. 25 seniorer. Den automatiske rekruttering skal være en hjælp og ikke skabe unødvendig administration; spilleren skal fortsat have kontrol over truppens sammensætning.
34. **Godkendt** – overgangsgruppe med 6 pladser × 6 kampdage. Det skal være meget tydeligt: hvilke spillere der er i gruppen, hvor lang tid der er tilbage, hvad de kan sælges for, og hvad der sker ved passivitet. **Undersøg fuld overgangsgruppe, når flere ungdomsspillere bliver seniorer samtidig** (→ `plan/07`). Ingen spillere må forsvinde ubemærket; automatiske salg skal fremgå tydeligt af klubbens historik.
35. **Godkendt** – save og migration med den foreslåede indfasning. Eksisterende investeringer, klubhistorik og fremskridt respekteres. **Testkrav:** migrationen testes med gamle, nye, små, store og ekstreme saves; den skal være **idempotent** (kan aldrig gennemføres to gange på samme save); kompatibilitet med 1.2.0 kontrolleres ved både **indlæsning og efterfølgende lagring**, så nye aldersdata ikke forsvinder (round trip ny → 1.2.0 → ny).

### Klubhistorik (ejeren, 4. dec 2026)
Undersøg, hvad eksisterende data og mekanikker kan understøtte: spillere fra eget akademi, seniordebut, kampe og mål, oprykninger og mesterskaber, pokaltitler, sæsoner i klubben, pensionering, klubbens største spillere gennem tiden. Målet er følelsesmæssig tilknytning; det skal være noget særligt, når en spiller fra ungdomsårene stopper efter en lang karriere. Først eksisterende data; nye funktioner præsenteres særskilt. → `plan/08-klubhistorik-eksisterende-data.md`.

## Build A (ejeren, 4. dec 2026)
Status i `testflight/23-build-a-testresultater.md` (branch `claude/testflight-plan`) accepteret. **Gate 2 forbliver afventende**, indtil manglende tests og dokumentation er på plads. Automatiske tests må ikke erstatte den nødvendige dokumentation fra staging, RevenueCat og den fysiske iPhone.

## Klubhistorik – ejerens vurdering (4. dec 2026, grundlag plan/08)
- Klubhistorikken har **stort potentiale som en af Football Club Inc.s særlige identiteter**. Designteamet skal have analysen og tænke klubhistorikken ind i det samlede visuelle design.
- **Foreløbigt designforslag (ikke implementeringsbestilling):** samlet *Club History*-sektion med Trophy Room, Hall of Legends, Club Records, Season Archive og Former Players.
- **Undersøges før idéstoppet:**
  - **Tidligere spillere:** er loftet på 300 nødvendigt? Kan hele klubbens historie bevares uden væsentlige problemer med save-størrelse og performance? **Minimum: klublegender, rekorder og historiske milepæle må aldrig forsvinde.**
  - **Klublegender:** 180 seniorkampe er et udgangspunkt, men antal kampe alene bør ikke afgøre det. Undersøg loyalitet, mål, titler, antal sæsoner, akademibaggrund og sportslige præstationer. En *One-club legend* skal have været loyal over for samme klub gennem karrieren. **Ejeren vil selv kunne optage kvalificerede spillere i Hall of Legends.**
  - **Afskedsøjeblikket:** Farewell Season og afskedskort godkendt i retning; skal være en positiv, følelsesladet milepæl – ikke en straf for at miste en god spiller.
  - **Målfordeling:** mere troværdig fordeling efter position (angribere scorer typisk mest, forsvar og målmænd mindre). **Kun spillere, der faktisk deltog i kampen, må få registreret mål.**
- **Fejlrettelse (sidste kamp ved pension):** rettes i næste version. **RC 1.2.0 forbliver urørt.**
- **N1–N6** bevares til den samlede beslutningsrunde ved idéstoppet.

## Gruppe 8 – Spillerværdi og transfer (besvaret 5. dec 2026, grundlag plan/07)
36. **Godkendt** – én fælles værdikurve (alder, niveau, stjerner) inkl. **dobbelt værdi for 4–5★ på højst 27 år**.
37. **Godkendt** – automatisk salg giver altid mindst det relevante afgangsgebyr for udviklede spillere. Nyrekrutter må fortsat ikke kunne bruges til økonomiske salgsloops (beskyttelse mod rekrutterings- og salgsloops).
38. **Godkendt** – stjernernes påvirkning af træningsprisen maks. ±5 %.
39. **Godkendt** – legendetrænere som historisk funktion ved lanceringen, maks. tre ad gangen. Økonomiske træningsfordele afventer senere simulering.
40. **Godkendt** – spillerværdi uafhængig af position. Køb af spillere afventer en senere version.

### Overgangsgruppe og sæsonafslutning (godkendt)
- Spillere i overløb vises ved sæsonafslutningen; ejeren beslutter selv, hvem der beholdes, rykkes op eller sælges. **Ekstremt intuitivt:** alder, position, niveau, stjerner, løn og salgsværdi direkte i oversigten; flere handlinger uden at åbne hver spillerprofil.
- Automatisk salg er sikkerhedsnet ved manglende valg. **Undersøg** hvordan det sker uden at blokere sæsonskiftet eller skabe permanent ekstra kapacitet.
- Alle automatiske salg registreres samlet i klubbens historik.

### F1 Karriereprofiler – godkendt som designprincip
Synlige fra seniordebuten; skal gøre generationsskiftet planlægbart. (Design-/analyseforslag, ikke implementeringsordre.)

### Ejerens tre opmærksomhedspunkter før godkendelse af det samlede koncept (5. dec 2026)
1. **Dynastiet er afgørende.** Division 1 er begyndelsen på klubbens storhedstid, ikke slutningen. Spilleren skal kunne opleve: første mesterskab, en gylden generation af egne talenter, flere mesterskaber i træk, en historisk storhedstid, generationsskifte med tilbagegang, genopbygning af en tidligere storklub og en ny storhedstid – uden at blive uovervindelig. Undersøg først eksisterende mekanikker. Mål ikke kun gennemsnitlig titelprocent, men: mesterskaber i træk; titler i vinduer på 5/10/20 sæsoner; storhedstiders varighed; tilbagegang efter generationsskifte; genopbygning; sammenhæng mellem talentudvikling, stadion, økonomi og sportslig succes; forskel mellem dygtig og mindre dygtig klubledelse. 9–14 % i snit er ikke et problem, hvis det dækker over meningsfulde storhedstider og tilbagegang; en konstant titelchance uden reel udvikling er ikke tilfredsstillende.
2. **Korte sessioner skal forbedres** (26 % meningsfulde og op til 21 tomme i træk er for lidt). Spilleren skal altid kunne arbejde med noget: rekruttere, udvikle talenter, sælge, optimere truppen, investere i faciliteter, planlægge generationsskiftet, forbedre indtægtskilder, arbejde mod mindre milepæle. **Ingen kunstige daglige opgaver, loginbelønninger eller ligegyldige knapper** – reelle beslutninger, der gavner klubben. Undersøg F3. Kompleksitet bagved, simplicitet foran.
3. **Køb skal give mærkbar værdi** uden pay-to-win. Undersøg hver pengepakke individuelt på forskellige stadier; om problemet er pakkestørrelse, værdi i forhold til klubøkonomien eller manglende synliggørelse (F4). Køb må accelerere og åbne investeringer, aldrig garantere mesterskaber eller permanent dominans.
- **F5** simuleres grundigt: sammenlign indfasningsperioder; dokumentér konsekvenser for eksisterende klubber med forskellige økonomiske forudsætninger. Eksisterende spilleres arbejde må ikke blive ødelagt af nye økonomiske regler.
- Gennemfør dynasti-simuleringen sammen med F5 og justeringen af Div 1-andelen.

### Den langsigtede vision (ejeren)
Fire naturlige strategier, som frit kan kombineres og skiftes mellem gennem klubbens historie – **ikke** spiltilstande valgt ved opstart: **Talentfabrikken**, **Handelsklubben**, **Den økonomiske stormagt** (stadion, faciliteter, indtægter), **Det sportslige dynasti** (gyldne generationer, historisk storhedstid). "Man skal ikke bare bygge en stor fodboldklub. Man skal skabe en fodboldinstitution."
- Ejeren har ikke selv efterprøvet simuleringerne; dynasti, korte sessioner og købsværdi er ikke valideret → udviklingen forbliver på analysestadiet. F1–F5 er design- og analyseforslag, ikke implementeringsordre. Build A urørt.
- **Designgalleriets 10 beslutninger er endnu ikke besvaret.**

## Designgalleriet – ejerens 10 beslutninger (5. dec 2026, grundlag design F-samlet, branch claude/design-team)
1. **Godkendt** – History erstatter More; indstillinger bag tandhjul. **Shop skal fortsat være let tilgængelig.**
2. **Godkendt som retning** – Big Shoulders til tal, forudsat god læsbarhed på fysiske telefoner og ved store pengebeløb.
3. **Afventer visuel vurdering** – nyt app-ikon: vis nuværende ikon og retning A side om side, stort og i realistisk iPhone-hjemmeskærmstørrelse.
4. **Afventer visuel vurdering** – hindbær til Talent: vis sammen med øvrige afdelingsfarver; kontrollér kontrast og tydelig adskillelse.
5. **Godkendt** – stadionkort med fuldskærm. Stadionet forbliver Club-fanens visuelle hovedelement og skal på sigt afspejle klubbens egne farver.
6. **Godkendt som princip** – minutters indtægt ved pengepakker. Undersøg dynamiske eksempler på konkrete investeringer, en pakke muliggør i spillerens aktuelle klub; kun realistiske og faktisk tilgængelige muligheder; ingen vildledende salgstekster. **Pakkestørrelser og priser ændres ikke endnu.**
7. **Godkendt** – pokalens estimerede sejrschance, uden falsk præcision. "Floodlight Cup" er midlertidigt navn.
8. **Godkendt** – talentbegivenhed højst én gang pr. klubår, ingen konfetti; skal være særlig og have reel betydning.
9. **Godkendt** – ukendt stjernepotentiale hos Children; afsløres ved Youth.
10. **Godkendt som minimum** – badge og tal for stadionringe. Undersøg en enkel grafisk udvikling allerede ved lanceringen: få, tydelige visuelle trin frem for dyr grafik pr. opgradering; større investeringer skal kunne ses.

### Design og brugeroplevelse – prioriteter (ejeren)
Bevar visuel identitet, farver, stadionkunst og velfungerende funktioner. Prioritér: færre klik; mindre scrolling; hurtig adgang til de vigtigste handlinger; **direkte salg, træning og oprykning fra spilleroversigten**; tydelige økonomiske konsekvenser; synlig progression; ensartet navigation; meningsfulde handlinger i korte sessioner. Ret kendte prototypefejl (bl.a. overlappende tekst på Club-skærmen). **Plan for rettelse af inkonsistente sæsontal og seniorkamptæller i næste version.** Designgalleriet leveres som samlet PDF.

### Udviklingsplan (ejeren)
Estimatet 60–89 udviklerdage er omfattende. Opdel i: **A** nødvendige funktionelle forbedringer; **B** designforbedringer med stor betydning; **C** visuelle forbedringer, der kan komme senere; **D** nye spilmotorer og mekanikker med særskilt estimat. Angiv afhængigheder, risici, tidsforbrug og parallelisering. Undersøg genbrug af eksisterende komponenter frem for omskrivning.
- Gruppe 8 og overgangsgruppe-ændringerne bekræftet igen (5. dec 2026).

## Afsluttende beslutninger før idéstoppet (ejeren, 5. dec 2026; grundlag plan/10, plan/11, plan/12, design G og H)
1. **Dynasti – D1 (stjernekraft) og D2 (gyldne årgange) godkendt som retning til afsluttende kalibrering.** Gyldne generationer, storhedstider, tilbagegang og genopbygning er en central del af spillets langsigtede identitet. **Undersøg gradvis indfasning af stjernernes sportslige betydning gennem divisionerne** (ikke først i Div 1) uden at ødelægge progressionen Div 20 → Div 1. Bevar forskellen mellem dygtig, almindelig og naiv ledelse. Titelprocent er ikke eneste succeskriterium; storhedstider, generationsskifte og sammenhæng mellem beslutninger og resultater er mindst lige så vigtige.
2. **F5 med 20 sæsoners jævn indfasning godkendt** til afsluttende kalibrering. **F2 godkendt:** lønpres synligt, forståeligt og med konkrete handlemuligheder – nuværende lønudgifter, forventede indtægter, økonomisk konsekvens af oprykning og træning, besparelse ved salg, risiko for økonomiske problemer. Undersøg især eksisterende saves med betydelig ubetalt løn. **Prog 30 godkendt til samlet kalibrering, ikke låst** (margin 0,3 pp; ubetalt løn steget).
3. **Overløbsregel med 6 kampdages frist godkendt som udgangspunkt.** Spillere i overgangsgruppen/overløb spiller ikke kampe og er ikke permanent ekstra kapacitet; auto-salg ≥ relevant afgangsgebyr; fristen kan ikke nulstilles. **Offlineprincippet gælder uændret: der spilles ingen kampe, mens appen er lukket.** Formuleringen "offline kampdage tæller med" (plan/10) skal afklares og må ikke ændre offlinefunktionen. Beslutninger direkte fra oversigten og for flere spillere samtidig.
4. **Individuelle fødselsdage godkendt (ændrer punkt 30).** Fødselsdage fordelt over klubbens sæson; en spiller bliver fortsat ét år ældre pr. klubår; oprykninger, salg og generationsbeslutninger fordeles over sæsonen. Undersøg håndtering før seniorholdet er etableret og ved migration.
5. **F3a talentrapport godkendt til kalibrering, hver 3. kampdag.** Frivillig men meningsfuld; valget mellem to spillere skal afhænge af klubbens behov, alder, position, potentiale og strategi; den ene kandidat må ikke altid være objektivt bedre; ingen tvungen popup eller gentagelsesopgave. Children-stjernepotentiale forbliver ukendt. **F3b afventer. Fast-track afventer** (konsekvenser for alder, progression, økonomi, balance). Undersøg årsagen til de tørre første 3 timer i 3 af 20 kørsler.
6. **Købsværdi: forslag B som retning.** Fairness måles primært på sportslige og økonomiske udfald, ikke alene købt/tjent. Testscenarier for Empire (ikke godkendte pakkestørrelser): 20, 40, 60, 90, 120, 180 min aktiv indtjening – alle divisioner, tidligt og sent; gentagne køb, store købere, ophobning, økonomisk dominans, stadionudvikling, langsigtet sportslig fordel. Udgangspunkt maks. 5 % styrkefordel; mål også titelandel, nedrykning, progression og forskel mellem dygtige og mindre dygtige spillere. Et køb skal give reel værdi, aldrig garantere succes. **Verificér faktiske App Store-priser** før pakkernes indbyrdes værdi vurderes. Afklar modstriden om forslag A og købsgrænsen. Ingen ændringer af priser, produkter eller produktionsbetalinger.
7. **Design godkendt:** "FC Inc." som kort visningsnavn under app-ikonet (fuldt App Store-navn bevares); Big Shoulders til større tal, Inter til mindre; Shop fra saldoen på alle skærme, tydeligt at saldoen er en indgang; fem forståelige trin for sejrschance; seks grafiske stadiontrin ved lanceringen; direkte spillerhandlinger; flervalg og samlede handlinger; synlige konsekvenser for økonomi, løn og kapacitet; **én offentlig klubkalender** med tydelig sondring mellem klubår og afdelingernes turneringer; **walkovers tæller som officielle turneringsresultater, men ikke som spillede kampe** i spiller- og klubstatistik. Forkortede pengebeløb skal kunne vises med præcis værdi ved behov. **App-ikon og Talent-farve afventer endelig visuel godkendelse. Fast-track ikke godkendt.**
8. **Én samlet afsluttende kalibrering** (≥ 20 seeds pr. relevant scenarie) af samspillet: dynasti, stjerner, gyldne årgange, karriereprofiler, fødselsdage, overgangsgruppe, spillerværdi, talentrapporter, lønbudget, gamle saves, Div 1-andel, pengepakker, stadionudvikling, korte og lange sessioner. Dokumentér gennemsnit, variation og ekstreme udfald. Ingen økonomiske blindgyder, tvungen venten, skjulte straffe eller permanente selvforstærkende fordele.
9. **Revidér udviklingsplanen** ud fra den faktiske arbejdsform (Claude Code + parallelle specialiserede agenter): skeln mellem traditionelle udviklerdage, agenternes aktive arbejdstid, ejerens tidsforbrug, sekventielle afhængigheder, parallelle opgaver, testperioder og ekstern behandlingstid. Konkret plan for agentroller, arbejdspakker, branches, integration, automatiserede tests og uafhængig kvalitetssikring. Ingen urealistiske løfter eller reduceret kvalitetssikring.
10. **Idéstop:** efter afsluttende kalibrering og sidste visuelle beslutninger samles alle godkendte funktioner i ét autoritativt dokument: **"Football Club Inc. – Master Game Design & Development Specification"**. Nye idéer går derefter i backlog til senere versioner; lanceringens omfang udvides ikke. Build A urørt. Ingen implementering, merge, builds, deploy, publicering eller ændringer i App Store Connect uden særskilt godkendelse.

## Arbejdsmodel godkendt (ejeren, 5. dec 2026; grundlag plan/12b, uddybet i plan/12c)
**Godkendt som arbejdsmodel – ikke som tilladelse til at begynde implementering. Build A bevares urørt.**
- Specialiserede udviklingsagenter; uafhængige reviewagenter; én ansvarlig agent pr. fil; tests skrevet uafhængigt af implementeringen; ekstra QA på økonomi, køb og saves; samlede merge-godkendelser, udgangspunkt 2× om ugen; fysisk iPhone-test ved hver TestFlight-build; 1.2.0 forbliver frosset.
- **Team:** undersøg indledende model 1 koordinator + 4 udviklingsagenter + 1 testagent + 1 reviewagent; specialister kun ved konkrete behov. Undersøg kapacitetsforbrug inden for eksisterende Claude Max-abonnement. **Ingen ekstra betalt API-kapacitet, Replit Agent-forbrug, serverudgifter eller andre nye omkostninger uden særskilt godkendelse** (bl.a. ingen usage credits, ingen API-nøgle). Beskeden er modtaget to gange med samme indhold (5. dec 2026).
- **Trinvise interne TestFlight-builds:** 1 teknisk fundament · 2 nyt design og brugeroplevelse · 3 alder, positioner, talentudvikling, transfers og generationsskifte · 4 dynasti, pokalturnering, stadionudvikling og klubhistorie · 5 samlet RC 2.0.0. Rækkefølgen må justeres efter afhængigheder; hver build skal være stabil, sammenhængende og spilbar. Hver build kræver særskilt godkendelse.
- **Kalender:** bevar realistisk estimat; undersøg kortere tid til første spilbare version med nye funktioner; skeln mellem første mærkbare forbedring, første nye TestFlight-build, funktionelt færdig 2.0.0, afsluttende kvalitetssikring og offentlig udgivelse. Ejerens tilgængelighed i julen er ikke garanteret.
- **Godkendelsespakker** angiver kort: hvad er ændret, gennemførte tests, kendte fejl og risici, konsekvenser for eksisterende saves, beslutninger ejeren skal træffe. Ingen merge uden udtrykkelig godkendelse.
- **Næste skridt:** afslut samlet økonomisk kalibrering → sidste visuelle beslutninger (app-ikon, Talent-farve) → Master Game Design & Development Specification → afslut idéfasen. Implementeringsstart godkendes særskilt.

## Plan/12c godkendt som arbejdsmodel (ejeren, 5. dec 2026; opfølgning i plan/12d)
- **Kapacitet:** start med 5 samtidige sessioner; opskalér efter faktisk forbrug i Claude Max. Hensyn til både 5-timersgrænsen og ugegrænsen; **der skal fortsat være kapacitet til ejerens øvrige arbejde i Claude.** Ingen tilkøb af kapacitet, API-forbrug eller yderligere Replit Agent-udgifter.
- **TestFlight:** de fem interne builds godkendt som udviklingsstruktur; ejeren vil opleve nye funktioner og design løbende. **"FC Inc." som visningsnavn, Shop via saldoen og rettede tællere må indgå i TF1.**
- **Undersøg separat intern testapp** med eget bundle-ID og egne testdata (fordele, ulemper, omkostninger, konsekvenser for køb og migration). **Opret ikke noget endnu.** → plan/12d §2.
- **Masterdokument i to godkendelsesdele.** Del A: teknisk fundament, savearkitektur og migration, navigation og designsystem, brugeroplevelse, eksisterende funktioner og nødvendige rettelser. Del B: nye spilmekanikker, økonomi, alder og generationsskifte, talentudvikling, transfers, dynasti, pokalturnering, stadionudvikling, købsværdi. Undersøg hvilke del A-opgaver der sikkert kan udvikles før del B er godkendt; intet dobbeltarbejde eller løsninger der må omskrives efter kalibreringen. → plan/12d §3.
- **Kalender:** mål om implementeringsstart før jul, hvis godkendelser og forudsætninger er på plads. Efter særskilt implementeringsgodkendelse må agenterne arbejde på isolerede udviklingsgrene uden løbende merges. Ingen garanti for ejerens tilgængelighed i julen.
- Godkendelsespakke-skabelon og samlede godkendelser accepteret.
- Fortsat kun godkendelse af arbejdsmodellen. Build A urørt. Ingen merges, builds, deploys, nye omkostninger eller ændringer i App Store Connect uden godkendelse.

## Plan/12d godkendt som arbejdsmodel (ejeren, 5. dec 2026; opfølgning i plan/12e)
- **Kapacitetsgrænser godkendt** (maks. ≈ 60 % af ugeforbruget, stop ved ≈ 70 % af 5-timersvinduet, "pause agenter"). Projektet må ikke beslaglægge ejerens øvrige adgang til Claude. Ingen ekstra betalt kapacitet eller API-forbrug. Forbruget aflæses manuelt af ejeren.
- **Separat testapp "FC Inc. Test" ønsket som udgangspunkt** – side om side med den almindelige app og på sigt permanent internt udviklingsmiljø. Testikon tydeligt adskilt (TEST-markering). Adskilt eller sikkert isoleret: bundle-ID, lokale saves, testdata, betalinger, RevenueCat-konfiguration, servermiljø og wallets, reklamer. **Testappen må aldrig kunne gennemføre rigtige produktionskøb eller ændre produktionsdata.**
- Undersøg genbrug af eksisterende staging (undgå unødige serveromkostninger). Undersøg sikker save-eksport/-import (teknisk undersøgelse, ikke godkendt brugerfunktion). **Første reelle migrationstest med det oprindelige bundle-ID må ikke vente til TF5** – plan for tidligere, kontrolleret test. → plan/12e.
- **Ingen nye apps, produkter, certifikater eller servere oprettes**, før faktiske omkostninger og tekniske konsekvenser er afklaret.
- **Masterdokument del A/B godkendt.** Sikkert del A-arbejde kan efter særskilt implementeringsgodkendelse påbegyndes, mens del B færdiggøres. Ingen hårdkodede økonomiske værdier, unødvendigt dobbeltarbejde eller afhængigheder af ikke-godkendte mekanikker.
- **Kalender:** fortsat mål om implementeringsstart før jul. Første nye TestFlight-build ca. 4.–15. januar er et foreløbigt mål, ikke en bindende deadline.
- Næste skridt: afslut kalibreringen og færdiggør masterdokumentet. Build A urørt. Ingen implementering, merges, builds, deploys eller nye omkostninger uden særskilt godkendelse.

## App-ikon (ejeren, 5. dec 2026)
- Ejeren ønsker et ikon, der ser **mere professionelt ud**. Hverken det nuværende ikon eller prototyperne A/A′ (design H) er godkendt. Designteamet laver en ny runde (design I-ikon): 4–6 originale koncepter, heriblandt en forenklet videreudvikling af det nuværende motiv af hensyn til genkendelse, i realistiske størrelser på lys og mørk hjemmeskærm. Ingen betalte tjenester; ingen ændring i appen før godkendelse.

## Beslutninger efter afsluttende kalibrering (ejeren, 5. dec 2026; grundlag plan/13)
- **B1 – godkendt.** Stjernekraft (D1) og gyldne årgange (D2) med gradvis indfasning Div 20 → Div 1. Gyldne årgange og karriereprofiler skal understøtte naturlige storhedstider, generationsskifte, tilbagegang og genopbygning. `starMig` godkendt som udgangspunkt; den endelige migration skal løse B5.
- **B2 – prog 40 godkendt som kalibreret udgangspunkt.** Finjusteres sammen med talentrapporten, før den låses. Den lille margin til balancegrænserne skal dokumenteres.
- **B3 – godkendt.** Talentrapport hver 3. kampdag og første trup som i plan/13. Frivillig, reelle strategiske valg; ingen gentagelsesopgave eller tvungen popup.
- **B4 – fairness vurderes på sportslige og økonomiske udfald.** Ejeren skrev "G3 godkendes som måleprincip"; koordinatorens tolkning (afventer bekræftelse): udfaldsportene (G2/G6/G7 + styrke ≤ +5 %) er afgørende; G3 (købt/tjent) rapporteres fortsat som nøgletal. Empire = 40 min aktiv indtjening er **foreløbigt kalibreret udgangspunkt, ikke endeligt produktbeløb**. Undersøg hvad ét køb konkret muliggør af investeringer på forskellige stadier; et køb skal give mærkbar økonomisk handlefrihed uden at garantere sportslig succes; kan spilleren ikke bruge pengene meningsfuldt, indgår det i vurderingen af pakkens værdi. Ingen ændringer af produkter eller priser før de faktiske App Store-priser er verificeret.
- **B5 – migrationsdykket accepteres ikke.** Undersøg migrationsmodel der: bevarer eksisterende spilleres sportslige værdi i videst muligt omfang; tildeler alder og positioner under hensyn til eksisterende trupstruktur; indfaser nye mekanikker uden pludselige sportslige sammenbrud; ikke giver permanente særfordele; ikke skaber økonomiske exploits; bevarer historik, investeringer og identitet. Undersøg samtidig bedre lønindfasning for de mest udsatte gamle saves (ubetalt løn 20–26 % er en væsentlig bekymring). **Krav før offentlig lancering**; blokerer ikke sikkert del A-arbejde.
- **B6 – pakkestige afventer** verificering af faktiske App Store-priser.
- **Fastholdt:** individuelle fødselsdage; overgangsgruppe med 6 kampdages frist; ingen offlinekampe eller automatiske offlinesalg; F2 som synlig advarsel uden automatisk salg; seks grafiske stadiontrin; stadionringe finansieret af optjente penge; ingen permanent selvforstærkende økonomisk fordel.
- **Idéstop:** ingen nye funktioner nu. Del A færdiggøres som planlagt; del B indarbejder ovenstående og de resterende afgrænsede balanceproblemer. Fokus: færdiggøre, kvalitetssikre og implementere det aftalte koncept. Build A 1.2.0 urørt. Ingen implementering, merges, builds, deploys eller nye omkostninger uden særskilt godkendelse.

## B4-tolkning bekræftet og B5-mål godkendt (ejeren, 5. dec 2026)
- **B4 bekræftet:** G3 måles og rapporteres fortsat, men er **ikke en selvstændig, blokerende grænse**. Fairness afgøres primært af sportslige og økonomiske udfald. Grundprincip: køb giver mærkbar økonomisk handlefrihed; køb må gerne fremskynde klubbens udvikling; køb må aldrig garantere sportslig succes; **gratis spillere skal kunne opnå de samme sportslige resultater gennem dygtig klubledelse.** Empire = 40 min aktiv indtjening fastholdes som foreløbigt udgangspunkt.
- **B5-mål godkendt:** højst 5 % styrketab i de første 6 timer som følge af migrationen; ingen nedrykninger, der alene skyldes opdateringen; højst 10 % ubetalt løn i de første 60 timer. Almindelige sportslige nedrykninger skal fortsat være mulige. Målene opfyldes gennem en fair overgangsmodel – ikke kunstig beskyttelse mod nederlag eller permanente særfordele.
- Fortsæt de fire igangværende undersøgelser og del A. Luk de resterende balanceproblemer; ingen nye funktioner. Build A urørt; ingen implementering, merges, builds eller nye omkostninger uden særskilt godkendelse.

## Priser aflæst (ejeren, 5. dec 2026; skærmbillede fra Build A på fysisk iPhone, Apple sandbox)
- Small $0,99 · Club $1,99 · Major $4,99 · Elite $9,99 · Empire $19,99 (StoreKit, USD-storefront). Kilde: ejerens skærmbillede af Business-fanen. Remove Ads-prisen var ikke synlig.
- Koordinatorens note: kodens `rewardMinutes` 12/30/70/150/340 giver pr. dollar 12,1/15,1/14,0/15,0/17,0 – **Major giver mindre pr. dollar end Club** (ikke-monoton stige). Sendt til B4/B6-analysen (plan/14). Ingen ændring af produkter eller priser.

## Priser fastlagt som beregningsgrundlag (ejeren, 5. dec 2026)
- **Small 9 DKK · Club 19 DKK · Major 39 DKK · Elite 79 DKK · Empire 179 DKK · Remove Ads 39 DKK.** Fastholdes som beregningsgrundlag. **Pengepakkernes indhold og oplevede købsværdi kalibreres – ikke priserne.**
- Endelig kontrol af priserne i App Store Connect foretages før lancering og må ikke forsinke udviklingsplanen eller masterdokumentet.
- Rettelse til forrige notat: i DKK er stigen monoton (`rewardMinutes` 12/30/70/150/340 → 1,33/1,58/1,79/1,90/1,90 min pr. DKK; Empire 400 → 2,23). "Major ikke-monoton" skyldtes USD-pristrinene og trækkes tilbage. Elite og Empire er i dag lige gode pr. DKK.

## App-ikon – retning (ejeren, 5. dec 2026; grundlag design I-ikon `8d635eb`)
- Ejeren foretrækker **A · Projektørskjold** ("jeg synes bolden ser sjov ud" – ingen bold i ikonet). Designteamet laver én forfiningsrunde (A3) med fokus på læsbarhed i små størrelser (projektørerne) og højere finish; ejeren vælger derefter den endelige variant. Appens ikon ændres ikke før godkendelse.

## App-ikon valgt (ejeren, 5. dec 2026; grundlag design I-ikon `d2ea3da`, ark 02-retning-A)
- **Ejeren vælger A3c** (krone på guldskjold, grøn bane, lyskegler): "Ikon A3c klart bedst." Designteamet havde fravalgt A3c pga. kronens takker ved 58 px; der laves én afsluttende finpudsning, der gør kronen enklere og kraftigere i små størrelser uden at ændre udtrykket. Appens ikon (`icon.png`, `app.json`) ændres først ved implementering efter særskilt godkendelse. Evt. illustrator kræver særskilt godkendelse (omkostning).
- **Endeligt valg (ejeren, 5. dec 2026):** A3c med **krone med 3 takker** (`A3c2-krone-3takker`, design I-ikon `5fe9c0a`, inkl. iOS 18 mørk/tonet). Ikonet er dermed besluttet (BP3 ikon). Afventer særskilt godkendelse: evt. illustrator til produktionsfil (omkostning) og varemærketjek før lancering; skift af `icon.png` sker ved implementering.
- **Ingen illustrator (ejeren, 5. dec 2026):** den håndtegnede A3c-fil (3 takker) bruges som den er; ingen ekstern illustration eller omkostning. Ved implementering: eksport af 1024-master + mørk/tonet variant fra SVG, kontrol på fysisk iPhone i TestFlight. Varemærketjek før lancering står fortsat åbent.

## Talent-farve og del A-åbne punkter (ejeren, 5. dec 2026)
- **Talent-farve (hindbær) godkendt** (design H, ark 02). Dermed er BP3 (ikon + Talent-farve) afsluttet; kunstretning for 6 stadiontrin følger design H.
- **Masterdokument del A §15: alle 8 anbefalinger godkendt:**
  1. "Season {senior} · Youth round x/10" i hubben; historik i klubsæson; "Y31" kun hvor en ungdomsturnering skal skelnes; "Pre-season" før første seniorsæson.
  2. Stadiontrin 1–5 efter tribunernes gennemsnit (eksisterende `visualStages()`); trin 6 åbnes med del B.
  3. Testapp: hybridmodel; indtil testappen er oprettet, installeres testbuilds kun på sekundær iPhone. (Oprettelse afventer stadig omkostningsafklaring.)
  4. Stagingtest af sikkerhedsrettelsen før 31.12, hvis den godkendes i tide; ellers S0 + S1. (Selve deployet kræver fortsat særskilt godkendelse.)
  5. Save: 400 KB hård T3-grænse i del A; 250 KB som mål vurderet i del B.
  6. Typografi som design H/F (Big Shoulders fra 15 pt, højst 4 betydende cifre, 12 pt-undtagelser), med læsbarhedstest på fysiske iPhones før låsning.
  7. Del A-tællere i egen lille sektion `clk` rev 1; `rec` urørt til del B.
  8. Milestones i History (Trophy Room); integrationsgren `390eac2` + sikkerhedsgrenen (`e8ef33d`).
- Del A er dermed klar til endelig godkendelse som helhed (version A-1.0). Implementeringsstart kræver fortsat særskilt godkendelse.

## Masterdokument del A godkendt (ejeren, 5. dec 2026)
- **`master/MASTER-del-A.md` godkendt samlet som version A-1.0.** Ændringer herefter kræver ny version og ejergodkendelse; krav-ID'er ændres ikke.
- Godkendelsen er af specifikationen, **ikke** af implementeringsstart. Implementering, merges, builds, deploys og nye omkostninger kræver fortsat særskilt godkendelse. Build A 1.2.0 urørt.

## Implementeringsstart for del A godkendt (ejeren, 5. dec 2026: "hurtigst muligt")
- Integrationsgren `claude/next-integration` oprettet fra `e8ef33d` (= `390eac2` + sikkerhedsrettelsen, fast-forward, ingen merge). Koordinering, bølge 1 og filejerskab: `claude/next-integration:CLAUDE_REVIEW/impl/00-KOORDINERING.md` (`ed38419`), kopi af MASTER-del-A-1.0.
- **Bølge 1 startet:** Dev-1 WP02 save-rammeværk (`claude/wp02-save-framework`), Dev-2 WP04 flag/kill-switch + TUNING (`claude/wp04-flags-config`), Test WP03 CI + uafhængige save-tests (`claude/wp03-ci-tests`). Review starter, når de første leverancer er klar (5-sessionsramme inkl. igangværende del B-simulering).
- Fortsat ikke omfattet: merges, builds/TestFlight, deploys, App Store Connect/RevenueCat/AdMob, nye omkostninger, oprettelse af testapp. Build A urørt.

## Anmodning om revurdering af tidsplanen (ejeren, 5. dec 2026)
- Ejeren undrer sig over 18–19 uger; ønsker kritisk revurdering (genbrug, reel nyudvikling, parallelisering, administration, menneskelig vs. faktisk Claude Code-hastighed, hvad hindrer 4–6 uger). Ingen kompromis med kvalitet, sikkerhed eller spiloplevelse, men intet unødvendigt bureaukrati. Når masterdokumentet er færdigt, flyttes fokus fra planlægning til implementering. **Tidsplanen revurderes efter de første 7 dages faktiske udvikling.** Revurderingen er ikke en godkendelse af implementeringsstart (del A kører under godkendelsen fra 5.12). → plan/15.

## Revideret tidsplan godkendt som arbejdsgrundlag (ejeren, 5. dec 2026; grundlag plan/15)
- Godkendt: hyppigere batchgodkendelser, når ejeren er tilgængelig; samlet godkendelse af del B uden yderligere idérunder; minimal, men tilstrækkelig dokumentation; fortsat parallel udvikling, hvor afhængighederne tillader det; revurdering efter 7 dages faktisk udvikling.
- Fastholdt: uafhængigt review, automatiserede tests, fysisk iPhone-test og beskyttelse af eksisterende saves.
- Agenterne skal så vidt muligt arbejde selvstændigt, uden at ejeren skal sidde ved computeren hver aften. Ingen nye funktioner; fokus er implementering, kvalitetssikring og lancering.
- Del B kræver særskilt godkendelse. Ingen ekstra omkostninger, ændringer af produktionsmiljøet eller offentlig udgivelse uden godkendelse.

## Mål: offentlig lancering 20. december 2026 (ejeren, 5. dec 2026)
- Ejeren ønsker at arbejde hen imod offentlig lancering inden jul, gerne 20. dec. Intensiv parallel udvikling; masterdokument hurtigst muligt; luk idéfasen; genbrug; minimal dokumentation; tests og review sideløbende; samlede godkendelser; undgå ventetid. Undersøg færre TestFlight-builds. Konkret kritisk vej. Alle aftalte funktioner som udgangspunkt; funktioner, der reelt forhindrer lancering inden jul, identificeres konkret til ejerens beslutning. Intet kompromis med stabilitet, saves, betalinger eller spilbalance. 20. dec er en målsætning, ikke en grund til at springe nødvendige tests over. Ingen ekstra omkostninger; del B og offentlig udgivelse kræver særskilt godkendelse. → plan/16.

## Lanceringsomfang: "L1 plus", fuld lancering (ejeren, 5. dec 2026; grundlag plan/16)
- **L1 plus** valgt. Koordinatorens fortolkning (kan rettes af ejeren): L1 (del A fuldt; motor og økonomi = RC 1.2.0) **plus** lavrisiko-UI på eksisterende mekanik: direkte handlinger, multivalg og Fortryd på eksisterende sælg/træn/forfrem (WP16-delen), basis-History-hub med eksisterende data (Trophy Room, rekorder, sæsonarkiv) og visningen "≈ N min indtægt". Intet, der ændrer motor, økonomi eller balance. Del B → 2.1.
- **Appen er ikke udgivet offentligt**; kun ejeren spiller. Der findes ingen offentlige saves. Ejerens eget save beskyttes fortsat (iCloud-backup før hver testbuild) og tur-retur-testen med 1.2.0 bevares.
- **Fuld lancering:** køb og annoncer aktive fra lancering. Hvert produktionsskridt kræver fortsat ejerens udtrykkelige godkendelse: produktionsdeploy, RevenueCat-webhookverificering, aktiveringspost i produktionsdatabasen, AdMob live, App Store Connect-indhold, indsendelse og udgivelse.

## Bred godkendelse til merge, builds og mere kapacitet (ejeren, 5. dec 2026)
- Ejeren: "Jeg er klar på at sætte mere ind og er tryg ved du merger og builder og det der skal til. Er der noget jeg er imod, så ændrer vi det. Ellers er der grønt lys og godkendelser i det omfang det styrker og forbedrer spillet."
- **Koordinatorens fortolkning (gældende indtil ejeren retter den):**
  - Godkendt uden yderligere spørgsmål: merge af arbejdspakker til `claude/next-integration`, når uafhængigt review er grønt og T1/T2 faktisk er kørt grønne; interne builds (TF-A, RC) til TestFlight-intern test; flere agenter (2. reviewer, lanceringsforberedelse); kapacitetsloft hævet til ca. 80 % af ugeforbruget frem til 16/12.
  - Merge til `main` sker først ved release candidate og varsles ejeren forinden. Build A / RC 1.2.0 røres fortsat ikke.
  - **Kræver fortsat udtrykkeligt ja pr. handling** (irreversibelt eller udadvendt): deploy til produktion, aktiveringspost i produktionsdatabasen, aktivering af rigtige køb, AdMob live, ændringer i RevenueCat/AdMob/App Store Connect, indsendelse til App Review, offentlig udgivelse, nye omkostninger, del B. Disse samles i én pakke ca. 14.–15/12.
  - Kvalitetskrav uændret: review, tests, iPhone-test og save-beskyttelse springes aldrig over.

## Del B-simulering parkeret (koordinator, 5. dec 2026)
- Plan/14 stoppet delvist for at spare kapacitet til lanceringen (`28f7840`): B5-model REC lukker styrkedykket (−3 til −5 %), men målene for nedrykninger og ubetalte lønninger er ikke nået; B2/B4/B6 delvise. Ejerbeslutningerne i plan/14 §6 tages op ved del B-godkendelsen til 2.1, ikke før lanceringen.
- Lanceringen (2.0.0) bruger uændret RC-indhold i pengepakkerne (12/30/70/150/340 minutter) og de faste DKK-priser.

## Lanceringsspørgsmål besvaret (ejeren, 5. dec 2026)
- Højeste uploadede build er 7 → TF-A får build 8. 1.1.0 har aldrig været offentligt udgivet.
- Privatlivspolitik: dataansvarlig er ejeren personligt (navn, adresse og e-mail givet af ejeren til politikken; intet CVR endnu). Copyright: "© 2026 AS Studio". Politikken publiceres af ejeren på as-studio.dk før 16/12.
- RevenueCat Test Store-nøglen ligger formentlig stadig i `.replit`. Håndteres i produktionspakken (rotation kræver særskilt ja).
- Ukendt om Replit logger IP-adresser; politikken formuleres generelt om hostingudbyderens sikkerhedslogs.
- **Anbefalinger a–i godkendt:** "Beer" → "Soft Drinks" (alder 4+); testreklame-teksten må aldrig ses af Apples reviewer; navn "Football Club Inc: Idle Tycoon" + undertitel "Youth Academy & Stadium Sim"; produktionskøb kun fra min-version 2.0.0; endeligt build via EAS fra ejerens PC; købsdata højst 5 år; anonymt shop-ID/købshistorik "Not linked"; reklamevalg via eksisterende sted i Shop; `usesNonExemptEncryption: false`.
- Ejeren godkender reviewrettelserne (WP14a, WP16-lite, shop-income).

## Ekstra forbrug købt; kendt fejl i RC 1.2.0 (5. dec 2026)
- Ejeren har købt ekstra forbrug efter at have ramt ugegrænsen (nulstilling 9/12 kl. 14 UTC). Agenterne genoptaget, hvor de slap.
- Natlig T2 (t2-seeds) rød på `3c64be2`: `league-fuzz` seed 15838 – `cal.next` ændres ved genindlæsning af save skrevet af gammel build 9f88976. **Reproduceret på frosset RC `390eac2`** → fejlen findes allerede i 1.2.0/Build A, ikke forårsaget af del A. Testen svækkes ikke.
- Årsagsanalyse (uden kodeændring) sat i gang. En rettelse rører kampplanlægning (offline-kampafvikling) og kræver ejerens særskilte godkendelse.
- Ejeren: "Ja til fejlsøgning af kampdag." Godkender årsagsanalysen. Selve rettelsen forelægges som konkret forslag til særskilt godkendelse; offlineprincippet røres ikke.

## Ultra, fremrykket lancering, kampdagsrettelse godkendt (ejeren, 6. dec 2026)
- Ejeren har opgraderet til Ultra; arbejdet genoptages fra hvor agenterne stoppede, uden gentagelse.
- **Nyt mål: lancering 10. december eller tidligere, hvis kvaliteten tillader det.** Intet kompromis med kvalitet.
- **"Ja til rettelse af kampdag"**: rettelse efter `claude/wp03-ci-tests:CLAUDE_REVIEW/impl/analyse-cal-next.md` §4 med de 5 tests i §5. Offlineprincippet uændret.
- Prioritet 1: færdiggør pakke 2 (rettelser, kampdag, review af saldo, samlet test, merge). Prioritet 2: forslag til mindre forbedringer (oplevelse, økonomi, historik, UX, langtidsmotivation) med effekt/tid/risiko – **forelægges før implementering**. Prioritet 3: lanceringskvalitet (saves, køb/reklamer/privatliv, stabilitet/performance), TF-A, iPhone-testvejledning, App Store-indsendelse.
- Parallelle agenter tilladt, hvor det reelt fremskynder; undgå dobbeltarbejde og unødigt forbrug.

## Parallelt efter pakke 2 (ejeren, 6. dec 2026)
- Når pakke 2 er grøn og samlet: (1) TF-A klargøres og bygges; parallelt (2) uafhængig gennemgang af samlet kvalitet og underholdningsværdi, (3) vurdering af UX, progression og økonomi på kort og lang sigt, (4) visuel gennemgang (fremstår det som et professionelt, kommercielt produkt?), (5) prioriteret liste over mindre forbedringer før lancering.
- Punkt 2–5 må ikke forsinke TF-A. Ingen nye forbedringer implementeres uden ejerens godkendelse. Mål: lancering hurtigst muligt, gerne før 10. dec.
- **TF-A-build godkendt på forhånd** (ejeren, 6. dec 2026): når pakke 2 er samlet, alle tests grønne og resterende rettelser godkendt (review). Ingen yderligere godkendelse nødvendig; ejeren skal blot have besked, når versionen er klar i TestFlight. Bemærk: buildet kræver ejerens lokale signeringsfiler (credentialsSource local), så selve kommandoen køres fra ejerens PC, medmindre ejeren vælger en anden løsning.

## Forbedringer før lancering godkendt (ejeren, 6. dec 2026; grundlag plan/17 d99f56d)
- **A1, A2, A3, A5 godkendt.** A1 korrekt sæsonbesked (oprykning/nedrykning/mesterskab går forud for "retired"); A2 CHAMPIONS-variant; A3 "≈ N min of passive income"; A5 nulpunktsmåling ved lancering (ingen kode).
- **A4 godkendt med justering:** mindre præmiebeløb må nedtones visuelt, men **ikke skjules** – spilleren skal fortsat kunne se, hvad klubben har modtaget.
- Mesterskaber og oprykninger må gerne præsenteres visuelt stort, tilfredsstillende og motiverende (kun præsentation; respekter Reduce Motion).
- **Ny analyse (spildesign):** årsager til plateau efter ~2 uger; mekanikker der mister betydning; hvornår penge, investeringer og sportslige resultater mister værdi; meningsfulde mål efter sæson 25/50/100/200; fastholdelse uden kunstige begrænsninger, overdreven grind eller købskrav. Ambition: underholdning i flere måneder. Konkrete forslag med effekt/tid/risiko. **Ingen ændringer i spilmotor eller økonomi uden ejerens godkendelse.** Må ikke forsinke TF-A eller lancering.

## Ejerens svar på udestående punkter (6. dec 2026)
1. Flagoversigt med anbefalet lanceringsstatus udarbejdes (launch-agent, claude/launch-prep flag-oversigt.md). **Endelig godkendelse først efter TF-A-test.**
2. Privatlivspolitik leveret som uploadklar HTML (privacy.html, "Last updated: 6 December 2026") til udgivelse på AS Studio af ejeren.
3. Migrationer 0001/0002: undersøges read-only. **Ingen ændringer i produktionsdatabasen uden ejerens godkendelse**; ingen forbindelse til produktion fra agenter.
4. Option B: ejeren er positiv. Trinvis vejledning udarbejdes (mindst mulige rettigheder; hemmeligheder aldrig i GitHub/kildekode; ingen certifikater slettes/tilbagekaldes). Opsætning foretages af ejeren.
5. Ejeren accepterer, at 10. dec er ambitiøs, og at en Apple-afvisning kan forsinke. **Kvaliteten må ikke tilsidesættes for datoen.**
Prioritet: TF-A, visuel gennemgang, produktgennemgang, langtidsanalyse.

## TF-A og fysisk iPhone-test (ejeren, 6. dec 2026)
- Ejeren beder om TF-A fra **77794eb**. Buildet startes fra ejerens PC (lokale signeringsfiler; Option B ikke sat op endnu) efter testflight/30-tf-a-hjemme.md.
- **Krav:** alle efterfølgende ændringer (kampdagsfix, sæsonbanner, produktionsprofil, fejlrettelser fra produktgennemgangen m.m.) skal testes på en **fysisk iPhone** før endelig lancering. Konsekvens: mindst én TF-B-build (build ≥ 9) med alle ændringer før produktionsbuildet; produktionsbuildet får et build-nummer over TF-B.

## TF-A bygget og installeret (ejeren, 6. dec 2026)
- 2.0.0 (8) fra 77794eb bygget med lokale signeringsfiler, uploadet til TestFlight og installeret på ejerens iPhone uden fejl.
- Første observationer (1 Youth League-boks for stor, ønskes sammenfoldelig og lukket som standard; 2 veje/parkering uden for grunden; 3 statuslinje-kontrast; 4 uudnyttet plads under knapper på Club; 5 bundmenu-overlap på Squad; 6 afkortede spillernavne) undersøges mod TF-B. **Ingen kodeændringer endnu.**
- **TF-B må ikke bygges endnu.** Ejeren ønsker samlet oversigt over D2, D5, F1–F7, L1–L4.

## Masterbestilling runde 3 (ejeren, 6. dec 2026) – status: Beslutning godkendt
- **Alle 13 punkter godkendt til 2.0.0 (før offentlig lancering):** D2, D5, F1–F7, L1–L4. Tidligere 2.0.1-plan erstattet. Kvalitet går forud for datoen; 10. dec er ønske, ikke deadline.
- D2: fjern `squad.directActions`, `squad.multiSelectUndo`, `ui.consequences`, `save.exportInternal` fra TF-B- og produktionslister; ikke annonceres; kode bevares; verificér at øvrige flag har effekt.
- D5: "Season N" = seniorsæson; What's New-forklaring **og** separat ungdomssæson hvor naturligt; ingen historik tabt.
- F1 (høj prioritet): Road to League synlig straks, genveje til næste skridt, forklaring af låste handlinger, altid et næste mål; praktiske tests 5/15/30/60 min; ingen ændring af startbeløb/økonomi/regler.
- F2: diskret, kortvarigt, ikke-blokerende resultatbanner (resultat, kampdagsindtægt, sejr/uafgjort/nederlag tydeligt, Reduce Motion, ingen overlap med sæsonbanner, ingen kø efter fravær).
- F3: ensartet topområde på Club/Squad/League/Business/History; safe areas; grundig regression.
- F4: hele League-forenklingen inkl. COOLDOWN og tilsvarende layoutproblemer.
- F5: professionel butik (kort, ikoner, tydelige priser/indhold, dokumenterbar bedste værdi fremhævet, juridisk info let tilgængelig); priser/produkter/økonomi uændret; ingen vildledende rabatter eller tidspres; fuld købsregression. **A-NAV-15-fejlbeskeder er ikke endeligt godkendt** – indgår i TF-B-test.
- F6: visuelt Trophy Room; bevar alt optjent; koordinér med L2.
- F7: Contact Support + version og build hentet automatisk; supportmail under as-studio.dk, forslag support@as-studio.dk – **skal oprettes, verificeres og godkendes af ejeren før produktion**; ingen automatisk afsendelse af data uden aktiv accept.
- L1: kapacitet, efterspørgsel, udsolgt, næste udvidelse, økonomisk effekt, tilbagebetalingstid (ærligt når den ikke kan beregnes); ingen økonomiændring.
- L2: Div 1-rekorder; kun rekonstruktion hvor data understøtter det; intet opdigtet.
- L3: aldersprofil 1/3/5 sæsoner, sammenfoldeligt kort på Squad; skeln sikkert/forventet.
- L4: flere meningsfulde badge-trin; bevar optjente; ingen økonomiske belønninger.
- TF-A-01..06 rettes iht. ejerens beskrivelse (Youth League-boks sammenfoldet som standard; geometri for veje/parkering tilpasses, ikke beskæres; statuslinje-kontrast på alle skærme; skærmplads koordineres med F3/L1; bundmenu/scroll på alle skærme; lange navne læsbare med adgang til fuldt navn). Youth League-spillertal 0 er **ikke** en fejl; ingen ændring af fordeling/motor.
- Ikke godkendt i denne runde: L5, L7, L8. Ingen nye betalte funktioner.
- Release: TF-B (build 9) klargøres og **stoppes før build** til ejerens godkendelse; produktion (build ≥ 10) og Submit for Review kun med udtrykkelig godkendelse.
- Statusbegreber: Beslutning godkendt · Implementeret · Automatisk testet · Uafhængigt gennemgået · Testet på fysisk iPhone · Endeligt godkendt af ejeren.
- Koordinatoren træffer mindre tekniske/visuelle beslutninger inden for rammerne (fx TF-A-06-løsning).

## F7 supportmail ændret (ejeren, 6. dec 2026)
- Supportadresse: **kontakt@as-studio.dk** (eksisterende adresse). Der oprettes **ikke** en support@as-studio.dk.
- Knappen hedder fortsat "Contact Support". Emnefelt sættes automatisk til "Football Club Inc. – Support".
- Ejeren bekræfter, at adressen findes og er i brug → markeres som verificeret; produktionsspærren kræver præcis denne adresse.

## Godkendelser og rammer (ejeren, 6. dec 2026, aften) – status: Beslutning godkendt
- **Godkendt design/funktion:** ensartet topområde på alle fem faner; NET under saldoen; optimeret plads over bundmenuen; nyt butiksdesign; Best value ud fra faktiske priser; Contact Support; synligt og redigerbart versionsnummer i supportmailen; ny vej-/parkeringsgeometri; stadionmål med tilbagebetalingstid; introduktion med næste mål; direkte handlinger fra målknappen; kompakt kampresultatbanner.
- **Krav:** tilbagebetalingstid medregner alle reelle ekstra indtægter og relevante ekstra omkostninger; ingen falsk præcision. "Make room" må aldrig sælge/fjerne en spiller ved et utilsigtet enkelttryk. Pris skal fremgå tydeligt før direkte køb og investeringer.
- **Privatliv/support:** kontakt@as-studio.dk fastholdes; supportside i HTML udarbejdes; **Apples standard-EULA** anvendes, ingen egne vilkår før lancering medmindre krav opstår. Kontrol af Googles samtykkeflow, mindreårige, SDK'er og App Store Privacy bestilt.
- **LærerLab-dump = sikkerhedsopgave:** kortlæg uden at åbne/sprede; sikr at FC Inc. ikke kan uploade dump eller historik; fremlæg oprydningsplan; LærerLab-projekt, database og repo må ikke ændres. Webhook-testhemmeligheder kontrolleres uden at vise værdier.
- Overlap mellem meget store stadioner og parkering: **senere forbedring**, forsinker ikke lancering medmindre funktionel fejl.
- Ingen nye funktioner eller unødvendige analyser. **Mål: offentlig lancering 20. december 2026.**

## Privatlivspolitik og supportside: krav før offentliggørelse (ejeren, 6. dec 2026)
- Afklares før offentliggørelse: 4+ vs målgruppe vs §9 vs AdMob-børnehåndtering; samtykkeflow præcis som beskrevet; 2/5-års opbevaring kan overholdes; iCloud-backup-påstand; shopdata og gendannelse. Permanente URL'er bevares. Kun nødvendige rettelser.
- Koordinator: alle fem kontrolleret mod koden; rettede v2-filer sendt (iCloud-påstand var forkert; "no ads" ved afslag rettet til "limited ads"; 5 år kræver årlig manuel gennemgang). Åbne ejerbeslutninger: årlig gennemgang (§7), "Last updated"-dato, AdMob GDPR-besked publiceret.

## A2-rettelser og TF-B-pakke (ejeren, 6. dec 2026) – status: Beslutning godkendt
- Alle fem A2-rettelser godkendt. Alle syv review-mutationer (M1–M7) skal fanges af testene.
- Udviklingsholdenes titler: korte, intuitive og konsekvente.
- Samlet regressionstest, visuel kontrol og kontrol af samspil efter integration (ikke kun pr. spor).
- iPhone-tjekliste praktisk og prioriteret.
- Endelig TF-B-pakke: præcist commit, testresultater, kendte fejl, GO/NO-GO-anbefaling. **Stop ved godkendelse til build af TF-B.** Ingen nye funktioner; mål 20. december.

## TF-B-pakke fremlagt (koordinator, 7. dec 2026) – status: afventer ejerens godkendelse
- TF-B-commit **`1bbaaff`** (claude/next-integration), 2.0.0 (9), profil `tf-a`, 36 flag. Pakke: `CLAUDE_REVIEW/testflight/33-tf-b-pakke.md` (a47bc14).
- Tests: fuld suite 90/0/1 @1bbaaff; T2-full 91/0/1, T2-seeds 60/60, 250 sæsoner 0 afvigelser, upgrade-path 272/272, køb 99/99, reklametiming 0 afvigelser @4f3ecb0. Slutreview + 2 delta-reviews: GO med kendte fejl.
- Anbefaling: **GO**. Der bygges intet før ejerens "godkendt build TF-B".

## TF-B godkendt til build (ejeren, 7. dec 2026) – status: Beslutning godkendt
- "godkendt build TF-B": version 2.0.0 (9), commit **`1bbaaff`**, gren `claude/next-integration`. Build-vejledning 31 og iPhone-tjekliste 32 følges.
- Den godkendte kode og konfiguration fastholdes; ingen ændringer før build.
- **Ikke godkendt:** produktionsbuild 10, produktionsændringer og offentlig lancering.

## TF-B testet og 2.0.0-funktioner endeligt godkendt (ejeren, 8. dec 2026) – status: Endeligt godkendt af ejeren
- TF-B 2.0.0 (9) fra `1bbaaff` er testet på ejerens fysiske iPhone. Ejeren: "Jeg godkender det hele. jeg har testet på iphone. ok for det hele og endelig godkendt".
- Alle punkter (D2, D5, F1–F7, L1–L4, TF-A-01..06, A-NAV-15) har status **Testet på fysisk iPhone** og **Endeligt godkendt af ejeren**.
- Ejerspørgsmålene i tjekliste 32 er besvaret "ok": nuværende formuleringer, badge-trin, Senior-badges, Club-knapper og fodnote beholdes; HUD-genvejsknapper beholdes som i RC.
- **Stadig ikke godkendt:** produktionsbuild 10, produktionsændringer (server, migrationer, RevenueCat, AdMob live, App Store Connect) og offentlig lancering. Hver kræver særskilt godkendelse.

## Produktionspakke 2.0.0 (10) godkendt (ejeren, 8. dec 2026) – status: Beslutning godkendt
- Ejeren: "Ja til det hele" til alle 18 beslutninger i `CLAUDE_REVIEW/launch/40-produktionspakke.md` §4 (claude/launch-prep, fe764d1). Dvs. bl.a.:
  - tidsplan: indsendelse 11.12., senest 14.12., manuel release søndag 20.12.;
  - politik §7 årlig gennemgang; "Last updated" = 8. december 2026; backup-udelukkelse beholdes;
  - publicering på de faste URL'er;
  - migrationstjek B1, og B2 med backup hvis de mangler;
  - serverdeploy fra 1bbaaff, RevenueCat, aktivering min-version 2.0.0 efter Apples godkendelse;
  - Test Store-nøglen roteres efter lancering;
  - AdMob live inkl. GDPR-besked;
  - build 10 + røgtest, ASC-tekster, App Privacy "Linked: Yes", screenshots;
  - staging unpublish senest 31.12.
- Hvert trin udføres stadig i rækkefølge med pakkens STOP-porte; trin der afhænger af et resultat (fx B2) fremlægges før udførelse.

## 2026-12-08 – B1-resultat og B2-vejledning fremlagt
- B1 (ejeren, read-only): `neondb`, grundtabeller findes, alle 0001/0002-objekter mangler, 0 af 3 kolonner, ingen drizzle-journal. Begge migrationer skal køres.
- B2-vejledning `CLAUDE_REVIEW/launch/44-migration-b2.md` (claude/launch-prep, 15e8b3f):
  - backup = kopi-skema `fci_backup_20261208` + T0 til Replit-gendannelse;
  - 0001 og 0002 ordret fra 1bbaaff + `SET LOCAL lock_timeout = '5s'`;
  - verifikation 4.1–4.4 inkl. rækkevis jsonb-sammenligning mod backup;
  - gendannelse G1–G5.
- Testet lokalt (PG16, skema 72d8c66, syntetiske data): alle forventede tal, idempotens, 4.4 fanger ændring, lock timeout ruller tilbage, down bevarer data. Ikke testet: Replits SQL-værktøj.
- Ejeren kører B2 selv. Ingen agent rører produktion. STOP: vi venter på skærmbilleder af 4.1–4.4 før trin C.

## 2026-12-08 – B2 trin 0 udført; 1.1 fejlede i read-only; nyt forsøg godkendt
- Ejeren: T0 = 2026-12-08T22:37:06.393Z; Replit PITR aktiveret, op til 7 dage.
- 0.4: ad_claims 0, ad_nonces 2, quotes 8, transactions 11, wallets 7, webhook_events 1, webhook_secrets 1. 0.5: 1, 0, 0.
- 1.1 fejlede, mens read-only var slået til. ROLLBACK blev først afvist af read-only; efter Enable Editing returnerede ROLLBACK intet. Backup-skemaet findes ikke. Vurdering: intet blev skrevet.
- Godkendt: 1.1 køres igen uændret, efter en read-only forkontrol (0 skemaer `fci_backup%`) og med Enable Editing slået til. Vejledning 44 har fået en note om Enable Editing (claude/launch-prep).
- Forventet i trin 4 ud fra 0.5: 1 wallet får et miljø, 0 Remove Ads-events, 0 ejere.

## 2026-12-08 – B2 1.1 forsøg 2: Replit kører kun markeret tekst
- Forkontrol: 0 backup-skemaer, Enable Editing slået til. Replit svarede "To run statements in a transaction - select multiple statements and run". Blokken blev altså ikke kørt samlet.
- Godkendt fremgangsmåde: tøm editoren, indsæt én blok ordret, Ctrl+A, Run. Gentag forkontrollen først (0). SQL'en er uændret. Vejledning 44 er opdateret med fremgangsmåden.
- Begrundelse for, at det er sikkert: 1.1 kan kontrolleres i 1.2. 0001 og 0002 bruger kun IF NOT EXISTS og ON CONFLICT DO NOTHING, og udfyldningen rører kun NULL-værdier. Selv en delvis kørsel kan derfor fuldføres ved at køre blokken igen uden skade på eksisterende data.

## 2026-12-08 – B2: blokke tilpasset Replits SQL-konsol
- Replit afviser egne BEGIN/COMMIT: "select multiple statements and run, SQL Console will automatically wrap them in a transaction(batch)". Forkontrol 0, Enable Editing slået til, intet skrevet.
- Beslutning: `BEGIN;` og `COMMIT;` er fjernet fra 1.1, 0001, 0002 og down-blokkene. Resten er ordret fra 1bbaaff, plus `SET LOCAL lock_timeout`, som virker i Replits transaktion. Fremgangsmåden er: tøm editoren, indsæt, Ctrl+A, Run. Kør ikke ROLLBACK; efter en fejl køres trinnets kontrol.
- Reserveblokke uden `DO $$` er tilføjet. De bruges kun efter lederens OK, hvis Replit ikke kan køre `DO $$`.
- Gentestet lokalt:
  - som én samlet transaktion og uden transaktion;
  - afbrudt halvvejs og kørt igen;
  - med en fejl midt i blokken, så alt rulles tilbage;
  - med lock timeout;
  - med reserveblokkene.
  Alle tal var korrekte, og 4.4 gav 0 på alle 7 tabeller. Ikke testet: Replits konsol selv.
- Godkendt for ejeren: 1.1 køres med den nye fremgangsmåde.

## 2026-12-08 – B2: 1.1/1.2 OK; 0001-blok fejlede; 0001 køres i enkelte sætninger
- 1.1 og 1.2 er gennemført af ejeren: 7 backup-tabeller, 30 rækker = 0.4.
- Trin 2-blokken fejlede med `relation "club_empire_shop_adjustments" does not exist`; tabellen findes ikke. Lokalt genskabt: fejlen opstår præcis, når kun blokkens sidste sætning køres. Replit kørte altså ikke hele markeringen. Intet ændret.
- Beslutning: 0001 køres som reserveblokkens 4 sætninger, én ad gangen, med kontrol efter hver.
  - `SET LOCAL` er udeladt, fordi den ikke virker uden transaktion.
  - Det er acceptabelt uden atomicitet: tabellen er ny og tom, sætningerne kan køres igen, og den gamle server bruger ikke tabellen.
- Testet lokalt: hver sætning og kontrol, gentagen kørsel og at fremmednøglen virker.
- STOP-port: trin 3 (0002) fremlægges først, når kontrol 2 = t, 0, 3, 1.

## 2026-12-08 – B2: 0001 gennemført; 0002 fremlagt i enkelte sætninger
- Ejeren har kørt 0001 som 2a–2d, og alle kontroller stemte. Kontrol 2 gav t, 0, 3, 1.
- 0002 er fremlagt som 15 sætninger (3a–3o) med kontroller: K1 for struktur og K2 for data. Sætningerne er ordret fra reserveblokken (1bbaaff uden DO $$, kommentarer og SET LOCAL).
- Forventet i produktion: K1 går fra 1|0|0|0 til 3|4|4|1. K2 er 7|1|0|0 efter 3m–3o, ud fra 0.4/0.5. Derefter køres 4.1–4.4 og 4.5.
- Testet lokalt i produktionsform og med rigere data, inkl. 4.4 og gentagen kørsel.
- STOP-port: Ejeren sender 4.1–4.4, før trin C.

## 2026-12-09 – B2 godkendt; trin C-vejledning fremlagt
- **Ejerens rapport:**
  - backup af 7 tabeller med 30 rækker;
  - 0001 kørt i 2a–2d;
  - 0002 kørt i 3a–3o med alle K1/K2 som forventet;
  - 4.1 gav 5×t og 3; 4.2 gav 0|0|0; 4.3 var som forventet; 4.4 gav 0 på alle 7.
- **Godkendelse:** Lederen godkender B2 på grundlag af disse tal. Skærmbillederne, som rapporten omtaler, var ikke vedhæftet. De nøjagtige 4.3-tal er bedt om til loggen; det blokerer ikke.
- **Fund:** Replits publicering sammenligner development- og production-skemaet og kan foreslå SQL, inkl. DROP uden advarsel på tomme tabeller (Replit-dokumentation, "Publish database changes").
  - **Afbødning:** C0.2/C0.3 tager et skema-fingeraftryk, og dev skal være lig prod. C1.4 kræver, at ingen SQL godkendes.
  - **Test:** Lokalt er skemaet efter B2 identisk med drizzle-skemaet fra 1bbaaff.
- **Fund:** Shell i workspacet bruger development-databasen. C3-kommandoen i pakke 40 skal rettes før brug (åbent punkt).
- **Vejledning:** 45-trin-c-server-revenuecat.md på claude/launch-prep.
- **STOP-porte:** C0 → (OK) → C1 → (OK) → C2.1 → (OK pr. ændring) → C2.2–C2.5. Ingen produktionsændring er foretaget af agenter.

## 2026-12-09 – C0 gennemført; C1 godkendt; C2 tilpasset
- **C0 (ejeren):**
  - Den gamle server: schemaReady/webhookConfigured/ready = true.
  - Prod-fingeraftryk = reference (12/83/28/21 + 3 md5). Dev er identisk med prod.
  - main på 72d8c66, git status tom. Rollback-SHA er 72d8c66.
- **Afvigelse:** `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` findes allerede i Production app secrets (tidligere arbejde).
  - Vurdering: ufarligt for C1, fordi lås 1 (flag) og lås 3 (aktivering) mangler. Status forbliver flag_off, og der findes ingen App Store-udgave med live-køb.
- **Beslutning – C1 godkendt:** deploy 1bbaaff efter fil 45.
- **Beslutning – C2 tilpasset:** ingen ny secret og ingen dublet-webhook. Rækkefølgen er:
  1. C2.1 gennemgang (STOP);
  2. sandbox-test, hvor webhook_health kun må vise SANDBOX (viser den PRODUCTION, er de to secrets ens → STOP);
  3. production-test;
  4. først derefter ENABLE_APPLE_PRODUCTION_PURCHASES=true. Forventet status: not_activated.

## 2026-12-09 – STOP ved C1.4: Replit foreslog DROP TABLE
- **Hændelse:** C1.1–C1.3 er OK (release-2.0.0 = 1bbaaff, install og build OK). Ved Republish (ca. kl. 22.13) foreslog Replit migrationer med DROP TABLE af de fem B2-tabeller og advarede om datatab. Ejeren trykkede Cancel; intet blev godkendt.
- **Sandsynlig årsag:** Development-databasen har stadig 72d8c66-skemaet; B2 blev kun kørt i produktion. C0.3 blev sandsynligvis kørt mod produktion; det er ikke bevist endnu.
- **Ny vejledning 46:**
  - D0: kontrol af, at produktion er intakt (identitet, fingeraftryk, 4.4, aktivering 0, status uændret).
  - D1: identifikation af development i både værktøj og Shell (backup-skemaet findes kun i produktion) + fingeraftryk.
  - D2: efter godkendelse køres de originale 0001/0002-filer i development med psql i Shell, med et værn, der afviser at køre mod en database med backup-skemaet.
  - D3: Republish igen; Cancel og STOP ved enhver SQL.
- **Testet lokalt:** gammelt og nyt fingeraftryk, migrationsfilerne og værnet.
- **Ingen ændringer:** ingen push og ingen publicering, før ejeren har sendt D0/D1 og fået godkendelse.

## 2026-12-09 – D0/D1 gennemført; årsag bekræftet; D2 godkendt
- **D0, produktion intakt:** backup-skema og B2 findes, fingeraftrykket = 1bbaaff, 4.4 gav 7×0, aktivering og webhook_health er tomme, der er 7 wallets, og serveren giver stadig det gamle svar.
- **D1, development:** `heliumdb`, bruger postgres, i både værktøj og Shell. har_backup f, har_0002 f; 7/45/17/14 = antallene i 72d8c66-skemaet. De tre md5-værdier blev ikke vist som tekst; skærmbilledet, som rapporten omtaler, var ikke vedhæftet.
- **Årsag bekræftet:** Development mangler B2, og Replit ville derfor slette B2-objekterne i produktion.
- **Beslutning:** D2 er godkendt. De originale 0001/0002-filer fra 1bbaaff køres med psql i Shell. Værnet er strammet: der køres kun, hvis current_database = heliumdb og backup-skemaet ikke findes. Værnet er testet lokalt mod heliumdb, neondb med backup, en anden database og manglende forbindelse.
- **Næste STOP:** Ejeren sender D2.0–D2.5. D3 (Republish) først derefter.

## 2026-12-09 – D2 gennemført; D3 (Republish) godkendt
- **D2 (ejeren):** 0001 og 0002 er kørt i development (`heliumdb`) med COMMIT. Development og production har nu begge fingeraftrykket 12|83|da9bb1e7…|28|6844c4f5…|21|1252affe…. Production er uændret, og Enable Editing er slået fra.
- **Beslutning:** D3 er godkendt: Republish fra `release-2.0.0` = `1bbaaff`. Replit forventes ikke at vise nogen migrationer. Viser den SQL, er reglen Cancel og STOP.
- **Derefter:** C1.5–C1.9 i fil 45 og STOP før C2.1.

## 2026-12-09 – C1 deployet; C2.1 og AdMob-gennemgang godkendt sideløbende med overvågning
- **Ejeren:** Republish fra release-2.0.0 = 1bbaaff, uden migrationer. Kontrollerne viste:
  - healthz OK;
  - status inkl. `flag_off`;
  - `derivedIp: "public"`;
  - fingeraftrykket uændret;
  - aktivering 0.
  Status kl. 23.09. Overvågningen (C1.9) pågår.
- **Beslutning:** C2.1 (RevenueCat) og D-gennemgangen (AdMob D-a til D-h) er godkendt sideløbende med C1.9. Begge er kun at se, uden ændringer. Ved et problem i overvågningen stopper alt, og rollback går forud.
- **Næste STOP:** Ejeren sender C1.9-resultatet, C2.1 og D-a til D-h.

## 2026-12-10 – C1 gennemført; C2.1/D vurderet; C2.2–C2.6 og AdMob D1–D2 godkendt
- **C1.9 godkendt.** Deployment bc27ecbc er overvåget kl. 23.03–00.03: ingen 429, ingen 500 på /api/shop og ingen genstarter. De kortvarige 500 ved opstart er sundhedstjek. **C1 er gennemført.**
- **C2.1-fund:**
  - Webhook 1 og 2 mangler Transfer. Det rettes i C2.2, dækket af beslutning 8: Transfer flytter Remove Ads-ejerskab ved gendannelse.
  - Punkt a og b er ikke rapporteret og kontrolleres i C2.2.
  - Remove Ads og Empire Investment står som Missing Metadata. Det rettes i trin G før indsendelse.
  - Ingen Apple S2S-notifikationer: anbefales i G med egen godkendelse.
  - Vendor number og "track S2S purchases" er ikke nødvendige.
- **D-vurdering:** Intet skal ændres i AdMob før build 10; GDPR-beskeden er publiceret, og SSV er korrekt. D1 sammenligner annonce-id'erne med koden, D2 tjekker app-ads.txt i browseren. D3 (kobling til App Store-opslaget) sker efter release. Testenheder er ikke mulige uden ATT; reglen er i stedet: ingen klik på egne annoncer.
- **Godkendt:** C2.2–C2.6 og D1–D2 (fil 45).
- **Næste STOP:** Ejeren sender C2.2–C2.6 og D1–D2. Build 10 (E) kræver ejerens egen godkendelse ("godkendt produktion build 10"); den afhænger ikke af C2.

## 2026-12-10 – C2, D og E gennemført; GO/NO-GO
- **Ejeren:**
  - **C2:**
    - Restore behavior = Transfer; Transfer tilføjet på webhook 1 og 2.
    - Sandbox-test gav 200 og kun SANDBOX; production-test gav 200 og PRODUCTION + SANDBOX.
    - ENABLE_APPLE_PRODUCTION_PURCHASES=true + Republish.
    - Status: not_activated, ready:true; aktivering 0.
  - **D:** D1/D2 OK.
  - **E:** build 2.0.0 (10) fra 1bbaaff, profil production, 37 flag, uden test-save. Build-ID 3ed201a8-bf75-4f1a-b62d-3e49c7592582; uploadet til ASC 6840331126. Ikke indsendt.
- **Vurdering:** B, C1, C2, D og E er gennemført. Fire bekræftelser mangler (kun at se):
  - K1 Sandbox Testing Access = Anybody;
  - K2 fem events på webhook 1 og 2;
  - K3/K3b Republish uden SQL, og prod-fingeraftrykket er uændret;
  - K4 credentials.json slettet.
- **GO:**
  - F (røgtest, fil 42; skærmbilleder af klubben først, installér oven på 9) og G (fil 43), begge nu.
  - H fredag 11.12. bliver GO, når F er OK, G er komplet (alle 6 IAP Ready to Submit, Agreements Active), K1–K4 er OK, og lederen har gennemgået G.
- **NO-GO:** C3 indtil Apples godkendelse og en rettet C3-vejledning (Shell bruger heliumdb, ikke neondb).
- **Status og tidsplan:** fil 47 på claude/launch-prep.

## 2026-12-10 – Røgtest af build 10 OK; G GO
- **Ejeren:** Røgtesten efter fil 42 er gennemført på en fysisk iPhone. Punkt 1–4 og 6–10 er OK; klubben er bevaret; ingen køb.
- **Punkt 5** (Contact Support åbner ikke Mail):
  - Appens indbyggede reservevej viste adressen (`app/settings.tsx`: "No mail app could be opened. Write to kontakt@as-studio.dk.").
  - Vurdering: telefonens mail-opsætning; ingen app-fejl. Ejeren accepterer afvigelsen; ingen ny build. En valgfri Safari-mailto-kontrol er tilbudt.
- **K1–K4:** OK. K3-loggen er udokumenteret, men K3b-fingeraftrykket er uændret, så K3 er godkendt.
- **Beslutning:**
  - **G GO** efter fil 48.
  - **H GO fredag 11.12.**, når G1–G6 er færdige og lederen har gennemgået G7; ellers mandag 14.12.
  - **NO-GO:** C3 og release kræver ejerens særskilte godkendelse.

## 2026-12-10 aften – G-fase: QA af IAP-flow, App Privacy, China, Review Notes
- **IAP:** versionssiden har ingen IAP-sektion. Ifølge Apple lægger "Add for Review" kun elementer i et udkast; intet sendes før "Submit for Review". Første consumable og non-consumable skal med en ny version → samlet udkast med 7 elementer (fil 48 G6b). Status: **AFKLARET**.
- **App Privacy:** formålene udvidet med App Functionality (svindelforebyggelse) og User ID → Analytics. Tracking = No hviler på tre punkter: Apples definition, NPA uden IDFA og ingen datamæglere. Googles tabel er **IKKE VERIFICERET** herfra (DNS-blokering) → ejeren tjekker; STOP, hvis Google angiver tracking. Status: **AFVENTER EJER**.
- **China mainland:** fravælges (anbefaling; spillicens og nye erklæringer). Status: **AFVENTER EJER**.
- **Review Notes:** alle udsagn kontrolleret mod 1bbaaff. Én tilføjelse om mail-fallback foreslået. Status: **AFVENTER EJER**.
- **Screenshots:** ny pakke med 8 autentiske skærmbilleder i mørkeblå/guld ramme (fil 49). Status: **AFVENTER EJER**.
- Ingen builds, kode-, database- eller produktionsændringer. Intet indsendt.

## 2026-12-10 (sen) – App Privacy endelig tabel
- 9 datatyper; Diagnostics fik Third-Party Advertising (Googles side 7.8.2026). App Functionality og Linked=Yes er bevidst forsigtige valg. Tracking=No (ingen ATT/IDFA, tracking-domæner blokeres af iOS, NPA, ingen datamæglere).
- SDK 13.10.0 privacy manifest: **IKKE VERIFICERET** (download fra dl.google.com afvist i sessionen). Status: **AFVENTER EJER**.

## 2026-12-10 (sen) – App Privacy v2 (manifester verificeret) + ejergodkendelser
- Hentet med ejerens godkendelse: GMA 13.10.0 og UMP 3.1.0 fra dl.google.com (SHA-256 = Googles SPM-checksum), RevenueCat 5.99.0 manifest fra GitHub-tag. Status: **BESTÅET** (læst og kontrolleret).
- Tabel v2: App Functionality kun hvor UMP/RevenueCat angiver det; Developer's Advertising tilføjet (GMA); Diagnostics Linked=No. Tidligere påstand om tracking-domæner trukket tilbage (GMA-manifestet har ingen).
- Device ID: GMA-manifest tracking=true; vores konfiguration (ingen ATT, intet IDFA, NPA) → anbefalet Tracking=No. Googles interne brug af IDFV **IKKE VERIFICERET**. Status: **AFVENTER EJER**.
- Ejer godkendte: China mainland fravælges; supporttilføjelsen (ordlyd rettet til "cannot open a mail app", fallback set på enhed ved røgtest pkt. 5); screenshot-plan fil 49. Status: **GODKENDT**.

## 2026-12-10 (sen) – Tracking-dossier og tabel v3
- Tracking = No for Device ID: dokumenteret for alt, vi kontrollerer (intet ATT/IDFA, NPA, ingen mediation, IDFV tilladt efter Apple). Googles serverpraksis **IKKE VERIFICERBAR**. Anbefaling A (No, build 10). Status: **AFVENTER EJER** (ejer har på forhånd godkendt No, hvis dokumenteret).
- Publisher first-party ID er aktivt som standard i build 10: ikke tracking (udviklerbundet); slås fra i 2.0.1 som skærpelse. Status: **UDSKUDT** (2.0.1).
- Developer's Advertising or Marketing: deklareres ikke, forudsat ejeren bekræfter ingen house ads og ingen koblet Google Ads-kampagne. Status: **AFVENTER EJER**.

## 2026-12-10 (sen) – App Privacy tabel v3 godkendt
- Ejer bekræftede: ingen house ads i AdMob, ingen koblede Google Ads-kampagner → Developer's Advertising deklareres ikke.
- Tabel v3 med Tracking = No: **GODKENDT** af ejeren, med accepteret restusikkerhed om Googles interne databehandling.
- Build 10 bevares uden ATT og kun med ikke-personaliserede annoncer. Ingen ny build.
- Publisher first-party ID: **UDSKUDT** til vurdering i 2.0.1.

## 2026-12-11 – Screenshot-pakke leveret
- 8 × 2 størrelser lavet af ejerens originaler efter fil 49 (kun skalering, intet UI ændret). QA bestået. Original 1 og 2 er lavopløst (707×1536), så de anbefales erstattet. Status: **AFVENTER EJER**.
- ASC-status ifølge ejeren: build 10 tilknyttet, 6 IAP Ready for Review, udkastet har 7 elementer, intet indsendt.

## 2026-12-11 – Screenshots godkendt; G7 klargjort
- Ejer godkendte billedpakken som leveret (inkl. FC Sommer og lavere opløsning på 1 og 2). Status: **GODKENDT**.
- Fil 50: G7-tjekliste med 11 skærmbilleder og H-vejledning. H kræver Claude-GO og ejerens særskilte ja. Status: **AFVENTER EJER**.

## 2026-12-11 aften – Gamle 6 screenshots i kladden
- Ejer spurgte, om de eksisterende 6 billeder kan bruges, fordi ASC ikke tillader ændringer, mens versionen ligger i kladden. Claude har ikke set de 6 billeder. Ejeren betegnede tidligere ét billede som et misvisende stadionbillede, og det er en reel afvisningsrisiko efter 2.3.3/2.3.7. Afgørelse udskudt til billederne og G7-skærmbillederne er set. Status: **AFVENTER EJER**.

## 2026-12-11 aften – G7 afsluttet: GO til H
- Gamle 6 screenshots fjernet, 8 nye uploadet, så spørgsmålet om de gamle billeder er bortfaldet. Status: **AFSLUTTET**.
- G7 gennemgået mod fil 43/48/49/50: ingen reelle blockers. Formålene i App Privacy er ikke set enkeltvis, men kan rettes uden ny version. Description og Notes kontrolleres af ejeren (S1) lige før tryk. Status: **GO til H – Submit for Review** (kræver ejerens eget tryk).
- DSA trader status "In Review" (27 EU-lande): ingen blocker for indsendelse, men skal være godkendt før release 20.12 (ellers ikke i EU/DK). Status: **AFVENTER APPLE**.
- Fastholdt: C3 ikke aktiveret; ingen offentlig udgivelse; manuel release 20.12 efter særskilt godkendelse.

## 2026-12-13 – Appen er live; første promo-video
- Ejeren oplyser, at appen ligger i App Store (planlagt release var 20.12. Udgivelsen er ejerens beslutning og ikke set af Claude). Status: **AFSLUTTET** (release).
- Åbne punkter efter release: C3 (aktivering af produktionskøb, status ukendt for Claude), DSA trader status (EU-tilgængelighed), AdMob D3. Status: **AFVENTER EJER**.
- Promo-video 15 sek. 9:16 (1080×1920, H.264) til brug via Metricool, lavet af ægte skærmbilleder og ikonet; ingen musik. Status: **AFVENTER EJER** (godkendelse).

## 2026-12-13 – Lanceringspakke til sociale medier
- Pakke: 9 feed (4:5), 9 stories (9:16), V30, V15, 8 spørgsmålsklip, engelske captions og en 14-dages plan (14.–27.12., IG/FB/TikTok/Shorts). Kun ægte gameplay. Tekstpåstande kontrolleret mod spillet. Status: **AFVENTER EJER** (godkendelse).
- Intet udgivet. Ejeren skal bekræfte live-link, DSA og C3 før planlægning. Metricool-CSV-format er **IKKE VERIFICERET**.

## 2026-12-17 – 2.0.1 (11): bedømmelses-prompt og nyt build
- Ejerens ordre: 2.0.1 er oprettet i ASC, men Apple tager ikke 2.0.0 (10) til den. Der skal være et nyt build med Apples bedømmelses-prompt, og intet andet må ændres. Ordren er godkendelsen til build og upload.
- Kode `c7ff72d` på `claude/awesome-hawking-rwwv8y` (fra den udgivne `1bbaaff`):
  - production 2.0.1 / 11;
  - `expo-store-review` 58.0.3;
  - flag `review.prompt`: StoreKit-prompten ved PROMOTED/CHAMPIONS-banneret, mindst 1 min i forgrunden, højst én gang pr. version, fra 3. session og aldrig under køb eller reklame;
  - flag `settings.rateApp`: Rate-link i Support-kortet.
  - IAP, priser, gameplay og annonce-enheder/-hyppighed er uændret. Eneste ad-tilføjelse: den næste mellemreklame venter 60 s efter en prompt.
  - Status: **BESTÅET** (91/0/1 checks; byte-identiske save-hashes med og uden de nye flag; iOS-bundle og introspect 2.0.1/11; spillet startet i browser).
- Selve iOS-buildet og Apple-prompten er **IKKE VERIFICERET** (prompten vises aldrig i TestFlight).
- Fil 51 (build og upload på ejerens PC, som fil 41): ejeren kører den. Status: **AFVENTER EJER** ("2.0.1 (11) synlig i TestFlight").
- Ikke merget til main. Publisher first-party ID er ikke medtaget, fordi ordren siger, at reklamer skal være uændrede. Status: **UDSKUDT**.

## 2026-12-17 aften – 2.0.1 (11) bygget og uploadet
- Ejeren byggede på sin PC (C:\Users\Somme\football-club-inc, ikke C:\fci-build) efter fil 51:
  - local signing: check "alt OK";
  - introspect: 2.0.1 / 11 / dk.asstudio.footballclubinc;
  - EAS-build `4c27b15a-1360-4bbc-b078-f662c253084c`: finished, production/store, 2.0.1 (11), commit c7ff72d;
  - credentials.json slettet efter build.
  - Status: **AFSLUTTET** (build).
- EAS submit til ASC 6840331126: "successfully uploaded". Apple-behandling og synlighed i TestFlight er endnu ikke set. Status: **AFVENTER APPLE**.
- Bemærkning: ejeren delte .p12-adgangskoden i et skærmbillede i chatten. Den er ikke gengivet nogen steder. Anbefalet at skifte den på sigt. Status: **AFVENTER EJER**.
- Næste skridt (ejerens): vælg build 11 under 2.0.1, Submit for Review, og manuel release efter godkendelse.
- 2026-12-17: Ejeren bekræfter, at build 11 er synligt i TestFlight. Status: **AFSLUTTET** (upload). Næste skridt er ejerens: knyt build 11 til 2.0.1, Submit for Review og manuel release. Status: **AFVENTER EJER**.

## 2026-12-30 – Forslag til 2.0.2 og videre (fil 52)
- Ejerens ønsker: reklame efter hver kamp, belønningsreklame med ca. 20× indtægt i stedet for 20 $, løn der stiger mere pr. niveau, pokal, daglig belønning og manager/ansatte-idle.
- Fakta fra koden:
  - mellemreklame efter hver 2. seniorkamp (5 min pr. kamp);
  - belønning fast 20 $ pr. 24 t (serveren);
  - løn lineær 0,02 × niveau, så udgifterne er 7–20 % af indtægten;
  - mindste købspakke giver 12 min indtægt, så en gratis 20-minutters reklame ville undergrave den.
- Forslag:
  - 2.0.2: hver kamp med mindst 4 min imellem; reklame = 10 min × 3/dag; daglig belønning; kvadratisk lønkurve efter simulering, indfaset over 3 sæsoner;
  - 2.1: pokal;
  - 2.2/3.0: manager-prototype.
- Status: **AFVENTER EJER**. Intet bygget.

## 2026-12-30 – Ejerens beslutninger til 2.0.2; manager-koncept (fil 53)
- Belønningsreklame = 10 min indtægt (mulighed A; 3/dag med 2 t imellem antaget, kan justeres): **GODKENDT**.
- Kvadratisk lønkurve: **GODKENDT** i princippet. Endelige tal efter simulering. Status: **AFVENTER EJER**.
- Mellemreklame efter hver liga-/turneringskamp med mindst 5 min imellem: **GODKENDT**.
- Daglig belønning og pokal: **GODKENDT** (13.12-svar). Plan: daglig belønning i 2.0.2, pokal i 2.1.
- Manager-model for hele spillet med én person pr. bod (3 merch, 5 mad, billetluger, træning, vedligehold, sponsor/SoMe): koncept i fil 53. Plan: 3.0 via designrunde og prototype med én station. Status: **AFVENTER EJER** (4 spørgsmål).

## 2026-12-30 – Lønkurve simuleret (2.0.2)
- Dynamisk simulering, 50 sæsoner (seed 7, autopilot tilpasser sig den nye løn), løn = k × niveau² × 1,05^sæsoner:
  - i dag: udgifter 7–21 %;
  - k = 0,001: 24–50 %;
  - **k = 0,0015: 27–69 %, ca. 46–54 % fra sæson 20**, netto altid positiv, samme fremgang (div 2 ved sæson 30);
  - k = 0,0006: 15–31 %.
- Anbefaling: k = 0,0015. Status: **AFVENTER EJER**.
- Bemærkning: kassen vokser stadig sent i spillet (ca. 700k), fordi der mangler ting at bruge penge på. Det løses af manager-modellen (fil 53), ikke af lønnen alene.
- 2026-12-30: Lønkurve k = 0,0015 × niveau²: **GODKENDT** til 2.0.2. Til 3.0 (fil 53 §4b): trænere træner automatisk, og hver spiller har et talent (1–5 stjerner); ungdomsafdelingen og fans hænger sammen med modellen. Status: **GODKENDT** (koncept).
- 2026-12-30: 2.0.2 implementeret på `claude/awesome-hawking-rwwv8y` (ikke flettet, ikke bygget):
  - 2c9b63f `ads.everyMatch`: mellemreklame efter hver liga-/turneringskamp, mindst 5 min imellem, ingen de første 3 min. **BESTÅET** (tjek).
  - cd12668 `economy.wageCurveV2`: løn 0,0015 × niveau², indfases over 3 sæsoner. **BESTÅET** (tjek og 30-sæsoners simulering).
  - 96f02e8 `sponsor.incomeReward`: sponsorreklamen giver 10 min indtægt i stedet for 20 $. **BESTÅET** (tjek). Ingen server- eller databaseændring: serveren verificerer stadig reklamen og melder 20 $, og appen omregner. Gamle versioner er uændrede.
  - Delen "op til 3 gange om dagen" kræver ændring af serverens nedkøling (24 t) og et server-deploy, som ejeren udfører. **AFVENTER EJER**. Indtil da: 1 gang i døgnet.
  - c91d3ca `daily.reward`: daglig belønning i en 7-dages serie (5/10/15/20/30/45/60 min indtægt, mindst 20 $; mistet dag = dag 1; kun spilpenge). **BESTÅET** (tjek og web-eksport: kort vises, tryk virker, kortet forsvinder).
  - Fuld tjekkørsel: 94 bestået, 0 fejlet, 1 sprunget over (capture-office-baseline). iOS-build 2.0.2 (12): **IKKE VERIFICERET** (ikke lavet endnu).
- 2026-12-30: 3.0 manager-model, ejerens svar på fil 53 §8: figuren **går rundt** på klubkortet; en station uden ansat **står helt stille** (tjener kun, mens manageren arbejder der; offline kun bemandede stationer); prototypen må komme i **TestFlight som særskilt build** (f.eks. 3.0.0 (1)), ikke App Store uden godkendelse. Status: **GODKENDT**. Næste: designrunde (stationer, priser, løn, simulering), derefter prototype med 3 merchandise-boder, figur og én sælger.
- 2026-12-30: **Rettelse** til lønsimuleringen (k = 0,0015): "udgifter 46–54 % af indtægten" var målt mod den løbende indtægt alene. Medregnes kampdagene (billetter, mad, merch), er spillerlønnen under 1 % sent i spillet. Lønkurven gør mellemspillet langsommere (division 7 mod 4 efter 20 sæsoner) og når stadig division 2 omkring sæson 30. Godkendelsen står ved magt; ejeren er orienteret.
- 2026-12-30: Designrunde for 3.0 skrevet (fil 54, branch `claude/launch-prep`, simulering i `sim-54/`). Forslag: sælgere på 20 % provision, trænere med fast løn, træningspoint og talent, seniortrup maks 16, "hjælp til" og manager-opgaver. Prototype: Children-træning + 3 merchandise-boder + gående figur. Status: **AFVENTER EJER** (3 spørgsmål i fil 54 §7).
- 2026-12-30: Fil 54 §7 **GODKENDT** af ejeren: (1) sælgere på 20 % provision, (2) prototype = Children-træning + 3 merchandise-boder + gående figur + testknap, (3) "hjælp til" og manager-opgaver. Prototypen bygges på egen gren bag flag, kun til TestFlight (3.0.0 (1)) efter ejerens godkendelse af build.
- 2026-12-30: 3.0-prototype implementeret på `claude/manager-prototype` (75685e0, bygger på 2.0.2 c91d3ca), bag flaget `manager.prototype`. Flaget er udelukket fra alle 2.0.x-lister og findes ikke i eas.json. Indhold: gående manager-figur på klubkortet, Children-træningsbane (træner eller manager, talentstjerner, ingen betaling pr. niveau), 3 merchandise-boder (sælger med 20 % provision eller manager), "hjælp til", eksisterende klubber får træner og sælgere, testknap til stadion og fanshop. Fuld tjekkørsel 95/0/1: **BESTÅET**. Web-eksport med flaget: kort, figur, gang, ansættelse og testspring virker: **BESTÅET**. iOS/TestFlight-build: **IKKE VERIFICERET** (eget EAS-profil 3.0.0 (1) mangler endnu; ejeren bygger).
- Ikke verificeret: om en TestFlight-build med versionsnummer 3.0.0 påvirker en senere App Store-indsendelse af 2.0.2. Alternativ: give prototypen et 2.x-nummer. **AFVENTER EJER**.
- 2026-12-30: Ejeren valgte 2.0.2 før prototypen. Production-profil sat til 2.0.2 (12), commit a3f0df3. Fuld tjekkørsel 94/0/1, introspect 2.0.2/12, iOS-eksport uden prototypen: **BESTÅET**. Byggevejledning fil 55 sendt. EAS-build og TestFlight: **AFVENTER EJER**.
- 2026-12-30: Ejeren oplyste, at build 12 allerede findes i TestFlight (vejledningens STOP virkede). Build-nummer hævet til **13** (commit 188ff25); fuld tjekkørsel 94/0/1 og introspect 2.0.2/13: **BESTÅET**. Hvilken version build 12 hører til: **IKKE VERIFICERET** (ejeren kan se det i App Store Connect). Fil 55 omdøbt til `55-build13-2.0.2.md` og sendt igen.
- 2026-12-30: Build 12 er **2.0.2 (12) fra 22.12.2026** (ejerens skærmbillede fra TestFlight). Den kommer fra grenen `origin/wayne/matchday-ads` (0ba188f/5254d8c, oven på 2.0.1 c7ff72d): rettelse af, at App Store-builds kunne bruge Googles demo-reklamer, når StoreKit-tjekket fejler, nyt pacing af kampreklamer (5 min) og reklame-diagnostik i Settings. Vores 2.0.2 (13) (188ff25) indeholder **ikke** de ændringer, og en prøve-merge giver konflikter i InterstitialPacer, adPolicy, eas.json og tre tjek. Build 13 sat i bero: **AFVENTER EJER** (sammenfletning før build anbefales).
- 2026-12-30: Ejeren: "Gør det". `wayne/matchday-ads` (build 12) flettet ind i 2.0.2 (13), commit **7c16c38**. Build 12's demo/live-rettelse, kampdagspacer og diagnostik er bevaret. `ads.everyMatch` = reklameplads på hver fælles kampdag (5 min mellemrum, 5 aktive minutter reklamefri fra build 12 i stedet for vores 3 min). Fuld tjekkørsel 95/0/1, introspect 2.0.2/13, iOS-eksport og web-røgtest: **BESTÅET**. Fil 55 opdateret. Fejl i den tidligere udsendte fil 55 rettet (forventet `git log`-linje). EAS-build: **AFVENTER EJER**.
- 2026-12-30: Ejeren byggede 2.0.2 (13) efter fil 55 med trin-for-trin-vejledning. Signeringstjek "alt OK", introspect og 43 flag kontrolleret, "Using local iOS credentials" bekræftet af ejeren. EAS-build **91dfa9c4-c5d6-4d19-bd68-ae8e66712fc6**: finished, production/store, 2.0.2 (13), commit 7c16c38. credentials.json slettet, arbejdsmappen ren. Build: **BESTÅET**. Upload til TestFlight: **AFVENTER EJER** (i gang).
- 2026-12-30: Upload af 2.0.2 (13) til App Store Connect (ASC App ID 6840331126, submission e3068596): "successfully uploaded" ifølge ejerens skærmbillede. Upload: **BESTÅET**. Synlig i TestFlight og iPhone-tjek: **AFVENTER EJER**.
- 2026-12-30: Apple afviste 2.0.2 (13) efter upload (ITMS-90186 "train 2.0.2 closed", ITMS-90062: 2.0.2 er allerede godkendt). Altså er 2.0.2 (12) fra 22.12 godkendt i App Store Connect. Om den også er udgivet: **IKKE VERIFICERET**. Samme kode gøres til **2.0.3 (14)** (build 13 genbruges ikke), commit se gren `claude/awesome-hawking-rwwv8y`. Fuld tjekkørsel 95/0/1 og introspect 2.0.3/14: **BESTÅET**. Build 2.0.3 (14): **AFVENTER EJER**. Min fejl: jeg tjekkede ikke, om 2.0.2 allerede var godkendt, før versionsnummeret blev valgt.
- 2026-12-30: 2.0.3 (14) bygget af ejeren: EAS-build **b368b380-1439-4ef4-933f-2dfa786e6afa**, finished, production/store, commit 007cd37, local credentials bekræftet, signeringstjek "alt OK", introspect 2.0.3/14. credentials.json slettet, mappen ren. Build: **BESTÅET**. Upload: **AFVENTER EJER**.
- 2026-12-30: 2.0.3 (14) uploadet til App Store Connect (submission d8c20c84): "successfully uploaded". Upload: **BESTÅET**. Apples behandling (mail): **AFVENTER EJER**. Indsendelse til review: ejerens beslutning (forslag: manuel udgivelse, evt. gradvis udrulning, iPhone-tjek under review).
- 2026-12-30: Ejeren har oprettet version 2.0.3 i App Store Connect med build 14 og "What's New" (engelsk tekst fra mig) og sendt den til Apples review. Indsendelse: **AFSLUTTET** (ejeren). Udgivelsesmåde (manuel/gradvis): **IKKE VERIFICERET**. Apples godkendelse og iPhone-tjek af 2.0.3 (14): **AFVENTER EJER**. Næste: build-profil og vejledning til 3.0-prototypen (TestFlight).
- 2026-12-30: Ejeren valgte **automatisk udgivelse** af 2.0.3 efter Apples godkendelse. Derfor bør iPhone-tjekket af 2.0.3 (14) i TestFlight laves før godkendelsen (typisk 1–2 døgn); ved fejl: "Remove from Review". **AFVENTER EJER**.
- 2026-12-30: Ejeren har afprøvet 2.0.3 (14) fra TestFlight på iPhone: "indtil videre er jeg ikke faldet over noget". Ingen fejl fundet; hvilke punkter i tjeklisten der er gennemgået, er ikke oplyst. iPhone-tjek: **BESTÅET (delvist, ejerens udsagn)**.
- 2027-01-02: Ejerens skærmbillede af 2.0.3 (14) fra TestFlight, Settings → Support: "Verified StoreKit environment: sandbox", "Interstitial request: demo, unit 4411468910", "Interstitial loaded", "Version 2.0.3 (build 14)". Miljøgenkendelse og demo-valg i TestFlight virker som tiltænkt: **BESTÅET**. At en reklame faktisk vises ("opened/closed" i diagnostikken): **IKKE VERIFICERET** endnu. Live-reklamer i App Store-versionen: kan først ses efter udgivelse.
- 2027-01-02: **2.0.3 er udgivet i App Store** (ejerens skærmbillede: "Version 2.0.3, 2 d. siden", dvs. ca. 31.12.2026). Udgivelse: **AFSLUTTET**. Bemærkning: "Nyheder" på den danske App Store-side viser en ældre tekst ("improves the store page …"), ikke den nye What's New. Sandsynligvis kun opdateret i én lokalisering; kan først rettes med næste version (huskes til 2.0.4/3.0). Live-reklamer i App Store-versionen (diagnostik "production"/"live"): **IKKE VERIFICERET**, afventer ejerens tjek.
