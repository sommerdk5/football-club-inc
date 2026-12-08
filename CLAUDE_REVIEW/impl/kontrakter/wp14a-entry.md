# WP14a – indgang til History-hubben (til Dev-2, ejer af `app/(tabs)/**`)

Ejer af ønsket: Dev-1 (WP14a), gren `claude/wp14a-history-basis` (fra `d59662e`). Ny kode: `game/history/hub.ts` (rene view-modeller), `components/history/**`, ruten `app/history.tsx`.

## Flag

`history.hub` findes allerede i WP04's register (OFF som standard, serverMayDisable, TF2). Intet nyt flag. `useHistoryFlag()` abonnerer på kill-switch.

## Indgang (én ændring, når `nav.tabsV2` laves)

History erstatter More (A-NAV-01). Forslag i `app/(tabs)/_layout.tsx` / ny `app/(tabs)/history.tsx`:

```tsx
// app/(tabs)/history.tsx
import { HistoryScreen } from '@/components/history/HistoryScreen';
import { PauseWhenBlurred } from '@/context/GameContext';
export default function HistoryTab() { return <PauseWhenBlurred><HistoryScreen /></PauseWhenBlurred>; }
```

- Fanen vises kun med `history.hub` (og `nav.tabsV2`) ON; ellers RC's More præcis som i dag.
- Indtil fanen findes, kan `router.push('/history')` bruges fra en vilkårlig skærm; ruten `app/history.tsx` omdirigerer til `/` med flaget OFF.
- Når fanen er koblet på: tilføj `app/(tabs)/history.tsx` som tilladt importør i `game/history-hub.check.ts` (én linje, samme commit).

## Hvad der flyttes (tabel 5.1.1, A-NAV-02)

- **Milestones (claim):** vises i Trophy Room med den eksisterende `claim`-handling. More-kortet kan skjules, når fanen er ON (ellers står de to steder).
- **Trophies-segmentet i League:** samme data som Trophy Room + Records (`trophyCabinet`, `topScorers`). Skjul League-segmentet med flaget ON, så League kun viser Matchday (A-NAV-03).

## Ikke med (del B)

Former Players (`ls.alu`), legender, Hall of Legends, afskedsregister, komplet arkiv. Ingen ny lagring; har hubben brug for nye data, går det via del B.
