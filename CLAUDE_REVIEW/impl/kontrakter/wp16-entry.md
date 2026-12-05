# WP16-lite – indgang i Squad (til Dev-2, ejer af `app/(tabs)/**`)

Ejer af ønsket: Dev-1, gren `claude/wp16-lite-squad` (fra `d59662e`). Ny kode: `game/squad/queue.ts`, `game/squad/directActions.ts` (rene), `components/squad/useSquadFlags.ts`, `usePendingSquadActions.ts`, `UndoBar.tsx`. Ingen motorændring; kun de eksisterende handlinger `sell`, `upgrade`, `promote`.

## Flag og TUNING

`squad.directActions` og `squad.multiSelectUndo` (WP04-registret; sidstnævnte kræver det første og TUNING `ui.undoWindowSeconds` = 5, A-CFG-12). Begge OFF → Squad præcis som i RC. `useSquadFlags()` abonnerer på kill-switch.

## Indgang i `app/(tabs)/squad.tsx`

```tsx
const { direct, undo } = useSquadFlags();
const pending = usePendingSquadActions(undo);        // altid kaldt (hook-regler); no-op uden Undo
// Rækken (kun når direct): rowActions(game, p) → knapper Train / Sell (bekræft med a.confirm) / Move up
//   onPress: pending.run(a.label, a.actions)
// Flervalg ("Select", kun når undo): selectionActions(game, ids) → én samlet handling, samme run(...)
// Visning: brug pending.preview(game) til listen, så staged salg/træning ses med det samme
// <UndoBar queue={pending.queue} onUndo={pending.undo} /> i normal layout (ingen overlay)
// promoteBest(game, d) til "Promote best" med forklaring; sortPlayers(game, ps, by) til sortering
```

- Med `direct` ON og `undo` OFF sender `run` handlingerne straks via `dispatch` (som i dag).
- Med `undo` ON stages handlingerne (kun i hukommelsen) og sendes via `dispatch`, én ad gangen i rækkefølge, når vinduet udløber, ved kampdag/sæsonskifte, når skærmen mister fokus/afmonteres, og når appen går i baggrunden. Undo = gruppen droppes (atomisk). Der foretages aldrig en modpostering.
- Når indgangen laves: tilføj `app/(tabs)/squad.tsx` som tilladt importør i `game/squad-queue.check.ts` (én linje, samme commit).

## GameContext-integration (påkrævet, `context/GameContext.tsx`)

Fra `game/squad/preTick.ts` (identitet, når ingen kø er registreret → RC uændret):

```ts
import { applySquadPreTick, flushSquadQueue } from '@/game/squad/preTick';

// 1. Før HVER advance (forgrundstik og devAdvance) – kø committes på tilstanden FØR kampdagen:
const base = applySquadPreTick(g, dt * speed);
const next = advance(base, dt * speed);

// 2. AppState → baggrund, før det eksisterende save():
const flushed = flushSquadQueue(gameRef.current);
if (flushed !== gameRef.current) commit(flushed, false);
save(); // straks, i samme handler (ikke "næste gem")
```

`reconcile` ved genoptagelse behøver intet kald: køen er tømt ved baggrund. Hookens egen AppState-lytter er kun en reserve (den går via `dispatch`, som også gemmer straks).

## UI-tekst

Så længe Undo-baren viser en gruppe, er dens handlinger **ikke udført endnu**. Dræbes appen da, udføres de ikke. Teksten må ikke sige "Sold"/"Trained" før commit (fx "Selling … · Undo").

## Review-2-rettelser

- **Dispatch afvist (R2):** en gruppe forlader køen (og Undo-baren) først, når `dispatch` har accepteret alle dens handlinger (`dispatchGroups`). Afviser `dispatch` under "Saving offline progress", bliver resten staged og prøves igen ved næste interval. Ved endelig flush (afmontering/baggrund) vises en toast; intet tabes stille.
- **Håndhævet indkobling (R1):** importerer en fil uden for `components/squad` hooken, kræver `squad-queue`-checken, at `GameContext` kalder `applySquadPreTick` før hver `advance` og `flushSquadQueue` + `save()` ved baggrund.
- **Ur (R5):** vinduet måles med `performance.now()` (monotont).
- **Flere ejere (R4):** handlers ligger i en stak; den nyeste monterede er aktiv, og afmonteres den, bliver den forrige aktiv igen.

## Kendte grænser (til review)

- **App dræbt før commit:** de stagede handlinger udføres ikke (intet gemmes). Ved baggrund committes de og gemmes straks (kald 2 ovenfor).
- Commit sker på tilstanden ved commit-tidspunktet (op til 5 s senere); kan en handling ikke længere udføres, fejler den som ved et normalt tryk (motorens besked vises).
- Commit kalder `dispatch` pr. handling (én toast pr. handling). Ønskes én samlet toast, kræver det en `dispatchMany` i GameContext (Dev-2's fil) – ikke nødvendig for korrektheden.
- Kampdag/sæsonskifte: køen committes FØR tikket (kald 1), så resultatet er det samme som direkte tryk før kampdagen. Uden integrationen falder hooken tilbage til commit lige efter tikket.
