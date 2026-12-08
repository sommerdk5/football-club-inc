# 32 – TF-B på iPhone: 2.0.0 (9)

**Build:** TF-B **2.0.0 (9)**, profil `tf-a` (staging, Apple sandbox, test-annoncer, "Load test save"), installeret efter [31](31-tf-b-hjemme.md).
**Sådan:** tag P1 først (ca. 15–20 min). Så P2. P3 kun hvis der er tid. Sæt kryds ☒, når det er OK.

**Fejl? Sådan melder du den:**
1. Tag et screenshot.
2. Skriv én sætning: hvad du gjorde, og hvad du så (fx "Trykkede Make room 2 gange, en spiller forsvandt").
3. Notér punktets nummer (fx P1-4).

**Test-saves:** tandhjul → "Test build: load test save" → vælg → Load. Tilbage: "Restore previous save". **Køb aldrig med en test-save aktiv.** `early-10min` = ny klub, `mid-10h` = almindelig, `teams-60` = mange ungdomshold, `late-1000h` = stort stadion.

## P1 – Skal virke (ca. 15–20 min)

- ☐ **P1-1** Installér oven på TF-A (slet ikke appen) → samme klub, navn, division, spillere; kasse ≈ som før.
- ☐ **P1-2** Luk appen helt i 10 min, åbn → samme `MATCHDAY n`, ingen kampe spillet mens den var lukket.
- ☐ **P1-3** Sandbox-køb af Small på købsenheden (egen save) → Apple-ark viser "[Environment: Sandbox]", kassen stiger præcis én gang.
- ☐ **P1-4** Shop → Restore Purchases → virker, intet købes igen.
- ☐ **P1-5** `early-10min`: fyld truppen, og dobbelttryk hurtigt på Sign a player, når den skifter til **Make room** → intet sker i ca. 1 s.
- ☐ **P1-5b** Fyld truppen igen, og dobbelttryk hurtigt på knappen på **næste-mål-kortet**, når målet skifter → intet sker i ca. 1 s (der købes ikke "+ Coaches").
- ☐ **P1-6** Tryk Make room flere gange hurtigt → der købes kun Coaches/Balls/Kit; **antal spillere falder aldrig**, ingen navne forsvinder.
- ☐ **P1-7** Se knapperne på næste-mål-kortet, i docken og i HUD'ens hurtigknapper → hver viser prisen ("$8.00", "Free", "Free rescue") **før** tryk; kassen falder præcis det beløb.
- ☐ **P1-8** Tandhjul → Settings → Contact Support → Mail til kontakt@as-studio.dk, emne "Football Club Inc. – Support", linjen "App version 2.0.0 (9)" kan rettes/slettes. Settings viser "Version 2.0.0 (build 9)".
- ☐ **P1-9** Gå gennem Club, Squad, League, Business, History → ingen crash, ingen hvid skærm.
- ☐ **P1-10** Se en annonce → mærket "Test Ad". En live-annonce = STOP.

## P2 – Nyt og rettet

**TF-A-observationerne**
- ☐ **P2-1** Squad → ungdomsafdeling (`teams-60`) → Youth League-boksen er sammenfoldet; tryk åbner/lukker.
- ☐ **P2-2** Club-kortet, også fuldskærm (`late-1000h`) → vej, sti og parkering inden for grunden; port ved indgangen. *Kendt: lidt overlap stadion/parkering ved meget store stadioner, rettes senere.*
- ☐ **P2-3** Statuslinjen (klokken, batteri) på alle faner, Settings, Shop og pop-up-vinduer → hvid og læsbar.
- ☐ **P2-4** Club → docken sidder lige over fanebaren, ingen tom stribe, intet gemt bag baren.
- ☐ **P2-4b** Club på lille skærm (SE/Display Zoom) → kort, dock og fanebar kan ses; hurtigknap-rækken kan mangle (forventet under 600 pt højde).
- ☐ **P2-5** Scroll helt ned på Squad og League → sidste række helt synlig over fanebaren.
- ☐ **P2-6** Langt klubnavn (Club identity → Edit, sæt tilbage bagefter) → hele navnet står i HUD'en.
- ☐ **P2-7** Lange spiller-/holdnavne → "Train V. Thomsen", hele A/B/C-faner, ingen "…"; fuldt navn på holdsiden.

**Nye skærme**
- ☐ **P2-8 (D2)** Squad → Undo-baren og flervalget fra TF-A er væk (forventet).
- ☐ **P2-9 (D5)** League-overskrift → "Season 8 · Youth season 13 · Round 4/10" (smal skærm: "Y13").
- ☐ **P2-10 (F1)** `early-10min` → ét kort "Road to league football · n/5" med én knap med pris; låste ting siger hvorfor.
- ☐ **P2-11 (F2)** Efter en kampdag → lille banner WIN/DRAW/LOSS + score, væk efter 3–4 s; ved sæsonslut kun sæsonbanneret.
- ☐ **P2-12 (F3)** Skift mellem de 5 faner → HUD'en står samme sted; kampdagsstriben i fuld bredde; ingen ekstra timer-ring på League.
- ☐ **P2-12b** HUD-kickeren (division-linjen ved klubnavnet, smal skærm) → hel tekst; er der ikke plads, står kort "DIV n" (aldrig afskåret).
- ☐ **P2-13 (F4)** League → kort top, "League spot playoff", "(B/C team)", info-tryk for forklaringer.
- ☐ **P2-14** Development League-holdene har korte, ensartede titler → du kan kende holdene fra hinanden.
- ☐ **P2-15 (F5)** Shop → pakker som kort med pris og indhold; "Best value" vises **ikke** (Elite og Empire er lige i kr.).
- ☐ **P2-16 (F6)** History → Trophy Room med tegnede pokaler, Senior først; samme antal trofæer som før.
- ☐ **P2-17 (L1)** Club → STADIUM GOAL → tilbagebetaling kun som "≈ 25 min", "≈ 3 h", "More than 100 h of play" (ingen decimaler); med for få stewards: "Won't pay off until you add stewards".
- ☐ **P2-18 (L2)** History → Records (save i Division 1) → kortet "Top-flight records".
- ☐ **P2-19 (L3)** Squad → Senior → aldersprofil med pensioneringer om 1/3/5 sæsoner.
- ☐ **P2-20 (L4)** History → badges → længere stiger, ingen mistede trin, tre nye Senior-badges.
- ☐ **P2-21** Kassen under $0 og plads i truppen (hvis det sker) → "Sign a player · Free rescue", koster $0.

## P3 – Hvis tid

- ☐ **P3-1** Tekststørrelse 2–3 trin op (Indstillinger → Skærm og lysstyrke) → HUD, dock, Shop-kort, League-top: intet skåret af. Sæt tilbage.
- ☐ **P3-2** VoiceOver på HUD-kassen, næste-mål-knappen, et Shop-kort, Contact Support, STADIUM GOAL → læser tekst og pris.
- ☐ **P3-3** iPhone SE / lille skærm (eller Display Zoom) → navn på 2 linjer, Make room læsbar, Shop-kort hele.
- ☐ **P3-4** iOS 26 (ny fanebar) → gentag P2-4 og P2-5.
- ☐ **P3-5** Efter test-saves: Restore previous save → "previous save verified unchanged".

## Spørgsmål til ejeren

- ☐ **Q1** Er ordene gode: "League spot playoff", "(B/C team)", "Development League"?
- ☐ **Q2** Nye badge-trin (titles 250/500/1000, promotions 500/1000, matches 100k/250k, seasons 1000) og tre Senior-badges ("Senior champions", "Top-flight champions", "Top-flight arrivals"): OK?
- ☐ **Q3** Shop-beskederne (A-NAV-15), fx "The shop is temporarily unavailable. Please try again later.": god ordlyd?
- ☐ **Q4** Rolle-chippen "D · Dev" og holdfanerne "A · Div 3": hænger de godt sammen?
- ☐ **Q5** Sent i spillet kan samme kapacitetskøb stå op til 3 steder på Club, og der kan være to "Next:"-mål. Acceptabelt, eller skal det samles? (C1)
- ☐ **Q6** Skal fodnoten ved tilbagebetaling nævne, at tilfredsheds-effekter ikke er regnet med? (C4)

**Resultat:** OK ___ / fejl ___ / ikke set ___. Dato, iPhone, iOS-version: ___.
