# Club Empire – Football Tycoon

Native iOS-first Expo idle tycoon where the player grows a grassroots football club through recruitment, training, promotions and facilities.

## Run & Operate

- Mobile app workflow: `artifacts/club-empire: expo`
- `pnpm --filter @workspace/club-empire run typecheck` — typecheck the app
- Engine checks: `artifacts/api-server/node_modules/.bin/esbuild artifacts/club-empire/game/engine.check.ts --bundle --platform=node --outfile=/tmp/engine-check.cjs && node /tmp/engine-check.cjs`
- All tests: `pnpm test` — typecheck + every `game/*.check.ts` + shop integration test (scripts/run-checks.mjs). The shop test needs `DATABASE_URL` for an isolated local Postgres database named `heliumdb`; without it the test is reported as SKIPPED. `pnpm run test:checks` runs only the game checks; `node scripts/run-checks.mjs --only=engine` runs a single check.
- CI: `.github/workflows/ci.yml` runs `pnpm test --require-db` on every pull request with a throw-away Postgres service container.

## Where things live

- `artifacts/club-empire/game/config.ts` — all tunable economy values
- `artifacts/club-empire/game/engine.ts` — pure game rules: squad, league/matches, stadium, fans, time/offline settlement, save validation and v1→v2 migration
- `artifacts/club-empire/game/sim.ts` — headless autopilot and 100-season simulation (used by tests and dev panel)
- `artifacts/club-empire/components/FirstSteps.tsx` — contextual first-session guide; progress is derived from the saved club state
- `artifacts/club-empire/context/GameContext.tsx` — local persistence and active ticking
- `artifacts/club-empire/app/(tabs)/` — Club, Squad, League, Business, More

## Product roadmap

Stage two (done, untested on device): automatic league matches every 5 active minutes (none offline), 12 per season, 20 divisions of 7, one up/one down, opponent growth 5%/season capped, prizes/TV/sponsors, fans with a per-division ceiling, stadium (four stands, VIP, toilets, food, shop, parking, staff, stock, cleaning), marketing, campaigns, capped sponsor bonus, youth matches, matchday HUD/banners. A contextual three-goal first-session guide and six-seed balance sweep are also in place. Remaining: ads after every second match, one-time ad removal for 49 DKK via Apple IAP and restore purchases, real-device tuning.

Phase one includes club setup, local versioned saves, time/economy, all five departments, recruitment, facilities, upgrades, promotions, debt recovery, milestones, an interactive club ground and a dev-only tuning panel. Original next-stage list: match engine (every 5 active minutes, 12 per season, 20 divisions of 7, one up/down), youth matches, prizes, TV/sponsors, fans, stadium (four stands, VIP, toilets, food, shop, parking at 40%, staff, stock, cleaning), marketing, voluntary rewards, ads after every second match, one-time ad removal for 49 DKK via Apple IAP and restore purchases. No subscriptions or pay-to-win.

## User preferences

- English UI, dollar currency, portrait, iOS first; Android later.
- No publishing, live ads or IAP in phase one. No fake working buttons.
- The game should feel like tapping and playing in the moment, not an admin dashboard.
- Keep economy, game state and UI separate; all economy numbers are provisional and configurable.
