# 04 – UX/UI: Klubbens samlede ligasystem

Rolle: UX/UI-designer · Branch: `claude/league-system-design` · Dato: 2026-12-03
Kun design. Ingen eksisterende filer er ændret. Mockups ligger i `CLAUDE_REVIEW/league-system/mockups/`.

Grundlag: ejerens brief (`00-ejerens-brief.md` §5–6), den eksisterende kode (`constants/colors.ts`, `components/ui.tsx`, `app/(tabs)/*.tsx`, `DEPT_COLORS` i `components/Grounds.tsx`), farvereglen i `.agents/memory/ui-colors.md` og den tidligere review `CLAUDE_REVIEW/04-ux-ui.md`.

Ejerens tilføjede krav (modtaget under arbejdet) er indarbejdet:
- **Hver afdeling skal føles som sin egen enhed.** Afdelingens stillinger, kampprogram og form skal kunne ses direkte på afdelingens egen side (fx Youth-siden viser Youth A/B-tabeller), ikke kun i en central League-skærm. Den samlede kampdag forbliver klubbens overblik.
- **Kampformater:** Children 5v5, Youth 8v8, Talent/Academy/Senior 11v11. Et hold uden nok spillere taber på **walkover**, og det skal vises tydeligt ("Walkover 0–3 · only 6 of 8 players").

---

## Sammenfatning

1. **Ingen ny fane.** League-fanen bliver klubbens *kampdagshub* med to sektioner (`Seg`): **Matchday** og **Trophies**. Squad-fanens afdelingsside (den eksisterende `Seg` med Children…Senior) får et *League*-kort øverst, så hver afdeling har sine egne tabeller. Holdets detaljeside er en stack-skærm (`/team/[id]`), som begge steder linker til.
2. **Én kampdag = ét banner.** `MatchBanner` udvides med en `matchday`-variant: W/D/L-tælling i scoreboksen, én overskrift (vigtigste resultat), én undertekst (vigtigste konsekvens) og Senior-indtægten. Tryk åbner hubben. Ingen popups pr. hold, ingen reklame mellem resultaterne (brief §11).
3. **Skalering til ~15 hold uden lange lister:** afdelingschips med antal filtrerer resultatlisten; over 8 hold foldes afdelinger uden nyheder sammen til én opsummeringslinje; hubbens hero viser kun *det, der betyder noget* (titelafgørelser, nedrykningsfare, walkover-risiko).
4. **Tidligt spil (kun Children A)** skjuler filtre og grupperinger. Hubben ligner dagens League-skærm, plus et "Grow the matchday"-kort, der viser vejen til Children B og Youth League.
5. **HUD'ens "KICK-OFF"-pille bliver "MATCHDAY n · m:ss"** og er aktiv fra første minut (Children spiller med det samme). "SENIOR XI 3/11"-låsetilstanden forsvinder fra HUD'en.
6. **Tilgængelighed:** W/D/L er altid bogstav + farve, op-/nedrykning er altid pil + farvet kant + legende, hver resultatrække er ét VoiceOver-element med fuld sætning, alle tap-mål ≥ 44 pt. Alle nye farvepar består AA (målt nedenfor).
7. **Performance:** kampdagen beregnes én gang pr. kampdag til et lille, uforanderligt `MatchdaySummary`-objekt; listerne læser kun det. Nedtællingen er en isoleret komponent, så 1-sekunds-tick ikke re-renderer tabeller.

---

## 1. Udgangspunkt i den nuværende app

| Element | I dag | Konsekvens for ligasystemet |
|---|---|---|
| Faner (`(tabs)/_layout.tsx`) | Club · Squad · League · Business · More | Fem faner er iOS-maks før "More"-overløb. Ingen ny fane. |
| `league.tsx` | Kun Senior: hero med `Ring`-nedtælling, tabel (12 rækker), "How it works", rapporter, sæsonhistorik. `FrozenLeague` når Senior mangler spillere. | Bliver hub for *alle* hold. `FrozenLeague` udgår, fordi Children altid kan spille. |
| `squad.tsx` | `Seg` med 5 afdelinger, `Seg` "Department view/Team view", spillerliste | Afdelingssiden får League-kortet (ejerkrav). |
| `MatchBanner` (`ui.tsx`) | Ét banner pr. Senior-kamp, scoreboks, indtægt; sæsonvarianter (promoted/relegated/season) | Udvides til ét banner pr. kampdag. |
| `Hud` | NET-pille + KICK-OFF-pille (eller SENIOR XI x/11) + quick-chips | Pillen viser kampdag. |
| Farver | "Floodlit Saturday": navy `#14213D`, guld `#F4C430`, grøn handling `#1B7A43`, creme kort `#FFFBF0` | Genbruges uændret. Rød kun til tab/nedrykning/walkover (farvereglen). |
| Afdelingsfarver (`DEPT_COLORS`) | Children `#F4C430`, Youth `#FF8A3D`, Talent `#E4482F`, Academy `#4F7CFF`, Senior `#14213D` | Bruges som *identitet* (stribe, prik), aldrig som semantik. Talent-rød må ikke læses som "tab": derfor kun som 4 pt stribe ved siden af teksten. |

---

## 2. Informationsarkitektur

```
Tabs
├── Club            (uændret; HUD viser kampdag)
├── Squad
│   └── [Afdeling-Seg: Children | Youth | Talent | Academy | Senior]
│        ├── Department hero  (liga, format 5v5/8v8/11v11, hold, form pr. hold)   ← NY
│        ├── League-kort       (Seg pr. hold: "Youth A · Div 7" | "Youth B · Div 10";
│        │                      top-5 tabel omkring holdet, næste kamp)            ← NY
│        ├── Walkover-advarsel (kun når et hold mangler spillere)                  ← NY
│        └── Players | Teams    (eksisterende indhold, uændret)
├── League          (klubbens kampdagshub)
│   ├── Seg: Matchday | Trophies
│   ├── Matchday
│   │   ├── Hero: næste kampdag, nedtælling (Ring), "det vigtigste" i én linje
│   │   ├── Afdelingschips: All n | Children n | Youth n | …  (kun ulåste, kun ved ≥2 afdelinger)
│   │   ├── Seneste kampdag: W/D/L-tælling + resultatrækker grupperet pr. afdeling
│   │   └── Title races & danger (maks 3 linjer)
│   └── Trophies
│       ├── Nøgletal (titler, oprykninger, kampe)
│       ├── Hylde pr. afdeling (3-kolonne-gitter, "+n Show all")
│       └── Record book (rekorder fra historiebogen)
└── Business / More (uændret)

Stack-skærme (push, ikke modal)
└── /team/[teamId]    Team detail: header (liga, div, placering, form), Seg Table | Fixtures | History
     ├── Table   – fuld divisionstabel med op-/nedrykningszoner
     ├── Fixtures – resterende kampe + spillede resultater
     └── History – sæsoner, trofæer, rekorder for holdet
```

Begrundelse:
- **Ejeren vil ikke have flere menuer.** To indgange (League = klubben, Squad = afdelingen) svarer til to mentale spørgsmål: "Hvordan gik kampdagen?" og "Hvordan går det for Youth?". Begge ender i samme holdside, så der kun findes én tabel-komponent.
- **Holdsiden er en stack-skærm** med `‹ League` eller `‹ Squad` som tilbage-knap (hvorfra man kom) og en genvej `Squad ›`/`League ›` til den anden side. Deep link: `/team/youth-a` (stabilt hold-id, jf. brief §9).
- **Trophies ligger i League-fanen**, fordi det er klubbens samlede historie. Afdelingens egne trofæer vises desuden på holdsiden under History.

### Navngivning (UI-tekst, engelsk)

| Kontekst | Tekst | Eksempel |
|---|---|---|
| Eget hold i egen UI | `<Afdeling> <bogstav>` | `Children A`, `Youth B`. Senior har kun ét hold og hedder `Senior`. |
| Eget hold i en ligatabel | `<shortName/klubnavn> <bogstav>` | `Harbourside A` (afdelingen er givet af tabellen) |
| Modstandere | Fiktivt klubnavn + aldersmarkør | `Northgate Rovers U16`, `Millbrook Minnows`, `Kestrel Town` |
| Ligaer | Briefens navne | `Local League`, `Youth League`, `Talent League`, `Academy League`, `Professional League` (kort: `Pro League`) |
| Division | `Div 7` i rækker, `Division 7` i overskrifter | |
| Kampdag | `MATCHDAY 8` (kicker), `MD 8` i smalle kolonner | |
| Walkover | `Walkover · only 6 of 8 players`, scoren `0–3` med `W/O` under | |

---

## 3. Brugerflows

**Flow A – Tjek kampdagen (hyppigst, < 5 sek.)**
1. Kampdag spilles automatisk → ét banner nederst: `MATCHDAY 8 · Senior won 2–1 · Youth A top · Children B walkover · +$2.4K · All results ›`.
2. Spilleren ignorerer banneret (forsvinder efter 6 s) *eller* trykker → League › Matchday, rullet til resultaterne for kampdag 8.
3. Tryk på en række (`Youth A 3–0 W 1st ›`) → Team detail med tabellen.

**Flow B – Følg én afdeling**
1. Squad › `Youth` (eksisterende `Seg`).
2. Department hero viser `YOUTH LEAGUE · 8v8`, `Youth A · Div 7 · 1st WWD`, `Youth B · Div 10 · 6th DLW`.
3. League-kortet viser Youth A's tabel (top 5 omkring holdet); `Seg` skifter til Youth B. `Full table & fixtures ›` → Team detail.
4. Strategisk dilemma (brief §7) bliver synligt her: tabellen siger "titel er tæt", spillerlisten lige under siger "Mika Danvers · ready for Talent". Beslutningen tages uden at skifte skærm.

**Flow C – Walkover-risiko**
1. Et hold kommer under minimumsformatet (fx Youth B 6/8 efter en oprykning).
2. Afdelingssiden viser et rødt advarselskort `⚠ WALKOVER RISK · YOUTH B · Only 6 of 8 players` med to handlinger: `Promote from Children` (grøn, primær) og `Players ›`.
3. Hubbens hero bruger linjen "Children B needs 1 more player to avoid a walkover", hvis det er det vigtigste for næste kampdag.
4. HUD-quick-chips (eksisterende `suggestions()`) kan foreslå `Promote to Youth` – ingen ny popup.
5. Sker walkoveren, vises resultatet som `0–3 · W/O` + `⚠ Walkover · only 4 of 5 players` i resultatrækken og i bannerets undertekst.

**Flow D – Sæsonafslutning (synkrone sæsoner)**
1. Sidste kampdag i sæsonen → ét banner af typen `season`: `SEASON 4 COMPLETE · 2 titles · 3 promoted · 1 relegated`. Prioritet: titel > oprykning > nedrykning.
2. Hubben viser øverst et `Season 4 review`-kort (ikke modal) med en linje pr. hold, der ændrede division, og en knap `See trophies`.
3. Nye trofæer får en "NEW"-markering i Trophies, til de er set én gang.

**Flow E – Første minutter (kun Children A)**
1. Første Children-spiller → HUD viser `MATCHDAY 1 · 4:12`.
2. League-fanen viser hero for Children A, tom resultatliste ("Your first kick-off is in 4:12"), mini-tabel og "Grow the matchday".
3. Første kamp → det almindelige banner (én kamp = samme layout som i dag, med score i scoreboksen).

---

## 4. Skærme og annoterede wireframes

### 4.1 Matchday hub – tidligt spil (kun Children A)
Mockup: `mockups/matchday-early.png`

```
┌──────────────────────────────────────┐
│ [HAR] LEAGUE · CHILDREN A · DIV 5  $84.20│ ① kicker viser vigtigste hold
│ ( NET +$6.40/min )( MATCHDAY 3 2:41 ▬▬─ )│ ② HUD-pille = kampdag
├──────────────────────────────────────┤
│ [ Matchday ]  Trophies                 │ ③ Seg (2 valg)
│ ┌ navy hero ──────────────────────┐   │
│ │ MATCHDAY 3 · DIV 5        ◔ 2:41 │   │ ④ Ring fra league.tsx genbrugt
│ │ Children A                KICK-OFF│   │
│ │ vs Millbrook Minnows · 2nd of 8  │   │
│ │ Win chance               58%     │   │
│ └──────────────────────────────────┘   │
│ ┌ MATCHDAY 2 · FULL TIME ──────────┐   │
│ │▌Children A · Div 5   4–1 [W] 2nd ▲3 ›│ ⑤ samme række-komponent som midt-spil
│ │ Form [L][W]                       │   │
│ └──────────────────────────────────┘   │
│ ┌ LOCAL LEAGUE · DIV 5   Full table › ┐ │ ⑥ mini-tabel: top + egen + næste
│ └──────────────────────────────────┘   │
│ ┌ GROW THE MATCHDAY (stiplet kant) ┐   │ ⑦ tom-tilstand = fremtid, ikke "ingenting"
│ │▌Children B forms with player 11 7 of 10 ▬▬▬─│
│ │▌Youth League – opens with Youth  │   │   grå = utilgængelig (farvereglen)
│ │ [ Sign a player · $25.00 ]       │   │   grøn = handling
│ └──────────────────────────────────┘   │
└──────────────────────────────────────┘
```
Annotationer:
- Afdelingschips og afdelingsoverskrifter er **skjult**, når der kun er én afdeling med hold. Så ser en ny spiller ikke tomme filtre.
- "How it works"-kortet fra i dag flyttes ind som `accessibilityHint`/info-ikon på heroen; teksten fylder ellers en hel skærm i tidligt spil.
- Laveste division: legenden siger "Lowest division: nobody goes down" i stedet for at vise en rød zone, der ikke findes.

### 4.2 Matchday hub – midt i spillet (8 hold)
Mockups: `mockups/matchday-mid.png`, banner-tilstand: `mockups/matchday-banner.png`

```
│ ┌ hero ────────────────────────────┐ │
│ │ MATCHDAY 9 OF 14 · 8 FIXTURES ◔3:42│ │ ① "det vigtigste" i én linje, ikke 8 kampe
│ │ Youth A can clinch the title      │ │
│ │ Children B needs 1 more player…   │ │
│ └──────────────────────────────────┘ │
│ (All 8)(●Children 3)(●Youth 2)(●Talent 2)(●Senior 1) → │ ② chips, vandret scroll, 36 pt + hitSlop
│ ┌ MATCHDAY 8 · FULL TIME   [4W][2D][2L]┐ │ ③ tælling = kampdagens dom
│ │ ● SENIOR                           │ │ ④ gruppeoverskrift, Senior først
│ │▌Senior · Div 14       2–1 [W] 5th ▲2›│ │
│ │ ● TALENT                           │ │
│ │▌Talent B · Div 10 ▼DROP 0–2 [L] 9th ▼1›│ │ ⑤ status-tag kun ved zone-skift
│ │ ● CHILDREN                         │ │
│ │▌Children B · Div 4  0–3 [L] 7th ▼2 ›│ │
│ │  at Westmere Sporting   W/O        │ │ ⑥ walkover: rød tekst + W/O under score
│ │  ⚠ Walkover · only 4 of 5 players  │ │
│ │ Senior gate +$2.4K · youth matches pay reputation │ ⑦ økonomi i én linje
│ └──────────────────────────────────┘ │
│ ┌ SEASON 4 · Title races & danger ─┐ │ ⑧ maks 3 linjer: TITLE / ▲UP / ▼DOWN
```
Rækkens anatomi (56 pt høj, hele rækken er ét tap-mål):
`[4pt afdelingsstribe] [Holdnavn · Div n (+tag)] / [vs|at modstander] [score] [W/D/L 28×28] [placering + bevægelse ▲▼–] [›]`

Sortering: Senior → Academy → Talent → Youth → Children (kommerciel motor først, som i `grounds.ts`' træningsrota). Inden for afdeling: A, B, C.

### 4.3 Det samlede kampdagsbanner
Mockup: `mockups/matchday-banner.png`

```
┌───────────────────────────────────────────┐
│ ┌──────────┐ MATCHDAY 8                  +$2.4K │
│ │[4][2][2] │ Senior won 2–1        All results › │
│ │ W · D · L│ Youth A top · Children B walkover   │
│ └──────────┘                                     │
└───────────────────────────────────────────┘
```
Regler:
- **Én kampdag → ét banner.** Bygges af `MatchdaySummary` (se §8). Ingen kø af bannere.
- **Scoreboks:** med 1 hold vises scoren som i dag (`4–1 WIN`). Med ≥ 2 hold vises tre små chips W/D/L med antal.
- **Overskrift** (1 linje) vælges efter prioritet: mesterskab vundet > oprykning sikret > Senior-resultat > største sejr.
- **Undertekst** (maks 2 udsagn): nedrykning/drop zone, walkover, ny førsteplads.
- **Højre side:** Senior-indtægt (`mint`/`rose` som i dag). Ungdomskampe viser ingen beløb.
- Tryk = åbn League › Matchday på kampdagens resultater (i dag lukker et tryk kun banneret; lukning sker fortsat ved swipe ned eller timeout). `accessibilityHint` ændres til "Opens all results".
- Sæsonafslutning bruger de eksisterende varianter `promoted`/`relegated`/`season` (guld/chalk) med flertals-tekst: `SEASON 4 COMPLETE · 2 titles · 3 promoted`.
- Visningstid: 6 s for kampdag (i dag 4,8 s for én kamp), 7 s for sæson (uændret).
- **Offline:** kampdage spillet offline (hvis det godkendes, jf. brief §5) samles i den eksisterende offline-opsummering ("While you were away: 3 matchdays · 14W 5D 5L"), ikke i bannere.
- **Reklame:** banneret må aldrig efterfølges direkte af en interstitial for ungdomsresultater; InterstitialPacer skal kun tælle Senior-kampe (brief §11, monetiseringsteamet ejer reglen).

### 4.4 Team detail (stack-skærm)
Mockup: `mockups/team-detail.png`

```
│ ‹ League                         Squad › │ ① tilbage til kilde + genvej til afdeling
│ ▌YOUTH LEAGUE · DIVISION 7 · SEASON 4  1st │
│ ▌Youth A                    19 pts · 6 to play│
│ ▌Form [W][W][D][W][W]                      │ ② seneste 5, nyeste til højre
│ (STRENGTH 31.4)(AVG LEVEL 6.2)(PLAYERS 13/15)│ ③ gennemskuelighed (brief §7)
│ [ Table ] Fixtures  History                │ ④ Seg, 3 valg
│ ┌ AFTER MATCHDAY 8 · Division 7 table  TITLE RACE ┐
│ │ #   Club              P W D L  GD Pts │
│ │ 1▲ ● Harbourside A    8 6 1 1 +14 19 │ ⑤ guld baggrund = os; grøn kant + ▲ = op
│ │ 2▲ ● Northgate…       8 5 0 3  +6 15 │
│ │ - - - - - - - - - - - - - - - - - - - │ ⑥ stiplet linje ved zonegrænse
│ │ 9▼ ● Saltmarsh…       8 1 3 4  -7  6 │ ⑦ rød kant + ▼ = ned (tilladt rød)
│ │ ▌▲ Top 2 promoted  ▌▼ Bottom 2 relegated│ ⑧ legende altid synlig
│ └───────────────────────────────────┘
│ ┌ NEXT UP · MATCHDAY 9 · vs Pellbrook   3:42 ┐ ⑨ win chance (genbrug)
│ ┌ RECENT · Results  [W] 3–0 vs Northgate  MD 8 ┐
```
- Fixtures-fanen: én række pr. runde (`MD 9 · vs Pellbrook Academy U16 · H`), spillede runder med W/D/L-chip; nuværende runde fremhævet. Ved 14–18 runder er listen kort nok til `ScrollView`.
- History-fanen: én række pr. sæson (`S3 · Div 8 · 1st · CHAMPIONS ▲`), som dagens "Season history", plus holdets rekorder (største sejr, længste stime, topscorer).
- Walkover-rækker får `W/O` som i hubben. Matchrapporten (udfold, som `ReportRow` i dag) viser kun penge for Senior.

### 4.5 Afdelingsside (Squad-fanen) – ejerkrav
Mockup: `mockups/department-youth.png`

```
│ (Children)[Youth](Talent)(Academy)(Senior) │ ① eksisterende Seg
│ ┌ navy hero ───────────────────────────┐ │
│ │▌YOUTH LEAGUE · 8v8 · SEASON 4         │ │ ② format synligt
│ │ 2 teams · 19 players                  │ │
│ │ (YOUTH A·DIV 7 1st WWD)(YOUTH B·DIV 10 6th DLW)│ ③ et "kort" pr. hold, tap → team detail
│ └───────────────────────────────────────┘ │
│ ┌ YOUR LEAGUE TABLES · Youth League ────┐ │
│ │ [Youth A · Div 7] Youth B · Div 10    │ │ ④ Seg pr. hold (≤3 hold; ellers chips)
│ │ top-5-tabel omkring holdet            │ │
│ │ ▲ Top 2 up · ▼ bottom 2 down  Full table & fixtures ›│
│ │ NEXT  vs Pellbrook Academy U16   64%  │ │
│ └───────────────────────────────────────┘ │
│ ┌ ⚠ WALKOVER RISK · YOUTH B  (coral) 6/8┐ │ ⑤ kun når relevant
│ │ If Youth B is still short at kick-off it loses 0–3 by walkover. │
│ │ [Promote from Children] [Players ›]   │ │
│ └───────────────────────────────────────┘ │
│ [ Players ] Teams                         │ ⑥ eksisterende indhold uændret
```
- Heroen erstatter ikke den eksisterende "Upgrade amount"/spillerliste; den lægges ovenover. På en låst afdeling vises i stedet `Youth League opens when you unlock Youth` i det eksisterende "is locked"-kort.
- Mini-tabellen viser 5 rækker: vinduet omkring holdet (fx placering 4–8, hvis holdet er 6.) plus en stiplet linje til nærmeste zone. Det holder kortet under ~300 pt.
- Med 4+ hold i en afdeling (fx Children A–D) bliver hold-`Seg` til vandret chip-række.

### 4.6 Trophy cabinet
Mockup: `mockups/trophy-cabinet.png`

- Navy hero: `TITLES 6 · PROMOTIONS 7 · MATCHES 312` + seneste trofæ.
- En hylde pr. afdeling (Senior øverst), 3-kolonne-gitter med pokal/medalje, titel og `Liga Div n · S3`. Maks 3 eller 4 felter pr. hylde; resten bag `+n Show all` (åbner afdelingens fulde liste i holdets History).
- **Låste mål** (stiplet, grå `unavailable`): næste divisionstitel, "National Cup · Coming later" (brief §10). De giver ambition uden ekstra menuer.
- Record book: 4 rekorder fra historiebogen (biggest win, longest unbeaten, top scorer, highest Senior finish). Mere ligger i en senere "History"-skærm (uden for scope).
- Trofæer har farve efter type: guld = mesterskab, sølv = runner-up/oprykning. Teksten bærer betydningen; farven er pynt.

---

## 5. Tomme tilstande

| Situation | Visning |
|---|---|
| Ingen spillere endnu (nyt spil) | Hub-hero: `Sign your first Children player to enter the Local League` + grøn `Sign a player`. HUD-pillen: `LOCAL LEAGUE 0/5`. |
| Children A har < 5 spillere | Hero: `Children A · 3 of 5 players`. Første kamp spilles ikke som walkover, før holdet nogensinde har været fuldt (design-forslag, se beslutninger). |
| Kun ét hold | Ingen chips, ingen gruppeoverskrifter, banner med score som i dag. |
| Ingen kampe i sæsonen endnu | `No results yet. Matchday 1 kicks off in 3:12.` |
| Trophies tom | Én hylde med låste mål for Children: `Local League Div 5 title · Not won yet`, tekst: `Win your first league to start the cabinet.` |
| Afdeling låst | Eksisterende "locked"-kort + `Youth League (8v8) opens with Youth`. |
| Holdets historik tom | `Season 1 is under way. Finished seasons land here.` (genbrug af dagens tekst). |

---

## 6. Skalering til ~15 hold

- **Hero viser kun 1–2 udsagn** (prioriteret), aldrig en liste af næste kampe. Næste kampe pr. hold står på afdelingsside og holdside.
- **Chips filtrerer** resultatlisten. `All` er standard.
- **Fold sammen over 8 hold:** i `All` vises afdelinger uden "nyheder" (ingen zoneændring, ingen walkover, ingen titel) som én 44 pt opsummeringsrække: `● CHILDREN · 4 teams · 3W 1D ›`. Tryk udfolder (eller vælger chippen). Afdelinger med nyheder vises udfoldet. Ved 15 hold giver det typisk 6–9 synlige rækker (≈ 450 pt).
- **Tabeller vises aldrig i hubben** – kun på afdelingsside (5 rækker) og holdside (fuld).
- **Holdsiden har stabil længde** uanset antal hold.
- **Trofæskab** begrænses pr. hylde (3–4 felter + "Show all").

---

## 7. Tilgængelighed

Bygger på fundene i den tidligere review (≥ 44 pt, AA, roller).

| Krav | Løsning |
|---|---|
| Tap-mål ≥ 44 pt | Resultatrækker 56 pt; chips 36 pt + `hitSlop` 4/4 (= 44); `Seg` som i dag med `SLOP`; tabelrækker er ikke tap-mål (holdsiden) – i mini-tabellen er hele kortet et link. HUD-pille har allerede `hitSlop`. |
| Farve aldrig alene | W/D/L = bogstav i chip. Zoner = ▲/▼ ved placeringen + farvet kant + legende. Walkover = "W/O" + ⚠ + tekst. Afdelingsstribe har altid afdelingsnavn som overskrift. |
| Kontrast (målt, WCAG 2.x) | `#FFF8EC` på W `#2E7F45` 4,69:1 · på L `#B3261E` 6,19:1 · på D `#5E6253` 5,94:1 · `turfDark` tekst på kort 4,79:1 · `destructive` tekst på kort 6,32:1 · `mutedForeground` på kort 6,07:1 · navy på `goldSoft` 14,05:1 · `mint`/`rose` på navy 10,81/8,41:1. Den gamle W-chip (chalk på `turf #3FA35B`, 3,01:1) og `alert` som tekst udgår i de nye komponenter. |
| VoiceOver – resultatrække | Ét element, `accessibilityRole="button"`, label: `Children B, Local League division 4. Lost 0–3 by walkover at Westmere Sporting, only 4 of 5 players. Now 7th, down 2 places.` Hint: `Opens team details`. |
| VoiceOver – tabel | Hver række ét element: `1st, Harbourside A, your team, 8 played, 19 points, goal difference plus 14, promotion place`. Kolonneoverskrifter `importantForAccessibility="no"`. |
| VoiceOver – form | `Form: won, won, drew, won, won` (ikke fem separate elementer). |
| Banner | `useAnnounce('banner', …)` som i dag, tekst: `Matchday 8 full time. 4 wins, 2 draws, 2 losses. Senior won 2–1. Youth A top. Children B walkover. Plus $2.4K.` |
| Nedtælling | Ring/HUD annonceres ikke hvert sekund; `accessibilityLabel` = `Matchday 9 in 3 minutes 42 seconds`, opdateres kun ved fokus. |
| Chips/Seg | `accessibilityRole="tab"`, `selected`, label `Children, 3 teams`. |
| Dynamic Type | Kolonnebredder i tabellen skal være `minWidth` + `flexShrink`, og klubnavn trunkeres før tal. Ved meget stor tekst skjules W/D/L-kolonnerne (P, GD, Pts bevares). |
| Reduce Motion | Ingen stagger-animation pr. række, hvis Reduce Motion er slået til; ellers kun på de første 8 rækker. |

---

## 8. Performance

- **Én beregning pr. kampdag.** Motoren producerer et `MatchdaySummary` (kampdagsnummer, pr. hold: id, afdeling, division, modstander, score, walkover-flag, placering før/efter, zone-status; tælling W/D/L; senior-indtægt; prioriterede highlights). Banner, hub og HUD læser kun dette objekt, ikke rå tabeller.
- **Selektorer på kampdags-id, ikke på `game`.** Den tidligere review fandt, at hele UI'et re-renderer hvert sekund. Nye komponenter skal `useMemo`/`React.memo` med nøgle `matchdayId` + `teamId`, eller (bedre) en selector-hook (`useGameSelector`) så 1-sekunds-tick ikke rammer lister.
- **Nedtællingen isoleres** i en lille `<MatchdayClock/>` (HUD og hero), der som eneste komponent abonnerer på timeren.
- **Lister:** resultatlisten (≤ 15 rækker) og tabeller (≤ 20 rækker) renderes som `map` i memoiserede rækker; virtualisering giver ikke gevinst her. **Historik og "Show all"-trofæer** (kan vokse til hundreder efter 1.000 timer) bruges med `FlatList`/`FlashList`, `getItemLayout` (faste rækkehøjder 44/56 pt) og `initialNumToRender` ~12.
- **Tabeller sorteres i motoren** ved kampdag og gemmes sorteret; UI kalder ikke `sortTable` ved render.
- **Modstandertabeller for hold, man ikke ser,** hentes dovent (lazy) fra save-strukturen; hubben skal kun bruge `MatchdaySummary`.
- **Animationer:** `FadeInDown` med `delay(i*40)` (som i dag) begrænses til de første 8 rækker; resten vises uden animation.
- **Måleplan:** React DevTools profiler på iPhone 12-klassen: hub-render < 16 ms ved 15 hold; ingen render af hub/tabel ved 1-sekunds-tick.

---

## 9. HUD

| Tilstand | Venstre pille | Højre pille |
|---|---|---|
| Ingen hold endnu | `NET` | `LOCAL LEAGUE 0/5` + progress (spillere til Children A) |
| Normalt | `NET` | `MATCHDAY 9 3:42` + progress mod næste kampdag |
| Kampdag med walkover-risiko | `NET` | Som normalt, men en lille rød `⚠` foran `MATCHDAY` og label `Matchday 9 in 3:42, 1 team short of players` |

- Header-kickeren viser `<FANE> · <vigtigste hold> · DIV n`: Senior, hvis Senior findes; ellers det højest placerede hold (`LEAGUE · CHILDREN A · DIV 5`).
- Ingen resultater i HUD'en (det er bannerets opgave); ingen W/D/L-prikker (HUD'en er allerede tæt).
- Tryk på pillen → League › Matchday (som i dag).

---

## 10. Komponentliste (til implementering)

| Ny/ændret | Navn | Note |
|---|---|---|
| Ny | `ResultRow` | Bruges i hub og afdelingsside; `memo`. |
| Ny | `FormChips` | 3–5 chips, ét a11y-element. |
| Ny | `LeagueTable` | Props `rows`, `window?`, `zones`; fuld og mini. |
| Ny | `DeptChips` | Vandret, filtrerer; skjules ved 1 afdeling. |
| Ny | `MatchdayClock` | Isoleret timer-abonnent. |
| Ny | `WalkoverWarning` | Coral kort, grøn primær handling. |
| Ny | `TrophyShelf`, `TrophyTile` | Låst variant i `unavailable`-grå. |
| Ændret | `MatchBanner` | Ny `kind: 'matchday'`; tryk navigerer. |
| Ændret | `Hud` | Kampdags-pille; låsetilstand fjernes. |
| Ændret | `league.tsx` | Hub; `FrozenLeague` udgår. |
| Ændret | `squad.tsx` | Department hero + League-kort over eksisterende indhold. |
| Ny route | `app/team/[id].tsx` | Stack-skærm. |

---

## 11. Mockups

Statisk HTML/CSS med de rigtige tokens fra `constants/colors.ts` og `DEPT_COLORS`, Inter-font, 390×844 @2x. Genereret af `mockups/build-mockups.js`, renderet med Playwright/Chromium af `mockups/render-mockups.js` (`NODE_PATH=$(npm root -g) node render-mockups.js`). Alle PNG'er er åbnet og kontrolleret visuelt. Alle klub- og spillernavne er fiktive.

| Fil | Indhold |
|---|---|
| `mockups/matchday-early.png` | Hub, tidligt spil: kun Children A, tom-tilstand "Grow the matchday" (fuld side) |
| `mockups/matchday-mid.png` | Hub, 8 hold: chips, grupperede resultater, walkover-række, title races (fuld side) |
| `mockups/matchday-banner.png` | Det samlede kampdagsbanner over hubben (én skærm, 390×844) |
| `mockups/team-detail.png` | Youth A: header, form, tabel med op-/nedrykningszoner, næste kamp, resultater (fuld side) |
| `mockups/department-youth.png` | Squad › Youth: 8v8-hero, holdtabeller, walkover-advarsel, eksisterende spillerliste (fuld side) |
| `mockups/trophy-cabinet.png` | Trophies: nøgletal, hylder pr. afdeling med låste mål, record book (fuld side) |

Begrænsninger: Mockups er statiske og viser ikke animationer, VoiceOver eller Dynamic Type. Tal (divisionsstørrelse 10, top 2 op/bund 2 ned, 14 runder) er pladsholdere, indtil spildesign og simulering har besluttet. Tab-baren er tegnet i klassisk stil; på iOS 26 bruges `NativeTabs` (Liquid Glass) som i dag.

---

## Beslutninger til ejeren

1. **Placering:** League-fanen bliver klubbens kampdagshub (Matchday | Trophies), og hver afdelings tabeller vises på afdelingens side i Squad. Holdsiden er fælles for begge. Godkendes dette, eller ønskes afdelingssiderne flyttet ud af Squad til en egen struktur?
2. **Ét banner pr. kampdag** med W/D/L-tælling og ét highlight, og **tryk åbner resultaterne** (i dag lukker tryk kun banneret). OK?
3. **Fold sammen over 8 hold:** afdelinger uden nyheder vises som én opsummeringslinje i "All". OK, eller altid fuld liste?
4. **Walkover-visning:** score `0–3` med `W/O` og rød tekst "Walkover · only 4 of 5 players", plus et rødt advarselskort på afdelingssiden *før* kampdagen. Skal et helt nyt hold, der aldrig har været fuldt (fx Children A med 3 spillere), være undtaget, så den allerførste oplevelse ikke er et walkover-nederlag?
5. **HUD:** "KICK-OFF"-pillen bliver "MATCHDAY n · m:ss", og "SENIOR XI x/11"-låsen forsvinder, fordi Children spiller fra start. OK?
6. **Header-kicker:** viser Senior-division, hvis Senior findes, ellers det bedst placerede hold. OK?
7. **Penge i banneret:** kun Senior-indtægt vises; ungdomskampe viser ingen beløb (i tråd med §8 i briefen). OK?
8. **Trofæskab med låste mål** (fx "National Cup · Coming later") – må fremtidige turneringer antydes i UI'et nu, eller skal de skjules, til de findes?
9. **Reklame:** InterstitialPacer bør kun tælle Senior-kampe, så flere kampdage ikke giver flere reklamer. Monetiseringsteamet skal bekræfte; ingen frekvens ændres uden godkendelse.
