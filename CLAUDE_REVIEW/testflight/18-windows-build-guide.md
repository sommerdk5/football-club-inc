# 18 – Byg build 7 (1.2.0, build A) fra din Windows-PC – trin for trin

**Til:** ejeren. **Dato:** 2026-12-03. **Branch:** `claude/release-candidate-1.2.0`.
**Status:** vejledning. Intet af det her er kørt af os. Vi har **ikke** kunnet afprøve trinene på en Windows-PC. Alt, der ikke er tjekket, er markeret **(ikke verificeret)**.
**Baggrund:** [16-expo-eas-forbindelse.md](16-expo-eas-forbindelse.md) (især §10 om certifikatet) og **[19-egen-signering.md](19-egen-signering.md)**: dit eget "Apple Distribution"-certifikat og `.p12`, fordi nøglerne til de tre eksisterende certifikater ligger hos Replit.

> ### STOP-regler (læs først)
> Tryk **Ctrl+C** og skriv til os, hvis noget af dette sker:
> 1. EAS vil **lave et nyt certifikat** ("Generate a new Apple Distribution Certificate?"), og du har **ingen .p12-fil**. (Svar altid **No**. Din egen `.p12` laves efter [19](19-egen-signering.md) §4.)
> 2. EAS skriver **"Maximum number of Distribution Certificates"** eller viser **"Select certificates to revoke"**. Vælg **intet**.
> 3. Du ser ordet **revoke**, **delete** eller **remove** i et valg. Vælg det **aldrig**.
> 4. EAS spørger **"Which account should own this project?"**, eller nævner en anden konto end `kimsommers-team` eller et andet projekt end `football-club-inc`.
> 5. Bundle-id er noget andet end `dk.asstudio.footballclubinc`, eller version/build er ikke `1.2.0` / `7`.
> 6. `eas.json` indeholder stadig `SET-STAGING-DOMAIN.invalid`.
> 7. Noget beder dig ændre filer, køre `eas init`, bruge `--non-interactive`, `--auto-submit` eller `--force`.
>
> Du må **aldrig** tilbagekalde (revoke) eller slette certifikater, profiler eller nøgler, hverken på developer.apple.com, expo.dev eller i `eas credentials`.

---

## Før du starter (tjekliste)

| Hvad | Hvorfor |
|---|---|
| Du har sagt "godkendt build A" (04 Gate 1) | Vi bygger kun efter godkendelse |
| Staging-serveren kører, og dens domæne er lagt ind i `eas.json` af os (17) | Ellers fejler builden på Expos server med vilje (test-save-sikringen) og bruger en af dine 15 builds |
| Du har en `.p12` med din egen nøgle, og den er sat op i `kimsommers-team` ([19](19-egen-signering.md) §4 trin C–G) – eller du ved, hvor en eksisterende nøgle ligger (16 §10.3–10.4) | Ellers kan du ikke bygge uden at EAS vil lave et nyt certifikat |
| Din iPhone (til Apples tofaktorkode) ligger ved siden af dig | Apple beder om en kode |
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

## Trin 8. Find certifikatet – **kun kigge** (før builden)

Formål: se, om `kimsommers-team` allerede har et af dine 3 certifikater (16 §10.4).

**8a. På hjemmesiden (sikrest):**
1. expo.dev → skift til `kimsommers-team` (øverst til venstre) → **Settings → Credentials** → iOS. Skriv **Serial number / Cert ID / udløbsdato** ned for hvert distributionscertifikat.
2. Gør det samme for **dine andre Expo-konti** (din personlige konto og evt. den konto, Replit Launch bruger).
3. Sammenlign med developer.apple.com → Certificates (udløb 17., 18. og 28. nov. 2027). Klik **aldrig** "Revoke".
*(Menunavne på expo.dev er ikke verificeret; expo.dev kunne ikke åbnes herfra.)*

**8b. I kommandolinjen (valgfrit):**
```
cd C:\fci-build\artifacts\club-empire
npx eas-cli@latest credentials -p ios
```
Hvad der sker, og hvad du svarer:

| EAS viser | Du gør |
|---|---|
| "Which build profile do you want to configure?" (kan mangle) | Vælg `staging-a` |
| "Do you want to log in to your Apple account?" | **No** er nok til at kigge. (Yes giver også et ✅ "Currently valid on Apple's servers" ved certifikaterne, men kræver Apple-login.) |
| En oversigt over projektets credentials | Forventet: tom / intet sat op. Det er ok |
| "What do you want to do?" | Se tabellen nedenfor |

**Sikre menupunkter (kun at kigge):**
- **"Build Credentials: Manage everything needed to build your project"** → **"Distribution Certificate: Use an existing one for your project"**: viser listen over certifikater i `kimsommers-team` (med Serial number, Cert ID, udløb, "Used by"), eller beskeden om, at der ingen er. **Se listen, og tryk så Ctrl+C. Vælg intet** (et valg kobler certifikatet til projektet og går videre til profil-opsætning).
- **"Go back"** og **"Exit"**.

**Aldrig vælg:**
- "All: Set up all the required credentials to build your project" (kan forsøge at lave et nyt certifikat)
- "Distribution Certificate: Add a new one to your account"
- "Distribution Certificate: Delete one from your account"
- "Provisioning Profile: Delete one from your project"
- Alt under "Push Notifications" (fx "Add a new push key", "Remove a push key from your account")
- Alt under "App Store Connect: Manage your API Key" (fx "Delete an API Key")
- "credentials.json: … Upload credentials from credentials.json to EAS" (kun efter aftale med os)

*(Menunavnene er fra `eas-cli` 27.11.0's kildekode. `@latest` kan være nyere og have lidt andre tekster.)*

**Resultat → næste skridt (16 §10.4):**
- Certifikatet står i `kimsommers-team` → gå til trin 9.
- Det står i en anden Expo-konto, eller du har en `.p12`-fil → skriv til os først. Vi hjælper med at hente `.p12`-filen (16 §10.5 A). Læg filen **uden for** `C:\fci-build`, fx `C:\Users\<dig>\Documents\fci-cert\`.
- Du finder det ikke (dit tilfælde: nøglerne ligger hos Replit) → byg ikke endnu. Følg **[19](19-egen-signering.md)**: lav dit eget Apple Distribution-certifikat og sæt det op i `kimsommers-team` (19 §4 trin G). Gå derefter til trin 9.

## Trin 9. Byg build A (kun efter "godkendt build A")

```
cd C:\fci-build\artifacts\club-empire
git status
npx eas-cli@latest build --platform ios --profile staging-a
```
(`--platform ios` er det samme som `-p ios`.) `git status` skal være "clean" først.

Spørgsmål, du kan få, og svaret (fra `eas-cli` 27.11.0's kildekode; rækkefølge og tekst kan variere):

| EAS spørger / viser | Svar |
|---|---|
| "Do you want to log in to your Apple account?" | **Yes** |
| "Apple ID:" / kodeord / tofaktorkode | Dit Apple Developer-login og koden fra din iPhone |
| Valg af Apple-team (hvis du har flere) | Det team, appen `dk.asstudio.footballclubinc` ligger i |
| "Reuse this distribution certificate?" + Serial number / Cert ID / Expires | **Yes**, hvis det er **dit eget** certifikat fra 19 (din udløbsdato) eller en af dine 3 (17/18/28 nov. 2027). Er du i tvivl: Ctrl+C |
| "Select the iOS distribution certificate to use for code signing:" | **"[Choose another existing certificate] (Recommended)"** – aldrig "[Add a new certificate]" |
| "Generate a new Apple Distribution Certificate?" (standard er Yes!) | Har du en `.p12` (fx fra 19): skriv **n** (No) → "Path to P12 file:" (fuld sti til filen) → "P12 password:" → "Apple Team ID:" (10 tegn, fra developer.apple.com → Membership). **Ingen `.p12`: Ctrl+C (STOP).** Yes ville lave typen "iOS Distribution", som du har 3 af (19 §2) |
| "Maximum number of Distribution Certificates…" / "Select certificates to revoke." | **Ctrl+C (STOP).** Vælg intet |
| "Generate a new Apple Provisioning Profile?" | **Yes** (laver en ny profil kun for denne app; påvirker ikke andre apps, 16 §10.5) |
| "Would you like to reuse the original profile?" | **Yes**, hvis profilen er den, EAS lavede for dig i 19 trin G (navn `*[expo] dk.asstudio.footballclubinc AppStore …`). Kommer spørgsmålet, **før** du har gjort 19 trin G: STOP |
| "Would you like to set up Push Notifications for your project?" | **No** (kommer normalt ikke, da appen ikke har push) |
| "Which account should own this project?" | **STOP** (skal ikke komme) |

**Du skal se bagefter** *(ikke verificeret ord for ord)*: "Compressing project files and uploading to EAS Build", et link til builden på expo.dev, og at builden står i kø/bygger. Det kan tage fra 15 minutter til flere timer på gratis-planen. Du kan følge den på linket. Lukker du vinduet, fortsætter builden normalt på Expos server *(ikke verificeret)*.

**Når builden er færdig:** status "Finished" på expo.dev. Skriv build-ID'et ned.
**Hvis builden fejler:** brug **ikke** et nyt build-nummer og prøv ikke igen selv. Send os linket til builden. (Fejler den **før** upload til Apple, er build-nummer 7 ikke brugt hos Apple; vi vurderer det.)

## Trin 10. Upload til TestFlight (kun efter godkendelse)

```
cd C:\fci-build\artifacts\club-empire
npx eas-cli@latest submit --platform ios --profile staging-a --latest
```
- `eas.json` har allerede `ascAppId: "6840331126"` (din eksisterende app), så den rigtige app bruges.
- Expo: "Expo Submit works on macOS, Linux, and Windows, so you don't need a Mac to ship iOS builds", og den spørger om dit Apple-ID første gang ([docs.expo.dev/submit/ios](https://docs.expo.dev/submit/ios/)).
- **Beslutning til dig:** Uden ekstra opsætning vil `eas submit` bruge en **App Store Connect API-nøgle** gemt hos Expo. Har `kimsommers-team` ingen, tilbyder den at **lave en ny** i din Apple-konto (verificeret i `eas-cli` 27.11.0: standardkilden er "credentialsService"). En API-nøgle er en ny adgang til App Store Connect. Den påvirker **ikke** certifikater eller andre apps, men det er dit valg.
  - **Mulighed 1:** Sig ja til at lave nøglen. Enklest.
  - **Mulighed 2 (ingen ny nøgle):** Lav en "app-specifik adgangskode" på account.apple.com, og sæt den før kommandoen: `set EXPO_APPLE_APP_SPECIFIC_PASSWORD=abcd-efgh-ijkl-mnop` (formatet `xxxx-xxxx-xxxx-xxxx` er krævet; verificeret i `eas-cli`). Hvordan resten af dialogen ser ud, er **ikke verificeret**.
  - **Manuel upload** uden `eas submit` kræver Apples Transporter-app, som så vidt vi ved kun findes til Mac (**ikke verificeret**). Fra Windows er `eas submit` derfor vejen.
- **Du skal se:** at upload lykkes. "The build appears in TestFlight after processing (usually 10-15 minutes)" (samme kilde).
- Bagefter: App Store Connect → appen → TestFlight → **1.2.0 (7)**. Giv kun **interne** testere adgang. Send **ikke** til ekstern test eller Beta App Review (16 §7).

## Trin 11. Ryd op

- Har du en `.p12`-fil eller `credentials.json` liggende: gem den et sikkert sted (fx en adgangskode-manager), **ikke** i `C:\fci-build`, ikke i mail/chat. `.gitignore` udelukker dem, men læg dem alligevel udenfor. Backup-råd: [19](19-egen-signering.md) §2 spm. 3e og §4 trin F.
- Stod der "Synced capabilities: Enabled …" eller "Disabled …" under builden (ikke "No updates"), så skriv det til os (19 §5 regel 7).
- Skriv til os: SHA, build-ID, hvilket certifikat (udløbsdato) der blev brugt, og om TestFlight viser 1.2.0 (7).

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
| Git-downloadside, PowerShell-blokering, corepack i nye Node-versioner, Transporter kun på Mac, menunavne på expo.dev, hvad `whoami` viser | **Ikke verificeret** |
| At trinene virker på din Windows-PC | **Ikke afprøvet** (vi har ingen Windows-maskine) |
