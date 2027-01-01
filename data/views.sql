-- The records in data/rail/ and data/evidence/ as tables, for questions across them. Nothing is kept on disk: each
-- run of the command reads the files as they are then, so a session left open does not see a later edit. Run from
-- the repo's root, with DuckDB from `brew install duckdb`. Give the query on the lines after the command, as here,
-- and never in `-c "..."`: the shell takes the double quotes that a name such as "part of" needs.
--
--   duckdb -init data/views.sql <<'SQL'
--   from track_dates where track = 'ot-euclid-ave';
--   SQL
--
-- End each query with a semicolon: two with none between them are a syntax error. The questions below are written
-- without one.
--
-- A file that is not valid JSON, or that has text where its field is a number or a list, stops every query: the
-- first error names it. Other misfits load without a word, and data/check_views.py finds them.
--
-- The command cuts a long answer short and says so: past 1,000 rows or 10,000 bytes it shows the first and last
-- rows, and it cuts a value at 500 characters. Ask for fewer columns or rows first. `.maxrows -1`, `.maxbytes 0` and
-- `.maxcellwidth 0`, each on a line of its own before the query, lift the three limits.
--
-- There is a view for each kind of record: claims, sources, companies, neighborhoods, photos, services, streets, towns,
-- tracks and traces. Its columns are the fields of the record's schema in data/schemas/, by the same names and with the same
-- nesting, so read the schema to learn what a view holds. A field no record of a row has is null.
--
-- Every view says what it is in a comment, and so does every column that is a record's own field or that a view
-- adds, and every function below. A field within a column has none, and neither has a column that an opened list
-- brings, as `power` in track_uses: the schema describes both.
--   select view_name, comment from duckdb_views() where schema_name = 'main' and not internal
--   select column_name, data_type, comment from duckdb_columns() where schema_name = 'main' and table_name = 'tracks'
--   select function_name, comment from duckdb_functions() where schema_name = 'main' and comment is not null
--
-- Writing a field:
--   A field within a field is reached with dots, and a list counts from 1: `basis.claims[1]`, `between[2]`.
--   A name with a space goes in double quotes: "part of".
--   So does a column whose name is a word of SQL: "when", "from", "to", "where", "primary". Bare, each is a syntax
--   error that does not say why. After a dot it needs none, so give the view a short name: `s.when.from.date`.
--   A list of things with fields of their own is opened into rows with unnest:
--     select id, unnest(owners, max_depth := 2) from tracks
--   A list no record of a row has is null, not empty: `list_contains` of it is null, so `not list_contains(...)`
--   drops the row. Write `coalesce(tracks, [])` where that matters.
--
-- A `when` has one of two forms. `when.on` is a day the fact is known to have held on, with nothing said of before or
-- after. `when.from` and `when.to` are the first and last day of a span. A row has one form and the other is null, so
-- look at both: most owners of a track are known only `on` a day.
--
-- A date is text, as `1905`, `1909-03`, `about 1891-05-12`, `by 1903` or `after 1902-12-27`. Never sort or compare
-- one as it is written: `by 1880` sorts after `1950`. `earliest(date)` and `latest(date)` are the first and last
-- day it can mean, and null is no limit: `by 1903` has no earliest. `about` keeps the days of the date it is about,
-- so look at the date itself before leaning on those. data/date-cases.json has an example of each form.
-- `surely_on(when, day)` is whether a `when` is sure to hold a day: a span with the day within it, or one known `on`
-- that very day. `maybe_on(when, day)` is whether it may, which counts each span whose first or last day is not
-- known, and each `when` that is only `on` a day, whatever the day. The day is written in full, as '1915-06-01'.
--
-- The other views are track_dates, evidence, cites, legs, passages, track_uses, track_owners, street_names,
-- company_dates, photo_cars and neighborhood_tests. track_dates and evidence hold the days of the tracks' use alone: a service's, a
-- company's and a street name's days are in their own records.
--
-- Dates that rest on one source alone, or on none:
--   select track, event, date, part from track_dates where sources < 2
-- Dates no source of the time gives:
--   select track, event, date, basis.claims from track_dates where primary_sources = 0
-- Dates that a claim disputes:
--   select track, event, date, basis.against, basis.reasoning from track_dates where len(basis.against) > 0
-- What a date rests on, in the source's words:
--   select event, date, claim, quote, statement, url from evidence where track = 'ot-euclid-ave'
-- Every claim that names a place, cited or not:
--   select id, coalesce(quote, statement) from claims where concat_ws(' ', id, quote, statement, context) ilike '%euclid%'
-- Claims that no record rests on, which may disagree with what the data says:
--   from claims where not cited
-- Services sure to have been running on a day:
--   select id, s.when.from.date, s.when.to.date from services s where surely_on(s.when, '1915-06-01')
-- Those that may have been, which counts each whose first or last day is not known:
--   select id from services s where maybe_on(s.when, '1915-06-01')
-- Traces that rest on hearsay or on one source alone:
--   select id, town, sources, hearsay from traces where status = 'published' and (hearsay is not null or sources < 2)
-- Candidates that were judged and are no trace, with why, and what would overturn it:
--   select id, town, rejection.rule, rejection.reasoning, rejection.reopen from traces where status = 'rejected'
-- Every stair and path, by town, with the wider trace each is part of:
--   select town, id, "part of" from traces where kind = 'path' and status = 'published' order by town, id
-- Every service that rode a track:
--   select distinct service from legs where track = 'ot-telegraph-ave'
-- Those that may have ridden it on a day. A leg's `when` is its routing's, which most routings lack or have only
-- `on` a day, so hold the service's own days too:
--   select distinct l.service from legs l join services s on s.id = l.service where l.track = 'ot-telegraph-ave' and maybe_on(l.when, '1915-06-01') and maybe_on(s.when, '1915-06-01')
-- The names a service ran under, and who ran it:
--   select id, [concat_ws(' ', n.number, n.name) for n in names], [o.company for o in operators] from services
-- Photographs taken on a track's street, oldest first:
--   select id, date, place."where", place.sure from photos where list_contains(tracks, 'ot-telegraph-ave') order by coalesce(earliest, latest)
-- Copy that names no claim, a page at a time:
--   select kind, record, field, paragraph, passage, text from passages where basis.claims is null order by all
-- Photographs no page can show, for want of a copy:
--   select id, file from photos where not has_copy
-- Photographs by the work they were printed in:
--   select "printed in".source, count(*) from photos where "printed in" is not null group by all order by 2 desc
-- What a street was called on a day, where it had another name then:
--   select street, names, towns, "where", until.date from street_names where (latest(until.date) < '1932-12-05') is not true
-- The neighborhoods a service is a line of, with the claims that tie it to each:
--   select n.id, s.basis.claims from neighborhoods n, unnest(n.services) as t(s) where s.service = 'key-6'
-- What each neighborhood qualifies on, and how many works say so:
--   select id, q.what, sources from neighborhood_tests
-- Each town's first and last tram, and the tracks that name it:
--   select name, type, page.first.date, page.last.date, (select count(*) from tracks where town = towns.name) from towns
--
-- data/records.sql, which data/build_records.py makes from the schemas, reads the files: a table in `records` for
-- each kind, typed by its schema and filled once as this file is loaded. This file never names a file or reads JSON.
-- It holds only what a schema cannot say: a date's first and last day, lists opened into rows, and what one record
-- says of another. Never restate a record's fields here: `select *` carries them. So a field renamed in a schema is
-- renamed here by the build, and a view below that still asks for the earlier name fails to load.
-- data/check_views.py holds these views to the records.

.read data/records.sql

-- Dates

create macro plain(d) as regexp_replace(d, '^(about|by|after) ', '');
-- These cast and never try_cast: a day that is none, as 1909-02-30, has to stop the query, since null means no limit.
create macro first_day(d) as cast(left(plain(d) || '-01-01', 10) as date);
create macro final_day(d) as case length(plain(d))
    when 4 then cast(plain(d) || '-12-31' as date)
    when 7 then last_day(cast(plain(d) || '-01' as date))
    else cast(plain(d) as date)
end;
create macro earliest(d) as case when d not like 'by %' then first_day(d) end;
create macro latest(d) as case when d not like 'after %' then final_day(d) end;
create macro surely_on(w, day) as
    coalesce(latest(w."from".date) <= day and earliest(w."to".date) >= day, false)
    or coalesce(earliest(w."on".date) = day and latest(w."on".date) = day, false);
create macro maybe_on(w, day) as (earliest(w."from".date) > day) is not true and (latest(w."to".date) < day) is not true;

-- A view for each kind of record

create view sources as from records.sources;
create view companies as from records.companies;
create view neighborhoods as from records.neighborhoods;
create view services as from records.services;
create view streets as from records.streets;
create view towns as from records.towns;
create view tracks as from records.tracks;

create view cites as
select distinct kind, id as record, unnest(record->>'$..claims[*]') as claim
from (
    select 'company' as kind, id, to_json(r) as record from records.companies r
    union all select 'neighborhood', id, to_json(r) from records.neighborhoods r
    union all select 'service', id, to_json(r) from records.services r
    union all select 'town', id, to_json(r) from records.towns r
    union all select 'street', id, to_json(r) from records.streets r
    union all select 'track', id, to_json(r) from records.tracks r
    union all select 'trace', id, to_json(r) from records.traces r
);

create view claims as
select c.*, s.type as source_type, s."primary" as source_primary, c.id in (select claim from cites) as cited
from records.claims c left join records.sources s on s.id = c.source;

create view photos as
select p.*, earliest(p.date) as earliest, latest(p.date) as latest, i.path is not null as has_copy, i.* exclude (id)
from records.photos p left join records.photo_images i on i.id = p.id;

create view traces as
select t.*, (select count(distinct c.source) from records.claims c where list_contains(t.basis.claims, c.id)) as sources
from records.traces t;

-- Lists opened into rows: a row for each thing in the list, with its own fields, beside the id of its record

create view track_uses as select id as track, unnest(use, max_depth := 2) from records.tracks;
create view track_owners as select id as track, unnest(owners, max_depth := 2) from records.tracks;
create view photo_cars as select id as photo, unnest(cars, max_depth := 2) from records.photos;
create view company_dates as select id as company, unnest(page.dates, max_depth := 2) from records.companies;
create view neighborhood_tests as
select
    id, q,
    (select count(distinct c.source) from records.claims c where list_contains(q.basis.claims, c.id)) as sources
from (select id, unnest(qualifies) as q from records.neighborhoods);
create view street_names as select id, street, town, unnest(formerly, max_depth := 2) from records.streets;

create view legs as
with routings as (
    select id as service, unnest(routings) as r, generate_subscripts(routings, 1) as routing from records.services
),
runs as (
    select service, routing, r, unnest(r.runs) as n, generate_subscripts(r.runs, 1) as run from routings
),
legs as (
    select service, routing, run, r, unnest(n.legs) as l, generate_subscripts(n.legs, 1) as leg from runs
)
select service, routing, run, leg, unnest(l), r."when" from legs;

create view passages as
with fields as (
    select 'service' as kind, id, 'story' as field, page.story as paragraphs from records.services
    union all select 'service', id, 'caveat', [page.caveat] from records.services where page.caveat is not null
    union all select 'town', id, 'story', page.story from records.towns
    union all select 'company', id, 'story', page.story from records.companies
    union all select 'company', id, 'uncertain', page.uncertain from records.companies
    union all select 'trace', id, 'story', page.story from records.traces
    union all select 'neighborhood', id, 'story', page.story from records.neighborhoods
),
paragraphs as (
    select kind, id as record, field, unnest(paragraphs) as p, generate_subscripts(paragraphs, 1) as paragraph
    from fields
)
select kind, record, field, paragraph, generate_subscripts(p, 1) as passage, unnest(p, max_depth := 2) from paragraphs;

-- What one record says of another

create view track_dates as
with ends as (
    select track, 'opened' as event, power, part, between, u."when"."from" as moment from track_uses u
    union all
    select track, 'closed', power, part, between, u."when"."to" from track_uses u
),
sourced as materialized (
    select c.id, c.source, s."primary" from records.claims c left join records.sources s on s.id = c.source
)
select
    track, event, moment.date, earliest(moment.date) as earliest, latest(moment.date) as latest, power,
    coalesce(part, between[1] || ' to ' || between[2]) as part, moment.basis,
    (select count(distinct c.source) from sourced c where list_contains(moment.basis.claims, c.id)) as sources,
    (select count(distinct c.source) from sourced c where list_contains(moment.basis.claims, c.id) and c."primary")
        as primary_sources
from ends
where moment.date is not null;

create view evidence as
select
    d.track, d.event, d.date, d.part, d.basis.reasoning, c.id as claim, c.source, c.source_type, c.source_primary,
    c.medium, c.issued, c.quote, c.statement, c.context, c.url
from (select *, unnest(basis.claims) as claim_id from track_dates) d left join claims c on c.id = d.claim_id;

-- What each view and column is

-- Those of a kind of record and of its fields, from the schemas.
.read data/record-comments.sql

-- Those of what this file adds. A column that an opened list brings is a field of the thing in the list, which its
-- schema describes, and has none here: data/check_views.py names those views in OPENED.
comment on macro plain is 'A date without the `about`, `by` or `after` before it.';
comment on macro first_day is 'The first day of a date, whatever word it starts with. Use `earliest`.';
comment on macro final_day is 'The last day of a date, whatever word it starts with. Use `latest`.';
comment on macro earliest is 'The first day a date can mean, and null where that has no limit, as for `by 1903`.';
comment on macro latest is 'The last day a date can mean, and null where that has no limit, as for `after 1902`.';
comment on macro surely_on is 'Whether a `when` is sure to hold a day, as surely_on(s.when, ''1915-06-01''): a span with the day within it, or one known `on` that very day. A date told as `about` counts as the day it is about.';
comment on macro maybe_on is 'Whether a `when` may hold a day: true too where its first or last day is not known, or it is only `on` a day.';

comment on column claims.source_type is 'The `type` of the claim''s source.';
comment on column claims.source_primary is 'The `primary` of the claim''s source: whether it was made at the time.';
comment on column claims.cited is 'Whether any record in data/rail/ rests on the claim.';
comment on column photos.earliest is 'The first day its `date` can mean, and null where that has no limit.';
comment on column photos.latest is 'The last day its `date` can mean, and null where that has no limit. Order photographs by coalesce(earliest, latest).';
comment on column photos.has_copy is 'Whether a page can show it: photos/publish.py has stored a copy for the web.';
comment on column photos.original is 'Of what photos/publish.py stored of it, as are `path`, `widths` and `pixels`: data/schemas/photo-images.schema.json describes each.';
comment on column photos.path is 'See `original`.';
comment on column photos.widths is 'See `original`.';
comment on column photos.pixels is 'See `original`.';
comment on column traces.sources is 'How many works the trace''s claims come from: one is a single source''s word.';

comment on view cites is 'Each claim a record in data/rail/ rests on, wherever in the record it is named, `against` apart.';
comment on column cites.kind is 'The kind of record: company, neighborhood, service, town, street, track or trace.';
comment on column cites.record is 'The record''s id.';
comment on column cites.claim is 'The claim''s id.';

comment on view track_uses is 'Each `use` of a track.';
comment on column track_uses.track is 'The track''s id.';
comment on view track_owners is 'Each of a track''s `owners`.';
comment on column track_owners.track is 'The track''s id.';
comment on view photo_cars is 'Each kind of car in view in a photograph. A photograph of an empty street has `cars` and no row here.';
comment on column photo_cars.photo is 'The photograph''s id.';
comment on view company_dates is 'What happened to a company and when, as its page tells it: each of its `page.dates`.';
comment on column company_dates.company is 'The company''s id.';
comment on view street_names is 'A street''s historic names, a row for each name on each stretch: each of its `formerly`. `until` is when the name went.';
comment on column street_names.id is 'The id of the street''s record.';
comment on column street_names.street is 'The street''s name of today: the `street` of its record.';
comment on column street_names.town is 'The `town` of the street''s record. `towns` is where the name was used.';
comment on view neighborhood_tests is 'What a neighborhood qualifies on, a row for each of its `qualifies`.';
comment on column neighborhood_tests.id is 'The neighborhood''s id.';
comment on column neighborhood_tests.q is 'The entry of `qualifies`: what the source says the lines made, and its basis.';
comment on column neighborhood_tests.sources is 'How many works the entry''s claims come from: one is a single source''s word.';
comment on view legs is 'The tracks a service rode, a row for each leg, in order within a run.';
comment on column legs.service is 'The service''s id.';
comment on column legs.routing is 'Which of the service''s `routings`, counted from 1.';
comment on column legs.run is 'Which of the routing''s `runs`, counted from 1.';
comment on column legs.leg is 'Which of the run''s `legs`, counted from 1.';
comment on column legs."when" is 'The `when` of the routing, which most routings lack.';
comment on view passages is 'The copy of the pages, a row to a passage.';
comment on column passages.kind is 'The kind of record whose page it is: service, town, company, trace or neighborhood.';
comment on column passages.record is 'The record''s id.';
comment on column passages.field is 'Where in the record''s `page` it is: story, caveat or uncertain.';
comment on column passages.paragraph is 'Which paragraph of the field, counted from 1.';
comment on column passages.passage is 'Which passage of the paragraph, counted from 1.';

comment on view track_dates is 'Each first and last day of a track''s use. A service''s, a company''s and a street name''s days are not here.';
comment on column track_dates.track is 'The track''s id.';
comment on column track_dates.event is '`opened` for the `from` of a use and `closed` for its `to`.';
comment on column track_dates.date is 'The day, as the record writes it.';
comment on column track_dates.earliest is 'The first day `date` can mean, and null where that has no limit.';
comment on column track_dates.latest is 'The last day `date` can mean, and null where that has no limit.';
comment on column track_dates.power is 'The `power` of the use.';
comment on column track_dates.part is 'The part of the track the day holds for, and null where that is the whole track.';
comment on column track_dates.basis is 'What the day rests on: the `basis` of the date.';
comment on column track_dates.sources is 'How many works the date''s claims come from.';
comment on column track_dates.primary_sources is 'How many of those works were made at the time.';

comment on view evidence is 'Each row of track_dates with each claim it rests on.';
comment on column evidence.track is 'The `track` of the row of track_dates.';
comment on column evidence.event is 'The `event` of the row of track_dates.';
comment on column evidence.date is 'The `date` of the row of track_dates.';
comment on column evidence.part is 'The `part` of the row of track_dates.';
comment on column evidence.reasoning is 'The `basis.reasoning` of the row of track_dates.';
comment on column evidence.claim is 'The claim''s id.';
comment on column evidence.source is 'The `source` of the claim, as in `claims`.';
comment on column evidence.source_type is 'The `source_type` of the claim, as in `claims`.';
comment on column evidence.source_primary is 'The `source_primary` of the claim, as in `claims`.';
comment on column evidence.medium is 'The `medium` of the claim, as in `claims`.';
comment on column evidence.issued is 'The `issued` of the claim, as in `claims`.';
comment on column evidence.quote is 'The `quote` of the claim, as in `claims`.';
comment on column evidence.statement is 'The `statement` of the claim, as in `claims`.';
comment on column evidence.context is 'The `context` of the claim, as in `claims`.';
comment on column evidence.url is 'The `url` of the claim, as in `claims`.';
