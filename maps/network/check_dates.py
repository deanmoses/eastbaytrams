"""Check every opening and closing date in network.json against the claim it rests on.

A date in `network.json` names a claim in `docs/research/claims.json`: what one source
says about one event, in the source's own words. This checks that each date has a claim,
that the two agree, and that the claims file is sound.

Run it from anywhere after changing a date or a claim:

    python3 check_dates.py

Standard library only. `scripts/lint.sh` runs it. It shows that the data says what the
claim says. It cannot show that the claim's words are what the source says: only reading
the source does that.
"""

import json
import re
import sys
from pathlib import Path

from sources import load as sources_by_id

HERE = Path(__file__).parent
CLAIMS = HERE / "../../docs/research/claims.json"
EVIDENCE = HERE / "../../docs/research/line-dates-evidence.md"

# What a date in network.json must have the same as its claim. `as` and `from` say what ran.
SAME = ("date", "when", "as", "from", "source", "url")
# How a source was seen, from the scan itself down to not at all.
SEEN = ("scan", "OCR text", "reader's OCR text", "PDF text", "web page", "search snippet", "not opened")
# What a claim may hold, and what it must.
FIELDS = ("event", "about", *SAME, "words", "remark", "seen", "read", "row")
NEEDED = ("event", "about", "date", "source", "words", "seen", "read")


def faults() -> list[str]:
    """Everything wrong between the data, the claims and the sources, one line each."""
    claims = json.loads(CLAIMS.read_text())["claims"]
    sources = sources_by_id()
    network = json.loads((HERE / "network.json").read_text())
    evidence = re.sub(r"\s+", " ", EVIDENCE.read_text())
    wrong = []
    for name, claim in claims.items():
        if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)+", name):
            wrong.append(f"claim {name}: an id is lowercase words joined by hyphens")
        if stray := sorted(set(claim) - set(FIELDS)):
            wrong.append(f"claim {name}: does not take {', '.join(stray)}")
        if missing := [field for field in NEEDED if field not in claim]:
            wrong.append(f"claim {name}: needs {', '.join(missing)}")
            continue
        if claim["event"] not in ("opened", "closed"):
            wrong.append(f"claim {name}: `event` is opened or closed")
        if claim["source"] not in sources:
            wrong.append(f"claim {name}: no source {claim['source']!r} in data/evidence/sources/")
        if claim["seen"] not in SEEN:
            wrong.append(f"claim {name}: `seen` is one of {', '.join(SEEN)}")
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", claim["read"]):
            wrong.append(f"claim {name}: `read` is the day the source was read, as 2026-12-27")
        if (claim["seen"] == "not opened") != (claim["words"] == ""):
            wrong.append(f"claim {name}: has words unless the source was not opened, and then has none")
        if claim["words"] and re.sub(r"\s+", " ", claim["words"]) not in evidence:
            wrong.append(f"claim {name}: its words are not in {EVIDENCE.name}")
    for layer in ("track", "routes"):
        for line in network[layer]["lines"]:
            for event in ("opened", "closed"):
                for entry in line.get(event, []):
                    where = f"{line['id']}: {event} {entry['date']}, {entry['part']}"
                    claim = claims.get(entry.get("claim"))
                    if claim is None:
                        wrong.append(f"{where}: needs a `claim` that is in {CLAIMS.name}")
                        continue
                    if claim["event"] != event:
                        wrong.append(f"{where}: its claim {entry['claim']} is of a line {claim['event']}")
                    for field in SAME:
                        if entry.get(field) != claim.get(field):
                            mine, theirs = entry.get(field), claim.get(field)
                            wrong.append(f"{where}: `{field}` is {mine!r}, and {theirs!r} in claim {entry['claim']}")
    return wrong


def main() -> int:
    wrong = faults()
    for line in wrong:
        print(line)
    print(f"{len(wrong)} faults between network.json and {CLAIMS.name}")
    return 1 if wrong else 0


if __name__ == "__main__":
    sys.exit(main())
