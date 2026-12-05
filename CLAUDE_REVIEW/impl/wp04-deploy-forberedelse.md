# WP04 – deploy-forberedelse for sikkerhedsrettelsen (MASTER-del-A §2.5)

Dato: 5.12.2026. **Kun forberedelse.** Der er ikke deployet noget, ingen servere er kontaktet og ingen konfiguration uden for repoet er ændret (A-TEK-41, A-ARB-06).

## Hvad der skal deployes (A-TEK-40)

Commit `e8ef33d` (`claude/security-ratelimit-cors`), som allerede er indeholdt i `claude/next-integration`:
rate limiter med trusted-proxy-klient-IP, begrænset limiter (eviction i stedet for fail-open) og CORS-allowlist. Detaljer og testresultater: `CLAUDE_REVIEW/security/01-rate-limit-cors.md` §1–5.

Del A ændrer ikke api-server ud over dette (WP04 har ingen api-server-ændringer).

## Config-diff (server-miljø)

| Variabel | Før (RC 1.2.0, `390eac2`) | Efter (`e8ef33d`) | Handling ved deploy |
|---|---|---|---|
| `TRUST_PROXY_HOPS` | findes ikke | standard `1` (maks. 10) | Sæt ikke i første omgang. Justér efter staging-loggen (se runbook trin 3) |
| `TRUST_PROXY_CIDRS` | findes ikke | standard tom | Sæt ikke |
| `CORS_ALLOWED_ORIGINS` | findes ikke (CORS helt åben) | standard tom = ingen browser-origins | Sæt ikke. Native app og webhooks sender ingen `Origin` |
| `RATE_LIMIT_CLIENT_KEY` | findes | uændret | Ingen |
| `SHOP_RATE_LIMIT_*` | findes | uændrede grænser | Kun midlertidigt på staging (runbook trin 4) |
| `ENABLE_APPLE_PRODUCTION_PURCHASES`, `REVENUECAT_*`, `SANDBOX_TEST_ECONOMY` | uændret | uændret | **Rør ikke** (A-TEK-43: fem uafhængige spærrer for produktionskøb, `shop.ts:277-306`; miljøbinding `shop.ts:379-388`) |

Kode der er ændret: `artifacts/api-server/src/app.ts`, `src/middlewares/cors.ts` (ny), `src/middlewares/rate-limit.ts`, samt tests.

## Runbook (hvert trin kræver ejerens OK)

Kopi af den testede plan i `CLAUDE_REVIEW/security/01-rate-limit-cors.md` §6–7 med del A-rammerne tilføjet:

0. **Forudsætninger:** stagingbudget gælder til og med 31.12.2026 (A-TEK-42). Efter den dato kræves ny budgetgodkendelse (§15 nr. 4). `fci-staging` skal være den host, `eas.json` peger på.
1. **Staging-deploy** af `claude/next-integration` på det godkendte commit. Sæt ingen nye env-variabler.
2. Ét kald med spoofet header mod `/api/healthz` på staging.
3. Læs loggen `"Client IP derivation"`. Forventet: `derivedIp: "public"`, `derivedIsSocket: false`. Ender kæden med to `public`, sættes `TRUST_PROXY_HOPS=2` (eller `TRUST_PROXY_CIDRS`), og trin 2 gentages.
4. Black-box-test med midlertidigt `SHOP_RATE_LIMIT_QUOTE_MAX=5`: spoofede XFF fra én maskine giver 429 efter 5. Et andet netværk giver 401, ikke 429. Fjern variablen igen bagefter.
5. TestFlight-build mod staging: shop-session, status og sandbox-køb skal virke uændret (A-BEV-02).
6. **Særskilt ejergodkendelse**, derefter produktion med de samme `TRUST_PROXY_*`-værdier. Overvåg 429-raten og shop-fejl de første timer.

**Rollback:** `SHOP_RATE_LIMIT_SESSION_MAX=0` + `SHOP_RATE_LIMIT_QUOTE_MAX=0` (limiter fra), justér `TRUST_PROXY_*`, eller redeploy `390eac2` via Replits deployment-historik.

## Kill-switch-endpoint (A-TEK-25)

Endpointet er ikke bygget (se `kontrakter/wp04-killswitch-endpoint.md`). Når det er, følger det samme runbook: staging → ejergodkendelse → produktion. Indtil da bruger appen altid build-værdierne.

## Hvad der ikke er gjort

Ingen deploy, ingen staging-kald, ingen ændring i Replit-secrets/env, ingen App Store Connect-, RevenueCat- eller AdMob-handlinger.
