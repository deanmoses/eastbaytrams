# The buses on the old lines

Which of today's bus routes run along the streets of each old tram and train line. `docs/history-pages.md` plans a page for each old route that says which bus runs the same streets now, and asks the route database to record the overlap. `overlaps.json` is that record. The website's route pages read it: `site/CLAUDE.md` says how.

Keep the campaign's argument in mind when using it: the pitch is the whole network, so the data says what runs where today and never argues for bringing back one line.

## Files

- `operators.json` — the bus operators that are matched: AC Transit and the Emery Go-Round. For each, where its GTFS feed is offered, its terms and the credit it is given. Written by hand.
- `fetch.py` — downloads each operator's GTFS feed and the Census street files into `.cache/`, which git ignores. Standard library only. Written by hand.
- `build.py` — matches the buses to the old lines and writes `overlaps.json`. Standard library only. Written by hand.
- `overlaps.json` — built by `build.py`. Never edit it by hand.

The old lines come from `maps/network/data/routes.geojson` and `maps/network/data/track-1916.geojson`, which `maps/network/` builds. This folder only reads them. The two files overlap: most streets of the 1932 routes are also track in the 1916 file, so the same bus shows under both.

## Rebuilding

Rebuild after `maps/network/` changes a geometry file, or to pick up a new timetable:

    python3 fetch.py            # add --refresh to download the feeds again
    python3 build.py --check    # writes overlaps.json, and draws the lines in CHECK into .cache/check/

Then look at the pictures and commit `overlaps.json`. No check rebuilds it, because the build needs the downloaded feed. So a stale file is not caught: rebuilding is on whoever changes the old lines. With the same feed and the same geometry files, the build writes the same file.

The pictures are SVG. `qlmanage -t -s 1800 -o . file.svg` turns one into a PNG on a Mac. Each shows the old line in yellow, the matched stretches in black down its middle, every path of the matched buses in color and all other buses as grey dashes. They are not committed: they hold the operators' route drawings.

## The feeds and their licenses

Two operators are matched, listed in `operators.json`. To add another, add it there, read its terms first, and record them.

### AC Transit

- **Source:** its GTFS schedule feed, linked from <https://www.actransit.org/data-api-resource-center>. `fetch.py` reads the link off that page each time, because the link carries a key AC Transit may change. Do not write the key into the repo.
- **Terms:** <https://www.actransit.org/data-terms-and-conditions/>, read on 27 December 2026. They grant "non-exclusive, limited and revocable rights to use, reproduce, and redistribute" the data. The page ends with a Creative Commons Attribution 3.0 Unported notice.
- **What the terms ask:** do not use AC Transit's trademarks or copyrighted materials with the data; AC Transit keeps ownership of the data; pass on its disclaimer, that the data comes as is, with no warranty and no liability. Credit AC Transit wherever the data is shown.
- **New feeds** come out several times a year, at each change of timetable.

### The Emery Go-Round, Emeryville's free shuttle

- **Source:** its GTFS schedule feed, at the address given on <https://emerygoround.com/developers/>.
- **Terms: none stated.** That page, read on 27 December 2026, offers the feed to developers and gives no terms of use and no license. The site's footer reserves all rights. It is credited in the same way as AC Transit.

### Both

- **What is committed:** only `overlaps.json`, which holds facts worked out from the feeds: route numbers, route names, kinds of service, trip counts, and street names and lengths that come from the Census. It holds none of the feeds' own files or route drawings. The owner decided on 27 December 2026 that the file stays in the repo with its credit. It is the one exception to the repo's CC0 terms, which ask for no credit, and `README.md` says so. Commit nothing that copies a feed itself: no shapes, stops or timetables.
- **The credit to show** is the file's top-level `credit`: "Bus route data: AC Transit and Emery Go-Round." Show it wherever the website uses this data. Each feed's own credit and disclaimer are in its block under `feeds`.
- **The feeds' dates** are in `overlaps.json` under `feeds`: the version where the feed gives one, the dates it covers and the date the server gives for the file.
- **Privacy:** the requests carry a generic client name and nothing else.

The Census Bureau's TIGER/Line files are public domain. They are used only to name cross streets.

## The result file

- **`lines`** is a list with one entry for each old line, one to a row of the file, in the order of the geometry files. Each has an `id`, the line's permanent id from the geometry files, such as `key-6` or `sp-ellsworth`: join on it and on nothing else. `maps/network/CLAUDE.md` explains the ids. `source` (`routes` or `track-1916`), `route`, `name` and `kind` are copied from the geometry file to read, and may be reworded. `metres` is the line's length.
- **It is a list, not an object keyed by id,** so that the order is kept and each line stays one row of the file. An id appears once: the build stops if two lines share one.
- **`buses`** lists the bus routes that follow the line, all-day routes first, then rush-hour, school, weekend and overnight, each group longest first. It is empty for a line no bus follows.
- **A bus** has its `route`, as its operator names it, its `operator`, its `service`, its `share` of the old line's length, the same in `metres`, and `stretches`.
- **A stretch** is one street of the old line that the bus runs along: `street`, the cross streets it runs `from` and `to` in the order the line is drawn, its `metres`, and `ways`: `both`, or `one` where the bus uses the street in one direction only, as on Bancroft Way.
- **`covered`** is the share of the line that at least one bus follows: `any` bus, and `all-day` buses only.
- **`bus routes`**, at the top, describes each route that appears: operator, name, service, whether it is a transbay route, weekday trips and whether it runs at weekends. No two operators may share a route name: the build stops if they do.
- **`credit`** is the one line of credit to show with the data.
- **`feeds`** has a block for each operator: where its feed came from, its terms, credit and dates. **`feed`** is the first of them, AC Transit's, kept under its old name for readers written when there was one operator. Read `feeds` and `credit` in new work.
- **`thresholds`** records the settings of the run.

## How a bus is matched

Each street of each old line is cut into pieces about 10 m long. A bus route follows a piece if one of its paths passes close to it, heading nearly the same way. The settings are constants at the top of `build.py`:

- **`NEAR`, 30 m.** How close the bus's path must be. Measured over all the old lines, almost every piece with a bus running its way has the bus within 10 m. Between 15 m and 60 m there is almost nothing, and beyond that come the buses on the next street over. So anything from 20 m to 40 m gives nearly the same result. 20 m loses stretches of wide streets where the bus's path strays from the centerline, and 60 m starts to take in parallel streets.
- **`TURN`, 30 degrees.** How far the bus's heading may differ from the line's. This is what keeps out a bus that only crosses. Buses on the line run within 15 degrees of it and crossing buses at 60 to 90, so 15 and 45 give almost the same result.
- **`BREAK`, 40 m.** A shorter gap in a followed stretch is closed. Gaps this short are junctions, where the two drawings wobble.
- **`SHORTEST`, 300 m.** A shorter stretch is dropped. A bus that turns onto the line's street for one block is not following it: at 200 m, route 6 counted as following the Dwight Way line for the one block it uses to turn around. Stretches that meet at a corner of the line count together, so a short street in the middle of a longer shared run is kept.
- **`RARE`, 0.1.** One of a route's paths counts only if it carries a tenth of the trips of the route's busiest path, so an odd trip does not add streets.
- **`BOTH_WAYS`, 0.5.** A stretch is `both` if the bus runs each way along half of it or more.

## Kinds of service

A feed has no field for the kind of service, so the build works it out from the timetable and the route number.

A route's trips are counted on every date the feed's calendar covers, holidays and school breaks included, and the median is kept: over the Mondays to Fridays for weekday trips, and over the Saturdays and over the Sundays to say whether it runs at weekends. So a holiday timetable counts for nothing, and a route that runs only on holidays is left out.

- **`all-day`** — six or more weekday trips that start between 9:30 and 14:30.
- **`weekend`** — otherwise, no weekday trips. The Emery Go-Round lists its Saturday and its Sunday service as routes of their own.
- **`overnight`** — otherwise, most weekday trips start before 5:00. These are AC Transit's All Nighter routes, numbered in the 800s.
- **`school`** — otherwise, a route in the range of numbers its operator keeps for school routes: 600 to 699 for AC Transit, set in `operators.json`.
- **`rush-hour`** — everything else: mostly the transbay routes that run only at the peaks.

## Checked by eye

On 27 December 2026 eight lines were drawn and looked at: Telegraph (1932 route 5), San Pablo (route 2), College (route 6), Park Boulevard and Lakeshore (route 18), Dwight Way (route 24), the Key Route's Sacramento Street line, and two with no bus, the Chestnut Street route and the Southern Pacific's Ellsworth Street line. Every match shown was a bus that does run along the line, and no bus on a line was missed. Two things to know when reading the result:

- **A gap can be real.** Route 6 leaves Telegraph Avenue between 16th and 20th streets, and the San Pablo routes leave San Pablo Avenue at 20th Street for Broadway.
- **A long line lists many buses.** A route that ran down Broadway through downtown Oakland shares it with twenty bus routes, each for a small share. Sort or filter by `share` to find the bus that is the line's successor.

After the track layer grew to take in Richmond, Alameda and the Hayward line, three of the new lines were drawn and looked at the same day: Alameda, and the East Shore and Suburban's San Pablo Avenue and 23rd Street lines. They matched as they should: on the Alameda line the buses follow Webster Street and Santa Clara Avenue, none runs on San Jose Avenue, and only a short stretch of High Street is shared.

The old lines were then retraced so that a street the Census draws as two roadways follows one of them, which moved lines on wide streets sideways by up to 20 m. The rebuild lost no bus on those streets, and the measurements behind `NEAR` came out the same, so 30 m stayed. International Boulevard and San Pablo Avenue were drawn and looked at: the buses still sit on the line. Only the two Park Boulevard lines changed much, because the retrace made them 2.5 km shorter.

The Emery Go-Round was added the same day, and two Emeryville lines were drawn and looked at. Its Hollis route runs along Park Avenue from Hollis Street to San Pablo Avenue, which the 1932 Park Avenue route had to itself among AC Transit's buses, and both its routes run along 40th Street on the Key Route's Piedmont line. Both matches are right.

After the old lines' junctions were redrawn, the 24th and Market streets line was drawn and looked at, because route 36 lost share on it and on 1932 route 12. A real match was lost: route 36 runs straight up Adeline Street from 24th Street to 40th Street, and the 210 m of it between San Pablo Avenue and Yerba Buena Avenue no longer match. The old line is drawn with a kink where Adeline Street crosses San Pablo Avenue: it doubles back a few metres and overlaps itself. The match breaks there, and what is left north of the kink is shorter than `SHORTEST`. The cure is in the drawing of the line, in `maps/network/`.

## Known weaknesses

- **A kink in an old line breaks a match.** Where a line is drawn doubling back at a junction, a bus that runs straight through stops matching there, and a short stretch beyond the kink is dropped. Adeline Street at San Pablo Avenue is one, on the 24th and Market streets line and 1932 route 12.
- **Two operators only.** The university's shuttles in Berkeley and WestCAT north of Richmond are not matched. A line with no bus here may have one of theirs. The old lines stop at Church Lane in San Pablo, south of WestCAT's area, so WestCAT matters little as they are drawn now.
- **The Emery Go-Round's feed is old.** The file is dated January 2026, though its calendar runs into 2027. Its routes may have changed since.
- **A share is of what is drawn.** The old lines are a first reading with ends not drawn and streets assumed, listed in `maps/network/CLAUDE.md`. A bus's share is of the drawn line, not of the line as it was.
- **Today's streets, not yesterday's.** Where a street was moved or cut since, as by a freeway, the old line is drawn on today's street and so is the bus.
- **Running along is not stopping.** A transbay or limited route that runs down the street but stops rarely still counts in full.
- **One direction counts.** A stretch a bus uses one way only counts toward its share. `ways` says so.
- **`both` can hide a split.** A stretch is `both` when the bus runs each way along half of it. On 23rd Street in Richmond route 74 runs one way on a parallel street for the southern part, and the stretch still reads `both`.
- **Short stubs.** A stretch can be a few tens of metres long where it is the tail of a longer shared run round a corner. Its `from` and `to` may then be the same street.
- **Cross streets are the nearest found.** They come from the Census files within 150 m along the line, so a stretch may start a short block before or after the street named. A few are `null`, and a few carry Census oddities such as `Virginia St Exd`.
- **Not checked against the operators' printed maps.** The matches rest on the feeds' route drawings alone.
