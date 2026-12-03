#!/usr/bin/env bash
# Runs every simulation used in CLAUDE_REVIEW/league-system/03-economy-monetization.md. From repo root:
#   bash CLAUDE_REVIEW/league-system/simulations/economy-run-all.sh
# Bundles go to /var/tmp/fci-econ (never into the repo). JSON/MD outputs go to simulations/economy-out/.
set -euo pipefail
B=/var/tmp/fci-econ; mkdir -p $B CLAUDE_REVIEW/league-system/simulations/economy-out
E=artifacts/api-server/node_modules/.bin/esbuild
for s in strategies farm early packs report; do
  $E CLAUDE_REVIEW/league-system/simulations/economy-$s.ts --bundle --platform=node --outfile=$B/$s.cjs --log-level=warning
done
P="node $B/strategies.cjs"
jobs_list=()
for st in youth talent elite senior commercial balanced; do
  for pr in active sporadic; do
    jobs_list+=("$st proposal main $pr 0 1000 0 1" "$st proposal rebalance $pr 0 1000 1 1")
  done
  # robustness: two more seeds, 100 h, active, main
  jobs_list+=("$st proposal main active 1 100 0 1" "$st proposal main active 2 100 0 1")
done
# Baselines: today's game without the youth-league layer (and without reputation effects)
for st in senior balanced commercial; do
  for pr in active sporadic; do jobs_list+=("$st none main $pr 0 1000 0 0" "$st none rebalance $pr 0 1000 1 0"); done
done
# Reward-rule sensitivity on two strategies
for st in balanced youth; do jobs_list+=("$st none main active 0 1000 0 1" "$st proposalGrant main active 0 1000 0 1" "$st repUncapped main active 0 1000 0 1"); done
printf '%s\n' "${jobs_list[@]}" | xargs -P 4 -I{} sh -c "$P {} > /dev/null && echo done {}"
node $B/farm.cjs
node $B/early.cjs
node $B/packs.cjs
node $B/report.cjs > CLAUDE_REVIEW/league-system/simulations/economy-out/tables.md
