# K · Uafhængig designkritik af S1–S4 (PROTOTYPE-materiale)

Kritikeren har ikke lavet nogen af forslagene. Vurderingen bygger på specialisternes PNG'er (set én for én), deres kilder og målinger, baseline (`00-baseline/`), BESLUTNINGSLOG og plan/08–09 (`/home/user/fci-nextgen/CLAUDE_REVIEW/next-gen/`). Intet er testet på iPhone. Ingen specialistmapper eller app-kode er ændret.

**Bilag:** `k01-fejl-og-inkonsistenser.png` med 13 markerede fejl på forslagene og en sammenligning af headerhøjder.

## Samlet vurdering

**Retningen er rigtig, og kvaliteten er høj.** Forslagene bevarer spillets egen identitet: Floodlit Saturday-paletten, navy-HUD, kridtkort med bundkant, chunky knapper og grounds-kunsten. De retter de reelle svagheder i baseline:

- Scroll: Children 14,8 skærme, Academy (60 hold) 49,2 og Business ca. 5.
- 28 % af teksten er 11 pt eller mindre.
- 65 af 71 skærme har trykflader under 44 pt.
- Trophies vises som 1.189 ens gule kasser.

Det ligner et mobilspil og ikke en hjemmeside. Club History (S4) og overgangsgruppen (S3) er de stærkeste nye bidrag.

**Men det er fire spil, der deler en palet, ikke ét spil.** Fire problemer går igen:

1. **Fire forskellige headere:** S1 233 pt, S2 160/104 pt, S3 ca. 202 pt, S4 173 pt.
2. **Komponenter er designet flere gange:**
   - to butikker (S1, S4)
   - to Stadium-faner (S2, S4)
   - tre trup-rækker (S1, S2, S3)
   - to spillerkort (S1, S3)
3. **To navigationsmodeller for Club History.**
4. **Urealistiske tal** i præcis de skærme, der skal bære følelsen: 950, 864 og 852 seniorkampe, $9.84B, "Season 1201"/"S44" om samme save, og målminutter, som motoren ikke har.

Intet af det er dyrt at rette, men det skal rettes, **før ejeren ser samlingen (fase 3)**.

Tilgængelighed: S1's kontrasttal er efterregnet og passer alle (fx 4,68, 4,32, 3,86, 2,27, 5,56 og 15,45). Scroll-tallene er efterregnet fra metrics og passer. Bemærk dog, at S2 deler med 651 pt synlig højde, mens baseline deler med 627 pt. Det pynter tallene med ca. 4 %. Ingen af specialisterne har renderet en Dynamic Type-størrelse (fx AX3), og det mangler.

---

## Vurdering pr. forslag

### S1 · Identitet og designsystem

| # | Forslag | Dom | Begrundelse | Krævede rettelser |
|---|---|---|---|---|
| S1.1 | Farveroller (+penge #1B7A43, alarm kun som fyld, tekst-ink pr. afdeling) | **Godkend** | Efterregnet: 4,68 mod 4,32 og 3,86. Ren gevinst | – |
| S1.2 | Klubmærke: bar under initialer, auto-kontur, LOD | **Godkend** | Retter en synlig fejl ("TBR" ligner overstreget) uden save-ændring | – |
| S1.3 | Big Shoulders til tal | **Godkend med rettelser** | Giver ejerskab ("scoreboard") til lav pris (OFL) | Brug tabulære cifre. Sæt et loft over Dynamic Type i HUD (1,3×). Ejerspørgsmål 2 |
| S1.4 | Typeskala 18 → 7 størrelser | **Godkend med rettelser** | Stor oprydning | `--t-caption` hæves til **12 pt** (se inkonsistens B) |
| S1.5 | 44 pt for segmenter, HUD, Review og kortkontroller | **Godkend** | Højeste værdi pr. dag i hele materialet | – |
| S1.6 | 40 egne ikoner | **Godkend med rettelser** | Pæne, men generiske (Lucide-agtige). Lanceringen er iOS | Brug SF Symbols (expo-symbols) til alle UI-glyffer. Tegn kun ca. 10 egne spilglyffer: mønt, homegrown, stadion, legende, pokal, kampdag, træning, fans, billet og rekord. Sparer 1–2 dage |
| S1.7 | App-ikon A "Floodlit crest" | **Godkend med rettelser** | Klart bedre end i dag, men skjold + bane er en udbredt genre-kliché | Gør projektørstrålerne og navy/guld til det bærende. Vurdér A og B på en rigtig hjemmeskærm ved 60 pt før valg. Ejerspørgsmål 3 |
| S1.8 | Talent rød → hindbær #D9467A | **Godkend** | Rød betyder så kun tab. Kun prik og stribe, tekst i #A3254F (6,92) | Ejerspørgsmål 4 |
| S1.9 | Header med 44 pt-piller **og** quick-knapper (+21 pt) | **Afvis** | Gør det mest brugte element større, hvor S2 gør det mindre | Brug S2's kompakte HUD overalt |
| S1.10 | Knapper fra pille til radius 14 | **Afvis** | Ændring uden dokumenteret gevinst, og pillen er en del af det, der virker | Behold pillen (bundkanten bevares) |
| S1.11 | Svævende glas-fanebar (iOS 26 NativeTabs) | **Godkend med rettelser** | Svarer til det, iOS faktisk tegner | Bundinset på alt indhold: S1-squad og S4-butik har indhold under baren. Blur-fallback før iOS 26 |
| S1.12 | Spillerrække og spillerkort | **Afvis som selvstændigt** | Erstattes af S3 | Ét kort: S3's ark, med S1's niveau-disk og karriere-prikker |
| S1.13 | Butik | **Afvis som selvstændigt** | S4 er mere ærlig og informativ | Brug S4, med S1's mønt-stakke (findes allerede i S4) |
| S1.14 | Materialer (navy-gradient, "mowing", projektørskær) | **Godkend med rettelser** | Diskret og passer til temaet | Kun i header og helte-kort. Ingen glas eller gradient på indholdskort |

### S2 · Hjem, navigation, førstegang og læsbarhed

| # | Forslag | Dom | Begrundelse | Krævede rettelser |
|---|---|---|---|---|
| S2.1 | Kompakt HUD og handlingsdok i tommelzonen | **Godkend med rettelser** | +110 pt indhold pr. fane. Handlingen flyttes fra y ≈ 190 til 700–760 pt | Netto/min skal stå som lille linje under kassen i én-rækkes-HUD'en: idle-feedback må ikke forsvinde. Regler for kampbanner og dok (se inkonsistens H). History-headeren skal også have kasse og kampdagsring |
| S2.2 | Club-fanen: Since you left → kortvindue → ét næste-skridt-kort → sæsonmål → genveje | **Godkend med rettelser** | Svarer på "hvad gør jeg nu?" | Kortvinduet skal være mindst 300 pt og bevare animationerne. Sæsonmål vises kun, hvis funktionen godkendes. Fjern "Season 1201" (baseline 1000 t = Season 999) |
| S2.3 | More → History som 5. fane, indstillinger bag tandhjul | **Godkend** | Giver Club History den plads, ejeren ønsker. Ingen ekstra fane | Se inkonsistens A |
| S2.4 | Trophies flytter til History. League = Matchday \| Cup | **Godkend** | Ét sted for historik | League-ikonet må ikke være et trofæ (S1 og S2 bruger trofæ). Brug fx en tabel-glyf |
| S2.5 | FTUE: lær ved at gøre, ét tip ad gangen, 3–4 tip | **Godkend** | Godt eksempel: "about 26 min at +$4.45/min" er efterregnet og korrekt | Ingen interstitials i første session er allerede godkendt (beslutning 19, "beskyttelse af nye spillere"). Det kræver ikke et nyt ejerspørgsmål |
| S2.6 | "Since you left" erstatter Welcome back og offline-noten | **Godkend** | 2,8 → 1,2 skærme. Tallene stemmer ($51.23 × 120 = $6148) | – |
| S2.7 | Business: flaskehals øverst, rækker, foldede lister | **Godkend med rettelser** | 5,0 → 1,6 og 4,7 → 2,4 skærme | Stadium-fanen flettes med S4.1 (inkonsistens D) |
| S2.8 | Squad: hold-accordion | **Godkend med rettelser** | 14,8 → 1,8 skærme | Én komponent sammen med S3.3 (inkonsistens E) |
| S2.9 | Mindste tekst 12 pt | **Godkend** | – | Bliver token-reglen (inkonsistens B) |
| S2.10 | ClubForm med 44 pt og automatisk kortnavn | **Godkend** | 20/27 → 0/25 små mål | – |

### S3 · Trup og spillere

| # | Forslag | Dom | Begrundelse | Krævede rettelser |
|---|---|---|---|---|
| S3.1 | Rækken som arbejdsflade med Sell til fast pris | **Godkend med rettelser** | Følger beslutning 7 | Seniorrækken har 7–8 informationer (flag, homegrown, status, position, alder, ★, løn, Sell). Det nærmer sig FM-tæthed. Behold navn, niveau, position, alder, ★ og én status. **Løn flyttes til kortet.** Sell skal være en neutral sekundær knap, ikke rosa/rød: salg til fair værdi er ikke et tab |
| S3.2 | Trupkort (GK/DEF/MID/FWD, tyndeste linje, én anbefaling) | **Godkend** | Ingen taktik, kun overblik | – |
| S3.3 | "Needs you" øverst og sammenklappede hold | **Godkend** | Senior 5,1 → 3,2; Academy (60) 49,2 → 2,5. Efterregnet | Flettes med S2.8 |
| S3.4 | Spillerkort som ark (alder, ★, karrierefase, rejse, hæder) | **Godkend med rettelser** | Det bedste spillerkort i materialet | **Datafejl:** Santos 30 år med 783 seniorkampe og Schneider med 950 (maks. ca. 144 og 216). Ungdomskampe (Youth 61/62, Academy 55) skal tjekkes mod aldersmodellen. Fjern "Captain"-hæderen (begrebet findes ikke) |
| S3.5 | Salg på 2 tryk med konsekvenser, Undo 5 s og massesalg | **Godkend** | Beslutning 7 og 8 | Undo-tests er en del af estimatet |
| S3.6 | Oprykningsforslag efter position med synlig grund | **Godkend** | Beslutning 7 | – |
| S3.7 | Overgangsgruppe 6×6 med fælles ur og auto-salg til fair værdi | **Godkend med rettelser** | Gør passivitet synlig, og ingen forsvinder ubemærket (beslutning 34) | Brug en ur-komponent pr. række, der vises som ét fælles ur, når alle har samme frist (inkonsistens F). Transition-lilla (#5B3FA8 på #ECE6FA = 6,34) og farvel-plum skal ind i `tokens.css` |
| S3.8 | "A rare talent has joined your academy" | **Godkend med rettelser** | Beslutning 31 | Solstråler, konfetti og "★★★★★ POTENTIAL"-kort ligner en gacha-afsløring, selv uden køb. Ejeren har afvist lootboxes. Gør det til en "Academy news"-historie: spotlight uden stråler og uden konfetti. Frekvens: se ejerspørgsmål 8 |
| S3.9 | Sæsonafslutning med generationer | **Godkend med rettelser** | Fejringen kommer først, og "no one left unnoticed" er godt | Knappen siger "nothing is sold without your OK", men skærmen viser "1 auto-sold". Ret teksten, fx "Auto-sales are listed in Club History". Ret 950 og 852 kampe. "Veter" er afkortet |
| S3.10 | Baseline-header (208 pt) beholdt | **Afvis** | – | Re-render med S2's kompakte HUD. Kampdagspillen er i dag klippet ved højre kant (a01, d01). Senior-skærme ved 1000 t skal bruge sæsontal ca. 999 (ikke "S44") |

### S4 · Stadion, kamp, pokal, Club History, belønninger og butik

| # | Forslag | Dom | Begrundelse | Krævede rettelser |
|---|---|---|---|---|
| S4.1 | Stadium-fanen: kunst-helt, én næste ring, højst 2 problemer | **Godkend med rettelser** | Gør stadionudvidelser til milepæle (ejerens princip) | Flettes med S2.7 (inkonsistens D). Kunsten skal vises i klubbens farver (inkonsistens G). "≈ 9 matchdays of income" passer ikke med +$9,840/min ($1.16M ≈ 24 kampdage á 5 min). Definér og ret tallet |
| S4.2 | Ringe-badge som signatur | **Godkend** | Ejbart og billigt (SVG). Ringtallene er efterregnet: 7.960 × 1,1ⁿ → 12.820 / 20.650 | – |
| S4.3 | Ring-sprites i A+C | **Godkend med rettelser** | Smukt, men en ny bake-pipeline | Ved lanceringen: badge + tal. Sprites senere. Ejerspørgsmål 10 |
| S4.4 | Kampbanner v2 og tabeløjeblik | **Godkend med rettelser** | Beholder den non-blokerende 4,8/7 s-timing | **Fjern målminutter** ("Dupont 12', 67'"), som motoren ikke har (plan/08 §3). Vis "Dupont 2, He Peng". "PROMOTION · TOP 2" i Div 2 er forkert: 1. rykker op, 2. går i playoff (beslutning 12) |
| S4.5 | Æra-fuldskærm (første Div 1 m.fl.), kan springes over efter 0,6 s, ingen reklame | **Godkend** | Beslutning 14 og 19 | – |
| S4.6 | Pokal: bånd, bracket, "Giant killing", historik | **Godkend med rettelser** | Godt "noget at drømme om" | Afhænger af pokalmotor og simulering. Ét navn (S2 "Senior Cup", S4 "Challenge Cup"). Ingen målminutter. Ejerspørgsmål 7 |
| S4.7 | Club History-hub og fem sektioner | **Godkend med rettelser** | Den nye signatur. Følger plan/09 og viser tomme tilstande | Indgang via History-fanen, ikke League. **Talrettelser:** $9.84B/+$1.21M (baseline $702K/+$2,071); "+1,189 youth" dobbelttæller (1.189 er det samlede antal); "121 seasons" ved 100 t (ca. 98); Thorsen S1–S29 med 312 kampe (over aldersloftet). **Legends XI** vises som plaketvæg eller hylde, ikke som opstilling på en bane (FM/line-up-look) |
| S4.8 | Afskedskort og egen optagelse med 6 faste indskrifter | **Godkend med rettelser** | Tak-tone, ingen styrketal. Plan/09 §3 | Indskrifter skal være betingede ("Thirty-one seasons, one shirt" kun hvis sandt). "Final appearance" kræver N6/B1-rettelsen. Kanonisk datasæt: S4's 204 kampe/61 mål, men 22 seniorsæsoner passer ikke til alder 36 (højst 18–19) |
| S4.9 | Belønningsniveauer 1–3, kø, Reduce Motion som fades ≤ 120 ms | **Godkend** | Tider fra S1-tokens. Én ting ad gangen | Trofæet flyver til History-fanen, ikke League |
| S4.10 | Butikspræsentation | **Godkend med rettelser** | Ingen manipulation: ingen nedtælling, ingen "best value", "Not now" lige så stor som køb, prisen på knappen. Beløbene er efterregnet (91,83 × 12/30/70/150/340) | "SANDBOX"/"PLACEHOLDER" kun i TestFlight. Bundinset under fanebaren (Remove ads ligger under den). Ejerspørgsmål 6 |

---

## Inkonsistenser på tværs, med én anbefalet løsning hver

| | Konflikt | Anbefalet løsning |
|---|---|---|
| A | Club History: S2 bruger fanen More → History, S4 bruger League › History (S3 og S4 tegner League som aktiv) | **History-fanen (S2).** League = Matchday \| Cup. Trofæ-animation, auto-salgslog og "Induct" peger alle på History. S3/S4-renders opdateres |
| B | Mindste tekst: S1 tillader 11 pt til kickers, S2 kræver 12 pt. S4 har 10 pt ("WIN", "DIV") | **12 pt overalt** (`--t-caption: 12px/16px`). Undtaget er kun den native fanebar og crest-monogrammer. Det koster intet ekstra, når typeskalaen alligevel ændres |
| C | Header: S1 233, S2 160/104, S3 ca. 202, S4 173 pt | **S2's kompakte HUD** som eneste header: Club = identitet + 2 piller (44 pt), øvrige faner = én række med kasse, netto og kampdagsring. Kollaps ved scroll er unødvendig |
| D | Stadium-fanen designet af både S2 (rækker/flaskehals) og S4 (kunst/ring) | **S4 øverst** (helt + næste ring + højst 2 problemer) og **S2 nedenunder** (rækker, foldet lager og kontorer). Ét design |
| E | Trup-række og -kort: S1, S2 og S3 har hver sin version | **S3's række og ark** med S2's accordion-adfærd og S1's niveau-disk. Ét slutelement pr. række: Train/Move up i ungdom, Sell i Senior og overgang |
| F | Overgangsgruppe: fælles ur antaget | Behold fair værdi (godkendt). Byg **ur pr. række**, der vises samlet, når fristen er ens. Manuel/tidlig oprykning midt i sæsonen kan ellers ikke vises korrekt |
| G | Stadionkunst i standardpalet (grøn "Evergreen FC") mod klubfarver | Alle ejer-renders af stadion vises i klubbens farver (TBR lilla/guld) via V0-omfarvningen, eller de mærkes tydeligt "uomfarvet" |
| H | Kampbanner (S4, nederst) og handlingsdok (S2, nederst) kolliderer | Banneret ligger **ovenpå dokkens øverste kant** i højst 72 pt og dækker aldrig dokkens knapper. Æra-fuldskærm kun ved niveau 3 |
| I | Datarealisme: 950/864/852/783/312 kampe; "S44", "Season 1201" og "Season 999" om samme save; $9.84B; målminutter | Ét **kanonisk demodatasæt** fra fixtures og plan/09: seniorkampe ≤ 12 × seniorsæsoner, seniorsæsoner ≤ alder − 18, sæson ≈ kampdag ÷ 12, 1000 t = $701.9K/+$2,071/min. Ingen minutter |
| J | Navne: "Senior Cup" mod "Challenge Cup"; plum- og lilla-farver uden token; S3 erklærer sine egne CSS-variabler i stedet for `tokens.css` | `tokens.css` v1.1 (additivt): `--c-transition`, `--c-farewell`. S3 skifter til `tokens.css`. Pokalnavnet afgøres af ejeren |
| K | Talent-begivenhed: S3 foreslår højst én gang pr. klubår | Højst én gang pr. klubår **og** kun ved klubbens første 5★ eller ny "highest potential since …". Ellers banner og "Since you left" |

## Bevar uændret (fra 1.2.0)

- Paletten Floodlit Saturday, Inter som UI-skrift, navy-header med mærke til venstre og kasse til højre.
- Chunky **pilleknapper** med farvet bundkant. Kridtkort med 3 pt bundkant.
- Isometrisk grounds-kunst som Club-fanens helt (A+C/V2-retningen). Tryk på en bygning for at opgradere.
- Kampdagsrytmen (hvert 5. aktive minut), bannerets placering og timing (4,8/7 s), ikke-blokerende, tryk → detaljer.
- Fem faner, Matchday-hubben, afdelingssegmenterne i Squad og Department view/Team view.
- Win chance i % med forklaringen "from both sides' strength. The best players play automatically" (bruges også til pokalen).
- Automatisk startopstilling, ingen taktik og intet attributgitter.
- Butikkens produkter, navne, priser, "Optional", Review-trinnet og den ærlige tekst ("never a shortcut to success").
- Offline-loftet på 2 timer og teksten "equally for every club" (flyttes til "Since you left").
- FirstSteps-indholdet (5 trin) og "The long climb"-tonen.

## Top 10: bedste værdi i forhold til indsats

| # | Ændring | Kilde | Skøn | Gevinst |
|---|---|---|---|---|
| 1 | 44 pt på Seg, HUD-piller, small-Btn og Claim | S1.5 | 1–2 d | Retter små trykflader på 65/71 skærme |
| 2 | Typeskala og 12 pt-gulv (ca. 57 steder) | S1.4/S2.9 | 2–3 d | 28 % ulæselig tekst forsvinder |
| 3 | Squad: sammenklappede hold og "Needs you" | S2.8+S3.3 | 5–8 d | 14,8 → ca. 2 og 49,2 → ca. 2,5 skærme |
| 4 | Business: foldet lager og kontorer, rækker | S2.7 | 4–6 d | 5,0 → 1,6 skærme |
| 5 | Kompakt HUD på faner uden for Club | S2.1 | 2–3 d | +110 pt indhold overalt |
| 6 | Klubmærke-rettelse og farveroller | S1.1/1.2 | 1 d | Synlig kvalitet i hver header |
| 7 | "Since you left" | S2.6 | 2–3 d | 2,8 → 1,2 skærme, ét tal, én knap |
| 8 | Kampbanner v2 (målscorere, ▲▼) | S4.4 | 1–1,5 d | Hver kamp får mening uden ny motor |
| 9 | Butikspræsentation | S4.10 | 0,5–1 d | "Hvad får jeg?" bliver besvaret, uden pris- eller produktændring |
| 10 | Club History-hub, Trophy Room og Records på eksisterende data | S4.7 (plan/08) | 2–3,5 d | Erstatter 5,6 skærme gule kasser med signaturen |

## Indsatsestimater

- **Enheder:** S4's estimat er i agent-timer (103–172 t). De øvrige er i udviklerdage. Lederen bør omregne S4 til udviklerdage. Med 8 t pr. dag er S4 ca. 13–22 dage.
- **Brutto:** S1 8–13, S2 25–35, S3 24–35 og S4 ca. 13–22, i alt **ca. 70–105 dage**.
- **Dobbelttælling på ca. 10–17 dage:**
  - S1's typografi og S2's 12 pt-grænse
  - S1's spillerrække, S2's accordion og S3's rækker
  - S2's History-skal og S4's hub
  - S2's Business og S4's Stadium-fane
- **Netto: ca. 60–90 udviklerdage.**
- **Ikke medregnet:**
  - aldersmotoren (S3)
  - pokalmotoren (S4.6)
  - N1/N3/N7/N8 og N6/B1 (S4.7–4.8)
  - ring-bake-pipelinen (15–30 t er optimistisk)
  - Dynamic Type- og VoiceOver-runder
  - re-baseline af snapshots
- **Teknisk realistisk i Expo/RN:** NativeTabs/SF Symbols, expo-font, Reanimated, forbagt Lottie (kræver dev build) og `maxFontSizeMultiplier` til HUD'en. Kortvinduet må ikke fange scroll-gesten. S2's løsning (fuldskærm for interaktion) er korrekt.

## Åbne spørgsmål til ejeren (samlet, med anbefaling)

1. **Club History som 5. fane i stedet for More?** Indstillinger ligger bag et tandhjul. Alternativet er League › History. *Anbefaling: ja, fane.*
2. **Big Shoulders** som tal- og wordmark-skrift, eller kun Inter? *Anbefaling: Big Shoulders (OFL), kun til tal.*
3. **App-ikon:** retning A, B eller det nuværende? *Anbefaling: A, vurderet på en rigtig iPhone-hjemmeskærm ved 60 pt før det endelige valg.*
4. **Talent-farven** fra rød til hindbær? *Anbefaling: ja.*
5. **Grounds-kortet som vindue** på Club-fanen (i dag ca. 470 pt) med fuldskærm ved tryk? *Anbefaling: ja, mindst 300 pt.*
6. **Butik: "min of income" ved hver pakke?** Det afslører, at Club Investment giver færrest minutter pr. dollar. *Anbefaling: ja (ærligt). Send skævheden til den økonomiske simulering, ikke til designet.*
7. **Pokalens navn, og skal sejrschancen vises?** *Anbefaling: vis den (ligaen gør det allerede). Vælg et eget navn uden varemærke.*
8. **Talent-begivenhed, hvor ofte?** *Anbefaling: fuldskærm højst én gang pr. klubår og kun ved første 5★ eller ny "highest potential since …". Ellers banner. Uden konfetti og solstråler.*
9. **Skal ★-potentiale vises allerede i Children (5–8 år)?** *Anbefaling: nej. Vis "?" indtil Youth (mindre støj, mere opdagelse).*
10. **Ring-sprites før lanceringen, eller kun badge og tal?** *Anbefaling: badge og tal ved lanceringen, sprites i en senere version.*

Besluttet af kritikeren, ikke af ejeren:

- 12 pt-gulv
- pilleknapper bevares
- S2-header
- dok kun på Club
- Legends XI som væg
- ingen målminutter

Ingen interstitials i første session er allerede godkendt (beslutning 19).
