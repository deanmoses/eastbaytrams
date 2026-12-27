# The network map

A map of the old East Bay tram network, drawn by a script from a list of routes. It shows all 23 of the Key System's tram routes of 1932, from Richmond to Hayward, seven of them only in part. It is not on the website yet: nothing on it has been checked against a printed source, and the owner has not approved it for the site.

`docs/research/network-maps.md` has the source maps, the full 1932 route list and how a source may be used. Read it before adding a route.

## Files

- `routes.json` — the routes. Written by hand.
- `labels.json` — the lettering and the title plate. Written by hand.
- `fetch.py` — downloads US Census Bureau TIGER/Line files and writes `data/`. Standard library only. It keeps its downloads in `.cache/`, which git ignores.
- `data/streets.json`, `data/water.json` — built by `fetch.py`. Never edit them by hand.
- `build.py` — draws the map. Needs `fonttools`, pinned in `requirements.txt`.
- `network.svg` — built by `build.py`. Never edit it by hand.

After changing `routes.json`, run `python3 fetch.py` if a run names a street it did not name before, then `build.py`, then look at the picture and commit everything. No check rebuilds the map, because the build needs `fonttools`. So a stale `network.svg` is not caught: rebuilding is on whoever makes the change.

## How a route is written

A route has one or more runs. A run is a list of names: the tram rides along every name but the first and last, which only say where the run starts and ends. `["University Ave", "6th St", "Dwight Way", "College Ave"]` rides 6th Street from University to Dwight, then Dwight to College.

- **Names are today's, as the Census spells them:** `Martin Luther King Jr Way`, not the Grove Street of 1932. The build finds where two streets meet, and when two street names meet in more than one place it takes the shortest run.
- **A first or last name may be a place** from `places`, a point given as longitude and latitude, where no cross street marks the spot.
- **`also called`** gathers a street the Census files under several names.
- **`goes on at`** lists the ends of a route that are not real ends, because the route carries on off the map or along a part not yet drawn. Those ends get no dot.
- **`drawn`** is `all` or `part`, and `note` says what is missing or assumed. Keep both honest: they are the record of what has been checked.

The build stops and says which run failed when two streets do not meet or a street's pieces do not join. The usual causes are a street the Census files under a second name, or a square or a freeway crossing where the street has no name. Two settings at the top of `build.py` bridge short gaps.

## Decisions so far

Each of these is a working choice by the session that built the first cut, not something the owner has confirmed.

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
