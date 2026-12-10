# 47 – Status og GO/NO-GO, 10.12.2026

**Til:** ejeren.
**Grundlag:** din statusrapport 10.12.2026 (C2, D, E og upload).
**Kode:** `1bbaaff`, uændret.

**Ingen agent har ændret kode, deployet, aktiveret eller indsendt noget.**

---

## 1. Vurdering af rapporten

| Trin | Status | Vurdering |
|---|---|---|
| **B** Migration | **Gennemført** | Godkendt 9.12. |
| **C1** Server `1bbaaff` | **Gennemført** | Godkendt 10.12., overvågning ren |
| **C2** RevenueCat + lås 1/2/4 | **Gennemført** med 3 bekræftelser, der skal sendes (§2) | Status `not_activated`, `ready:true`. Webhook-testene viste først kun SANDBOX og derefter SANDBOX + PRODUCTION. Sandbox- og production-secret'en er altså forskellige, og begge virker. Live-køb er låst |
| **D** AdMob | **Gennemført** til build 10 | D1/D2 er OK. D3 (kobling til App Store-opslaget) kommer efter release |
| **E** Build 10 | **Gennemført** | 2.0.0 (10) fra `1bbaaff`, profil `production`, 37 flag, uden test-save. Uploadet til ASC 6840331126. Build-ID `3ed201a8-…`. Ikke indsendt |
| **F** Røgtest | **Udestår** | Fil 42 |
| **G** App Store Connect | **Udestår** | Fil 43, inkl. IAP-metadata |
| **H** Indsendelse | **Udestår** | Kræver F, G og §2 |
| **C3** Aktivering af live-køb | **Udestår**, først efter Apples godkendelse | Jeg leverer en rettet vejledning, se §5 |

---

## 2. Tre bekræftelser til C2 og én til E (kun se; ingen ændringer)

| # | Hvad | Forventet | Hvorfor |
|---|---|---|---|
| **K1** | RevenueCat → Project settings → **Sandbox Testing Access** | **Anybody** | App Review køber i sandbox. Er adgangen begrænset, får anmelderen ikke sine køb, og det giver afvisning. Din rapport nævner "særskilt sandbox-adfærd er deaktiveret", men ikke dette felt |
| **K2** | RevenueCat → Webhooks 1 og 2 → åbn hver | Begge har præcis **5 events**: Initial purchase, Non renewing purchase, Cancellation, Refund reversed og **Transfer**. Webhook 3 (staging) er uændret | Din rapport anbefaler selv en endelig kontrol |
| **K3** | Replit → Publishing → historikken for Republish ved C2.5 | Ingen "Development database changes", ingen SQL | Dokumentation for, at publiceringen ikke ændrede databasen |
| **K3b** | Production Database, read-only: C0.2-fingeraftrykket (fil 45) | Præcis `12 \| 83 \| da9bb1e7… \| 28 \| 6844c4f5… \| 21 \| 1252affe…` | Bekræfter K3 objektivt |
| **K4** | Byggemappen på hjemme-PC'en (fil 41, l. 168) | `credentials.json` er slettet (`del credentials.json`), og `dir credentials.json` giver "File Not Found" | Signeringsnøglerne må ikke blive liggende uden for den sikre placering |

---

## 3. GO/NO-GO

| Beslutning | Svar | Betingelse |
|---|---|---|
| **F – røgtest af build 10** | **GO nu** | Først **fil 41 trin 0**: tag skærmbilleder af klubben (navn, division, spillere, kasse, `MATCHDAY n`). Installér **oven på** 2.0.0 (9), og slet aldrig appen. Spillets save er ikke med i iCloud-backuppen |
| **G – App Store Connect** | **GO nu**, parallelt med F | Fil 43. Hver ændring i ASC sker kun efter din egen godkendelse af det afsnit. Vælg build 10 først efter "røgtest build 10 OK" |
| **H – indsendelse fredag 11.12.** | **NO-GO i dag. Bliver GO**, når betingelserne til højre er opfyldt | 1) F: alle 10 punkter OK. 2) G komplet, inkl. at alle 6 IAP er "Ready to Submit" med review-screenshot og knyttet til versionen. 3) K1–K4 OK. 4) Min afsluttende gennemgang af dine G-skærmbilleder |
| **C3 – aktivering af live-køb** | **NO-GO** indtil Apples godkendelse | Rettet vejledning (§5) og din særskilte godkendelse |

**Risici, der kan flytte fredag til mandag:**
- **IAP-metadata:** Remove Ads og Empire Investment står som "Missing Metadata" og skal udfyldes.
- **Agreements:** Business → Agreements skal vise "Paid Apps" = Active.
- **Screenshots:** De skal være klar.

Mandag 14.12. er stadig inden for planen.

---

## 4. Næste konkrete trin (i rækkefølge)

1. **K1–K4** (5–10 min, kun se). Send mig resultatet.
2. **F** (fil 42, ca. 10 min): skærmbilleder af klubben → installér 2.0.0 (10) oven på (9) → de 10 punkter.
   - Send mig "røgtest build 10 OK" eller nummeret på et punkt, der fejlede.
   - **Punkt 6** (butikken med priser i kr.) kræver, at IAP'erne kan hentes fra App Store. Står der "Paused" eller ingen priser: STOP. Årsagen er typisk IAP-status i ASC (G §9).
3. **G** (fil 43), med disse tre først, fordi de kan tage tid:
   - **§9 IAP:** Udfyld metadata og review-screenshot for **Remove Ads** og **Empire Investment**, til de står som "Ready to Submit". Kontrollér de andre fire.
   - **Business → Agreements:** "Paid Apps" = Active, inkl. skat og bank.
   - **§11 Screenshots:** udskift 3 og 6 (D2), jf. beslutning 16.
   - Derefter §1–§8 og §10–§12.
   - **Valgfrit, kræver din godkendelse:** App Store Server Notifications → RevenueCat. Jeg sender den præcise vejledning, hvis du vil have det før indsendelsen. Det er ikke et krav for indsendelsen.
4. **Min gennemgang** af G (skærmbilleder af alle udfyldte sider), derefter **H** (fil 40 §H / `indsendelse.md`): Submit for Review med **manuel release**.

---

## 5. Åbent punkt: C3 (aktivering) skal rettes før brug

Ifølge Replit bruger Shell i workspacet **development**-databasen (`heliumdb`). Produktionen hedder `neondb`. Kører man aktiveringskommandoen fra pakke 40 i Shell, havner aktiveringen i development, og live-køb forbliver lukket.

Jeg leverer en rettet C3-vejledning med samme slags værn som i D2 (kører kun mod `neondb` med backup-skema), testet lokalt, **før indsendelsen**. Den skal først bruges efter Apples godkendelse.

---

## 6. Opdateret tidsplan

| Dag | Trin | Note |
|---|---|---|
| ~~Tirs 8.12.~~ | Beslutninger, A | Gennemført |
| ~~Ons 9.12.~~ | B (B1+B2), C0, C1 (incl. D0–D3) | Gennemført |
| ~~Tors 10.12.~~ | C1.9, C2, D, E + upload | Gennemført |
| **Tors 10.12. (resten)** | K1–K4, **F**, start **G** (IAP-metadata, Agreements) | |
| **Fre 11.12.** | G færdig → min gennemgang → **H: Submit** (manuel release) | **Mål** |
| Lør 12.–søn 13.12. | Apples review | Antagelse: Apple reviewer også i weekender |
| **Man 14.12.** | Seneste anbefalede indsendelse | Giver tid til én afvisning |
| **Ons 16.12.** | Sidste mulige indsendelse | Senere = 20.12. er i fare |
| Efter godkendelse, senest **lør 19.12.** | **C3** efter rettet vejledning, kontrol med header | Særskilt godkendelse |
| **Søn 20.12.** | **Release this version**, tjek inden for 1 time, derefter AdMob D3 | Særskilt godkendelse |
| Senest **tors 31.12.** | Unpublish `fci-staging`; C4 (Test Store-nøglen) | |
| Tidligst **19.1.2027** | `DROP SCHEMA fci_backup_20261208` efter 30 dage stabil drift | Efter aftale |
