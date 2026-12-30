# The data written by hand

Everything here is a record with a schema, and a field is described in its schema and nowhere else. This file says what no schema can hold. Its later sections do so for the words of a page, the traces and the photographs.

## Records with a schema

The historic rail network as records that follow `docs/domain-model.md`: every line of track as tracks of one street each, and the services that rode them. With them, the traces: what that network left that is still out in the world. **This is the network's data, and the one place to change it.** `maps/network/build.py` traces the map from it, `maps/buses/` matches today's buses to it, and the website's service, town and company pages, its photograph picker and its street lookup read it. So a change here can change a page or the map, or stop the build: after one, run `python3 maps/network/build.py` and commit the map file with it.

- `rail/services/`, `rail/tracks/`, `rail/companies/` — one record to a file, named by its id.
- `rail/towns/` — the towns the network ran in, one record to a file: a city, or a place of no city. **`maps/network/fetch.py` fetches the limits of each town that has a record,** by its `name` and `type`, into `maps/network/data/towns.json`, north to south, so run it and the map's build after adding one. The check refuses a town that is in one and not the other. A town's `page` is copy, as a service's is: its first and last tram are the page's words with the page's source, not facts with a basis, since no claim record holds them yet.
- `rail/streets/` — what a street was called while cars ran on it, one street to a file. "Streets' historic names" below.
- `rail/photos/` — one historic photograph to a file, named by its id. "Photographs" below.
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
- **Two companies' rails in one street are two tracks, each naming the other in `beside`.** One company's rails are one track, however many services or historic lines used them. Where the old data had two companies' lines on one stretch the remake took them for two sets of rails, with no source read for it but on Shattuck Avenue and 40th Street: on Yerba Buena Avenue, and on Telegraph Avenue north of 55th Street, that is a guess.
- **A day that is a service's goes on the service, not its rails.** The trams on 40th Street stopped in 1931 and the trains ran on over the same track until 1958, so 1931 is on the service `key-40th`. The Webster Street track of the Southern Pacific still holds a train's and a tram's days in words.
- **A street name in two towns needs `town` on every track that has it,** as `8th St` does, which is three streets. The check asks for it once one track of that name has a town, so give the first one its town when a second town's street of that name gets a track.
- **A service's `operators` are sightings, earliest company first.** Each says a source shows that company running it on a day. Add a company only on a source: never fill in who must have run it. The day a service passed from one company to the next is the first company's `successor`, held once in its record, and the site works out "from 1912" from it. `site/check-data.ts` refuses two companies that no `successor` joins, in that order, and a service on rails whose owner no `successor` joins to its company. The companies before Oakland Traction have no record, so nothing names who ran a service before 1911.
- **A service's `page` is copy, and everything outside it is a fact with a basis.** The site's service pages read it, as "A service's page" below says.
- **An end the rails or the cars went on from is marked `goes on`,** on the track or on the run, and a routing that lacks something else says `incomplete`. Some of a track's are only where one historic line met the next, or where the track stops short of a place a source names, and two rest on no source, which `docs/research/open-questions.md` lists. So read an end's basis before trusting it.
- **A track's `basis` says why rails are held in that street between those ends, and nothing else.** What is not drawn goes in a routing's `incomplete` or an end's `goes on`, what is not known in `docs/research/open-questions.md`, and what a source says in a claim.
- **A track's id is its first known owner's code, today's street in full as the Census spells it, the town where the track has a `town`, and `north`, `south`, `east` or `west` where one owner has two tracks in one street:** `ot-ashby-ave`, `sp-8th-st-alameda`, `ot-shattuck-ave-south`. The codes are `ot`, `ess`, `key` and `sp`. It never changes once given, and is never a service's id: the check refuses that. The ids of the historic lines, which the pages, the photographs and the buses join on, live on as service ids.
- **A track's ends and every `between` are held to today's streets, by name and order.** `check_legs.py`, under "The check and the types", refuses a cross street that does not meet the track's street and a leg that rides past its track's end. It cannot show that rails lay there, and it does not see a track cut short by less than 70 m, a place put at the wrong spot, or a street that was somewhere else in the trams' time.
- **A service known only from its rails is a stub.** It holds `stub`, the tracks it is known from, in place of days, names and a routing, and copies nothing: a page reads the streets and days from the tracks, and must call them the rails' days. Of the 18 tram lines with a page and no route of 1932, 17 are stubs. When a source gives a stub a number, a name or a path, write that and take `stub` out: the check refuses both together.
- **Most records were moved from `maps/network/` by a script, and read like it.** Route 4, the 14 tracks round it and the companies were written by hand. In a moved record a service's first day is the earliest opening of any of its streets, which its reasoning says; a train line is a service over its own tracks, though the Webster Street track carried a train and a tram; about 40 dated facts are still in `part`, in words; a street's claim from a source that is not a map holds no words of the source; and a dated claim has a quote and no statement. Better any of these when the source is next read.

The check and the types:

- **`node site/check-data.ts`,** which `scripts/lint.sh` runs, refuses a record that does not fit its schema, and what no schema can say: a folder of records it has no schema for, an id that is not its file's name, a claim, company, source, track, service or town that is not there, a track's id that is not its code, street and town, a street's id that is not its street and town, a street no track lies in, a work or photograph free as published before 1931 and dated later, a photograph dated after the work it was printed in, a claim that no record cites, in `claims` or `against`, and no file in `docs/research/` names by its path, a leg with no basis or that does not begin where the one before it ends, tracks `beside` each other that do not both say so, and a service with both a routing and a `stub`, or neither.
- **`python3 data/check_legs.py`,** which `scripts/lint.sh` runs too, lays each track's street out block by block from `maps/addresses/data/` and finds how far along it each cross street meets it. Standard library only, and it builds no file.
    - **Every part of a track is ridden by a service,** by a leg or by a stub, and it refuses a part that is not: what ran on rails is a fact about a service, so the map cannot draw rails no service covers. Rails known only as rails get a stub, with `between` where it is part of a track.
    - **It refuses** a track end or a `between`, of a leg, of a track's `use` or of a stub, that does not meet the track's street or meets it at several spots with nothing to choose between them; a track or a `between` whose two names are one spot; a `between` beyond its track's ends, or in a `use` against the order of `from` and `to`; and a leg that begins more than 70 m from where the leg before it ends, which is a street ridden with no track.
    - **Two tracks may not lie over each other in one street** unless each names the other in `beside`: it refuses more than 70 m held by both. Join them where they are one company's rails, and name each in the other where they are two companies'.
    - **One stretch of a track has one last day.** It refuses two `use` entries of one `power`, or of none, that end on different days and share more than 70 m. A whole-track day beside a part's is the usual cause: give each entry its `between`, or move a service's last day to the service. An entry in `part` is not placed, so it is not held to this, and no list lets either of these two faults stand.
    - **A street's historic name is held to today's streets too:** it refuses a name in a town the street does not run in, and one `between` two names that do not both meet the street or are one spot on it. No fault of these is let stand by a list: leave the `between` out.
    - **A place in words** is one of `places` in `maps/network/settings.json`, and is put at its street's nearest point, within 400 m. A street the Census files under two names is joined by that file's `also called`. A new place needs its point there. Rails off the streets are a way in that file's `own ground`, and a track names it as its `street`.
    - **A street name in two towns** is told apart by the track's `town`. Without one, the stretch that both ends meet is taken.
    - **`legs-accepted.json` lists the faults let stand,** each with a `reason`, never empty: `apart` for two `streets` that today stand more than 35 m apart, and `one spot`, `several spots`, `beyond` or `legs apart` for a `name` on a `track`. The check fails on an entry that matches no fault any more, so take it out with the mend. Mend a record in preference to listing it, and list one only after looking at the corner: most of the entries are streets since cut or rebuilt, and the three that are open are in `docs/research/open-questions.md`.
    - **`test_check_legs.py` tests it** on a small made-up town, and the lint runs that too: the real records have almost no faults, so they cannot show that the check still sees one. Add a case there with any new thing the check refuses.
    - **The figures at its top are judgments:** how wide a corner is one spot, and how wide a gap in a street is bridged. A rebuild of the address files with a newer year of the Census can move a corner and so turn up a fault no record caused.
- **`site/schema-types.ts` makes a TypeScript type from each schema,** into `site/src/built/schemas/`, which git ignores. Never write such a type by hand.

## Page content

The `page` of a service's, a company's, a town's or a trace's record holds what the website's page says that no build can work out. A town's `page` is described in `schemas/town.schema.json` alone. All are written by hand, from the research in `docs/research/`.

## A service's page

A service's `page`, in its record under `rail/services/`, is what its page on the site says that no build can work out. A service has a page only when it gets one, and `docs/history-pages.md` says which do: every tram with a number, the trams with none that no numbered one ran all of, and every train. `site/CLAUDE.md` says how the site reads it, under "Service pages".

Everything else on the page is worked out: its number and name from the service's `names`, its ends and the order of its streets from its runs, its openings and closings from the `use` of the tracks it rides, the lines from `maps/network/data/network.geojson` and the buses from `maps/buses/overlaps.json`. Do not repeat in `page` what those hold.

- **`slug`** is the page's address: the number and the name, as `24-dwight-way`. A train line's is its company and its name, as `key-route-berkeley` and `southern-pacific-shattuck-avenue`, so that it cannot be taken for the tram line of the same street. Lower case, with hyphens. Once a page is live, its slug does not change without a redirect from the old one.
- **`photo`** is the photograph that leads the page, by its id in `rail/photos/`, picked by hand. It has to be one whose `services` name this service and that has copies for the web, or the site's build stops. `site/CLAUDE.md` says how to choose one, under "Photographs". Left out where the service has no photograph.
- **`title`** is the Key System's name for the route with every word spelled out: `East 18th and West 16th` for "E 18th & W 16th". A line of track is named by its street or place, as `Broadway Terrace`. A train line is named without its company: `Ninth Street`. The page's heading is built from it, and adds a train line's company.
- **A service's towns are not written.** The site works them out from the built map: the towns that hold 150 m or more of its line, in the order it ran. So they are today's limits, not those of the trams' time, and say nothing of a part of a route that is not drawn. A town that is no city, as Ashland and Cherryland, is among them, and has no page to link to.
- **A name it had at another time** is an entry of the service's `names`, after the first, and a fact with a basis like any other. `docs/history-pages.md` plans a redirect from each. A Key Route train line has the letter of the later transbay service, as `F`, only where `docs/research/line-dates.md` ties the line to it, and with no `from`: sources disagree on whether the letters came in 1934 or 1939, and the history says so.
- **`history`** is the service's story, a paragraph to an entry. Left out where there is nothing sourced to say. The page shows the service's opening and closing dates in a table of its own, from the service's `when` and its tracks' `use`, so the history does not list them again.
- **`sources`** lists what `history` and the other names rest on, each a `title` and a `url`. The train lines and the San Lorenzo line have it. The older entries have none yet.

## A company's page

A company's `page`, in its record under `rail/companies/`, is what its page on the site says that no build can work out. A company has a page when it operated a service: the site's build stops at a service whose company has none. `docs/history-pages.md` plans the pages, under "Company pages", and `site/CLAUDE.md` says how the site reads them, under "Company pages". A company's services, its towns and its length of street come from the records and `maps/network/`. Do not repeat them here. The company's name on the page is the record's `name`, and the company it was merged into is the record's `successor`.

- **`slug`** is the page's address: the name in lower case, with hyphens, as `key-system`.
- **`title`** is the page's heading: `The Key System`.
- **`photo`** is the photograph that leads the page, by its id in `rail/photos/`, picked by hand. It has to be one the page shows, as `companies` in `schemas/photo.schema.json` says, or the site's build stops.
- **`summary`** says what the company was, in a sentence or two. It goes under the page's heading.
- **`dates`** lists what happened to the company and when. Each has a `date`, as `1904-07-28`, `1933-11` or `1904`; `when`, which is `by`, `after` or `about` where the source does not give the date outright; `what`, a sentence for a visitor; and `source`, a `title` and a `url`. One with a `label`, such as `Last tram`, is also among the facts at the head of the page, under that name. A service's own openings and closings are in its tracks and its record: give here only the dates of the company as a whole.
- **`history`** is the company's story, a paragraph to an entry. Left out where there is nothing sourced to say.
- **`uncertain`** lists what is not known or not settled, a sentence or two to an entry, from the research's own notes of what sources disagree on or what was not found. Left out where there is nothing.
- **`sources`** lists what `history` rests on, each a `title` and a `url`.

Never write that a company ran a line after it was merged away. Oakland Traction, the Key Route and the East Shore and Suburban became the San Francisco-Oakland Terminal Railways on 21 March 1912, so a line of theirs that ran on after that is told as a line "the railway had built", or as part of what became the Key System.

## Traces

A trace is something the trams or trains left that is still there today, out in the world. The owner settled these on 28 December 2026:

- **Nothing kept in a museum is a trace,** such as a preserved car.
- **Nothing is a trace of which nothing is left.** Such a place, as Idora Park, goes in its town's `history`. A name or a saying that lives on is a trace, though there is nothing to look at.
- **No tour or business about the historic system is a trace.**
- **Hearsay is welcome, and labeled.** A trace no source shows at first hand holds `hearsay`, which says who says it and what they do not show. Its page puts those words under "Not confirmed". Never drop a trace for being hearsay, and never word one as settled.
- **A page says who says so.** It lists each source with the words of its claims, so every claim of a trace's `basis` has to read well to a visitor. A trace whose claims come from one work is told as one source's word: that is worked out, never written.
- **A candidate that was judged and turned down stays a record,** with `status` `rejected` and a `rejection`: the rule it fails, why, and under `reopen` what evidence would overturn it. The owner settled this on 28 December 2026. Its `basis` holds what was read for it, and it has no `page`. Never delete a trace to reject it, and before adding one, look for it among the rejected. To overturn one, add the new source's claims and change its `status`. A candidate nobody has judged is not a record yet: it stays in `docs/research/traces.md`.
- **Each stair or path is a trace of its own,** since people are attached to the one by their house. The owner settled this on 28 December 2026. A town's stairs and paths as a whole are a trace too, which holds what sources say of them all, and each stair names it in `partOf`. A stair with no source of its own that ties it to the trams is not one yet: never give it a page on the strength of the whole. `kind` `path` with `town` picks out the stairs of a town, for an index.
- **A building that only stands where something of the trams was is no trace.** It is one where it kept the name, as Key Route Lofts, and then its `kind` is `name`.
- **A photograph names its traces,** in `traces` of its record in `rail/photos/`. A trace names only the one that leads its page.
- **A town's page lists no traces.** A trace's page links to its town, its services and their pages, and none of those links back.
- **No claim of a trace uses the word the traces had before,** which the owner wants nowhere in the repo. Where a source uses it, give the claim a `statement` in our words and no `quote`.
- **A trace's `point` is worked out, never copied.** A corner or an address is read from `maps/addresses/data/`, a building, stair or tunnel from its outline on a map, and a stretch of street is marked at its middle. A coordinate in `docs/research/traces.md` is a note of where to look: one copied from there put a published dot 380 m from its corner. No check holds a point to the streets its `where` names.

## Streets' historic names

`rail/streets/` holds what a street was called while trams or trains ran on it, where that was not today's name. The tracks, the services and the map are written in today's names, and the site's service and town pages show these under them. They came from `names` in `maps/network/settings.json` on 29 December 2026, which is gone, and before that from `docs/research/street-names.md`.

- **A record is a street, not a track,** since a street was renamed once whoever's rails lay in it. Its id is its `street` and its `town`, and it has a `town` where its tracks do.
- **Only a street with a track has a record, and only names cars could have run under.** A name that went before any rails, a spelling, a street that is only a cross street here and a street not researched stay in the research file. The site leaves out a name that went before the street's first rails, so a name near that line may be a record and on no page.
- **`between` is given only where both ends are known and are streets of today that meet the street.** Ten of the 43 names have one. The rest have none: an end is the bay, a town's limit or a street since gone, or no source says. `where` then holds all that is known, in words.
- **`where` is copy,** the words a page shows after the name and its date. Keep it when adding a `between`.
- **`towns` are by today's limits,** since a page picks a town's names by them. Pleasant Valley Avenue's name is in Oakland alone, though the research has it in Oakland and Piedmont.
- **The claims were written from the research file's notes, with no source opened again,** and each says so in `context`. A count of addresses across several editions of a directory is one claim, filed under one edition. Better one when its source is next read.
- **A directory is one source for a publisher's run,** as `husted-directory`, with the edition in each claim's `issued` and `url`.
- **`scripts/search_sources.py` reads these** to say what a street was called then, and to look for it under those names with `--then`.

**To find a street's names,** use the `street_names` view of `data/views.sql`.

## Photographs

`rail/photos/` holds the historic photographs the campaign may publish, one to a file. The owner decided on 27 December 2026 that these are photographs in the public domain, or under a free license with the credit it asks for, and that each record says which and why. `docs/research/photographs.md` gives the rules it goes by, where photographs were looked for, and those whose rights are not settled, which get no record. No image file is in the repo.

- **Add a photograph only when its rights are sure,** and say what makes them sure in `evidence`. One that is likely goes in the research doc's "Not settled" until what it lacks is found.
- **A photograph of today shows a trace as it stands,** and its record names its `traces` and nothing else of where it is: no `place`, `tracks`, `services` or `companies`. A town's, a service's and a company's pages show historic photographs only, and those fields are how they pick.
- **Keep the set varied:** a ninth view of the pier adds less than a first of a line that has none.
- **Never write what `photos/publish.py` stores.** Where a photograph's copies for the web are, and its file's size, are in `photos/images.json`, which that script alone writes. A record with no copy there is on no page. `photos/CLAUDE.md` says more.
- **A photograph from a book or journal names it in `printed in`,** by a source's id. Add the source's record first where it has none: a journal's is one volume, as `electric-railway-journal-1909`.
- **`tracks` and `services` say what was at the place at any time,** not what the picture shows. What it shows goes in `cars`. So a service drawn later near a corner photograph fails the check until the photograph names it: add it, and look at the service's page after.
- **`python3 data/check_photos.py`,** which `scripts/lint.sh` runs, holds what the schema and `site/check-data.ts` cannot: a license that lets anyone publish, a point only at a corner and in the East Bay, services only where the place is known to the street, `cars` on every photograph a service's page can show, each track in the photograph's town, every track of a street where one is named, a corner's point that is a corner of today's streets, a corner's `services` that are those the built map has within 40 m, and a crop on every whole page that has copies.

**To find photographs,** use the `photos` and `photo_cars` views of `data/views.sql`.

## Rules

- **Only what a source says.** A paragraph of `history` or of a trace's `page` states what the research in `docs/research/` or the evidence in `maps/network/` supports, and nothing else. A section of the page with no data is left off: never write to fill one.
- **The campaign's terms apply,** as the root `CLAUDE.md` gives them: "tram", and never an argument for bringing back one line.
- **Dates in prose** are written as the site writes them, month first: February 1, 1938.
