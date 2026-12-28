"""Fail when network.json and the records in data/rail/ disagree.

The old network is being moved to data/rail/, and until the move is done both hold it. A change to a line's streets
or dates here has to be made there too, or the two drift apart. This holds them together:

- every line of the `track` layer was remade as tracks of one street each, which remade.json lists. The line's
  streets are theirs, and each of its days is on one of them;
- every other track there is one a service rides;
- every route, every train line and every tram line with a page in data/routes.json is a service there, and every
  service there is one of those;
- a service's legs name the same streets as the line's, end to end, and a stub's tracks lie in the line's streets;
- a service that is no stub runs from the line's first opening to its last closing.

HAND lists the records written by hand that differ on purpose. Delete this file and remade.json with network.json.

    python3 check_moved.py

Standard library only. `scripts/lint.sh` runs it.
"""

import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
RAIL = HERE.parents[1] / "data" / "rail"

# Records written by hand whose days differ from the line's, each with why.
HAND = {
    ("tracks", "ot-shattuck-south"): "The 1891 opening is held as about May 12: the paper says three days, not a day.",
    ("tracks", "key-40th"): "The 1931 closing is the trams' last day, held on the service: the trains ran on.",
}


# The lines remade as tracks of one street each, and the tracks each became. A track may be part of two lines.
REMADE = json.loads((HERE / "remade.json").read_text())["lines"]


def day(entry: dict) -> str:
    """A dated entry of the old data as a record writes a date."""
    return f"{entry['when']} {entry['date']}" if entry.get("when") else entry["date"]


def remade(line: dict, held: dict) -> list[str]:
    """What is wrong between a line and the tracks of one street each that it was remade as."""
    name, tracks = line["id"], [held[track] for track in REMADE[line["id"]] if track in held]
    wrong = [
        f"tracks/{track}: REMADE names it for {name}, and data/rail/ has no such track"
        for track in REMADE[name]
        if track not in held
    ]
    ours = {street for run in line["runs"] for street in run["streets"][1:-1]}
    if ours != {track.get("street") for track in tracks}:
        wrong.append(f"tracks/{name}: the tracks it was remade as are not in the streets network.json has")
    theirs = {moment["date"] for track in tracks for use in track.get("use", []) for moment in use["when"].values()}
    if ("tracks", name) not in HAND:
        for entry in line.get("opened", []) + line.get("closed", []):
            if day(entry) not in theirs:
                wrong.append(f"tracks/{name}: none of the tracks it was remade as has its day {day(entry)}")
    return wrong


def legs_of(run: dict, tracks: dict) -> list[str]:
    """A run of legs as the old data writes a run: where it starts, each track's street, and where it ends."""
    legs = run["legs"]
    streets = [tracks[leg["track"]]["street"] for leg in legs]
    # Two legs in one street, where one track ends and the next begins, are one street of the old data.
    once = [street for at, street in enumerate(streets) if at == 0 or street != streets[at - 1]]
    return [legs[0]["between"][0], *once, legs[-1]["between"][1]]


def faults() -> list[str]:
    """Everything that differs between the old data and the records, one line each."""
    network = json.loads((HERE / "network.json").read_text())
    paged = {entry["id"] for entry in json.loads((HERE.parents[1] / "data" / "routes.json").read_text())["routes"]}
    lines = {line["id"]: line for line in network["track"]["lines"]}
    rails = {path.stem: json.loads(path.read_text()) for path in sorted((RAIL / "tracks").glob("*.json"))}
    held = {path.stem: json.loads(path.read_text()) for path in sorted((RAIL / "services").glob("*.json"))}
    wrong = [
        f"tracks/{name}: network.json has this line, and remade.json does not" for name in lines.keys() - REMADE.keys()
    ]
    for name in sorted(lines.keys() & REMADE.keys()):
        wrong += remade(lines[name], rails)
    # A track no line was remade as is one a route rode where the old data has no track.
    ridden = {
        leg["track"]
        for service in held.values()
        for routing in service.get("routings", [])
        for run in routing["runs"]
        for leg in run["legs"]
    }
    made = {track for names in REMADE.values() for track in names}
    wrong += [
        f"tracks/{name}: no line of network.json was remade as it, and no service rides it"
        for name in rails.keys() - made - ridden
    ]

    services = {line["id"]: line for line in network["routes"]["lines"]}
    services |= {name: line for name, line in lines.items() if line["kind"] != "tram" or name in paged}
    wrong += [
        f"services/{name}: network.json has this line, and data/rail/ does not" for name in services.keys() - held
    ]
    wrong += [
        f"services/{name}: data/rail/ has this, and network.json has no such line" for name in held.keys() - services
    ]
    for name in sorted(services.keys() & held.keys()):
        line, record = services[name], held[name]
        if "stub" in record:
            known = {rails[part["track"]]["street"] for part in record["stub"]["tracks"]}
            if known != {street for run in line["runs"] for street in run["streets"][1:-1]}:
                wrong.append(f"services/{name}: the tracks it is known from are not in the streets network.json has")
            continue
        runs = [legs_of(run, rails) for routing in record["routings"] for run in routing["runs"]]
        if runs != [run["streets"] for run in line["runs"]]:
            wrong.append(f"services/{name}: its legs do not name the streets network.json does")
        if ("services", name) in HAND:
            continue
        life = record.get("when", {})
        first = min((entry["date"] for entry in line.get("opened", [])), default=None)
        last = max((entry["date"] for entry in line.get("closed", [])), default=None)
        for end, ours in (("from", first), ("to", last)):
            theirs = life.get(end, {}).get("date", "").split(" ")[-1] or None
            if theirs != ours:
                wrong.append(f"services/{name}: its `{end}` is {theirs}, and network.json has {ours}")
    return wrong


if __name__ == "__main__":
    found = faults()
    for fault in found:
        print(fault)
    print(f"{len(found)} differences between network.json and data/rail/")
    sys.exit(1 if found else 0)
