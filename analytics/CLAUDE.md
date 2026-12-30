# Who reads the site

`traffic.py` fetches the site's own count of its readers and Cloudflare's counts of eastbaytrams.org to this machine, sorts people from bots, and reports. It is how a session answers "how is the site doing". The site's own analytics dashboard counts bots with people, so never quote it as readers.

```bash
uv run --locked python analytics/traffic.py collect
uv run --locked python analytics/traffic.py report --days 7
uv run --locked python analytics/traffic.py sql "select class, count(*) from visitors group by all"
```

Run `collect` before `report`: it fetches each day the store lacks and today again. Cloudflare's API answers for about 30 days back, so a month without a `collect` loses days of its records for good. It keeps the site's own count three months. `collect` ends with an error when a day of that count could not be fetched, and asks for the day again on its next run.

`test_traffic.py` tests the sorting and the collecting on a made-up store, and `scripts/lint.sh` runs it. A new rule that could take a reader for a bot gets a case there.

**Quote the site's own count for readers,** the report's first tables. It began the day the counting code in `site/src/worker/index.ts` was published. For a day before that there are only Cloudflare's records, where a bot driving a browser passes for a person: say so with any number from them.

## The numbers are not public

- **They are kept outside the repo,** in `~/.local/share/eastbaytrams-analytics/`, which every worktree shares. `EASTBAYTRAMS_ANALYTICS_DIR` names another folder.
- **Never commit a number or an address from the store,** and never paste a reader's address anywhere. The repo is public.
- **`own-ips.txt` there lists the owner's addresses,** one a line, a range allowed. `collect` adds the addresses this machine has when it runs, one of each kind, and an IPv6 address as its whole `/64`, since a device changes its address within that every day or so. Add another by hand. A phone off the home wifi is not covered, so the owner's reads from one count as a reader's.

## The token

`collect` reads a Cloudflare API token from the `CLOUDFLARE_ANALYTICS_API_TOKEN` environment variable, or from the macOS Keychain item named `eastbaytrams-analytics`. Never print it. It is an account token with two permissions, both read-only: Account Analytics, which the site's own count is read with too, and Analytics on the zone. The owner makes it and stores it:

```bash
security add-generic-password -s eastbaytrams-analytics -a cloudflare -w
```

## What is collected

- **`raw/reads/`**: the site's own count, a line for each page a browser loaded and ran the scripts of: the path, the page that linked to it, the address, the network, the city and the user agent. `site/CLAUDE.md` says how the site writes them, under "Counting". Cloudflare keeps a line three months. A link preview is not in it, since a preview runs no script: those are in `raw/requests/`.
- **`raw/requests/`**: every request Cloudflare's edge answered, in groups by hour, address, user agent, path and status. The free plan gives no referrer, query string or network name here.
- **`raw/pageloads/`**: what the analytics script in a browser reported, with the referrer and no address. So the owner's visits cannot be taken out of it, and the report says so over each table from it.

The files hold Cloudflare's answers as they came, so a change to a rule or a view re-sorts every day already kept. Never edit one.

## The classes

`views.sql` gives each reader of the site's own count, one address with one user agent on one day, the first class that holds:

- **own**: the address is in `own-ips.txt`.
- **bot**: a rule in `agents.json` names its user agent, or a rule in `networks.json` lists its network's number: a company that rents out servers, so a browser a program runs.
- **human**: anything else.

When the report's "Each reader" table shows a reader on a network no person reads from, add its number to `networks.json`, after checking whose it is. **Never match a network by its name,** and never list Cloudflare, Akamai, Fastly, Google, Apple, Meta or Microsoft: an iPhone's Private Relay goes out through the first three, and people read from the others' offices and home service. That file says which numbers are left out. A reader on a VPN can look like a bot, and a bot on a rented home connection like a reader.

Cloudflare gave no network name with the first lines, only the number, so the `network` column may be empty.

The Bay Area there is Cloudflare's metro area 807, San Francisco, Oakland and San Jose.

It gives each visitor of Cloudflare's records, counted the same way, the first class that holds:

- **own**: the address is in `own-ips.txt`.
- **bot**: Cloudflare has verified it as a bot, or a rule in `agents.json` names its user agent, or its user agent is no browser's, or it asked for missing files three times or more in a day and more often than for pages.
- **human**: its browser posted to `/cdn-cgi/rum`, the analytics script's report, so it ran the page's scripts.
- **likely human**: it loaded scripts or styles but sent no report. A reader with an ad blocker, or a bot driving a whole browser.
- **pretender**: a browser's user agent that asked for pages and nothing else. A bot.

When the report shows a bot among the people, add a rule to `agents.json`, where the first match wins.

In Cloudflare's records "Bay Area" is a request answered by Cloudflare's San Jose data center. It is rough: that center serves much of Northern California, and bots hosted in the Bay Area, and it misses a Bay Area reader whose request went to another center.

A link preview counts only when the previewer asked for a page: one that read `robots.txt` alone is a crawler's check, not a pasted link.
