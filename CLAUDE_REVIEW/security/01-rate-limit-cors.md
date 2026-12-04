# Sikkerhed 01 – Rate limiting (klient-IP) og CORS

Branch: `claude/security-ratelimit-cors` (fra RC 1.2.0-commit `390eac2`). Ikke merget, ikke deployet.
RC 1.2.0 (`claude/release-candidate-1.2.0`) er uændret.

Markeringer: **Gennemført** = verificeret i kode eller ved kørt test i denne session. **Antagelse** = ikke
verificeret (typisk platformadfærd hos Replit/Google, som ikke kunne måles herfra). **Anbefaling** = forslag
til ejeren.

---

## 0. Kontekst (Gennemført, kodelæsning)

API'et (`artifacts/api-server`) har følgende ruter under `/api`:

| Rute | Auth | Rate limit (før og efter) | DB-arbejde |
|---|---|---|---|
| `GET /healthz` | ingen | nej | ingen (bruges af appen som tidskilde via `Date`-header) |
| `GET /shop/status` | ingen | **nej** | ~11 `SELECT … LIMIT 0` + købs-gate pr. kald |
| `POST /shop/session` | ingen | ja, 120 / 10 min | **INSERT** af wallet-række |
| `POST /shop/quotes`, `/quotes/verify`, `/quotes/cancel`, `/quotes/reset-attempt`, `/ads/nonce` | bearer-token | ja, 600 / 10 min (fælles) | token-opslag + INSERT/UPDATE |
| `GET /shop/quotes/pending`, `/shop/credits`, `/shop/adjustments`, `/shop/ads/status` | bearer-token | nej | token-opslag + læsning |
| `POST /shop/credits/ack`, `/shop/adjustments/ack`, `/shop/ads/ad-free-claim` | bearer-token | nej | token-opslag + skrivning |
| `GET /shop/webhook/admob` (SSV) | Google-signatur | nej (bevidst) | kun ved gyldig signatur |
| `POST /shop/webhook/revenuecat` og `/revenuecat/production` | delt hemmelighed (bearer) | nej (bevidst) | kun ved gyldig hemmelighed (se dog note i §3) |

Der findes ingen gemme-/cloud-save-ruter i API'et; spilstanden er lokal.

Klienter:
- iOS-appen (1.1.0 i App Store, 1.2.0 RC) kalder `https://$EXPO_PUBLIC_DOMAIN/api/...` med native `fetch`
  (`components/shopApi.ts`, `components/gameClock.ts`, `app/_layout.tsx`). Native fetch (NSURLSession) sender
  normalt ingen `Origin`-header (**Antagelse**, standardadfærd for React Native på iOS), og en native klient
  håndhæver under alle omstændigheder ikke CORS.
- RevenueCat og Google AdMob kalder webhooks server-til-server (ingen browser, ingen CORS).
- Produktions-"web" er kun landingssiden (`server/landing-only.js`), som ikke kalder API'et. Den ligger på samme
  domæne som `/api` (path-routing i `.replit-artifact/artifact.toml`), så selv et browserkald derfra ville være
  same-origin. `mockup-sandbox` kalder ikke API'et (grep: ingen `fetch`/`/api`).
- Ingen legitim browserklient har derfor brug for cross-origin adgang i produktion. Eneste mulige undtagelse er
  Expo-web i Replits dev-miljø, hvis det køres fra et andet (dev-)domæne – dette er ikke en understøttet
  platform (iOS-first) og kan i givet fald åbnes med `CORS_ALLOWED_ORIGINS` kun i development (**Antagelse**).

Deployment: `.replit` → `deploymentTarget = "autoscale"`. Trafik går gennem Replits edge/proxy (bygget på
Google Cloud) før den når Node-processen.

---

## 1. Fund (a): Rate limiteren kunne omgås og fejlede åbent

### Konkret risiko (Gennemført, kode + test)
- Nøglen var **første** værdi i `X-Forwarded-For` (`rate-limit.ts`, gammel `clientKey`). Den værdi skriver
  klienten selv; proxyer *tilføjer* til højre. Et script, der sender `X-Forwarded-For: <tilfældig IP>` pr.
  request, får en ny "spand" hver gang → grænsen virker ikke.
- Ved >50.000 nøgler sprang limiteren nye klienter over ("fail open"). Med spoofede nøgler fyldes tabellen på
  sekunder, hvorefter alle nye nøgler var ubegrænsede indtil vinduet (10 min) udløb.
- Kommentaren i koden beskrev bevidst valget (frygt for at samle mange spillere bag én proxy-IP).

### Angrebsscenarie
`for i in …; do curl -X POST -H "X-Forwarded-For: $RANDOM_IP" https://<api>/api/shop/session; done`
→ ubegrænset oprettelse af wallet-rækker. Med en wallet-token kan quotes og ad-nonces oprettes ubegrænset på
samme måde.

### Hvad angriberen opnår
- **DB-vækst og -belastning:** ubegrænsede INSERTs i `club_empire_shop_wallets`, quotes og ad-nonces
  (lagerplads, indeks, backup-størrelse).
- **Omkostning (Replit Autoscale):** flere requests → flere/længere aktive instanser og DB-compute. Skalerer
  lineært med angriberens trafik (**Antagelse**: Replits afregning pr. compute-tid/requests).
- **Tilgængelighed:** DB-forbindelsespuljen kan mættes, så rigtige spillere får fejl/timeouts i shoppen.
  Selve spillet er offline og påvirkes ikke.

### Hvad der IKKE er en risiko
- **Ingen køb, kreditter eller penge kan forfalskes:** kontant-kreditter kræver RevenueCat-webhook med hemmelighed;
  annoncebelønning kræver Google-signeret SSV. Rate limiting beskytter ikke disse – kryptografien gør.
- **Webhook-brute-force:** webhooks er bevidst aldrig rate-limited (før og efter). En hemmelighed med høj entropi
  kan ikke gættes over HTTP (**Antagelse**: ejeren har genereret lange tilfældige hemmeligheder). Omgåelse af
  limiteren ændrer intet her.
- Ingen persondata lækker; wallets er anonyme (`ce_<uuid>`).

### Sandsynlighed og alvor
- Sandsynlighed: **lav–middel** (kræver et bevidst script, men teknikken er triviel og velkendt).
- Konsekvens: omkostning og tilgængelighed for shoppen; ingen dataintegritet/køb.
- **Samlet alvor: Middel.**

### Implementeret løsning (Gennemført)
Filer: `artifacts/api-server/src/middlewares/rate-limit.ts`, `artifacts/api-server/src/app.ts`.
1. `app.set("trust proxy", createTrustProxy(...))`; limiteren bruger `req.ip`. Express går fra socket-adressen
   mod venstre gennem `X-Forwarded-For` og vælger den første **ikke-betroede** adresse. Betroet er:
   - de første `TRUST_PROXY_HOPS` adresser (standard **1** = socket-peeren, dvs. Replits proxy),
   - adresser i infrastruktur-intervaller, uanset position: loopback, private (10/8, 172.16/12, 192.168/16,
     fc00::/7), link-local, CGNAT 100.64/10 og Googles dokumenterede LB/health-check-intervaller
     35.191.0.0/16 og 130.211.0.0/22,
   - valgfrie ekstra CIDR'er i `TRUST_PROXY_CIDRS` (fx en målt edge-IP).
   Alt, klienten selv har skrevet, står til venstre for den adresse, edgen tilføjer, og nås derfor aldrig.
2. IPv6-klienter nøgles pr. **/64** (ellers kan én abonnent med et /64 rotere 2^64 adresser);
   `::ffff:a.b.c.d` normaliseres til IPv4.
3. **Fail-open fjernet:** Map'en holdes i rækkefølge efter vinduesstart. Ny nøgle → udløbne spande fjernes
   forfra (O(udløbne)), og hvis tabellen stadig er fuld, evictes den ældste. Hukommelsen er altid ≤ `maxKeys`
   (50.000) pr. limiter, og limiting er aktiv for nye klienter. Afvejning: under en massiv flod med ≥50.000
   *rigtige* forskellige IP'er/64'ere kan en ældre spand blive smidt ud tidligt (den klient får så et nyt vindue) –
   begrænset og acceptabelt.
4. Grænser/vinduer er **uændrede** (120 og 600 pr. 10 min; `SHOP_RATE_LIMIT_*` virker som før, `MAX=0` slår fra).
   `RATE_LIMIT_CLIENT_KEY=socket` findes stadig.
5. Én log-linje pr. proces (`"Client IP derivation"`) beskriver kædens *form* (antal entries, og om hver er
   `public`/`infrastructure`) – **aldrig adresser** – så konfigurationen kan verificeres på staging.

### Den vigtigste usikkerhed: hvor mange hop tilføjer Replit? (Antagelse)
- Google Cloud External Application Load Balancer dokumenterer, at den tilføjer to værdier:
  `X-Forwarded-For: <klient-leverede værdier>,<client-ip>,<load-balancer-ip>`
  (https://cloud.google.com/load-balancing/docs/https – "X-Forwarded-For header"; siden kunne **ikke** hentes
  fra denne session pga. netværksbegrænsning, citeret fra kendt dokumentation → **Antagelse**).
- Express' `trust proxy` (tal = antal betroede hop fra socket; funktion = egen afgørelse):
  https://expressjs.com/en/guide/behind-proxies.html (kunne ikke hentes; semantikken er verificeret lokalt mod
  Express 5.3.0/proxy-addr 2.0.8 med testene nedenfor → **Gennemført** for Express-delen).
- Generelle anbefalinger (tæl hop eller betro specifikke CIDR'er; brug aldrig første værdi):
  https://developer.mozilla.org/docs/Web/HTTP/Headers/X-Forwarded-For,
  https://github.com/express-rate-limit/express-rate-limit/wiki/Troubleshooting-Proxy-Issues.
- Replit dokumenterer ikke offentligt (fundet ved søgning) præcis hvilke hop der tilføjes for Autoscale.
  **Risiko ved forkert konfiguration:**
  - For **få** betroede hop (fx hvis en *offentlig* edge-IP står til højre for klienten): alle spillere deler
    én nøgle → 120 sessioner/10 min samlet → rigtige spillere får 429 i shoppen. **Dette er den farlige retning**
    og skal udelukkes på staging før produktion.
  - For **mange**: spoofing virker igen (= status quo før rettelsen).
- Hvis Googles format gælder, er `<load-balancer-ip>` en *offentlig* IP, der står til højre for klienten. Den
  dækkes **ikke** af infrastruktur-listen, og så skal `TRUST_PROXY_HOPS=2` eller
  `TRUST_PROXY_CIDRS=<edge-ip>/32` sættes. Staging-loggen viser det direkte: `forwardedFor` ender på
  `"public","public"` hvis der er en offentlig edge-IP efter klienten.

### Alternativer (Anbefaling – ikke valgt)
- Fast `trust proxy = N` uden infrastruktur-liste: enklere, men skrøbeligt hvis Replit ændrer antal interne hop.
- Delt limiter (Redis/Postgres) på tværs af Autoscale-instanser: mere præcis, men ny afhængighed/omkostning.
- Edge-WAF / Cloudflare foran: kræver DNS-ændringer – uden for scope.

---

## 2. Fund (b): CORS var helt åben (`app.use(cors())`)

### Konkret risiko (Gennemført, kode)
`Access-Control-Allow-Origin: *` på alle svar betød, at ethvert website kunne lade besøgendes browsere kalde
API'et og læse svarene.

### Angrebsscenarie
Et ondsindet website/annonce kører JavaScript i mange besøgendes browsere, som kalder `POST /api/shop/session`
og bruger de returnerede tokens til quotes/nonces – fra mange rigtige IP'er (distribueret, så per-IP-limiting
hjælper mindre).

### Hvad der IKKE er en risiko
- **Ingen CSRF/kontoovertagelse:** auth er bearer-token i app-lager, ikke cookies; en fremmed side kan ikke
  bruge en spillers wallet. `Access-Control-Allow-Credentials` blev aldrig sat.
- **Native app og webhooks påvirkes ikke** af CORS overhovedet (ingen browser).
- CORS er ikke adgangskontrol: "simple requests" (fx `POST` uden JSON-body) sendes af browseren uanset CORS,
  så den distribuerede wallet-oprettelse kan stadig *udløses* – blot ikke læses. Restriktionen reducerer altså
  kun værdien af angrebet (tokens kan ikke læses → ingen opfølgende quotes/nonces).

### Sandsynlighed og alvor
Sandsynlighed **lav**, konsekvens **lav** (samme omkostnings-/DB-klasse som (a), ingen data/køb).
**Samlet alvor: Lav.** Rettelsen er alligevel gratis og uden risiko for appen.

### Implementeret løsning (Gennemført)
Fil: `artifacts/api-server/src/middlewares/cors.ts` + `app.ts`.
- `CORS_ALLOWED_ORIGINS` = kommasepareret liste af præcise origins (`https://host[:port]`). Standard: **tom** →
  ingen browser-origin får `Access-Control-*`-headers.
- `*`, stier og ugyldige værdier ignoreres; lookalike-domæner matcher ikke (præcis sammenligning).
- Requests uden `Origin` (iOS-app, RevenueCat, AdMob, curl) behandles præcis som før – CORS afviser aldrig
  et request server-side.
- Tilladte origins: metoder `GET,POST`, headers `Content-Type, Authorization, X-Club-Empire-App-Version`,
  `max-age 600`, aldrig credentials.
- Preflight (`OPTIONS`) fra ikke-tilladt origin får intet `Access-Control-Allow-*` (falder igennem til JSON 404).

### Alternativer (Anbefaling – ikke valgt)
- Fjerne `cors`-pakken helt: samme effekt som tom allowlist, men uden mulighed for at åbne et dev-origin via env.

---

## 3. Sekundære observationer (ikke rettet – uden for scope)

- **`GET /shop/status` er ikke rate-limited** og laver ~11 DB-forespørgsler pr. kald → billig forstærkning af
  DB-belastning. Anbefaling: cache resultatet i fx 10–30 s eller læg en generøs limiter på.
- Øvrige token-beskyttede GET/ack-ruter er ikke limited; hver laver et token-opslag (indekseret). Lav prioritet.
- Hvis `REVENUECAT_WEBHOOK_SECRET` **ikke** er sat, slår sandbox-webhooken hemmeligheden op i DB pr. request
  (uautentificeret, ubegrænset). Anbefaling: sørg for at env-hemmeligheden altid er sat i staging og produktion.
- Rate limiting er per proces; Autoscale kan køre flere instanser, så den effektive grænse er N × grænsen.
- Body-grænse: `express.json()` standard 100 kB (verificeret af eksisterende test: 413). OK.
- Sikkerheds-headers sættes manuelt (nosniff, no-referrer, DENY, CSP `default-src 'none'`). HSTS sættes ikke af
  appen (**Antagelse**: Replits edge håndterer TLS/HTTPS). Lav prioritet.

---

## 4. Påvirkning af eksisterende app-versioner

| Version | Påvirkning |
|---|---|
| 1.1.0 (App Store) | Ingen ændring i request-format. CORS påvirker ikke native. Rate-grænser uændrede. Eneste risiko er forkert hop-konfiguration (alle spillere i én spand) → udelukkes på staging. |
| 1.2.0 RC (TestFlight Build A) | Samme som ovenfor. Ingen app-kode ændret; RC-branchen er urørt. |
| Webhooks (RevenueCat, AdMob) | Uændrede: ikke limited, ingen `Origin`, testet (401 ved forkert hemmelighed, 400 ved korrekt hemmelighed uden event). |

Ingen ændringer i spiløkonomi, annoncer, køb, save-format eller offline-kamp (`git diff 390eac2 -- artifacts/club-empire lib` er tom).

---

## 5. Test (Gennemført – kørt i denne session)

Nye DB-frie tests: `artifacts/api-server/tests/security.test.ts` (runner `tests/run-security-tests.mjs`,
`pnpm --filter @workspace/api-server run test:security`, wired ind som `api-security` i `scripts/run-checks.mjs`).
DATABASE_URL peger på en ikke-eksisterende vært, så ingen DB kan blive ramt.

Dækker: roterende spoofet XFF-præfiks giver 429 (ingen omgåelse); forskellige klienter bag proxyen har hver sin
spand; interne/Google-LB-hop springes over; hops/CIDR-konfiguration; IPv6 /64; 100.000 unikke nøgler → tabellen
forbliver præcis 50.000 og en ny klient limiteres stadig; log uden adresser; CORS uden Origin OK, fremmed origin
uden ACAO, allowlistet origin + preflight, lookalike afvist, ingen credentials; RevenueCat- (sandbox og
production) og AdMob-webhooks nås og limiteres aldrig.

Eksisterende `hardening.integration.ts` er opdateret (forventede før `ACAO: *` og fail-open; nu: ingen ACAO,
spoof-præfiks ignoreres, bounded eviction).

Resultater:
- `pnpm typecheck`: PASS.
- `test:security`: 7/7 tests PASS.
- `node scripts/run-checks.mjs --require-db` mod isoleret lokal Postgres 16 (port 5442, db `heliumdb`,
  syntetiske data, stoppet efter kørsel): **43 passed, 0 failed, 1 skipped** (skip = `capture-office-baseline`,
  by design). Shop-integration: 28/28. Økonomi-/annoncechecks (`adPolicy`, `adConsent`, `money`,
  `office-balance`, `league-budget`, `shopCredit`, `league-purchase`) PASS og deres kode er uændret.

---

## 6. Deploy-plan (Anbefaling – kræver ejerens godkendelse ved hvert trin)

**Trin 1 – staging (`fci-staging.replit.app`)**, kun efter ejerens OK:
1. Deploy branchen til staging. Sæt ingen nye env-variabler (standard: `TRUST_PROXY_HOPS=1`, tom CORS-liste).
2. Lav ét kald med en spoofet header, fx `curl -H 'X-Forwarded-For: 198.51.100.1' https://fci-staging.replit.app/api/healthz`.
3. Læs staging-loggen `"Client IP derivation"`:
   - Forventet godt udfald: `derivedIp: "public"`, `derivedIsSocket: false`, og den sidste `public`-entry i
     `forwardedFor` efterfølges kun af `infrastructure`.
   - Hvis `forwardedFor` ender med to `public` (klient + offentlig edge-IP): sæt `TRUST_PROXY_HOPS=2` (eller
     `TRUST_PROXY_CIDRS`) og gentag.
4. Black-box-test med midlertidigt lav grænse på staging: `SHOP_RATE_LIMIT_QUOTE_MAX=5`.
   a. Fra én maskine: 6+ `POST /api/shop/quotes` uden token med *forskellige* spoofede XFF → 401 ×5, derefter 429.
   b. Straks efter fra et **andet netværk** (fx iPhone på mobildata): `POST /api/shop/quotes` → 401, ikke 429.
      (Beviser at spillere ikke samles i én spand.)
   c. Fjern `SHOP_RATE_LIMIT_QUOTE_MAX` igen.
5. Kør TestFlight-build mod staging: opret shop-session, hent status, sandbox-køb → uændret adfærd.

**Trin 2 – produktion**, kun med ejerens eksplicitte godkendelse efter grønt staging-resultat, med samme
`TRUST_PROXY_*`-værdier som virkede på staging. Overvåg 429-rate og shop-fejl de første timer.

## 7. Rollback

- Hurtigst (uden kodeændring): sæt `SHOP_RATE_LIMIT_SESSION_MAX=0` og `SHOP_RATE_LIMIT_QUOTE_MAX=0`
  (slår limiteren fra) og redeploy – hvis spillere fejlagtigt får 429.
- Justér `TRUST_PROXY_HOPS`/`TRUST_PROXY_CIDRS` hvis klient-IP er forkert udledt.
- CORS: sæt `CORS_ALLOWED_ORIGINS` hvis en legitim browser-origin dukker op.
- Fuld rollback: redeploy forrige build (RC 1.2.0-commit `390eac2`) via Replits deployment-historik.
