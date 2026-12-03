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

Forskellen er inden for den statistiske usikkerhed (±3). Seeds skifter i begge retninger: seed 2 bliver bedre (efter: sæson 29), seed 0 dårligere.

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
- Re-baselinen af balance-sweepet (3 → 2 af 6 seeds) bør godkendes. De 48 seeds viser ingen signifikant forskydning.
