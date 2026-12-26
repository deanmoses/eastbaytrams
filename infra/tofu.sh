#!/usr/bin/env bash
# Runs OpenTofu on this folder with its credentials from .env: `infra/tofu.sh plan`, `infra/tofu.sh apply`, and so on.
# The one token, CLOUDFLARE_TERRAFORM_API_TOKEN, serves twice. The provider reads it as CLOUDFLARE_API_TOKEN, and the
# state's S3 backend reads it as an S3 key, which any API token is on R2: the access key is the token's id and the
# secret the SHA-256 of its value. The id comes from the token-verify route, the account's, since the token is an
# account token and the user route answers nothing for one. A backend block cannot read a variable, so the credentials
# go in through the environment, for this one process only.
#
# Usage: infra/tofu.sh <tofu arguments>
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")"

# One provider cache for every checkout on the machine, so `tofu init` links the providers from it and downloads only
# a version the cache lacks. A TF_PLUGIN_CACHE_DIR already in the environment is kept. OpenTofu ignores a cache
# directory that does not exist.
export TF_PLUGIN_CACHE_DIR="${TF_PLUGIN_CACHE_DIR:-${XDG_CACHE_HOME:-$HOME/.cache}/opentofu/providers}"
mkdir -p "$TF_PLUGIN_CACHE_DIR"

account_id=$(grep -o 'account_id *= *"[0-9a-f]*"' main.tf | head -1 | cut -d'"' -f2 || true)
if [ -z "$account_id" ]; then
    echo "main.tf has no account id in local.account_id" >&2
    exit 1
fi
token=$(grep '^CLOUDFLARE_TERRAFORM_API_TOKEN=' .env 2>/dev/null | head -1 | cut -d= -f2- || true)
if [ -z "$token" ]; then
    echo "infra/.env has no CLOUDFLARE_TERRAFORM_API_TOKEN; see infra/CLAUDE.md" >&2
    exit 1
fi

# The header reaches curl through a file descriptor, never as an argument, which `ps` shows.
token_id=$(curl -sS --fail-with-body -H @<(printf 'Authorization: Bearer %s' "$token") \
    "https://api.cloudflare.com/client/v4/accounts/$account_id/tokens/verify" |
    python3 -c '
import json, sys
body = json.load(sys.stdin)
token_id = (body.get("result") or {}).get("id")
if not body.get("success") or not token_id:
    sys.exit("verifying the OpenTofu token failed: " + json.dumps(body.get("errors")))
sys.stdout.write(token_id)
')
secret=$(printf '%s' "$token" | shasum -a 256 | cut -d' ' -f1)

CLOUDFLARE_API_TOKEN=$token AWS_ACCESS_KEY_ID=$token_id AWS_SECRET_ACCESS_KEY=$secret exec tofu "$@"
