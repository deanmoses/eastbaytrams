-- The records in data/rail/ and data/evidence/ as tables, for questions across them. Nothing is built or stored:
-- each query reads the files as they are. Run from the repo's root, with DuckDB from `brew install duckdb`:
--
--   duckdb -init data/views.sql -c "from dates where track = 'ot-euclid'"
--
-- Dates that rest on one source alone, or on none:
--   select track, event, date, part from dates where sources < 2
-- Dates no source of the time gives:
--   select track, event, date, claims from dates where primary_sources = 0
-- What a date rests on, in the source's words:
--   select event, date, claim, quote, statement, url from evidence where track = 'ot-euclid'
-- Every claim that names a place, cited or not:
--   select id, coalesce(quote, statement) from claims where concat_ws(' ', id, quote, statement, context) ilike '%euclid%'
-- Claims that no record rests on, which may disagree with what the data says:
--   from claims where not cited
-- Services sure to have been running on a day:
--   select id, began.date, ended.date from services where began.latest <= '1915-06-01' and ended.earliest >= '1915-06-01'
-- Those that may have been, which counts each whose first or last day is not known:
--   select id from services where (began.earliest > '1915-06-01') is not true and (ended.latest < '1915-06-01') is not true
-- Traces that rest on hearsay or on one source alone:
--   select id, town, sources, hearsay from traces where status = 'published' and (hearsay is not null or sources < 2)
-- Candidates that were judged and are no trace, with why, and what would overturn it:
--   select id, town, rejected_by, rejection, reopen from traces where status = 'rejected'
-- Every stair and path, by town, with the wider trace each is part of:
--   select town, id, part_of from traces where kind = 'path' and status = 'published' order by town, id
-- Every service that rode a track:
--   select distinct service from legs where track = 'ot-telegraph'
-- Photographs taken on a track's street, oldest first:
--   select id, date, place, sure from photos where list_contains(tracks, 'ot-telegraph-ave') order by date
-- Copy that names no claim, a page at a time:
--   select kind, record, field, paragraph, passage, text from passages where len(claims) = 0 order by all
-- Pages whose story is still to be converted:
--   select distinct kind, record from passages where not is_cut
-- Photographs no page can show, for want of a copy:
--   select id, file from photos where not has_copy
-- Photographs by the work they were printed in:
--   select printed_in, count(*) from photos where printed_in is not null group by all order by 2 desc
-- What a street was called on a day, where it had another name then:
--   select street, names, towns, "where", until.date from street_names where (until.latest < '1932-12-05') is not true
-- Each town's first and last tram, and the tracks that name it:
--   select name, type, first_tram.date, last_tram.date, (select count(*) from tracks where town = towns.name) from towns
--
-- There are three layers, and each reads only the one before it:
--   raw       a row for each file, with the record as JSON. It names no field.
--   staging   a view for each kind of thing. It alone knows the records' shape: a field is picked out, named and typed
--             here and nowhere else, so when a schema changes this is the one place to change.
--   main      the views to ask, above. They read staging's columns, never JSON.
-- A field is read by its path, as '$.quote', which gives null where no record has it. A column DuckDB infers from the
-- files is an error as soon as the last record to use it stops. data/check_views.py holds each path to the schemas.

create schema raw;
create schema staging;

-- raw

create view raw.claims as
select filename, json as record from read_json_objects('data/evidence/claims/*/*.json', filename = true);
create view raw.sources as
select filename, json as record from read_json_objects('data/evidence/sources/*.json', filename = true);
create view raw.companies as
select filename, json as record from read_json_objects('data/rail/companies/*.json', filename = true);
create view raw.photos as
select filename, json as record from read_json_objects('data/rail/photos/*.json', filename = true);
-- What photos/publish.py stored of each photograph, which is one file and no record: a row for each id in it.
create view raw.photo_images as
select id, json_extract(json, '$."' || id || '"') as record
from (select json, unnest(json_keys(json)) as id from read_json_objects('photos/images.json'));
create view raw.services as
select filename, json as record from read_json_objects('data/rail/services/*.json', filename = true);
create view raw.streets as
select filename, json as record from read_json_objects('data/rail/streets/*.json', filename = true);
create view raw.towns as
select filename, json as record from read_json_objects('data/rail/towns/*.json', filename = true);
create view raw.tracks as
select filename, json as record from read_json_objects('data/rail/tracks/*.json', filename = true);
create view raw.traces as
select filename, json as record from read_json_objects('data/rail/traces/*.json', filename = true);

-- staging: dates
-- A date is text, as `1905`, `1909-03`, `about 1891-05-12`, `by 1903` or `after 1902-12-27`, which neither sorts nor
-- compares. `earliest` and `latest` are the first and last day it can mean, and null is no limit: `by 1903` has no
-- earliest. `about` keeps the days of the date it is about, so look at `date` before leaning on those.

create macro staging.plain(d) as regexp_replace(d, '^(about|by|after) ', '');
create macro staging.first_day(d) as try_cast(left(staging.plain(d) || '-01-01', 10) as date);
create macro staging.final_day(d) as case length(staging.plain(d))
    when 4 then try_cast(staging.plain(d) || '-12-31' as date)
    when 7 then last_day(try_cast(staging.plain(d) || '-01' as date))
    else try_cast(staging.plain(d) as date)
end;
create macro staging.earliest(d) as case when d not like 'by %' then staging.first_day(d) end;
create macro staging.latest(d) as case when d not like 'after %' then staging.final_day(d) end;
-- A `moment` of the schemas: a date with a basis of its own.
create macro staging.moment(j) as {
    'date': j->>'$.date',
    'earliest': staging.earliest(j->>'$.date'),
    'latest': staging.latest(j->>'$.date'),
    'claims': coalesce(j->>'$.basis.claims[*]', []),
    'reasoning': j->>'$.basis.reasoning'
};

-- staging: one view for each kind of thing

create view staging.claims as
select
    record->>'$.id' as id, record->>'$.source' as source, record->>'$.url' as url, record->>'$.issued' as issued,
    staging.earliest(record->>'$.issued') as issued_earliest, staging.latest(record->>'$.issued') as issued_latest,
    record->>'$.locator' as locator, record->>'$.quote' as quote, record->>'$.statement' as statement,
    record->>'$.medium' as medium, try_cast(record->>'$.accessed' as date) as accessed, record->>'$.context' as context
from raw.claims;

create view staging.sources as
select
    record->>'$.id' as id, record->>'$.type' as type, (record->>'$.primary')::boolean as is_primary,
    record->>'$.title' as title, record->>'$.creator' as creator, record->>'$.isPartOf' as part_of,
    record->>'$.issued' as issued, record->>'$.temporal' as shows_time, record->>'$.url' as url,
    record->>'$.rights.reason' as rights, record->>'$.reliability' as reliability
from raw.sources;

create view staging.companies as
select
    record->>'$.id' as id, record->>'$.name' as name,
    staging.moment(record->'$.when.on') as known_on,
    staging.moment(record->'$.when.from') as began, staging.moment(record->'$.when.to') as ended,
    record->>'$.successor.company' as successor
from raw.companies;

-- A `dated` of the schemas: something a page tells with its date. `when` is `by`, `after` or `about` where the date
-- is not outright. `source` and `url` are of one still to be converted, which has no basis.
create macro staging.dated(j) as {
    'date': j->>'$.date', 'when': j->>'$.when', 'label': j->>'$.label', 'what': j->>'$.what',
    'claims': coalesce(j->>'$.basis.claims[*]', []), 'against': coalesce(j->>'$.basis.against[*]', []),
    'reasoning': j->>'$.basis.reasoning', 'source': j->>'$.source.title', 'url': j->>'$.source.url'
};

-- A town with no page has only the first three. Its story is in staging.passages.
create view staging.towns as
select
    record->>'$.id' as id, record->>'$.name' as name, record->>'$.type' as type,
    record->>'$.page.slug' as slug, record->>'$.page.photo' as photo,
    staging.dated(record->'$.page.first') as first_tram, staging.dated(record->'$.page.last') as last_tram
from raw.towns;

-- What happened to a company and when, as its page tells it.
create view staging.company_dates as
select company, unnest(staging.dated(d))
from (select record->>'$.id' as company, unnest(record->'$.page.dates[*]') as d from raw.companies);

-- What the story of a page still to be converted rests on, as the page lists it.
create view staging.page_sources as
select kind, record, s->>'$.title' as title, s->>'$.url' as url
from (
    select 'town' as kind, record->>'$.id' as record, unnest(record->'$.page.sources[*]') as s from raw.towns
    union all select 'company', record->>'$.id', unnest(record->'$.page.sources[*]') from raw.companies
    union all select 'service', record->>'$.id', unnest(record->'$.page.sources[*]') from raw.services
);

-- The copy of the pages, a row to a passage: `field` is where in the record's `page` it is, and `paragraph` and
-- `passage` count from 1. A paragraph still to be converted is one passage with no claims, and is not `is_cut`.
create view staging.passages as
with fields as (
    select 'service' as kind, record, 'history' as field, record->'$.page.history[*]' as paragraphs from raw.services
    union all select 'service', record, 'caveat', [record->'$.page.caveat'] from raw.services
    union all select 'town', record, 'history', record->'$.page.history[*]' from raw.towns
    union all select 'company', record, 'history', record->'$.page.history[*]' from raw.companies
    union all select 'company', record, 'uncertain', record->'$.page.uncertain[*]' from raw.companies
    union all select 'trace', record, 'text', record->'$.page.text[*]' from raw.traces
), paragraphs as (
    select kind, record->>'$.id' as record, field, unnest(paragraphs) as p,
        generate_subscripts(paragraphs, 1) as paragraph
    from fields
), cut as (
    select *, json_type(p) = 'ARRAY' as is_cut,
        case when json_type(p) = 'ARRAY' then p->'$[*]' else [json_object('text', p)] end as passages
    from paragraphs where p is not null
)
select kind, record, field, paragraph, generate_subscripts(passages, 1) as passage, is_cut,
    unnest(passages)->>'$.text' as text,
    coalesce(unnest(passages)->>'$.basis.claims[*]', []) as claims,
    coalesce(unnest(passages)->>'$.basis.against[*]', []) as against,
    unnest(passages)->>'$.basis.reasoning' as reasoning
from cut;

create view staging.tracks as
select
    record->>'$.id' as id, record->>'$.name' as name, record->>'$.street' as street, record->>'$.town' as town,
    record->>'$.from' as starts_at, record->>'$.to' as ends_at,
    coalesce(record->>'$.basis.claims[*]', []) as claims, record->>'$.basis.reasoning' as reasoning
from raw.tracks;

-- A street's historic names, a row for each name on each stretch. `until` is when the name went.
create view staging.street_names as
select
    id, street, town, coalesce(n->>'$.names[*]', []) as names, coalesce(n->>'$.towns[*]', []) as towns,
    n->>'$.between[0]' as between_start, n->>'$.between[1]' as between_end, n->>'$.where' as "where",
    staging.moment(n->'$.until') as until,
    coalesce(n->>'$.basis.claims[*]', []) as claims, n->>'$.basis.reasoning' as reasoning
from (
    select record->>'$.id' as id, record->>'$.street' as street, record->>'$.town' as town,
        unnest(record->'$.formerly[*]') as n
    from raw.streets
);

create view staging.track_owners as
select
    track, o->>'$.company' as company, staging.moment(o->'$.when.on') as known_on,
    staging.moment(o->'$.when.from') as began, staging.moment(o->'$.when.to') as ended,
    coalesce(o->>'$.basis.claims[*]', []) as claims, o->>'$.basis.reasoning' as reasoning
from (select record->>'$.id' as track, unnest(record->'$.owners[*]') as o from raw.tracks);

create view staging.track_uses as
select
    track, u->>'$.power' as power, u->>'$.part' as part,
    u->>'$.between[0]' as between_start, u->>'$.between[1]' as between_end, staging.moment(u->'$.when.on') as known_on,
    staging.moment(u->'$.when.from') as began, staging.moment(u->'$.when.to') as ended
from (select record->>'$.id' as track, unnest(record->'$.use[*]') as u from raw.tracks);

create view staging.services as
select
    record->>'$.id' as id, record->>'$.type' as type, staging.moment(record->'$.when.on') as known_on,
    staging.moment(record->'$.when.from') as began, staging.moment(record->'$.when.to') as ended,
    -- A stub is known only from its rails.
    coalesce(json_exists(record, '$.stub'), false) as is_stub
from raw.services;

create view staging.service_names as
select
    service, n->>'$.number' as number, n->>'$.name' as name, staging.moment(n->'$.when.on') as known_on,
    staging.moment(n->'$.when.from') as began, staging.moment(n->'$.when.to') as ended,
    coalesce(n->>'$.basis.claims[*]', []) as claims
from (select record->>'$.id' as service, unnest(record->'$.names[*]') as n from raw.services);

create view staging.service_operators as
select
    service, o->>'$.company' as company, staging.moment(o->'$.when.on') as known_on,
    staging.moment(o->'$.when.from') as began, staging.moment(o->'$.when.to') as ended,
    coalesce(o->>'$.basis.claims[*]', []) as claims
from (select record->>'$.id' as service, unnest(record->'$.operators[*]') as o from raw.services);

-- The tracks a service rode, in order within a run. `routing` and `run` count from 1 within the service.
create view staging.service_legs as
with routings as (
    select record->>'$.id' as service, unnest(record->'$.routings[*]') as r,
        generate_subscripts(record->'$.routings[*]', 1) as routing
    from raw.services
),
runs as (
    select service, routing, r, unnest(r->'$.runs[*]') as n, generate_subscripts(r->'$.runs[*]', 1) as run from routings
),
legs as (
    select service, routing, run, r, unnest(n->'$.legs[*]') as l, generate_subscripts(n->'$.legs[*]', 1) as leg from runs
)
select
    service, routing, run, leg, l->>'$.track' as track,
    l->>'$.between[0]' as between_start, l->>'$.between[1]' as between_end, staging.moment(r->'$.when.on') as known_on,
    staging.moment(r->'$.when.from') as began, staging.moment(r->'$.when.to') as ended
from legs;

create view staging.traces as
select
    record->>'$.id' as id, record->>'$.status' as status, record->>'$.name' as name, record->>'$.kind' as kind,
    record->>'$.town' as town, record->>'$.rejection.rule' as rejected_by,
    record->>'$.rejection.reasoning' as rejection, record->>'$.rejection.reopen' as reopen,
    record->>'$.partOf' as part_of, record->>'$.where' as place, (record->>'$.point[0]')::double as longitude,
    (record->>'$.point[1]')::double as latitude, coalesce(record->>'$.services[*]', []) as services,
    record->>'$.hearsay' as hearsay, coalesce(record->>'$.basis.claims[*]', []) as claims,
    coalesce(record->>'$.basis.against[*]', []) as against, record->>'$.basis.reasoning' as reasoning,
    coalesce((record->>'$.basis.inferred')::boolean, false) as is_inferred,
    record->>'$.page.slug' as slug, record->>'$.page.title' as title, record->>'$.page.summary' as summary,
    coalesce(record->>'$.page.text[*]', []) as story, record->>'$.page.photo' as photo
from raw.traces;

-- A photograph's `date` is plain, and `when` is `by`, `after` or `about` where it is not outright. `printed_in` is a
-- source's id.
create view staging.photos as
select
    record->>'$.id' as id, record->>'$.title' as title, record->>'$.shows' as shows, record->>'$.kind' as kind,
    record->>'$.weak' as weak, record->>'$."repeat of"' as repeat_of, record->>'$.caption' as caption,
    record->>'$."printed in".source' as printed_in, try_cast(record->>'$."printed in".issued' as date) as printed_issued,
    record->>'$."printed in".locator' as printed_locator, record->>'$.page' as page, record->>'$.file' as file,
    coalesce((record->>'$."whole page"')::boolean, false) as is_whole_page,
    case when (record->'$.crop') is not null then (record->>'$.crop[*]')::double[] end as crop, (record->>'$.turn')::integer as turn,
    record->>'$.quality' as quality, record->>'$.holder' as holder, record->>'$.maker' as maker,
    record->>'$.date' as date, record->>'$.when' as "when", record->>'$."date from"' as date_from,
    record->>'$.rights.reason' as rights, record->>'$.rights.evidence' as rights_evidence,
    record->>'$.rights."holder says"' as holder_says, record->>'$.rights.license' as license,
    record->>'$.rights."license url"' as license_url, record->>'$.rights.credit' as credit,
    try_cast(record->>'$.rights.checked' as date) as rights_checked,
    record->>'$.place.where' as place, record->>'$.place.town' as town, record->>'$.place.sure' as sure,
    (record->>'$.place.point[0]')::double as longitude, (record->>'$.place.point[1]')::double as latitude,
    record->>'$.place.facing' as facing, record->>'$.place.from' as place_from,
    (record->'$.cars') is not null as has_cars,
    coalesce(record->>'$.tracks[*]', []) as tracks, coalesce(record->>'$.services[*]', []) as services,
    coalesce(record->>'$.traces[*]', []) as traces, coalesce(record->>'$.companies[*]', []) as companies
from raw.photos;

-- What photos/publish.py stored of a photograph. One with no `path` has no copy for the web, and is on no page.
create view staging.photo_images as
select
    id as photo, (record->>'$.original[0]')::integer as original_width,
    (record->>'$.original[1]')::integer as original_height, record->>'$.path' as path,
    (record->>'$.widths[*]')::integer[] as widths, (record->>'$.pixels[0]')::integer as width,
    (record->>'$.pixels[1]')::integer as height
from raw.photo_images;

-- Each kind of car in view in a photograph. A photograph of an empty street has `has_cars` and no row here.
create view staging.photo_cars as
select
    photo, c->>'$.type' as type, c->>'$.power' as power, c->>'$.company' as company, c->>'$.service' as service,
    c->>'$.number' as number
from (select record->>'$.id' as photo, unnest(record->'$.cars[*]') as c from raw.photos);

-- The tracks a stub stands for.
create view staging.stub_tracks as
select service, t->>'$.track' as track, t->>'$.between[0]' as between_start, t->>'$.between[1]' as between_end
from (select record->>'$.id' as service, unnest(record->'$.stub.tracks[*]') as t from raw.services);

-- Each claim a record in data/rail/ rests on, wherever in the record it is named.
create view staging.cites as
select distinct kind, record->>'$.id' as record, unnest(record->>'$..claims[*]') as claim
from (
    select 'company' as kind, record from raw.companies
    union all select 'service', record from raw.services
    union all select 'town', record from raw.towns
    union all select 'street', record from raw.streets
    union all select 'track', record from raw.tracks
    union all select 'trace', record from raw.traces
);

-- main

create view sources as from staging.sources;
create view companies as from staging.companies;
-- `has_copy` is whether a page can show it, with the size of the picture its copies are cut from.
create view photos as
select p.*, i.path is not null as has_copy, i.width, i.height, i.original_width, i.original_height
from staging.photos p left join staging.photo_images i on i.photo = p.id;
create view photo_cars as from staging.photo_cars;
create view street_names as from staging.street_names;
create view towns as from staging.towns;
create view company_dates as from staging.company_dates;
create view page_sources as from staging.page_sources;
create view passages as from staging.passages;
create view tracks as from staging.tracks;
-- `sources` counts the works a trace's claims come from: one is a single source's word. A trace whose `status` is
-- `rejected` has no page: `rejected_by` is the rule it fails, `rejection` why, and `reopen` what would overturn it.
create view traces as
select t.*, (select count(distinct c.source) from staging.claims c where list_contains(t.claims, c.id)) as sources
from staging.traces t;
create view cites as from staging.cites;
create view legs as from staging.service_legs;

create view claims as
select c.*, s.type as source_type, s.is_primary, c.id in (select claim from staging.cites) as cited
from staging.claims c left join staging.sources s on s.id = c.source;

create view services as
select
    s.*,
    (select list(distinct concat_ws(' ', n.number, n.name)) from staging.service_names n where n.service = s.id) as names,
    (select list(distinct o.company) from staging.service_operators o where o.service = s.id) as operators
from staging.services s;

-- Each first and last day of a track's use, with the part it holds for, null where that is the whole track. `sources`
-- counts the works its claims come from, and `primary_sources` those made at the time.
create view dates as
with ends as (
    select track, 'opened' as event, power, part, between_start, between_end, unnest(began) from staging.track_uses
    union all
    select track, 'closed', power, part, between_start, between_end, unnest(ended) from staging.track_uses
)
select
    track, event, date, earliest, latest, power,
    coalesce(part, between_start || ' to ' || between_end) as part, claims, reasoning,
    (select count(distinct c.source) from claims c where list_contains(ends.claims, c.id)) as sources,
    (select count(distinct c.source) from claims c where list_contains(ends.claims, c.id) and c.is_primary)
        as primary_sources
from ends
where date is not null;

-- Each date with each claim it rests on.
create view evidence as
select
    d.track, d.event, d.date, d.part, d.reasoning, c.id as claim, c.source, c.source_type, c.is_primary, c.medium,
    c.issued, c.quote, c.statement, c.context, c.url
from (select *, unnest(claims) as claim_id from dates) d left join claims c on c.id = d.claim_id;
