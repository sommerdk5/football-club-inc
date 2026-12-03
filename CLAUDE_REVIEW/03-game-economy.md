# 03 – Spiløkonomi (Game Economy Specialist)

Projekt: Football Club Inc. – Idle Football Tycoon (`artifacts/club-empire`).
Afgrænsning: Kun analyse. Ingen eksisterende fil i repoet er ændret. Alle scripts og outputs ligger i `CLAUDE_REVIEW/simulations/economy-*`. Alle tal i rapporten kommer fra kørsler, jeg selv har lavet (kommandoerne står i afsnit 2.4). Tallene bruger fast seed og kan genskabes.

---

## 1. Sammenfatning – de 5 vigtigste fund

1. **Spillet går i stå efter 40–50 aktive timer, og alle strategier ender samme sted (Høj).** Division 1 nås efter 25–44 aktive timer. Fra time ~50 til time 1.000 ændrer klubben sig næsten ikke. Stadion står fast på 7.240–7.720 pladser, holdstyrken på ~125–140 og kassen på 3,4–4,3 mio. Klubben tjener 40–52 mio/t, og 86–89 % af det går til træning af spillere, der løbende går på pension. Manager-, aggressiv-, "dårlig"-, whale- og ekspertspilleren ender alle i den samme tilstand. Princippet "der skal altid være noget meningsfuldt at lave" og princippet "svært at optimere" holder ikke i sen-spillet.
2. **Hyperinflation på fire størrelsesordener (Høj).** Indtjeningen stiger fra ~2.400/t (time 5) til ~41 mio/t (time 100), altså ×17.000. Alene mellem time 10 og 25 stiger den ×400. Kampdagsindtægten skaleres med `moneyGrowth^(20−division)` (1,4^19 ≈ 595×), mens kontorer ($1–750), milepæle, sponsorbonus (≤ $1.000) og annoncebelønning ($20) har faste priser. Kontorer betaler sig derfor hjem på sekunder fra time ~25, og belønninger er værdiløse efter time ~15.
3. **Man kan konstruere et næsten permanent gælds-soft-lock (Høj).** Det kræver en ren seniortrup uden kontingentbetalende juniorer, at spilleren spiller casual, og at lønningerne løber offline mens der ikke spilles kampe. Så bliver kassen −0,42 mio til −1,95 mio. Senior-cut er under 11, ligaen fryser, og frosne seniorer bliver aldrig ældre og går derfor aldrig på pension. Med det bedst mulige redningsforløb tager det **~1.270 til ~5.900 casual-dage** at komme ud, eller **277–1.292 Empire-køb**. Det er i praksis pay-to-escape.
4. **Køb giver et reelt tidligt forspring, men ingen garanti for sejr (Middel, mest positivt).** Én Empire-pakke ved start ($1.513) giver liga efter 1,3 t i stedet for 6,7 t. Division 1 nås mellem 9,4 t tidligere og 1,6 t senere (3 seeds). En "whale" med 1.000 Empire-pakker (3,82 mia) når Division 1 efter 36,1 t mod 37,6 t og ender i præcis samme plateau. Til gengæld er pakkerne prissat ud fra passiv indtjening, som kun er ~1,5 % af den reelle indtjening. Efter time ~20 svarer "340 minutters indtjening" derfor reelt til **3–6 minutter**. Annoncebelønningen på $20 svarer til < 30 sekunder allerede efter første time.
5. **Offline-afregningen er korrekt og har loft, men har to svagheder (Middel/Lav).** Loftet på 2 timer, at der ikke spilles kampe offline, og at tiden ikke kan genbruges efter et clock-rollback, er verificeret. Men (a) offline betales lønninger uden kampindtægter, og det er hovedmotoren i soft-locket. (b) Når servertid ikke er tilgængelig, bruges enhedens ur. 12 hop frem på 2 t giver 24 t passiv indtjening på få sekunder (×24 af en aktiv time ved time 1). Tiden er "lånt" og betales tilbage, når servertid vender tilbage. (c) `config.offlineHours` læses aldrig.

---

## 2. Metode & antagelser

### 2.1 Fra realtid til spiltid (verificeret i kode)

| Regel | Værdi | Kilde |
|---|---|---|
| Kamp | 1 pr. 5 aktive minutter, kun når ligaen er åben (11+ seniorer, kapacitet til hele truppen, stadion bygget) | `engine.ts:432`, `engine.ts:251-261`, `engine.ts:580-583` |
| Sæson | 12 kampe = **60 aktive minutter** | `config.ts` `matchesPerSeason: 12` |
| Offline | Kun passiv netto (kontingent + sponsor + SoMe − løn/vedligehold/drift) samt auto-rekruttering. **Ingen kampe, ingen sæsoner.** Maks. **2 t pr. fravær** (hardcodet `MAX_OFFLINE_SECONDS = 7200`) | `engine.ts:565-629` |
| Ur | Servertid (HTTP `Date`-header) hvis den kan hentes, ellers `Date.now()`. `lastSeen` er et high-water mark | `components/gameClock.ts`, `saveCheckpoint.ts` |
| Foreground-tick | `advance(dt)` hvert sekund, dt ≤ 5 s (performance.now). Speed ×10/×100 findes kun i `__DEV__` | `GameContext.tsx:165-179`, `more.tsx:175` |

**Antagelser om spilletid.** "N timers spil" betyder N **aktive** timer.
- **Aktiv-profil:** Appen er åben hele tiden og intet afregnes offline. Det giver den laveste indtjening pr. spillet time, fordi offline-tid ikke tæller med.
- **Casual-profil:** 4 sessioner à 15 min om dagen. Hvert fravær (~5 t 45 m) afregnes med loftet på 2 t. Det giver 1 aktiv time + 8 offline-timer pr. dag, så N timer svarer til N dage. Aktiv:offline-forholdet er altså 1:8 i afregnet tid.

### 2.2 Strategier (`economy-lib.ts` → `policyStep`)

| Navn | Beskrivelse |
|---|---|
| `idle` | Trykker aldrig på noget. |
| `manager` | Den uændrede `sim.ts`-autopilot (`autopilot()`), kørt én handling ad gangen så hvert køb kan bogføres. |
| `managerPlus` | Manager + henter sponsorbonus + køber kontorer, når der er 3× prisen i kassen. |
| `expert` | managerPlus + køber VIP-loger, når de koster < 50 % af kassen. Autopiloten køber aldrig VIP. |
| `aggressive` | Manager + bruger alle resterende penge på tilfældige synlige køb (trænere, stewards, marketing, kampagner, kontorer, træning). |
| `bad` | Bruger 40 % af kassen på unødvendige trænere/stewards (lønbærende) og booker kampagne før hver kamp. Resten styres af autopiloten. |
| `headstart` | Manager + én Empire-pakke (340 min) ved start. Værdien beregnes med den rigtige `calculateCashShopReward` og `cashShopReferenceRate`. |
| `whale` | Empire-pakke hver aktive time (1.000 stk.) + kontorer + sponsor. |

Seeds er `createGame(seed)` med seed 0, 1 og 2. Spillets egen RNG er seedet derfra. Den aggressive strategi bruger en separat seedet mulberry-RNG.

**Begrænsning:** Autopiloten er en grådig bot og ikke et menneske. Før ligaen starter (time 2–6,7) spilder den tid på at træne de første seniorer i stedet for at fylde senior-cuttet. managerPlus og expert når ligaen efter 4,1 t, headstart efter 1,3 t. Tallene før ligaen er derfor et pessimistisk skøn. Plateau-tallene er robuste, fordi alle strategier konvergerer.

### 2.3 Hvad der måles
`activeAdvance` bogfører pengestrømme pr. time: passiv indtægt/udgift (via `advance(..., accounting)`), kampdagsnetto (rapporter), sæsonpræmier, milepæle, sponsor og køb pr. kategori. Kategorien findes ved at diffe tilstanden før og efter hver enkelt handling. Ved hver checkpoint tages et snapshot af kassen, passiv netto/min, division, trup pr. afdeling, styrke, fans/loft, kapacitet, stadion, trænere og kontorer.

### 2.4 Kommandoer (alle køres fra repo-roden)

```bash
# 1) Progression 1.000 timer (13 kørsler, 4 parallelt; ~5½ min) + tabeller
bash CLAUDE_REVIEW/simulations/economy-run-all.sh
# 2) Ekspert-strategi + foreslåede config-ændringer (11 kørsler; ~2 min)
bash CLAUDE_REVIEW/simulations/economy-run-proposals.sh
# 3) Tabeller
artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/simulations/economy-report.ts --bundle --platform=node --outfile=CLAUDE_REVIEW/simulations/economy-out/report.cjs --log-level=warning
node CLAUDE_REVIEW/simulations/economy-out/report.cjs > CLAUDE_REVIEW/simulations/economy-out/tables.md
# 4) Soft-lock/recovery (~4½ min), rednings-opfølgning, offline/køb, marginal payback
for s in softlock softlock2 offline sinks; do
  artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/simulations/economy-$s.ts --bundle --platform=node --outfile=CLAUDE_REVIEW/simulations/economy-out/$s.cjs --log-level=warning
  node CLAUDE_REVIEW/simulations/economy-out/$s.cjs
done
```

Outputs: `economy-out/tables.md` (alle tabeller), `prog-*.json` (rå checkpoints + timeserier), `softlock.txt`, `softlock2.txt`, `offline.txt`, `sinks.txt`. De mellemliggende `.cjs`-bundles er slettet og genbygges af kommandoerne.

Som kontrol har jeg også kørt den eksisterende `engine.check.ts`: `esbuild artifacts/club-empire/game/engine.check.ts --bundle --platform=node --outfile=<scratch>/ec.cjs && node <scratch>/ec.cjs`. Den bestod ("engine checks passed"), og balance-sweepet gav Division 1 i sæson 25–29 for 4 ud af 6 seeds.

**1.000 timer er simuleret fuldt, ikke ekstrapoleret.** En manager-kørsel på 1.000 timer tager ~80 s.

---

## 3. Resultater

### 3.1 Progression – manager, aktiv-profil, seed 0 (seed 1–2 i `tables.md`)

| Timer | Sæson | Div | Kasse | Passiv netto/min | Indtjent sidste time | Spillere B/U/T/A/S | Senior gns. niv. | Styrke | Fans / loft | Kapacitet | Tribuneniv./VIP/service | Trænere | Kontorer |
|---:|---:|---|---:|---:|---:|---|---:|---:|---|---:|---|---:|---:|
| 5 | 1 | 20 | 192 | 38,4 | 2.370 | 38/2/2/3/10 | 30 | 15,3 | 20 / 500 | 40 | 0/0/0 | 11 | 1 |
| 10 | 4 | 18 | 591 | 49,2 | 5.742 | 41/4/5/2/13 | 35 | 24,4 | 294 / 980 | 220 | 3/0/5 | 13 | 1 |
| 25 | 19 | 8 | 238k | 407 | 2,37 mio | 97/23/8/1/16 | 83 | 83,6 | 10,6k / 28,3k | 5.380 | 89/0/94 | 29 | 1 |
| 50 | 44 | 2 | 2,41 mio | 4.315 | 28,97 mio | 93/14/4/44/25 | 107 | 134,5 | 182k / 213k | 7.240 | 120/0/126 | 36 | 1 |
| 100 | 94 | 1 | 3,40 mio | 9.822 | 40,77 mio | 0/0/0/155/25 | 109 | 135,5 | 233k / 299k | 7.240 | 120/0/126 | 36 | 1 |
| 500 | 494 | 1 | 3,40 mio | 10,7k | 40,83 mio | 0/0/0/155/25 | 105 | 130,7 | 240k / 299k | 7.240 | 120/0/126 | 36 | 1 |
| 1.000 | 994 | 1 | 3,40 mio | 10,7k | 40,83 mio | 0/0/0/155/25 | 109 | 129,6 | 260k / 299k | 7.240 | 120/0/126 | 36 | 1 |

Over 1.000 timer går 85,7 % af forbruget til træning og 14,1 % til varelager. Alt andet er < 0,1 %. Indtægterne kommer 98,4 % fra kampdage, 1,5 % fra passiv netto og 0,1 % fra sæsonpræmier. Klubben er i Division 1 i 763–822 af de 1.000 timer (seed 0–2).

### 3.2 Progression – casual-profil (manager, seed 0) og idle

| Timer (= dage) | Div | Kasse | Passiv netto/min | Indtjent sidste time (inkl. 2 offline-afregninger) | Styrke | Kapacitet |
|---:|---|---:|---:|---:|---:|---:|
| 5 | 17 | 12,7k | 94,4 | 59,5k | 51,7 | 340 |
| 10 | 13 | 30,2k | 117 | 228,6k | 63,0 | 1.480 |
| 25 | 4 | 1,32 mio | 1.574 | 14,29 mio | 114,2 | 6.520 |
| 50 | 1 | 4,24 mio | 6.321 | 44,79 mio | 132,6 | 7.480 |
| 100 | 1 | 4,71 mio | 10,1k | 46,86 mio | 135,5 | 7.480 |
| 500 | 1 | 4,82 mio | 11,0k | 47,35 mio | 132,2 | 7.480 |
| 1.000 | 1 | 4,82 mio | 11,0k | 47,32 mio | 134,6 | 7.480 |

- I casual-profilen kommer liga efter **1,2 aktive timer**, Division 10 efter 14,1 t og Division 1 efter 33,1 t. Offline-indtjening betyder meget tidligt i spillet: 89 % af dagens indtjening ved time 1–3, men kun 6–14 % fra time 20 (`offline.txt`, O3).
- `idle` (trykker aldrig) bliver i Division 20 med 5 børnespillere og +4,45/min. Kassen efter 5/10/25/50/100/500/1.000 t: **aktiv** 1.360 / 2.695 / 6.700 / 13,4k / 26,7k / 133,5k / 267k. **Casual** 12,0k / 24,1k / 60,1k / 120k / 240k / 1,20 mio / 2,40 mio. Idle-spilleren kommer aldrig i gang med ligaen. Det er efter hensigten (`balance.md`), men pengene hober sig op uden nogen effekt.

### 3.3 Strategisammenligning (division og indtjening pr. time)

| Kørsel | Liga (t) | Div 10 (t) | Div 1 (t) | t5 | t10 | t25 | t50 | t100 | t1000 |
|---|---:|---:|---:|---|---|---|---|---|---|
| manager s0 | 6,7 | 20,6 | 37,6 | D20 2.370 | D18 5.742 | D8 2,37 mio | D2 29,0 mio | D1 40,8 mio | D1 40,8 mio |
| manager s1 | 6,7 | 17,6 | 30,6 | D20 2.370 | D17 7.525 | D5 7,28 mio | D1 33,8 mio | D1 40,8 mio | D1 40,8 mio |
| manager s2 | 6,7 | 17,6 | 32,6 | D20 2.370 | D17 7.815 | D5 7,28 mio | D1 40,6 mio | D2 29,1 mio | D1 40,9 mio |
| managerPlus s0 | 4,1 | 18,0 | 32,0 | D19 3.293 | D16 28,2k | D4 9,33 mio | D2 30,3 mio | D1 42,6 mio | D1 42,6 mio |
| expert s0 / s1 | 4,1 | 16,0 / 14,0 | 31,0 / 25,0 | D19 3.293 | D15 35,6k / D14 55,3k | D4 16,5 mio / D1 34,6 mio | D1 51,4 / 36,7 mio | D1 51,7 mio | (300 t kørt) |
| aggressive s0 | 5,9 | 19,8 | 40,8 | D20 2.296 | D16 12,7k | D6 4,52 mio | D2 29,0 mio | D1 40,8 mio | D1 45,0 mio |
| bad s0 | 5,0 | 14,9 | 43,9 | D20 2.169 | D15 66,6k | D4 9,51 mio | D1 40,6 mio | D2 29,1 mio | D1 40,9 mio |
| headstart s0 / s1 / s2 | 1,3 | 16,2 / 12,2 / 11,2 | 38,2 / 32,2 / 23,2 | D18–17 7,4–9,1k | D15–12 48–207k | D5–D1 | D1 40,6 mio | D1–2 | (200 t kørt) |
| whale s0 (1.000 pakker) | 1,2 | 13,1 | 36,1 | D17 13,5k | D13 166k | D4 13,2 mio | D2 32,2 mio | D1 44,4 mio | D1 46,1 mio |

Konklusion: Strategien gør en forskel mellem time 1 og time ~40. Derefter er tilstanden den samme for alle. Den "dårlige" spiller er kun 6 timer langsommere til Division 1 end seed 0-manageren og ender samme sted. Det eneste varige løft er `expert` (VIP + kontorer), som tjener +26 % på plateauet (51,7 mio mod 40,8 mio/t), men styrken og divisionen er den samme.

### 3.4 Marginal tilbagebetalingstid pr. køb (`sinks.txt`; kontanter uden begrænsning, 10 aktive timer, varelager værdisat til indkøbspris)

| Køb | t10 (D18) | t25 (D8) | t50 (D2) | t100 (D1) |
|---|---|---|---|---|
| Tribune (+60 pladser) | $44 → 0,02 t | 154k → 75 t | 2,08 mio → 74 t | 2,08 mio → 50 t |
| **VIP-loge** | låst (< 4 tribuneniv.) | **$150 → 0,03 t** | **$150 → 0,00 t (+173k/t)** | **$150 → 0,00 t (+259k/t)** |
| Madbod | 0,01 t | 10,6 t | 13,6 t | 9,1 t |
| Fanshop | 0,02 t | 0,41 t | 0,21 t | 0,14 t |
| Stewards | aldrig (kun løn) | 12,4 t | 9,0 t | 6,0 t |
| **Toiletter / parkering** | aldrig | aldrig | aldrig | aldrig |
| Kampagne | 2,05 t | aldrig | aldrig | aldrig |
| Træner (uden kapacitetsbehov) | aldrig (−15/t) | aldrig | aldrig | aldrig |
| Kontor: ticket / logistics / commercial | 1,2 / 0,8 / 2,9 t | ~0 t | ~0 t | ~0 t (+1,3 mio / +852k / +306k pr. t) |
| Kontor: marketing / scouting | 124 t / aldrig | aldrig / 125 t | aldrig / 187 t | aldrig / 375 t |

### 3.5 Soft-lock, gæld og recovery (`softlock.txt`, `softlock2.txt`)

| Scenarie | Resultat |
|---|---|
| S1: Alle penge brugt på trænere og stewards (time 3–40) | Kun 1–7 køb er mulige, og passiv netto falder højst 1,2/min. **Eksponentielle priser forhindrer en løn-spiral.** |
| S4: Gæld påtvunget (−500 ved t3, −5k ved t10, −50k ved t20, −1 mio ved t40) | Kassen er positiv igen efter **0,08–0,75 t** for manager, idle og casual. Gældsmekanismen virker i naturlige tilstande. |
| S2: "Let one go" på trænere ned til 1 | Sparer kun 3–8,75/min. Kapaciteten falder til 5, og liga, træning og forfremmelse fryser. Tilbagekøb koster 1,5k / 133k / 7,9 mio (t10/20/40). Autopiloten er liga-klar igen efter 0,4 / 7,3 / 14 / 7,8 t. **At frigive juniorer hjælper ikke**, fordi seniorerne alene overstiger 5 pladser. |
| R: Trænere nedskåret ved t20 (3 seeds) | Når 3 divisioner op efter 10,8–18,6 t mod 2,6–4,6 t i kontrollen: **6–16 timers tab**. |
| R: Alle seniorer solgt (t20 eller t60) | Intet varigt tab (0 til +3 t). Akademiet står klar, og træning fra niveau 15 til ~110 koster < 1 % af én times indtjening. |
| R: Alle penge brugt på VIP/marketing/kampagner ved t20 | −49k til −153k. Tab på −2 til +2 t (VIP betaler sig faktisk). |
| S5: Spilleren stopper ved t20/50/100 og er idle i 200 t | Seniorerne går på pension, og ligaen stopper ved 8–10 seniorer. Kassen vokser til 11 mio / 238 mio / 369 mio, fordi passive sponsorer og SoMe er positive. Når manageren genoptages, er klubben tilbage i den gamle division efter 0,1 / 4 / 8 t. |
| **S3 + softlock2: Konstrueret ren seniortrup (25 seniorer, ingen juniorer), casual uden styring** | L60/alder 30/D20: −418k efter 50 dage, −732k efter 100. L150/alder 32/D18: −1,95 mio → −3,82 mio. Ligaen er frosset (4–10 seniorer), og **alderen står stille**, så ingen går på pension. Den bedste redning (sælg seniorer, skær alt ned, gratis redningsrekrut, sponsor hver time) giver kun **+0,61/min**. Recovery tager **1.180 casual-dage** (simuleret) eller ~5.900 dage (ikke nået inden for 2.000). Det svarer til **277 eller 1.292 Empire-pakker**. |
| S6: 0 spillere og gæld | Gratis "grassroots"-rekrut virker, men netto er −1,99/min, før trænere er skåret ned. |

### 3.6 Offline og køb (`offline.txt`)

| Måling | Resultat |
|---|---|
| Fravær 0,5 / 2 / 3 / 24 / 720 t | Afregnes 0,5 / 2 / 2 / 2 / 2 t. Beløbet = netto/min × min. **præcist** (fx 47,80 × 120 = 5.736). 0 kampe offline. |
| `config.offlineHours` = 0,5 eller 4 | Afregner stadig 2 t. **Konfigurationen er død.** |
| Clock-forward ×12 (2 t hver, servertid utilgængelig) | t1: +68,8k (mod +2.868 for en ærlig aktiv time). t10: +70,8k. t40: +7,8 mio (en aktiv time = 37,7 mio). Bagefter giver ærlig hjemkomst 0 s i 24 t ("lånt" tid). |
| Pakkeværdi (manager s0) | t1: Empire = 9.886 = 207 min reel indtjening. t3: 350 min. t10: 129 min. **t20: 6 min. t40: 3 min. t100: 6 min.** Annonce $20 = 25 s (t1), 0,1 s (t20). Sponsorbonus ≈ 10 min (t1–3), 0 min (t20+). |

### 3.7 Foreslåede config-ændringer – før/efter (manager, seed 0/1/2, 200 t; ikke anvendt i kildekoden)

| Variant | Liga (t) | Div 1 (t) | Indtjening/t ved t200 | Kapacitet t200 | Styrke t200 | Timer i Div 1 (t100–200) |
|---|---|---|---|---|---|---|
| **Nuværende** | 6,7 | 37,6 / 30,6 / 32,6 | 29–41 mio | 7.240 | 126–134 | 86 / 77 / 75 |
| `mg13`: moneyGrowth 1,4→1,3 | 6,7 | 60,6 / 57,6 / 41,6 | 7,5–8,7 mio | 6.280 | 107–116 | 73 / 40 / 25 |
| **`mg13cg135`: moneyGrowth 1,3 + costGrowth 1,45→1,35** | **2,1** | **30,0 / 35,0 / 25,0** | **8,4–11,0 mio** | **7.960** | 109–118 | **46 / 27 / 50** |
| `ug106`: upgradeGrowth 1,075→1,06 | 4,0 | 34,9 / 23,9 / 27,9 | 40,8 mio | 7.240 | 150–168 | 99 / 100 / 94 |

---

## 4. Fund

### F1 – Sen-spillet står stille, og alle strategier konvergerer · **Høj**
- **Evidens:** Afsnit 3.1 og 3.3. Fra time 50–100 er kapacitet, styrke, kasse og indtjening konstante til time 1.000 for alle strategier.
- **Hvorfor:** (a) Stand- og servicepriser vokser ×1,45 pr. niveau (`config.ts:19`, `engine.ts:197-199`), mens kapaciteten vokser lineært (+60 pladser). Næste tribune tilbagebetales på 50–75 t. (b) Seniortruppen er maks. 25 (`engine.ts:266`, `engine.ts:408`), og styrken er top-11 (`engine.ts:120`). (c) Modstanderne løftes til 0,6 × egen styrke (`engine.ts:112`, `config.ts:60`). (d) Fans er 30–40 gange højere end kapaciteten: 260k fans mod 7.240 pladser. (e) Træning (`upgradeGrowth 1,075`) sluger 86–89 % af pengene i en pension-tredemølle.
- **Konsekvens:** Fra ~40–50 aktive timer har spilleren intet nyt mål, og ingen beslutning ændrer udfaldet. Det strider mod principperne "altid noget meningsfuldt at lave" og "svært at optimere". Akademiet tilstoppes også: 155 akademispillere ved loftet uden plads i senior, og 0 børn, så rekruttering og kontingentmotoren går i stå (`tables.md`, kolonnen B/U/T/A/S).

### F2 – Hyperinflation; faste priser og belønninger mister betydning · **Høj**
- **Evidens:** `moneyMult = 1,4^(20−div)` (`engine.ts:108`, `config.ts:61`) skalerer billetter, varer, sponsorer, SoMe og præmier. Kontorpriser er faste (`config.ts:21-25`). Milepæle er faste, også Division 1 = $50.000 (`engine.ts:635-647`). Sponsorbonus er ≤ `rewardMax` 1.000 (`engine.ts:435`, `config.ts:99-100`). Annoncebelønning er $20 (`lib/api-zod/src/shop.ts:55`).
- **Tal:** Indtjeningen går fra 2.370/t (t5) til 40,8 mio/t (t100). Ticket-kontoret ($180) giver +1,3 mio/t ved t100. Division 1-milepælen svarer til 4–5 sekunders indtjening.
- **Konsekvens:** Kontorer bliver en tjekliste, belønninger føles meningsløse, og spilleren mister sansen for, hvad penge er værd ("tal-blindhed").

### F3 – Konstruerbart gælds-soft-lock (næsten permanent) · **Høj**
- **Evidens:** Afsnit 3.5, S3 og softlock2.
  - Lønninger betales offline, men kampe spilles ikke offline (`engine.ts:580-586`).
  - Når ligaen er inaktiv, kaldes `endSeason` → `seasonCareers` aldrig (`engine.ts:442`, `engine.ts:535`, `engine.ts:557`). Seniorer bliver derfor ikke ældre og går ikke på pension, og deres løn (`engine.ts:331-335`) løber videre for evigt.
  - Alle køb blokeres ved `cash < 0` (`engine.ts:698`).
  - Auto-rekruttering kræver `cash ≥ 2` (`engine.ts:596`).
  - Gratis rekrut gives kun ved 0 spillere (`engine.ts:729-730`).
  - Seniorer betaler 0 i kontingent (`config.ts:8`).
- **Tal:** −0,42 mio til −1,95 mio efter 50 casual-dage, og fortsat faldende. Bedste redning +0,61/min → 1.180 til ~5.900 casual-dage, eller 277–1.292 Empire-køb.
- **Konsekvens:** Spilleren kan nå en tilstand, der kun i praksis kan løses med rigtige penge eller ved at nulstille klubben. Det strider mod "køb må aldrig være nødvendige". Det kræver flere dårlige valg (frigive alle juniorer, ren seniortrup, ikke spille aktivt), men alle valgene er mulige i UI uden advarsel (`squad.tsx:115-116`).

### F4 – "Let one go · cuts costs" på trænere er en fælde · **Middel**
- **Evidens:** `downsize` tillader at gå under truppens behov (`engine.ts:821-834`). UI'en har ingen advarsel (`business.tsx:95-97`). Overkapacitet blokerer liga, træning og forfremmelse (`engine.ts:257`, `engine.ts:785`, `engine.ts:800`).
- **Tal:** Besparelse 0,25/min pr. træner. Tilbagekøb 1,5k–7,9 mio. 6–16 timers tab.
- **Konsekvens:** Knappen, der skal hjælpe en spiller i gæld, låser klubben. I gæld kan trænere ikke købes tilbage, før gælden er betalt.

### F5 – Købsøkonomi: forspring ja, garanti nej; men pakkeværdien kollapser · **Middel**
- **Evidens:** Afsnit 3.3 og 3.6. Reference-raten bruger kun passiv netto (`engine.ts:292-323`, `shop.ts:43-52`), mens 98,4 % af indtjeningen kommer fra kampdage.
- **Tal:** Empire ved start giver liga −5,4 t og Div 1 fra −9,4 t til +1,6 t. 1.000 Empire-pakker giver −1,5 t til Div 1 og samme plateau. Fra t20 er en pakke kun 3–6 min reel indtjening værd, og annonce-$20 < 1 s.
- **Konsekvens:** Princippet "forspring, ikke succes" er overholdt. Men betegnelsen "340 minutters indtjening" er misvisende i midt- og sen-spillet (forbrugerhensyn). Annoncebelønningen har ingen værdi efter første time, så motivationen for frivillige annoncer forsvinder.

### F6 – Dominante og døde køb · **Middel**
- **Evidens:** Afsnit 3.4.
  - VIP ($150, +259k/t ved t100) er langt det bedste køb, men autopiloten køber det aldrig (`sim.ts:50-59`). Ifølge `expert` giver VIP +26 % plateau-indtjening.
  - Toiletter og parkering påvirker kun tilfredshed → fans (`engine.ts:181-187`, `engine.ts:500-503`). Fans er altid langt over kapaciteten, så de har **aldrig** økonomisk effekt i de målte vinduer.
  - Kampagne er værdiløs efter t10 (udsolgt i forvejen).
  - Marketingkontoret giver 0, og scouting 0–0,7/t.
- **Konsekvens:** Køb uden mærkbar effekt ("dead upgrades") og én skjult dominerende strategi. Begge dele gør det sværere at "optimere" på en meningsfuld måde.

### F7 – Offline: enhedsur-fallback kan udnyttes · **Lav**
- **Evidens:** `gameClock.ts:10-31` falder tilbage til `Date.now()` uden servertid. `reconcile` giver op til 2 t pr. hop (`engine.ts:615-629`).
- **Tal:** 12 hop giver 24 t passiv indtjening på sekunder (×24 af en aktiv time ved t1, ~0,2× ved t40). Tiden betales tilbage, når servertid vender tilbage (`clockChanged`, 0 s).
- **Konsekvens:** Det giver mest i begyndelsen og er begrænset af loftet. Spillet er single-player med lokale saves, der i forvejen kan redigeres, så risikoen er lav.

### F8 – `config.offlineHours` (og `adIntervalMinutes`, `youthGate`) er døde · **Lav**
- **Evidens:** `config.ts:48` valideres i `engine.ts:685`, men `MAX_OFFLINE_SECONDS = 7200` er hardcodet (`engine.ts:565`). `youthGate` er altid 0 (`engine.ts:488`).
- **Konsekvens:** Udvikler-panelet ser ud til at kunne justere offline-loftet, men kan ikke.

### F9 – Klienten bestemmer reference-raten for pakker · **Lav (økonomi) / se sikkerhedsrapport**
- **Evidens:** `POST /shop/quotes` bruger `req.body.referenceRate` direkte (`artifacts/api-server/src/routes/shop.ts:276-278`). Den er kun bundet af gulvet 4,45 og loftet 2e9 cash (`shop.ts:35-52`).
- **Konsekvens:** En modificeret klient kan få op til 2 mia cash pr. køb. Økonomisk påvirker det kun den egen single-player-save, men det svækker idéen om en "server-valideret" belønning. Det er dokumenteret som accepteret i `club-shop-principles.md` ("lokal glatning").

### F10 – Tidligt spil uden synlig fremgang (autopilot-artefakt) · **Lav**
- **Evidens:** Manager har 8 seniorer ved t2, men liga først ved t6,7. Kassen ligger på ~200 og bruges kun på træning (afsnit 3.1). managerPlus/expert er klar efter 4,1 t, casual efter 1,2 t.
- **Konsekvens:** Det er sandsynligvis kortere for mennesker. Men 11-seniorkravet + stadion uden delmål kan føles langt for en aktiv spiller.

### Positive verifikationer (ingen handling nødvendig)
- Offline-beløbet er eksakt (netto × tid), loftet på 2 t holder, der spilles ingen kampe offline, og tiden kan ikke genbruges efter et rollback.
- Gæld i naturlige tilstande indhentes på ≤ 0,75 t (S4).
- Eksponentielle priser forhindrer løn-spiraler, der skyldes spillerens egne køb (S1).
- Ingen negativ kasse i nogen manager-kørsel over 1.000 t.

---

## 5. Anbefalinger

### 5A. Sikre fejlrettelser (ingen balanceændring; kan laves uden ejerbeslutning om tal)
1. **Træner-nedskæring:** Bloker `downsize coaches` under `count(g)` kapacitet, eller vis en tydelig bekræftelse: "X spillere mister plads – liga og træning stopper" (`engine.ts:821-834`, `business.tsx:95`).
2. **Frigiv/sælg-advarsel:** Advar, når et salg eller en frigivelse bringer seniorer under 11, eller fjerner den sidste kontingentbetalende junior (`squad.tsx:115`).
3. **`config.offlineHours`:** Enten lad `reconcile` bruge `min(offlineHours, 2) * 3600`, eller fjern feltet fra dev-config. Det samme gælder de ubrugte `adIntervalMinutes` og `youthGate` (`engine.ts:565`, `config.ts:48`).
4. **Gælds-indikator:** Vis "Du taber X/time offline", når passiv netto < 0, så spilleren forstår F3-mekanismen, før den sker.
5. **Autopilot (`sim.ts`):** Lad den overveje VIP og kontorer, så balance-checks måler det, et kompetent menneske gør. Ellers undervurderer `engine.check.ts` tempoet med ~10–20 %.

### 5B. Økonomi- og designændringer (kræver ejerens godkendelse)
1. **Fladere pengestige og billigere vækst: `moneyGrowth 1,4 → 1,3` og `costGrowth 1,45 → 1,35`.**
   - Simuleret effekt: Division 1 efter 25–35 t (i dag 30,6–37,6 t, så inden for målet i `balance.md`). Plateau-indtjening 8–11 mio/t i stedet for 29–41 mio/t (4–5× mindre inflation). Kapacitet 7.960. Division 1 er reelt omstridt: 27–50 % af timerne mod 75–86 %. Det passer med "byg en klub, der har råd til at vinde ligaen".
   - Forbehold: `costGrowth` gælder alle faciliteter, så ligaen nås hurtigere (2,1 t). Kør 6-seed-sweepet i `engine.check.ts` igen. Kun `moneyGrowth 1,3` alene (`mg13`) gør Division 1 for langsom (41–61 t), og `upgradeGrowth 1,06` gør Division 1 for let (94–100 %). Begge frarådes.
2. **Gældssikkerhedsnet (F3), vælg én:**
   - (a) Offline-afregning kan ikke trække kassen længere ned end til 0, når netto < 0. Mindst indgreb, og spilleren kan stadig gå i minus aktivt.
   - (b) Seniorer bliver ældre pr. 60 aktive minutter, også når ligaen er inaktiv.
   - (c) Gratis redningsrekrut, når klubben ikke har nogen kontingentbetalende juniorer, i stedet for kun ved 0 spillere.

   Uden (a)–(c) kan spillere havne i en tilstand, hvor kun rigtige penge hjælper.
3. **Skalér faste belønninger med divisionen:**
   - `rewardMin`/`rewardMax` × `moneyMult`.
   - Milepæle × `moneyMult(ved opnåelse)`.
   - Annoncebelønningen bør følge pakkemodellen, fx 5–10 min af reference-raten, i stedet for $20. Det kræver ændring i `lib/api-zod` og serveren, ikke kun config.
4. **Pakkeværdi:** Enten tag kampdagsindtjening med i reference-raten (med loft), eller omdøb pakkerne til "340 minutters **passiv** indtjening", så forventningen bliver ærlig. Det har ingen effekt på "garanti", for plateauet er det samme ved 1.000 pakker.
5. **Indhold til sen-spillet (F1):** Der er brug for vedvarende mål efter Division 1, fx turneringer/pokaler, VIP/hospitality med egen kapacitetsstige, stadion-tiers med lavere vækstfaktor, prestige og sæsonrekorder. Desuden bør overskydende akademispillere kunne sælges for en lille værdi eller frigives automatisk, så pipelinen ikke tilstoppes.
6. **Døde køb (F6):** Giv toiletter og parkering en direkte effekt, fx tilfredshed → billetpris- eller VIP-multiplikator, eller fold dem sammen med "service". Lad kampagner give VIP-efterspørgsel eller pokalbonus, når der er udsolgt.

---

*Filer: rapport `CLAUDE_REVIEW/03-game-economy.md`. Scripts `CLAUDE_REVIEW/simulations/economy-{lib,progression,patches,report,softlock,softlock2,offline,sinks}.ts` og `economy-run-all.sh` / `economy-run-proposals.sh`. Outputs i `CLAUDE_REVIEW/simulations/economy-out/`.*
