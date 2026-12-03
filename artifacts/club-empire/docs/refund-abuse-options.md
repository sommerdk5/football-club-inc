# Refusionsmisbrug: muligheder

**Dato:** 2026-12-03 · **Status:** **Mulighed C er implementeret** (ejerbeslutning, se nedenfor). Mulighed A og B er **ikke** implementeret.

## Ejerbeslutning og implementering (C)

> "Løsning C med en foreløbig tærskel på to refusioner inden for 90 dage. Ingen automatisk straf."

**Implementeret i `artifacts/api-server/src/routes/shop.ts`:**
- Konstanter: `REFUND_ABUSE_FLAG_THRESHOLD = 2` og `REFUND_ABUSE_WINDOW_DAYS = 90`.
- `evaluateRefundAbuse()` tæller ud fra den eksisterende ledger `club_empire_shop_adjustments`. Der er **intet nyt DB-skema og ingen migrering**.
- `reconcileRefundStateAndCheckAbuse()` kører tælleren, hver gang en refusion gør en clawback aktiv. Det sker i alle tre veje: refusions-webhook, `/shop/credits/ack` (refunderet før claim, men appen havde allerede leveret) og `/shop/adjustments/ack`.

**Hvad tælles:** antal forskellige transaktioner for **samme wallet** (`app_user_id`) med en clawback, der opfylder alle tre krav:
- den er oprettet inden for de sidste 90 dage
- den er ikke trukket tilbage (`withdrawn_at` er tom)
- den er ikke lukket af en restore i samme cyklus

**Hvad tælles ikke:**
- *Tilbageførte refusioner* (`REFUND_REVERSED`). Det er et bevidst valg: Apple har annulleret refusionen, og spilleren har betalt.
- *Refusioner før claim.* Kontanterne nåede aldrig spilleren, og der oprettes ingen clawback.
- `CANCELLATION` uden `cancel_reason = CUSTOMER_SUPPORT`. Den er ikke en refusion.

**Hvad sker ved ≥ 2:** én struktureret `warn`-loglinje med `alert: "refund_abuse_flag"`, `appUserId`, `refundCount`, `threshold`, `windowDays`, `transactionIds`, `requestedAmountTotal`, `appliedAmountTotal` og `unappliedClawbacks`. Den logges først, efter at DB-transaktionen er committet. **Ingen straf, ingen købsspærring og ingen ændring i klient, UI eller engine.** Clawbacken fungerer som før (clamp ved 0).

**Idempotens:** En gentaget webhook med samme event-id stoppes før tælleren. En ny event-id for en refusion, der allerede er åben, opretter ingen ny clawback og logger derfor ikke igen. Tælleren tæller transaktioner, ikke events. En ny refusion efter en tilbageførsel (ny cyklus) tæller igen og kan logge igen.

**Begrænsninger:**
- `original_app_user_id`/`aliases` gemmes ikke. Der tælles kun pr. wallet. En geninstallation giver en ny wallet og en ny tæller.
- Alarmen er en loglinje. Ejeren skal selv sætte en log-alarm op på `refund_abuse_flag` i hostingens log-værktøj.

**Tests:** `artifacts/api-server/tests/shop.integration.ts` dækker:
- én refusion → intet flag
- gentagne og parallelle refusions-webhooks → intet ekstra flag
- anden refusion → præcis ét flag med korrekte beløb
- købet er stadig muligt bagefter
- `REFUND_REVERSED` fjerner refusionen fra tællingen
- tredje refusion → nyt flag
- 90-dagesvinduet
- en anden wallet påvirkes ikke
- en ikke-refusions-`CANCELLATION` tæller ikke

---

*Nedenfor følger det oprindelige beslutningsoplæg (uændret).*

## Scenariet

1. Spilleren køber den største pakke (Empire) og får kontanterne.
2. Hun bruger alt på spillere og faciliteter med det samme. Saldoen er nu ca. 0.
3. Hun beder Apple om refusion.
4. Clawbacken (PR #7) trækker højst den positive saldo fra og stopper ved 0. Spillere og faciliteter bevares.

**Resultat:** Spilleren beholder hele fordelen gratis. Clamp ved 0 er bevidst valgt (ejerbeslutning). Det må aldrig blive en negativ saldo, der låser spillet. Clawbacken fjerner altså kun *ubrugte* penge.

### Rammer

- **Kontanter er klient-autoritative** (07-security, sammenfatning). En modificeret klient kan altid give sig selv penge. Værnene nedenfor rammer kun "ærlige, men opportunistiske" spillere.
- **Gældssikkerhedsnettet** (commit `d1b86d7`, *debt safety net*):
  - Offline-afregning trækker aldrig kassen under `min(0, kasse ved fraværets start)`.
  - Der findes en gratis redningsrekrut, når klubben sidder fast.
  - Aktivt spil kan stadig gå i minus.
- **03-game-economy F3 og F4:** Gæld kombineret med blokerede køb (`cash < 0` blokerer alle køb, `engine.ts:698`) kan blive et næsten permanent soft-lock. Recovery kan tage 1.180–5.900 casual-dage eller 277–1.292 Empire-pakker. Princippet er: **køb må aldrig være nødvendige.** Enhver løsning, der giver negativ saldo, genskaber præcis det problem.
- **F5:** Fra ca. time 20 er en pakke kun 3–6 minutters reel indtjening værd. Den økonomiske gevinst ved misbrug falder derfor hurtigt i løbet af spillet.

## Mulighed A – Afgrænset "refusionsgæld" (separat ledger), afdraget af fremtidig indtjening

Det resterende beløb, som clawbacken ikke kunne tage (`requested − applied`), registreres som en **separat refusionsgæld** i gemmefilen (fx `shopRefundDebt`). Den går *ikke* i `cash`. Gælden afdrages automatisk med en **lille, loftbelagt andel** af positiv indtjening, fx 10 % af positiv netto pr. tick. Offline-afregning, negativ netto og redningsrekrutten betaler aldrig af.

**Fordele**
- Kassen går aldrig under 0, så F3-soft-lock og debt safety net berøres ikke.
- Fair: Den, der refunderer, "betaler" over tid, mens spillet fortsætter.
- Deterministisk og idempotent (samme receipt-mekanisme). En senere `REFUND_REVERSED` kan nulstille restgælden præcist.
- Loftet kan tidsbegrænses, så gælden aldrig bliver permanent. Fx udløber den efter 7 dages aktivt spil, eller loftet er én pakkes værdi.

**Ulemper**
- Kræver en ny gemmefelt og ændring i `engine.ts`' indtjeningsflow. Det er økonomikode og kræver ejergodkendelse. Den skal også koordineres med PR'erne om economy/safety net.
- Skal vises i UI ("Refusion: 10 % af indtjening går til afdrag, X tilbage"), ellers føles det som en fejl.
- En modificeret klient kan stadig nulstille feltet. Det er dog samme tillidsniveau som i dag.

## Mulighed B – Midlertidig spærring af nye køb, indtil refusionen er udlignet

Serveren registrerer udestående refusion pr. wallet (`requested − applied` > 0). Nye **quotes** afvises (`POST /shop/quotes` → 409 med forklaring), indtil spilleren selv har "udlignet" eller en udløbsperiode er gået (fx 30 dage). Spillet selv påvirkes ikke.

**Fordele**
- Ingen ændring af økonomi eller gemmefil. Ren serverlogik i PR #7's ledger (`club_empire_shop_adjustments` har allerede `requested_amount` og `applied_amount`).
- Kan ikke skabe soft-lock. Det rammer kun yderligere køb.
- Gør gentaget misbrug (køb → brug → refundér → køb igen) uattraktivt.

**Ulemper**
- Henter ikke fordelen tilbage, men stopper kun gentagelser.
- Wallet er anonym. En geninstallation giver en ny wallet og omgår spærringen.
- App Review og kundeservice: Spærring af køb skal forklares tydeligt og må ikke se ud som en fejl.

## Mulighed C – Acceptér tabet, men flag svindel server-side efter N refusioner

Clamp ved 0 bevares som i dag. Serveren tæller refunderede, claimede køb pr. wallet (og evt. pr. RevenueCat `original_app_user_id`). Ved N ≥ 2 inden for 90 dage sættes et flag. Flaget giver strukturerede logs/alarmer til support og kan senere udløse B.

**Fordele**
- Ingen ændring i spil eller UI. Ingen risiko for soft-lock. Ingen App Review-risiko.
- Giver data om, hvor stort problemet faktisk er, før man indfører friktion.
- Billigt: en tæller og en log over ledgeren.

**Ulemper**
- Fordelen beholdes. Første misbrug er altid "gratis".
- Kræver, at nogen kigger på flaggene.

## Sammenligning

| | A: refusionsgæld | B: købsspærring | C: accept + flag |
|---|---|---|---|
| Henter fordel tilbage | Delvist, over tid | Nej | Nej |
| Risiko for soft-lock (F3) | Ingen, hvis loft og udløb overholdes | Ingen | Ingen |
| Påvirker debt safety net | Nej (separat felt) | Nej | Nej |
| Kræver economy/engine-ændring | Ja | Nej | Nej |
| Kræver UI | Ja | Ja (kort besked) | Nej |
| Omgås ved geninstallation | Ja (ny save) | Ja (ny wallet) | Delvist |
| Implementeringsomfang | Middel–stort | Lille | Meget lille |

## Anbefaling

**Start med C nu, og tilføj B som opfølgning. Udskyd A.**

Begrundelse:

1. Kontanter er klient-autoritative, og en pakke falder hurtigt i reel værdi (F5). Den direkte økonomiske skade pr. misbrug er derfor lille. Det vigtigste er at kunne se omfanget (C) og stoppe gentagelser (B).
2. Både B og C kan bygges alene på PR #7's adjustment-ledger (`requested_amount − applied_amount` er netop det "uindbragte" beløb). Ingen af dem rører `engine.ts`, `config.ts` eller gemmefilen. Ingen af dem kan genskabe F3-soft-locket eller kollidere med debt safety net.
3. A er den mest "retfærdige", men den eneste, der kræver en ændring i økonomien og en ny gemmefelt-semantik. Den bør først overvejes, hvis C's data viser et reelt problem, og i så fald med **loft og udløb**, så gælden aldrig bliver permanent.

**Ejerbeslutninger, der skal træffes:**
- tærsklen N og periodens længde (C)
- om købsspærring er acceptabel produktmæssigt og over for App Review, og hvor længe den varer (B)
- om A overhovedet ønskes
