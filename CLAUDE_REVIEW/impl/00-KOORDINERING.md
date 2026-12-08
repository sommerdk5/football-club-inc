# Implementering del A – koordinering

**Godkendt:** ejeren godkendte implementeringsstart for del A den 5.12.2026 ("hurtigst muligt").
Grundlag: `MASTER-del-A-1.0.md` (kopi af `claude/next-gen-design:CLAUDE_REVIEW/next-gen/master/MASTER-del-A.md`, version A-1.0).

**Ikke omfattet af godkendelsen** (kræver hver især særskilt godkendelse):
- merges;
- builds og TestFlight;
- deploys, også til staging;
- App Store Connect, RevenueCat og AdMob;
- nye omkostninger;
- oprettelse af testappen.

Build A (`390eac2`, `claude/release-candidate-1.2.0`) røres ikke.

## Grene

| Gren | Rolle | Udgangspunkt |
|---|---|---|
| `claude/next-integration` | Integrationsgren for del A. Ændres kun ved ejer-godkendte batches | `e8ef33d` (= `390eac2` + sikkerhedsrettelsen, fast-forward) |
| `claude/wp02-save-framework` | Dev-1: save-rammeværk (A-SAV) | `claude/next-integration` |
| `claude/wp04-flags-config` | Dev-2: flag/kill-switch + TUNING-tabel (A-TEK-20–32, A-CFG) | `claude/next-integration` |
| `claude/wp03-ci-tests` | Test: CI/T1–T2-infrastruktur + uafhængige save-tests (A-TEK-10–18, A-SAV-tests) | `claude/next-integration` |

## Bølge 1 (5 samtidige sessioner)

Sessionerne er: koordinator, Dev-1, Dev-2, Test, plus Review, når de første PR'er er klar. Simuleringen af del B (plan/14) kører fortsat og tæller med i rammen. Review starter derfor først, når simuleringen er færdig.

| WP | Ansvarlig | Leverance |
|---|---|---|
| 02 | Dev-1 | Versioneret skema, sektionsrevisioner, migrationskæde 1.2.0 → TF1, idempotens, sikkerhed ved afbrudt migration, `clk` rev 1-sektion (tom ramme), budgetter, eksport/import kun i testbuilds |
| 04 | Dev-2 | Flag-register med kill-switch (flag OFF = RC-adfærd byte-identisk), TUNING-konfigurationsgrænseflade uden økonomiske værdier, privatlivsnoter |
| 03 | Test | T1 (hver PR) og T2 (natligt), compat-matrix, **1.2.0-tur-retur mod frosset `parseSave` skrevet ud fra spec, før implementeringen** |

**Bølge 2** (efter bølge 1-batch):
- WP05 (klubkalender, tællere, B1/B1b, walkovers);
- WP06 (navigation, HUD, designsystem, "FC Inc.", Shop fra saldo);
- WP18 (tilgængelighed);
- WP15 (Club-skærm, stadiontrin).

## Filejerskab (én ansvarlig pr. fil)

| Filer | Ejer |
|---|---|
| `artifacts/club-empire/game/savePersistence.ts`, `game/saveCheckpoint.ts`, nye `game/save/**` | Dev-1 (WP02) |
| nye `game/config/**` (flag, TUNING), `app.config.js`-flaghåndtering | Dev-2 (WP04) |
| `.github/workflows/**`, `scripts/run-checks.mjs`, nye `game/*.check.ts` for save/compat og `tests/**` | Test (WP03) |
| `game/engine.ts`, `game/league/**`, `components/**`, `app/**` | Ingen i bølge 1. Ændringer kræver koordinatorens tildeling |
| `CLAUDE_REVIEW/impl/**` | Koordinator |

**Regler:**
- Har man brug for en ændring i en andens fil, beskrives den i `CLAUDE_REVIEW/impl/kontrakter/<wp>-<emne>.md`. Koordinatoren tildeler den derefter.
- Nye `*.check.ts` i `game/` opdages automatisk af `run-checks.mjs`.

## Fælles regler for alle agenter

- Arbejd kun i egen worktree og på egen gren.
- Ingen `git stash`, ingen `git add -A`, ingen force-push.
- Ingen merge til `claude/next-integration`, ingen PR mod `main`.
- Ingen builds (EAS/Xcode), deploys, netværkskald til staging/produktion eller hemmeligheder.
- Ingen hårdkodede økonomiske værdier. Kalibrerede værdier hører til del B og læses fra TUNING.
- Offlineprincippet er ufravigeligt: der spilles ingen kampe, mens appen er lukket.
- Bevar eksisterende funktioner og køb. Flag OFF skal give samme adfærd som RC 1.2.0.
- Tests køres lokalt med `node scripts/run-checks.mjs` (`--require-db` på isoleret `heliumdb`, når shop-tests berøres). Rapportér kun det, der faktisk er kørt.
- Commit-beskeder på engelsk med de aftalte trailer-linjer.

## Koordinatorbeslutninger (løbende)

| Dato | Emne | Beslutning |
|---|---|---|
| 5.12.2026 | A-CFG-01 placering | Efter review R1 (importstien ramte RC-filen `game/config.ts`) flyttes TUNING/flag til `game/contracts/` som i A-CFG-01. Ingen specafvigelse |
| 5.12.2026 | 400 KB | = 400 000 bytes (konservativt) |
| 5.12.2026 | Kill-switch-endpoint i api-server (A-TEK-25) | Udskudt til senere WP; kræver deploy-godkendelse |
| 5.12.2026 | `artifacts/club-empire/metro.config.js` | Tildelt Dev-2 (WP04): flaglisten i Metros cache-nøgle |
| 5.12.2026 | Privatlivsflag | Forbliver OFF, indtil ejeren har publiceret den endelige politik |
| 5.12.2026 | Check-placering | WP03 har udvidet `run-checks.mjs` til `game/**/*.check.ts` (undermapper). Begge placeringer virker; nye checks placeres ved den kode, de tester |
| 5.12.2026 | WP02 review R1 (A-SAV-41) | Ved import overtages `shopReceiptIds` og anvendte clawback-ID'er fra det nuværende save (union), aldrig tømt |
| 5.12.2026 | WP02 review R2 | `refuseNewer` kører altid (no-op for RC-saves). Ét flag: `save.partASections` (serverMayDisable false); intet `saveFramework`-flag |
| 5.12.2026 | Save-kopier | Højst de 2 nyeste før-migrations- og pre-import-kopier pr. type; den aktive saves kopi slettes aldrig |
| 5.12.2026 | Sektionsform | Enhver formændring af en sektion kræver rev-bump; ugyldige sektioner gemmes i karantæne før genskabelse |
| 5.12.2026 | Natlig T2 | GitHub kører kun planlagte workflows fra default-grenen; `nightly-t2.yml` kører derfor først efter en ejergodkendt merge til `main`. Indtil da køres T2 manuelt/lokalt før hver batch |
| 5.12.2026 | WP04 R5-alternativ | Privatlivs- og eksportflag kræver ikke `nav.tabsV2`; ligger på More/testpanel indtil tandhjulet findes. Accepteret |
| 5.12.2026 | `save.targetBytes` | Forbliver i WP02 (kun mål, ingen håndhævelse); ingen ny TUNING-nøgle. WP02 retter hård grænse til 400000 og læser `save.maxBytes`, `perf.saveWriteMs`, `perf.clubYearRolloverMs` |
| 5.12.2026 | Lanceringsomfang | L1 plus (se beslutningslog). Bølge 2: WP05, WP06 (+GameContext-integration af WP02), WP15, WP18, derefter WP16-lite og History-basis |
| 5.12.2026 | WP05 leveret (`1c7062a`, 51/0/1) | Grenen indeholder en merge af WP04 (`d59662e`) ind i WP05-grenen (kun featuregren; ikke integration/main). Indberettet til ejeren; fremover ingen sammenlægning af WP-grene – ny gren baseres direkte på den nødvendige commit. WP05-UI-tilkobling (`wp05-ui.md`) tildeles Dev-2 (ejer af app/**) |
| 5.12.2026 | Bølge 2 | Dev-1: WP15 Club-skærm (`claude/wp15-club-screen` fra `d59662e`). Dev-2: WP06 (`claude/wp06-nav-shell` fra `d59662e`). Review-kø: WP04 r2 → WP02 r2 → WP05 |
| 5.12.2026 | Review r2 | WP04 `d59662e` GODKEND (8061285), WP02 `3e143fd` GODKEND (53fe2b3), WP05 `1c7062a` GODKEND MED RETTELSER (0a099ff) |
| 5.12.2026 | WP05 R1 | Rettes i WP05: uden `clk` falder visningerne tilbage til en monoton beregning/RC-formler; WP04-registeret ændres ikke |
| 5.12.2026 | WP05 R3 | Opnåede milepæle bevares: "Matchday regular" falder aldrig et trin; ingen udbetaling |
| 5.12.2026 | **Batch 1 merget** til `claude/next-integration` (`3c64be2`) under ejerens brede godkendelse (BESLUTNINGSLOG 7f2b840): WP04 `d59662e` → WP02 `a425c92` → WP03 `91c9c26`. Kode identisk med testet kandidat `22c65e2` (T1 `--require-db` 54/0/1, T2 54/0/1, migrations PASS). |
| 5.12.2026 | Batch 2 | Kandidat bygges af Test på `claude/batch2-candidate` (ikke integration) med konfliktløsninger, når reviewrettelserne er inde |

## Pakke 2 samlet (6. dec 2026)
- `claude/batch2-candidate` @31c5796 flettet ind i `claude/next-integration` som **77794eb** (--no-ff, kodetræ identisk med kandidaten; kun CLAUDE_REVIEW afviger).
- Grundlag: REVIEW-batch2-candidate-31c5796 GODKEND; T1 72/0/1; T2 (`--require-db --with-bundle-export`) 73/0/1 inkl. test-save-build-guard export. Ikke kørt lokalt: nattens 20-seed sweep (kendt seed 15838 fejler indtil fix-cal-next).
- TF-A-commit = 77794eb (udfyldt i testflight/30-tf-a-hjemme.md). Bygges af ejeren (ejerens forhåndsgodkendelse).
- Næste: fix-cal-next (review i gang), wp-season-banner (review i gang), review-defect-fixes (dev i gang), production-profile c24eb17 GODKEND (merges efter banner, så flaglisten kan afstemmes).

## Sæsonbanner + produktionsprofil samlet (6. dec 2026)
- Merget: `claude/wp-season-banner` d0639c8 (REVIEW d32824d + d0639c8 GODKEND) og `claude/production-profile` c24eb17 (REVIEW GODKEND); R3: begge nye flag tilføjet produktionslisten.
- T1 efter merge (`--skip-shop`): 74/0/1. T2 køres før TF-B.
- Åbent: TF-B skal have build 9 → produktionsprofilen skal op på build ≥ 10 (ejerens krav om iPhone-test af alle ændringer). Ejerbeslutninger: D2 (4 flag uden UI fjernes fra lister?), D5 (sæsontal 13→8: What's New-linje?).

## Fejlrettelser + kampdagsfix samlet (6. dec 2026)
- `claude/review-defect-fixes` 292dd64 merget (92078f6; T1 77/0/1). `claude/fix-cal-next` 82daba2 merget (bcd78e1; REVIEW 82daba2 GODKEND).
- Efter bcd78e1: T1 `--skip-shop` 78/0/1; `LEAGUE_FUZZ=2000` seeds 1–20 (n×7919) alle grønne lokalt, inkl. seed 15838.
- Næste: TF-B-forberedelse (build 9; produktion → build ≥ 10), T2 på TF-B-commit. Afventer ejer: D2, D5, F1–F7, L1–L4.
