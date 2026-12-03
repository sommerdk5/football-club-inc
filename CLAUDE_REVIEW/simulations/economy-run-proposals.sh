#!/usr/bin/env bash
# Expert-policy run and proposed-config runs (config patches are NOT applied to source). From repo root:
#   bash CLAUDE_REVIEW/simulations/economy-run-proposals.sh
set -euo pipefail
O=CLAUDE_REVIEW/simulations/economy-out
mkdir -p $O
artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/simulations/economy-progression.ts --bundle --platform=node --outfile=$O/progression2.cjs --log-level=warning
P="node $O/progression2.cjs"
jobs_list=(
  "expert 0 300 active" "expert 1 300 active"
  "manager 0 200 active mg13" "manager 1 200 active mg13" "manager 2 200 active mg13"
  "manager 0 200 active mg13cg135" "manager 1 200 active mg13cg135" "manager 2 200 active mg13cg135"
  "manager 0 200 active ug106" "manager 1 200 active ug106" "manager 2 200 active ug106"
)
printf '%s\n' "${jobs_list[@]}" | xargs -P 2 -I{} sh -c "$P {} > /dev/null && echo done {}"
