# Fictional international player identities

## Name space and selection

The current catalog produces **266,970 unique normalized full names** across
11 country/culture pools. The check enumerates the actual strings and removes
duplicates both within and across pools; it does not multiply raw list lengths
and assume uniqueness.

- Denmark, United Kingdom (English pool), Germany, France, Portugal, Brazil,
  Japan, South Korea, China and Nigeria (Yoruba pool): 900 names per pool.
- Spain: 258,048 given-name / first-family / second-family combinations,
  excluding identical family names within one name.
- 78 normalized strings overlap between pools, giving 266,970 globally.
- Spanish names use two surnames; Japanese, Korean and Chinese names use
  family-first romanized order. Yoruba given and family names are combined only
  within the Yoruba pool. The other pools use their own compatible given and
  family names. No gender-inflected surname pools are mixed.
- The preferred pool is selected independently of its size; Spain's larger
  combinatorial space does not make almost every new player Spanish.
- These are fictional combinations, not scraped real player profiles. Some
  common full names may naturally coincide with real people.

Collision comparison applies Unicode NFKC normalization, whitespace folding,
and case expansion/folding, including composed/decomposed accents and ß/SS.
Generated names contain no numeric suffixes.

Each player's ID and the separately persisted identity seed determine a
reproducible traversal. Selection searches a complete finite permutation of
the preferred pool before other pools. It never retries randomly forever or
falls back to numbered names. Exhaustion explicitly refuses recruitment without
charging, changing IDs/teams or adding a partial player. Automatic recruitment
shows a warning and does not deduct the recruitment fee.

## Save compatibility and gameplay isolation

- The existing save key and version are unchanged. IDs remain the identity used
  for selections, training, transfers and grounds animations.
- Names/nationalities are stored, not recomputed from department or level.
- Validation runs before identity migration. Invalid saves are not made writable
  by trying to repair their identity metadata.
- Only the documented old generator's numbered names (`Alex 1`, `Kai 13`, etc.),
  blank names and later normalized duplicates are replaced. All unique names
  being kept are reserved before replacements are generated.
- Existing meaningful names are preserved. Missing nationality for a preserved
  legacy name becomes `ZZ` / "Unspecified nationality", not a guess based on
  the name. An already stored nationality is retained during collision repair.
- Reloading the same old save produces the same results; a migrated save stays
  unchanged on subsequent reloads.
- Nationality affects no prices, wages, strength, income, training or match
  randomness. The identity generator never reads or advances the match RNG.
- Local flag assets avoid network requests. Player rows display a small flag
  and a two-line name; details display the full country label. VoiceOver labels
  include the nationality. Unknown nationality uses a neutral globe.

## Reproducible verification

`pnpm --filter @workspace/scripts exec tsx ../artifacts/club-empire/game/playerIdentity.check.ts`

Covers actual name-space size, cultural order, Unicode collisions, forced
exhaustion, 300 manual recruits plus automatic recruits, all four promotions,
old-save migration, stable IDs/receipts, save/load, invalid saves, and matching
full-season economic and sporting outcomes despite different player identities.
The existing economy, senior-league, offline and purchase-save checks also pass.

Native flags, long-name layout and VoiceOver behavior still require a physical
iPhone check in the next combined TestFlight build; JavaScript exports and
source inspection do not establish device UI behavior.
