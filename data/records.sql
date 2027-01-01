-- Built by data/build_records.py from data/schemas/: do not edit. A table for each kind of record, with the
-- fields, the names and the nesting of its schema, which describes each field. views.sql reads these.

create schema records;

create table records.claims as
from read_json('data/evidence/claims/*/*.json', columns = {
    "id": 'VARCHAR',
    "source": 'VARCHAR',
    "url": 'VARCHAR',
    "access": 'VARCHAR',
    "issued": 'VARCHAR',
    "headline": 'VARCHAR',
    "locator": 'VARCHAR',
    "quote": 'VARCHAR',
    "statement": 'VARCHAR',
    "unnamed": 'BOOLEAN',
    "medium": 'VARCHAR',
    "accessed": 'VARCHAR',
    "context": 'VARCHAR'
});

create table records.sources as
from read_json('data/evidence/sources/*.json', columns = {
    "id": 'VARCHAR',
    "type": 'VARCHAR',
    "primary": 'BOOLEAN',
    "title": 'VARCHAR',
    "creator": 'VARCHAR',
    "part of": 'VARCHAR',
    "issued": 'VARCHAR',
    "as of": 'VARCHAR',
    "url": 'VARCHAR',
    "rights": 'STRUCT("reason" VARCHAR, "evidence" VARCHAR, "holder says" VARCHAR, "license" VARCHAR, "license url" VARCHAR, "credit" VARCHAR, "checked" VARCHAR)',
    "reliability": 'VARCHAR'
});

create table records.companies as
from read_json('data/rail/companies/*.json', columns = {
    "id": 'VARCHAR',
    "name": 'VARCHAR',
    "when": 'STRUCT("on" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "from" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "to" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)))',
    "names": 'STRUCT("name" VARCHAR, "when" STRUCT("on" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "from" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "to" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))), "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))[]',
    "legal names": 'STRUCT("name" VARCHAR, "when" STRUCT("on" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "from" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "to" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))), "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))[]',
    "successor": 'STRUCT("company" VARCHAR, "when" STRUCT("on" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "from" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "to" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))), "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))',
    "page": 'STRUCT("slug" VARCHAR, "title" VARCHAR, "photo" VARCHAR, "summary" VARCHAR, "began" VARCHAR, "dates" STRUCT("date" VARCHAR, "label" VARCHAR, "what" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))[], "story" STRUCT("text" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))[][], "uncertain" STRUCT("text" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))[][])'
});

create table records.neighborhoods as
from read_json('data/rail/neighborhoods/*.json', columns = {
    "id": 'VARCHAR',
    "name": 'VARCHAR',
    "towns": 'VARCHAR[]',
    "center": 'STRUCT("name" VARCHAR, "point" DOUBLE[], "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))',
    "qualifies": 'STRUCT("what" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))[]',
    "services": 'STRUCT("service" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))[]',
    "tracts": 'STRUCT("name" VARCHAR, "seller" VARCHAR, "on sale" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))[]',
    "traces": 'VARCHAR[]',
    "page": 'STRUCT("slug" VARCHAR, "photo" VARCHAR, "summary" VARCHAR, "dates" STRUCT("date" VARCHAR, "label" VARCHAR, "what" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))[], "story" STRUCT("text" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))[][])'
});

create table records.photos as
from read_json('data/rail/photos/*.json', columns = {
    "id": 'VARCHAR',
    "title": 'VARCHAR',
    "shows": 'VARCHAR',
    "kind": 'VARCHAR',
    "weak": 'VARCHAR',
    "repeat of": 'VARCHAR',
    "caption": 'VARCHAR',
    "printed in": 'STRUCT("source" VARCHAR, "issued" VARCHAR, "locator" VARCHAR)',
    "url": 'VARCHAR',
    "file": 'VARCHAR',
    "whole page": 'BOOLEAN',
    "crop": 'DOUBLE[]',
    "turn": 'INTEGER',
    "quality": 'VARCHAR',
    "holder": 'VARCHAR',
    "maker": 'VARCHAR',
    "date": 'VARCHAR',
    "date from": 'VARCHAR',
    "rights": 'STRUCT("reason" VARCHAR, "evidence" VARCHAR, "holder says" VARCHAR, "license" VARCHAR, "license url" VARCHAR, "credit" VARCHAR, "checked" VARCHAR)',
    "place": 'STRUCT("where" VARCHAR, "town" VARCHAR, "sure" VARCHAR, "point" DOUBLE[], "facing" VARCHAR, "from" VARCHAR)',
    "cars": 'STRUCT("type" VARCHAR, "power" VARCHAR, "company" VARCHAR, "service" VARCHAR, "number" VARCHAR)[]',
    "tracks": 'VARCHAR[]',
    "services": 'VARCHAR[]',
    "traces": 'VARCHAR[]',
    "companies": 'VARCHAR[]',
    "neighborhoods": 'VARCHAR[]'
});

create table records.services as
from read_json('data/rail/services/*.json', columns = {
    "id": 'VARCHAR',
    "type": 'VARCHAR',
    "when": 'STRUCT("on" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "from" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "to" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)))',
    "names": 'STRUCT("number" VARCHAR, "name" VARCHAR, "when" STRUCT("on" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "from" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "to" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))), "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))[]',
    "operators": 'STRUCT("company" VARCHAR, "when" STRUCT("on" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "from" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "to" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))), "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))[]',
    "routings": 'STRUCT("when" STRUCT("on" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "from" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "to" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))), "runs" STRUCT("legs" STRUCT("track" VARCHAR, "between" VARCHAR[], "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))[], "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN), "goes on" STRUCT("at" VARCHAR, "where" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))[])[], "incomplete" STRUCT("basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)))[]',
    "stub": 'STRUCT("tracks" STRUCT("track" VARCHAR, "between" VARCHAR[])[], "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))',
    "page": 'STRUCT("slug" VARCHAR, "title" VARCHAR, "photo" VARCHAR, "story" STRUCT("text" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))[][], "caveat" STRUCT("text" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))[])'
});

create table records.streets as
from read_json('data/rail/streets/*.json', columns = {
    "id": 'VARCHAR',
    "street": 'VARCHAR',
    "town": 'VARCHAR',
    "today": 'STRUCT("name" VARCHAR, "towns" VARCHAR[], "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))[]',
    "formerly": 'STRUCT("names" VARCHAR[], "towns" VARCHAR[], "between" VARCHAR[], "where" VARCHAR, "until" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))[]'
});

create table records.towns as
from read_json('data/rail/towns/*.json', columns = {
    "id": 'VARCHAR',
    "name": 'VARCHAR',
    "type": 'VARCHAR',
    "page": 'STRUCT("slug" VARCHAR, "photo" VARCHAR, "first" STRUCT("date" VARCHAR, "label" VARCHAR, "what" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "last" STRUCT("date" VARCHAR, "label" VARCHAR, "what" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "story" STRUCT("text" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))[][])'
});

create table records.tracks as
from read_json('data/rail/tracks/*.json', columns = {
    "id": 'VARCHAR',
    "name": 'VARCHAR',
    "street": 'VARCHAR',
    "town": 'VARCHAR',
    "from": 'VARCHAR',
    "to": 'VARCHAR',
    "basis": 'STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)',
    "stretches": 'STRUCT("between" VARCHAR[], "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))[]',
    "owners": 'STRUCT("company" VARCHAR, "when" STRUCT("on" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "from" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "to" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))), "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))[]',
    "use": 'STRUCT("between" VARCHAR[], "part" VARCHAR, "power" VARCHAR, "when" STRUCT("on" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "from" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)), "to" STRUCT("date" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))), "services" VARCHAR[])[]',
    "beside": 'VARCHAR[]',
    "goes on": 'STRUCT("at" VARCHAR, "where" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))[]'
});

create table records.traces as
from read_json('data/rail/traces/*.json', columns = {
    "id": 'VARCHAR',
    "status": 'VARCHAR',
    "name": 'VARCHAR',
    "kind": 'VARCHAR',
    "town": 'VARCHAR',
    "where": 'VARCHAR',
    "point": 'DOUBLE[]',
    "part of": 'VARCHAR',
    "services": 'VARCHAR[]',
    "hearsay": 'VARCHAR',
    "basis": 'STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN)',
    "rejection": 'STRUCT("rule" VARCHAR, "reasoning" VARCHAR, "reopen" VARCHAR)',
    "page": 'STRUCT("slug" VARCHAR, "title" VARCHAR, "summary" VARCHAR, "story" STRUCT("text" VARCHAR, "basis" STRUCT("claims" VARCHAR[], "against" VARCHAR[], "reasoning" VARCHAR, "inferred" BOOLEAN))[][], "photo" VARCHAR)'
});

create table records.photo_images as
select entry.key as id, unnest(entry.value)
from (
    select unnest(map_entries(json)) as entry
    from read_json('photos/images.json', records = false, columns = {json: 'MAP(VARCHAR, STRUCT("original" INTEGER[], "path" VARCHAR, "widths" INTEGER[], "pixels" INTEGER[]))'})
);
