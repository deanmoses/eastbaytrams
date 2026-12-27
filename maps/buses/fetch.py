"""Fetch what build.py needs: AC Transit's bus routes and the Census street files.

    python3 fetch.py            download whatever is not in .cache/ yet
    python3 fetch.py --refresh  download AC Transit's feed again, to pick up a new timetable

Everything goes in .cache/, which git ignores. Nothing downloaded is committed.

  .cache/gtfs/       AC Transit's GTFS feed, unpacked
  .cache/gtfs.json   where and when the feed was fetched, and the date the server gives for the file
  .cache/tl_*_edges  the US Census Bureau's TIGER/Line street files for Alameda and Contra Costa
                     counties, used only to name the cross streets where a shared stretch starts and ends

The feed's address is read off AC Transit's own page of data downloads each time, because the link there
carries a key that AC Transit may change. No personal details are sent: the requests carry only a
generic client name. Uses only the Python standard library.
"""

import datetime
import json
import re
import sys
import urllib.request
import zipfile
from pathlib import Path

HERE = Path(__file__).parent
CACHE = HERE / ".cache"
# AC Transit's page of data downloads. Its "General Transit Feed Specification" paragraph links to the feed.
PAGE = "https://www.actransit.org/data-api-resource-center"
FEED_LINK = re.compile(r'href="(https?://api\.actransit\.org/transit/gtfs/download[^"]*)"')
# The terms the feed is offered under, linked from PAGE.
TERMS = "https://www.actransit.org/data-terms-and-conditions/"
CLIENT = {"User-Agent": "bus-overlap-build"}
TIGER_YEAR = 2024
COUNTIES = ["06001", "06013"]  # Alameda, Contra Costa
TIGER = "https://www2.census.gov/geo/tiger/TIGER{year}/EDGES/tl_{year}_{county}_edges.zip"


def get(url):
    """Return the body and the headers of a page or file."""
    with urllib.request.urlopen(urllib.request.Request(url, headers=CLIENT)) as response:
        return response.read(), response.headers


def fetch_feed():
    page, _ = get(PAGE)
    link = FEED_LINK.search(page.decode("utf-8", "replace"))
    if not link:
        sys.exit(f"fetch: no link to the GTFS feed on {PAGE}. The page has changed: find the feed's new address.")
    print("fetching the GTFS feed linked from", PAGE)
    body, headers = get(link.group(1).replace("&amp;", "&"))
    CACHE.mkdir(exist_ok=True)
    (CACHE / "gtfs.zip").write_bytes(body)
    folder = CACHE / "gtfs"
    folder.mkdir(exist_ok=True)
    with zipfile.ZipFile(CACHE / "gtfs.zip") as z:
        for name in z.namelist():
            # Unpack only plain table names, so nothing in the archive can write outside the folder.
            if re.fullmatch(r"[a-z_]+\.txt", name):
                (folder / name).write_bytes(z.read(name))
    (CACHE / "gtfs.json").write_text(
        json.dumps(
            {
                "page": PAGE,
                "terms": TERMS,
                "fetched": datetime.date.today().isoformat(),
                "file dated": headers.get("Last-Modified"),
            },
            indent=2,
        )
        + "\n"
    )


def fetch_streets():
    for county in COUNTIES:
        stem = f"tl_{TIGER_YEAR}_{county}_edges"
        if (CACHE / stem / f"{stem}.shp").exists():
            continue
        url = TIGER.format(year=TIGER_YEAR, county=county)
        print("fetching", url)
        body, _ = get(url)
        CACHE.mkdir(exist_ok=True)
        (CACHE / f"{stem}.zip").write_bytes(body)
        with zipfile.ZipFile(CACHE / f"{stem}.zip") as z:
            for name in z.namelist():
                if re.fullmatch(re.escape(stem) + r"\.[a-z.]+", name):
                    (CACHE / stem).mkdir(exist_ok=True)
                    (CACHE / stem / name).write_bytes(z.read(name))


def main():
    if "--refresh" in sys.argv or not (CACHE / "gtfs" / "shapes.txt").exists():
        fetch_feed()
    fetch_streets()
    print("fetched:", (CACHE / "gtfs.json").read_text().strip())


if __name__ == "__main__":
    main()
