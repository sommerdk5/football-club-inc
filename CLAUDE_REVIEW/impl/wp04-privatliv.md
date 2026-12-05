# WP04 – privatlivsnoter (MASTER-del-A §2.4)

Dato: 5.12.2026. Gren `claude/wp04-flags-config`. Kun kode i repoet; intet eksternt ændret.

## A-TEK-30 Privatlivspolitik i appen

- Kode: `game/contracts/privacy.ts` → `PRIVACY_POLICY_URL = https://as-studio.dk/footballclubinc/privacy.html`. Linket skal vises bag flaget `settings.privacyPolicy`. Server-kill-switchen kan ikke slukke flaget.
- Selve linket i indstillinger (bag tandhjulet, A-NAV-04) er UI og laves af WP06. WP04 rører ikke `app/**` eller `components/**`.
- **Ejeren skal gøre noget:** ifølge `artifacts/club-empire/docs/admob-ios.md` kalder siden sig selv "Draft for review before publication". Flaget bør først tændes, når ejeren har udgivet den endelige tekst og udfyldt App Privacy i App Store Connect. WP04 har ikke selv tjekket URL'en; der er ikke foretaget netværkskald.
- Politikken siger, at privatlivsvalg findes "through the app's privacy settings". I dag ligger UMP-knappen i Shop → Sponsor message (CLAUDE_REVIEW/09-app-store.md F-14). Anbefaling til WP06: vis også "Ad privacy choices" i indstillinger. UMP-logikken skal genbruges uændret.

## A-TEK-31 Eksisterende samtykke og manifest bevares

- `components/SponsorMessage.tsx` og `components/ads.ts` er ikke ændret.
- `app.json` er ikke ændret. `game/contracts-flags.check.ts` låser `ios.privacyManifests` til RC 1.2.0-indholdet (UserDefaults CA92.1, FileTimestamp C617.1, SystemBootTime 35F9.1, `NSPrivacyTracking: false`, ingen tracking-domæner). Checken fejler, hvis manifestet ændres.

## A-TEK-32 Ingen personoplysninger

- `game/contracts/**` foretager ingen netværkskald og læser eller skriver ikke lager. Checken scanner for `fetch(`, `AsyncStorage`, `setItem(` m.fl.
- Feature-flag og kill-switch sender intet om enheden. Det foreslåede endpoint (kontrakter/wp04-killswitch-endpoint.md) tager kun `appVersion`.
- Save-eksport (Dev-1, A-SAV-40/41): `SAVE_EXPORT_FORBIDDEN_FIELDS` + `findForbiddenIdentifiers()` er WP04's input. Eksporten skal give en tom liste. Et nyt RC-spil indeholder i dag ingen af felterne (testet). `shopReceiptIds` er ikke på listen; håndteringen afklares i WP02 (A-SAV-41 [Afklares]).
