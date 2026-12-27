"""Work out which of today's bus routes run along the streets of each old tram and train line.

    python3 build.py            write overlaps.json
    python3 build.py --check    also draw a picture of each line in CHECK, with its buses, into .cache/check/

Reads the geometry files maps/network/ builds (the old lines, street by street) and what fetch.py keeps in
.cache/ (AC Transit's GTFS feed and the Census street files). Run fetch.py first. Writes overlaps.json:
for every old line, the bus routes that follow it, each with its share of the line's length, the
stretches of street they share and what kind of service it is. A line no bus follows is there too,
with an empty list.

How a bus is matched: every old line is cut into short pieces. A piece is followed by a bus route if
the bus's path passes within NEAR metres of it, heading within TURN degrees of the same way. So a bus
that only crosses the line does not count. CLAUDE.md in this folder gives each threshold and why.

Uses only the Python standard library.
"""

import csv
import itertools
import json
import math
import struct
import sys
from collections import Counter, defaultdict
from pathlib import Path
from xml.sax.saxutils import escape

HERE = Path(__file__).parent
CACHE = HERE / ".cache"
GTFS = CACHE / "gtfs"
NETWORK = HERE.parent / "network" / "data"
# The geometry files to match, and the short name each gets in the result.
SOURCES = {"routes": "routes.geojson", "track-1916": "track-1916.geojson"}
OUT = HERE / "overlaps.json"

# The old lines are cut into pieces this long, in metres.
STEP = 10
# A bus follows a piece of an old line if its path comes this close, in metres. A wide street with a median
# puts a bus's path up to about 15 m from the Census centerline; parallel streets are 60 m apart or more.
NEAR = 30
# ... and runs within this many degrees of the line's own direction, either way along it.
TURN = 30
# A break this short in a followed stretch is closed, in metres: junctions, where the two drawings wobble.
BREAK = 40
# A followed stretch shorter than this is dropped, in metres, so a bus that turns onto the line's street
# for a block is not a match. Stretches that meet at a corner of the line count as one.
SHORTEST = 300
# A stretch is followed both ways if the bus runs each way along at least this share of it. Otherwise the
# bus uses the street in one direction only, as on one street of a one-way pair.
BOTH_WAYS = 0.5
# Two stretches meet if their ends are this close, in metres.
MEET = 40
# One of a route's paths counts only if it carries at least this share of the trips of the route's
# busiest path, so a rare detour or a single odd trip does not add streets to the route.
RARE = 0.1
# A route is all-day if this many of its weekday trips start in the middle of the day ...
ALL_DAY_TRIPS = 6
# ... which is between these times, in minutes after midnight: 9:30 and 14:30.
MIDDAY = (570, 870)
# A route is overnight if most of its weekday trips start before this, in minutes after midnight: 5:00.
NIGHT_ENDS = 300
# AC Transit numbers its school routes in the 600s. The feed has no field that says so.
SCHOOL = range(600, 700)
# A cross street is named for the end of a stretch if a junction with it lies this close to the line ...
AT_LINE = 20
# ... and no further than this along the line from the end of the stretch, in metres.
CROSS_WITHIN = 150
# A stretch the Census files under a short name, as "20th", is taken to be the street of the longer name, as
# "20th St", that has a junction within this many metres.
SAME_STREET = 400
# The kinds of road in the Census files that can name a cross street: secondary roads and local streets.
STREET_KINDS = ("S1200", "S1400")

M_PER_DEG = 111_320
# A degree of longitude is this much shorter than one of latitude, anywhere in the East Bay.
M_SQUASH = math.cos(math.radians(37.8))
WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday"]

# The lines to draw for --check, by id.
CHECK = [
    "key-5",
    "key-2",
    "key-6",
    "key-chestnut",
    "sp-ellsworth",
    "key-18",
    "key-sacramento",
    "key-24",
    "ot-alameda",
    "ess-san-pablo",
    "ess-23rd",
    "sp-dutton",
]

ABOUT = (
    "Built by maps/buses/build.py: do not edit. For each old tram or train line in the geometry files of "
    "maps/network/, the AC Transit bus routes that run along its streets today. Join a line to other files "
    "on its 'id', the permanent id the geometry files give it. A bus's 'share' is the part "
    "of the old line's length it runs along, and 'stretches' are the streets they share, each from one cross "
    "street to another, in the order the old line is drawn; a cross street is null where none was found near. "
    "'ways' is 'one' where the bus uses the street in one direction only. 'service' is all-day, rush-hour, school or overnight, worked out from the timetable. "
    "A line no bus follows has an empty 'buses' list. 'covered' is the part of the line that at least one "
    "bus runs along. The old lines are a first reading with known gaps, so a share is of what is drawn, "
    "not of the whole line as it was."
)


def metres(lon, lat):
    return lon * M_PER_DEG * M_SQUASH, lat * M_PER_DEG


def bearing(ax, ay, bx, by):
    """The heading of a segment in degrees, from 0 up to 360."""
    return math.degrees(math.atan2(by - ay, bx - ax)) % 360


def apart(a, b):
    """The angle between two headings as lines, from 0 to 90: which way along each does not matter."""
    d = abs(a - b) % 180
    return min(d, 180 - d)


def same_way(a, b):
    """Whether two headings point the same way, not opposite ways."""
    return abs((a - b + 180) % 360 - 180) < 90


def to_segment(px, py, ax, ay, bx, by):
    """The distance from a point to a segment."""
    dx, dy = bx - ax, by - ay
    span = dx * dx + dy * dy
    t = 0 if not span else max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / span))
    return math.hypot(px - ax - t * dx, py - ay - t * dy)


def table(name):
    with open(GTFS / f"{name}.txt", encoding="utf-8-sig", newline="") as f:
        yield from csv.DictReader(f)


def minutes(clock):
    h, m, _ = clock.split(":")
    return int(h) * 60 + int(m)


# ---------------------------------------------------------------- the old lines


class Piece:
    """A short piece of one street of an old line."""

    __slots__ = ("at", "bearing", "length", "x", "y")

    def __init__(self, x, y, bearing, length, at):
        self.x, self.y, self.bearing, self.length, self.at = x, y, bearing, length, at


def cut(points):
    """Cut a line, given in metres, into pieces about STEP long."""
    pieces, at = [], 0.0
    for (ax, ay), (bx, by) in itertools.pairwise(points):
        length = math.hypot(bx - ax, by - ay)
        if not length:
            continue
        n = max(1, round(length / STEP))
        for i in range(n):
            t = (i + 0.5) / n
            pieces.append(
                Piece(ax + t * (bx - ax), ay + t * (by - ay), bearing(ax, ay, bx, by), length / n, at + t * length)
            )
        at += length
    return pieces


def old_lines():
    """Every old line: its id, source, route, name, kind and streets, each street cut into pieces."""
    lines, ids = [], set()
    for source, file in SOURCES.items():
        geometry = json.loads((NETWORK / file).read_text())
        found = {}
        for feature in geometry["features"]:
            if feature["geometry"]["type"] != "LineString":
                continue
            p = feature["properties"]
            line = found.setdefault(
                p["id"],
                {
                    "id": p["id"],
                    "source": source,
                    "route": p["route"],
                    "name": p["name"],
                    "kind": p["kind"],
                    "streets": [],
                },
            )
            points = [metres(lon, lat) for lon, lat in feature["geometry"]["coordinates"]]
            line["streets"].append({"street": p["street"], "points": points, "pieces": cut(points)})
        if ids & set(found):
            sys.exit(f"build: {file} repeats an id of another geometry file: {sorted(ids & set(found))}")
        ids |= set(found)
        lines += found.values()
    return lines


# ---------------------------------------------------------------- the buses


def bus_routes():
    """Every route in the feed with weekday trips: its name, its kind of service and the paths it uses."""
    weekdays = {row["service_id"]: sum(int(row[d]) for d in WEEKDAYS) / 5 for row in table("calendar")}
    weekend = {row["service_id"] for row in table("calendar") if row["saturday"] == "1" or row["sunday"] == "1"}
    starts = {}
    for row in table("stop_times"):
        t = minutes(row["departure_time"])
        if row["trip_id"] not in starts or t < starts[row["trip_id"]]:
            starts[row["trip_id"]] = t
    routes = {
        row["route_id"]: {
            "route": row["route_short_name"],
            "name": " ".join(row["route_long_name"].split()),
            "trips": 0.0,
            "midday": 0.0,
            "night": 0.0,
            "weekend": False,
            "paths": Counter(),
        }
        for row in table("routes")
    }
    for trip in table("trips"):
        route, service = routes[trip["route_id"]], trip["service_id"]
        share = weekdays.get(service, 0)
        start = starts[trip["trip_id"]] % 1440
        route["trips"] += share
        route["midday"] += share * (MIDDAY[0] <= start < MIDDAY[1])
        route["night"] += share * (start < NIGHT_ENDS)
        route["weekend"] |= service in weekend
        # A weekend trip counts toward its path as much as a trip that runs one weekday.
        route["paths"][trip["shape_id"]] += share or 0.2
    for route in routes.values():
        number = route["route"]
        if route["midday"] >= ALL_DAY_TRIPS:
            route["service"] = "all-day"
        elif route["night"] > route["trips"] / 2:
            route["service"] = "overnight"
        elif number.isdigit() and int(number) in SCHOOL:
            route["service"] = "school"
        else:
            route["service"] = "rush-hour"
        route["transbay"] = "Transbay" in route["name"]
        busiest = max(route["paths"].values(), default=0)
        route["paths"] = sorted(s for s, n in route["paths"].items() if n >= RARE * busiest)
    return {r["route"]: r for r in routes.values() if r["paths"]}


def paths(wanted):
    """The points of each path in the feed that some route uses, in metres."""
    rows = defaultdict(list)
    for row in table("shapes"):
        if row["shape_id"] in wanted:
            rows[row["shape_id"]].append(
                (int(row["shape_pt_sequence"]), float(row["shape_pt_lon"]), float(row["shape_pt_lat"]))
            )
    return {shape: [metres(lon, lat) for _, lon, lat in sorted(points)] for shape, points in rows.items()}


class Grid:
    """Things filed by the square of ground they lie in, to find the ones near a point quickly."""

    def __init__(self, size):
        self.size, self.cells = size, defaultdict(list)

    def cell(self, x, y):
        return int(x // self.size), int(y // self.size)

    def add_segment(self, ax, ay, bx, by, thing):
        (i0, j0), (i1, j1) = self.cell(min(ax, bx), min(ay, by)), self.cell(max(ax, bx), max(ay, by))
        for i in range(i0, i1 + 1):
            for j in range(j0, j1 + 1):
                self.cells[i, j].append(thing)

    def add_point(self, x, y, thing):
        self.cells[self.cell(x, y)].append(thing)

    def near(self, x, y):
        i, j = self.cell(x, y)
        for di in (-1, 0, 1):
            for dj in (-1, 0, 1):
                yield from self.cells.get((i + di, j + dj), ())


def follow(lines, routes, shapes):
    """For each street of each line, set 'followed': for each bus route, which pieces it runs along.

    A piece gets 0 if the route does not follow it, 1 if it follows it only the way the line is drawn,
    2 if only the other way, and 3 if both ways.
    """
    grid = Grid(max(NEAR, 50))
    for number, route in routes.items():
        for shape in route["paths"]:
            points = shapes[shape]
            for (ax, ay), (bx, by) in itertools.pairwise(points):
                if (ax, ay) != (bx, by):
                    grid.add_segment(ax, ay, bx, by, (number, ax, ay, bx, by, bearing(ax, ay, bx, by)))
    for line in lines:
        for street in line["streets"]:
            # The lambda is only called within this pass of the loop, so it reads this street.
            followed = defaultdict(lambda: [0] * len(street["pieces"]))  # noqa: B023
            for i, piece in enumerate(street["pieces"]):
                for number, ax, ay, bx, by, way in grid.near(piece.x, piece.y):
                    side = 1 if same_way(way, piece.bearing) else 2
                    if (
                        not followed[number][i] & side
                        and apart(way, piece.bearing) <= TURN
                        and to_segment(piece.x, piece.y, ax, ay, bx, by) <= NEAR
                    ):
                        followed[number][i] |= side
            street["followed"] = dict(followed)


def stretches(line, number):
    """The stretches of a line that one bus route follows, as (street index, first piece, last piece)."""
    found = []
    for s, street in enumerate(line["streets"]):
        flags, pieces = list(street["followed"].get(number, ())), street["pieces"]
        # Close short breaks.
        i = 0
        while i < len(flags):
            if flags[i]:
                i += 1
                continue
            j = i
            while j < len(flags) and not flags[j]:
                j += 1
            if 0 < i and j < len(flags) and sum(p.length for p in pieces[i:j]) <= BREAK:
                flags[i:j] = [flags[i - 1] | flags[j]] * (j - i)
            i = j
        i = 0
        while i < len(flags):
            if not flags[i]:
                i += 1
                continue
            j = i
            while j + 1 < len(flags) and flags[j + 1]:
                j += 1
            found.append((s, i, j))
            i = j + 1

    # Stretches that meet, as at a corner of the line, stand or fall together.
    def ends(stretch):
        s, i, j = stretch
        pieces = line["streets"][s]["pieces"]
        return (pieces[i].x, pieces[i].y), (pieces[j].x, pieces[j].y)

    def length(stretch):
        s, i, j = stretch
        return sum(p.length for p in line["streets"][s]["pieces"][i : j + 1])

    group = list(range(len(found)))

    def top(k):
        while group[k] != k:
            k = group[k]
        return k

    for a in range(len(found)):
        for b in range(a + 1, len(found)):
            if found[a][0] != found[b][0] and any(
                math.dist(p, q) <= MEET + STEP for p in ends(found[a]) for q in ends(found[b])
            ):
                group[top(a)] = top(b)
    total = Counter()
    for k, stretch in enumerate(found):
        total[top(k)] += length(stretch)
    return [stretch for k, stretch in enumerate(found) if total[top(k)] >= SHORTEST]


# ---------------------------------------------------------------- cross streets


def read_dbf(path):
    """Yield each row of a dBase table as a dict of strings."""
    with open(path, "rb") as f:
        count, head_len, rec_len = struct.unpack("<xxxxIHH", f.read(32)[:12])
        fields = []
        while True:
            d = f.read(32)
            if d[0] == 0x0D:
                break
            fields.append((d[:11].split(b"\0")[0].decode(), d[16]))
        f.seek(head_len)
        for _ in range(count):
            rec = f.read(rec_len)
            pos, row = 1, {}
            for name, size in fields:
                row[name] = rec[pos : pos + size].decode("latin-1").strip()
                pos += size
            yield row


def read_shp(path):
    """Yield each shape as a list of parts, each part a list of (lon, lat)."""
    data = Path(path).read_bytes()
    pos = 100
    while pos < len(data):
        (length,) = struct.unpack(">I", data[pos + 4 : pos + 8])
        rec = data[pos + 8 : pos + 8 + 2 * length]
        pos += 8 + 2 * length
        if struct.unpack("<i", rec[:4])[0] == 0:
            yield []
            continue
        nparts, npoints = struct.unpack("<ii", rec[36:44])
        starts = list(struct.unpack(f"<{nparts}i", rec[44 : 44 + 4 * nparts])) + [npoints]
        base = 44 + 4 * nparts
        pts = struct.unpack(f"<{2 * npoints}d", rec[base : base + 16 * npoints])
        yield [[(pts[2 * i], pts[2 * i + 1]) for i in range(starts[p], starts[p + 1])] for p in range(nparts)]


def census_streets(lines):
    """Every named street near the old lines, from the Census files, as (name, points in metres)."""
    xs = [x for line in lines for street in line["streets"] for x, _ in street["points"]]
    ys = [y for line in lines for street in line["streets"] for _, y in street["points"]]
    west, east, south, north = min(xs) - 500, max(xs) + 500, min(ys) - 500, max(ys) + 500
    streets, seen = [], set()
    for folder in sorted(CACHE.glob("tl_*_edges")):
        stem = folder / folder.name
        for row, parts in zip(read_dbf(f"{stem}.dbf"), read_shp(f"{stem}.shp")):
            if (
                row["ROADFLG"] != "Y"
                or not row["FULLNAME"]
                or row["MTFCC"] not in STREET_KINDS
                or row["TLID"] in seen
                or not parts
            ):
                continue
            points = [metres(lon, lat) for lon, lat in parts[0]]
            if any(west <= x <= east and south <= y <= north for x, y in points):
                seen.add(row["TLID"])
                streets.append((row["FULLNAME"], points))
    return streets


def crossings(lines, streets):
    """For each street of each line, set 'crossings': (how far along, the cross street's name), in order."""
    grid = Grid(50)
    ends = defaultdict(list)
    for name, points in streets:
        ends[name] += [points[0], points[-1]]
    for name, points in streets:
        # A street's two ends are its junctions. File each with the way the street leaves it.
        grid.add_point(*points[0], (points[0], name, bearing(*points[0], *points[1])))
        grid.add_point(*points[-1], (points[-1], name, bearing(*points[-2], *points[-1])))
    for line in lines:
        for street in line["streets"]:
            best = {}
            for piece in street["pieces"]:
                for (x, y), name, way in grid.near(piece.x, piece.y):
                    d = math.hypot(x - piece.x, y - piece.y)
                    # A street leaving at an angle is a cross street. One carrying straight on is this
                    # street itself, under this name or another.
                    crosses = d <= AT_LINE and name != street["street"] and apart(way, piece.bearing) > TURN
                    if crosses and ((x, y, name) not in best or d < best[x, y, name][0]):
                        best[x, y, name] = (d, piece.at)
            found = sorted((at, whole(name, (x, y), ends)) for (x, y, name), (_, at) in best.items())
            street["crossings"] = [(at, name) for at, name in found if name != street["street"]]


def whole(name, point, ends):
    """A street's whole name, where the Census files a stretch without its last word, as "20th" for "20th St".

    Of the streets whose name is this one and one word more, take the one with a junction nearest the point,
    if it is within SAME_STREET metres.
    """
    near = [
        (min(math.dist(point, end) for end in ends[longer]), longer)
        for longer in ends
        if longer.rsplit(" ", 1)[0] == name and longer != name
    ]
    return min(near)[1] if near and min(near)[0] <= SAME_STREET else name


def cross_street(street, at):
    """The cross street nearest a point along a street of a line, or None if none is near."""
    near = [(abs(a - at), name) for a, name in street["crossings"] if abs(a - at) <= CROSS_WITHIN]
    return min(near)[1] if near else None


# ---------------------------------------------------------------- the result


def result(lines, routes):
    out = []
    order = {"all-day": 0, "rush-hour": 1, "school": 2, "overnight": 3}
    for line in lines:
        length = sum(p.length for street in line["streets"] for p in street["pieces"])
        buses = []
        covered = {kind: set() for kind in ("any", "all-day")}
        for number in sorted({n for street in line["streets"] for n in street["followed"]}):
            found = stretches(line, number)
            if not found:
                continue
            shared = []
            for s, i, j in found:
                street = line["streets"][s]
                pieces = street["pieces"][i : j + 1]
                run = sum(p.length for p in pieces)
                both = sum(p.length for p, ways in zip(pieces, street["followed"][number][i : j + 1]) if ways == 3)
                shared.append(
                    {
                        "street": street["street"],
                        "from": cross_street(street, pieces[0].at),
                        "to": cross_street(street, pieces[-1].at),
                        "metres": round(run),
                        "ways": "both" if both >= BOTH_WAYS * run else "one",
                    }
                )
                for kind in ("any", routes[number]["service"]):
                    if kind in covered:
                        covered[kind].update((s, k) for k in range(i, j + 1))
            run = sum(p.length for s, i, j in found for p in line["streets"][s]["pieces"][i : j + 1])
            buses.append(
                {
                    "route": number,
                    "service": routes[number]["service"],
                    "share": round(run / length, 3),
                    "metres": round(run),
                    "stretches": shared,
                }
            )
        buses.sort(key=lambda b: (order[b["service"]], -b["metres"], b["route"]))
        out.append(
            {
                "id": line["id"],
                "source": line["source"],
                "route": line["route"],
                "name": line["name"],
                "kind": line["kind"],
                "metres": round(length),
                "covered": {
                    kind: round(sum(line["streets"][s]["pieces"][k].length for s, k in pieces) / length, 3)
                    for kind, pieces in covered.items()
                },
                "buses": buses,
            }
        )
    return out


def write(lines, routes):
    info = next(table("feed_info"))
    fetched = json.loads((CACHE / "gtfs.json").read_text())
    used = {bus["route"] for line in lines for bus in line["buses"]}
    doc_head = {
        "about": ABOUT,
        "feed": {
            "publisher": "AC Transit (Alameda-Contra Costa Transit District)",
            "what": "General Transit Feed Specification (GTFS) schedule feed",
            "page": fetched["page"],
            "terms": fetched["terms"],
            "license": "AC Transit's Data Terms and Conditions of Use grant the right to use, reproduce and "
            "redistribute the data. The page ends with a Creative Commons Attribution 3.0 Unported notice.",
            "credit": "Bus route data: AC Transit.",
            "disclaimer": "AC Transit provides its data as is, with no warranty, is not responsible for its "
            "accuracy, and is not liable for any use of it.",
            "version": info["feed_version"],
            "valid from": f"{info['feed_start_date'][:4]}-{info['feed_start_date'][4:6]}-{info['feed_start_date'][6:]}",
            "valid to": f"{info['feed_end_date'][:4]}-{info['feed_end_date'][4:6]}-{info['feed_end_date'][6:]}",
            "file dated": fetched["file dated"],
            "fetched": fetched["fetched"],
        },
        "thresholds": {
            "near, metres": NEAR,
            "turn, degrees": TURN,
            "break closed, metres": BREAK,
            "shortest stretch, metres": SHORTEST,
            "both ways, share of stretch": BOTH_WAYS,
            "all-day, midday weekday trips": ALL_DAY_TRIPS,
        },
        "bus routes": {
            n: {
                "name": routes[n]["name"],
                "service": routes[n]["service"],
                "transbay": routes[n]["transbay"],
                "weekday trips": round(routes[n]["trips"]),
                "weekends": routes[n]["weekend"],
            }
            for n in sorted(used)
        },
    }
    # One old line to a row, so a change to one line shows as a small diff.
    text = json.dumps(doc_head, indent=1, ensure_ascii=False)[:-2] + ',\n "lines": [\n'
    text += ",\n".join("  " + json.dumps(line, ensure_ascii=False) for line in lines) + "\n ]\n}\n"
    OUT.write_text(text)


# ---------------------------------------------------------------- pictures to check by eye

COLORS = ["#C4572A", "#1F5A5E", "#7A3E9D", "#2F7D32", "#B8860B", "#C2185B", "#1565C0", "#5D4037"]


def draw(line, entry, routes, shapes, streets):
    """Draw one old line with every bus path near it: matched routes in color, the rest in grey."""
    xs = [x for street in line["streets"] for x, _ in street["points"]]
    ys = [y for street in line["streets"] for _, y in street["points"]]
    pad = 350
    west, east, south, north = min(xs) - pad, max(xs) + pad, min(ys) - pad, max(ys) + pad
    scale = 1500 / max(east - west, north - south)
    w, h = (east - west) * scale, (north - south) * scale

    def path(points):
        return "M" + " L".join(f"{(x - west) * scale:.1f} {(north - y) * scale:.1f}" for x, y in points)

    def inside(points):
        return any(west <= x <= east and south <= y <= north for x, y in points)

    matched = [bus["route"] for bus in entry["buses"]]
    color = {n: COLORS[i % len(COLORS)] for i, n in enumerate(matched)}
    out = [
        (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.0f} {h + 22 * (len(matched) + 2):.0f}" '
            f'font-family="Helvetica, Arial, sans-serif" font-size="15">'
        ),
        '<rect width="100%" height="100%" fill="#fff"/>',
        f'<clipPath id="map"><rect width="{w:.0f}" height="{h:.0f}"/></clipPath>',
        '<g clip-path="url(#map)">',
    ]
    for name, points in streets:
        if inside(points):
            out.append(f'<path d="{path(points)}" fill="none" stroke="#e3e3e3" stroke-width="1"/>')
    for street in line["streets"]:
        out.append(
            f'<path d="{path(street["points"])}" fill="none" stroke="#f3d34a" stroke-width="16" '
            f'stroke-linecap="round" opacity="0.75"/>'
        )
    for number, route in routes.items():
        for shape in route["paths"]:
            if inside(shapes[shape]):
                if number in color:
                    side = (matched.index(number) % 5 - 2) * 2.2
                    out.append(
                        f'<path d="{path(shapes[shape])}" fill="none" stroke="{color[number]}" '
                        f'stroke-width="2" opacity="0.85" transform="translate({side:.1f} {side:.1f})"/>'
                    )
                else:
                    out.append(
                        f'<path d="{path(shapes[shape])}" fill="none" stroke="#8fa3b5" '
                        f'stroke-width="1.2" stroke-dasharray="5 4"/>'
                    )
    # The matched stretches, in black, down the middle of the old line.
    for bus in entry["buses"]:
        for s, i, j in stretches(line, bus["route"]):
            pieces = line["streets"][s]["pieces"][i : j + 1]
            out.append(f'<path d="{path([(p.x, p.y) for p in pieces])}" fill="none" stroke="#000" stroke-width="1"/>')
    for street in line["streets"]:
        x, y = street["points"][len(street["points"]) // 2]
        out.append(
            f'<text x="{(x - west) * scale + 12:.0f}" y="{(north - y) * scale:.0f}" fill="#555">{street["street"]}</text>'
        )
    out.append("</g>")
    y = h + 22
    out.append(
        f'<text x="8" y="{y:.0f}" font-weight="bold">{line["source"]} {line["route"]}: {escape(line["name"])} '
        f"({entry['metres']} m). Yellow: the old line. Black: matched stretches. Grey dashes: other buses.</text>"
    )
    for bus in entry["buses"]:
        y += 22
        out.append(
            f'<text x="8" y="{y:.0f}" fill="{color[bus["route"]]}">{bus["route"]} {escape(routes[bus["route"]]["name"])}: '
            f"{bus['service']}, {bus['share']:.0%}</text>"
        )
    out.append("</svg>")
    return "\n".join(out)


def main():
    if not (GTFS / "shapes.txt").exists():
        sys.exit("build: no feed in .cache/. Run fetch.py first.")
    lines = old_lines()
    routes = bus_routes()
    shapes = paths({shape for route in routes.values() for shape in route["paths"]})
    follow(lines, routes, shapes)
    streets = census_streets(lines)
    crossings(lines, streets)
    entries = result(lines, routes)
    write(entries, routes)
    most = sum(1 for e in entries if e["covered"]["all-day"] > 0.5)
    none = sum(1 for e in entries if not e["buses"])
    print(f"{len(entries)} old lines: {most} with all-day buses along most of their length, {none} with no bus")
    if "--check" in sys.argv:
        (CACHE / "check").mkdir(exist_ok=True)
        for k, wanted in enumerate(CHECK):
            line, entry = next((l, e) for l, e in zip(lines, entries) if l["id"] == wanted)
            file = CACHE / "check" / f"{k + 1}-{wanted}.svg"
            file.write_text(draw(line, entry, routes, shapes, streets))
            print("drew", file.relative_to(HERE))


if __name__ == "__main__":
    main()
