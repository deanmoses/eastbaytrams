"""Measure how close the network made from the records comes to network.json, and its map to the map built today.

from_records.py makes the network from data/rail/. This compares it with network.json line by line and field by
field, then traces it with build.py into a folder of its own and compares the three geometry files with the
committed ones. Nothing here writes into the repo, and nothing runs this. Delete it with network.json.

    python3 compare_records.py <folder> [<streets.json>]

The records name cross streets that data/streets.json lacks, since fetch.py takes its names from network.json,
and build.py cannot trace a run that ends at one. Give a street file that has them as the second argument: the
committed one with those streets added from a fetch.py run elsewhere. The map of today is then traced again
with that file, into `today/`, and compared from there, and what the street file alone moved is listed apart.

It writes into the folder:

- `network.json`, the network the adapter made, and `data/`, the geometry files traced from it;
- `differences.json`, every difference, each with `in` (`network`, or the geometry file), `field`, `what`,
  and what the old and the new hold;

and prints how many differences there are of each field. A line the adapter gave no `name` is traced with none,
and one with no `kind` as build.py's own default, a tram.

In the geometry files a line is compared by where it lies: `off` is the length in metres of one file's line that
lies farther than FAR from the other's. In data/network.geojson the properties are compared along the old lines,
every STEP metres, against the new line of the same street at that place, so a property's difference is a length.

Standard library only.
"""

import itertools
import json
import shutil
import sys
from pathlib import Path

import build
import from_records

HERE = Path(__file__).resolve().parent
FAR = 5  # metres apart at which two lines are no longer the same line
STEP = 10  # metres between the places a line is sampled at
NEAR_END = 30  # metres within which two ends are the same end
DATES = ("opened", "closed")


def flat(point):
    return build.xy_m(point)


def away(point, lines) -> float:
    """How far a point is from the nearest of some lines, in metres."""
    px, py = flat(point)
    best = float("inf")
    for line in lines:
        for a, b in itertools.pairwise(line):
            (ax, ay), (bx, by) = flat(a), flat(b)
            dx, dy = bx - ax, by - ay
            t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / ((dx * dx + dy * dy) or 1)))
            best = min(best, ((px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2) ** 0.5)
    return best


def sampled(line):
    """A line as places about STEP apart, each with the length it stands for."""
    for a, b in itertools.pairwise(line):
        length = build.metres(a, b)
        steps = max(1, round(length / STEP))
        for step in range(steps):
            t = (step + 0.5) / steps
            yield (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), length / steps


def off(lines, others) -> int:
    """The length of some lines that lies farther than FAR from the others, in metres."""
    return round(sum(length for line in lines for point, length in sampled(line) if away(point, others) > FAR))


def length(lines) -> int:
    return round(sum(build.metres(a, b) for line in lines for a, b in itertools.pairwise(line)))


def rides(line: dict) -> list[tuple]:
    """Each street a line rides, with the two names it rides it between."""
    found = []
    for run in line["runs"]:
        names = run["streets"]
        found += [(names[at], *sorted((names[at - 1], names[at + 1]))) for at in range(1, len(names) - 1)]
    return sorted(found)


def evidence(line: dict) -> list[tuple]:
    return sorted(
        {
            (street, e["basis"], e.get("source", ""))
            for run in line["runs"]
            for e in run["evidence"]
            for street in e["streets"]
        }
    )


def same_claim(old: str, new: str) -> bool:
    """A claim's id in docs/research/claims.json against the record's, which has a slash after the source."""
    return old == new.replace("/", "-")


def network_differences(old: dict, new: dict) -> list[dict]:
    """Every difference between two networks, line by line and field by field."""
    found = []

    def differs(layer, line, field, what, was=None, now=None):
        found.append(
            {"in": "network", "layer": layer, "line": line, "field": field, "what": what, "old": was, "new": now}
        )

    for key in old.keys() | new.keys():
        if key not in ("track", "routes") and old.get(key) != new.get(key):
            differs(None, None, key, "differs")
    for layer in ("track", "routes"):
        for key in ("about", "date", "geometry"):
            if old[layer].get(key) != new[layer].get(key):
                differs(layer, None, key, "differs", old[layer].get(key), new[layer].get(key))
        ours, theirs = ({line["id"]: line for line in net[layer]["lines"]} for net in (old, new))
        for name in sorted(ours.keys() - theirs.keys()):
            differs(layer, name, "line", "only in network.json")
        for name in sorted(theirs.keys() - ours.keys()):
            differs(layer, name, "line", "only in the records")
        for name in sorted(ours.keys() & theirs.keys()):
            was, now = ours[name], theirs[name]
            for field in sorted((was.keys() | now.keys()) - {"id", "runs", *DATES}):
                if field not in now:
                    differs(layer, name, field, "not made", was[field])
                elif field == "goes on at" and sorted(was[field]) == sorted(now[field]):
                    continue
                elif was.get(field) != now[field]:
                    differs(layer, name, field, "differs", was.get(field), now[field])
            if {r[0] for r in rides(was)} != {r[0] for r in rides(now)}:
                differs(
                    layer,
                    name,
                    "streets",
                    "differs",
                    sorted({r[0] for r in rides(was)}),
                    sorted({r[0] for r in rides(now)}),
                )
            if rides(was) != rides(now):
                gone = [r for r in rides(was) if r not in rides(now)]
                come = [r for r in rides(now) if r not in rides(was)]
                differs(layer, name, "rides", "differs", gone, come)
            ends = [
                sorted(end for run in line["runs"] for end in (run["streets"][0], run["streets"][-1]))
                for line in (was, now)
            ]
            if ends[0] != ends[1]:
                differs(layer, name, "run ends", "differs", ends[0], ends[1])
            for item in sorted(set(evidence(was)) - set(evidence(now))):
                differs(layer, name, "evidence", "only in network.json", item)
            for item in sorted(set(evidence(now)) - set(evidence(was))):
                differs(layer, name, "evidence", "only in the records", None, item)
            for which in DATES:
                found += dated(layer, name, which, was.get(which, []), now.get(which, []))
    return found


def dated(layer: str, name: str, which: str, was: list[dict], now: list[dict]) -> list[dict]:
    """The differences between a line's old and new entries of `opened` or `closed`."""
    found = []

    def differs(field, what, old=None, new=None, entry=None):
        found.append(
            {
                "in": "network",
                "layer": layer,
                "line": name,
                "field": f"{which}: {field}",
                "what": what,
                "old": old,
                "new": new,
                "entry": entry,
            }
        )

    def key(entry):
        return (entry["date"], entry.get("when", ""), entry.get("as", ""), entry.get("source", ""))

    left = list(now)
    for entry in was:
        # The same day from the same source, and of those the one with the same claim and the most streets shared.
        matches = [other for other in left if key(other) == key(entry)]
        matches.sort(
            key=lambda other: (
                not same_claim(entry["claim"], other.get("claim", "")),
                -len(set(entry.get("streets", [])) & set(other.get("streets", []))),
            )
        )
        label = " ".join(filter(None, key(entry)))
        if not matches:
            differs("entry", "only in network.json", entry, None, label)
            continue
        other = matches[0]
        left.remove(other)
        for field in sorted((entry.keys() | other.keys()) - {"date", "when", "as", "source"}):
            if field not in other:
                differs(field, "not made", entry[field], None, label)
            elif field not in entry:
                differs(field, "only in the records", None, other[field], label)
            elif (
                field == "claim"
                and same_claim(entry[field], other[field])
                or field == "streets"
                and sorted(entry[field]) == sorted(other[field])
            ):
                continue
            elif entry[field] != other[field]:
                differs(field, "differs", entry[field], other[field], label)
    for other in left:
        differs("entry", "only in the records", None, other, " ".join(filter(None, key(other))))
    return found


def traced(network: dict, out: Path, streets_file: Path) -> list[str]:
    """Trace a network with build.py into a folder, and return what build.py could not trace or refused."""
    (out / "data").mkdir(parents=True, exist_ok=True)
    shutil.copy(HERE / "data" / "towns.json", out / "data")
    streets = build.Streets(json.loads(streets_file.read_text()))
    for layer in build.LAYERS:
        for line in network[layer]["lines"]:
            line.setdefault("name", None)
    was, build.HERE = build.HERE, out
    try:
        done = {layer: build.geometry(network, layer, streets) for layer in build.LAYERS}
        failed = [message for layer in build.LAYERS for message in done[layer][1]]
        try:
            build.combined(network, done)
        except SystemExit as stopped:
            failed.append(f"combined: {stopped}")
    finally:
        build.HERE = was
    return failed


def parts(features: list[dict], key) -> tuple[dict, dict]:
    """A file's features, as lines and points gathered under a key of their properties."""
    lines, points = {}, {}
    for feature in features:
        where = lines if feature["geometry"]["type"] == "LineString" else points
        where.setdefault(key(feature["properties"]), []).append(feature)
    return lines, points


def shapes(features: list[dict]) -> list:
    return [feature["geometry"]["coordinates"] for feature in features]


def layer_differences(name: str, old: dict, new: dict) -> list[dict]:
    """The differences between two files of one layer: a line is one street of one line of the network."""
    found = []

    def differs(line, field, what, was=None, now=None, **more):
        found.append({"in": name, "line": line, "field": field, "what": what, "old": was, "new": now, **more})

    for key in ("date", "about"):
        if old.get(key) != new.get(key):
            differs(None, key, "differs", old.get(key), new.get(key))
    if set(old["sources"]) != set(new["sources"]):
        differs(
            None,
            "sources",
            "differs",
            sorted(set(old["sources"]) - set(new["sources"])),
            sorted(set(new["sources"]) - set(old["sources"])),
        )
    (ours, our_ends), (theirs, their_ends) = (
        parts(file["features"], lambda p: (p["id"], p.get("street") or p.get("end"))) for file in (old, new)
    )
    for key in sorted(ours.keys() | theirs.keys()):
        was, now = ours.get(key, []), theirs.get(key, [])
        line = f"{key[0]} on {key[1]}"
        if not now:
            differs(line, "line", "only in today's", metres=length(shapes(was)))
        elif not was:
            differs(line, "line", "only from the records", metres=length(shapes(now)))
        else:
            gone, come = off(shapes(was), shapes(now)), off(shapes(now), shapes(was))
            if gone or come:
                differs(
                    line,
                    "geometry",
                    "differs",
                    f"{gone} m only in today's",
                    f"{come} m only from the records",
                    metres=gone + come,
                )
            for field in sorted((was[0]["properties"].keys() | now[0]["properties"].keys()) - {"street", "id"}):
                a, b = was[0]["properties"].get(field), now[0]["properties"].get(field)
                if field == "evidence":
                    a, b = (sorted(json.dumps(e, sort_keys=True) for e in each or []) for each in (a, b))
                if a != b:
                    differs(line, field, "differs", None if field in DATES else a, None if field in DATES else b)
    for key in sorted(our_ends.keys() | their_ends.keys()):
        was, now = shapes(our_ends.get(key, [])), shapes(their_ends.get(key, []))
        line = f"{key[0]} at {key[1]}"
        for point in was:
            if not any(build.metres(point, other) <= NEAR_END for other in now):
                differs(line, "end", "only in today's", point)
        for point in now:
            if not any(build.metres(point, other) <= NEAR_END for other in was):
                differs(line, "end", "only from the records", None, point)
    return found


def combined_differences(old: dict, new: dict) -> list[dict]:
    """The differences between two files of the joined network, by where the lines lie."""
    name, found = "network.geojson", []

    def differs(line, field, what, was=None, now=None, **more):
        found.append({"in": name, "line": line, "field": field, "what": what, "old": was, "new": now, **more})

    for key in ("layers", "names"):
        if old.get(key) != new.get(key):
            differs(None, key, "differs")
    if set(old["sources"]) != set(new["sources"]):
        differs(
            None,
            "sources",
            "differs",
            sorted(set(old["sources"]) - set(new["sources"])),
            sorted(set(new["sources"]) - set(old["sources"])),
        )
    (ours, our_ends), (theirs, their_ends) = (parts(file["features"], lambda p: p.get("street")) for file in (old, new))
    for street in sorted(ours.keys() | theirs.keys()):
        was, now = ours.get(street, []), theirs.get(street, [])
        gone, come = off(shapes(was), shapes(now)), off(shapes(now), shapes(was))
        if gone:
            differs(street, "geometry", "only in today's", metres=gone)
        if come:
            differs(street, "geometry", "only from the records", metres=come)
        kinds = {kind for feature in was + now for kind in feature["properties"]["kinds"]}
        for kind in sorted(kinds):
            a, b = (shapes([f for f in each if kind in f["properties"]["kinds"]]) for each in (was, now))
            for what, metres in (("only in today's", off(a, b)), ("only from the records", off(b, a))):
                if metres:
                    differs(street, f"kind {kind}", what, metres=metres)
        # The properties, along the old lines, against the new line at the same place.
        apart: dict[tuple, float] = {}
        for feature in was:
            for point, metres in sampled(feature["geometry"]["coordinates"]):
                at = min(now, key=lambda other: away(point, [other["geometry"]["coordinates"]]), default=None)
                if at is None or away(point, [at["geometry"]["coordinates"]]) > FAR:
                    continue
                for field, a, b in properties(feature["properties"], at["properties"]):
                    apart[field, a, b] = apart.get((field, a, b), 0) + metres
        for (field, a, b), metres in apart.items():
            differs(street, field, "differs", json.loads(a), json.loads(b), metres=round(metres))
    was, now = ([f for fs in ends.values() for f in fs] for ends in (our_ends, their_ends))
    for mine, others, what in ((was, now, "only in today's"), (now, was, "only from the records")):
        for feature in mine:
            point, about = feature["geometry"]["coordinates"], feature["properties"]
            match = min(others, key=lambda other: build.metres(point, other["geometry"]["coordinates"]), default=None)
            line = (
                f"{about['end']} ({', '.join(e['id'] for e in about.get('track_lines', []) + about.get('routes', []))})"
            )
            if match is None or build.metres(point, match["geometry"]["coordinates"]) > NEAR_END:
                dot = "a dot" if about.get("last") else "no dot"
                differs(line, "end", what, point, None, dot=dot)
            elif mine is was:
                for field, a, b in properties(about, match["properties"]):
                    differs(line, f"end: {field}", "differs", json.loads(a), json.loads(b))
                for field in ("end", "last", "goes_on"):
                    if about.get(field) != match["properties"].get(field):
                        differs(line, f"end: {field}", "differs", about.get(field), match["properties"].get(field))
    return found


def properties(was: dict, now: dict):
    """The properties two features of the joined network differ in, each as (field, old, new), the values as JSON."""

    def ids(entries):
        return sorted(entry["id"] for entry in entries or [])

    def dates(entries):
        return sorted(
            json.dumps({"id": e["id"], **{w: e[w] for w in DATES if w in e}}, sort_keys=True) for e in entries or []
        )

    def names(entries):
        return sorted((e["id"], e.get("name"), e.get("kind") or e.get("route")) for e in entries or [])

    pairs = [(field, was.get(field), now.get(field)) for field in ("kinds", "layers", "town")]
    pairs.append(
        ("evidence", *(sorted(json.dumps(e, sort_keys=True) for e in each.get("evidence", [])) for each in (was, now)))
    )
    for field in ("track_lines", "routes"):
        pairs.append((f"{field}: which", ids(was.get(field)), ids(now.get(field))))
        if ids(was.get(field)) == ids(now.get(field)):
            pairs.append((f"{field}: name, kind or number", names(was.get(field)), names(now.get(field))))
            pairs.append((f"{field}: dates", dates(was.get(field)), dates(now.get(field))))
    return [(field, json.dumps(a), json.dumps(b)) for field, a, b in pairs if a != b]


if __name__ == "__main__":
    if len(sys.argv) not in (2, 3):
        raise SystemExit(__doc__)
    streets_file = Path(sys.argv[2]) if len(sys.argv) == 3 else HERE / "data" / "streets.json"
    out = Path(sys.argv[1]).resolve()
    if HERE.parents[1] in out.parents:
        raise SystemExit("give a folder outside the repo")
    old = json.loads((HERE / "network.json").read_text())
    new, lacking = from_records.network()
    out.mkdir(parents=True, exist_ok=True)
    (out / "network.json").write_text(json.dumps(new, ensure_ascii=False, indent=4) + "\n")
    found = network_differences(old, new)
    found += [{"in": "adapter", "field": "could not make", "what": message} for message in lacking]
    found += [{"in": "build", "field": "refused", "what": message} for message in traced(new, out, streets_file)]
    # With another street file the lines of today's map move too, so the map of today is traced again with it.
    today = HERE
    if len(sys.argv) == 3:
        today = out / "today"
        traced(json.loads((HERE / "network.json").read_text()), today, streets_file)
    for name in ("track-1916.geojson", "routes.geojson", "network.geojson"):
        ours, theirs = (json.loads((folder / "data" / name).read_text()) for folder in (today, out))
        found += (
            combined_differences(ours, theirs) if name == "network.geojson" else layer_differences(name, ours, theirs)
        )
        if today != HERE and name == "network.geojson":
            moved = combined_differences(json.loads((HERE / "data" / name).read_text()), ours)
            for item in moved:
                if item["field"] == "geometry":
                    found.append(
                        item
                        | {
                            "in": "the street file alone",
                            "what": item["what"].replace("from the records", "with the street file"),
                        }
                    )
    (out / "differences.json").write_text(json.dumps(found, ensure_ascii=False, indent=1) + "\n")
    counts: dict[tuple, list] = {}
    for item in found:
        count = counts.setdefault((item["in"], item["field"], item["what"] if item["in"] != "adapter" else ""), [0, 0])
        count[0] += 1
        count[1] += item.get("metres", 0)
    for (where, field, what), (count, metres) in sorted(counts.items()):
        print(f"{where:20} {field:34} {what:28} {count:5}" + (f" {metres:7} m" if metres else ""))
    print(f"{len(found)} differences, in {out / 'differences.json'}")
