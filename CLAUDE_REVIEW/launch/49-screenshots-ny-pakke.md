# 49 – Ny screenshot-pakke (8 stk.) – plan og arbejdsdeling

Status: **PLAN – kræver ejerens godkendelse**. Ingen ny build og ingen kodeændring. De gamle 6 screenshots udgår, også det misvisende stadionbillede.

## Principper
- **Autentisk UI:** hver ramme indeholder et uredigeret skærmbillede fra produktionskoden (build 2.0.0 (10) eller TF-B (9), samme kode @ 1bbaaff). Der er ingen AI-genererede eller retoucherede UI-elementer og ingen funktioner, som buildet ikke har.
- **Ramme:** mørkeblå baggrund (#0B1B3A → #13294F gradient) med en tynd guldkant og guld-accent (#D4AF37). Overskriften står øverst i hvid/guld, fed sans-serif, maks. 2 linjer. Skærmbilledet vises i fuld højde under overskriften, i en neutral telefonramme uden Apple-logo.
- **Format:** **1206 × 2622** (6,3", krævet), og samme sæt i **1320 × 2868** (6,9", anbefalet). PNG uden alfakanal, stående.
- **Aldrig synligt:** "Test Ad", "Apple Sandbox", "Confirm test purchase", "Load test save", Settings, "kids", rigtige klub- eller personnavne, priser.

## De 8 billeder (overskrifter fra fil 43 §11, finpudset)
| # | Overskrift | Skærm, der skal fotograferes |
|---|---|---|
| 1 | **Build your football empire** | Club: stadionkort på et højt trin + HUD |
| 2 | **Raise players from youth to seniors** | Squad: afdelinger, én række åben |
| 3 | **Plan your next expansion** | Club: stadionmål-kortet |
| 4 | **Climb 20 divisions** | League: seniortabel midt i sæsonen |
| 5 | **Every youth team has its own league** | League: en ungdomsligatabel |
| 6 | **Know your squad's future** | Squad: aldersprofil |
| 7 | **Your history, trophy by trophy** | History: Trophy Room |
| 8 | **Play at your own pace** | "Since you left"-kortet |

Nr. 1 erstatter "From one pitch to a packed stadium", fordi billedet skal vise det rigtige stadionkort fra spillet og ikke et illustreret stadion.

## Arbejdsdeling
1. **Ejeren:** tag 8 rå skærmbilleder på en iPhone med 6,3" eller 6,9" skærm (fx iPhone 16/17 Pro eller Pro Max) fra TF-B (9) med "Load test save" til et sent stadie.
   - Ryd statuslinjen: fuldt batteri, ingen notifikationer, gerne kl. 9:41.
   - Send dem uændrede som filer, ikke som komprimerede beskedbilleder.
2. **Claude:** sætter rammerne via en HTML-skabelon og en headless browser. Skærmbilledet indsættes pixel for pixel; kun skalering. Leverer 2 × 8 PNG + et samlet oversigtsbillede.
3. **Ejeren:** godkender eller beder om rettelser. Først derefter uploades der i G6.

☐ ejeren: godkender plan, farver og overskrifter / ønsker ændringer.

## Leverance 11.12 – status: GODKENDT af ejeren 11.12 (som leveret, inkl. FC Sommer og lavere opløsning på 1 og 2)
- Kilde: ejerens zip med 8 originaler i den ønskede rækkefølge. De blev kun skaleret, uden beskæring eller retouchering af spillets UI.
- Overskrifter (ejerens valg, erstatter tabellen ovenfor): BUILD YOUR FOOTBALL EMPIRE · GROW YOUR CLUB · DEVELOP YOUR OWN TALENT · BUILD YOUR DREAM SQUAD · CLIMB 20 DIVISIONS · EXPAND YOUR STADIUM · COMPETE FOR GLORY · CREATE YOUR LEGACY. Sidste ord står i guld. Over hver overskrift står "FOOTBALL CLUB INC.".
- Output: 8 × 1320 × 2868 og 8 × 1206 × 2622, PNG, RGB uden alfakanal, alle under 3 MB. Renderet med `screenshots/render.js` (Playwright, Inter Display).
- QA bestået for alle 16 filer:
  - mål og farvetilstand er korrekte;
  - intet "Test Ad", "Apple Sandbox", "Confirm test purchase", "Load test save" eller Settings-skærm er synligt;
  - der vises ingen App Store-priser, kun spillets egen valuta.
- **Afvigelse:** original 1 og 2 er kun 707 × 1536 JPEG (komprimeret ved overførsel). I rammen er de opskaleret ca. 1,35× og fremstår lidt blødere end 3–8, men er læsbare. Anbefaling: send de originale 1320 × 2868-filer af 1 og 2, så laves de om på 1 minut.
- Bemærkninger til ejerens vurdering:
  - klubnavnet "FC Sommer" er synligt på 1, 3, 4, 6 og 8;
  - spillernavnene er genereret af spillet;
  - statuslinjen viser 21.27–21.32, lydløs og 49 % batteri;
  - billede 3 viser en "up to $175"-mærkat ved tab-baren, og billede 4 har en halvt skjult nederste række. Begge dele er ægte UI.
