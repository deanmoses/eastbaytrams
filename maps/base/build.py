"""Build a faint base map of today's East Bay: its streets and a few landmarks.

    python3 build.py

Writes data/streets.json and data/landmarks.json, for the website's map to draw under the historic tram
lines. To check them by eye, look at /dev/base-map on the site's dev server.

The streets are the US Census Bureau's TIGER/Line roads of Alameda and Contra Costa counties and of
the two counties whose shore the frame takes in. The Census classes freeways and state highways but
not the other main streets, so base.json lists those by name, by hand. The landmarks are the
Census's own landmark files, picked by name in base.json, and places worked out from its streets, paths,
rails and water. A few parks the Census lacks come from the US Geological Survey's inventory of protected areas,
and so does the open land: every large piece of it, as green with no name. The wild land that no one protects is green
too, from the Survey's grid of land cover.
CLAUDE.md says how to choose a street or a landmark, and which oddities of the result are meant.

Standard library only. Downloads are kept in .cache/, which git ignores. TIGER/Line files are a work
of the US government and are in the public domain, and the Survey releases its inventory as public domain. Its land
cover is a work of the US government too.
"""

import hashlib
import itertools
import json
import math
import struct
import urllib.parse
import urllib.request
import zipfile
from collections import defaultdict
from itertools import pairwise
from pathlib import Path

HERE = Path(__file__).parent
CACHE = HERE / ".cache"
DATA = HERE / "data"
YEAR = 2024  # the year maps/network/fetch.py uses too, so that a historic line lies on the street under it
URL = "https://www2.census.gov/geo/tiger/TIGER{year}/{kind}/tl_{year}_{area}_{name}.zip"
STATE = "06"  # California, whose landmarks the Census files as one layer
# Alameda, Contra Costa, and the two across the bay that the frame's west edge takes in: San Francisco and San Mateo.
COUNTIES = ["06001", "06013", "06075", "06081"]

# The fee lands of the US Geological Survey's Protected Areas Database of the United States, version 4.1.
PADUS = "https://edits.nationalmap.gov/arcgis/rest/services/PAD-US/PAD_US_4_1/MapServer/0/query"

# The Survey's National Land Cover Database of 2021: what covers each 30 m of ground.
NLCD = "https://www.mrlc.gov/geoserver/mrlc_download/NLCD_2021_Land_Cover_L48/wcs"
# Its classes that are wild land: the three of forest, scrub and grassland. Marsh is left out, since it is no hill, and
# so is its "developed, open space", which is lawns, golf courses and the gardens of large lots.
WILD = (41, 42, 43, 52, 71)

# What is written by hand: the two frames, which streets are major and which landmarks are kept.
SPEC = json.loads((HERE / "base.json").read_text())
# West, south, east, north. The frame of the network map: nothing outside it is kept.
FRAME = tuple(SPEC["frame"])
# Berkeley, Emeryville and Oakland, the part the website shows closest. Sizes are reported for it too.
CLOSE = tuple(SPEC["close"])

# The Census's kinds of road that are kept: primary roads, secondary roads, and local streets.
PRIMARY, SECONDARY, LOCAL = "S1100", "S1200", "S1400"
# Its walkways and bike paths are no streets of the base map, but a landmark may be drawn along one.
PATHS = ("S1710", "S1820")
CLASSES = ["freeway", "major", "minor"]
# A line is thinned until no point is more than this many metres off it. The Census's lines are themselves good to about
# 10 m. Thinning more saves little, because a street of the grid is already two points: 20 m takes off about an eighth.
THIN = 10
# A minor street shorter than this many metres, after its pieces are joined, is left out. That drops courts
# and stubs and keeps the grid, though it leaves holes in the hills. It is what holds the file's size down: in the
# close frame, 150 m makes it about a third larger and 60 m over a half.
SHORTEST_MINOR = 300
# A landmark worked out from two streets has to fall within this many metres of where base.json says to look.
NEAR = 150
# A piece of open land smaller than this many square metres, 10 hectares, is left out. The hills' parks and watershed
# are far larger. Smaller ones are the neighborhood parks, which base.json picks by name.
SMALLEST_OPEN = 100_000
# Beside the bay a piece of open land is kept from 2 hectares up, and "beside" is within this many metres of its water.
# The shore's parks are small and strung out, and together they are the green edge a reader knows the bay by.
SMALLEST_SHORE = 20_000
SHORE = 400
# The Census's kinds of water that are the bay and its harbors, and of landmark that is a golf course.
BAY = "H2051"
GOLF = "K2561"
# Open land is thinned to this many metres, more than a street is: its edge is a hillside, which no reader checks
# against a street, and its outlines are a large part of landmarks.json.
THIN_OPEN = 20
# The Survey's server gives this many areas to a query, so the open land is asked for in pages.
PAGE = 500
# The land cover is blurred over about this many metres, and ground is green where at least this share of what is
# around it is wild. That rounds the grid's edge into a hillside's, drops a lone wooded lot and fills a lone clearing.
# A larger share keeps the green off the wooded streets at the edge of the hills, and leaves more hillside plain.
SMOOTH = 80
WILD_SHARE = 0.5
# A gap in the wild land smaller than this many square metres, 5 hectares, is filled in: a few houses up a canyon.
SMALLEST_GAP = 50_000
# The land cover is read this far beyond the frame, in degrees, so that the blur at the frame's edge has ground to read.
BEYOND = 0.01

EARTH = 6371008.8
MY = EARTH * math.radians(1)  # metres to a degree of latitude
MX = MY * math.cos(math.radians((FRAME[1] + FRAME[3]) / 2))


# ---------------------------------------------------------------- reading the Census files


def read_dbf(data):
    """Yield each row of a dBase table as a dict of strings."""
    count, head_len, rec_len = struct.unpack("<xxxxIHH", data[:12])
    fields, pos = [], 32
    while data[pos] != 0x0D:
        fields.append((data[pos : pos + 11].split(b"\0")[0].decode(), data[pos + 16]))
        pos += 32
    for i in range(count):
        rec = data[head_len + i * rec_len : head_len + (i + 1) * rec_len]
        at, row = 1, {}
        for name, size in fields:
            row[name] = rec[at : at + size].decode("latin-1").strip("\0 ")
            at += size
        yield row


def read_shp(data):
    """Yield each shape as a list of parts, each part a list of (lon, lat). A point is one part of one point."""
    pos = 100
    while pos < len(data):
        (length,) = struct.unpack(">I", data[pos + 4 : pos + 8])
        rec = data[pos + 8 : pos + 8 + 2 * length]
        pos += 8 + 2 * length
        kind = struct.unpack("<i", rec[:4])[0]
        if kind == 0:
            yield []
        elif kind == 1:
            yield [[struct.unpack("<dd", rec[4:20])]]
        else:
            nparts, npoints = struct.unpack("<ii", rec[36:44])
            starts = list(struct.unpack(f"<{nparts}i", rec[44 : 44 + 4 * nparts])) + [npoints]
            base = 44 + 4 * nparts
            pts = struct.unpack(f"<{2 * npoints}d", rec[base : base + 16 * npoints])
            yield [[(pts[2 * i], pts[2 * i + 1]) for i in range(starts[p], starts[p + 1])] for p in range(nparts)]


def layer(kind, area, name):
    """Every row of one TIGER layer with its shape, downloaded if it is not cached."""
    stem = f"tl_{YEAR}_{area}_{name}"
    path = CACHE / f"{stem}.zip"
    if not path.exists():
        CACHE.mkdir(exist_ok=True)
        url = URL.format(year=YEAR, kind=kind, area=area, name=name)
        print("fetching", url)
        request = urllib.request.Request(url, headers={"User-Agent": "base-map-build"})
        with urllib.request.urlopen(request) as response:
            path.write_bytes(response.read())
    with zipfile.ZipFile(path) as z:
        return list(zip(read_dbf(z.read(f"{stem}.dbf")), read_shp(z.read(f"{stem}.shp"))))


def survey(where, **more):
    """The Survey's protected areas in the frame that a condition picks, as GeoJSON features."""
    query = {
        "where": where,
        "geometry": ",".join(str(v) for v in FRAME),
        "geometryType": "esriGeometryEnvelope",
        "inSR": "4326",
        "spatialRel": "esriSpatialRelIntersects",
        "outFields": "Unit_Nm,Loc_Mang",
        "outSR": "4326",
        "f": "geojson",
        **more,
    }
    url = PADUS + "?" + urllib.parse.urlencode(query)
    path = CACHE / f"padus_{hashlib.sha256(url.encode()).hexdigest()[:16]}.json"
    if not path.exists():
        CACHE.mkdir(exist_ok=True)
        print("fetching", url)
        request = urllib.request.Request(url, headers={"User-Agent": "base-map-build"})
        with urllib.request.urlopen(request) as response:
            path.write_bytes(response.read())
    found = json.loads(path.read_text())
    # A page that is full says more follow, which is no fault.
    if "features" not in found or (found.get("exceededTransferLimit") and "resultOffset" not in more):
        path.unlink()
        raise SystemExit(f"the Survey's server did not answer in full: {str(found)[:200]}")
    return found["features"]


def outlines(feature):
    """The outer ring of each piece of a protected area. A hole, such as a house lot inside a park, is filled in."""
    shape = feature["geometry"]
    polygons = shape["coordinates"] if shape["type"] == "MultiPolygon" else [shape["coordinates"]]
    return [[tuple(p) for p in polygon[0]] for polygon in polygons]


def protected(names):
    """The protected areas in the frame that the Survey files under each of some names: (manager, outer ring)."""
    rings = defaultdict(list)
    listed = ",".join("'{}'".format(n.replace("'", "''")) for n in sorted(names))
    for feature in survey(f"Unit_Nm IN ({listed})"):
        who = feature["properties"]["Loc_Mang"]
        rings[feature["properties"]["Unit_Nm"]] += [(who, ring) for ring in outlines(feature)]
    return rings


def open_land():
    """The outline of every large piece of protected land that the frame shows any of, the largest first."""
    rings, at = [], 0
    while True:
        page = survey("1=1", orderByFields="OBJECTID", resultOffset=at, resultRecordCount=PAGE)
        rings += [ring for feature in page for ring in outlines(feature)]
        if len(page) < PAGE:
            break
        at += PAGE
    beside = by_the_bay()
    large = [
        ring
        for ring in rings
        if touches(ring, FRAME)
        and (area(ring) >= SMALLEST_OPEN or (area(ring) >= SMALLEST_SHORE and any(beside(p) for p in ring)))
    ]
    return sorted(large, key=lambda ring: (-area(ring), ring))


def by_the_bay():
    """A test of whether a point is beside the bay: within SHORE metres, roughly, of the edge of its water."""

    def square(p):
        x, y = metres(p)
        return int(x // SHORE), int(y // SHORE)

    shore = set()
    for county in COUNTIES:
        for row, parts in layer("AREAWATER", county, "areawater"):
            if row["MTFCC"] != BAY:
                continue
            for part in parts:
                for a, b in pairwise(part):
                    steps = int(distance(a, b) // SHORE) + 1
                    for i in range(steps + 1):
                        shore.add(square((a[0] + (b[0] - a[0]) * i / steps, a[1] + (b[1] - a[1]) * i / steps)))

    def beside(p):
        x, y = square(p)
        return any((x + dx, y + dy) in shore for dx in (-1, 0, 1) for dy in (-1, 0, 1))

    return beside


def golf_courses(areas):
    """The outline of every golf course of the Census's that is large enough for open land, the largest first."""
    rings = [max(parts, key=area) for row, parts in areas if row["MTFCC"] == GOLF]
    return sorted((ring for ring in rings if area(ring) >= SMALLEST_OPEN), key=lambda ring: (-area(ring), ring))


def land_cover():
    """The Survey's grid of land cover over the frame: its rows from the north, each a class to a cell, with the
    longitude and latitude of its north-west corner and the size of a cell in degrees.

    The server answers with a wider box than it is asked for, so the grid's place is read from the file and never
    taken from the request.
    """
    box = (FRAME[0] - BEYOND, FRAME[1] - BEYOND, FRAME[2] + BEYOND, FRAME[3] + BEYOND)
    query = {
        "service": "WCS",
        "version": "1.0.0",
        "request": "GetCoverage",
        "coverage": "NLCD_2021_Land_Cover_L48",
        "crs": "EPSG:4326",
        "bbox": ",".join(str(v) for v in box),
        # About 30 m to a cell, over the wider box the server answers with.
        "width": 1800,
        "height": 1650,
        "format": "GeoTIFF",
        "interpolation": "nearest neighbor",
    }
    url = NLCD + "?" + urllib.parse.urlencode(query)
    path = CACHE / f"nlcd_{hashlib.sha256(url.encode()).hexdigest()[:16]}.tif"
    if not path.exists():
        CACHE.mkdir(exist_ok=True)
        print("fetching", url)
        request = urllib.request.Request(url, headers={"User-Agent": "base-map-build"})
        with urllib.request.urlopen(request) as response:
            path.write_bytes(response.read())
    data = path.read_bytes()
    if data[:2] not in (b"MM", b"II"):
        path.unlink()
        raise SystemExit(f"the Survey's server gave no land cover: {data[:200]!r}")
    rows, west, north, dx, dy = read_tiff(data)
    # Only the frame and the ground just beyond it.
    c0, c1 = max(0, int((box[0] - west) / dx)), min(len(rows[0]), int((box[2] - west) / dx) + 1)
    r0, r1 = max(0, int((box[3] - north) / dy)), min(len(rows), int((box[1] - north) / dy) + 1)
    return [row[c0:c1] for row in rows[r0:r1]], west + c0 * dx, north + r0 * dy, dx, dy


def read_tiff(data):
    """The rows of a TIFF of one byte to a cell, not compressed, and where it lies: west, north, and a cell's size in
    degrees, of which the height is negative since the rows run south."""
    order = ">" if data[:2] == b"MM" else "<"
    (at,) = struct.unpack(order + "I", data[4:8])
    (count,) = struct.unpack(order + "H", data[at : at + 2])
    sizes = {1: "B", 3: "H", 4: "I", 12: "d", 16: "Q"}
    tags = {}
    for i in range(count):
        entry = data[at + 2 + 12 * i : at + 14 + 12 * i]
        tag, kind, n = struct.unpack(order + "HHI", entry[:8])
        if kind not in sizes:
            continue
        form = order + str(n) + sizes[kind]
        if struct.calcsize(form) <= 4:
            tags[tag] = struct.unpack(form, entry[8 : 8 + struct.calcsize(form)])
        else:
            (where,) = struct.unpack(order + "I", entry[8:12])
            tags[tag] = struct.unpack(form, data[where : where + struct.calcsize(form)])
    wide, high = tags[256][0], tags[257][0]
    if tags[258] != (8,) or tags[259] != (1,) or 34264 not in tags:
        raise SystemExit("the land cover is not the plain TIFF this reads: one byte to a cell, not compressed")
    grid = [bytearray(wide) for _ in range(high)]
    if 324 in tags:  # in tiles
        tile_wide, tile_high = tags[322][0], tags[323][0]
        across = -(-wide // tile_wide)
        for i, where in enumerate(tags[324]):
            top, left = (i // across) * tile_high, (i % across) * tile_wide
            for r in range(min(tile_high, high - top)):
                n = min(tile_wide, wide - left)
                grid[top + r][left : left + n] = data[where + r * tile_wide : where + r * tile_wide + n]
    else:  # in strips
        per = tags[278][0]
        for i, where in enumerate(tags[273]):
            for r in range(min(per, high - i * per)):
                grid[i * per + r][:] = data[where + r * wide : where + (r + 1) * wide]
    matrix = tags[34264]
    return grid, matrix[3], matrix[7], matrix[0], matrix[5]


def blurred(rows, sigma):
    """Rows of numbers blurred along each row, about as a Gaussian of that many cells would: three running means."""
    ideal = math.sqrt(12 * sigma * sigma / 3 + 1)
    low = int(ideal) - (int(ideal) % 2 == 0)
    lows = round((12 * sigma * sigma - 3 * low * low - 12 * low - 9) / (-4 * low - 4))
    for i in range(3):
        wide = low if i < lows else low + 2
        half, out = wide // 2, []
        for row in rows:
            sums = [0, *itertools.accumulate([row[0]] * half + list(row) + [row[-1]] * half)]
            out.append([(b - a) / wide for a, b in zip(sums, sums[wide:])])
        rows = out
    return rows


def pieces(cells, wide, corners):
    """The pieces a flat grid of true and false falls into: each true cell's piece, from 1, and each piece's size in
    cells. Cells that touch at a side are one piece, and with `corners` those that touch at a corner too."""
    label, sizes = [0] * len(cells), [0]
    for start, cell in enumerate(cells):
        if not cell or label[start]:
            continue
        sizes.append(0)
        label[start] = len(sizes) - 1
        stack = [start]
        while stack:
            at = stack.pop()
            sizes[-1] += 1
            col = at % wide
            near = [at - wide, at + wide] + ([at - 1] if col else []) + ([at + 1] if col < wide - 1 else [])
            if corners:
                near += [at - wide - 1, at + wide - 1] if col else []
                near += [at - wide + 1, at + wide + 1] if col < wide - 1 else []
            for to in near:
                if 0 <= to < len(cells) and cells[to] and not label[to]:
                    label[to] = len(sizes) - 1
                    stack.append(to)
    return label, sizes


def wild_land():
    """The wild land the frame shows that is 10 hectares or more in one piece, the largest first: each piece its
    outline and the outlines of the gaps in it, which are the towns and the valleys of houses that the wild land
    lies round. An outline runs counter-clockwise and a gap's clockwise, which is how a map knows not to fill a gap.
    """
    cover, west, north, dx, dy = land_cover()
    wide, high = len(cover[0]), len(cover)
    cell_x, cell_y = dx * MX, -dy * MY
    wild = bytes(1 if c in WILD else 0 for c in range(256))
    share = blurred([row.translate(wild) for row in cover], SMOOTH / cell_x)
    # And down each column: the grid is turned on its side, blurred along its rows and turned back.
    share = zip(*blurred(list(zip(*share)), SMOOTH / cell_y))
    green = [v > WILD_SHARE for row in share for v in row]
    # A piece too small goes, and then a gap too small is filled.
    label, sizes = pieces(green, wide, corners=False)
    green = [bool(at) and sizes[at] * cell_x * cell_y >= SMALLEST_OPEN for at in label]
    label, sizes = pieces([not g for g in green], wide, corners=True)
    green = [g or sizes[at] * cell_x * cell_y < SMALLEST_GAP for g, at in zip(green, label)]
    # Only what the frame shows: a piece that runs on beyond it is cut straight at its edge.
    for r in range(high):
        for c in range(wide):
            if not within((west + (c + 0.5) * dx, north + (r + 0.5) * dy), FRAME):
                green[r * wide + c] = False
    label, _ = pieces(green, wide, corners=False)

    # Each side of a green cell that faces a cell that is not, as a step between two corners of the grid with the
    # green on its left: from a corner, where the step goes and whose piece it is.
    steps = defaultdict(list)

    def is_green(r, c):
        return 0 <= r < high and 0 <= c < wide and green[r * wide + c]

    for r in range(high):
        for c in range(wide):
            if not green[r * wide + c]:
                continue
            piece = label[r * wide + c]
            if not is_green(r - 1, c):
                steps[(c + 1, r)].append(((c, r), piece))
            if not is_green(r, c - 1):
                steps[(c, r)].append(((c, r + 1), piece))
            if not is_green(r + 1, c):
                steps[(c, r + 1)].append(((c + 1, r + 1), piece))
            if not is_green(r, c + 1):
                steps[(c + 1, r + 1)].append(((c + 1, r), piece))
    found = defaultdict(lambda: {"ring": None, "holes": []})
    for start in sorted(steps):
        while steps[start]:
            to, piece = steps[start].pop()
            corners, at = [start], start
            while to != start:
                corners.append(to)
                ways = steps[to]
                # Where two green cells meet at a corner only, turn left: that keeps to the cell this outline is on.
                left = (to[0] + to[1] - at[1], to[1] - (to[0] - at[0]))
                turn = next((i for i, (way, _) in enumerate(ways) if way == left), 0)
                at, (to, _) = to, ways.pop(turn)
            # The outline goes by the middle of each step, so that the grid's stairs up a slope are one straight line.
            middles = [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) for a, b in pairwise([*corners, corners[0]])]
            ring = [(west + c * dx, north + r * dy) for c, r in middles]
            ring = rounded(thin([*ring, ring[0]], THIN_OPEN))
            if len(ring) < 4:
                continue
            signed = sum(a[0] * b[1] - b[0] * a[1] for a, b in pairwise(ring))
            if signed > 0:
                found[piece]["ring"] = ring
            else:
                found[piece]["holes"].append(ring)
    out = [piece for piece in found.values() if piece["ring"]]
    for piece in out:
        piece["holes"].sort(key=lambda ring: (-area(ring), ring))
    return sorted(out, key=lambda piece: (-area(piece["ring"]), piece["ring"]))


# ---------------------------------------------------------------- geometry


def metres(p):
    return (p[0] - FRAME[0]) * MX, (p[1] - FRAME[1]) * MY


def distance(a, b):
    (ax, ay), (bx, by) = metres(a), metres(b)
    return math.hypot(bx - ax, by - ay)


def length(points):
    return sum(distance(a, b) for a, b in pairwise(points))


def within(p, box):
    return box[0] <= p[0] <= box[2] and box[1] <= p[1] <= box[3]


def touches(points, box):
    xs, ys = [p[0] for p in points], [p[1] for p in points]
    return max(xs) >= box[0] and min(xs) <= box[2] and max(ys) >= box[1] and min(ys) <= box[3]


def clipped(points, box):
    """The stretches of a line that lie inside a box, each cut where it crosses the edge."""
    out, run = [], []
    for a, b in pairwise(points):
        t0, t1 = 0.0, 1.0
        dx, dy = b[0] - a[0], b[1] - a[1]
        for p, q in ((-dx, a[0] - box[0]), (dx, box[2] - a[0]), (-dy, a[1] - box[1]), (dy, box[3] - a[1])):
            if p == 0:
                if q < 0:
                    t0, t1 = 1.0, 0.0
            elif p < 0:
                t0 = max(t0, q / p)
            else:
                t1 = min(t1, q / p)
        if t0 > t1:
            if len(run) > 1:
                out.append(run)
            run = []
            continue
        start = a if t0 == 0 else (a[0] + t0 * dx, a[1] + t0 * dy)
        end = b if t1 == 1 else (a[0] + t1 * dx, a[1] + t1 * dy)
        if not run or run[-1] != start:
            if len(run) > 1:
                out.append(run)
            run = [start]
        run.append(end)
        if t1 < 1:
            out.append(run)
            run = []
    if len(run) > 1:
        out.append(run)
    return out


def thin(points, tolerance=None):
    """Douglas-Peucker, in metres: drop points that sit within the tolerance of the line through their neighbors."""
    tolerance = THIN if tolerance is None else tolerance
    pts = [metres(p) for p in points]
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        (ax, ay), (bx, by) = pts[a], pts[b]
        dx, dy = bx - ax, by - ay
        span = math.hypot(dx, dy)
        worst, at = 0, None
        for i in range(a + 1, b):
            if span:
                d = abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / span
            else:  # a closed ring starts and ends at one point
                d = math.hypot(pts[i][0] - ax, pts[i][1] - ay)
            if d > worst:
                worst, at = d, i
        if at is not None and worst > tolerance:
            keep[at] = True
            stack += [(a, at), (at, b)]
    return [p for p, k in zip(points, keep) if k]


def rounded(points):
    """Five decimal places, about a metre, with a point that rounds onto the one before it left out."""
    out = []
    for x, y in points:
        p = [round(x, 5), round(y, 5)]
        if not out or out[-1] != p:
            out.append(p)
    return out


def node(p):
    return round(p[0], 6), round(p[1], 6)


def area(ring):
    pts = [metres(p) for p in ring]
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1]))) / 2


def wound(ring):
    """A ring turned to run counter-clockwise. A map fills all its areas as one shape, and where two that run opposite
    ways overlap, as a park drawn by name and as open land, the fill would leave a hole."""
    signed = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1]))
    return ring if signed >= 0 else ring[::-1]


def holds(ring, p):
    inside = False
    for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1]):
        if (y1 > p[1]) != (y2 > p[1]) and p[0] < x1 + (p[1] - y1) * (x2 - x1) / (y2 - y1):
            inside = not inside
    return inside


def joined(pieces):
    """Join pieces that meet end to end into longer lines. Where several meet, the one that goes straightest on."""
    pieces = sorted(pieces, key=lambda p: (-length(p), p))
    ends = defaultdict(list)
    for i, p in enumerate(pieces):
        ends[node(p[0])].append(i)
        ends[node(p[-1])].append(i)
    used, out = [False] * len(pieces), []

    def bend(line, piece):
        """How far a piece turns off the end of a line, as the cosine: -1 is straight on."""
        (ax, ay), (bx, by), (cx, cy) = metres(line[-2]), metres(line[-1]), metres(piece[1])
        ux, uy, vx, vy = ax - bx, ay - by, cx - bx, cy - by
        return (ux * vx + uy * vy) / ((math.hypot(ux, uy) * math.hypot(vx, vy)) or 1)

    for i, first in enumerate(pieces):
        if used[i]:
            continue
        used[i] = True
        line = list(first)
        for _ in range(2):  # grow one end, then turn the line round and grow the other
            while True:
                nexts = []
                for j in ends[node(line[-1])]:
                    if not used[j]:
                        piece = pieces[j] if node(pieces[j][0]) == node(line[-1]) else pieces[j][::-1]
                        nexts.append((bend(line, piece), j, piece))
                if not nexts:
                    break
                _, j, piece = min(nexts)
                used[j] = True
                line += piece[1:]
            line.reverse()
        out.append(line)
    return out


# ---------------------------------------------------------------- streets


def plain(name):
    """A street's name without a compass letter before or after it: W Grand Ave and Harbour Way S."""
    words = name.split()
    if len(words) > 2 and words[0] in "NSEW":
        words = words[1:]
    if len(words) > 2 and words[-1] in "NSEW":
        words = words[:-1]
    return " ".join(words)


def tidy(name):
    """A highway's number as a local says it: the Census writes "I- 80" and "State Rte 13"."""
    if name.startswith("I- "):
        return "I-" + name[3:]
    for start in ("State Rte ", "US Hwy "):
        if name.startswith(start):
            return "Highway " + name[len(start) :]
    return name


def census_roads():
    """The roads worth keeping, each (kind, route type, name, points), with those drawn first that name a line best.

    With them, the named paths, each (name, points), for the landmarks.
    """
    roads, paths, seen = [], [], set()
    for county in COUNTIES:
        for row, parts in layer("ROADS", county, "roads"):
            if row["MTFCC"] in PATHS and row["FULLNAME"]:
                paths += [(row["FULLNAME"], part) for part in parts if len(part) >= 2 and touches(part, FRAME)]
            if row["MTFCC"] not in (PRIMARY, SECONDARY, LOCAL) or not row["FULLNAME"]:
                continue
            # A carpool lane is drawn as a road of its own beside the freeway's.
            if row["FULLNAME"].endswith(" Hov"):
                continue
            for part in parts:
                if len(part) >= 2 and touches(part, FRAME) and (row["LINEARID"], part[0]) not in seen:
                    seen.add((row["LINEARID"], part[0]))
                    roads.append((row["MTFCC"], row["RTTYP"], row["FULLNAME"], part))

    def order(road):
        kind, route, name, points = road
        if kind == PRIMARY:  # a freeway by its number: Interstate, US, state, and only then a name
            rank = "IUS".find(route) % 4
        else:  # a street by its own name, and by a highway number only if it has no other
            rank = 0 if route == "M" else 1
        # Of two names of its own the first in the alphabet wins, so Ralph Appezzato Memorial Parkway is W Atlantic Ave.
        return kind, rank, name, points

    return sorted(roads, key=order), paths


def streets(roads, spec):
    regions = spec["regions"]
    major = {}
    for entry in spec["major"]:
        if entry["name"] in major:
            raise SystemExit(f"base.json lists {entry['name']} as major twice")
        major[entry["name"]] = [regions[r] for r in entry.get("in", [])]
    # The Census files long stretches of a street without its last word, as "Telegraph" for "Telegraph Ave".
    short = defaultdict(list)
    for name in major:
        short[name.rsplit(" ", 1)[0]].append(name)
    found = set()

    def class_of(kind, name, points):
        """A stretch's class, and its name: a listed street filed without its last word gets the word back."""
        if kind == PRIMARY:
            return "freeway", tidy(name)
        bare = plain(name)
        if bare not in major and bare.split()[0] in "NSEW":  # W Grand, which is too short for plain() to trim
            bare = bare.split(" ", 1)[-1]
        for full in [bare] if bare in major else short.get(bare, []):
            if not major[full] or any(within(points[len(points) // 2], b) for b in major[full]):
                found.add(full)
                return "major", name if full == bare else f"{name} {full.rsplit(' ', 1)[1]}"
        return ("major" if kind == SECONDARY else "minor"), tidy(name)

    # The Census files a road once under each of its names, so a line comes several times: once as Interstate 580
    # and once as the Macarthur Freeway. Keep each stretch between two points once, under the first name it comes by.
    drawn, pieces = set(), defaultdict(list)
    for kind, _, name, points in roads:
        run = []
        for a, b in pairwise(points):
            key = frozenset((node(a), node(b)))
            if key in drawn:
                if len(run) > 1:
                    pieces[class_of(kind, name, run)].append(run)
                run = []
                continue
            drawn.add(key)
            run = run or [a]
            run.append(b)
        if len(run) > 1:
            pieces[class_of(kind, name, run)].append(run)

    for name in sorted(set(major) - found):
        print("base.json lists a major street the Census has none of:", repr(name))

    out, short = [], 0
    for (cls, name), runs in pieces.items():
        cut = [c for run in runs for c in clipped(run, FRAME)]
        for line in joined(cut):
            if cls == "minor" and length(line) < SHORTEST_MINOR:
                short += 1
                continue
            points = rounded(thin(line))
            if len(points) >= 2:
                out.append({"class": cls, "name": name, "points": points})
    out.sort(key=lambda s: (CLASSES.index(s["class"]), s["name"], s["points"]))
    return out, short


# ---------------------------------------------------------------- landmarks


def landmarks(roads, paths, spec):
    areas = [(row, parts) for row, parts in layer("AREALM", STATE, "arealm") if parts and touches(parts[0], FRAME)]
    points = [(row, parts) for row, parts in layer("POINTLM", STATE, "pointlm") if parts and within(parts[0][0], FRAME)]
    waters, rails = None, None  # read only if a landmark asks for them
    parks = protected({want["padus"] for want in spec["landmarks"] if "padus" in want})
    out = []
    for want in spec["landmarks"]:
        made = {"name": want["name"], "kind": want["kind"], "within": want["within"]}
        if want["kind"] == "area":
            # A campus or a park is filed as several pieces under one name, and a name can be several parks: take the
            # piece at the place given.
            if "ring" in want:
                # A place no source has the outline of, set by hand. Only its edge on the land need be right: the map
                # draws the water over it.
                rings = [[tuple(p) for p in want["ring"]]]
                rings[0].append(rings[0][0])
            elif "by" in want:
                # A city's park of a common name: the largest piece of those its manager has under the name.
                rings = [ring for who, ring in parks[want["padus"]] if who == want["by"]]
                rings = [max(rings, key=area)] if rings else []
            elif "padus" in want:
                rings = [ring for _, ring in parks[want["padus"]] if holds(ring, want["near"])]
            else:
                rings = [max(parts, key=area) for row, parts in areas if row["FULLNAME"] == want["census"]]
                rings = [r for r in rings if holds(r, want["near"])]
            if len(rings) != 1:
                raise SystemExit(f"{want['name']}: {len(rings)} areas of that name hold the place given")
            made["ring"] = rounded(thin(wound(rings[0])))
            made["source"] = "by-hand" if "ring" in want else "usgs-padus" if "padus" in want else "census-arealm"
        elif want["kind"] == "water":
            # A name only, set on the water the maps draw from their own files: the middle of the Census's outline.
            if waters is None:
                waters = [(row, parts) for c in COUNTIES for row, parts in layer("AREAWATER", c, "areawater") if parts]
            rings = [max(parts, key=area) for row, parts in waters if row["FULLNAME"] == want["census"]]
            rings = [r for r in rings if holds(r, want["near"])]
            if len(rings) != 1:
                raise SystemExit(f"{want['name']}: {len(rings)} Census waters of that name hold the place given")
            xs, ys = [p[0] for p in rings[0]], [p[1] for p in rings[0]]
            # A reservoir that winds up its valleys has land at its middle: base.json then says where the name goes.
            middle = tuple(want["label"]) if "label" in want else ((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2)
            if not holds(rings[0], middle):
                raise SystemExit(f"{want['name']}: the place for its name is not on the water: give it a label")
            made["at"] = rounded([middle])[0]
            made["source"] = "census-areawater"
        elif "census" in want:
            at = [parts[0][0] for row, parts in points if row["FULLNAME"] == want["census"]]
            if len(at) != 1:
                raise SystemExit(f"{want['name']}: the Census has {len(at)} points of that name in the frame")
            made["at"] = rounded(at)[0]
            made["source"] = "census-pointlm"
        elif want["kind"] == "point":
            # Where two streets meet: a point both have, and the nearest such to the place given.
            first, second = (
                {node(p) for _, _, name, pts in roads if name == street for p in pts} for street in want["where"]
            )
            meet = min(first & second, key=lambda p: distance(p, want["near"]), default=None)
            if meet is None or distance(meet, want["near"]) > NEAR:
                raise SystemExit(f"{want['name']}: {' and '.join(want['where'])} do not meet near the place given")
            made["at"] = rounded([meet])[0]
            made["source"] = "census-roads"
        else:
            # Stretches of a road, a path or a railway, each cut to a box: the longest line they join into. A freeway
            # is two roadways, so this is one of them.
            runs = []
            for run in want["runs"]:
                if "road" in run:
                    lines = [pts for _, _, name, pts in roads if name == run["road"]]
                elif "path" in run:
                    lines = [pts for name, pts in paths if name == run["path"]]
                else:
                    if rails is None:
                        rails = [
                            (row["FULLNAME"], part) for row, parts in layer("RAILS", "us", "rails") for part in parts
                        ]
                    lines = [pts for name, pts in rails if name == run["rail"] and touches(pts, FRAME)]
                cut = [c for pts in lines for c in clipped(pts, run["box"])]
                if not cut:
                    raise SystemExit(
                        f"{want['name']}: nothing named {run.get('road') or run.get('path') or run['rail']}"
                    )
                runs += cut
            made["points"] = rounded(thin(max(joined(runs), key=length)))
            made["source"] = want.get("source", "census-roads")
        for extra in ("label", "place", "lines", "as", "named"):  # how a map might letter the name, and draw a line
            if extra in want and not (extra == "label" and want["kind"] == "water"):
                made[extra] = want[extra]
        if "note" in want:
            made["note"] = want["note"]
        out.append(made)
    # The open land has no name and no level: it is the green that shows where the hills are, on a map of any scale.
    for ring in open_land():
        out.append({"kind": "green", "source": "usgs-padus", "ring": rounded(thin(wound(ring), THIN_OPEN))})
    for ring in golf_courses(areas):
        out.append({"kind": "green", "source": "census-arealm", "ring": rounded(thin(wound(ring), THIN_OPEN))})
    # And so is the wild land that no one protects: the slopes between the parks. A park lies over it, and over a gap
    # in it.
    for piece in wild_land():
        made = {"kind": "green", "source": "usgs-nlcd", "ring": piece["ring"]}
        out.append({**made, "holes": piece["holes"]} if piece["holes"] else made)
    return out


# ---------------------------------------------------------------- writing


def lines_of_json(items):
    """A JSON list with one item to a line, so a change to one street is a change to one line."""
    return "[\n" + ",\n".join(json.dumps(i, separators=(",", ":"), ensure_ascii=False) for i in items) + "\n]\n"


def inside(found, box):
    """The streets as they would be if cut to a box."""
    out = []
    for s in found:
        for run in clipped([tuple(p) for p in s["points"]], box):
            out.append({**s, "points": rounded(run)})
    return out


def report(found):
    print(f"{'':24}{'whole frame':>22}{'Berkeley and Oakland':>26}")
    for label, classes in [(c, [c]) for c in CLASSES] + [("all", CLASSES), ("freeway and major", CLASSES[:2])]:
        cells = []
        for box in (FRAME, CLOSE):
            some = [s for s in inside(found, box) if s["class"] in classes]
            points = sum(len(s["points"]) for s in some)
            cells.append(f"{len(some):6} lines {points:7} points {len(lines_of_json(some)) / 1000:7.0f} kB")
        print(f"{label:24}" + "   ".join(cells))


def main():
    spec = SPEC
    DATA.mkdir(exist_ok=True)
    roads, paths = census_roads()
    found, short = streets(roads, spec)
    marks = landmarks(roads, paths, spec)
    (DATA / "streets.json").write_text(lines_of_json(found))
    (DATA / "landmarks.json").write_text(lines_of_json(marks))
    green = [m for m in marks if m["kind"] == "green"]
    named = len(marks) - len(green)
    print(f"{len(found)} lines, {named} landmarks, {short} minor streets under {SHORTEST_MINOR} m left out")
    whole = len(lines_of_json(marks)) / 1000
    for source, what in (
        ("usgs-padus", "protected land"),
        ("census-arealm", "golf courses"),
        ("usgs-nlcd", "wild land"),
    ):
        some = [m for m in green if m["source"] == source]
        print(f"{len(some)} pieces of {what}, {len(lines_of_json(some)) / 1000:.0f} kB of landmarks.json's {whole:.0f}")
    report(found)


if __name__ == "__main__":
    main()
