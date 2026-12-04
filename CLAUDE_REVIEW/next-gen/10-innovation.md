# Next-gen 10 – Innovation: hvad konkurrenterne ikke har, set i lyset af 1.2.0 L1

**Rolle:** Innovationsspecialist · **Basis:** RC 1.2.0 (`d33e6e6`, Expo `~58.0.16`, RN 0.88.1) · **Bygger på:** `CLAUDE_REVIEW/10-innovation.md`, `11-roadmap-draft.md`, `12-udviklingsplan.md`, `league-system/15`+`16`, `test-results/rc-1.2.0-qa.md`, visual-grounds V2 (`01-layout-design.md`).
**Status:** Analyse og design. Ingen kode, økonomi, saves eller konfiguration er ændret. Ingen simulering er kørt i denne runde; tal markeret **Antagelse** skal måles, før de bruges.

Mærkning: **Gennemført (kodeanalyse)** = læst i koden på `d33e6e6` · **Antagelse** = ikke målt · **Anbefaling** = mit forslag til ejeren.

---

## 1. Status: L1 har allerede leveret halvdelen af den gamle innovationsliste

**Gennemført (kodeanalyse).** Den gamle 1.2-pakke i `11-roadmap-draft.md` §3 ("rekorder, Hall of Fame, historikbog") er i praksis bygget som datalag i L1, bare ikke som oplevelse:

| Gammel idé (10/11) | Hvad 1.2.0 L1 faktisk har (`game/league/types.ts`) | Hul, der er tilbage |
|---|---|---|
| Rekorder (#7) | `ls.rec` pr. afdeling: største sejr/nederlag, sejrs- og ubesejret-stime, point/mål i en sæson, sæsonens topscorer. Vises som "record"-noter i kampdagsbanneret (`views.ts` `matchdayMoments`). | Senior har ingen tilsvarende rekordtavle i `ls`; ingen samlet "rekordbog". |
| Hall of Fame (#6) | `ls.car` (karrierer for alle nuværende spillere, stints pr. afdeling, kampe, mål, peak) og **`ls.alu` – 300 tidligere spillere** med sti, kampe, mål og seniortal (`alumniKeep: 300`). | **Alumni-data vises ingen steder** (grep i `app/` og `components/`: kun topscorerlisten læser `alu` for et navn). Data om "klublegender" findes, men spilleren ser dem aldrig. |
| Historikbog (#5) | Permanent arkiv `ls.arc` (trofæer, bedste placering pr. afdeling), holdhistorik (`hist` 40 sæsoner, `top`), sæsonbegivenheder `ls.sev`, playoff-resultater `ls.po`, CLUB FIRST-milepæle `ls.ms`. | Ingen fortælling: alt er tabeller og én-linjes noter. |
| Legacy-milepæle (#11) | 5 ligamilepæle à i alt $60 (`LEAGUE_CONFIG.milestones`) + badges. | Stadig intet mål efter Senior Division 1. |

Det betyder, at **innovationen ikke længere er at gemme klubbens hukommelse, men at gøre den til en fortælling, en identitet og noget, man viser andre.** Det kan ingen af de idle-fodboldspil, jeg kender, fordi de ikke har varige, navngivne spillerkarrierer på tværs af fem afdelinger. **Antagelse** (ingen systematisk konkurrentgennemgang i denne runde; markedsrollen bør bekræfte).

Andre fund, der former forslagene:

1. **Gennemført (kodeanalyse):** Kampe og sæsoner kører kun i aktiv tid (`cal.next` er en deadline i `g.activeSeconds`). Offline er der kun indtjening op til 2-timers-loftet. → En "Live Activity for kampdag" ville vise et ur, der står stille, når appen er lukket. Det er en principkonflikt, ikke en teknisk detalje.
2. **Gennemført (kodeanalyse):** API-serveren har kun `health` og `shop` (`artifacts/api-server/src/routes`). Der er ingen konti, ingen klubprofiler på serveren og ingen moderation. → Alt "socialt" skal enten være peer-to-peer eller kræver ny backend, privatlivspolitik og UGC-regler.
3. **Gennemført (kodeanalyse):** Ingen `expo-notifications`, ingen app group, ingen widget-target i `app.json`. Signeringen er netop lagt om til et eget Apple Distribution-certifikat (`testflight/19-egen-signering.md`). Nye capabilities (App Groups, extension-targets) betyder nye provisioning-profiler. Det er en reel driftsrisiko lige nu.
4. **Gennemført (data fra `league-system/16`):** Med `capPriority: 'merit'` skifter klubbens Division 1-hold i 50 % af afdelingssæsonerne (balanced), og 45 % af skiftene går tilbage inden for 5 sæsoner. Bogstaverne skifter 1,5 gange pr. afdelingssæson. **Holdnavne/bogstaver er derfor et dårligt anker for en fortælling.** Spillere og afdelinger er stabile, hold-id'er er ikke. Alt nedenfor fortæller derfor om *spillere* og *afdelinger*.

---

## 2. Forslag (7)

Skala: spillerværdi og indtjening 1–5 · tid S ≤ 3 dage, M 1–2 uger, L 3–5 uger, XL > 5 uger · risiko lav/mid/høj.

### I1 – Klubbens krønike og Legendernes mur ⭐ (topforslag, prototype-spec i §3)

En automatisk skrevet, kapitelopdelt krønike om klubben ("Kapitel 3: Akademiet tager over, sæson 14–22"), bygget 100 % af data, der allerede findes i `ls` og `g.league.history`. Tilknyttet en **Legendernes mur**: de største spillere fra `ls.alu`/`ls.car` med karrierebane fra Children til Senior. De øverste legender får en **statue på forpladsen** i klubverdenen (V2-layoutets forplads ved stadion), afledt af reel tilstand. Krønikekort kan deles som billede.

- **Spillerværdi 5** · **Tid M** (fase A) · **Risiko lav** · **Indtjening 2** (organisk deling, ingen direkte salg)
- **Principtjek:** Nemt at spille ✔ (kun læsning). Kompleksitet bagved ✔ (kapiteldetektion, legendescore). "Byg en klub" ✔ (fejrer egen udvikling). Pay-to-win ✔ (ingen økonomi).
- **Expo-gennemførlighed:** Ren JS/RN. Deling kræver `captureRef` (react-native-view-shot) og `expo-sharing`. Begge er dokumenteret i Expo-SDK'et (docs.expo.dev/versions/latest/sdk/captureRef/, …/sdk/sharing/). Begge er native moduler, altså nyt binært build, men ingen nye capabilities eller tilladelser.
- **Anbefaling:** 1.3, før pokal. Det har den laveste risiko og bruger L1-investeringen, som spilleren i dag ikke ser.

### I2 – Klub-DNA: en identitet, der opstår af dine valg

Klubben får 1–2 synlige identitetstræk, der **beregnes** af, hvordan spilleren faktisk har spillet, og som kan ændre sig langsomt. Eksempler:
- "Akademiklub": andel hjemmeavlede seniorer, `Career.k === 0`.
- "Folkets klub": fans pr. kapacitet, kampdage med høj tilfredshed.
- "Forretningsmaskinen": kontorer, VIP og varesalg relativt til løn.
- "Ungdomsfabrikken": flere stigehold, playoff-sejre.
- "Ældrerådet": gennemsnitsalder på seniorholdet.

DNA vises på klubkortet, i krøniken ("En akademiklub af sjældent format") og som farvetone i klubverdenen (bannere på forpladsen).

- **Spillerværdi 4** · **Tid S–M** · **Risiko lav** (mid hvis det får effekt) · **Indtjening 1**
- **Principtjek:** Svært at optimere ✔: der findes ingen "bedste" DNA, og spillerne vil diskutere deres. **Ingen spilmæssig bonus i første version.** En bonus ville skabe en dominerende strategi og kræve et nyt 6-seed-sweep.
- **Expo:** Ren JS. Beregning som memoiseret view-funktion, intet nyt save-felt (fase 1). En historik over DNA-skift kan senere blive en lille ring i `ls`.
- **Anbefaling:** Sammen med I1. DNA er krønikens "røde tråd".

### I3 – Supporterstemmer: tre fangrupper med hukommelse

`g.fans` er i dag ét tal. Forslaget deler det **kun i præsentationen** i tre grupper med stemme og humør:
- "Gamle garde": husker legender og hader nedrykning.
- "Familierne": reagerer på pris, tilfredshed og udsolgte varer.
- "Ultras": derbyer, stimer og hjemmeavlede debutanter.

Efter kampdag og sæson vises én kort replik ("Gamle garde: 'Første titel siden Mbeki-æraen!'"), og crowd-andelen i klubfarver på kampdag (V2 §6) farves efter gruppernes humør.

- **Spillerværdi 4** · **Tid M** · **Risiko lav** (kosmetisk) / **høj** hvis humør påvirker efterspørgsel · **Indtjening 1**
- **Principtjek:** Simpelt foran ✔. Den eksisterende satisfaction-/fan-model (`engine.ts` l. 205–562) må ikke dubleres. Humør beregnes af den, og ikke omvendt.
- **Expo:** Ren JS. Repliker genereres med afledt hash (`identityHash`), aldrig `g.rng`.
- **Anbefaling:** 1.3–1.4, kosmetisk. Det er "det levende samfund", der giver kampdagen ansigter uden ny økonomi.

### I4 – Udfordringskort: asynkrone venskabskampe mod andre spilleres klubber, uden server

Spilleren kan dele et **udfordringskort** (link `club-empire://challenge/<payload>` + billede). Payloaden er et lille, signeret-uden-hemmelighed snapshot: klubnavn, farver, crest-parametre, seniorstyrke, top-3 legendenavne og et seed. Modtageren åbner linket og spiller én **venskabskamp** lokalt. Resultatet er deterministisk ud fra begge seeds, så begge sider kan se det samme resultat, hvis afsenderen også åbner modtagerens kort. Ingen præmie, ingen tabel og ingen reklame. Resultatet gemmes i krøniken ("Venskabskamp mod FC Fjordby, 3–1").

- **Spillerværdi 4** · **Tid M** · **Risiko mid** · **Indtjening 3** (stærkeste organiske vækstmekanik: hver deling er en invitation)
- **Principtjek:** Pay-to-win ✔ (ingen belønning, så købt styrke giver kun pral). Privatliv ✔: ingen server, ingen konto, ingen data om andre end det, afsenderen selv vælger at dele. Klubnavne er brugerindhold, men vises kun for en modtager, der selv åbner linket. **Antagelse:** Det holder os uden for App Store-reglernes krav om moderation af UGC (filter, rapportering, blokering, guideline 1.2), fordi der ikke er nogen offentlig visning. Dette skal App Store-rollen bekræfte.
- **Expo:** `scheme: "club-empire"` findes allerede i `app.json`. Deep links via `expo-linking`/expo-router (docs.expo.dev/guides/deep-linking/). Universelle links (https) ville kræve et domæne og en `apple-app-site-association` og er derfor fase 2. Snapshot-format, versionering og afvisning af ugyldige kort skal følge samme strenghed som `parseSave()`.
- **Risiko:** En manipuleret payload kan kun give en mærkelig modstander. Kortet må aldrig skrive til save ud over én krøniklinje (cappet ring).
- **Anbefaling:** 1.4. Det er den ene sociale feature, der er forenelig med "ingen konti, ingen betalte tjenester".

### I5 – Hjemmeskærm-widget "Klubtavlen" (ikke Live Activity)

En lille og mellemstor iOS-widget med:
- crest og klubfarver;
- **"Kassen er fuld kl. 14:32"** (tidspunktet, hvor 2-timers offline-loftet nås);
- seneste seniorresultat og ligaplacering;
- dagens krønikelinje.

Data skrives ved hver app-pause med `updateTimeline`. Widgetten viser altså noget, der er sandt, også når appen er lukket, fordi offline-indtjeningen er tidsbaseret, og kampene ikke er.

- **Spillerværdi 3** · **Tid M–L** (inkl. signering) · **Risiko mid–høj** (drift) · **Indtjening 2** (retention dag 7/30, synlighed på hjemmeskærmen)
- **Principtjek:** Nemt ✔. Ærligt ✔ (ingen falsk "kamp i gang"). Ingen FOMO-nedtællinger til tilbud.
- **Expo-gennemførlighed (kilde: docs.expo.dev/versions/latest/sdk/widgets/, SDK 58, anbefalet `~58.0.31`):**
  - `expo-widgets` understøtter iOS-hjemmeskærm-widgets, Lock Screen-widgets og Live Activities, skrevet med `@expo/ui/swift-ui`.
  - Kræver development/EAS-build og en **app group** (default `group.<bundleId>`). Data sendes med `updateSnapshot`/`updateTimeline`.
  - Begrænsninger: komponenterne kører i en isoleret runtime (ingen hooks, imports eller modulkonstanter), kun Expo UI-komponenter, og iOS 17+ kræver `containerBackground`.
  - Konsekvens: crest-tegningen fra `ClubBrand.tsx` kan ikke genbruges direkte. Den skal eksporteres som PNG til `widgetsDirectory`.
- **Live Activities:** **Anbefaling: fravælg.** Matchday-tid står stille uden for appen. En Live Activity ville enten lyve eller blot vise et frosset ur. Den eneste ærlige variant ("offline-loftet fyldes") er bedre som widget-timeline.
- **Risiko:** Ny App Group-capability betyder ny provisioning-profil på det netop etablerede egne certifikat. Det skal ikke blandes ind i den første App Store-release. Kræver også privacy manifest-gennemgang af det delte data (lokalt, ingen tracking).
- **Anbefaling:** 1.4 eller senere, efter 1.2/1.3 er stabile i App Store. **Før widgetten** bør lokale notifikationer komme (`expo-notifications`, lokale triggers virker uden server, docs.expo.dev/versions/latest/sdk/notifications/): "Kassen er fuld", "Næste kamp er klar". Tid S, ingen ny capability ud over tilladelsesdialogen. `05-player-retention.md` har efterspurgt det siden 1.1.

### I6 – Arvtagere: legendernes ekko i næste generation

Når en legende (I1) går på pension, kan der **sjældent** dukke en rekrut med samme efternavn og nationalitet op i Children ("Lille Okafor, nevø af legenden"). Det har ingen spilmæssig fordel; spilleren har de samme tilfældige anlæg som alle andre. Krøniken og spillerkortet viser forbindelsen.

- **Spillerværdi 4** · **Tid S–M** · **Risiko mid** · **Indtjening 1**
- **Principtjek:** Personlig tilknytning ✔, ingen magt ✔.
- **Teknik og risiko:** Navnegenerering sker i `playerIdentity.ts` med unikhedsregler (QA: 0 dubletter over 9,6 mio. navne). Et arvtagernavn skal være et **efternavn-genbrug med nyt fornavn** og må ikke forbruge `g.rng` eller ændre den eksisterende navnesekvens. Det kræver et afledt hash pr. pensionering og en eksplicit undtagelse i navnetesten. Golden tests (`office-baseline.json`, 6-seed) skal bevises uændrede.
- **Anbefaling:** Efter I1, som lille tilføjelse.

### I7 – Kalender-kulisse: den rigtige kalender som stemning, aldrig som pres

Klubverdenen og krøniken følger den rigtige kalender **kosmetisk**: sne på banerne i december, lys i stadionet om aftenen, "sæsonpremiere"-bannere, når en ny ligasæson starter samme dag, og en årlig "klubbens fødselsdag" (dato for `createGame`) med et krønikekapitel "Et år med …".
- **Ingen tidsbegrænsede belønninger, ingen events man kan gå glip af, ingen sæsonpas.**

- **Spillerværdi 3** · **Tid S–M** (+ grafik) · **Risiko lav** · **Indtjening 2** (sæsonbestemte screenshots til App Store og TikTok)
- **Principtjek:** "Kompleksitet bagved" ✔. Bryder ikke kun-aktiv-tid, fordi intet spilmæssigt følger kalenderen.
- **Teknik:** Lokal enhedsdato. Uret kan manipuleres, men da intet har værdi, er det ligegyldigt; `gameClock.ts`' urhop-beskyttelse røres ikke. Performance skal holdes inden for V2's budget.
- **Anbefaling:** Fødselsdag og vintertema i 1.3 (billigt). Resten løbende.

### Vurderet og fravalgt
- **Apple Watch:** Der findes ingen officiel Expo-vej. Den gangbare vej er tredjeparts-pluginet `@bacons/apple-targets` (`npx create-target watch`) med SwiftUI-kode, App Groups og WatchConnectivity via fællesskabspakker. Det er et andet sprog, et andet target og en ekstra signeringsprofil for en meget lille gruppe. **Spillerværdi 1, tid L, risiko høj.** Fravælg.
- **Live Activities til kampdag:** Se I5. De er i konflikt med kun-aktiv-tid.
- **Rigtige asynkrone rivalligaer med server** (leaderboards, ghost-klubber fra andre spillere i ens division): Det kræver konti eller enheds-id, serverlagring, privatlivspolitik, moderation af klubnavne og driftsomkostninger, og det gør købt Club Cash til en ranglistefordel. **Principtjek fejler** ("betaling må ikke garantere succes" bliver synligt brudt på en rangliste). I4 giver 80 % af følelsen uden server.
- **LLM-genereret krønike:** Det ville kræve en betalt tjeneste og afsendelse af spildata, give ikke-deterministisk tekst og være svært at teste. Skabeloner med afledt hash er bedre.

### Sammenfatning

| # | Forslag | Værdi | Tid | Risiko | Indtj. | Version |
|---|---|:-:|:-:|:-:|:-:|---|
| I1 | Krønike + Legendernes mur + statuer | 5 | M | lav | 2 | **1.3 (først)** |
| I2 | Klub-DNA (ingen bonus) | 4 | S–M | lav | 1 | 1.3 |
| I3 | Supporterstemmer (kosmetisk) | 4 | M | lav | 1 | 1.3–1.4 |
| I4 | Udfordringskort via link (P2P) | 4 | M | mid | 3 | 1.4 |
| I5 | Widget "Klubtavlen" (+ lokale notifikationer først) | 3 | M–L | mid–høj | 2 | notifikationer 1.3, widget ≥ 1.4 |
| I6 | Arvtagere | 4 | S–M | mid | 1 | efter I1 |
| I7 | Kalender-kulisse uden FOMO | 3 | S–M | lav | 2 | løbende fra 1.3 |

---

## 3. Prototype-spec: I1 "Club Chronicle" + "Legends Wall"

UI-tekster er på engelsk, som ejeren foretrækker.

### 3.1 Mål og succeskriterier
- Spilleren kan på under 10 sekunder se *klubbens historie* som kapitler og navngive 3 legender. Det testes kvalitativt med TestFlight-testere, da appen ikke har analytics.
- **0 ændringer** i økonomi, `g.rng`-sekvens, golden tests, annoncepacing og offline.
- **Fase A uden nye save-felter.** Alt afledes. Fase B tilføjer kun én lille valgfri liste.

### 3.2 Datakilder (alle eksisterende)
| Kilde | Bruges til |
|---|---|
| `g.league.history` (Senior, ≤ 120 sæsoner) | Seniorkapitlernes rygrad: division, placering, op/ned |
| `ls.arc.tro`, `ls.arc.best` | Trofæer og "bedste nogensinde" pr. afdeling |
| `ls.ms` (milepæl → matchday) | CLUB FIRSTs som kapitelstarter |
| `ls.car`, `ls.alu`, `ls.alg` | Legender, debutanter, karrierebaner (path mask) |
| `ls.tsc` | Sæsonens topscorere |
| `ls.po`, `ls.sev` | Playoff-dramaer. Blokerede oprykninger og bogstavskift samles til én linje pr. sæson, så merit-ping-pongen ikke fylder krøniken |
| `ls.rec` | Rekorder som fodnoter |

### 3.3 Kapitelmotor (ren funktion `game/chronicle.ts`, memoiseret)
`chronicle(g): { chapters: Chapter[]; legends: Legend[]; dna?: Trait[] }`

1. **Ankre** (sorteret på global tid; ungdomssæson og seniorsæson flettes via `ls.sen`-spejlingen): stiftelse, første kamp, første Senior-sæson, hver oprykning og nedrykning for Senior, første titel pr. liga, Senior Division 1, alle playoff-sejre, debut af en kommende legende, pension af en legende.
2. **Kapitelgrænser:** Nyt kapitel, når Senior-divisionen ændrer "æra" (bånd: 20–15, 14–10, 9–5, 4–2, 1). Ellers ved den første titel i en ny liga, eller når et kapitel overstiger 15 sæsoner. Maks. 12 kapitler vises. Ældre slås sammen til "The early years".
3. **Titel** fra skabelonbibliotek (ca. 40 skabeloner) valgt med `identityHash(seed + ':chap:' + startSeason)`. Det er deterministisk og bruger **aldrig `g.rng`**. Eksempler: "The Climb from Division {d}", "{Legend}'s Years", "The Academy Takes Over".
4. **Brødtekst:** 2–4 sætninger fra de stærkeste ankre (rang som `FIRST_RANK` i `views.ts`: titel > first > oprykning > rekord).
5. **Ærlighed:** Spillere med `o: 1` (fandtes før karrierelogning) skrives "tracked from {dept}". Intet opfindes, i tråd med L1's princip i `types.ts`.

### 3.4 Legendescore (Legends Wall)
`score = seniorApps + 2·seniorGoals + 0,5·youthApps + youthGoals + 15·homegrown + 10·(topScorer-sæsoner) + 20·(trofæer i spillerens stints)`
- `homegrown` = `k === 0` og ikke `o`.
- Trofæer krydses mod stint-sæsoner.
- Top 10 vises. **Antagelse:** vægtene er ukalibrerede og skal tunes med `design-long-arc.ts`-saves, så der findes 1 legende efter ca. 5 t og 5–8 efter ca. 25 t.
- **Statuer** (visuel, V2-forpladsen): 0 / 1 / 3 / 5 statuer ved 0 / 1 / 3 / 5 legender med score over tærsklen. De afledes af tilstanden, uden nyt save-felt, hvilket overholder reglen "ingen falske faciliteter". Plots tilføjes i `grounds.ts` med kollisionstest (`grounds.check.ts`).

### 3.5 Fase B (valgfri, ejerbeslutning): "Induct"
Efter hver Senior-sæson kan spilleren optage **én** nyligt pensioneret spiller i Hall of Fame. Det er en lille, følelsesmæssig beslutning uden økonomi. Lagres som `ls.hof?: number[]` (alumni-id'er, cap 50, valgfrit felt efter `ls`-revisionsreglerne i `league-system/09-migrationssikkerhed.md`: `LS_REV` 1→2 med forward-migration, og ældre builds bevarer feltet urørt som L1 allerede gør med `ls`). Optagne id'er **fritages fra `alumniKeep`-ringens udskiftning**.

### 3.6 UI
- **League-fanen:** kort "Club Chronicle" med seneste kapiteltitel og 1 linje, som åbner stack-skærmen `app/chronicle.tsx` (tidslinje, kapitelkort i klubfarver, trofæikoner).
- **Squad-fanen:** "Legends" (top 10 med karrierebane som 5 prikker, Children→Senior). Tryk åbner det eksisterende spillerkort.
- **Kampdagsbanner:** Når et anker indtræffer, ændres noten til "New chapter: …". Højst én gang pr. sæson, så banneret ikke støjer.
- **Del:** "Share chapter" bruger `captureRef` + `expo-sharing` med et kvadratisk kort på 1080×1080 med crest, kapiteltitel og 3 legender. Uden personlige data.
- **Tilgængelighed:** Hvert kapitel har én samlet a11y-label, som L1's `a11y`-felter.

### 3.7 Test og accept
- `chronicle.check.ts`:
  - Determinisme (samme save giver identisk output).
  - **`g.rng`-tilstand før/efter er identisk.**
  - Gamle saves (43 fixtures + 1.1.0-saves fra QA) giver ingen kast.
  - Tomt `ls` og frosset `ls` (`rev` > `LS_REV`) skjuler kortet.
- Ydelse: beregning < 2 ms på 1.000-timers-save (samme budgetmetode som `check:league-budget`). Kun ved fokus på skærmen, aldrig pr. tick.
- Golden: `office-baseline.json` og 6-seed-tabellen er byte-identiske.
- Krav på iPhone: billedgenerering < 1 s, og der kræves ingen ny tilladelse (`expo-sharing` bruger delearket, ikke fotobiblioteket).

### 3.8 Estimat
Motor og skabeloner ~4 dage · UI ~4 dage · statuer og grafik ~3 dage + assets (licens som `ART_LICENSE.md`) · test ~2 dage. **≈ M (2–2,5 uger).** **Antagelse.**

---

## 4. Udfordringer til eksisterende roadmap og andre rollers sandsynlige forslag

1. **`11-roadmap-draft.md` §3 (1.2) er forældet.** Rekorder, karrierer, topscorere, trofæer og arkiv findes nu (L1). Den gamle HoF-spec ("snapshot ved pension, cap ~50") ville dublere `ls.alu` (300). **Anbefaling:** Stryg 1.2-punkterne "Rekorder", "Hall of Fame" og "data til historikbog" fra planen, og erstat dem med *præsentation* (I1). Ellers bygges et parallelt, inkonsistent datalag.
2. **Merit-reglen undergraver identitet.** Ejeren har valgt 'merit', og det respekteres. Men 50 % Division 1-skift pr. afdelingssæson betyder, at "Youth A" ikke er en stabil karakter. Enhver rolle, der foreslår *holdbaseret* identitet (holdrivaler, holdlegender, "dit A-hold"), bygger på sand. **Anbefaling:** Fortællinger skal hænge på spillere og afdelinger. Hvis ejeren vil have holdidentitet, er "top-half hold" (doc 16: skift 0,50→0,26) værd at genoverveje, men det er en sportslig beslutning, ikke min.
3. **Retentionsrollen vil sandsynligvis foreslå daglige login-belønninger, streaks og tidsbegrænsede events.** I et spil med 2-timers offline-loft og kun-aktiv-tid er det FOMO, der straffer casual-spillere. Det skubber også mod "betal for ikke at miste streaken". **Udfordring:** Brug de ærlige tilbagevendingsudløsere: lokale notifikationer ("kassen er fuld"), nye krønikekapitler og arvtagere.
4. **Monetiseringsrollen kan foreslå kosmetisk butik eller sæsonpas til crest, statuer og DNA-bannere.** Kosmetik er pay-to-win-sikkert, men **statuer og DNA må aldrig kunne købes**. Deres værdi er, at de er *fortjent* og afledt af tilstanden (V2-princippet "ingen falske faciliteter"). Et sæsonpas strider desuden mod "ingen abonnementer" i 12-udviklingsplan.
5. **Marketing og App Store vil ønske delbare øjeblikke og ranglister.** Delekort (I1/I4) er sikre. **Offentlige ranglister og klubnavne på en server er UGC** med moderationskrav og privatlivsoplysninger i App Store-mærket. Det er også et sted, hvor købt Club Cash bliver synligt "succes". Fravælg, eller hold strengt peer-to-peer.
6. **Game design-rollen vil sandsynligvis foreslå pokal for alle afdelinger nu, hvor ungdomsligaer findes.** Fire ungdomsafdelinger med parallelle grupper giver allerede mange kampe pr. matchday (`check:league-budget`: 60 hold 1,36 ms af 2 ms). En pokal på tværs af afdelinger presser både ydelsesbudgettet og kampdagsbanneret, som allerede prioriterer 6+ kategorier. **Anbefaling:** Pokal kun for Senior i første omgang, som i 11 §3.
7. **Widget/Live Activity som "hurtig gevinst" er en fejlvurdering.** Den tekniske del er nem med `expo-widgets`. Det svære er App Group-capability, ny provisioning-profil på det netop byggede egne certifikat og en ærlig dataoplevelse. Lav lokale notifikationer først.

---

## 5. Kræver ejerbeslutning
1. Skal L1's alumni-data gøres synlige som Legends Wall og Chronicle i 1.3 (I1, ingen økonomi)?
2. Klub-DNA: rent identitet (anbefalet) eller med en lille effekt (kræver sweep)?
3. Fase B "Induct" (`ls.hof`, `LS_REV` 2): ja eller nej?
4. Udfordringskort (I4): accept af brugergivne klubnavne i delte links uden server? App Store-rollen skal bekræfte UGC-vurderingen.
5. Lokale notifikationer i 1.3 (tilladelsesdialog + privatlivstekst)?
6. Widget og App Group: først efter, at den egne signering har kørt stabilt i mindst én App Store-release?
7. Bekræft fravalg af Apple Watch, Live Activities og serverbaserede ranglister.

## Kilder
- Expo widgets/Live Activities, SDK 58: https://docs.expo.dev/versions/latest/sdk/widgets/
- Expo notifications (lokale triggers uden server): https://docs.expo.dev/versions/latest/sdk/notifications/
- Expo sharing / captureRef: https://docs.expo.dev/versions/latest/sdk/sharing/ · https://docs.expo.dev/versions/latest/sdk/captureRef/
- Deep linking: https://docs.expo.dev/guides/deep-linking/
- Apple Watch via tredjepart (ikke officiel Expo): https://github.com/EvanBacon/expo-apple-targets
- Kode: `artifacts/club-empire/game/league/{types,config,milestones,views}.ts`, `game/engine.ts`, `app.json`, `artifacts/api-server/src/routes/`.
