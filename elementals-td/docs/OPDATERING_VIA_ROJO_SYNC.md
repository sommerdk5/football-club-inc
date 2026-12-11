# Opdater det eksisterende Elementals TD via Rojo-synkronisering

**Hvornår bruges den:** "Publish to Roblox As…" med en lokalt bygget `.rbxl` hænger, mens almindelig "Publish" i det eksisterende spil (åbnet fra Creator Dashboard) virker.

**Hvad den gør:**
- Rojo kopierer koden fra mappen direkte ind i det åbne, eksisterende spil.
- Bagefter udgiver ejeren selv med almindelig **File → Publish to Roblox**.

**Hvad der bevares:**
- Spillets ID.
- Indstillinger og adgang (privat).
- Gemte data i DataStores.
- Versionshistorik.

**Hvad der ikke sker:** Claude udgiver intet. Ejeren trykker selv på knapperne.

## Hvad Rojo ændrer i spillet

Rojo ændrer kun det, der står i `default.project.json`:

| Sted i spillet | Kommer fra | Ændring |
|---|---|---|
| ReplicatedStorage → Shared | `src/shared` | Erstattes med den nye kode (alpha rc1: bl.a. `Logic/Progression`) |
| ServerScriptService → Server | `src/server` | Erstattes med den nye kode |
| StarterPlayer → StarterPlayerScripts → Client | `src/client` | Erstattes med den nye kode |
| Workspace | egenskaber | StreamingEnabled = false, ny attribut `DataEnv = "test"` |
| Lighting | egenskaber + 5 objekter | Nyt lys (eftermiddag) og objekterne `Sky`, `Atmosphere`, `ColorCorrection`, `Bloom`, `SunRays` |

Alt andet i spillet røres ikke. Strukturen er den samme som i den udgivne version (`91defea`). Der er kun kommet filer, attributten `DataEnv` og lys-objekterne til.

**Gemte data (alpha rc1):** profiler opgraderes automatisk fra skema v2 til v3 (kamphistorik). Det sker kun i test-data (`DataEnv = test`). Når v3 har skrevet data, må spillet ikke rulles tilbage til en ældre build på de samme data. Ældre builds læser kun profilen og gemmer intet, så intet går tabt, men resultater venter, til den nye version er ude igen.

## Trin

1. **Hent den nye version.** Pak ZIP-filen ud til en ny mappe, fx `C:\ElementalsTD\repo4` (alpha rc1), og kopiér `rojo.exe` ind i `repo4\elementals-td`. Kør først testene og Studio-testen i `docs/alpha/TESTGUIDE_DA.md` del 1–2.
2. **Installer Rojo-pluginet i Studio** (kun første gang). Luk Studio, åbn PowerShell i `repo4\elementals-td`, og kør:
   `.\rojo.exe plugin install`
   Forventet: en besked om, at pluginet er installeret.
3. **Start Rojo-serveren.** Kør i samme PowerShell-vindue:
   `.\rojo.exe serve default.project.json`
   Forventet: `Rojo server listening on port 34872`. Lad vinduet stå åbent.
4. **Åbn det eksisterende spil:** Creator Dashboard → Elementals TD → **Edit in Studio**.
5. **Forbind.** Klik **Plugins → Rojo**. Rojo-panelet åbner. Klik **Connect** (adresse `localhost`, port `34872`).
6. **Godkend ændringerne.** Rojo viser en liste over ændringer. Tjek, at det kun er Shared, Server, Client, Workspace og Lighting. Klik **Accept**.
7. **Tjek resultatet:**
   - Under **Workspace → Properties → Attributes** står `DataEnv = test`.
   - **StarterPlayer → StarterPlayerScripts → Client → Controllers** indeholder blandt andet `BossBar`, `MonsterCard`, `MonsterModels`, `ElementFx`, `Environment` og `Tutorial`.
   - Under **Lighting** findes kun ét af hver: `Sky`, `Atmosphere`, `ColorCorrection`, `Bloom`, `SunRays`. Ligger der andre lys-effekter med andre navne, så tag et skærmbillede og spørg Claude, før du udgiver.
   - Der står ikke "Client" eller "Server" to gange.
8. **Afbryd Rojo:** klik **Disconnect** i Rojo-panelet, og luk PowerShell (Ctrl+C).
9. **Test i Studio:** tryk **F5**, spil kort, og stop med **Shift+F5**. Output skal være uden røde fejl. Linjen om "DataStore unavailable" må ikke komme nu, hvis "Enable Studio Access to API Services" er slået til.
10. **Udgiv:** når testen er god, klik **File → Publish to Roblox** (Alt+P), altså **ikke** "Publish As".
11. **Tjek bagefter:** Creator Dashboard → Elementals TD → spillet er stadig **Private**, og tidspunktet "Updated" er nyt.

## Hvis noget går galt

- **Før trin 10:** luk Studio uden at gemme. Så er intet ændret på Roblox.
- **Efter udgivelsen:** Creator Dashboard → Elementals TD → Places → Version History → vælg den tidligere version → Restore.
