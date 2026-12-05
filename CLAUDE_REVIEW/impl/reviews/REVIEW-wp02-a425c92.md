# Review af WP02 v2.1 – overskrivning af affald under pre-schema-nøglen

Reviewer: uafhængig Review-agent · Dato: 5.12.2026
Gren: `claude/wp02-save-framework` @ `a425c92`. Diff mod `3e143fd` inkl. `e11287b`. Forrige review: `REVIEW-wp02-3e143fd.md`.

## Verdict: GODKEND

Rettelsen er lille og korrekt. Den løser WP03's fund F1: en revet eller løgnagtig skrivning af pre-schema-kopien blokerede migrationen for altid. Jeg har ingen fund over info-niveau.

## Fokuspunkter

| Krav | Status | Belæg |
|---|---|---|
| En kopi, der matcher hashen, overskrives aldrig | **OK (logisk)** | `savePersistence.ts:229`. Kun en værdi, der er forskellig fra `raw` **og** ikke hasher til nøglens sha12, overskrives. Nøglen er `pre-schema:<fra>:<klub>:<sha256(raw)[0..12]>`. Den ægte kopi *er* derfor `raw`, og `writeVerified` skriver slet ikke, når værdien allerede er der. En anden tekst med samme sha12 kræver en 48-bit-kollision. Andre saves' kopier ligger under andre nøgler og røres ikke. |
| Den primære save røres ikke før read-back | **OK** | Kopien skrives med `writeVerified` (skriv og læs tilbage). Ved uoverensstemmelse returneres der, før staging og `SAVE_KEY`. Testen 5b dækker det: en løgnagtig disk med affald under nøglen giver ingen migration, og den primære er urørt. |
| Affald erstattes, og migrationen gennemføres | **OK** | Testen 3 (opdateret) og 5b (4 slags affald). I min scratch-merge med WP03 forsvandt alle 11 torn- og 26 lying-disk-"stuck"-scenarier. |
| `e11287b` | **OK** | `SAVE_BUDGET_TUNING` har præcis WP04's navne og værdier (400 000/16/50), og en check pinner dem. `targetBytes` er lokal (koordinatorbeslutning). |

## Mutationer (scratch, rullet tilbage)

5 prøvet, 3 fanget, 2 overlevede. Ingen af de overlevende kræver handling.

Fanget:
- v2-adfærd (affald overskrives aldrig);
- `preSchemaContentMatches` altid `true`;
- read-back fjernet.

Overlevede (info):
- "Overskriv altid, ignorer hash-match": hash-vagten kan ikke nås uden en kollision. Den er defensiv, og en test kan ikke bygges. 5b viser vagten på funktionsniveau.
- `sha.length === 12` fjernet: ufarligt, fordi nøglerne altid dannes af `preSchemaKey`.

**Info:** WP03's NOTE-accept for netop dette scenarie skal blive streng, når v2.1 merges (se `REVIEW-wp03-6c40209.md` N1). Ellers bliver en regression her ikke opdaget af WP03.

## Kørt af mig

- Separat worktree @ `a425c92`, `pnpm install --frozen-lockfile`, `node scripts/run-checks.mjs --skip-shop`: **45 bestået / 0 fejlet / 1 sprunget over** (`capture-office-baseline`), exit 0.
- Scratch-merge med WP03 `6c40209`: save-migration 19 bestået / 0 fejlet, ingen NOTE.
- Ikke kørt: enhed og DB. Intet netværk.
