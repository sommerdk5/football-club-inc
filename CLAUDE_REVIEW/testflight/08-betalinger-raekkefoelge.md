# 08 · Betalinger: sikker rækkefølge fra sandbox til rigtige køb (D5/D6)

**Dato:** 2026-12-03 · **Gren:** `claude/payments-production-integrity` (PR #7) · **Erstatter:** låsen i `revenuecat-event-verification.md` ("ENABLE må ikke sættes før en rigtig refusion") og afklarer R11/R12 fra `01-build-konfiguration.md`, `04-go-no-go.md` §4 og `06-release-candidate-plan.md` §9 (D5, D6).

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
| E. Produktion klargøres, **køb stadig slukket** | Produktions-API + build B på TestFlight | Nej | Sandbox kan ikke kreditere produktion; ingen live-køb |
| F. **Aktivering** **[EJER, separat godkendelse]** | Produktions-API + RevenueCat | Ja, fra nu | Live-køb slået til |
| G. Kontrolleret verifikation | App Store-build, ejerens eget Apple-ID | Ja, ét lille køb | Rigtigt køb og rigtig refusion bekræftet |

---

## 1. R12: konflikten og løsningen

**Konflikten:** `revenuecat-event-verification.md` sagde, at `ENABLE_APPLE_PRODUCTION_PURCHASES` ikke må sættes til `true`, før en rigtig refusion er set. Samtidig skal flaget være `true`, før en produktionsdomæne-build (B) går til TestFlight, ellers kan sandbox-køb kreditere produktions-DB'en (R2).

**Hvorfor låsen ikke kan opfyldes:** TestFlight bruger **altid** Apple sandbox. Det er Apples design, også for build B. Apple godkender ikke sandbox-refusioner på en måde, der giver en `CANCELLATION` fra RevenueCat (`02` §8.0). En rigtig refusion kræver et rigtigt køb, og rigtige køb kræver aktivering. Låsen kunne derfor aldrig opfyldes før lancering.

**Løsningen: to separate kontakter.** Koden har allerede to (`shop.ts`: `sandboxCreditsAccepted()` læser kun flaget; `appleProductionPurchaseGateConfigured()` kræver flaget **og** `REVENUECAT_PRODUCTION_WEBHOOK_SECRET`):

| Konfiguration på produktions-API | `sandboxCreditsAccepted` | `appleProductionPurchasesEnabled` | Betydning |
|---|---|---|---|
| Flag unset, ingen produktionshemmelighed (i dag efter deploy) | `true` | `false` | Sandbox **krediterer** produktion (R2). Må ikke bruges med build B |
| **Flag `true`, ingen produktionshemmelighed** (fase E) | `false` | `false` | Sandbox krediterer ikke. Ingen App Store-build kan købe (`apple_read_only`). **Sikker hviletilstand** |
| Flag `true` + produktionshemmelighed + RevenueCat Production-webhook (fase F) | `false` | `true` | Live-køb slået til |

Testet: `api-server/tests/shopSessionDomains.integration.ts`, testen "R12 step 1" (flag uden hemmelighed: `/status` som i rækken, sandbox-køb ignoreres, produktions-event afvises 401). På staging afprøves samme tilstand i `02` §8.6.

**Ny regel (erstatter låsen):**
1. Flaget sættes til `true` **uden** produktionshemmelighed, **før** build B går til TestFlight (fase E). Det er et sikkerhedstrin, ikke en aktivering.
2. Aktivering (fase F) sker efter Gate 3 på evidensen fra fase A–C. Den kræver ikke en bekræftet rigtig refusion.
3. Den rigtige refusion verificeres **efter** aktivering med ét lille køb, som ejeren selv laver (fase G).
4. Indtil da er en fejl spillervenlig. En ægte refusion med uventet `cancel_reason` giver en manglende clawback (log `cancellation_not_refund`), aldrig et forkert fradrag.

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
| Sandbox krediterer ikke produktion | **Ja**, staging med flaget (`02` §8.6) + produktion i fase E | – |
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
| B11 | **Gate-test på staging:** flag `true` uden produktionshemmelighed, køb Small, sæt flaget tilbage | `ignored`, ingen kredit; `sandbox_event_on_production_server` i loggen | 8.6 |

## 5. Fase C: evidens (RevenueCat sandbox-log)

**[EJER]** kopierer felterne fra RevenueCat-dashboardet (kun læsning) og redigerer dem som i `03` §5.3. **[DRIFT]** supplerer fra staging-DB og staging-log. Ingen `Authorization`-header, ingen rå `app_user_id`.

Pr. rigtigt sandbox-event (køb af alle seks produkter):
- `type` (forventet `NON_RENEWING_PURCHASE`; `INITIAL_PURCHASE` accepteres også), `environment: SANDBOX`, `store: APP_STORE`, `app_id: app70ace5ecfe`, `product_id`.
- At `app_user_id` er lig med wallet-id'et (bekræftes uden at dele det: "ja/nej").
- `id` (første 8 tegn), `transaction_id` (hash, `03` §5.1), `purchased_at_ms`, `event_timestamp_ms`.
- Staging-svar (200 og `ignored:false` for første levering).

Fra staging-loggen: antal og årsager for `ignored`, `503` (`wallet_missing`, `refund_event_before_purchase`), `cancellation_not_refund`, `refund_abuse_flag`, `sandbox_event_on_production_server`.

Fra fase B: skærmbilleder af kassen før/efter B3, B5 og B6 og et DB-udtræk af `club_empire_shop_adjustments` for testwallet'en (uden `app_user_id`).

Svar på spørgsmål 1, 2, 5, 6 og 7 i `revenuecat-event-verification.md` ("Kræver ejerens sandbox-log"). Spørgsmål 3, 4 og 8 besvares først i fase G.

## 6. Fase D: go/no-go

**Gate 2 (build A godkendt):** `04` §2. Blokerende for betalinger: A1–A4 og B1–B11 grønne, ingen dobbeltkreditering, ingen kasse under 0, ingen `refund_abuse_flag` uden for B10.

**Gate 3 (build B og produktions-API) [EJER]:** alle punkter skal være opfyldt:
1. Fase C-evidensen foreligger, og købs-eventene matcher koden.
2. R11-rettelsen er med i build B (denne gren, efter `238e840`), og build B har `EXPO_PUBLIC_DOMAIN=club-empire.replit.app` **præcis**. Kun det værtsnavn overtager v1-sessionen (`LEGACY_SHOP_SESSION_ORIGINS`). Skal produktion have et andet domæne, skal koden ændres først.
3. Produktions-DB-migrationen er planlagt efter `docs/payments-migration-runbook.md`.
4. Ejeren har taget stilling til App Review: Apples reviewere køber i sandbox. Med flaget `true` krediteres deres køb ikke (`06` F-01). Det er en åben beslutning og ikke løst her.
5. App Store-blokkere (`04` §4 punkt 6) er løst.

## 7. Fase E: produktion klargøres, køb stadig slukket

1. **[EJER]** Godkend deploy af PR #7 til produktions-API'et og kør migrationen (`payments-migration-runbook.md`). Rør ikke `REVENUECAT_PRODUCTION_WEBHOOK_SECRET`.
2. **[EJER]** Sæt `ENABLE_APPLE_PRODUCTION_PURCHASES=true` på produktion **uden** produktionshemmeligheden. Genstart.
3. **[DRIFT]** `GET https://club-empire.replit.app/api/shop/status` → `schemaReady:true`, `webhookConfigured:true`, `sandboxCreditsAccepted:false`, `appleProductionPurchasesEnabled:false`. Ellers stop.
4. **[EJER]** Byg build B (`EXPO_PUBLIC_DOMAIN=club-empire.replit.app`) og distribuér den kun til interne testere.
5. **[TESTER]** Røgtest på TestFlight:
   - **R11 på en opgraderingsenhed:** en enhed med 1.1.0 (gerne en, der også har kørt build A). Notér, om Remove Ads var ejet. Opdatér til B, og åbn shoppen. Forventet: Remove Ads stadig ejet **uden** Restore. **[DRIFT]** ser i produktionsloggen ingen `POST /api/shop/session` i testvinduet fra den enhed (kør testen i et roligt tidsrum).
   - **Fresh install** af B: præcis én `POST /api/shop/session`, når shoppen åbnes, og ingen før.
   - **Højst ét** sandbox-køb (Small), hvis ejeren tillader det, og build B har `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX=true` (ellers er shoppen `disabled` på TestFlight, hvilket også er sikkert): Apple-arket viser `[Environment: Sandbox]`. Købet krediteres **ikke** (produktion: `ignored`; eller staging: `503 wallet_missing`, hvis sandbox-webhooken peger på staging). Appen viser "pending verification". Det er forventet.
6. **[TESTER]** Opdatér tjeklisten på `claude/testflight-plan` med de nye forventninger i §9 nedenfor.

## 8. Fase F: aktivering **[EJER, separat godkendelse]**

Kræver ejerens udtrykkelige godkendelse af live-køb, adskilt fra Gate 3.

**Vigtigt:** Aktivering slår live-køb til i **alle** App Store-builds med locked-quote-klienten, også en ældre live-build (1.1.0 læser `appleProductionPurchasesEnabled`). 1.1.0 har ingen ShopSync og kan ikke anvende clawbacks, før spilleren opdaterer. Anbefaling: aktivér lige før 1.2.0 frigives ("Manually release this version" i App Store Connect: godkendt → aktivér → frigiv).

1. **[EJER]** RevenueCat: opret en **Production**-webhook til `https://club-empire.replit.app/api/shop/webhook/revenuecat` (eller `/production`, som besluttet), app `app70ace5ecfe`, events `initial_purchase`, `non_renewing_purchase`, `cancellation`, `refund_reversed`. Ingen Test Store. Ny, unik hemmelighed.
2. **[EJER]** Sæt `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` på produktions-API'et (aldrig i chat, aldrig den samme som sandbox). Genstart.
3. **[DRIFT]** `/shop/status` → `appleProductionPurchasesEnabled:true`, `sandboxCreditsAccepted:false`.
4. **[EJER]** RevenueCat "Send test event" til Production-webhooken → `{"received":true,"test":true}`.

**Tilbagerulning:** fjern `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` (flaget forbliver `true`). Shoppen går tilbage til `apple_read_only`. Køb, der allerede er undervejs, får 401/503, og RevenueCat prøver kun igen et begrænset antal gange. Slå derfor hemmeligheden til igen inden for få timer, eller find køb via support-opslaget i `revenuecat-event-verification.md` §"Identitet og gendannelse".

## 9. Fase G: kontrolleret verifikation af rigtige køb og refusioner **[EJER]**

Kun ejerens eget Apple-ID på en App Store-installation (ikke TestFlight). Mindste pakke.

1. **Køb:** Køb Small Investment (9 DKK). Forventet: kredit én gang. RevenueCat: `NON_RENEWING_PURCHASE`, `environment: PRODUCTION`. Produktions-DB: én transaktion. Log: intet `ignored`.
2. **(Valgfrit) Remove Ads:** køb og kontrollér, at Restore på en anden enhed virker.
3. **Brug kreditten delvist** (notér kassen).
4. **Refusion:** anmod om refusion af Small via reportaproblem.apple.com. Vent på Apples afgørelse (typisk op til 48 timer).
5. **Kontrollér i RevenueCats log:** `CANCELLATION`, `cancel_reason` (forventet `CUSTOMER_SUPPORT`), samme `transaction_id` som købet, `app_user_id` = wallet. Svar på spørgsmål 3, 4 og 8 i `revenuecat-event-verification.md`.
6. **Kontrollér appen:** clawback = `min(beløb, positiv kasse)`, én gang. Ingen `refund_abuse_flag` (kun 1 refusion).
7. **Hvis `cancel_reason` ikke er `CUSTOMER_SUPPORT`, eller `transaction_id`/`app_user_id` afviger:** loggen viser `cancellation_not_refund`, eller refusionen bliver liggende som `refund_event_before_purchase`. Ingen spiller rammes forkert. Køb behøver **ikke** slås fra. Stop, og bestil en kodeændring (filter/identitet) hos betalingsteamet.
8. **`REFUND_REVERSED`** kan ejeren ikke udløse. Den forbliver verificeret af dokumentation og syntetiske tests, indtil en rigtig event ses.
9. **Overvågning de første 30 dage:** søg dagligt i produktionsloggen efter `cancellation_not_refund`, `refund_event_before_purchase`, `wallet_missing`, `mismatch`, `sandbox_event_on_production_server` og `refund_abuse_flag`. Option C er kun en alarm. Spærring (option B/A) kræver en ny ejerbeslutning.

---

## 10. R11 (D5): hvad der er rettet, og hvad testplanen skal forvente

**Rettelse i `game/shopSessionCore.ts`:**
- Kun produktions-origin (`club-empire.replit.app`) overtager v1-sessionen fra 1.1.0. Staging/dev starter altid deres egen wallet og sender aldrig v1-tokenet.
- v1-nøglen ændres og slettes aldrig. Produktion tjekker den ved hver indlæsning.
- En manager rører kun sit eget domænes sessioner. 401-pensionering gælder kun det aktuelle domæne.
- Stores skrevet af `238e840` (v1 lagt under staging) repareres automatisk.
- Ødelagt lager: kopi gemmes før udskiftning; en store fra en nyere build overskrives aldrig.

**Testet (syntetisk, isoleret Postgres):** fresh install prod/staging; 1.1.0 → prod; 1.1.0 → A → B (original wallet og kredit bevaret, Remove Ads på serveren bevaret); prod → staging → prod; staging → prod → staging; `238e840`-reparation; geninstallation; 401 pr. domæne; ødelagte nøgler; nedgradering til 1.1.0 og tilbage.

**Nye forventninger til `02`/`04` på `claude/testflight-plan`:**
- `02` 1.8: Build A **overtager ikke** v1-sessionen. Når shoppen åbnes, oprettes én ny staging-wallet. Staging-loggen viser **ingen** 401 for U's gamle token, fordi det aldrig sendes.
- `02` 9.8: ShopSync på A sender ingen forespørgsel med en session (der er ingen staging-session endnu). Ingen 401, intet oprettet.
- `02` 12.1: Ingen R11-konsekvens. U kan senere bruges med build B, og produktions-wallet'en bevares.
- `04` §2.3, første punkt, og §4 punkt 7: R11 er løst i koden. Tilbage står kun kravet i §6 Gate 3 punkt 2 (build B's domæne).
- `04` §4 punkt 8 og `06` D6: løst af §1 her (to kontakter; refusion verificeres i fase G).
- `06` D5: løst i koden (valgmulighed "begræns adoption til produktions-origin").

## 11. Restrisici

| # | Risiko | Konsekvens | Afbødning |
|---|---|---|---|
| 1 | Build B bygges med et andet produktionsdomæne end `club-empire.replit.app` | Opgraderede spillere får en ny wallet; ikke-hentede kreditter på den gamle skal findes via support | Gate 3 punkt 2. Tilføj domænet i `LEGACY_SHOP_SESSION_ORIGINS` før build |
| 2 | 1.1.0's indbyggede `EXPO_PUBLIC_DOMAIN` er ikke bekræftet (`docs/testflight-1.0.1.md`) | Var det ikke produktion, findes v1-wallet'en ikke i produktions-DB; produktion pensionerer den ved 401 og opretter én ny (intet tab) | **[EJER]** bekræft fx via Appens anonymitetsrapport på en 1.1.0-enhed |
| 3 | Remove Ads på en anden wallet end den aktuelle (geninstallation, nedgradering) | Reklamefrihed gendannes via Restore; server-side sponsorbonus for ad-free svarer 403 på den nye wallet | Kendt begrænsning; forslag om "link wallet"-endpoint (ikke implementeret) |
| 4 | Geninstallation lige efter et køb, før kreditten er hentet | Kreditten ligger på den gamle wallet | Support-opslag på `transaction_id` (kun læsning) og manuel kompensation |
| 5 | App Review køber i sandbox mod produktion med flaget `true` | Reviewerens køb krediteres ikke; mulig afvisning | Åben ejerbeslutning (`06` F-01) før indsendelse |
| 6 | Aktivering åbner live-køb i en ældre live-build | Køb uden ShopSync-clawback, indtil spilleren opdaterer | Aktivér lige før frigivelse af 1.2.0 (fase F) |
| 7 | Rigtig refusion har uventet form | Manglende clawback (spillervenligt) | Fase G punkt 7 og overvågning |
