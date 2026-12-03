# 08 · Betalinger: sikker rækkefølge fra sandbox til rigtige køb (D5/D6)

**Dato:** 2026-12-03 (fase 2 opdateret samme dag) · **Gren:** `claude/payments-production-integrity` (PR #7) · **Teknisk grundlag med officielle Apple-/RevenueCat-citater:** `artifacts/club-empire/docs/payments-app-review-and-activation.md` · **Ejerens trin:** `14-ejer-vejledning.md` · **Erstatter:** låsen i `revenuecat-event-verification.md` ("ENABLE må ikke sættes før en rigtig refusion") og afklarer R11/R12 fra `01-build-konfiguration.md`, `04-go-no-go.md` §4 og `06-release-candidate-plan.md` §9 (D5, D6).

Markeringer:
- **[EJER]**: kun ejeren (sommerdk5) må gøre det eller give lov til det. Ingen agent gør det.
- **[DRIFT]**: driftsansvarlig efter ejerens anvisning (kan være ejeren selv).
- **[TESTER]**: intern TestFlight-tester.
- Henvisninger til `02`/`03`/`04`/`06` gælder filerne på `claude/testflight-plan`.

Rækkefølgen er fast. Et trin må først startes, når det forrige er grønt.

---

## 0. Kort fortalt

| Fase | Hvor | Rigtige penge? | Resultat |
|---|---|---|---|
| A. Sandbox-køb | Staging + build A | Nej | Kreditering virker ende-til-ende |
| B. Sandbox-refusioner (hybrid) | Staging | Nej | Clawback, restore, filter, idempotens og flag virker |
| C. Evidens | RevenueCat sandbox-log, staging-DB/log | Nej | Dokumentation til go/no-go |
| D. Go/no-go | Ejer | – | Gate 2 og Gate 3 |
| E. Produktion klargøres, **live-køb slukket**, App Review | Produktions-API (migration 0002) + build B (1.2.0) på TestFlight og til App Review | Nej | Sandbox-køb leveres i en isoleret testøkonomi; ingen live-køb |
| F. **Aktivering** **[EJER, separat godkendelse]** | Produktions-API + RevenueCat, efter Apples godkendelse og før manuel frigivelse | Ja, fra nu | Fem kontakter tændt; live-køb kun for 1.2.0+ |
| G. Kontrolleret verifikation | App Store-build, ejerens eget Apple-ID | Ja, ét 9 kr.-køb | Rigtigt køb og rigtig refusion bekræftet |

---

## 1. R12 og F-01: konflikten og løsningen (fase 2)

**Konflikt 1 (R12):** Den gamle lås krævede en rigtig refusion, før live-køb. Det kan ikke lade sig gøre før lancering, fordi TestFlight **altid** kører i Apples sandbox (Apple: "Apps that you download from TestFlight always run in the sandbox environment."). En rigtig refusion kræver et rigtigt køb.

**Konflikt 2 (F-01):** Apples reviewer køber også i sandbox (RevenueCat: "App Review tests in Sandbox"), med den build, der senere frigives, mod produktions-API'et. Købene skal virke (Apple 2.1(b): "make sure they are complete, up-to-date, visible to the reviewer and functional"). Med fase 1's løsning (flag `true` = sandbox ignoreres på produktion) ville revieweren betale i sandbox og intet få.

**Løsning (fase 2), uden særregler for revieweren:**

1. **Miljø pr. wallet.** Serveren binder hver wallet til miljøet i dens første verificerede købs-event (`SANDBOX` eller `PRODUCTION`, fra RevenueCats `environment`, som "is only determined by the type of transaction received from the store"). Klienten bestemmer det ikke.
2. **Sandbox-køb leveres i en isoleret testøkonomi** (nye wallets og `SANDBOX`-wallets). En `PRODUCTION`-wallet krediteres aldrig af sandbox (200 `ignored`, log `sandbox_event_for_production_wallet`). Kontanter flytter aldrig mellem wallets. Remove Ads-ejerskab flytter kun inden for samme miljø.
3. **Live-køb kræver fem uafhængige kontakter** (§8): flag, produktions-secret, ejerens aktiveringspost i DB'en, verificeret Production-webhook og app-version ≥ minimum. Webhook-hemmeligheden er ikke længere den eneste sikring.
4. **Verificerede produktionskøb leveres altid**, også når kontakterne er slukket (Apple har trukket pengene).
5. Den rigtige refusion verificeres **efter** aktivering med ét lille køb, som ejeren selv laver (fase G).

| Tilstand på produktions-API | `appleProductionPurchasesEnabled` | `productionPurchasesBlockedReason` | Sandbox-køb (TestFlight/App Review) |
|---|---|---|---|
| Efter deploy (flag unset) | `false` | `flag_off` | Leveres i testøkonomien |
| Flag `true`, ingen secret | `false` | `webhook_secret_missing` | Samme |
| + secret, ingen aktivering | `false` | `not_activated` | Samme |
| + aktivering, ingen verificeret webhook | `false` | `webhook_unverified` | Samme |
| + verificeret webhook, app < minimum (1.1.0 = ingen header) | `false` | `update_required`; quotes giver 426 før betaling | Samme |
| Alle fem | `true` (kun for app ≥ minimum) | `null` | Samme |
| `SANDBOX_TEST_ECONOMY=off` (nødstop) | uændret | uændret | Ignoreres; app viser ingen sandbox-køb |

Testet: `ownership.integration.ts` (alle rækker), `shopSessionDomains.integration.ts` "R12 step 1", `hardening.integration.ts` "wallet environment isolation".

---

## 2. Hvad kan verificeres hvornår

| Emne | Før lancering (fase A–E) | Kun efter aktivering (fase G) |
|---|---|---|
| Sandbox-køb krediteres én gang (5 pakker, Remove Ads) | **Ja**, rigtigt sandbox-køb på staging (`02` §7) | – |
| `NON_RENEWING_PURCHASE` som købs-type, `store`, `app_id`, `app_user_id` = wallet | **Ja**, RevenueCat sandbox-log (fase C) | Bekræftes igen for `environment: PRODUCTION` |
| Idempotens på event-`id` og `transaction_id` | **Ja**, syntetisk gentagelse mod staging + integrationstest | – |
| Clawback, clamp ved 0, restore, rækkefølge, Remove Ads-signal | **Ja**, hybrid: rigtigt sandbox-køb + syntetiske events (`02` §8.1–8.4) | – |
| `cancel_reason`-filter | **Ja**, syntetisk (`02` §8.7) | Rigtig `cancel_reason` ved rigtig refusion |
| Option C-flag (2 refusioner / 90 dage, ingen straf) | **Ja**, syntetisk (`02` §8.5) | Første rigtige flag i loggen |
| Sandbox krediterer aldrig en `PRODUCTION`-wallet; testøkonomien virker for en ny wallet | **Ja**, syntetisk (integrationstests) + ét sandbox-køb på build B i fase E | Bekræftes med ejerens rigtige køb (wallet bindes `PRODUCTION`) |
| Remove Ads efter geninstallation/restore, én sponsorbonus pr. køber | **Ja**, syntetisk + sandbox-restore på to enheder (fase E) | – |
| Aktiveringskontakter og versionsspærre (426 for 1.1.0) | **Ja**, syntetisk + `/shop/status` med/uden header i fase F | – |
| Opgradering fra 1.1.0 beholder produktions-wallet'en (R11) | **Ja**, enhedstest M1–M12, integrationstest, enhed U (fase E) | – |
| Apple refunderer et consumable → RevenueCat `CANCELLATION` med `CUSTOMER_SUPPORT`, samme `transaction_id`, `app_user_id` = wallet | **Nej** (kan ikke udløses i sandbox) | **Ja**, fase G |
| Rigtig betaling, prisvisning i App Store, Apples udbetaling | **Nej** | **Ja**, fase G |
| `REFUND_REVERSED` fra Apple | **Nej** | **Næppe**: kun Apple Support kan udløse det. Forbliver dokumentation + syntetisk test, indtil en rigtig event ses |

---

## 3. Fase A: sandbox-køb (staging, build A, enhed K)

Forudsætning: Gate 1 er givet (`04` §1), staging er isoleret (`03` §1), sandbox-webhooken leverer til staging med event-typerne `initial_purchase`, `non_renewing_purchase`, `cancellation` og `refund_reversed` (`03` §3) **[EJER]**.

1. **[DRIFT]** `GET https://<staging>/api/shop/status` → `sandboxCreditsAccepted:true`, `appleProductionPurchasesEnabled:false` (`02` 0.3).
2. **[TESTER]** Køb alle fem pakker og Remove Ads på K, og afprøv afbrudte køb (`02` §7.1–7.10).
3. **[DRIFT]** For hvert køb: præcis én række i `club_empire_shop_transactions`, `acknowledged_at` sat efter sync.
4. **[DRIFT]** Idempotens på købet: gentag ét købs-event fra RevenueCat-dashboardet (Resend, hvis tilgængeligt) eller syntetisk med samme `id` og derefter med nyt `id` men samme `transaction_id` (`03` §4). Begge skal give `ignored:true` og ingen ny kredit.

## 4. Fase B: sandbox-refusioner (hybrid, kun staging)

Rigtige sandbox-køb fra fase A + **syntetiske, autentificerede** events, som **[DRIFT]** poster mod staging med scriptet i `03` §4. Brug købets rigtige `transaction_id` og `app_user_id` fra staging-DB'en. Alle events er `environment: SANDBOX`.

| # | Event | Forventet | `02` |
|---|---|---|---|
| B1 | `CANCELLATION`, `cancel_reason: CUSTOMER_SUPPORT`, for en **ikke-hentet** kredit | Kreditten tilbageholdes, quote annulleres | 8.1.1–8.1.2 |
| B2 | `REFUND_REVERSED` for B1 (senere `event_timestamp_ms`) | Kreditten leveres én gang | 8.1.3 |
| B3 | `CANCELLATION` (`CUSTOMER_SUPPORT`) for en **hentet**, delvist brugt kredit | Clawback = `min(X, positiv kasse)`, aldrig under 0 | 8.2.1–8.2.3 |
| B4 | **Idempotens:** samme event igen (samme `id`), og et nyt `id` med samme `transaction_id` | Intet nyt fradrag; én clawback for cyklus 1 | 8.2.4–8.2.5 |
| B5 | `CANCELLATION` for en fuldt brugt kredit | Fradrag 0, kassen urørt | 8.2.6 |
| B6 | `REFUND_REVERSED` efter B3 og B5 | Præcis det fratrukne beløb tilbage (0 efter B5) | 8.3.1–8.3.2 |
| B7 | Refund → reinstate → refund, og `REFUND_REVERSED` med **ældre** timestamp | To cyklusser; seneste timestamp vinder | 8.3.3–8.3.4 |
| B8 | Remove Ads: `CANCELLATION` (`CUSTOMER_SUPPORT`), derefter `REFUND_REVERSED` | `adFreeRevoked`, derefter `adFreeEntitled` | 8.4 |
| B9 | `CANCELLATION` med `UNKNOWN`, uden årsag, `UNSUBSCRIBE`, `customer_support` | Kun `customer_support` tæller; resten `ignored` + log `cancellation_not_refund` | 8.7 |
| B10 | **Option C:** 2 refusioner af hentede køb på samme wallet inden for 90 dage, derefter reinstate + ny refusion | Én `warn` `refund_abuse_flag` ved 2. refusion; `refundCount: 2` efter reinstate. **Ingen** spærring, ingen straf, ingen ændring i spillet | 8.5 |
| B11 | **Gate-test på staging (fase 2):** sæt flaget `true` uden produktionshemmelighed, køb Small på samme testwallet, sæt flaget tilbage | Kreditten **leveres** (testøkonomi); `/shop/status` viser `webhook_secret_missing`. Syntetisk sandbox-event mod en wallet bundet `PRODUCTION` (fx efter et syntetisk produktions-event med staging-secret som produktion) → `ignored`, log `sandbox_event_for_production_wallet` | 8.6 (forventning opdateres) |
| B12 | **Restore:** køb Remove Ads på enhed K, slet appen, installér igen, tryk Restore | Reklamefri igen; serverens `adFreeEntitled:true` på den nye wallet efter RevenueCats `TRANSFER`; sponsorbonus ikke igen samme døgn | ny |

## 5. Fase C: evidens (RevenueCat sandbox-log)

**[EJER]** kopierer felterne fra RevenueCat-dashboardet (kun læsning) og redigerer dem som i `03` §5.3. **[DRIFT]** supplerer fra staging-DB og staging-log. Ingen `Authorization`-header, ingen rå `app_user_id`.

Pr. rigtigt sandbox-event (køb af alle seks produkter):
- `type` (forventet `NON_RENEWING_PURCHASE`; `INITIAL_PURCHASE` accepteres også), `environment: SANDBOX`, `store: APP_STORE`, `app_id: app70ace5ecfe`, `product_id`.
- At `app_user_id` er lig med wallet-id'et (bekræftes uden at dele det: "ja/nej").
- `id` (første 8 tegn), `transaction_id` (hash, `03` §5.1), `purchased_at_ms`, `event_timestamp_ms`.
- Staging-svar (200 og `ignored:false` for første levering).

Fra staging-loggen: antal og årsager for `ignored`, `503` (`wallet_missing`, `refund_event_before_purchase`), `cancellation_not_refund`, `refund_abuse_flag`, `sandbox_event_for_production_wallet`, `transfer_destination_unknown`, `transfer_environment_mismatch`. Fra RevenueCat: mindst én `TRANSFER`-event fra B12 (felter `transferred_from`, `transferred_to`, om `environment` er med).

Fra fase B: skærmbilleder af kassen før/efter B3, B5 og B6 og et DB-udtræk af `club_empire_shop_adjustments` for testwallet'en (uden `app_user_id`).

Svar på spørgsmål 1, 2, 5, 6 og 7 i `revenuecat-event-verification.md` ("Kræver ejerens sandbox-log"). Spørgsmål 3, 4 og 8 besvares først i fase G.

## 6. Fase D: go/no-go

**Gate 2 (build A godkendt):** `04` §2. Blokerende for betalinger: A1–A4 og B1–B11 grønne, ingen dobbeltkreditering, ingen kasse under 0, ingen `refund_abuse_flag` uden for B10.

**Gate 3 (build B og produktions-API) [EJER]:** alle punkter skal være opfyldt:
1. Fase C-evidensen foreligger, og købs-eventene matcher koden.
2. R11-rettelsen er med i build B (denne gren, efter `238e840`), og build B har `EXPO_PUBLIC_DOMAIN=club-empire.replit.app` **præcis**. Kun det værtsnavn overtager v1-sessionen (`LEGACY_SHOP_SESSION_ORIGINS`). Skal produktion have et andet domæne, skal koden ændres først.
3. Produktions-DB-migrationen er planlagt efter `docs/payments-migration-runbook.md`.
4. **F-01 løst (fase 2):** App Review køber i sandbox og får varen i testøkonomien. Forudsætninger, ejeren kontrollerer i RevenueCat (14 §2–3): Sandbox Testing Access = **Anybody**, Transfer behavior = **Transfer to new App User ID**, en **Sandbox-webhook til produktions-API'et** med events inkl. `transfer`, og build B har sandbox-køb slået til (standard; `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX` må ikke være `false`).
5. App Store-blokkere (`04` §4 punkt 6) er løst.
6. Migration 0002 er planlagt (`payments-migration-runbook.md` §9, 14 §4).

## 7. Fase E: produktion klargøres, live-køb slukket, App Review

1. **[EJER]** Backup, migration 0001 + 0002 og deploy af PR #7 til produktions-API'et (14 §4). Rør ikke `ENABLE_APPLE_PRODUCTION_PURCHASES` eller `REVENUECAT_PRODUCTION_WEBHOOK_SECRET`.
2. **[DRIFT]** `GET https://club-empire.replit.app/api/shop/status` → `schemaReady:true`, `webhookConfigured:true`, `appleProductionPurchasesEnabled:false`, `productionPurchasesBlockedReason:"flag_off"`, `sandboxTestEconomy:true`, `walletEnvironmentIsolation:true`. Ellers stop.
3. **[EJER]** RevenueCat (14 §2–3): Sandbox-webhook til produktions-API'et (med `transfer`); kontrollér Sandbox Testing Access og Transfer behavior. "Send test event" → `{"received":true,"test":true}`.
4. **[EJER]** Byg build B (1.2.0, `EXPO_PUBLIC_DOMAIN=club-empire.replit.app`, 14 §5–6). Kun interne testere først.
5. **[TESTER]** Røgtest på TestFlight:
   - **Opgraderingsenhed** (1.1.0 → B på TestFlight): TestFlight er sandbox, så B bruger sin **sandbox-slot** og opretter én ny sandbox-wallet (forventet). v1-wallet'en overtages af produktions-slot'en og synkroniseres stadig (ventende kreditter hentes). Et Remove Ads-køb fra 1.1.0-tiden kommer tilbage med **Restore** (verificeret `TRANSFER`). R11 uden Restore gælder App Store-installationen (production-slot'en), som dækkes af checks M1–M13 og integrationstesten.
   - **Fresh install:** præcis én `POST /api/shop/session`, når shoppen åbnes.
   - **Ét sandbox-køb (Small)** og evt. Remove Ads: Apple-arket viser `[Environment: Sandbox]`, kreditten **leveres** (testøkonomi), shoppen siger "Apple Sandbox … separate from App Store purchases". **[DRIFT]** wallet'en er `SANDBOX` (`SELECT environment FROM club_empire_shop_wallets WHERE app_user_id = …`).
   - **Restore** på en anden enhed med samme sandbox-konto: Remove Ads følger med; sponsorbonus ikke igen samme døgn.
6. **[EJER]** Indsend 1.2.0 til App Review med **"Manually release this version"**. Ingen reviewer-konto og ingen særlige noter om betaling er nødvendige; nævn gerne, at køb er Apple-køb i appens shop.

## 8. Fase F: aktivering **[EJER, separat godkendelse]**

Efter Apples godkendelse og **før** manuel frigivelse. Kontakterne tændes i denne rækkefølge; hvert trin har et go/no-go.

| Trin | Handling | Go hvis |
|---|---|---|
| F1 | RevenueCat: **Production**-webhook til `https://club-empire.replit.app/api/shop/webhook/revenuecat/production`, app `app70ace5ecfe`, events `initial_purchase`, `non_renewing_purchase`, `cancellation`, `refund_reversed`, `transfer`, ny unik hemmelighed (≠ sandbox) | Gemt i RevenueCat |
| F2 | Replit-secrets: `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` (samme værdi som F1) og `ENABLE_APPLE_PRODUCTION_PURCHASES=true`. Genstart | `/shop/status` → `productionPurchasesBlockedReason:"not_activated"` |
| F3 | RevenueCat → Production-webhook → **Send test event** | Svar `{"received":true,"test":true}` (401 = forkert secret: no-go) |
| F4 | Ejerens script (14 §7): `shop:activation status`, derefter `activate --min-version 1.2.0 --by <navn> --confirm ACTIVATE-LIVE-PURCHASES` | Scriptet viser `"activationRecord": "ACTIVE"` og `productionWebhookHealth.last_test_at` |
| F5 | `curl -H 'x-club-empire-app-version: 1.2.0' …/api/shop/status` og uden header | Med header: `appleProductionPurchasesEnabled:true`. Uden: `false` + `update_required` |
| F6 | App Store Connect: **Release this version** | – |

**Hvorfor 1.1.0 er sikker:** 1.1.0 sender ingen versions-header. Den ser `appleProductionPurchasesEnabled:false`, og hvis den alligevel prøver, svarer `/quotes` og `/quotes/verify` **426 før Apple-arket åbnes**. Ingen penge trækkes uden levering.

**Hvorfor manglende webhook ikke kan give "betalt men ikke leveret":** uden en autentificeret Production-`TEST` (F3) kan F4 ikke gennemføres, og kontakt 4 holder live-køb slukket (testet). Ét forbehold: RevenueCat sender **aldrig** events fra en periode, hvor webhooken var deaktiveret. Kør derfor altid `shop:activation deactivate` **før** webhooken ændres eller slås fra, og send en ny test, før der aktiveres igen.

**Tilbagerulning / nødstop:** `shop:activation deactivate --database <db> --by <navn>` (virker straks, ingen genstart). Lad webhook og secrets være, så køb, der allerede er betalt, stadig leveres. Sandbox-nødstop: `SANDBOX_TEST_ECONOMY=off`.

## 9. Fase G: kontrolleret verifikation af rigtige køb og refusioner **[EJER]**

Kun ejerens eget Apple-ID på en App Store-installation (ikke TestFlight). Mindste pakke.

1. **Køb:** Køb Small Investment (9 DKK). Forventet: kredit én gang. RevenueCat: `NON_RENEWING_PURCHASE`, `environment: PRODUCTION`. Produktions-DB: én transaktion, wallet'en bundet `PRODUCTION`. Log: intet `ignored`.
2. **(Valgfrit) Remove Ads:** køb og kontrollér, at Restore på en anden enhed virker.
3. **Brug kreditten delvist** (notér kassen).
4. **Refusion:** anmod om refusion af Small via reportaproblem.apple.com. Vent på Apples afgørelse (typisk op til 48 timer).
5. **Kontrollér i RevenueCats log:** `CANCELLATION`, `cancel_reason` (forventet `CUSTOMER_SUPPORT`), samme `transaction_id` som købet, `app_user_id` = wallet. Svar på spørgsmål 3, 4 og 8 i `revenuecat-event-verification.md`.
6. **Kontrollér appen:** clawback = `min(beløb, positiv kasse)`, én gang. Ingen `refund_abuse_flag` (kun 1 refusion).
7. **Hvis `cancel_reason` ikke er `CUSTOMER_SUPPORT`, eller `transaction_id`/`app_user_id` afviger:** loggen viser `cancellation_not_refund`, eller refusionen bliver liggende som `refund_event_before_purchase`. Ingen spiller rammes forkert. Køb behøver **ikke** slås fra. Stop, og bestil en kodeændring (filter/identitet) hos betalingsteamet.
8. **`REFUND_REVERSED`** kan ejeren ikke udløse. Den forbliver verificeret af dokumentation og syntetiske tests, indtil en rigtig event ses.
9. **Overvågning de første 30 dage:** søg dagligt i produktionsloggen efter `cancellation_not_refund`, `refund_event_before_purchase`, `wallet_missing`, `mismatch`, `sandbox_event_for_production_wallet`, `production_event_for_sandbox_wallet`, `production_event_while_inactive`, `transfer_` og `refund_abuse_flag`. Option C er kun en alarm. Spærring (option B/A) kræver en ny ejerbeslutning.

---

## 10. R11 (D5): hvad der er rettet, og hvad testplanen skal forvente

**Rettelse i `game/shopSessionCore.ts`:**
- Kun produktions-origin (`club-empire.replit.app`) overtager v1-sessionen fra 1.1.0. Staging/dev starter altid deres egen wallet og sender aldrig v1-tokenet.
- v1-nøglen ændres og slettes aldrig. Produktion tjekker den ved hver indlæsning.
- En manager rører kun sit eget domænes sessioner. 401-pensionering gælder kun det aktuelle domæne.
- Stores skrevet af `238e840` (v1 lagt under staging) repareres automatisk.
- Ødelagt lager: kopi gemmes før udskiftning; en store fra en nyere build overskrives aldrig.

**Testet (syntetisk, isoleret Postgres):** fresh install prod/staging; 1.1.0 → prod; 1.1.0 → A → B (original wallet og kredit bevaret, Remove Ads på serveren bevaret); prod → staging → prod; staging → prod → staging; `238e840`-reparation; geninstallation; 401 pr. domæne; ødelagte nøgler; nedgradering til 1.1.0 og tilbage.

**Fase 2 (store-miljø-slots, check M13):** Hver build har én session pr. store-miljø. App Store-installationer (production) bruger den hidtidige slot og overtager v1-sessionen præcis som ovenfor. TestFlight/App Review (sandbox) bruger `origin#sandbox`, overtager aldrig v1-sessionen og får en egen wallet; Remove Ads fra en ældre wallet gendannes med Restore. En wallet, som serveren har bundet til det andet miljø, pensioneres (synkroniseres stadig) og erstattes.

**Nye forventninger til `02`/`04` på `claude/testflight-plan`:**
- `02` 1.8: Build A **overtager ikke** v1-sessionen. Når shoppen åbnes, oprettes én ny staging-wallet. Staging-loggen viser **ingen** 401 for U's gamle token, fordi det aldrig sendes.
- `02` 9.8: ShopSync på A sender ingen forespørgsel med en session (der er ingen staging-session endnu). Ingen 401, intet oprettet.
- `02` 12.1: Ingen R11-konsekvens. U kan senere bruges med build B, og produktions-wallet'en bevares (App Store). På TestFlight bruger B sandbox-slot'en (se fase 2 ovenfor).
- `04` §2.3, første punkt, og §4 punkt 7: R11 er løst i koden. Tilbage står kun kravet i §6 Gate 3 punkt 2 (build B's domæne).
- `04` §4 punkt 8 og `06` D6: løst af §1 her (fem kontakter og testøkonomi; refusion verificeres i fase G).
- `06` F-01: løst af §1 her (testøkonomi pr. wallet).
- `06` D5: løst i koden (valgmulighed "begræns adoption til produktions-origin").

## 11. Restrisici

| # | Risiko | Konsekvens | Afbødning |
|---|---|---|---|
| 1 | Build B bygges med et andet produktionsdomæne end `club-empire.replit.app` | Opgraderede spillere får en ny wallet | Gate 3 punkt 2; 14 §5 |
| 2 | 1.1.0's indbyggede `EXPO_PUBLIC_DOMAIN` er ikke bekræftet | Ved 401 pensioneres v1-wallet'en, og der oprettes én ny (intet tab) | **[EJER]** bekræft |
| 3 | ~~Remove Ads på en anden wallet efter geninstallation~~ | **Løst (fase 2):** verificeret `TRANSFER` flytter ejerskab og bonus | – |
| 4 | Geninstallation lige efter et kontantkøb, før kreditten er hentet | Kreditten ligger på den gamle wallet (kontanter flyttes aldrig) | Support-opslag på `transaction_id` |
| 5 | ~~App Review køber i sandbox~~ | **Løst (fase 2):** testøkonomi | Kræver 14 §2–3 (Sandbox Testing Access, Sandbox-webhook til produktion) |
| 6 | ~~Aktivering åbner live-køb i 1.1.0~~ | **Løst (fase 2):** versionsspærre (426 før betaling) | – |
| 7 | Rigtig refusion har uventet form | Manglende clawback (spillervenligt) | Fase G punkt 7 og overvågning |
| 8 | Production-webhook deaktiveres efter aktivering | Events i perioden sendes aldrig (RevenueCat) | `deactivate` først (§8) |
| 9 | Ejeren ændrer Sandbox Testing Access til "Nobody"/allowlist | App Review får ikke Remove Ads | Tjek før indsendelse (14 §2) |
| 10 | En TestFlight-testers lokale gemmefil har sandbox-kontanter | Kun den enhed | Ingen overførsel mellem spillere findes |
