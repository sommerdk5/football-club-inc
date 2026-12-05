# Review: TF-A build prep — `claude/tfa-build-prep` 94deef5 (fra 66e483c)

**Verdikt: GODKEND MED RETTELSER.** Selve profilen er korrekt. Grenen ligger på et grundlag uden WP04, og kombineret med `claude/next-integration` (76b81cc, batch 1) giver den en konflikt (R1) og en rød check (R2). Begge skal løses ved kombinationen.

## Krav

| Punkt | Status |
|---|---|
| `tf-a` = `staging-a` + 3 env | **Opfyldt.** Alle nøgler uden for env er ens. Env er `staging-a` plus nøjagtig `EXPO_PUBLIC_FCI_FLAGS`, `FCI_APP_VERSION` og `FCI_IOS_BUILD_NUMBER`. `submit` er den samme ASC-app (6840331126). `staging-a` er uændret. |
| Aldrig produktionsvært, `credentialsSource: local`, samme bundle-ID | **Opfyldt.** `fci-staging.replit.app`, `local`, og `dk.asstudio.footballclubinc` (introspect). Der findes ingen `production`-profil i `eas.json`. |
| `releaseVersion()` | **Opfyldt.** Konfigurationen ændres kun, når begge værdier er sat, versionen er x.y.z og build-nummeret er højere end app.json's. Én sat, build 7 eller "08x" får builden til at fejle. Uden `FCI_*` returneres samme objekt. |
| Test-save aldrig i produktion/release | **Opfyldt.** `tf-a` er tilføjet til `TEST_SAVE_PROFILES`. Andre profiler med test-save-flaget, produktionsvært (også `https://www.Club-Empire.replit.app/`), placeholder eller tom vært giver fatal fejl i EAS. Det gælder både `app.config.js` og `metro.config.js`. Runtime-gaten (D7) afviser desuden App Store-installationer. Flagvagten (WP04) afviser `save.exportInternal` i en `production`-profil og i `tf-a` uden test-save. |
| Flagliste | **Opfyldt.** Den er identisk med WP04's `KNOWN_FLAGS` minus `settings.privacyPolicy`, og afhængighederne er opfyldt. Med `tf-a`'s env og `EAS_BUILD_PROFILE=tf-a` giver `featureFlagBuildDecision` ingen afvisning. Intet flag rører annoncer eller køb: `nav.shopFromBalance` er kun navigation og `shop.minutesOfIncome` kun visning. Køb går via RevenueCat med Apple-sandbox, som i `staging-a`. |
| `expo config --type introspect` offline | **Kørt** (`EXPO_OFFLINE=1`, kombineret med batch 1). `tf-a`: `version 2.0.0`, `buildNumber 8`, `CFBundleShortVersionString 2.0.0`, `CFBundleVersion 8`, bundle-ID som ovenfor. `staging-a`: 1.2.0 / 7. `tf-a` med produktionsvært eller build 7: `Error reading Expo config` med guard-teksten. |

## Fund

- **R1 (Middel) – konflikt i `app.config.js` med batch 1.**
  - WP04 tilføjede `assertFeatureFlagBuildAllowed`, mens denne gren tilføjede `releaseVersion`.
  - Den rigtige løsning er: D7-assert, så flag-assert, så `return releaseVersion(process.env, config)`. Verificeret: checken "D7 guard runs first" er grøn, og introspect er som ovenfor.
  - Hvis konflikten løses forkert, mister man enten flagvagten eller 2.0.0 (8).
- **R2 (Middel) – WP04's `contracts-flags` fejler i kombinationen.** Den asserter `'eas.json sets no Part A flags'`. Ret den til: kun `tf-a` må sætte `EXPO_PUBLIC_FCI_FLAGS`, og listen skal være `KNOWN_FLAGS` minus `settings.privacyPolicy` (owner-beslutning). Dermed erstatter den også den hårdkodede liste i `tfa-profile`.
- **N1 (Lav) – ejerguiden, trin 4.** `findstr /C:"version"` rammer også ca. 10 andre linjer ("UNVERSIONED", "58.0.x", `CFBundleInfoDictionaryVersion '6.0'`). Uddraget er desuden farvekodet med ANSI-koder, også når det pipes.
  - Tilføj "ignorér linjer med UNVERSIONED/58.x", eller brug kun `CFBundleShortVersionString`, `CFBundleVersion` og `bundleIdentifier`.
  - De øvrige kommandoer er gyldige i Kommandoprompt (`set` uden anførselstegn, `copy`, `del`, `notepad`, `..\..\`) og identiske med de afprøvede guider 20/21.
- **N2 (Info).** En `tf-a`-build er en store-build til samme ASC-app. Den må aldrig sendes til review, for den peger på staging. Guiden siger "intet Submit for Review", og runtime-gaten (D7) slår test-save fra ved en App Store-installation. Samme forhold gælder for `staging-a`.

## Egne kørsler

- Scratch-kombination: `claude/next-integration` 76b81cc + cherry-pick af 94deef5, med konflikten løst som i R1. `pnpm install --frozen-lockfile` og `run-checks --skip-shop` giver **53 bestået / 1 fejlet (`contracts-flags`, R2) / 1 skip**. `tfa-profile` og `test-save-build-guard` er grønne.
- Introspect i 4 varianter.
- WP04-flagvagten med `tf-a`/`staging-a`/`production`-env.
- Mutationer på `tfa-profile` via `eas.json`: **7/7 dræbt.**
  - Produktionsvært (URL-form).
  - `credentialsSource: remote`.
  - Privatlivsflaget tilføjet.
  - Flag på `staging-a`.
  - `production`-profil med produktionsvært.
  - Build 7.
  - `autoIncrement: true`.

## Ikke verificeret

- Ingen `eas build`/`eas submit` og intet netværk til Expo/Apple.
- At EAS sender profilens env videre til `app.config.js` er dokumenteret af Expo, men ikke afprøvet. Guidens STOP-regel ved expo.dev-versionen dækker det.
- Guiden er ikke kørt på en Windows-maskine.
