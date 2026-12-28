# The base map

Today's East Bay as data, for the website's map to draw faintly under the old tram lines: the streets, and a few places a local knows at a glance. Bare lines on blank paper do not look like the East Bay; the grid and the landmarks are what make a map of it recognizable. This folder makes the data only. Drawing it is the work of the map component in `site/src/lib/map/`, which reads it for a development page.

The water is not here. Today's is in `maps/network/data/water.json` and the tram era's in `maps/shoreline/`.

## Files

- `base.json` — which streets are major, and which landmarks are kept. Written by hand.
- `sources.json` — the sources, by id: title, maker, address and rights. Written by hand.
- `build.py` — downloads the Census files and writes everything below. Needs `fonttools`, pinned in `requirements.txt`, for the pictures' lettering. It keeps its downloads in `.cache/`, which git ignores.
- `data/streets.json` — built. A list of lines, each `{"class", "name", "points"}`: `class` is `freeway`, `major` or `minor`, `name` is the Census's name for the street, and `points` is longitude and latitude to five decimal places. Sorted by class, then name. One line of the file is one line on the map.
- `data/landmarks.json` — built. A list of places, each with a `name`, a `kind` and a `source`, an id in `sources.json`. An `area` has a `ring` of points, a `line` has `points` and a `point` has `at`. A few have a `note`. Three more say how a map might letter the name, and are there where the plain way reads badly: an area's `label`, a point inside it; a point's `place`, `below` it; and `lines`, the name broken over two lines. Without them the pictures letter an area on one line at its middle, and a point to its right, or broken at its first space when the name goes below.
- `base.svg`, `base-berkeley-oakland.svg` — built. Two pictures of the streets and landmarks over today's water: the whole frame, and Berkeley, Emeryville and Oakland with each major street's name on it. The colors are the campaign's, from `style/colors.tokens.json`, as the maps in `maps/network/` use them: the same paper, water and ink. Brick is left for the tram lines, so the streets are the ink thinned out and the freeways khaki. The lettering is Northbrae, drawn as outlines as `maps/network/build.py` draws its own, because an SVG shown as a picture cannot load a font. They are for checking, not for the website.

Never edit a built file by hand. To rebuild: `pip install -r requirements.txt`, then `python3 build.py`. It takes a few seconds once the downloads are cached, and prints the sizes below. No check rebuilds these files, so after changing `base.json` or `build.py`, rebuild, look at the pictures and commit everything. `qlmanage -t -s 1800 -o . file.svg` turns a picture into a PNG on a Mac, but crops it to a square.

## The frame

Everything is cut to the frame of the network map, `FRAME` in `build.py`: 122.4 to 122.062 west, 37.652 to 37.957 north. A street that crosses the edge is cut there. A landmark's ring is not cut. The part the website shows closest is `CLOSE`, Berkeley, Emeryville and Oakland, and the build reports sizes for it too.

## The source

All of it is the US Census Bureau's TIGER/Line files of 2024, the same source `maps/network/fetch.py` traces the old lines along, so a tram line lies on the street under it. They are a work of the US government, so in the public domain, and the data here is covered by the repo's CC0 like the other map data. `sources.json` has the addresses.

The streets come from the roads layer, which has one line for each name of each road, where `maps/network/` uses the edges layer, which has one for each block. The roads of San Francisco and San Mateo counties are read too, because the frame's west edge takes in a strip of their shore, Treasure Island and the west half of the Bay Bridge.

## How the streets are made

1. **Three kinds of road are kept:** the Census's primary roads, secondary roads, and local streets. Ramps, alleys, private roads, service drives, paths and carpool lanes are left out, and so is a road with no name.
2. **Each stretch is kept once.** The Census files a road once under each of its names, so the same line comes as Interstate 580 and as the Macarthur Freeway, as San Pablo Avenue and as State Route 123. A freeway keeps its number, and a street keeps its own name over a highway number. Where a street has two names of its own, the one first in the alphabet wins: Ralph Appezzato Memorial Parkway in Alameda comes out as `W Atlantic Ave`.
3. **A highway's number is written as a local says it:** `I-80` and `Highway 13`, where the Census has `I- 80` and `State Rte 13`. Every other name is the Census's own, with its short forms: `Ave`, `Blvd`, `Martin Luther King Jr Way`.
4. **The class is set,** as the next section says.
5. **Pieces of one name and class that meet end to end are joined,** the straightest first, so a street is a few long lines and not one for each block.
6. **A minor street shorter than 300 m is left out,** measured after joining. That drops courts, stubs and short links and keeps the grid. It is what brings the file to size: see "Size".
7. **Each line is thinned to 10 m** and rounded to five decimal places, about a metre.

## How the streets are classed

- **`freeway`** is every primary road of the Census: the Interstates, Highways 13, 24 and 101, and the Richmond Parkway.
- **`major`** is every secondary road of the Census, which here is the state highways on city streets: San Pablo Avenue, Ashby Avenue, Doolittle Drive, the tubes to Alameda and a few more. The Census does not tell the other main streets from side streets: Shattuck, Telegraph, University and Broadway are plain local streets to it. So `major` in `base.json` lists those by name, 151 of them, from Richmond to Hayward and over the hills. **The list is a judgment, made by hand:** the streets a local knows by name.
- **`minor`** is everything else.

A name in the list is matched without a compass letter before or after it, so `Grand Ave` takes in `W Grand Ave`, and `14th St` takes in `E 14th St`. A common name has `in`, a list of `regions`, rough boxes named at the top of the file: `Broadway` is major in Oakland and Alameda only, and `Central Ave` in El Cerrito and Alameda only. A piece counts as in a region when its middle point is. The build prints a listed name that matches nothing. The Census also files long stretches of a street without its last word, as `Telegraph` for `Telegraph Ave`: such a stretch is classed as the listed street whose name it begins, and gets the word back, so the two join into one line.

## The landmarks

`landmarks` in `base.json` picks them, and the build takes the shape from the Census.

| Landmark                                                          | Kind  | From                                                                                |
| ----------------------------------------------------------------- | ----- | ----------------------------------------------------------------------------------- |
| UC Berkeley                                                       | area  | The Census's area landmarks                                                         |
| Tilden Park, Claremont Canyon, Joaquin Miller Park, Knowland Park | area  | The same                                                                            |
| Redwood Regional Park                                             | area  | The same                                                                            |
| Mountain View Cemetery, Mills College, Oakland Airport            | area  | The same                                                                            |
| Treasure Island, Yerba Buena Island                               | area  | The same                                                                            |
| Bay Bridge                                                        | line  | Interstate 80 in the roads, from the tunnel on Yerba Buena Island to the toll plaza |
| Downtown Richmond                                                 | point | Where Macdonald Avenue meets Harbour Way in the roads                               |
| Downtown Oakland                                                  | point | Where Broadway meets 14th Street in the roads                                       |
| Downtown Berkeley                                                 | point | Where Shattuck Avenue meets Center Street in the roads                              |
| Downtown Alameda                                                  | point | Where Park Street meets Santa Clara Avenue in the roads                             |
| Downtown San Leandro                                              | point | Where East 14th Street meets Davis Street in the roads                              |
| Downtown Hayward                                                  | point | Where B Street meets Main Street in the roads                                       |
| Grizzly Peak, Round Top, Redwood Peak, Albany Hill                | point | The Census's point landmarks                                                        |

- **An area** is named in `base.json` by the Census's name for it, `census`, and a point inside it, `near`, because the Census files a campus as several pieces under one name. The build takes the piece that holds the point, and its outer ring only.
- **A point where two streets meet** is the point both streets have that is nearest `near`. The build stops if none is within 150 m.
- **The names are the campaign's,** not the Census's, which writes `Univ of California` and `Mtn View Cmtry`.
- **Vollmer Peak was dropped** on the owner's word of 27 December 2026: it sits beside Grizzly Peak, which people know better.
- **Lake Merritt and the bay are left out:** they are in the water files. The Census's Lakeside Park was tried and dropped, because its outline takes in the whole lake.

## Size

The map component writes this into a page as SVG, so size matters. The build prints this table, in thousands of bytes of JSON:

| Class             | Whole frame, lines | Whole frame, kB | Berkeley and Oakland, lines | Berkeley and Oakland, kB |
| ----------------- | ------------------ | --------------- | --------------------------- | ------------------------ |
| freeway           | 28                 | 18              | 13                          | 5                        |
| major             | 577                | 125             | 208                         | 34                       |
| minor             | 4,319              | 696             | 792                         | 111                      |
| all               | 4,924              | 839             | 1,013                       | 149                      |
| freeway and major | 605                | 143             | 221                         | 38                       |

The aim was about 150 kB for Berkeley and Oakland. What the minor streets cost there, by the shortest kept and the thinning, measured before the major list grew from 114 names to 151, so each figure is now a kilobyte or two off:

| Shortest minor street | Thinned to 10 m | 15 m   | 20 m   |
| --------------------- | --------------- | ------ | ------ |
| 60 m                  | 234 kB          | 218 kB | 209 kB |
| 150 m                 | 198 kB          | 183 kB | 175 kB |
| 300 m                 | 151 kB          | 138 kB | 131 kB |

Thinning saves little, because a street of the grid is already two points. Nearly half of a minor line's bytes are its class and name, which an SVG path does not carry: as path data the Berkeley and Oakland frame is about 4,600 points, some 55 kB.

## How accurate it is

- **The Census's lines are good to about 10 m** in the cities, by the Bureau's own aim for these files, and the thinning adds up to 10 m more. Not measured here.
- **Checked by eye** in the two pictures, and in closer ones of the north and south of the frame, against what the towns look like on a map: the grid, the freeways, the shore and each landmark are where they belong. Nothing was measured against another map.
- **The major streets were checked against the state's classing** on 27 December 2026: the California Department of Transportation's functional classification of every road, which "Sources looked at and not used" describes. Measured as length within 30 m, 84% of the major streets here lie on a road the state calls a principal or minor arterial. The check found the stretches filed without their last word, which were being classed minor, and 35 arterials the list lacked, among them San Pablo Avenue south of the state highway, Doolittle Drive and Harbor Bay Parkway. The other way, minor streets here still carry about 590 km of the state's arterials, counting both roadways of a divided street: mostly its minor arterials, which are more streets than a local would call main.

## Known weaknesses

- **A divided street is two lines,** one for each roadway: University Avenue, Sacramento Street, Shattuck Avenue downtown, and every freeway. `maps/network/build.py` keeps one roadway for a tram line; nothing here does.
- **The major list is one reading.** It is fullest in Berkeley, Emeryville and Oakland. A region is a rough box, so a listed name can catch a side street of the same name inside it, and a main street's far end can fall outside. `7th St` is major in south Berkeley as well as Oakland for that reason. It keeps some roads the state calls collectors, because a local knows them by name: Wildcat Canyon Road, Bear Creek Road, Pinehurst Road, Mountain Boulevard, and Santa Clara Avenue and Fernside Boulevard in Alameda.
- **Dropping streets under 300 m leaves holes** where the streets are short: the hills, and courts off a main street. A long street the Census breaks at a jog can lose a piece.
- **A street that changes name is two lines.** A stretch the Census files without its last word is put right only for a listed major street. A minor street's is a line of its own under the short name.
- **The UC Berkeley area is all the university's land,** as the Census has it: the campus, and the hill land east of it up to Grizzly Peak Boulevard. It is far bigger than the campus a visitor thinks of, so its `label` is a point on the campus proper, east of downtown.
- **Oakland Airport's outline is the Census's,** and takes in land beside the airport.
- **Redwood Regional Park keeps the Census's name.** The park district now calls it Reinhardt Redwood Regional Park.
- **The parks of the hills are not all here.** The Census has Wildcat Canyon and Sibley as points only and Anthony Chabot as a sliver, so they were left out.
- **The Bay Bridge line is one roadway of two,** and only the east span. The west span and the tunnel are freeway lines in `data/streets.json`.
- **The files show early 2024.**

## Sources looked at and not used

- **The Federal Highway Administration's Highway Performance Monitoring System** classes every arterial by function, and as a federal work would be public domain. Its California layers of 2022 to 2024, on the map server at `geo.dot.gov`, answered every query with "The connection attempt failed" on 27 December 2026, twice, hours apart. It would replace the hand list of major streets: try it again.
- **The California Department of Transportation's functional classification** of the California Road System, at `https://caltrans-gis.dot.ca.gov/arcgis/rest/services/CHhighway/CRS_Functional_Classification/FeatureServer/0`, gives every road a class from 1, Interstate, to 7, local, with 3 and 4 the arterials. It has no street names, and its page states no license, so nothing of it is kept here: it was downloaded once and the major list was checked against it, as "How accurate it is" says. To check again, sample each line of `data/streets.json` every 20 m and count the length within 30 m of a road of class 3 or 4.
- **OpenStreetMap** classes streets well, but its license asks for credit and for the same license on what is made from it. `README.md` puts map data under CC0, which cannot carry that, so it was not used.
