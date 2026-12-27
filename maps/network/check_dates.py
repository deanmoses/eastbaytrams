"""Check every opening and closing date in network.json against the research.

A date in `network.json` was copied by hand from `docs/research/line-dates.md`, whose
evidence is in `docs/research/line-dates-evidence.md`, one row for each event in each
source. This finds, for each date, a row of the evidence that gives the same date, names
a street or place of the entry, and cites the same source. A date with no such row was
miscopied, cites the wrong source, or the research has changed since.

Run it from anywhere after changing a date here or in the research:

    python3 check_dates.py            # list the dates with no row, and fail if there are any
    python3 check_dates.py --rows     # also print the row found for every date

Standard library only. It reads rows as text, so it is a loose check: it shows that the
research gives this date from this source for a street of this name, not that the row is
about the same line. `KNOWN` lists the dates that match no row for a reason.
"""

import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).parent
RESEARCH = [HERE / "../../docs/research/line-dates-evidence.md"]
MONTHS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
]

# How the research files write each source that network.json cites by id.
CITED_AS = {
    "western-railroader-news": ["Western Railroader", "WR "],
    "hanson-1959-03": ["Hanson", "Western Railroader, March 1959"],
    "hanson-1959-02": ["Hanson", "Western Railroader, Feb"],
    "hanson-1958": ["Hanson", "Western Railroader, May 1958"],
    "hanson-1954": ["Hanson", "Western Railroader, Jan"],
    "oakland-tribune": ["Tribune"],
    "wikipedia": ["Wikipedia", "WP "],
    "chicagorailfan": ["chicagorailfan"],
    # The tables that check the 1932 list give its date in the row and cite the decision it was checked against.
    "tundria-1932": ["tundria", "CPUC-"],
    "history-of-piedmont": ["historyofpiedmont", "History of Piedmont"],
    "railroad-commission": ["Railroad Commission", "Commission", "CPUC-"],
    "localwiki": ["LocalWiki"],
    "el-cerrito-chronology": ["El Cerrito", "ECHS"],
    "richmond-record-herald": ["Record-Herald"],
    "mshhig": ["mshhig"],
    "east-bay-labor-journal": ["Labor Journal"],
    "east-bay-hills-project": ["East Bay Hills Project", "eastbayhillsproject", "EBHP"],
    "sp-bulletin": ["Bulletin"],
}

# Words of a street or place name that say nothing about which one it is.
PLAIN = {
    "Street", "Avenue", "Boulevard", "Way", "Road", "East", "West", "North", "South", "The", "Ave", "St", "Blvd",
    "Oakland", "Berkeley", "Key", "Southern", "Pacific", "Route", "System", "Line", "Company",
}  # fmt: skip

# Dates with no row, as (line id, opened or closed, date): why.
KNOWN: dict[tuple[str, str, str], str] = {
    (
        "ot-grove",
        "closed",
        "1948-11-27",
    ): "the research's rows give 28 November, the first day of buses; the last cars ran the evening before",
    (
        "ot-shattuck-south",
        "closed",
        "1948-11-27",
    ): "the research's rows give 28 November, the first day of buses; the last cars ran the evening before",
    (
        "ot-telegraph",
        "closed",
        "1948-11-27",
    ): "the research's rows give 28 November, the first day of buses; the last cars ran the evening before",
    (
        "key-3",
        "closed",
        "1948-11-27",
    ): "the research's rows give 28 November, the first day of buses; the last cars ran the evening before",
    (
        "key-4",
        "closed",
        "1948-11-27",
    ): "the research's rows give 28 November, the first day of buses; the last cars ran the evening before",
    (
        "key-5",
        "closed",
        "1948-11-27",
    ): "the research's rows give 28 November, the first day of buses; the last cars ran the evening before",
    (
        "ot-oakland-linda",
        "closed",
        "1948-06",
    ): "the announcement names routes 7, 10, 11 and 12 by number, not by street",
    ("ot-grand", "closed", "1948-06"): "the announcement names routes 7, 10, 11 and 12 by number, not by street",
    ("key-11", "closed", "1948-06"): "the announcement names routes 7, 10, 11 and 12 by number, not by street",
    ("key-12", "closed", "1948-06"): "the announcement names routes 7, 10, 11 and 12 by number, not by street",
    ("ot-24th-market", "closed", "1935-10-20"): "the research's rows are headed '12 west end' and name Hollis Street",
    ("key-12", "closed", "1935-10-20"): "the research's rows are headed '12 west end' and name Hollis Street",
    ("key-berkeley", "closed", "1958-04-20"): "the research's row is headed by the trains' letters, A to F",
    ("key-claremont", "closed", "1958-04-20"): "the research's row is headed by the trains' letters, A to F",
    ("key-22nd", "closed", "1958-04-20"): "the research's row is headed by the trains' letters, A to F",
}


def written(date: str) -> list[str]:
    """Every way the research might write a date of network.json."""
    year, *rest = date.split("-")
    if not rest:
        return [year]
    month = MONTHS[int(rest[0]) - 1]
    months = {month, month[:3], month[:4], month[:3] + ".", month[:4] + "."}
    if len(rest) == 1:
        return [f"{m} {year}" for m in months] + [rf"{month[:3]}[a-z]*\.?[–-][A-Z][a-z]+\.? {year}"]
    day = str(int(rest[1]))
    us = f"{int(rest[0])}/{int(rest[1])}/{year[2:]}"
    return [f"{day} {m} {year}" for m in months] + [f"{m} {day}, {year}" for m in months] + [us]


def gives(row: str, dates: list[str]) -> bool:
    """Whether a row holds one of the ways of writing a date. A month may be the first of two, as June–July 1900."""
    return any(d in row or ("[" in d and re.search(d, row)) for d in dates)


def words(line: dict, entry: dict) -> set[str]:
    """The telling words of what an entry is about: its part, or the whole line's streets."""
    text = entry["part"]
    if text.startswith("the whole"):
        text = line["name"] + " " + " ".join(s for run in line["runs"] for s in run["streets"][1:-1])
    return set(re.findall(r"[A-Z][a-z]+|\d+(?:st|nd|rd|th)", text)) - PLAIN


def main() -> int:
    rows = [row for path in RESEARCH for row in path.read_text().split("\n") if row.strip()]
    network = json.loads((HERE / "network.json").read_text())
    missing, total = [], 0
    for layer in ("track", "routes"):
        for line in network[layer]["lines"]:
            for which in ("opened", "closed"):
                for entry in line.get(which, []):
                    total += 1
                    dates, about, cited = written(entry["date"]), words(line, entry), CITED_AS[entry["source"]]
                    found = [
                        row
                        for row in rows
                        if gives(row, dates)
                        and (not about or any(w in row for w in about))
                        and any(c in row for c in cited)
                    ]
                    key = (line["id"], which, entry["date"])
                    if "--rows" in sys.argv:
                        print(key, entry["part"], "\n   ", re.sub(r"\s+", " ", found[0])[:240] if found else "NO ROW")
                    if not found and key not in KNOWN:
                        missing.append(f"{line['id']}: {which} {entry['date']}, {entry['part']} ({entry['source']})")
    print(f"{total} dates: {total - len(missing) - len(KNOWN)} found in the research, {len(KNOWN)} known not to match")
    print(f"{len(missing)} with no row in the research")
    for line in missing:
        print("  " + line)
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main())
