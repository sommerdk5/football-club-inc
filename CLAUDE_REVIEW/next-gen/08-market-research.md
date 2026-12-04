# 08 – Markedsanalyse: konkurrenter, feature-gap og positionering

**Rolle:** Market Research Specialist · **Dato:** 4. december 2026 · **Gren:** `claude/next-gen-design` (kun analyse)
**Bygger på:** `00-LEDELSESRAPPORT.md`, `05-player-retention.md`, `06-monetization.md`, `09-app-store.md`, `10-innovation.md`. Disse gentages ikke. Der fandtes ingen tidligere konkurrentanalyse i `CLAUDE_REVIEW/`.

## 0. Metode og begrænsninger

- **Gennemført (websøgning):** 16 søgninger 4. december 2026. Kilderne er listet i §9 med URL.
- **Begrænsning:** Direkte hentning af `apps.apple.com` og `sensortower.com` blev blokeret af sessionens netværk (DNS fejlede). Butiksdata (ratings, antal, priser) stammer derfor fra søgemaskinens uddrag af de pågældende sider, ikke fra en side, jeg selv har læst. **Tal kan være forældede eller regionale.** Verificér i App Store Connect / et ASO-værktøj før beslutninger.
- **Mærkning:** **Kilde** = verificeret via søgeresultat med URL. **Antagelse** = fra min egen viden om genren, ikke verificeret i denne session. **Anbefaling** = mit forslag.
- Ingen kopiering af andre spils IP: forslagene beskriver generiske genremekanikker, ikke navne, grafik, tekster eller specifikke systemer.

---

## 1. Kort status og hovedfund

1. **Markedet er delt i to lejre, og FCI står i et hul imellem dem.**
   - *Manager-spil* (Top Eleven, OSM, Soccer Manager, FM Mobile, Soccer Club Management/tidl. Club Soccer Director) handler om taktik, transfers og live-PvP. De har dybde, men er tunge, og deres free-to-play-versioner får vedvarende "pay-to-win"-klager.
   - *Idle-fodboldspil* (Idle Eleven, Idle Soccer Story, Idle Football Tycoon) er lette, men gameplayet er primært "træn kort/spillere, tryk på kamp". Den største klage er reklamer.
   - Ingen af de fundne titler kombinerer **klubbygning som økonomisk organisme** (akademi → afdelinger → stadion → liga) med et **fair idle-tempo**. Det er FCI's mulige position.
2. **"Pay-to-win" og premiumvaluta er genrens største klagetema.** Det gælder Top Eleven (tokens), OSM (Boss Coins, ønske om bekræftelse før forbrug) og Soccer Manager 2026 (balance). FCI's princip "forspring, ikke garanti" er dokumenteret overholdt (`00-LEDELSESRAPPORT.md` §2.5) og er et **reelt markedsføringsargument**, ikke kun etik.
3. **Idle-genren lever på rewarded ads og prestige.** Idle-spil havde i gennemsnit **73,2 rewarded videos pr. bruger** (Mobile Casual Benchmarks 2025). FCI's rewarded-placering er ifølge `06` næsten værdiløs ($20). Det er et hul i både indtjening og fastholdelse.
4. **Konkurrenterne opdaterer omkring årlige sæsoner.** Top Eleven 2026 ombyggede "Grounds" til "Campus" med stadiontilpasning og daglige stadionaktiviteter plus et fan-loyalitetssystem. Markedsleder bekræfter altså, at **visuel klubbygning og fans** er det, der investeres i nu. FCI's organiske klubområde (retning A+C, V2) rammer den trend, men skal leveres med daglig mening.
5. **"Football tycoon" er et lavkonkurrence-søgeord**, mens "soccer manager"/"football manager"/"simulation" er stærkt besat (AppGoblin). FCI bør eje "tycoon/idle/club builder"-ordene og ikke kæmpe om "manager".
6. **FCI's største kendte svagheder er også genrens kendte churn-punkter:** intet efter Division 1, svage daglige udløsere og ingen notifikationer (`05` §1). Konkurrenterne løser det med sæsonreset, events, ligaer mod andre spillere og prestige.

---

## 2. Konkurrentoversigt

| Titel (udgiver) | Type | Kerne-loop | Monetisering | Rating/omfang | Klagetemaer |
|---|---|---|---|---|---|
| **Top Eleven** (Nordeus/Take-Two) | Online manager, PvP | Træning, taktik, auktioner, daglige kampe, sæsoner | F2P, tokens (premium), tilfældige genstande | "300 mio. registrerede brugere" (Nordeus). DE-peak $180K/uge, Q2 2025 (Sensor Tower) | Pay-to-win, token-pres, tokens ikke leveret, sæsonreset ophæver fremskridt |
| **Online Soccer Manager (OSM)** (Gamebasics) | Online manager med rigtige ligaer | Overtag en rigtig klub, transfers, taktik, ligaer med venner | F2P, Boss Coins, loot-mærkning, reklamer, Boss Pack op til $99,99 | 4,6 på Google Play, 2,66 mio. anmeldelser (25/26). ~61K ratings US App Store | Boss Coins knappe og lette at spilde, krav om premium til basale funktioner, gratis coins krediteres ikke |
| **Football Manager 26 Mobile** (SI/Netflix) | Premium-dyb manager | Transfers, kontrakter, budget, udvikling, moral | Kræver Netflix-abonnement. Ingen reklamer eller IAP | 4,8 (KR-butik, antal ukendt) | Ingen uafhængige anmeldelser fundet |
| **Soccer Manager 2026** (Invincibles) | Manager | Klassisk manager | F2P + IAP | ~4.838 anmeldelser, 65,7 % positive (NLP-estimat) | Gendannelse af køb, monetisering skævvrider konkurrence |
| **Soccer Club Management 2026** (Go Play Games, tidl. Club Soccer Director) | Chairman/manager | Ejer en klub, ansætter træner, 32 ligaer | F2P + coins | Ny titel, få ratings | 2020-anmeldelse: "man vælger ikke selv hold/taktik", kan føles uden ansvar |
| **Football Chairman Pro / Pro 2** (Underdog) | Chairman fra non-league | Ansæt/fyr manager, transfers, pokaler. 30-sæsoners karriereloft i gratisudgave | Freemium: Pro låser loft op og tilføjer cup-turneringer | "2 mio.+ downloads" (egen påstand) | "Programmeret til at snyde for at sælge IAP" (enkeltanmeldelse) |
| **Idle Eleven** (Gaminho) | Idle-fodbold | Idle-indtægt offline, træn spillere, swipe & tap-kampe, klankrige | F2P, reklamer, premium | 4,7 (14K ratings US) | Aggressiv reklame-gating, grind på høje niveauer, svag fastholdelse efter første rampe |
| **Idle Soccer Story** (Gaminho) | Idle-RPG, anime-stil | Rejse, taktiske kampe, offline | F2P | ~2,6K ratings | Grind, reklamer |
| **Idle Football Tycoon** (Lazy Boy) | Idle-tycoon, køb klubber | Køb og opgradér klubber | F2P, "ingen påtrængende reklamer" | 4,4 (555 ratings) | Ønske om auto-tap, "mere tycoon end forventet" |
| **Retro Bowl / Retro Goal** (New Star Games) | Arkade-sport + let manager | Kort kamp + sæsonstyring | Ingen reklamer. Retro Goal: $1,99 "Unlimited" | Retro Bowl 4,8 (916K ratings) | Retro Goal: betalingsmur efter 30 min (senere ændret) |
| **AdVenture Capitalist / Idle Miner Tycoon** (generiske idle-hits) | Ren idle-tycoon | Køb, automatisér, prestige | Rewarded ads + IAP | AdCap: $20 mio.+ brutto og 33,6 mio. downloads (Sensor Tower, 2018). Idle Miner: 100 mio.+ downloads på Google Play | Gentagelse efter få prestiger |
| **Eatventure-typen** | Idle-restaurant | Opgradér stationer, lås næste by op, events | Rewarded ads, battle pass, IAP | **Antagelse:** top-grossing idle 2023–25. Ikke verificeret i denne session | **Antagelse:** reklametæthed, energi-/eventpres |

**Kilde:** se §9. Cellerne med "Antagelse" er ikke verificeret.

### 2.1 Kerneloops (syntese)

- **Manager-loop (Kilde):** daglig kamp → taktik/træning → transfermarked (ofte auktion med premiumvaluta) → sæsonafslutning/reset. Fastholdelse kommer fra *socialt pres* (venneligaer, klaner, PvP) og *sæsonrytme*.
- **Idle-loop (Kilde + Antagelse):** opgradér → automatisér → offline-indtægt → væg → prestige med multiplikator. Fastholdelse kommer fra *timers/offline-kister*, *rewarded multipliers*, *events* og *nye "verdener"* (byer, miner). Prestige er dokumenteret central i AdVenture Capitalist og Idle Miner, men kritiseres for at "føles ens efter få prestiger".
- **FCI-loop (kodeanalyse i `10` §0):** rekruttér børn → træn → forfrem gennem 5 afdelinger → senior + stadion → liga (20 divisioner). Det er *mere systemisk* end idle-konkurrenterne og *mindre krævende* end manager-spillene. Det er differentieringen.

### 2.2 Monetiseringsmønstre

| Mønster | Hvem | FCI i dag | Vurdering |
|---|---|---|---|
| Premiumvaluta til transfers/auktioner | Top Eleven, OSM | Nej | Undgå. Det er genrens største klagekilde. |
| Loot/tilfældige genstande | OSM, Top Eleven (mærket "random items") | Nej | Undgå. Det er også et regulatorisk risikoområde (Antagelse: EU/DK-debat om loot boxes). |
| Rewarded multipliers (×2 offline, boost) | Idle-genren | Svag ($20/24 t) | **Største uudnyttede mulighed** |
| Battle pass/sæsonpas | Idle-hits (Antagelse) | Nej | Passer naturligt til FCI's sæsonstruktur, hvis passet kun er kosmetisk/komfort |
| Engangs "fuld version"/fjern reklamer | Retro Goal, Football Chairman Pro | Remove Ads | God. Kan udvides til en "Supporter Edition". |
| Abonnement uden IAP | FM Mobile (Netflix) | – | Ikke relevant, men viser, at "ingen pay-to-win" har en premium-målgruppe |

### 2.3 Fastholdelseskroge hos konkurrenterne

Daglige kampe/sæsoner (Top Eleven, OSM); venneligaer (OSM); klankrige (Idle Eleven); daglige stadionaktiviteter og fan-loyalitet (Top Eleven 2026); årlig ny udgave med nye data (FM, Chairman Pro 2, Soccer Club Management); prestige (idle-hits); events/sæsonpas (Antagelse for Eatventure-typen); TikTok-viralitet med korte, delbare øjeblikke (Retro Bowl, Kilde).

**Benchmark (Kilde, GameAnalytics 2025, alle mobilspil):** D1-median ca. 22 % og top 10 % ca. 40 %. D7-median 3,4–3,9 % og top 10 % ca. 11–12 %. D30-median ca. 0,7 % og top 10 % 2,5–4 %. Hybrid-casual hævdes at have 25–35 % D7 (én leverandørkilde, usikkert). **Antagelse:** idle-tycoons ligger over medianen på D7/D30 på grund af offline-indtægt, men under på D1.

---

## 3. Klagetemaer: hvad spillere hader (og hvad FCI kan love)

| Tema | Evidens | FCI-status | Markedsførbart løfte (Anbefaling) |
|---|---|---|---|
| Pay-to-win | Top Eleven, OSM, Soccer Manager, Top Football Manager | Overholdt. 1.000 pakker ender i samme plateau som 0 (`00` §2.5) | "Byg en klub, ikke en tegnebog" |
| Premiumvaluta spildes ved fejltryk | OSM (ønske om bekræftelse) | Club Cash er direkte cash. Bekræftelse ved Sell/Release findes (PR #2) | Bekræftelse på alle køb over X |
| Køb ikke leveret/gendannet | Top Eleven, Soccer Manager | Idempotens og SSV er solide (`07`), restore findes | Synlig "Restore" og kvittering i spillet |
| Aggressive reklamer | Idle Eleven, Idle Soccer | Interstitial hver 2. seniorkamp | Færre og mere forudsigelige reklamer, med rewarded ads som valg |
| Grind-væg | Idle Eleven, Idle Soccer ("kan ikke længere tjene penge") | Gældsfælde og ligastart-dyk (`00` §2.3–4) | **Skal rettes før markedsføring.** Ellers rammer vi samme klage |
| Sæsonreset sletter fremskridt | Top Eleven | Ingen reset | "Din klubs historie forsvinder aldrig" |
| Ingen ansvarsfølelse ("hyrer bare en træner") | Club Soccer Director 2020 | Manager-autopilot findes | Behold små, meningsfulde valg (kampdagsprofil, bestyrelsesmål fra `10` §12) |

---

## 4. Feature-gap-matrix

Skala: ● stærk · ◐ delvis · ○ mangler · ? ukendt. FCI = RC 1.2.0. Konkurrent-cellerne bygger på kilderne i §2. Celler uden direkte kilde er **Antagelse**.

| Feature | Top Eleven | OSM | FM Mobile | Chairman Pro | Idle Eleven | Idle-hits (generisk) | **FCI 1.2** | Gap = mulighed? |
|---|---|---|---|---|---|---|---|---|
| Ægte idle/offline-progression | ○ | ○ | ○ | ○ | ● | ● | ◐ (penge, 2 t loft. Kampe kun aktivt) | Ja: "liga skrider frem langsomt offline" (simulér først) |
| Ungdomsakademi → senior-pipeline som kerne | ◐ | ◐ | ● | ◐ | ○ | ○ | ● | **Kerne-USP** |
| Økonomisk klubbygning (afdelinger, stadion, drift) | ◐ (Campus) | ◐ | ◐ | ● | ◐ | ● | ● | USP sammen med idle |
| Visuelt voksende klubområde | ◐ (Campus-tilpasning) | ○ | ○ | ◐ (3D-stadion) | ◐ | ● | ◐ (V2 under design) | Ja, et kritisk differentieringspunkt |
| Ingen pay-to-win | ○ | ○ | ● | ◐ | ? | ◐ | ● | **USP**, brug i ASO |
| Rigtige licenser/klubber | ◐ | ● (navne) | ● (PL-licens) | ● (data) | ○ | – | ○ (permanente fiktive navne) | Nej. Fiktivt er en fordel (ingen licens, egen identitet) |
| Pokalturnering | ● | ● | ● | ● (Pro) | ? | – | ○ | Ja (`10` §3) |
| Transfermarked | ● | ● | ● | ● | ◐ | – | ○ | Kun let variant. Undgå auktions-/valutamodel |
| Internationale turneringer | ● | ◐ | ● | ● (Pro) | ? | – | ○ | Senere, som slutspilsmål |
| Klubhistorik/rekorder/Hall of Fame | ◐ | ◐ | ● | ◐ | ○ | ○ | ◐ (sæsonhistorik 20) | **Ja, billigt og stærkt for tilknytning** |
| Mål efter topdivision (prestige/ny sæson) | ● (sæsonreset) | ● | ● | ◐ (30-års loft) | ? | ● (prestige) | ○ | **Kritisk hul** |
| Daglig udløser/notifikationer | ● | ● | ◐ | ◐ | ● | ● | ○ | **Kritisk hul** |
| Rewarded ads med reel værdi | ◐ | ● | – | ? | ● | ● | ○ ($20) | Ja |
| Sociale funktioner (venner/klaner) | ● | ● | ○ | ○ | ● | ◐ | ○ | Senere. Asynkron og let |
| Delbare øjeblikke (TikTok-venlige) | ◐ | ○ | ○ | ○ | ○ | ◐ | ○ | **Ja: "klub-timelapse"** |
| Offline uden netforbindelse | ○ | ○ | ● | ● | ● | ● | ● (lokal save) | Ja, et markedsføringsargument |
| Personlige spillerhistorier | ◐ | ○ | ● | ○ | ○ | ○ | ◐ (navne/identitet) | Ja: "fra akademi til legende" |

**Konklusion (Anbefaling):** FCI har tre forsvarlige USP'er: **akademi-pipelinen**, **idle-klubøkonomien** og **fair monetisering**. Der er fire kritiske huller, som konkurrenterne alle har: **mål efter Division 1**, **daglige udløsere**, **meningsfulde rewarded ads** og **delbare øjeblikke**.

---

## 5. Positionering

**Positioneringsudsagn (Anbefaling):**
> *For fodboldfans, der elsker at se noget vokse, men ikke har tid til taktiktavler og transferkrige, er Football Club Inc. det idle-tycoonspil, hvor du bygger en hel klub, fra den første ungdomsspiller til stadion og topdivision. I modsætning til manager-spil, hvor tegnebogen vinder, og idle-spil, hvor fodbold bare er pynt, er alt i FCI forbundet: dine talenter bliver din økonomi, og din økonomi bliver dine trofæer. Betaling giver et forspring, aldrig sejren.*

Kort tagline-kandidat (EN, til butik): **"Build the club that can afford to win."** Den ligger direkte på grundprincippet.

**Kategorivalg (Anbefaling):** Primær **Games › Simulation**, sekundær **Games › Sports**. Begrundelse: manager-titlerne ligger under Games (AppGoblin), og "simulation" er genrens dominerende søgeord. Idle-tycoons konkurrerer i Simulation. Sports-kategorien er domineret af fodboldsimulation/live-score, hvor FCI drukner. **Antagelse:** Simulation har lavere top-chart-tærskel i DK/Norden end Sports-fodbold. Verificér i App Store Connect.

---

## 6. Målsegmenter

| Segment | Beskrivelse | Hvad de vil have | Hvad de hader | Prioritet |
|---|---|---|---|---|
| **A. "Tidsfattig fodboldfan"** (25–45, ex-FM/Top Eleven-spiller) | Har spillet manager-spil, men mangler tid | Fremskridt uden daglig tvang, fodboldfølelse, historie | Pay-to-win, sæsonreset, 3 timers taktik | **1 (kerne)** |
| **B. Idle/tycoon-spiller** (bred, 18–40) | Spiller idle-hits og kender prestige | Tal der vokser, automatisering, offline-gevinst, visuel vækst | Reklamevægge, grind-vægge | **2 (volumen)** |
| **C. Nordisk/dansk lokal-patriot** | Bredt, kan lide "lille klub bliver stor" | Underdog-fortælling, dansk sprog/kultur (Antagelse: dansk lokalisering findes ikke endnu) | Engelsk tung UI | 3 (soft launch/PR) |
| **D. Premium-/"ingen reklamer"-køber** | Betaler gerne én gang for ro | Engangskøb, intet pres | Abonnementer, consumable-pres | 3 (høj ARPPU) |

**Antagelse:** Segment A har den højeste LTV-ratio (betaler for Remove Ads og en supporterpakke), og B giver volumen via rewarded ads.

---

## 7. App Store: kategori og søgeordslandskab

| Søgeord (EN) | Konkurrence | Relevans | Anbefaling |
|---|---|---|---|
| soccer manager / football manager | Meget høj. Top Eleven, OSM, FM, SM2026 og mange "Manager 2026"-titler | Mellem | Kun i undertitel/keyword-felt, ikke i titel |
| simulation | Høj (7K–24K konkurrerende apps ifølge AppGoblin) | Høj | Keyword-felt |
| football tycoon / soccer tycoon | **Lav. Ingen resultater i ASO-søgning.** Få direkte titler (Idle Eleven, Idle Football Tycoon) | Meget høj | **Allerede i titlen. Behold.** |
| idle football / idle soccer | Lav–mellem. Gaminho-titler dominerer | Meget høj | Keyword-felt + undertitel |
| club builder / build stadium / youth academy | **Antagelse:** lav | Høj | Undertitel-kandidat: "Build Academy, Stadium & Club" |
| no pay to win / offline football game | **Antagelse:** lav volumen, høj konvertering | Høj | Beskrivelse + skærmbillede-tekst |

**Observation (Kilde):** Den årlige navngivning ("2026") er en genre-konvention hos SM, FM, Chairman og Soccer Club Management. **Anbefaling:** FCI skal *ikke* årstalsmærkes. Det vil bryde den evige klubhistorie, som er en USP. Brug i stedet in-app-events (App Store In-App Events) ved sæsonstart (august) og VM/EM-somre til at fange det årlige søgeboost.

**Organisk markedsføring (Kilde):** Retro Bowls gennembrud kom fra App Store-featuring + TikTok i september 2021. Delbart indhold er en dokumenteret vækstmotor for indie-sportsspil.

---

## 8. Forslag (5–8)

Skala: Spillerværdi 1–5 · Tid S/M/L/XL · Risiko lav/mid/høj · Indtjening 1–5 · Principtjek.

### F1. "Fair Play"-positionering i butik og onboarding — **Anbefaling**
Gør "ingen pay-to-win" til et eksplicit, verificerbart løfte: skærmbillede-tekst, en kort "Sådan tjener vi penge"-side i More-fanen og tydelig købsbekræftelse. Det rammer genrens største klagetema direkte (§3).
- Spillerværdi 3 · Tid **S** · Risiko lav (kun hvis løftet holdes. `00` dokumenterer det) · Indtjening 3 (konvertering, ratings) · **Principtjek:** ✅ forstærker "forspring, ikke garanti".

### F2. Klub-timelapse og delbare øjeblikke — **Anbefaling**
Et genereret 10–15 sek. klip/billede af klubområdet "dengang vs. nu", plus et kort ved oprykning ("Fra 12 tilskuere til 8.000"). Ingen konkurrent i matrixen har det (§4). Det er en direkte TikTok/Instagram-kanal, og det bygger på det visuelle V2-arbejde.
- Spillerværdi 4 · Tid **M** (kræver at V2-klubområdet er tilstandsbundet, hvilket det er) · Risiko lav–mid (performance ved rendering på enhed) · Indtjening 3 (organisk UA) · **Principtjek:** ✅ "simplicitet foran". Kun kosmetik, ingen økonomipåvirkning.

### F3. Rewarded ads med reel værdi ("Sponsoraftale") — **Anbefaling**
Erstat $20-belønningen med en *procentuel* bonus: fx ×2 på næste offline-udbetaling eller X minutters nettoindtægt, med loft pr. dag. Det matcher genrens hovedmotor (73 rewarded views/bruger) uden at blive pay-to-win, fordi bonussen skalerer med egen klub og har et dagligt loft. Det samme løft bør gives til Remove Ads-købere uden reklame (findes allerede som mønster).
- Spillerværdi 4 · Tid **S–M** · Risiko mid (økonomiændring kræver simulering og ejergodkendelse, jf. `06`) · Indtjening 5 · **Principtjek:** ✅ hvis det er cappet og procentuelt. ⚠ ikke stakbart med pakker.

### F4. Mål efter Division 1: "Klubæra" (prestige med bevaret historie) — **Anbefaling**
Konkurrenterne løser slutspillet med sæsonreset (hadet), 30-års loft (Chairman) eller prestige (idle-hits, "føles ens"). FCI kan kombinere: Når Div 1 er vundet, kan man *frivilligt* starte en ny "æra" med en permanent klubarv. Historik, trofæer, legender og stadionets udseende bevares, og man får en lille permanent bonus. Næste æra har en ny modifikator (fx "lille budget", "kun akademi"), så forløbet ikke føles ens.
- Spillerværdi 5 · Tid **L–XL** · Risiko høj (økonomi, save-migrering, golden tests) · Indtjening 4 · **Principtjek:** ✅ "svært at optimere". ⚠ skal simuleres mod `design-long-arc.ts`.

### F5. Klubhistorik, rekorder og "Akademi-legender" — **Anbefaling**
Billigste tilknytningsfeature: kompakte snapshots af sæsoner, topscorere (kosmetisk afledt hash, jf. `10` §10) og pensionerede akademispillere i et galleri. FM har dybden, idle-spillene har intet (§4). Det understøtter USP'en "fra akademi til legende" og giver indhold til F2.
- Spillerværdi 4 · Tid **M** · Risiko lav (RNG-isolation jf. `10` §13) · Indtjening 2 · **Principtjek:** ✅.

### F6. Daglig rytme uden tvang: lokale notifikationer + "Kampdagsbrev" — **Anbefaling**
Opt-in lokale notifikationer (offline-kasse fuld, sæsonfinale, oprykningskamp) og én daglig valgfri beslutning (fx bestyrelsesønske eller sponsor-valg). Konkurrenterne har alle daglige udløsere (§2.3). FCI har ingen (`05` §1.3). Undgå streak-straf.
- Spillerværdi 4 · Tid **S–M** · Risiko lav · Indtjening 3 (D7/D30) · **Principtjek:** ✅ "nemt at spille", ingen straf for fravær.

### F7. Supporter Edition (engangskøb) i stedet for flere consumables — **Anbefaling**
Inspireret af mønstret hos Retro Goal/Chairman Pro (engangs-"fuld version"): Remove Ads + kosmetisk klubpakke (stadionfarver, supporterbanner) + udvidet historik. Det rammer segment D og A og undgår consumable-træthed.
- Spillerværdi 3 · Tid **S** (produkt i RevenueCat, kosmetik) · Risiko lav–mid (prisstrategi, kræver ejergodkendelse og ingen ændring af eksisterende køb) · Indtjening 4 · **Principtjek:** ✅ intet gameplay-forspring ud over eksisterende Remove Ads-fordel.

### F8. Sæsonbegivenheder synkroniseret med virkelighedens fodboldkalender — **Anbefaling**
App Store In-App Events ved sæsonstart (aug.), juleprogram (dec.) og VM/EM (sommer 2026 er forbi, EM 2028 er næste). Spillet får en tidsbegrænset pokal med kosmetisk trofæ. Det fanger søgeboostet uden at årstalsmærke appen.
- Spillerværdi 3 · Tid **M** (kræver pokalsystem fra `10` §3) · Risiko mid · Indtjening 3 · **Principtjek:** ✅ hvis præmier er kosmetiske/engangs (jf. `10` om pakkeværdi).

**Prioritering (Anbefaling):** F1 → F6 → F3 → F5 → F2 → F7 → F8 → F4. De fire første er "fix the funnel" før enhver markedsføring. F2 er den organiske vækstmotor. F4 er den langsigtede retention-ramme.

---

## 9. Udfordringer til andre roller og roadmap

1. **Til Monetization/Live-ops: Fristelsen til at kopiere manager-genrens premiumvaluta.** Hvis nogen foreslår en "Club Cash"-auktion i et transfermarked eller tilfældige spillerpakker, rammer vi præcis genrens største klagetema og loot box-debatten. Et transfermarked bør kun bruge almindelige penge og have deterministiske priser.
2. **Til Retention/Game Design: Sæsonreset eller hård prestige ødelægger USP'en.** Top Eleven får klager over, at sæsonreset ophæver fremskridt. Prestige skal *bevare* historik og visuel klub (F4). Ellers mister vi "din klubs historie forsvinder aldrig".
3. **Til Marketing/ASO: Markedsfør ikke før ligastart-dykket og gældsfælden er rettet.** Idle-konkurrenterne får 1-stjernes anmeldelser for "kan ikke længere tjene penge". FCI har samme mønster ved time 3–5 (`05` §1.1) og en gældsfælde (`00` §2.4). Betalt eller viral trafik ind i det hul brænder ratings af, som vi ikke får tilbage.
4. **Til Innovation/Feature-roadmap: For mange manager-features udvander idle-identiteten.** Pokal, transfers, internationale turneringer og sociale ligaer er alle "manager-genre". Hvis det hele kommer på én gang, bliver FCI et svagere Top Eleven. Hver ny feature bør testes mod: "Kan den spilles med ét tryk og give mening offline?"
5. **Til Visual/UX: Det visuelle klubområde er en forudsætning for markedsføring, ikke pynt.** Top Eleven investerer i stadiontilpasning (Campus). Uden en tydelig "før/efter"-klub har FCI intet at vise på TikTok eller i skærmbilleder. V2 skal prioriteres over flere systemer.
6. **Til roadmap generelt: Benchmarks er usikre.** Retention-tal i §2.3 er for alle mobilspil, og leverandørtal (hybrid-casual D7 25–35 %) er ikke uafhængige. Sæt egne mål efter TestFlight-/soft-launch-data, ikke efter disse.

---

## 10. Kilder (hentet via websøgning 4. december 2026)

- Sensor Tower, top-5 fodboldspil pr. land 2025 (Top Eleven-omsætning): https://sensortower.com/blog/2025-q2-unified-top-5-soccer%20games-revenue-de-60129cb7241bc16eb8b7b23c · https://sensortower.com/blog/2025-q1-android-top-5-soccer%20games-revenue-us-60129cb7241bc16eb8b7b23c
- Nordeus, Top Eleven 2026-opdatering (Campus, Fan Loyalty), 18. aug. 2025: https://nordeus.com/press-releases/top-eleven-launches-massive-2026-update/ · https://www.pocketgamer.com/top-eleven/2026-update/
- Top Eleven-klager: https://www.sikayetvar.com/en/top-eleven-us/top-eleven-exploits-players-with-unfair-token-system · https://justuseapp.com/en/app/459035295/top-eleven-manager-de-football/reviews · https://www.pocketgamer.biz/the-iap-inspector/62768/a-new-season-the-monetisation-of-top-eleven/
- OSM App Store: https://apps.apple.com/US/app/id400201466
- FM26 Mobile: https://www.netflix.com/tudum/articles/football-manager-26-mobile-game-news · https://apps.apple.com/us/app/0/id6446123740
- Soccer Manager 2026: https://justuseapp.com/en/app/6449935779/soccer-manager-2025-football/reviews · https://marlvel.ai/apps/soccer-manager-2026-football (automatisk analyse, lav pålidelighed)
- Soccer Club Management 2026 / Club Soccer Director: https://apps.apple.com/us/app/football-club-management-2026/id6752708527 · https://goombastomp.com/club-soccer-director-pro-2020-review/
- Football Chairman Pro: https://apps.apple.com/app/id992140496 · https://apps.apple.com/app/id6499549945
- Idle-fodbold: https://apps.apple.com/us/app/-/id1458335828 · https://apps.apple.com/app/id1639381096 · https://apps.apple.com/us/app/-/id1489088529 · https://apps.apple.com/au/app/idle-soccer/id1388117629 · https://grand-screen.com/games/idle-eleven-soccer-tycoon/
- Idle-hits: https://sensortower.com/blog/adventure-capitalist-revenue · https://mobilefreetoplay.com/tag/idle-game/ · https://apps.apple.com/app/1116645064
- Retro Bowl/Goal: https://www.pocketgamer.biz/f2p-scores-a-win-with-retro-goals-monetisation-strategy-changes · https://apps.apple.com/app/1478902583
- Benchmarks: https://appdevelopermagazine.com/mobile-casual-benchmarks-report-2025/ · https://gamedevreports.substack.com/p/gameanalytics-mobile-gaming-benchmarks · https://gamegrowthadvisor.com/glossary/retention/
- ASO: https://appgoblin.info/apps/6449935779/keywords · https://appgoblin.info/apps/6446123740/keywords · https://appfigures.com/resources/keyword-teardowns/41-soccer/amp

**Bemærk:** `apps.apple.com` og `sensortower.com` kunne ikke hentes direkte i denne session (netværksbegrænsning). Tal fra disse domæner er gengivet fra søgeresultatuddrag og bør verificeres manuelt.
