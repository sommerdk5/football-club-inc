# 10 – Forklaring af G6 (ungdomsstige) og G10 (holdstyrke og køb)

**Rolle:** teamleder · **Dato:** 3. december 2026.

Kilder er `prototype/league.ts` (`playerRating`, `boost`, `teamStrength`, `ladder`), `02-match-engine.md` §2, §6.5 og §7 samt `03-economy-monetization.md` §8. Alle tal i tabellerne er beregnet direkte ud fra formlerne. Sandsynligheder, der ikke er målt, er markeret.

---

## G6 – Ungdomsstigen: værdier, beregning og konsekvenser

### 1. Spillerens rating i ligaen

```
rating = min(niveau, loft) − indgangsniveau + 1
```

| Afdeling | Indgangsniveau | Loft (oprykningsniveau) | Rating fra–til |
|---|---:|---:|---|
| Children | 1 | 3 | 1–3 |
| Youth | 3 | 6 | 1–4 |
| Talent | 6 | 10 | 1–5 |
| Academy | 10 | 15 | 1–6 |

Ratingen er spillerens niveau i forhold til afdelingen. En spiller, der står ved loftet, er "Ready" og bør egentlig rykkes op. Det er netop dilemmaet mellem at beholde og at rykke op.

### 2. Holdstyrke

```
styrke = gennemsnitsrating for de bedste 5/8/11 spillere × trænerbonus × facilitetsbonus
```

Bonusserne er forklaret under G10.

### 3. Modstandernes niveau i hver division (stigen)

```
median(division d) = bund × (top / bund) ^ ((D − d) / (D − 1))      bund = 1,0
```

Hver division er altså en fast procentdel stærkere end den nedenunder. Inden for en gruppe ligger modstanderne fra −25 % til +25 % af medianen og har derudover lidt tilfældig variation.

| Afdeling | Div. | Anbefalet top ("tuned") | Prototype-top | Spring pr. division | Medianer fra bund til Division 1 (tuned) |
|---|---:|---:|---:|---:|---|
| Children | 5 | **3,6** | 3,2 | +37,7 % | 1,00 · 1,38 · 1,90 · 2,61 · 3,60 |
| Youth | 10 | **4,8** | 4,4 | +19,0 % | 1,00 · 1,19 · 1,42 · 1,69 · 2,01 · 2,39 · 2,85 · 3,39 · 4,03 · 4,80 |
| Talent | 10 | **6,0** | 5,4 | +22,0 % | 1,00 · 1,22 · 1,49 · 1,82 · 2,22 · 2,71 · 3,30 · 4,03 · 4,92 · 6,00 |
| Academy | 10 | **7,2** | 6,4 | +24,5 % | 1,00 · 1,25 · 1,55 · 1,93 · 2,40 · 2,99 · 3,73 · 4,64 · 5,78 · 7,20 |

### 4. Hvorfor præcis disse tal

Toppen er sat til **1,2 × afdelingens maks.-rating** (3 × 1,2 = 3,6; 4 × 1,2 = 4,8; 5 × 1,2 = 6,0; 6 × 1,2 = 7,2).

| Holdets tilstand | Styrke i forhold til Div. 1-medianen (tuned) | Med prototypens tal |
|---|---:|---:|
| Alle spillere ved loftet, ingen bonus | **0,83** | 0,91–0,94 |
| Ved loftet + maks. bonus (×1,32) | **1,10** | 1,20–1,24 |

### 5. Konsekvenser for progressionen

| | Tuned (anbefalet) | Prototype |
|---|---|---|
| Hvor et hold ved loftet uden bonus lander | Omkring Division 2, med chance for Division 1 | Division 1–2 |
| Hvor et hold ved loftet med maks. bonus lander | Division 1, men titlen er ikke sikker. Modstanderne spænder op til ±25 % | Dominerer Division 1 |
| Hold med halv rating | Children Div. 3, de andre Div. 5 | Lidt højere |
| Titler pr. holdsæson, 100 t (målt, 02 §6.5) | **0,29–0,44** | 0,49–0,73 |
| Titler pr. holdsæson, 1.000 t (målt) | **0,22–0,25** | 0,48–0,72 |
| Blokerede oprykninger pr. 100 t (målt) | **51–72** | 253–420 |
| Typisk billede efter 1.000 t, Balanceret (målt) | C1 Y2 T2 A2 S1. Holdene pendler mellem Division 1 og 2 (370 op / 310 ned) | Fast i Division 1 |
| Hurtigst mulige vej til Division 1 | Children: 4 oprykninger = 4 sæsoner = 200 min. Youth, Talent og Academy: 9 oprykninger = 9 sæsoner = **7,5 aktive timer** (1 op pr. sæson og 2 op fra bunden) | Samme |

**P(titel) for et hold på 1,10 × Division 1-medianen i en gruppe med 6 hold er ikke målt.** Kalibreringen giver 6–7 % ved lige styrke og 25–27 % ved +20 % (8 hold). Ved 1,10 ligger tallet derimellem. Det bliver målt med den rigtige kode i L1-a.

**Hvad betyder det for spilleren?**
1. Division 1-titler kræver tre ting samtidig: spillere ved loftet, som man altså afstår fra at rykke op, plus investeringer i trænere og faciliteter.
2. En titel kan ikke købes. Den bedste mulige klub vinder ofte, men ikke altid.
3. En klub, der rykker sine bedste spillere op med det samme ("talentfabrik"), ligger naturligt i midten af ungdomsligaerne. Det er en bevidst pris for at styrke senior hurtigere.
4. Efter mange timer er der stadig bevægelse (op og ned mellem Division 1 og 2), så ligaerne bliver ikke "færdige".

### 6. Hvad du kan justere

| Ønske | Ændring |
|---|---|
| Lettere at vinde | Toppen til 1,1 × maks.-rating (3,3 / 4,4 / 5,5 / 6,6) |
| Sværere at vinde | Toppen til 1,3 × maks.-rating |

Værdierne er indstillinger i L1-a, så en ændring kræver ikke ny kode.

**Anbefaling:** Behold "tuned" som udgangspunkt, og justér efter TestFlight-data.

---

## G10 – Holdstyrke og forholdet til pengepakker

### 1. Formlen

```
trænerbonus     = 1 + min(0,15 ; 0,20 × max(0, trænerdækning − 1))
                  trænerdækning = (antal trænere × 5) / antal spillere i klubben
facilitetsbonus = 1 + min(0,15 ; 0,02 × (pitch-niveau − 1)
                               + 0,01 × (clubhouse-niveau − 1)
                               + 0,10 × min(1, max(0, udstyr/spillere − 1)))
samlet bonus    = trænerbonus × facilitetsbonus      (maks. 1,15 × 1,15 = 1,32)
```

Eksempler:

| Investering | Effekt |
|---|---|
| Trænerdækning 1,0, altså lige nok | +0 % |
| Trænerdækning 1,5 | +10 % |
| Trænerdækning 1,75 eller mere | +15 % (loft) |
| Pitch niveau 4 | +6 % |
| Clubhouse niveau 4 | +3 % |
| Udstyr til 2 × spillerne | +10 % |
| Alle tre | 19 %, begrænset til +15 % |

Bonusserne gælder hele klubben, fordi de kommer fra de samme trænere og anlæg, der allerede findes i Business. **Ekstra trænere koster løn hver dag**, så det har en løbende pris at holde bonussen.

### 2. Sammenhængen med pengepakker

| Kan købes for rigtige penge | Kan IKKE købes |
|---|---|
| Club Cash (som i dag) | Rating over afdelingens loft |
| Med Cash: trænere, faciliteter, udstyr og træning, præcis som med optjent cash | Svagere modstandere |
| | Hurtigere oprykning end 1 pr. sæson (2 fra bunden) |
| | Trofæer, omdømme, divisioner eller en "styrkebonus" |

1. **Formlen kender ikke pengenes kilde.** Styrken beregnes kun ud fra spillere, trænere og anlæg. Den læser aldrig købsdata (kvitteringer, antal pakker, Remove Ads). L1-a får en automatisk test, der beviser, at styrken er identisk med og uden købsfelter i savet. Dermed er dit krav opfyldt: **køb giver kun et indirekte forspring gennem investeringer.**
2. **Det maksimale, penge kan give, er det samme, som optjente penge kan give:** maks.-rating plus ×1,32. Det kan nås gratis, det tager bare længere tid. At træne alle A-hold til loftet koster $1.160 i alt, mindre end én pakke.
3. **Målt effekt af køb (03 §8, 3 seeds):**
   - En "whale", der køber én Empire-pakke i timen, får ca. 1,6× flere A-titler efter 10 t (72 mod 44 i alt) og ca. +13 % efter 50 t.
   - Spredningen mellem seeds er af samme størrelse som købseffekten.
   - Køb gav ingen målbar effekt for Balanceret-strategien.
   - Ingen titel er sikret.
4. **Tidsgrænsen kan ikke købes væk.** Selv med ubegrænsede penge tager det mindst 4 sæsoner (Children) eller 9 sæsoner (de andre) at nå Division 1.

**Anbefaling:** Godkend formlen med lofterne +15 % og +15 %. Behold testen af, at styrken er uafhængig af køb, som et permanent krav.
