# S4 · Stadion, kamp, pokal, Club History, belønninger, butik (PROTOTYPE)

Alt her er HTML/CSS-prototyper renderet med Playwright/Chromium (390×844 pt @2x). **Intet er testet på iPhone.** Ingen app-kode er ændret. Tokens følger S1 v1 (`../S1-identitet/tokens.css`: palet, Big Shoulders til tal, radier, kanter, svævende fanebar, S1-crest). Klub og data følger baseline (Testbridge Rovers, mid-10h/100 t/1000 t).

## Leverancer
| Ark (`sheets/`) | Indhold |
|---|---|
| `01-stadion-progression-foer-efter.png` | Før (bz-01/02/03/15) · progressionsbånd Div 20 → Div 1 → ring 5 → ring 10 · Stadium-fanen + "Ring 3 is open" |
| `02-kampoplevelse-foer-efter.png` | Før (nav-08, lg-10) · kampbanner, tabeløjeblik, almindelig oprykning, Div 1-æra, Reducer bevægelse |
| `03-pokal-lodtraekning-bracket-sensation.png` | Båndet lodtrækning, bracket, "Giant killing", historik-post (intet "før": findes ikke i RC) |
| `04a-club-history-hub-vaekst.png` | Før (Trophies, History, next-gen-prototype) · hub ved ny klub / 100 t / 1000 t |
| `04b-club-history-sektioner.png` | Trophy Room, Hall of Legends (Legends XI), induktion, Club Records, Season Archive, Former Players |
| `04c-farewell-season-afskedskort.png` | S3's Farewell Season-kort → afskedskort → optagelse |
| `05-motion-storyboard.png` | Storyboards: oprykning, trofæløft, milepæl-toast + Reducer bevægelse, med tider |
| `06-butik-foer-efter.png` | Før (sh-02/03/05, **rekonstruerede**) · butik, review-ark, ad-free ejet |

Enkeltskærme i `screens/` (25 stk.). Kilde i `src/` (`node src/<fil>.mjs`, derefter `nice -n 19 node src/render.mjs <html>`; `src/shrink.py` holder PNG ≤ 3 MB). Kunst i `src/assets/` er beskæringer af egne renders fra `claude/visual-research` (stand L1–L4) og `claude/visual-grounds` V2; trofæer, ringe-badge, crest og ikoner er egen SVG.

## Behold · ændr · hvorfor
- **Stadion.** *Behold* forecast-tal, kampagne/sponsor, standnavne, knapper. *Ændr*: stadionet vises som kunst (A+C/V2 – ingen ny retning), ét stort næste mål (næste ring) øverst med pris i "≈ kampdage", maks. 2 problemer med pris på knappen. *Nyt signatur-element*: ringe-badge (10 koncentriske ringe, fyldes i klubfarve). *Hvorfor*: i dag er Stadium 3,8–5,0 skærme lister uden billede af stadionet; ejeren vil have stadionudvidelser som reelle milepæle. Ringe vises kun bag flag og kun for tjente penge (tekst siger det).
- **Kamp.** *Behold* banneret (plads, 4,8/7 s, tryk → detaljer, ikke-blokerende). *Ændr*: målscorere, ▲/▼ tabelplads, ungdom samlet i én chip, synlig nedtælling; tre niveauer (kamp · titel/oprykning · æra). Fuldskærm kun ved få æra-øjeblikke (første Div 1, første Div 1-titel/pokal, The Double, legende-optagelse), kan springes over efter 0,6 s, ingen reklame (beslutning 19).
- **Pokal.** Segment *Cup* i League (ingen ny fane). Lodtrækning viser alle 5 bånd (alle divisioner med), ærlig underdog-chance, hjemmebane til laveste. "Giant killing" får eget stempel, divisionsforskel og en plads i rekorderne (ejeren: sensationer skal registreres i historikken). Præmier efter plan/05 (godkendt retning, endeligt efter simulering).
- **Club History** (ny signatur): "klubbens museum" – navy med guldfolie, kapitler/æraer som tidslinje, trofæhylder med spotlys, plaketter. Erstatter League › Trophies; alt nuværende indhold flyttes ind, intet slettes. Hierarki: store hædre > oprykningstitler > ungdom (i dag er 1.189 titler ens gule kasser). Tomme tilstande giver et første mål; 1000 t foldes i kapitler og ×n. Mærker efter plan/09 (servant/legend/one-club/icon; guld-gradient kun for Icon). Spilleren optager selv (rolig knap, ingen pop-up, 6 faste indskrifter). Legends XI vælges af spilleren. Afskedskortet er tak-tonet uden styrketal.
- **Belønninger/animation.** Tre niveauer, én ad gangen (kø), S1-tider (90/160/240/600 ms), konfetti ≤ 60 partikler forbagt, Reducer bevægelse = fades ≤ 120 ms. Trofæet "flyver" ind i Trophy Room, så belønningen har et sted at bo.
- **Butik.** Kun præsentation; samme 5 pakker + Remove ads, samme navne og "Review"-flow. Nyt: beløb i dag og "min of income" pr. pakke (rewardMinutes 12/30/70/150/340 × netto), pris på knappen (≥ 44 pt), ✓/✗-liste for Remove ads, "Not now" lige så stor som køb, tydelig ejet-tilstand. **Priser er baseline-pladsholdere og mærket "placeholder"**; Empire vist med 340 min. Ingen best-value-skilte, nedtællinger eller knaphed.

## Estimat (skøn, agent-timer, ikke målt)
| Del | Skøn | Afhænger af |
|---|---|---|
| Kampbanner v2 + tabeløjeblik | 6–10 t | – |
| Belønningsniveauer 2–3 + Reducer bevægelse + kø | 12–20 t | Reanimated, haptics (findes) |
| Stadium-fane (hero, næste ring, top-2 problemer) | 8–14 t | ringe-mekanik (flag) |
| Ringe-kunst i A+C-hybriden (3–4 sprites pr. niveau) | 15–30 t | bake-pipeline fra visual-grounds |
| Pokal-UI (lodtrækning, bracket, sensation, historik) | 14–22 t | pokal-motor + `cup`-sektion |
| Club History hub + Trophy Room + Records (eksisterende data) | 18–28 t | plan/08 |
| Hall of Legends, induktion, Former Players, sæsonlog, afskedskort | 26–40 t | N1/N3/N7/N8/N10 (plan/09) |
| Butik-præsentation | 4–8 t | ingen produktændring |

## Åbne spørgsmål
1. Placering: League › History (forslag) eller egen indgang fra More/Club? (S2)
2. Pokalens navn ("Challenge Cup" er pladsholder) og om sejrschancen skal vises.
3. Ringe-kunst: overetage/hjørner som nye sprites – ønskes det før lancering, eller kun badge + tal i første omgang?
4. Skal Legends XI vises på Club-fanen/grounds (fx statuer/plaketter i klubhuset – kosmetisk, jf. N11)?
5. S3's farvelkort viser 950 seniorkampe på 18 sæsoner (maks. 216 med 12 kampe/sæson); S4 bruger 204. Skal afstemmes.
6. Butik: må "min of income" stå ved prisen (værdien pr. krone er ikke monoton: Club Investment giver færre min/$ end Small)? Det er ærligt, men kan rejse spørgsmål.
7. Kunsten er i standardpaletten (grøn "Evergreen FC"-skiltning); klubomfarvning (V0-ark 09) skal bruges i produktion.
