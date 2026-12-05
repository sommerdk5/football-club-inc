# Plan 12d – Separat testapp, masterdokument del A/B, kapacitetsregler og vej til start før jul

**Status:** tillæg til plan/12c, som ejeren godkendte den 5. dec. 2026. Dette er en undersøgelse; der er **ikke oprettet noget**.
**Afgrænsning:**
- Implementeringsstart kræver særskilt godkendelse.
- Build A (`390eac2`) røres ikke.
- Ingen merges, builds, deploys, nye omkostninger eller ændringer i App Store Connect uden godkendelse.

**Mærker:**

| Mærke | Betydning |
|---|---|
| [V] | Verificeret i repoet (fil angivet) |
| [S] | Skøn |
| [U] | Uverificeret; skal afklares før beslutning |

---

## 1. Kapacitetsregler (fem sessioner, skalering efter forbrug)

**Udgangspunkt:** start med 5 samtidige sessioner (koordinator, 2 udviklere, test, review), jf. plan/12c §2.4.

**Rammen beskytter ejerens øvrige brug af Claude:**

| Grænse | Regel |
|---|---|
| Ugegrænse | Projektet må højst bruge **≈ 60 %** af ugens forbrug. De sidste 40 % er reserveret til ejeren. Ved 60 % stopper agenterne til næste nulstilling |
| 5-timersgrænse | Agenterne starter ikke nye opgaver, når vinduet er ≈ 70 % brugt. Ejeren kan når som helst skrive **"pause agenter"**; så afslutter de igangværende trin og stopper |
| Ejerens arbejdstid | Agenterne kører fortrinsvis uden for de tidsrum, ejeren selv angiver, så 5-timersvinduet er frit, når ejeren arbejder |
| Opskalering | Til 4 udviklere først efter en hel uge under ≈ 45 % ugeforbrug |
| Tilkøb | Aldrig: ingen usage credits, ingen API-nøgle (`ANTHROPIC_API_KEY`), intet Replit Agent-forbrug |

**Begrænsning [V]:**
- Koordinatoren kan ikke selv aflæse forbrugsmåleren. Den vises under Settings › Usage hos ejeren.
- I pilotugen beder vi derfor ejeren om at aflæse uge- og 5-timers-% to gange dagligt (ca. 1 minut).
- Derefter er én aflæsning ved hver samlet godkendelse nok.
- Koordinatoren fører et forbrugslog (agenttimer pr. dag og ejerens aflæsning), så skaleringen bygger på faktiske tal.

**Konsekvens [S]:** 60 %-loftet kan gøre det nødvendigt at køre 2–3 udviklere frem for 4. Det kan forlænge L2 med op til 2–3 uger. Ejerens adgang til Claude prioriteres højere end kalenderen.

## 2. Separat intern testapp – undersøgelse

### 2.1 Udgangspunkt [V]

- Appen har bundle-ID `dk.asstudio.footballclubinc` (`artifacts/club-empire/app.json`).
- Build A er bygget med EAS-profilen `staging-a` på **samme** bundle-ID, mod `fci-staging.replit.app`, med Apple sandbox og App Store Connect app-ID `6840331126` (`eas.json`).
- Saves ligger lokalt i appens egen lagring (`game/savePersistence.ts`, AsyncStorage). iOS adskiller lagring pr. bundle-ID.
- Testsaves kan **importeres** i testbuilds (TestSavePanel, D7-vagt i `app.config.js` / `testSaveBuildPolicy.js`).
- Der findes **ingen eksportfunktion** for et rigtigt save.

**Følge:** så længe testbuilds bruger samme bundle-ID, erstatter hver TestFlight-installation den installerede app, og saves i den lagring migreres.

### 2.2 Forslaget

Lav en app-variant **"FC Inc. Test"** med eget bundle-ID (endeligt forslag i plan/12e: `dk.asstudio.footballclubinc.test`):
- eget navn og et tydeligt TEST-mærke på ikonet;
- staging-server, sandbox-køb og kun Googles testannoncer;
- styres af én miljøvariabel i `app.config.js` (en "APP_VARIANT").

Den rigtige app og dens save ligger urørt side om side med testappen på telefonen.

### 2.3 Fordele

- Ejerens rigtige app og save erstattes aldrig. Ejeren kan spille 1.2.0 og teste TF1–TF4 på samme telefon.
- Testdata (syntetiske saves, sandbox-køb, staging-wallets) holdes adskilt fra rigtige data.
- Fejl i en tidlig build kan ikke skade ejerens rigtige klub.
- Testsave-import kan være slået til permanent i testappen, mens den forbliver spærret i den rigtige app (D7-vagten bevares).

### 2.4 Ulemper og risici

- **Køb testes ikke helt realistisk:** produkt-ID'er er unikke pr. App Store Connect-konto. Testappen skal derfor have **egne testprodukter** med andre ID'er, plus en egen app i RevenueCat. Koden (flow, kvitteringer, wallet, idempotens) testes, men ikke de rigtige produkter og priser.
- **Migration af det rigtige save testes ikke automatisk:** testappen kan ikke læse den rigtige apps lagring. Migration testes med syntetiske saves, Build A-saves og korpus, ikke med ejerens faktiske save.
  - Ejerens eget save kan kun komme med, hvis der laves en eksportfunktion i den rigtige app. Det kræver en opdatering af den rigtige app og anbefales ikke før 2.0.0.
- **Ekstra opsætning hos Apple og RevenueCat:** nyt App ID, provisioning-profil, ny app-post i App Store Connect og ny app i RevenueCat. Alt er **nyt og separat**, men oprettelsen er en ændring i App Store Connect og RevenueCat og kræver ejerens godkendelse.
- **Navnet i App Store Connect** skal være unikt på tværs af App Store, fx "FC Inc Internal Test". Appen indsendes aldrig til review og bliver aldrig offentlig.
- **Serveren [U]:**
  - Det er uafklaret, om staging-serverens webhook og produktvalidering accepterer en anden RevenueCat-app og andre produkt-ID'er. Det kan kræve en lille, flag-styret serverændring.
  - Testappen og Build A deler staging-database, adskilt pr. wallet.

### 2.5 Omkostninger

| Post | Forventet | Status |
|---|---|---|
| Apple Developer Program | 0 kr. ekstra; flere apps i samme konto er inkluderet. Det eksisterende distributionscertifikat kan signere begge apps. **Ingen certifikater slettes eller tilbagekaldes, og ejerens øvrige apps påvirkes ikke** | [S], kendt Apple-praksis |
| TestFlight (intern) | 0 kr.; intern test kræver ikke Beta Review | [S] |
| RevenueCat, ekstra app i samme projekt | Forventet 0 kr. med sandbox-køb | [U]: ejerens RevenueCat-plan |
| AdMob | 0 kr.; testappen bruger Googles testannonce-ID'er og ændrer ikke AdMob-konfigurationen | [S] |
| EAS/byggeplatform | Samme som i dag pr. build. 5 testbuilds koster det samme, uanset bundle-ID | [U]: om builds tæller mod en betalt kvote |
| Staging-server | Inden for det godkendte budget ($1,50/dag, $9 i alt) | [V], ejerens ramme |

**Konklusion:** ingen nye faste omkostninger forventes. To punkter skal bekræftes af ejeren, før der oprettes noget: RevenueCat-planen og EAS-kvoten.

### 2.6 Anbefaling – hybridmodel

1. **TF1–TF4 i testappen** ("FC Inc. Test"). Ejeren oplever de nye funktioner løbende uden risiko for det rigtige save.
2. **TF5 (RC 2.0.0) på det rigtige bundle-ID.** Det er den eneste build, der verificerer rigtige produkter, priser og migration af rigtige saves.
   - Før installationen bør ejeren tage backup (iCloud-backup af telefonen) eller bruge en sekundær enhed.
   - 1.2.0-tur-retur-testen (T1) er krav fra TF1.
3. **Opsætningen sker som en del af TF1 (WP04)**, men først efter særskilt godkendelse af:
   - a) den nye app-post i App Store Connect;
   - b) RevenueCat-appen og testprodukterne;
   - c) build-ændringen i `app.config.js` / `eas.json`.

**Alternativ uden ny app:** samme bundle-ID, men test kun på en sekundær iPhone. Det er billigst, men kræver en ekstra enhed og giver ikke ejeren nye funktioner på den daglige telefon.

## 3. Masterdokumentet i to godkendelsesdele

| Del | Indhold | Kilder |
|---|---|---|
| **A** | Teknisk fundament · savearkitektur og migration (rammeværk) · navigation og designsystem · brugeroplevelse · eksisterende funktioner og nødvendige rettelser (én klubkalender, sæson- og kamptællere, B1/B1b, walkovers) · testapp-variant · flag/kill-switch · CI og testniveauer | plan/12, 12b, 12c, 12d; design F/G/H; grupperne om historik og rettelser |
| **B** | Nye spilmekanikker · økonomi · alder og generationsskifte · talentudvikling · transfers · dynasti · pokalturnering · stadionudvikling · købsværdi | plan/05–11, plan/13 (kalibrering) |

### 3.1 Hvad fra del A kan udvikles sikkert før del B?

**Grundregel mod dobbeltarbejde:**
- Del A-kode må **ikke indeholde økonomiske tal eller mekanikregler**.
- Alle værdier, der kalibreres i del B, læses fra én konfigurationstabel, som del B udfylder.
- UI-komponenter bygges generisk (fx "konsekvensvisning", "flervalg + Undo") og får indhold fra del B senere.

| Opgave | WP | Sikker før B? | Begrundelse / betingelse |
|---|---|---|---|
| CI, natlige kørsler, compat-matrix, screenshot-baseline | 03 | **Ja** | Uafhængig af mekanik |
| Flag/kill-switch, privatliv, testapp-variant | 04 | **Ja** | Ren infrastruktur |
| Save-rammeværk: versioneret skema, migrationskæde, idempotens, 1.2.0-tur-retur | 02 | **Ja**, rammen | Selve B-felterne (alder, positioner, historik) tilføjes i WP12. Rammen skal understøtte kæden 1.2.0 → TF1 → … → TF4 |
| Én klubkalender, tællere, B1/B1b, walkovers | 05 | **Ja**, med betingelse | Kalenderen bygges som en udvidelig hændelsesliste, så fødselsdage, pokalrunder og overløbsfrist (B) kan tilføjes uden omskrivning |
| HUD, faner (History erstatter More), Shop fra saldo, "FC Inc.", Big Shoulders/Inter, 12 pt | 06 | **Ja** | Designsystemet er godkendt. Butikkens beløb læses dynamisk; pakker og priser ændres ikke |
| Tilgængelighed (Reduce Motion, Dynamic Type) | 18 | **Ja** | Uafhængig |
| Club-skærm, kampbanner, 6 grafiske stadiontrin | 15 | **Ja**, med betingelse | Trinnene knyttes til eksisterende stadionniveau via en tabel. Stadionringe (D9) er del B |
| History-hub med eksisterende data (trofæer, sæsonarkiv, rekorder) | 14 (del) | **Delvis** | Skallen og visningen af eksisterende data er sikre. Datamodellen for legender, generationer og tidligere spillere venter på del B, så den ikke skal omlægges |
| Direkte handlinger, flervalg, Undo, konsekvensvisning | 16 (del) | **Delvis** | Den generiske ramme og Undo-invarianter er sikre. Det endelige spillerlayout venter på B, fordi alder og positioner ændrer oversigten markant |
| "Minutters indtægt" ved pengepakker | 17 (del) | **Delvis** | Visningen er sikker og beregnes af aktuel indtægt. Dynamiske investeringseksempler og F4 afventer B |
| Alt i WP07–13, 17 (F2/F4), 19, 20 | – | **Nej** | Afhænger af kalibreringen i del B |

**Skøn [S]:**
- Det sikre del A-arbejde svarer til ≈ 35–45 udviklerdage (≈ 90–150 agenttimer).
- Det kan holde 2–3 udviklingsagenter beskæftiget i ≈ 3–4 uger, uden at del B er godkendt. Det dækker jul og nytår.

## 4. Vej til implementeringsstart før jul

| Forudsætning | Ansvar | Mål |
|---|---|---|
| Kalibrering (plan/13) færdig og afrapporteret | Koordinator | Uge 1 (7.–11. dec.) |
| App-ikon og Talent-farve besluttet | Ejer | Uge 1–2 |
| Masterdokument **del A** fremlagt | Koordinator | ≈ 11.–14. dec. |
| Del A godkendt + **særskilt implementeringsgodkendelse** | Ejer | ≈ 15.–18. dec. |
| Masterdokument del B fremlagt | Koordinator | ≈ 18. dec. (eller januar, hvis ejeren ikke har tid) |

**Efter implementeringsgodkendelsen:**
- Agenterne arbejder på **isolerede udviklingsgrene** fra `390eac2` uden merges.
- Hver gren har en ansvarlig agent, og fil-ejerskabslisten overholdes.
- Godkendelsespakker samles og fremlægges, når ejeren har tid. Ingen merge, build eller deploy i mellemtiden.
- Er ejeren utilgængelig i julen, fortsætter agenterne på del A-grene. Der opstår intet, der kræver hurtig handling fra ejeren.

**Effekt på kalenderen [S]:**
- En start ≈ 16.–18. dec. med del A betyder, at den første nye TestFlight-build (TF1, i testappen) kan være klar til godkendelse i **uge 5–6** (ca. 4.–15. jan.). Det er uændret til ca. 1 uge tidligere end plan/12c.
- Første mærkbare forbedring (skærmbilleder fra rigtig kode) kan komme i **uge 3–4**.

## 5. Beslutninger ejeren skal træffe (senere, ikke nu)

1. Testapp: hybridmodel (anbefalet), kun sekundær iPhone, eller ingen testapp.
2. Bekræft RevenueCat-plan og EAS-kvote, før noget oprettes.
3. Godkend masterdokument del A.
4. Godkend implementeringsstart særskilt.
5. Angiv tidsrum, hvor agenterne helst ikke skal bruge kapacitet.
