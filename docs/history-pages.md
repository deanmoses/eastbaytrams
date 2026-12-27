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
- **A page is a route: a service, not a street.** A numbered car ran along many streets, and several routes shared one street: College Avenue carried the 6 and the 31. The owner settled this on 27 December 2026. "Were there trams on College Avenue?" is a street question, which street lookup answers.
- **The address is the number and the name,** as `/routes/6-college`. The name is the Key System's own name for the service. The number is that of 5 December 1932, the date of the one list of services the route data has.
- **One page covers the route's whole life.** A renumbering, such as the 31 on Alcatraz becoming the G and then the K, is told on that page. The map on it shows one date.
- **Every other name redirects to the page,** and the page says each name in its text, since a search engine ranks the text and not the redirect. The route database lists a route's other names with their dates, and the build writes the redirects, the "also known as" line and the alternate names in the structured data from that list. A name that fits two routes, as G does, gets a small page that links to both. Not built yet. Not checked: how the site's Worker serves a redirect.
- **What a page holds,** in order: the heading with the ends, towns, length and closing date; the map with the route lit up in the whole network; every street the route ran along, each with the other routes that shared it; a short history; the buses that run there now; what is not known yet; the routes it met; the pitch for the whole network; and the sources.
- **A section shows only when its data exists.** Nothing is filled in to cover a gap.
- **The 23 tram routes of 1932 came first,** and all are built as development pages. The transbay lines and the Southern Pacific's trains followed as their own set, and are built as development pages too.
- **A train line's page is of a line of track, not of a lettered service.** The data has the trains only as track of about 1916: five lines of the Key Route, to Berkeley, Piedmont and Claremont and on Sacramento Street and 22nd Street, and nine of the Southern Pacific, on Shattuck Avenue, California Street, Ninth Street, Ellsworth Street, Seventh Street, 18th Street, Lincoln Avenue, Encinal Avenue and to Dutton Avenue. Each has a page, made as a tram line's is. A Key Route line's page gives the letter it later had, F, C, E, H or B, as another name, where the research ties the two.
- **A train line's address has its company,** in the same place as the routes: `/routes/key-route-berkeley`, `/routes/southern-pacific-shattuck-avenue`. Its heading has it too. Shattuck Avenue had a tram route, a tram line and a train line.
- **Not built, for want of data:** the A, on 12th Street, and the G, the Westbrae shuttle, which the track layer does not draw; a page for a lettered service as such; and what is not certain about each train line, which waits for a `caveat` in the map data.
- **To answer:** whether a lettered service gets a page of its own once the data has the services, or a redirect to its line's page; and what "Run by" should say of a Key Route train, whose company changed its name four times.
- **Every tram line gets a page, not only the Key System's routes of 1932.** The owner settled this on 27 December 2026. The 1932 list is one company's services on one day, and a reader has no interest in that day: say it in a page's sources, never in its copy.
- **A line that no 1932 route ran on gets a page as a line:** a stretch of street with rails, named by its street, as "the Broadway Terrace line". Its address has the name and no number, in the same place as the routes: `/routes/broadway-terrace`. Its page is laid out as a route's, and says which company ran it, since not all were the Key System's.
- **A line the 1932 routes ran all of gets no page of its own.** It is the same rails under an earlier company, and its dates are told on the route's page. 22 of the 35 tram lines in the track of about 1916 are such lines.
- **Sixteen lines are drawn and had no 1932 route,** and each has a page: Santa Clara Avenue and San Jose Avenue in Alameda, Ashby Avenue, Spruce Street, East 12th Street and 5th Avenue, Broadway Terrace, Shattuck Avenue north of University Avenue, Washington Street, Hopkins Street in Berkeley, the trams on 40th Street, and the East Shore and Suburban's lines in Richmond: 23rd Street, Sixth Street, Ohio Street, Pullman, East Shore Park and Grand Canyon Park.
- **Four lines are partly under a route,** and get no page: Oakland and Linda avenues, Grand Avenue, West Oakland, and San Pablo Avenue in Richmond. What is left over is a route's end that is not drawn yet.
- **Three more are known from `docs/research/line-dates.md` and not drawn,** because no source read gives their streets: 90th Avenue, the San Lorenzo branch, and East 8th Street and 5th Avenue. Each gets a page when it is drawn.
- **The index lists the routes of 1932, then the other tram lines, then the trains,** as three groups, the trains split by company. Its map draws the trains as well as the trams.
- **A line that came and went before about 1911** may be in neither the data nor the research. "Every tram line" means every one found.
- **To answer:** when a tram route ended its life as a transbay line, as the 31 did as the K, which page is the canonical one.
- **To answer:** whether a route's page goes live before its facts are checked in print. The 1932 list comes from one compilation that names no sources.
- **No photos on a page yet.** `data/photos.json` lists 76 the project can publish, found on 27 December 2026, each with the lines that ran at its place. 29 of the 79 routes and lines have one. How a page and the map show them is not designed, and no image file is in the repo.

### City pages

A page for each city, which answers "were there trams in Berkeley?" and "what happened to them?". It is the page a search lands on, and the route pages are the detail it links to. Built as development pages, at `/dev/cities`.

- **Eleven cities get a page:** Richmond, San Pablo, El Cerrito, Albany, Berkeley, Emeryville, Oakland, Piedmont, Alameda, San Leandro and Hayward. Kensington, Ashland and Cherryland are not cities, and wait.
- **The address is the city's name at the top level,** as `/berkeley`. It is the page shared most, and it matches the local names the campaign uses, such as "Berkeley Trams". A later neighborhood page cannot take a city's name.
- **A city is the ground inside today's city limits,** as the towns of a route already are in `data/routes.json`, and the page says so. The limits of the trams' time were not the same.
- **The page answers the question first.** The heading and the first paragraph say outright that trams ran there and when they stopped, where a source gives it.
- **What a page holds,** in order: the heading and the answer, with the first and last tram where sourced, how many tram lines ran there and the miles of street that carried rails; the map with the city framed and its lines lit up in the whole network; the routes that ran there, each linked to its page, and the train lines; the streets that carried rails in the city, with their old names; what is left to see; the neighboring cities; the pitch for the whole network; and the sources.
- **A section shows only when its data exists,** as on a route page. A city with thin research gets its page with the sections it has, and the gaps fill as research lands.
- **It shows more than the routes of 1932.** The map and the lists take both layers of the geometry file: the 23 routes of 1932 and the track of about 1916, with the Key Route and Southern Pacific trains. The routes alone would leave San Pablo with no line, Richmond with route 1 only and Alameda without its red trains.
- **A city's first and last tram are written by hand,** each with its source, in the cities file. They cannot be worked out: a line's dates belong to parts of it told in words, not to stretches of the geometry. Telegraph Avenue's 1869 is Oakland's horse car, not Berkeley's first tram.
- **It is made the way a route page is.** A cities file in `data/`, written by hand, holds each city's address, name, dates and prose. A module in `site/src/lib/`, beside the routes' one and with a test of its own, joins it to the built files. The pages start under `site/src/routes/dev/`, since no map is approved for the live site.
- **Route pages link to it.** Each town a route page names becomes a link to that city's page, and the city's page links to each of its routes.
- **What is left to see comes from the remnants database,** a file in `data/` in which each remnant names its town. It starts with what `docs/research/tram-towns.md` holds. City pages read it first and the remnants pages later.

It needs these, in order:

1. **City limits in the map data.** `maps/network/fetch.py` fetches today's limits from the Census, and `maps/network/build.py` cuts each line of the geometry file where it crosses a limit and writes on it the town it lies in. Done. That gives a page its frame, lines, streets and length of track. The towns of a route in `data/routes.json` could then be built and not written by hand.
2. **The cities file and the remnants file,** `data/cities.json` and `data/remnants.json`, with their description in `data/CLAUDE.md`, filled from `docs/research/tram-towns.md`. Done.
3. **The join, its test and the development pages:** an index of the cities and a page for each, and the links from the route pages. Done: `site/CLAUDE.md` describes them, under "City pages".
4. **Research for each city:** its first and last tram, and anything for San Pablo and San Leandro, which have nothing to see yet. Done for the dates: every city has both, in `data/cities.json`, and `docs/research/tram-towns.md` says what each rests on and where it is weak. Nothing to see was found in San Pablo or San Leandro.

### System pages

A page for each old system: a company's trams or trains, with the companies it grew out of. It answers "what was the Key System?" and "who ran the red trains?". Built as development pages, at `/dev/systems`.

- **Three systems have a page:** the Key System, the Southern Pacific's red trains, and Richmond's East Shore and Suburban.
- **To answer: the address.** The development pages are at `/dev/systems/key-system`, `/dev/systems/southern-pacific` and `/dev/systems/east-shore-and-suburban`. Where they go when live is not decided: under `/systems`, or at the top level as the cities are.
- **A line belongs to a system by its company,** the `company` the route data gives every route and line. The systems file says which companies each system covers, and every company is in one system, so no line is left without one.
- **The Key System's page takes in its forerunners:** the numbered routes, which the data gives to the Key System, and the lines it gives to Oakland Traction and the Key Route, the companies of the 1911 map. So it holds both the trams and the trains that crossed the bay. Not decided: whether those trains, the lettered lines, want a page of their own.
- **The East Shore and Suburban has its own page,** though it was merged into the Key System's forerunner in 1912 and its lines ran on until 1932 and 1933. Its page says so and links to the Key System's, which links back. The Key System's route 1 ran on its first line, along Macdonald Avenue, so that street is counted on both pages.
- **No page says a company ran a line after it was merged away in 1912.** The East Shore and Suburban's page tells the later years as those of "the lines the railway had built".
- **What a page holds,** in order: the heading and what the system was; its dates that have a name, such as its first and last tram, its miles of street, its cities and the system it joined; the map with its lines lit up in the whole network; its lines, each linked to its route page where it has one, as numbered routes, other tram lines and trains; the cities it ran in, each linked to its page; its story, and a table of its dates with the source of each; what is not certain; the pitch for the whole network; and the sources.
- **A section shows only when its data exists,** as on a route page.
- **It is made the way a city page is.** A systems file in `data/`, written by hand, holds each system's address, names, companies, dates and prose. A module in `site/src/lib/`, with a test of its own, joins it to the built files. `site/CLAUDE.md` describes them, under "System pages".
- **The map cannot light the Key System alone.** The network map's filters choose lines by kind or by track line, and a system is some numbered routes and some track lines. So the Key System's map lights every tram line, the East Shore and Suburban's six lines in Richmond among them, and its caption says so. It wants a filter by company in the map component.
- **Route and city pages do not link to a system's page yet.**
- **To answer:** whether the Southern Pacific's page is named for the red trains or for the East Bay Electric Lines, the company's own name for them. No source read says the trains were red: the name is from the title of a book that was not read.
- **Left off for want of research:** how many cars or riders each system had, its fares, its car houses and shops, the ferries the trains met, and any photo. The Southern Pacific's own trams, of 1912 to 1926 or 1930, are told as not certain and are not drawn.

### Street lookup

**"Were there any trams near my street?"** A visitor gives an address, a street or a corner, and the page says which old lines ran within a walk of it, with a map of the spot.

- **It runs wholly in the visitor's browser.** No outside geocoding service: what a visitor types never leaves their device, and the Worker stays without code.
- **Distance is measured to a line, not to a stop.** No source read gives stops. A tram stopped at any corner where someone rang the bell or flagged it, so the line is near enough the same answer.
- **An address becomes a point from Census street data.** The Census edges file that `maps/network/fetch.py` already downloads gives each block of each street its house-number range on each side and its ZIP codes.
- **Each place has an address file of its own,** so a visitor loads one. `maps/addresses/` builds them, for the 11 cities and the 10 places beside them that are no city, such as Kensington: every named street there, whether or not a line ran near it. Someone a mile from any line is still told how far the nearest was. Berkeley's file is 62 kB compressed and Oakland's, the largest, 239 kB. A quarter to a third of blocks have no number range, so a house number there is put at the end of the block whose numbers come nearest, and marked as not exact.
- **The visitor picks a street from a list as they type,** then adds a house number or a cross street. Free text is never parsed, so there is nothing to misread. A street alone works too, as does a corner, such as "Dwight and College".
- **Walking distance is 800 m,** about ten minutes. The nearest line is always shown, even when it is farther.
- **A "no" is worded with care.** Some lines are not drawn yet, as `maps/network/CLAUDE.md` lists, so the page says none was found on the map so far, never that no tram ran there.
- **The answer comes first,** as a sentence, then each line with its distance and a link to its route page, then the map framed on the spot with the near lines lit.
- **No house number in the URL.** A shareable link holding someone's home address is a privacy problem. The link carries the place, the street and a cross street: with a house number given, the cross street nearest it, so the link points at a corner and not a house.
- **The lookup will not rank in a search,** since its answer is made in the browser. A built page for each street that carried rails would: "were there trams on College Avenue?".

It is built in this order:

1. **The measuring code.** Done: `site/src/lib/lookup/near.ts`, with a test. Given a point, it returns every line with how far off it is and the nearest place on it.
2. **The address files.** Done: `maps/addresses/` builds and commits one for each place, and `site/src/lib/lookup/address.ts` turns a house number or a corner into a point from one, with a test. The files hold nothing about the old lines. Not done: serving a file to the browser, which the page does.
3. **The page.** Done as a development page, `/dev/near`: `site/CLAUDE.md` describes it, under "Street lookup". A visitor picks a place and a street, then gives a house number or picks a cross street. Not done: an answer for a street alone.
4. **The shareable link.** Done: the page's address holds the place, the street and a cross street, and with a house number given the cross street nearest it. `site/CLAUDE.md` says how.
5. **Street pages,** if wanted.

- **To answer:** whether the street pages are part of this feature or wait.
- **To answer:** the page's address, such as `/near`.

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

- **Every line has an id that never changes:** short and readable, made of the operator and the line's earliest known name or number, as `key-6`, `key-chestnut` or `sp-ellsworth`. Not a random id: the files are written by hand and read in diffs. Files join on it, and a line's number, name and page address can then change. The owner agreed to this on 27 December 2026. Not in the data yet: until it is, files join on the route number of 1932.
- **A database of routes** with rich metadata: the dates each route existed, its stops on any given date, since some routes grew, and which bus routes overlap it now. A JSON file will do for now.
- **A geometry file:** every line of the route database traced to coordinates, with its kind, its dates and the evidence for each stretch. `maps/network/` builds it and commits it. It is what the network map component draws, what street lookup measures against and what the year slider filters. The map build writes it as `maps/network/data/network.geojson`, with each stretch of street once, and `maps/network/CLAUDE.md` describes it. It carries the town each line lies in, by today's city limits. It does not yet carry opening dates or old street names.
- **A database of maps:** what the East Bay, and maybe Treasure Island and San Francisco, looked like on a given date.
- **A database of remnants.** A JSON file will do. Each remnant names its town, and the city pages are its first reader.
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
| Map measuring: how far a point is from a line, which lines a date has | The first is written, in JavaScript: `site/src/lib/lookup/near.ts`. The second is not                                                                                                                                              | JavaScript                                                                                    | Street lookup and the year slider run it in the browser                                                                                     |
| Site assets, `site/assets.ts`                                         | TypeScript, part of the SvelteKit build. Moved on 27 December 2026                                                                                                                                                                 | Done                                                                                          | It only copies the colors, fonts and tram drawings into the site                                                                            |
| Site pictures, `site/render.py`                                       | Python, drives Chrome on a Mac                                                                                                                                                                                                     | Move to JavaScript                                                                            | It could then run in CI, and each page could get its own link-preview picture                                                               |
| Tram, `models/tram_car/build.py`                                      | Python, standard library                                                                                                                                                                                                           | Not decided                                                                                   | The tram's shape is defined twice, in this build and in the 3D viewer's JavaScript. A move could leave one definition                       |
| Font, `fonts/northbrae/`                                              | Python with `fonttools`, `shapely` and `numpy`                                                                                                                                                                                     | Stays in Python. The owner decided this on 27 December 2026                                   | `fonttools` is the standard tool for building a font, a rewrite risks changing every letter, and the font is no part of the website's build |

- **Move one build at a time,** as the feature that needs it comes up.
- **The committed output is the test,** where a build writes data. A build moved to JavaScript must first write the same files the Python build wrote. The map drawing is the exception: its lettering changes from outlines to text, so the picture cannot match. Its test is that it draws every line in the geometry file.
- **The geometry file comes before the component.** It is the one thing the Python and JavaScript sides share, so its shape is settled first.
- **Each folder's `CLAUDE.md` says how its build runs.** Update it in the same change that moves the build.
- **The component draws the combined file,** `maps/network/data/network.geojson`, since 27 December 2026, and can draw either layer of it alone. `site/CLAUDE.md` says more under "The network map".
