# 02 – Game Design-gennemgang: Football Club Inc. – Idle Football Tycoon

Rolle: Game Designer. Kun analyse; ingen eksisterende repo-filer er ændret. Alle tal herunder er
fra simuleringer, jeg selv har kørt mod den aktuelle motor (`artifacts/club-empire/game/*.ts`),
eller fra direkte kodelæsning. Hvor noget er en vurdering og ikke en måling, står det eksplicit.

---

## 1. Sammenfatning (topfund)

1. **Kritisk – Klubben bliver fattigere i det øjeblik, ligaen starter.** Nettoindtjeningen topper
   på ca. $44–47/min (minut 45–60) og falder til $3–9/min ved ligastart (minut ~187) og til ≤ $0 i
   sæson 2. De første ligakampe giver $5–9 netto pr. kamp (12–16 tilskuere på 40 pladser). Det er
   det modsatte af ejerprincippet *"build a club that can afford to win the league"*.
2. **Høj – Kontingentstrukturen belønner at lade være med at udvikle spillere.** Kontingent
   Children $1 → Youth $3 → Talent $2 → Academy $0,5 → Senior $0 + løn. En "Youth-farm", der aldrig
   forfremmer videre, tjener **$320/min efter 6 timer mod −$0,50/min** for den målrettede
   autopilot. HUD'ens gratis, guldfarvede "Promote N"-chip skubber spilleren den "dyre" vej uden at
   vise, at indtægten falder.
3. **Høj – Ligaen (spillets overskrift) er låst i ~2¼–3 aktive timer.** Optimal grådig spiller:
   Senior åbner ved 73,5 min, 11 seniorer ved 170 min, ligaberettiget ved 186,5 min (134,7 min hvis
   stadion købes tidligt som guiden foreslår). Mellem første senior og første kamp går der ~2 timer
   uden et eneste milestone.
4. **Kritisk (langsigtet) – Der er intet spil efter Division 1.** Div 1 nås i sæson 30–31 (~33–34
   aktive timer). Derefter: ingen nye mål, ingen trofæer/pokal/rekorder, kontanter står stille på
   ~$3,4 mio., styrken flader ud (115–145), og mesterskaber er tilfældige (0–5 titler på 30 sæsoner).
   "Top flight"-belønningen på $50.000 svarer til ~10 minutters indtjening.
5. **Høj – Ligaen kan fryse midt i en sæson, og UI'et kalder så den igangværende sæson
   "historisk".** En klub med præcis 11 seniorer frøs efter 192 kampe (~16 sæsoner) pga.
   pensioneringer; `FrozenLeague` viser da "From before the current league rules".
6. **Middel – Kampoplevelsen er tynd.** En kamp er en 5-minutters nedtælling, et resultatbanner og
   ~12 s fejring på kortet. Ingen beslutninger før kampen; eneste håndtag er træning. Interstitials
   (hver 2. seniorkamp) starter præcis samtidig med ligaen.
7. **Middel – Kontorerne er tjekliste-indhold.** Faste priser ($1–750) gør dem ubetydelige tidligt
   og gratis sent; Recruitment Office rekrutterer kun, når der er ledig kapacitet (0 offline-rekrutter i
   alle mine sessionssimuleringer); balance-autopiloten køber dem aldrig (1/11 efter 60 sæsoner).
8. **Middel – Første skærm starter med en deaktiveret hovedknap** ("Sign a player", 5/5 kapacitet)
   og en juridisk-agtig linje om offline-loftet som det første, spilleren læser.

---

## 2. Metode

- **Kodelæsning:** `game/engine.ts` (økonomi, liga, milestones, forslag), `config.ts`, `offices.ts`,
  `grounds.ts`, `sim.ts`; skærmene `app/(tabs)/index|squad|league|business|more.tsx`; komponenterne
  `FirstSteps.tsx`, `ui.tsx` (HUD/forslagschips/banner), `Stadium.tsx`, `OfficePanel.tsx`,
  `SponsorMessage.tsx`, `InterstitialPacer.tsx`, `adPolicy.ts`; `context/GameContext.tsx`
  (tick, offline, toasts); noter i `.agents/memory/*.md` og `VERSION_1_1_REPORT.md`.
- **Simuleringer** (alle i `CLAUDE_REVIEW/simulations/`, køres fra repo-rod med
  `artifacts/api-server/node_modules/.bin/esbuild <fil> --bundle --platform=node --outfile=<x>.cjs && node <x>.cjs`):
  - `design-early-timeline.ts` – motorens egen "manager"-autopilot (`sim.ts:autopilot`) handler hvert
    10. sekund; snapshots ved 1–360 min, første-gangs-tidspunkter og pauser uden mulig handling.
    Kørt for 4 seeds. Før ligaen er forløbet deterministisk (ingen RNG før kampe), derfor identiske
    tider på tværs af seeds.
  - `design-fee-paradox.ts` – autopilot vs. "Youth-farm" vs. "FirstSteps-følger" (køber stadion så
    snart guiden viser trin 3).
  - `design-first-league.ts` – de første 14 ligakampe kamp for kamp + pensioneringstest.
  - `design-long-arc.ts` – 60 sæsoner for 3 seeds (Div 1-tidspunkt, slutspil, hvad der kan købes).
  - `design-sessions.ts` – realistiske sessionsmønstre med motorens offline-afregning (`reconcile`, 2 t loft).
- **Begrænsninger:** Autopiloten er grådig og ikke en menneskelig spiller: den bruger alle penge på
  træning, køber kun Recruitment Office, og den bygger stadion sent. Tider er **aktive minutter**
  (appen åben). Intet er testet på en fysisk enhed, og UI'et er ikke kørt i denne gennemgang; UI-fund
  er udledt af koden.

---

## 3. Spillerrejsen minut for minut

Startstilstand (`engine.ts:205-230`): $25, 5 Children (lvl 1), 1 træner, 5 bolde, 5 kit, 1 af
resten → kapacitet `min(5,5,5,10,10,10)=5`, netto $4,45/min.

### 0–5 minutter
- **Ser:** Modal "Found your club" (navn/farver) → Club-skærmen. Header: kontanter $25, HUD
  "NET +$4.45/min" og "SENIOR XI 0/11". Første tekst under HUD'en er offline-loftet
  (`index.tsx:54`). Derefter guld-boks "LEAGUE LOCKED · DIV 20 · 0/11 Senior" (`index.tsx:55-68`),
  isometrisk klubkort, og **"Sign a player $2 · 5/5" deaktiveret** (`index.tsx:91-92`).
- **Guide** "Road to league football 1/5": trin 1 "Training ground fits your squad" er allerede
  *done*, fordi 5 ≤ 5 (`FirstSteps.tsx:17-21`); aktuelt trin er "Train your first player".
- **Kan:** HUD-chips (`engine.ts:649-671`) viser "+ Coaches $8" og "Train X $2". Kapacitet kræver
  at alle bundne ressourcer hæves: træner $8 + bolde $3 + kit $3 = $14 → kapacitet 10, derefter 5
  rekrutter à $2. Autopiloten gør dette i sekund 0 og står med $1.
- **Målt:** ved 5 min: 10 Children, netto $8,75/min, kontanter ≈ $7; næste mål (Youth) koster
  clubhouse $20 + lockers $10 + pitch $25 + åbning $25 = $80.

### 5–15 minutter
- Youth åbnes ved **10,0 min** (milestone "The next generation" +$30), Talent ved **17,7 min**.
- Ved 15 min: 9/6/0/0/0 spillere, netto $25,30/min. Spillet føles godt her: hver 1–3 min er der en
  ny køb/forfremmelse; længste pause 2,8 min.

### 15–30 minutter
- Fortsat stigende indtjening (netto $38/min ved 30 min). Autopiloten forfremmer aggressivt
  (1/1/18/0/0 ved 30 min). Kapacitet 20.
- Pauser 2–3 min. Ingen milestone mellem "youth" (10 min) og "academy" (37,8 min).

### 30–60 minutter
- Academy åbnes ved **37,8 min** (+$250). Netto topper ved ~$46,75/min (45 min).
- Herfra begynder indtjeningen at falde (43,75/min ved 60 min), fordi spillere flyttes fra Youth
  ($3) til Talent ($2) og Academy ($0,5) (`config.ts:8`).
- Længste pause: **6,5 min ved 67 min** (sparer til Senior: åbning $266 + facilitetsniveau 5).

### 60 minutter og frem (til ligaen)
| Tid (aktiv) | Hændelse | Netto/min |
|---|---|---|
| 73,5 min | Senior åbnes, første senior (+$500) | ~$44 |
| 90 min | 4/11 seniorer | $38,9 |
| 120 min | 10/11 seniorer, kapacitet låst på 45 | $32,6 |
| 170,3 min | 11 seniorer; **16,2 min ventetid** på stadion ($150) | $9,3 |
| 186,5 min | Stadion → ligaberettiget | ~$7 |
| 191,5 min | Første kamp | |
| 246,5 min | Første sæson slut | $3,6 |
| 306,5 min | Første oprykning (2 af 4 seeds inden 6 t) | ≈ $0 |
| 360 min | Sæson 3 | **−$0,50** |

FirstSteps-følgeren (køber stadion så snart trin 3 vises) er ligaberettiget ved **134,7 min** – så
guidens rækkefølge er rigtig; autopilotens sene stadionkøb er en sim-svaghed, ikke et UI-problem.

Efter ligastart har autopiloten gentagne pauser på **5–20 min uden en eneste mulig handling**
(f.eks. tre pauser à 10 min fra 261–291 min i første seed og 20 min fra 286,5 min i andet), fordi indtægten er nær nul.

---

## 4. Systemgennemgang

### 4.1 Rekruttering og spillerudvikling
- Kerneløkken (rekruttér → træn → forfremmelse ved lvl 3/6/10/15 → åbn næste afdeling) er klar og
  hurtig i den første halve time. Godt.
- **Kapacitet** er en "min over 6 ressourcer" (`engine.ts:239-246`); man skal hæve alle bundne
  ressourcer for +5 pladser (`business.tsx:72` "All tied limits must increase"). Chips og
  Business-skærmen viser flaskehalsen, men det er reel front-kompleksitet.
- **Kontingentparadokset** (`config.ts:8`, `engine.ts:274`): forfremmelse ud over Youth sænker
  indtjeningen; seniorer koster løn (`engine.ts:331-335`). Målt: Youth-farm $320/min vs.
  autopilot −$0,5/min efter 6 t (`design-fee-paradox.ts`). Squad viser kun kontingentet for den
  aktuelle afdeling (`squad.tsx:128`), ikke ændringen ved forfremmelse.
- **Hold/Team view** er rent organisatorisk (`engine.ts:242-245`) men har egen toggle og kort
  (`squad.tsx:103,146-156`) – kompleksitet foran uden konsekvens.
- **Seniorkarrierer** (alder, 5 % lønstigning, pension fra 33) skaber god midtspils-spænding, men
  med præcis 11 seniorer fryser ligaen efter ~16 sæsoner (se 4.5).

### 4.2 Klubadministration (kontorer)
- 11 engangskøb med procent-effekter (`offices.ts:4-16`), pris pr. kontor fast
  (`offices.ts:22-23`, `config.ts` `officePrices`). Forhåndsvisning før køb er god
  (`OfficePanel.tsx:207-217`).
- Tidligt er effekterne usynlige (Ticket +5 % af $5 kampindtægt = $0,25/kamp); sent er priserne
  ubetydelige ($180 mod $5.000+/min) → ingen beslutning, bare "køb alle".
- Recruitment Office ($60) rekrutterer kun ved ledig kapacitet (`engine.ts:577`); i praksis er
  kapaciteten fuld, så kontoret gør næsten intet – også offline (0 rekrutter i alle sessionsmønstre).
- Balancemålene i `balance.md` er kalibreret med en autopilot, der ikke køber kontorer
  (`sim.ts:41`), så kontorernes faktiske balancevirkning er ikke dækket af balance-sweepet.

### 4.3 Stadion og faciliteter
- Stadion $150 (`config.ts:17`) er rimeligt prissat og visuelt belønnende (living-club-world).
- Før ligaen kan toiletter/boder/parkering/stewards/fanshop/marketing allerede købes
  (`engine.ts:751-757` gater kun tribuner/VIP), og Business åbner som standard på Stadium-fanen
  (`business.tsx:29`). Stewards koster løn uden nytte før ligaen.
- **Lagerøkonomien** er irrelevant i Div 20: efterspørgsel = betjente fans × 0,0025–0,04, afrundet
  (`engine.ts:370-373`) → 0 enheder ved 12–16 tilskuere. Kompleksitet uden effekt i de første timer.
- **Slutspil:** tribuneniveau-pris vokser 1,45× (`config.ts:19`); ved 7.240 pladser koster næste
  tribune $2,08 mio., mens fans når 237–256k (efterspørgsel ≈150k). Resultat: en permanent
  "Sold out: … fans turned away"-advarsel hver kamp (`engine.ts:189,533`), vist som toast
  (`GameContext.tsx:251`) hvert 5. minut.

### 4.4 Kampoplevelsen
- Kamp hver 5. min mens appen er åben, 12 runder/sæson (`config.ts:51-52`, `league.tsx:139`).
- Feedback: banner med score/haptik (`ui.tsx:108-140`), ~12 s fejring + tilskuere på kortet
  (`grounds.ts:197-200`), rapport med økonomi i League. Det er pænt men passivt.
- Ingen valg før kampen (opstilling, taktik, fokus, kaptajn); eneste håndtag er træning (league.tsx
  tekst "Train them in Squad to tip the odds").
- Debut: vinderchance 44–55 %, styrke 1,0 vs. 0,8–1,5. Seed 1 vandt 2 af de første 12 kampe (1 uafgjort, 9 tab) – en
  skuffende første sæson efter 3 timers opbygning.
- Interstitial efter hver 2. seniorkamp (`adPolicy.ts:38`) = hver ~10 min, fra første ligakamp.

### 4.5 Ligaer og langsigtede ambitioner
- 20 divisioner à 7 hold, kun vinderen rykker op (`engine.ts:545`). Autopilot: Div 10 i sæson
  12–15, **Div 1 i sæson 30–31 (≈33–34 aktive timer inkl. 3,1 t før ligaen)** – i tråd med
  `balance.md`-målet (25–30).
- **Efter Div 1:** ingen oprykning (`engine.ts:545` `L.division > 1`), ingen trofæer, pokal eller
  rekordliste; League-historik viser kun de seneste 20 sæsoner (`league.tsx`). Styrken flader ud,
  fordi træningsprisen vokser 7,5 %/niveau (`config.ts:12`, `engine.ts:400-403`); 1–3 nedrykninger
  pr. 30 sæsoner giver lidt spænding, men intet nyt at stræbe efter. Kontanter står på ~$3,4 mio. =
  ~470 min indtægt uden noget meningsfuldt at bruge dem på.
- **Frossen liga:** falder seniorantallet under 11 (pension/salg/kapacitet), stopper kampene
  (`engine.ts:251-261,582`), og `FrozenLeague` viser den igangværende tabel under "Historical –
  From before the current league rules" (`league.tsx:184,222-224`). Målt: 11-mands klub frøs efter
  192 kampe.

### 4.6 Offline-indtjening set fra spilleren
- Én universel 2-timers grænse, ingen kampe offline (`engine.ts:565-629`). "Welcome back"-kortet
  (`index.tsx:41-53`) er ærligt og detaljeret, men regnskabsagtigt (indtægt, udgifter, rekrutterings­
  omkostning, kildeur) – uden "hvad kan jeg nu gøre for pengene".
- **Før ligaen er offline den dominerende motor:** 2 t offline = +$4.770–9.818 på dag 1–3, mere end
  en hel aktiv time. Derfor bliver casual-spillere ligaberettigede allerede i 3.–4. session på dag 1.
- **Efter ligastart falder offline-værdien brat:** +$901–1.874 pr. 2 t på dag 7 (nettoindtægten er
  faldet). Spilleren ser altså mindre "Welcome back"-belønning, jo længere hen de er.
- Ligaprogression er 100 % forgrundstid: en sæson = 60 aktive minutter, uanset investering.

---

## 5. Fund

| ID | Alvor | Fund | Evidens |
|---|---|---|---|
| GD-1 | **Kritisk** | Økonomisk "dal" ved ligastart: netto fra ~$45/min til $3–9/min og ≤0 i sæson 2; kampe giver $5–9 netto | `config.ts:8,70-71`; `engine.ts:274,279,427-431,489`; `design-early-timeline.ts`, `design-first-league.ts` |
| GD-2 | **Høj** | Kontingent falder ved forfremmelse; Youth-farm $320/min vs. målrettet spil −$0,5/min (6 t). Promote-chip viser ikke indtægtstab | `config.ts:8`; `engine.ts:652`; `squad.tsx:124,128`; `design-fee-paradox.ts` |
| GD-3 | **Høj** | Liga låst i 135–187 aktive min; ~96 min fra første senior til 11 uden milestones | `engine.ts:251-261,635-647`; `design-early-timeline.ts` |
| GD-4 | **Kritisk** (langsigtet) | Intet slutspil efter Div 1 (~33 t); $50k-belønning ≈ 10 min indtægt; kontanter uden formål; tilfældige titler | `engine.ts:545,646`; `design-long-arc.ts` |
| GD-5 | **Høj** | Liga fryser midt i sæsonen ved <11 seniorer, og UI kalder sæsonen "historisk" | `league.tsx:78,184,222-224`; `engine.ts:251-261,582`; `design-first-league.ts` |
| GD-6 | **Middel** | Tynd kampoplevelse; ingen beslutninger før kamp; interstitials starter med ligaen | `ui.tsx:108-140`; `grounds.ts:197-200`; `adPolicy.ts:38` |
| GD-7 | **Middel** | Kontorer er tjekliste: faste priser, usynlige/ubetydelige effekter, Recruitment Office næsten virkningsløst, ikke i balancesweep | `offices.ts:4-23`; `engine.ts:577`; `sim.ts:41` |
| GD-8 | **Middel** | Første skærm: deaktiveret hovedknap, offline-loft som første tekst, guidetrin 1 auto-"done" | `index.tsx:54,91-92`; `FirstSteps.tsx:17-21`; `engine.ts:217-218` |
| GD-9 | **Middel** | To "sponsor"-belønninger med forvirrende navne og værdier: Stadium-bonus lover "$500–1000" men giver $25–150 tidligt og max $1000 sent; nedkøling tæller kun aktiv tid. Club-shop "Sponsor message" = $20/24 t | `engine.ts:435-436,764-771`; `Stadium.tsx:121-125`; `lib/api-zod/src/shop.ts:55`; `SponsorMessage.tsx:238` |
| GD-10 | **Middel** | Permanent "Sold out"-toast hver kamp i slutspillet (efterspørgsel ~150k vs. 7.240 pladser) | `engine.ts:189,533`; `GameContext.tsx:251`; `config.ts:19` |
| GD-11 | **Lav** | Milestone-belønninger skalerer ikke (first-win $10, promoted $100, div-10 $2.000) | `engine.ts:635-647` |
| GD-12 | **Lav** | Holdvisning uden spilmæssig effekt | `engine.ts:242-245`; `squad.tsx:103,146-156` |
| GD-13 | **Lav** | Stadionydelser/lager kan købes før ligaen uden nytte; Business åbner på Stadium-fanen før stadion findes; lager runder til 0 i Div 20 | `business.tsx:29`; `engine.ts:370-373,751-757` |

Positivt: guidechips og FirstSteps leder godt de første 30 min; kontor-forhåndsvisning før køb;
ærlig offline-opgørelse; pensioneringssystemet giver reel midtspils-spænding; levende klubkort.

---

## 6. Anbefalinger

### (a) Små, sikre rettelser (ingen ændring af økonomi, regler eller saves)
1. **Frossen liga-tekst** (`league.tsx:222-224`): vis "League paused – season resumes when 11
   Senior players are registered" når den aktuelle sæson har kampe, og forbehold "Historical" til
   reelle legacy-saves. Løser GD-5's misvisende del.
2. **Promote-chip og Squad viser indtægtsændring** (`engine.ts:652` label/sub, `squad.tsx:124`):
   f.eks. "Promote 5 · −$5/min". Ren visning; gør GD-2 til et bevidst valg.
3. **Guidetrin 1 ikke auto-done ved fuld kapacitet** (`FirstSteps.tsx:19`: brug `used < cap`) og
   flyt offline-loft-linjen ind i Welcome back-kortet (`index.tsx:54`). Første skærm får en aktiv
   opgave i stedet for en grå knap.
4. **Dæmp gentagne advarsler** (`GameContext.tsx:251`): vis samme advarselstekst højst én gang pr.
   sæson, eller kun når den ændrer kategori.
5. **Sponsor-navne og ærlige tal** (`Stadium.tsx:121-125`): omdøb til "Matchday sponsor" og vis det
   aktuelle beløb (`sponsorAmount(g)`), ikke "$500 to $1000".
6. **Business-standardfane** (`business.tsx:29`): "club" (Training ground) indtil stadion er bygget.
7. **Midtvejs-feedback i HUD** før ligaen: vis "Næste: Senior åbner ved lvl 15 Academy (x/15)" –
   data findes allerede i `suggestions()`.

### (b) Designændringer, der kræver ejerens godkendelse
1. **Gør ligaindtræden til en økonomisk opgradering** (GD-1/GD-2). Muligheder: kontingentkurve der
   aldrig falder (f.eks. `[1,2,3,4]` + seniorer giver sponsor-/sæsonkortindtægt), større basis-
   tilskuertal/billetpris i Div 20–15, eller fast "ligadeltagelses-sponsor" pr. kamp. *Begrundelse:*
   ejerens princip "build a club that can afford to win"; i dag straffes netop det. Kræver ny
   kørsel af balance-sweep (`engine.check.ts`, mål Div 1 i sæson 25–30).
2. **Delmål mellem første senior og ligaen** (GD-3): milestones ved 3/6/9 seniorer og "stadion
   bygget"; belønninger i *minutter af netto* (som cash-shop-stigen) i stedet for faste beløb (GD-11).
   *Begrundelse:* ~2 timer uden belønning lige før spillets overskrift.
3. **Slutspil efter Div 1** (GD-4): f.eks. mesterskabstæller/trofæskab, en pokalturnering pr. sæson,
   rekorder (flest point, længste sejrsstime), "legende"-spillere, og et ikonisk stadionmål med
   blødere prisvækst som pengeslugere. *Begrundelse:* "always something meaningful to do"; i dag
   slutter indholdet efter ~33 aktive timer.
4. **Lette kampvalg** (GD-6): én beslutning pr. kamp (offensiv/balanceret/defensiv eller
   "kampdagsfokus"), forklaret i én linje, med dybde bagved. *Begrundelse:* "easy to play, hard to
   optimize"; i dag er der intet at optimere i selve kampen.
5. **Kontorer med betydning** (GD-7): skalér pris med division/klubstørrelse eller giv kontorerne
   et synligt mål (f.eks. "Club Headquarters" låser et nyt system op), og medtag dem i
   balance-autopiloten.
6. **Ingen interstitials i den første ligasæson** (GD-6): giv den første sæson (12 kampe) fri for
   reklamer, så belønningen efter 3 timers opbygning ikke overskygges. Monetiseringsbeslutning.
7. **Undgå frossen liga for små trupper** (GD-5): advar én sæson før, når pensioneringer bringer
   truppen under 11, eller lad Academy-spillere fylde op som "lån" så sæsonen kan spilles færdig.
