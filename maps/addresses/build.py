"""Build the address files: where each block of each street is, and which house numbers it holds.

    python3 build.py

Downloads the US Census Bureau's TIGER/Line files for Alameda and Contra Costa
counties and writes, for each town with a record in data/rail/towns/, data/<town>.json: every named
street there, block by block, with the two ends of the block and the house
numbers on each side. data/places.json lists the files. The website's street
lookup turns an address or a corner into a point with them, in the visitor's
browser.

The downloads are kept in .cache/, which git ignores. Uses only the Python
standard library. TIGER/Line files are a work of the US government and are in
the public domain.
"""

import json
import struct
import urllib.request
import zipfile
from pathlib import Path

HERE = Path(__file__).parent
CACHE = HERE / ".cache"
DATA = HERE / "data"
YEAR = 2024
STATE = "06"  # California
COUNTIES = ["06001", "06013"]  # Alameda, Contra Costa
URL = "https://www2.census.gov/geo/tiger/TIGER{year}/{kind}/tl_{year}_{area}_{name}.zip"
# The towns that get a file are those with a record, in the order of the network map's limits file: north to south.
TOWNS = HERE.parents[1] / "data" / "rail" / "towns"
ORDER = HERE.parent / "network" / "data" / "towns.json"
# The Census Bureau's classes of place, by a town's `type` in its record: an incorporated place, and the places it
# draws for its counts, which belong to no city.
CLASSES = {"city": ("C1",), "unincorporated": ("U1", "U2")}
# The Census's classes of road that are kept: main roads, streets, alleys and private roads. Freeways, ramps, paths and
# the roads of parking lots are left out.
ROADS = {"S1200", "S1400", "S1730", "S1740"}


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


def read_ends(path):
    """Yield the first and last point of each shape of a shapefile of lines, as ((lon, lat), (lon, lat))."""
    data = Path(path).read_bytes()
    pos = 100
    while pos < len(data):
        (length,) = struct.unpack(">I", data[pos + 4 : pos + 8])
        rec = data[pos + 8 : pos + 8 + 2 * length]
        pos += 8 + 2 * length
        if struct.unpack("<i", rec[:4])[0] == 0:
            yield None
            continue
        nparts, npoints = struct.unpack("<ii", rec[36:44])
        base = 44 + 4 * nparts
        first = struct.unpack("<2d", rec[base : base + 16])
        last = struct.unpack("<2d", rec[base + 16 * (npoints - 1) : base + 16 * npoints])
        yield first, last


def layer(kind, area, name):
    """Download and unpack one TIGER layer if it is not cached. Return the path without its extension."""
    stem = f"tl_{YEAR}_{area}_{name}"
    folder = CACHE / stem
    if not (folder / f"{stem}.dbf").exists():
        CACHE.mkdir(exist_ok=True)
        url = URL.format(year=YEAR, kind=kind, area=area, name=name)
        print("fetching", url)
        request = urllib.request.Request(url, headers={"User-Agent": "address-build"})
        with urllib.request.urlopen(request) as response:
            (CACHE / f"{stem}.zip").write_bytes(response.read())
        with zipfile.ZipFile(CACHE / f"{stem}.zip") as z:
            z.extractall(folder)
    return folder / stem


def numbers(first, last):
    """A side's house numbers as two whole numbers, or nothing where the Census gives none or gives letters."""
    if first.isdigit() and last.isdigit():
        return [int(first), int(last)]
    return None


def file_name(place):
    return place.lower().replace(" ", "-") + ".json"


def main():
    DATA.mkdir(exist_ok=True)
    # The Census's code for each town. A city and a place of no city can share a name, so the record's type picks
    # the class.
    wanted = {
        town["name"]: CLASSES[town["type"]] for town in map(json.loads, (p.read_text() for p in TOWNS.glob("*.json")))
    }
    places = [town["name"] for town in json.loads(ORDER.read_text())]
    if sorted(places) != sorted(wanted):
        raise SystemExit("maps/network/data/towns.json does not hold the towns of data/rail/towns/: run fetch.py there")
    codes = {}
    stem = layer("PLACE", STATE, "place")
    for row in read_dbf(f"{stem}.dbf"):
        if row["CLASSFP"] in wanted.get(row["NAME"], ()):
            codes[row["PLACEFP"]] = row["NAME"]
    for name in places:
        if name not in codes.values():
            raise SystemExit(f"no place named {name!r}")

    streets = {name: {} for name in places}
    for county in COUNTIES:
        # A face is a piece of ground with a street or a limit on every side. Each lies in one place or in none.
        face_place = {}
        stem = layer("FACES", county, "faces")
        for row in read_dbf(f"{stem}.dbf"):
            if row["PLACEFP"] in codes:
                face_place[row["TFID"]] = codes[row["PLACEFP"]]
        stem = layer("EDGES", county, "edges")
        for row, ends in zip(read_dbf(f"{stem}.dbf"), read_ends(f"{stem}.shp")):
            if row["ROADFLG"] != "Y" or row["MTFCC"] not in ROADS or not row["FULLNAME"] or not ends:
                continue
            left, right = face_place.get(row["TFIDL"]), face_place.get(row["TFIDR"])
            sides = {"left": numbers(row["LFROMADD"], row["LTOADD"]), "right": numbers(row["RFROMADD"], row["RTOADD"])}
            where = [round(v, 5) for point in ends for v in point]
            # A street along a limit is a block of the place on each side, with that side's houses alone.
            for place in {left, right} - {None}:
                mine = [sides["left"] if left == place else None, sides["right"] if right == place else None]
                block = where + [n for side in mine for n in (side or [0, 0])]
                # A block with no numbers is its two ends alone.
                streets[place].setdefault(row["FULLNAME"], []).append(block if any(mine) else where)

    listed = []
    for place in places:
        lines = [
            f"{json.dumps(name)}:{json.dumps(sorted(blocks), separators=(',', ':'))}"
            for name, blocks in sorted(streets[place].items())
        ]
        text = '{"place":' + json.dumps(place) + ',"streets":{\n' + ",\n".join(lines) + "\n}}\n"
        (DATA / file_name(place)).write_text(text)
        blocks = sum(len(b) for b in streets[place].values())
        numbered = sum(len(block) > 4 for b in streets[place].values() for block in b)
        listed.append({"name": place, "file": file_name(place), "streets": len(lines), "blocks": blocks})
        print(
            f"{place:22} {len(lines):5} streets {blocks:6} blocks {numbered:6} with numbers {len(text) / 1000:6.0f} kB"
        )
    (DATA / "places.json").write_text(json.dumps(listed, indent=2) + "\n")


if __name__ == "__main__":
    main()
