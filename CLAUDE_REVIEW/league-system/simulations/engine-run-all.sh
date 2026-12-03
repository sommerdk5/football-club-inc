#!/usr/bin/env bash
# Runs every league-prototype simulation (engine economy + prototype). From repo root:
#   bash CLAUDE_REVIEW/league-system/simulations/engine-run-all.sh
# Bundles go to /var/tmp (never into the repo). Output: CLAUDE_REVIEW/league-system/simulations/engine-out/
set -euo pipefail
ESB=artifacts/api-server/node_modules/.bin/esbuild
D=CLAUDE_REVIEW/league-system/simulations
$ESB $D/engine-run.ts --bundle --platform=node --outfile=/var/tmp/fci-er.cjs --log-level=warning
$ESB $D/engine-calibrate.ts --bundle --platform=node --outfile=/var/tmp/fci-cal.cjs --log-level=warning
$ESB $D/engine-perf.ts --bundle --platform=node --outfile=/var/tmp/fci-perf.cjs --log-level=warning
$ESB $D/engine-report.ts --bundle --platform=node --outfile=/var/tmp/fci-rep.cjs --log-level=warning
node /var/tmp/fci-cal.cjs > /dev/null
S="youth talent elite senior commercial balanced"
{
  for s in $S; do for p in active sporadic; do echo "$s $p 0 60000 default"; done; done
  for s in $S; do for seed in 1 2; do echo "$s active $seed 6000 default"; done; done
  for s in $S; do for r in pause updown2 allow cap2 groups6 lock; do echo "$s active 0 6000 $r"; done; done
} | xargs -P 4 -L 1 sh -c 'node /var/tmp/fci-er.cjs $0 $1 $2 $3 $4'
node /var/tmp/fci-perf.cjs
# Recommended tuning, senior stress test (forfeit vs pause) and senior opponent lift.
{
  for s in $S; do for p in active sporadic; do echo "$s $p 0 6000 tuned"; done; done
  for r in default pause tuned tunedpause; do echo "lean active 0 6000 $r"; done
  echo "balanced active 0 60000 tuned"; echo "youth active 0 60000 tuned"
  for s in senior balanced youth commercial; do for r in match08 match09; do echo "$s active 0 6000 $r"; done; done
} | xargs -P 4 -L 1 sh -c 'node /var/tmp/fci-er.cjs $0 $1 $2 $3 $4'
node /var/tmp/fci-rep.cjs
