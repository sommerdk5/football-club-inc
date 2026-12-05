# Plan 15 – Kritisk revurdering af tidsplanen (5. dec 2026)

**Anledning:** ejeren stiller spørgsmål ved estimatet på 18–19 uger.
**Status:** dette er en revurdering, ikke en ny godkendelse.

- Implementeringen af del A kører under godkendelsen fra 5.12.
- Del B kræver særskilt godkendelse.
- Tidsplanen revurderes igen efter 7 dages faktisk udvikling.

## 1. Konklusion

**Plan/12b's estimater bygger i praksis på menneskelig udviklingshastighed.** Den målte hastighed med Claude Code ligger langt over dem.

- Kalenderen bør derfor strammes markant.
- **En funktionelt færdig 2.0.0 på 5–6 uger er realistisk.** Det svarer til, at alle funktioner fra del A og del B er implementeret, testet og samlet i én intern build, omkring 11.–15. januar 2027.
- Det forudsætter tre ting:
  - del B-specifikationen er klar i uge 2;
  - kapaciteten i Claude Max rækker;
  - ejeren kan tage stilling til samlede godkendelser 2–3 gange om ugen, også i julen eller lige efter.
- 4 uger er muligt, men kun hvis intet går galt. Jeg vil ikke love det.

## 2. Målt hastighed i bølge 1 (dokumenteret, 5. dec)

Agenttiden er den tid, sessionen faktisk kørte, aflæst fra kørslerne.

| Pakke | Plan/12b-estimat | Faktisk | Resultat |
|---|---|---|---|
| WP04 flag + TUNING | 4–6 udviklerdage / 8–15 agenttimer | ≈ 17 min udvikling + ≈ 8 min review + én rettelsesrunde | 1.501 linjer, 2 nye checks, 44/0/1 |
| WP02 save-rammeværk | 6–9 udviklerdage / 18–30 agenttimer | ≈ 26 min + 7 min flytning + ≈ 20 min review + én rettelsesrunde (i gang) | 1.449 linjer, 3 nye checks, 45/0/1; review fandt 1 middel-høj fejl |

**Fortolkning:**

- **Hurtigst går det, når opgaven er velafgrænset og godt specificeret.** Her er agenterne 10–50 gange hurtigere, end estimatet antog.
- **Kvalitetsløkken virker og tager tid.** Review, rettelse og re-test fandt reelle fejl, fx dobbelt kreditering ved import og en forkert importsti. Løkken skal bevares, men den koster kun timer, ikke dage.
- **Hastigheden er målt på to pakker i infrastruktur, ikke i spilmotor og UI.** Den kan ikke overføres 1:1 til del B, hvor balance og spiloplevelse kræver iteration.

## 3. Genbrug af eksisterende kode

Kodebasen i RC 1.2.0 består af ca. 6.900 linjer spilkode (heraf motor og liga ca. 5.200), ca. 6.200 linjer automatiske checks og ca. 8.100 linjer UI.

| Område | Genbrug | Kommentar |
|---|---|---|
| Spilmotor, liga, økonomi, offline, kampafvikling | **Høj (≈ 80–90 %)** | Udvides; skrives ikke om |
| Butik, køb, annoncer, server, sikkerhed | **≈ 100 %** | Røres ikke |
| Saves | Høj | WP02 lægger en ramme ovenpå; RC's indlæsning bevares |
| UI (skærme, komponenter) | Middel (≈ 50–70 %) | Nyt designsystem, ny navigation og nye skærme; mange komponenter kan tilpasses |
| Tests | Høj | 40+ eksisterende checks er sikkerhedsnettet |

**Ejerens vurdering på ≈ 85 % passer for det oprindelige produkt.**

Del B er dog mere end finpudsning. Den tilføjer nye systemer:
- alder;
- positioner;
- stjernekraft og gyldne årgange;
- Division 1 V2 og pokal;
- historikdata;
- migration af eksisterende klubber.

## 4. Hvad kræver reelt nyudvikling?

| Opgave | Omfang | Kan køre parallelt? |
|---|---|---|
| Alder, fødselsdage, karriereprofiler (WP07) | Stor, ny motorlogik | Nej. Det er kernen i den kritiske vej |
| Positioner + talentrapport (WP09) | Stor | Ja, efter kontrakt med WP07 |
| Værdikurve + overløb (WP10), lønloft/F5/F2 (WP11) | Middel | Delvist |
| **Migration af eksisterende klubber uden dyk (WP12, B5)** | **Største faglige risiko** | Nej. Afhænger af 07–11 |
| Division 1 V2 + pokal (WP13) | Stor, men isoleret | Ja, fuldt parallelt |
| Historik og History-hub (WP14) | Middel | Ja |
| Stjernekraft og gyldne årgange (WP08) | Middel | Efter 07 |
| UI for de nye systemer (WP16, WP17) | Middel–stor | Ja, efter designsystemet |

**Parallelt inden for få dage:**
- alt det resterende i del A (WP05, 06, 15, 18): 2–4 dage;
- WP13 (Division 1/pokal) og WP14 (historik) kan starte, så snart del B er godkendt.

## 5. Administration, dokumentation og gentagne analyser

**Ærlig vurdering:**

- Indtil nu er hovedparten af arbejdet gået til **analyse, simulering og planlægning**: plan/01–15, design i flere runder og beslutningslog. Det har været nødvendigt for at få et gennemtænkt koncept. Men den samme beslutning er flere gange blevet beskrevet i både plan, log, masterdokument og rapport.
- **Fremover skæres der ned:**
  - Én kort rapport pr. arbejdspakke (højst ½ side).
  - Én samlet godkendelsespakke pr. batch.
  - Ét ugentligt statusnotat.
  - Ingen nye planbilag, medmindre ejeren beder om det. Beslutninger skrives kun i beslutningsloggen.
  - Ingen nye analyser eller simuleringer, medmindre en konkret balancegrænse fejler.
- **Det bevares, fordi det er kvalitet og ikke bureaukrati:**
  - uafhængigt review;
  - uafhængige tests;
  - fysisk iPhone-test;
  - ejerens godkendelse før merge.
- **Koordinatorens overhead** bør ligge på højst ≈ 15 % af den samlede agenttid.

## 6. Hvad forhindrer konkret 4–6 uger?

| # | Hindring | Effekt | Afbødning |
|---|---|---|---|
| 1 | **Del B-specifikationen er ikke færdig.** B5-migrationen simuleres stadig | Blokerer WP07–12 | Del B skrives straks, når plan/14 foreligger; mål: godkendelse i uge 2 |
| 2 | **Migration uden dyk (B5)** er ikke løst endnu | Den største tekniske usikkerhed | Prioriteres først; kan kræve 1–2 ekstra iterationer |
| 3 | **Balance kræver iteration.** Hver ændring kræver simulering på 20 seeds (timer, ikke dage) | ≈ 1 uges kalibrering i alt | Kør natligt; kun ved fejlende grænser |
| 4 | **Kapacitet i Claude Max** (60 %-loftet, 5-timersvinduer) | Kan halvere hastigheden | Mål forbruget i uge 1; ejeren aflæser |
| 5 | **Ejerens tid i julen** | Godkendelser og iPhone-test kan vente 1–2 uger | Agenterne arbejder videre; batches samles |
| 6 | **Builds og TestFlight** kræver godkendelse og evt. EAS-kvote | Hver build ≈ ½–1 dag inkl. Apple-behandling og iPhone-test | Færre, større builds; aflæs EAS-kvoten |
| 7 | Integrationskonflikter i UI-filer | Timer pr. konflikt | Filejerskab, små batches |

## 7. Revideret kalender (forventet, start 7. dec)

| Milepæl | Plan/12c | **Revideret** | Forudsætning |
|---|---|---|---|
| Del A færdig og samlet | uge 5 | **uge 1–2** (ca. 11.–18. dec.) | Godkendelse af batch 1–2 |
| Del B-spec godkendt | uge 2–3 | **uge 2** | Plan/14 + ejerens svar |
| Første nye TestFlight (TF1) | uge 6 | **uge 2–3** (før jul, hvis build godkendes) | Build-godkendelse, testapp eller ekstra iPhone |
| Funktionelt færdig 2.0.0 | uge 13 | **uge 5–6** (ca. 11.–15. jan.) | Punkt 1–5 i §6 |
| Afsluttende kvalitetssikring (RC + soak + iPhone) | uge 15–16 | **uge 7–8** | Ingen nye mekanikændringer |
| Offentlig udgivelse (100 %) | uge 18–19 | **uge 9–11** (ultimo feb.–medio marts) | App Review og phased release; særskilt godkendelse |

**Ikke komprimerbart:**
- Apples behandlingstider;
- App Review: 1–3 dage pr. runde, plus risiko for afvisning;
- phased release: 7 dage til 100 %;
- ejerens iPhone-test.

## 8. Ændringer i arbejdsformen (forslag)

1. **Hyppigere merge-godkendelser**, når der er noget klar: dagligt eller hver 2. dag, frem for fast 2 gange om ugen. Ejeren svarer blot "godkendt batch N". Det fjerner ventetid.
2. **Del B godkendes i én samlet runde**, når plan/14 foreligger. Ingen yderligere idérunder.
3. **Kortere rapportering**, jf. §5.
4. **Revurdering efter 7 dage** med faktiske tal: leverede pakker, review-fund, forbrug og blokeringer.
