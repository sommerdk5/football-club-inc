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
| ReplicatedStorage → Shared | `src/shared` | Erstattes med den nye kode (8 nye moduler) |
| ServerScriptService → Server | `src/server` | Erstattes med den nye kode |
| StarterPlayer → StarterPlayerScripts → Client | `src/client` | Erstattes med den nye kode |
| Workspace | egenskaber | StreamingEnabled = false, ny attribut `DataEnv = "test"` |
| Lighting | egenskaber | Som i projektfilen |

Alt andet i spillet røres ikke. Strukturen er den samme som i den udgivne version (`91defea`). Der er kun kommet filer og attributten `DataEnv` til.

## Trin

1. **Hent den nye version.** Pak ZIP-filen ud til `C:\ElementalsTD\repo3`, og kopiér `rojo.exe` ind i `repo3\elementals-td`.
2. **Installer Rojo-pluginet i Studio** (kun første gang). Luk Studio, åbn PowerShell i `repo3\elementals-td`, og kør:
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
   - **StarterPlayer → StarterPlayerScripts → Client → Controllers** indeholder blandt andet `BossBar`, `MonsterCard` og `MonsterModels`.
   - Der står ikke "Client" eller "Server" to gange.
8. **Afbryd Rojo:** klik **Disconnect** i Rojo-panelet, og luk PowerShell (Ctrl+C).
9. **Test i Studio:** tryk **F5**, spil kort, og stop med **Shift+F5**. Output skal være uden røde fejl. Linjen om "DataStore unavailable" må ikke komme nu, hvis "Enable Studio Access to API Services" er slået til.
10. **Udgiv:** når testen er god, klik **File → Publish to Roblox** (Alt+P), altså **ikke** "Publish As".
11. **Tjek bagefter:** Creator Dashboard → Elementals TD → spillet er stadig **Private**, og tidspunktet "Updated" er nyt.

## Hvis noget går galt

- **Før trin 10:** luk Studio uden at gemme. Så er intet ændret på Roblox.
- **Efter udgivelsen:** Creator Dashboard → Elementals TD → Places → Version History → vælg den tidligere version → Restore.
