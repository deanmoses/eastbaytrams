"""Who reads eastbaytrams.org: fetch Cloudflare's counts to this machine, sort people from bots, and report.

    uv run --locked python analytics/traffic.py report --days 7
    uv run --locked python analytics/traffic.py collect
    uv run --locked python analytics/traffic.py sql "select class, count(*) from visitors group by all"

`collect` asks Cloudflare's GraphQL analytics API for every day it lacks, back to the oldest the API still answers for,
and for today again, and the store of the site's own count for the same days, and writes what comes back as JSON
lines, one file per source per day. `report` collects first, and `sql` does not. Both read those files through the
views in views.sql, which says what each class of visitor means; nothing else is stored. CLAUDE.md beside this file
says where the numbers are kept and what the token is.
"""

import argparse
import datetime as dt
import ipaddress
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from zoneinfo import ZoneInfo

HERE = Path(__file__).resolve().parent
# Neither id is a secret: the account's is in site/wrangler.jsonc, and the zone's opens nothing without a token.
ACCOUNT = "cde23353170dc81224d3dcdcc36af9d6"
ZONE = "c188ed0b553d809625ef1e48d69ee444"
SITE = "eastbaytrams.org"
API = "https://api.cloudflare.com/client/v4/graphql"
# A day is the East Bay's, midnight to midnight.
PACIFIC = ZoneInfo("America/Los_Angeles")
# The day the site opened. Nothing is asked for before it.
LAUNCH = dt.date(2026, 12, 26)
# The API refuses a range that reaches further back than about 30 days.
REACH = dt.timedelta(days=29)
# The day the site began its own count, and how far back Cloudflare keeps it: three months.
COUNTING = dt.date(2026, 12, 29)
READS_REACH = dt.timedelta(days=88)
HOUR = dt.timedelta(hours=1)
# The most groups one query answers with.
LIMIT = 10000
# How many hours are asked for at once.
AT_ONCE = 6
# Cloudflare goes on adding to an hour for a while after it ends, so a day fetched sooner than this is fetched again.
SETTLE = dt.timedelta(hours=2)
# The site's own count: a line for each page a browser loaded, which site/src/worker/index.ts writes to a Workers
# Analytics Engine dataset. The columns are in the order that file writes them.
READS_API = f"https://api.cloudflare.com/client/v4/accounts/{ACCOUNT}/analytics_engine/sql"
READS_DATASET = "eastbaytrams_reads"
READ_COLUMNS = ["path", "referrer", "country", "region", "city", "asn", "network", "colo", "ip", "user_agent", "metro"]
READS = "SELECT timestamp, _sample_interval AS sample, {columns} FROM {dataset} WHERE timestamp >= toDateTime('{start}') AND timestamp < toDateTime('{end}') ORDER BY timestamp FORMAT JSON"  # noqa: E501
KEYCHAIN = "eastbaytrams-analytics"
AGENT = "eastbaytrams-analytics/1 (the campaign's own count of its readers)"

# Every field of a request that the free plan gives. It gives no referrer, query string or network name.
REQUEST_DIMENSIONS = {
    "datetimeHour": "hour",
    "clientRequestHTTPHost": "host",
    "clientRequestPath": "path",
    "clientRequestHTTPMethodName": "method",
    "clientCountryName": "country",
    "coloCode": "colo",
    "clientIP": "ip",
    "userAgent": "user_agent",
    "clientDeviceType": "device",
    "verifiedBotCategory": "verified_bot",
    "clientRequestHTTPProtocol": "protocol",
    "edgeResponseStatus": "status",
    "edgeResponseContentTypeName": "content_type",
    "cacheStatus": "cache",
}
REQUESTS = """query($zone: String!, $start: Time!, $end: Time!) { viewer { zones(filter: {zoneTag: $zone}) {
  rows: httpRequestsAdaptiveGroups(limit: LIMIT, orderBy: [datetimeHour_ASC],
      filter: {datetime_geq: $start, datetime_lt: $end, requestSource: "eyeball"}) {
    count avg { sampleInterval } sum { visits edgeResponseBytes } dimensions { DIMENSIONS }
  } } } }""".replace("LIMIT", str(LIMIT)).replace("DIMENSIONS", " ".join(REQUEST_DIMENSIONS))

# What the analytics script in a reader's browser reported. It has no address, so the owner's visits are in it.
PAGELOAD_DIMENSIONS = {
    "requestHost": "host",
    "requestPath": "path",
    "refererHost": "referer_host",
    "refererPath": "referer_path",
    "countryName": "country",
    "deviceType": "device",
    "userAgentBrowser": "browser",
    "userAgentOS": "os",
    "bot": "bot",
}
PAGELOADS = (
    """query($account: String!, $start: Time!, $end: Time!) { viewer {
  accounts(filter: {accountTag: $account}) {
  rows: rumPageloadEventsAdaptiveGroups(limit: LIMIT,
      filter: {datetime_geq: $start, datetime_lt: $end, requestHost: "SITE"}) {
    count avg { sampleInterval } sum { visits } dimensions { DIMENSIONS }
  } } } }""".replace("LIMIT", str(LIMIT))
    .replace("SITE", SITE)
    .replace("DIMENSIONS", " ".join(PAGELOAD_DIMENSIONS))
)


def store() -> Path:
    """The folder the numbers are kept in, outside the repo: they are not public, and every worktree shares them."""
    return Path(os.environ.get("EASTBAYTRAMS_ANALYTICS_DIR") or Path.home() / ".local/share/eastbaytrams-analytics")


def token() -> str:
    found = os.environ.get("CLOUDFLARE_ANALYTICS_API_TOKEN")
    if not found:
        asked = subprocess.run(
            ["security", "find-generic-password", "-s", KEYCHAIN, "-w"], capture_output=True, text=True, check=False
        )
        found = asked.stdout.strip()
    if not found:
        sys.exit(f"No token: the Keychain has no item named {KEYCHAIN}. analytics/CLAUDE.md says how to add it.")
    return found


def ask(secret: str, query: str, variables: dict) -> list[dict]:
    body = json.dumps({"query": query, "variables": variables}).encode()
    request = urllib.request.Request(
        API,
        data=body,
        headers={"Authorization": f"Bearer {secret}", "Content-Type": "application/json", "User-Agent": AGENT},
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            answer = json.load(response)
    except urllib.error.HTTPError as error:
        if error.code == 429:
            # 300 queries in five minutes, so about 12 days of hours. Each day already fetched is kept.
            sys.exit("Cloudflare's limit on queries is reached. Run `collect` again in five minutes for the rest.")
        sys.exit(f"Cloudflare answered {error.code}: {error.read().decode(errors='replace')[:500]}")
    if answer.get("errors"):
        sys.exit("Cloudflare refused the query: " + "; ".join(e["message"] for e in answer["errors"]))
    (scope,) = answer["data"]["viewer"].values()
    return scope[0]["rows"] if scope else []


def stamp(moment: dt.datetime) -> str:
    return moment.astimezone(dt.UTC).strftime("%Y-%m-%dT%H:%M:%SZ")


def bounds(day: dt.date) -> tuple[dt.datetime, dt.datetime]:
    """A Pacific day's first moment and the next day's, which a clock change makes 23 or 25 hours apart."""
    start = dt.datetime.combine(day, dt.time(), PACIFIC)
    end = dt.datetime.combine(day + dt.timedelta(days=1), dt.time(), PACIFIC)
    return start.astimezone(dt.UTC), end.astimezone(dt.UTC)


def flatten(row: dict, names: dict[str, str], day: dt.date) -> dict:
    flat = {"day": day.isoformat()}
    flat.update({names[field]: value for field, value in row["dimensions"].items()})
    flat["count"] = row["count"]
    flat.update(row["sum"])
    flat["sample"] = row["avg"]["sampleInterval"]
    return flat


def requests_between(secret: str, start: dt.datetime, end: dt.datetime) -> list[dict]:
    """Every group of requests in a window, asked for an hour at a time.

    Cloudflare samples a wide window more, counting one request in several and so missing a visitor's only report. A
    busy hour is sampled too, and asking for it in quarters does not help.
    """

    def one_hour(hour: dt.datetime) -> list[dict]:
        rows = ask(secret, REQUESTS, {"zone": ZONE, "start": stamp(hour), "end": stamp(min(hour + HOUR, end))})
        if len(rows) >= LIMIT:
            print(f"  {stamp(hour)}: more than {LIMIT} groups in one hour, so some are missing", file=sys.stderr)
        return rows

    hours = [start + HOUR * i for i in range(-((start - end) // HOUR))]
    with ThreadPoolExecutor(AT_ONCE) as pool:
        return [row for rows in pool.map(one_hour, hours) for row in rows]


def keep_better(old: list[dict], new: list[dict], fetched: dt.datetime) -> list[dict]:
    """The new answer for a day, but for each hour that the old one, fetched at `fetched`, had sampled less.

    Cloudflare may sample the same hour more on a later day. An hour fetched before it settled is always replaced.
    """

    def by_hour(rows: list[dict]) -> dict[str, list[dict]]:
        hours = {}
        for row in rows:
            hours.setdefault(row["hour"], []).append(row)
        return hours

    def sampling(rows: list[dict]) -> float:
        return max(row["sample"] for row in rows)

    kept = by_hour(new)
    for hour, rows in by_hour(old).items():
        settled = dt.datetime.fromisoformat(hour) + HOUR + SETTLE <= fetched
        if settled and (hour not in kept or sampling(rows) < sampling(kept[hour])):
            kept[hour] = rows
    return [row for hour in sorted(kept) for row in kept[hour]]


def reads_between(secret: str, day: dt.date, start: dt.datetime, end: dt.datetime) -> list[dict] | None:
    """Each page a browser loaded in a window, from the site's own count, or nothing if Cloudflare gave no answer."""
    query = READS.format(
        columns=", ".join(f"blob{i} AS {name}" for i, name in enumerate(READ_COLUMNS, 1)),
        dataset=READS_DATASET,
        start=start.strftime("%Y-%m-%d %H:%M:%S"),
        end=end.strftime("%Y-%m-%d %H:%M:%S"),
    )
    request = urllib.request.Request(
        READS_API, data=query.encode(), headers={"Authorization": f"Bearer {secret}", "User-Agent": AGENT}
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            rows = json.load(response)["data"]
    except urllib.error.HTTPError as error:
        # Before the first line is written there is no dataset, and Cloudflare answers with an error.
        said = error.read().decode(errors="replace")[:300].strip()
        print(f"  {day}: the site's own count gave no answer ({error.code}: {said})", file=sys.stderr)
        return None
    at = dt.datetime.fromisoformat
    return [
        {"day": day.isoformat(), "read_at": stamp(at(row.pop("timestamp")).replace(tzinfo=dt.UTC)), **row}
        for row in rows
    ]


def read_lines(path: Path) -> list[dict]:
    return [json.loads(line) for line in path.read_text().splitlines()] if path.exists() else []


def write_lines(path: Path, rows: list[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    partial = path.with_suffix(".partial")
    partial.write_text("".join(json.dumps(row, separators=(",", ":")) + "\n" for row in rows))
    partial.replace(path)


def days_to_fetch(
    fetched: dict[str, str], now: dt.datetime, first: dt.date = LAUNCH, reach: dt.timedelta = REACH
) -> list[dt.date]:
    """Each day from `first` on that the API still answers for and the store lacks, or holds from before it settled."""
    today = now.astimezone(PACIFIC).date()
    day = max(first, today - reach)
    wanted = []
    while day <= today:
        last = fetched.get(day.isoformat())
        if not last or dt.datetime.fromisoformat(last) < bounds(day)[1] + SETTLE:
            wanted.append(day)
        day += dt.timedelta(days=1)
    return wanted


def own_addresses() -> list[str]:
    """The addresses this machine reaches the site from, as Cloudflare sees them: one of each kind it has.

    A browser may use the newer kind of address, IPv6, while a script uses the older, so both are asked for.
    """
    found = []
    for kind in ("-4", "-6"):
        asked = subprocess.run(
            ["curl", "--silent", kind, "--max-time", "10", "--user-agent", AGENT, f"https://{SITE}/cdn-cgi/trace"],
            capture_output=True,
            text=True,
            check=False,
        )
        address = re.search(r"^ip=(\S+)$", asked.stdout, re.MULTILINE)
        if address:
            found.append(address.group(1))
    return found


def own_range(address: str) -> str:
    """What to list for an address of the owner's: itself, or for IPv6 its whole /64.

    A home is given a /64, and each device changes its address within it every day or so.
    """
    parsed = ipaddress.ip_address(address)
    return str(ipaddress.ip_network(f"{parsed}/64", strict=False)) if parsed.version == 6 else str(parsed)


def read_own(folder: Path) -> list[str]:
    """The owner's addresses, one a line, with anything after a # a note. A line may be a range, as 2001:db8::/64."""
    path = folder / "own-ips.txt"
    if not path.exists():
        return []
    return [line.split("#")[0].strip() for line in path.read_text().splitlines() if line.split("#")[0].strip()]


def note_own_address(folder: Path) -> None:
    addresses = own_addresses()
    if not addresses:
        print("Could not read this machine's address from the site, so none was added to own-ips.txt")
    for address in addresses:
        known = [ipaddress.ip_network(network, strict=False) for network in read_own(folder)]
        if any(ipaddress.ip_address(address) in network for network in known):
            continue
        folder.mkdir(parents=True, exist_ok=True)
        with (folder / "own-ips.txt").open("a") as file:
            file.write(f"{own_range(address)}  # this machine, first seen {dt.date.today().isoformat()}\n")
        print("Added an address of this machine's to own-ips.txt")


def collect(_: argparse.Namespace) -> None:
    folder = store()
    secret = token()
    note_own_address(folder)
    state_path = folder / "state.json"
    state = json.loads(state_path.read_text()) if state_path.exists() else {}
    now = dt.datetime.now(dt.UTC)
    # The site's own count has a state of its own: a day whose fetch failed is asked for again, and Cloudflare
    # keeps it longer than the rest. It goes first, since the rest may stop at Cloudflare's limit on queries.
    failed = []
    for day in days_to_fetch(state.get("reads_fetched", {}), now, COUNTING, READS_REACH):
        reads = reads_between(secret, day, *bounds(day))
        if reads is None:
            failed.append(day)
            continue
        write_lines(folder / "raw/reads" / f"{day}.jsonl", reads)
        state.setdefault("reads_fetched", {})[day.isoformat()] = now.isoformat()
        state_path.write_text(json.dumps(state, indent=2) + "\n")
        print(f"{day}: {len(reads)} pages in the site's own count")
    for day in days_to_fetch(state.get("fetched", {}), now):
        start, end = bounds(day)
        requests = [flatten(row, REQUEST_DIMENSIONS, day) for row in requests_between(secret, start, end)]
        requests_path = folder / "raw/requests" / f"{day}.jsonl"
        last = state.get("fetched", {}).get(day.isoformat())
        if last:
            requests = keep_better(read_lines(requests_path), requests, dt.datetime.fromisoformat(last))
        loads = ask(secret, PAGELOADS, {"account": ACCOUNT, "start": stamp(start), "end": stamp(end)})
        pageloads = [flatten(row, PAGELOAD_DIMENSIONS, day) for row in loads]
        write_lines(requests_path, requests)
        write_lines(folder / "raw/pageloads" / f"{day}.jsonl", pageloads)
        state.setdefault("fetched", {})[day.isoformat()] = now.isoformat()
        state_path.write_text(json.dumps(state, indent=2) + "\n")
        sampled = max((row["sample"] for row in requests), default=1)
        print(
            f"{day}: {sum(row['count'] for row in requests)} requests in {len(requests)} groups, "
            f"{sum(row['count'] for row in pageloads)} page loads reported by browsers"
            + (f", its most sampled hour 1 in {sampled:g}" if sampled > 1 else "")
        )
    print(f"Kept in {folder}")
    if failed:
        sys.exit(f"The site's own count was not fetched for {len(failed)} days. Run `collect` again.")


def classify(user_agent: str, rules: list[dict]) -> tuple[str, str] | None:
    """The kind and name of the first rule a user agent matches, or nothing for what looks like a person's browser."""
    for rule in rules:
        if re.search(rule["pattern"], user_agent, re.IGNORECASE):
            return rule["kind"], rule["name"]
    if not user_agent.startswith("Mozilla/"):
        return "script", user_agent.split("/")[0][:40] or "no user agent"
    return None


def network_kind(asn: str, rules: list[dict]) -> tuple[str, str] | None:
    """The kind and name of the rule that lists a network's number, or nothing for one people read from."""
    for rule in rules:
        if asn in {str(number) for number in rule["asns"]}:
            return rule["kind"], rule["name"]
    return None


def connect():
    """DuckDB with the views of views.sql over the store, the owner's addresses and each user agent's kind."""
    import duckdb  # Here, so that `collect` needs nothing uv has to install.

    folder = store()
    if not list((folder / "raw/requests").glob("*.jsonl")):
        sys.exit(f"Nothing collected yet in {folder}: run `collect` first.")
    if not list((folder / "raw/reads").glob("*.jsonl")):
        # A store from before the site counted for itself. The view needs a file to read.
        write_lines(folder / "raw/reads/none.jsonl", [])
    db = duckdb.connect()
    sql = (HERE / "views.sql").read_text().replace("{raw}", str(folder / "raw").replace("'", "''"))
    staging, views = sql.split("-- THE AGENTS TABLE GOES HERE")
    db.execute(staging)
    own = [ipaddress.ip_network(network, strict=False) for network in read_own(folder)]
    db.execute("create table own_addresses (ip varchar)")
    for (address,) in db.execute("select ip from requests union select ip from reads").fetchall():
        if any(ipaddress.ip_address(address) in network for network in own):
            db.execute("insert into own_addresses values (?)", [address])
    rules = json.loads((HERE / "agents.json").read_text())["rules"]
    db.execute("create table agents (user_agent varchar, kind varchar, name varchar)")
    for (user_agent,) in db.execute("select user_agent from requests union select user_agent from reads").fetchall():
        found = classify(user_agent, rules)
        if found:
            db.execute("insert into agents values (?, ?, ?)", [user_agent, *found])
    hosts = json.loads((HERE / "networks.json").read_text())["rules"]
    db.execute("create table networks (asn varchar, kind varchar, name varchar)")
    for (asn,) in db.execute("select distinct asn from reads").fetchall():
        found = network_kind(asn, hosts)
        if found:
            db.execute("insert into networks values (?, ?, ?)", [asn, *found])
    db.execute(views)
    return db


def table(db, title: str, query: str, parameters: list | None = None) -> None:
    result = db.execute(query, parameters or [])
    names = [column[0] for column in result.description]
    rows = [["" if cell is None else str(cell) for cell in row] for row in result.fetchall()]
    print(f"\n## {title}\n")
    if not rows:
        print("Nothing.")
        return
    widths = [max(len(name), *(len(row[i]) for row in rows)) for i, name in enumerate(names)]
    # Numbers to the right, words to the left.
    right = [all(re.fullmatch(r"-?[\d.,]+%?", row[i]) or not row[i] for row in rows) for i in range(len(names))]
    for line in [names, ["-" * width for width in widths], *rows]:
        cells = [cell.rjust(widths[i]) if right[i] else cell.ljust(widths[i]) for i, cell in enumerate(line)]
        print("  ".join(cells).rstrip())


def report(arguments: argparse.Namespace) -> None:
    if arguments.collect:
        try:
            collect(arguments)
        except (SystemExit, OSError) as error:
            print(f"Not everything was collected, so the latest numbers may be missing: {error}")
        print()
    db = connect()
    last = dt.date.fromisoformat(arguments.to) if arguments.to else dt.datetime.now(PACIFIC).date()
    first = dt.date.fromisoformat(arguments.since) if arguments.since else last - dt.timedelta(days=arguments.days - 1)
    span = [first, last]
    print(f"# eastbaytrams.org, {first} to {last}, Pacific days")
    print("\nReaders are the site's own count: quote these. People are from Cloudflare's records, which reach back to")
    print("the launch and cannot tell a reader from a bot driving a browser.")
    table(
        db,
        "Readers each day",
        """select day,
              count(*) filter (class = 'human') as readers,
              coalesce(sum(pages) filter (class = 'human'), 0) as their_pages,
              count(*) filter (class = 'human' and pages > 1) as read_more_than_one,
              count(*) filter (class = 'human' and bay_area) as bay_area_readers,
              coalesce(sum(pages) filter (class = 'own'), 0) as own_pages,
              count(*) filter (class = 'bot') as bots_in_browsers
           from readers where day between ? and ? group by day order by day""",
        span,
    )
    table(
        db,
        "Pages readers read",
        """select path, cast(sum(sample) as bigint) as views, count(distinct ip) as readers
           from reads_sorted where class = 'human' and not missing and day between ? and ?
           group by path order by views desc, path limit 25""",
        span,
    )
    table(
        db,
        "Where readers are",
        """select country, region, city, count(*) as reader_days, sum(pages) as pages
           from readers where class = 'human' and day between ? and ?
           group by all order by reader_days desc, pages desc limit 25""",
        span,
    )
    table(
        db,
        "What sent readers: the first page elsewhere that linked each to the site that day",
        """select coalesce(nullif(came_from, ''), '(none: typed, a bookmark, an app)') as came_from,
              count(*) as reader_days, sum(pages) as pages
           from readers where class = 'human' and day between ? and ?
           group by all order by reader_days desc, pages desc limit 25""",
        span,
    )
    table(
        db,
        "Missing pages readers landed on",
        """select path, cast(sum(sample) as bigint) as times from reads_sorted
           where class = 'human' and missing and day between ? and ? group by path order by times desc limit 15""",
        span,
    )
    table(
        db,
        "Each day, from Cloudflare's records: people may be bots driving a browser",
        """with sampling as (select day, max(sample) as most from requests group by day)
           select day,
              count(*) filter (class in ('human', 'likely human')) as people,
              coalesce(sum(pages) filter (class in ('human', 'likely human')), 0) as their_pages,
              count(*) filter (class = 'human') as people_who_sent_a_report,
              count(*) filter (class in ('human', 'likely human') and bay_area) as bay_area_people,
              coalesce(sum(pages) filter (class = 'own'), 0) as own_pages,
              coalesce(sum(page_requests) filter (class in ('bot', 'pretender')), 0) as bot_page_requests,
              any_value(case when most > 1 then 'estimate: 1 in ' || cast(most as integer) else 'exact' end)
                  as most_sampled_hour
           from visitors join sampling using (day) where day between ? and ? group by day order by day""",
        span,
    )
    table(
        db,
        "Link previews: a link to the site pasted into a message or a post, and what it led to",
        """select name, day, path, colo as data_center, sum(count) as requests from pageviews
           where kind = 'link preview' and day between ? and ? group by all order by day, requests desc""",
        span,
    )
    if not arguments.full:
        print("\n`--full` adds each reader and person, the bots, and Cloudflare's records by page and place.")
        return
    table(
        db,
        "Each reader, for checking the sorting",
        """select day, class, name, city, asn as network_number, network, pages, left(came_from, 40) as came_from,
              left(user_agent, 60) as user_agent
           from readers where class <> 'own' and day between ? and ? order by day, class, pages desc limit 80""",
        span,
    )
    table(
        db,
        "Pages people read, from Cloudflare's records",
        """select path, sum(count) as views, count(distinct ip) as people
           from pageviews where class in ('human', 'likely human') and status = 200 and day between ? and ?
           group by path order by views desc, path limit 25""",
        span,
    )
    table(
        db,
        "Where people are, from Cloudflare's records",
        """select country, case when bay_area then 'San Jose (Bay Area, roughly)' else colos end as data_center,
              count(*) as visitor_days, sum(pages) as pages
           from visitors where class in ('human', 'likely human') and day between ? and ?
           group by all order by visitor_days desc, pages desc limit 20""",
        span,
    )
    table(
        db,
        "Each person, from Cloudflare's records, for checking the sorting",
        """select day, class, country, colos, pages, beacons, assets, not_found, left(user_agent, 90) as user_agent
           from visitors where class in ('human', 'likely human') and day between ? and ?
           order by day, pages desc limit 60""",
        span,
    )
    table(
        db,
        "Where browsers came from, as the analytics script reported it (the owner's visits are in these)",
        """select coalesce(nullif(referer_host, ''), '(none: typed, a bookmark, an app)') as from_site,
              sum(count) as page_loads, sum(visits) as visits
           from pageloads where referer_host <> 'eastbaytrams.org' and day between ? and ?
           group by all order by page_loads desc limit 20""",
        span,
    )
    table(
        db,
        "Entry pages, as the analytics script reported it (the owner's visits are in these)",
        """select path, sum(visits) as visits from pageloads where visits > 0 and day between ? and ?
           group by path order by visits desc limit 15""",
        span,
    )
    table(
        db,
        "Bots, by kind",
        """select kind, name, count(distinct ip) as addresses, sum(page_requests) as page_requests,
              sum(requests) as all_requests, sum(not_found) as not_found
           from visitors where class in ('bot', 'pretender') and day between ? and ?
           group by all order by page_requests desc, all_requests desc limit 40""",
        span,
    )
    table(
        db,
        "Missing pages people asked for",
        """select left(path, 100) as path, sum(count) as times from pageviews
           where class in ('human', 'likely human') and status = 404 and day between ? and ?
           group by path order by times desc limit 15""",
        span,
    )
    table(
        db,
        "Browser-like user agents sorted as bots because they loaded no scripts or styles",
        """select left(user_agent, 100) as user_agent, count(distinct ip) as addresses,
              sum(page_requests) as page_requests, string_agg(distinct country, ' ') as countries
           from visitors where class = 'pretender' and day between ? and ?
           group by all order by page_requests desc limit 25""",
        span,
    )
    table(
        db,
        "The check: page loads the analytics script reported, against requests that carried its report",
        """select day,
              (select coalesce(sum(count), 0) from pageloads p where p.day = v.day) as script_page_loads,
              coalesce(sum(beacons), 0) as reports_received,
              coalesce(sum(beacons) filter (class = 'own'), 0) as from_own_addresses
           from visitors v where day between ? and ? group by day order by day""",
        span,
    )


def sql(arguments: argparse.Namespace) -> None:
    table(connect(), arguments.query, arguments.query)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    commands = parser.add_subparsers(required=True)
    commands.add_parser("collect", help="fetch the days the store lacks").set_defaults(run=collect)
    reporting = commands.add_parser("report", help="collect, then print the numbers for a span of days")
    reporting.add_argument("--days", type=int, default=7, help="how many days, ending today (default 7)")
    reporting.add_argument("--since", metavar="YYYY-MM-DD", help="the first day, in place of --days")
    reporting.add_argument("--to", metavar="YYYY-MM-DD", help="the last day (default today)")
    reporting.add_argument("--full", action="store_true", help="add the tables for checking the sorting, and the bots")
    reporting.add_argument("--no-collect", dest="collect", action="store_false", help="only what is already kept")
    reporting.set_defaults(run=report)
    asking = commands.add_parser("sql", help="run one query over the views")
    asking.add_argument("query")
    asking.set_defaults(run=sql)
    arguments = parser.parse_args()
    arguments.run(arguments)


if __name__ == "__main__":
    main()
