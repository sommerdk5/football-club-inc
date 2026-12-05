# WP04: Metro-cache og `EXPO_PUBLIC_FCI_FLAGS`

**Status: løst.** Koordinatoren tildelte `artifacts/club-empire/metro.config.js` til WP04 den 5.12.2026. Flaglisten indgår nu i `config.cacheVersion`:

```js
config.cacheVersion = `${config.cacheVersion ?? ''}|test-save:${testSave.enabled ? 'on' : 'off'}|fci-flags:${process.env.EXPO_PUBLIC_FCI_FLAGS ?? ''}`;
```

Verifikationen (lokale `expo export --platform ios` uden `--clear` og uden netværk) er beskrevet i `../wp04-rapport.md` §3b.

**Resultat:** bundlerne afveg allerede *uden* ændringen. Expo SDK 58 genbrugte altså ikke en forældet transform for en `EXPO_PUBLIC_`-variabel. Ændringen er en ekstra sikring efter samme mønster som test-save-vagten. Den gør den eksisterende lokale Metro-cache ugyldig én gang. Det har ingen funktionel betydning.
