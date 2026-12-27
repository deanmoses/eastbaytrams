#!/usr/bin/env bash
# The checks every change must pass. The pre-push hook, CI and the deploy all run this one script, so add a new check
# here and nowhere else. It needs git and Node with npm.
#
# Usage: scripts/check.sh

set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

# The website passes its lint, its types check, it builds, its tests pass, and no development page is in what would be published. The build writes
# site/build/, which the deploy uploads as it is.
(
    cd site
    # Install only when the lockfile's contents have changed since the last install here, so a running dev server
    # keeps its packages. A rebase or a checkout that only touches the file's date installs nothing.
    LOCK="$(git hash-object package-lock.json)"
    if [ ! -d node_modules ] || [ "$(cat node_modules/.installed-lock 2>/dev/null)" != "$LOCK" ]; then
        npm ci --no-audit --no-fund >/dev/null
        echo "$LOCK" > node_modules/.installed-lock
    fi
    # The lint's own output names the file and the rule, so it is shown.
    npm run lint --silent || { echo "check: the site's lint failed. 'npm run format' in site/ fixes formatting; 'npm run lint' shows the rest." >&2; exit 1; }
    npm run check --silent >/dev/null || { echo "check: the site's type check failed. Run 'npm run check' in site/." >&2; exit 1; }
    npm test --silent >/dev/null || { echo "check: the site's tests failed. Run 'npm test' in site/." >&2; exit 1; }
    DEV_PAGES= npm run build --silent >/dev/null || { echo "check: the site did not build. Run 'npm run build' in site/." >&2; exit 1; }
    [ -f build/index.html ] || { echo "check: the build wrote no site/build/index.html." >&2; exit 1; }
    # The last test here, for a map in a built page, goes when the owner approves a map for the live site: the
    # component's root element has the class network-map. The tests for build/dev stay.
    if [ -e build/dev ] || [ -e build/dev.html ] || grep -rqs 'network-map' --include='*.html' build; then
        echo "check: a development page or a map is in site/build/. No map is approved for the live site." >&2
        exit 1
    fi
)

echo "check: passed"
