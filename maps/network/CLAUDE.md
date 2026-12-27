# The network map

Maps of the old East Bay tram network, drawn by a script from lists of routes. There are two pictures:

- `network.svg` — all 23 of the Key System's tram routes of 1932, from Richmond to Hayward, seven of them only in part.
- `berkeley-oakland-1916.svg` — a closer picture of Berkeley and Oakland about 1916, with the tram track, the Key Route's transbay trains and the Southern Pacific's electric trains. The owner wants a tight, dense picture of this kind for the website's front page. It is a first reading of the 1911, 1916 and 1927 maps.

Neither is on the website yet: the owner has not approved one for the site, and both rest on readings and assumptions that each file's notes list.

`docs/research/network-maps.md` has the source maps, the full 1932 route list and how a source may be used. Read it before adding a route.

## Files

- `routes.json` — the routes of 1932. Written by hand.
- `track-1916.json` — the streets with track about 1916, in the same form. It is track, not routes: its sources do not say which numbered route ran where. Written by hand.
- `sources.json` — the sources the two files above cite, by id: title, maker, the date of the network each shows, address and rights. Written by hand.
- `labels.json`, `labels-1916.json` — one per picture: the lettering and title plate, and also which routes file the picture is drawn from, the `frame` of the world it shows, its `width` and the file it is written `out` to. Written by hand.
- `fetch.py` — downloads US Census Bureau TIGER/Line files and writes `data/`. Standard library only. It keeps its downloads in `.cache/`, which git ignores.
- `data/streets.json`, `data/water.json` — built by `fetch.py`. Never edit them by hand.
- `build.py` — traces every route along the streets, writes the geometry files and draws the pictures. Needs `fonttools`, pinned in `requirements.txt`.
- `data/routes.geojson`, `data/track-1916.geojson` — the geometry files, built by `build.py`, one for each routes file. Never edit them by hand. `docs/history-pages.md` plans for the website's map, street lookup and year slider to read them, so their shape is a contract: change it with care.
- `network.svg`, `berkeley-oakland-1916.svg` — built by `build.py`, which draws every picture listed in its `PICTURES`. Never edit them by hand.

After changing a routes file, run `python3 fetch.py` if a run names a street it did not name before, then `build.py`, then look at the picture and commit everything. No check rebuilds the map, because the build needs `fonttools`. So a stale picture is not caught: rebuilding is on whoever makes the change. The build also checks the evidence in each routes file.

## How a route is written

A route has a `kind` (`tram`, `key` for a Key Route train or `sp` for a Southern Pacific train) and one or more runs. A run has `streets`, a list of names, and `evidence`. The tram rides along every name but the first and last, which only say where the run starts and ends. `["University Ave", "6th St", "Dwight Way", "College Ave"]` rides 6th Street from University to Dwight, then Dwight to College.

- **Names are today's, as the Census spells them:** `Martin Luther King Jr Way`, not the Grove Street of 1932. The build finds where two streets meet, and when two street names meet in more than one place it takes the shortest run.
- **A first or last name may be a place** from `places`, a point given as longitude and latitude, where no cross street marks the spot.
- **`also called`** gathers a street the Census files under several names.
- **`goes on at`** lists the ends of a route that are not real ends, because the route carries on off the map or along a part not yet drawn. Those ends get no dot.
- **`drawn`** is `all` or `part`, in `routes.json` only, and `note` says what is missing or could not be made out.
- **`closed`** lists when a route, or a named `part` of it, closed, each with its `source`. No opening dates are recorded yet: no source seen gives them.

## The geometry files

Each is GeoJSON, with longitude and latitude from the Census street data.

- **A line** is one street that one route or line ran along. Its properties are `route` (the number, or the name where there is none), `name`, `kind`, `street` (today's name), `evidence` (the entries that cover this street, each a `basis` and, unless guessed, a `source`) and `closed` where the route has closing dates.
- **A point** marks an end of a run where the line really ended. Its `end` property is the cross street or place. An end listed in `goes on at` gets no point.
- **At the top,** beside `features`: `about`, the `date` of the routes file, and `sources`, a copy of the entries in `sources.json` that the file cites, so the file can be read on its own.

One line of the file is one feature, so a change to a route shows as a small diff.

## Evidence

Every street a run rides must have evidence, and the build refuses a file where one has none. An entry of a run's `evidence` list covers the `streets` it names, and has a `basis`:

- **`read`** — the `source` names the street, in words or as a label on the line.
- **`inferred`** — the `source` shows a line there without naming the street, and the street was chosen as the one that fits.
- **`guessed`** — no source shows this stretch. It joins two known stretches, and has no `source`.

A street may have more than one entry, when two sources bear on it. The date a source shows is in `sources.json`, not repeated on each entry. So a stretch in `track-1916.json` whose only evidence is the 1911 or 1927 map, or the 1932 list, is an assumption about 1916: the file's `about` says so.

When adding a stretch, be strict about `read`: a street picked because a line on a small scan lies about there is `inferred`.

The build stops and says which run failed when two streets do not meet or a street's pieces do not join. The usual causes are a street the Census files under a second name, or a square or a freeway crossing where the street has no name. Two settings at the top of `build.py` bridge short gaps.

## The 1916 picture

- **How it was read.** The 1911 map colors trams and Key Route trains differently and is easy to follow, so the lines were read from it. The 1916 map names every cross street but is a soft blueprint with boundary lines drawn over it; it was used for the ends of track it marks and for lines built after 1911. A line seen only on the 1911 map is assumed to have still been there in 1916.
- **Reading the 1916 map.** A street with track is drawn as a double line, with each cross street a named stub. Single thin lines marked `S.P.Co.` are the Southern Pacific. Heavy solid and dashed lines are town boundaries, added in 1917, not track. North is to the left.
- **Not read yet:** East Oakland, which is carried over from the 1932 list, and everything outside Berkeley and Oakland. Each line's `note` says what else was not made out.
- **The Southern Pacific trains are from the 1927 map,** the only one that draws them. They are assumed to have run on the same streets in 1916. Only their street running in Berkeley and west Oakland is drawn: not the main line along the shore, the piers, East Oakland or Alameda.
- **Trains are drawn in the ink color,** under the trams, with a key in the title plate: the Southern Pacific's solid, the Key Route's dashed. `STROKES` in `build.py` sets this.
- **A street shows only one line.** Where a tram and a train shared a street, as on Shattuck Avenue and Adeline Street, the tram covers the train, and the Southern Pacific covers the Key Route. So the picture shows fewer lines than there were.
- **Town names lie under the lines,** all the same size, inked lightly. The owner asked for one weight for every town. Names under the lines was a question the owner raised and has not yet settled. A label with `"under": true` is drawn this way.

## Decisions so far

Each of these is a working choice by the session that built the first cut, not something the owner has confirmed. They describe `network.svg`.

- **The date is 5 December 1932,** the date of the route list.
- **Trams only.** The Key System's transbay trains and the Southern Pacific's trains are left off.
- **Street names are today's,** so a reader can find their own street.
- **The shoreline is today's,** from the Census. The 1932 shore lay further east: the Berkeley Marina, the Emeryville peninsula, Treasure Island, the Oakland airport and much of the Oakland and Alameda waterfront are later fill.
- **No street grid,** only the lines, the water and names.
- **North is up,** in a frame a little taller than wide. The hills to the east are empty, and hold the title.
- **The reservoirs and lakes in the hills are left off.** Lake Merritt stays.

## Known gaps in what is drawn

Each route's `note` in `routes.json` says what is missing or assumed. In short:

- **Ends not drawn,** because the streets are not known: route 1 west of Garrard Boulevard to the San Rafael ferry, route 3 north of Hearst Avenue, route 6's Thousand Oaks branch, route 11 from Oakland Avenue to Rio Vista, route 12 on Oakland Avenue, route 16 from MacArthur Boulevard to Leona Heights, and route 18 beyond the Leimert bridge to Oakmore Road.
- **Route 3's north end** is in doubt. The 1932 list puts it on Arch Street. The 1916 map shows the track on Spruce Street, ending near Arch Street.
- **Assumed streets,** where the 1932 list names two streets that do not meet or gives only a place: Macdonald Avenue through Richmond, the way from 12th Street to East 14th Street, 14th Avenue up to Foothill, 23rd and 29th avenues to the Park Street bridge, Pleasant Valley and Moraga avenues into Piedmont, and the end at A Street in Hayward.
- **Downtown Oakland is simplified.** The list gives cars going out on one street and back on the next; one street is drawn.
- **Nothing drawn has been checked against a printed source.** The 1916 map agrees with the list on two points looked at: track on Hearst Avenue between Oxford and Euclid, and an end of track on Arlington Avenue near Amherst.
- **The East Shore and Suburban lines in Richmond and San Pablo,** which `docs/research/tram-towns.md` says ran until November 1933, are not in the 1932 list beyond route 1, so San Pablo has no line on the map.
