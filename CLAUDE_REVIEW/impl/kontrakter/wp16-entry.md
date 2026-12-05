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

## Kendte grænser (til review)

- **App dræbt før commit:** de stagede handlinger udføres ikke (intet gemmes). Ved baggrund committes de først; GameContext gemmer i sin egen baggrundslytter, så en commit lige efter kan først nå disk ved næste gem.
- Commit sker på tilstanden ved commit-tidspunktet (op til 5 s senere); kan en handling ikke længere udføres, fejler den som ved et normalt tryk (motorens besked vises).
- Commit kalder `dispatch` pr. handling (én toast pr. handling). Ønskes én samlet toast, kræver det en `dispatchMany` i GameContext (Dev-2's fil) – ikke nødvendig for korrektheden.
- Lapse ved kampdag observeres via `lapseKey` efter tikket; handlingen udføres da lige efter kampdagen (Undo er bortfaldet, A-UX-22).
