# 22 – Build A på fysisk iPhone: prioriteret testplan (P0 / P1 / P2)

**Til:** ejeren og testeren. **Dato:** 2026-12-04. **Build:** 1.2.0 (7), build A (staging `fci-staging.replit.app`, Apple sandbox, "Load test save").
**Bygger på:** `02-testflight-tjekliste.md` og `05-l1-iphone-tjekliste.md` (ligger på branchen `claude/testflight-plan`, mappen `CLAUDE_REVIEW/testflight/`). De har de detaljerede trin og forventninger. Denne side gentager dem ikke, men siger **hvad der skal testes først**, og hvad der skal noteres som bevis. Henvisninger: "02 7.2" = 02, række 7.2; "05 §11" = 05, afsnit 11.

**Prioritet:**
- **P0** = skal være OK, før Gate 2 kan være Go. Én fejl = No-go eller ejerbeslutning.
- **P1** = skal være kørt før Gate 2; en fejl kan accepteres med forbehold.
- **P2** = kør hvis der er tid; fejl noteres til senere.

**Enheder:** **U** = din egen iPhone med din rigtige 1.1.0-save (opgraderes via TestFlight). **N** = frisk installation (en anden iPhone, eller U efter alle U-tests er færdige). **L** = ældste iPhone med iOS 16+ (store saves via "Load test save").

---

## Før du installerer på U (P0, 10 min)

**P0-1 Backup af din rigtige save.** Appen har ingen eksport-knap. Opgraderingen ændrer saven **varigt** (balance-revisionen i Division < 20 sænker indtægterne, ligaen startes; der er ingen vej tilbage, 05 §14.4). En TestFlight-installation oven på App Store-versionen **bevarer** dataene (samme bundle-id).
- Anbefaling: tag en **krypteret** backup af iPhonen på PC'en (Apple Devices-appen / iTunes → "Kryptér lokal backup" → Sikkerhedskopiér nu) eller en iCloud-backup lige før. Notér dato/tid.
- Tag screenshots af Club, League, Business (kontorer), Squad og Shop (Remove Ads-status). De er facit for P0-2.
- Beslutning (ejer): vil du teste på din rigtige save? Alternativ: test opgradering på en anden enhed med en 1.1.0-save. Kun en backup kan rulle din rigtige save tilbage, og det gendanner hele telefonen.

**P0-0 Build og miljø:** TestFlight viser **1.2.0 (7)** (02 0.1). iOS ≥ 16 (02 0.2). `https://fci-staging.replit.app/api/shop/status` i Safari viser `schemaReady:true`, `webhookConfigured:true`, `sandboxTestEconomy:true`, `appleProductionPurchasesEnabled:false`, `walletEnvironmentIsolation:true` (02 0.3, 05 17.7). Bevis: screenshot.

---

## P0 – skal være OK

| ID | Område | Hvad | Bygger på | Bevis |
|---|---|---|---|---|
| P0-2 | Eksisterende save (U) | Installér build A **oven på** 1.1.0 uden at slette. Ingen crash, ingen "unreadable save". Klubnavn, kasse (± offline-indtjening op til 2 t), spillere, division, sæson, Senior-historik, kontorer og Remove Ads bevaret | 02 1.1–1.3, 1.7; 05 13.1 | Før/efter-screenshots |
| P0-3 | Migrering kører én gang | Netto/min og tribunepris efter opgradering; luk appen helt, åbn igen, og igen efter 5 min: samme værdier | 02 1.4–1.5; 05 13.7 | 3 screenshots med tid |
| P0-4 | Liga på gammel save (additiv `ls`) | Ungdomshold tilmeldes straks, første kampdag om 5 aktive min. Eksisterende spillere "Tracked from …", aldrig HOMEGROWN. Milepæle på gammel save: badges **uden** penge/toast | 05 13.2, 13.4, 13.5 (= 9.2, 10.8) | Screenshot |
| P0-5 | Ny klub (N) | Frisk installation: startkasse $25, 5 spillere, `MATCHDAY 1 · 5:00`, ingen systemprompts ud over Googles samtykke | 02 2.1, 5.1; 05 1.1–1.4 | Screenshot |
| P0-6 | Milepæle = $60 én gang | På N: notér kassen før/efter hver milepæl. I alt **$60** pr. klub. Genstart/baggrund/offline/opløs hold giver **ingen** ny udbetaling | 05 10.5–10.7 | Kasse før/efter pr. milepæl |
| P0-7 | Offline-indtjening uændret | Luk 30 min, åbn: normal "while you were away", maks 2 t, **ingen** kampdage spillet offline, samme `MATCHDAY n`. Uret frem/tilbage giver ikke ekstra tid | 02 11.4–11.5; 05 12.1, 12.3 | Screenshot af opsummering + HUD før/efter |
| P0-8 | Kun test-annoncer | Alle annoncer er mærket "Test Ad". Én live-annonce = **STOP** | 02 6.4, 6.9 | Screenshot af en annonce |
| P0-9 | Staging, ikke produktion | Under hele testen: staging-loggen viser enhedens kald; produktionsloggen ikke. Ingen nye wallets/transaktioner i produktions-DB'en (ejeren tæller skrivebeskyttet før/efter). Build A overtager **ikke** den gamle 1.1.0-shop-session | 05 17.6; 02 1.8, 9.7–9.8 | Optælling før/efter, logudtræk |
| P0-10 | Køb i sandbox | Shop viser "Apple Sandbox" og 6 produkter. Køb **Small**: Apple-arket viser "[Environment: Sandbox]", kreditten kommer præcis én gang. Annullér giver intet | 02 7.1, 7.2, 7.4 | Screenshot af ark og kasse før/efter |
| P0-11 | F-01-isolation | Efter køb på staging: wallet'ens `environment` er `SANDBOX` på **staging-DB'en**; RevenueCat-kunden (App User ID = staging-wallet'ens) viser købet som **Sandbox** | 05 17.1; 02 8.6 | SQL-resultat (redigeret), RevenueCat-screenshot |
| P0-12 | Remove Ads | Køb Remove Ads (på N): interstitials stopper straks, ingen club cash. Restore på samme enhed: stadig aktiv | 02 7.6–7.7 | Screenshot |
| P0-13 | Load test save + Restore | Kortet viser staging-værten. Load `early-10min` → "Testbridge Rovers". "Restore previous save" → din egen save tilbage, "previous save verified unchanged", samme kasse/navn/division | 05 18.1, 18.2, 18.6 | Screenshot før/efter |
| P0-14 | Stabilitet | Ingen crash i hele testen. Ved crash: tid, skærm, hvad du gjorde (TestFlight-appen kan sende crash-feedback) | – | Liste over crashes (0 = OK) |

## P1 – skal være kørt

| ID | Område | Hvad | Bygger på |
|---|---|---|---|
| P1-1 | Annoncefrekvens | Kun ungdom 30 min: **0** interstitials. Med Senior: én efter hver **2.** Senior-kamp. Tal i Node: tomgang 59→59 / 29→29 / 19→19 annoncer (10 t, Senior 1/2/3) | 05 11.1–11.2; 02 6.6 |
| P1-2 | Banner-udskydelse og D9 | Aldrig interstitial mens matchday-banneret (6 s) er synligt; først ved første pause (≥ 4 s uden tryk). Tomgang på League › Matchday 15 min: samme frekvens, typisk ca. **+1 s** pr. annonce; aktiv spiller op til ~40 s senere. Notér tider. Afgør D9 (06 §9) | 05 11.3–11.5 |
| P1-3 | Samtykke | UMP vises én gang; afvis → ingen interstitial; spillet kan spilles | 02 6.1–6.2 |
| P1-4 | Restore efter geninstallation | Slet appen, installér build A igen, "Restore purchases": reklamefri igen (RevenueCat `TRANSFER`) | 05 17.3 |
| P1-5 | Daglig sponsorbonus med Remove Ads | Sponsor message viser "collect". Bonus højst **én gang pr. døgn**, også efter restore/anden enhed | 02 6.8; 05 17.5 |
| P1-6 | Pakker | Club/Major/Elite/Empire krediteres hver præcis én gang med quote-beløbet; to hurtige køb giver ikke dobbelt kredit; afbrudt forbindelse/tvunget lukning leverer kreditten én gang ved næste ShopSync | 02 7.3, 7.5, 7.9, 7.10 |
| P1-7 | Liga: playoff | Prognose (efter sidste kampdag) = faktisk Ladder Playoff, én pr. afdeling; taber får 2 sæsoners karantæne | 05 6.2–6.7 |
| P1-8 | Liga: merit og navne | Division 1-merit, blocked honour, permanente navne + rolle-chip, bogstavskift uden navneskift | 05 7.0–7.6 |
| P1-9 | Walkover | Advarsel før promote, 0–3 uden bøde | 05 8.1–8.4 |
| P1-10 | Gammel build | Installér 1.1.0 (6) via TestFlight "Previous builds" uden at slette; spil 15 min; installér 1.2.0 igen: ingen indhentede kampdage, migrering kører ikke igen | 02 1.9–1.10; 05 14.1–14.3 |
| P1-11 | Stor save | Load `late-1000h` og `teams-60` på L: kold start < 3 s, ingen hak ved sekundskift/kampdag, faneskift < ~300 ms | 05 15.1–15.5, 15.8 |
| P1-12 | Gældssikkerhedsnet | Offline-gulv og redningsrekrut | 02 4.1–4.6 |
| P1-13 | Restore på anden enhed | Samme sandbox-konto: Remove Ads følger med, ny staging-wallet | 02 7.8; 05 17.4 |

## P2 – hvis der er tid

| ID | Område | Hvad | Bygger på |
|---|---|---|---|
| P2-1 | Batteri og varme | 30 min med 60-holds-save, skærm tændt: notér temperatur og batteri-% mod lille save | 05 15.7; 02 3.2 |
| P2-2 | Ydeevne generelt | Tick, knapper skifter inden for ~1 s, fanebytte | 02 3.1–3.9 |
| P2-3 | ShopSync | Clawback ved start/resume/periodisk/offline (kræver serveradgang) | 02 9.1–9.6 |
| P2-4 | Refusioner | Kun det, sandbox kan udløse (02 8.0) | 02 8.1–8.7 |
| P2-5 | Tilgængelighed | VoiceOver, Dynamic Type, Reducer bevægelse, kontrast | 02 §10; 05 §16 |
| P2-6 | L1-detaljer | Hub, afdelingskort, Development League, karrierer, badges | 05 §2–§5, §9–§10 |
| P2-7 | Flere test-saves | `mid-10h`, `teams-100`, egen JSON, test-save oven i test-save | 05 18.3–18.7 |

---

## Sådan tjekker du "staging, ikke produktion" (P0-9, P0-11)

1. **I appen:** "Load test save"-kortet (More) viser værten `fci-staging.replit.app`.
2. **Server:** `https://fci-staging.replit.app/api/shop/status` som i P0-0. Produktionens `/api/shop/status` skal være **uændret** før/efter testen (sammenlign tal/felter; åbn den kun i browseren).
3. **Logs:** staging-deployets log i Replit viser `POST /api/shop/session` m.fl. fra testen; produktionsloggen viser intet fra testenheden i samme tidsrum.
4. **Database:** på **staging**-DB'en: `SELECT app_user_id, environment, created_at FROM club_empire_shop_wallets ORDER BY created_at DESC LIMIT 5;` → nye rækker; efter det første sandbox-køb er `environment` = `SANDBOX` (før et køb er den tom/NULL). På **produktions**-DB'en kun en skrivebeskyttet optælling (`SELECT count(*) …`) før og efter: samme tal.
5. **RevenueCat:** dashboard → Customers → søg på App User ID fra trin 4 → købene er markeret **Sandbox**, og webhooken gik til **staging**-webhooken. *(Menunavne i RevenueCat: ikke verificeret.)*

**Remove Ads købt for rigtige penge på U (1.1.0):** forventes bevaret efter opgradering (gemt lokalt; staging-serveren kender ikke din produktions-wallet og sender derfor ikke "revoked"). Restore Purchases i en TestFlight-build bruger **sandbox**-kontoen og finder ikke dit rigtige køb. Tryk derfor først Restore på U **til sidst** i testen, og notér, hvad der sker. *(Antagelse ud fra koden `shopSyncCore.ts`; skal ses på enheden.)* Dit rigtige køb hos Apple/RevenueCat (produktion) bliver ikke rørt af build A.

---

## Resultatskabelon (kopiér pr. case)

```
ID: P0-__        Enhed: U / N / L   iPhone-model + iOS: ________
Build: 1.2.0 (7)   Dato/tid: ________   Tester: ________
Udført: ____________________________________________
Forventet: (se tabel / 02 / 05)
Faktisk: ___________________________________________
Resultat: OK / FEJL / IKKE KØRT / BLOKERET
Bevis: screenshot-filnavne / log-tidspunkt / SQL (redigeret)
Bemærkning / fejl-id: ______________________________
```

**Samlet status til Gate 2** (04 §5):

| Prioritet | Antal | OK | FEJL | Ikke kørt |
|---|---|---|---|---|
| P0 | 15 (P0-0 … P0-14) | | | |
| P1 | 13 | | | |
| P2 | 7 | | | |

Gate 2 = **Go**, når alle P0 er OK, og alle P1 er kørt (fejl noteret med beslutning). Annoncetiming D9 afgøres ud fra P1-2.

---

## Gennemført test / Antagelse / Anbefaling

**Gennemført test (her, før build):** `pnpm typecheck` OK; `node scripts/run-checks.mjs --require-db` mod isoleret Postgres: 42 PASS, 0 FAIL, 1 SKIP (bl.a. adPolicy 59→59/29→29/19→19, league-milestones, offline, save-compat, shop-integration); `check-test-save-build.mjs --export`: 200 assertions, 9 expo exports. Intet er testet på en iPhone.
**Antagelse:** Alt i P0–P2 er uafprøvet på enhed. At TestFlight bevarer data ved installation oven på App Store-versionen (Apples normale adfærd, ikke afprøvet her). Remove Ads-adfærd på U ved Restore (se ovenfor).
**Anbefaling:** P0-1 (backup) før alt andet. Kør P0 på dag 1, P1 på dag 2–3. Staging må ikke køre længere end nødvendigt (budget $1,50/dag, $9 i alt, unpublish senest 31. dec. 2026).
