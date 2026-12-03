#!/usr/bin/env bash
# Runs every progression simulation used in CLAUDE_REVIEW/03-game-economy.md. From repo root:
#   bash CLAUDE_REVIEW/simulations/economy-run-all.sh
set -euo pipefail
O=CLAUDE_REVIEW/simulations/economy-out
mkdir -p $O
artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/simulations/economy-progression.ts --bundle --platform=node --outfile=$O/progression.cjs --log-level=warning
P="node $O/progression.cjs"
jobs_list=(
  "manager 0 1000 active" "manager 1 1000 active" "manager 2 1000 active"
  "idle 0 1000 active" "idle 0 1000 casual" "manager 0 1000 casual"
  "managerPlus 0 1000 active" "aggressive 0 1000 active" "bad 0 1000 active"
  "headstart 0 200 active" "headstart 1 200 active" "headstart 2 200 active"
  "whale 0 1000 active"
)
printf '%s\n' "${jobs_list[@]}" | xargs -P 4 -I{} sh -c "$P {} > /dev/null && echo done {}"
