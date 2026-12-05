#!/usr/bin/env bash
# Batch 1 candidate verification (local only; the merge is never pushed).
#   OUT=<scratch dir> [BASE=..] [WP04=..] [WP02=..] [WP03=..] [PGPORT=55441] [SEEDS=0] tests/batch1/candidate.sh
# Merges WP04 -> WP02 -> WP03 onto BASE in a detached worktree under $OUT/wt, then runs, one after
# the other (never in parallel: timing checks are sensitive to contention):
#   T1  SAVE_TIER=T1 ... run-checks --require-db                  (shop integration included)
#   T2  SAVE_TIER=T2 ... run-checks --require-db --with-bundle-export
#   seeds 1..SEEDS: save-roundtrip + save-migration with SAVE_SEED (T2 job 2, shortened)
# against an isolated throw-away Postgres cluster under /var/tmp (database heliumdb, non-default
# port) that is deleted on exit. A game check that fails is re-run alone once and reported, never retuned.
# A suite killed from outside (exit 143) is reported as such; re-run it with SKIP_MERGE=1 SUITES=<name>.
# On a merge conflict the script stops (exit 3) and lists the files; resolve in $OUT/wt, commit,
# and re-run with SKIP_MERGE=1.
set -euo pipefail
: "${OUT:?set OUT to a scratch directory}"
BASE=${BASE:-origin/claude/next-integration}
WP04=${WP04:-d59662e}
WP02=${WP02:-origin/claude/wp02-save-framework}
WP03=${WP03:-origin/claude/wp03-ci-tests}
PGPORT=${PGPORT:-55441}
SEEDS=${SEEDS:-0}
SUITES=${SUITES:-t1 t2 seeds}   # e.g. SKIP_MERGE=1 SUITES=t1 to re-run one suite on the same merge
REPO=$(git rev-parse --show-toplevel)
WT=$OUT/wt
mkdir -p "$OUT"
export SAVE_EXPECT_WP02=1 RC120_REQUIRE_GIT=1

if [ "${SKIP_MERGE:-0}" != 1 ]; then
  git -C "$REPO" fetch -q origin claude/next-integration claude/wp02-save-framework claude/wp04-flags-config claude/wp03-ci-tests || true
  git -C "$REPO" worktree add -q --detach "$WT" "$BASE"
  { echo "base $(git -C "$WT" rev-parse --short HEAD) ($BASE)"; } > "$OUT/merge.txt"
  for pair in "WP04 $WP04" "WP02 $WP02" "WP03 $WP03"; do
    set -- $pair
    if git -C "$WT" merge -q --no-ff --no-edit -m "batch1 scratch: merge $1 $2" "$2" >"$OUT/merge-$1.log" 2>&1; then
      echo "$1 $(git -C "$WT" rev-parse --short "$2") ($2): clean" >> "$OUT/merge.txt"
    else
      git -C "$WT" diff --name-only --diff-filter=U > "$OUT/conflicts-$1.txt"
      echo "$1 $2: CONFLICT in $(tr '\n' ' ' < "$OUT/conflicts-$1.txt")" | tee -a "$OUT/merge.txt"
      exit 3
    fi
  done
fi
cat "$OUT/merge.txt"
[ "${SKIP_MERGE:-0}" = 1 ] && echo "suites: $SUITES (re-run on the existing merge $(git -C "$WT" rev-parse --short HEAD))"
cd "$WT"
pnpm install --frozen-lockfile > "$OUT/install.log" 2>&1

PGB=$(ls -d /usr/lib/postgresql/*/bin | tail -1)
D=$(mktemp -d /var/tmp/batch1-pg-XXXXXX)
RUN=(sh -c)
if [ "$(id -u)" = 0 ]; then id wp03pg >/dev/null 2>&1 || useradd -M wp03pg; chown wp03pg "$D"; RUN=(su wp03pg -s /bin/sh -c); fi
cleanup() { "${RUN[@]}" "$PGB/pg_ctl -D $D/data stop -m immediate" >/dev/null 2>&1 || true; rm -rf "$D"; }
trap cleanup EXIT INT TERM
"${RUN[@]}" "$PGB/initdb -D $D/data -U postgres --auth=trust >/dev/null && $PGB/pg_ctl -D $D/data -o '-p $PGPORT -k $D -c listen_addresses=127.0.0.1' -l $D/log start >/dev/null"
sleep 3
psql -h 127.0.0.1 -p "$PGPORT" -U postgres -qc 'create database heliumdb'
export DATABASE_URL="postgres://postgres@127.0.0.1:$PGPORT/heliumdb"
pnpm --filter @workspace/db run push > "$OUT/db-push.log" 2>&1
node scripts/check-migrations.mjs > "$OUT/check-migrations.log" 2>&1 && echo "check-migrations: PASS" || echo "check-migrations: FAIL"

suite() { # name tier args...
  local name=$1 tier=$2; shift 2; local t=$SECONDS st=0
  SAVE_TIER=$tier node scripts/run-checks.mjs "$@" > "$OUT/$name.txt" 2>&1 || st=$?
  echo "$name (exit $st, $((SECONDS - t)) s): $(grep -E '^Summary:' "$OUT/$name.txt" || echo 'no summary')"
  [ "$st" = 0 ] || FAILED="$FAILED $name"
  for c in $(grep -E '^  FAIL check:' "$OUT/$name.txt" | awk '{print $2}' | sed 's/^check://' | sort -u); do
    # The whole section of the failed check (for league-budget: every timing line with the
    # normalised and raw value, calibration and target), so a flaky timing is evidenced, not retuned.
    echo "  --- failed check:$c, full log section ($OUT/$name.txt):"
    awk -v c="=== check:$c ===" '$0==c{p=1} p&&/^(✔|✘) /{print; exit} p' "$OUT/$name.txt" | sed 's/^/  | /'
    SAVE_TIER=$tier node scripts/run-checks.mjs --skip-typecheck --skip-shop --only="$c" > "$OUT/$name-rerun-$c.txt" 2>&1 \
      && echo "  rerun alone $c: PASS" || echo "  rerun alone $c: FAIL"
    # league-budget's failing assertion carries only the normalised value; the re-run's lines add
    # raw value and calibration for every timing (the RC check itself is not changed).
    if [ "$c" = league-budget ]; then grep -E 'ms normalised|> 1 x' "$OUT/$name-rerun-$c.txt" | sed 's/^/  rerun | /' || true; fi
  done
}
FAILED=
has() { case " $SUITES " in *" $1 "*) return 0;; *) return 1;; esac; }
if has t1; then suite t1 T1 --require-db; fi
if has t2; then suite t2 T2 --require-db --with-bundle-export; fi
has seeds || SEEDS=0
for s in $(seq 1 "$SEEDS"); do
  for c in save-roundtrip save-migration; do
    SAVE_SEED=$s suite "seed-$s-$c" T2 --skip-typecheck --skip-shop --only=$c
  done
done
if [ -n "$FAILED" ]; then echo "failed suites:$FAILED"; exit 1; fi
