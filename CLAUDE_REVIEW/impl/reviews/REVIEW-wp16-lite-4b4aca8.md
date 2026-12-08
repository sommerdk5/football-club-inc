# Review af WP16-lite – direkte handlinger, flervalg og Undo

Reviewer: Review-2 (uafhængig) · Dato: 5.12.2026
Gren: `claude/wp16-lite-squad` @ `4b4aca8` (nyeste efter `git fetch`; omfatter rettelsen "commit before matchday / background flush"). Diff mod `d59662e`: kun nye filer: `game/squad/{queue,preTick,directActions}.ts`, `components/squad/*`, checken og dokumentation. `GameContext.tsx` og `squad.tsx` er ikke ændret.

## Verdict: GODKEND MED RETTELSER

Designet er sikkert:
- **Undo vender aldrig en transaktion.** Den dropper en ikke-sendt gruppe.
- **Commit = de eksisterende `act`-handlinger én ad gangen.** `sell`/`upgrade`/`promote` bruger ikke `g.rng`. `act` kloner, så rng og kasse er identiske med direkte tryk (60 seeds).
- **Ingen dobbeltsalg eller dobbeltforbrug.** Staging valideres mod preview, og motoren er stadig autoritativ ved commit.
- **Intet persisteres.**

To forhold skal på plads, før `squad.multiSelectUndo` kan tændes (R1, R2).

## Fund

**R1 – Middel: "commit FØR kampdag" afhænger af en indkobling, som intet håndhæver**
- **Fil:** `preTick.ts` / `kontrakter/wp16-entry.md` (GameContext-kald 1 og 2) og `usePendingSquadActions.ts:79-82`.
- **Problem:** På grenen kaldes `applySquadPreTick` og `flushSquadQueue` ikke af GameContext. Tilbage står kun reserven, som committer **efter** tikket.
- **Scenarie:** Dev-2 kobler `squad.tsx` på (som kontrakten beskriver), men ikke GameContext. En sælg stages 2 s før kampdag. Kampen spilles med spilleren, og salget sker bagefter med en anden kasse og et andet resultat. Det bryder A-UX-22 stille, og checken siger stadig PASS (sektion 7 tester kun, at ingen importerer koden).
- **Forslag:** Når en fil uden for `components/squad` importerer `usePendingSquadActions`, skal checken kræve, at `context/GameContext.tsx` kalder `applySquadPreTick(` før hvert `advance(`-kald i tick/devAdvance og `flushSquadQueue(` i AppState-baggrundsgrenen.

**R2 – Middel: hookens commit-sti er utestet og kan tabe handlinger stille**
- **Fil:** `usePendingSquadActions.ts:36-45`; `GameContext.tsx:378-380`.
- **Problem:** `commitFirst` fjerner grupperne fra køen (Undo-baren forsvinder) **før** `dispatch` og ignorerer returværdien. `dispatch` afviser uden toast, når `settling.current` er sand (`return 'Saving offline progress…'`, ingen `notify`). `run()` tjekker ikke `settling`.
- **Scenarie:** Appen genoptages, `refreshGameClock` (op til 1,5 s) og `persistSettlement` kører, spilleren trykker straks Sell (staged), og vinduet udløber, mens der stadig settles (langsomt I/O). Handlingen udføres ikke, og spilleren får ingen besked.
- **Afprøvet:** Mutationen "kun første handling pr. gruppe dispatches" giver **PASS**. Hovedstien (udløbet vindue) har ingen test.
- **Forslag:** Lad `run` afvise eller vente under settling. I `commitFirst` beholdes grupperne, hvis `dispatch` returnerer settling-beskeden (prøv igen ved næste interval). Gør commit-sekvensen til en ren funktion, der testes headless (rækkefølge, alle handlinger, afvist dispatch).

**R3 – Lav: ungdomskampdag i `lapseKey` er ikke testet**
- **Fil:** `queue.ts:88`.
- **Afprøvet:** Når `ls.cal.md` fjernes fra nøglen, giver det **PASS**. En staged ungdomsspiller ville så blive solgt efter sin ungdomskamp.
- **Forslag:** Tilføj et tilfælde i sektion 5/5b, hvor den første lapse er en ungdomskampdag.

**R4 – Lav: global enkelt-handler**
- **Fil:** `preTick.ts:125-131`.
- **Problem:** Monteres hooken to steder (fx Squad-fanen + en spillerrute), overskriver den anden den første. Når den anden afmonteres, sættes `handler = null`, mens den første stadig har en kø. Så falder pre-tick-beskyttelsen tilbage til commit efter tikket.
- **Forslag:** Brug én kø i en kontekst/singleton, eller en stak af handlers.

**R5 – Lav: vinduet måles med `Date.now()`**
- **Fil:** `usePendingSquadActions.ts:52, 69`.
- **Problem:** Sættes enhedsuret tilbage, udløber vinduet ikke. Gruppen ligger så, indtil blur/baggrund/kampdag.
- **Forslag:** Brug `performance.now()` (som GameContext's tick).

**Info**
- `advanceLapses` kører et ekstra `advance()` pr. tik, mens køen er ikke-tom (≤ 5 s). Ved `devAdvance` med mange timer fordobles prisen. Det er acceptabelt, men bør nævnes i perf-budgettet.
- Commit sker på tilstanden ved commit (op til 5 s senere: løn, auto-rekruttering). Afvigelsen er dokumenteret og følger A-UX-25.

## Fokuspunkter

| Krav | Status |
|---|---|
| Undo vender aldrig en transaktion | OK |
| Staged commit = sekventielle direkte handlinger (rng, kasse) | OK (fuzz med 60 seeds, Σflows = Δcash) |
| Ingen dobbeltsalg/-forbrug | OK (preview-validering; motoren er autoritativ) |
| Intet persisteres | OK (testet) |
| Kø committes FØR kampdagstik | Ren logik OK og testet (5b); indkoblingen håndhæves ikke (R1) |
| Flag OFF = RC, ingen overlays, ingen økonomiværdier | OK |

## Mutationer (scratch, rullet tilbage)

6 mutationer i alt.

Fanget (4):
- preTick committer aldrig;
- staging mod rå tilstand;
- off-by-one i vinduet;
- omvendt commit-rækkefølge.

Ikke fanget (2):
- `ls.cal.md` fjernet fra lapse-nøglen (R3);
- hooken committer kun første handling (R2).

## Kørt af mig

- Worktree @ `4b4aca8`, `pnpm install --offline --frozen-lockfile`, `node scripts/run-checks.mjs --skip-shop` (inkl. typecheck): **45 bestået / 0 fejlet / 1 sprunget over**.
- Mutationer med `--only=squad-queue`.
- Ikke kørt: enhed/UI, GameContext-integration (findes ikke endnu).
