"""Check what no schema can say of the photographs in rail/photos/ and of photos/images.json.

The campaign publishes only photographs in the public domain or under a free license. `schemas/photo.schema.json` holds
a record's shape, and `site/check-data.ts` that every record it names is there. This holds the rest: that a license is
one that lets anyone publish, that a place is as sure as what is said of it, that each track lies in the photograph's
town, and that a picture cut from a whole page says where on the page it is.

Run it from anywhere after changing a photograph:

    python3 check_photos.py

Standard library only. `scripts/lint.sh` runs it. It cannot show that a photograph is in the public domain: only the
evidence the record gives, read against the source, does that.
"""

import json
import sys
from pathlib import Path

HERE = Path(__file__).parent
# The licenses that let anyone publish and change a picture, some asking for credit. None that bars selling or changing.
LICENSES = ("CC0 1.0", "CC BY 2.0", "CC BY 3.0", "CC BY 4.0", "CC BY-SA 2.0", "CC BY-SA 3.0", "CC BY-SA 4.0")
# The East Bay, with room to spare: a point outside it is a slip of the hand.
WEST, SOUTH, EAST, NORTH = -122.45, 37.55, -121.95, 38.05


def faults() -> list[str]:
    """Everything wrong with the photographs, one line each."""
    photos = [json.loads(path.read_text()) for path in sorted((HERE / "rail" / "photos").glob("*.json"))]
    images = json.loads((HERE / "../photos/images.json").read_text())
    # The towns each track lies in, by the built map.
    towns = {}
    for stretch in json.loads((HERE / "../maps/network/data/network.geojson").read_text())["features"]:
        about = stretch["properties"]
        for track in about.get("tracks", []):
            if isinstance(track, dict) and about.get("town"):
                towns.setdefault(track["id"], set()).add(about["town"])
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
        if photo.get("services") and place.get("sure") not in ("corner", "street"):
            fault("names services, and its place is not known to the street")
        if photo.get("services") and "path" in image and "cars" not in photo:
            fault("is shown on pages and has no `cars`, which is an empty list where no car is in view")
        for track in photo.get("tracks", []):
            if place.get("town") not in towns.get(track, ()):
                fault(f"its track `{track}` does not lie in `{place.get('town')}`, by the built map")
    return wrong


if __name__ == "__main__":
    found = faults()
    for line in found:
        print(line)
    if found:
        sys.exit(f"{len(found)} wrong in data/rail/photos/")
    print("Every photograph says why it may be published.")
