# 05 – Fastholdelse (Player Retention): Football Club Inc. – Idle Football Tycoon

Rolle: Player Retention Specialist. Kun analyse; ingen eksisterende repo-filer er ændret. Tal
stammer fra mine egne simuleringer mod den aktuelle motor (se Metode) eller fra kodelæsning.
Der findes ingen rigtige brugerdata i repoet; **"churn-tidspunkter" er afledt af simulation og
design, ikke målt på spillere.**

---

## 1. Sammenfatning (topfund)

1. **Kritisk – Største frafaldsrisiko ligger ved ligastart (aktiv time ~3–5).** Efter 2–3 timers
   opbygning møder spilleren: indtægt der falder til $3–9/min og derefter ≤ $0, 12–16 tilskuere,
   $5–9 pr. kamp, ofte en tabende første sæson, pauser på 10–20 min uden noget at købe – og samtidig
   begynder interstitials hver 2. kamp.
2. **Kritisk – Ingen indhold efter Division 1.** Casual-spiller (30 min/dag) når Div 1 på dag 57–69,
   en engageret (2 t/dag) på dag 16. Derefter findes ingen mål, milestones eller systemer.
3. **Høj – Svage tilbagevendingsudløsere.** Ingen push/lokale notifikationer (ingen
   `expo-notifications` i appen), ingen daglig belønning, ingen begivenheder. Den eneste
   realtids-udløser er en $20-annoncebelønning pr. 24 t, som efter første time svarer til < 30 s
   indtægt. Stadionets sponsorbonus tæller kun **aktiv** tid og kan derfor ikke "vente" på spilleren.
4. **Høj – Belønningen ved hjemkomst bliver mindre, jo længere man spiller (dag 1–7).** 2 t offline
   giver +$4.770–9.818 på dag 1–3, men kun +$901–1.874 på dag 7, fordi nettoindtjeningen falder efter
   ligastart. Welcome back-kortet bliver altså et dårligere budskab over tid.
5. **Høj – Lange milestone-tørkeperioder:** ~2 aktive timer mellem første senior og første ligakamp;
   ~15 aktive timer (≈4–5 uger casual) mellem Div 10 og Div 1.
6. **Middel – Kerneprogressionen kræver at appen er åben.** En sæson = 60 aktive minutter; offline
   giver kun penge (max 2 t). For et "idle"-spil er det en forventningsbrist, som bør kommunikeres
   positivt eller kompenseres.

---

## 2. Metode

- **Kodelæsning:** offline/genoptagelse og toasts (`context/GameContext.tsx:164-252`), offline-regler
  (`engine.ts:565-629`), milestones og forslag (`engine.ts:635-671`), HUD (`components/ui.tsx:63-106`),
  guide (`FirstSteps.tsx`), sponsor/annoncer (`Stadium.tsx:121-125`, `SponsorMessage.tsx`,
  `adPolicy.ts:38-90`, `InterstitialPacer.tsx:24`), `.agents/memory/offline-principles.md`,
  `club-shop-principles.md`, `balance.md`. Søgning efter notifikationer/daglige belønninger gav intet.
- **Simuleringer** (`CLAUDE_REVIEW/simulations/`, kør fra repo-rod med
  `artifacts/api-server/node_modules/.bin/esbuild <fil> --bundle --platform=node --outfile=<x>.cjs && node <x>.cjs`):
  - `design-sessions.ts` – 4 sessionsmønstre i 120 dage (6×5 min, 3×10 min, 2×30 min, 1×120 min
    pr. dag; sessioner fordelt over 16 vågne timer + 8 t nat), motorens `reconcile` mellem sessioner,
    motorens "manager"-autopilot hvert 10. s i sessionen.
  - `design-early-timeline.ts`, `design-first-league.ts`, `design-long-arc.ts` (se 02-game-design.md).
- **Begrænsninger:** Autopiloten er en grådig "drømmespiller" (reagerer hvert 10. s, køber ikke
  kontorer). Rigtige spillere er langsommere i sessionen, men tidspunkternes rækkefølge og
  størrelsesorden er robuste, fordi pre-liga-forløbet er deterministisk og ligaen er tidsbundet
  (5 min/kamp).

---

## 3. Sessionsløkken

**Kerneløkke (før liga):** tjen kontingent → hæv kapacitet → rekruttér → træn → forfremmelse →
åbn afdeling. HUD-chips foreslår altid næste handling (`engine.ts:649-671`); i de første 30 min er
der en meningsfuld handling hvert 1–3. minut. **Det fungerer godt.**

**Kerneløkke (efter liga):** træn seniorer / udvid stadion → se kampresultat hvert 5. min → sæson
efter 12 kampe (60 min) → op/ned. Tempoet er låst til uret; investeringer ændrer vinderchancen, ikke
tempoet.

**Session-anatomi (vurdering ud fra simulation):**
- 5-minutters session efter ligastart = 1 kamp + evt. et køb. Med interstitial hver 2. kamp
  (`adPolicy.ts:38`) ser en spiller med 2 korte sessioner ofte en reklame pr. session.
- Hjemkomst: Welcome back-kort (hvis ≥ 60 s væk, `GameContext.tsx:209`) med regnskab, derefter
  samme HUD. Kortet fortæller ikke, hvad pengene nu kan bruges til.

---

## 4. Tilbagevendingsudløsere (inventar)

| Udløser | Hvordan | Styrke | Evidens |
|---|---|---|---|
| Offline-indtjening | Op til 2 t pr. fravær, ingen kampe | Stærk dag 1–3, svag derefter, irrelevant sent | `engine.ts:565-629`; `index.tsx:41-53` |
| Sponsor message (annonce) | $20 pr. 24 t | Meget svag (< 30 s indtægt efter time 1) | `lib/api-zod/src/shop.ts:55`; `SponsorMessage.tsx:238` |
| Stadium sponsorbonus | max($25, 10 min netto), loft $1.000, nedkøling 60 **aktive** min | Ikke en udløser (tid går ikke offline) | `engine.ts:435-436,768`; `Stadium.tsx:121-125` |
| Pension-advarsler | Toast ved sæsonslut | Kun i appen | `engine.ts:351-354` |
| Push/lokale notifikationer | Findes ikke | – | ingen `expo-notifications` |
| Daglig belønning/streak/events | Findes ikke | – | – |

Konklusion: spillet har **ingen aktiv grund til at vende tilbage på et bestemt tidspunkt** ud over
"offline-loftet er nået efter 2 t", og det fortælles ikke uden for appen.

---

## 5. Mål på kort, mellemlang og lang sigt

| Horisont | Mål i spillet | Synlighed | Vurdering |
|---|---|---|---|
| Kort (min) | Næste chip: kapacitet, træning, forfremmelse, afdeling | HUD-chips, FirstSteps | God |
| Mellem (timer) | 11 seniorer + stadion → liga; oprykning hver sæson | "SENIOR XI x/11", tabel | God før liga; svag efter (en sæson = 60 min, kun førstepladsen rykker op) |
| Lang (dage/uger) | Div 10 ($2.000), Div 1 ($50.000) | Milestones under More | Svag: kun to mål, faste beløb, intet efter Div 1 |

---

## 6. Milestones og tidslinje

Aktive minutter fra `design-early-timeline.ts` (pre-liga identisk for alle seeds) og kalenderdage fra
`design-sessions.ts`:

| Begivenhed | Aktive min/timer | 6×5 min/dag | 3×10 min/dag | 2×30 min/dag | 1×120 min/dag |
|---|---|---|---|---|---|
| First steps, A proper club | 0 min | dag 1 | dag 1 | dag 1 | dag 1 |
| Youth / Talent / Academy | 10 / 18 / 38 min | dag 1 | dag 1 | dag 1 | dag 1 |
| Senior åbnet | 73,5 min | dag 1 (sess. 2) | dag 1 (sess. 2) | dag 1 (sess. 2) | dag 1 |
| Ligaberettiget | 186,5 min (134,7 med tidligt stadion) | dag 1 (sess. 4) | dag 1 (sess. 3) | dag 1 (sess. 2) | dag 1 |
| Første sæson / oprykning | ~4,1 / ~5 t | dag 3 | dag 3 | dag 2 | dag 2 |
| Div 15 | – | dag 13 | dag 15 | dag 6 | dag 5 |
| Div 10 | sæson 12–15 (~15–18 t) | dag 29 | dag 33 | dag 11 | dag 7 |
| Div 1 | sæson 30–31 (~33–34 t) | dag 57 | dag 69 | dag 23 | dag 16 |
| Efter Div 1 | – | **intet** | **intet** | **intet** | **intet** |

Bemærk: offline-penge gør pre-liga-fasen meget hurtigere i kalendertid for casual-mønstre (liga på
dag 1 efter 15–30 aktive minutter + 2–3 offlineperioder). Efter ligastart bestemmer forgrundstiden
alene tempoet.

---

## 7. Churn-risikopunkter

| ID | Alvor | Tidspunkt (aktiv / casual) | Hvad sker der | Evidens |
|---|---|---|---|---|
| R-1 | **Middel** | 0–2 min / første session | Første hovedknap "Sign a player" er grå (5/5); første tekst er offline-regler; guidetrin 1 er allerede "done" | `index.tsx:54,91-92`; `FirstSteps.tsx:17-21` |
| R-2 | **Høj** | 74–187 min / dag 1 sess. 2–4 | Lang opbygning til ligaen uden milestones (~2 t); for aktive spillere 16 min stadion-ventetid hvis stadion ikke er købt | `engine.ts:635-647`; `design-early-timeline.ts` |
| R-3 | **Kritisk** | 187–360 min / dag 1–7 | Ligastart: indtægtsfald ($45 → $3–9 → ≤$0/min), $5–9/kamp, 12–16 tilskuere, 2 sejre i 12 kampe (seed 1), 10–20 min pauser uden mulig handling, interstitials hver ~10 min | `design-first-league.ts`; `adPolicy.ts:38`; `config.ts:8,70-71` |
| R-4 | **Høj** | dag 3–7 casual | Welcome back-beløbet falder fra ~$9.400 til ~$900–1.900 pr. 2 t – negativ feedback ved hjemkomst | `design-sessions.ts` |
| R-5 | **Høj** | sæson ~15–31 (~15 t) / dag 29–69 casual | Div 10 → Div 1 uden milestones; styrkevækst bremses af 7,5 %/niveau træningspris | `engine.ts:400-403,645-646`; `design-long-arc.ts` |
| R-6 | **Middel** | ~16 sæsoner efter første seniorer | Pensioneringer; små trupper (11) fryser ligaen midt i sæsonen og UI'et kalder den "historisk" | `league.tsx:222-224`; `design-first-league.ts` |
| R-7 | **Kritisk** | efter ~33 t / dag 16–69 | Div 1 nået: intet nyt mål; kontanter uden formål; permanent "Sold out"-toast hver kamp | `engine.ts:189,533,545`; `GameContext.tsx:251` |

---

## 8. Anbefalinger

### (a) Små, sikre rettelser (UI/tekst, ingen økonomi- eller save-ændringer)
1. **"Næste mål"-kort efter ligastart:** behold FirstSteps-formatet som sæsonmål ("Vind
   Division 19: 3 point efter førerholdet", "2 kampe tilbage"). Data findes i `L.table`.
2. **Welcome back med handling:** tilføj én knap til den bedste aktuelle handling (første element fra
   `suggestions()`), så hjemkomstpengene straks bliver til fremskridt.
3. **Tydelig "Matches only while open"-indramning:** gør det til en fordel i UI ("Din kamp venter på
   dig – du går aldrig glip af et resultat"), i stedet for en regel i en hjælpetekst
   (`league.tsx:139`).
4. **Dæmp gentagne advarsler** (én gang pr. sæson pr. type) – `GameContext.tsx:251`.
5. **Frossen liga-tekst** ("League paused") og varsel én sæson før truppen falder under 11
   (`league.tsx:222-224`, `squad.tsx:130-136`).
6. **Fjern offline-loftet fra første skærmlinje** (`index.tsx:54`); vis det kun i Welcome back-kortet.

### (b) Ændringer, der kræver ejerens godkendelse
1. **Lokale notifikationer (opt-in):** "Offline-loftet på 2 t er nået", "Næste kamp er klar".
   *Begrundelse:* spillet har ingen udløser uden for appen; 2-timers loftet er et naturligt
   tilbagekaldspunkt. Kræver `expo-notifications`, tilladelsesdialog og privatlivs-tekst.
2. **Gør ligastarten belønnende** (R-3): økonomisk løft ved ligaindtræden (se 02-game-design (b)1),
   en "debut-pakke" (f.eks. gratis første kampagne og sponsorbonus ved første kamp), og **ingen
   interstitials i den første ligasæson**. *Begrundelse:* højeste frafaldsrisiko lige efter det største
   opbygningsmål; ændrer monetiseringstidspunkt.
3. **Sponsorbonus på realtidsur** (i stedet for aktiv tid) og skaleret i minutter af netto som
   cash-shop-stigen. *Begrundelse:* giver en reel daglig/timevis grund til at vende tilbage uden at
   give succes – i tråd med "forspring, ikke succes". Skal vurderes mod `club-shop-principles.md`.
4. **Flere og skalerede milestones** (R-2, R-5): 3/6/9 seniorer, stadion bygget, første sejr i ny
   division, hver femte division, X sæsoner uden nedrykning; belønning i minutter af netto.
5. **Slutspil efter Div 1** (R-7): trofæskab/mesterskabstæller, sæsonpokal, rekorder og "legende"-
   spillere; evt. prestige-/"ny æra"-mekanik. *Begrundelse:* casual-spillere rammer muren efter ~2
   måneder, engagerede efter ~2–3 uger.
6. **Begrænset kamp-"indhentning" ved hjemkomst** (f.eks. op til 2 kampe afvikles straks ved
   genoptagelse). *Begrundelse:* giver idle-følelsen tilbage uden at bryde konkurrencebalancen; strider
   mod nuværende offline-princip ("Matches and seasons advance only during active play") og kræver
   derfor eksplicit ejerbeslutning.
7. **Daglig/ugentlig opgave** (f.eks. "Vind 3 kampe", "Sælg 50 halstørklæder") med beskeden belønning.
   *Begrundelse:* giver kortsigtede mål midt i lange divisionsklatringer; skal holdes gratis og uden
   købspres jf. cash-shop-principperne.
