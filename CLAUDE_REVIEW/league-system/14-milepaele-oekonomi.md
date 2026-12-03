# 14 – Milepælsudbetalinger: økonomi og re-baseline (L1-afslutning)

**Status:** `LEAGUE_CONFIG.milestonePayouts = true` (ejerbeslutning) på `claude/league-l1-core`. Golden-værdierne er re-baselinet bevidst. Dokumentet viser, hvad der blev ændret, og at intet andet ændrede sig.

Kode: `game/league/milestones.ts` (`settleLeagueMilestones` kører i slutningen af `advance()`/`act()`), `game/league/config.ts` (`milestones`, `milestonePayouts`).

---

## 1. Milepæle og beløb

Engangsflag på klubniveau i det eksisterende `g.claimed`. De gemmes **aldrig** i `ls` (Ø1). Flag og kontanter sættes i samme tilstandsovergang.

| Nøgle i `claimed` | Udløses af (`ls.ms`) | Beløb |
|---|---|---|
| `ls.kickoff` | første kamp af et ungdomshold (også en træningskamp) | $5 |
| `ls.youth-win` | første rigtige sejr (walkovers tæller ikke) | $10 |
| `ls.two-leagues` | to afdelinger har et stigehold i spil (division ≥ 1) | $20 |
| `ls.first-trophy` | første ligatitel i en ungdomsliga | $25 |
| `ls.four-leagues` | alle fire ungdomsafdelinger har et stigehold i spil | $0 (kun badge) |
| **I alt** | én gang pr. klub | **$60** |

Regler, der ikke er ændret:
- En liga, der er oprettet på et save fra før ligaen (hold med `cm = -1`), får alle fem som **badges uden udbetaling**. De fem nøgler tilføjes til `claimed` ved første `advance()`.
- En frossen nyere `ls.rev` læses ikke for milepæle.
- `league-milestones` beviser $60 eller mindre i alle udnyttelsesscenarier:
  - opløs og genskab hold;
  - genindlæs;
  - re-init;
  - træk fra og tilmeld igen;
  - migreret save giver $0.

## 2. Hvornår de udløses i simuleringerne

Manager-autopiloten (`sim.ts`, Senior-fokus), ny klub, startkapital $25:

| Seed | kickoff | youth-win | first-trophy | two-leagues | four-leagues |
|---|---|---|---|---|---|
| 0 | 5 min (kontanter efter: $49) | 35 min ($184) | 100 min ($313) | 355 min, Senior-sæson 4 ($805) | ikke nået inden for 40 Senior-sæsoner |
| 1 | 5 min ($59) | 5 min ($59) | 150 min ($298) | 655 min, sæson 10 ($6.837) | ikke nået |
| 2 | 5 min ($59) | 5 min ($59) | 50 min ($258) | 755 min, sæson 9 ($6.451) | ikke nået |
| 3 | 5 min ($59) | 5 min ($59) | 100 min ($317) | 1.055 min, sæson 16 ($34.334) | ikke nået |

Senior-autopiloten forfremmer alle spillere opad, så den sjældent har et stigehold i fire afdelinger. `four-leagues` er $0 og påvirker derfor ingen tal.

De første $15 kommer efter 5 minutter, hvor klubben har $44, dvs. +34 %. Det er derfor autopiloten reagerer mærkbart (§4).

## 3. Golden-værdier, der ændrede sig

### 3.1 `engine.check` – balance-sweep (seeds 0–5, 30 Senior-sæsoner, manager)

| Seed | Før (udbetaling fra): første Division 1-sæson / division ved sæson 30 | Efter (udbetaling til) |
|---|---|---|
| 0 | 29 / 2 | – / 2 |
| 1 | – / 2 | – / 3 |
| 2 | 24 / 2 | 29 / 1 |
| 3 | – / 2 | – / 2 |
| 4 | – / 2 | – / 2 |
| 5 | 28 / 1 | 29 / 1 |
| **Nåede Division 1** | **3 af 6** | **2 af 6** |

Laveste kontantbeholdning pr. seed er uændret (alle mellem $356 og $364). Alle seeds er stadig i top 3 ved sæson 30.

Assertion re-baselinet: "mindst halvdelen (3)" → "mindst en tredjedel (2)". Medianen (29) ligger stadig i det krævede interval 20–30.

Bredere måling (samme sweep, 48 seeds):

| | Nåede Division 1 inden sæson 30 |
|---|---|
| Fra | 12 af 48 |
| Til | 9 af 48 |

Forskellen er inden for den statistiske usikkerhed (±3). **Rettelse (QA l1-qa-final L7):** den tidligere tekst sagde, at seed 2 "bliver bedre". Det er forkert: seed 2 når Division 1 i sæson 24 uden udbetaling og i sæson 29 med, altså **senere** (den står blot i Division 1 ved sæson 30). Over de 48 seeds går 10 seeds i den dårlige retning (0, 12, 13, 15, 18, 23 og 42 når ikke Division 1; 2, 5 og 44 når den senere) og 4 i den gode (20, 38, 39 og 45 når den). Retningen er altså overvejende negativ, men en fortegnstest giver p ≈ 0,18, dvs. ikke signifikant. Den fulde undersøgelse af, om det er en regression, står i §6.

### 3.2 `engine.check` – 100 sæsoner, seed 7 (logges, assertes ikke)

| Sæson | Før | Efter |
|---|---|---|
| 1 | D20 #1, $358 | D20 #1, $358 |
| 5 | D17 #2, $1.024 | D17 #1, $1.215 |
| 10 | D14 #1, $5.281 | D13 #1, $8.059 |
| 20 | D6 #1, $208.754 | D4 #3, $374.583 |
| 30 | D3 #2, $508.225 | D2 #7, $678.451 |
| 50 | D1 #4, $910.413 | D2 #5, $699.856 |
| 75 | D2 #4, $701.955 | D1 #6, $911.003 |
| 100 | D1 #5, $913.624 | D2 #4, $703.780 |

### 3.3 `office-balance` (én seed, 1.700.000.000.000)

Checken sammenligner kontorkøb med basisøkonomien ("no IAP, ads or free cash"). Den kører nu med udbetalinger **slået fra**, så kontorvirkningen ikke blandes med milepælskontanter. Tallene er uændrede: Division 1 i sæson 30 uden kontorer og 29 med kontorer.

Med udbetalinger slået til (målt, ikke asserted):

| | Uden kontorer | Med kontorer |
|---|---|---|
| Division 1 nået i sæson | 35 | 46 |
| Kontorkøb | – | 1 (før: 4) |

Det er kaotisk følsomhed i én seed, ikke en kontoreffekt.

### 3.4 `engine.rules` – rene udviklingsafdelinger

Testen "ingen belønninger efter timers ventetid" lægger nu præcis de udbetalte milepælsbeløb til forventningen. Ellers er den uændret.

### 3.5 `league-rng` og `league-milestones`

- **`league-rng` B** (motoren er byte-identisk med og uden liga) kører med udbetalinger slået fra. Den beviser stadig, at ligaen ikke rører `g.rng` eller noget uden for `ls`.
- **`league-milestones`** asserter nu, at udbetalinger er slået til.

### 3.6 `league-determinism` (ikke på grund af milepæle)

De tre hashes efter 140 kampdage ændrede sig på grund af reglerne i samme leverance: Ladder Playoff, `capPriority: 'merit'` og bogstavrækkefølge. Milepæle påvirker ikke `ls`.

| | Før | Efter |
|---|---|---|
| seed 1 | `abf64692` | `c33889d1` |
| seed 2 | `230cf9fd` | `1cc4b3ec` |
| seed 3 | `dda8c644` | `35e9acc6` |

Hashes efter 1 og 10 kampdage er uændrede.

## 4. Bevis for, at intet andet ændrede sig

**`league-rng` B2 (ny, permanent):** en ny klub med Senior og fire ungdomsafdelinger spiller 400 kampdage med ren `advance()`, dvs. ingen politik, der reagerer på kontanter. Kørslen sker med og uden udbetalinger, og resultatet er:
- alle fem milepæle er nået og betalt med $60;
- `cash` afviger med **præcis** $60;
- alt andet uden for `ls` er byte-identisk, når `cash` og `ls.*`-nøglerne i `claimed` udelades (spillere, stadion, Senior-liga, `rng`, kontorer, køb osv.);
- `ls` er byte-identisk.

Kæden er altså:
1. udbetalingen ændrer kun `cash` og `claimed`;
2. ændringerne i §3.1–3.3 skyldes, at **autopiloten** træffer andre købsbeslutninger med flere penge tidligt (fx en træner eller rekruttering et par minutter før);
3. det forskyder spillerudvikling og kampe kaotisk.

Ingen spilregel er ændret.

Andre checks med golden-tal er uændrede:
- `softlock`, `save-compat`, `clock`, `offline` og `gameStore` består uden ændringer;
- `league-purchase` (A11: købsdata giver ingen sportslig fordel) består uden ændringer.

**Ældre builds** bevarer `ls.*`-nøglerne i `claimed` (09 §4.1), så en udbetaling kan ikke ske to gange efter en nedgradering og opgradering.

## 5. Åbne punkter

- Hvis ejeren vil undgå, at de første $15 kommer, mens klubben kun har ~$44, kan `kickoff`/`youth-win` flyttes til senere milepæle eller gøres mindre. Det er ren config (`milestones`) og kræver ingen save-ændring.
- Re-baselinen af balance-sweepet (3 → 2 af 6 seeds) er erstattet af et 48-seed-tjek, se §6.

## 6. Balance-sweepets fald (3/6 → 2/6): regression eller autopilot-artefakt? (D2)

**Konklusion:** faldet er et **artefakt af autopiloten**, ikke en ændring i spillets regler eller i spilleroplevelsen. Udbetalingerne ændrer kun, hvad bot'en køber og hvornår; enhver lille kontantændring tidligt i spillet blander udfaldet for de enkelte seeds om. Det gamle tjek ("mindst 3, senere 2, af seeds 0–5 når Division 1") var for skrøbeligt og er erstattet.

### 6.1 Metode

Script: `simulations-core/payout-sweep.ts` (samme motor og løkke som `sim.ts simulateSeasons('manager')`, 30 Senior-sæsoner). Varianter, alle i samme proces:

| Variant | Betydning |
|---|---|
| off | udbetalinger slået fra (økonomien før L1) |
| on | udbetalinger slået til (det, der sendes) |
| blind | udbetalinger til, men autopiloten **ser** dem ikke: før hver beslutning trækkes de udbetalte `ls.*`-beløb fra kontanterne og lægges til igen bagefter |
| gift15 / gift1 | udbetalinger fra, men +$15 / +$1 "fra ingenting" i minut 5 (kontrol: samme størrelse og tidspunkt som kickoff + youth-win, men uden liga) |
| giftA@M | +$A i aktivt minut M (flere neutrale forstyrrelser: 1@10, 1@20, 1@30, 1@60, 1@120, 15@60) |

Strategier: **manager** (autopilot hvert kamptrin, 96 seeds), **slow** (hvert 3. trin, 48 seeds), **frugal** (højst 5 handlinger pr. trin, 48 seeds).

```
node CLAUDE_REVIEW/league-system/simulations-core/run.mjs payout-sweep.ts 96 30 manager off,on,blind,gift15,gift1
node CLAUDE_REVIEW/league-system/simulations-core/run.mjs payout-sweep.ts 96 30 manager gift1@10,gift1@20,gift1@30,gift1@60,gift1@120,gift15@60
node CLAUDE_REVIEW/league-system/simulations-core/run.mjs payout-sweep.ts 48 30 slow off,on,blind
node CLAUDE_REVIEW/league-system/simulations-core/run.mjs payout-sweep.ts 48 30 frugal off,on,blind
```

### 6.2 Resultater

**Manager, 96 seeds (Division 1 nået inden for 30 sæsoner):**

| Variant | Nået | Heraf seeds 0–5 | Median-sæson | Gns. division sæson 30 | Bedre / værre end off (fortegnstest) |
|---|---|---|---|---|---|
| off | 22 | 3 | 28 | 2,08 | – |
| **on** | **18** | **2** | 28 | 2,22 | 11 / 18 (p = 0,27) |
| **blind** | **22** | **3** | 28 | 2,08 | **0 / 0 – alle 96 seeds identiske med off** |
| gift15 (+$15, min. 5) | 17 | 1 | 29 | 2,18 | 14 / 20 (p = 0,39) |
| gift1 (+$1, min. 5) | 18 | 0 | 29 | 2,03 | 14 / 18 (p = 0,60) |
| gift1@10 / @20 / @30 | 18 / 18 / 18 | 0 | 29 | 2,03 | 14 / 18 |
| gift1@60 | 14 | 0 | 29 | 2,19 | 12 / 21 (p = 0,16) |
| gift1@120 | 16 | 2 | 29 | 2,01 | 12 / 20 (p = 0,22) |
| gift15@60 | 20 | 0 | 29 | 2,04 | 16 / 18 (p = 0,86) |

**Tid til Division 1** (manager, de seeds, der når den): off 2 i sæson 21–25 og 20 i sæson 26–30; on 1 og 17. Division 1 er altså et langsigtet mål i alle varianter (median sæson 28–29); udbetalingerne flytter ikke fordelingen.

**Andre strategier:**

| Strategi | off | on | blind |
|---|---|---|---|
| slow (48 seeds) | 0 | **1** (bedre) | 0, identisk med off |
| frugal (48 seeds) | 6 | 4 (4 bedre / 6 værre, p = 0,75) | 6, identisk med off |

### 6.3 Fortolkning

1. **Blind = off, seed for seed** (96/96 manager, 48/48 slow, 48/48 frugal). Når bot'en ikke kan se de ekstra penge, spiller hver eneste kørsel præcis de samme sæsoner som uden udbetalinger. Udbetalingerne ændrer altså hverken liga, kampe, træning eller økonomi i øvrigt; hele forskellen kommer fra autopilotens reaktion på et andet kontantbeløb.
2. **Neutrale forstyrrelser giver samme spredning.** +$1 i minut 5, som ingen spiller ville bemærke, giver 18 af 96 og 0 af seeds 0–5. Neutrale varianter ligger på 14–20 af 96; "on" (18) ligger midt i dette bånd. **Off (22) er den øvre yderlighed**, og seeds 0–5 var tilfældigvis gunstige for off (3/6).
3. **Retningen afhænger af strategien:** slow bliver bedre med udbetalinger, manager og frugal en smule værre. Ingen af forskellene er signifikante.
4. For en rigtig spiller er $5–$15 tidligt en lille, positiv bonus. Simuleringen viser intet, der tyder på, at den gør progressionen langsommere.

### 6.4 Det nye tjek i `engine.check.ts`

Det skrøbelige "3 (2) af 6" er erstattet af:

- **(a) Struktur på seeds 0–5** som før: alle 30 sæsoner spilles, alle i top 3, økonomien er endelig og solvent.
- **(b) 48 seeds, tolerancebånd mod off-baseline (12 af 48):** mindst **5 af 48** når Division 1; gennemsnitlig division i sæson 30 højst **2,6** (off 2,08); median ankomstsæson mellem 20 og 30; alle 48 kørsler komplette og solvente.
  - Falsk alarm: ca. 1 % ved off-raten (p ≈ 0,23) og ca. 4 % ved on-raten (p ≈ 0,19). Kørslen er deterministisk, så tjekket enten består eller fejler stabilt; det fejler først, hvis en fremtidig ændring flytter raten.
  - Styrke: halveres raten (p = 0,10), fejler tælletjekket i ca. 47 % af tilfældene; ved p = 0,05 i ca. 91 %. Middeldivisionsgrænsen fanger desuden en generel forringelse, selv hvis enkelte seeds stadig når toppen.
- **(c) Blind-ækvivalens på seeds 0–5:** med udbetalinger slået til og en autopilot, der ikke ser dem, skal sæsonhistorikken være **tegn for tegn** identisk med udbetalinger slået fra. Det er et eksakt tjek: hvis udbetalingen nogensinde kommer til at ændre noget andet end kontanterne (liga, kampe, økonomi), fejler det.

Tjekket tager ca. 2½ minut, fordi 48 × 30 sæsoner simuleres.

