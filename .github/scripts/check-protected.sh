#!/usr/bin/env bash
# Fails a PR that changes a protected file (phase 4c D4). Runs in check.yml from the PR's base
# commit, never from the PR's tree. An org admin can still merge past it (the ruleset's bypass).
#
#   check-protected.sh <base> <head> <max lockfile lines>
#
# Protected: anything under .github/, CLAUDE.md, TASK.md, LICENSE (any case), and a lockfile
# changed by more than <max lockfile lines> added plus deleted lines.
set -euo pipefail
base=$1 head=$2 max_lock=$3
# Not a number would make every comparison below false, so the limit would pass everything.
case "$max_lock" in ''|*[!0-9]*) echo "::error::Lockfile limit must be a whole number, got '$max_lock'"; exit 1 ;; esac
G() { git -c core.hooksPath=/dev/null -c core.quotePath=false "$@"; }

# Line counts ignore the PR's .gitattributes: a file marked -diff or binary shows as "-" in numstat,
# which would let a big lockfile through as one line (PR 3 review [2]). Older git ignores the
# variable silently, so it's checked.
v=$(git --version | awk '{print $3}')
[ "$(printf '2.40\n%s\n' "$v" | sort -V | head -1)" = 2.40 ] || { echo "::error::git $v is too old (needs 2.40 for GIT_ATTR_SOURCE)"; exit 1; }
export GIT_ATTR_SOURCE=4b825dc642cb6eb9a060e54bf8d69288fbee4904

# Paths are read NUL-separated (-z), so git never quotes them: a quote, backslash, tab or newline in
# a name would otherwise wrap it in quotes and slip it past both patterns (PR 3 review [5]).
# --no-renames: a rename shows as a delete and an add, so both names are checked.
# Each diff goes to a file first: a git failure then stops the script (set -e) instead of looking
# like an empty diff.
t=$(mktemp -d)
G diff -z --no-renames --name-only "$base...$head" > "$t/names"
G diff -z --no-renames --numstat "$base...$head" > "$t/numstat"

shopt -s nocasematch
status=0 listed=0
while IFS= read -r -d '' p; do
  [[ "$p" =~ ^(\.github/|claude\.md$|task\.md$|license$) ]] || continue
  if [ "$listed" -eq 0 ]; then
    echo "::error::Protected files changed. Merging needs an org admin to bypass the check."
    listed=1 status=1
  fi
  echo "  $p"
done < "$t/names"
shopt -u nocasematch

lock='(^|/)(package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml|poetry\.lock|uv\.lock|Pipfile\.lock)$'
# With -z, numstat writes "<added>\t<deleted>\t<path>" then a NUL; the path may hold tabs itself.
while IFS= read -r -d '' rec; do
  a=${rec%%$'\t'*} rest=${rec#*$'\t'}
  d=${rest%%$'\t'*} path=${rest#*$'\t'}
  [ -n "$path" ] || continue
  [[ "$path" =~ $lock ]] || continue
  [ "$a" = "-" ] && a=1 d=0
  n=$((a + d))
  if [ "$n" -gt "$max_lock" ]; then
    echo "::error::Lockfile $path changed by $n lines (max $max_lock). Merging needs an org admin to bypass the check."
    status=1
  fi
done < "$t/numstat"

[ "$status" -eq 0 ] && echo "No protected files changed."
exit $status
