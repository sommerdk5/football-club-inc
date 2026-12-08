# 42 – Røgtest af build 10 i TestFlight (ca. 10 min, kun P1)

**Til:** ejeren. **Hvornår:** efter [41](41-produktion-build10-hjemme.md) trin 6 og **før** build 10 vælges i App Store Connect ([40](40-produktionspakke.md) trin G/H).
**Forudsætter:** trin A (politik og supportside udgivet), B (migrationer verificeret) og C1 (ny server deployet) i 40. Uden C1 kan Shop stå som "paused" eller deaktiveret, fordi build 10 taler med **produktionsserveren**.
**Regler:** **ingen køb** (heller ikke sandbox-køb), slet **ikke** appen, og tryk ikke "Reset club".

## Hvad er anderledes i TestFlight (forventet)

- TestFlight kører altid i Apples **sandbox**. Butikken hedder derfor **"Apple Sandbox"**, og bekræft-knappen ville hedde "Confirm test purchase". Det er korrekt og det samme, som App Review ser.
- **Live-annoncer vises ikke i TestFlight.** Appen viser kun live-annoncer, når buildet har `EXPO_PUBLIC_ADMOB_LIVE_ADS=true` **og** StoreKit-miljøet er `production` (App Store-installation). I TestFlight får du Googles **testannoncer** ("Test Ad") (`components/adPolicy.ts`, `liveAdsApproved`).
- Linjen "Test ads only. No live ads are enabled in this build." **må ikke** stå i Shop. Den er skjult i produktionsbuilds (`showTestAdsNotice`).
- Settings har **ingen** "Load test save".

## Tjekliste

| # | Hvad du gør | OK når | ☐ |
|---|---|---|---|
| 1 | TestFlight → Football Club Inc → **2.0.0 (10)** → Installér **oven på** 2.0.0 (9). Åbn appen | Den starter uden crash. Under ikonet står **"FC Inc."** | ☐ |
| 2 | Kig på din klub | **Samme klub** som på dine screenshots fra 41 trin 0: navn, division, spillere og kasse ≈ (+ evt. offline-indtjening, højst 2 timer). `MATCHDAY n` er det samme eller højere | ☐ |
| 3 | Tandhjul → Settings | Support-kortet viser "Contact Support" og **"Version 2.0.0 (build 10)"**. Der er **ingen** "Load test save" | ☐ |
| 4 | Settings → **Privacy policy** | Safari åbner **`https://as-studio.dk/footballclubinc/privacy.html`** med den udgivne tekst (ingen "Draft", rigtig "Last updated"-dato) | ☐ |
| 5 | Settings → **Contact Support** | Mail-appen åbner med modtager **kontakt@as-studio.dk**, emne **"Football Club Inc. – Support"** og én linje **"App version 2.0.0 (10)"**, som kan rettes. **Send ikke** (eller send en test til dig selv, hvis du vil se, at postkassen modtager) | ☐ |
| 6 | Tryk på kassebeløbet → Shop | Butikken indlæser. Den står som **"Apple Sandbox"**, og pakkerne viser **priser i kr.** fra App Store (9 / 19 / 39 / 79 / 179 kr., Remove optional ads 39 kr.) og "≈ N min of passive income". Knapperne hedder "Review", ikke "Paused". **Tryk ikke "Review"** | ☐ |
| 7 | Shop: kortet "Remove optional ads" | Knappen "Restore purchases" findes (tryk ikke). Linjen "Test ads only…" står **ikke** nogen steder | ☐ |
| 8 | Shop: kortet "Sponsor message" | Kortet vises. Ser du en annonce (fx efter at have trykket på sponsorbeskeden), er den mærket **"Test Ad"**. Det er forventet i TestFlight | ☐ |
| 9 | Spil 2–3 minutter, og skift mellem alle fem faner | Ingen crash. HUD og faner som i TF-B | ☐ |
| 10 | Luk appen (baggrund) i 2 min, og åbn igen | Samme klub og samme `MATCHDAY n` (ingen kampe spillet offline) | ☐ |

**Resultat:** ☐ ejeren: alle 10 OK = **GO** til trin G/H. Ét "ikke OK" = **NO-GO**: send nummer, skærmbillede og klokkeslæt til os. Vælg ikke build 10 i App Store Connect.

**Hvis punkt 6 fejler** ("Paused", ingen priser eller "unavailable"): typisk er serveren ikke deployet/migreret (trin B/C1), eller IAP-produkterne er ikke "Ready to Submit" i App Store Connect. **STOP**, og skriv til os med skærmbilledet.

**STOP – kræver ejerens særskilte godkendelse** ("røgtest build 10 OK") før build 10 bruges i App Store Connect.

---

## Gennemført / antagelse

- **Verificeret i koden @ `1bbaaff`:** live-annoncer kræver StoreKit `production` (`adPolicy.ts` `liveAdsApproved`). "Test ads only"-linjen er skjult, når `EXPO_PUBLIC_ADMOB_LIVE_ADS=true` og domænet er produktion (`SponsorMessage.tsx`, `showTestAdsNotice`). Butiksnavnet er "Apple Sandbox" i sandbox (`CashShop.tsx`). Support-mailto har emne + én versionslinje (`supportContact.js`). Privatlivs-URL'en er `game/contracts/privacy.ts`.
- **Ikke testet:** build 10 findes ikke endnu. Intet her er afprøvet på en enhed.
- **Antagelse:** at sandbox-priserne i TestFlight vises i kr. med de priser, du har sat i App Store Connect (afhænger af din TestFlight-kontos land).
