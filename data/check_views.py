"""Check that the views in views.sql still read the records, after a change to the records' shape.

    uv run --locked python data/check_views.py

It counts the tracks' dates and the claims without DuckDB and compares, and runs each question written out in the
header of views.sql. `scripts/lint.sh` runs it with the DuckDB that uv.lock holds.
"""

import json
import os
import re
import sys
from pathlib import Path

import duckdb

HERE = Path(__file__).resolve().parent


def questions(sql: str) -> list[str]:
    """The queries in the header: each is the lines set in by three spaces under a line of words."""
    header = sql.split("\n\n")[0]
    # The first lines set in are the command to run, not a query.
    blocks = re.findall(r"(?:^--   .*\n?)+", header, re.MULTILINE)
    return [re.sub(r"^--   ", "", block, flags=re.MULTILINE) for block in blocks if "duckdb -init" not in block]


def main() -> None:
    # The views name their files from the repo's root.
    os.chdir(HERE.parent)
    sql = (HERE / "views.sql").read_text()
    db = duckdb.connect()
    db.execute(sql)

    tracks = [json.loads(p.read_text()) for p in HERE.glob("rail/tracks/*.json")]
    ends = [
        use["when"][end] for t in tracks for use in t.get("use", []) for end in ("from", "to") if end in use["when"]
    ]
    cited = [c for end in ends for c in end.get("basis", {}).get("claims", [])]
    wanted = {
        "select count(*) from dates": len(ends),
        "select coalesce(sum(len(claims)), 0) from dates": len(cited),
        "select count(*) from claims": len(list(HERE.glob("evidence/claims/*/*.json"))),
        "select count(*) from sources": len(list(HERE.glob("evidence/sources/*.json"))),
        "select count(*) from services": len(list(HERE.glob("rail/services/*.json"))),
        # Every claim a record names is a claim, or `cites` reads something else as one.
        "select count(*) from cites where claim not in (select id from claims)": 0,
    }
    faults = []
    for query, count in wanted.items():
        found = db.execute(query).fetchone()[0]
        if found != count:
            faults.append(f"{query}: {found}, and the files have {count}")
    if not db.execute("select count(*) from cites").fetchone()[0]:
        faults.append("cites is empty")
    asked = questions(sql)
    if not asked:
        faults.append("No question found in the header of views.sql")
    for query in asked:
        try:
            db.execute(query).fetchall()
        except duckdb.Error as error:
            faults.append(f"{query.strip()}\n    {error}")
    if faults:
        sys.exit("data/views.sql does not fit the records:\n  " + "\n  ".join(faults))
    print(f"{len(asked)} questions and {len(ends)} dates read")


if __name__ == "__main__":
    main()
