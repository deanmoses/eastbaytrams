"""Build a faint base map of today's East Bay: its streets and a few landmarks.

    python3 build.py

Writes data/streets.json and data/landmarks.json, for the website's map to draw under the old tram
lines, and two pictures for checking, base.svg and base-berkeley-oakland.svg.

The streets are the US Census Bureau's TIGER/Line roads of Alameda and Contra Costa counties and of
the two counties whose shore the frame takes in. The Census classes freeways and state highways but
not the other main streets, so base.json lists those by name, by hand. The landmarks are the
Census's own landmark files, picked by name in base.json, and two places worked out from the streets.
CLAUDE.md says how each step works and how far to trust it.

Needs fonttools, pinned in requirements.txt, to turn the pictures' lettering into outlines of the
Northbrae typeface, as maps/network/build.py does: an SVG shown as a picture cannot load the page's
fonts. Downloads are kept in .cache/, which git ignores. TIGER/Line files are a work of the US
government and are in the public domain.
"""

import json
import math
import struct
import urllib.request
import zipfile
from collections import defaultdict
from itertools import pairwise
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont

HERE = Path(__file__).parent
CACHE = HERE / ".cache"
DATA = HERE / "data"
TODAY = HERE.parent / "network" / "data" / "water.json"
TOKENS = json.loads((HERE.parent.parent / "style" / "colors.tokens.json").read_text())
FONT = HERE.parent.parent / "fonts" / "northbrae" / "fonts" / "Northbrae-Regular.otf"
YEAR = 2024
URL = "https://www2.census.gov/geo/tiger/TIGER{year}/{kind}/tl_{year}_{area}_{name}.zip"
STATE = "06"  # California, whose landmarks the Census files as one layer
# Alameda, Contra Costa, and the two across the bay that the frame's west edge takes in: San Francisco and San Mateo.
COUNTIES = ["06001", "06013", "06075", "06081"]

# West, south, east, north. The frame of the network map: nothing outside it is kept.
FRAME = (-122.4, 37.652, -122.062, 37.957)
# Berkeley, Emeryville and Oakland, the part the website shows closest. Sizes are reported for it too.
CLOSE = (-122.307, 37.793, -122.23, 37.898)

# The Census's kinds of road that are kept: primary roads, secondary roads, and local streets.
PRIMARY, SECONDARY, LOCAL = "S1100", "S1200", "S1400"
CLASSES = ["freeway", "major", "minor"]
# A line is thinned until no point is more than this many metres off it.
THIN = 10
# A minor street shorter than this many metres, after its pieces are joined, is left out.
SHORTEST_MINOR = 300
# A landmark worked out from two streets has to fall within this many metres of where base.json says to look.
NEAR = 150

EARTH = 6371008.8
MY = EARTH * math.radians(1)  # metres to a degree of latitude
MX = MY * math.cos(math.radians((FRAME[1] + FRAME[3]) / 2))


def color(path):
    node = TOKENS
    for key in path.split("."):
        node = node[key]
    return node["$value"]["hex"]


# The pictures' colors: the paper, water and ink of the maps in maps/network/, whose tram lines are brick. The base
# is meant to lie faintly under those, so the streets are the ink thinned out, and nothing here is brick.
PAPER = color("color.lettering.paper")
WATER = color("color.livery.bay-teal")
INK = color("color.lettering.letter-green")
FREEWAY = color("color.lettering.outline-khaki")
PARK = color("color.landscape.meadow-green")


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


# ---------------------------------------------------------------- geometry


def metres(p):
    return (p[0] - FRAME[0]) * MX, (p[1] - FRAME[1]) * MY


def distance(a, b):
    (ax, ay), (bx, by) = metres(a), metres(b)
    return math.hypot(bx - ax, by - ay)


def length(points):
    return sum(distance(a, b) for a, b in pairwise(points))


def halfway(points):
    """The point half way along a line."""
    left = length(points) / 2
    for a, b in pairwise(points):
        step = distance(a, b)
        if step >= left:
            t = left / step
            return a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])
        left -= step
    return points[-1]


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
    """The roads worth keeping, each (kind, route type, name, points), with those drawn first that name a line best."""
    roads, seen = [], set()
    for county in COUNTIES:
        for row, parts in layer("ROADS", county, "roads"):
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
        return kind, rank, name, points

    return sorted(roads, key=order)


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


def landmarks(roads, spec):
    areas = [(row, parts) for row, parts in layer("AREALM", STATE, "arealm") if parts and touches(parts[0], FRAME)]
    points = [(row, parts) for row, parts in layer("POINTLM", STATE, "pointlm") if parts and within(parts[0][0], FRAME)]
    out = []
    for want in spec["landmarks"]:
        made = {"name": want["name"], "kind": want["kind"]}
        if want["kind"] == "area":
            # The Census files a campus or a park as several pieces under one name: take the piece at the place given.
            rings = [max(parts, key=area) for row, parts in areas if row["FULLNAME"] == want["census"]]
            rings = [r for r in rings if holds(r, want["near"])]
            if len(rings) != 1:
                raise SystemExit(f"{want['name']}: {len(rings)} Census areas of that name hold the place given")
            made["ring"] = rounded(thin(rings[0]))
            made["source"] = "census-arealm"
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
            # A stretch of one road: its longest run inside a box. A freeway is two roadways, so this is one of them.
            runs = [c for _, _, name, pts in roads if name == want["road"] for c in clipped(pts, want["box"])]
            if not runs:
                raise SystemExit(f"{want['name']}: no road named {want['road']} in its box")
            made["points"] = rounded(thin(max(joined(runs), key=length)))
            made["source"] = "census-roads"
        for extra in ("label", "place", "lines"):  # how a map might letter the name: where, and broken where
            if extra in want:
                made[extra] = want[extra]
        if "note" in want:
            made["note"] = want["note"]
        out.append(made)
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


def picture(path, frame, title, found, marks, water, names):
    """Draw the streets and landmarks over the water, to check by eye."""
    w, s, e, n = frame
    width = 1400
    kx = width / (e - w)
    ky = kx / math.cos(math.radians((s + n) / 2))
    height = int((n - s) * ky)
    font = TTFont(FONT)
    glyphs, cmap, em = font.getGlyphSet(), font.getBestCmap(), font["head"].unitsPerEm

    def xy(p):
        return (p[0] - w) * kx, (n - p[1]) * ky

    def ring_path(ring):
        return "M" + "L".join("{:.0f} {:.0f}".format(*xy(p)) for p in ring) + "Z"

    def line_path(points):
        return "M" + "L".join("{:.0f} {:.0f}".format(*xy(p)) for p in points)

    used = {}

    def text(p, words, size, anchor="middle", dy=0, x=None):
        """A line of lettering in Northbrae, with an edge of paper round it. Each letter's outline is written once."""
        px, py = xy(p)
        px, py, k = (px if x is None else x), py + dy, size / em
        names = [cmap[ord(ch)] for ch in words]
        width = sum(glyphs[name].width for name in names) * k
        left = px - {"start": 0, "middle": width / 2, "end": width}[anchor]
        letters, at = [], 0
        for name in names:
            if name not in used:
                pen = SVGPathPen(glyphs)
                glyphs[name].draw(pen)
                used[name] = (len(used), pen.getCommands())
            if used[name][1]:
                letters.append(f'<use href="#g{used[name][0]}" x="{at}"/>')
            at += glyphs[name].width
        # Font units have y up and SVG has y down.
        return (
            f'<g transform="translate({left:.1f} {py:.1f}) scale({k:.4f} {-k:.4f})" stroke-width="{2.5 / k:.0f}">'
            + "".join(letters)
            + "</g>"
        )

    out = [
        (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}" '
            f'role="img" aria-label="{title}">'
        ),
        f'<rect width="{width}" height="{height}" fill="{PAPER}"/>',
    ]
    d = "".join(ring_path(r) for b in water if touches(b["rings"][0], frame) for r in b["rings"])
    # The Census cuts the bay along the county lines. An edge of the water's own color hides the seams.
    out.append(f'<path fill="{WATER}" stroke="{WATER}" stroke-width="1.5" fill-rule="evenodd" d="{d}"/>')
    d = "".join(ring_path(m["ring"]) for m in marks if m["kind"] == "area" and touches(m["ring"], frame))
    out.append(f'<path fill="{PARK}" fill-opacity="0.35" d="{d}"/>')
    shown = inside(found, frame)
    for cls, ink, thick, strength in (("minor", INK, 0.5, 0.3), ("freeway", FREEWAY, 4, 1), ("major", INK, 1.3, 0.6)):
        d = "".join(line_path(s["points"]) for s in shown if s["class"] == cls)
        out.append(f'<path fill="none" stroke="{ink}" stroke-width="{thick}" stroke-opacity="{strength}" d="{d}"/>')
    if names:  # each major street's name once, at the middle of its longest line, to check the classing by
        longest = {}
        for s in shown:
            if s["class"] != "minor" and length(s["points"]) > length(longest.get(s["name"], {"points": []})["points"]):
                longest[s["name"]] = s
        for name, s in sorted(longest.items()):
            if length(s["points"]) > 400:
                out.append(text(s["points"][len(s["points"]) // 2], name, 10))
    for m in marks:
        if m["kind"] == "area" and touches(m["ring"], frame):
            xs, ys = [p[0] for p in m["ring"]], [p[1] for p in m["ring"]]
            middle = ((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2)
            lines = m.get("lines", [m["name"]])
            for i, words in enumerate(lines):
                # The 4.5 is half the height of a capital, so the lettering's middle is on the point, not its foot.
                out.append(text(m.get("label", middle), words, 13, dy=14 * i - 7 * (len(lines) - 1) + 4.5))
        elif m["kind"] == "line" and touches(m["points"], frame):
            out.append(f'<path fill="none" stroke="{INK}" stroke-width="3" d="{line_path(m["points"])}"/>')
            out.append(text(halfway(m["points"]), m["name"], 13, dy=-8))
        elif m["kind"] == "point" and within(m["at"], frame):
            x, y = xy(m["at"])
            out.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="4" fill="{INK}"/>')
            if m.get("place") == "below":  # under the point, on two lines
                for i, words in enumerate(m.get("lines", m["name"].split(" ", 1))):
                    out.append(text(m["at"], words, 13, dy=18 + 14 * i))
            else:
                out.append(text(m["at"], m["name"], 13, anchor="start", dy=-7))
    out.append(text((w, n), title, 20, anchor="start", dy=30, x=16))
    out.append(
        text(
            (w, n),
            "Khaki: freeways. Dark: major streets. Pale: minor streets. Green: landmark areas, lines and points. "
            "Teal: today's water, from maps/network.",
            14,
            anchor="start",
            dy=52,
            x=16,
        )
    )
    out.append("</svg>")
    shapes = "".join(f'<path id="g{i}" d="{d}"/>' for i, d in sorted(used.values()))
    out.insert(1, f"<defs>{shapes}</defs>")
    lettering = f'<g fill="{INK}" stroke="{PAPER}" stroke-linejoin="round" paint-order="stroke">'
    first = next(i for i, line in enumerate(out) if line.startswith("<g transform"))
    out.insert(first, lettering)
    out.insert(-1, "</g>")
    path.write_text("\n".join(out) + "\n")


def main():
    spec = json.loads((HERE / "base.json").read_text())
    DATA.mkdir(exist_ok=True)
    roads = census_roads()
    found, short = streets(roads, spec)
    marks = landmarks(roads, spec)
    (DATA / "streets.json").write_text(lines_of_json(found))
    (DATA / "landmarks.json").write_text(lines_of_json(marks))
    water = json.loads(TODAY.read_text())
    picture(HERE / "base.svg", FRAME, "Today's streets and landmarks: the whole frame", found, marks, water, False)
    picture(
        HERE / "base-berkeley-oakland.svg",
        CLOSE,
        "Today's streets and landmarks: Berkeley, Emeryville and Oakland",
        found,
        marks,
        water,
        True,
    )
    print(f"{len(found)} lines, {len(marks)} landmarks, {short} minor streets under {SHORTEST_MINOR} m left out")
    report(found)


if __name__ == "__main__":
    main()
