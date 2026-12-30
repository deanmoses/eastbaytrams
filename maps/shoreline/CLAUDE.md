# The old shoreline

The shore of San Francisco Bay as it was when the trams ran, as data: the water, the ferry piers and the track on them. It is for the maps of the historic network in `maps/network/`, which still draw today's shore. Wiring it into that build is a later change, not done here.

There are two dates:

- **1931** — for the map of the 1932 network. The east shore from Richmond to Hayward, with Alameda and the Oakland estuary, as surveyed between April 1931 and June 1932.
- **1920** — for the picture of about 1916. The nearest survey to 1916 is January 1920, and it covers only the middle of the bay.

Neither file is one date all over. Each one's `about`, at the top of its GeoJSON, says which part comes from which survey.

## Files

- `shores.json` — one entry for each date: which survey is used where, and everything read or decided by hand. Written by hand.
- `sources.json` — the sources, by id: title, maker, the date each shows, address and rights. Written by hand.
- `build.py` — downloads the surveys and writes everything below. Needs the packages pinned in `requirements.txt`. It keeps its downloads in `.cache/`, which git ignores.
- `data/water-1931.json`, `data/water-1920.json` — built. The water, in the same shape as `maps/network/data/water.json`: a list of bodies of water, each with a `name` and `rings` of longitude and latitude, the first ring the outline and the rest islands. Either can stand in for that file.
- `data/shore-1931.geojson`, `data/shore-1920.geojson` — built. The same water as polygons, and the piers. At the top, beside `features`: `about`, `date` and `sources`, a copy of the entries in `sources.json` that the file uses.
- `compare-*.svg` — built. Four pictures, two for each date, of the old shore over today's: the whole map and Berkeley to Alameda. They are for checking, not for the website.

Never edit a built file by hand. To rebuild: `pip install -r requirements.txt`, then `python build.py`. It takes about half a minute. No check rebuilds these files, so after changing `shores.json` or `build.py`, rebuild, look at the pictures and commit everything.

## The source

The US Coast and Geodetic Survey mapped the shore in the field on its topographic survey sheets, called T-sheets. NOAA's National Geodetic Survey has drawn the shoreline off those sheets as lines and publishes them, as shapefiles of longitude and latitude on the datum of 1983. They are a work of the US government, so in the public domain. NOAA asks for credit. `sources.json` has the addresses.

- **Project CA1931A** is fourteen sheets at 1:10,000, surveyed April 1931 to June 1932. It covers the east shore from Richmond to south of Hayward, and the west shore south of Hunters Point.
- **Project WC37E01** is one sheet, T-3789, at 1:40,000, surveyed January 1920. It covers San Francisco's waterfront, Marin, Yerba Buena Island, and the east shore from Point San Pablo to Alameda, as far east as 122.251 degrees west.
- **Project CA1941A** is used for one thing: the outer two miles of the Berkeley pier, which the 1931 sheet cuts off.
- **Today's shore** is the Census water in `maps/network/data/water.json`. It stands in where no survey of the time reaches, and the pictures compare against it.

Each line carries the sheet it came from, the sheet's date and a kind, such as mean high water, the edge of marsh, pier or man-made. The shore here is the mean high water line and, where there is marsh, the outer edge of the marsh. So marsh is land, as it is in today's Census file.

## How the water is made

A survey's lines do not say which side is water, and they leave gaps. So the build makes the water by flooding:

1. **A grid of 5 m squares** covers the same box as `maps/network/fetch.py`.
2. **Each square takes its shore from one layer.** A shore in `shores.json` lists `layers` in order, each a survey and a `zone`, a ring of longitude and latitude. A square belongs to the first layer whose zone holds it. A square in no zone takes today's shore.
3. **Every line is drawn on the grid as a wall.** That includes piers. A wharf drawn as a closed outline therefore comes out as land, and a pier drawn as a single line is too thin to show in the water.
4. **Loose ends are joined.** Where a shore line stops within 60 m of another, the build joins them. The build prints how many.
5. **The water floods in from `seeds`,** points known to be water. The flood cannot pass a gap narrower than 60 m, so small breaks in the shore hold. For the same reason it does not enter a creek or slough narrower than 60 m.
6. **`land` lists points that must stay dry.** If the flood reaches one, the build stops. `python build.py --look` then also draws the flood in `.cache/leak-<date>.png`, at a quarter size, and prints a guess at a line across the narrowest gap on the way. The guess is often wrong: find the gap in the picture, and write a line across it into `joins` with a `why`. Each date has one to three joins, all where one survey gives way to another.
7. **`carried` names water taken whole from today's file.** That is Lake Merritt, in both dates.
8. **`parts` are lines that cut the water into named bodies,** and `names` gives a point inside each. Water with no name point gets an empty name, as in the Census file.
9. **The outlines are traced and thinned** to about 8 m, as `maps/network/fetch.py` thins today's. Water under 60,000 square metres and islands under 1,500 are left out.

## The piers

The GeoJSON has three kinds of pier feature:

- **`pier`** — a line the survey calls a pier or breakwater, as surveyed, with its `sheet` and the month it was `surveyed`. It is named where its middle falls in the `box` of a pier in `shores.json`. Most have no name: they are the wharves of Oakland, Alameda and Richmond.
- **`pier track`** — the track on a named pier, as one line. **It is not surveyed.** NOAA's lines do not draw rails. The line is the middle of the pier, read by eye off a picture of the build's own output, and good to about 50 m. Its `evidence` and `note` say so.
- **`pier place`** — a point for a named pier with no track line, with a `note`.

The named piers in the 1931 file:

| Pier                                            | In the water file                                                                                                                 | Track                                            |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Key Route pier                                  | Solid fill out to 122.330 west is land. The trestle beyond is too thin to show, and the ferry slips at its end are a small island | Yes                                              |
| Southern Pacific Oakland pier, the Oakland Mole | Land                                                                                                                              | Yes                                              |
| Southern Pacific Alameda pier, the Alameda Mole | Land                                                                                                                              | Yes                                              |
| Western Pacific pier                            | Land                                                                                                                              | No                                               |
| Berkeley pier                                   | Too thin to show                                                                                                                  | None: it carried a road for the automobile ferry |

`evidence` works as in `maps/network/`: `read` means the source shows it, `inferred` means it was worked out from what the source shows.

## How accurate it is

- **The 1931 lines are the best part.** They come from 1:10,000 field surveys. NOAA gives no accuracy figure for them. Where the shore has moved little, the old line lies about 15 to 20 m from today's Census shore, measured as the middle distance along the Alameda canal, the Oakland estuary and the west side of Point Richmond. That figure is the errors of both files and the real change together.
- **The 1920 lines are coarser,** from one sheet at 1:40,000. The same measure gives about 50 m along the Oakland estuary and 25 m at Point Richmond.
- **The build adds up to about 10 m of its own:** the 5 m grid, the rounding of its stair steps and the thinning.
- **Checked by eye, against today's shore, in the four pictures.** The old shore runs inland of today's along Richmond, Albany, Berkeley, Emeryville and Oakland: by about 860 m at University Avenue in Berkeley, 1,000 m at Powell Street in Emeryville in 1931 and 1,170 m in 1920, and 720 m at Buchanan Street in Albany. Inside the frame of the network map the bay has about 344 square kilometres of water in 1931 against 320 today. Treasure Island, the Berkeley Marina, the Emeryville peninsula, the Albany Bulb and the fill of Alameda's west end and Bay Farm Island are absent. Nothing was checked against a second map of the time.

## Known weaknesses

- **Neither date is one date.** See each file's `about`. In the 1920 file everything east of 122.2515 west or south of 37.717 north is the 1931 survey: East Oakland, the east end of Alameda, San Leandro Bay and the shore to Hayward. So is the west shore south of Hunters Point.
- **No survey of exactly 1916 exists as lines.** Between 1920 and 1916 the shore changed little, but that is an assumption. The Geological Survey's 1915 sheets show 1914, as scans only; see below.
- **San Francisco, Marin and Yerba Buena Island are from 1920 in both files.** San Francisco's waterfront changed little in those years. Not checked.
- **North of 37.949 north the shore is today's,** in both files: the north side of Point San Pablo and San Pablo Bay. Where a survey gives way to another or to today's shore, the two lines do not quite meet, and a `join` closes the gap by hand.
- **Lake Merritt is today's lake.** The 1931 sheets leave it out and the 1920 sheet stops part way across.
- **Creeks and sloughs narrower than 60 m are missing,** and so is any water reached only through one.
- **Oakland's shore between the Key Route pier and the Oakland Mole** runs along a straight wall in both files, on the line of today's Outer Harbor. Both surveys draw it. Not checked against another map.
- **The west shore near Candlestick Point** has a straight edge in the 1931 file at about 122.402 west, where the survey's own sheet ends. It lies outside the frames the maps draw.
- **The Berkeley pier's outer end is from 1941,** not 1931. The pier was built by 1929 and not lengthened, so the line should hold.
- **The track lines are read by eye,** not surveyed. The 1915 sheet draws rails on all three piers. The network map reads the Alameda Mole's from that sheet, up to about 45 m south of the line here.
- **In the 1920 file no pier is named and no track is given.** The 1920 sheet's lines do not mark piers as piers.
- **The names of the bodies of water are the build's,** not the Census's: `San Francisco Bay`, `Oakland Estuary`, `San Leandro Bay`, `Lake Merritt`. San Pablo Bay is not split off.

## Sources looked at and not used

- **The US Geological Survey's 1:62,500 sheets of 1915** — San Francisco, Concord, Hayward and San Mateo — are public domain, georeferenced scans, with the culture revised in 1913 and 1914. A first try read the shore off them by color and was dropped for the surveyed lines. Two things learned: the Survey places these scans on the datum of 1927, but the sheets were drawn on an older one, so everything on them sits about 130 m west and 200 m south of where the placing puts it; a note on the 1932 reprint says to move the lines 690 feet south and 320 feet west. And the newer scans, numbered 4655xx to 4663xx, are far cleaner than the older ones.
- **The Coast and Geodetic Survey's chart 5535 of October 1932** shows the same shore with the full Berkeley pier. NOAA's chart collection has no copy between 1915 and 1946. The David Rumsey collection has one, but licenses its scan for non-commercial use only, so it was not used.
- **The San Francisco Estuary Institute** publishes the baylands of about 1800 and of 1998, nothing for the tram era. Its site refused automated reading, so its terms were not read.
- **A US Geological Survey data release,** "Historical bathymetry and bathymetric change within San Francisco Bay, 1855 to 2005", doi:10.5066/P13H35QB, has depth grids of 1920 and 1931 at 25 to 50 m, built from the same surveys. Public domain. Far coarser than the lines, so not used; it could serve as a check.
