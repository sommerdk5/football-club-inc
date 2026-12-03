#!/usr/bin/env bash
# Second pass after the identity hysteresis fix (v3): reruns only the runs whose results depend on the identity rule
# (r1b, r1bnoperk, packs, farm r1b). base/r1/w* runs are unaffected (identity off). From repo root:
#   bash CLAUDE_REVIEW/league-system/simulations/research-rerun-identity.sh
set -euo pipefail
B=/var/tmp/fci-research; O=CLAUDE_REVIEW/league-system/simulations/research-out
E=artifacts/api-server/node_modules/.bin/esbuild
$E CLAUDE_REVIEW/league-system/simulations/research-r1-run.ts --bundle --platform=node --outfile=$B/run.cjs --log-level=warning
$E CLAUDE_REVIEW/league-system/simulations/research-r1-report.ts --bundle --platform=node --outfile=$B/report.cjs --log-level=warning
J=()
for st in youth talent elite senior commercial balanced; do J+=("$st r1b 0 1000" "$st r1b 0 100" "$st r1b 1 100" "$st r1b 2 100" "$st r1bnoperk 0 100"); done
J+=("farm r1b 0 100")
for st in talent balanced commercial; do for sd in 0 1; do for pk in none hourly; do J+=("$st r1b $sd 50 $pk"); done; done; done
printf '%s\n' "${J[@]}" | xargs -P 4 -I{} sh -c "node $B/run.cjs {} > /dev/null && echo done {}"
node $B/report.cjs > $O/tables.md
