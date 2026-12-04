# 20 – Build A hjemme: én side fra `git pull` til build

> **KØR IKKE FØR EJERENS GODKENDELSE.** Denne side er klar til brug, men builden må først startes, når du selv har skrevet "godkendt build A" (04, Gate 1).

**Til:** ejeren. **Dato:** 2026-12-04. **Hvor:** din hjemme-PC (Windows), **Kommandoprompt** (ikke PowerShell). **Mappe:** `C:\fci-build` (fra [18](18-windows-build-guide.md) trin 4).
**Hvad sker der:** EAS bygger version **1.2.0 (7)** med **dine egne** filer (P12 + profil) fra din PC. Intet hos Apple eller i Expos gemte credentials bliver ændret.

**Du skal have klar:**
- `AS-Studio-macos.p12` (legacy-udgaven) og den App Store-profil (`.mobileprovision`), begge i `%LOCALAPPDATA%\AS-Studio-Signing`. Har du ikke profilen: hent den som i [19](19-egen-signering.md) §9.3 / afsnit E nedenfor.
- Kodeordet til P12-filen.

---

## A. Hent den godkendte kode

```
cd C:\fci-build
git checkout claude/release-candidate-1.2.0
git pull
git log -1 --oneline
git status
```
**Du skal se:** `git log` viser den SHA, der står i godkendelsen. `git status`: "nothing to commit, working tree clean".
**STOP**, hvis SHA'en er en anden, eller hvis `git status` viser ændrede filer.

## B. Tjek version og profil (kun kigge)

```
cd C:\fci-build\artifacts\club-empire
findstr /C:"\"version\"" /C:"buildNumber" /C:"bundleIdentifier" app.json
findstr /C:"credentialsSource" /C:"EXPO_PUBLIC_DOMAIN" eas.json
dir "%LOCALAPPDATA%\AS-Studio-Signing"
echo %LOCALAPPDATA%
```
**Du skal se:** `"version": "1.2.0"`, `"buildNumber": "7"`, `"bundleIdentifier": "dk.asstudio.footballclubinc"`, `"credentialsSource": "local"`, `"EXPO_PUBLIC_DOMAIN": "fci-staging.replit.app"`. I mappen: `AS-Studio-macos.p12` og din `.mobileprovision`. Skriv profilens filnavn ned.
**STOP** ved anden version/build-nummer/domæne.

## C. Lav `credentials.json` ud fra skabelonen

```
copy credentials.example.json credentials.json
notepad credentials.json
```
Ret de **tre** felter i Notesblok (skabelonen har kun pladsholdere i `<...>`):

| Felt | Skriv |
|---|---|
| `provisioningProfilePath` | Stien fra `echo %LOCALAPPDATA%` + `/AS-Studio-Signing/` + profilens filnavn. **Brug `/` i stedet for `\`**, fx `C:/Users/kim/AppData/Local/AS-Studio-Signing/FCI_AppStore.mobileprovision` |
| `distributionCertificate.path` | Samme mappe + `AS-Studio-macos.p12` (med `/`) |
| `password` | P12-kodeordet. Indeholder det `"` eller `\`, skriv `\"` eller `\\` |

Gem (Ctrl+S, kodning "UTF-8", ikke "UTF-8 med BOM") og luk Notesblok.

## D. Tjek, at intet hemmeligt kan komme i git, og at filerne passer sammen

```
git check-ignore -v credentials.json
git status --porcelain
node ..\..\scripts\check-local-signing.mjs
```
**Du skal se:**
- `check-ignore` skriver en linje med `.gitignore` og `credentials.json` (filen er ignoreret).
- `git status --porcelain` skriver **ingenting**.
- Tjekket slutter med **`RESULTAT: alt OK`**. Det tjekker uden netværk: kodeordet, at P12 er i det macOS-venlige format (MAC sha1 + 3DES), fingeraftryk `CCC484A72BAF7465C6F62C2EC057A2164CBC8A3F`, at nøglen passer, at profilen er App Store-type til `dk.asstudio.footballclubinc` / `RHZ89SUV46`, ikke udløbet og lavet til **samme** certifikat.

**STOP** ved enhver `FEJL`-linje. Vigtigt: EAS selv tjekker **ikke** kodeord eller certifikat/profil-match med lokale credentials (verificeret i eas-cli 27.11.0). En fejl ville først vise sig på Expos Mac efter upload.

## E. (Kun hvis profilen mangler) Hent profilen hos Apple

developer.apple.com → **Account** → **Certificates, IDs & Profiles** → **Profiles** → klik på App Store-profilen for `dk.asstudio.footballclubinc` → tjek **Type: App Store**, **Status: Active**, **Certificates:** dit Apple Distribution-certifikat (udløb ca. 3. dec. 2027), udløbsdato → **Download**. Flyt filen til `%LOCALAPPDATA%\AS-Studio-Signing`. Klik **aldrig** Edit, Generate, Revoke eller Delete. *(Menunavne: antagelse; se 19 §9.3.)* Tjek bagefter med trin D. Alternativ: expo.dev → projektets Credentials → iOS → profilen; om der er en download-knap, er **ikke verificeret**.

## F. Start builden

```
npx eas-cli@latest whoami
set EXPO_APPLE_TEAM_ID=RHZ89SUV46
npx eas-cli@latest build --platform ios --profile staging-a --non-interactive --freeze-credentials
```
- `whoami` skal vise din Expo-bruger (med adgang til `kimsommers-team`). Ellers: `npx eas-cli@latest login` (18 trin 7).
- `EXPO_APPLE_TEAM_ID` er ufarlig her. Med lokale credentials bruger build-forløbet den ikke (verificeret i kildekoden). Den står der for en sikkerheds skyld.

**Forventet tekst** (eas-cli 27.11.0; `@latest` kan afvige lidt):

| EAS viser | Betyder |
|---|---|
| (gul) `… is missing ios.infoPlist.ITSAppUsesNonExemptEncryption boolean. Manual configuration is required in App Store Connect …` | Forventet (dit valg B). Du svarer på eksportkontrol i App Store Connect ([21](21-testflight-upload.md)) |
| **`✔ Using local iOS credentials (credentials.json)`** | Rigtigt: dine filer bruges |
| `Compressing project files and uploading to EAS Build` + link til expo.dev | Builden er startet. Følg linket |

Der kommer **ikke** en tabel "Project Credentials Configuration" eller "All credentials are ready…" (det er kun ved credentials gemt i Expo). Det er normalt.

**Når builden er færdig:** status **Finished** på expo.dev, og siden viser **1.2.0 (7)**. Skriv **build-ID'et** ned (fra linket). Upload: [21](21-testflight-upload.md).

## G. STOP-regler (Ctrl+C og skriv til os)

1. **Kør aldrig `eas credentials`** og vælg aldrig "Remove …". Dens spørgsmål "Do you also want to revoke this Distribution Certificate on Apple Developer Portal?" har **Ja** som standard (verificeret).
2. **Fjern aldrig `--freeze-credentials` eller `--non-interactive`.**
3. Ethvert spørgsmål om at **generere, genbruge, tilbagekalde (revoke)** eller logge ind hos Apple ("Apple ID:", "Generate a new …", "Select certificates to revoke", "Reuse this …").
4. En anden version end **1.2.0**, et andet build-nummer end **7**, et andet projekt/konto end `kimsommers-team/football-club-inc` eller et andet bundle-id.
5. `Using remote iOS credentials (Expo server)` i stedet for "local": så er `eas.json` ikke den forventede.
6. `credentials.json does not exist …` / `… contain a valid JSON` / `Credentials are not defined …`: gå tilbage til C og D.
7. Builden fejler på expo.dev (fx "Prepare credentials"): prøv **ikke** igen og hæv **ikke** build-nummeret. Send linket.
8. Brug ikke `--auto-submit`, `--clear-cache` eller andre ekstra flag.

## H. Ryd op (lige efter builden er startet eller fejlet)

```
cd C:\fci-build\artifacts\club-empire
del credentials.json
git status
```
`git status` skal være "clean". P12, profil og kodeord bliver i `%LOCALAPPDATA%\AS-Studio-Signing` og din adgangskode-manager, aldrig i `C:\fci-build`, mail eller chat.

---

## Gennemført test / Antagelse / Anbefaling

**Gennemført test (her, Linux, eas-cli 27.11.0 fra npm, ingen netværkskald til Expo/Apple):**
- Skabelonen `credentials.example.json` består eas-clis egen skemakontrol. eas-cli læser **kun** `credentials.json` (med kun skabelonen: "credentials.json does not exist in the project root directory").
- Udfyldt skabelon med en syntetisk legacy-P12 (lavet med `-certpbe PBE-SHA1-3DES -keypbe PBE-SHA1-3DES -macalg sha1 -iter 2048`) og en syntetisk CMS-signeret App Store-profil: eas-clis byggekode (`IosCredentialsProvider.getLocalAsync`) accepterer den; logtekst `✔ Using local iOS credentials (credentials.json)`.
- Samme kode accepterer **også** forkert kodeord, forkert certifikat og forkert bundle-id (derfor trin D). En Ad Hoc-profil afvises.
- `C:/Users/.../AS-Studio-Signing/...` er en absolut sti for eas-cli på Windows (`path.win32.isAbsolute`), så den bruges direkte.
- BOM, enkelte `\` i stier og et ikke-escapet `"` i kodeordet giver "must … contain a valid JSON".
- `scripts/check-local-signing.mjs` afprøvet med 7 scenarier (ok, forkert kodeord, OpenSSL 3-standard-P12, forkert certifikat, forkert bundle, Ad Hoc, pladsholdere/BOM): fanger alle fejl.
- `credentials.json`, `*.p12`, `*.mobileprovision`, `.env*` m.fl. er git-ignoreret og udelades også af eas-clis upload-kopi (eas-clis `Ignore`-klasse afprøvet). `credentials.example.json` er ikke ignoreret.

**Antagelse (ikke afprøvet):**
- At Notesblok, `copy`, Git for Windows' `openssl` og `node` virker som beskrevet på din PC (vi har ingen Windows-maskine).
- At macOS på Expos byggeserver accepterer din legacy-P12 (format tjekket; selve `security import` kan ikke køres her).
- At din rigtige profil indeholder certifikatet med fingeraftryk `CCC484A7…` (trin D tjekker det).

**Anbefaling:** Følg A → H i rækkefølge. Spring aldrig trin D over.
