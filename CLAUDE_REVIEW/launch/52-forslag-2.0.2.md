# 52 – Forslag til 2.0.2 (og videre): reklamer, løn, pokal, daglig belønning, "manager"-idle

> **Status: FORSLAG, AFVENTER EJER.** Intet er bygget eller ændret. 2.0.1 (11) ligger hos Apple og røres ikke.
> Tallene nedenfor er beregnet på den udgivne kode (simuleret klub, seed 7, autopilot "manager").

## 1. Reklamer

### 1a. Mellemreklamer ("efter hver kamp")
- **I dag:** én mellemreklame efter hver 2. seniorkamp. En seniorkamp spilles hvert 5. minut, så det bliver højst ca. én reklame pr. 10 minutters aktivt spil. Reklamen vises aldrig midt i en handling, under et køb eller mens et banner står fremme.
- **Forslag:** efter **hver** seniorkamp, men **mindst 4 minutter** mellem to reklamer og **ingen i de første 3 minutter** efter, at appen er åbnet. Det giver ca. dobbelt så mange visninger.
- **Risiko:** nogle spillere stopper tidligere. Til gengæld bliver "Remove Ads" mere attraktivt. Vi bør følge med i AdMob (visninger og eCPM) og App Store Connect (sessioner og fastholdelse) i 2 uger efter udgivelsen.
- **Arbejde:** lille (to tal i appen). Kræver nyt build.

### 1b. Belønningsreklame ("Sponsor message")
- **I dag:** fast **20 $** én gang i døgnet. Ved sæson 1 er indtægten ca. 67 $/min, så 20 $ svarer til ca. 18 sekunders indtægt. Ved sæson 20 er det ca. 2 sekunder. Det er reelt ligegyldigt.
- **Dit ønske:** "20× indtægten", altså 20 minutters indtægt.
- **Konflikt med køb:** den mindste betalte pakke giver i dag **12 minutters** indtægt. En gratis reklame på 20 minutter ville give mere end den billigste betalte pakke, og så sælger den ikke.
- **Mulighed A:** reklamen giver **10 minutters indtægt**, op til **3 gange om dagen** med mindst 2 timer imellem. Det er tydeligt værd at se, men under den mindste pakke. Pakkerne er uændrede.
- **Mulighed B:** reklamen giver **20 minutters indtægt** én gang om dagen, og alle pakker hæves (f.eks. 30/60/120/240/500 minutter i stedet for 12/30/70/150/340). Det ændrer, hvad købere får (mere for samme pris), men ikke priserne.
- **Anbefaling: A.** Den ændrer ikke noget for købere.
- **Arbejde:** mellem. Beløbet beregnes på **serveren**, så det kræver en serverudgivelse (dit trin), ud over appen.

## 2. Løn, der stiger mere pr. niveau

**I dag** er løn = niveau × 0,02 $/min (+5 % pr. seniorsæson). Hvert niveau koster lige meget ekstra løn (0,02 $/min), uanset om spilleren er niveau 20 eller 120. Udgifterne er 7–20 % af indtægten, så pengene stiger altid.

**Forslag:** lønnen vokser med **niveau i anden potens**. Hvert ekstra niveau koster mere end det forrige, så det bedre kan betale sig at sprede træningen. Holdets styrke regnes allerede som gennemsnittet af de 11 bedste, og træning bliver allerede 7,5 % dyrere pr. niveau. Lønnen trækker nu i samme retning.

| Klub (simuleret) | Udgifter i dag | Med løn = 0,002 × niveau² |
|---|---|---|
| Sæson 1, div 20 | 20 % af indtægten | 46 % |
| Sæson 10, div 13 | 21 % | 83 % |
| Sæson 20, div 4 | 10 % | 64 % |
| Sæson 50, div 2 | 7 % | 58 % |

Ekstra løn pr. niveau: niveau 20 → +0,08 $/min, niveau 60 → +0,24 $/min, niveau 120 → +0,48 $/min (i dag +0,02 $/min uanset niveau).

**Det er en grov beregning.** Simuleringens autopilot tilpasser sig ikke den nye løn. Sæson 10 med 83 % er sandsynligvis for hårdt. Før vi bygger, kører jeg simuleringer, hvor autopiloten spreder træningen. Målet er udgifter på ca. **40–60 %** af indtægten, og at **nettoen aldrig bliver negativ** for en klub, der spiller fornuftigt.

**Sikkerhed for dem, der allerede spiller:**
- Den nye løn indfases over 3 sæsoner, så ingen klub går fra plus til minus på én opdatering.
- Spillet viser lønnen tydeligt på spilleren og før træning ("Wage +0,24/min").
- Det er en ændring af økonomien, så den kører bag et flag, som kan slukkes fra serveren.

**Arbejde:** mellem til stort (beregninger, tekster, indfasning, mange tests).

## 3. Pokalturnering
- **Én pokal pr. seniorsæson**, som en lille knockout-turnering: 4–5 runder mod hold fra flere divisioner. Kampene spilles mellem ligakampene.
- Præmiepenge pr. runde, et pokaltrofæ i Trophy Room og et **CUP WINNERS**-banner. Det er også et godt øjeblik for Apples stjerne-prompt.
- **Arbejde:** stort (ny turnering, save-format, History og test). Foreslås til **2.1**, ikke 2.0.2.

## 4. Daglig belønning
- Kom tilbage hver dag og få en belønning i en 7-dages serie: dag 1 = 5 min indtægt … dag 7 = 60 min. Springer man en dag over, starter serien forfra.
- Kun spilpenge, intet krav om reklame. Den kan gøres ×2 med en belønningsreklame.
- **Kendt svaghed:** den kan snydes ved at stille telefonens ur frem. Det kan begrænses med serverens tid (siden findes allerede til køb).
- **Arbejde:** mellem. Kan komme med i **2.0.2**.

## 5. Mere idle: en "manager" og ansatte
**Idéen:** du styrer en figur rundt på klubanlægget (der findes allerede et isometrisk kort med hovedkontor, bane og parkering) og trykker på stationer som træning, merchandise, billetkontor og trænerkontor for at hente penge eller sætte gang i dem. Når du har tjent nok, ansætter du en **ansvarlig pr. station**, som gør det automatisk, også mens du er væk.

Det er en kendt idle-mekanik (stationer plus ansatte, der automatiserer dem), og den passer godt til en fodboldklub. Vi laver vores egen version, ikke en kopi af et bestemt spil.

**Hvorfor det er stort:** det ændrer kernen i spillet: hvad du trykker på, hvordan penge opstår, og hvad der sker offline. Det kræver nyt design, ny grafik og animation af figuren, en ny økonomi og indfasning af eksisterende klubber.

**Forslag:** som **version 2.2 / 3.0**. Først en lille prototype, hvor én station (f.eks. merchandise) virker med figur og ansat, så du kan prøve, om det er sjovere, før vi bygger resten.

## Foreslået rækkefølge

| Version | Indhold | Kræver |
|---|---|---|
| **2.0.2** | 1a reklamer efter hver kamp · 1b belønningsreklame (mulighed A) · 4 daglig belønning · 2 lønkurve (efter simulering) | Nyt build, serverudgivelse (1b), din godkendelse af tallene |
| **2.1** | 3 pokalturnering | Nyt build |
| **2.2 / 3.0** | 5 manager og ansatte, først som prototype | Designrunde og prototype til afprøvning |

Alt bygges på en separat gren, testes her og bygges og uploades af dig efter samme vejledning som fil 51. Intet udgives uden din godkendelse.

## Beslutninger, du skal træffe
1. Mellemreklamer: efter hver kamp med mindst 4 min imellem? (ja/nej/andet)
2. Belønningsreklame: mulighed A (10 min, 3 gange om dagen) eller B (20 min og større pakker)?
3. Løn: må jeg simulere og vende tilbage med en endelig kurve (mål 40–60 % udgifter)?
4. Daglig belønning i 2.0.2: ja/nej?
5. Pokal i 2.1 og manager-prototype bagefter: ja/nej?
