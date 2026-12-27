# Route page content

`routes.json` holds what the website's route pages say that no build can work out. It is written by hand. `docs/history-pages.md` plans the pages, under "Route pages", and `site/CLAUDE.md` says how the site reads this file, under "Route pages".

Everything else on a route's page comes from files other folders build: the streets, notes, dates and old street names from `maps/network/network.json`, the lines from `maps/network/data/network.geojson` and the buses from `maps/buses/overlaps.json`. Do not repeat here what those hold.

## A route's entry

- **`id`** is the permanent id of a route or a line in `maps/network/network.json`: a route of its `routes` layer, as `key-24`, or a line of its `track` layer, as `ot-broadway-terrace`. Every file is joined on it. Every route has one entry here, and the site's build stops when one is missing. A line of track has an entry only when it gets a page, and `docs/history-pages.md` says which do: those that no route of 1932 ran on.
- **`slug`** is the page's address: the number and the name, as `24-dwight-way`. Lower case, with hyphens. Once a page is live, its slug does not change without a redirect from the old one.
- **`title`** is the Key System's name for the route with every word spelled out: `East 18th and West 16th` for "E 18th & W 16th". A line of track is named by its street or place, as `Broadway Terrace`. The page's heading is built from it.
- **`towns`** lists the towns the route ran through, in the order it ran. They were worked out on 27 December 2026 by laying each route's drawn line over today's city limits, from the Census Bureau's TIGERweb map of incorporated places, and counting a town the line runs 150 m or more in. So they are today's limits, not those of the trams' time, and say nothing of a part of a route that is not drawn. Route 6 reaches the edge of Kensington, which is not a city, and route 1 crosses Ashland and Cherryland, which are not either: none of the three is listed. Work a new route's towns out the same way.
- **`other names`** lists the names the route had at other times, each with the month it began, as `from`, where known. `docs/history-pages.md` plans a redirect from each.
- **`history`** is the route's story, a paragraph to an entry. Left out where there is nothing sourced to say. The page shows the route's opening and closing dates in a table of its own, from `maps/network/network.json`, so the history does not list them again.

## Rules

- **Only what a source says.** A paragraph of `history` states what the research in `docs/research/` or the evidence in `maps/network/` supports, and nothing else. A section of the page with no data is left off: never write to fill one.
- **The campaign's terms apply,** as the root `CLAUDE.md` gives them: "tram", and never an argument for bringing back one line.
- **Dates in prose** are written as the site writes them, month first: February 1, 1938.
