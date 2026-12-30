# 53 – Koncept: manager-modellen i hele spillet (version 3.0)

> **Status: KONCEPT, AFVENTER EJER.** Intet er bygget. Grundlag: ejerens ønske 30.12.2026: "omsæt manager-idéen til hele spillet … skille alle merchandise-dele ad, så hver del skal bruge en person".
> Det er vores egen udformning af en kendt idle-mekanik (stationer, der først betjenes i hånden og siden af ansatte). Ingen navne, figurer, grafik eller baner fra et bestemt spil.

## 1. Grundidéen i én sætning
Alt i klubben er **stationer**. I starten gør **du (manageren)** arbejdet selv ved at gå hen til stationen og trykke. Når du har råd, **ansætter du en person** til stationen. Så kører den af sig selv, også mens du er væk, men personen koster **løn**.

Det giver tre ting, spillet mangler i dag:
- **Noget at lave i starten:** du går rundt og får tingene i gang.
- **En rigtig idle-følelse bagefter:** du automatiserer klubben bid for bid.
- **Udgifter, der vokser med klubben:** hver ansat koster løn. Sammen med den nye spillerløn (2.0.2) kan pengene også falde, hvis man ansætter for hurtigt.

## 2. Sådan bliver spillets dele til stationer

Udgangspunktet er det, der findes i spillet i dag.

| Område | I dag | Som stationer | Ansat person |
|---|---|---|---|
| **Merchandise** | Én "shop" med lager af tørklæder, kasketter og trøjer | **3 boder:** tørklæder, kasketter, trøjer. Hver bod sælger kun, hvis den er bemandet. | 1 sælger pr. bod. Senere en *lagerchef*, der genbestiller automatisk. |
| **Mad og drikke** | Én "food"-enhed med 5 varer | **5 boder:** vand, sodavand, lemonade, hotdogs, burgere | 1 sælger pr. bod. Kiosk-chef til genbestilling. |
| **Billetter** | Automatisk ud fra tribuner og fans | **Billetluge** pr. tribune (nord, syd, øst, vest, VIP) | Billetsælger pr. luge |
| **Træning** | Du trykker "Train" på hver spiller | **Træningsbane pr. afdeling** (Children → Senior) | **Afdelingstræner**, der træner automatisk efter din regel (spred / fokusér). Passer med den nye løn. |
| **Rekruttering** | Rekrutteringskontor gør det allerede automatisk | **Talentspejder-bod** | Spejder (findes reelt i dag som kontoret) |
| **Vedligehold** | Rengøring og vedligehold er bare en udgift | **Banemester og rengøring** | Banemester. Uden ham falder banen/tilfredsheden langsomt. |
| **Sponsor og SoMe** | Passiv indtægt fra marketing og SoMe | **Sponsor- og SoMe-kontor**: du "ringer" sponsorer op i hånden | Sponsorchef / SoMe-ansvarlig |
| **Stewards** | Tal for "staff" | Indgår i billetluger og boder (hver bemandet bod tæller) | – |

**Svar på dit spørgsmål:** ja, hver merchandise-del bliver sin egen bod, og hver bod skal bruge en person for at sælge. Det samme gælder maden. Det giver mange små, konkrete mål: "ansæt en trøjesælger", "åbn burgerboden".

## 3. Manageren (figuren)
- En figur, du styrer rundt på det kort over klubanlægget, som allerede findes. Tryk på et sted, så går figuren derhen.
- **Ved en station uden ansat:** tryk for at "arbejde" (sælge, træne, ringe til sponsor). Det giver penge med det samme, men kun mens du gør det.
- **Ved en station med ansat:** figuren kan "hjælpe til" og give en midlertidig bonus (f.eks. ×2 i 30 sek.). Så har man stadig noget at lave.
- **Offline:** kun stationer med ansatte tjener. Det er det, der gør ansættelser værdifulde.

## 4. Ansatte
- **Ansættelse:** engangsbeløb plus løn pr. minut.
- **Niveau:** en ansat kan opgraderes (sælger hurtigere / træner bedre), og lønnen stiger pr. niveau, samme princip som spillerne.
- **Afdelingschefer (senere):** én chef pr. område (Merchandise, Mad, Billetter, Træning) giver en bonus til alle i området.
- **Regel for trænere:** du vælger "Spred jævnt" eller "Fokusér på de bedste". Med den nye spillerløn er "spred" som regel klogest, og det lærer spilleren.

## 4b. Træning og talent (ejerens idé 30.12.2026)
- **Ingen betaling pr. spiller-niveau.** Trænerne i hver afdeling træner alle spillere automatisk. Du **ansætter og opgraderer trænere** og betaler deres løn.
- **Hver spiller har et talent** (modtagelighed), som bestemmer, hvor hurtigt spilleren stiger med samme træning. Talentet vises som 1–5 stjerner. Spejderen afslører det mere præcist, jo bedre spejderen er.
- **Dit job er at sortere:** rykke talenterne op og lade de svage gå (eller sælge dem), så pladsen bruges på de bedste.
- **Ungdomsafdelingen bliver motoren:** Children → Youth → Talent → Academy → Senior er der, hvor de næste talenter findes. Flere og bedre ungdomshold giver flere chancer for et stortalent.
- **Fans hænger sammen med det hele:** resultater og stjernespillere giver fans, og fans giver billet-, mad- og merchandisesalg i boderne (afsnit 2). Flere fans betyder, at flere boder og ansatte kan betale sig.
- **Løn:** spillerløn = 0,0015 × niveau² (godkendt til 2.0.2). Stortalenter bliver hurtigt gode, men også hurtigt dyre.
- Eksisterende spillere får tildelt et talent ved opdateringen. Ingen mister niveauer.

## 5. Eksisterende klubber (vigtigt)
Der er rigtige spillere med klubber i gang. Ved opdateringen til 3.0:
- Alle stationer, klubben allerede har, **får automatisk en ansat**, så ingen mister indtægt.
- Lønnen til disse "arvede" ansatte indfases over nogle sæsoner.
- Save, penge, spillere, trofæer og køb bevares.

## 6. Hvorfor det er en stor version
Det ændrer kernen: hvad man trykker på, hvordan penge opstår, hvad der sker offline, økonomien og grafikken (figur, boder og ansatte, der skal tegnes og animeres). Groft skøn: **flere uger**, i trin.

## 7. Plan
1. **Designrunde (1 uge):** endelig liste over stationer, priser, løn og progression. Simuleringer, så økonomien holder. Tegninger af figur og boder.
2. **Prototype (én station):** merchandise med 3 boder, figuren og én sælger. Bygges som TestFlight-build, så du kan prøve, om det er sjovt.
3. **Din vurdering:** ja → resten af stationerne bygges i trin. Nej → vi justerer.
4. **3.0:** samlet udgivelse med indfasning for eksisterende klubber.

2.0.2 (reklamer, belønningsreklame, løn og daglig belønning) og 2.1 (pokal) kan komme før og uafhængigt af dette.

## 8. Spørgsmål til dig (besvaret 30.12.2026)
1. **Figuren går rundt** på klubkortet: tryk på et sted, så går figuren derhen og arbejder.
2. **En station uden ansat står helt stille.** Den tjener kun, mens manageren selv arbejder der. Konsekvens for design: starten skal være let, så en ny klub aldrig går i stå (første station bemandet fra start eller meget billig første ansat). Offline tjener kun bemandede stationer.
3. **Træning:** trænere og talent (afsnit 4b).
4. **Prototypen må komme i TestFlight** som et særskilt build (f.eks. 3.0.0 (1)), der ikke kommer i App Store, før ejeren godkender.
