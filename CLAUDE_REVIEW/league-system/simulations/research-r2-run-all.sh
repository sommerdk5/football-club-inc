#!/usr/bin/env bash
# R1b batch (model, not real engine). Run from repo root. Bundles to /var/tmp only.
# (r2nocap and seed 2 were dropped from the executed batch to stay within the CPU budget; variants still exist.)
set -euo pipefail
mkdir -p /var/tmp/fci-research
artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/simulations/research-r2-run.ts --bundle --platform=node --format=cjs --outfile=/var/tmp/fci-research/run2.cjs --log-level=warning
{
  for st in youth talent elite senior commercial balanced; do echo "$st r2 0 1000"; done
  for st in balanced youth; do echo "$st base 0 1000"; echo "$st r1b 0 1000"; done
  for st in youth talent elite senior commercial balanced; do for v in r2nolever r2noatt; do echo "$st $v 0 100"; done; for s in 1; do echo "$st r2 $s 100"; done; done
  for st in talent youth balanced; do echo "$st r2floor 0 100"; done
  for st in senior commercial; do for s in 0 1; do echo "$st r2rel $s 100"; done; done
  echo "talent r2nosale 0 500"; echo "talent r2nocapsale 0 100"; echo "senior r2idle 0 100"; echo "talent r2idle 0 100"; echo "farm r2 0 100"
  for st in talent balanced; do for s in 0 1; do echo "$st r2 $s 50 none"; echo "$st r2 $s 50 hourly"; done; done
} | xargs -P 3 -L 1 node /var/tmp/fci-research/run2.cjs
