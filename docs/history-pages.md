# History pages and features: the plan

A plan for a collection of web pages and interactive features about the old East Bay network, each aimed at a different interest. Written on 26 December 2026. Nothing here is built yet. The route data and the map it all rests on are in `maps/network/`.

The first four sections are the owner's. "Suggestions" and "Existing data sets" are from the session that wrote this file, and the owner has not confirmed them.

## What to build

- **By city:** Berkeley, Oakland, San Leandro and the rest.
- **By term:** streetcar, tram, light rail.
- **A page for each old streetcar route,** with historical photos and generated maps.
- **Old train systems,** such as the Key System.
- **Questions people type:** "were there trains, rail or trams in city X?" and "what happened to the trains in city X?"
- **"Was there a tram on my street?"** An address lookup against the route data.
- **The network over time.** Grab a year slider and watch the routes grow and shrink, in Berkeley, in Oakland or over the whole East Bay.
- **Remnants:** why a street is oddly wide, or why a median exists. Then-and-now pairs are very shareable.
- **Neighborhoods:** Elmwood, Rockridge, Temescal, as places the trams built.
- **Berkeley's proposed ferry terminal.** For someone searching for news of it: the old ferry and the trams that served it.
- **Street names then and now.** Grove Street is now Martin Luther King Jr. Way. Show the new names and maybe the old.
- **Which bus runs the same streets now.** "The bus you ride is the tram's ghost" is the link into the campaign.

## Goals

- **See what grabs attention.** Each page has copy and artwork made for its subject.
- **Let people share.** When someone sees something worth posting, sharing it is easy. Whether that means share buttons, good URLs or something else is open.
- **Give journalists a story.** That includes data to play with, such as the year slider.
- **In time, build a community** around a city, a neighborhood or an old route, where people post and add photos.

## Principles

- **Keep the pitch on the network.** A route's page must not become "bring back the 6", which is the single-line fight the campaign avoids. Every page shows its route lit up within the whole mesh and links to the network idea.
- **Include the lettered transbay lines** (A, B, C, E, F, H) as a clearly marked set. They are more famous than the trams.
- **Show the historic ferries** as well.
- **Every route gets its own page,** even a tiny one.

The second and third replace the "trams only" working choice in `maps/network/CLAUDE.md`. That file and the map have not been changed to match.

## Architecture

- **A database of routes** with rich metadata: the dates each route existed, its stops on any given date, since some routes grew, and which bus routes overlap it now. A JSON file will do for now.
- **A database of maps:** what the East Bay, and maybe Treasure Island and San Francisco, looked like on a given date.
- **Version 1 needs one date,** not many.
- **The data set is public,** and goes on sites that host public data sets.

## Suggestions

- **Search traffic is slow.** A new domain takes months to rank. To learn quickly what grabs attention, try the same hooks as posts in local groups or a small search-ad spend, and let the pages be what those link to.
- **Title a route page by its street,** with the number second. People search for "College Avenue streetcar", not "Key System route 6".
- **One explainer for the three terms,** not three pages. Search engines treat the terms as near-synonyms, and thin near-duplicate pages are penalized.
- **Fold "what happened to the trains in X" into the city page,** so the two do not compete for the same search.
- **Generate every view from the route data:** the network map, each route's map, the city pages, the street lookup and the slider.
- **Give each page one thing to do,** such as a "count me in" signup tagged by town. Without it only page views can be measured. The counts per town are campaign evidence too.
- **Sharing is mostly the link preview.** A clean URL and a preview picture made for each page do more than share buttons.
- **Photos will be patchy.** Many routes will have no photo the project may publish, so the generated map must carry a page alone.
- **Check the route list before publishing dates widely.** It comes from one compilation that names no sources. See the leads below.
- **Bus overlaps can be computed** from AC Transit's published schedule data, which has every route's path.

## Existing data sets

A brief search on 26 December 2026. Nobody has published the old tram routes as public-domain data. Two personal projects have drawn them:

- **[american-rail-history](https://github.com/DanielMConnolly/american-rail-history),** file `data/key_system.geojson`, added in [pull request 11](https://github.com/DanielMConnolly/american-rail-history/pull/11). 42 features: 21 tram lines, the lettered transbay lines split into pieces with the years each ran, the ferry and Bay Bridge trunks, and the Shipyard Railway of 1943 to 1945. The repo calls its license ODbL, and the street running is drawn on OpenStreetMap's streets. So the geometry cannot go into public-domain data, for the reason `docs/research/network-maps.md` gives. Its dates are facts, and useful as a check: it takes end dates from the 1948 abandonment decisions of the California Public Utilities Commission.
- **[map-transit](https://github.com/matthew6113/map-transit),** described in [pull request 3](https://github.com/matthew6113/map-transit/pull/3). 18 East Bay tram lines and the bay's ferries, with dates. The repo has no license, so nothing in it may be copied.

What they are good for:

- **A period source for the route list.** Both date their lines from orders of the California Railroad Commission and its successor, the Public Utilities Commission, from 1931 to 1948. Those orders are public records, and are the check the 1932 list lacks. No session has read them.
- **Their lists differ from ours.** The first has a line 15 on MacArthur and two lines in Alameda that the 1932 list lacks. Not looked into.

Not found: a layer on a government open-data site or in a university map library. The first project says neither OpenStreetMap nor OpenHistoricalMap has the Key System's lines. Not checked directly: OpenHistoricalMap, Wikidata, Zenodo.

Places our own data could go, none chosen: this repo, which is already public; Zenodo, which gives a citable identifier; OpenHistoricalMap, where the lines would fill a gap; Wikimedia Commons, which hosts public-domain map data.
