"""Check that the tables and views of views.sql hold the records whole, and read a date as date-cases.json says.

    uv run --locked python data/check_views.py

The views take each record's shape from records.sql, which build_records.py makes from the schemas. This refuses:

- a records.sql or record-comments.sql that is not what the schemas now give, and a folder of records with no table;
- a view that does not load: it names a field no schema has;
- a record that is not its row: each file, and photos/images.json, is read again here and held to its row in
  `records`, so a key its schema lacks, a value DuckDB turned into another type, and a field the build left out are
  all faults;
- a date anywhere in a record that is no day of the calendar, as 1909-02-30, which a schema's pattern lets by;
- a date macro that reads a case of date-cases.json otherwise;
- a new field of a record whose name is a word of SQL;
- a view, or a column a view adds, with no comment;
- a view whose rows are not those worked out here a second time, straight from the files, and a view with no rows
  worked out at all: `rows_of_files` has them, so add to it with a view. It holds which records a view has and the
  columns the view adds or picks out. That a view passes on unchanged what `select *` or an opened list brings is
  not held: nothing here would see `select * replace (...)`;
- a question in the header of views.sql that does not run or, unless it is in NO_ANSWER, finds nothing: one that
  names a value no record has any more finds nothing and says nothing.

It does not catch a question that sorts or compares a date as it is written, or one whose logic is wrong and still
finds rows. `scripts/lint.sh` runs this with the DuckDB that uv.lock holds.
"""

import datetime
import json
import os
import re
import sys
from collections.abc import Iterator
from pathlib import Path

import build_records
import duckdb

HERE = Path(__file__).resolve().parent
SQL = (HERE / "views.sql").read_text()
# The fields of a record that are words of SQL, which a query has to put in double quotes. The header of views.sql
# names each. A new one is refused: the error DuckDB gives for one written bare does not say what is wrong, so name a
# field otherwise, or add it here and to the header if no other word will do.
QUOTED = {"from", "primary", "to", "when", "where"}
# The views that open a list into rows, each with a query that opens the same list and nothing else. A column the
# list brings has its description in the schema and needs no comment: every other column of the view does.
OPENED = {
    "track_uses": "select unnest(use, max_depth := 2) from records.tracks",
    "track_owners": "select unnest(owners, max_depth := 2) from records.tracks",
    "photo_cars": "select unnest(cars, max_depth := 2) from records.photos",
    "company_dates": "select unnest(page.dates, max_depth := 2) from records.companies",
    "street_names": "select unnest(formerly, max_depth := 2) from records.streets",
    "legs": "select unnest(routings[1].runs[1].legs, max_depth := 2) from records.services",
    "passages": "select unnest(page.story[1], max_depth := 2) from records.services",
}
# The questions of the header that may rightly find nothing, each by a few of its words.
NO_ANSWER = ["from photos where not has_copy"]


def views() -> duckdb.DuckDBPyConnection:
    """The tables and views over the records. A line of views.sql that starts with `.read` is the duckdb command's
    own, and stands for the file it names."""
    # They name their files from the repo's root.
    os.chdir(HERE.parent)
    db = duckdb.connect()
    db.execute(re.sub(r"^\.read (.*)$", lambda line: Path(line[1]).read_text(), SQL, flags=re.MULTILINE))
    return db


def files(kind: str) -> dict[str, dict]:
    """Every record of a kind as its file has it, by id."""
    _, where = build_records.RECORDS[kind]
    read = [json.loads(path.read_text()) for path in sorted(HERE.parent.glob(where))]
    return {record["id"]: record for record in read}


def held(value: object) -> object:
    """A row of a table without the fields that are null, which is how a record leaves out what it does not hold."""
    if isinstance(value, dict):
        return {name: held(inner) for name, inner in value.items() if inner is not None}
    if isinstance(value, list):
        return [held(inner) for inner in value]
    return value


def same(written: object, read: object) -> bool:
    """Whether a file's value and a row's are one. Python takes 1 for true, and a record may not."""
    if isinstance(written, dict) and isinstance(read, dict):
        return written.keys() == read.keys() and all(same(written[name], read[name]) for name in written)
    if isinstance(written, list) and isinstance(read, list):
        return len(written) == len(read) and all(same(a, b) for a, b in zip(written, read, strict=True))
    return isinstance(written, bool) == isinstance(read, bool) and written == read


def odd(written: object, read: object, at: str = "") -> str:
    """The first place a record and its row differ."""
    if isinstance(written, dict) and isinstance(read, dict):
        for name in sorted(written.keys() | read.keys()):
            if name not in written or name not in read or not same(written[name], read[name]):
                return odd(written.get(name), read.get(name), f"{at}.{name}")
    return f"`{at.lstrip('.')}`: the file has {json.dumps(written)[:80]}, and the row {json.dumps(read)[:80]}"


def against_files(db: duckdb.DuckDBPyConnection) -> list[str]:
    """Each record that is not its row in `records`, and each folder of records with no table."""
    faults = []
    known = {HERE.parent / where.split("*")[0] for _, where in build_records.RECORDS.values()}
    for folder in sorted(p for top in ("rail", "evidence") for p in (HERE / top).iterdir() if p.is_dir()):
        if folder not in known:
            faults.append(f"data/{folder.relative_to(HERE)} has no table: name it in RECORDS in build_records.py")
    _, images, stored = build_records.BY_ID
    tables = {table: files(kind) for kind, (table, _) in build_records.RECORDS.items()}
    tables[images] = {
        name: {"id": name, **image} for name, image in json.loads((HERE.parent / stored).read_text()).items()
    }
    for table, written in tables.items():
        rows = [
            held(json.loads(text))
            for (text,) in db.execute(f"select to_json(r)::varchar from records.{table} r").fetchall()
        ]
        read = {row["id"]: row for row in rows}
        if len(rows) != len(written):
            faults.append(f"records.{table} has {len(rows)} rows, and there are {len(written)} files")
        unlike = [name for name in written if not same(written[name], read.get(name))]
        faults += [
            f"records.{table}: the row of `{name}` is not its file, at {odd(written[name], read.get(name))}"
            for name in unlike[:5]
        ]
    return faults


def days_in(value: object) -> Iterator[str]:
    """Every day written in full anywhere in a record, with or without a word before it."""
    if isinstance(value, dict):
        value = list(value.values())
    if isinstance(value, list):
        for inner in value:
            yield from days_in(inner)
    elif isinstance(value, str) and re.fullmatch(r"((about|by|after) )?[0-9]{4}-[0-9]{2}-[0-9]{2}", value):
        yield value


def against_calendar() -> list[str]:
    """Each day in a record that is none, as 1909-02-30. The macros stop on one, but only where a query reads it."""
    faults = []
    for kind in build_records.RECORDS:
        for name, record in files(kind).items():
            for day in days_in(record):
                try:
                    datetime.date.fromisoformat(day[-10:])
                except ValueError:
                    faults.append(f"the {kind} `{name}` has the date `{day}`, which is no day")
    return faults


def against_cases(db: duckdb.DuckDBPyConnection) -> list[str]:
    """Each case of date-cases.json that the macros read otherwise, or that is no date of the schemas."""
    form = json.loads((HERE / "schemas/common.schema.json").read_text())["$defs"]["date"]["pattern"]
    cases = json.loads((HERE / "date-cases.json").read_text())
    faults = []
    for span in cases["spans"]:
        on, start, end = (span["when"].get(name) for name in ("on", "from", "to"))
        found = db.execute(
            # An end the case leaves out is null whole, as it is in a record's row, and not an end with no date.
            "select surely_on(w, $day), maybe_on(w, $day) from (select {"
            "'on': if($on::varchar is null, null, {'date': $on::varchar}), "
            "'from': if($start::varchar is null, null, {'date': $start::varchar}), "
            "'to': if($end::varchar is null, null, {'date': $end::varchar})} as w)",
            {"day": span["day"], "on": on, "start": start, "end": end},
        ).fetchone()
        if found != (span["surely"], span["maybe"]):
            faults.append(f"surely_on and maybe_on of {span['when']} on {span['day']} are {found}")
    for case in cases["cases"]:
        date = case["date"]
        if not re.search(form, date):
            faults.append(f"date-cases.json: `{date}` is no date of common.schema.json")
        found = db.execute("select plain(?), earliest(?)::varchar, latest(?)::varchar", [date] * 3).fetchone()
        for name, value in zip(("plain", "earliest", "latest"), found, strict=True):
            if value != case[name]:
                faults.append(f"{name}('{date}') is {value}, and date-cases.json has {case[name]}")
    return faults


def against_words(db: duckdb.DuckDBPyConnection) -> list[str]:
    """Each field of a record that is a word of SQL and is not in QUOTED, and each word there that no longer is one."""
    listed = db.execute(
        "select table_name, column_name from duckdb_columns() where schema_name = 'records' order by all"
    ).fetchall()
    words = set()
    for table, column in listed:
        # A name with a space is a plain error that names the column, so it needs no list.
        if " " in column:
            continue
        try:
            db.execute(f"select {column} from records.{table} limit 0")
        except duckdb.ParserException:
            words.add(column)
    header = SQL.split("\n.read ")[0]
    return (
        [f"the field `{word}` is a word of SQL, and is not in QUOTED in check_views.py" for word in words - QUOTED]
        + [
            f"`{word}` is in QUOTED in check_views.py, and no record has a field of that name"
            for word in QUOTED - words
        ]
        + [
            f'the header does not say that "{word}" goes in double quotes'
            for word in QUOTED
            if f'"{word}"' not in header
        ]
    )


def against_comments(db: duckdb.DuckDBPyConnection) -> list[str]:
    """Each view with no comment, and each column with none that no opened list brought."""
    named = "select view_name from duckdb_views() where schema_name = 'main' and not internal"
    bare = db.execute(f"{named} and comment is null").fetchall()
    columns = db.execute(
        "select table_name, column_name from duckdb_columns() "
        f"where schema_name = 'main' and comment is null and table_name in ({named}) order by all"
    ).fetchall()
    brought = {view: {column[0] for column in db.execute(opens).description} for view, opens in OPENED.items()}
    return [f"the view {view} has no comment" for (view,) in bare] + [
        f"the column {view}.{column} has no comment"
        for view, column in columns
        if column not in brought.get(view, set())
    ]


def claims_in(value: object) -> Iterator[str]:
    """Every claim named under a `claims` anywhere in a record."""
    if isinstance(value, dict):
        for name, inner in value.items():
            yield from inner if name == "claims" else claims_in(inner)
    elif isinstance(value, list):
        for inner in value:
            yield from claims_in(inner)


def rows_of_files() -> dict[str, list[tuple]]:
    """What the views that open a list, or say something of another record, have to hold: a query, and its rows in any
    order, worked out from the files without DuckDB."""
    records = {kind: files(kind) for kind in build_records.RECORDS}
    claims, sources = records["claim"], records["source"]
    tracks, services, photos = records["track"], records["service"], records["photo"]
    stored = json.loads((HERE / "../photos/images.json").read_text())

    def works(basis: dict, made_then: bool = False) -> int:
        """How many works the claims of a basis come from, or how many of those were made at the time."""
        found = {claims[claim]["source"] for claim in basis.get("claims", [])}
        return len({work for work in found if sources[work].get("primary")} if made_then else found)

    ends = [
        (track, event, use, use["when"][end])
        for track, record in tracks.items()
        for use in record.get("use", [])
        for end, event in (("from", "opened"), ("to", "closed"))
        if end in use["when"]
    ]
    # Every kind of record in data/rail/ that names a claim, whether or not `cites` knows of it.
    rail = [kind for kind, (_, where) in build_records.RECORDS.items() if where.startswith("data/rail/")]
    cited = {
        (kind, name, claim) for kind in rail for name, record in records[kind].items() for claim in claims_in(record)
    }
    rested_on = {claim for _, _, claim in cited}
    # The copy of each page, by where in the record's `page` it is: paragraphs, each a list of passages.
    copy = [
        (kind, name, field, [record["page"][field]] if field == "caveat" else record["page"][field])
        for kind in ("service", "town", "company", "trace", "neighborhood")
        for name, record in records[kind].items()
        for field in ("story", "caveat", "uncertain")
        if field in record.get("page", {})
    ]
    return {
        **{
            f"select id from {table}": [(name,) for name in records[kind]]
            for kind, (table, _) in build_records.RECORDS.items()
        },
        "select kind, record, claim from cites": sorted(cited),
        "select id, source_type, source_primary, cited from claims": [
            (name, sources[claim["source"]]["type"], sources[claim["source"]].get("primary"), name in rested_on)
            for name, claim in claims.items()
        ],
        # `by` has no earliest and `after` no latest, and no photograph's first day is after its last.
        "select id, has_copy, earliest is null, latest is null, earliest > latest from photos": [
            (
                name,
                "path" in stored.get(name, {}),
                photo["date"].startswith("by "),
                photo["date"].startswith("after "),
                None if photo["date"].startswith(("by ", "after ")) else False,
            )
            for name, photo in photos.items()
        ],
        "select id, q.what, sources from neighborhood_tests": [
            (name, test["what"], works(test["basis"]))
            for name, place in records["neighborhood"].items()
            for test in place["qualifies"]
        ],
        "select id, sources from traces": [
            (name, works(trace.get("basis", {}))) for name, trace in records["trace"].items()
        ],
        "select track, event, date, power, part, sources, primary_sources, earliest is null, latest is null, "
        "earliest > latest from track_dates": [
            (
                track,
                event,
                end["date"],
                use.get("power"),
                use.get("part", " to ".join(use["between"]) if "between" in use else None),
                works(end.get("basis", {})),
                works(end.get("basis", {}), made_then=True),
                end["date"].startswith("by "),
                end["date"].startswith("after "),
                None if end["date"].startswith(("by ", "after ")) else False,
            )
            for track, event, use, end in ends
        ],
        "select track, event, date, part, reasoning, claim, source, source_type, source_primary, medium, issued, "
        "quote, statement, context, url from evidence": [
            (
                track,
                event,
                end["date"],
                use.get("part", " to ".join(use["between"]) if "between" in use else None),
                end["basis"].get("reasoning"),
                claim,
                claims[claim]["source"],
                sources[claims[claim]["source"]]["type"],
                sources[claims[claim]["source"]].get("primary"),
                *(claims[claim].get(field) for field in ("medium", "issued", "quote", "statement", "context", "url")),
            )
            for track, event, use, end in ends
            for claim in end.get("basis", {}).get("claims", [])
        ],
        'select service, routing, run, leg, track, l."when"."on".date, l."when"."from".date, l."when"."to".date '
        "from legs l": [
            (
                name,
                routing,
                run,
                leg,
                ridden["track"],
                *(routed.get("when", {}).get(end, {}).get("date") for end in ("on", "from", "to")),
            )
            for name, service in services.items()
            for routing, routed in enumerate(service.get("routings", []), 1)
            for run, ran in enumerate(routed["runs"], 1)
            for leg, ridden in enumerate(ran.get("legs", []), 1)
        ],
        "select kind, record, field, paragraph, passage, text from passages": [
            (kind, name, field, paragraph, passage, one["text"])
            for kind, name, field, paragraphs in copy
            for paragraph, passages in enumerate(paragraphs, 1)
            for passage, one in enumerate(passages, 1)
        ],
        "select track, power from track_uses": [
            (t, u.get("power")) for t, r in tracks.items() for u in r.get("use", [])
        ],
        "select track, company from track_owners": [
            (t, o["company"]) for t, r in tracks.items() for o in r.get("owners", [])
        ],
        "select photo, type from photo_cars": [
            (p, c.get("type")) for p, r in photos.items() for c in r.get("cars", [])
        ],
        "select company, date from company_dates": [
            (c, d["date"]) for c, r in records["company"].items() for d in r.get("page", {}).get("dates", [])
        ],
        "select id, street, town, names, towns from street_names": [
            (s, r["street"], r.get("town"), n.get("names"), n.get("towns"))
            for s, r in records["street"].items()
            for n in r["formerly"]
        ],
        # Every date of a track has at least one end that can be compared.
        "select count(*) from track_dates where earliest is null and latest is null": [(0,)],
    }


def questions() -> list[str]:
    """The queries in the header: each line set in by three spaces or more that starts as a query does."""
    header = SQL.split("\n.read ")[0]
    return re.findall(r"^-- {3,}(select .*|from .*)$", header, re.MULTILINE)


def against_rows(db: duckdb.DuckDBPyConnection) -> list[str]:
    """Each view whose rows are not those the files give, and each question of the header that fails."""
    faults = []
    held_so = " ".join(rows_of_files())
    listed = db.execute("select view_name from duckdb_views() where schema_name = 'main' and not internal").fetchall()
    faults += [
        f"the view {view} has no rows worked out in rows_of_files in check_views.py"
        for (view,) in listed
        if not re.search(rf"\bfrom {view}\b", held_so)
    ]
    for query, wanted in rows_of_files().items():
        found = [tuple(row) for row in db.execute(query).fetchall()]
        if sorted(found, key=repr) != sorted(wanted, key=repr):
            only = sorted(set(map(repr, found)) ^ set(map(repr, wanted)))[:3]
            faults.append(f"{query}: not the rows the files give, as {only}")
    asked = questions()
    if not asked:
        faults.append("no question found in the header")
    for query in asked:
        try:
            found = db.execute(query).fetchall()
        except duckdb.Error as error:
            faults.append(f"{query}\n    {error}")
            continue
        if not found and not any(words in query for words in NO_ANSWER):
            faults.append(f"{query}\n    finds nothing: does it name a value no record has?")
    return faults


def main() -> None:
    made = {build_records.BUILT: build_records.built(), build_records.COMMENTS: build_records.comments()}
    for file, text in made.items():
        if not file.exists() or file.read_text() != text:
            sys.exit(f"data/{file.name} is not what the schemas give: run python3 data/build_records.py")
    own = "\n".join(line for line in SQL.splitlines() if not line.startswith(("--", ".read ")))
    # A comment may name a file. It ends at the first quote that is not doubled.
    own = re.sub(r"\bcomment on [^']* is '(?:[^']|'')*';", "", own)
    if re.search(r"\bread_\w+\(|\bglob\(|\.json|\.csv|\.parquet", own):
        sys.exit("data/views.sql reads a file itself: the tables of records.sql alone read the files")
    try:
        db = views()
        faults = [
            *against_files(db),
            *against_calendar(),
            *against_cases(db),
            *against_words(db),
            *against_comments(db),
            *against_rows(db),
        ]
    except duckdb.Error as error:
        faults = [str(error)]
    if faults:
        sys.exit("data/views.sql is at fault:\n  " + "\n  ".join(faults))
    print("The views hold every record as its file has it, and read a date as the cases say.")


if __name__ == "__main__":
    main()
