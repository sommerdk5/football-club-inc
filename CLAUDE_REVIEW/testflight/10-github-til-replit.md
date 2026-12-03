# 10 – Fra GitHub til Replit: den godkendte RC-commit ind i Replit uden at røre produktionen

**Til:** ejeren. **Status:** vejledning. Der er ikke kørt noget i Replit. Der er ikke publiceret, bygget, uploadet, merget eller ændret konfiguration.
**Grundlag:** `.replit`, `.replitignore`, `replit.md`, `artifacts/*/.replit-artifact/artifact.toml`, `scripts/post-merge.sh`, `artifacts/club-empire/scripts/build.js`, `artifacts/club-empire/docs/testflight-1.0.1.md`, git-historikken for `origin/main` og RC-grenene (hentet 2026-12-03).

> **Kort version.** Kode går *altid* GitHub → Replit, aldrig omvendt. Build A laves fra et **separat staging-Repl**. Produktions-Repl'et røres først ved Gate 3. Først verificerer du den præcise SHA, så installerer du med `pnpm install --frozen-lockfile` og kører checks. Tryk **aldrig** på Publish/Republish i produktions-Repl'et før Gate 3. Hemmeligheder hører kun hjemme i Replit Secrets, aldrig i `.replit` eller git.

---

## 0. Hvad repoet fortæller om Replit-opsætningen

| Fund | Kilde | Betydning for dig |
|---|---|---|
| Deployment: `router = "application"`, `deploymentTarget = "autoscale"`, postBuild `pnpm store prune` | `.replit:3-10` | Én Publish deployer **både** API-serveren (`/api`) og landingssiden (`/`). |
| API-service: build `pnpm --filter @workspace/api-server run build`, run `node … dist/index.mjs`, health `/api/healthz` | `artifacts/api-server/.replit-artifact/artifact.toml` | Publish = ny produktions-API. **Ingen** DB-migration i build- eller run-trinnet. |
| Mobil-service: kun landingsside i produktion (`build:landing`/`serve:landing`) | `artifacts/club-empire/.replit-artifact/artifact.toml` | Den native app bygges ikke ved Publish. Det sker i Expo Launch. |
| **Expo Launch bygger fra det publicerede checkpoint** | `docs/testflight-1.0.1.md:11` | Build A kan **ikke** bygges fra produktions-Repl'et uden at publicere RC'en til produktion. Derfor skal build A laves i et staging-Repl (§2). |
| `[postMerge] path = "scripts/post-merge.sh"`: `pnpm install --frozen-lockfile` + `pnpm --filter db push` | `.replit:18-20`, `scripts/post-merge.sh` | Køres af Replit efter et merge (efter min viden: når Replit Agent fletter en opgave ind). Den kører `drizzle-kit push` mod **workspace'ets** `DATABASE_URL`. **Det er usikkert, om Replit også kører den ved `git pull`/merge i Git-panelet.** Antag derfor, at den kan køre, og tjek altid, at workspace-DB'en er udviklings-DB'en (§3.2). |
| `[userenv.shared]`: `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY`, `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX` · `[userenv.development]`: `EXPO_PUBLIC_REVENUECAT_TEST_API_KEY`, `REVENUECAT_PROJECT_ID`, `REVENUECAT_TEST_STORE_APP_ID` | `.replit:22-31` | Committed i git. Det er offentlige SDK-nøgler og ID'er. Test-nøglen er et kendt fund (07-security F2). **Tilføj aldrig flere værdier her** (§4). |
| Ingen `replit.nix`. Moduler: `nodejs-24`, `python-base-3.13`, `postgresql-16`, nix-kanal `stable-25_05` | `.replit:1, 33-34` | `pg_dump`/`psql` i Replit-shell'en er version 16 (relevant i 11). |
| Udviklings-DB hedder `heliumdb`. Produktions-DB'en er separat (omtalt som `neondb`). Skemaændringer når først produktion "ved den normale publish-proces" | `replit.md` (Run & Operate), `docs/production-payments-readiness.md:51`, `.agents/memory/payment-test-constraints.md` | Publish kan anvende skemaændringer på produktions-DB'en. Derfor skal migrationen (11) køres og verificeres **før** produktionen publiceres. |
| `scripts/build.js:59-75` vælger domænet i rækkefølgen `REPLIT_INTERNAL_APP_DOMAIN` → `REPLIT_DEV_DOMAIN` → `EXPO_PUBLIC_DOMAIN` | build.js | I Replit vinder Replits eget domæne over en manuelt sat `EXPO_PUBLIC_DOMAIN` (i hvert fald for web-eksporten). Hvordan Launch sætter domænet for den native build, står ikke i repoet. Den sikre antagelse er, at build A peger på **det Repl, den bygges fra**. |
| Ingen RC-gren ændrer `.replit`, `.replitignore`, `replit.md`, `artifact.toml`, `post-merge.sh` eller `app.json` | `git diff origin/main...origin/claude/<gren>` for #6, #9, #8, #10, #7, L1 UI, l1-qa-final, IC | Replit-filerne skal være **byte-identiske** med `main`, når RC'en er tjekket ud (§3.4). |
| Ingen `eas.json` i nogen commit i historikken | `git log --all -- '**/eas.json'` | Se 13 §4. |

---

## 1. Forudsætninger (før du åbner Replit)

1. **RC-SHA'en er godkendt** og står i `06-release-candidate-plan.md` §10 ("Endelig RC – commits og konfiguration"). Notér den fulde 40-tegns SHA, ikke kun 7 tegn.
2. **CI er grøn på præcis den SHA.** På din egen maskine:
   ```bash
   gh run list --repo sommerdk5/football-club-inc --commit <RC_SHA> --json conclusion,name,headSha
   # forventet: "conclusion":"success" for CI, headSha == <RC_SHA>
   ```
   Eller: GitHub → Actions → CI → kørslen for commit'en → grøn.
3. **Merge sker på GitHub, ikke i Replit.** RC-branchen (fx `release/1.2.0-rc1`) eller `main` efter merge skal ligge på GitHub, før Replit henter den.
4. **Skriv produktionens nuværende tilstand ned** (skrivebeskyttet, kan køres hvor som helst):
   ```bash
   date -u
   curl -s https://club-empire.replit.app/api/healthz
   curl -s https://club-empire.replit.app/api/shop/status
   curl -s -o /dev/null -w '%{http_code}\n' https://club-empire.replit.app/api/shop/ads/status
   # 401 = koden fra 72d8c66 (2026-12-02) eller nyere kører; 404 = ældre
   ```
   Notér også i produktions-Repl'et under **Deployments** det aktuelle deployment-tidspunkt og eventuelt ID. Det er din reference for, at produktionen er uændret (§5).

---

## 2. Hvilket Repl til hvad

| Formål | Repl | Hvornår | Publish? |
|---|---|---|---|
| **Build A** (staging-API + native build til TestFlight-test) | **Nyt staging-Repl** | Efter Gate 1 | Ja, men kun staging-Repl'ets eget domæne |
| Kontrol af RC'en i et Replit-miljø (valgfrit) | Staging-Repl'et | Efter Gate 1 | Nej |
| **Build B + produktions-API** | Det **eksisterende produktions-Repl** (`club-empire.replit.app`) | Først ved Gate 3, efter migrationen i 11 | Ja, ved Gate 3 |

**Hvorfor ikke bare en branch i produktions-Repl'et?** Launch bygger fra det *publicerede* checkpoint. For at bygge build A derfra skulle RC'en publiceres til produktion, og så kører produktions-API'et den nye kode før migrationen og før Gate 2. Et separat Repl undgår det, og det giver build A et staging-domæne helt naturligt (01 R1).

### 2.1 Opret staging-Repl'et (anbefalet: "Import from GitHub")

1. Replit → **Create Repl → Import from GitHub** → `sommerdk5/football-club-inc`. Navngiv det tydeligt, fx `fci-staging`.
   *Alternativ: Fork/Remix af produktions-Repl'et. Jeg ved ikke sikkert, om Replit i dag kopierer Secrets og databaseforbindelse ved fork af dit eget Repl. Hvis du forker, så gennemgå Secrets og DB-identiteten (punkt 3 og 4) ekstra grundigt. Import fra GitHub er det sikre valg, fordi intet følger med ud over koden.*
2. Brug **ikke** Replit Agent i staging-Repl'et under RC-arbejdet. Agenten committer selv og kan foreslå "Publish" eller ændre filer.
3. **Secrets (staging-Repl'et, Secrets-panelet):** kun staging-værdier, se 01 §4 og 13 §2. **Kopiér aldrig** produktionens `REVENUECAT_WEBHOOK_SECRET` eller `REVENUECAT_PRODUCTION_WEBHOOK_SECRET`.
4. **Database:** opret/tilknyt Replits database i staging-Repl'et. Kontrollér identiteten **før** første Publish (§3.2). Bemærk: Replit navngiver formentlig også staging-Repl'ets produktions-DB `neondb`. Navnet alene beviser derfor ikke isolation (det præciserer 03 §1.1). Sammenlign **værten** med produktions-DB'ens vært (§3.2).

---

## 3. Hent den præcise SHA ind i Repl'et (Shell)

Git-panelet i Replit kan pull'e og skifte branch, men så vidt jeg ved ikke tjekke en vilkårlig SHA ud. Brug derfor **Shell**-fanen. Kommandoerne gælder både staging-Repl'et (nu) og produktions-Repl'et (Gate 3).

### 3.1 Udgangspunkt og backup af den nuværende tilstand

```bash
cd ~/workspace 2>/dev/null || cd "$REPL_HOME"      # projektroden; tjek med: ls package.json .replit
git remote -v                                       # forventet: origin -> github.com/sommerdk5/football-club-inc
git status --short                                  # SKAL være tom. Er den ikke: STOP (se nedenfor)
git branch --show-current
git log -1 --format='%H %ad %s' --date=iso
git fetch origin --prune
git log --oneline origin/main..HEAD                 # commits i Replit, som IKKE er på GitHub
```

- **`git status` er ikke tom**, eller **`origin/main..HEAD` viser commits** (fx Replit Agent- eller "Published your App"-commits, der aldrig er pushet): stop. Gem dem først på GitHub i en separat branch, så intet går tabt:
  ```bash
  git switch -c replit/unpushed-$(date -u +%Y%m%d)
  git add -A && git commit -m "Replit workspace state before RC checkout"   # kun hvis status ikke var tom
  git push -u origin HEAD
  ```
  Gennemgå den branch på GitHub, før du fortsætter. Den må ikke indeholde hemmeligheder (§4).
- **Lav et backup-mærke af udgangspunktet** (det er din rollback, §6):
  ```bash
  PREV_SHA=$(git rev-parse HEAD); PREV_BRANCH=$(git branch --show-current)
  echo "$PREV_BRANCH $PREV_SHA" | tee ~/rc-rollback-point.txt    # uden for workspace, ikke i git
  git tag -a "replit-pre-rc-$(date -u +%Y%m%d-%H%M)" -m "Replit state before RC 1.2.0 checkout" "$PREV_SHA"
  git push origin --tags        # virker push ikke fra Shell: push via Git-panelet, eller notér bare SHA'en
  ```

### 3.2 Tjek database-identiteten i workspace'et (før noget kan køre `db push`)

```bash
psql "$DATABASE_URL" -Atc "select current_database(), coalesce(inet_server_addr()::text,'(socket)'), current_user"
# Workspace/udvikling: forventet current_database = heliumdb
```

Viser den **ikke** `heliumdb`, eller peger værten på produktions-DB'en: **STOP**. Så kan `post-merge.sh` (`drizzle-kit push`) og `pnpm test` skrive i den forkerte database. Ret ikke noget selv. Find ud af, hvorfor workspace'et har den URL.

### 3.3 Tjek SHA'en ud

```bash
RC_SHA=<fuld 40-tegns SHA fra 06 §10>
RC_BRANCH=<fx release/1.2.0-rc1>        # den branch på GitHub, der indeholder SHA'en
git fetch origin "$RC_BRANCH"
git cat-file -t "$RC_SHA"                                # forventet: commit
git merge-base --is-ancestor "$RC_SHA" "origin/$RC_BRANCH" && echo "OK: SHA er på branchen"
git switch -c "rc/1.2.0-$(date -u +%Y%m%d)" "$RC_SHA"    # lokal branch på præcis den SHA (undgå detached HEAD i Replits Git-panel)
test "$(git rev-parse HEAD)" = "$RC_SHA" && echo "OK: HEAD == RC_SHA" || echo "FEJL: forkert SHA"
git status --short                                       # tom
```

Brug **ikke** `git pull` på `main` som erstatning. Så får du det, der tilfældigvis ligger på `main` i øjeblikket, og ikke den godkendte SHA.

### 3.4 Replit-specifikke filer skal være uændrede

```bash
git diff --stat "$PREV_SHA" "$RC_SHA" -- .replit .replitignore replit.md \
  artifacts/api-server/.replit-artifact artifacts/club-empire/.replit-artifact \
  artifacts/mockup-sandbox/.replit-artifact scripts/post-merge.sh .agents/agent_assets_metadata.toml
# Forventet: TOMT output (ingen RC-gren ændrer dem). Kun .agents/memory/balance.md må afvige (fra #9/#10/L1).
git diff --stat "$PREV_SHA" "$RC_SHA" -- artifacts/club-empire/app.json
# Build A: kun "version" og "buildNumber" må afvige (ejerens commit, 13 §3). Alt andet: STOP.
```

Ændrer en senere rettelse (fx PR #7-rettelserne, der er i gang) en af disse filer, så skal ændringen gennemgås linje for linje, før du fortsætter.

---

## 4. Hemmeligheder: aldrig i git

- Hemmeligheder (`REVENUECAT_WEBHOOK_SECRET`, `REVENUECAT_PRODUCTION_WEBHOOK_SECRET`, database-URL'er, Expo-/Apple-tokens) skal **kun** ligge i Replit **Secrets** (workspace) eller i **Deployment-secrets**. De må ikke stå i `.replit`, `[userenv]`, `.env`, kode, commit-beskeder eller chat.
- `[userenv.*]` i `.replit` er committed og pushes til GitHub. Det er kun til ikke-hemmelige, offentlige værdier (som de eksisterende `appl_…`-SDK-nøgler).
- Kontrol før enhver push fra Replit (forventet: ingen træffere ud over de kendte offentlige nøgler i `.replit`):
  ```bash
  git grep -nIE 'postgres(ql)?://[^ ]*:[^ ]*@|REVENUECAT_(PRODUCTION_)?WEBHOOK_SECRET *=|BEGIN (RSA|EC|OPENSSH) PRIVATE KEY|sk_(live|test)_|whsec_' HEAD -- . ':!CLAUDE_REVIEW' ':!**/*.md'
  git diff --cached --stat     # gennemgå altid, hvad der er staged
  ```
- Dumps, `.ipa`-filer og eksportmapper må **aldrig** gemmes i workspace-mappen. Replit kan auto-committe dem, og `.replitignore` holder dem ikke ude af git. Brug `/tmp` eller din egen maskine.

---

## 5. Installation og checks i Repl'et

```bash
node -v; pnpm -v                         # pnpm 10.26.1 (package.json "packageManager"); Node 24 i Replit, CI bruger 22
pnpm install --frozen-lockfile           # fejler, hvis lockfile og package.json ikke passer: STOP, ret ikke lockfilen i Replit
pnpm run typecheck                       # forventet: PASS (alle pakker)
pnpm run test:checks                     # forventet: 36 PASS, 0 FAIL, 1 SKIP (06 §2.2; tallet kan ændre sig med L1-/PR #7-rettelserne)
# Kun hvis §3.2 viste heliumdb:
pnpm test --require-db                   # forventet: alt PASS inkl. shop-integration (testene nægter andre DB-navne end heliumdb)
pnpm run check:migrations                # opretter/sletter migcheck_*-DB'er ved siden af DATABASE_URL; kræver CREATEDB-ret.
                                         # Fejler den på rettigheder i Replit: accepter CI-resultatet for samme SHA i stedet.
( cd artifacts/club-empire && npx expo export --platform ios --output-dir /tmp/rc-ios-export )   # forventet: PASS; output uden for repoet
git status --short                       # SKAL stadig være tom (ingen genererede filer i git)
```

Derefter kan du trykke **Run** for at se dev-previewet. Det rører ikke deployment'en.

**Produktionen er uændret, så længe du ikke trykker Publish/Republish/Redeploy.** Bekræft det bagefter:
- Deployments-fanen i produktions-Repl'et viser samme deployment-tidspunkt som i §1.4.
- `curl`-kaldene fra §1.4 giver samme svar.

Tryk "Nej", hvis Replit (eller Agenten) foreslår at publicere.

---

## 6. Tilbage til den forrige commit (rollback i Repl'et)

Workspace-rollback påvirker ikke deployment'en.

```bash
read PREV_BRANCH PREV_SHA < ~/rc-rollback-point.txt
git status --short                                  # tom; ellers: git stash push -u -m "rc-rollback"
git switch "$PREV_BRANCH"
test "$(git rev-parse HEAD)" = "$PREV_SHA" && echo OK || git reset --hard "$PREV_SHA"   # kun hvis branchen er flyttet; PREV_SHA er sikret af tagget
pnpm install --frozen-lockfile                      # gendanner node_modules til den gamle lockfile (PR #6 fjerner pakker)
```

Tryk derefter **Run**. Den lokale branch `rc/1.2.0-…` kan slettes med `git branch -D`. Den findes stadig på GitHub.

**Hvis der ved en fejl er publiceret fra produktions-Repl'et:**
1. Deployments-fanen: vælg den forrige deployment og brug **Rollback/Redeploy**, hvis Replit tilbyder det. Jeg kan ikke bekræfte den præcise knap i Replits nuværende UI.
2. Ellers: `git switch "$PREV_BRANCH"` (§6) og publicér igen fra den commit.
3. Kør `curl`-kaldene fra §1.4 og sammenlign. Er DB-skemaet blevet ændret af publish'en, så følg 11 §7.

---

## 7. Ved Gate 3: samme trin i produktions-Repl'et

Rækkefølgen er fast:
1. 11 §1–§6: backup, verificeret backup og migration **før** publish.
2. §3 og §5 her: SHA = build B-SHA'en (RC + ejerens `app.json`-commit med build-nummer B; 13 §3).
3. Deployment-secrets efter Gate 3-beslutningerne (D6/R12: `ENABLE_APPLE_PRODUCTION_PURCHASES`, `REVENUECAT_PRODUCTION_WEBHOOK_SECRET`). Det er ejerens beslutning, ikke en del af denne vejledning.
4. **Publish.** Viser Replit en oversigt over skemaændringer til produktions-DB'en, skal den være tom, fordi migrationen allerede er kørt. Står der `DROP`, eller noget andet end `club_empire_shop_adjustments`: **Annullér**.
5. 11 §6 (verifikation efter deploy) og 01 §4. Derefter Launch for build B.

## 8. Det her gør du ikke

- Merge i Replit, eller push fra Replit til `main`.
- Ændre `.replit`, `app.json` eller lockfilen i Replit. `app.json` ændres i én commit på GitHub (13 §3).
- Bruge Replit Agent i produktions-Repl'et mellem Gate 1 og Gate 3.
- Publicere produktions-Repl'et før 11 er gennemført.
