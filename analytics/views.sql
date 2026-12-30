-- The collected numbers as tables. traffic.py runs this over the store, with {raw} as the store's raw/ folder, and
-- puts three tables of its own between the halves: own_addresses, each address in the data that is the owner's,
-- agents, the kind and name of each user agent that agents.json has a rule for, and networks, the same for each
-- network that networks.json has a rule for.
--
--   reads         the site's own count: a line for each page a browser loaded, with its network, city and referrer
--   readers       one row for each day, address and user agent in reads, with its class
--   reads_sorted  reads, each with its reader's class
--
--   requests    what Cloudflare's edge answered, in groups: an hour, an address, a user agent, a path, a status
--   pageloads   what the analytics script in a browser reported, which has no address
--   visitors    one row for each day, address and user agent, with its class
--   pageviews   the requests for pages of the site itself, each with its visitor's class

create view requests as
select *
from read_json(
    '{raw}/requests/*.jsonl',
    format = 'newline_delimited',
    columns = {
        day: 'date', hour: 'timestamptz', host: 'varchar', path: 'varchar', method: 'varchar', country: 'varchar',
        colo: 'varchar', ip: 'varchar', user_agent: 'varchar', device: 'varchar', verified_bot: 'varchar',
        protocol: 'varchar', status: 'integer', content_type: 'varchar', cache: 'varchar', count: 'bigint',
        visits: 'bigint', edgeResponseBytes: 'bigint', sample: 'double'
    }
);

create view pageloads as
select *
from read_json(
    '{raw}/pageloads/*.jsonl',
    format = 'newline_delimited',
    columns = {
        day: 'date', host: 'varchar', path: 'varchar', referer_host: 'varchar', referer_path: 'varchar',
        country: 'varchar', device: 'varchar', browser: 'varchar', os: 'varchar', bot: 'integer', count: 'bigint',
        visits: 'bigint', sample: 'double'
    }
);

create view reads as
select *
from read_json(
    '{raw}/reads/*.jsonl',
    format = 'newline_delimited',
    columns = {
        day: 'date', read_at: 'timestamptz', sample: 'double', path: 'varchar', referrer: 'varchar', country: 'varchar',
        region: 'varchar', city: 'varchar', asn: 'varchar', network: 'varchar', colo: 'varchar', ip: 'varchar',
        user_agent: 'varchar', metro: 'varchar'
    }
);

-- THE AGENTS TABLE GOES HERE

-- A reader is one address with one user agent on one day in the site's own count, so a browser that loaded a page
-- and ran its scripts. Its class, by the first of these that holds:
--   own    the address is the owner's
--   bot    agents.json names its user agent, or networks.json lists its network's number: a browser run in a data
--          center
--   human  anything else
create view readers as
with seen as (
    select
        day,
        ip,
        user_agent,
        -- Cloudflare may keep one line in several once there are very many, and says so in `sample`.
        cast(sum(sample) as bigint) as pages,
        count(distinct path) as different_pages,
        min(read_at) as first_at,
        -- The first page elsewhere that linked to a page read that day.
        coalesce(
            arg_min(referrer, read_at) filter (referrer <> '' and referrer not like 'https://eastbaytrams.org/%'), ''
        ) as came_from,
        arg_min(path, read_at) as entry,
        mode(country) as country,
        mode(region) as region,
        mode(city) as city,
        mode(asn) as asn,
        mode(network) as network,
        -- 807 is the San Francisco, Oakland and San Jose area, as Cloudflare numbers the metro areas of the United
        -- States.
        bool_or(metro = '807') as bay_area
    from reads
    group by day, ip, user_agent
)

select
    seen.*,
    case
        when seen.ip in (select own_addresses.ip from own_addresses) then 'own'
        when agents.kind is not null or networks.kind is not null then 'bot'
        else 'human'
    end as class,
    case
        when seen.ip in (select own_addresses.ip from own_addresses) then 'own'
        when agents.kind is not null then agents.name
        when networks.kind is not null then networks.name
        else 'browser'
    end as name
from seen
left join agents on seen.user_agent = agents.user_agent
left join networks on seen.asn = networks.asn;

create view reads_sorted as
select
    reads.*,
    readers.class,
    readers.name,
    -- A page that was not there: Cloudflare's records have the address answered "not found" that day.
    exists(
        select 1 from requests
        where
            requests.day = reads.day and requests.path = reads.path and requests.status = 404
            and requests.host = 'eastbaytrams.org' and requests.content_type = 'html'
    ) as missing
from reads
inner join readers
    on reads.day = readers.day and reads.ip = readers.ip and reads.user_agent = readers.user_agent;

-- A visitor is one address with one user agent on one day. The report calls human and likely human together "people". Its class, by the first of these that holds:
--   own           the address is the owner's
--   bot           Cloudflare has verified it as a bot, or agents.json names its user agent, or the user agent is no
--                 browser's, or it asked for missing files three times or more in a day and more often than for pages
--   human         its browser sent the analytics script's report, so it ran the page's scripts
--   likely human  it loaded the page's scripts or styles on some day, but sent no report: a reader with an ad blocker,
--                 or a bot driving a whole browser
--   pretender     a browser's user agent that asked for pages alone: a bot
create view visitors as
with seen as (
    select
        day,
        ip,
        user_agent,
        mode(country) as country,
        string_agg(distinct colo, ' ' order by colo) as colos,
        -- Cloudflare's San Jose data center serves the Bay Area, and much of Northern California with it.
        bool_or(colo = 'SJC') as bay_area,
        max(verified_bot) as verified_bot,
        min(hour) as first_hour,
        coalesce(sum(count) filter (
            host = 'eastbaytrams.org' and method = 'GET' and content_type = 'html' and status = 200
        ), 0) as pages,
        coalesce(sum(count) filter (host = 'eastbaytrams.org' and content_type = 'html'), 0) as page_requests,
        coalesce(sum(count) filter (path = '/cdn-cgi/rum'), 0) as beacons,
        coalesce(sum(count) filter (content_type in ('js', 'css')), 0) as assets,
        coalesce(sum(count) filter (status = 404), 0) as not_found,
        sum(count) as requests
    from requests
    group by day, ip, user_agent
),

sorted as (
    select
        seen.*,
        agents.kind as agent_kind,
        agents.name as agent_name,
        ip in (select ip from own_addresses) as own,
        sum(assets) over (partition by ip, seen.user_agent) > 0 as loaded_assets,
        -- A reader meets a missing page now and then. Three in a day, and more of them than pages, is a search for
        -- files left lying about.
        not_found >= 3 and not_found > pages as probing
    from seen
    left join agents on seen.user_agent = agents.user_agent
)

select
    * exclude (agent_kind, agent_name, own, loaded_assets, probing),
    case
        when own then 'own'
        when verified_bot <> '' or agent_kind is not null or probing then 'bot'
        when beacons > 0 then 'human'
        when loaded_assets then 'likely human'
        else 'pretender'
    end as class,
    case
        when own then 'own'
        when agent_kind is not null then agent_kind
        when verified_bot <> '' then lower(verified_bot)
        when probing then 'scanner'
        when beacons > 0 or loaded_assets then 'browser'
        else 'pretender'
    end as kind,
    case
        when own then coalesce(agent_name, 'browser')
        when agent_name is not null then agent_name
        when verified_bot <> '' then verified_bot
        when probing then 'a browser, asking for files that are not there'
        when beacons > 0 or loaded_assets then 'browser'
        else 'browser user agent, pages only'
    end as name
from sorted;

create view pageviews as
select
    requests.*,
    visitors.class,
    visitors.kind,
    visitors.name
from requests
inner join visitors
    on requests.day = visitors.day and requests.ip = visitors.ip and requests.user_agent = visitors.user_agent
where requests.host = 'eastbaytrams.org' and requests.method = 'GET' and requests.content_type = 'html';
