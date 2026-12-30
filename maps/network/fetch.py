"""Fetch the public-domain base data for the network map.

    python fetch.py

Downloads the US Census Bureau's TIGER/Line files for Alameda and Contra Costa
counties, and the water of the three counties across the bay, and keeps two
small extracts in data/:

  streets.json  every stretch of a street that the records in data/rail/
                name, with the ids of the junctions at its two ends. A street
                the Census files under several names is gathered under the one
                name the records use, by the "also called" list of settings.json
  water.json    the outlines of the bay, the harbor and the lakes
  towns.json    today's limits of each town that has a record in data/rail/towns/,
                north to south

Run it after a record names a street that data/streets.json lacks, then run build.py. The
downloads are kept in .cache/, which git ignores. Uses only the Python
standard library. TIGER/Line files are a work of the US government and are in
the public domain.
"""

import itertools
import json
import struct
import urllib.request
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
RECORDS = HERE.parents[1] / "data"
CACHE = HERE / ".cache"
DATA = HERE / "data"
YEAR = 2024
COUNTIES = ["06001", "06013"]  # Alameda, Contra Costa
# The bay is split between counties down its middle, so its far side comes from these: Marin, San Francisco, San Mateo.
ACROSS_THE_BAY = ["06041", "06075", "06081"]
URL = "https://www2.census.gov/geo/tiger/TIGER{year}/{kind}/tl_{year}_{county}_{name}.zip"
# West, south, east, north: Richmond to Hayward, with room for the bay.
BOX = (-122.47, 37.60, -122.03, 37.99)
# Water smaller than this many square metres is left out.
SMALLEST_WATER = 60_000
# The Census Bureau's classes of place, by a town's `type` in its record: C1 is an incorporated place, and U1 and U2
# are places it draws for its counts, which belong to no city.
CLASSES = {"city": ("C1",), "unincorporated": ("U1", "U2")}
# California, whose places the Census files as one layer.
STATE = "06"
# Water outlines are thinned until no point is more than this many degrees off. About 8 m.
THIN = 0.00008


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


def layer(kind, county, name):
    """Download and unpack one TIGER layer if it is not cached. Return the path without its extension."""
    stem = f"tl_{YEAR}_{county}_{name}"
    folder = CACHE / stem
    if not (folder / f"{stem}.shp").exists():
        CACHE.mkdir(exist_ok=True)
        url = URL.format(year=YEAR, kind=kind, county=county, name=name)
        print("fetching", url)
        request = urllib.request.Request(url, headers={"User-Agent": "network-map-build"})
        with urllib.request.urlopen(request) as response:
            (CACHE / f"{stem}.zip").write_bytes(response.read())
        with zipfile.ZipFile(CACHE / f"{stem}.zip") as z:
            z.extractall(folder)
    return folder / stem


def in_box(points):
    return any(BOX[0] <= x <= BOX[2] and BOX[1] <= y <= BOX[3] for x, y in points)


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


def records(*parts):
    """Every record under a folder of data/."""
    return [json.loads(path.read_text()) for path in sorted(RECORDS.joinpath(*parts).glob("*.json"))]


def area(ring):
    """The area a ring encloses, in square degrees, with a sign for the way it winds."""
    return sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in itertools.pairwise(ring)) / 2


def middle_latitude(ring):
    """The latitude of the middle of the area a ring encloses."""
    return sum((y1 + y2) * (x1 * y2 - x2 * y1) for (x1, y1), (x2, y2) in itertools.pairwise(ring)) / (6 * area(ring))


def wanted_streets():
    """Every street the records name, as a dict from each name the Census uses for it to the name the records use.

    A track's street, its two ends, and every cross street a `between` names: of a track's `use` and `stretches`,
    of a service's leg and of a stub.
    """
    names, also = set(), {}
    for track in records("rail", "tracks"):
        names.update((track["street"], track["from"], track["to"]))
        for entry in track.get("use", []) + track.get("stretches", []):
            names.update(entry.get("between", []))
    for service in records("rail", "services"):
        for routing in service.get("routings", []):
            for run in routing["runs"]:
                for leg in run["legs"]:
                    names.update(leg["between"])
        for part in service.get("stub", {}).get("tracks", []):
            names.update(part.get("between", []))
    settings = json.loads((HERE / "settings.json").read_text())
    for name, others in settings["also called"].items():
        also.setdefault(name, set()).update(others)
    own = {name for name, pieces in settings["own ground"].items() if not any(p.get("carries on") for p in pieces)}
    names -= set(settings["places"]) | own
    wanted = {name: name for name in names}
    # The Census files some stretches of a street without its last word, as "Telegraph" for "Telegraph Ave".
    # Take those too, unless two streets here would share the short name.
    short = {}
    for name in names:
        short.setdefault(name.rsplit(" ", 1)[0], []).append(name)
    for stem, full in short.items():
        if len(full) == 1 and stem != full[0] and stem not in names:
            wanted[stem] = full[0]
    for name, others in also.items():
        if name in names:
            wanted.update({other: name for other in others})
    return wanted


def main():
    DATA.mkdir(exist_ok=True)
    names = wanted_streets()
    streets, seen = {}, set()
    for county in COUNTIES:
        stem = layer("EDGES", county, "edges")
        for row, parts in zip(read_dbf(f"{stem}.dbf"), read_shp(f"{stem}.shp")):
            if row["ROADFLG"] != "Y" or row["FULLNAME"] not in names or row["TLID"] in seen:
                continue
            if not parts or not in_box(parts[0]):
                continue
            seen.add(row["TLID"])
            streets.setdefault(names[row["FULLNAME"]], []).append(
                [int(row["TNIDF"]), int(row["TNIDT"]), rounded(parts[0])]
            )
    for name in sorted(set(names.values()) - set(streets)):
        print("no street named", repr(name))
    streets = {name: sorted(streets[name]) for name in sorted(streets)}
    (DATA / "streets.json").write_text(json.dumps(streets, separators=(",", ":")) + "\n")

    water = []
    for county in COUNTIES + ACROSS_THE_BAY:
        stem = layer("AREAWATER", county, "areawater")
        for row, parts in zip(read_dbf(f"{stem}.dbf"), read_shp(f"{stem}.shp")):
            if int(row["AWATER"]) < SMALLEST_WATER or not parts or not any(in_box(p) for p in parts):
                continue
            rings = [rounded(thin(p, THIN)) for p in parts]
            water.append({"name": row["FULLNAME"], "rings": [r for r in rings if len(r) >= 4]})
    water.sort(key=lambda w: (w["name"], w["rings"]))
    (DATA / "water.json").write_text(json.dumps(water, separators=(",", ":")) + "\n")

    # Town limits, of each town that has a record. A town is several rings where it has islands or holes: Piedmont
    # is a hole in Oakland. A city and a place of no city can share a name, so the record's type picks the class.
    wanted = {town["name"]: CLASSES[town["type"]] for town in records("rail", "towns")}
    towns, middles = {}, {}
    stem = layer("PLACE", STATE, "place")
    for row, parts in zip(read_dbf(f"{stem}.dbf"), read_shp(f"{stem}.shp")):
        if row["CLASSFP"] in wanted.get(row["NAME"], ()) and any(in_box(p) for p in parts):
            rings = [rounded(thin(p, THIN)) for p in parts]
            towns[row["NAME"]] = sorted(r for r in rings if len(r) >= 4)
            middles[row["NAME"]] = middle_latitude(max(parts, key=lambda ring: abs(area(ring))))
    for name in sorted(set(wanted) - set(towns)):
        print("no town named", repr(name))
    # North to south, by the middle of each town's largest ring. The website lists the towns in this order.
    found = [{"name": name, "rings": towns[name]} for name in sorted(towns, key=lambda name: -middles[name])]
    (DATA / "towns.json").write_text(json.dumps(found, separators=(",", ":")) + "\n")
    print(
        f"{len(streets)} streets, {sum(len(v) for v in streets.values())} stretches, {len(water)} bodies of water, "
        f"{len(found)} towns"
    )


if __name__ == "__main__":
    main()
