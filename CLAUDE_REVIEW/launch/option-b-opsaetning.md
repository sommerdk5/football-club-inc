# Option B – Expo-token og App Store Connect API-nøgle med færrest mulige rettigheder (UDKAST)

**Til:** ejeren (Windows-PC). **Dato:** 6.12.2026. **Grundlag:** BESLUTNINGSLOG 6.12.2026 pkt. 4: "Option B: ejeren er positiv. Trinvis vejledning udarbejdes (mindst mulige rettigheder; hemmeligheder aldrig i GitHub/kildekode; ingen certifikater slettes/tilbagekaldes). Opsætning foretages af ejeren."
**Status:** kun en vejledning. Ingen agent har oprettet, ændret eller tilbagekaldt noget hos Expo, Apple, RevenueCat eller GitHub, og `eas.json` er ikke ændret. **Alle trin udføres af dig.** Menunavne hos Apple og Expo er læst i dokumentationen, ikke set på skærmen. Følg betydningen, hvis en knap hedder lidt andet.

## 0. Hvad Option B er

I dag signeres buildet med filer på din PC (`credentials.json` → din `.p12` og din `.mobileprovision`, profilen har `"credentialsSource": "local"`). Option B flytter tre ting til Expo, så et release-build kan startes uden PC'ens lokale signering:

| Del | Hvad | Hvor den ligger bagefter |
|---|---|---|
| 1. Signering | **Det samme** certifikat (`.p12`) og **den samme** provisioning profile, som du bruger i dag. Ikke nye | Expos servere (EAS credentials) |
| 2. Upload til App Store Connect | En App Store Connect API-nøgle (`.p8`), som `eas submit` bruger | Expos servere (EAS credentials) + én backup i din adgangskode-manager |
| 3. Adgang til Expo uden login (valgfri) | Et Expo access token | Din adgangskode-manager. Sættes kun midlertidigt i et kommandovindue |

**Grundregel:** intet nyt laves hos Apple ud over API-nøglen. Intet tilbagekaldes. Ingen hemmelighed kommer i GitHub, i repoet eller i en fil i `C:\fci-build`.

**Bemærk om `eas.json`:** når signeringen ligger hos Expo, skal `production`-profilen bruge `"credentialsSource": "remote"` (eller udelade feltet; Expo bruger `remote` som standard, [docs.expo.dev/app-signing/local-credentials](https://docs.expo.dev/app-signing/local-credentials/)). Udkastet i `indsendelse.md` §3.1 har `local`. Ændringen hører til i PR'en for `production`-profilen (P-6) og kræver dit "ja". Den er **ikke** lavet.

---

## 1. STOP-regler: spørgsmål, du altid svarer "No" til

EAS stiller spørgsmål undervejs. Svar **No** (eller tryk **Ctrl+C** for at afbryde) på disse. De er grunden til, at intet bliver tilbagekaldt eller oprettet.

| Spørgsmål fra EAS (kan være formuleret lidt anderledes) | Svar | Hvorfor |
|---|---|---|
| "Do you want to log in to your Apple account?" | **No** | Uden Apple-login kan EAS hverken oprette eller tilbagekalde noget hos Apple. Login er valgfrit, når credentials allerede ligger hos Expo ([Expo: roles and permissions](https://docs.expo.dev/app-signing/apple-developer-program-roles-and-permissions/)) |
| "Generate a new Apple Distribution Certificate?" | **No** | EAS laver typen "iOS Distribution", som du allerede har 3 af. Så tilbyder den at tilbagekalde et (`19-egen-signering.md` §3a) |
| "Select certificates to revoke" / alt med **revoke** | **Vælg intet, tryk Ctrl+C** | Tilbagekaldelse ugyldiggør profiler for **alle** apps med det certifikat (TrænerLab, Football Agency m.fl.) |
| "Generate a new Apple Provisioning Profile?" | **No** | Du uploader den profil, du allerede har |
| "Would you like to reuse the original profile?" / "replace" / "remove" / "delete" | **No** | Ingen eksisterende profil eller credential skal ændres |
| "Generate a new App Store Connect API Key?" | **No** | En nøgle, EAS selv laver, får bredere rettigheder end nødvendigt. Du laver nøglen selv i §3 |
| "Would you like to set up Push Notifications for your project?" | **No** | Appen bruger ikke push. Det ville oprette en ny nøgle hos Apple |
| Alt, du ikke forstår | **Ctrl+C** | Skriv til os med teksten. Intet er ændret, før du har svaret |

Byg altid med `--freeze-credentials`, så EAS ikke må ændre credentials under buildet (som i `indsendelse.md` §3.3). Vil du være helt sikker på, at appens "capabilities" hos Apple ikke synkroniseres, sæt `set EXPO_NO_CAPABILITY_SYNC=1` i vinduet før buildet (`19-egen-signering.md` §3c).

---

## 2. Expo access token

### 2.1 Har du brug for det?

Kører du selv kommandoerne på din PC, er **`npx eas-cli@latest login`** nok, og du behøver **intet token**. Et token giver kun mening, hvis buildet skal kunne startes uden dit login, fx fra en anden maskine eller et automatiseret job. Et token, der ikke findes, kan ikke lække. **Anbefaling: spring §2 over, medmindre du har et konkret behov.**

### 2.2 Hvis du vil have et: robot-bruger, ikke personligt token

| | Robot-bruger (anbefalet) | Personligt token |
|---|---|---|
| Handler som | En separat "robot" uden login. Kan ikke logge ind på expo.dev | **Dig**: "Anyone with this token can perform actions on your behalf" |
| Begrænsning | Via robotens **rolle**. "Tokens for robot users cannot be limited", men rollen kan vælges | Kan begrænses til op til 10 konti, hver med en lavere rolle |
| Tilbagekaldelse | Slet tokenet (eller robotten). Dit eget login er upåvirket | Slet tokenet. Dit login er upåvirket |

Kilde: [docs.expo.dev/accounts/programmatic-access](https://docs.expo.dev/accounts/programmatic-access/).

**Trin (expo.dev, i kontoen `kimsommers-team`):**
1. Account settings → **Access tokens** → **Add robot**. Navn: `fci-release-2026-12`.
2. Rolle: **Developer** (standarden og den laveste, der kan bygge og indsende). **Ikke** Admin eller Owner.
3. Ved robotten: **Create token**. Kopiér det **direkte** ind i din adgangskode-manager (notér dato og "Expo robot, FCI release").
4. **Udløbsdato:** Expos dokumentation nævner ingen udløbsdato for tokens. Tilbyder skærmen en, så vælg **31.01.2027**. Ellers: sæt en kalenderpåmindelse til **31.01.2027** om at slette tokenet (§5).

**Bemærk:** rollen gælder alle projekter i kontoen. Ligger dine andre apps i samme Expo-konto, kan robotten også bygge dem. Den kan ikke slette Apple-certifikater (den har intet Apple-login).

**Brug (kun i ét kommandovindue, forsvinder når vinduet lukkes):**
```
set EXPO_TOKEN=<indsæt fra adgangskode-manageren>
npx eas-cli@latest whoami
```
Forvent robottens navn. **Aldrig** `setx` (gemmer permanent), aldrig i en `.bat`-fil, `.env` eller `eas.json`.

---

## 3. App Store Connect API-nøgle (til `eas submit`)

### 3.1 Hvilken rolle? (mindst mulige)

| Opgave | Laveste Apple-rolle | Kilde |
|---|---|---|
| **Upload af build** (det, `eas submit` gør) | **Developer** (Account Holder, Admin, App Manager eller Developer) | Apple: "Upload builds – Required role: Account Holder, Admin, App Manager, or Developer" og "You can upload your app binary with the App Store Connect API" ([developer.apple.com/help/app-store-connect/manage-builds/upload-builds](https://developer.apple.com/help/app-store-connect/manage-builds/upload-builds)) |
| Sende til App Review, redigere metadata, priser, IAP | **App Manager** ("Manages all aspects of an app, such as pricing, App Store information, and app development and delivery"); Developer: "Manages development and delivery of an app" | [Role permissions](https://developer.apple.com/help/app-store-connect/reference/account-management/role-permissions), tabel i [developer.apple.com/help/account/access/roles](https://developer.apple.com/help/account/access/roles/) |

**Anbefaling: en team-nøgle med adgangen "Developer".** "Send til review" (A-13) laver du selv i App Store Connect i browseren. Nøglen skal kun uploade, så App Manager er ikke nødvendig.

**Ikke verificeret:** vi har ikke afprøvet `eas submit` med en Developer-nøgle. Der findes forumindlæg om fejlen "403 … API key in use does not allow this request" ved EAS-indsendelse ([Apple Developer Forums 758963](https://developer.apple.com/forums/thread/758963)), uden klar løsning. Får du den fejl: tilbagekald nøglen og lav en ny med **App Manager** (adgangsniveauet kan ikke ændres bagefter: "Once you generate an API key, you can't edit its name or access level", [App Store Connect API](https://developer.apple.com/help/app-store-connect/get-started/app-store-connect-api)). Gå aldrig op til Admin.

### 3.2 Team-nøgle eller individuel nøgle?

| | Team-nøgle (anbefalet) | Individuel nøgle |
|---|---|---|
| Hvem laver den | Account Holder eller Admin | Enhver bruger med "Generate Individual API Keys" |
| Rettigheder | Den rolle, du vælger ved oprettelsen (fx Developer) | **Den oprettende brugers** roller og adgang. Laver du (Account Holder) den, har den i praksis dine rettigheder |
| Begrænsning til én app | **Nej:** "Team API keys are applied across all apps, so app access can't be limited" | Følger brugerens app-adgang |
| I EAS | Virker til Submit og (med Admin) til credentials | "Individual key (submissions only)": kun Expo Submit og Metadata ([docs.expo.dev/submit/ios](https://docs.expo.dev/submit/ios/)) |
| Antal | Flere | "Each user can only have one active API key at a time" |

Kilder: [developer.apple.com/help/app-store-connect/get-started/app-store-connect-api](https://developer.apple.com/help/app-store-connect/get-started/app-store-connect-api), [docs.expo.dev/submit/ios](https://docs.expo.dev/submit/ios/).

**Valget:** en team-nøgle med **Developer** er det enkleste mindste niveau. Den kan uploade builds til alle dine apps, men ikke ændre priser, metadata, brugere eller certifikater.
**Strengeste alternativ (mere arbejde):** opret en ekstra App Store Connect-bruger (kræver et andet Apple-ID) med rollen **Developer** og adgang **kun** til Football Club Inc, og lad den bruger lave en **individuel** nøgle. Så er nøglen begrænset til én app. En individuel nøgle lavet af dig selv er **ikke** "mindst mulige", fordi den arver Account Holder.

### 3.3 Trin (App Store Connect i browseren)

1. **Users and Access → Integrations → App Store Connect API.** Første gang skal Account Holder anmode om adgang til API'et (Apple: kun Account Holder kan "request access to the App Store Connect API").
2. **Se, men rør ikke**, de nøgler, der allerede står der. En af dem kan bruges af RevenueCat eller andre tjenester. **Tilbagekald ingen eksisterende nøgle.**
3. Under **Team Keys** → **+** (Generate API Key). Navn: `EAS submit FCI 2026-12`. Access: **Developer**. Generate.
4. Notér **Key ID** og **Issuer ID** (står på siden) i adgangskode-manageren.
5. **Download API Key** → filen `AuthKey_<KEYID>.p8`. **Den kan kun hentes én gang** ("API keys are private and can only be downloaded once. After downloading, store it securely", Apple, samme side). Mister du den, skal nøglen tilbagekaldes og en ny laves.
6. Flyt straks filen fra *Overførsler* til din signeringsmappe **uden for repoet**, fx `C:\Users\<navn>\AppData\Local\AS-Studio-Signing\`. Læg en kopi som vedhæftning i adgangskode-manageren. Tøm papirkurven.

---

## 4. Opbevaring: hos Expo, aldrig i GitHub

### 4.1 Tjek først, at Git ignorerer filerne (kun kigge)

```
cd C:\fci-build
git check-ignore -v artifacts\club-empire\AuthKey_TEST.p8
git check-ignore -v AuthKey_TEST.p8
git status --porcelain
```
**Forvent:** begge `check-ignore` nævner en linje med `*.p8` (repoets `.gitignore` linje 68 og `artifacts/club-empire/.gitignore` linje 17 dækker allerede `*.p8`, `*.p12`, `*.mobileprovision` og `credentials.json`). `git status --porcelain` skriver intet. (Filen `AuthKey_TEST.p8` behøver ikke at findes; kommandoen tjekker kun reglen.)
**STOP**, hvis `check-ignore` ikke skriver noget. Skriv til os; `.gitignore` skal så rettes i en PR, før du går videre.

### 4.2 Læg signeringen hos Expo (samme certifikat og profil som i dag)

Nyt kommandovindue:
```
cd C:\fci-build\artifacts\club-empire
npx eas-cli@latest whoami
npx eas-cli@latest credentials --platform ios
```
1. Vælg build-profilen (`production`, når den findes; ellers `tf-a`, hvis du vil afprøve først).
2. Apple-login: **No** (§1).
3. Vælg **"credentials.json: Upload/Download credentials between EAS servers and your local json"** → **"Upload credentials from credentials.json to EAS"**. EAS læser din eksisterende `credentials.json` (samme `.p12` og `.mobileprovision`, som TF-A blev bygget med) og gemmer dem hos Expo. Intet sendes til Apple, intet nyt laves.
4. Bekræft på expo.dev → projektet → **Credentials → iOS**: Bundle ID `dk.asstudio.footballclubinc`, certifikatets serienummer og udløbsdato er de samme som i din notits (`19-egen-signering.md` §3e).
5. `del credentials.json` (filen er ikke længere nødvendig til remote-builds; `.p12` og profilen bliver i signeringsmappen som backup).

### 4.3 Læg API-nøglen hos Expo

Samme vindue:
```
npx eas-cli@latest credentials --platform ios
```
1. Vælg profilen, Apple-login: **No**.
2. **"App Store Connect: Manage your API Key"** → tilføj en eksisterende nøgle (ikke "generate"), angiv stien til `.p8`, Key ID og Issuer ID.
3. **"Set up your project to use an API Key for EAS Submit"** → vælg den nye nøgle.
Expos vejledning: [docs.expo.dev/submit/ios](https://docs.expo.dev/submit/ios/). Brug **ikke** `ascApiKeyPath` i `eas.json`. Det peger på en fil på PC'en og skriver nøgle-ID'er ind i repoet.

### 4.4 Hvorfor ikke EAS environment variables?

EAS environment variables med synlighed **Secret** er "not readable outside of the Expo servers" ([docs.expo.dev/eas/environment-variables](https://docs.expo.dev/eas/environment-variables/)). De er beregnet til værdier, som buildet bruger. Signering og ASC-nøgle har deres egen plads i **EAS credentials**, som `eas build` og `eas submit` læser direkte. Brug den. Læg aldrig `.p8`, `.p12`, kodeord eller token i en `EXPO_PUBLIC_…`-variabel: alt med `EXPO_PUBLIC_` bliver bagt ind i appen og er offentligt.

### 4.5 Byg og indsend (når `production` bruger remote)

```
cd C:\fci-build\artifacts\club-empire
npx eas-cli@latest build --platform ios --profile production --non-interactive --freeze-credentials
npx eas-cli@latest submit --platform ios --profile production --id <BUILD-ID> --non-interactive --no-auto-testflight-setup
```
**Forvent:** "Using remote iOS credentials", samme certifikat-serienummer som i 4.2 og "successfully uploaded". Mangler nøglen, stopper submit med "App Store Connect API Keys cannot be set up in --non-interactive mode" (Expo). Det er ufarligt: intet er sendt. Alle STOP-regler fra `indsendelse.md` §3 og 30 §5 gælder.

---

## 5. Hvad sker der med din eksisterende signering?

| Emne | Påvirkes? | Hvorfor |
|---|---|---|
| Dine 3 "iOS Distribution"-certifikater (Replit) og dit eget "Apple Distribution" | **Nej.** Intet slettes eller tilbagekaldes | EAS har intet Apple-login (§1). Upload fra `credentials.json` kontakter ikke Apple |
| Dine andre apps (TrænerLab, Football Agency m.fl.) | **Nej** | Deres profiler og certifikater røres ikke. API-nøglen har rollen Developer og kan ikke ændre certifikater, profiler eller apps |
| Bundle ID `dk.asstudio.footballclubinc` | **Uændret** | Samme profil som i dag. Med `EXPO_NO_CAPABILITY_SYNC=1` synkroniseres capabilities heller ikke |
| Provisioning profile | **Uændret** | Den samme fil uploades. Der laves ingen ny |
| RevenueCat (app `app70ace5ecfe`, produkter, webhooks, In-App Purchase-nøgle/shared secret) | **Uændret** | Option B rører kun Expo og en **ny** ASC-nøgle. Tilbagekald ingen eksisterende nøgle på Integrations-siden; RevenueCat kan bruge en af dem |
| TF-A-buildet og TestFlight | **Uændret** | – |
| Lokal signering som reserve | **Bevares** | `.p12` og profil ligger stadig i signeringsmappen. Du kan gå tilbage til `local` ved at genskabe `credentials.json` |

**Afvejning:** `.p12`-filen og dens kodeord ligger nu også hos Expo ("Where needed, they will be stored on Expo servers", [docs.expo.dev/app-signing/managed-credentials](https://docs.expo.dev/app-signing/managed-credentials/)). Det er prisen for at bygge uden PC'ens lokale signering.

---

## 6. Rotation og tilbagekaldelse bagefter

**Plan:** behold nøglen og tokenet til lanceringen og en eventuel hotfix. Ryd op senest **31.01.2027**, eller straks ved mistanke om læk.

| Hvad | Sådan | Bemærk |
|---|---|---|
| ASC API-nøgle | App Store Connect → Users and Access → Integrations → App Store Connect API → nøglen → **Revoke** | "An API key can't be reinstated once it's been revoked." Tilbagekaldte nøgler vises 30 dage under *Revoked* (Apple, samme side) |
| Nøglen i EAS | `npx eas-cli@latest credentials --platform ios` → "App Store Connect: Manage your API Key" → fjern nøglen | Gør det efter tilbagekaldelsen hos Apple |
| Expo-token | expo.dev → Account settings → Access tokens → slet tokenet (eller hele robotten) | "Revoking … blocks all access to your account using this token" (Expo) |
| `.p8`-filen | Slet den i signeringsmappen og i adgangskode-manageren, når nøglen er tilbagekaldt | – |
| Rotation (ny nøgle) | **Lav først den nye**, sæt den i EAS (§4.3), afprøv med en submit af et TestFlight-build, **tilbagekald derefter den gamle** | Så er der ingen periode uden fungerende upload |
| Certifikat | Roteres **ikke** her. Det udløber ca. november 2027 (`19-egen-signering.md` §3e) | Rør det ikke |

## 7. Sådan tjekker du, at intet er lækket

1. **Repoet (din PC):**
   ```
   cd C:\fci-build
   git status --porcelain
   git log --all --oneline -- "*.p8" "*.p12" "*.mobileprovision" "credentials.json"
   node scripts\check-no-signing-secrets.mjs
   ```
   **Forvent:** de to første skriver intet. Den sidste (repoets egen vagt, læser kun, kontakter intet) slutter uden fejl. Den finder signeringsfiler (`*.p8`, `*.p12`, `*.mobileprovision`, `credentials*.json` m.fl.) og private nøgler i alle filer, Git kender. Ser du noget, så **stop**, push intet, og skriv til os.
2. **GitHub:** repoet → **Security → Secret scanning** (hvis slået til): ingen nye advarsler.
3. **Expo:** expo.dev → projektet → **Builds** og **Submissions**: kun builds, du selv har startet. Access tokens-siden: kun de tokens, du kender.
4. **App Store Connect:** Integrations-siden har kun de nøgler, du kender. TestFlight → builds: ingen ukendte uploads.
5. **Ved mistanke:** tilbagekald straks ASC-nøglen og slet Expo-tokenet (§6). Begge kan gøres uden at påvirke certifikater, profiler, de andre apps eller RevenueCat.

## 8. Ikke verificeret i denne session

- At `eas submit` virker med en team-nøgle på niveauet **Developer** (se 3.1; plan B er App Manager).
- De præcise menunavne i `eas credentials`, App Store Connect og expo.dev (læst i dokumentation, ikke set).
- Om Expo tilbyder en udløbsdato for tokens (ikke nævnt i dokumentationen).
- Om din Expo-konto `kimsommers-team` tillader robot-brugere (gælder organisationskonti; ikke tjekket).
