# The network map

The old East Bay tram network as data, and maps drawn from it by a script. Everything is written by hand in one file, `network.json`, as lists of street names; the build traces those along real streets and writes geometry files and pictures. There are two pictures:

- `network.svg` — all 23 of the Key System's tram routes of 1932, from Richmond to Hayward, seven of them only in part.
- `berkeley-oakland-1916.svg` — a closer picture of Berkeley and Oakland about 1916, with the tram track, the Key Route's transbay trains and the Southern Pacific's electric trains. The owner wants a tight, dense picture of this kind for the website's front page. It is a first reading of the 1911, 1916 and 1927 maps.

Neither is on the website yet: the owner has not approved one for the site, and both rest on readings and assumptions that each file's notes list.

`docs/research/network-maps.md` has the source maps, the full 1932 route list and how a source may be used. Read it before adding a route.

## Files

- `network.json` — the network, in two layers of lines written the same way. Written by hand.
    - `track` is streets that had rails, by kind, with every source that shows them. It does not say which numbered route ran where. Today it holds track about 1916 from Richmond to Hayward: Berkeley and Oakland read closely, and Richmond, East Oakland, Alameda and the line to Hayward from the small 1911 map.
    - `routes` is the numbered services of one date, each as the streets it ran along. Today it holds the Key System's tram routes of 5 December 1932.
- `sources.json` — the sources `network.json` cites, by id: title, maker, address, rights and `strength` (`period`, `secondary` or `web`). A map or route list also has `shows`, the date of the network it depicts, and is what most runs' evidence cites. The rest are cited for dates, and two for streets they give in words: a claim in the geometry files that cites one of those has no `shows`. Written by hand.
- `labels.json`, `labels-1916.json` — one per picture: the lettering and title plate, and also which `layer` of `network.json` the picture is drawn from, the `frame` of the world it shows, its `width` and the file it is written `out` to. Written by hand.
- `fetch.py` — downloads US Census Bureau TIGER/Line files and writes `data/`. Standard library only. It keeps its downloads in `.cache/`, which git ignores.
- `suspects-accepted.json` — the shape faults in `data/network.geojson` that are known and let stand, each with a reason. Written by hand. "Shape faults" below.
- `check_dates.py` — checks every opening and closing date of `network.json` against the claim it rests on. Standard library only. "Dates against the research" below.
- `data/streets.json`, `data/water.json`, `data/towns.json` — built by `fetch.py`: the streets the lines are traced along, the water, and today's limits of the 11 cities the network ran in, from the Census Bureau's file of places. `TOWNS` in `fetch.py` lists the cities. Never edit them by hand.
- `build.py` — traces every route along the streets, writes the geometry files and draws the pictures. Needs `fonttools`, pinned in `requirements.txt`.
- `data/network.geojson`, `data/routes.geojson`, `data/track-1916.geojson` — the geometry files, built by `build.py`: the layers joined, and one for each layer. Never edit them by hand. `docs/history-pages.md` plans for the website's map, street lookup and year slider to read them, so their shape is a contract: change it with care.
- `network.svg`, `berkeley-oakland-1916.svg` — built by `build.py`, which draws every picture listed in its `PICTURES`. Never edit them by hand.

After changing `network.json`, run `python3 fetch.py` if a run names a street it did not name before, then `build.py`, then look at the picture and commit everything. No check rebuilds the map, because the build needs `fonttools`. So a stale picture is not caught: rebuilding is on whoever makes the change. The build also checks the evidence of every line.

## How a route is written

A route has a `kind` (`tram`, `key` for a Key Route train or `sp` for a Southern Pacific train) and one or more runs. A run has `streets`, a list of names, and `evidence`. The tram rides along every name but the first and last, which only say where the run starts and ends. `["University Ave", "6th St", "Dwight Way", "College Ave"]` rides 6th Street from University to Dwight, then Dwight to College.

- **`id`** is the line's permanent handle, which other files join on: `maps/buses/`, the website's pages. The route pages session asked for it on 27 December 2026 and reported the owner's agreement. Once given, an id never changes and is never given to another line, whatever happens to the name or number. The build refuses a line without one, or two with the same.
    - **Its form** is an operator and the line's earliest known name or number, in lowercase words joined by hyphens: `key-6` for a Key System route of 1932 (`key-chestnut` for the one with letters), `key-claremont` for a Key Route train, `sp-ellsworth` for a Southern Pacific train, `ess-macdonald` for the East Shore and Suburban, and `ot-telegraph` for tram track, after the Oakland Traction Company that the 1911 map names as its owner.
    - **A track line's id is weaker than a route's,** unless it is one of the ten below. A tram line in the `track` layer is a grouping of streets made for reading the maps, such as `ot-east-oakland`, not a service. When one is split or merged, retire its id and give the new lines new ones.
    - **Sixteen track lines' ids are as permanent as a route's,** because the website gives each a page of its own, as a line no route of 1932 ran on: `ot-ashby`, `ot-spruce`, `ot-east-12th`, `ot-broadway-terrace`, `ot-shattuck-north`, `ot-washington`, `ot-hopkins`, `ot-santa-clara`, `ot-san-jose`, `ess-23rd`, `ess-sixth`, `ess-ohio`, `ess-pullman`, `ess-stege`, `ess-grand-canyon` and `key-40th`. The route pages session asked for this on 27 December 2026. Never split, merge or rename one: if its streets turn out wrong, change its runs and keep the id.
    - **Retired:** `ot-alameda`, parted on 27 December 2026 into `ot-santa-clara` and `ot-san-jose`, which have dates of their own. Never give it to another line.
- **`company`** is who ran the line, in words a page can show, and the build refuses a line without it. A route of 1932 has `Key System`. A track line has the company its id is named after, as of the 1911 map: `Oakland Traction`, `East Shore and Suburban`, `Key Route` or `Southern Pacific`. The first three merged into the San Francisco-Oakland Terminal Railways on 21 March 1912, by the El Cerrito chronology in `docs/research/line-dates-evidence.md`, so by the track layer's date of about 1916 that was the company's name; the field keeps the older one, which says which system a line came from. A line some other company built or ran first, such as the Oakland Railroad's on Telegraph Avenue, still has `Oakland Traction`.
- **Names are today's, as the Census spells them:** `Martin Luther King Jr Way`, not the Grove Street of 1932. What a street was called then is in `names`, below. The build finds where two streets meet, and when two street names meet in more than one place it takes the shortest run.
- **A first or last name may be a place** from `places`, a point given as longitude and latitude, where no cross street marks the spot.
- **`also called`** gathers a street the Census files under several names. The Census files some stretches without the last word, as `Grand` for `Grand Ave`. `fetch.py` takes those by itself only while no other street here shares the short name, so when you add `Grand St`, list `Grand` under `Grand Ave` here. If a picture or `data/routes.geojson` changes after a fetch though you did not touch its lines, this is the likely cause.
- **`goes on at`** lists the ends of a route that are not real ends, because the route carries on off the map or along a part not yet drawn. Those ends get no dot.
- **`drawn`** is `all` or `part`, in the `routes` layer only, and `note` says what is missing or could not be made out.
- **`caveat`** is the same for a visitor, where `note` is for a researcher: one to three plain sentences on what of the route is not drawn and what is uncertain about where it ran. The route pages session asked for it on 27 December 2026 and shows it on a route's page. Twelve routes have one, and the sixteen track lines that have pages. Write dates month first, streets by today's name with the old one where it helps, and "tram". Name no file, id or source id, and say which list or map is meant. Leave it out where a visitor needs to know nothing. When a `note` changes, look at the `caveat` too. The build refuses one that names a file or an id, or writes a date day first.
- **`opened` and `closed`** list the dates known for a line, one entry for each `part` of it and each source worth keeping. They came from `docs/research/line-dates.md` on 27 December 2026; `docs/research/line-dates-evidence.md` has every source's row, and is where to look before changing one.
    - **`date`** is a year, a year and month, or a day: `1905`, `1909-03`, `1891-05-12`. **`when`** qualifies it: `by` for no later than, `after` for no earlier than, `about`. Without `when` the source gives that date outright.
    - **`as`**, on an opening, is `horse`, `cable`, `steam` or `electric`. A street that had horse cars and then electric ones has an entry for each. **`from`** on the later one names what it replaced, so `"as": "electric", "from": "horse"` is a change of cars on rails already there, not new track. The route pages session asked for it on 27 December 2026, to stop telling a change by matching the words of `part`. The build refuses a `from` with no earlier opening of that kind on the line. The two entries' `part` need not match: Telegraph Avenue had horse cars only as far as 36th Street.
    - **`claim`** is the id of the claim the date rests on, in `docs/research/claims.json`. "Dates against the research" below.
    - **`source`** is an id from `sources.json`, **`url`** the issue or page it was read in where the source is a run of them, and **`note`** what else the research found: the other dates sources give, or that a paper was read only as a snippet.
    - **`streets`** lists the streets the date holds for from end to end, as this line rides them. The build copies an entry onto those stretches in `data/network.geojson`. Leave it out when the date covers only part of a street, as most do: then the entry says so in `part` and stays in `network.json`.
    - **A closing in the 1930s mostly rests on the 1932 list alone.** The research found the Railroad Commission's leave for most, a few weeks before, but the last day in a source of the time for only four. The notes say which.
- **The 1932 list was checked and three things changed.** Route 8 is named Elmhurst and ends at 96th Avenue, after a history of 1958, where the list has Arlington and Hayward. Route 14 closed in 1948, not 1943, and route 27 after October 1937, not that March. Smaller differences are in each route's `note`.

## Dates against the research

Every `opened` and `closed` entry has a `claim`, the id of an entry in `docs/research/claims.json`: what one source says about that event, in its own words, with how and when it was read. `docs/research/CLAUDE.md` says how a claim is written. The owner agreed to this on 27 December 2026.

- **`check_dates.py`** holds the two together, and `scripts/lint.sh` runs it, so a push is refused when a date has no claim, or its `date`, `when`, `as`, `from`, `source` or `url` differ from its claim's. It also checks each claim's form, and that its words are in `docs/research/line-dates-evidence.md`.
- **To change a date,** change the claim first, from the source, then the entry. One claim may serve several entries: a track line and the routes that ran on it share theirs.
- **`part`, `streets` and `note` are the entry's own.** `note` says what else the research found; the claim's `remark` is about the source's words.
- **The check shows the data says what the claim says.** It cannot show the claim's words are the source's: only reading the source does.
- **It replaced a looser check** the same day, which matched a date to a row of the evidence by its text and caught 170 of 201 dates moved on purpose. That one found the June 1948 closings of routes 10, 11 and 12 citing a decision that gives no day. Reading the sources for their words then found three dates saying more than their source: route 10's horse cars of 1875, now "after 1875"; the Leona line's first electric run, "scheduled for" 6 June 1896, now "about"; and the Hollis Street closing, whose announcement does not name the street.
- **What is not known is in `docs/research/open-questions.md`.** A doubt written into a line's `note` or `caveat` should have a question there.

## Shape faults

The website's code has a finder of shape faults in `data/network.geojson`, in `site/src/lib/map/`, which the map-component session wrote and owns: a sharp turn inside a stretch, a step sideways and back, a street's run of one kind shorter than 40 m, and a line that ends with no point. The owner agreed on 27 December 2026 that the finder lives there and this folder holds the list of faults let stand.

- **`suspects-accepted.json`** is that list: `fault` (`turn`, `step`, `short` or `end`), `at` as longitude and latitude to four places, `street` and `kinds` for a reader, and a `reason`, never empty. A suspect is matched by its `fault` and a place within 30 m.
- **A test holds the two together:** `site/src/lib/map/suspects.test.ts`, which `scripts/check.sh` runs, fails on a suspect with no entry, on an entry that matches no suspect, and on an empty `reason`. So after a change here that mends or moves a fault, take its entry out in the same commit. To see the suspects before a push, run `npm --prefix site test`, or open `/dev/suspects` in the site's dev server.
- **It began with ten steps,** three of them the divided-street fault this file describes under "A junction is one point", and six not yet looked at, as their reasons say. Mend a fault in preference to listing it.

## Old street names

`names` in `network.json` gives, for a street written here under today's name, what it was called while trams or trains ran on it. It came from `docs/research/street-names.md` on 27 December 2026.

- **One entry for each old name on each stretch:** `name`, `town`, `where` in words, `until`, `source` and `strength`. `until` is read with `when`, as a line's dates are. An entry without `until` means the date was not found.
- **`where` is words, not geometry.** Grove Street was the whole of today's Martin Luther King Jr Way, but Main Street was only Albany's part of Solano Avenue. Nothing ties an old name to a stretch of the geometry, so a page that shows one has to show `where` with it.
- **Only names a tram or train could have run under.** Names that went before any rails, spellings, and streets that are only cross streets here are left in the research file. So are its nine streets not researched.
- **`source` is in the research file's short names,** such as `D1926` for a city directory, not ids from `sources.json`.
- **The build copies the entries into `data/network.geojson`,** under `names` at the top, and stops if one is for a street no line is drawn on.

## The geometry files

Each is GeoJSON, with longitude and latitude from the Census street data.

**`data/network.geojson` is the one to build on.** It joins the layers street by street, so each stretch of street appears once however many lines and routes ran along it.

- **A line** is a stretch of one street on which the same things are known from end to end. Its properties are `street` (today's name), `kinds` (every kind of line that ran there), `layers` (which layers of `network.json` claim it: `track`, `routes` or both), `track_lines` (the track layer's lines on it, each with its `id`, `name` and `kind`; `track` repeats the names alone, for the website's component, and goes when that has moved), `evidence` (every claim that something ran there: the `kind`, the `basis`, and unless guessed the `source` and `shows`, the date of the network that source depicts) and `routes` (the numbered routes that used it, each with its `id` and the `date` it is true for).
- **A line lies in one town.** `town` is the city whose limits of today hold it, of the 11 in `data/towns.json`, and a line is cut where it crosses a limit, so a street is several lines where it runs through several cities. A line outside all of them, as in Kensington or Ashland, has no `town`. `docs/history-pages.md` plans the website's city pages on this. A piece under 100 m with more of the line on both sides is counted with the piece before it: San Pablo Avenue, Moraga Avenue and East 14th Street each run along a limit for a way, and would otherwise be cut wherever the two drawings cross. `SLIVER` in `build.py` is that length. So a street along a limit is given to one city or the other, piece by piece, and its length in each is not exact.
- **To show a date,** filter on `shows` and on a route's `date`: those say when a source shows something there. A track line or a route on a stretch also has `opened` and `closed` where a date is known for the whole street, as about half the lines do. The rest of the dates are for parts of streets and are only in `network.json`, so the file cannot yet draw the network of a given year.
- **`names`,** at the top, is the old street names, by today's name.
- **A point with `goes_on`** marks an end of a run that is no end of the rails: one the line's `goes on at` lists, where it carried on off the map, onto its own right of way or along a part not drawn. It has `end`, `kinds`, `track_lines` and `routes` as any point, and no `last`. Never draw a dot on one. The map-component session asked for them on 27 December 2026, so that a line ending with no point at all is a fault a program can find. The layer files do not have them.
- **A point** is where a line of track or a route really ended, as in the layer files. `end` is the cross street or place, `kinds` what ended there, `track` the names of the track lines and `routes` the numbered routes that ended there. `last` is true where nothing drawn goes on from the point, and false where one line ends on a street that others still run along, as a route does at a downtown terminus. Draw a dot only where `last` is true to mark the ends of the rails.
- **A divided street is traced along one roadway.** The Census draws a street with a median as two roadways, and two lines on it used to land on different roadways and come out as two lines side by side: about 35 km of the file was doubled this way. `one_roadway` in `build.py` now leaves the second roadway out before anything is traced. Of each pair it keeps the roadway that meets more of the other streets named here, or the longer. `TWIN_FROM`, `TWIN_TO` and `TWIN_SHARE` at the top of `build.py` say what counts as a pair. About 170 m of Adeline Street is still doubled. If a line comes out twice on a street, or a run that used to trace stops with two streets that do not meet, look here first.
- **A junction is one point.** The Census draws a big junction as several points joined by short links: one for each roadway, and the slips between them. Left alone, two lines through one junction used different points, which left stretches a few metres long and, where Adeline Street leaves Shattuck Avenue, a line that ran past the corner and doubled back. `one_junction` in `build.py` now counts two points joined by a link of 35 m or less as one junction, so long as no junction grows wider than 45 m: `MERGE` and `WIDEST`. The lengths of the links give no natural place to draw that line, since short links are common all along a street, so the figures are a judgment: large enough to take in the 30 m slip at Adeline and Shattuck, and well under the shortest block.
    - **A merged junction is put where its streets cross,** not at one of its points: `crossings` in `build.py` finds the place nearest to every street's own line through it, and falls back to the middle of the points where streets meet at a narrow angle. Put at one point, it pulled the other streets up to 20 m to the side as they passed, and a line jogged there. A stretch's own points within `SETTLE` of a junction that moved are left out.
    - **Two pieces of one street whose ends come within `TOUCH` are joined as one junction.** They are what `one_roadway` leaves where a divided street changes roadway, as Adeline Street does north of San Pablo Avenue, where the line used to double back 9 m.
    - **Sharp turns inside one street fell from 48 to 16** with these two, counted as a turn of 50 degrees or more beside a segment under 60 m. Some of the 16 are real corners. The rest are where `one_roadway` kept half of each roadway of a divided street and the line steps from one to the other, as on 40th Street near Broadway, Stanford Avenue at Adeline Street and Shattuck Avenue at University Avenue. Bancroft Avenue in East Oakland, at 37.7658 north and 122.1771 west, is the same fault 22 m wide, just over `TOUCH`: raising `TOUCH` to take it in sends the line 50 m off down the other roadway.
- **Two streets that do not meet are joined across the gap,** if they come within `NEAR` of each other. Which of several near places the build picks is not stable, and a change elsewhere can move it. Where it matters, name the street between them in the run and mark it `guessed`, as the Southern Pacific's Shattuck Avenue line does with Rose Street between Shattuck Avenue and Henry Street.

**The two layer files** came first and other work reads them: the website's map component draws them, and `maps/buses/` is planned to match bus routes against them. They repeat a street once for each line or route that ran along it.

- **A line** in a layer file is one street that one route or line ran along. Its properties are `id`, `route` (the number, or the name where there is none), `name`, `kind`, `street` (today's name), `evidence` (the entries that cover this street, each a `basis` and, unless guessed, a `source`) and the line's `opened` and `closed` lists, whole.
- **A point** marks an end of a run where the line really ended. Its `end` property is the cross street or place. An end listed in `goes on at` gets no point.
- **At the top,** beside `features`: `about`, the `date` of the routes file, and `sources`, a copy of the entries in `sources.json` that the file cites, so the file can be read on its own.

One line of the file is one feature, so a change to a route shows as a small diff.

## Evidence

Every street a run rides must have evidence, and the build refuses a file where one has none. An entry of a run's `evidence` list covers the `streets` it names, and has a `basis`:

- **`read`** — the `source` names the street, in words or as a label on the line.
- **`inferred`** — the `source` shows a line there without naming the street, and the street was chosen as the one that fits.
- **`guessed`** — no source shows this stretch. It joins two known stretches, and has no `source`.

A street may have more than one entry, when two sources bear on it. The date a source shows is in `sources.json`, not repeated on each entry. So a stretch in the `track` layer whose only evidence is the 1911 or 1927 map, or the 1932 list, is an assumption about 1916: the layer's `about` says so.

When adding a stretch, be strict about `read`: a street picked because a line on a small scan lies about there is `inferred`.

The build stops and says which run failed when two streets do not meet or a street's pieces do not join. The usual causes are a street the Census files under a second name, or a square or a freeway crossing where the street has no name. Two settings at the top of `build.py` bridge short gaps.

## The 1916 picture

- **How it was read.** The 1911 map colors trams and Key Route trains differently and is easy to follow, so the lines were read from it. The 1916 map names every cross street but is a soft blueprint with boundary lines drawn over it; it was used for the ends of track it marks and for lines built after 1911. A line seen only on the 1911 map is assumed to have still been there in 1916.
- **It has been read twice.** `docs/research/track-second-reading.json` is a second reading of the 1911 and 1916 maps for Albany to Fruitvale Avenue, made on 27 December 2026 by a session that was kept from seeing this folder. The two agreed on 57 streets, by street and kind of line. Where they differed the scans were looked at again, and the track layer changed: the Spruce Street line now runs by Oxford Street and Rose Street, and Hopkins Street in Berkeley, East 12th Street with 5th Avenue and East 16th Street, Washington Street, Webster Street in Oakland, and 14th Avenue with Hopkins Street in Oakland were added. Each line's `note` says what was seen.
    - **Still differing, and not settled:** the second reading has the Key Route's Piedmont line on 41st Street from Broadway, where this file has 40th Street; a Southern Pacific line on 20th Street, where this file has 18th Street from the 1927 map; and track on 11th Avenue, 13th Street, Pine Street, Peralta Street, Park Avenue in Emeryville and Poplar Street that this file lacks, all of which it marks as guessed.
    - **Not confirmed by it:** Market Street, 24th Street and Adeline Street as a tram line, and 26th Avenue, East 27th Street and East 28th Street, rest on the 1932 list alone. Downtown Oakland, West Oakland and the grid east of Lake Merritt were mostly guesses in the second reading too, so neither reading confirms the other there.
    - **It could not tell kinds apart on the 1916 map,** which draws trams and Key Route trains alike and has no legend, nor a Southern Pacific electric line from a steam one on either map.
- **Reading the 1916 map.** A street with track is drawn as a double line, with each cross street a named stub. Single thin lines marked `S.P.Co.` are the Southern Pacific. Heavy solid and dashed lines are town boundaries, added in 1917, not track. North is to the left.
- **Six lines were added from written sources** on 27 December 2026, after the owner asked for the lines the research knew and the map lacked. Five are the East Shore and Suburban's in Richmond, on Sixth Street, Ohio Street, the Pullman line, Potrero Avenue and the line to Grand Canyon Park, with streets as the El Cerrito Historical Society's chronology of 2012 gives them in words; none was checked against a map of the time, and each `note` says what is not drawn. The sixth is the trams on 40th Street, `key-40th`, on the Key Route's Piedmont track, from a note in the Electric Railway Journal of 1931; when they began is not known, so its place in a layer of about 1916 is an assumption.
    - **Still not drawn,** because no source read gives their streets: the 90th Avenue line (1911 to 15 January 1932), the East 8th Street and 5th Avenue line (closed 9 March 1931), which may be the line drawn as `ot-east-12th`, and the San Lorenzo branch (13 May 1893 to 3 November 1927).
- **Outside Berkeley and Oakland** the track layer is a thinner reading, and most of it lies outside this picture's frame. Richmond, Alameda and the line to Hayward are from the 1911 map, which is small there: only the streets it names were taken, and each line's `note` lists the lines seen but not placed. Those are the East Shore and Suburban's B Street and Fourth Street lines and its line to Point Richmond; the San Lorenzo branch; the California Railway to Leona Heights; and the west end of the Alameda lines. East Oakland keeps the streets of the 1932 list, with the 1911 map's named streets added as evidence.
- **The Southern Pacific trains are from the 1927 map,** the only one that draws them. They are assumed to have run on the same streets in 1916. Only their street running is drawn: in Berkeley and west Oakland, on Lincoln, Encinal and Central avenues and Fernside Boulevard in Alameda, and on Bancroft Avenue to Dutton Avenue. Not drawn: the main line along the shore, the piers, the Fruitvale bridge, and the stretches on their own right of way.
- **Trains are drawn in the ink color,** under the trams, with a key in the title plate: the Southern Pacific's solid, the Key Route's dashed. `STROKES` in `build.py` sets this.
- **A street shows only one line.** Where a tram and a train shared a street, as on Shattuck Avenue and Adeline Street, the tram covers the train, and the Southern Pacific covers the Key Route. So the picture shows fewer lines than there were.
- **Town names lie under the lines,** all the same size, inked lightly. The owner asked for one weight for every town. Names under the lines was a question the owner raised and has not yet settled. A label with `"under": true` is drawn this way.

## Decisions so far

Each of these is a working choice by the session that built the first cut, not something the owner has confirmed. They describe `network.svg`.

- **The date is 5 December 1932,** the date of the route list.
- **Trams only.** The Key System's transbay trains and the Southern Pacific's trains are left off.
- **Street names are today's,** so a reader can find their own street. The old names are in the data but not on the picture.
- **The shoreline is today's,** from the Census. The 1932 shore lay further east: the Berkeley Marina, the Emeryville peninsula, Treasure Island, the Oakland airport and much of the Oakland and Alameda waterfront are later fill.
- **No street grid,** only the lines, the water and names.
- **North is up,** in a frame a little taller than wide. The hills to the east are empty, and hold the title.
- **The reservoirs and lakes in the hills are left off.** Lake Merritt stays.

## Known gaps in what is drawn

Each route's `note` in `network.json` says what is missing or assumed. In short:

- **Ends not drawn,** because the streets are not known: route 1 west of Garrard Boulevard to the San Rafael ferry, route 3 north of Hearst Avenue, route 6's Thousand Oaks branch, route 11 from Oakland Avenue to Rio Vista, route 12 on Oakland Avenue, route 16 from MacArthur Boulevard to Leona Heights, and route 18 beyond the Leimert bridge to Oakmore Road.
- **Route 3's north end** is in doubt. The 1932 list puts it on Arch Street. The 1916 map shows the track on Spruce Street, ending near Arch Street.
- **Assumed streets,** where the 1932 list names two streets that do not meet or gives only a place: Macdonald Avenue through Richmond, the way from 12th Street to East 14th Street, 14th Avenue up to Foothill, 23rd and 29th avenues to the Park Street bridge, Pleasant Valley and Moraga avenues into Piedmont, and the end at A Street in Hayward.
- **Downtown Oakland is simplified.** The list gives cars going out on one street and back on the next; one street is drawn.
- **The 1932 list has been checked against sources of the time,** in `docs/research/line-dates.md`. Most of what could be checked held. The streets of routes 2, 5, 6, 10, 11 and 18 as of 1932 could not be checked. The 1916 map agrees with the list on two points looked at: track on Hearst Avenue between Oxford and Euclid, and an end of track on Arlington Avenue near Amherst.
- **The East Shore and Suburban lines in Richmond and San Pablo,** which `docs/research/tram-towns.md` says ran until November 1933, are not in the 1932 list beyond route 1, so San Pablo has no line on `network.svg`. Three of them are in the `track` layer, from the 1911 map.
