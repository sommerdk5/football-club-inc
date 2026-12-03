# Refusioner og tilbageførte refusioner – tilstandsmaskine

**Dato:** 2026-12-03 · **Gælder:** kontantpakker (consumables) og Remove Ads.
**Kode:** `artifacts/api-server/src/routes/shop.ts` (`reconcileRefundState`, `/shop/adjustments`), `artifacts/club-empire/game/shopCredit.ts`, `game/shopSyncCore.ts`, `components/ShopSync.tsx`.
**Tabel:** `club_empire_shop_adjustments` (se `lib/db/migrations/0001_shop_refund_adjustments.up.sql`).

## 1. Antagelser om RevenueCat (kilder)

Netværket i dette arbejdsmiljø kunne ikke nå revenuecat.com. Antagelserne bygger derfor på RevenueCats dokumentation, som jeg kender den. De **skal bekræftes** i RevenueCat-dashboardets event-log for sandbox, før produktionen åbnes:

- RevenueCat, *Event Types and Fields*: <https://www.revenuecat.com/docs/integrations/webhooks/event-types-and-fields>
  - `CANCELLATION`: sendes også for køb, der ikke er abonnementer, når de *"canceled or refunded"*. Kun `cancel_reason = CUSTOMER_SUPPORT` betyder refusion. Andre eller manglende årsager ignoreres og logges (`cancellation_not_refund`), se `revenueCatCancellationIsRefund` og [revenuecat-event-verification.md](revenuecat-event-verification.md).
  - `REFUND_REVERSED`: Apple har tilbageført en refusion, den tidligere har givet (App Store Server Notification `REFUND_REVERSED`, kun App Store). Købet er **genindsat**.
  - `NON_RENEWING_PURCHASE` / `INITIAL_PURCHASE`: køb. Remove Ads (non-consumable) forventes som `NON_RENEWING_PURCHASE`.
  - `event_timestamp_ms` bruges til rækkefølge. `id` er unik pr. event, og samme event kan leveres flere gange.
- Apple, *App Store Server Notifications – notificationType*: <https://developer.apple.com/documentation/appstoreservernotifications/notificationtype> (`REFUND`, `REFUND_REVERSED`).
- RevenueCat, *Webhooks* (gentagelser ved fejl og ingen garanteret rækkefølge): <https://www.revenuecat.com/docs/integrations/webhooks>

Hele mappingen ligger i **én konstant**: `REVENUECAT_REFUND_STATE_BY_EVENT_TYPE` i `shop.ts` (`CANCELLATION → refunded`, `REFUND_REVERSED → reinstated`). Viser loggen andre eventtyper, er det det eneste sted, der skal ændres.

## 2. Tilstande pr. transaktion

Butikstilstanden afledes altid af **hele event-loggen** (`club_empire_shop_webhook_events`): Den seneste refusionsrelaterede event efter `event_timestamp_ms` (ved lighed `received_at`, derefter `event_id`) afgør, om købet er `refunded` eller `active`. Derfor giver levering i vilkårlig rækkefølge og gentagelser samme slutresultat.

Klienttilstanden er, om kreditten er **claimed** (`acknowledged_at` sat via `/shop/credits/ack`).

| Butik \ klient | Ikke claimed | Claimed |
|---|---|---|
| active | Kreditten vises i `/shop/credits` | Intet at gøre |
| refunded | Kreditten tilbageholdes, quoten annulleres | Præcis én **åben clawback** |

Efter hver event, hver kredit-ack og hver adjustment-ack kører `reconcileRefundState` under transaktionens advisory lock. Den flytter ledgeren mod målet:

```
claimed + refunded:
  ingen åben clawback            -> opret clawback(cycle n+1, requested = kreditbeløb)
  åben clawback trukket tilbage   -> genaktivér den (samme id)
claimed + active:
  åben clawback, ikke anvendt     -> træk den tilbage (withdrawn_at); vises ikke længere
  åben clawback, anvendt (X)      -> opret restore(cycle n, beløb = X); X = 0 afsluttes straks
```

- **Clawback:** Klienten trækker `min(beløb, heltal af positiv saldo)` fra. Saldoen kommer aldrig under 0, og en saldo, der allerede er negativ, røres ikke. Den gemmer `refund_<id>=<fratrukket>` i `shopReceiptIds` og acker med det **faktisk fratrukne** beløb. Serveren gemmer `min(rapporteret, requested)`.
- **Restore:** Giver præcis det gemte `applied_amount` tilbage, aldrig mere. Klienten gemmer `restore_<id>`. Restore kan ikke trækkes tilbage. En ny refusion starter en ny cyklus.
- **Én åben clawback pr. transaktion.** Hver cyklus har sine egne id'er, `(transaction_id, kind, cycle)` er unik, og id'et er deterministisk (`sha256(kind:cycle:transaction)`).

## 3. Kanttilfælde

| Situation | Resultat |
|---|---|
| Gentaget webhook (samme `id`) | Event-insert er `ON CONFLICT DO NOTHING` → `ignored: true`. Ingen ny ledger-række. |
| Parallelle webhooks | Advisory lock pr. `transaction_id` serialiserer dem. Resultatet afhænger kun af event-mængden. |
| Refusion → genindsættelse → refusion | Cyklus 1: clawback + restore. Cyklus 2: ny clawback. Netto trækkes ét kreditbeløb (clampet). |
| Genindsættelse leveres før refusionen | Senest efter tidsstempel vinder → `active` → ingen clawback. |
| Refusion leveres før købet | Eventen gemmes (200, ingen retry). Købet registreres, når det kommer, og kreditten tilbageholdes straks. En senere `REFUND_REVERSED` frigiver kreditten. |
| Kredit hentet og gemt, refusion lander før ack | Ack accepteres, og reconcile opretter clawback. |
| Clawback trukket tilbage, men klienten havde allerede anvendt den | Ack registreres alligevel, og reconcile opretter en restore af det rapporterede beløb. |
| Fuldt brugt (fratrukket 0) | Restore = 0 afsluttes uden klienten, så der gives intet "gratis". |
| Remove Ads | Senest verificerede event **for køberen** (`purchaser_key` = miljø + `original_transaction_id`, se `payments-app-review-and-activation.md` §2): refusion → `adFreeRevoked: true` (appen slår remembered ad-free fra). Køb/genindsættelse → `adFreeEntitled: true`, og appen genaktiverer kun det, som serveren selv har slået fra. Signalet gælder den wallet, der **nu** ejer købet (flyttes kun af verificerede `TRANSFER`-events), og refusionen følger køberen uanset hvilken wallet RevenueCat sender den til. |

## 4. Klientens synkronisering

`components/ShopSync.tsx` (monteret i `app/_layout.tsx`) kører credits + adjustments + ad-free-signal i disse tilfælde:

- ved appstart, når spillet er klar
- når appen bliver aktiv
- hvert ca. 12. minut (±3 min jitter, fordobling ved fejl op til 60 min, mindst 30 s mellem kørsler)
- når shoppen åbnes (`CashShop.tsx`)

Den kører kun, hvis der allerede findes en shop-session, så der oprettes aldrig en wallet. Kørsler er single-flight. Fejl og offline-tilstand ignoreres stille (`console.warn` kun i dev), og alt forbliver på serveren, indtil næste kørsel lykkes. Spillet afhænger aldrig af den.

## 5. Shop-session pr. API-domæne (staging/produktion)

**Kode:** `game/shopSessionCore.ts` (testet af `game/shopSession.check.ts`, overgangsmatrix M1–M12, og af `api-server/tests/shopSessionDomains.integration.ts` mod to rigtige API-servere med hver sin isolerede database), koblet ind i `components/shopApi.ts`, `CashShop.tsx`, `SponsorMessage.tsx` og `ShopSync.tsx`.

**Identitet:** En shop-session er `{ appUserId, token }`. `appUserId` er både serverens wallet-id og RevenueCats App User ID. Alle betalte køb, AdMob-belønninger og refusionsjusteringer hører derfor til den wallet **i netop den servers database**. Token beviser kun ejerskab.

**Problemet:** Tidligere lå én session i `club-empire/shop/session/v1` uden oplysning om domæne. Havde en enhed kørt et staging-build, sendte et produktions-build staging-sessionen og fik 401 for altid, og omvendt. Sessionen blev aldrig udskiftet.

**Løsningen:**
- Sessioner gemmes **pr. API-origin** (`EXPO_PUBLIC_DOMAIN`, normaliseret) i `club-empire/shop/sessions/v2`. Hvert domæne har sin egen `current` og en liste `retired`.
- Den gamle v1-session (builds til og med 1.1.0) er en **produktions**-wallet. Den overtages **kun** af produktions-origin (`LEGACY_SHOP_SESSION_ORIGINS = ['club-empire.replit.app']` i `shopSessionCore.ts`), uanset hvilket build der kører først. Staging/dev starter altid deres egen session og sender aldrig v1-tokenet (R11 løst). v1-nøglen ændres og slettes aldrig.
- Produktion tjekker v1-nøglen ved **hver** indlæsning: findes sessionen ikke i produktionens indgang, bliver den `current` (hvis der ingen er) eller lagt i `retired` (synkroniseres stadig). Det dækker en ødelagt v2-store, en nedgradering til 1.1.0 (som skriver en ny v1-session) og stores fra `238e840`.
- **Reparation af `238e840`-stores:** Har `238e840` lagt v1-sessionen under staging, fjerner den nye kode den fra staging-indgangen (kun den), og produktion overtager den igen. `legacyAdoptedBy` reserveres til produktion, så et `238e840`-build ikke kan overtage den senere.
- En manager ændrer kun **sin egen** origins indgang. 401-pensionering, oprettelse og reparation rører aldrig et andet domænes sessioner. v1-sessionen i `retired` er fastholdt og skubbes aldrig ud af loftet på 5.
- **Ødelagt lager:** En ulæselig v2-store kopieres til `club-empire/shop/sessions/v2/unreadable` (op til 3 kopier), før den erstattes. En store fra et **nyere** build (version > 2) overskrives aldrig; shoppen fejler lukket (`ShopSessionStoreTooNewError`). En ødelagt v1-nøgle ignoreres og efterlades urørt.
- **Hvis produktions-API'et flytter domæne:** Det nye værtsnavn skal tilføjes `LEGACY_SHOP_SESSION_ORIGINS` (og pege på samme database) **før** første build, der bruger det. Ellers overtages v1-sessionen ikke, og opgraderede spillere får en ny wallet (købene er ikke tabt på serveren, men skal findes via support, se `revenuecat-event-verification.md` §"Identitet og gendannelse").
- Svarer serveren **401** på en session, flyttes den til `retired`. Der oprettes **én** ny session, og kaldet prøves én gang til. Et nyt 401 sendes videre, så der kan ikke opstå en løkke. Andre fejl (5xx, offline og læsefejl i lageret) udskifter aldrig sessionen.
- `CashShop` bekræfter sessionen (`getVerifiedShopSession`, via `/shop/quotes/pending`), **før** RevenueCat konfigureres eller logges ind. Derfor er RevenueCats App User ID altid den wallet, som tilbuddet låses til. Midt i et køb skiftes sessionen aldrig.
- Oprettelse er serialiseret pr. domæne, så parallelle kald ikke kan lave to wallets og tabe den ene.

**Ingen forældreløse køb:** En session slettes aldrig. `ShopSync` synkroniserer både `current` og alle `retired`-sessioner (op til 5) for domænet:
- En retired wallet, der igen bliver genkendt (fx efter en midlertidigt fejlkonfigureret server), får stadig sine kreditter og justeringer hentet.
- En retired session, der stadig fejler, ignoreres.
- Remove Ads-signalet følger kun den aktuelle session i buildets eget store-miljø, fordi den svarer til RevenueCat-identiteten.
- Sandbox-events rører aldrig en wallet, der er bundet til `PRODUCTION` (heller ikke refusioner); se `payments-app-review-and-activation.md` §1.
- 401 i baggrundssynkroniseringen gør den aktuelle session retired, men opretter ikke en ny. Det sker først ved næste shop- eller sponsorhandling.

Svarer serveren 401, kender den ikke wallet'en. Køb til den wallet kan så ikke krediteres nogen steder, før serveren kender den igen. Den nye session gør det ikke værre, og den gamle bevares, til det sker.
