# Re-review af WP16-lite – rettelser (Review-2)

Gren: `claude/wp16-lite-squad` @ `a8d4cd3`. Sammenlignet med `4b4aca8`, som jeg reviewede først. Dato: 5.12.2026.

## Verdict: GODKEND

Alle fem fund fra første review er lukket og dækkes nu af tests:

| Fund | Rettelse | Mutation |
|---|---|---|
| R1 indkobling | Har `squad.tsx` (eller en anden fil uden for `components/squad`) hooken, kræver §7 `advance(applySquadPreTick(` ved alle `advance`-kald og `flushSquadQueue` → `save()` | Når `squad.tsx` er koblet på, men GameContext ikke er, **fanges** det |
| R2 stille tab | `dispatchGroups`: grupper forlader kun køen, når `dispatch` har accepteret alle deres handlinger; ved `SETTLING_REFUSAL` forbliver resten staged, og en endelig flush viser en toast. Selve sekvensen testes headless (§5c). Teksten er koblet til GameContext | Ved "gruppe droppet ved afvisning" og "afvisning ignoreret" **fanges** begge |
| R3 ungdomskampdag | §5d | Ved `ls.cal.md` fjernet fra nøglen **fanges** det |
| R4 flere ejere | Stak af handlers (§5e) | Ved "ældste ejer aktiv" **fanges** det |
| R5 ur | `performance.now()` (regex) | – |

## Nye fund

**N1 – Lav: kontrakt-snippet og check er uenige**
- **Fil:** `kontrakter/wp16-entry.md:34-35` mod `squad-queue.check.ts` §7.
- **Problem:** Kontrakten viser `const base = applySquadPreTick(g, …); advance(base, …)`. Checken kræver bogstaveligt `advance(applySquadPreTick(` (≥ 2) og intet `advance(g,`. Dev-2 får en fejl, hvis snippet følges.
- **Vurdering:** Checken fejler sikkert (fail-closed), så det er ufarligt.
- **Forslag:** Ret snippet til `advance(applySquadPreTick(g, dt * speed), dt * speed)`.

**Info**
- **Delvis gruppe ved afvisning:** Når en afvisning sker midt i en gruppe, ville resten stå tilbage som en gruppe, der kan fortrydes, selvom dens første handling er udført. Det ville ikke være atomisk. Det kan dog ikke ske i praksis: `dispatch` er synkron, og `settling` sættes kun asynkront, så det er altid gruppens første handling, der afvises.
- **Endelig flush:** Afvises den endelige flush ved afmontering, går køen tabt, men med en toast, så tabet er ikke længere stille.

## Kørt af mig

- `node scripts/run-checks.mjs --skip-shop` @ `a8d4cd3` (inkl. typecheck): **45 bestået / 0 fejlet / 1 sprunget over**.
- 5 mutationer med `--only=squad-queue`: alle fanget og rullet tilbage.
