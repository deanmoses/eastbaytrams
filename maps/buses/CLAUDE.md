# The buses on the historic lines

Which of today's bus routes run along the streets of each historic service. `build.py` works it out from the operators' timetable feeds and the built map in `maps/network/`, and writes `overlaps.json`, which the website's service pages read to say which bus runs the same streets now. The comments in `build.py` say how a bus is matched.

The campaign's pitch is the whole network, so this data says what runs where today and never argues for bringing back one line.

## Rebuilding

Rebuild after the lines in `maps/network/` change, or to pick up a new timetable, which AC Transit puts out several times a year:

    python3 fetch.py            # add --refresh to download the feeds again
    python3 build.py --check    # writes overlaps.json, and draws the lines in CHECK into .cache/check/

Look at the pictures, then commit `overlaps.json`. Never edit it by hand.

- **No check catches a stale file,** because the build needs the downloaded feeds. Rebuilding is on whoever changes the historic lines.
- **In a picture,** the historic line is yellow, the matched stretches black down its middle, the matched buses in color and all others grey dashes. `qlmanage -t -s 1800 -o . file.svg` turns one into a PNG on a Mac.
- **Where a bus that runs straight through loses a stretch at a junction,** look at how the historic line is drawn there before changing a setting here. A kink in the line breaks the match.

## The feeds and their terms

- **Commit nothing that copies a feed:** no shapes, stops or timetables, and none of the pictures, which hold the operators' route drawings. `overlaps.json` holds only facts worked out from them.
- **Show the file's `credit` wherever the data is shown.** AC Transit's terms ask for it, and for its disclaimer to be passed on, which is under `feeds`. They also bar using its trademarks with the data. So `overlaps.json` is the one exception to the repo's CC0 terms, as `README.md` says.
- **The Emery Go-Round states no terms.** It is credited in the same way.
- **Never write AC Transit's feed link into the repo.** It carries a key. `fetch.py` reads the link off their page each time.
- **To add an operator,** read its terms first, then record them with it in `operators.json`. No two operators may share a route name.

## Reading `overlaps.json`

- **Join on a service's `id` and nothing else,** and take its name and kind from its record.
- **Use `feeds` and `credit`,** not `feed`, which is AC Transit's block under its old name.
- **A long line lists many buses.** One that ran down Broadway shares it with twenty routes, each for a small share. Sort by `share` to find the line's successor.
- **A share is of the line as drawn,** which has known gaps, not of the line as it was.
- **`ways` is `both` when the bus runs each way along half of the stretch,** so it can hide a part where one direction uses a parallel street, as route 74 does on 23rd Street in Richmond.
- **Running along is not stopping.** A transbay route that rarely stops still counts in full.
- **A stub's streets** are in the order its record lists its tracks, which may not be the way the cars ran.

## Changing a setting

The constants at the top of `build.py` were set by measuring, or by drawing the lines and looking:

- **`NEAR` and `TURN` are not sensitive.** Anything from 20 to 40 m, or 15 to 45 degrees, gives nearly the same result. At 60 m parallel streets come in.
- **`SHORTEST` is a judgment.** Any setting from 270 to 280 m gives the same file, and at 300 m 21 matches would go. With a low one, route 6 counted as following Dwight Way for the one block it uses to turn around. It is a length and not a share, so a bus that runs the whole of a short street is dropped too, as route 6 is on the Claremont line's 260 m of Telegraph Avenue.
- **`STUB` is there for forks.** Without it route 6 on Telegraph Avenue counted for 58 m of Claremont Avenue, which it never enters.

## Known weaknesses

- **A bus in a tunnel under the street counts,** as five routes do coming out of the Webster Street Tube on `ot-santa-clara`. A feed does not say where a path is underground. `GONE` leaves out the two ways where this was plain.
- **Two operators only.** The university's shuttles in Berkeley and WestCAT north of Richmond are not matched, so a line with no bus here may have one of theirs.
- **Cross streets are the nearest found,** within 150 m along the line, so a stretch may start a short block from the street named. A few are `null`, and a few carry the Census's oddities, as `Virginia St Exd`.
- **Not checked against the operators' printed maps,** and many of the lines were never looked at in a picture.
