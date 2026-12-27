# History pages and features

This document contains ideas for interactive features and web pages about the old East Bay network.

## Goals

The overall goal is to build interest in and support for East Bay Trams. Methods within that:

- **Provide content for us to share.** To build interest we can post on social media and have paid content, which would drive visitors to these pages. We'd see the analytics on Facebook AND on this site.
- **Let people share.** When someone sees something worth posting, sharing it is easy. Whether that means share buttons, good URLs or something else is open.
- **Give journalists a story.** That includes data to play with, such as the year slider below.
- **In time, build a community** around a city, a neighborhood or an old route, where people post and add photos. Not in v1.
- **See what grabs attention.** Each page has copy and artwork made for its subject. Look at the web analytics of what gets hit, search terms that are coming to that page.
- **Eventually, win the searches.** As SEO builds, when people type questions like "were there trains, rail or trams in city X?" and "what happened to the trains in city X?", we have the right content and the right SEO to be the top result, or the result that AI summaries cite.

## Feature ideas

Roughly in implementation order, at least the first ones.

### Network map

A Svelte component that draws the old network from the route data. It is not a page of its own. Every page uses it to show its own part, such as a route or a city, lit up within the whole network.

- **It takes what to light up and what area to frame.**
- **It reads the geometry file,** described under Architecture: every line already traced to coordinates. It does not trace streets itself.
- **It draws SVG.** Pages are built ahead of time, so the finished map is in the HTML and shows without JavaScript.
- **Lettering is text in the Northbrae web font,** not outlines. An SVG inside a page can use the page's fonts, so the step that turns letters into outlines is not needed. A picture that must stand alone as a file, such as a link preview, is made by taking a picture of the page.
- **The same component draws in the browser** for the features that need it, such as street lookup and the year slider.
- **The whole network with nothing lit up** goes on an existing page, such as the front page or the Key System's page.

### Route pages

A page for each old streetcar route, with historical photos and generated maps.

- **Every route gets its own page,** even a tiny one.
- **Include the lettered transbay lines** (A, B, C, E, F, H) as its own clearly marked set. They are more famous than the trams.
- Include Southern Pacific's red trains.
- **Which bus runs the same streets now.** "The bus you ride is this tram's ghost".
- **To answer:** routes changed over time: the 31 on Alcatraz became the G, then the K. Is a page "route 6 as of 1932", or the College Avenue line across its whole life?

### City pages

A page for each city. Berkeley, Oakland, San Leandro and the rest.

### System pages

A page for each old train system, such as:

- the Key System
- Southern Pacific's red trains
- Richmond's East Shore and Suburban

### Street lookup

**"Were there any trams near my street?"** An address lookup against the route data. Shows you close routes. Maybe it shows a map of the area around your address within walking distance.

- **Streets and intersections work too.** Allow inputting streets without numbers and intersections, such as "Dwight and College".
- **To answer: how an address becomes a point.** An intersection can be found in the Census street data the map already uses. A house number needs either the Census files' address ranges or an outside geocoding service, and the second sends a visitor's address to a third party.
- **No address in the URL.** A shareable link containing someone's home address is a privacy problem. So we obfuscate addresses or translate to GPS coords or something. I don't see GPS coords as a privacy issue, you are sharing a map that obviously has a centerpoint; you're calling attention to that specific location.

### Network over time

Grab a year slider and watch the routes grow and shrink, in Berkeley, in Oakland or over the whole East Bay.

### Remnants pages

Pages explaining interesting remnants, such as why a street is oddly wide, or why a median exists. One page per remnant. Then-and-now pairs are very shareable.

### Neighborhood pages

Pages for neighborhoods that the trams built: Elmwood, Rockridge, Temescal, etc.

### Berkeley ferry terminal page

A page on Berkeley's proposed ferry terminal. For someone searching for news of it: the old ferry and the trams that served it.

## Principles

- **Keep the pitch on the network.** For example, a route's page must not become "bring back the 6", which is the single-line debate the campaign wants to avoid. Every route page shows its route lit up within the whole mesh and links to the network idea.
- **The map shows more than trams.** The historic ferries and the Southern Pacific trains go on the map as well.
- **Street names then and now.** Grove Street is now Martin Luther King Jr. Way. Show the new names and maybe the old.
- **Every state has its own URL.** Any particular state of a lookup or of the map needs a unique URL so it can be shared and linked to.
- **Dense hyperlinks.** Pages should link to each other. Route to city to neighborhood to street. That web of links is what makes the collection feel like a network, and it helps SEO too.
- **Make it data driven.** Don't hard-code info on pages, drive the pages from JSON files or databases. Prose is stored in the database, not hard-coded in HTML pages.
- Server-side HTML. Serve the HTML from the server; don't generate client-side. Search engines want to read everything without javascript rendering. This means either SSR or build-time generation.

## Architecture

- **A database of routes** with rich metadata: the dates each route existed, its stops on any given date, since some routes grew, and which bus routes overlap it now. A JSON file will do for now.
- **A geometry file:** every line of the route database traced to coordinates, with its kind, its dates and the evidence for each stretch. `maps/network/` builds it and commits it. It is what the network map component draws, what street lookup measures against and what the year slider filters. The map build writes it as `maps/network/data/network.geojson`, with each stretch of street once, and `maps/network/CLAUDE.md` describes it. It does not yet carry opening dates or old street names.
- **A database of maps:** what the East Bay, and maybe Treasure Island and San Francisco, looked like on a given date.
- **A database of remnants.** A JSON file will do.
- **A database of neighborhoods.** A JSON file will do.
- **Version 1 needs one date,** not many.
- **The data set is public,** and goes on sites that host public data sets.
- If we're using Svelte for this, which I'd like to if it makes sense, then we'd generate these as static pages. Except how does search work? Or should we look at SSR? Not sure how that works on Cloudflare.

## Build strategy

The repo's builds are in Python today. The website's own build and everything that draws in the browser move to JavaScript, so the build and the browser share one set of code. The builds that prepare data stay in Python and commit what they write, so the website's build never has to run a Python build.

For the map, the line between the two is the geometry file. Python fetches the Census data, traces each route along the streets and writes that file. JavaScript does everything from the file onward.

| Build                                                                 | Now                                                                                                                                                                                                                                | Plan                                                                                          | Why                                                                                                                                         |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Website pages, `site/`                                                | SvelteKit, every page built to a plain file. Moved on 27 December 2026                                                                                                                                                             | Done                                                                                          | The pages are driven by data, and the Worker stays without code                                                                             |
| Map data, `maps/network/fetch.py`                                     | Python, standard library                                                                                                                                                                                                           | Stays in Python                                                                               | It downloads large Census files and reads shapefiles. The browser never does that, and its output is committed                              |
| Map tracing, `maps/network/build.py`                                  | Python, standard library, traces each route and writes the geometry files                                                                                                                                                          | Stays in Python                                                                               | Street lookup and the year slider need the traced lines, not the code that traces them                                                      |
| Map drawing                                                           | Twice: `maps/network/build.py`, in Python with `fonttools`, still writes the SVG pictures, and the network map component in `site/src/lib/map/` draws the same from the geometry file. The component is on a development page only | The component alone, once the owner approves a map for the site. Then the Python drawing goes | One drawing for every page and for the browser                                                                                              |
| Map measuring: how far a point is from a line, which lines a date has | Not written                                                                                                                                                                                                                        | JavaScript                                                                                    | Street lookup and the year slider run it in the browser                                                                                     |
| Site assets, `site/assets.ts`                                         | TypeScript, part of the SvelteKit build. Moved on 27 December 2026                                                                                                                                                                 | Done                                                                                          | It only copies the colors, fonts and tram drawings into the site                                                                            |
| Site pictures, `site/render.py`                                       | Python, drives Chrome on a Mac                                                                                                                                                                                                     | Move to JavaScript                                                                            | It could then run in CI, and each page could get its own link-preview picture                                                               |
| Tram, `models/tram_car/build.py`                                      | Python, standard library                                                                                                                                                                                                           | Not decided                                                                                   | The tram's shape is defined twice, in this build and in the 3D viewer's JavaScript. A move could leave one definition                       |
| Font, `fonts/northbrae/`                                              | Python with `fonttools`, `shapely` and `numpy`                                                                                                                                                                                     | Stays in Python. The owner decided this on 27 December 2026                                   | `fonttools` is the standard tool for building a font, a rewrite risks changing every letter, and the font is no part of the website's build |

- **Move one build at a time,** as the feature that needs it comes up.
- **The committed output is the test,** where a build writes data. A build moved to JavaScript must first write the same files the Python build wrote. The map drawing is the exception: its lettering changes from outlines to text, so the picture cannot match. Its test is that it draws every line in the geometry file.
- **The geometry file comes before the component.** It is the one thing the Python and JavaScript sides share, so its shape is settled first.
- **Each folder's `CLAUDE.md` says how its build runs.** Update it in the same change that moves the build.
- **The component draws the combined file,** `maps/network/data/network.geojson`, since 27 December 2026. What that file still lacks for it: which layer each line came from, without which the track of about 1916 cannot be drawn apart from the routes of 1932. `site/CLAUDE.md` says more under "The network map".
