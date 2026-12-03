# 15 – Division 1-prioritet: ping-pong, blokeringer og bogstavskift (målt på core)

**Status:** `capPriority: 'merit'` er implementeret og er default (ejerbeslutning: "Sportslige præstationer skal som udgangspunkt afgøre oprykning og nedrykning"). Den gamle regel findes som `'letter'`. Tallene nedenfor er målt på **den rigtige core** (ikke prototypen). Forslaget i §4 er **ikke** implementeret.

Script: `simulations-core/cap-priority.ts`. Det er R3's strategibots (`engine-lib.ts`) tilpasset `ls`. Kør med `node CLAUDE_REVIEW/league-system/simulations-core/run.mjs cap-priority.ts <strategi> <regel> <timer> <seed>`.

---

## 1. Opsætning og mål

- **Kørsler:**
  - strategier: balanced, senior og youth;
  - seeds 1 og 2;
  - 100 og 1.000 aktive timer (120 og 1.200 sæsoner).
- **Konfiguration:** default (Ladder Playoff til, milepæle til). Kun `capPriority` varieres.
- **Afdelingssæsoner:** 4 afdelinger × sæsoner (1.000 timer × 2 seeds = 9.600).
- **Mål:**
  - **blocked:** hold-sæsoner med `SEASON_FLAGS.blocked` (alle var mestre: "Champions – promotion blocked");
  - **movedDown:** søsterhold, der veg for et hold, der rykkede op (kun 'merit');
  - **swaps:** klubbens Division 1-hold er et andet egent hold end sæsonen før;
  - **swap-back:** et swap, der vender tilbage til det forrige hold inden for 5 sæsoner (ping-pong);
  - **flicker:** bogstavskift (`SEASON_EVENT.relabel`) pr. 100 sæsoner, alle afdelinger.

## 2. Resultater

### 1.000 timer (2 seeds, 9.600 afdelingssæsoner pr. række)

| Strategi | Regel | blocked | movedDown | swaps (andel af afd.-sæsoner) | swap-back | flicker / 100 sæsoner |
|---|---|---|---|---|---|---|
| balanced | letter | 5.068 (53 %) | 0 | 872 (9 %) | 14 % | 246 |
| balanced | **merit** | 1.373 (14 %) | 4.035 | **4.774 (50 %)** | **45 %** | **610** |
| senior | letter | 1.220 (13 %) | 0 | 212 (2 %) | 8 % | 162 |
| senior | **merit** | 302 (3 %) | 999 | 1.199 (12 %) | 38 % | 249 |
| youth | letter | 4.452 (46 %) | 0 | 722 (8 %) | 17 % | 190 |
| youth | **merit** | 1.270 (13 %) | 3.423 | **4.048 (42 %)** | **47 %** | **506** |

### 100 timer (2 seeds, 960 afdelingssæsoner pr. række)

| Strategi | Regel | blocked | movedDown | swaps | swap-back | flicker / 100 sæsoner |
|---|---|---|---|---|---|---|
| balanced | letter | 374 (39 %) | 0 | 53 (6 %) | 13 % | 195 |
| balanced | **merit** | 100 (10 %) | 312 | 361 (38 %) | 44 % | 463 |
| senior | letter | 52 (5 %) | 0 | 5 (1 %) | 20 % | 203 |
| senior | **merit** | 11 (1 %) | 40 | 45 (5 %) | 42 % | 239 |
| youth | letter | 389 (41 %) | 0 | 51 (5 %) | 18 % | 156 |
| youth | **merit** | 109 (11 %) | 291 | 339 (35 %) | 47 % | 444 |

Ladder Playoff i samme kørsler: 1.000 timer balanced har ca. 800 playoffs pr. seed, og udfordreren vinder 48 %. Senior har ca. 740 (45 %) og youth ca. 515 (47 %).

## 3. Vurdering: ping-pongen er ekstrem med 'merit'

- **'merit'** fjerner ca. 3/4 af blokeringerne (53 % → 14 % hos balanced). Til gengæld skifter klubbens Division 1-hold i **halvdelen af alle sæsoner** hos balanced og youth, og næsten halvdelen af skiftene går tilbage inden for 5 sæsoner. Bogstaverne skifter 2,5 gange så ofte.
- **'letter'** har næsten ingen ping-pong, men et af klubbens hold er "Champions – promotion blocked" i ca. halvdelen af sæsonerne. Det er netop det, ejeren afviste.

**Årsag (strukturel, ikke tilfældig):** spillerne følger divisionen, ikke holdets identitet. `leagueOrder` giver det registrerede stigehold i den højeste division de bedste spillere (format-first). Det betyder:
1. Klubbens bedste trup spiller altid i Division 1, og den næstbedste i Division 2, uanset hvilket hold-id der står der.
2. Når den næstbedste trup er god nok til at vinde Division 2, og den bedste ikke rykker ned, er der hver sæson en konflikt.
3. 'merit' løser konflikten ved at bytte **identiteterne**: navn, historik og bogstav. Det næste år står de samme to trupper i samme situation, og det bytter tilbage.

Sportsligt ændrer byttet altså intet, men historikken og bogstaverne flakker.

## 4. Forslag (ikke implementeret): rent sportslig tie-break "top-half hold"

> Når et eget hold rykker op til Division 1, og søsterholdet allerede er der, beholder søsterholdet pladsen, hvis det sluttede i **den øverste halvdel** af Division 1 (plads 1–3 af 6). Ellers får det oprykkende hold pladsen, og søsterholdet viger.

Begrundelse: begge kriterier er rene ligaplaceringer.
- Et Division 1-hold, der er konkurrencedygtigt i Division 1, har fortjent at blive.
- Et hold i den nederste halvdel må vige for et hold, der vandt divisionen under.

Ingen permanent fastholdelse: et blokeret hold kommer op, så snart søsterholdet ender i den nederste halvdel, og 'merit' gælder stadig fuldt ud, når søsterholdet rykker ned.

Målt med en lokal, ikke-committet ændring af core (seed 1, 1.000 timer):

| Strategi | Regel | blocked | movedDown | swaps | swap-back | flicker / 100 sæsoner |
|---|---|---|---|---|---|---|
| balanced | merit | 696 (14 %) | 2.121 | 2.480 (52 %) | 45 % | 635 |
| balanced | **top-half hold** | 1.852 (39 %) | 911 | 1.270 (26 %) | 33 % | 402 |
| senior | merit | 172 (4 %) | 547 | 640 (13 %) | 39 % | 256 |
| senior | **top-half hold** | 467 (10 %) | 234 | 327 (7 %) | 23 % | 199 |
| youth | merit | 660 (14 %) | 1.772 | 2.075 (43 %) | 48 % | 517 |
| youth | **top-half hold** | 1.634 (34 %) | 776 | 1.076 (22 %) | 37 % | 323 |

Effekt:
- Skift og bogstavskift halveres, og andelen af swap-backs falder.
- Prisen er flere "Champions – promotion blocked": 39 % mod 14 % hos balanced, men stadig under 'letter' (53 %).

Implementering ville være én linje i `resolveDivisionCaps` (rangordning) plus en config-værdi, fx `capPriority: 'merit-top-half'`. Det kræver ingen save-ændring.

**Andre muligheder, kun til orientering:**
- Lade spillerne følge holdets identitet i stedet for divisionen. Det er en større ændring af fordelingen og ligger uden for den frosne scope.
- Tillade 2 egne hold i Division 1. Det strider mod "én mester pr. afdeling".

## 5. Beslutning, der mangler

Ejeren skal vælge mellem:
- **'merit'** (nu): færrest blokeringer, ekstrem ping-pong;
- **'top-half hold'**: forslaget ovenfor;
- **'letter'**: mest stabil, men mange blokerede mestre.

Alle tre er config og kræver ingen save-ændring.
