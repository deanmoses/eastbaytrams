# Infrastructure

OpenTofu config for the campaign's Cloudflare account, EastBayTrams, which holds nothing but the campaign. Everything in that account is set here and never in the dashboard, with one exception: the Worker that serves the website, and the bare domain's DNS record and certificate that come with it, belong to `site/wrangler.jsonc` and are published by a push to `main`, as `site/CLAUDE.md` explains. Never add a record for the bare domain `eastbaytrams.org` of type A, AAAA or CNAME here: it would collide with the Worker's.

## What it manages

- The two R2 buckets of the old photographs, in `photos.tf`, and the public address of one of them, `photos.eastbaytrams.org`. Attaching that address has Cloudflare make its DNS record and certificate, so no record for it is in `eastbaytrams.tf`. `photos/CLAUDE.md` says what the buckets hold.
- The DNS records of `eastbaytrams.org`, in `eastbaytrams.tf`. Add a record to `local.eastbaytrams_records`.
- The zone's transport settings, in the same file: plain HTTP redirects to HTTPS, TLS below 1.2 is refused, and every answer carries a `Strict-Transport-Security` header, which has browsers use HTTPS for the domain and its subdomains for six months. So every name added under the domain must answer over HTTPS.
- DNSSEC, in the same file: the zone's answers are signed, and Cloudflare Registrar gives the registry the key. Never turn it off casually: while the registry still publishes the key, an unsigned zone fails to resolve.
- The redirect from `www.eastbaytrams.org` to the bare domain, in the same file: a proxied `www` record with nothing behind it, and a redirect rule that answers for it at Cloudflare's edge. The site has one address, and `site/wrangler.jsonc` attaches the Worker to the bare domain only.
- The year's caching of the site's built files, in the same file: a rule that sets the header on a file that was found and never on a "not found". `site/static/_headers` says why it is not set there.

The domain is registered with Cloudflare Registrar, which made the zone and holds its nameservers. The config names the zone by its id and never creates or destroys it. The registration itself, its renewal and its contact details are not managed here.

## Email

The domain sends no mail, and its SPF, DKIM and DMARC records say so, which has receiving servers reject mail that claims to come from it. It takes no mail either, which its MX record says by naming a single dot as the mail server. When the campaign takes a service to send or receive mail, that service's own SPF and DKIM records replace the first two, and its MX records replace the dot. Until then, mail sent as `@eastbaytrams.org` is rejected, the campaign's own included.

## Running it

```bash
infra/tofu.sh plan
infra/tofu.sh apply
```

`tofu.sh` hands its arguments to `tofu` with the credentials from `infra/.env`, which git ignores. Never run `tofu` directly, and never print, commit or paste the token. Read a plan before applying it, and apply only when the owner has asked for that change.

`.terraform.lock.hcl` is committed and pins the provider. The providers are kept in one cache for the machine, `~/.cache/opentofu/providers`.

## The state

The account id is written twice, in `main.tf` and in the backend endpoint in `versions.tf`, since a backend block cannot read a variable. The two must match.

The state lives in the `opentofu-state` R2 bucket of the same account, through the S3 backend in `versions.tf`, so no machine holds the only copy. The bucket has no versioning. Before a `-replace` or a destroy, keep a copy, which `.gitignore` covers:

```bash
infra/tofu.sh state pull > infra/before.tfstate
```

A run killed mid-way leaves its lock behind. Remove it with the id the refusal prints: `infra/tofu.sh force-unlock <id>`.

## One-time setup

These are made by hand in the Cloudflare dashboard, since the config cannot create what it needs in order to run.

1. **The `opentofu-state` R2 bucket**, which needs R2 turned on for the account.
2. **The account API token**, made under Manage Account, Account API Tokens, not under the user's profile, since the script verifies it as an account token. Its permissions: DNS Write, Dynamic URL Redirects Write, Transform Rules Write and Zone Settings Write on the account's zones, and Workers R2 Storage Write on the account, which the state needs and the photographs' buckets use. It goes in `infra/.env` as `CLOUDFLARE_TERRAFORM_API_TOKEN`; `.env.example` shows the form. A resource of a new kind needs its permission added to the token.

Then `infra/tofu.sh init`, once per checkout.
