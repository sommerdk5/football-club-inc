# Re-review af WP04, runde 2

Reviewer: uafhængig Review-agent · Dato: 5.12.2026
Gren: `claude/wp04-flags-config` @ `d59662e` (rettelser i `24fe645` + `5d2c2c5` oven på `a897118`). Mine fund: `REVIEW-wp04-a897118.md`.

## Verdict: GODKEND

Alle fund, der skulle rettes, er rettet, og hver rettelse er låst af en test, der fanger den modsatte variant (mutationer nedenfor). Jeg har ingen nye fund over info-niveau. R6 er stadig et spørgsmål til ejeren og blokerer ikke merge.

## Punkt for punkt

| Punkt | Status | Belæg |
|---|---|---|
| R1 mappe-kollision | **Løst** | `game/config/` er nu `game/contracts/`. `app.config.js` og checks bruger den nye sti. RC's `game/config.ts` er urørt, og de seks RC-importer af `@/game/config` peger stadig på RC-filen. Intet app-modul importerer `game/contracts` endnu. `app/`, `components/`, `context/`, `engine.ts` og `config.ts` er uændrede mod `ed38419`. |
| R2 kill-switch-semantik | **Løst** | `featureFlags.ts:131-144`: hvert svar **erstatter** det forrige (`new Set(r.disabled)`), et tomt svar og `clearKillSwitch()` giver build-værdien tilbage, aldrig mere. Det står i headeren (l. 14-16) og i kontrakten. Testene (`contracts-flags.check.ts:149-167`) fanger både "forening" og "clear nulstiller ikke". Ingen payload (heller ikke `enable: [...]`) tænder et flag, som buildet har slukket. |
| R3 listener uden try/catch | **Løst** | `featureFlags.ts:117-122`: hvert kald i `try/catch`, og fejlrapportøren er selv indkapslet. Testen dækker en kastende listener i midten for både `apply` og `clear` og en rapportør, der også kaster. Mutationen "uden try" fanges. |
| R4 økonomi-scanning | **Løst** | `contracts-tuning.check.ts:96-107` springer kun `game/contracts/` (med separator) og `game/contracts-*.check.ts` over. Det tjekkes eksplicit, at `game/config.ts` og `engine.ts` scannes. Backtick-strenge og dynamisk sammensatte `economy.`-navne fanges også. |
| R5 `requiresFlags` | **Løst** (alternativet for privatliv/eksport er accepteret) | Build: `flagBuildPolicy.js:23-26, 41, 44`. EAS fejler, hvis et barn er listet uden sin forælder, og `FLAG_DEPENDENCIES` holdes lig registeret af en check (l. 71). Build-opløsning: `resolveCompiledFlags` l. 61-68, transitivt. Runtime: `isEnabled` l. 123-128, transitivt og efter kill-switch, med cyklusværn. |
| R6 eksport koblet til D7 | Ikke løst, **forelagt ejeren** (OK) | Uændret og nævnt i rapporten som et åbent spørgsmål. |
| R7 `token` | **Løst** | `privacy.ts:21`. |
| R8 `promoteSuggestion` | Uændret (info, svarer til RC) | Noteret til WP16, ingen handling. |
| R9 probe i worktree | **Løst** | Dev-2's worktree er rent, og `app/_layout.tsx` er ikke ændret på grenen. Metro-nøglen er nu committet (`5d2c2c5`) med kontrakt. |
| R10 frosne arrays | **Løst** | `flagRegistry.ts:45-50` fryser `requiresTuning`, `requiresFlags` og `reqIds`. |

**Info (ny, ingen handling krævet):**
- `wp04-rapport.md:65` angiver kørslen "på `d1aea9a`", som er runde 1-koden. Linje 92-95 svarer til mine tal.
- `FLAG_DEPENDENCIES` i build-policyen tjekker kun direkte forældre. Det er tilstrækkeligt i dag, hvor alle kæder har dybde 1. Runtime er transitiv og fejler lukket.

## Mutationer (scratch-worktree, alle rullet tilbage)

Alle 12 blev fanget:
- kill-switch: forening i stedet for erstatning, og `clear` der ikke nulstiller;
- listener: `try` fjernet;
- afhængigheder: runtime ignorerer `requiresFlags`, build-opløsningen ignorerer dem, og policyen ignorerer manglende forælder;
- økonomi-nøgle i `game/config.ts`, i `game/league/*`, som `'economy.' + k`, som `` `economy.${k}` ``, og i en ny mappe `game/configx/`.

## Kørt af mig

- Separat detached worktree @ `d59662e`, `pnpm install --frozen-lockfile`, `node scripts/run-checks.mjs --skip-shop`: **44 bestået / 0 fejlet / 1 sprunget over** (`capture-office-baseline`, med vilje), exit 0, ca. 5 min 48 s.
- `contracts-flags`: 561 assertions. `contracts-tuning`: 895 assertions.
- Ikke kørt: shop-integration (DB), `expo export`, EAS-build, enheds-test og tsc-proben med `@/game/contracts` (den er rapporteret af Dev-2, ikke gentaget af mig). Intet netværk til staging/prod.
