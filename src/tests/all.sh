#!/bin/sh
# Every site checked at the same time, each in its own process. Usage: all.sh <built root> <shots folder> [sites...]
r="$1"; o="$2"; shift 2; mkdir -p "$o"; [ $# -eq 0 ] && set -- basic business premium; code=0; pids=""
for s in "$@"; do python "$(dirname "$0")/check.py" "$r" "$o" "$s" >"$o-$s.txt" 2>&1 & pids="$pids $!"; done
for p in $pids; do wait "$p" || code=1; done
for s in "$@"; do echo "== $s"; cat "$o-$s.txt"; done; exit $code
