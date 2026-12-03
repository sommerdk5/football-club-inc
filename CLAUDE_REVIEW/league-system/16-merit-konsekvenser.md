# 16 – Konsekvenser af 'merit' (ejerens valg) målt på core over 1.000 timer

**Status:** ejeren har valgt `capPriority: 'merit'` (default, uændret). Dette dokument måler, hvad valget betyder for spilleren, og sammenligner med to alternativer:

- **'letter'** (den gamle regel, findes som config);
- **"top-half hold"**: kun implementeret **i simuleringen**, ikke i appen og ikke som config.

Intet i appens regler er ændret af dette dokument.

## 1. Metode

**Script:** `simulations-core/cap-priority.ts`. Det er det samme script som i doc 15, med to tilføjelser:
- tællere for afdelingssæsoner;
- reglen `top-half`.

**Top-half hold kører kun i simuleringen:**
- `FCI_SIM_CAP=top-half` får `simulations-core/run.mjs` til at ændre **sin bundlede kopi** af `core.ts` (én linje: rangordningen i `resolveDivisionCaps`).
- Linjen skal matche præcist, ellers stopper kørslen.
- Scriptet nægter `top-half` uden patchen og patchen uden `top-half`.
- Repoets `core.ts` og `LEAGUE_CONFIG` er urørte.

**Regel (top-half hold):** når to egne hold gør krav på den samme begrænsede plads (fx Division 1), beholder holdet, der **blev** i divisionen, pladsen, hvis det sluttede i den øverste halvdel af sin gruppe (plads 1–3 af 6). Ellers gælder 'merit': den, der rykkede op, får pladsen, og søsterholdet viger.

**Kørsler:**
- strategi: balanced, senior og youth;
- regel: merit, top-half og letter;
- seed: 1 og 2;
- 1.000 aktive timer, dvs. 1.200 sæsoner pr. kørsel;
- i alt 18 kørsler.

Pr. række: 2 seeds × 1.200 sæsoner × 4 ungdomsafdelinger = **9.600 afdelingssæsoner** (alle afdelinger havde et stigehold i alle sæsoner).

Kommandoer (fra repo-roden):

```
node CLAUDE_REVIEW/league-system/simulations-core/run.mjs cap-priority.ts <strategi> merit 1000 <seed>
node CLAUDE_REVIEW/league-system/simulations-core/run.mjs cap-priority.ts <strategi> letter 1000 <seed>
FCI_SIM_CAP=top-half node CLAUDE_REVIEW/league-system/simulations-core/run.mjs cap-priority.ts <strategi> top-half 1000 <seed>
```

**Mål:**

| Mål | Betydning |
|---|---|
| Blokerede mestre | Sæsoner, hvor et eget hold vandt sin gruppe, men ikke måtte rykke op, fordi søsterholdet havde pladsen ("Champions – promotion blocked"). Angivet pr. 100 afdelingssæsoner. |
| Division 1-skift | Klubbens Division 1-hold i en afdeling er et andet eget hold end sæsonen før. Angivet pr. afdelingssæson. |
| Skift tilbage inden for 5 sæsoner | Et skift, der går tilbage til det hold, der havde pladsen før (ping-pong). Andel af skiftene. |
| Bogstavskift | `SEASON_EVENT.relabel`, fx Youth B → Youth A. Angivet pr. afdelingssæson. |

Kørt på `claude/league-l1-ui` efter L2/L3-rettelserne. Tallene for 'merit' og 'letter' er identiske med doc 15 (bl.a. balanced merit: 1.373 blokerede, 4.035 movedDown og 4.774 skift; flicker 610 pr. 100 sæsoner). L3-rettelsen (bogstav efter tilbagetrækning) ændrede altså ingen af disse tal.

## 2. Resultater (1.000 timer, 2 seeds, 9.600 afdelingssæsoner pr. række)

| Strategi | Regel | Blokerede mestre pr. 100 afd.-sæsoner | Division 1-skift pr. afd.-sæson | Skift tilbage ≤ 5 sæsoner | Bogstavskift pr. afd.-sæson | Søsterhold rykket ned (movedDown) |
|---|---|---|---|---|---|---|
| balanced | **merit** (valgt) | **14,3** | **0,50** | 2.161 af 4.774 (45 %) | **1,53** | 4.035 |
| balanced | top-half hold | 35,8 | 0,26 | 877 af 2.532 (35 %) | 1,01 | 1.795 |
| balanced | letter | 52,8 | 0,09 | 125 af 872 (14 %) | 0,62 | 0 |
| senior | **merit** (valgt) | **3,1** | **0,12** | 458 af 1.199 (38 %) | **0,62** | 999 |
| senior | top-half hold | 8,6 | 0,07 | 156 af 634 (25 %) | 0,50 | 450 |
| senior | letter | 12,7 | 0,02 | 18 af 212 (8 %) | 0,40 | 0 |
| youth | **merit** (valgt) | **13,2** | **0,42** | 1.909 af 4.048 (47 %) | **1,27** | 3.423 |
| youth | top-half hold | 31,6 | 0,23 | 834 af 2.176 (38 %) | 0,82 | 1.561 |
| youth | letter | 46,4 | 0,08 | 120 af 722 (17 %) | 0,48 | 0 |

Omregnet til "pr. 100 klubsæsoner" (alle fire afdelinger samlet, ganges med 4):

| Blokerede mestre pr. 100 klubsæsoner | balanced | senior | youth |
|---|---|---|---|
| merit | 57 | 13 | 53 |
| top-half hold | 143 | 34 | 126 |
| letter | 211 | 51 | 186 |

**Senior-strategien** forfremmer spillere opad og har sjældent et eget hold i Division 1 (2.064–2.125 af 9.600 afdelingssæsoner). Derfor er alle dens tal små.

Ladder Playoff i de samme kørsler: 1.022–1.595 playoffs pr. række, og udfordreren vinder 45–50 % (som i doc 15).

## 3. Hvad det betyder for spilleren (afvejningen)

Med **'merit'** afgør præstationen altid: et hold, der vinder sin gruppe, rykker op, og et søsterhold, der kun holdt sig, viger.

**Fordel:**
- Få "Champions – promotion blocked": ca. 1 pr. 7 afdelingssæsoner hos balanced og youth.
- Med 'letter' er det 1 pr. 2 sæsoner.

**Pris:**
- Klubbens **Division 1-hold skifter identitet i ca. hver anden sæson** (balanced 0,50, youth 0,42 pr. afdelingssæson).
- Næsten halvdelen af skiftene går tilbage til det forrige hold inden for 5 sæsoner (45–47 %).
- Bogstaverne skifter 2,5 gange så ofte som med 'letter': ca. 1,5 bogstavskift pr. afdeling pr. sæson hos balanced.

**Hvorfor:** spillerne følger divisionen, ikke holdet (doc 15 §3). Den bedste trup spiller altid i den højeste division. Når den næstbedste trup vinder Division 2, bytter 'merit' holdenes navn, historik og bogstav, men ikke spillerne. Sportsligt sker der ingenting, men på skærmen hedder Division 1-holdet noget andet end sidste sæson, og det næste år ofte det gamle navn igen.

**"Top-half hold"** ligger midt imellem:
- halverer skiftene (0,50 → 0,26) og bogstavskiftene (1,53 → 1,01);
- sænker ping-pong-andelen (45 % → 35 %);
- prisen er 2,5 gange så mange blokerede mestre (14 → 36 pr. 100 afdelingssæsoner), men stadig færre end 'letter' (53).

**Kort sagt:**

| Regel | Blokerede mestre | Ping-pong |
|---|---|---|
| merit | fair, få | meget skift af holdnavne |
| top-half hold | flere | det halve skift |
| letter | mange ("du vandt, men må ikke rykke op") | rolig |

Spilleren mærker 'merit'-prisen som:
- en Division 1-holdside, der ofte skifter navn og historik;
- "Was Youth B last season" i ca. hver anden sæson.

Ingen af reglerne påvirker økonomi, annoncer eller saves. Alle tre er rene rangordninger ved sæsonslut.

## 4. Anbefaling til ejeren (ingen ændring foretaget)

'merit' er implementeret som valgt. Hvis ping-pongen opleves som forvirrende i test, er "top-half hold" det mindst indgribende alternativ:
- én linje i `resolveDivisionCaps` og en config-værdi;
- ingen save-ændring;
- målt her.

Det kræver en ny ejerbeslutning og er **ikke** implementeret i appen.
