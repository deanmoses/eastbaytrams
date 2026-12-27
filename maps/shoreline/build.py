"""Build the bay shore of the tram era from the government's own shoreline surveys.

    python build.py

For each shore in shores.json this writes data/water-<date>.json, data/shore-<date>.geojson and
two pictures, compare-<date>.svg and compare-<date>-berkeley-oakland.svg, which draw the old shore
over today's.

The source is the shoreline that the US Coast and Geodetic Survey mapped in the field, as lines
drawn off the survey sheets by the National Geodetic Survey. Lines do not say which side is water,
and they leave gaps. So the lines are drawn as walls on a grid of 5 m squares, and the water is
flooded in from points known to be water. Where no survey of the time reaches, today's shore from
the Census stands in. CLAUDE.md says how each step works and how far to trust it.

Needs the packages in requirements.txt. Downloads are kept in .cache/, which git ignores.
"""

import itertools
import json
import math
import struct
import sys
import urllib.request
import zipfile
from pathlib import Path

import numpy as np
import rasterio.features
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

HERE = Path(__file__).parent
CACHE = HERE / ".cache"
DATA = HERE / "data"
TODAY = HERE.parent / "network" / "data" / "water.json"
LOOK = "--look" in sys.argv  # when the water leaks, draw the flood in .cache/ and guess at the gap
SURVEY = "https://nsde.ngs.noaa.gov/downloads/{project}.zip"

# West, south, east, north: the same box as maps/network/fetch.py, so a file here can stand in for its water.json.
BOX = (-122.47, 37.60, -122.03, 37.99)
CELL = 5.0  # metres across one square of the grid
EARTH = 6371008.8
MID_LAT = (BOX[1] + BOX[3]) / 2
# Outlines are thinned until no point is more than this many degrees off. About 8 m, as in maps/network/fetch.py.
THIN = 0.00008
# Water smaller than this many square metres is left out, and so is an island smaller than the second number.
SMALLEST, SMALLEST_ISLAND = 60_000, 1_500
# A line that stops short of the next one is joined to it across a gap of up to this many metres.
BRIDGE = 60
# The flood cannot pass a gap in the shore narrower than twice this many metres. Nor can it enter a creek that narrow.
SEAL = 30
# Today's water that is never the bay: left out where today's shore stands in.
INLAND = ("Reservoir", "Lk Chabot", "Don Castro", "San Andreas", "Crk")


def disk(r):
    y, x = np.ogrid[-r : r + 1, -r : r + 1]
    return x * x + y * y <= r * r + 0.5


def fetch(url, path):
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        print("fetching", url)
        request = urllib.request.Request(url, headers={"User-Agent": "shoreline-build"})
        with urllib.request.urlopen(request) as response:
            path.write_bytes(response.read())
    return path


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
    """Yield each shape as a list of parts, each part a list of (lon, lat)."""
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


def survey(project):
    """Every line of one survey project: its points, what kind of line it is, its sheet and the sheet's date."""
    with zipfile.ZipFile(fetch(SURVEY.format(project=project), CACHE / "noaa" / f"{project}.zip")) as z:
        rows, shapes = read_dbf(z.read("historicl1.dbf")), read_shp(z.read("historicl1.shp"))
        return [
            {"points": part, "kind": row["ATTRIBUTE"], "sheet": row["SOURCE_ID"], "date": row["SRC_DATE"]}
            for row, parts in zip(rows, shapes)
            for part in parts
            if len(part) >= 2
        ]


# ---------------------------------------------------------------- the grid


def grid_shape():
    width = math.radians(BOX[2] - BOX[0]) * math.cos(math.radians(MID_LAT)) * EARTH
    height = math.radians(BOX[3] - BOX[1]) * EARTH
    return int(height / CELL) + 1, int(width / CELL) + 1


K = EARTH * math.radians(1) / CELL  # squares to a degree of latitude
KX = K * math.cos(math.radians(MID_LAT))


def to_grid(p):
    return (p[0] - BOX[0]) * KX, (BOX[3] - p[1]) * K


def from_grid(col, row):
    return BOX[0] + np.asarray(col) / KX, BOX[3] - np.asarray(row) / K


def filled(rings_list, shape):
    """A mask of the squares inside some pieces, each a list of rings: an outline, then its holes."""
    rows, cols = shape
    im = Image.new("1", (cols, rows), 0)
    pen = ImageDraw.Draw(im)
    for fill, pick in ((1, lambda rings: rings[:1]), (0, lambda rings: rings[1:])):
        for rings in rings_list:
            for ring in pick(rings):
                pen.polygon([to_grid(p) for p in ring], fill=fill)
    return np.array(im)


def thin(points, tolerance):
    """Douglas-Peucker: drop points that sit within the tolerance of the line through their neighbors."""
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        a, b = stack.pop()
        (ax, ay), (bx, by) = points[a], points[b]
        dx, dy = bx - ax, by - ay
        length = (dx * dx + dy * dy) ** 0.5
        worst, at = 0, None
        for i in range(a + 1, b):
            if length:
                d = abs((points[i][0] - ax) * dy - (points[i][1] - ay) * dx) / length
            else:  # a closed ring starts and ends at one point
                d = ((points[i][0] - ax) ** 2 + (points[i][1] - ay) ** 2) ** 0.5
            if d > worst:
                worst, at = d, i
        if at is not None and worst > tolerance:
            keep[at] = True
            stack += [(a, at), (at, b)]
    return [p for p, k in zip(points, keep) if k]


def rounded(points):
    return [[round(x, 6), round(y, 6)] for x, y in points]


def area(ring):
    """Square metres inside a ring of [lon, lat]."""
    k = math.radians(1) * EARTH
    return (
        abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in itertools.pairwise(ring)))
        / 2
        * k
        * k
        * math.cos(math.radians(MID_LAT))
    )


def outlines(mask, col=0, row=0):
    """The outlines of a mask as rings of [lon, lat], one list of rings for each separate piece, its holes last.

    col and row say where on the grid the mask's corner sits, when it is a cut-out of the grid.
    """
    # Round the grid's stair steps before tracing.
    soft = ndi.gaussian_filter(mask.astype(np.float32), 1.0) > 0.5
    pieces = []
    for geometry, _ in rasterio.features.shapes(soft.astype(np.uint8), mask=soft, connectivity=4):
        rings = []
        for ring in geometry["coordinates"]:
            lon, lat = from_grid([p[0] + col for p in ring], [p[1] + row for p in ring])
            points = thin(list(zip(lon.tolist(), lat.tolist())), THIN)
            if len(points) >= 4:
                rings.append(rounded(points))
        if rings and area(rings[0]) >= SMALLEST:
            pieces.append([rings[0]] + [r for r in rings[1:] if area(r) >= SMALLEST_ISLAND])
    return pieces


def holds(rings, point):
    """Whether a [lon, lat] lies in a piece: inside its first ring and outside its holes."""

    def within(ring):
        x, y, hit = point[0], point[1], False
        for (x0, y0), (x1, y1) in itertools.pairwise(ring):
            if (y0 > y) != (y1 > y) and x < x0 + (y - y0) * (x1 - x0) / (y1 - y0):
                hit = not hit
        return hit

    return within(rings[0]) and not any(within(r) for r in rings[1:])


def narrowest(open_, seed, land, coarse=4):
    """Where the water squeezes through on its way from a seed to a place on land: a line across the gap.

    Worked out on a grid four times coarser, to be quick. A tool for whoever is closing leaks by hand.
    """
    rows, cols = (v // coarse * coarse for v in open_.shape)
    small = open_[:rows, :cols].reshape(rows // coarse, coarse, cols // coarse, coarse).all(axis=(1, 3))
    clear = ndi.distance_transform_edt(small)
    sx, sy, lx, ly = (round(v / coarse) for v in (*seed, *land))

    def joined(r):
        labels, _ = ndi.label(clear > r)
        return labels, labels[sy, sx] != 0 and labels[sy, sx] == labels[ly, lx]

    low, high = 1, 500  # joined at low, not at high
    while high - low > 1:
        mid = (low + high) // 2
        low, high = (mid, high) if joined(mid)[1] else (low, mid)
    through, _ = joined(low)
    apart, _ = joined(high)
    neck, n = ndi.label((through == through[sy, sx]) & (apart == 0))
    wet = ndi.binary_dilation(apart == apart[sy, sx], iterations=3)
    dry = ndi.binary_dilation(apart == apart[ly, lx], iterations=3) if apart[ly, lx] else None
    both = [i for i in range(1, n + 1) if (wet & (neck == i)).any() and (dry is None or (dry & (neck == i)).any())]
    both = both or [i for i in range(1, n + 1) if (wet & (neck == i)).any()]
    cy, cx = (int(v) for v in ndi.center_of_mass(neck == both[0]))
    r = high + 4
    ys, xs = np.nonzero(~small[max(cy - r, 0) : cy + r + 1, max(cx - r, 0) : cx + r + 1])
    ys, xs = ys - min(r, cy), xs - min(r, cx)
    first = np.hypot(ys, xs).argmin()
    far = (ys * ys[first] + xs * xs[first]) < 0
    second = np.where(far, np.hypot(ys, xs), 1e9).argmin()
    ends = [((cx + xs[k]) * coarse + coarse / 2, (cy + ys[k]) * coarse + coarse / 2) for k in (first, second)]
    lon, lat = from_grid([e[0] for e in ends], [e[1] for e in ends])
    return {
        "gap in metres": round(2 * high * CELL * coarse),
        "line": [[round(a, 5), round(b, 5)] for a, b in zip(lon, lat)],
    }


# ---------------------------------------------------------------- one shore


def build(shore, surveys, sources, today):
    shape = rows, cols = grid_shape()
    # Each square takes its shore from the first layer whose zone holds it. 0 is no layer: today's shore.
    zone = np.zeros(shape, np.uint8)
    for n, layer in reversed(list(enumerate(shore["layers"], 1))):
        zone[filled([[layer["zone"]]], shape)] = n

    # Draw every line as a wall, remembering which line each square of wall belongs to.
    ids = Image.new("I", (cols, rows), 0)
    pen = ImageDraw.Draw(ids)
    drawn, piers, over = [None], [], set()  # over: the lines that stand over water, which are piers
    for n, layer in enumerate(shore["layers"], 1):
        for line in surveys[layer["survey"]]:
            if line["kind"] in shore.get("not walls", []):
                continue
            pts = [to_grid(p) for p in line["points"]]
            if not any(0 <= x < cols and 0 <= y < rows and zone[int(y), int(x)] == n for x, y in pts):
                continue
            drawn.append((line, pts, n))
            pen.line(pts, fill=len(drawn) - 1)
            if line["kind"] in layer["piers are"]:
                over.add(len(drawn) - 1)
                piers.append((line, layer["survey"]))
    for join in shore.get("joins", []):
        pen.line([to_grid(p) for p in join["line"]], fill=len(drawn), width=3)
    ids = np.array(ids)
    # A line counts only inside its own layer's zone. A join drawn by hand counts in any zone but today's.
    layer_of = np.array([0] + [d[2] for d in drawn[1:]] + [0])
    ids[(layer_of[ids] != zone) & (ids != len(drawn))] = 0
    ids[zone == 0] = 0

    # Join the loose end of a shore line to the nearest other line, when that is close.
    reach = int(BRIDGE / CELL)
    bridges = Image.new("1", (cols, rows), 0)
    pen = ImageDraw.Draw(bridges)
    joined = []
    for i, (line, pts, n) in enumerate(drawn[1:], 1):
        if i in over:
            continue
        for x, y in (pts[0], pts[-1]):
            x, y = round(x), round(y)
            if not (reach <= x < cols - reach and reach <= y < rows - reach) or zone[y, x] != n:
                continue
            near = ids[y - reach : y + reach + 1, x - reach : x + reach + 1]
            other = (near != 0) & (near != i)
            for j in np.unique(near[other]):  # a pier is no shore to join to
                if j in over:
                    other &= near != j
            if not other.any():
                continue
            ys, xs = np.nonzero(other)
            d = np.hypot(ys - reach, xs - reach)
            k = d.argmin()
            if 1.5 < d[k] <= reach:
                pen.line([(x, y), (x + xs[k] - reach, y + ys[k] - reach)], fill=1)
                joined.append(d[k] * CELL)
    wall = (ids != 0) | np.asarray(bridges)

    # Where no survey reaches, today's water is water and the rest is wall.
    now = filled([b["rings"] for b in today if not any(w in b["name"] for w in INLAND)], shape)
    # Flood with every wall fattened by SEAL metres, so the water cannot leak through a gap narrower than twice
    # that. Then let it spread back up to the walls themselves, a few squares at a time, and no further.
    fat = int(SEAL / CELL)
    open_ = np.where(zone == 0, now, ~wall)
    tight = open_ & ~ndi.binary_dilation(wall & (zone != 0), disk(fat))
    labels, _ = ndi.label(tight)  # squares touch by their sides only, so a wall one square thick holds
    found = set()
    for seed in shore["seeds"]:
        x, y = (round(v) for v in to_grid(seed))
        if not labels[y, x]:
            raise SystemExit(f"{shore['date']}: the seed {seed} is on a wall or on today's land")
        found.add(labels[y, x])
    water = np.isin(labels, list(found))
    water = ndi.binary_dilation(water, iterations=fat + 3, mask=open_)
    leaks = [place for place in shore["land"] if water[round(to_grid(place)[1]), round(to_grid(place)[0])]]
    if leaks:
        if LOOK:
            # A picture of the flood, a quarter size: water grey, walls darker. And a guess at the gap.
            picture = CACHE / f"leak-{shore['date']}.png"
            Image.fromarray((water[::4, ::4] * 150 + wall[::4, ::4] * 100).astype(np.uint8)).save(picture)
            print("the flood is drawn in", picture)
            print("a join to try:", json.dumps(narrowest(open_, to_grid(shore["seeds"][0]), to_grid(leaks[0]))))
        raise SystemExit(
            f"{shore['date']}: the water has leaked onto the land at {leaks[0]}. "
            "Run with --look for a picture of the flood and a join to try"
        )
    # Give the water the half of each wall it lost, then put in the water carried over from today.
    water |= ndi.binary_dilation(water, np.ones((3, 3), bool)) & wall & (zone != 0)
    carried = [b for b in today if b["name"] in shore.get("carried", {})]
    water |= filled([b["rings"] for b in carried], shape)

    # Cut the water into its named parts.
    cuts = Image.new("1", (cols, rows), 0)
    pen = ImageDraw.Draw(cuts)
    for part in shore["parts"]:
        pen.line([to_grid(p) for p in part], fill=1)
    labels, n = ndi.label(water & ~np.asarray(cuts))
    labels = np.where(water & (labels == 0), ndi.grey_dilation(labels, footprint=np.ones((3, 3))), labels)
    bodies = []
    sizes = ndi.sum(water, labels, range(1, n + 1)) * CELL * CELL
    for i, box in enumerate(ndi.find_objects(labels), 1):
        if sizes[i - 1] < SMALLEST:
            continue
        pad = tuple(slice(max(b.start - 4, 0), b.stop + 4) for b in box)
        for rings in outlines(labels[pad] == i, pad[1].start, pad[0].start):
            name = next((nm for nm, at in shore["names"].items() if any(holds(rings, p) for p in at)), "")
            bodies.append({"name": name, "rings": rings})
    bodies.sort(key=lambda b: (b["name"], b["rings"]))

    # The piers: every line the survey calls a pier, named where it falls in a named pier's box.
    features = [
        {
            "type": "Feature",
            "properties": {"kind": "water", "name": b["name"]},
            "geometry": {"type": "Polygon", "coordinates": b["rings"]},
        }
        for b in bodies
    ]
    named = shore["piers"]
    used = {s for layer in shore["layers"] for s in layer["sources"]}
    extra = []
    for e in shore.get("extra piers", []):  # a pier taken from another survey: only the part inside the box
        w, s_, e_, n_ = e["box"]
        for line in surveys[e["survey"]]:
            part = [p for p in line["points"] if w <= p[0] <= e_ and s_ <= p[1] <= n_]
            if line["kind"] in e["piers are"] and len(part) >= 2:
                extra.append(({**line, "points": part}, e["survey"]))
    used |= {s for e in shore.get("extra piers", []) for s in e["sources"]}
    pier_lines = []
    for line, project in piers + extra:
        mid = line["points"][len(line["points"]) // 2]
        name = next(
            (p["name"] for p in named if p["box"][0] <= mid[0] <= p["box"][2] and p["box"][1] <= mid[1] <= p["box"][3]),
            "",
        )
        points = rounded(thin(line["points"], THIN / 4))
        pier_lines.append(points)
        features.append(
            {
                "type": "Feature",
                "properties": {"kind": "pier", "name": name, "sheet": line["sheet"], "surveyed": line["date"][:6]},
                "geometry": {"type": "LineString", "coordinates": points},
            }
        )
    tracks = []
    for p in named:
        props = {
            "kind": "pier track" if p.get("track") else "pier place",
            "name": p["name"],
            "owner": p["owner"],
            "evidence": p["evidence"],
            "note": p["note"],
        }
        if p.get("track"):
            tracks.append(p["track"])
            features.append(
                {"type": "Feature", "properties": props, "geometry": {"type": "LineString", "coordinates": p["track"]}}
            )
        else:
            features.append(
                {"type": "Feature", "properties": props, "geometry": {"type": "Point", "coordinates": p["at"]}}
            )
    pier_part = [f for f in features if f["properties"]["kind"] != "water"]
    pier_part.sort(key=lambda f: (f["properties"]["kind"], f["properties"]["name"], f["geometry"]["coordinates"]))
    features = features[: len(bodies)] + pier_part

    DATA.mkdir(exist_ok=True)
    date = shore["date"]
    (DATA / f"water-{date}.json").write_text(json.dumps(bodies, separators=(",", ":")) + "\n")
    head = json.dumps(
        {
            "type": "FeatureCollection",
            "about": shore["about"],
            "date": date,
            "sources": {k: v for k, v in sources.items() if k in used},
        },
        indent=1,
    )
    body = ",\n".join(json.dumps(f, separators=(",", ":")) for f in features)
    (DATA / f"shore-{date}.geojson").write_text(head[:-2] + ',\n "features": [\n' + body + "\n]\n}\n")

    now_bodies = [b for b in today if not any(w in b["name"] for w in INLAND)]
    compare(
        HERE / f"compare-{date}.svg",
        (-122.40, 37.652, -122.062, 37.957),
        f"The bay shore of {shore['title']} against today's",
        bodies,
        pier_lines,
        tracks,
        now_bodies,
    )
    compare(
        HERE / f"compare-{date}-berkeley-oakland.svg",
        (-122.36, 37.762, -122.215, 37.905),
        f"Berkeley, Oakland and Alameda: the shore of {shore['title']} against today's",
        bodies,
        pier_lines,
        tracks,
        now_bodies,
    )
    wide = sum(1 for d in joined if d > 20)
    print(
        f"{date}: {len(bodies)} bodies of water, {len(pier_lines)} pier lines, "
        f"{len(joined)} loose ends joined, {wide} of them across more than 20 m, "
        f"the widest {max(joined, default=0):.0f} m"
    )


def compare(path, frame, title, water, pier_lines, tracks, today):
    """Draw the old shore over today's, to check by eye."""
    w, s, e, n = frame
    width = 1400
    kx = width / (e - w)
    ky = kx / math.cos(math.radians((s + n) / 2))
    height = int((n - s) * ky)

    def xy(p):
        return (p[0] - w) * kx, (n - p[1]) * ky

    def shown(points):
        xs, ys = [p[0] for p in points], [p[1] for p in points]
        return max(xs) > w and min(xs) < e and max(ys) > s and min(ys) < n

    def rings_path(rings):
        return "".join("M" + "L".join("{:.1f} {:.1f}".format(*xy(p)) for p in ring) + "Z" for ring in rings)

    def line_path(points):
        return "M" + "L".join("{:.1f} {:.1f}".format(*xy(p)) for p in points)

    out = [
        (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}" '
            f'role="img" aria-label="{title}">'
        ),
        f'<rect width="{width}" height="{height}" fill="#f4efe4"/>',
    ]
    d = "".join(rings_path(b["rings"]) for b in water if shown(b["rings"][0]))
    out.append(f'<path fill="#9cc3d9" fill-rule="evenodd" d="{d}"/>')
    d = "".join(rings_path(b["rings"]) for b in today if shown(b["rings"][0]))
    out.append(f'<path fill="none" stroke="#c8102e" stroke-width="1" d="{d}"/>')
    d = "".join(line_path(p) for p in pier_lines if shown(p))
    out.append(f'<path fill="none" stroke="#1d1d1b" stroke-width="0.8" d="{d}"/>')
    d = "".join(line_path(p) for p in tracks if shown(p))
    out.append(f'<path fill="none" stroke="#1d1d1b" stroke-width="2.4" stroke-dasharray="7 4" d="{d}"/>')
    out.append(f'<text x="16" y="28" font-family="sans-serif" font-size="18" fill="#1d1d1b">{title}</text>')
    out.append(
        '<text x="16" y="50" font-family="sans-serif" font-size="13" fill="#1d1d1b">Blue: water then. '
        "Red line: the shore today, from the Census. Thin black: piers. Dashed black: the track on a pier.</text>"
    )
    out.append("</svg>")
    path.write_text("\n".join(out) + "\n")


def main():
    spec = json.loads((HERE / "shores.json").read_text())
    sources = json.loads((HERE / "sources.json").read_text())
    today = json.loads(TODAY.read_text())
    wanted = {layer["survey"] for s in spec["shores"] for layer in s["layers"]}
    wanted |= {e["survey"] for s in spec["shores"] for e in s.get("extra piers", [])}
    surveys = {project: survey(project) for project in sorted(wanted)}
    for shore in spec["shores"]:
        build(shore, surveys, sources, today)


if __name__ == "__main__":
    main()
