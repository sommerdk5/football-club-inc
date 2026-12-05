# G · Sæsonslut, overløb og F1-karriereprofiler (PROTOTYPE)

HTML-prototyper renderet med Playwright (390×844 pt @2x). **Intet er testet på iPhone.** Skærmene bygger på F-samlets kit (`../F-samlet/src/kit.js`, tokens v1.1 og `data.js`), som er genbrugt uændret: header 114/168 pt, fanebaren Club · Squad · League · Business · History, pilleknapper og 12 pt-gulv. Ingen app-kode og ingen andre mapper er ændret.

## Til ejeren
- `galleri/01-saesonslut-overloeb.png`: flow, før/efter og 6 nye skærme (0,9 MB).
- `galleri/02-karriereprofiler-generationsplan.png`: før/efter og 4 nye skærme (0,7 MB).
- `png/*.png` er de enkelte skærme i fuld opløsning.

## Flow: overløb ved sæsonslut (NY – 1.2.0 har ingen sæsonafslutning)
1. **Season review** (`se-1`): resultatet vises først. Derefter overløbskortet "9 graduates have no Senior slot · 9/6" med frist (MD 12018), forslag og linjen "hvis du intet gør". Debut og farvel ligger nedenunder. "Continue · Season 1000 is under way" er altid aktiv.
2. **Beslutningsark** (`se-2`): forslaget er forvalgt. Hver række viser niveau, navn, position, alder, ★, salgsværdi, løn og valget (Promote / Wait / Sell). Totaler står fast i bunden: kasse, løn pr. min, Senior 25/25 og gruppe 6/6. Ét tryk bekræfter.
3. **Multi-valg** (`se-3`): filtre (Over capacity, GK, 4–5★) og massehandlingerne Wait, Promote og Sell med konsekvens ("Sell 3 now: +$12.6K – samme fair pris som auto-salget"). Promote er grå, når Senior er fuld. Sektionen "Make room in Senior" viser veteraner med profil.
4. **Ejeren springer over** (`se-4`): sæsonen kører videre. Club-fanen viser et ikke-blokerende kort med ur i kampdage ("3 matchdays left · ≈ 15 min") og konsekvensen: hvem der forsvinder og beløbet. Der er en prik på Squad, og dokken har "Review 9".
5. **Auto-salg** (`se-5`): efter MD 12018 sælges alle uafklarede til fair værdi, aldrig under afgangsgebyret. Der kommer en toast og **én samlet linje** i Season Archive med total, antal og navne. Alle spillerne står i Former Players.
6. **Dynamic Type xxxLarge** (`a11y-dt`): rækkerne ombrydes, valgknappen flytter under rækken, og headeren har loft på 1,3×.

## Regler vist (BESLUTNINGSLOG gruppe 7/8 og plan/07 §5.2)
- Overløb venter på **samme 6-kampdagesur** som gruppen. Gruppen må vise 9/6 indtil fristen og er tom bagefter. Ingen permanent ekstra kapacitet, og Senior forbliver 25.
- Auto-salg = fair værdi (≥ afgangsgebyr, beslutning 37) og samles i én historiklinje pr. frist (§5.2 punkt 3).
- Værdi = F-samlets `value()` × 2 for 4–5★ ≤ 27 år (beslutning 36). Løn er interpoleret mellem de rigtige $1.78 (Lv 45) og $4.85 (Lv 135).
- Forslaget forklarer sig selv: FWD mister Schneider, og Kofi er 5★. Han får pladsen fra Alfie Robinson (34, tidlig top, i pensionsvinduet). De to 2★-målmænd sælges, fordi truppen har 3 GK. Resultat: +$44.7K og −$1.36/min i løn. Gør ejeren intet: +$59.2K, og to 4–5★ forlader klubben.
- Data: 10 dimittender. 1 tager Schneiders plads, 6 får plads i gruppen, og 3 er over kapaciteten (gennemsnit 3, plan/07). Kasse og kampdage er regnet fra 1000 t-tallene ($701.9K, +$2071/min, 12 kampdage à 5 min pr. sæson).

## F1-karriereprofiler
- **Række** (`cp-1`): én statuslinje med profil og fase ("Early peak · may retire (31–38)", "Late bloomer · declining since 33"). Kortet til generationsplanen ligger øverst.
- **Kort** (`cp-2`, Ben Klein, 29, tidlig top): profilbjælke 19–42 med top, tilbagegang og pensionsvindue, sammenligning af de tre profiler og "Ready to replace him".
- **Generationsplan** (`cp-3`/`cp-4`):
  - stærke spillere pr. linje S999–S1002 (DEF 5 → 2)
  - hvem der falder først (celler: stærk / tilbagegang / kan stoppe / farvel)
  - hvem i akademiet der er klar, med ét tip
  - bevidst ingen attributter og ingen taktik.
- Profilerne afsløres ved **seniordebut** (Mathis Laurent i review) og vises ikke for akademispillere. Tal fra §5.1 med d = 2:
  - tidlig top: tilbagegang fra ~29, stopper 31–38
  - normal: tilbagegang fra ~31, stopper 33–40
  - sen blomstring: tilbagegang fra ~33, stopper 35–42.
  - Pension varsles altid en sæson før. Fordelingen i truppen er 7 / 12 / 6 (≈ 25/50/25 %).

## Måling (DOM, `metrics.json`, 10 skærme)
- Header: 114 pt på alle kompakte skærme og 168 pt på Club. Dynamic Type: 124 pt (forventet, 1,3×-loft).
- Mindste tekst: 12 pt.
- Trykflader under 44 pt: 0 af 127 målte (inkl. afkrydsningsfelter og valgknapper).

## Åbne spørgsmål
1. **Sen blomstring "stærk til ~35"** (briefens eksempel) passer ikke med plan/07, hvor tilbagegangen starter ved 33. Prototypen følger plan/07.
2. **Wait er reelt kun udsættelse**: de ventende sælges også ved fristen, medmindre ejeren åbner en Senior-plads. Skal "Wait" hedde "Keep waiting", og skal der vises en sandsynlighed?
3. **Fælles frist**: hvis gruppens og overløbets ure er forskellige (oprykning midt i sæsonen), giver det flere historiklinjer. Forslag: én linje pr. frist pr. sæson.
4. **Forslagslogik**: linjebehov + ★ + profil er en heuristik og ikke simuleret. Må forslaget foreslå at sælge en senior?
5. **Antal dimittender pr. år**: baseline viser 174 i Academy ved 1000 t. Det reelle antal 19-årige pr. år afhænger af aldersmotoren.
6. **Gruppens visning ud over 6**: 9/6 er valgt for ærlighedens skyld. Alternativet er "6/6 + 3 over".

## Genskab
```sh
cd CLAUDE_REVIEW/design/G-saesonslut-overloeb
nice -n 19 node src/render.js    # proto/*.html → png/*.png + metrics.json (én browser)
nice -n 19 node src/gallery.js   # galleri/img (nedskaleret) + 2 PNG-ark
```
Kilder: `src/gdata.js` (lag oven på F-samlets `data.js`), `src/screens.js` og `src/gallery.js`.
