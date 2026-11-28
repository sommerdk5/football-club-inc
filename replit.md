# Club Empire – Football Tycoon

Native iOS-first Expo idle tycoon where the player grows a grassroots football club through recruitment, training, promotions and facilities.

## Run & Operate

- Mobile app workflow: `artifacts/club-empire: expo`
- `pnpm --filter @workspace/club-empire run typecheck` — typecheck the app
- Engine checks: `artifacts/api-server/node_modules/.bin/esbuild artifacts/club-empire/game/engine.check.ts --bundle --platform=node --outfile=/tmp/engine-check.cjs && node /tmp/engine-check.cjs`

## Where things live

- `artifacts/club-empire/game/config.ts` — all tunable economy values
- `artifacts/club-empire/game/engine.ts` — pure game rules, time/offline settlement, save validation
- `artifacts/club-empire/context/GameContext.tsx` — local persistence and active ticking
- `artifacts/club-empire/app/(tabs)/` — Club, Squad, League, Business, More

## Product roadmap

Phase one includes club setup, local versioned saves, time/economy, all five departments, recruitment, facilities, upgrades, promotions, debt recovery, milestones, an interactive club ground and a dev-only tuning panel. Next stages: match engine (every 5 active minutes, 12 per season, 20 divisions of 7, one up/down), youth matches, prizes, TV/sponsors, fans, stadium (four stands, VIP, toilets, food, shop, parking at 40%, staff, stock, cleaning), marketing, voluntary rewards, ads after every second match, one-time ad removal for 49 DKK via Apple IAP and restore purchases. No subscriptions or pay-to-win.

## User preferences

- English UI, dollar currency, portrait, iOS first; Android later.
- No publishing, live ads or IAP in phase one. No fake working buttons.
- The game should feel like tapping and playing in the moment, not an admin dashboard.
- Keep economy, game state and UI separate; all economy numbers are provisional and configurable.
