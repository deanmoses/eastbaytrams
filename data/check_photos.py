"""Check every photograph in photos.json: that it says why it may be published and where it is from.

The campaign publishes only photographs in the public domain, and an entry with no reason
given would be published on trust. This checks that each entry has its rights, that its
fields are ones `CLAUDE.md` describes, and that the services, town and companies it names exist.

Run it from anywhere after changing `photos.json`:

    python3 check_photos.py

Standard library only. `scripts/lint.sh` runs it. It cannot show that a photograph is in the
public domain: only the evidence the entry gives, read against the source, does that.
"""

import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).parent

# The rules of docs/research/photographs.md that an entry may rest on.
REASONS = (
    "published before 1931",
    "US government work",
    "unpublished, made before 1906, maker unknown",
    "unpublished, maker died before 1956",
    "holder says public domain",
    "free license",
)
# The licenses that let anyone publish and change a picture, some asking for credit. None that bars selling or changing.
LICENSES = ("CC0 1.0", "CC BY 2.0", "CC BY 3.0", "CC BY 4.0", "CC BY-SA 2.0", "CC BY-SA 3.0", "CC BY-SA 4.0")
# What an editor may find weak in a photograph. The site says which of these keep one off a page.
WEAK = {"repeat", "nothing to see", "engineering plate", "poor print"}

FIELDS = (
    "id",
    "title",
    "shows",
    "weak",
    "repeat of",
    "caption",
    "printed in",
    "page",
    "file",
    "file is",
    "pixels",
    "crop",
    "turn",
    "image",
    "quality",
    "holder",
    "maker",
    "date",
    "when",
    "date from",
    "rights",
    "place",
    "streets",
    "services",
    "cars",
    "companies",
    "traces",
    "kind",
)
NEEDED = ("id", "title", "shows", "page", "holder", "date", "rights")
RIGHTS = ("reason", "license", "license url", "credit", "evidence", "holder says", "checked")
CAR = ("type", "power", "company", "service", "number")
PLACE = ("where", "town", "point", "sure", "facing", "from")
RAIL = HERE / "rail"
DATE = re.compile(r"\d{4}(-\d{2}(-\d{2})?)?")
# The East Bay, with room to spare: a point outside it is a slip of the hand.
WEST, SOUTH, EAST, NORTH = -122.45, 37.55, -121.95, 38.05


def faults() -> list[str]:
    """Everything wrong with the photographs, one line each."""
    photos = json.loads((HERE / "photos.json").read_text())["photos"]
    services = {path.stem for path in (RAIL / "services").glob("*.json")}
    towns = {json.loads(path.read_text())["name"] for path in (RAIL / "towns").glob("*.json")}
    streets = {}
    for stretch in json.loads((HERE / "../maps/network/data/network.geojson").read_text())["features"]:
        about = stretch["properties"]
        if about.get("street") and about.get("town"):
            streets.setdefault(about["town"], set()).add(about["street"])
    companies = {path.stem for path in (RAIL / "companies").glob("*.json")}
    wrong = []
    seen = set()
    for photo in photos:
        name = photo.get("id", "an entry with no id")

        def fault(what: str, name: str = name) -> None:
            wrong.append(f"{name}: {what}")

        if name in seen:
            fault("its id is used twice")
        seen.add(name)
        if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", name):
            fault("its id is not lower case with hyphens")
        for field in photo:
            if field not in FIELDS:
                fault(f"has `{field}`, which CLAUDE.md does not describe")
        for field in NEEDED:
            if not photo.get(field):
                fault(f"has no `{field}`")
        crop = photo.get("crop")
        if crop is not None and not (
            isinstance(crop, list)
            and len(crop) == 4
            and all(isinstance(edge, int | float) and 0 <= edge <= 1 for edge in crop)
            and crop[0] < crop[2]
            and crop[1] < crop[3]
        ):
            fault("its `crop` is not left, top, right and bottom, each from 0 to 1")
        if photo.get("turn", 90) not in (90, 180, 270):
            fault(f"its `turn` is `{photo['turn']}`, not 90, 180 or 270")
        weak = photo.get("weak")
        if weak is not None and weak not in WEAK:
            fault(f"its `weak` is `{weak}`, not one of {', '.join(sorted(WEAK))}")
        if (weak == "repeat") != ("repeat of" in photo):
            fault("a `repeat` names the photograph it repeats in `repeat of`, and no other has one")
        if "repeat of" in photo and not any(other["id"] == photo["repeat of"] for other in photos):
            fault(f"its `repeat of`, `{photo['repeat of']}`, is no photograph")
        image = photo.get("image")
        if image is not None:
            # photos/publish.py writes this, and a page builds a picture's address from it.
            if set(image) != {"path", "widths", "pixels"} or not str(image.get("path", "")).startswith(name + "/"):
                fault("its `image` is not the `path`, `widths` and `pixels` that photos/publish.py writes")
            if photo.get("file is") == "the whole page" and crop is None:
                fault("has an `image` of a whole page with no `crop`")
        for field in ("page", "file"):
            if field in photo and not photo[field].startswith("https://"):
                fault(f"its `{field}` is not an https address")
        if "date" in photo and not DATE.fullmatch(photo["date"]):
            fault(f"its date `{photo['date']}` is not a year, a month or a day")
        if photo.get("when", "about") not in ("by", "after", "about"):
            fault(f"its `when` is `{photo['when']}`")
        if photo.get("date from", "source") not in ("source", "postmark", "reading"):
            fault(f"its `date from` is `{photo['date from']}`")

        rights = photo.get("rights", {})
        for field in rights:
            if field not in RIGHTS:
                fault(f"its rights have `{field}`, which CLAUDE.md does not describe")
        if rights.get("reason") not in REASONS:
            fault(f"its rights rest on `{rights.get('reason')}`, which is not a rule of docs/research/photographs.md")
        if rights.get("reason") == "free license":
            if rights.get("license") not in LICENSES:
                fault(f"its license `{rights.get('license')}` is not one this check knows")
            if not rights.get("credit") and rights.get("license") != "CC0 1.0":
                fault("its license asks for credit, and it gives none")
        elif "license" in rights or "credit" in rights:
            fault("has a license or a credit, and its rights do not rest on one")
        if not rights.get("evidence"):
            fault("its rights give no evidence")
        if not DATE.fullmatch(rights.get("checked", "")):
            fault("its rights do not say when they were checked")

        place = photo.get("place", {})
        for field in place:
            if field not in PLACE:
                fault(f"its place has `{field}`, which CLAUDE.md does not describe")
        if place:
            if place.get("sure") not in ("corner", "street", "area"):
                fault(f"its place is sure to `{place.get('sure')}`")
            if "town" in place and place["town"] not in towns:
                fault(f"its town `{place['town']}` is no town of data/rail/towns/")
            if "point" in place:
                east, north = place["point"]
                if place.get("sure") != "corner":
                    fault("has a point, and its place is not known to the corner")
                if not (WEST < east < EAST and SOUTH < north < NORTH):
                    fault(f"its point {place['point']} is not in the East Bay")
        for service in photo.get("services", []):
            if service not in services:
                fault(f"its service `{service}` is not in data/rail/services/")
        if photo.get("services") and place.get("sure") not in ("corner", "street"):
            fault("names services, and its place is not known to the street")
        if photo.get("services") and image and "cars" not in photo:
            fault("is shown on pages and has no `cars`, which is an empty list where no car is in view")
        for car in photo.get("cars", []):
            for field in car:
                if field not in CAR:
                    fault(f"a car of it has `{field}`, which CLAUDE.md does not describe")
            if car.get("type") not in ("tram", "train"):
                fault(f"a car of it is a `{car.get('type')}`, not a tram or a train")
            if car.get("power") not in ("horse", "cable", "steam", "electric"):
                fault(f"a car of it is moved by `{car.get('power')}`")
            if "company" in car and not (RAIL / "companies" / f"{car['company']}.json").exists():
                fault(f"a car of it is of `{car['company']}`, which is not in data/rail/companies/")
            if "service" in car and not (RAIL / "services" / f"{car['service']}.json").exists():
                fault(f"a car of it is of `{car['service']}`, which is not in data/rail/services/")
        for street in photo.get("streets", []):
            if street not in streets.get(place.get("town"), ()):
                fault(f"its street `{street}` is not a street of the network in `{place.get('town')}`")
        for company in photo.get("companies", []):
            if company not in companies:
                fault(f"its company `{company}` has no record in rail/companies/")
        for trace in photo.get("traces", []):
            if not (RAIL / "traces" / f"{trace}.json").exists():
                fault(f"its trace `{trace}` has no record in rail/traces/")
    return wrong


if __name__ == "__main__":
    found = faults()
    for line in found:
        print(line)
    if found:
        sys.exit(f"{len(found)} wrong in data/photos.json")
    print("Every photograph says why it may be published.")
