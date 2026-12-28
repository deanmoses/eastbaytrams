-- The records in data/rail/ and data/evidence/ as tables, for questions across them. Nothing is built or stored:
-- each query reads the files as they are. Run from the repo's root, with DuckDB from `brew install duckdb`:
--
--   duckdb -init data/views.sql -c "from dates where track = 'ot-euclid'"
--
-- Dates that rest on one source alone, or on none:
--   from dates where len(claims) < 2
-- What a date rests on, in the source's words:
--   select d.track, d.event, d.date, c.id, c.quote, c.url from dates d join claims c on list_contains(d.claims, c.id)
-- Dates read only from a web page or a search snippet:
--   select d.track, d.event, d.date, c.source from dates d join claims c on list_contains(d.claims, c.id)
--   where c.medium in ('web page', 'search snippet')
-- Every claim that names a place, cited or not:
--   select id, coalesce(quote, statement) from claims where concat_ws(' ', id, quote, statement, context) ilike '%euclid%'
-- Claims that no record rests on, which may disagree with what the data says:
--   from claims where id not in (select claim from cites)

create view claims as
from read_json('data/evidence/claims/*/*.json', union_by_name = true);

create view sources as
from read_json('data/evidence/sources/*.json', union_by_name = true);

create view tracks as
from read_json('data/rail/tracks/*.json', union_by_name = true);

create view services as
from read_json('data/rail/services/*.json', union_by_name = true);

-- Each first and last day of a track's use, with the part it holds for and the claims it rests on. It reads the
-- entries as JSON, since a field that no record has at the moment is not a column, and naming it would be an error.
create view dates as
with uses as (select id as track, unnest(use)::json as u from tracks),
ends as (
    select track, u, 'opened' as event, u->'$.when.from' as fact from uses
    union all
    select track, u, 'closed', u->'$.when.to' from uses
)
select
    track, event, fact->>'$.date' as date, u->>'$.power' as power,
    coalesce(u->>'$.part', nullif(array_to_string(u->>'$.between[*]', ' to '), '')) as part,
    coalesce(fact->>'$.basis.claims[*]', []) as claims, fact->>'$.basis.reasoning' as reasoning
from ends
where fact->>'$.date' is not null;

-- Each claim a record in data/rail/ names, anywhere in it.
create view cites as
select distinct regexp_extract(filename, '([^/]+)\.json$', 1) as record, unnest(regexp_extract_all(content, '"([a-z0-9-]+/[a-z0-9-]+)"', 1)) as claim
from read_text('data/rail/*/*.json');
