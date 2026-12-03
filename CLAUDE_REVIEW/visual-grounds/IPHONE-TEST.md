# Test Visual Grounds på din iPhone (Expo Go) – enkel vejledning

**Kort svar:** Ja. Testen kører i **Expo Go** uden nyt build. Skia (2.14.0) er indbygget i Expo Go til SDK 58, og din rigtige app og dit gemte spil bliver ikke rørt.
Du skal bruge: din iPhone (iOS 16.4 eller nyere), Replit i en browser og 20–30 minutter.

## Trin for trin

1. **Hent Expo Go** fra App Store på iPhonen (gratis, udgiver "650 Industries"). Er den allerede installeret, så opdatér den. Den skal være en version til **SDK 58**.
2. **Lav et NYT, separat Repl** (ikke dit produktions-Repl). Vælg Replit → **Create Repl → Import from GitHub** → `sommerdk5/football-club-inc`. Kald det fx `fci-grounds-test`.
3. **Skift til test-branchen.** Åbn fanen **Shell** i det nye Repl og indsæt:
   ```sh
   git fetch origin claude/visual-grounds && git switch claude/visual-grounds && pnpm install --frozen-lockfile
   ```
   Vent til det er færdigt (et par minutter).
4. **Slå test-skærmen til (kun i dette Repl).** Åbn **Secrets** og tilføj `EXPO_PUBLIC_GROUNDS_SPIKE` med værdien `1`. Tilføj **ingen** andre secrets, og kopiér især ikke `DATABASE_URL` eller RevenueCat-nøgler fra produktion.
5. **Tryk Run.** Hvis Replit melder fejl fra API-/database-delen, så ignorér dem. Testen bruger dem ikke.
6. **Scan QR-koden.** Når Expo-visningen viser en QR-kode, så scan den med iPhonens **Kamera** og tryk på banneret "Åbn i Expo Go".
7. **Vent.** Første gang tager 1–2 minutter. Appen åbner direkte på **"Grounds V0 · Skia spike"**, så du skal ikke trykke dig frem.
8. **Test.** Nederst er der knapper. Gul betyder slået til. Gør dette for hver af **10min**, **1h**, **10h** og **100h**:
   - Træk langsomt rundt med én finger (pan) i ca. 10 sekunder.
   - Knib ind og ud med to fingre (pinch) i ca. 10 sekunder.
   - Aflæs den øverste linje i boksen øverst til venstre: `UI __ fps · worst __ ms · JS __ fps`. **Grøn** er fint, **gul** er middel og **rød** er dårligt.
9. **Stresstest.** Vælg **100h**, slå **Kampdag** til og vælg **600 fig.** Lad den stå i 5 minutter, og træk lidt ind imellem. Mærk på bagsiden: er telefonen kold, lun eller varm? Falder fps-tallet undervejs?
10. **Se efter fejl.** Det kan fx være manglende eller sorte bygninger, flimmer, hak, at appen lukker, eller en rød fejlskærm.
11. **Send tilbage.** Tag skærmbilleder: tænd/sluk-knap + lydstyrke op. Tag ét pr. tidspunkt (10min, 1h, 10h og 100h) og ét efter stresstesten. Send dem sammen med telefonmodel, iOS-version og et par ord om "glat / hakker" og varme.
12. **Når du er færdig:** Stop Repl'et. Expo Go kan blive på telefonen eller slettes. Det påvirker ikke din app.

## Hvad bliver ikke ændret

- **Din rigtige app** (App Store eller TestFlight) og **dit gemte spil**: Expo Go er en separat app med sit eget lager. iOS lader ikke apps læse hinandens data, så testen kan ikke se eller overskrive dit spil. Spiltilstandene i testen er faste testfiler.
- **Produktion:** Der sker intet publicering, intet build og intet merge. Testen kører fra dit nye Repl. Det nye Repl taler kun med sin egen dev-adresse, ikke med produktions-API'et.
- **Køb og reklamer:** Det er slået fra i Expo Go. Der kan ikke betales med rigtige penge.
- **Produktions-Repl'et** røres ikke. Opret ikke databaser og indsæt ikke secrets ud over flaget i trin 4.

## Hvis det ikke virker

- **"Project is incompatible with this version of Expo Go" / SDK-fejl:** Opdatér Expo Go i App Store og prøv igen.
- **Appen åbner på klubben i stedet for test-skærmen:** Tjek at secret'en hedder præcis `EXPO_PUBLIC_GROUNDS_SPIKE` = `1`. Tryk Stop og derefter Run. Ryst telefonen, vælg **Reload**, og prøv igen.
- **QR-koden åbner ikke noget:** Sørg for at Repl'et stadig kører, og scan igen. Hvis Replit ikke viser en QR-kode, så skriv i Shell: `cd artifacts/club-empire && npx expo start --tunnel` (svar "ja", hvis den vil installere `@expo/ngrok`; det er gratis), og scan den QR-kode, der står i Shell.
- **Rød fejlskærm, der nævner Skia eller "native module":** Tag et skærmbillede og send det. Det næste skridt ville så være en *development build*, som kræver et nyt build og din godkendelse. Det gør vi ikke nu.
- **Kun et visuelt kig (ikke ydelse):** Åbn Repl'ets web-forhåndsvisning i Safari på iPhonen, og tilføj `/dev/grounds-skia` til adressen. Det viser udseendet, men fps-tallene dér siger intet om appen.
