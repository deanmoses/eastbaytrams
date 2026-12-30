"""Check that the views in views.sql fit the records' schemas, and read the records whole.

    uv run --locked python data/check_views.py

A path to a field that is not there gives null and no error, so a field renamed in a schema would empty a column without
a word. So this makes records from the schemas in `schemas/`, with every field filled, and runs the views over them: a
column of staging with nothing in it reads a field that no schema has. A field that no record uses is no fault.

Then it runs the views over the records themselves: their counts against the files, each date read as days, and each
question written out in the header of views.sql. `scripts/lint.sh` runs it with the DuckDB that uv.lock holds.
"""

import json
import os
import re
import sys
import tempfile
from collections.abc import Iterator
from pathlib import Path

import duckdb

HERE = Path(__file__).resolve().parent
SQL = (HERE / "views.sql").read_text()
# Where the records of each schema are, from the repo's root.
FOLDERS = {
    "claim": "data/evidence/claims/made-up",
    "source": "data/evidence/sources",
    "company": "data/rail/companies",
    "photo": "data/rail/photos",
    "service": "data/rail/services",
    "street": "data/rail/streets",
    "town": "data/rail/towns",
    "track": "data/rail/tracks",
    "trace": "data/rail/traces",
}
# What a made-up record holds where its schema asks for text of one form.
TEXTS = {
    "id": "made-up",
    "claimId": "made-up/claim",
    "date": "1905-03-07",
    "exactDate": "1905-03-07",
    "day": "2026-12-28",
}


def made_up(schema: dict, file: str, form: int) -> object:
    """A value that fills every field a schema allows. Where it allows one of several forms, `form` picks which."""
    if "$ref" in schema:
        there, _, name = schema["$ref"].partition("#/$defs/")
        there = there or file
        if name in TEXTS:
            return TEXTS[name]
        return made_up(json.loads((HERE / "schemas" / there).read_text())["$defs"][name], there, form)
    if "oneOf" in schema:
        return made_up(schema["oneOf"][form % len(schema["oneOf"])], file, form)
    if "enum" in schema:
        return schema["enum"][0]
    if "properties" in schema:
        return {name: made_up(field, file, form) for name, field in schema["properties"].items()}
    if schema.get("type") == "array":
        # Two, so that both ends of a `between` are there.
        return [made_up(schema["items"], file, form)] * 2
    if schema.get("type") == "boolean":
        return True
    if schema.get("type") == "number":
        return 1.5
    if schema.get("type") == "integer":
        return 2
    if schema.get("type") == "string":
        return "2026-12-28" if "[0-9]{4}-[0-9]{2}-[0-9]{2}" in schema.get("pattern", "") else "words"
    sys.exit(f"check_views.py cannot make up a value for this part of {file}: {json.dumps(schema)[:200]}")


def views(folder: Path) -> duckdb.DuckDBPyConnection:
    """The views over the records in a folder, since they name their files from the repo's root."""
    os.chdir(folder)
    db = duckdb.connect()
    db.execute(SQL)
    return db


def filled(value: object, name: str) -> Iterator[str]:
    """The name of each column, and each field within one, that holds something."""
    if isinstance(value, dict):
        for key, inner in value.items():
            yield from filled(inner, f"{name}.{key}")
    # False too is nothing: every made-up yes or no is a yes.
    elif value not in (None, [], False):
        yield name


def columns(db: duckdb.DuckDBPyConnection, view: str) -> Iterator[str]:
    """Every column of a view, and every field within one."""
    for name, kind, *_ in db.execute(f"describe {view}").fetchall():
        inner = db.execute(f"select unnest({name}) from {view} limit 0").description if "STRUCT" in kind else None
        yield from (f"{name}.{field[0]}" for field in inner) if inner else (name,)


def against_schemas() -> list[str]:
    """Each column of staging that reads a field no schema has, and each view that reads a layer it should not."""
    with tempfile.TemporaryDirectory() as folder:
        for kind, where in FOLDERS.items():
            file = f"{kind}.schema.json"
            schema = json.loads((HERE / "schemas" / file).read_text())
            (Path(folder) / where).mkdir(parents=True)
            for form in range(2):
                record = made_up(schema, file, form)
                (Path(folder) / where / f"{form}.json").write_text(json.dumps(record))
        # The one file the views read that is no record: what photos/publish.py stored, by a photograph's id.
        stored = json.loads((HERE / "schemas" / "photo-images.schema.json").read_text())["additionalProperties"]
        (Path(folder) / "photos").mkdir()
        (Path(folder) / "photos" / "images.json").write_text(
            json.dumps({"made-up": made_up(stored, "photo-images.schema.json", 0)})
        )
        db = views(Path(folder))
        faults = []
        listed = db.execute("select schema_name, view_name, sql from duckdb_views() where not internal").fetchall()
        for layer, view, sql in listed:
            if layer == "main" and ("raw." in sql or "->" in sql):
                faults.append(f"{view} reads the records' JSON: pick the field out in staging")
            if layer != "staging":
                continue
            name = f"staging.{view}"
            read = db.execute(f"select * from {name}")
            names = [column[0] for column in read.description]
            held = {f for row in read.fetchall() for n, v in zip(names, row, strict=True) for f in filled(v, n)}
            faults += [
                f"{name}.{c} is always empty: no schema has its field" for c in columns(db, name) if c not in held
            ]
        db.close()
        os.chdir(HERE.parent)
    return faults


def questions() -> list[str]:
    """The queries in the header, each a line set in by three spaces, after the command that shows how to run one."""
    header = SQL.split("-- There are three layers")[0]
    return [q for q in re.findall(r"^--   (.*)$", header, re.MULTILINE) if not q.startswith("duckdb ")]


def against_records() -> list[str]:
    """What the views do not read of the records as they are."""
    db = views(HERE.parent)
    tracks = [json.loads(p.read_text()) for p in HERE.glob("rail/tracks/*.json")]
    ends = [
        use["when"][end] for t in tracks for use in t.get("use", []) for end in ("from", "to") if end in use["when"]
    ]
    wanted = {
        "select count(*) from dates": len(ends),
        "select count(*) from evidence": sum(len(end.get("basis", {}).get("claims", [])) for end in ends),
        "select count(*) from claims": len(list(HERE.glob("evidence/claims/*/*.json"))),
        "select count(*) from sources": len(list(HERE.glob("evidence/sources/*.json"))),
        "select count(*) from companies": len(list(HERE.glob("rail/companies/*.json"))),
        "select count(*) from photos": len(list(HERE.glob("rail/photos/*.json"))),
        "select count(*) from photos where has_copy": sum(
            "path" in image for image in json.loads((HERE / "../photos/images.json").read_text()).values()
        ),
        "select count(*) from services": len(list(HERE.glob("rail/services/*.json"))),
        "select count(*) from street_names": sum(
            len(json.loads(p.read_text())["formerly"]) for p in HERE.glob("rail/streets/*.json")
        ),
        "select count(*) from towns": len(list(HERE.glob("rail/towns/*.json"))),
        "select count(*) from tracks": len(tracks),
        "select count(*) from traces": len(list(HERE.glob("rail/traces/*.json"))),
        # Every claim a record names is there, and a date has at least one end that can be compared.
        "select count(*) from cites where claim not in (select id from claims)": 0,
        "select count(*) from dates where earliest is null and latest is null": 0,
    }
    faults = []
    for query, count in wanted.items():
        found = db.execute(query).fetchone()[0]
        if found != count:
            faults.append(f"{query}: {found}, and it should be {count}")
    asked = questions()
    if not asked:
        faults.append("no question found in the header")
    for query in asked:
        try:
            db.execute(query).fetchall()
        except duckdb.Error as error:
            faults.append(f"{query}\n    {error}")
    return faults


def main() -> None:
    try:
        faults = against_schemas() + against_records()
    except duckdb.Error as error:
        faults = [str(error)]
    if faults:
        sys.exit("data/views.sql is at fault:\n  " + "\n  ".join(faults))
    print("The views fit the schemas and read every record.")


if __name__ == "__main__":
    main()
