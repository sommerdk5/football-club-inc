# Plan 16 – Kritisk vej mod offentlig lancering den 20. december 2026

**Status:** analyse til ejerbeslutning (5. dec 2026).
**Mål:** lancering den 20. december. Det er en målsætning, ikke en deadline, der berettiger at springe tests over.

Følgende kræver fortsat særskilt godkendelse:
- del B;
- offentlig udgivelse;
- produktionsændringer;
- nye omkostninger.

## 1. Bundlinje

Den 20. december kan nås, men **ikke med alle aftalte funktioner uden at gå på kompromis med spilbalance og saves**.

| Mulighed | Indhold ved lancering 20/12 | Vurdering |
|---|---|---|
| **L1 (anbefalet)** | **Del A fuldt**: nyt design og navigation, "FC Inc.", nyt ikon A3c, Shop fra saldo, rettede sæson- og kamptællere, B1/B1b, klubkalender, save-rammeværk, flag og kill-switch, tilgængelighed, Club-skærm og 6 stadiontrin (trin 1–5 aktive). Spilmotor og økonomi = RC 1.2.0 (afprøvet) | **Realistisk** med fuld QA. Del B kommer som opdatering 2.1 i januar–februar |
| L2 | L1 + generationskernen fra del B: alder/fødselsdage, positioner, talentrapport, værdikurve/overløb, F5/F2, migration (B5) | **Høj risiko.** Kræver godkendt del B ca. 7.–8. dec., grøn kalibrering ca. 12. dec. og ingen fund i iPhone-test. Mit skøn: 30–40 % chance uden kvalitetstab |
| L3 | Alle aftalte funktioner | **Ikke realistisk** inden jul uden at springe kalibrering eller test over |

## 2. Faste datoer bagud fra 20. december

| Dato | Milepæl | Hvorfor |
|---|---|---|
| 20/12 (søn) | Ejeren udgiver manuelt; evt. phased release starter | "Manual release" efter godkendt review |
| senest 16/12 | **Indsendelse til App Review** | Review tager typisk 1–2 døgn. Der skal være buffer til én afvisning. Ventetiden stiger før jul [S] |
| 14.–15/12 | RC-build på TestFlight + ejerens iPhone-P0-test + købstest på staging (sandbox) + produktionsklargøring | Kræver ejerens tid: ca. 2–3 timer |
| 12.–13/12 | Kodefrys (RC). T1 + T2 + review grønne | |
| 9.–10/12 | **TF-A** (én samlet intern build med alt i del A) + iPhone-test | Erstatter TF1 + TF2 |
| 6.–9/12 | Resten af del A parallelt (WP05, 06, 15, 18 + integration i GameContext) | 3–4 udviklere |

**Ikke-udviklingsopgaver, der skal ske før 16/12.** Hver kræver ejerens godkendelse:

1. **Produktion:**
   - deploy af sikkerhedsrettelsen og den aktuelle server til produktion;
   - verificering af RevenueCat-produktions-webhook;
   - aktiveringspost for produktionskøb (produktionsdatabasen);
   - AdMob live-annoncer.
   - **Uden disse lanceres spillet uden køb og/eller annoncer.**
2. **App Store Connect:**
   - version 2.0.0 (eller 1.3.0);
   - beskrivelse og "Hvad er nyt";
   - nye skærmbilleder (nyt design);
   - privatlivsoplysninger;
   - aldersgrænse;
   - review-noter;
   - eksportoverholdelse.
3. **Varemærketjek af ikonet** (let søgning).
4. **Privatlivspolitik:** den skal være publiceret (A-TEK-30 er stadig "Draft").

## 3. Færre TestFlight-builds

| Før | Nu (L1) | Nu (L2) |
|---|---|---|
| TF1, TF2, TF3, TF4, TF5 | **TF-A** (9.–10/12) + **RC** (14/12) | TF-A + **TF-B** (generationer, ca. 12/12) + RC |

Kvalitetssikringen bevares:
- T1/T2/review før hver build;
- iPhone-test af hver build;
- tur-retur med 1.2.0 i T1.

Færre builds betyder **færre ventepunkter, ikke færre tests**.

**Testappen "FC Inc. Test"** når ikke at blive oprettet og afklaret før jul.
- TF-builds installeres derfor på det rigtige bundle-ID (som Build A).
- Ejeren sikrer sit save inden installation: iCloud-backup og/eller en ekstra iPhone.
- Det giver samtidig den tidlige migrationstest på det rigtige bundle-ID (M1).

## 4. Funktioner, der konkret forhindrer lancering inden jul

| Funktion | Hvorfor den blokerer | Forslag |
|---|---|---|
| **Migration uden dyk (B5)** | Endnu ikke løst; simuleres nu | Udskyd hele del B til 2.1 (L1) |
| Alder, fødselsdage, positioner, talentrapport, værdikurve, overløb, F5/F2 | Ny motorlogik + kalibrering + UI + migration. Kalibreringen må ikke forceres | 2.1 |
| Stjernekraft og gyldne årgange (dynasti) | Afhænger af alder | 2.1 |
| Division 1 V2 og pokal | Stor, isoleret, kræver egen balancetest | 2.1 (eller 2.2) |
| Historik: legender og tidligere spillere | Datamodellen afhænger af del B | 2.1. Basis-History-hub med eksisterende data er med i L1 |
| Stadionringe og stadiontrin 6 | Del B | 2.1. Trin 1–5 er med i L1 |
| "Hvad et køb muliggør" (F4) | Afhænger af del B-økonomi | 2.1. "≈ N min indtægt" er med i L1 |

**Vigtigt spørgsmål til ejeren:** er Football Club Inc. allerede udgivet offentligt i App Store, eller er 20/12 den første offentlige udgivelse?

- Hvis det er **første udgivelse**, er der ingen offentlige spillere med gamle saves. Kun testernes saves skal migreres. Det sænker risikoen ved del B i 2.1 væsentligt.
- Det ændrer ikke anbefalingen om L1, men gør L2 lidt mindre risikabel.

## 5. Kapacitet og arbejdsform frem mod 16/12

- Del A: 4 udviklere parallelt (WP05, WP06 + GameContext-integration, WP15, WP18), 1 test, 1 review.
  - Det ligger inden for de godkendte grænser, så længe del B-simuleringen er færdig. Ellers 3 udviklere.
- Godkendelser samles. Ejeren skal tage stilling 4 gange:
  1. **6.–7/12:** L1 eller L2 + godkendelsespakke 1 (WP02–04).
  2. **9.–10/12:** batch 2 + TF-A-build + iPhone-test (ca. 1–2 timer).
  3. **14.–15/12:** RC-build, iPhone-P0, staging-købstest, produktionsdeploy/-aktivering og App Store Connect-indhold (ca. 3 timer).
  4. **16/12:** indsendelse. **20/12:** udgivelse.
- Dokumentation: kun godkendelsespakker og en kort status. Ingen nye planbilag.

## 6. Risici for 20/12 (også med L1)

| Risiko | Afbødning |
|---|---|
| App Review-afvisning | Indsend 15.–16/12. Review-noter forberedes (findes fra plan/04). Én runde buffer |
| Fund i iPhone-test af TF-A eller RC | TF-A tidligt (9.–10/12) giver tid til én rettelsesrunde |
| Kapacitetsgrænser i Claude Max | Ejeren aflæser forbruget. Del A har buffer |
| Produktionsklargøring (køb og annoncer) tager længere tid | Kan forberedes nu (runbooks findes). Alternativt lanceres uden køb, som slås til senere |
| Ejerens tid | 4 samlede beslutningspunkter |
