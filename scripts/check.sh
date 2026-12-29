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

# The website passes its lint, its types check, its tests pass, it builds, and what would be published is what the
# launch switch, site/launch.ts, allows: before the launch the front page and the 404 page alone, and never a
# development page. The build writes site/build/, which the deploy uploads as it is.
(
    cd site
    # The lint's own output names the file and the rule, so it is shown.
    npm run lint --silent ||
        fail "the site's lint failed. 'npm run format' in site/ fixes formatting; 'npm run lint' shows the rest."
    npm run check --silent >/dev/null || fail "the site's type check failed. Run 'npm run check' in site/."
    npm test --silent >/dev/null || fail "the site's tests failed. Run 'npm test' in site/."
    LAUNCH='' DEV_PAGES='' npm run build --silent >/dev/null ||
        fail "the site did not build. Run 'npm run build' in site/."
    [ -f build/index.html ] || fail "the build wrote no site/build/index.html."
    # Cloudflare puts a header of static/_headers on its "not found" answers too, and a browser once kept one for a year.
    if grep -qi '^ *cache-control' static/_headers; then
        fail "site/static/_headers sets Cache-Control, which a browser would keep on a \"not found\" answer too."
    fi
    if [ -e build/dev ] || [ -e build/dev.html ]; then
        fail "a development page is in site/build/."
    fi
    LAUNCHED="$(node --input-type=module -e "import { LAUNCHED } from './launch.ts'; console.log(LAUNCHED);")"
    if [ "$LAUNCHED" = true ]; then
        # Launched: a page of each kind is there, and the sitemap lists them.
        for PAGE in towns towns/berkeley services services/6-college companies/key-system traces near; do
            [ -f "build/$PAGE.html" ] || fail "the site is launched, and the build wrote no site/build/$PAGE.html."
        done
        grep -qs '/services/6-college<' build/sitemap.xml || fail "the sitemap does not list the launched pages."
    else
        # Not launched: the two pages of the live site and no other, no map in either, which has the class
        # network-map, a sitemap of one page, and nothing at the top of build/ but those and the files of static/.
        PAGES="$(find build -name '*.html' | sort | tr '\n' ' ')"
        [ "$PAGES" = "build/404.html build/index.html " ] ||
            fail "the site is not launched, and site/build/ holds a page beyond the front page and the 404: $PAGES"
        if grep -rqs 'network-map' --include='*.html' build; then
            fail "the site is not launched, and a built page holds a map."
        fi
        [ "$(grep -c '<loc>' build/sitemap.xml)" = 1 ] ||
            fail "the site is not launched, and the sitemap lists more than the front page."
        for ENTRY in build/*; do
            NAME="${ENTRY#build/}"
            case "$NAME" in index.html | __data.json | 404.html | sitemap.xml | app) continue ;; esac
            [ -e "static/$NAME" ] || fail "the site is not launched, and site/build/ holds $NAME."
        done
    fi
)

echo "check: passed"
