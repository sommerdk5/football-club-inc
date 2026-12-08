# Review: WP15-rettelser — `claude/wp15-club-screen` b349a30 (mod R1/R2 i REVIEW-wp15-0d3cf9f)

**Verdikt: GODKEND.** R1 og R2 er løst. Der er ét nyt lavt fund, som ikke blokerer.

## Status på tidligere fund

| Fund | Status |
|---|---|
| **R1** – `sessionFloor` overlevede Reset/ny klub | **Løst.** Gulvet hedder nu `StageFloor {club, stage}` og er nøglet på `game.identitySeed`. `floorFor` returnerer 1 for en anden klub. `raiseFloor` bruger `max` inden for samme klub og starter forfra for en ny klub. `seen` er også nøglet på klubben, og effekten har `club` i deps.<br>`identitySeed = identityHash("new-club:" + now)`, så Reset og ny klub altid giver et nyt seed. Ældre saves får et seed afledt af klubnavnet, som er stabilt pr. klub.<br>Checken dækker: samme klub beholder 5, ny klub viser 1, det gamle gulv følger ikke med, og gulvet sænkes aldrig. Desuden et kilde-scan af hooken. |
| **R2** – overlay-lint fangede kun `'absolute'` | **Løst.** Det nye regex fanger `position` med `'`, `"` eller backtick, valgfrit mellemrum og `absoluteFill(Object)`. Der er positiv/negativ-selvtest (6 forbudte, 3 tilladte former), og reglen anvendes på `components/club/**` og `app/stadium.tsx`. |

## Nyt fund

- **N1 (Lav).** Hookens tilstandsovergang (`seen` og deps) er kun dækket af et kilde-scan for `floorFor`/`raiseFloor`. To mutationer overlever:
  - `seen` uden klub-nøgle;
  - `club` fjernet fra deps.

  Den sidste har reel effekt: hvis den gamle og den nye klub begge står på trin 1, kører effekten ikke efter Reset, og `seen` peger stadig på den gamle klub. Ved den nye klubs første oprykning til trin 2 åbner trinarket så ikke. Rettelsen i b349a30 er korrekt; det er kun dækningen, der mangler. Forslag: træk overgangen ud i en ren funktion i `stadiumStage.ts`, fx `nextStageState(prev, club, stage) → {seen, floor, sheet}`, og test sekvensen "trin 1 → Reset → trin 1 → trin 2 ⇒ ark".

## Egne kørsler

- `pnpm install --frozen-lockfile` og `run-checks --skip-shop` i en ren worktree: **45 bestået / 0 fejlet / 1 skip** (`capture-office-baseline`, som skippes efter design). `club-stages` er grøn: 2000 tilfældige tilstande, never back, flag-off og ingen overlays.
- Mutationer på `club-stages`: **6/8 dræbt.**
  - Dræbt:
    - hook-gulvet uden nøgle;
    - `floorFor` ignorerer klubben;
    - `raiseFloor` uden `max`;
    - `StyleSheet.absoluteFill`;
    - `position: "absolute"`;
    - `...StyleSheet.absoluteFillObject`.
  - Overlevede (N1):
    - `seen` uden nøgle;
    - deps uden `club`.

## Ikke verificeret

- Hooken er ikke kørt i React eller på en enhed. Reset → Club-skærm er ikke prøvet i appen.
- Overlay-lintet fanger ikke en `position`-værdi, der kommer fra en variabel. Det er acceptabelt for en lint-regel.
