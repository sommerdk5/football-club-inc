# 18 – Byg build 7 (1.2.0, build A) fra din Windows-PC – trin for trin

**Til:** ejeren. **Dato:** 2026-12-03. **Branch:** `claude/release-candidate-1.2.0`.
**Status:** vejledning. Intet af det her er kørt af os. Vi har **ikke** kunnet afprøve trinene på en Windows-PC. Alt, der ikke er tjekket, er markeret **(ikke verificeret)**.
> **Opdateret 2026-12-03 (aften):** Du har lavet dit eget Apple Distribution-certifikat og uploadet det + en ny App Store-profil til `kimsommers-team` / `football-club-inc` (begge "Valid"; certifikatet viser "Team: None"). Trin 8–10 er skrevet om til netop den situation: **tjek først (trin 8), byg uden Apple-login (trin 9), upload med app-specifik adgangskode (trin 10)**. "Team: None" er ikke en blokering ([19 §9](19-egen-signering.md)).

**Baggrund:** [16-expo-eas-forbindelse.md](16-expo-eas-forbindelse.md) (især §10 om certifikatet) og **[19-egen-signering.md](19-egen-signering.md)**: dit eget "Apple Distribution"-certifikat og `.p12`, fordi nøglerne til de tre eksisterende certifikater ligger hos Replit.

> ### STOP-regler (læs først)
> Tryk **Ctrl+C** og skriv til os, hvis noget af dette sker:
> 1. EAS vil **lave et nyt certifikat** ("Generate a new Apple Distribution Certificate?"), og du har **ingen .p12-fil**. (Svar altid **No**. Din egen `.p12` laves efter [19](19-egen-signering.md) §4.)
> 2. EAS skriver **"Maximum number of Distribution Certificates"** eller viser **"Select certificates to revoke"**. Vælg **intet**.
> 3. Du ser ordet **revoke**, **delete** eller **remove** i et valg. Vælg det **aldrig**.
> 4. EAS spørger **"Which account should own this project?"**, eller nævner en anden konto end `kimsommers-team` eller et andet projekt end `football-club-inc`.
> 5. Bundle-id er noget andet end `dk.asstudio.footballclubinc`, eller version/build er ikke `1.2.0` / `7`.
> 6. `eas.json` indeholder stadig `SET-STAGING-DOMAIN.invalid`.
> 7. Noget beder dig ændre filer, køre `eas init`, bruge `--auto-submit` eller `--force`. (`--non-interactive --freeze-credentials` i trin 9 er det **eneste** tilladte ekstra-flag ved build.)
> 8. Du har svaret **No** til Apple-login (eller bruger `--non-interactive`), og EAS beder alligevel om **"Apple ID:"**, eller spørger "Generate a new Apple Provisioning Profile?", "Would you like to reuse the original profile?", "Reuse this distribution certificate?" eller "Generate a new Apple Distribution Certificate?". Så passer de uploadede filer ikke sammen. Svar ikke; Ctrl+C.
> 9. EAS skriver "Provisioning profile is not associated with uploaded Distribution Certificate", "Provisioning profile is not configured correctly", "Wrong bundleIdentifier found in provisioning profile" eller "Provisioning Profile has expired".
> 10. `eas submit` spørger "Generate a new App Store Connect API Key?", og du har **ikke** besluttet at lave en API-nøgle (trin 10). Svar ikke; Ctrl+C.
>
> Du må **aldrig** tilbagekalde (revoke) eller slette certifikater, profiler eller nøgler, hverken på developer.apple.com, expo.dev eller i `eas credentials`.

---

## Før du starter (tjekliste)

| Hvad | Hvorfor |
|---|---|
| Du har sagt "godkendt build A" (04 Gate 1) | Vi bygger kun efter godkendelse |
| Staging-serveren kører, og dens domæne er lagt ind i `eas.json` af os (17) | Ellers fejler builden på Expos server med vilje (test-save-sikringen) og bruger en af dine 15 builds |
| ✅ (2026-12-03) Dit eget Apple Distribution-certifikat og en ny App Store-profil er uploadet til `kimsommers-team` / `football-club-inc` ([19 §9](19-egen-signering.md)). **Mangler:** tjekket i trin 8 (profilen indeholder det nye certifikat, og begge er knyttet til appen) | Ellers stopper builden, eller EAS vil reparere credentials |
| Du har besluttet, hvordan build 7 skal til TestFlight (trin 10: app-specifik adgangskode anbefalet) | Uden ASC API-nøgle vil `eas submit` ellers tilbyde at lave en |
| Din iPhone ligger ved siden af dig | Kun nødvendig, hvis du laver en app-specifik adgangskode (trin 10). Builden i trin 9 kræver **ikke** Apple-login |
| Du har 1–2 timer | Gratis-planen kan have kø |

---

## Trin 1. Installer Node.js (LTS)

1. Gå til **https://nodejs.org/** → Download → vælg **Node.js 24 LTS** ("Krypton") → **Windows Installer (.msi)**. Kør den og klik "Next" hele vejen (standardvalg).
   - Hvorfor 24: Replit-projektet bruger også Node 24 (`.replit`: `nodejs-24`). nodejs.org lister 22, 24 og 26 som LTS ([nodejs.org/en/about/previous-releases](https://nodejs.org/en/about/previous-releases)).
2. Åbn **Kommandoprompt** (tryk Windows-tasten, skriv `cmd`, tryk Enter). Brug Kommandoprompt i hele guiden, ikke PowerShell. *(I PowerShell kan `npx`/`npm` blive blokeret af "running scripts is disabled"; ikke verificeret på din PC.)*
3. Skriv:
   ```
   node -v
   npm -v
   ```
   **Du skal se:** `v24.…` og et tal (fx `11.…`).
   **Hvis ikke:** luk Kommandoprompt, åbn den igen (så den kender den nye installation). Virker det stadig ikke: genstart PC'en.

## Trin 2. Installer Git

1. Gå til **https://git-scm.com/install/windows** (Git for Windows' officielle side; vi kunne ikke åbne den herfra, **ikke verificeret**). Hent installeren og klik "Next" med standardvalg.
2. Åbn en **ny** Kommandoprompt og skriv:
   ```
   git --version
   git config --global core.longpaths true
   ```
   **Du skal se:** `git version 2.…`. Den anden linje tillader lange filstier (`node_modules` har mange). Den viser intet.

## Trin 3. Installer pnpm (samme version som repoet)

Repoet kræver `pnpm@10.26.1` (`package.json` → `packageManager`, og `eas.json` → `"pnpm": "10.26.1"`).

```
npm install -g pnpm@10.26.1
pnpm -v
```
**Du skal se:** `10.26.1`.
**Hvis "pnpm is not recognized":** luk og åbn Kommandoprompt igen.
*(Alternativ: `corepack enable`. Det kræver ofte en Kommandoprompt "Kør som administrator", og nyere Node-versioner har måske ikke corepack med. Ikke verificeret. Brug `npm install -g` ovenfor.)*

**Vigtigt for Windows:** repoets `package.json` kører et lille script med `sh` under installation. Windows har ikke `sh` som standard, men Git har. Fortæl pnpm, at den skal bruge Gits shell:
```
pnpm config set script-shell "C:\Program Files\Git\bin\bash.exe"
```
**Du skal se:** ingenting (det er ok). *(Indstillingen `script-shell` findes i pnpm/npm; den præcise effekt på din PC er **ikke verificeret**. pnpm.io kunne ikke åbnes herfra.)*

## Trin 4. Hent koden

```
cd C:\
git clone --branch claude/release-candidate-1.2.0 https://github.com/sommerdk5/football-club-inc.git fci-build
cd C:\fci-build
git rev-parse HEAD
git status
```
**Du skal se:**
- Evt. et GitHub-login-vindue (repoet er dit eget). Log ind med din GitHub-konto `sommerdk5`.
- `git rev-parse HEAD` skriver en lang kode. Den skal være **den SHA, du godkendte** (vi skriver den i godkendelsen).
- `git status`: "nothing to commit, working tree clean".

**Hvis SHA'en er en anden:** STOP og skriv til os.
**Har du hentet koden før:** `cd C:\fci-build` og `git pull`, og tjek SHA'en igen.

Vi bruger den korte mappe `C:\fci-build`, fordi Windows kan have problemer med meget lange stier.

## Trin 5. Installer afhængigheder

```
cd C:\fci-build
pnpm install --frozen-lockfile
```
**Du skal se:** en lang liste og til sidst noget i stil med `Done in …s`. Advarsler (gul tekst, "WARN") er normalt ok.
**Hvis du ser `'sh' is not recognized`:** gå tilbage til trin 3, sidste kommando. Står Git et andet sted end `C:\Program Files\Git`, så ret stien.
**Hvis du ser `ERR_PNPM_OUTDATED_LOCKFILE` eller `frozen-lockfile`:** STOP og skriv til os (koden er ikke den forventede).
**Hvis den fejler af andre grunde:** send os de sidste 30 linjer.

## Trin 6. Tjek, at app-indstillingerne er rigtige

```
cd C:\fci-build\artifacts\club-empire
findstr /C:"\"slug\"" /C:"\"owner\"" /C:"projectId" /C:"buildNumber" /C:"\"version\"" /C:"bundleIdentifier" /C:"\"scheme\"" app.json
findstr /C:"EXPO_PUBLIC_DOMAIN" /C:"ascAppId" eas.json
```
**Du skal se** (rækkefølgen kan være anderledes):
- `"slug": "football-club-inc"`, `"owner": "kimsommers-team"`, `"projectId": "7d603f09-ae69-4ba3-9e46-22ea68f3f4f1"`
- `"version": "1.2.0"`, `"buildNumber": "7"`, `"bundleIdentifier": "dk.asstudio.footballclubinc"`, `"scheme": "club-empire"`
- I `eas.json`: `"EXPO_PUBLIC_DOMAIN": "<dit staging-domæne>"` og `"ascAppId": "6840331126"`

**Hvis `EXPO_PUBLIC_DOMAIN` stadig er `SET-STAGING-DOMAIN.invalid`:** STOP. Domænet skal ind via en commit fra os (fra staging-arbejdet, 17). Ret det **ikke** selv. Builden vil ellers fejle på Expos server med beskeden `[test-save guard] … still the staging placeholder` (med vilje) og bruge en build af dine 15.

## Trin 7. Log ind hos Expo

```
npx eas-cli@latest login
npx eas-cli@latest whoami
```
- Første gang spørger `npx` "Need to install the following packages: eas-cli… Ok to proceed?" → skriv `y`.
- `login` beder om brugernavn/e-mail og kodeord til **din Expo-bruger**, som er medlem af `kimsommers-team`. (Evt. tofaktorkode, hvis du har slået det til.)
- **Du skal se** efter `whoami`: dit Expo-brugernavn. Står der en liste over konti, skal `kimsommers-team` være med. *(Præcis visning er ikke verificeret.)*

**Hvis `kimsommers-team` ikke er nævnt:** log ind på expo.dev og tjek under `kimsommers-team` → Members, at din bruger er med (som Owner, Admin eller Developer). *(Hvilken rolle der kræves for at bygge, er ikke verificeret.)*

## Trin 8. Tjek dine uploadede credentials – **kun kigge** (før builden)

Formål: sikre, at profilen indeholder **dit nye** certifikat, og at begge er knyttet til appen. Det er præcis det, EAS tjekker uden Apple-login ([19 §9.3](19-egen-signering.md)).

**8a. Apple-portalen** (developer.apple.com → Certificates, Identifiers & Profiles):
1. **Certificates:** dit **Apple Distribution**-certifikat står der, med din udløbsdato (ca. 3. dec. 2027). De tre "iOS Distribution" (17./18./28. nov. 2027) er der stadig. Klik **aldrig** "Revoke".
2. **Profiles** → klik på den nye profil: type **App Store**, App ID **`dk.asstudio.footballclubinc`**, status **Active**, og under **Certificates** dit Apple Distribution-certifikat (din udløbsdato). Klik **ikke** Edit/Generate/Delete. *(Layout ikke verificeret.)*

**8b. Med filerne på din PC (Git Bash, samme tjek som EAS):** se kommandoerne i [19 §9.3 punkt 2](19-egen-signering.md). Du skal se samme `serial=` og samme `SHA1 Fingerprint=` for profilens certifikat og din `distribution.cer`. **Forskellige: STOP.**

**8c. expo.dev:** `kimsommers-team` → projekt `football-club-inc` → **Credentials** → iOS → `dk.asstudio.footballclubinc`. Under **App Store** skal både certifikatet (dit serienummer) og profilen stå. "Team: None" ved certifikatet er ok. Står de kun under kontoens **Settings → Credentials** og ikke ved appen: STOP, skriv til os. *(Menunavne på expo.dev er ikke verificeret.)*

**8d. Skriv ned** til os: certifikatets serienummer og udløb, profilens navn og udløb, og at 8a–8c er ok.

*(Den tidligere udgave af trin 8 handlede om at lede efter et af de tre gamle certifikater. Det er ikke længere nødvendigt: dit eget certifikat erstatter det, [19](19-egen-signering.md).)*

## Trin 9. Byg build A (kun efter "godkendt build A")

**Forudsætninger:** Gate 1 godkendt (04), staging-domænet er sat i `eas.json` af os (trin 6 viser ikke længere `SET-STAGING-DOMAIN.invalid`), trin 8 ok.

**Anbefalet (sikrest): uden spørgsmål og uden Apple-login**
```
cd C:\fci-build\artifacts\club-empire
git status
npx eas-cli@latest build --platform ios --profile staging-a --non-interactive --freeze-credentials
```
- `git status` skal være "clean" først.
- `--non-interactive`: EAS stiller ingen spørgsmål og logger ikke ind hos Apple. Den kan derfor **ikke** lave, ændre eller tilbagekalde noget hos Apple, og den synkroniserer ikke capabilities (verificeret, [19 §9.2](19-egen-signering.md)).
- `--freeze-credentials`: er noget galt med profil/certifikat, **stopper** EAS i stedet for at reparere.

**Forventet tekst undervejs** (fra `eas-cli` 27.11.0; rækkefølge/ordlyd kan variere i `@latest`):

| EAS viser | Betyder / du gør |
|---|---|
| (gul) "Distribution Certificate is not validated for non-interactive builds." | Forventet. Ok |
| (gul) "Skipping Provisioning Profile validation on Apple Servers because we aren't authenticated." | Forventet. Det lokale tjek (fingeraftryk, bundle-id, udløb) er bestået. Ok |
| "Project Credentials Configuration" med Distribution Certificate **Serial Number** og **Expiration Date** | Tjek: **dit** serienummer / din udløbsdato. Ingen "Apple Team"-linje ved certifikatet er normalt ("Team: None") |
| "All credentials are ready to build @kimsommers-team/football-club-inc (dk.asstudio.footballclubinc)" | Ok |
| "Compressing project files and uploading to EAS Build", link til expo.dev | Builden er startet. Følg linket |
| "Provisioning profile is not associated with uploaded Distribution Certificate." og "Provisioning profile is not configured correctly. Remove the --freeze-credentials flag to configure it." | **STOP.** Fjern **ikke** flaget. Skriv til os (trin 8 var ikke ok) |
| "Wrong bundleIdentifier found in provisioning profile…" / "Provisioning Profile has expired." | **STOP**, skriv til os |
| Fejl om manglende credentials ("…non-interactive…" / "Credentials are not set up…") | **STOP.** Certifikat/profil er ikke knyttet til appen (trin 8c) |
| "Which account should own this project?" eller en anden konto/et andet projekt/bundle-id | **STOP** |

**Alternativ (hvis du vil se spørgsmålene):** samme kommando **uden** `--non-interactive` (behold `--freeze-credentials`):

| EAS spørger | Svar |
|---|---|
| "Do you want to log in to your Apple account?" | **No** (n). EAS svarer "No problem! 👌 If any of the next steps will require Apple account access we will ask you again about it." |
| (gul) "Skipping Distribution Certificate validation on Apple Servers because we aren't authenticated." og "Skipping Provisioning Profile validation on Apple Servers…" | Forventet. Ok |
| "Apple ID:" (efter dit No), "Reuse this distribution certificate?", "Generate a new Apple Distribution Certificate?", "Generate a new Apple Provisioning Profile?", "Would you like to reuse the original profile?" | **STOP (Ctrl+C)**, STOP-regel 8. Skal ikke komme |
| "Would you like to set up Push Notifications for your project?" | **No** (kommer normalt ikke: appen har ikke `expo-notifications`) |
| "Maximum number of Distribution Certificates…" / "Select certificates to revoke." | **STOP (Ctrl+C).** Vælg intet. (Kan ikke komme uden Apple-login og et Yes til at generere) |

**Hvorfor ikke Apple-login nu?** Med login slår EAS certifikatet op hos Apple (ok), men den synkroniserer også appens capabilities hos Apple, og ved den mindste uoverensstemmelse laver den en ny profil hos Apple. Det er ikke nødvendigt, når dine filer er tjekket i trin 8 ([19 §9.2](19-egen-signering.md)). Det, du mister: EAS tjekker ikke hos Apple, om certifikatet er tilbagekaldt eller profilen ugyldig. Det har du tjekket i trin 8a.

**Når builden er færdig:** status "Finished" på expo.dev. Skriv **build-ID'et** ned (står i linket / på siden).
**Hvis builden fejler:** brug **ikke** et nyt build-nummer og prøv ikke igen selv. Send os linket. (Fejler den før upload til Apple, er build-nummer 7 ikke brugt hos Apple.)

## Trin 10. Upload til TestFlight (kun efter godkendelse)

Du har **ingen** App Store Connect API-nøgle i Expo. Så skal `eas submit` have en anden måde at logge ind hos App Store Connect. Verificeret i `eas-cli` 27.11.0 (`submit/ios/IosSubmitCommand.js`): er miljøvariablen `EXPO_APPLE_APP_SPECIFIC_PASSWORD` sat, bruger EAS **den** og spørger slet ikke om API-nøgle. Ellers bruger den en API-nøgle fra Expo, og findes der ingen, tilbyder den at **lave en ny i din Apple-konto**.

**Mulighed 1 (anbefalet): app-specifik adgangskode.** Ændrer intet i dit Apple Developer-team (ingen ny nøgle, ingen certifikater). Det er en adgangskode til dit eget Apple-ID, som du kan slette igen bagefter. Kræver dit ja.
1. Lav adgangskoden: account.apple.com → log ind → **Sign-In and Security** → **App-Specific Passwords** → **+** → navn fx `EAS submit FCI` → kopiér koden (formen `abcd-efgh-ijkl-mnop`). *(Menunavne ikke verificeret; Expos vejledning: expo.fyi/apple-app-specific-password.)* Gem den i adgangskode-manageren.
2. I en **ny** Kommandoprompt (værdierne gælder kun i dette vindue):
   ```
   cd C:\fci-build\artifacts\club-empire
   set EXPO_APPLE_ID=din-apple-id@email.dk
   set EXPO_APPLE_APP_SPECIFIC_PASSWORD=abcd-efgh-ijkl-mnop
   npx eas-cli@latest submit --platform ios --profile staging-a --id <BUILD-ID fra trin 9> --no-auto-testflight-setup
   ```
   - `--id` vælger præcis build 7 (ingen liste at vælge fra). `--profile staging-a` giver `ascAppId: 6840331126` (din eksisterende app).
   - `--no-auto-testflight-setup`: EAS prøver ikke at oprette en intern TestFlight-gruppe. (Uden API-nøgle springer den det alligevel over: "No complete App Store Connect credentials, skipping TestFlight setup", verificeret.)
   - Koden skal være små bogstaver i formen `xxxx-xxxx-xxxx-xxxx`, ellers stopper EAS med "EXPO_APPLE_APP_SPECIFIC_PASSWORD must be in the format xxxx-xxxx-xxxx-xxxx…" (verificeret).
   - Uden `set EXPO_APPLE_ID` spørger EAS "Enter your Apple ID:" (verificeret). Det er ok at svare.
3. **Luk vinduet** bagefter (så adgangskoden ikke bliver liggende). Du kan slette den app-specifikke adgangskode på account.apple.com, når build 7 er i TestFlight.
4. **Forventet:** at upload lykkes, og "The build appears in TestFlight after processing (usually 10-15 minutes)" ([docs.expo.dev/submit/ios](https://docs.expo.dev/submit/ios/)). Præcis tekst i dialogen med app-specifik adgangskode: **ikke verificeret**.

**Mulighed 2: App Store Connect API-nøgle.** Kør `submit` **uden** `set EXPO_APPLE_APP_SPECIFIC_PASSWORD`. EAS skriver "Looking up credentials configuration for dk.asstudio.footballclubinc..." og spørger **"Generate a new App Store Connect API Key?"**:
- **Yes** → Apple-login → "Select role for the generated API key:" (vælg **APP_MANAGER**, ikke ADMIN) → EAS laver en **ny team-nøgle** ("[Expo] EAS Submit …") i App Store Connect og gemmer den i Expo. Det er en **ændring hos Apple** (en ny, varig adgang). Kun med dit udtrykkelige ja. Fordel: senere uploads (og build B) kører uden adgangskode.
- **No** → du skal selv angive en `.p8`-nøgle ("Which type of App Store Connect API key do you want to use?" → team- eller individuel nøgle, "Path to P8 file", Key ID …). Har du ingen: Ctrl+C.
- Ingen beslutning endnu → **Ctrl+C** (STOP-regel 10).

**Manuel upload (ikke anbefalet fra Windows):** Apples **Transporter-app** er en macOS-app ("Transporter is a macOS app", [developer.apple.com/help/app-store-connect/manage-builds/upload-builds](https://developer.apple.com/help/app-store-connect/manage-builds/upload-builds), verificeret); `altool` kræver Xcode (Mac). Apples *Transporter User Guide* 1.22 nævner en **kommandolinje**-udgave til Windows 11 ([help.apple.com/itc/transporteruserguide](https://help.apple.com/itc/transporteruserguide/)), men den er beregnet til leverandørpakker og er besværlig; ikke afprøvet. Expo: "Expo Submit works on macOS, Linux, and Windows" og manuel upload er "from a Mac with Xcode" (docs.expo.dev/submit/ios). **Brug `eas submit`.**

**Bagefter:** App Store Connect → appen → TestFlight → **1.2.0 (7)**. Giv kun **interne** testere adgang (opret evt. en intern gruppe selv i ASC). Send **ikke** til ekstern test eller Beta App Review (16 §7).

## Trin 11. Ryd op

- `.p12`, kodeord og `credentials.json`: gem dem et sikkert sted (adgangskode-manager), **ikke** i `C:\fci-build`, ikke i mail/chat. Backup-råd: [19](19-egen-signering.md) §2 spm. 3e og §4 trin F.
- Slet den app-specifikke adgangskode på account.apple.com, hvis du ikke skal bruge den igen (build B kan få en ny).
- Skriv til os: SHA, build-ID, certifikatets serienummer/udløb fra "Project Credentials Configuration", og om TestFlight viser 1.2.0 (7).

---

## Hvad er verificeret?

| Påstand | Status |
|---|---|
| pnpm-version 10.26.1 | **Verificeret** i `package.json` og `eas.json` |
| `preinstall`-scriptet bruger `sh` | **Verificeret** i `package.json`. At `script-shell` løser det på Windows: **ikke verificeret** |
| `app.json`-værdierne i trin 6 | **Verificeret** (commit `9223e3a`, `npx expo config`) |
| Spørgsmålstekster og menupunkter i trin 8–10 | **Verificeret** i `eas-cli` 27.11.0's kildekode (ikke kørt). `@latest` kan afvige |
| Push-spørgsmålet kommer kun med `expo-notifications` | **Verificeret** i `eas-cli` 27.11.0 |
| Test-save-sikringen stopper builden på Expos server med pladsholder-domænet | **Verificeret** i `testSaveBuildPolicy.js` (`EAS_BUILD_PROFILE` sættes på byggeserveren; lokalt sætter `eas-cli` den ikke, så `eas credentials` virker også før domænet er sat) |
| Expo Submit virker fra Windows; 10–15 min til TestFlight | **Verificeret**: docs.expo.dev/submit/ios |
| Node 24 er LTS | **Verificeret**: nodejs.org |
| Egen signering (Apple Distribution, CSR/.p12 på Windows, upload til EAS) | Se tabellen i [19](19-egen-signering.md) §8 |
| Uden Apple-login / med `--non-interactive`: ingen Apple-kald, ingen capability-sync, kun lokal validering; `--freeze-credentials` stopper ved mismatch | **Verificeret** i `eas-cli` 27.11.0 ([19 §9.2](19-egen-signering.md)) |
| "Team: None" ved certifikatet blokerer ikke builden | **Verificeret** i `eas-cli` 27.11.0 (19 §9.1); årsagen (upload via expo.dev) er en antagelse |
| `eas submit` bruger `EXPO_APPLE_APP_SPECIFIC_PASSWORD` frem for API-nøgle; `EXPO_APPLE_ID`/"Enter your Apple ID:"; ellers "Generate a new App Store Connect API Key?" | **Verificeret** i `eas-cli` 27.11.0 (`IosSubmitCommand.js`, `AppSpecificPasswordSource.js`, `SetUpAscApiKey.js`, `AscApiKeyUtils.js`) og docs.expo.dev/submit/ios |
| Transporter-appen er kun til macOS; en kommandolinje-udgave findes til Windows 11 | **Verificeret**: developer.apple.com (upload-builds), help.apple.com Transporter User Guide 1.22. Ikke afprøvet |
| Menunavne på account.apple.com og expo.dev, portalens profil-layout | **Ikke verificeret** |
| Git-downloadside, PowerShell-blokering, corepack i nye Node-versioner, menunavne på expo.dev, hvad `whoami` viser | **Ikke verificeret** |
| At trinene virker på din Windows-PC | **Ikke afprøvet** (vi har ingen Windows-maskine) |

## Tillæg 2026-12-04: lokale credentials til build A (ejerens valg A)

**Baggrund:** første build A-forsøg fejlede i "Prepare credentials": `macOS could not verify the PKCS#12 MAC`. Årsag: P12 lavet med OpenSSL 3-standard (AES-256/PBES2, MAC sha256), som macOS' `security import` ikke kan verificere. Ejeren har lavet `AS-Studio-macos.p12` i legacy-format (MAC sha1, pbeWithSHA1And3-KeyTripleDES-CBC); fingeraftryk `CCC484A72BAF7465C6F62C2EC057A2164CBC8A3F` og nøgle/certifikat-match verificeret af ejeren. Samme certifikat og nøgle; intet tilbagekaldt.

**Hvorfor lokalt:** at udskifte P12 i Expo kræver at fjerne det gamle certifikat; `eas credentials` → Remove spørger "Do you also want to revoke this Distribution Certificate on Apple Developer Portal?" med **standardsvar Ja** (verificeret i eas-cli 27.11.0, `RemoveDistributionCertificate.js` + `confirmAsync` initial true) og sletter også profilen i Expo. Lokale credentials rører hverken Expo eller Apple.

**Konfiguration:** `eas.json` → `staging-a` har `"credentialsSource": "local"`. eas-cli læser `credentials.json` i projektmappen `artifacts/club-empire` (absolutte stier tilladt, `read.js` `getAbsolutePath`). `credentials.json`, `*.p12`, `*.mobileprovision` er git-ignoreret (`git check-ignore` verificeret) og uploades ikke.

Skabelon (`artifacts\club-empire\credentials.json`, brug `/` i stierne):
```json
{
  "ios": {
    "provisioningProfilePath": "C:/Users/<BRUGER>/AppData/Local/AS-Studio-Signing/<PROFIL>.mobileprovision",
    "distributionCertificate": {
      "path": "C:/Users/<BRUGER>/AppData/Local/AS-Studio-Signing/AS-Studio-macos.p12",
      "password": "<P12-ADGANGSKODE>"
    }
  }
}
```
Slet `credentials.json` efter buildet. De gemte credentials i Expo (gammelt P12 + profil) forbliver urørte; oprydning der er en separat beslutning.

**Opdateret 2026-12-04 (eftermiddag):** Brug nu **[20-build-a-hjemme.md](20-build-a-hjemme.md)** (én side, trin A–H). Skabelonen ligger i repoet som `artifacts/club-empire/credentials.example.json` (kun pladsholdere; kopiér til `credentials.json`). Før builden: `node ..\..\scripts\check-local-signing.mjs` (eas-cli tjekker **ikke** P12-kodeord eller certifikat/profil-match med lokale credentials, verificeret i eas-cli 27.11.0). Med lokale credentials viser builden `✔ Using local iOS credentials (credentials.json)` og **ikke** tabellen "Project Credentials Configuration" fra trin 9. Upload: [21-testflight-upload.md](21-testflight-upload.md) (erstatter trin 10). iPhone-test: [22-iphone-testplan.md](22-iphone-testplan.md).
