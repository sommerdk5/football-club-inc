# Review af WP15 – Club-skærm V2 og stadiontrin

Reviewer: uafhængig Review-agent · Dato: 5.12.2026
Gren: `claude/wp15-club-screen` @ `0d3cf9f` (fra `d59662e`). Diff: kun nye filer. Mappen `components/club/*`, `app/stadium.tsx`, `game/club-stages.check.ts` og dokumentation.

## Verdict: GODKEND MED RETTELSER

Trin-tabellen følger `visualStages`, og der er ingen ændringer i økonomi eller save. Med flaget OFF er appen uændret, og ruten omdirigerer. Ét fund bør rettes, før `club.stadiumStages` tændes (R1).

## Fund

**R1 – Lav-middel: trin-"gulvet" følger appsessionen, ikke klubben**
- **Fil:** `components/club/useStadiumStage.ts:7` (`let sessionFloor = 1` på modulniveau).
- **Scenarie:** Spilleren når trin 5 og vælger "Reset club" (More/Settings), eller starter en ny klub fra fejlskærmen. Begge dele sker i samme JS-session. Den nye klub ejer intet stadion, men vises som "Stage 5 · Arena", og næste-skridt-kortet peger mod trin 6. Det samme sker, hvis en ældre backup indlæses.
- **Forslag:** Knyt gulvet til klubben, fx `Map<identitySeed, floor>`, eller nulstil det ved `reset`/`startNewClub`/load. Tilføj en test med to klubber.

**R2 – Lav: overlap-lint kan omgås**
- **Fil:** `club-stages.check.ts:109` matcher kun `position: 'absolute'` med enkelte anførselstegn.
- **Afprøvet:** `position: "absolute"` i `StageBadge.tsx` giver **✔ PASS**. `StyleSheet.absoluteFill` fanges heller ikke.
- **Rettelse:** Brug regex `/position:\s*['"]absolute['"]|absoluteFill/`. Det endelige overlap-tjek (A-UX-37) i screenshot-harnessen mangler stadig. Det står i rapporten.

**Info:** Trin 2 hedder "First stand", men nås med et ejet stadion uden tribuner. Det skyldes, at `visualStages().stadium` = `max(1, …)`. Det følger tabel 6.5.1 og er derfor ikke en fejl. Navnet bør tjekkes ved BP3-kunsten.

## Fokuspunkter

| Krav | Status |
|---|---|
| Trin ↔ `visualStages` | **OK.** Trin 1 = ikke ejet, trin 2-5 = `visualStages().stadium` 1-4, trin 6 utilgængeligt, alt via TUNING `stadium.visualStageRules`. Testen dækker 2000 tilfældige tilstande. Mutationen off-by-one fanges. |
| Ingen ændring af økonomi/save | **OK.** Kun nye filer. Ingen `setItem`/AsyncStorage. `dispatch` bruger kun de eksisterende handlinger (`recruit`, `club`), samme som RC-skærmen. |
| Flag OFF = RC | **OK.** Ingen eksisterende fil importerer `components/club` (testet), og indgangen ligger hos Dev-2 (`wp15-entry.md`). `useClubFlags` kræver card, stages og en gyldig TUNING-tabel. |
| Ingen absolutte overlejringer | **OK i koden**, men lint-hul (R2). |
| Rute-redirect med flag OFF | **OK.** `app/stadium.tsx` → `<Redirect href="/">`. Mutationen, der fjerner redirect, fanges. |

## Mutationer (scratch, rullet tilbage)

6 mutationer i alt.

Fanget (3):
- gulvet ignoreret;
- off-by-one på niveauet;
- redirect fjernet.

Overlevede (3):
- "ignorer `stadiumOwned`" og "monoton break fjernet": ækvivalente, fordi `visualStages` giver 0 uden stadion, og tabellen er monoton.
- `"absolute"` med dobbelte anførselstegn (R2).

## Kørt af mig

- Separat worktree @ `0d3cf9f`, `pnpm install --frozen-lockfile`, `node scripts/run-checks.mjs --skip-shop` (inkl. typecheck): **45 bestået / 0 fejlet / 1 sprunget over** (`capture-office-baseline`), exit 0.
- Ikke kørt: enhed, screenshot-harness, overlap-tjek og `expo export` (ingen builds).
