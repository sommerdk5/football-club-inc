#!/usr/bin/env bash
# Runs every simulation used in CLAUDE_REVIEW/league-system/research/R1-talent-strategi-dilemmaer-omdoemme.md. From repo root:
#   bash CLAUDE_REVIEW/league-system/simulations/research-run-all.sh
# Bundles go to /var/tmp/fci-research (never into the repo). JSON/MD outputs go to simulations/research-out/.
set -euo pipefail
B=/var/tmp/fci-research; O=CLAUDE_REVIEW/league-system/simulations/research-out; mkdir -p $B $O
E=artifacts/api-server/node_modules/.bin/esbuild
$E CLAUDE_REVIEW/league-system/simulations/research-r1-run.ts --bundle --platform=node --outfile=$B/run.cjs --log-level=warning
$E CLAUDE_REVIEW/league-system/simulations/research-r1-report.ts --bundle --platform=node --outfile=$B/report.cjs --log-level=warning
P="node $B/run.cjs"
J=()
for st in youth talent elite senior commercial balanced; do
  J+=("$st r1b 0 1000" "$st r1b 0 100")                                 # recommended package, long run
  J+=("$st base 0 100" "$st base 1 100" "$st r1 0 100" "$st r1 1 100" "$st r1b 1 100" "$st r1b 2 100" "$st r1bnoperk 0 100")
done
for v in base r1 wA25 wGeo wSqrt wSqrtNoCap wAll r1b; do J+=("farm $v 0 100"); done   # exploit check (A)
for st in talent balanced commercial; do for sd in 0 1; do for pk in none hourly; do J+=("$st r1b $sd 50 $pk"); done; done; done  # pay-to-win
printf '%s\n' "${J[@]}" | xargs -P 4 -I{} sh -c "$P {} > /dev/null && echo done {}"
node $B/report.cjs > $O/tables.md
