#!/usr/bin/env bash
# The lint of everything outside the website's code: the repo's Markdown, Python, shell scripts and workflows, and a
# scan for secrets. scripts/check.sh runs it, and then the site's own lint, `npm run lint` in site/. Add a repo-wide
# check here, never only in a hook or a workflow.
#
# Usage: scripts/lint.sh [--fix]
#
# --fix first rewrites what a formatter can: Prettier over the Markdown, the YAML and the records with a schema, ruff over the Python, with the
# fixes it holds safe, and shfmt over the shell scripts.
#
# It needs Node and site/node_modules, which scripts/check.sh installs, and five system tools:
# `brew install actionlint gitleaks shellcheck shfmt uv`. CI gets the first four from scripts/install-lint-tools.sh
# and uv from an action. uv runs ruff and DuckDB at the versions uv.lock holds, so a Mac and CI run the same ones.

set -uo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$DIR" || exit 1
PATH="$DIR/site/node_modules/.bin:$PATH"
FAILED=0

FIX=0
case "${1:-}" in
--fix) FIX=1 ;;
'') ;;
*)
    echo "Usage: scripts/lint.sh [--fix]" >&2
    exit 2
    ;;
esac

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[0;33m'
NC='\033[0m'

# CI is not a TTY but GitHub Actions renders ANSI, so keep color there.
if [ ! -t 1 ] && [ -z "${CI:-}" ]; then
    GREEN='' RED='' YELLOW='' NC=''
fi

# A missing system tool is fatal in CI and a warning locally: a fresh clone should still be able to push, but CI
# silently skipping a check is how a check stops existing.
require() {
    command -v "$1" >/dev/null 2>&1 && return 0
    if [ -n "${CI:-}" ]; then
        echo -e "${RED}FAIL${NC} ($1 not installed)"
        FAILED=1
    else
        echo -e "${YELLOW}SKIP${NC} ($1 not installed)"
    fi
    return 1
}

report() {
    if [ "$1" = "0" ]; then
        echo -e "${GREEN}PASS${NC}"
    else
        echo -e "${RED}FAIL${NC}"
        [ -n "${2:-}" ] && echo "$2"
        FAILED=1
    fi
}

# The files a check covers: tracked files plus new ones not yet added, so a file is linted before its first commit,
# less any deleted in the working tree.
files() {
    comm -23 <(git ls-files --cached --others --exclude-standard -- "$@" | sort) <(git ls-files --deleted -- "$@" | sort)
}

# Runs a command over the files matched by the pathspecs after `--`. A pathspec that matches nothing means the repo
# changed shape, so it fails and does not pass forever.
over_files() {
    local command=()
    while [ "$1" != "--" ]; do
        command+=("$1")
        shift
    done
    shift
    local matched
    matched=$(files "$@")
    if [ -z "$matched" ]; then
        report 1 "Matched no files for: $* -- has the repo changed shape?"
        return
    fi
    local output
    # shellcheck disable=SC2086 # word splitting is how the file list is passed
    output=$("${command[@]}" $matched 2>&1)
    report "$?" "$output"
}

check() {
    local output
    output=$("$@" 2>&1)
    report "$?" "$output"
}

# Prettier's config and its Svelte plugin are the site's, so it runs from site/ on paths that lead back out, and is
# told of the config, which it would otherwise look for beside each file.
prettier_from_site() {
    local paths=()
    local file
    for file in "$@"; do
        case "$file" in
        --*) paths+=("$file") ;;
        *) paths+=("../$file") ;;
        esac
    done
    (cd site && prettier --config prettier.config.ts --log-level warn "${paths[@]}")
}

# The site's own files are the site's lint's, which formats them with the same config.
DOCS=('*.md' '*.yml' 'data/rail/*.json' 'data/evidence/*.json' 'data/schemas/*.json' 'data/legs-accepted.json' ':!site')
SHELL_SCRIPTS=('*.sh' .githooks/pre-push)
# Ruff is always handed its files. Left to find them, it also formats the Python in a Markdown file's code blocks.
PYTHON=('*.py')
# uv runs the ruff that uv.lock holds, from .venv/, which it makes on the first run and git ignores. --locked fails
# if the lockfile no longer matches pyproject.toml. Never run another ruff over these files: a different version has
# different default rules and may format differently.
RUFF=(uv run --locked --quiet ruff)
# No cache, so that no .ruff_cache/ appears in the repo. The whole run takes a fraction of a second without one.
RUFF_OPTIONS=(--quiet --no-cache)

if [ "$FIX" = "1" ]; then
    echo -n "Fix: Prettier (Markdown, YAML and the records with a schema)... "
    over_files prettier_from_site --write -- "${DOCS[@]}"
    echo -n "Fix: Python (ruff)... "
    if require uv; then
        over_files "${RUFF[@]}" format "${RUFF_OPTIONS[@]}" -- "${PYTHON[@]}"
        echo -n "Fix: Python, what ruff can fix safely... "
        # What is left to fix by hand, the lint below reports.
        over_files "${RUFF[@]}" check "${RUFF_OPTIONS[@]}" --fix-only -- "${PYTHON[@]}"
    fi
    echo -n "Fix: shell scripts (shfmt)... "
    if require shfmt; then
        over_files shfmt --write -- "${SHELL_SCRIPTS[@]}"
    fi
fi

echo "Running the repo's lint"
echo "================================================="

echo -n "Format: Prettier (Markdown, YAML and the records with a schema)... "
over_files prettier_from_site --check -- "${DOCS[@]}"

echo -n "Lint: Markdown (markdownlint)... "
over_files markdownlint-cli2 --no-globs -- '*.md'

# A file that moves breaks the docs that name it, not itself.
echo -n "Docs: the files and npm scripts they name exist... "
check node site/check-docs.ts

# A record that does not fit its schema, or names a claim or a company that is not there, would
# mislead whatever reads it.
echo -n "Data: each record with a schema fits it... "
check node site/check-data.ts

# The dates in the network data were copied from the research by hand, and either can be changed without the other.
echo -n "Data: each line's dates are in the research... "
check python3 maps/network/check_dates.py

# The old network is being moved to data/rail/, and until it is gone both hold it. A change to one alone is refused.
echo -n "Data: the old network data and the records in data/rail/ agree... "
check python3 maps/network/check_moved.py

# The map is built from the records and committed, so a record changed without a rebuild leaves it stale.
echo -n "Data: the built map is what the records make... "
check python3 maps/network/build.py --check

# A leg names its track and two cross streets by hand, and nothing else holds the names to the street.
echo -n "Data: each leg lies on its track, and each track's ends meet its street... "
check python3 data/check_legs.py

# The records as they are have few faults, so on them alone the check could stop seeing one and still pass.
echo -n "Test: the check of legs against their tracks... "
check python3 data/test_check_legs.py

# A photograph is published only if it is in the public domain or under a free license, and an entry with no reason given would go out on trust.
echo -n "Data: each photograph says why it may be published... "
check python3 data/check_photos.py

# A view that reads a field no schema has gives an empty column and no error.
echo -n "Data: the DuckDB views still read the records... "
if require uv; then
    check uv run --locked --quiet python data/check_views.py
fi

# The texts it searches are on one machine, so without this a break would show only in a session that needs them.
echo -n "Test: the search of the research's texts... "
check python3 scripts/test_search_sources.py

# The repo is public, so a key pasted into any commit is public too. Every commit is scanned, not only the newest.
echo -n "Secrets: none committed (gitleaks)... "
if require gitleaks; then
    check gitleaks git --no-banner --redact .
fi

echo -n "Lint: GitHub Actions workflows (actionlint)... "
if require actionlint; then
    over_files actionlint -- '.github/workflows/*.yml'
fi

# A tag can be moved to different code after review; a commit id cannot. Dependabot moves the ids and keeps the version
# comment beside each one current.
pinned_actions() {
    local unpinned
    unpinned=$(grep -nE '^[[:space:]]*(- )?uses:' "$@" |
        grep -vE 'uses:[[:space:]]*(\./|[^[:space:]@]+@[0-9a-f]{40}([[:space:]]|$))')
    if [ -n "$unpinned" ]; then
        echo "Pin each action to a full commit id, with the version as a comment, e.g. actions/checkout@<40 hex> # v7:"
        echo "$unpinned"
        return 1
    fi
}
echo -n "Workflows: actions pinned to a commit... "
over_files pinned_actions -- '.github/workflows/*.yml'

echo -n "Lint: Python (ruff)... "
if require uv; then
    over_files "${RUFF[@]}" check "${RUFF_OPTIONS[@]}" -- "${PYTHON[@]}"
fi

echo -n "Format: Python (ruff)... "
if require uv; then
    over_files "${RUFF[@]}" format "${RUFF_OPTIONS[@]}" --diff -- "${PYTHON[@]}"
fi

echo -n "Lint: shell scripts (shellcheck)... "
if require shellcheck; then
    over_files shellcheck -- "${SHELL_SCRIPTS[@]}"
fi

echo -n "Format: shell scripts (shfmt)... "
if require shfmt; then
    over_files shfmt --diff -- "${SHELL_SCRIPTS[@]}"
fi

echo "================================================="
if [ "$FAILED" = "1" ]; then
    echo -e "${RED}The repo's lint FAILED${NC}"
    exit 1
fi
echo -e "${GREEN}The repo's lint PASSED${NC}"
