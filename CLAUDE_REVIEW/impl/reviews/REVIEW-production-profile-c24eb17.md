# Review: `claude/production-profile` c24eb17 (40e0be7 + c24eb17, fra 31c5796) — **GODKEND**

1. **§3.1:** `production` er identisk med `indsendelse.md` §3.1 (origin/claude/launch-prep). `appl_`-nøglen er den samme som i `tf-a`/`.replit`. Introspect offline med profilens env viser 2.0.0 / 9, `dk.asstudio.footballclubinc`, "FC Inc." og `ITSAppUsesNonExemptEncryption=false`. Begge guards slipper builden igennem.
2. **`EXPO_PUBLIC_ENABLE_APPLE_SANDBOX=true`:** variablen bruges kun i `CashShop.tsx:64` (`!== 'false'`). `true` er altså standarden, skrevet eksplicit. Den lader samme binær købe med sandbox-kvitteringer, så App Review/TestFlight kan købe (F-01).
   - De fem låse i `productionPurchaseGate` (`shop.ts` ca. 277–308) er rent server-side og uberørt af profilen: `ENABLE_APPLE_PRODUCTION_PURCHASES`, webhook-secret, aktiveringsrecord, verificeret webhook og min.-version.
   - En wallet bindes til butiksmiljøet ved første køb, og `SANDBOX_TEST_ECONOMY=off` kan pause sandbox.
3. **`production-profile.check.ts`:** stram nok. 21/21 mutationer i `eas.json` blev dræbt:
   - vært: staging og URL-form;
   - test-save og `save.exportInternal`;
   - sandbox `false` eller fjernet;
   - live ads "TRUE";
   - Test Store-nøgle og anden `appl_`-nøgle;
   - `credentialsSource: remote`, `extends`, `distribution: internal`;
   - build 8, privatlivsflag fjernet, andet `ascAppId`.
4. **Lempelserne** undtager præcis navnet `production`. Disse fejler stadig:
   - `tf-a` med produktionsvært;
   - `staging-a` med `api.club-empire.replit.app`;
   - flag på `staging-a`;
   - en ny profil `production-2` (kopi);
   - en ny profil `preview` med produktionsvært uden flag.

   `contracts-flags` kræver nøjagtig `['tf-a','production']`. Lille note: kommentaren dér siger stadig "minus `settings.privacyPolicy`" for begge profiler; assertionerne er korrekte.
5. **Live ads og rigtige køb i TF/staging:** ikke muligt fra klienten.
   - Live ads kræver `EXPO_PUBLIC_ADMOB_LIVE_ADS==='true'` (findes kun i `production`; `check-test-save-build` og den nye check låser det) og samtidig StoreKit `production` (`liveAdsApproved`). TestFlight og App Review er sandbox, så de får demo-enheder.
   - Rigtige køb kræver StoreKit `production` og serverens fem låse. Staging-serverens konfiguration er ikke verificeret (intet netværk).
6. **P-6 (`credentialsSource` → `remote`):** ingen konflikt med noget i denne PR, men P-6 vil bevidst få `production-profile` (kræver `local` og samme som `tf-a`) og `tfa-profile` (kræver `local`) til at fejle. Guide 20/30 (`credentials.json`, `--freeze-credentials`, "Using remote = STOP") skal også opdateres.

**Egne kørsler:** `run-checks --skip-shop` gav 73 bestået / 0 fejlet / 1 skip. Dertil introspect og de 21 mutationer. **Ikke verificeret:** ingen build/submit, ingen enhedstest og intet kald til produktions- eller staging-serveren.
