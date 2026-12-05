# F · Samlet design (fase 3) – ét spil, ikke fire (PROTOTYPE)

Alt her er HTML/CSS-prototyper renderet med Playwright/Chromium (390×844 pt @2x). **Intet er testet på iPhone.** Ingen app-kode eller specialistmapper er ændret. Illustrative data er mærket direkte på skærmen. Priserne er pladsholdere. Butikkens "før"-billeder (sh-02/03/05) er rekonstruerede iOS-sandbox-skærme (se `00-baseline/README.md`).

## Til ejeren
- **`galleri/index.html`**: før/efter pr. område, "Behold som i dag" og "Beslutninger til ejeren". Siden er selvstændig: relative stier og intet netværk.
- **`galleri/01…12-*.png`**: de samme 12 ark som PNG til telefonen (0,2–1,0 MB hver).

## Hvad er samlet
| Før (fire spil) | Nu (ét spil) |
|---|---|
| Fire headere: 233 / 160 / ca. 202 / 173 pt | **Én header i to varianter.** Club-fanen: identitet + 2 piller (net/min, kampdag) = **168 pt** på alle 10 Club-skærme. Alle andre faner og undersider: én række med kasse, **netto/min under kassen** og kampdagsring = **114 pt** på alle 32 skærme |
| Fanebar: More eller History, League med trofæ | **Club · Squad · League · Business · History** på alle skærme. League-glyf = tabel (`list.number`). Svævende glasbar med bundinset (S1.11) |
| 11/12 pt-kickers, 10 pt i S4 | **tokens.css v1.1**: `--t-caption` 12/16. Tilføjet `--c-transition` og `--c-farewell` |
| Tre trup-rækker, to spillerkort | **Én række** (S3) med S2's accordion og S1's niveau-disk. **Ét kort** (S3's ark) |
| To butikker, to Stadium-faner | **S4-butik** med S1's mønt-stakke. **Ét Stadium**: S4 øverst (kunst, næste ring, højst 2 problemer), S2's rækker nedenunder |
| Club History via League eller More | **History-fanen.** Indstillinger bag tandhjul. Trofæ-animation, auto-salgslog og "Induct" peger hertil |
| Tal fra fire forskellige saves | **Ét kanonisk datasæt** (`src/data.js`). Se "Datarealisme" |

Genbrug: S2's kit og skærme (porteret), S1's `icons.js`/`crest.js` (kopieret uændret og indlæst via vm), S3's række-, kort-, flag- og overgangssprog, S4's museum-, stadion-, kamp-, pokal- og butikssprog og S4's kunst (`assets/`).

## Kritikerens rettelser (tjekliste)
- [x] **S1.9/C**: S2's kompakte HUD overalt, netto/min bevaret i én-rækkes-HUD'en. History-headeren har også kasse og kampdagsring.
- [x] **S1.10**: pilleknapper med bundkant bevaret.
- [x] **S1.12/13, E**: én række, ét kort, én butik.
- [x] **S1.6**: SF Symbols til UI-glyffer. Kun 10 egne spilglyffer (identitetsark).
- [x] **S1.11**: bundinset. Intet indhold ligger fast under fanebaren (Remove ads, Squad).
- [x] **S1.14**: gradient kun i header, heltekort, museum og farvel. Ingen glas på indholdskort.
- [x] **B / S2.9**: 12 pt-gulv. Undtaget er kun den native fanebar (11 pt) og crest-monogrammet.
- [x] **S2.2**: kortvindue på 300 pt. "Season 1201" er fjernet (nu Season 999). Sæsonmål er udeladt, til funktionen er godkendt.
- [x] **S2.4/A**: League = Matchday | Cup uden trofæ-ikon. Trophies er flyttet til History.
- [x] **D**: én Stadium-fane (S4 øverst, S2 nedenunder).
- [x] **G**: stadionkunsten er mærket "Art not recoloured" (V0-omfarvning i produktion).
- [x] **H**: kampbanneret ligger over dokkens overkant i højst 72 pt og dækker aldrig dokkens knapper. Dok kun på Club.
- [x] **S3.1**: rækken viser navn, niveau, position, alder, ★ og én status. Løn er flyttet til kortet. Sell er en neutral sekundær knap.
- [x] **S3.4/I**: senior-kampe ≤ 12 × sæsoner (Schneider 204/18, Santos 131/12). Ungdomskampe ≤ 12 pr. år i båndet. "Captain" er fjernet.
- [x] **S3.7/F**: ur pr. række, vist samlet når fristen er ens. Én række vises med eget ur (rykket op midt i sæsonen).
- [x] **S3.8/K**: talent som roligt "Academy news"-ark. Ingen stråler, konfetti eller "★★★★★ POTENTIAL"-kort. Højst én gang pr. klubår.
- [x] **S3.9**: teksten "nothing is sold without your OK" bruges ikke. Auto-salg forklares overalt som "auto-sold … listed in Club History" (overgangsgruppen og Season Archive). S3's sæsonafslutningsskærm er ikke gentaget her.
- [x] **S3.10**: 1000 t bruger Season 999, ikke "S44". Kampdagspillen klippes ikke.
- [x] **S4.1**: "≈ 9 matchdays" er erstattet af en defineret enhed: "≈ 4 h of play at +$2071/min" ($498K ÷ $2071).
- [x] **S4.4/S4.6**: ingen målminutter ("Yamada 2, Weber"). Tabellen viser "1st promoted · 2nd promotion playoff" (beslutning 12).
- [x] **S4.6**: ét pokalnavn, "Floodlight Cup", som pladsholder til ejeren (spørgsmål 7). Sejrschance vist.
- [x] **S4.7**: totaler fra baseline 1000 t ($701.9K, +$2071, 1.189 titler = 94 senior + 1.095 ungdom, intet dobbelttalt). 100 t = Season 98. Legends XI er en plakethylde, ikke en bane. Legender ≤ 22 seniorsæsoner og ≤ 12 kampe pr. sæson.
- [x] **S4.8**: kun sande indskrifter tilbydes. "Final appearance" er mærket "needs the last-match fix".
- [x] **S4.9**: trofæet flyver til History-fanen (prik på History).
- [x] **S4.10**: intet "SANDBOX". "Prices are placeholders" er mærket. Bundinset.
- [x] **J**: tokens v1.1. S3's egne variabler er erstattet af `tokens.css`.
- [x] **Dynamic Type**: `a11y-dynamic-type-senior` (xxxLarge ≈ 135 %). Rækkerne vokser og ombrydes. HUD'en har loft på 1,3×, og klubnavnet afkortes.
- [x] **Reduce Motion**: `match-era-div1-reduce-motion` + motion-panelet (fades ≤ 120 ms, ingen konfetti, skalering eller flyv).

## Egen verifikation (målt i DOM, `metrics.json`, 46 skærme)
- **Headerhøjde:**
  - Club-varianten er 168 pt på alle 10 skærme, og kompakt er 114 pt på alle 32.
  - Undtagelser:
    - Dynamic Type-eksemplet er 124 pt (forventet: HUD-tekst ×1,3).
    - 3 fuldskærme har ingen header: Found your club og æra ×2.
- **Mindste tekst: 12 pt på alle 46 skærme** (fanebar og SVG-monogram er ikke målt).
- **Trykflader:** 0 af 579 målte mål er under 44×44 pt. Målt er knapper, piller, segmenter, rækker, faner, Sell/Train/Induct og Skip.
- **Tal:**
  - Kontrolleret mod baseline af samme save:
    - 10 min: $26.57, +$15.30, MD 3
    - 1 t: +$51.23 × 120 = $6148
    - 10 t: $2587, +$91.83, MD 121, Season 8, 74 %, 556/580, 16/18/796
    - 1000 t: $701.9K, +$2071, MD 12001, Season 999, 44 %, 7.960, 1.189/960/122.841, lønninger $7.70/$4.85/$1.78, Schneider går på pension
  - Butik: $91.83 × 12/30/70/150/340 = $1,102 / $2,755 / $6,428 / $13,775 / $31,222.
  - Titelsum: 10 + 47 + 20 + 7 + 10 = 94 senior, og 967 + 92 + 35 + 1 = 1.095 ungdom.
  - Oprykningsbanneret (9-2-1, 29 point) hænger sammen med tabeløjeblikket (4 point efter 3 runder).
- **Ikke målt:** rigtig iOS-rendering, VoiceOver og AX-størrelser over xxxLarge.

## Åbne punkter
1. **To sæsontællere i 1.2.0.** Hubben viser "Season 13/1201" (klubrunder à 10), mens holdsiden viser S8/S999 (seniorliga à 12). Prototypen bruger kun seniorsæsonen. Ungdomsrekorder vises uden sæsonnummer. Én tæller bør vælges i appen.
2. **Seniorkamp-tælleren** (950 = alle afdelinger) skal rettes (beslutning 7). Rekorder og kort forudsætter rettelsen.
3. **Illustrativt (lanceringsfunktioner):** positioner, ★, salgspriser, overgangsgruppe, pokal, ringpris, legender og arkivrækker. Navnene i overgangsgruppen er rigtige akademinavne.
4. **Stadionkunsten** er ikke omfarvet. Ring-sprites ligger efter lanceringen (spørgsmål 10).
5. **Ejerspørgsmål 1–10** er samlet i galleriet med anbefalinger. Sæsonmål på Club afventer godkendelse.

## Indsats (estimat, netto udviklerdage, ét samlet system)
| Lanceringskritisk | Dage |
|---|---|
| Tokens v1.1, 12 pt-gulv (ca. 57 steder), 44 pt-mål, klubmærke, farveroller | 3–5 |
| Én HUD (2 varianter), fanebar med inset, History-skal, SF Symbols + 10 glyffer | 5–7 |
| Club-fanen (vindue, næste skridt, dok), "Since you left", FTUE-tip | 7–10 |
| Squad: række, accordion, "Needs you", trupkort, spillerkort-ark | 9–13 |
| Salg på 2 tryk, Undo, massesalg, oprykningsforslag | 5–7 |
| Overgangsgruppe-UI og auto-salgslog (kræver aldersmotor) | 3–4 |
| Business: samlet Stadium og Training-rækker | 4–6 |
| Kampbanner v2 og tabeløjeblik | 1–2 |
| History-hub, Trophy Room, Records, Former Players, afskedskort (basis) | 5–7 |
| Butikspræsentation | 1 |
| Dynamic Type- og Reduce Motion-runde, re-baseline af snapshots | 3–5 |
| **I alt, lanceringskritisk** | **≈ 46–67** |

| Kan følge senere | Dage |
|---|---|
| Hall of Legends, optagelse, Legends XI, arkivkapitler | 5–8 |
| Belønningsniveau 2–3, kø og æra-skærme | 2–3 |
| Talent-nyhed | 1–2 |
| Pokal-UI (kræver pokalmotor) | 2–3 |
| Ringe-badge og ring-milepæl (funktionsflag) | 1–2 |
| App-ikon, finalisering | 1 |
| Polering af AX-størrelser | 2–3 |
| **I alt, senere** | **≈ 14–22** |

**Netto i alt ≈ 60–89 udviklerdage**, i tråd med kritikerens 60–90. Ikke medregnet: aldersmotor, pokalmotor, N1/N3/N7/N8 og N6/B1, ring-sprite-pipeline og VoiceOver-runde.

## Genskab
```sh
cd CLAUDE_REVIEW/design/F-samlet
nice -n 19 node src/render.js      # proto/*.html → png/*.png @2x + metrics.json (ét browser-vindue ad gangen)
nice -n 19 node src/gallery.js     # paneler, galleri/img (nedskaleret), galleri/index.html og 12 PNG-ark
```
Kilder: `src/kit.js` (header, fanebar, komponenter), `src/data.js` (kanonisk datasæt), `src/screens-*.js`, `src/panels.js`, `tokens.css` v1.1, `fonts/` (Big Shoulders, OFL) og `assets/` (S2- og S4-kunst samt S1's app-ikon-udsnit).
