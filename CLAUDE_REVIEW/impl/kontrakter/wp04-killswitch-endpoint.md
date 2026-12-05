# WP04 → koordinator: kill-switch-endpoint i api-server (A-TEK-25)

**Status:** udskudt (koordinator 5.12.2026). Det bliver en senere api-server-WP med deploy-godkendelse. Forslaget står uændret.

Ikke implementeret. `artifacts/api-server/**` er ikke tildelt WP04, og et endpoint kan først tages i brug efter deploy-godkendelse (A-TEK-25 → A-TEK-41: staging → særskilt ejergodkendelse → produktion).

## Hvad klienten allerede kan (WP04, `game/contracts/featureFlags.ts`)

`applyKillSwitch(payload)` forstår kun dette format:

```json
{ "version": 1, "disable": ["nav.tabsV2", "ui.hudV2"] }
```

- Kun flag med `serverMayDisable: true` slukkes. Alt andet ignoreres, også ukendte navne og felter som `enable`.
- Et svar i forkert format ignoreres helt, og build-værdierne gælder.
- Hvert svar erstatter det forrige. Et tomt `disable` eller `clearKillSwitch()` sætter alt tilbage til build-værdien, men aldrig over den (se `wp04-config-api.md`, "Kill-switch-semantik").
- Tilstanden ligger kun i hukommelsen. Uden serverforbindelse eller efter genstart gælder build-værdien (A-TEK-21).
- Save-data røres ikke (A-TEK-24).

## Forslag til server (ejer: den WP, koordinatoren tildeler api-server)

1. `GET /api/flags/kill-switch?appVersion=<semver>` → `200 { version: 1, disable: string[] }`. Ingen auth, ingen identifikatorer i request eller log (A-TEK-32). Rate-limit med den eksisterende limiter.
2. Kilde: env-variablen `FCI_KILL_SWITCH_DISABLE` (kommasepareret) eller en DB-tabel. Standard: tom liste.
3. Serveren returnerer aldrig andet end `disable`. Den har ingen måde at tænde noget.
4. Tests: tom standard; ukendte navne passerer uændret (klienten filtrerer); ingen PII i log.

## Klient-wiring (senere, kræver tildeling)

Et kald ved app-start og ved forgrund i `context/**` eller `components/**` (ikke WP04's filer), med timeout. Fejl ignoreres stille. Kaldet må først tilføjes, når endpointet er deployet. Indtil da er kill-switchen kun en testet klientfunktion uden netværkskald.
