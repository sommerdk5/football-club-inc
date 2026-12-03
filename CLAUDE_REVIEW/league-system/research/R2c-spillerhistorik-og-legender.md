# R2c – Spillerhistorik, karriereforløb og klublegender

**Rolle:** Player Retention + UX/Game Feel · **Dato:** 3. december 2026 · **Branch/worktree:** `claude/league-system-design`
**Status:** Kun design. Ingen eksisterende fil er ændret, og intet er committet. Der er ikke lavet en ny simulering til dette dokument. Alle tal med kilde er citeret fra 05 (save-størrelse) og R2/R2b. Alt andet er estimater og er markeret som sådan.

**Ejerens ønske (bindende retning):** "En egentlig spillerhistorik med karriereforløb, kampe, mål, titler, personlige rekorder og præstationer. Spilleren skal kunne opbygge en følelsesmæssig tilknytning til sine egne talenter og klubblegender."

**Allerede godkendt:** C1–C6 i L1 (R2 §6). Det omfatter "Homegrown"-chip, karrierespor, Player of the Season, "Club first", rekordbrud i banneret og badges. Dette dokument bygger videre på dem uden at ændre L1.

**Bygger på:**
- 05 §2: L1-skemaet `ls.car`, `ls.alu`, `ls.aluAgg`, `ls.hof`, `ls.rec`
- R2 §4: idékatalog P1–P7 og M2
- R2b: Season Challenge
- R1: omdømmedimensionen Club History (CH) og identiteter

---

## 1. Sammenfatning

1. **L1 gemmer allerede rygraden.** For hver nuværende spiller gemmes en karriere med stints. Et stint er en periode i én afdeling med kampe og mål. Tidligere spillere gemmes som alumner (top 300) og Hall of Fame (top 100). Målscorere tildeles i prototypen med isoleret RNG. **Ingen af delene kræver ændringer i L1.**
2. **Dette dokument foreslår tre additive lag:**
   - **1.2 "Player Story":**
     - nogle få ekstra tællere pr. stint (sejre, titler, anførerkampe, bedste sæsonmål)
     - personlige rekorder (8 felter)
     - præstationsbadges (bitmask)
     - spillerkort-skærm
     - afskeds- og Hall of Fame-ceremoni
   - **L2 "Legends":** legendestatus med kriterier, "Legends Wall" (11 pr. Era) og "Where are they now" for solgte og pensionerede spillere.
   - **1.3+:** legender som navngivne (kosmetiske) trænere og ambassadører og "Legend's Testimonial" som Season Challenge.
3. **Save-budget (estimat):**
   - Fuld 1.2-udvidelse koster ca. **+9–13 KB ved 1.000 t** oven på L1's ca. 129 KB (målt i 05).
   - Lofterne er de samme som i L1. Savet flader stadig ud omkring 250 t.
   - Hvis budgettet strammes, findes der en tuple-kodning af karrierer, som sparer ca. 8 KB (målt af 05: 24,3 → 15,9 KB ved 100 t).
4. **Sammen med Season Challenge holder det 100–1.000 t interessant:**
   - Udfordringerne giver et nyt mål hver sæson.
   - Spillerhistorien giver *nogen at holde med*: målrekorder, jubilæer, legender, der optages, og efterfølgere, der jagter deres rekorder.
   - Konkret kan udfordringer pege på personer, fx "Help Mika Danvers reach 100 club goals" og "Break Ada Holm's record of 31 goals in a season".

---

## 2. Hvad findes i L1 (og hvad mangler)

| Data (05 §2) | Indhold | Loft | Målt størrelse ved 1.000 t (05 §4) |
|---|---|---|---|
| `car: Career[]` | Pr. nuværende spiller: id, navn, nationalitet, indgangssæson `j`, indgangsafdeling `k`, peak-niveau `pk`, stints `[dept, teamId, fraSæson, kampe, mål]`, sæsonmål `sg` | 1 pr. nuværende spiller (~180) | 23,0 KB |
| `alu: Alumnus[]` | Tidligere spillere: id, navn, nat, fra, til, k, peak, pathMask, kampe, mål, seniorkampe, seniormål | Ring/top 300 | 17,4 KB |
| `aluAgg` | Alle øvrige tidligere spillere, kun som tællere | 3 tal | ~0 |
| `hof: HallOfFame[]` | Frosset snapshot + titler. Sorteret efter seniorkampe + 2 × seniormål | 100 | 5,4 KB |
| `rec[dept]` | Afdelingsrekorder, bl.a. topscorer i en sæson | 7 pr. afdeling | lille |

**Mangler for ejerens ønske:**
- titler pr. spiller (i dag kun HoF-snapshottet)
- sejre
- personlige rekorder (flest mål i en sæson, i en kamp)
- præstationer og badges
- anførerskab
- debut og afskedsdato i *spiltid* (sæson + kampdag)
- "første mål"
- landsholdets/nationalitetens rolle (kun visning)
- hvad der skete med solgte spillere
- legendestatus, der er forskellig fra HoF-rangeringen

**Ærlighed om gamle saves:** Migrerede spillere har ingen historik fra før L1. Kortet viser "Tracked since Season N" og opfinder intet (05 §2.3).

---

## 3. Hvad der spores

### 3.1 Pr. stint (udvidelse af `Stint`, 1.2)

| Felt | Type | Hvorfor | Kilde |
|---|---|---|---|
| dept, teamId, fraSæson, kampe, mål | findes | – | L1 |
| `w` sejre | int | "Won 41 of 63 matches" | kampdagens resultat |
| `ttl` titler med holdet i perioden | int | Titler pr. spiller (ejerkrav) | sæsonslut: alle i truppen på et mesterhold |
| `cap` anførerkampe | int | Anførerhistorie | P3 (anfører afledt pr. sæson) |
| `bs` bedste sæsonmål i stintet | int | Personlig rekord pr. afdeling | `sg` ved sæsonslut |
| `til` sidste sæson (lukkes ved afdelingsskift) | int | Karriereforløb med årstal | sæsonslut eller oprykning |

Sejre og titler tælles kun for kampe, spilleren *var på holdet* i (L1's automatiske fordeling). Walkovers tæller ikke (som L1's rekordregel).

### 3.2 Pr. spiller (karriereniveau, 1.2)

| Felt | Indhold |
|---|---|
| `deb` | Debut: [sæson, kampdag] for første ligakamp |
| `fg` | Første mål: [sæson, kampdag, modstandernavn-indeks]. Modstandernavnet regenereres fra seed (05: fiktive modstandere gemmes ikke) |
| `pr` | Personlige rekorder (8 tal): flest mål i en kamp, flest mål i en sæson (alle afdelinger), længste målstime (kampe i træk med mål), flest sejre i en sæson, flest kampe i træk, hurtigste vej Children → Senior (sæsoner), titler i alt, Player of the Season-antal |
| `ach` | Præstationer som bitmask (32 bit, §4) |
| `cl` | Klubtilknytning: "Homegrown" (k = 0), "Academy graduate" (k ≤ 3) eller "Signed" (senior-rekrut). Afledt, ikke gemt |

### 3.3 Hvordan tidligere spillere lever videre

| Niveau | Hvem | Hvad gemmes | Loft |
|---|---|---|---|
| **Alumni** (`alu`, findes) | Alle med ≥ 1 seniorkamp eller ≥ 10 mål | Udvides med `ttl`, `ach` og `why` (0 pension, 1 salg, 2 frigivet) og afgangssæson | 300 (ring/top) |
| **Hall of Fame** (`hof`, findes) | Top 100 efter et *pointtal* (§5) i stedet for kun seniorkampe + mål | Snapshot + `ach` + `pr` (8 tal) + optagelsessæson | 100, med stigende optagelseskrav (R2 M2) |
| **Legends** (ny, L2) | Spillere, der opfylder legendekriterierne (§5) | Kun id-reference til `hof` + legendesæson | 1 pr. Era-plads på Legends Wall (11 pr. Era) + all-time XI |
| **Aggregater** (`aluAgg`, findes) | Alle andre | Tællere | 3 tal |

**Solgte spillere ("Where are they now", L2):**
- En solgt spiller får en kosmetisk, deterministisk "videre karriere" ud fra en afledt hash (aldrig `g.rng`), fx "Now captain of Kestrel Town (fictional), Div 3".
- Der gemmes ingen nye data, fordi den regenereres fra id + seed.
- Ingen økonomi og ingen tilbagekøb.
- Det giver "salg er ikke at glemme". Det passer til R1's Talent Factory (eksport som identitet) uden at gøre eksport til penge.

---

## 4. Præstationer (achievements) pr. spiller

Alle er ikke-monetære. De vises som badges på spillerkortet og i historiebogen. Bitmasken giver plads til 32.

| Gruppe | Eksempler (UI engelsk) | Kriterium (forslag) |
|---|---|---|
| Vej | **Homegrown Hero** · **Full Pathway** · **Fast Track** | Spillet i Children og Senior · Spillet i alle fem afdelinger · Children → Senior på ≤ N sæsoner (N kalibreres) |
| Mål | **First Goal** · **Hat-trick Hero** · **Club Centurion** · **Golden Boot** | 1 mål · 3 i én kamp · 100 klubmål · Afdelingens topscorer i en sæson |
| Kampe | **One-Club Player** · **Iron Man** · **Club Servant** | Ingen afgang før pension · Flest kampe i træk i afdelingen · 250/500 klubkampe |
| Titler | **Champion** · **Serial Winner** · **Treble Winner** | 1 titel · 5 titler · Del af tre titelhold i samme sæson (mulig ved oprykning midt i sæsonen) |
| Ledelse | **Captain** · **Captain Fantastic** | Anfører én sæson · Anfører for et mesterhold |
| Øjeblikke | **Derby Hero** (når 1.3-rival findes) · **Cup Hero** (1.3) | Afgørende mål i en derby- eller pokalsejr |
| Anerkendelse | **Player of the Season** · **Hall of Famer** · **Club Legend** | §5 |

Badges tildeles ved sæsonslut, så der er én fejring pr. sæson og ingen popups midt i kampdagen.

---

## 5. Hall of Fame og legendestatus

**HoF-pointtal (forslag, deterministisk og gennemsigtigt):**
- 1 point pr. klubkamp
- 2 pr. mål
- 15 pr. titel
- 10 pr. Player of the Season
- 25 for "Full Pathway"
- seniorkampe og seniormål ×1,5

Optagelse ved pension eller afgang, hvis pointtallet overstiger den nuværende nr. 100 (eller listen har under 100). **Effekt:** Optagelse bliver sjældnere, efterhånden som klubben bliver ældre, og derfor mere værd.

**Club Legend** (L2) kræver HoF + mindst to af:
- ≥ 10 sæsoner i klubben
- ≥ 3 titler
- "Full Pathway"
- top 3 i klubbens all-time mål eller kampe
- anfører for et mesterhold

Der er højst 11 Legends pr. Era (R2 A2), og de fylder Era'ens **Legends Wall**. All-time XI = de 11 med højest pointtal. **Ejeren kan godkende tærsklerne, men de skal kalibreres med L1-koden før L2.**

---

## 6. UI-øjeblikke (tekst-mockups, engelsk UI)

**Spillerkort (stack-skærm, 1.2)**, fra en spillerrække eller Hall of Fame:
```
│ Mika Danvers · 🇩🇰 · HOMEGROWN · CAPTAIN                    │
│ Joined Season 2 (Children) · Debut S2 MD3 · First goal S2 MD5 vs Kestrel U10 │
│ CAREER PATH                                                 │
│  Children A  S2–S3   18 apps · 21 goals · 1 title           │
│  Youth A     S3–S5   26 apps · 19 goals · 2 titles          │
│  Talent A    S5–S7   20 apps · 8 goals                      │
│  Academy A   S7–S9   24 apps · 11 goals · 1 title           │
│  Senior      S9–     44 apps · 12 goals · Captain S14–      │
│ PERSONAL BESTS  4 goals in a match · 14 goals in a season   │
│ ACHIEVEMENTS  [Full Pathway] [Hat-trick Hero] [Champion ×4] │
│ CLUB RANK  #3 all-time goals · 9 goals behind Ada Holm      │  ← jagten (forbinder til Season Challenge)
```
- Tilgængelighed: hver sektion er ét VoiceOver-element, og badges har altid tekst.
- Ingen penge vises på kortet. Salgsværdien står fortsat kun i Squad-listen.

**Afsked og HoF (sæsonslut):** som R2 M-5. Kortet samler alle afgange i sæsonen.

**Legends Wall (Club History › Legends):** 11 portrætkort pr. Era med navn, flag, år, ét citat-agtigt faktum ("Scored the title winner in S41") og et "All-time XI" øverst. Det renderes som `FlatList` (R2 §7).

**I kampdagen (L1 C3 udvidet, 1.2):** Overskrifter kan nævne personer: "Danvers scores his 100th club goal". Det kommer fra målscorerdata, som allerede findes, og en milepælstjek pr. kampdag.

---

## 7. Save-budget (estimat, ikke målt)

Grundlag: 05 §4 målte 180 nuværende spillere, 300 alumner og 100 HoF ved 1.000 t.

| Udvidelse | Pr. element | Antal | Ekstra (JSON) |
|---|---|---|---|
| Stint +4 tal (w, ttl, cap, bs) + til | ~18 B | ~180 spillere × ~2,5 stints | ~8 KB |
| Spiller: deb, fg, pr (8), ach | ~45 B | 180 | ~8 KB, men kun for spillere med kampe. Realistisk ~5 KB |
| Alumni +ttl, ach, why, afgang | ~12 B | 300 | ~3,6 KB |
| HoF +ach, pr, optaget | ~40 B | 100 | ~4 KB |
| Legends (id + sæson) | ~10 B | ≤ 11 pr. Era × ~40 Eras-ring | ~4 KB maks. Realistisk 1–2 KB |
| **I alt** | | | **~+9–13 KB realistisk (≤ ~20 KB værst)** |

- Fra ca. 129 KB til ca. 140–150 KB ved 1.000 t. Det er inden for samme størrelsesorden som 05's stresstest (141 KB).
- Hvis det strammes: tuple-kod `car` (05 målte −8,4 KB) og begræns `pr` til 5 felter.
- Performance: alt opdateres ved kampdag eller sæsonslut, aldrig pr. sekund. `advance()` skal fortsat *dele* `ls` (05 §6.3).

---

## 8. Faser

| Fase | Indhold | Afhængighed |
|---|---|---|
| **L1 (godkendt)** | C1–C6. Data: `car`, `alu`, `hof`, `rec` | – |
| **1.2 Player Story** | Stint-udvidelse, `deb`/`fg`/`pr`/`ach`, spillerkort, HoF-pointtal og -ceremoni, anfører (afledt), Player of the Season-historik, overskrifter med personer | L1-a data, R2 P2/P3/P6 |
| **L2 Legends** | Legendekriterier, Legends Wall pr. Era, All-time XI, "Where are they now" (kosmetisk hash), Era-integration | R2 A2 (Eras) |
| **1.3+** | Derby/Cup Hero, legender som kosmetiske trænere/ambassadører (R2 P7, ingen rabat), personbaserede Season Challenges | Pokal/rival, R2b |

Migration: Alle nye felter er valgfrie i `ls` (`ls.rev`-bump, additivt). Gamle karrierer får `til` = nu og tomme `pr`. Intet afvises (05 §3, T3).

---

## 9. Season Challenge + spillerhistorik = interesse efter 100–1.000 t

| Timer | Hvad Season Challenge giver (R2b) | Hvad spillerhistorien giver | Sammen |
|---|---|---|---|
| **100 t** (~120 sæsoner) | Nyt mål hver sæson, kalibreret til ~50 % succes | De første homegrown-seniorer har 50–100 kampe. Første HoF-optagelser. Klubbens første rigtige topscorer | "Help Danvers reach 50 senior goals" som personbaseret udfordring (1.3+) |
| **500 t** (~600 sæsoner) | Historiske udfordringer (slå sæsonrekord, back-to-back) og Era-udfordringer | HoF er fuld, så kun de største kommer ind. Legends Wall for Era 1–20. All-time-lister er etablerede | Rekordjagter: "Break Ada Holm's 31-goal season", hvor en navngiven legende er målet |
| **1.000 t** (~1.200 sæsoner) | Som ovenfor plus sjældne Era-mål (Treble, Crown) | All-time XI ændrer sig sjældent. En ny indplacering er en stor begivenhed. "Where are they now" for hundreder af eksportspillere | Hver ny talentårgang har en navngiven legende at jagte. Udfordringen gør jagten synlig, historien gør den personlig |

Mekanisk kobling (forslag til R2b-kataloget i 1.3+, ikke simuleret):
- `chase-record` (slå en legendes personlige rekord)
- `milestone-player` (en nuværende spiller når 50/100/250 klubmål eller kampe)
- `homegrown-legend` (få en Full Pathway-spiller i HoF)

Alle måles på data fra §3.

---

## 10. Risici

| Risiko | Afbødning |
|---|---|
| Spillerne føles tilfældige, fordi målscorere er tilfældige (vægtet) | Vægt målscorere efter niveau (10 #10). Vis "personal bests", ikke kun totaler |
| For mange badges og afskeder | Badges kun ved sæsonslut. Afskeder samlet pr. sæson. HoF-krav stiger |
| Save-vækst | Lofter som L1. Estimat +9–13 KB. Tuple-kodning som reserve |
| Gamle saves mangler historik | "Tracked since Season N". Opfind aldrig data |
| Navne på fiktive klubber for solgte spillere ligner rigtige klubber | Samme fiktive navnegenerator som modstandere (07 G9) |
| Spillere tager det personligt, når en legende sælges automatisk | Bots sælger, mennesker vælger. Automatisk salg findes ikke for juniorer. Afsked vises altid med karriere |

---

## 11. Beslutninger til ejeren

1. **Stint- og spillerfelter (§3) i 1.2 som additive felter i `ls`:** **Ja.**
2. **HoF-pointtal (§5) i stedet for kun seniorkampe + mål:** **Ja.** Tallene kalibreres på L1-koden.
3. **Legendestatus + Legends Wall (11 pr. Era) i L2:** **Ja**, afhængigt af Eras (R2 beslutning 6).
4. **"Where are they now" som kosmetisk afledt historie for solgte spillere:** **Ja**, ingen økonomi og ingen tilbagekøb.
5. **Præstationsbadges (§4) uden penge:** **Ja.**
6. **Save-budget:** **Accepter op til +20 KB ved 1.000 t** (realistisk +9–13 KB), med tuple-kodning som reserve.
7. **Personbaserede Season Challenges (`chase-record` m.fl.) i 1.3+:** **Ja**, efter at R2b er i drift.
