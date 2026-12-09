# Opdatering af Elementals TD (på arbejdscomputeren)

Version: `0af5cb3` (10. december 2026)
Tid: cirka 15 minutter.
Regel: byg og udgiv kun fra arbejdscomputeren.

## Det skal du hente

| Hvad | Link |
|---|---|
| Den nye version af spillet (ZIP) | https://github.com/sommerdk5/football-club-inc/archive/0af5cb319993c005a38f5d276fc001dc9fb10022.zip |
| Rojo | Skal ikke hentes. Den ligger allerede i `C:\ElementalsTD\repo\elementals-td\rojo.exe` |

## Trin

**1. Pak den nye version ud**
- Højreklik på ZIP-filen i Overførsler, vælg **Udpak alle…**, vælg `C:\ElementalsTD` og klik **Udpak**.
- Omdøb den nye mappe `football-club-inc-0af5cb3…` til `repo2`.
- Den gamle mappe `repo` skal blive liggende som backup.

**2. Kopiér Rojo over**
- Kopiér `rojo.exe` fra `C:\ElementalsTD\repo\elementals-td` til `C:\ElementalsTD\repo2\elementals-td`.

**3. Åbn PowerShell i den nye mappe**
- Åbn `C:\ElementalsTD\repo2\elementals-td` i Stifinder.
- Klik i adresselinjen, skriv `powershell` og tryk Enter.

**4. Byg testfilen og spilfilen** (én linje ad gangen):
```powershell
.\rojo.exe build test.project.json -o Tests.rbxl
```
```powershell
.\rojo.exe build default.project.json -o ElementalsTD.rbxl
```

**5. Kør de automatiske tests**
- Dobbeltklik på `Tests`.
- Åbn **Window → Output** og tryk **F8**.
- Forventet: `[tests] 12 spec files, 91 passed, 0 failed`.
- Kopiér hele Output til Claude, også hvis noget fejler.

**6. Prøv spillet**
- Luk Tests uden at gemme, og dobbeltklik på `ElementalsTD`.
- Åbn **Window → Output**.
- Tryk **F5** og spil en kort kamp mod 1 AI.
- Det skal du kigge efter:
  - Lobbyen: sidemenuen, knappen **Menu** (tasten M), og at man kan gå hen på et farvet felt.
  - De nye figurer.
  - At tårnene drejer og skyder.
  - Frost og brand på monstrene.
  - Bossbjælken.
  - Infokortet, når du klikker på et monster.
  - Knappen **Watch**, efter du har sendt monstre.
- Hvis monstrene kun består af én klods, så skriv det til Claude. Det kan rettes med én indstilling.
- Stop med **Shift+F5**, og send Output og dine noter til Claude.

**7. Opdater det private spil på Roblox.** Gør det kun, hvis trin 6 gik godt, og Claude har sagt god for det.
- Vælg **File → Publish to Roblox As…**.
- Klik på **Update existing experience…**.
- Vælg **Elementals TD** og bekræft.
- Spillet forbliver privat.

## Hvis noget går galt
- Intet kan gå tabt. Alle versioner ligger på GitHub.
- Den gamle version ligger stadig i `repo`.
- Tag et skærmbillede (Windows + Shift + S) og send det til Claude.
