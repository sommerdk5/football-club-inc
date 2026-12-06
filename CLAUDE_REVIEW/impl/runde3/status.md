# Runde 3: status pr. punkt (2.0.0, TF-B)

Opdateret 6.12.2026 af spor E (`claude/r3-release`). Kilder:

- ejerens masterbestilling ("Masterbestilling runde 3" i BESLUTNINGSLOG);
- `00-FAELLES-BRIEF.md`;
- `../tfa-observationer.md`;
- reviews i `../reviews/`.

Tabellen viser kun det, der er sandt nu. "✔" betyder, at trinnet er nået. "delvist" betyder, at kun den nævnte del er nået. Tom betyder, at trinnet ikke er nået.

- **Ingen punkter er testet på fysisk iPhone i runde 3.** TF-B (build 9) er ikke bygget.
- **Intet er endeligt godkendt af ejeren.**
- Implementeret på en spor-gren er ikke det samme som integreret. Integrationen sker i rækkefølgen E → A1 → D → C2 → C1 → A2 → B.

| Punkt | Indhold (kort) | Spor | Beslutning godkendt | Implementeret | Automatisk testet | Uafhængigt gennemgået | Testet på fysisk iPhone | Endeligt godkendt af ejeren |
|---|---|---|---|---|---|---|---|---|
| D2 | Fjern 4 flag fra TF-B-/produktionslister. Verificér, at de øvrige flag har effekt | E | ✔ | ✔ (`claude/r3-release`, ikke integreret) | ✔ (`contracts-flags`, `tfa-profile`, `production-profile`, `flag-consumers`) | | | |
| D5 | "Season N" = seniorsæson. Ungdomssæson vises separat. What's New-forklaring | E | ✔ | ✔ (`calendar.youthSeasonLabel` på `claude/r3-release`, ikke integreret; What's New er et udkast) | ✔ (`calendar-youth-label`: RC 1.2.0-saves + TF-A-formet save) | | | |
| F1 | Introduktion/Road to League, næste mål | B | ✔ | | | | | |
| F2 | Resultatbanner efter kampdag | B | ✔ | | | | | |
| F3 | Ensartet topområde/HUD | A1 | ✔ | | | | | |
| F4 | League-forenkling inkl. COOLDOWN | A2 | ✔ | | | | | |
| F5 | Professionel butik. A-NAV-15-fejlbeskeder indgår i TF-B-test | C1 | ✔ | delvist: A-NAV-15 spillersprog (`shop.playerMessages`, i TF-B-kandidaten) | delvist: A-NAV-15 (`shop-error-text`) | delvist: A-NAV-15 (review `cf7fca7`, GODKEND MED RETTELSER) | | |
| F6 | Visuelt Trophy Room | C2 | ✔ | | | | | |
| F7 | Contact Support + version/build. Supportmail skal oprettes og godkendes af ejeren | C1 | ✔ | | | | | |
| L1 | Stadion: kapacitet, efterspørgsel, tilbagebetaling | D | ✔ | | | | | |
| L2 | Division 1-rekorder | C2 | ✔ | | | | | |
| L3 | Aldersprofil 1/3/5 sæsoner (Squad) | A2 | ✔ | | | | | |
| L4 | Flere badge-trin | C2 | ✔ | | | | | |
| TF-A-01 | Youth League-boks sammenfoldet som standard | A2 | ✔ | | | | | |
| TF-A-02 | Veje/parkering inden for grunden (geometri tilpasses) | D | ✔ | | | | | |
| TF-A-03 | Statuslinje-kontrast på alle skærme | A1 | ✔ | | | | | |
| TF-A-04 | Skærmplads/dock på Club | A1 | ✔ | delvist: tom auto-sign-bar skjult/mærket (`14edbcc`, i TF-B-kandidaten). Dock-padding er ikke rettet | delvist: auto-sign-bar (`map-labels`) | delvist: auto-sign-bar (review `cf7fca7`) | | |
| TF-A-05 | Bundmenu/scrollafstand på alle skærme | A1 | ✔ | | | | | |
| TF-A-06 | Lange navne læsbare med adgang til fuldt navn | A2 | ✔ | delvist: klubnavn i HUD (`9dd5661`, D1 header-fit, i TF-B-kandidaten). Chips og holdnavne er ikke rettet | delvist: klubnavn (`header-fit`) | delvist: klubnavn (review `cf7fca7`) | | |

## TF-A-observationerne: årsager, og hvad TF-B allerede retter

Sammendrag af `../tfa-observationer.md`. Undersøgelsen blev lavet på web-export, så punkt 3-5 er delvist udledt af koden.

| # | Årsag | Også med alle flag OFF (RC)? | Allerede (delvist) rettet i TF-B-kandidaten? |
|---|---|---|---|
| TF-A-01 | Hero-kortet i `DepartmentLeague` viser alle ladder-hold som store kort (ca. 430 pt af 844) og kan ikke foldes sammen | Ja | Nej |
| TF-A-02 | Hårdkodede vejpolygoner går ud over land-planet. Parkeringen vokser ind over vejen og kanten (`Grounds.tsx`, `grounds.ts`) | Ja | Nej. D3 (`14edbcc`, `594f0ba`) rører kun labels |
| TF-A-03 | Ingen `StatusBar`-styling. iOS bruger mørk tekst på navy header i light mode (ca. 1,3:1) | Ja | Nej |
| TF-A-04 | Dockens bund-padding er `insets.bottom + 56 + 12` = 102 pt mod en tab-bar på ca. 83 pt. Den tomme, umærkede auto-sign-bar under "Sign a player" | Nej (docken findes kun med `club.stadiumCard`) | **Delvist:** `14edbcc` skjuler/mærker baren. Paddingen er uændret |
| TF-A-05 | Ingen overlap fundet ved scroll-slut (`bottom + 40` = 142 pt). Kontrolleres på device | – | – (ingen fejl fundet) |
| TF-A-06 | `numberOfLines={1}` afkorter klubnavn i HUD, spillernavne i HUD-chips og holdnavne i segmenter og tabeller | Klubnavn: nej (Part A-headerflag). Chips og segmenter: ja | **Delvist:** klubnavnet er rettet af `9dd5661` (D1 header-fit). Chips og holdnavne er ikke rettet |

Youth League-spillertal 0 er **ikke** en fejl (ejerbeslutning). Fordeling og motor ændres ikke.
