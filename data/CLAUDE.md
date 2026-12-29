# The data written by hand

Two kinds of file are here. The page content, which the rest of this file describes field by field, and the records that have a schema, which this section covers and whose fields are described in their schemas and nowhere else.

## Records with a schema

The old rail network as records that follow `docs/domain-model.md`: every line of track as tracks of one street each, and the services that rode them. With them, the traces: what that network left that is still out in the world. **This is the network's data, and the one place to change it.** `maps/network/build.py` traces the map from it, `maps/buses/` matches today's buses to it, and the website's service, city and company pages, its photograph picker and its street lookup read it. So a change here can change a page or the map, or stop the build: after one, run `python3 maps/network/build.py` and commit the map file with it.

- `rail/services/`, `rail/tracks/`, `rail/companies/` — one record to a file, named by its id.
- `rail/traces/` — one trace to a file, named by its id: something the trams or trains left that is still there. "Traces" below.
- `evidence/sources/` — the works that claims are read from, one to a file. **These are read:** the network's build and date check and the website's pages cite them by id, so a source's id never changes.
- `evidence/claims/` — what one source says about one thing, in a folder for each source. A claim's id is its path there.
- `schemas/` — what each kind of record may hold, as JSON Schema. **A field is described there and nowhere else:** never describe one in a `CLAUDE.md`. One schema there is of no record: `network-map.schema.json` is the shape of the built map file, `maps/network/data/network.geojson`, which `maps/network/build.py` makes from these records. **So after changing a track or a service, run that build and commit the file with the change:** the lint refuses a push where the file is not what the records make.

**For a question across the records,** as which dates rest on one source, use the views in `data/views.sql` with DuckDB, not a script. Its header has the common questions written out. It has three layers, and only the `staging` one names the records' fields: **when a schema changes, change staging with it,** or the lint refuses the push and names the column. A new kind of record needs a view in `raw` and in `staging`, and its folder in `FOLDERS` in `data/check_views.py`.

What no schema and no check can hold:

- **A record holds what we conclude, and a claim what a source says.** A fact's `basis` names its claims, and gives the reasoning wherever the fact says more or other than they do. A fact with no claim is a guess, and its reasoning says so. A claim that says otherwise goes in the basis's `against`, so a rival date stays tied to the fact it disputes.
- **Read, inferred or guessed is worked out, never written as a word.** A claim is marked `unnamed` where its source shows the thing and does not name it, as a map draws a line along a street it does not letter. A fact is read where a claim of its basis names the thing, inferred where every claim is `unnamed` or the basis is marked `inferred`, and a guess with no claim. Mark a basis `inferred` only where the source names the street and the fact carries the line further along it than the source does. Be strict: a street picked because a line on a small scan lies about there rests on an `unnamed` claim.
- **A track's `stretches` say where part of it rests on other grounds than the rest,** each `between` two cross streets with a basis of its own. A part no entry covers rests on the track's `basis`. So a new track that one source names for half its length gets an entry for the other half, not a `basis` that calls the whole of it read.
- **A claim is never changed to fit a fact.** Its `quote` is the source's own words and its `statement` says no more than they do.
- **What is not known is left out.** No empty value, no placeholder.
- **A track is one company's rails in one street,** `from` one end `to` the other. It is never cut for a date: a fact about part of it says `between` which two cross streets, or stays in `part`, in words, until a source places it. A routing is `legs`, each a track and the cross streets the service rode between. Where a service rode a street with no track record, add the track first, resting on what shows the service there.
- **Two companies' rails in one street are two tracks, each naming the other in `beside`.** One company's rails are one track, however many services or old lines used them. Where the old data had two companies' lines on one stretch the remake took them for two sets of rails, with no source read for it but on Shattuck Avenue and 40th Street: on Yerba Buena Avenue, and on Telegraph Avenue north of 55th Street, that is a guess.
- **A day that is a service's goes on the service, not its rails.** The trams on 40th Street stopped in 1931 and the trains ran on over the same track until 1958, so 1931 is on the service `key-40th`. The Webster Street track of the Southern Pacific still holds a train's and a tram's days in words.
- **A street name in two cities needs `town` on every track that has it,** as `8th St` does, which is three streets. The check asks for it once one track of that name has a town, so give the first one its town when a second city's street of that name gets a track.
- **A service's `page` is copy, and everything outside it is a fact with a basis.** The site's service pages read it, as "A service's page" below says.
- **An end the rails or the cars went on from is marked `goes on`,** on the track or on the run, and a routing that lacks something else says `incomplete`. They were filled from the old data's `goes on at` and `drawn`, which give no source and do not say where to. Some of a track's are only where one old line met the next, so look before trusting one.
- **A track's `basis` says why rails are held in that street between those ends, and nothing else.** What is not drawn goes in a routing's `incomplete` or an end's `goes on`, what is not known in `docs/research/open-questions.md`, and what a source says in a claim.
- **A track's id is its first known owner's code, today's street in full as the Census spells it, the city where the track has a `town`, and `north`, `south`, `east` or `west` where one owner has two tracks in one street:** `ot-ashby-ave`, `sp-8th-st-alameda`, `ot-shattuck-ave-south`. The codes are `ot`, `ess`, `key` and `sp`. It never changes once given, and is never a service's id: the check refuses that. The ids of the old lines, which the pages, the photographs and the buses join on, live on as service ids.
- **A track's ends and every `between` are held to today's streets, by name and order.** `check_legs.py`, under "The check and the types", refuses a cross street that does not meet the track's street and a leg that rides past its track's end. It cannot show that rails lay there, and it does not see a track cut short by less than 70 m, a place put at the wrong spot, or a street that was somewhere else in the trams' time.
- **A service known only from its rails is a stub.** It holds `stub`, the tracks it is known from, in place of days, names and a routing, and copies nothing: a page reads the streets and days from the tracks, and must call them the rails' days. Of the 18 tram lines with a page and no route of 1932, 17 are stubs. When a source gives a stub a number, a name or a path, write that and take `stub` out: the check refuses both together.
- **Most records were moved from `maps/network/` by a script, and read like it.** Route 4, the 14 tracks round it and the companies were written by hand. In a moved record a service's first day is the earliest opening of any of its streets, which its reasoning says; a train line is a service over its own tracks, though the Webster Street track carried a train and a tram; about 40 dated facts are still in `part`, in words; a street's claim from a source that is not a map holds no words of the source; and a dated claim has a quote and no statement. Better any of these when the source is next read.

The check and the types:

- **`node site/check-data.ts`,** which `scripts/lint.sh` runs, refuses a record that does not fit its schema, and what no schema can say: a folder of records it has no schema for, an id that is not its file's name, a claim, company, source, track, service or city that is not there, a claim that no record cites, in `claims` or `against`, and no file in `docs/research/` names by its path, a leg with no basis or that does not begin where the one before it ends, tracks `beside` each other that do not both say so, and a service with both a routing and a `stub`, or neither.
- **`python3 data/check_legs.py`,** which `scripts/lint.sh` runs too, lays each track's street out block by block from `maps/addresses/data/` and finds how far along it each cross street meets it. Standard library only, and it builds no file.
    - **Every part of a track is ridden by a service,** by a leg or by a stub, and it refuses a part that is not: what ran on rails is a fact about a service, so the map cannot draw rails no service covers. Rails known only as rails get a stub, with `between` where it is part of a track.
    - **It refuses** a track end or a `between`, of a leg, of a track's `use` or of a stub, that does not meet the track's street or meets it at several spots with nothing to choose between them; a track or a `between` whose two names are one spot; a `between` beyond its track's ends, or in a `use` against the order of `from` and `to`; and a leg that begins more than 70 m from where the leg before it ends, which is a street ridden with no track.
    - **A place in words** is one of `places` in `maps/network/settings.json`, and is put at its street's nearest point, within 400 m. A street the Census files under two names is joined by that file's `also called`. A new place needs its point there.
    - **A street name in two cities** is told apart by the track's `town`. Without one, the stretch that both ends meet is taken.
    - **`legs-accepted.json` lists the faults let stand,** each with a `reason`, never empty: `apart` for two `streets` that today stand more than 35 m apart, and `one spot`, `several spots`, `beyond` or `legs apart` for a `name` on a `track`. The check fails on an entry that matches no fault any more, so take it out with the mend. Mend a record in preference to listing it, and list one only after looking at the corner: most of the entries are streets since cut or rebuilt, and the three that are open are in `docs/research/open-questions.md`.
    - **`test_check_legs.py` tests it** on a small made-up town, and the lint runs that too: the real records have almost no faults, so they cannot show that the check still sees one. Add a case there with any new thing the check refuses.
    - **The figures at its top are judgments:** how wide a corner is one spot, and how wide a gap in a street is bridged. A rebuild of the address files with a newer year of the Census can move a corner and so turn up a fault no record caused.
- **`site/schema-types.ts` makes a TypeScript type from each schema,** into `site/src/built/schemas/`, which git ignores. Never write such a type by hand.

## Page content

Two files hold what the website's history pages say that no build can work out, and the `page` of a service's, a company's or a trace's record holds it for those pages: `cities.json` for the city pages and `photos.json` for the old photographs. All are written by hand, from the research in `docs/research/`.

## A service's page

A service's `page`, in its record under `rail/services/`, is what its page on the site says that no build can work out. A service has a page only when it gets one, and `docs/history-pages.md` says which do: every tram with a number, the trams with none that no numbered one ran all of, and every train. `site/CLAUDE.md` says how the site reads it, under "Service pages".

Everything else on the page is worked out: its number and name from the service's `names`, its ends and the order of its streets from its runs, its openings and closings from the `use` of the tracks it rides, the lines from `maps/network/data/network.geojson` and the buses from `maps/buses/overlaps.json`. Do not repeat in `page` what those hold.

- **`slug`** is the page's address: the number and the name, as `24-dwight-way`. A train line's is its company and its name, as `key-route-berkeley` and `southern-pacific-shattuck-avenue`, so that it cannot be taken for the tram line of the same street. Lower case, with hyphens. Once a page is live, its slug does not change without a redirect from the old one.
- **`photo`** is the photograph that leads the page, by its `id` in `photos.json`, picked by hand. It has to be one whose `services` name this service and that has an `image`, or the site's build stops. `site/CLAUDE.md` says how to choose one, under "Photographs". Left out where the service has no photograph.
- **`title`** is the Key System's name for the route with every word spelled out: `East 18th and West 16th` for "E 18th & W 16th". A line of track is named by its street or place, as `Broadway Terrace`. A train line is named without its company: `Ninth Street`. The page's heading is built from it, and adds a train line's company.
- **A service's towns are not written.** The site works them out from the built map: the cities that hold 150 m or more of its line, in the order it ran. So they are today's limits, not those of the trams' time, and say nothing of a part of a route that is not drawn. A place that is no city, as Kensington, Ashland and Cherryland, is never one.
- **A name it had at another time** is an entry of the service's `names`, after the first, and a fact with a basis like any other. `docs/history-pages.md` plans a redirect from each. A Key Route train line has the letter of the later transbay service, as `F`, only where `docs/research/line-dates.md` ties the line to it, and with no `from`: sources disagree on whether the letters came in 1934 or 1939, and the history says so.
- **`history`** is the service's story, a paragraph to an entry. Left out where there is nothing sourced to say. The page shows the service's opening and closing dates in a table of its own, from the service's `when` and its tracks' `use`, so the history does not list them again.
- **`sources`** lists what `history` and the other names rest on, each a `title` and a `url`, as a city's does. The train lines and the San Lorenzo line have it. The older entries have none yet.

## A city's entry

`cities.json` holds what a city's page says that no build can work out. `docs/history-pages.md` plans the pages, under "City pages". The services that ran in a city, its streets and its length of track come from `maps/network/data/network.geojson`, where each stretch has its `town`. Do not repeat them here.

- **`name`** is the city's name as `maps/network/data/towns.json` has it. Files join on it. Every city of that file has one entry here, in its order, north to south.
- **`slug`** is the page's address: the name in lower case, with hyphens, as `san-pablo`.
- **`photo`** is the photograph that leads the page, by its `id` in `photos.json`, picked by hand. It has to be one whose `place.town` is this city and that has an `image`, or the site's build stops. Left out where the city has no photograph.
- **`first`** and **`last`** are the first and the last day a tram ran in the city. Each has a `date`, as `1892-05-07`, `1892-05` or `1892`; `when`, which is `by`, `after` or `about` where the source does not give the date outright; `what`, a sentence for a visitor on what happened that day; and `source`, a `title` and a `url`. Left out where no source gives one. A build cannot work them out: a track's dates in `data/rail/tracks/` are for parts of it told in words, and Telegraph Avenue's 1869 is Oakland's horse car, not Berkeley's first tram. A train of the Key Route or the Southern Pacific is not a tram: its dates go in `history`.
- **`history`** is the city's story, a paragraph to an entry. Left out where there is nothing sourced to say.
- **`sources`** lists what `history` rests on, each a `title` and a `url`.

## A company's page

A company's `page`, in its record under `rail/companies/`, is what its page on the site says that no build can work out. A company has a page when it operated a service: the site's build stops at a service whose company has none. `docs/history-pages.md` plans the pages, under "Company pages", and `site/CLAUDE.md` says how the site reads them, under "Company pages". A company's services, its cities and its length of street come from the records and `maps/network/`. Do not repeat them here. The company's name on the page is the record's `name`, and the company it was merged into is the record's `successor`.

- **`slug`** is the page's address: the name in lower case, with hyphens, as `key-system`.
- **`title`** is the page's heading: `The Key System`.
- **`photo`** is the photograph that leads the page, by its `id` in `photos.json`, picked by hand. It has to be one the page shows, as `companies` under "A photograph's entry" says, or the site's build stops.
- **`summary`** says what the company was, in a sentence or two. It goes under the page's heading.
- **`dates`** lists what happened to the company and when. Each has a `date`, as `1904-07-28`, `1933-11` or `1904`; `when`, which is `by`, `after` or `about` where the source does not give the date outright; `what`, a sentence for a visitor; and `source`, a `title` and a `url`. One with a `label`, such as `Last tram`, is also among the facts at the head of the page, under that name. A service's own openings and closings are in its tracks and its record: give here only the dates of the company as a whole.
- **`history`** is the company's story, a paragraph to an entry. Left out where there is nothing sourced to say.
- **`uncertain`** lists what is not known or not settled, a sentence or two to an entry, from the research's own notes of what sources disagree on or what was not found. Left out where there is nothing.
- **`sources`** lists what `history` rests on, each a `title` and a `url`.

Never write that a company ran a line after it was merged away. Oakland Traction, the Key Route and the East Shore and Suburban became the San Francisco-Oakland Terminal Railways on 21 March 1912, so a line of theirs that ran on after that is told as a line "the railway had built", or as part of what became the Key System.

## Traces

A trace is something the trams or trains left that is still there today, out in the world. The owner settled these on 28 December 2026:

- **Nothing kept in a museum is a trace,** such as a preserved car.
- **Nothing is a trace of which nothing is left.** Such a place, as Idora Park, goes in its city's `history`. A name or a saying that lives on is a trace, though there is nothing to look at.
- **No tour or business about the old system is a trace.**
- **Hearsay is welcome, and labeled.** A trace no source shows at first hand holds `hearsay`, which says who says it and what they do not show. Its page puts those words under "Not confirmed". Never drop a trace for being hearsay, and never word one as settled.
- **A page says who says so.** It lists each source with the words of its claims, so every claim of a trace's `basis` has to read well to a visitor. A trace whose claims come from one work is told as one source's word: that is worked out, never written.
- **A photograph names its traces,** in `traces` of its entry in `photos.json`. A trace names only the one that leads its page.
- **A city's page lists no traces.** A trace's page links to its city, its services and their pages, and none of those links back.
- **No claim of a trace uses the word the traces had before,** which the owner wants nowhere in the repo. Where a source uses it, give the claim a `statement` in our words and no `quote`.

## A photograph's entry

`photos.json` lists the old photographs the campaign may publish. The owner decided on 27 December 2026 that these are photographs in the public domain, or under a free license with the credit it asks for, and that each entry says which and why. `docs/research/photographs.md` gives the rules it goes by, where photographs were looked for, and those whose rights are not settled, which stay out of this file. No image file is in the repo. `check_photos.py`, which `scripts/lint.sh` runs, refuses an entry that lacks its rights or names a service, town or company that is not there.

- **`id`** is permanent and readable, as `broadway-oakland-1906`.
- **`title`** is what a caption calls it. **`shows`** says what is in the picture, written by looking at it and not from the source's caption.
- **`caption`** is the caption as printed with it, copied exactly. **`printed in`** is the book or journal, with its date and page. Both only for a photograph taken from print.
- **`page`** is where the holder shows it. **`file`** is the address of the picture itself, to fetch it again. Left out where the holder's address does not last. **`file is`** says `the whole page` where the file is a page of a book and the photograph has to be cut from it.
- **`crop`** cuts the picture out of its file: the left, top, right and bottom edges, each as a part of the file's width or height from 0 to 1. **`weak`** is what an editor found weak in the picture: `repeat`, with the better copy's id in `repeat of`, `nothing to see`, `engineering plate` or `poor print`. It keeps nothing off a page by itself: `site/src/lib/photos/photos.ts` says which kinds a page skips. **`turn`** turns the cut picture upright, by 90, 180 or 270 degrees clockwise, where a plate is printed sideways. **`image`** is where the copies the site shows are stored. `photos/publish.py` writes it, so never write it by hand. `photos/CLAUDE.md` describes both.
- **`pixels`** is the file's width and height, where measured. **`quality`** is a note on a printed photograph: how good the print is and about how wide the photograph is on the page.
- **`holder`** is the library or archive, with its collection and number where known. **`maker`** is the photographer or publisher, as the source states. Left out where none is named.
- **`date`** is as `1908`, `1908-05` or `1908-05-24`. **`when`** is `by`, `after` or `about` where the date is not outright: a photograph in a book of 1915 is `by` 1915, whatever year its caption claims. **`date from`** says whose date it is: `source`, `postmark`, or `reading` for a session's own reading of the picture.
- **`rights`** says why the campaign may publish it:
    - `reason` is the rule it rests on, one of those `docs/research/photographs.md` gives: `published before 1931`, `US government work`, `unpublished, made before 1906, maker unknown`, `unpublished, maker died before 1956`, `holder says public domain`, or `free license`.
    - `license`, `license url` and `credit` are for a `free license` only: the license by its short name, as `CC BY 2.0`, the address of its terms, and the credit line it asks for. A page that shows the picture must show the credit and link the license.
    - `evidence` is what shows that the rule holds, such as the imprint and card number, the issue it was printed in, or where the holder states the license.
    - `holder says` is the holder's own statement of rights, copied exactly, where it makes one. It is kept so that a page can give the credit a holder asks for.
    - `checked` is the day it was looked at.
- **`place`** is where the picture was taken. Left out where nothing tells.
    - `where` says it in words, and `town` is the city, by its `name` in `cities.json`. A city's page shows every photograph with its `town`. The Key Route's pier is given to Oakland.
    - `sure` is `corner` where it is known to the block, `street` where only the street is, and `area` for anything wider, such as the pier.
    - `point` is the longitude and latitude, only where `sure` is `corner`. It is the corner's point in `maps/addresses/data/`, so it is today's corner, and the camera stood somewhere near it.
    - `facing` is the way the camera looked, where it can be told. `from` says whose place it is: `source`, or `reading`.
- **`cars`** lists the cars in view, one entry for each kind of car, and is an empty list where the street is empty. Every photograph with `services` and an `image` has it, since a service's page leaves out a photograph whose every car is surely another service's. An entry has `type`, `tram` or `train`, and `power`, `horse`, `cable`, `steam` or `electric`. It has `company`, an id in `data/rail/companies/`, only where the car or the date settles it, and `service`, an id in `data/rail/services/`, only where a sign on the car or the place settles it: a steam train at Berkeley station is the Southern Pacific's Shattuck Avenue service, and a tram at a corner ten services used is left with none. `number` is the car's number where it can be read.
- **`streets`** lists the streets whose rails are in view, each by its name in `maps/network/data/network.geojson` for the entry's town, as `San Pablo Ave`, so that a street's photographs can be found by the name the map data uses. That is today's name: Castro Street in Hayward is `Mission Blvd`. A street the network data does not have is told in `where` only.
- **`services`** lists the services that ran at the place, by their ids in `data/rail/services/`. For a `corner` they are those the built map has within 40 m of the point. For a `street` they were picked by hand. They say what ran there, at any time, not what the picture shows: a view of 1870 on Broadway lists the electric lines that came later.
- **`traces`** lists the traces whose place the picture shows, by their ids in `rail/traces/`. A trace's page shows every photograph that names it.
- **`companies`** lists the companies the picture belongs to, by their `id` in `rail/companies/`. A picture of a car with no place has this and no `services`. A picture of a bus with no tram or train in it belongs to no company here: the pages are of trams and trains, and a company's page shows its photographs. One with both, as a tram beside the bus that met it, keeps its company. A company's page shows every photograph that names it, unless the date puts it outside the company's years or `cars` says every car in view is another company's. So where a place had two companies' rails and the cars are one's, say so in `cars`. A picture of an Oakland Traction car names Oakland Traction, not the Key System that took it over.
- **`kind`** is `film` for a moving picture. Left out for a photograph.

**To find photographs:** by service, `services`; by city, `place.town`; by street, `streets` with the town; by company, `companies`; by trace, `traces`; by place on the map, `place.point`, which only a `corner` has; by year, `date`.

Add a photograph only when its rights are sure, and say what makes them sure in `evidence`. One that is likely goes in the research doc's "Not settled" until what it lacks is found. Keep the set varied: a ninth view of the pier adds less than a first of a line that has none.

## Rules

- **Only what a source says.** A paragraph of `history` or of a trace's `page` states what the research in `docs/research/` or the evidence in `maps/network/` supports, and nothing else. A section of the page with no data is left off: never write to fill one.
- **The campaign's terms apply,** as the root `CLAUDE.md` gives them: "tram", and never an argument for bringing back one line.
- **Dates in prose** are written as the site writes them, month first: February 1, 1938.
