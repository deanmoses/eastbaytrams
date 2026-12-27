#!/usr/bin/env bash
# The checks every change must pass. The pre-push hook, CI and the deploy all run this one script, so add a new check
# here and nowhere else: a lint of the whole repo in scripts/lint.sh, anything else below. It needs git and Node with
# npm, and the system tools scripts/lint.sh names.
#
# Usage: scripts/check.sh

set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

fail() {
    echo "check: $1" >&2
    exit 1
}

# Install the site's packages only when the lockfile's contents have changed since the last install here, so a running
# dev server keeps its packages. A rebase or a checkout that only touches the file's date installs nothing.
(
    cd site
    LOCK="$(git hash-object package-lock.json)"
    if [ ! -d node_modules ] || [ "$(cat node_modules/.installed-lock 2>/dev/null)" != "$LOCK" ]; then
        npm ci --no-audit --no-fund >/dev/null
        echo "$LOCK" >node_modules/.installed-lock
    fi
)

# The repo's Markdown, Python, shell scripts and workflows pass their lint. Its own output names each failure.
scripts/lint.sh || fail "the repo's lint failed. 'scripts/lint.sh --fix' fixes formatting."

# The website passes its lint, its types check, its tests pass, it builds, and no development page is in what would
# be published. The build writes site/build/, which the deploy uploads as it is.
(
    cd site
    # The lint's own output names the file and the rule, so it is shown.
    npm run lint --silent ||
        fail "the site's lint failed. 'npm run format' in site/ fixes formatting; 'npm run lint' shows the rest."
    npm run check --silent >/dev/null || fail "the site's type check failed. Run 'npm run check' in site/."
    npm test --silent >/dev/null || fail "the site's tests failed. Run 'npm test' in site/."
    DEV_PAGES='' npm run build --silent >/dev/null || fail "the site did not build. Run 'npm run build' in site/."
    [ -f build/index.html ] || fail "the build wrote no site/build/index.html."
    # The last test here, for a map in a built page, goes when the owner approves a map for the live site: the
    # component's root element has the class network-map. The tests for build/dev stay.
    if [ -e build/dev ] || [ -e build/dev.html ] || grep -rqs 'network-map' --include='*.html' build; then
        fail "a development page or a map is in site/build/. No map is approved for the live site."
    fi
)

echo "check: passed"
