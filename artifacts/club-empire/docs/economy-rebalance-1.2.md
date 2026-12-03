# Økonomi-rebalance 1.2: moneyGrowth 1,4 → 1,3 og costGrowth 1,45 → 1,35

Status: Godkendt af ejeren (anbefaling 5B.1 i `CLAUDE_REVIEW/03-game-economy.md`). Ændringen ligger på branch `claude/economy-rebalance`, som bygger oven på `claude/economy-debt-safety-net`.
Alle tal nedenfor er målt med fast seed og kan genskabes. Kommandoerne står i afsnit 6.

## 1. Hvad er ændret

| Fil | Ændring |
|---|---|
| `game/config.ts` | `moneyGrowth` 1,4 → 1,3. Division 1 giver nu 1,3^19 ≈ 146× Division 20's pengeniveau, mod 595× før. `costGrowth` 1,45 → 1,35. |
| `game/engine.ts` | Ny `BALANCE_REVISION = 1` og `BALANCE_MIGRATIONS`. Feltet `balanceRevision` på save'en er valgfrit. `createGame` sætter det til 1. |
| `game/offices.check.ts` | 1.0.1-golden-økonomien sammenlignes nu med de gemte værdier (1,4/1,45). Der er tilføjet en kontrol af, at netop disse to nøgler migreres, og at ingen andre gemte indstillinger ændres. |
| `game/save-compat.check.ts` | Nyt afsnit G om migreringen. Se afsnit 3. |
| `game/softlock.check.ts` | Soft-lock-scenariet køres både med den gamle balance (hvor det blev fundet) og med de nye standardværdier. |
| `game/engine.check.ts` | Kommentar med de nye sweep-tal. Ingen assertions er ændret, og alle består stadig. |

## 2. Før/efter: manager-autopilot, 6 seeds, 150 sæsoner (aktiv spiltid, 1 sæson ≈ 1 time)

`plateau/t` er gennemsnitlig indtjening pr. aktiv time over de sidste 20 timer. Den omfatter kampdage, præmier og passiv netto, før spilleren bruger penge.

| Seed | Liga starter (t) før → efter | Div 10 (t) | **Div 1: sæson** | **Div 1: aktive timer** | Div. efter sæson 30 | **% af time 0–100 i Div 1** | **Plateau/t** | Passiv netto/min ved sæson 150 |
|---:|---|---|---|---|---|---|---|---|
| 0 | 6,7 → 2,1 | 20,6 → 12 | 32 → 29 | 37,6 → 30 | 2 → 2 | 36 → 29 % | 37,4 → 9,6 mio | 10.721 → 2.719 |
| 1 | 6,7 → 2,1 | 17,6 → 13 | 25 → 34 | 30,6 → 35 | 2 → 2 | 42 → 25 % | 30,1 → 8,7 mio | 7.643 → 2.140 |
| 2 | 6,7 → 2,1 | 17,6 → 12 | 27 → 24 | 32,6 → 25 | 1 → 2 | 49 → 37 % | 40,8 → 10,7 mio | 10.708 → 2.761 |
| 3 | 6,7 → 2,1 | 18,6 → 14 | 26 → **45** | 31,6 → **46** | 1 → 2 | 51 → 27 % | 39,7 → 10,1 mio | 10.717 → 2.135 |
| 4 | 6,7 → 2,1 | 20,6 → 14 | 34 → 33 | 39,6 → 34 | 2 → 2 | 56 → 32 % | 40,8 → 8,8 mio | 10.730 → 2.744 |
| 5 | 6,7 → 2,1 | 16,6 → 13 | 29 → 28 | 34,6 → 29 | 1 → 1 | 45 → 21 % | 37,9 → 8,7 mio | 10.730 → 2.141 |
| **Median** | 6,7 → 2,1 | 18,1 → 13 | **28 → 31** | **33,6 → 32** | | **47 → 28 %** | **39 → 9,2 mio** | |

Laveste kasse undervejs er 44 i alle 12 kørsler. Ingen kørsel går i minus.

`engine.check.ts` sweep (30 sæsoner; "sæson i Div 1" = første sæson spillet i Division 1, ellers –):

| Seed | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| Før | – (D2) | 25 | 27 | 26 | – (D2) | 29 |
| Efter | 29 | – (D2) | 24 | – (D2) | – (D2) | 28 |

Før nåede 4 af 6 seeds Division 1 inden for 30 sæsoner, efter 3 af 6. Medianen blandt dem, der når Division 1, er 26,5 før og 28 efter. Testens krav er mindst 3 seeds, median 20–30 og alle seeds i top 3. Kravene er overholdt både før og efter.

`office-balance.check.ts` (seed 1.700.000.000.000, 35 sæsoner): uden kontorer nås Division 1 i sæson 30 både før og efter. Med kontorer i sæson 26 før og 29 efter. Netto ved slut er ca. 5.400 før og ca. 1.070 efter. Klubben står i Division 2 i sæson 36 (Division 1 før).

## 3. Vurdering mod målet i `balance.md` (Division 1 omkring sæson 25–30)

- **Målt i aktive timer er tempoet uændret.** Medianen er 32 t mod 33,6 t, og spændet er 25–46 t mod 30,6–39,6 t.
- **Målt i sæsoner ligger medianen nu på 31 mod 28.** Det skyldes primært, at ligaen åbner 4,6 timer tidligere (2,1 t mod 6,7 t), fordi stadion og faciliteter er billigere (`costGrowth`). Sæsontallet begynder derfor at tælle tidligere. 3 af 6 seeds rammer 24–29.
- **Afvigelse at bemærke:** Seed 3 når først Division 1 i sæson 45 (46 t). Tidligere var den langsomste sæson 34. Spredningen er altså større. Ejeren bør tage stilling til, om det er acceptabelt ("forfremmelse er aldrig garanteret") eller skal justeres med `retirementRisk`/`seniorWageRaise` (jf. `balance.md`). Jeg har **ikke** valgt andre værdier end de godkendte.
- **Konklusion:** Målet rammes på grænsen (median sæson 31 mod mål 25–30). Jeg vurderer, at det ikke er en væsentlig afvigelse, fordi den reelle spilletid til Division 1 er den samme. Inflationen falder ~4× (plateau 9 mio/t mod 39 mio/t), og Division 1 er mere omstridt: 21–37 % af de første 100 timer mod 36–56 %. Det var formålet med 5B.1.

## 4. Eksisterende saves: migrering

**Regel:** Gemte `config`-værdier overstyrer standardværdierne ved indlæsning (`migrate` i `engine.ts`). Derfor gælder følgende ved første indlæsning efter 1.2, for saves uden `balanceRevision` (eller med en lavere værdi):
- `config.moneyGrowth === 1.4` → 1,3, og `config.costGrowth === 1.45` → 1,35.
- Alle andre værdier, fx en udvikler-indstilling på 1,5, røres ikke.
- `balanceRevision` sættes til 1. Migreringen kører derfor kun én gang. En udvikler, der bagefter bevidst sætter 1,4 igen, beholder det.
- v1-saves går gennem samme migrering. En ugyldig `balanceRevision` (fx −1) afvises som andre ugyldige tal. Den bliver ikke "repareret".
- Kasse, spillere, faciliteter, stadion, fans og liga ændres ikke (save-compat G, alle 29 historiske fixtures).

**Effekt på en igangværende klub** (`measure-inprogress.ts`, seed 0 og 2, gammel balance til sæson X, derefter 20 sæsoner med og uden migrering):

| Seed / sæson | Div ved load | Passiv netto/min gammel → migreret | moneyMult | Pris på næste tribune | Efter 20 sæsoner: gammel | Efter 20 sæsoner: migreret | Sæsoner i Div 1 (af 20) |
|---|---|---|---|---|---|---|---|
| 0 / 10 | 14 | 90 → 83 | 8 → 5 | 133 → 100 | D2, netto 3.606 | D3, netto 781 | 0 / 0 |
| 2 / 10 | 11 | 167 → 129 | 21 → 11 | 851 → 447 | D1, netto 5.162 | D3, netto 806 | 1 / 0 |
| 0 / 25 | 2 | 3.108 → 907 | 427 → 112 | 989.522 → 133.804 | D2 | D2 | 7 / 1 |
| 2 / 25 | 2 | 3.096 → 895 | 427 → 112 | 989.522 → 133.804 | D1 | D2 | 16 / 14 |
| 0 / 50 | 2 | 4.734 → 1.276 | 427 → 112 | 2,08 mio → 243.857 | D1 | D1 | 17 / 16 |
| 2 / 50 | 1 | 6.614 → 1.648 | 598 → 146 | 2,08 mio → 243.857 | D1 | D2 | 14 / 6 |

Det mærker spilleren:
- **Øjeblikkeligt:** Kampdags-, sponsor-, SoMe- og præmieindtægter falder med op til ~4× i Division 1 (2× i Division 11). Lønninger, træning og kontingent ændres ikke. Til gengæld bliver tribuner og faciliteter 1,3–8,5× billigere (mest for store stadioner), så klubbens nuværende kasse rækker længere.
- **Fans over det nye loft** (`fanBase × moneyMult`) fjernes ikke. De vokser bare ikke, før de naturligt er under loftet (eksisterende regel).
- **Kassen går aldrig i minus** i nogen af kørslerne. Laveste kasse er 6.269–671.585. Ingen soft-lock.
- **Risiko:** En klub, der er midt i opstigningen (Division 11–14), kan føle at den "går baglæns", fordi indtægten falder, mens styrken er den samme. I målingen står den i Division 3 i stedet for Division 1–2 efter 20 sæsoner. Det bør stå i release notes ("Økonomien er justeret: mindre inflation, billigere stadion"). Alternativet er kun at bruge de nye værdier i nye klubber (fjern `BALANCE_MIGRATIONS`). Ulempen er så, at gamle og nye klubber har forskellig økonomi.

## 5. Ikke ændret / forbehold

- `office-balance.check.ts`-linjen "middle match, constant demand" indlæser fixture med `JSON.parse` (ikke `parseSave`) og bruger derfor stadig den gemte balance på 1,4/1,45. Tallene er uændrede (374 / 174 / 304).
- `upgradeGrowth` (træning, 86 % af forbruget) er ikke ændret. Plateauet efter ~50 t (F1) findes stadig, bare på et ~4× lavere niveau.
- Faste belønninger (sponsorbonus ≤ 1.000, milepæle, annonce-$20) er ikke skaleret (5B.3). De bliver relativt mere værd: ~4× i sen-spillet.
- Pakkernes `cashShopReferenceRate` bruger passiv netto, som falder ~4× i sen-spillet. Pakkernes kontantværdi falder tilsvarende. Det er i tråd med pakkemodellen ("minutters indtjening").

## 6. Genskab tallene

Fra `artifacts/club-empire`:

```bash
ESB=../api-server/node_modules/.bin/esbuild
$ESB docs/economy-rebalance-1.2/measure-sweep.ts --bundle --platform=node --outfile=/tmp/sweep.cjs && node /tmp/sweep.cjs                       # efter
MG=1.4 CG=1.45 node /tmp/sweep.cjs                                                                                                            # før
$ESB docs/economy-rebalance-1.2/measure-inprogress.ts --bundle --platform=node --outfile=/tmp/inprog.cjs && node /tmp/inprog.cjs
```

Fra repo-roden: `pnpm test` (engine-tabellen, balance-sweep, office-balance, save-compat G og softlock).
