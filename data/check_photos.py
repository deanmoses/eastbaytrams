"""Check what no schema can say of the photographs in rail/photos/ and of photos/images.json.

The campaign publishes only photographs in the public domain or under a free license. `schemas/photo.schema.json` holds
a record's shape, and `site/check-data.ts` that every record it names is there. This holds the rest: that a license is
one that lets anyone publish, that a place is as sure as what is said of it, that each track lies in the photograph's
town and is named with every other track of its street there, that a corner's point is a corner of today's streets
and its services are those the built map has there, and that a picture cut from a whole page says where
on the page it is.

Run it from anywhere after changing a photograph:

    python3 check_photos.py

Standard library only. `scripts/lint.sh` runs it. It cannot show that a photograph is in the public domain: only the
evidence the record gives, read against the source, does that.
"""

import json
import math
import sys
from itertools import pairwise
from pathlib import Path

HERE = Path(__file__).parent
# The licenses that let anyone publish and change a picture, some asking for credit. None that bars selling or changing.
LICENSES = (
    "CC0 1.0",
    "CC BY 2.0",
    "CC BY 2.5",
    "CC BY 3.0",
    "CC BY 4.0",
    "CC BY-SA 2.0",
    "CC BY-SA 3.0",
    "CC BY-SA 4.0",
)
# The East Bay, with room to spare: a point outside it is a slip of the hand.
WEST, SOUTH, EAST, NORTH = -122.45, 37.55, -121.95, 38.05
# How near a corner's point a track has to pass to be one of the corner's, in meters. A judgment: wide enough for both
# sides of a broad street, and too narrow to reach the next block.
NEAR = 60
# How near a corner's point a service has to run to be one of the corner's, in meters.
RAN_BY = 40


def meters(point: list[float], start: list[float], end: list[float]) -> float:
    """How far a point is from a stretch of line, each as longitude and latitude. Flat, which is near enough here."""
    wide = 111_320 * math.cos(math.radians(point[1]))
    ax, ay = (start[0] - point[0]) * wide, (start[1] - point[1]) * 110_540
    bx, by = (end[0] - point[0]) * wide, (end[1] - point[1]) * 110_540
    dx, dy = bx - ax, by - ay
    along = 0 if dx == dy == 0 else max(0, min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy)))
    return math.hypot(ax + along * dx, ay + along * dy)


def lines(geometry: dict) -> list[list[list[float]]]:
    """The lines of a stretch of the built map, each a list of points."""
    if geometry["type"] == "LineString":
        return [geometry["coordinates"]]
    return geometry["coordinates"] if geometry["type"] == "MultiLineString" else []


def corners() -> set[tuple[float, float]]:
    """Every point where two of today's streets meet, by maps/addresses/data/: an end of a block of each."""
    meet = {}
    for path in (HERE / "../maps/addresses/data").glob("*.json"):
        # places.json, beside the towns' files, lists them and holds no street.
        if path.name == "places.json":
            continue
        for street, blocks in json.loads(path.read_text())["streets"].items():
            for block in blocks:
                meet.setdefault((block[0], block[1]), set()).add(street)
                meet.setdefault((block[2], block[3]), set()).add(street)
    return {point for point, streets in meet.items() if len(streets) > 1}


def street_mates(photo: dict, streets: dict, laid: dict) -> set[str]:
    """The tracks a photograph should name, going by those it does: every track of each one's street in its town.
    Where the place is a corner, only those that pass within NEAR of its point, if any does."""
    place = photo.get("place", {})
    wanted = set()
    for street in {s for track in photo["tracks"] for s in laid.get((place.get("town"), track), ())}:
        all_of = streets[place["town"], street]
        if "point" in place:
            near = {
                track
                for track, drawn in all_of.items()
                if any(meters(place["point"], a, b) < NEAR for line in drawn for a, b in pairwise(line))
            }
            wanted |= near or set(all_of)
        else:
            wanted |= set(all_of)
    return wanted


def faults() -> list[str]:
    """Everything wrong with the photographs, one line each."""
    photos = [json.loads(path.read_text()) for path in sorted((HERE / "rail" / "photos").glob("*.json"))]
    images = json.loads((HERE / "../photos/images.json").read_text())
    # By the built map: the towns each track lies in, each street's tracks in a town with their lines, and the streets
    # a track is in there.
    towns, streets, laid = {}, {}, {}
    # Each stretch of the built map that services ran on, as its lines and their ids.
    ran = []
    crossings = corners()
    for stretch in json.loads((HERE / "../maps/network/data/network.geojson").read_text())["features"]:
        about = stretch["properties"]
        riders = {s["id"] for t in about.get("tracks", []) if isinstance(t, dict) for s in t.get("services", [])}
        if riders:
            ran.append((lines(stretch["geometry"]), riders))
        for track in about.get("tracks", []):
            if isinstance(track, dict) and about.get("town"):
                towns.setdefault(track["id"], set()).add(about["town"])
                if about.get("street"):
                    in_street = streets.setdefault((about["town"], about["street"]), {})
                    in_street.setdefault(track["id"], []).extend(lines(stretch["geometry"]))
                    laid.setdefault((about["town"], track["id"]), set()).add(about["street"])
    wrong = []
    for photo in photos:
        name = photo["id"]

        def fault(what: str, name: str = name) -> None:
            wrong.append(f"{name}: {what}")

        crop = photo.get("crop")
        if crop is not None and not (crop[0] < crop[2] and crop[1] < crop[3]):
            fault("its `crop` is not left, top, right and bottom")
        image = images.get(name, {})
        if "path" in image:
            # photos/publish.py writes this, and a page builds a picture's address from it.
            if not image["path"].startswith(name + "/"):
                fault("its `path` in photos/images.json is not one that photos/publish.py writes")
            if photo.get("whole page") and crop is None:
                fault("has copies of a whole page with no `crop`")

        rights = photo["rights"]
        if rights["reason"] == "free license":
            if rights.get("license") not in LICENSES:
                fault(f"its license `{rights.get('license')}` is not one this check knows")
        elif "license" in rights or "license url" in rights or "credit" in rights:
            fault("has a license or a credit, and its rights do not rest on one")

        place = photo.get("place", {})
        if "point" in place:
            east, north = place["point"]
            if place["sure"] != "corner":
                fault("has a point, and its place is not known to the corner")
            if not (WEST < east < EAST and SOUTH < north < NORTH):
                fault(f"its point {place['point']} is not in the East Bay")
            elif (east, north) not in crossings:
                fault(f"its point {place['point']} is no corner of two streets in maps/addresses/data/")
            # A corner's services are worked out, so that one drawn later is not left off.
            here = set()
            for drawn, riders in ran:
                if any(meters(place["point"], a, b) < RAN_BY for line in drawn for a, b in pairwise(line)):
                    here |= riders
            if here != set(photo.get("services", [])):
                fault(
                    f"its `services` are not those the built map has within {RAN_BY} m of its point: "
                    + ", ".join(sorted(here) or ["none"])
                )
        if photo.get("services") and place.get("sure") not in ("corner", "street"):
            fault("names services, and its place is not known to the street")
        if photo.get("services") and "path" in image and "cars" not in photo:
            fault("is shown on pages and has no `cars`, which is an empty list where no car is in view")
        for track in photo.get("tracks", []):
            if place.get("town") not in towns.get(track, ()):
                fault(f"its track `{track}` does not lie in `{place.get('town')}`, by the built map")
        # `tracks` say what lay in the street, not whose rails show, so one track of a street brings the rest.
        named = set(photo.get("tracks", []))
        wanted = street_mates(photo, streets, laid) if named else set()
        for track in sorted(wanted - named):
            fault(f"names a track of a street and not `{track}`, which lay in it too")
        for track in sorted(named - wanted):
            if place.get("town") in towns.get(track, ()):
                fault(
                    f"its track `{track}` passes more than {NEAR} m from its point, and another of the street is nearer"
                )
    return wrong


if __name__ == "__main__":
    found = faults()
    for line in found:
        print(line)
    if found:
        sys.exit(f"{len(found)} wrong in data/rail/photos/")
    print("Every photograph says why it may be published.")
