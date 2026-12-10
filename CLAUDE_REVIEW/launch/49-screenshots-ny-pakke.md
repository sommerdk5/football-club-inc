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
