#!/usr/bin/env bash
# The checks every change must pass. The pre-push hook, CI and the deploy all run this one script, so add a new check
# here and nowhere else. It needs Python 3 and git.
#
# Usage: scripts/check.sh

set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

# The site's copies of the colors, the font and the tram drawings match their sources. The build rewrites them, so
# after a failure they are up to date and only need committing.
python3 site/build.py >/dev/null
# Behind means a file there differs from what git holds, or git does not hold it yet.
STALE="$(git diff --name-only -- site/public/built; git ls-files --others --exclude-standard -- site/public/built)"
if [ -n "$STALE" ]; then
    echo "check: site/public/built/ was behind its sources. site/build.py has refreshed it: commit the result." >&2
    echo "$STALE" >&2
    exit 1
fi

echo "check: passed"
