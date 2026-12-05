# Re-review af WP03, runde 2

Reviewer: uafhængig Review-agent · Dato: 5.12.2026
Gren: `claude/wp03-ci-tests` @ `6c40209` (`7a51682` + `6c40209` oven på `21fad16`). Mine fund: `REVIEW-wp03-21fad16.md`.

## Verdict: GODKEND MED RETTELSER

R1-R6 er løst. Én ny rettelse skal laves, når WP02 v2.1 merges: NOTE-accepten for en korrupt pre-schema-kopi skal blive streng igen (N1). Lige nu ville den skjule en regression.

## Punkt for punkt

| Punkt | Status | Belæg |
|---|---|---|
| R1 kontrakt-cases bliver PENDING | **Løst** | `SAVE_EXPECT_WP02=1` får `gated` til at FEJLE i stedet for at gå PENDING. Det er sat i `ci.yml` på og mod `claude/next-integration` og altid i T2. API'et findes nu via de enkelte moduler, ikke kun barrel-filen. Hvis `savePersistence` har API'et, men modulerne mangler, er forventningen automatisk sat. Afprøvet i en scratch-merge med WP02: barrel-filen omdøbt `index.ts` → `api.ts`, og `save-migration` gav stadig 19 bestået. Pending-tekster angiver nu WP02/WP05/WP06/TF1. |
| R2 T2 kører aldrig | **Løst** | `nightly-t2.yml`: `push: [claude/next-integration]` bruger filen fra den pushede commit, og `TEST_REF` = `github.sha`. *Info:* hver doc-/review-commit på integrationsgrenen udløser også T2 (op til 240 min, uden annullering). Overvej `paths-ignore: ['CLAUDE_REVIEW/**']`. |
| R3 kode i headeren | **Løst** | Hele headeren sammenlignes byte for byte med `header(f.source)`, og slutmarkøren skal stå præcis der. Min injektionsmutation fra runde 1 **fejler nu**. *Info:* `tests/rc120/header.mjs` er ikke selv hash-låst. En samtidig ændring af den og alle 20 headere ville gå igennem. Det fanges ved review og har lav risiko. |
| R4 perf-tolerance | **Løst** | 3× i T1, 1× i T2. Målt: lagring 1,3 ms (grænse 48), klubårsskifte-median 1,8 ms (grænse 150). |
| R5 WP02-huller | **Løst** | Den nye `lie`-model og A-SAV-14 (et trin, der ændrer `cash`, kvitteringer eller ad-claim, afvises). Det dækker `sameShop` og read-back. |
| R6 run-checks | **Løst** | Regex `^(.+?)\(…` tæller nu stier med parenteser. `import.meta.url` erstattes med kildefilens URL, så det virker også i undermapper. Oprydning fjerner filer fra døde pid'er og filer over 24 t. |

**N1 – Middel: NOTE-accepten bliver ikke streng igen af sig selv**
- **Fil:** `save-migration.check.ts:128-142` (kill/torn) og `:371-379` (lying disk). Scenariet "uændret + affald under pre-schema-nøglen" accepteres altid med en NOTE.
- **Afprøvet:**
  - Scratch-merge `6c40209` + WP02 v2.1 (`a425c92`): ingen NOTE. Kørsel: save-migration 19 bestået, save-exportimport 8, save-roundtrip 11, save-budget 4.
  - Samme merge, men med v2.1-rettelsen fjernet igen (`preSchemaContentMatches`-betingelsen): stadig **✔ PASS**, kun med NOTE (11 torn + 26 lying). En regression i WP02 bliver altså ikke opdaget.
- **Rettelse:** Accepter kun scenariet, når buildet *ikke* har v2.1. Brug fx `fn(merged, 'preSchemaContentMatches')` som `WP02_V21_PRESENT`, eller `SAVE_EXPECT_WP02_V21`. Med v2.1 skal `stuck.length === 0` være et krav, også i idempotens-grenen (l. 137).

**Info:** `pending()`-cases, der venter på WP05 (A-SAV-07, A-SAV-30-clk), har ingen fn og kan derfor aldrig give UNEXPECTED PASS. De bliver ikke aktive af sig selv, nu hvor WP05 er leveret. De skal flyttes til aktive, når WP05 merges (gerne med samme expect-mekanisme som WP02).

## league-budget (15 ms, 15,04 ms under belastning)

- Jeg har kørt checken 3 gange alene. "parse+migrate+validate" lå på 0,96-1,05 ms (1000 t) og 2,67-2,92 ms (60 hold), normaliseret mod en grænse på 15 ms. Det er over 5× margin, og jeg har ikke kunnet genskabe et tal nær 15 ms.
- Den tætteste margin er "one matchday (60 youth teams)": 1,37-1,48 mod 2 ms (ca. 1,4×). Den er den reelle kandidat til ustabile kørsler.
- Metoden dæmper støj: tallene normaliseres mod kalibrering, der måles interleaved, den bedste af 3 forsøg tæller, og der er en selvtest.
- På en dedikeret GitHub-runner (én suite ad gangen) vurderer jeg risikoen som **lav**. 15,04-tallet stammer fra to fulde suiter, der kørte samtidig lokalt.
- **Ingen ændring af RC-tærsklen uden evidens.** Hvis det sker igen, skal den fulde log-linje (normaliseret, rå, kalibrering, forsøg) gemmes og vedlægges.

## Kørt af mig (sekventielt)

- Worktree @ `6c40209`, `pnpm install --frozen-lockfile`, `node scripts/run-checks.mjs --skip-shop`: **48 bestået / 0 fejlet / 1 sprunget over** (`capture-office-baseline`), exit 0. Pending: save-migration 13 WP02 + 1 WP06, save-exportimport 8 WP02, save-roundtrip 3 WP02 + 1 WP05 + 1 TF1, save-budget 1 WP05.
- Et andet agent-job (`run-checks --require-db`) kørte samtidig på maskinen under min første kørsel. Den blev afbrudt og kørt om, og tallene ovenfor er fra omkørslen.
- `league-budget` alene ×2. Scratch-merge med `a425c92` plus mutationerne nævnt ovenfor.
- Ikke kørt: GitHub Actions (ingen netværkskørsel), T2 med DB og bundle-export.
