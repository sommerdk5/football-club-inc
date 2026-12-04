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

## Gruppe 3 – Division 1-pakken (besvaret 4. dec 2026; ejerens besked blev afbrudt midt i punkt 11)
11. **Ja, med præcisering** – V2 (6 navngivne rivaler + ærkerival, titelvinduer, udfordrer). Rivalernes udvikling skal opleves naturlig og troværdig; storhedstid, forfald og comeback må ikke fremstå som kunstigt manipulerede resultater, der alene skal sikre spilleren en titel. Relevante rivalbegivenheder bevares i Klubbogen, så rivaliseringerne bliver en del af klubb[ens historie] — *resten af præciseringen mangler (afbrudt besked).*
12. **Ja** – oprykningsplayoff (Div 2 nr. 2 mod Div 1 nr. 6), ingen ekstra reklame.
13. **Ja** – save-sektioner for rivaler, playoff, rekorder (backfill mærket), claim-nøgler; indgår i den samlede lanceringsmigration.
14. **Ja, med præcisering** – *præciseringen mangler (afbrudt besked).*
15. **Ja** – kun trofæer, badges, kapitler og kosmetiske landemærker; ingen cash ved lancering.
