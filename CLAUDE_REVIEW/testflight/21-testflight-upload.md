# 21 – Upload af build A til TestFlight (kun intern test)

> **KØR IKKE FØR EJERENS GODKENDELSE** ("godkendt upload build A"). Forudsætning: build A er **Finished** på expo.dev med **1.2.0 (7)** ([20](20-build-a-hjemme.md) trin F).

**Til:** ejeren. **Dato:** 2026-12-04. Erstatter [18](18-windows-build-guide.md) trin 10 (som blev skrevet, før din App Store Connect API-nøgle lå i Expo).

## 1. Kort fortalt

- `eas submit` bruger den API-nøgle, der allerede ligger i Expo (Key ID **65X6PGAJ46**, rolle Developer). Selve uploaden til Apple sker fra Expos servere.
- Vi slår EAS' "automatiske TestFlight-opsætning" **fra**. Den ville ellers oprette en intern gruppe i App Store Connect og tilføje alle admins.
- Bagefter klarer du det sidste i App Store Connect: svar på eksportkontrol (dit valg B) og giv **kun interne** testere adgang.

## 2. Kommandoen (ny Kommandoprompt)

Åbn en **ny** Kommandoprompt (så `EXPO_APPLE_TEAM_ID` fra builden **ikke** er sat):
```
cd C:\fci-build\artifacts\club-empire
npx eas-cli@latest submit --platform ios --profile staging-a --id <BUILD-ID> --non-interactive --no-auto-testflight-setup
```
- `--id <BUILD-ID>`: præcis build 7 (fra expo.dev). Brug **ikke** `--latest` (den tager den nyeste iOS-build, uanset profil).
- `--profile staging-a`: giver `ascAppId: 6840331126` (din eksisterende app). EAS laver ingen ny app.
- `--non-interactive`: ingen spørgsmål. Mangler noget, stopper EAS i stedet for at oprette en ny nøgle.
- `--no-auto-testflight-setup`: ingen ændringer af TestFlight-grupper.
- Sæt **ikke** `EXPO_APPLE_APP_SPECIFIC_PASSWORD` (så ville EAS bruge den i stedet for nøglen).

**Forventet tekst** (eas-cli 27.11.0):

| EAS viser | Betyder |
|---|---|
| `Looking up credentials configuration for dk.asstudio.footballclubinc...` | Ok |
| `✔ App Store Connect API Key already set up.` og `Using Api Key ID: 65X6PGAJ46 (…)` | Nøglen er knyttet til appen til uploads. Ok |
| Oversigt med "ASC App ID 6840331126", "Build" og "App Store Connect API Key", derefter en ventetid | Upload kører hos Expo. Luk ikke vinduet |
| `Your binary has been successfully uploaded to App Store Connect!` … "usually takes about 5-10 minutes" | Færdig. Apple behandler builden |

## 3. STOP-regler

| Hvis du ser | Gør |
|---|---|
| `App Store Connect API Keys cannot be set up in --non-interactive mode.` | Nøglen er ikke knyttet til appen til uploads. **STOP**, se §5 A |
| "Generate a new App Store Connect API Key?", "[Add a new key]", "Select role for the generated API key", Apple-login | **Ctrl+C.** Det ville lave en ny nøgle hos Apple |
| Et andet ASC App ID end 6840331126, et andet bundle-id, en anden version/build end 1.2.0 (7) | **Ctrl+C** |
| Uploaden fejler på expo.dev med fx "forbidden", "not authorized", "insufficient permissions", "role" | Developer-rollen rækker ikke. **STOP**, se §5 B. Prøv ikke igen med andre flag |
| "The bundle version must be higher than the previously uploaded version" | **STOP.** Build 7 er allerede brugt. Byg ikke igen selv |
| Alt andet uventet | Send os teksten (den indeholder ingen hemmeligheder) |

## 4. I App Store Connect bagefter

1. **Vent på behandling:** appstoreconnect.apple.com → **Apps** → Football Club Inc → **TestFlight**. Build **1.2.0 (7)** viser "Processing" og derefter et advarselsmærke om eksportkontrol (typisk "Missing Compliance"). Apple sender en mail, når den er behandlet (ofte 5–15 min).
2. **Eksportkontrol (dit valg B, kun din beslutning):** klik på builden → **Manage** ved eksportkontrol. Appen bruger kun den kryptering, der er indbygget i iOS (HTTPS til serveren og Apples køb), og ingen egen eller tredjeparts-kryptering. Vælg det svar, der svarer til det (på Apples spørgsmål om krypteringsalgoritmer typisk **"None of the algorithms mentioned above"**). Gem. *(Spørgsmålenes præcise ordlyd er en antagelse; læs dem, og svar efter din egen vurdering. Svaret skal gives for hver ny build, fordi `ITSAppUsesNonExemptEncryption` ikke er sat i appen.)*
3. **Kun intern test:** TestFlight → **Internal Testing**. Har du allerede en intern gruppe, så tilføj build 7 til den. Ellers opret selv én intern gruppe (fx "FCI intern") med **dig selv** (og evt. andre fra dit team). Det er en lille ændring, som du laver bevidst.
4. **Ikke:** ingen **External Testing**-gruppe, ingen offentlig link, **intet "Submit for Review"** (hverken Beta App Review eller App Store). Rør ikke App Store-fanen for version 1.2.0.
5. **Installér på iPhone:** hent **TestFlight**-appen fra App Store, log ind med det Apple-ID, der er intern tester, accepter invitationen (mail eller direkte i TestFlight) → **Football Club Inc** → **1.2.0 (7)** → **Installér**. Er din rigtige 1.1.0 installeret, bliver den **erstattet, og dine data bevares** (læs [22](22-iphone-testplan.md) P0-1 om backup **før** du trykker Installér).

## 5. Hvis nøglen ikke virker (ejerens beslutning)

**A. Nøglen ligger i Expo, men er ikke knyttet til appen til uploads.**
Kør samme kommando **uden** `--non-interactive` (behold `--no-auto-testflight-setup`). EAS spørger "Select the App Store Connect Api Key to use for your project:" → vælg **[Choose an existing key]** → vælg nøglen med Key ID **65X6PGAJ46**. EAS skriver "App Store Connect API Key assigned to …". Det ændrer kun en tilknytning i Expo, intet hos Apple. Vælg **aldrig** "[Add a new key]".

**B. Developer-rollen må ikke uploade.**
- **B1 (ingen ændring i dit Apple-team):** app-specifik adgangskode som i [18](18-windows-build-guide.md) trin 10, mulighed 1 (`set EXPO_APPLE_ID=…` og `set EXPO_APPLE_APP_SPECIFIC_PASSWORD=…` i et nyt vindue).
- **B2 (varig løsning):** lav en ny team-nøgle med rollen **App Manager** i App Store Connect (Users and Access → Integrations → App Store Connect API → Team Keys → +), hent `.p8` (kan kun hentes én gang), læg den i Expo og knyt den til appen (EAS submit vil spørge interaktivt, eller expo.dev → Credentials). Tilbagekald derefter Developer-nøglen 65X6PGAJ46 i App Store Connect, så der kun er én aktiv nøgle. Gem `.p8` i `%LOCALAPPDATA%\AS-Studio-Signing` (git-ignoreret, `*.p8`), aldrig i repoet.

---

## Gennemført test / Antagelse / Anbefaling

**Gennemført test (læst i eas-cli 27.11.0-kildekoden; intet kørt mod Expo/Apple):**
- Uden `EXPO_APPLE_APP_SPECIFIC_PASSWORD` og uden `ascApiKeyPath` i `eas.json` henter `eas submit` nøglen fra Expo (`AscApiKeySource.credentialsService`). Er en nøgle knyttet til appen til uploads: "App Store Connect API Key already set up." og upload uden spørgsmål. Er den ikke: med `--non-interactive` stop med "App Store Connect API Keys cannot be set up in --non-interactive mode."; interaktivt kan du vælge en eksisterende nøgle uden Apple-login (`SetUpAscApiKey.js`, `AssignAscApiKey.js`).
- Klienten sender kun nøglens ID til Expo; Team ID bruges ikke i denne vej. `EXPO_APPLE_TEAM_ID` bruges i submit **kun** af den automatiske TestFlight-opsætning (`ensureTestFlightSetup.js`), som vi slår fra.
- Automatisk TestFlight-opsætning (standard **til**): logger ind med nøglen, opretter en intern gruppe "Team (Expo)" hvis den mangler og tilføjer admins (`ensureTestFlightGroup.js`). `--no-auto-testflight-setup` springer det helt over.
- `--groups` og `--what-to-test` sendes kun, hvis du angiver dem. Vi angiver dem ikke.

**Antagelse:**
- At nøglen 65X6PGAJ46 allerede er knyttet til appen **til uploads**. Indicium: Team ID-spørgsmålet ved første build kom fra `tryAuthenticateAppStoreWithEasAscApiKeyAsync`, som netop slår "nøglen til app-uploads" op (04, tillæg). Bekræft på expo.dev → Credentials → iOS (menunavne ikke verificeret), eller se teksten i §2.
- **At rollen Developer må uploade builds: ikke verificeret.** Apples rolle-tabel kunne ikke læses herfra.
- At Expos server ikke behøver Team ID for en nøgle uden team.
- App Store Connects menunavne og eksportkontrol-spørgsmålenes ordlyd.

**Anbefaling:** Kør §2 præcis som skrevet. Ved "cannot be set up in --non-interactive mode" → §5 A. Ved rettighedsfejl → §5 B1 (mindst indgribende), og beslut B2 senere.
