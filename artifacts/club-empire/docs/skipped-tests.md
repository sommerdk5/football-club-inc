# Bevidst sprunget over: `game/capture-office-baseline.check.ts`

Ved hver `pnpm test` vises:

```
SKIP check:capture-office-baseline — historical fixture generator; refuses to run on current sources by design
```

Det er forventet og **ikke** en fejl.

## Hvad filen gør

Filen er ikke en test, men en **generator** af den historiske fixture `game/office-baseline.json`:

- Den opretter fire syntetiske klubber med fast seed (`createGame(1_700_000_000_000)`) og ingen brugerdata:
  - `fresh`
  - `middle` (efter 10 sæsoner)
  - `late` (efter 25)
  - `loss` (middle med +500 trænere, så klubben taber penge)
- Den gemmer hver klubs savefil og `economy()`-værdier som "golden" referenceværdier.
- Den **overskriver** `office-baseline.json`.

Fixturen bruges af rigtige tests:

- `offices.check.ts` og `office-balance.check.ts`: Kontorerne i v1.1 må ikke ændre de økonomiske komponenter i forhold til før 1.1.
- `save-compat.check.ts`: Gamle savefiler kan stadig læses.

## Hvorfor den springes over

Referenceværdierne skal komme fra **kildekoden før v1.1**, ikke fra den nuværende. Kørte generatoren på nuværende kode, ville den erstatte de gyldne værdier med de værdier, testene skal sammenlignes med, og testene ville blive meningsløse. Derfor:

- Filen afviser selv at køre, hvis `config.officePrices` findes, dvs. på v1.1-kode og nyere (`throw new Error('Do not replace the pre-1.1 golden baseline …')`).
- `scripts/run-checks.mjs` udelukker den eksplicit (`EXCLUDED`-listen) og rapporterer `SKIP` med begrundelse. Ellers ville den fejle ved hver kørsel.

## Hvordan og hvornår den køres igen

Kun hvis det er nødvendigt at **genskabe** baseline, fx hvis `office-baseline.json` er blevet beskadiget, eller hvis savefilens format kræver nye golden-saves fra den gamle kode. Ikke ved almindelige ændringer.

1. Tjek kildereferencen fra før 1.1 ud i et separat worktree. Referencen er den lokale annoterede tag `fci-1.0.1-reference-20261130`, commit `c862ed6c9b8b91d56eb8fed9e229ad26bdbf727d` (se `VERSION_1_1_REPORT.md` §1). Findes tagget ikke lokalt, kan commit-id'et bruges direkte.
   ```bash
   git worktree add ../fci-pre11 c862ed6c9b8b91d56eb8fed9e229ad26bdbf727d
   ```
2. Kopiér `game/capture-office-baseline.check.ts` fra den nuværende kode til `../fci-pre11/artifacts/club-empire/game/`. Den findes ikke i den gamle kode (jf. kommentaren øverst i filen).
3. Installér afhængigheder i det gamle worktree, og kør filen dér, fx med samme esbuild-bundle-metode som `scripts/run-checks.mjs`:
   ```bash
   node scripts/run-checks.mjs --skip-typecheck --skip-shop --only=capture-office-baseline
   ```
   Fjern først navnet fra `EXCLUDED`, hvis det gamle worktree har den liste. Den skriver `game/office-baseline.json` i det gamle worktree.
4. Kopiér den nye `office-baseline.json` tilbage, og kør hele testsuiten på nuværende kode. Gennemgå diffen omhyggeligt. Værdierne bør kun ændre sig, hvis den gamle reference er ændret.
5. Fjern det midlertidige worktree (`git worktree remove ../fci-pre11`).

Generatoren skal aldrig køres på nuværende kode, og guarden må aldrig fjernes for at få den til at køre.
