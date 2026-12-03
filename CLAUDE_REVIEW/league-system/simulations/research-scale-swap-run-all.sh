#!/usr/bin/env bash
# R3b (kan et D-hold overtage C's plads? + blokerede oprykninger / præstation frem for bogstav): every run behind research/R3b-d-hold-overtager-c.md. From repo root:
#   bash CLAUDE_REVIEW/league-system/simulations/research-scale-swap-run-all.sh
# Bundles go to /var/tmp/fci-r3. Output: CLAUDE_REVIEW/league-system/simulations/research-scale-swap-out/
set -euo pipefail
ESB=artifacts/api-server/node_modules/.bin/esbuild
D=CLAUDE_REVIEW/league-system/simulations
B=/var/tmp/fci-r3
mkdir -p $B
$ESB $D/research-scale-swap-run.ts --bundle --platform=node --outfile=$B/swap-run.cjs --log-level=warning
$ESB $D/research-scale-swap-report.ts --bundle --platform=node --outfile=$B/swap-rep.cjs --log-level=warning
S="youth talent elite senior commercial balanced"
{
  for r in none strength entry playoff playoffcd playoffbot; do for s in $S; do echo "$s active 0 6000 $r"; done; done
  for r in none playoff playoffcd; do for s in youth senior balanced; do echo "$s active 1 6000 $r"; done; done
  for r in none playoffcd; do for s in balanced senior; do echo "$s active 0 60000 $r"; done; done
  # R3b-2: blocked promotions / performance over letter (+ combined rule set)
  for r in merit meritHalf capPlayoff c1letter c1merit c1meritHalf combo; do for s in $S; do echo "$s active 0 6000 $r"; done; done
  for r in meritHalf merit combo; do for s in youth senior balanced; do echo "$s active 1 6000 $r"; done; done
  for r in meritHalf merit combo; do for s in balanced senior; do echo "$s active 0 60000 $r"; done; done
} | xargs -P 4 -L 1 sh -c 'node /var/tmp/fci-r3/swap-run.cjs $0 $1 $2 $3 $4'
node $B/swap-rep.cjs > /dev/null
