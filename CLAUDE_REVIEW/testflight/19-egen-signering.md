# 19 – Din egen iOS-signering til EAS-builds (uden at røre dine andre apps)

**Til:** ejeren. **Dato:** 2026-12-03. **Branch:** `claude/release-candidate-1.2.0`.
**Status:** kun research. Vi har **ikke** oprettet eller tilbagekaldt certifikater, **ikke** kørt `eas build/submit/credentials/login` og **ikke** været logget ind på nogen Apple-, Expo- eller Replit-konto. Kommandoerne til nøgle/CSR/.p12 er afprøvet her med et **falsk test-certifikat** (OpenSSL 3.0.13 på Linux), ikke på Windows og ikke mod Apple.
> **Opdateret 2026-12-03 (aften): Du har lavet dit eget certifikat og uploadet det.** Status, "Team: None"-analysen og de næste trin står i **§9**. Kort: "Team: None" er **ikke** en blokering (verificeret i `eas-cli` 27.11.0). Anbefalet build: uden Apple-login (§9.4).

**Baggrund:** [16 §10](16-expo-eas-forbindelse.md) (genbrug af et eksisterende certifikat) og [18](18-windows-build-guide.md) (Windows-build). Dette dokument er planen for det tilfælde, som vi nu ved er dit: **den private nøgle til de tre certifikater ligger hos Replit og kan ikke hentes.**

Hvert svar er delt i **Verificeret (kilde)** og **Antagelse**. "Verificeret" betyder: vi har selv læst det i kilden i dag (Apple, Expo, Replit eller `eas-cli` 27.11.0's kildekode, hentet med `npm pack`, ikke kørt).

---

## 0. Kort fortalt

1. **Anbefaling:** Lav dit **eget "Apple Distribution"-certifikat** med en nøgle, som **du** laver på din Windows-PC. Giv det til Expo (`kimsommers-team`) som en `.p12`-fil. Så ejer du nøglen, og Replit og dine andre apps bliver ikke rørt. Ingen tilbagekaldelse.
2. **Første, ufarlige tjek:** På developer.apple.com → Certificates → **+**: Kan du vælge **"Apple Distribution"**? Det ser du, **før** du uploader noget. Er den grå/blokeret, er grænsen nået, og så venter vi på Replit Support (§6). Om grænsen på 3 gælder for de to typer **tilsammen** eller **hver for sig**, skriver Apple ikke nogen steder, vi kunne finde. Det er derfor, vi tjekker i portalen.
3. **Lad aldrig EAS selv lave certifikatet.** EAS laver altid typen **"iOS Distribution"** (verificeret i kildekoden), og den type har du allerede 3 af. EAS vil så tilbyde at **tilbagekalde** et af dem. Det må aldrig ske (STOP-regler, §5).
4. **Skriv til Replit Support** (udkast i §6), uanset hvad. De er de eneste, der kan sige, hvilke af de tre certifikater Launch bruger.
5. En ny App Store-profil til `dk.asstudio.footballclubinc` gælder **kun** den app. Den ugyldiggør ikke andre profiler, så længe ingen certifikater tilbagekaldes og appens "capabilities" ikke ændres (§2, spm. 3c).

---

## 1. Små ord, du skal kende

| Ord | Betyder |
|---|---|
| **Distributionscertifikat** | Apples bevis på, at en app kommer fra dit team. Hører til **hele teamet**, ikke én app. Består af en offentlig del (hos Apple) og en **privat nøgle** (en hemmelig fil hos den, der lavede den). |
| **Apple Distribution** | Den nye type (Xcode 11 og senere). Kan bruges til iOS og App Store Connect. |
| **iOS Distribution** | Den gamle type ("For use with Xcode 11 and earlier"). Dine 3 nuværende er af den type. |
| **CSR** | "Certificate Signing Request": en lille fil, du laver sammen med din private nøgle og uploader til Apple. Apple giver et certifikat (`.cer`) tilbage. |
| **.p12** | En fil med certifikat **og** privat nøgle, låst med et kodeord. Det er den, EAS skal have. Den er hemmelig. |
| **Provisioning profile** | Kobler **én app** (bundle-id) til **ét** certifikat. Laves pr. app. |

---

## 2. Svar på dine spørgsmål

### Spørgsmål 1. Kan der laves et "Apple Distribution"-certifikat ved siden af de tre "iOS Distribution"?

**Svar: Måske. Apple skriver det ikke. Du kan se det selv i portalen uden at ændre noget (§4, trin B).**

**Verificeret (kilde):**
- Begge typer findes stadig og kan begge bruges til at sende iOS-apps til App Store Connect: "Apple Distribution – Distribute your iOS, iPadOS, macOS, tvOS, visionOS, watchOS app … or submit it to App Store Connect" og "iOS Distribution – … For use with Xcode 11 and earlier" ([developer.apple.com/help/account/certificates/certificates-overview](https://developer.apple.com/help/account/certificates/certificates-overview), samme indhold på [/help/account/reference/certificate-types](https://developer.apple.com/help/account/reference/certificate-types)).
- "Distribution certificates belong to the team and only one type of each distribution certificate (with the exception of Developer ID certificates) is allowed per team. Only the Account Holder or Admin role can create distribution certificates" (samme kilde). Teksten er uklar ("only one type of each"), og den passer ikke med, at du har 3 af samme type. Vi bruger den ikke som bevis for noget.
- Apple-hjælpen til Xcode: "Apple Distribution … Available in Xcode 11.0 and later. For earlier Xcode versions, use an iOS Distribution or Mac App Distribution certificate" ([help.apple.com/xcode/mac/current/#/dev80c6204ec](https://help.apple.com/xcode/mac/current/#/dev80c6204ec)).

**Antagelse:**
- At portalen viser "Apple Distribution" som valgbar, selv om du har 3 "iOS Distribution". Det har vi ikke kunnet bekræfte i Apples dokumentation. Derfor er trin B i §4 et **kig-først-tjek**.

### Spørgsmål 2. Gælder Apples grænse for de to typer tilsammen eller hver for sig?

**Svar: Ukendt. Apple offentliggør ikke tallet for (Apple/iOS) Distribution. Siden `reference/certificate-types` har **ingen** grænsetabel (den viser samme indhold som "Certificates overview").**

**Verificeret (kilde):**
- Apples egen hjælp nævner tal **kun** for Developer ID: "You can create up to five Developer ID Application certificates and up to five Developer ID Installer certificates" ([developer.apple.com/help/account/certificates/create-developer-id-certificates](https://developer.apple.com/help/account/certificates/create-developer-id-certificates)). Dér tælles hver type **for sig**. For Apple/iOS Distribution står der intet tal på de sider, vi har læst (certificates-overview, certificate-types, revoke-a-certificate, revoking-privileges, cloud-managed-certificates, create-a-certificate-signing-request, Xcode-hjælpen "certificate type" og "Create, export, and delete signing certificates").
- Den gamle side `developer.apple.com/support/certificates` sender i dag videre til "Certificates overview".
- Expo: "You can have a maximum of 3 distribution certificates associated with your Apple Developer account" og tabellen "Distribution Certificate – Limit per account: 3" ([docs.expo.dev/app-signing/app-credentials](https://docs.expo.dev/app-signing/app-credentials/)). Expo skelner ikke mellem typerne.
- `eas-cli` 27.11.0 tæller **ikke** selv. Den prøver bare at oprette et certifikat, og hvis Apple svarer med en fejl, der matcher `You already have a current .* certificate or a pending certificate request`, siger den "Maximum number of Distribution Certificates generated" (`build/credentials/ios/appstore/distributionCertificate.js`). Apples fejltekst nævner altså en **bestemt type** ("a current … certificate").

**Antagelse:**
- Fejlteksten tyder på, at Apple tæller **pr. type**, og at et "Apple Distribution" derfor kan laves, selv om "iOS Distribution" er fuld. Det er ikke bevist. Hvis Apple tæller **tilsammen**, er du allerede på grænsen, og "Apple Distribution" vil være blokeret.

### Spørgsmål 3. Egen Expo-signering uden at påvirke Football Club Inc (nuværende), TrænerLab, Football Agency m.fl.

#### 3a. Hvilken type laver EAS, og tæller EAS pr. type?

**Verificeret (kilde: `eas-cli` 27.11.0, `build/credentials/ios/appstore/distributionCertificate.js`):**
- Når EAS **selv laver** et certifikat ("Generate a new Apple Distribution Certificate?" → Yes), bruger den `certificateType: CertificateType.IOS_DISTRIBUTION`. Altså den **gamle "iOS Distribution"-type**, selv om spørgsmålet siger "Apple Distribution". Nøglen er RSA 2048 (`@expo/apple-utils` 2.3.0: `bits:2048`).
- **Det forklarer sandsynligvis dine 3 certifikater:** Replit Launch bygger med Expo/EAS ([docs.replit.com/build/mobile-upload-ios](https://docs.replit.com/build/mobile-upload-ios.md): "Your build compiles on Expo's servers"), og EAS laver "iOS Distribution". *(At netop disse 3 er lavet af Launch, er en **antagelse**.)*
- Når EAS skal **bruge** et certifikat (genbrug eller din `.p12`), godtager den begge typer: den slår serienummeret op hos Apple med filteret `IOS_DISTRIBUTION` **og** `DISTRIBUTION` (`getDistributionCertificateAsync`). Et "Apple Distribution"-certifikat fra dig virker altså i EAS.
- Ved fejlen "maksimum" viser EAS en liste "Select certificates to revoke." med **alle** distributionscertifikater: `DISTRIBUTION`, `IOS_DISTRIBUTION` og `MAC_APP_DISTRIBUTION` (`listDistributionCertificatesAsync`), og den skriver "Distribution Certificates can be revoked with no side effects for App Store builds" (`DistributionCertificateUtils.js`). **Dit nye certifikat ville også stå på den liste.**
- EAS tæller ikke pr. type. Den lader Apple afgøre det.

**Konsekvens:** Lad **aldrig** EAS generere certifikatet. Lav det selv (3b), og giv EAS `.p12`-filen.

#### 3b. Du laver selv nøgle + CSR → Apple Distribution → .p12 → EAS

**Verificeret (kilde):**
- Apple: man laver certifikater i "Certificates, Identifiers & Profiles" ved at klikke **+**, vælge type, uploade en CSR-fil og downloade certifikatet (mønsteret står på [create-developer-id-certificates](https://developer.apple.com/help/account/certificates/create-developer-id-certificates); "Required role: Account Holder or Admin" for distributionscertifikater står på [certificates-overview](https://developer.apple.com/help/account/certificates/certificates-overview)).
- Apple viser selv OpenSSL-kommandoer til at lave nøgle + CSR (`openssl genrsa …` / `openssl req -new -key … -out ….certSigningRequest -subj …`) på [create-a-certificate-signing-request](https://developer.apple.com/help/account/certificates/create-a-certificate-signing-request) (dér for ALD-certifikater; Keychain-vejen er til Mac). Vores kommandoer i §4 er samme slags, med RSA 2048 som EAS selv bruger.
- Vores kommandoer (§4 trin C og E) er **afprøvet her** med OpenSSL 3.0.13 og et selvlavet test-certifikat: CSR'en verificeres ("self-signature verify OK"), nøgle og certifikat matcher (samme SHA-256 af den offentlige nøgle), og `.p12`-filen kan læses af `node-forge` 1.4.3, som er det bibliotek `eas-cli` bruger til at læse din `.p12` (`build/credentials/ios/utils/p12Certificate.js`). `.p12` laves med 3DES/SHA1, **samme format som EAS selv bruger**, når den laver `.p12` (`@expo/apple-utils`: `toPkcs12Asn1(…, {algorithm:"3des"})`).
- EAS: `eas credentials` → iOS → "Build Credentials: Manage everything needed to build your project" → **"Distribution Certificate: Add a new one to your account"** → "Generate a new Apple Distribution Certificate?" → **No** → "Path to P12 file:", "P12 password:", "Apple Team ID:" → EAS tjekker hos Apple, at certifikatet findes (hvis du er logget ind hos Apple) → "Do you want football-club-inc to use the new Distribution Certificate?" → Yes → EAS laver en **ny** provisioning profile for appen (`ManageIos.js`, `CreateDistributionCertificate.js`, `DistributionCertificateUtils.js`, `credentials.js`).
- Alternativ: `credentials.json` + `"credentialsSource": "local"` i `eas.json`. Expo: "Both relative (to the project root) and absolute paths are supported" og "Remember to add directory with your credentials to .gitignore" ([docs.expo.dev/app-signing/local-credentials](https://docs.expo.dev/app-signing/local-credentials/)). `credentials.json` skal ligge i projektmappen (`credentials.json must exist in the project root directory`, `credentialsJson/read.js`). Repoets `.gitignore` udelukker allerede `credentials.json`, `*.p12`, `*.mobileprovision`, `*.p8` (og nu også `*.key`, `*.cer`, `*.certSigningRequest`).

**Antagelse:**
- At Git for Windows har `openssl` med i "Git Bash" (OpenSSL 3.x), og at `MSYS_NO_PATHCONV=1` er nødvendigt for `-subj "/…"` i Git Bash. Ikke afprøvet på Windows.
- At Apple-portalen leverer certifikatet som en DER-fil (`.cer`). Kommandoen i §4 regner med det; hvis den fejler, har vi en reserve.
- Menunavne i Apple-portalen ("Apple Distribution" under "Software") er ikke slået op ord for ord.

#### 3c. Ugyldiggør en ny App Store-profil for `dk.asstudio.footballclubinc` den profil, Replit bruger?

**Svar: Nej, ikke efter alt hvad vi kan finde. Men to ting kan gøre det, og dem undgår vi: tilbagekaldelse af certifikater og ændring af appens capabilities.**

**Verificeret (kilde):**
- Expo: "Each profile is app-specific", "Provisioning Profile – Limit per account: **Unlimited**" og "revoking your app's provisioning profile will not have any effect on apps already on the App Store" ([docs.expo.dev/app-signing/app-credentials](https://docs.expo.dev/app-signing/app-credentials/)).
- Apple: "An App Store provisioning profile contains a single distribution certificate" ([create-an-app-store-provisioning-profile](https://developer.apple.com/help/account/provisioning-profiles/create-an-app-store-provisioning-profile)). Profiler bliver ugyldige når: "Provisioning profiles that contain a revoked certificate become invalid" ([revoke-a-certificate](https://developer.apple.com/help/account/certificates/revoke-a-certificate)), og "If you enable or disable app services or if a provisioning profile expires, you need to regenerate the provisioning profile" ([edit-download-or-delete-profiles](https://developer.apple.com/help/account/provisioning-profiles/edit-download-or-delete-profiles)). At **oprette** en ny profil står ikke som en årsag.
- `eas-cli` 27.11.0: Første gang (projektet har ingen profil i Expo) kalder EAS kun `Profile.createAsync` med **ét** bundle-id og **ét** certifikat. Den sletter ingen Apple-profiler og ændrer ingen eksisterende. Profilen får navnet `*[expo] dk.asstudio.footballclubinc AppStore <dato/tid>` (`ProvisioningProfileUtils.js`, `provisioningProfile.js`). EAS henter profiler pr. bundle-id som en **liste** (`getProfilesForBundleIdAsync`), dvs. Apple tillader flere profiler pr. app.
- **Forsigtig:** EAS **ændrer** kun en eksisterende Apple-profil (`useExistingProvisioningProfileAsync` sætter et nyt certifikat ind og regenererer den), når profilen allerede er gemt **i dette Expo-projekt** og du svarer Yes til "Would you like to reuse the original profile?". Replits profil ligger ikke i `kimsommers-team/football-club-inc`, så den kan ikke blive valgt dér (`SetUpProvisioningProfile.js`).
- **Capabilities:** Under `eas build` synkroniserer EAS appens capabilities hos Apple ("Synced capabilities: …", `ensureAppExists.js`, `bundleIdCapabilities.js`). Den rører kun dette bundle-id, rører aldrig In-App Purchase/Game Center og kan slås fra med `EXPO_NO_CAPABILITY_SYNC=1`. Appens `app.json` har ingen ekstra entitlements (tjekket).

**Antagelse:**
- At synkroniseringen ender med "No updates", fordi Replit Launch bygger samme app med samme EAS-kode. Står der "Enabled …" eller "Disabled …", kan Replits profil for **Football Club Inc** (kun den app) blive ugyldig og skulle laves om af Launch næste gang. Skriv det til os, hvis det sker.
- At Apple tillader to gyldige App Store-profiler for samme app med to forskellige certifikater samtidig. Expo-tabellen ("Unlimited") og EAS' kode peger på det; Apple skriver det ikke direkte.

#### 3d. Kan EAS signere med ét certifikat, mens Replit bruger et andet til andre apps?

**Svar: Ja.** Certifikater hører til teamet og kan bruges af alle apps ("a single certificate can be used with any number of apps", Expo, samme kilde). Hver profil indeholder ét certifikat (Apple, ovenfor). TrænerLab, Football Agency m.fl. har deres egne profiler med Replits certifikat; dit nye certifikat og din nye FCI-profil rører dem ikke.
**Antagelse:** At App Store Connect godtager, at to builds af samme app er signeret med forskellige certifikater (det er normalt, når et certifikat skiftes, men står ikke på de sider, vi har læst).

#### 3e. Opbevaring og backup af nøglen

**Verificeret (kilde):** Apple: certifikater "are sensitive assets that confirm your identity" og "Do not share Apple Certificates outside of your organization" ([certificates-overview](https://developer.apple.com/help/account/certificates/certificates-overview)). Expo gemmer credentials på Expos servere, når de uploades ("Where needed, they will be stored on Expo servers", [docs.expo.dev/app-signing/managed-credentials](https://docs.expo.dev/app-signing/managed-credentials/)).
**Vores råd (antagelse, god praksis):**
- Gem **`.p12`-filen** og **kodeordet** i en adgangskode-manager, der kan gemme filer (fx som vedhæftning), **og** en kopi på et USB-stik, der ligger et sikkert sted (ikke sammen med PC'en). Kodeordet skal stå et **andet** sted end USB-stikket.
- Skriv også ned: certifikatets **serienummer**, **udløbsdato**, **Team ID** og **at det er "Apple Distribution, lavet af ejeren, dato"**.
- Aldrig i Git, mail, chat, Dropbox-delte mapper eller Replit.
- Certifikatet udløber efter ca. 1 år (dine nuværende: lavet nov. 2026, udløber nov. 2027). Sæt en påmindelse 1 måned før.

### Spørgsmål 4. Hvad sker der, hvis et distributionscertifikat tilbagekaldes?

**Verificeret (kilde: Apple [certificates-overview](https://developer.apple.com/help/account/certificates/certificates-overview), afsnittet "iOS Distribution Certificate (App Store)"):**
- **Apps i App Store:** "If your Apple Developer Program membership is valid, your existing apps on the App Store won't be affected."
- **Nye uploads:** "you'll no longer be able to upload new apps or updates signed with the expired or revoked certificate to App Store Connect."
- **Uploadede, ikke-indsendte builds (fx build 6):** "Builds already uploaded to App Store Connect but not yet submitted for App Review **may be marked as Invalid Binary** if they were signed with a revoked certificate." Det gælder også ikke-indsendte builds af **dine andre apps**, hvis de er signeret med det certifikat.
- **Profiler:** "Provisioning profiles that contain a revoked certificate become invalid" ([revoke-a-certificate](https://developer.apple.com/help/account/certificates/revoke-a-certificate)). Alle apps, hvis profil bruger det certifikat, kan ikke bygges igen, før profilen er lavet om.
- **Expo:** "Deleting a distribution certificate has no effect on any apps already on the App Store" ([docs.expo.dev/app-signing/app-credentials](https://docs.expo.dev/app-signing/app-credentials/)). EAS' egen tekst "can be revoked with no side effects for App Store builds" gælder **kun** apps, der allerede er i App Store, ikke builds, der venter i TestFlight.
- **Replit:** Launch "selects a valid distribution certificate and provisioning profile automatically, or creates new ones if none exist yet", og "No distribution certificates found: … select **Create new certificate** and Launch generates one" ([docs.replit.com/build/mobile-upload-ios](https://docs.replit.com/build/mobile-upload-ios.md)).

**Antagelse:**
- Tilbagekalder du **Replits** certifikat, vil Launch for de apps, der bruger det, enten fejle eller lave et nyt certifikat. Er du stadig på grænsen, rammer Launch samme mur, og kan tilbyde at tilbagekalde endnu et.
- TestFlight-builds, der **allerede er installeret** på telefoner, bliver normalt ved med at virke, indtil de udløber, fordi Apple selv signerer TestFlight-udgaven. Apple skriver det ikke på de sider, vi har læst.

**Derfor:** Tilbagekaldelse er **ikke** en del af planen. Kun som sidste udvej, efter Replit har sagt hvilket certifikat der er ubrugt (§3, sti C).

### Spørgsmål 5. Kan Replit Support hjælpe?

**Verificeret (kilde):**
- Replits docs nævner **ingen** eksport af nøgler, **ingen** måde at se hvilket certifikat Launch bruger, og **ingen** "brug din egen Expo-konto/egne credentials" i Launch. Launch-guiden siger kun: vælg Expo-projekt ("Use existing"), log ind hos Apple, "Launch selects a valid distribution certificate … or creates new ones" ([docs.replit.com/build/mobile-upload-ios](https://docs.replit.com/build/mobile-upload-ios.md)).
- "EAS CLI and EAS Build are not supported on Replit" ([docs.replit.com/features/artifact-types/building-mobile-apps](https://docs.replit.com/features/artifact-types/building-mobile-apps.md)).
- Kontakt: [replit.com/support](https://replit.com/support). Replit beder om "project URL, affected environment, sanitized error, time and timezone, user impact, recent changes, and the checks you tried", og "Never include secret values" ([docs.replit.com/help/troubleshooting/overview](https://docs.replit.com/help/troubleshooting/overview.md)). Kontakt Support, når "access to platform-managed configuration is needed" (samme kilde).
- Support-niveau: Replit Core starter med "AI-powered support"; tekniske spørgsmål løses først dér, kun **billing** nævnes som noget der kan eskaleres. Replit Pro/Enterprise har "prioritized, direct access to a support engineer" ([docs.replit.com/legal-and-security-info/support-policy](https://docs.replit.com/legal-and-security-info/support-policy.md)).

**Antagelse:** At Replit **kan** se, hvilket certifikat Launch har gemt for dit team. Om de vil udlevere `.p12` eller ændre Launch, ved vi ikke. Bed om et menneske (support engineer), hvis du får et AI-svar.

---

## 3. Anbefalet vej (beslutningstræ)

```
START: Byg ikke build 7, før en af stierne nedenfor er færdig.
│
├─ Send beskeden i §6 til Replit Support (parallelt; vent ikke på svar for at gå videre til A).
│
├─ Trin A (kun kigge): Kortlæg de 3 certifikater og dine profiler (§4 trin A).
│
└─ Trin B (kun kigge): developer.apple.com → Certificates → "+".
   Kan "Apple Distribution" vælges?
   │
   ├─ JA ──► STI 1 (anbefalet): Eget Apple Distribution-certifikat.
   │         §4 trin C → D → E → F → G. Byg derefter efter 18 trin 9.
   │         Intet tilbagekaldes. Replit og andre apps uberørt.
   │
   └─ NEJ (grå / "maximum" / fejl efter upload) ──► STOP. Ingen ny upload. Vent på Replit:
             │
             ├─ Replit kan give dig .p12 for sit certifikat ──► STI 2:
             │         Upload deres .p12 til EAS (§4 trin G, samme skærme).
             │         Bed derefter om et nyt eget certifikat, når der er plads.
             │
             ├─ Replit siger: certifikat X (serienr.) bruges ikke af Launch ──► STI 3
             │         (din separate beslutning, skriv til os først):
             │         tjek i trin A, at INGEN profil bruger X → tilbagekald KUN X
             │         → derefter STI 1.
             │
             └─ Intet brugbart svar ──► STI 4: Fortsæt med Replit Launch for build 7
                       (som i dag). Vi tager det op igen, når et certifikat udløber
                       (nov. 2027) eller Replit svarer.
```

**Hvorfor STI 1:** Du ejer nøglen. Den ligger hos dig (og en kopi hos Expo i `kimsommers-team`, som du styrer). Replit, TrænerLab, Football Agency og de andre apps bruger fortsat Replits certifikat og deres egne profiler. Intet bliver tilbagekaldt.

**Efter skiftet (antagelse, vigtigt):** Byg Football Club Inc **enten** med EAS fra din PC **eller** med Replit Launch, ikke skiftevis. Begge sender builds til samme app i App Store Connect, og hvert build-nummer kan kun bruges én gang pr. version. Launch kan have sit eget build-nummer.

---

## 4. Trin for trin

### Trin A. Kortlæg certifikater og profiler (kun kigge)

1. **developer.apple.com** → Account → **Certificates, Identifiers & Profiles** → **Certificates**. For hvert af de 3: klik på det og skriv **type**, **udløbsdato** og **"Created by"** ned. Klik **Download** (det henter kun den offentlige del, en `.cer`-fil; ufarligt). **Klik aldrig "Revoke".**
2. **Serienummer** (til Replit): Åbn **Git Bash** (Start-menu → "Git Bash"; kom med Git i [18](18-windows-build-guide.md) trin 2) og skriv for hver fil (ret filnavnet):
   ```
   cd ~/Downloads
   openssl x509 -inform DER -in ios_distribution.cer -noout -serial -enddate -subject
   ```
   **Du skal se:** `serial=…`, `notAfter=… 2027 GMT` og `subject=… iPhone Distribution …` eller lignende. Skriv serienummer + udløb ned. *(Filnavnet fra Apple er en antagelse; brug det, der ligger i Downloads.)*
3. **Profiles** (i venstre side). Klik på hver App Store-profil og skriv ned: **App ID** (hvilken app) og **hvilket certifikat** (udløbsdato) den bruger, og **navnet**. Profiler, som EAS/Launch har lavet, hedder sandsynligvis `*[expo] <bundle-id> AppStore <dato>` (EAS' navneskik, verificeret i `eas-cli`; at Launch bruger samme navne er en antagelse). **Klik ikke Edit, Generate eller Remove.**
4. Resultat: en lille tabel "certifikat (udløb/serienr.) → hvilke apps". Et certifikat uden nogen profil er **måske** ubrugt (men Replit kan stadig have nøglen).

### Trin B. Kan "Apple Distribution" vælges? (kun kigge)

1. **Certificates** → klik **+** (øverst til venstre).
2. Under **Software**: se om **"Apple Distribution"** kan vælges (ikke grå), og om der står en besked om maksimum.
3. **Klik "Cancel" / gå tilbage.** Vælg ikke "iOS Distribution". Upload intet endnu.
4. Kan det vælges → trin C. Kan det ikke → **STOP**, vent på Replit (§3).

*(Kræver rollen Account Holder eller Admin, verificeret. At portalen viser det som "grå" er en antagelse; hvis du er i tvivl, så stop.)*

### Trin C. Lav privat nøgle + CSR på Windows (Git Bash)

Alle filer laves i en mappe **uden for** repoet: `C:\Users\<dit navn>\fci-signing`.

```
mkdir -p ~/fci-signing && cd ~/fci-signing
openssl version
MSYS_NO_PATHCONV=1 openssl req -new -newkey rsa:2048 -nodes -keyout fci_dist.key -out fci_dist.certSigningRequest -subj "/emailAddress=DIN@EMAIL.DK/CN=FCI Apple Distribution/C=DK"
openssl req -in fci_dist.certSigningRequest -noout -verify -subject
ls
```
- Skift `DIN@EMAIL.DK` ud med din e-mail (det er kun en mærkat; Apple sætter selv teamnavnet i certifikatet).
- **Du skal se:** `OpenSSL 3.…`, en række prikker/plusser, `Certificate request self-signature verify OK`, og filerne `fci_dist.key` og `fci_dist.certSigningRequest`.
- `fci_dist.key` er **den private nøgle**. Den forlader aldrig din PC (undtagen inde i `.p12`). `MSYS_NO_PATHCONV=1` forhindrer Git Bash i at lave `/emailAddress…` om til en Windows-sti *(antagelse om Git Bash)*.
- **Hvis `openssl: command not found`:** STOP og skriv til os.

### Trin D. Opret Apple Distribution-certifikatet (først nu ændres noget hos Apple)

1. developer.apple.com → **Certificates** → **+** → **Software: Apple Distribution** → **Continue**.
2. **Choose File** → vælg `C:\Users\<dit navn>\fci-signing\fci_dist.certSigningRequest` → **Continue**.
3. **Download**. Flyt filen (fx `distribution.cer`) til `C:\Users\<dit navn>\fci-signing\`.
4. **Skriv udløbsdatoen ned.** Nu har teamet 4 distributionscertifikater. Intet andet er ændret.

**STOP**, hvis portalen siger noget om maksimum, eller hvis du kun kan vælge "iOS Distribution".

### Trin E. Lav `.p12` (certifikat + nøgle, med kodeord)

I Git Bash (ret `distribution.cer`, hvis filen hedder noget andet):
```
cd ~/fci-signing
openssl x509 -inform DER -in distribution.cer -noout -subject -serial -enddate
openssl x509 -inform DER -in distribution.cer -noout -pubkey | openssl sha256
openssl pkey -in fci_dist.key -pubout | openssl sha256
openssl x509 -inform DER -in distribution.cer -out distribution.pem
read -rs -p "Nyt P12-kodeord: " P12PASS; echo; export P12PASS
openssl pkcs12 -export -inkey fci_dist.key -in distribution.pem -out fci_dist.p12 -name "FCI Apple Distribution" -certpbe PBE-SHA1-3DES -keypbe PBE-SHA1-3DES -macalg sha1 -passout env:P12PASS
openssl pkcs12 -in fci_dist.p12 -noout -passin env:P12PASS && echo "P12 OK"
unset P12PASS
```
- **Du skal se:** `subject=… Apple Distribution: <teamnavn> (<Team ID>) …`, et serienummer og `notAfter=…`. De to `SHA2-256(stdin)=`-linjer skal være **helt ens** (nøgle og certifikat hører sammen). Til sidst `P12 OK`.
- **Hvis de to SHA-linjer er forskellige:** STOP. Du har fat i en forkert `.cer`.
- **Hvis første linje siger "Could not read certificate" / "unable to load":** prøv uden `-inform DER` (filen er så i PEM-format) i alle tre linjer med `distribution.cer`. *(Antagelse: Apple leverer DER.)*
- Kodeordet tastes usynligt (`read -s`) og havner ikke i kommandohistorikken. Vælg et langt kodeord, og gem det **straks** i adgangskode-manageren.
- Formatet (3DES/SHA1) er det samme, som EAS selv laver (verificeret, §2 spm. 3b).

### Trin F. Backup (før du gør noget andet)

1. Læg `fci_dist.p12` i adgangskode-manageren (som vedhæftning) sammen med kodeordet, serienummer, udløbsdato og Team ID.
2. Kopiér `fci_dist.p12` til et USB-stik, der opbevares sikkert. Kodeordet skal **ikke** ligge på stikket.
3. Først **når EAS har godtaget filen** (trin G): slet `fci_dist.key`, `distribution.pem` og `fci_dist.certSigningRequest` fra `fci-signing` (nøglen er inde i `.p12`). `distribution.cer` må gerne blive (den er offentlig).

### Trin G. Giv `.p12` til EAS (`kimsommers-team`) – sti 1, anbefalet

Kræver, at 18 trin 1–7 er gjort (Node, Git, pnpm, kode hentet, logget ind hos Expo). Brug **Kommandoprompt** som i 18.
```
cd C:\fci-build\artifacts\club-empire
npx eas-cli@latest credentials -p ios
```

| EAS spørger / viser | Du svarer |
|---|---|
| "Which build profile do you want to configure?" (kan mangle) | `staging-a` |
| "Do you want to log in to your Apple account?" | **Yes** (Apple-ID, kodeord, kode fra iPhone). Så kan EAS tjekke certifikatet og lave profilen |
| "What do you want to do?" | **"Build Credentials: Manage everything needed to build your project"** |
| Næste menu | **"Distribution Certificate: Add a new one to your account"** |
| "Generate a new Apple Distribution Certificate?" | **n (No)** – aldrig Yes |
| "Path to P12 file:" | `C:\Users\<dit navn>\fci-signing\fci_dist.p12` |
| "P12 password:" | dit P12-kodeord |
| "Apple Team ID:" | dit Team ID (10 tegn; står i certifikatets `subject` fra trin E og under Membership) |
| "Created distribution certificate" | ok |
| "Do you want football-club-inc to use the new Distribution Certificate?" | **Yes** → EAS laver en ny App Store-profil kun for `dk.asstudio.footballclubinc` |
| "Provided Distribution Certificate is no longer valid on Apple's server" | **STOP (Ctrl+C)**. Forkert fil eller team |
| "Maximum number of Distribution Certificates…" / "Select certificates to revoke." | **STOP (Ctrl+C).** Vælg intet |
| Til sidst | **"Go back"** → **"Exit"** |

*(Tekster fra `eas-cli` 27.11.0; `@latest` kan afvige lidt.)* Bagefter: expo.dev → `kimsommers-team` → Credentials skal vise certifikatet med samme serienummer/udløb. Byg så efter **18 trin 9**: EAS bør bruge det opsatte certifikat uden at spørge; spørger den "Reuse this distribution certificate?", så tjek at udløbsdatoen er **din nye**, og svar Yes.

**Alternativ (sti 1b, kun efter aftale):** I stedet for upload kan du lave profilen selv i portalen (Profiles → + → App Store Connect → App ID `dk.asstudio.footballclubinc` → vælg **dit** nye certifikat → navn → Generate → Download) og pege på begge filer i `artifacts/club-empire/credentials.json` med fulde stier, plus `"credentialsSource": "local"` i `eas.json` ([docs.expo.dev/app-signing/local-credentials](https://docs.expo.dev/app-signing/local-credentials/)). Ulempen: kodeordet står i klar tekst i `credentials.json`, og `eas.json` skal ændres via en commit fra os. Vi anbefaler upload.

---

## 5. STOP-regler (tryk Ctrl+C / luk siden og skriv til os)

1. Du ser **Revoke**, **Delete**, **Remove** eller **"Select certificates to revoke"**. Vælg **aldrig** noget.
2. EAS spørger **"Generate a new Apple Distribution Certificate?"** → svar altid **No**. Har du ingen `.p12` endnu: Ctrl+C.
3. Apple-portalen viser maksimum, eller "Apple Distribution" kan ikke vælges.
4. De to SHA-linjer i trin E er forskellige, eller `P12 OK` kommer ikke.
5. EAS nævner en anden Expo-konto end `kimsommers-team`, et andet projekt end `football-club-inc` eller et andet bundle-id end `dk.asstudio.footballclubinc`.
6. EAS spørger "Would you like to reuse the original profile?" **før** du har sat dit eget certifikat op (dvs. der ligger allerede en profil i projektet, som vi ikke kender).
7. Under `eas build` står der "Synced capabilities: Enabled …" eller "Disabled …" (ikke "No updates"): byg færdig, men skriv til os bagefter (kan påvirke Launch for **denne** app). *(Med den anbefalede build uden Apple-login, §9.4, kører EAS slet ikke denne synkronisering, så linjen kommer ikke.)*
10. Efter at du har svaret **No** til Apple-login (eller kører `--non-interactive`), beder EAS alligevel om **"Apple ID:"**, eller den skriver "Generate a new Apple Provisioning Profile?" / "Would you like to reuse the original profile?". Det betyder, at de uploadede filer ikke passede sammen (§9.3). Ctrl+C.
8. Du bliver bedt om at ændre noget under **Identifiers** (capabilities) eller **Profiles** for andre apps.
9. Nogen (også Replit-chat/AI) beder dig sende `.p12`, `.key` eller kodeord i en besked.

---

## 6. Besked til Replit Support (udkast, engelsk)

Send via [replit.com/support](https://replit.com/support). Udfyld `<…>`. **Send aldrig** kodeord, `.p12` eller nøgler.

> **Subject:** iOS signing certificates used by Replit Launch for my Apple team – request for details / handover
>
> Hello Replit Support,
>
> I publish several iOS apps with Replit Launch (App Store) under the same Apple Developer team (Team ID `<TEAM ID>`), including:
> - Football Club Inc. – bundle ID `dk.asstudio.footballclubinc`, App Store Connect app ID 6840331126 (build 6 uploaded to TestFlight, not yet submitted for review)
> - TrænerLab – bundle ID `<…>`
> - Football Agency – bundle ID `<…>`
> - `<other apps>`
>
> My Apple team currently has three "iOS Distribution" certificates, all created in November 2026:
> 1. Serial `<…>`, expires 17 Nov 2027
> 2. Serial `<…>`, expires 18 Nov 2027
> 3. Serial `<…>`, expires 28 Nov 2027
>
> I could not find any signing credentials in my Repl workspace or in my own Expo accounts, so I assume Launch keeps them in Replit-managed infrastructure. I would like to manage signing myself going forward, without breaking any existing app or TestFlight build. Could you please tell me:
>
> 1. Which of these three certificates (by serial number) does Replit Launch hold the private key for, and which of my apps use each one? Are any of them not used by Launch at all?
> 2. Can you securely hand over the distribution certificate (.p12 with private key) and the provisioning profiles for my apps, or move them to my own Expo account? If not, can you confirm which certificate (if any) I could revoke without affecting builds you have uploaded for me, including Football Club Inc. build 6?
> 3. Can Launch use my own Expo account and/or my own signing credentials (bring-your-own Expo account / credentials)?
> 4. If I create my own "Apple Distribution" certificate and a separate App Store provisioning profile for `dk.asstudio.footballclubinc`, and build that app with EAS from my own Expo account, will Launch keep working for my other apps? Will Launch be affected the next time I publish Football Club Inc. with Launch (certificate, profile or build number)?
> 5. Which Expo account and project does Launch use for each of my apps?
>
> I have not revoked or changed any certificates or profiles, and I will not do so until I hear from you. If possible, I would like a reply from a support engineer.
>
> Project URL(s): `<Replit project URL(s)>`
> Time zone: Europe/Copenhagen
>
> Thank you!

---

## 7. Hvad skal opdateres andre steder?

- [16 §10](16-expo-eas-forbindelse.md) og [18](18-windows-build-guide.md) henviser nu hertil, når den private nøgle ikke kan findes (som i dit tilfælde).
- Når du har valgt sti og fået svar fra Replit, skriver vi resultatet ind her (hvilket certifikat er hvis).

## 8. Samlet: verificeret eller antaget?

| Påstand | Status |
|---|---|
| Apple Distribution og iOS Distribution kan begge sende iOS-apps til App Store Connect; iOS Distribution er "for Xcode 11 and earlier" | **Verificeret**: developer.apple.com certificates-overview / certificate-types; help.apple.com Xcode |
| Kun Account Holder/Admin kan oprette og tilbagekalde distributionscertifikater | **Verificeret**: certificates-overview, revoking-privileges |
| Apple oplyser **intet** tal for (Apple/iOS) Distribution; tal kun for Developer ID (5 + 5, pr. type) | **Verificeret** (de nævnte Apple-sider) |
| Grænse 3 distributionscertifikater pr. konto | **Verificeret** som Expos oplysning (docs.expo.dev); ikke fra Apple |
| Grænsen tælles pr. type (så Apple Distribution kan laves nu) | **Antagelse** (Apples fejltekst nævner typen). Tjek i portalen, trin B |
| EAS genererer typen IOS_DISTRIBUTION, RSA 2048, .p12 med 3DES | **Verificeret**: `eas-cli` 27.11.0, `@expo/apple-utils` 2.3.0 |
| EAS godtager både DISTRIBUTION og IOS_DISTRIBUTION fra en .p12 | **Verificeret**: `eas-cli` 27.11.0 |
| EAS' "revoke"-liste viser alle distributionscertifikater, også et nyt Apple Distribution | **Verificeret**: `eas-cli` 27.11.0 |
| EAS laver kun en ny profil for FCI og sletter/ændrer ingen Apple-profiler ved første opsætning | **Verificeret**: `eas-cli` 27.11.0 |
| Profiler ugyldiggøres af tilbagekaldt certifikat eller ændrede app services, ikke af nye profiler | Første to **verificeret** (Apple); "ikke af nye profiler" er **antagelse** (står ikke direkte) |
| Profiler: ubegrænset antal, app-specifikke | **Verificeret**: docs.expo.dev |
| Tilbagekaldelse: App Store-apps uberørt; nye uploads umulige; ikke-indsendte builds kan blive "Invalid Binary" | **Verificeret**: developer.apple.com certificates-overview |
| Installerede TestFlight-builds virker videre efter tilbagekaldelse | **Antagelse** |
| Replit Launch bygger på Expos servere, vælger/opretter certifikater selv; EAS CLI virker ikke på Replit | **Verificeret**: docs.replit.com |
| Replit-docs nævner ingen eksport af nøgler og ingen "egen Expo-konto" i Launch | **Verificeret** (ikke fundet i docs.replit.com) |
| Replit Core: AI-support først; Pro/Enterprise: support engineer | **Verificeret**: docs.replit.com support-policy |
| CSR/.p12-kommandoerne virker | **Verificeret her** med OpenSSL 3.0.13 + node-forge 1.4.3 og et test-certifikat. På Windows/Git Bash og mod Apple: **ikke afprøvet** |
| `openssl` findes i Git Bash; `MSYS_NO_PATHCONV=1` er nødvendig; Apple leverer DER `.cer` | **Antagelse** |
| De 3 certifikater er lavet af Replit Launch (via EAS) | **Antagelse** (passer med type og datoer) |
| Byg ikke samme app skiftevis med Launch og EAS (build-numre) | **Antagelse** / god praksis |

### Kilder (hentet 2026-12-03)
- developer.apple.com/help/account/certificates/certificates-overview (og /help/account/reference/certificate-types, /support/certificates → samme side)
- developer.apple.com/help/account/certificates/create-developer-id-certificates
- developer.apple.com/help/account/certificates/create-a-certificate-signing-request
- developer.apple.com/help/account/certificates/revoke-a-certificate
- developer.apple.com/help/account/certificates/cloud-managed-certificates
- developer.apple.com/help/account/reference/revoking-privileges
- developer.apple.com/help/account/provisioning-profiles/create-an-app-store-provisioning-profile
- developer.apple.com/help/account/provisioning-profiles/edit-download-or-delete-profiles
- developer.apple.com/help/account/provisioning-profiles/provisioning-profile-updates
- help.apple.com/xcode/mac/current/#/dev80c6204ec og #/dev154b28f09
- docs.expo.dev/app-signing/app-credentials, /local-credentials, /existing-credentials, /managed-credentials, /syncing-credentials
- docs.replit.com/build/mobile-upload-ios, /features/artifact-types/building-mobile-apps, /help/troubleshooting/overview, /legal-and-security-info/support-policy
- `eas-cli` 27.11.0 og `@expo/apple-utils` 2.3.0 (npm pack, kun læst): `credentials/ios/appstore/distributionCertificate.js`, `provisioningProfile.js`, `bundleIdCapabilities.js`, `ensureAppExists.js`, `actions/DistributionCertificateUtils.js`, `SetUpProvisioningProfile.js`, `CreateDistributionCertificate.js`, `ProvisioningProfileUtils.js`, `manager/ManageIos.js`, `utils/p12Certificate.js`

---

## 9. Status 2026-12-03 (aften): dit eget certifikat er lavet og uploadet

**Dine fakta (ejeren, 2026-12-03):**
- Du har lavet dit eget **"Apple Distribution"**-certifikat med din egen private nøgle på Windows-PC'en (§4 trin C–F).
- Certifikatet (`.p12`) og en **ny** App Store-provisioning profile er uploadet til Expo: konto `kimsommers-team`, projekt `football-club-inc`, bundle-id `dk.asstudio.footballclubinc`. Begge står som **"Valid"**.
- De tre gamle "iOS Distribution"-certifikater er urørte. Intet er tilbagekaldt.
- Push Key og App Store Connect API Key er sprunget over.
- Expo viser **"Team: None"** ved certifikatet, men det rigtige Apple Team ID ved profilen.

**Vi har ikke** set din Expo-konto eller Apple-konto. Alt nedenfor bygger på dine oplysninger plus `eas-cli` 27.11.0's kildekode (hentet med `npm pack`, kun læst, ikke kørt) og docs.expo.dev / developer.apple.com / help.apple.com (læst 2026-12-03).

### 9.1 Hvorfor står der "Team: None"? Er det et problem?

**Svar: Det er ikke en blokering. Builden bruger ikke certifikatets team-felt.**

**Verificeret (kilde: `eas-cli` 27.11.0):**
- "Team" ved certifikatet er et felt i **Expos database**, ikke noget, der står i `.p12`-filen. Når certifikatet lægges ind via **kommandolinjen** (`eas credentials`), spørger EAS altid "Apple Team ID:" og gemmer svaret som team (`credentials/ios/credentials.js`: spørgsmålene er "Path to P12 file:", "P12 password:", "Apple Team ID:"; `credentials/ios/api/GraphqlClient.js` → `createDistributionCertificateAsync` sætter altid `appleTeamId`). EAS læser kun **serienummer og fingeraftryk** ud af `.p12` (`utils/p12Certificate.js`).
- For en **profil** læser EAS selv teamet ud af filen (`provisioningProfileSchema` → `readAppleTeam(...)`). Det forklarer, at profilen har dit Team ID, og certifikatet ikke har.
- Under `eas build` henter EAS certifikat og profil fra **appens** build-credentials (projekt → bundle-id → App Store), ikke via teamet (`getDistributionCertificateForAppAsync`, `getBuildCredentialsAsync`).
- Det eneste sted, certifikatets team bruges i build-flowet, er et filter, når EAS (med Apple-login) leder efter gyldige certifikater: `!distCert.appleTeam || distCert.appleTeam.appleTeamIdentifier === <dit Apple-team>` (`SetUpDistributionCertificate.js`). Et certifikat **uden** team slipper altså igennem filteret.
- Det, der sendes til Expos byggeserver, er kun `.p12` + kodeord + profilfilen, ingen Team ID (`build/ios/prepareJob.js`). Teamet til signeringen står i profilen.

**Antagelse:**
- At du uploadede via **expo.dev-hjemmesiden**, og at dens formular ikke kræver/gemmer et Team ID for certifikater. (Fra kommandolinjen ville teamet være sat.) Vi har ikke kunnet se hjemmesiden.
- At Expos byggeserver tager teamet fra profilen (normalt for iOS-signering; selve byggeserverens kode er ikke i `eas-cli`).

**Råd:** Lad det være. **Slet ikke** certifikatet for at uploade det igen; det giver kun nye spørgsmål i EAS.

### 9.2 Kan "Team: None" få EAS til at lave et nyt certifikat eller vise "Select certificates to revoke"?

**Svar: Ikke på grund af "Team: None". Og med den anbefalede build (§9.4) kan det slet ikke ske.**

**Verificeret (kilde: `eas-cli` 27.11.0, `SetUpDistributionCertificate.js`, `SetUpProvisioningProfile.js`, `validateProvisioningProfile.js`, `CreateDistributionCertificate.js`, `DistributionCertificateUtils.js`, `credentials/context.js`):**

| Situation | Hvad EAS gør med certifikatet | Hvad EAS gør med profilen |
|---|---|---|
| **`--non-interactive`** (ingen spørgsmål, intet Apple-login muligt uden API-nøgle) | Skriver "Distribution Certificate is not validated for non-interactive builds." og bruger det uploadede certifikat. Findes der intet: fejl (`MissingCredentialsNonInteractiveError`), ingen oprettelse | Tjekker **lokalt**: profilens certifikat = dit certifikat (SHA-1-fingeraftryk), bundle-id, udløb. Skriver "Skipping Provisioning Profile validation on Apple Servers because we aren't authenticated." OK → bygger. Ikke OK + `--freeze-credentials` → stopper med "Provisioning profile is not configured correctly. Remove the --freeze-credentials flag to configure it." Ikke OK uden freeze → stopper med krav om ASC API-nøgle. **Laver/tilbagekalder aldrig noget** |
| **Interaktiv, svar No til Apple-login** | Tjekker kun datoerne. Skriver "Skipping Distribution Certificate validation on Apple Servers because we aren't authenticated." og bruger certifikatet | Samme lokale tjek. OK → bygger. **Ikke OK** → EAS vil reparere: den beder om Apple-login ("Apple ID:") og kan derefter spørge "Would you like to reuse the original profile?" og lave en ny profil hos Apple (ikke certifikat). Derfor STOP-regel 10 (§5). Med `--freeze-credentials` stopper den i stedet med fejlen ovenfor |
| **Interaktiv, svar Yes til Apple-login** | Slår certifikatets **serienummer** op hos Apple. Findes det og er gyldigt (dit nye er): bruger det, intet spørgsmål. "Team: None" er ok (filteret ovenfor). Kun hvis certifikatet **ikke** findes hos Apple (fx forkert Apple-team valgt ved login): "Reuse this distribution certificate?" / "Generate a new Apple Distribution Certificate?" → derfra kan vejen føre til "Maximum number…" / "Select certificates to revoke." | Lokalt tjek + tjek hos Apple, at profilen findes og er "ACTIVE". Matcher den ikke (fx fordi Expo ikke kender profilens Apple-ID og filindholdet ikke er byte-ens med Apples): "Provisioning profile (id: …) does not exist in Apple Developer Portal" → EAS laver en **ny profil** hos Apple og sletter den gamle **i Expo**. Desuden kører EAS **capability-synkronisering** hos Apple ("Synced capabilities: …") |

- "Select certificates to revoke." kan **kun** komme, når EAS selv skal **generere** et certifikat (`generateDistributionCertificateAsync`). Det kræver Apple-login, og at du svarer **Yes** til "Generate a new Apple Distribution Certificate?" (eller vælger "[Add a new certificate]"). Uden Apple-login spørger EAS først om login, før den kan lave noget.
- Svarer du **No** til Apple-login, kører EAS **ingen** capability-synkronisering (`SetUpTargetBuildCredentials.js`: `ensureBundleIdExistsAsync` kaldes kun, når der er et Apple-login). Appens capabilities hos Apple bliver altså ikke rørt. STOP-reglen om "Synced capabilities: Enabled/Disabled" (§5 regel 7) bliver dermed overflødig: linjen kommer ikke.
- Expo skriver selv: "The login is optional when the credentials are already stored in your Expo account. Press N to skip … Then it continues creating the Expo Build with existing credentials" ([docs.expo.dev/app-signing/apple-developer-program-roles-and-permissions](https://docs.expo.dev/app-signing/apple-developer-program-roles-and-permissions/)).

**Hvad betyder "No" så?** EAS bygger med det, der ligger i Expo, uden at spørge Apple. Den tjekker kun lokalt, at profil og certifikat hører sammen, at bundle-id passer, og at profilen ikke er udløbet. Den tjekker **ikke**, om certifikatet er tilbagekaldt eller profilen er gjort ugyldig hos Apple. Det tjekker du selv i portalen (§9.3), før du bygger.

**Antagelse:** At en build med en profil, der er blevet ugyldig hos Apple (fx fordi nogen har ændret appens capabilities), stadig bygges, men afvises ved upload. Derfor tjekket i §9.3 punkt 1 lige før builden.

### 9.3 Skal profilen indeholde det nye certifikat? Hvordan tjekker du det?

**Svar: Ja. En App Store-profil indeholder præcis ét certifikat, og det skal være dit nye.** Apple: "An App Store provisioning profile contains a single distribution certificate" ([create-an-app-store-provisioning-profile](https://developer.apple.com/help/account/provisioning-profiles/create-an-app-store-provisioning-profile)).

**Verificeret (kilde: `eas-cli` 27.11.0, `validators/validateProvisioningProfile.js`):** EAS tager det første certifikat i profilen (`DeveloperCertificates[0]`), beregner dets **SHA-1-fingeraftryk** og sammenligner med fingeraftrykket af certifikatet i din `.p12`. Er de forskellige: "Provisioning profile is not associated with uploaded Distribution Certificate." Desuden: "Wrong bundleIdentifier found in provisioning profile…" og "Provisioning Profile has expired."

**Tre måder at tjekke (alle kun kigge):**

1. **Apple-portalen:** developer.apple.com → Certificates, Identifiers & Profiles → **Profiles** → klik på den nye profil. Tjek: type **App Store** (Distribution), App ID **`dk.asstudio.footballclubinc`**, status **Active**, og under **Certificates**: dit **Apple Distribution**-certifikat med **din** udløbsdato (ca. 3. dec. 2027), **ikke** et af de tre "iOS Distribution" (udløb 17., 18. eller 28. nov. 2027). Klik **ikke** Edit, Generate eller Delete. *(At siden viser certifikatets type og udløb under "Certificates", er en antagelse om portalens layout.)*
2. **Med filerne på din PC (sikrest, samme tjek som EAS laver).** I Git Bash, i mappen med den `.mobileprovision`, du uploadede, og `distribution.cer` fra §4 trin D (ret filnavnet `profil.mobileprovision`):
   ```
   cd ~/fci-signing
   openssl cms -verify -noverify -inform DER -in profil.mobileprovision -out profil.plist
   tr -d ' \t\r\n' < profil.plist | sed -n 's/.*<key>DeveloperCertificates<\/key><array><data>\([^<]*\)<\/data>.*/\1/p' | base64 -d > profil_cert.cer
   openssl x509 -inform DER -in profil_cert.cer -noout -subject -serial -enddate -fingerprint -sha1
   openssl x509 -inform DER -in distribution.cer -noout -serial -fingerprint -sha1
   ```
   **Du skal se:** `Verification successful` (eller `CMS Verification successful`), og derefter to gange **samme** `serial=…` og **samme** `SHA1 Fingerprint=…`. Første blok viser også `subject=… Apple Distribution: …` og `notAfter=… 2027`.
   **Hvis serial/fingeraftryk er forskellige:** STOP. Profilen er lavet med et andet certifikat. Byg ikke; skriv til os. (Løsning bliver en ny profil i portalen med dit certifikat og upload af den, efter aftale.)
   *(Kommandoerne er afprøvet her med OpenSSL 3.0.13 på en selvlavet test-profil, ikke på Windows og ikke på en rigtig Apple-profil. At Git Bash har `base64`, `tr` og `sed`, er en antagelse.)*
3. **expo.dev:** projekt `football-club-inc` → **Credentials** → iOS → `dk.asstudio.footballclubinc` → **App Store**-afsnittet. Både certifikatet (serienummer = det fra punkt 2) og profilen skal stå **dér**, dvs. være knyttet til appen, ikke kun ligge under kontoens Settings → Credentials. *(Menunavne på expo.dev er antagelser.)* **Hvorfor det er vigtigt (verificeret):** ligger certifikat/profil ikke på appens App Store-credentials, finder `eas build` intet: i `--non-interactive` fejler den (godt), interaktivt vil den bede om Apple-login og tilbyde at vælge/lave credentials.

Builden selv viser også resultatet: før upload skriver EAS en tabel "Project Credentials Configuration" med certifikatets **Serial Number** og **Expiration Date** (og ved profilen Apple Team) og derefter "All credentials are ready to build @kimsommers-team/football-club-inc (dk.asstudio.footballclubinc)" (`printCredentials.js`, `SetUpBuildCredentials.js`). Serienummeret skal være dit.

### 9.4 Anbefalet vej til build 7 (sikrest)

1. Tjek §9.3 punkt 1–3 (kun kigge).
2. Når Gate 1 er godkendt og staging-domænet er sat i `eas.json` (af os), byg **uden Apple-login og med frosne credentials**:
   ```
   npx eas-cli@latest build --platform ios --profile staging-a --non-interactive --freeze-credentials
   ```
   - `--non-interactive`: EAS spørger ikke om noget og kan ikke logge ind hos Apple (ingen ASC API-nøgle findes). Den kan derfor hverken lave, ændre eller tilbagekalde noget hos Apple, og den synkroniserer ikke capabilities. "Build credentials validation is always skipped with the --non-interactive flag" (EAS' egen tekst i `commands/build/index.js`).
   - `--freeze-credentials`: Er noget galt med profilen, **stopper** EAS i stedet for at prøve at reparere.
   - Trinvis guide med forventede tekster: [18](18-windows-build-guide.md) trin 9.
3. Alternativ, hvis du hellere vil se spørgsmålene: samme kommando **uden** `--non-interactive` (behold `--freeze-credentials`) og svar **No** til "Do you want to log in to your Apple account?". Kommer "Apple ID:" bagefter: Ctrl+C (STOP-regel 10).
4. **Ikke anbefalet:** Yes til Apple-login. Det giver ekstra tjek hos Apple, men også capability-synkronisering og (ved en mismatch) en ny profil hos Apple. Ikke nødvendigt nu.

### 9.5 Upload til TestFlight uden App Store Connect API-nøgle

Se [18](18-windows-build-guide.md) trin 10. Kort: **anbefalet** er en **app-specifik adgangskode** til dit Apple-ID (ingen ændring i dit Apple Developer-team), ellers en API-nøgle (en ny adgang i App Store Connect = en ændring hos Apple, kræver dit ja).

### 9.6 Samlet for §9: verificeret eller antaget?

| Påstand | Status |
|---|---|
| CLI-upload gemmer altid et Team ID ved certifikatet; profilens team læses fra filen | **Verificeret**: `eas-cli` 27.11.0 (`credentials.js`, `GraphqlClient.js`) |
| "Team: None" skyldes upload via expo.dev uden Team ID | **Antagelse** |
| Builden henter cert/profil via appens build-credentials, ikke via certifikatets team; byggeserveren får kun .p12 + kodeord + profil | **Verificeret**: `getBuildCredentialsAsync`, `prepareJob.js` |
| Filteret for gyldige certifikater godtager certifikater uden team | **Verificeret**: `SetUpDistributionCertificate.js` |
| Byggeserveren tager teamet fra profilen | **Antagelse** (serverkoden er ikke i `eas-cli`) |
| Uden Apple-login: ingen Apple-kald, ingen capability-sync, kun lokal validering (fingeraftryk, bundle-id, udløb) | **Verificeret**: `SetUpTargetBuildCredentials.js`, `validateProvisioningProfile.js`, `SetUpDistributionCertificate.js` |
| "Select certificates to revoke" kræver, at EAS genererer et certifikat (Apple-login + Yes) | **Verificeret**: `DistributionCertificateUtils.js` |
| `--non-interactive --freeze-credentials` laver/ændrer intet; fejler ved mismatch | **Verificeret**: `SetUpProvisioningProfile.js`, `CreateProvisioningProfile.js`, `SetUpDistributionCertificate.js` |
| Expo: Apple-login er valgfrit, når credentials allerede ligger i Expo | **Verificeret**: docs.expo.dev (apple-developer-program-roles-and-permissions) |
| Profil-tjekket med OpenSSL (§9.3 punkt 2) | **Verificeret her** med test-profil; på Windows og ægte Apple-profil **ikke afprøvet** |
| Portalens og expo.dev's menunavne/layout | **Antagelse** |

Kilder til §9 (hentet 2026-12-03): `eas-cli` 27.11.0 `build/credentials/ios/actions/{SetUpBuildCredentials,SetUpTargetBuildCredentials,SetUpDistributionCertificate,SetUpProvisioningProfile,CreateProvisioningProfile,CreateDistributionCertificate,DistributionCertificateUtils,AppleTeamUtils,BuildCredentialsUtils,SetUpAscApiKey,AscApiKeyUtils}.js`, `validators/validateProvisioningProfile.js`, `api/GraphqlClient.js`, `credentials.js`, `utils/p12Certificate.js`, `utils/printCredentials.js`, `IosCredentialsProvider.js`, `appstore/AppStoreApi.js`, `credentials/context.js`, `build/ios/{credentials,prepareJob}.js`, `commands/build/index.js`, `commands/submit.js`, `submit/ios/{IosSubmitCommand,AppSpecificPasswordSource,AscApiKeySource,ensureTestFlightSetup}.js`; docs.expo.dev/app-signing/apple-developer-program-roles-and-permissions, /app-signing/managed-credentials, /submit/ios, /submit/ios-manual; developer.apple.com/help/app-store-connect/manage-builds/upload-builds; help.apple.com/itc/transporteruserguide (version 1.22).
