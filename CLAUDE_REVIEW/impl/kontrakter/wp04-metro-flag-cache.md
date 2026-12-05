# WP04 → koordinator: Metro-cache og `EXPO_PUBLIC_FCI_FLAGS`

**Status:** anmodning om en lille ændring i `artifacts/club-empire/metro.config.js`. Filen er ikke tildelt WP04 i bølge 1.

## Problem

`EXPO_PUBLIC_FCI_FLAGS` indsættes i bundlet af babel-preset-expo ved transformering. Hvis Metros transform-cache genbruges mellem to lokale builds med forskellige flaglister, kan `game/config/featureFlags.ts` beholde den gamle værdi. EAS-builds starter rent, så de er næppe berørt. Det er ikke verificeret i denne session: der er hverken kørt `expo export` eller bygget noget.

`metro.config.js` gør allerede det samme for test-save (`cacheVersion … |test-save:on/off`).

## Ønsket ændring

```js
config.cacheVersion = `${config.cacheVersion ?? ''}|test-save:${testSave.enabled ? 'on' : 'off'}|fci-flags:${process.env.EXPO_PUBLIC_FCI_FLAGS ?? ''}`;
```

Indtil da: kør lokale eksporter med skiftende flaglister med `--clear`.
