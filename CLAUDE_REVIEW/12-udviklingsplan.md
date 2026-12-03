# 12 – Prioriteret udviklingsplan 1.1–1.4 (endelig, teamleder)

Planen samler specialisternes resultater (01–11). Innovationsspecialistens udkast (`11-roadmap-draft.md`) er grundlaget for 1.2–1.4. 1.1 er udvidet med fundene fra økonomi, sikkerhed, App Store og arkitektur.

**Prioriteringsregel:** kritiske fejl → stabilitet → sikkerhed → gemte spil → økonomisk fastlåsning → brugervenlighed → performance → tilgængelighed → nyt indhold.

Mærkning: ✅ implementeret i en PR, der afventer din godkendelse · 🟡 klar til implementering efter din beslutning · ⬜ planlagt.

---

## Version 1.1 – "Klar til App Store" (stabilisering, ingen nye spilsystemer)

### 1.1-A Teknik og kvalitet
| # | Indhold | Status |
|---|---|---|
| 1 | Samlet testkommando, GitHub Actions CI og fjernelse af ZIP | ✅ PR #1 |
| 2 | Gemte spil: backup og gendannelse, v1-migrering, tolerance for nyere builds, beskyttelse mod urhop, modstanderløft højst én gang pr. sæson, ligapause-besked | ✅ PR #4 |
| 3 | Backend: DB-genstart crasher ikke længere, JSON-fejl, sikkerhedsheaders, nedlukning, rate limiting, SSV-hærdning | ✅ PR #3 |
| 4 | Tilgængelighed: VoiceOver-roller og -labels, kontrast, trykområder, bekræftelse af irreversible handlinger | ✅ PR #2 |
| 5 | Performance: opdel GameContext, så kun HUD gentegnes hvert sekund; `React.memo` på Grounds; `freezeOnBlur` på faner (04-ux-ui, Høj) | 🟡 refaktorering – godkend omfang |
| 6 | Test på fysisk iPhone: FPS, varme, VoiceOver, Dynamic Type, køb og gendannelse, samtykke, annoncer, opdatering med eksisterende save | ⬜ kræver dig/TestFlight |

### 1.1-B Økonomisk fastlåsning (prioritet før nyt indhold)
| # | Indhold | Status |
|---|---|---|
| 7 | **Gældssikkerhedsnet** (03-økonomi F3): en klub med kun seniorer kan ende i en næsten permanent gæld, hvor kun rigtige penge hjælper. Anbefaling: *offline-afregning kan ikke trække kassen under 0 ved negativ netto* (mindste indgreb) og *gratis redningsrekrut, når klubben ingen kontingentbetalende juniorer har* | 🟡 kræver godkendelse (økonomiændring) |
| 8 | Ligaen fryser ved < 11 seniorer, og frosne seniorer bliver aldrig ældre eller går på pension. Lad seniorer ældes pr. 60 aktive minutter, også når ligaen er inaktiv | 🟡 kræver godkendelse |
| 9 | Gamle 1.0.0-saves beholder forældede `promotion`-værdier; `offlineHours` bruges ikke (01-arkitektur) | 🟡 kræver godkendelse |

### 1.1-C Go-live-blokkere for betalinger og reklamer (ingen konfiguration ændres uden dig)
| # | Indhold | Status |
|---|---|---|
| 10 | Sandbox-, TestFlight- og Test Store-køb krediterer også, når produktion er slået til (07-sikkerhed F1, Høj) | 🟡 beslutning: skal TestFlight-testere kunne kreditere på produktionsserveren? |
| 11 | Clawback ved refusion (F3) | 🟡 beslutning om refusionspolitik |
| 12 | Rotation af RevenueCat-testnøglen i `.replit` og git-historikken (F2) | 🟡 du skal rotere i RevenueCat |
| 13 | Live-reklameflag og produktions-gate skal sættes korrekt i App Store-buildet. Ellers vises testannoncer, og købene står som "Paused" (06-monetisering, Kritisk) | 🟡 release-tjekliste |
| 14 | Fjern ubrugte `expo-location` og `expo-image-picker`, som indsætter tilladelsestekster til location, kamera og mikrofon (09-App Store, Høj) | 🟡 lille ændring, anbefales |
| 15 | Link til privatlivspolitik i appen; politikken er stadig "Draft" (09, Høj) | 🟡 kræver din politiktekst |
| 16 | Skjul test- og sandbox-tekster i release-build (09, Høj); eksportkontrol-flag; build-nummer automatisk | 🟡 |
| 17 | Remove Ads-prisen står som både 39 og 49 DKK i dokumentationen | 🟡 bekræft pris |

### 1.1-D Små designrettelser (lav risiko)
- Første skærm åbner med en deaktiveret hovedknap og en juridisk-agtig tekst om offline-loftet (02, GD-8).
- To forvirrende "sponsor"-belønninger: omdøb dem og forklar forskellen (GD-9).
- "Sold out"-toast vises ved hver kamp i slutspillet: vis den én gang pr. sæson (GD-10).

**Mål for 1.1:** én TestFlight-kandidat, der er verificeret på iPhone, og en App Store-indsendelse.

---

## Version 1.2 – "Økonomi med mening og klubbens hukommelse"

| Feature | Indsats | Begrundelse |
|---|:-:|---|
| **Rebalancering** `moneyGrowth 1,4→1,3` + `costGrowth 1,45→1,35` (03, simuleret) | S + nyt sweep | Inflationen falder 4–5×, og Division 1 nås efter 25–35 t som i dag, men bliver reelt omstridt. Kræver din godkendelse. Påvirker eksisterende spillere. |
| Skalér faste belønninger (milepæle, sponsorbonus, annoncebelønning) med divisionen | S–M | Belønninger mister i dag al værdi efter ~15 timer |
| Ærlig pakkeværdi: tag kampindtjening med i referenceraten eller omdøb til "passiv indtjening" | S | Efter time ~20 svarer "340 min" i dag til 3–6 reelle minutter |
| Kontingentparadoks: forfremmelse sænker indtægten (02, Høj) | S–M | Strider mod "byg en klub" |
| Hul på ~2 t uden milepæle mellem første senior og første kamp (02, Høj) | S | Største risiko for frafald tidligt |
| Bedre kampoplevelse (kort ticker, målscorere, isoleret tilfældighed) | M | Kampen er i dag en nedtælling og et banner |
| Rekorder, milepæle med trofæer (ikke cash), Hall of Fame, klubhistorikbog | S–M | Lav økonomisk risiko og grundlag for 1.3–1.4 |
| Teknisk forudsætning: isoleret tilfældighed til kosmetik + save-fixtures (findes nu fra PR #4) | S | Ellers brydes de faste tests og eksisterende saves |

## Version 1.3 – "Mere at spille for i hver sæson"
| Feature | Indsats | Nøglepunkt |
|---|:-:|---|
| Pokalturnering afviklet sammen med ligarunder | M | Ingen ekstra spilletid og ingen ekstra interstitials |
| Bestyrelsens sæsonmål (vælg 1 af 3) | M | Mål også før ligaen åbner |
| Rivalklub og derbyer | M | Efterspørgsel, der kræver kapacitet og lager |
| Kampdagsprofil (Familie/Standard/Premium) | S | Omtrent indtægtsneutral, ingen dominerende profil |
| Træningskampe | – | Anbefales fravalgt som selvstændig feature (kamp hvert 5. minut; risiko for gratis penge og flere reklamer) |
| Retention: lokale notifikationer (kamp klar, offline-loft nået) | S | Der findes ingen return-triggers i dag (05) |

## Version 1.4 – "Efter toppen"
| Feature | Indsats | Nøglepunkt |
|---|:-:|---|
| Kontinental turnering for Division 1-top-3 | L | Bygger på pokalmotoren |
| Legacy-stige (dynasti, titler, visuelle belønninger) | M | Mål efter Division 1, som i dag mangler helt (Kritisk i 02 og 03) |
| Lokalsamfundsprojekter og ny bydel | M–L | Kræver performance-baseline fra 1.1 |
| Én ny stadionfacilitet med reel afvejning (fx medicinsk center) | M | Kræver migrering af nye stadionnøgler |
| VIP/hospitality med egen kapacitetsstige, så fans over kapaciteten får værdi | M | Plateauet i sen-spillet (03 F1) |
| Transfermarked | – | Parkeret: købbar Club Cash ville gøre det til pay-to-win. Højst en begrænset variant |

## Kritisk sti
```
PR #1 → PR #2/#3/#4 → 1.1-B/C-beslutninger → iPhone-test → App Store 1.1
     → 1.2 rebalancering (nyt sweep) → 1.2 hukommelse/kamp → 1.3 pokal/bestyrelse/rival → 1.4 efter toppen
```

## Ikke-forhandlelige rammer
- Ingen pay-to-win og ingen abonnementer. Køb giver tidsforspring, aldrig garanteret succes.
- Gemte spil bevares: additive migreringer, ugyldige saves overskrives aldrig, og købskvitteringer, reklamefrihed og kontorer røres ikke.
- Faste tests (6 seeds / 100 sæsoner, `office-baseline.json`) skal være grønne eller bevidst re-baselinet med din accept.
- RevenueCat-, AdMob- og Apple-konfiguration ændres kun med din godkendelse.
