#!/usr/bin/env bash
# Checks the live site after a deploy: every file the front page loads is there, and no "not found" answer is one a
# browser would keep. A deploy takes a while to reach every Cloudflare location, and until it has, some requests for a
# new file answer "not found", so this asks again for up to three minutes before it fails. It reads the site and
# changes nothing. Not yet run by the deploy workflow.
#
# Usage: scripts/check-live.sh [address]
set -euo pipefail

SITE="${1:-https://eastbaytrams.org}"

fail() {
    echo "check-live: $1" >&2
    exit 1
}

# The Cache-Control of an answer, in lower case, or nothing.
caching() {
    curl -sS -o /dev/null -D - "$1" | tr -d '\r' | awk -F': ' 'tolower($1) == "cache-control" { print tolower($2) }'
}

FILES="$(curl -sS --fail "$SITE/" | grep -oE '/app/immutable/[^" ,)]+' | sort -u)"
[ -n "$FILES" ] || fail "the front page names no file under /app/immutable/."

# All of them found, three rounds in a row: one round can be answered by locations that all have the deploy.
GOOD=0
for ROUND in $(seq 1 18); do
    MISSING=""
    for FILE in $FILES; do
        STATUS="$(curl -sS -o /dev/null -w '%{http_code}' "$SITE$FILE")"
        [ "$STATUS" = 200 ] || MISSING="$MISSING $FILE($STATUS)"
    done
    if [ -z "$MISSING" ]; then
        GOOD=$((GOOD + 1))
        [ "$GOOD" -lt 3 ] || break
    else
        GOOD=0
        echo "check-live: round $ROUND, not found:$MISSING"
    fi
    sleep 10
done
[ "$GOOD" -ge 3 ] || fail "after three minutes the front page still names files that are not there:$MISSING"

# A file that is not there must never be kept: a browser that kept one once showed a broken page for as long as it
# lasted. site/static/_headers says how.
for GONE in /app/immutable/chunks/no-such-file.js /no-such-page; do
    KEPT="$(caching "$SITE$GONE")"
    case "$KEPT" in
    *immutable* | *max-age=[1-9]*) fail "a \"not found\" answer, $GONE, would be kept by a browser: $KEPT" ;;
    esac
done

FIRST="$(echo "$FILES" | head -1)"
echo "check-live: passed. $(echo "$FILES" | wc -l | tr -d ' ') files found; a found file's caching: $(caching "$SITE$FIRST")"
