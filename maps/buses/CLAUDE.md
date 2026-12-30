# The buses on the historic lines

Which of today's bus routes run along the streets of each historic tram and train line. `docs/history-pages.md` plans a page for each historic service that says which bus runs the same streets now, and asks for a record of the overlap. `overlaps.json` is that record. The website's service pages read it: `site/CLAUDE.md` says how.

Keep the campaign's argument in mind when using it: the pitch is the whole network, so the data says what runs where today and never argues for bringing back one line.

## Files

- `operators.json` — the bus operators that are matched: AC Transit and the Emery Go-Round. For each, where its GTFS feed is offered, its terms and the credit it is given. Written by hand.
- `fetch.py` — downloads each operator's GTFS feed and the Census street files into `.cache/`, which git ignores. Standard library only. Written by hand.
- `build.py` — matches the buses to the historic lines and writes `overlaps.json`. Standard library only. Written by hand.
- `overlaps.json` — built by `build.py`. Never edit it by hand.

The historic lines come from `maps/network/data/network.geojson`, which `maps/network/` builds from the records in `data/rail/`. This folder only reads it, and the records for the order a service rode its streets in. A historic line is a service: the stretches of the map that name it. Services share streets, so the same bus shows under each service that rode a street.

## Rebuilding

Rebuild after `maps/network/` changes a geometry file, or to pick up a new timetable:

    python3 fetch.py            # add --refresh to download the feeds again
    python3 build.py --check    # writes overlaps.json, and draws the lines in CHECK into .cache/check/

Then look at the pictures and commit `overlaps.json`. No check rebuilds it, because the build needs the downloaded feed. So a stale file is not caught: rebuilding is on whoever changes the historic lines. With the same feed and the same geometry files, the build writes the same file.

The pictures are SVG. `qlmanage -t -s 1800 -o . file.svg` turns one into a PNG on a Mac. Each shows the historic line in yellow, the matched stretches in black down its middle, every path of the matched buses in color and all other buses as grey dashes. They are not committed: they hold the operators' route drawings.

## The feeds and their licenses

Two operators are matched, listed in `operators.json`. To add another, add it there, read its terms first, and record them.

### AC Transit

- **Source:** its GTFS schedule feed, linked from <https://www.actransit.org/data-api-resource-center>. `fetch.py` reads the link off that page each time, because the link carries a key AC Transit may change. Do not write the key into the repo.
- **Terms:** <https://www.actransit.org/data-terms-and-conditions/>, read on 27 December 2026. They grant "non-exclusive, limited and revocable rights to use, reproduce, and redistribute" the data. The page ends with a Creative Commons Attribution 3.0 Unported notice.
- **What the terms ask:** do not use AC Transit's trademarks or copyrighted materials with the data; AC Transit keeps ownership of the data; pass on its disclaimer, that the data comes as is, with no warranty and no liability. Credit AC Transit wherever the data is shown.
- **New feeds** come out several times a year, at each change of timetable.

### The Emery Go-Round, Emeryville's free shuttle

- **Source:** its GTFS schedule feed, at the address given on <https://emerygoround.com/developers/>.
- **Terms: none stated.** That page, read on 27 December 2026, offers the feed to developers and gives no terms of use and no license. The site's footer reserves all rights. What is worked out from the feed stays in `overlaps.json` all the same, as AC Transit's does, and it is credited in the same way.

### Both

- **What is committed:** only `overlaps.json`, which holds facts worked out from the feeds: route numbers, route names, kinds of service, trip counts, and street names and lengths that come from the Census. It holds none of the feeds' own files or route drawings. The owner decided on 27 December 2026 that the file stays in the repo with its credit. It is the one exception to the repo's CC0 terms, which ask for no credit, and `README.md` says so. Commit nothing that copies a feed itself: no shapes, stops or timetables.
- **The credit to show** is the file's top-level `credit`: "Bus route data: AC Transit and Emery Go-Round." Show it wherever the website uses this data. Each feed's own credit and disclaimer are in its block under `feeds`.
- **The feeds' dates** are in `overlaps.json` under `feeds`: the version where the feed gives one, the dates it covers and the date the server gives for the file.
- **Privacy:** the requests carry a generic client name and nothing else.

The Census Bureau's TIGER/Line files are public domain. They are used only to name cross streets.

## The result file

- **`services`** is a list with one entry for each service on the map, one to a row of the file, in the order of their ids. Each has an `id`, the service's id in `data/rail/services/`, such as `key-6` or `sp-ellsworth`: join on it and on nothing else, and take a name or a kind from the service's record. `metres` is the length of what the map draws of it. A stub's streets are in the order its record lists its tracks, which may not be the way the cars ran.
- **It is a list, not an object keyed by id,** so that the order is kept and each line stays one row of the file. An id appears once: the build stops if two lines share one.
- **`buses`** lists the bus routes that follow the line, all-day routes first, then rush-hour, school, weekend and overnight, each group longest first. It is empty for a line no bus follows.
- **A bus** has its `route`, as its operator names it, its `operator`, its `service`, its `share` of the historic line's length, the same in `metres`, and `stretches`.
- **A stretch** is one street of the historic line that the bus runs along: `street`, the cross streets it runs `from` and `to` in the order the line is drawn, its `metres`, and `ways`: `both`, or `one` where the bus uses the street in one direction only, as on Bancroft Way.
- **`covered`** is the share of the line that at least one bus follows: `any` bus, and `all-day` buses only.
- **`bus routes`**, at the top, describes each route that appears: operator, name, service, whether it is a transbay route, weekday trips and whether it runs at weekends. No two operators may share a route name: the build stops if they do.
- **`credit`** is the one line of credit to show with the data.
- **`feeds`** has a block for each operator: where its feed came from, its terms, credit and dates. **`feed`** is the first of them, AC Transit's, kept under its old name for readers written when there was one operator. Read `feeds` and `credit` in new work.
- **`thresholds`** records the settings of the run. Nothing on the website reads it.

## How a bus is matched

Each street of each historic line is cut into pieces about 10 m long. A bus route follows a piece if one of its paths passes beside it, close and heading nearly the same way. Beside means that the nearest point of the path's segment to the piece's middle is not one of the segment's ends. So a stretch ends at the corner where the bus turns off, and not up to 30 m past it, as it did until 27 December 2026. The settings are constants at the top of `build.py`:

- **`NEAR`, 30 m.** How close the bus's path must be. Measured over all the historic lines, almost every piece with a bus running its way has the bus within 10 m. Between 15 m and 60 m there is almost nothing, and beyond that come the buses on the next street over. So anything from 20 m to 40 m gives nearly the same result. 20 m loses stretches of wide streets where the bus's path strays from the centerline, and 60 m starts to take in parallel streets.
- **`TURN`, 30 degrees.** How far the bus's heading may differ from the line's. This is what keeps out a bus that only crosses. Buses on the line run within 15 degrees of it and crossing buses at 60 to 90, so 15 and 45 give almost the same result.
- **`BREAK`, 40 m.** A shorter gap in a followed stretch is closed. Gaps this short are junctions, where the two drawings wobble. A gap in one direction alone is closed the same way, because on the outside of a bend in the bus's path a piece can lie beside none of its segments.
- **`STUB`, 50 m.** A shorter stretch at the end of a run is dropped before anything else. Where a street of the line forks off at a narrow angle, a bus that goes straight on stays within `NEAR` of the first metres of it: route 6 on Telegraph Avenue counted for 58 m of Claremont Avenue, which it never enters. With stretches ending at the corner, every such stub is under 40 m, and the shortest real street of a run is 58 m. A short street in the middle of a run, one that meets another stretch at each end, is kept.
- **`SHORTEST`, 270 m.** A shorter stretch is dropped. A bus that turns onto the line's street for one block is not following it: with a low setting, route 6 counted as following the Dwight Way line for the one block it uses to turn around. Stretches that meet at a corner of the line count together, so a short street in the middle of a longer shared run is kept. It was 300 m while a stretch ran up to 30 m past each corner, and was set by eye then. When the lengths became true, 270 m kept every match but three, and any setting from 270 to 280 gives the same file. At a true 300 m, 21 more matches would go: "Known weaknesses" lists them.
- **`RARE`, 0.1.** One of a route's paths counts only if it carries a tenth of the trips of the route's busiest path, so an odd trip does not add streets.
- **`GONE`.** Ways of the historic lines that no bus is matched to. The Harrison Street bridge is gone, and the buses in the tube beside it would count as running along it. The Key Route Pier is gone too, and the transbay buses on the approach to the Bay Bridge would count for it.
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

The historic lines were then retraced so that a street the Census draws as two roadways follows one of them, which moved lines on wide streets sideways by up to 20 m. The rebuild lost no bus on those streets, and the measurements behind `NEAR` came out the same, so 30 m stayed. International Boulevard and San Pablo Avenue were drawn and looked at: the buses still sit on the line. Only the two Park Boulevard lines changed much, because the retrace made them 2.5 km shorter.

The Emery Go-Round was added the same day, and two Emeryville lines were drawn and looked at. Its Hollis route runs along Park Avenue from Hollis Street to San Pablo Avenue, which the 1932 Park Avenue route had to itself among AC Transit's buses, and both its routes run along 40th Street on the Key Route's Piedmont line. Both matches are right.

The historic lines' junctions were then redrawn twice. The first redrawing left a kink where Adeline Street crosses San Pablo Avenue, and route 36 stopped matching 210 m of Adeline Street there, on the 24th and Market streets line and on 1932 route 12. The second took the kink out and the match came back. So where a bus that runs straight through loses a stretch at a junction, look at how the historic line is drawn there before changing a setting here.

The overrun at corners was found and mended on the same day, in a check of 39 lines by eye. Each was drawn with its matched buses in color, the other buses as grey dashes with their numbers, and the Census's street names, and the stretches in the file were read against the picture.

- **The lines new or changed that day,** all 17: `ot-hopkins`, `ot-east-12th`, `ot-washington`, `ot-hopkins-oakland`, `ot-santa-clara`, `ot-san-jose`, `ess-sixth`, `ess-ohio`, `ess-pullman`, `ess-stege`, `ess-grand-canyon`, `key-40th`, `sp-webster`, `ot-san-lorenzo`, `ot-90th`, `sp-18th` and `key-chestnut`. Every bus matched does run along the street named, and no bus on a line was missed.
- **The six with no bus have none.** `ot-washington`: buses cross Washington Street on 14th, 12th and 11th streets and run along Broadway and Clay Street, a block to either side. `ess-ohio`: buses cross on Harbour Way only. `sp-webster`: nothing runs along Webster Street in Oakland north of Seventh Street, nor along Eighth Street in Alameda between Lincoln and Central avenues. `key-chestnut` and, of the older lines, `ot-38th` and `sp-california`: crossed only.
- **The Shattuck Avenue station block,** on `key-berkeley`, `ot-shattuck-south`, `key-4` and `sp-shattuck`. The buses that go north use Kala Bagai Way and are matched to it one way: routes 27, 51B, 52, 65, 67 and 800, and route 22 as far as Addison Street. The buses on the west roadway are matched to the Southern Pacific's line there and not to Kala Bagai Way. Right.
- **The three matches that had flipped.** Routes 6 and 800 on `key-claremont` were wrong: each runs the 260 m of Telegraph Avenue that the line used and goes straight on, and the 58 m of Claremont Avenue that carried them over the minimum was the overrun. They are no longer matched. The J on `ot-university` runs one way along 249 m of University Avenue, from Sacramento Street to Acton Street, and stays unmatched.
- **Sixteen older lines,** picked across the towns, long and short, some on divided streets: `ot-ashby`, `key-sacramento`, `sp-california`, `ot-piedmont`, `ot-oakland-linda`, `ot-38th`, `ot-west-oakland`, `sp-seventh`, `ot-east-14th`, `sp-dutton`, `key-25`, `sp-lincoln`, `sp-encinal`, `ot-park-street`, `ess-macdonald` and `ess-san-pablo`. All right. `sp-lincoln` has only the overnight route 851, one way, and that is what the feed shows.
- **What the mending changed.** Of the 82 lines, 70 changed: the 578 matches kept are 41 m shorter on average, the stubs at corners went, and three matches went: routes 6 and 800 on `key-claremont`, and school route 675 on `ess-san-pablo`, which runs 262 m of San Pablo Avenue. None was added. The stretches under 60 m fell from 53 to 8. Two stretches that a bus runs both ways for about half their length changed from `both` to `one`: route 703 on Hesperian Boulevard on `ot-san-lorenzo`, and routes 27 and 51B on Shattuck Avenue on `sp-shattuck`.
- **To do it again,** `python3 build.py --check` draws the lines in `CHECK`. Its pictures name only the line's own streets. For the cross streets and the unmatched buses' numbers, draw the Census streets' names from `census_streets` and label each path, as that check did with a script that was not kept.

The 43 lines this check did not draw have not been looked at since the mending, and most never were.

## Known weaknesses

- **A bus in a tunnel under the street counts.** `ot-santa-clara` has routes 19, 30, 51A, 96 and 851 one way along 439 m of Webster Street in Oakland, from Second Street to Seventh Street. They are coming out of the Webster Street Tube there, and for the southern part of that are under the street or in the cut of its approach, not on it. A feed does not say where a path is underground, and the Census marks the tube as a tunnel only south of where the historic line begins. How much of the 439 m is underground was not measured.
- **Matches just over the minimum are a judgment.** Five runs of 283 m to 300 m are matched, as 21 matches on 14 lines, and a minimum of 300 m would drop them: the NL on San Pablo Avenue from 20th Street to West Grand Avenue, school route 651 one way on 12th Street from Clay Street to Broadway, the Emery Go-Round's four routes one way on Martin Luther King Jr Way between 40th Street and MacArthur Boulevard, where they loop round the station, school route 605 one way on Shattuck Avenue from Bancroft Way to Center Street, and the P one way on Highland Avenue. Each turns onto the street for a block or two.
- **The minimum is a length, not a share.** A bus that runs the whole of a short street of a line is dropped like one that runs a block of a long street: route 6 runs all 260 m of the Claremont line's Telegraph Avenue. Whether to match a bus once for each street is not decided, and is the owner's to decide.
- **A kink in a historic line breaks a match.** Where a line is drawn doubling back at a junction, a bus that runs straight through stops matching there, and a short stretch beyond the kink is dropped. None is known now. `maps/network/CLAUDE.md` says how junctions are drawn, under "A junction is one point".
- **Two operators only.** The university's shuttles in Berkeley and WestCAT north of Richmond are not matched. A line with no bus here may have one of theirs. The historic lines stop at Church Lane in San Pablo, south of WestCAT's area, so WestCAT matters little as they are drawn now.
- **The Emery Go-Round's feed is old.** The file is dated January 2026, though its calendar runs into 2027. Its routes may have changed since.
- **A share is of what is drawn.** The historic lines are a first reading with ends not drawn and streets assumed, which the records in `data/rail/` say and `/dev/quality` on the site's dev server gathers. A bus's share is of the drawn line, not of the line as it was.
- **Today's streets, not yesterday's.** Where a street was moved or cut since, as by a freeway, the historic line is drawn on today's street and so is the bus.
- **Running along is not stopping.** A transbay or limited route that runs down the street but stops rarely still counts in full.
- **One direction counts.** A stretch a bus uses one way only counts toward its share. `ways` says so.
- **`both` can hide a split.** A stretch is `both` when the bus runs each way along half of it. On 23rd Street in Richmond route 74 runs one way on a parallel street for the southern part, and the stretch still reads `both`.
- **Short stretches.** A stretch can be as short as 58 m where the line has a short street in the middle of a longer shared run, as on College Avenue at Clifton Street. Its `from` and `to` may then be the same street.
- **Cross streets are the nearest found.** They come from the Census files within 150 m along the line, so a stretch may start a short block before or after the street named. A few are `null`, and a few carry Census oddities such as `Virginia St Exd`.
- **Not checked against the operators' printed maps.** The matches rest on the feeds' route drawings alone.
