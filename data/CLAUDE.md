# Route page content

`routes.json` holds what the website's route pages say that no build can work out. It is written by hand. `docs/history-pages.md` plans the pages, under "Route pages", and `site/CLAUDE.md` says how the site reads this file, under "Route pages".

Everything else on a route's page comes from files other folders build: the streets, notes and closing dates from `maps/network/network.json`, the lines from `maps/network/data/network.geojson` and the buses from `maps/buses/overlaps.json`. Do not repeat here what those hold.

## A route's entry

- **`route`** is the route's number in the `routes` layer of `maps/network/network.json`, as `"24"`. It is how this file is joined to the others until every line has an id, which `docs/history-pages.md` plans under "Architecture". Every route of that layer has one entry here, and the site's tests fail when one is missing or extra.
- **`slug`** is the page's address: the number and the name, as `24-dwight-way`. Lower case, with hyphens. Once a page is live, its slug does not change without a redirect from the old one.
- **`title`** is the Key System's name for the route with every word spelled out: `East 18th and West 16th` for "E 18th & W 16th". The page's heading is built from it.
- **`towns`** lists the towns the route ran through, in the order it ran. Left out where nobody has worked it out.
- **`other names`** lists the names the route had at other times, each with the month it began, as `from`, where known. `docs/history-pages.md` plans a redirect from each.
- **`history`** is the route's story, a paragraph to an entry. Left out where there is nothing sourced to say.

## Rules

- **Only what a source says.** A paragraph of `history` states what the research in `docs/research/` or the evidence in `maps/network/` supports, and nothing else. A section of the page with no data is left off: never write to fill one.
- **The campaign's terms apply,** as the root `CLAUDE.md` gives them: "tram", and never an argument for bringing back one line.
- **Dates in prose** are written as the site writes them, month first: February 1, 1938.
