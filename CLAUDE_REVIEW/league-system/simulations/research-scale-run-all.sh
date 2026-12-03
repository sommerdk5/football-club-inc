#!/usr/bin/env bash
# R3 (skalerbare ligaer): every simulation behind research/R3-skalerbare-ligaer.md. From repo root:
#   bash CLAUDE_REVIEW/league-system/simulations/research-scale-run-all.sh
# Bundles go to /var/tmp (never into the repo). Output: CLAUDE_REVIEW/league-system/simulations/research-scale-out/
# Note: the 1.000 t runs were trimmed to cap3 and par3dev (balanced, senior) to keep CPU moderate.
set -euo pipefail
ESB=artifacts/api-server/node_modules/.bin/esbuild
D=CLAUDE_REVIEW/league-system/simulations
B=/var/tmp/fci-r3
mkdir -p $B
for f in run perf milestones report g7trace; do
  $ESB $D/research-scale-$f.ts --bundle --platform=node --outfile=$B/$f.cjs --log-level=warning
done
node $B/milestones.cjs            # Ø1 ledger test (exits 1 if the proposal pays more than once)
node $B/perf.cjs > /dev/null      # synthetic 10/25/41/60 teams
for s in balanced youth senior; do for r in cap3 par3dev; do node $B/g7trace.cjs $s $r 1500 > $D/research-scale-out/g7-$s-$r.txt; done; done
for s in balanced youth senior; do node $B/g7trace.cjs $s par3dev 1500 1.0 > $D/research-scale-out/g7-$s-par3dev-fm1.txt; done
for s in balanced youth senior; do node $B/g7trace.cjs $s par3dev 1500 0.8 > $D/research-scale-out/g7-$s-par3dev-fm08.txt; done
S="youth talent elite senior commercial balanced"
{
  for r in cap3 nocap par div2 devbottom dev devff dev2ff par3dev par3devt1 cap3ff; do for s in $S; do echo "$s active 0 6000 $r"; done; done
  for r in cap3 devff; do for s in youth senior balanced; do echo "$s active 1 6000 $r"; done; done
  for s in $S; do echo "$s active 1 6000 par3dev"; done
  for r in cap3 devff par3dev; do for s in balanced talent; do echo "$s sporadic 0 6000 $r"; done; done
  echo "senior sporadic 0 6000 par3dev"
  for r in cap3 par3dev; do for s in balanced senior; do echo "$s active 0 60000 $r"; done; done
} | xargs -P 3 -L 1 sh -c 'node /var/tmp/fci-r3/run.cjs $0 $1 $2 $3 $4'
node $B/report.cjs > /dev/null
