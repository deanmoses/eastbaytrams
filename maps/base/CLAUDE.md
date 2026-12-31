# The base map

Today's streets, and the places a local knows at a glance, for the website's maps to draw faintly under the historic lines. They are what make a map of bare lines recognizable as the East Bay. This folder makes the data only: `site/src/lib/map/` draws it, and `Street` and `Landmark` in `site/src/lib/map/types.ts` say what the built files hold. The water is in `maps/network/data/water.json`.

The comments in `build.py` say how it works. This file says what they cannot.

## After a change

1. After changing `base.json` or `build.py`, run `python3 build.py`. The first run downloads the sources. It prints a listed street that matches nothing, and stops at a landmark it cannot place.
2. Look at `/dev/base-map` on the site's dev server, which names each major street, and at a town's page for how a landmark is lettered.
3. Commit `data/` with the change. **No check catches a stale file,** and never edit one by hand.

**Watch the size,** which the build prints. A reader's browser downloads all of `data/streets.json`, about 840 kB, once a map comes on show.

## Major streets

The Census marks freeways and state highways, but Shattuck, Telegraph and Broadway are plain local streets to it. So `major` in `base.json` lists the main streets by hand: those a local knows by name.

- **Write a name as the Census does,** without its compass letter: `Grand Ave` takes in `W Grand Ave`.
- **Give a common name `in`,** the `regions` where it is a main street. A region is a rough box: it can catch a side street of the same name, and miss a main street's far end.
- **Do not take a street off for being a small road to the state.** Wildcat Canyon Road, Pinehurst Road and Mountain Boulevard are there because locals know them.

## Landmarks

The aim is that someone who zooms to their neighborhood knows it, not a full map of parks. Add a place a resident would look for to find their own.

- **`within` is the level:** a map shows the landmark where a px is fewer metres of ground than this. The whole network is about 30 m to a px on a wide screen and 80 on a phone, a town's page 8 to 16, a neighborhood 2 to 4. Neighborhood parks are at 5 or 6. Set a new one against its neighbors in `base.json`, then look.
- **A park, a peak or a reservoir of the hills is at 24,** so that the map of the whole network, which has the towns' names, is not crowded by theirs: they come one step in. Its green and its water show at any scale. Only the Bay Bridge is named farther out than 24.
- **`named` is a closer level for an area's name alone,** where its outline should show farther out than its name: Treasure Island, the airport and the university have their shape on the map of the whole network and their name one step in. Give any area whose `within` is more than 24 a `named` of 24 or less.
- **`name` is what the campaign calls it,** not the source's name, which goes in `census` or `padus`. Leave out accents: Northbrae has none.
- **`as` is `built` for an area that is no park:** a campus, the airport, Treasure Island. A map fills it in pale khaki, not green, and green lies over it where its land is park or wild. A cemetery is green.
- **`ring` is an outline set by hand,** for ground no source has the outline of: the racetrack, Alameda Point, the port. Write it as a rough box whose edge on the land follows a street or a freeway of the Census's, and let it run out into the bay: a map draws the water over it. Two that face each other across water must overlap, or bare paper shows between them where one reaches the other's shore. Never trace one from another map.
- **Try the Census first,** with `census`. Where it lacks a park or draws it badly, use the Geological Survey's inventory, with `padus`.
- **Say which piece is meant,** since one name can be several parks, or one park in several pieces. `near` is a point inside the piece. For a city's park, `by` is its manager as the Survey writes it, and takes that manager's largest piece.
- **Where the name reads badly,** `label` moves an area's, `place` puts a point's below it, and `lines` breaks it in two.

### Looks wrong, and is meant

- **UC Berkeley** is all the university's land, up into the hills, so its `label` is set on the campus.
- **Emeryville Marina** is the outline of the city's Marina Park, and **Berkeley Marina** a point at its gate: neither source has a marina's outline.
- **The Ohlone Greenway** follows the BART track from Gilman Street to the county line, where the Census has no path. It stops at Gilman Street, because BART is in a tunnel south of there.
- **Wildcat Canyon and Anthony Chabot Park** are each the largest of several pieces.

### Left out

- **Vollmer Peak:** it sits beside Grizzly Peak, which people know better.
- **Lakeside Park:** its outline takes in all of Lake Merritt, in both sources.
- **Sibley:** its name would lie on Round Top's.
- **The Albany Bulb:** the Survey has it only as an unnamed piece of McLaughlin Eastshore State Park.

## Open land

The green that shows where the hills are. It is written to `landmarks.json` as `green`: outlines with no name and no level, which a map of any scale fills. It comes from three sources, drawn in one green:

- **Protected land:** every piece of the Survey's inventory of 10 hectares or more, and beside the bay of 2 hectares or more. The shore's parks are small and strung out, and together they are the green edge a reader knows the bay by.
- **Golf courses:** the Census's, of 10 hectares or more.
- **Wild land:** forest, scrub and grassland from the Survey's 30 m grid of land cover, wherever it is 10 hectares or more in one piece. It fills the slopes between the parks that no one protects.

- **Nothing in `base.json` lists it.** To name a park of the hills, add it as a landmark: its green is drawn already.
- **The watershed is in it,** though no one may walk there: the water district's land is most of the green behind Berkeley and Oakland.
- **It is over two thirds of `landmarks.json`,** which `/near` sends to the browser whole: the protected land about 109 kB and the wild land about 44 kB. A least size of 2 hectares for all the protected land, not the shore's alone, adds the neighborhood parks, and about 15 kB more.
- **Marsh and cemeteries are not wild land,** so the flat land stays plain unless protected. Grassland is: leaving it out bares the hills round Moraga.
- **`WILD_SHARE` in `build.py` sets how far the green comes down into the wooded streets** at the hills' edge. At a half, the slopes round Wilder and north of Orinda are green. At four fifths they are mostly plain, and so is more of the hillside above Claremont.
- **A piece of wild land has `holes`,** the towns it lies round, and its outline is cut straight at the frame's edge.
- **The land cover server answers with a wider box than it is asked for.** `build.py` reads the grid's place from the file.

## Sources

Every source must be one the repo can release as CC0. `sources.json` has those used. Looked at and not used:

- **The Federal Highway Administration's Highway Performance Monitoring System** classes every arterial, should be public domain as a federal work, and could replace the hand list of major streets. Its server, `geo.dot.gov`, failed on every query on 27 December 2026: try it again.
- **[Caltrans's functional classification](https://caltrans-gis.dot.ca.gov/arcgis/rest/services/CHhighway/CRS_Functional_Classification/FeatureServer/0)** of every road states no license, so use it only to check the hand list against, and keep nothing of it here. On 27 December 2026, 84% of the major streets' length lay within 30 m of a road it calls an arterial, class 3 or 4.
- **The Geological Survey's gazetteer, GNIS,** no longer holds parks or marinas.
- **OpenStreetMap's** license asks for credit and for the same license on what is made from it, which CC0 cannot carry.
