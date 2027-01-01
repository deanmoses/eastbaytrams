"""Write records.sql and record-comments.sql: the records as DuckDB tables, shaped and described by their schemas.

    python3 data/build_records.py

Run it after changing a schema, and commit both files with the schema. views.sql reads the tables of records.sql and
nothing else, so a field has the name and the nesting its schema gives it. record-comments.sql gives each view of a
kind of record in views.sql, and each of its columns, its schema's description as a comment. DuckDB keeps a comment
for a column and not for a field within one, so those are described in the schema alone.

The shape comes from the schema and never from the files. DuckDB can work a shape out from the files, but that is the
shape of today's records: a field that no record uses yet would not be there, and a date would be a DATE in one place
and text in another by what happens to be written.

They are tables and not views, so the files are read once when views.sql is loaded and not again for each view a
query goes through, which made a question take twice as long and the check eight times.
"""

import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
BUILT = HERE / "records.sql"
COMMENTS = HERE / "record-comments.sql"
# The table of each schema's records, and where they are from the repo's root.
RECORDS = {
    "claim": ("claims", "data/evidence/claims/*/*.json"),
    "source": ("sources", "data/evidence/sources/*.json"),
    "company": ("companies", "data/rail/companies/*.json"),
    "neighborhood": ("neighborhoods", "data/rail/neighborhoods/*.json"),
    "photo": ("photos", "data/rail/photos/*.json"),
    "service": ("services", "data/rail/services/*.json"),
    "street": ("streets", "data/rail/streets/*.json"),
    "town": ("towns", "data/rail/towns/*.json"),
    "track": ("tracks", "data/rail/tracks/*.json"),
    "trace": ("traces", "data/rail/traces/*.json"),
}
# The one file that is no record: what photos/publish.py stored of each photograph, by its id.
BY_ID = ("photo-images", "photo_images", "photos/images.json")
PLAIN = {"string": "VARCHAR", "boolean": "BOOLEAN", "number": "DOUBLE", "integer": "INTEGER"}


def schema_of(file: str) -> dict:
    return json.loads((HERE / "schemas" / file).read_text())


def quoted(name: str) -> str:
    return '"' + name.replace('"', '""') + '"'


def type_of(schema: dict, file: str) -> str:
    """The DuckDB type that holds whatever a part of a schema allows."""
    if "$ref" in schema:
        there, _, name = schema["$ref"].partition("#/$defs/")
        there = there or file
        shared = schema_of(there)["$defs"][name]
        # Beside a $ref a schema may narrow a field of the shared part. A field of its own there would be left out.
        if not set(schema.get("properties", {})) <= set(shared.get("properties", {})):
            sys.exit(f"build_records.py: {file} adds a field beside its $ref to `{name}`, which it does not read")
        return type_of(shared, there)
    if "oneOf" in schema and "properties" in schema:
        sys.exit(f"build_records.py reads a oneOf or properties, and {file} has both: {json.dumps(schema)[:200]}")
    if "oneOf" in schema:
        # One struct with the fields of every form: a record has those of one form, and the rest are null.
        fields: dict = {}
        for form in schema["oneOf"]:
            if "properties" not in form:
                sys.exit(f"build_records.py reads a oneOf of objects alone, and {file} has: {json.dumps(form)[:200]}")
            for name, field in form["properties"].items():
                if fields.setdefault(name, field) != field:
                    sys.exit(f"build_records.py: two forms in {file} give `{name}` two shapes")
        return type_of({"properties": fields}, file)
    if "properties" in schema:
        inner = ", ".join(f"{quoted(name)} {type_of(field, file)}" for name, field in schema["properties"].items())
        return f"STRUCT({inner})"
    if schema.get("type") == "array":
        items = {type_of(item, file) for item in schema.get("prefixItems", [])}
        if "items" in schema:
            items.add(type_of(schema["items"], file))
        if len(items) == 1:
            return f"{items.pop()}[]"
    elif isinstance(schema.get("type"), str) and schema["type"] in PLAIN:
        return PLAIN[schema["type"]]
    elif "enum" in schema or "const" in schema:
        kinds = {type(value) for value in schema.get("enum", [schema.get("const")])}
        if len(kinds) == 1 and kinds <= {str, int, bool}:
            return {str: "VARCHAR", int: "INTEGER", bool: "BOOLEAN"}[kinds.pop()]
    sys.exit(f"build_records.py has no type for this part of {file}: {json.dumps(schema)[:200]}")


def described(schema: dict, file: str) -> str:
    """A part of a schema's description, or that of the part it refers to."""
    while "description" not in schema and "$ref" in schema:
        there, _, name = schema["$ref"].partition("#/$defs/")
        file = there or file
        schema = schema_of(file)["$defs"][name]
    if "description" not in schema:
        sys.exit(f"build_records.py: a field of {file} has no description, and its view's column needs one")
    return "'" + schema["description"].replace("'", "''") + "'"


def comments() -> str:
    """The whole of record-comments.sql."""
    lines = [
        "-- Built by data/build_records.py from data/schemas/: do not edit. What each schema says of its records and",
        "-- of their fields, as comments on the views of views.sql, which reads this file last.",
    ]
    for kind, (view, _) in RECORDS.items():
        file = f"{kind}.schema.json"
        schema = schema_of(file)
        lines += ["", f"comment on view {view} is {described(schema, file)};"]
        lines += [
            f"comment on column {view}.{quoted(name)} is {described(field, file)};"
            for name, field in schema["properties"].items()
        ]
    return "\n".join(lines) + "\n"


def built() -> str:
    """The whole of records.sql."""
    lines = [
        "-- Built by data/build_records.py from data/schemas/: do not edit. A table for each kind of record, with the",
        "-- fields, the names and the nesting of its schema, which describes each field. views.sql reads these.",
        "",
        "create schema records;",
    ]
    for kind, (view, files) in RECORDS.items():
        file = f"{kind}.schema.json"
        columns = [f"{quoted(name)}: '{type_of(field, file)}'" for name, field in schema_of(file)["properties"].items()]
        lines += [
            "",
            f"create table records.{view} as",
            f"from read_json('{files}', columns = {{",
            *(f"    {column}," for column in columns[:-1]),
            f"    {columns[-1]}",
            "});",
        ]
    kind, view, path = BY_ID
    stored = type_of(schema_of(f"{kind}.schema.json")["additionalProperties"], f"{kind}.schema.json")
    lines += [
        "",
        f"create table records.{view} as",
        "select entry.key as id, unnest(entry.value)",
        "from (",
        "    select unnest(map_entries(json)) as entry",
        f"    from read_json('{path}', records = false, columns = {{json: 'MAP(VARCHAR, {stored})'}})",
        ");",
    ]
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    BUILT.write_text(built())
    COMMENTS.write_text(comments())
    print(f"Wrote {BUILT.relative_to(HERE.parent)} and {COMMENTS.relative_to(HERE.parent)}.")
