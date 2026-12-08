# WP15 – indgang til den nye Club-skærm (til Dev-2, ejer af `app/(tabs)/**`)

Ejer af ønsket: Dev-1 (WP15), gren `claude/wp15-club-screen` (fra `d59662e`). Al ny kode ligger i `components/club/**` og den nye rute `app/stadium.tsx`.

## Den ene ændring, der er brug for

`app/(tabs)/index.tsx`, i `ClubRoute`:

```tsx
import { ClubScreenV2 } from '@/components/club/ClubScreenV2';
import { useClubFlags } from '@/components/club/useClubFlags';

export default function ClubRoute() {
  const { card } = useClubFlags();
  return <PauseWhenBlurred>{card ? <ClubScreenV2 /> : <ClubScreen />}</PauseWhenBlurred>;
}
```

- Flag `club.stadiumCard` OFF (standard) → den eksisterende `ClubScreen` præcis som i RC.
- `club.stadiumStages` (kræver `club.stadiumCard` og TUNING `stadium.visualStageRules`) læses inde i `ClubScreenV2`; ingen ekstra indgang.
- `useClubFlags` abonnerer på kill-switch (`subscribeFeatureFlags`), så skærmen skifter tilbage til RC-skærmen, hvis serveren slukker flaget.

## Rute

`app/stadium.tsx` (fuldskærm, A-UX-35) registreres automatisk af expo-router som stack-skærm. Den åbnes kun fra stadionkortet og omdirigerer til `/` med flaget slukket. Ingen ændring i `app/_layout.tsx` er nødvendig.

## Bemærk

- `game/club-stages.check.ts` fejler, hvis en fil uden for `components/club/**` og `app/stadium.tsx` importerer `components/club`. Når indgangen ovenfor laves, skal `app/(tabs)/index.tsx` tilføjes som tilladt i checkens undtagelse (én linje), samme commit.
- Overlap-tjekket i screenshot-harnessen (A-UX-37) skal køres på `ClubScreenV2`, når indgangen er koblet på; skærmen bruger ingen absolutte overlejringer (håndhæves af checken).
- Stadiontrin-arket: overgangen er den rene `nextStageState(prev, club, stage)` i `stadiumStage.ts` (nøglet på `identitySeed`); hooken kalder kun den. Checken kører sekvensen gammel klub → Reset → ny klub på trin 1 → trin 2 (ark) og dræber en ikke-nøglet `seen`-mutation.
