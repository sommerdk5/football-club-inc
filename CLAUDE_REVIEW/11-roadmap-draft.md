# 11 – Roadmap-udkast (Innovation)

**Rolle:** Innovation Specialist · **Basis:** `10-innovation.md` · **Status:** Udkast. Teamlead fletter med de andre specialisters fund til den endelige roadmap. Intet her er godkendt af ejeren.

---

## 1. Ledetråd

Spillet har et solidt fundament (afdelingspipeline, liga, stadion, kontorer, levende klubverden), men to tydelige huller:

1. **Kampøjeblikket er tyndt.** Kampen er det tilbagevendende højdepunkt hvert 5. minut, men opleves som et banner på 5–7 sekunder og en tabelrække.
2. **Der er ingen fortælling og intet "efter Division 1".** Pensionerede spillere forsvinder sporløst, historikken er 20 linjer tekst, og efter ~25–30 timer når spilleren toppen uden et næste mål.

Roadmappen prioriterer derfor: **(1.1) gør det eksisterende robust → (1.2) giv kampe og klubhistorie følelse → (1.3) tilføj konkurrence og beslutninger midt i sæsonen → (1.4) åbn det lange sent-spil.** Mekanikker, der kan gøre købte Club Cash til direkte sportslig styrke (transfermarked), skubbes til en ejerbeslutning.

---

## 2. Scoringstabel

Værdi (V) og Principtilpasning (P) 1–5. Indsatspoint: S = 1, S–M = 1,5, M = 2, M–L = 2,5, L = 3, XL = 5. **Score = V × P ÷ indsats.**

| # | Feature | V | P | Indsats | Score | Risiko | Forslag |
|---|---|:-:|:-:|:-:|---:|:-:|:-:|
| 6 | Hall of Fame | 4 | 5 | S | **20,0** | Lav | 1.2 |
| 7 | Rekorder og milepæle (ikke-monetære belønninger) | 4 | 5 | S | **20,0** | Lav | 1.2 |
| 5 | Klubhistorikbog | 4 | 5 | S–M | **13,3** | Lav | 1.2 |
| 10 | Bedre kampoplevelser (kosmetisk ticker, målscorere, jubel) | 5 | 5 | M | **12,5** | Lav | 1.2 |
| 3 | Pokalturnering ("midtugekampe", ingen ekstra spilletid) | 5 | 5 | M | **12,5** | Lav–mid. | 1.3 |
| A | Bestyrelsens sæsonmål (vælg 1 af 3) | 5 | 5 | M | **12,5** | Lav–mid. | 1.3 |
| B | Kampdagsprofil (Familie / Standard / Premium) | 3 | 4 | S | **12,0** | Middel | 1.3 |
| 11 | Langsigtede mål efter Division 1 (Legacy-stige, titelstjerner) | 5 | 4 | M | **10,0** | Lav | 1.2 (milepæle) → 1.4 |
| C | Rivalklub og derbyer | 4 | 5 | M | **10,0** | Lav–mid. | 1.3 |
| D | Lokalsamfundsprojekter (sent-spils pengesluger) | 3 | 4 | M | **6,0** | Middel | 1.4 |
| 4 | Internationale/kontinentale turneringer | 4 | 4 | L | **5,3** | Middel | 1.4 |
| 9 | Flere levende klubområder (stor bydel) | 4 | 4 | L | **5,3** | Middel | små detaljer 1.2, bydel 1.4 |
| 8 | Nye stadionfaciliteter (1–2 med reel afvejning, fx Medicinsk center) | 3 | 4 | M–L | **4,8** | Middel | 1.4 |
| E | Klublegender som mentorer | 3 | 3 | M | **4,5** | Middel | Ejerbeslutning / senere |
| 1 | Venskabs-/træningskampe (selvstændigt) | 2 | 3 | M | **3,0** | Middel | Udskyd; evt. del af sæsonovergang |
| 2 | Transfermarked (fuldt) | 4 | 2 | L | **2,7** | Høj | Ejerbeslutning; højst begrænset variant |

Bemærk: Scoren er et sorteringsværktøj, ikke en facitliste. Pokal og kampoplevelse har lavere score end HoF/rekorder, men større effekt på daglig spilglæde – derfor er kampoplevelse placeret allerede i 1.2.

---

## 3. Versioner

### 1.1 – Stabilisering og polering af det eksisterende (ingen nye gameplay-systemer)

**Mål:** Én samlet TestFlight-kandidat (kontorer, Club Grounds-grafik, offline, betalinger) der er verificeret på en fysisk iPhone.

| Indhold | Begrundelse |
|---|---|
| Fysisk iPhone-verifikation af 1.1-grafikken: frame rate, varme/batteri, pan/zoom, sprite-loading, SVG-fallback | `VERSION_1_1_REPORT.md` angiver eksplicit, at native performance, gestures, VoiceOver og tekstskalering **ikke** er verificeret. Alt senere visuelt arbejde (idé 9) afhænger af en målt baseline. |
| Tilgængelighed: VoiceOver-labels på kontorer/faciliteter, iOS Dynamic Type på kort og tabeller | Ikke verificeret i 1.1; billigt at rette nu, dyrt senere. |
| Sandbox-køb/gendannelse på enhed og reklamepacing (test-annoncer) i samme build | Ejerens krav om én kombineret TestFlight-version. |
| **Teknisk forberedelse (uden spilændring):** (a) helper til afledt, isoleret tilfældighed (`identityHash`-baseret) + test der beviser at `g.rng`-sekvensen og `office-baseline.json` er uændrede; (b) save-fixture-sæt (synthetic v1/v2/1.0.1/1.1 saves) som fast regressionsgrundlag for alle kommende migrationer | Næsten alle 1.2–1.4-features kræver begge dele. Billigt nu, forhindrer brud på golden tests og saves senere. |
| Lille UI-polering af eksisterende "Season history" (op/ned-ikoner, klubfarve, bedste placering fremhævet) – ren læsning af eksisterende `league.history` | Ingen save-ændring; peger frem mod historikbogen. |

**Ikke i 1.1:** nye økonomiske effekter, nye save-felter, nye kampe.

### 1.2 – "Klubbens hukommelse og kampens øjeblik"

**Tema:** Følelse og fortælling, nul økonomisk risiko.

| Feature | Indsats | Hovedfiler | Save |
|---|:-:|---|---|
| Bedre kampoplevelser: kort live-ticker ved fløjt, målminutter og målscorere (kosmetisk, vægtet efter senior-level, isoleret RNG), jubel i klubverdenen, særlig stemning ved afgørende sæsonkampe | M | `engine.ts` (`MatchReport.moments?`), ny `components/MatchTicker.tsx`, `GameContext.tsx` (banner), `GroundsMotion.tsx`, `league.tsx` | Valgfrit felt på reports (cappet 12) |
| Rekorder (største sejr, tilskuerrekord, flest point, ubesejret stime, topscorer, flest fans) | S | `engine.ts` (`g.records`, opdateres i `playMatchday`/`endSeason`) | Nyt felt, delvist udledt ved første load |
| Nye milepæle inkl. første Legacy-trin (1./3./5. mesterskab, fuldt stadion en hel sæson) – **trofæer/badges, ikke cash** | S | `MILESTONES` i `engine.ts`, `more.tsx`, `sim.ts` | Ingen (stabile id'er i `claimed`) |
| Hall of Fame (snapshot ved pension, cap ~50) | S | `seasonCareers()` i `engine.ts` | `g.hallOfFame = []` |
| Klubhistorikbog (tidslinje, kapitler, trofæer, HoF, rekorder) | S–M | `SeasonRecord` udvides valgfrit, ny `app/history.tsx` | Valgfrie felter i `history` |
| Små "liv"-detaljer i klubverdenen afledt af eksisterende tilstand (kampdagstrafik, oprykningsfejring, titelstjerner på crest) | S–M | `GroundsArt.tsx`, `GroundsMotion.tsx`, `ClubBrand.tsx` | Ingen |

**Begrundelse:** Højeste score, lavest risiko, ingen balanceændring (sweep skal stadig bekræfte det). Danner datagrundlag (topscorere, titler, HoF) som 1.3–1.4 bygger videre på.

### 1.3 – "Mere at spille for i hver sæson"

**Tema:** Konkurrence og små beslutninger, der er lette at tage og svære at optimere.

| Feature | Indsats | Nøglepunkter |
|---|:-:|---|
| Pokalturnering | M | Afvikles sammen med ligarunde 3/6/9/12 → **ingen ekstra spilletid, ingen ekstra interstitials**; modstandere fra divisioner ±3; små, `moneyMult`-skalerede engangspræmier; ny `game/cup.ts`; isoleret RNG. |
| Bestyrelsens sæsonmål (vælg 1 af 3) | M | Ny `game/board.ts`; mål genereres fra klubbens reelle tilstand, også før ligaen åbner (afdelinger/rekruttering); lav engangsbonus + post i historikbogen. |
| Rivalklub og derbyer | M | Fast fiktiv rival der bevæger sig mellem divisioner; derby = ekstra efterspørgsel (kræver kapacitet + lager); indsættes *efter* normal modstandergenerering for ikke at ændre RNG-forbrug. |
| Kampdagsprofil (Familie/Standard/Premium) | S | Valg huskes; omtrent indtægtsneutral; sweep skal vise, at ingen profil dominerer. |

**Begrundelse:** Disse rører økonomi og kampflow, så de kommer efter at 1.1 har givet en stabil test-/save-base og 1.2 har bevist RNG-isolationen. Samlet M+M+M+S ≈ 6–8 uger for én udvikler.

### 1.4 – "Efter toppen"

**Tema:** Sent-spil og dybde for spillere, der har nået Division 1.

| Feature | Indsats | Nøglepunkter |
|---|:-:|---|
| Kontinental turnering for Division 1-top-3 | L (M med pokalmotoren) | Generaliser `cup.ts` → `tournament.ts`; fiktive internationale klubber med flag via eksisterende nationaliteter; dev-genvej til Division 1 for test. |
| Legacy-stige fuldført (dynasti, kontinental titel, visuelle belønninger: trofæskab, stadionbue-variant) | M | Bygger på 1.2-rekorder. |
| Lokalsamfundsprojekter | M + grafik | Mønster som `offices.ts`; store engangspriser; små cappede effekter; ny bydel på kortet. |
| 1 stadionfacilitet med reel afvejning (forslag: Medicinsk center – lidt lavere pensionsrisiko 33–34 år) | M | Kræver udfyldning af nye `STADIUM_KEYS` i `migrate()`; kortplads + kollisionstest. |
| Stor levende bydel | L | Kun hvis 1.1-performancebaseline giver plads. |

**Begrundelse:** Kun relevant for spillere med ~25+ timer; skal derfor ikke blokere bredere forbedringer, men er afgørende for fastholdelse af kernespillerne.

### Parkeret

- **Transfermarked (fuldt):** Risiko for pay-to-win via købbar Club Cash; kortslutter den udviklingspipeline, der er spillets identitet.
- **Venskabskampe som selvstændig feature:** Lav værdi i et spil med kamp hvert 5. minut; risiko for gratis-penge-exploit og ekstra reklamer.
- **Klublegender som mentorer:** Bryder det bevidste valg om, at intet rabatterer træning; afhænger af HoF.

---

## 4. Afhængighedsgraf (forenklet)

```
1.1 RNG-helper + save-fixtures ──┬─> Kampoplevelser (1.2) ──> Rekorder/topscorer (1.2) ──> HoF (1.2) ──> Historikbog (1.2)
                                 ├─> Pokal (1.3) ──────────────> Kontinental turnering (1.4)
                                 ├─> Rival (1.3)
                                 └─> Bestyrelsesmål (1.3)
1.1 iPhone-performancebaseline ──> Liv-detaljer (1.2) ──> Stor bydel / Lokalsamfundsprojekter (1.4)
Rekorder + milepæle (1.2) ──────> Legacy-stige (1.4)
```

---

## 5. Kræver ejerbeslutning

1. **Tæller pokal-/turneringskampe som "seniorkamp" i interstitial-reglen?** Anbefaling: nej (ingen ekstra reklamer).
2. **Pokal som "midtugekamp" (ingen ekstra spilletid) eller separate kampdage (sæson 12 → 15 kampe, Division 1 rykker ~25 % længere væk)?** Anbefaling: midtuge.
3. **Belønningstype for nye milepæle/rekorder/Legacy:** trofæer og kosmetik (anbefalet) eller cash? Cash kræver skalering og nyt sweep.
4. **Transfermarked:** helt fravalgt, eller begrænset "lej en veteran / sælg bedre"-variant? Skal købt Club Cash kunne bruges til spillerkøb?
5. **Venskabskampe:** fravælg, eller indbyg som gratis "sæsonopvarmning" uden pengepræmie?
6. **Skal nye systemer give løbende indtægt?** (Påvirker cash-shop-referenceraten og dermed pakkernes værdi.) Anbefaling: kun engangs-/ikke-monetære belønninger.
7. **Kampdagsprofil og Medicinsk center** introducerer nye afvejninger i en balance, ejeren har tunet (sæson 25–30-målet, pensionsmodellen). Godkend princip før tuning.
8. **Bekræft at "prestige-reset" (genstart mod bonus) er udelukket** – det strider mod beskyttelsen af saves og fremskridt.
9. **Grafikbudget og licens** for nye bygninger/bydel (originale assets som i 1.1, `ART_LICENSE.md`).
10. **Nyt navn til historik/Hall of Fame i UI** (engelsk UI er ejerens præference: fx "Club History", "Hall of Fame", "Board Brief").

---

## 6. Ikke-forhandlelige rammer for alle versioner

- Ingen pay-to-win, ingen abonnementer; køb = tidsforspring, aldrig succes.
- Kampe, sæsoner og turneringer kun i aktiv tid; 2-timers offline-loft uændret.
- `version: 2` bevares; nye felter migreres additivt; ugyldige saves afvises uden overskrivning; købskvitteringer, reklamefrihed og kontorejerskab røres ikke.
- Kosmetisk tilfældighed må aldrig forbruge `g.rng`; golden tests (`office-baseline.json`, 6-seed/100-sæsoner) skal være grønne eller bevidst re-baselinet med ejerens accept.
- Visuel vækst afledes af faktisk tilstand; ingen falske faciliteter; ingen rigtige klubber, turneringer eller logoer.
