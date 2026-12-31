# The network map

The historic network as a map. `build.py` reads the records in `data/rail/`, traces each service along today's streets, and writes one geometry file, `data/network.geojson`. **To change the network, change the records,** which `data/CLAUDE.md` describes. This folder draws nothing: `site/src/lib/map/` does.

The comments in `build.py` say how it works, and `data/schemas/network-map.schema.json` says what the geometry file holds. This file says what neither can.

## After a change

1. After changing a track or a service in `data/rail/`, run `python3 build.py`. It prints what it could not trace or place, and stops at what it cannot trace at all. If it says a street is missing, run `python3 fetch.py` first.
2. Look at the map on `/dev/maps` in the site's dev server.
3. Commit the built file with the change. The lint runs `build.py --check` and refuses a push where the file is not what the records make.

- **Never edit by hand** what the scripts build: `build.py` writes `data/network.geojson`, and `fetch.py` writes `data/streets.json`, `data/water.json` and `data/towns.json`.
- **The geometry file's shape is a contract.** The website and `maps/buses/` read it: change the schema first, with care.
- **After changing `build.py`, measure how far every line moved,** street by street, against the old file, before believing a count of faults. A change to how roadways are chosen can move a line kilometres away.
- **After a change to the lines, `maps/buses/overlaps.json` is stale,** and no check says so: rebuild it.

## Written by hand

- `settings.json` — places, ways off the streets, piers, ferries and the Census's other names for a street. Its `about` says what each part is
- `labels.json` — the frame and lettering of the whole map, and `labels-1916.json` of a map of about 1916, on the development pages only. `site/src/lib/map/types.ts` has their shape
- `suspects-accepted.json` — the shape faults let stand

### Rules for `settings.json`

- **Write the end of a way in `own ground`, and both ends in `straightened`, as the exact point of the street's junction in `data/streets.json`.** Otherwise the way does not join the street.
- **Take points from a map the campaign may publish from,** never from OpenStreetMap or a map in copyright.
- **Measure a Geological Survey sheet against corners near the track before reading points off it.** The old sheets lie up to 230 m off today's streets. By its own grid the San Francisco sheet of 1915 lies about 220 m south and 90 m west in Oakland, and 170 m south and 100 m west in the west of Alameda.
- **Adding a street whose short name another street shares,** as `Grand St` beside `Grand Ave`, needs the short name listed in `also called` under the street the Census means by it. If the geometry file changes after a fetch though no record did, this is the likely cause.
- **A place does not carry a line past the end of its street.** The line stops at the street's nearest point to it.

## Ids

- **A service's id never changes** and is never given to another, whatever happens to its name or number. The buses, the photographs and the website's pages join on it. If its streets turn out wrong, change its routings and keep the id.
- **Its form** is an operator and the earliest known name or number: `key-6` for a Key System route of 1932, `key-claremont` for a Key Route train, `sp-ellsworth` for the Southern Pacific, `ess-sixth` for the East Shore and Suburban, `ot-ashby` for Oakland Traction.
- **Never use again:** `ess-san-pablo-north`, `ot-alameda`, `ot-east-oakland`, `ot-grand-avenue`, `ot-hearst`, `ot-hopkins`, `ot-shattuck-north` and `ot-west-oakland`.

## When a line comes out wrong

Most faults come from how the Census draws a street, not from the records.

- **The build stops because two streets do not meet, or a street's pieces do not join.** The street may be filed under a second name, for `also called`, or have no name across a square or a freeway.
- **A line comes out twice on a street, or a run that used to trace stops.** Look at `one_roadway` first. The Census draws a street with a median as two roadways, and the build keeps the one that meets more of the streets the records name. So a new cross street in a record can switch the roadway and move a line by a street's width. About 170 m of Adeline Street is still doubled.
- **A line jogs, knots or doubles back at a junction.** Look at `one_junction`, `crossings` and `unkinked`.
- **A line takes the wrong way between two streets that do not meet.** Which of several near places the build joins them at is not stable. Name the street between them in the run and mark it a guess, as the Southern Pacific's Shattuck Avenue line does with Rose Street. The Southern Pacific's California Street line is joined to Stanford Avenue across about 150 m, and stops tracing if Stanford Avenue is drawn along its other roadway.
- **A street that runs along a town limit,** as San Pablo Avenue does, is given to one town or the other piece by piece, so its length in each is not exact.

Tried in `build.py`, and worse:

- **Choosing every roadway by which leaves the street in fewer pieces.** It moved a dozen streets to their other roadway, and the California Street line no longer traced.
- **Joining a junction of the roadway left out to any near piece of the street,** and not only to the roadway kept beside it. It sent a line 50 m off by Bancroft Avenue in East Oakland.
- **Joining two streets that come near each other only at their nearest place.** It bent two other lines, on Oakland Avenue and at the foot of 23rd Avenue.
- **A wider `INSIDE`.** It puts on a service's page the dates of the street beyond the corner where the service turns off.

## Shape faults

`site/src/lib/map/suspects.ts` finds places where a line's shape looks wrong, and a test fails on one that is not in `suspects-accepted.json`, or on an entry there that matches none. `npm --prefix site test` or `/dev/quality` shows them.

- **Mend a fault in preference to listing it,** and take its entry out in the same commit.
- **A `reason` says what the cause is and why it stands,** never only that it was not looked at. Mostly the street itself winds or steps there.
- **To look at one,** find the street's stretches near the place in `data/streets.json`, with which of them `one_roadway` keeps and which points `one_junction` joins, and draw them beside the built line.

## What is not known

Never list a gap here. What a line lacks is in its record, `/dev/quality` gathers those, and what no record can hold is in `docs/research/open-questions.md` and `docs/research/missing-lines.md`. `docs/research/network-maps.md` has the source maps and how to read them: read it before adding a route.
