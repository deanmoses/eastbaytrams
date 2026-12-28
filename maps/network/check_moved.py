"""Fail when network.json and the records in data/rail/ disagree.

The old network is being moved to data/rail/, and until the move is done both hold it. A change to a line's streets
or dates here has to be made there too, or the two drift apart. This holds them together:

- every line of the `track` layer is a track there, or the tracks REMADE lists for it, and every track there is one
  of those;
- every route, every train line and every tram line with a page in data/routes.json is a service there, and every
  service there is one of those;
- a track's or a service's runs name the same streets as the line's, end to end, and a stub's tracks lie in the
  line's streets;
- a track's days are the line's openings and closings, and a service runs from the line's first opening to its last
  closing. Where a line was remade as tracks of one street each, its streets are theirs and each of its days is on
  one of them.

HAND lists the records written by hand that differ on purpose. Delete this file with network.json.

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
}


# The lines remade as tracks of one street each, and the tracks each became. A track may be part of two lines.
REMADE = {
    "ot-telegraph": ["ot-telegraph"],
    "ot-college": ["ot-college-ave", "ot-broadway"],
    "ot-broadway-terrace": ["ot-broadway", "ot-broadway-terrace"],
    "ot-shattuck-south": ["ot-kala-bagai", "ot-shattuck-south"],
    "ot-university": ["ot-university"],
    "ot-oxford-bancroft": ["ot-university", "ot-oxford", "ot-fulton", "ot-bancroft"],
    "ot-spruce": ["ot-oxford", "ot-rose", "ot-spruce"],
    "ot-euclid": ["ot-hearst", "ot-euclid"],
}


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
    return [legs[0]["between"][0], *[tracks[leg["track"]]["street"] for leg in legs], legs[-1]["between"][1]]


def streets_of(runs: list[dict], tracks: dict) -> list[list[str]]:
    """Each run of a record as the old data writes one: its start, the streets it rides and its end."""
    return [legs_of(run, tracks) if "legs" in run else [run["start"], *run["along"], run["end"]] for run in runs]


def day(entry: dict) -> str:
    """A dated entry of the old data as a record writes a date."""
    return f"{entry['when']} {entry['date']}" if entry.get("when") else entry["date"]


def faults() -> list[str]:
    """Everything that differs between the old data and the records, one line each."""
    network = json.loads((HERE / "network.json").read_text())
    paged = {entry["id"] for entry in json.loads((HERE.parents[1] / "data" / "routes.json").read_text())["routes"]}
    tracks = {line["id"]: line for line in network["track"]["lines"]}
    services = {line["id"]: line for line in network["routes"]["lines"]}
    services |= {name: line for name, line in tracks.items() if line["kind"] != "tram" or name in paged}
    wrong = []
    rails = {path.stem: json.loads(path.read_text()) for path in sorted((RAIL / "tracks").glob("*.json"))}
    for name in REMADE:
        wrong += remade(tracks.pop(name), rails)
    made = {track for names in REMADE.values() for track in names}
    for folder, lines in (("tracks", tracks), ("services", services)):
        held = {path.stem: json.loads(path.read_text()) for path in sorted((RAIL / folder).glob("*.json"))}
        if folder == "tracks":
            held = {name: record for name, record in held.items() if name not in made}
        wrong += [
            f"{folder}/{name}: network.json has this line, and data/rail/ does not" for name in lines.keys() - held
        ]
        wrong += [
            f"{folder}/{name}: data/rail/ has this, and network.json has no such line" for name in held.keys() - lines
        ]
        for name in sorted(lines.keys() & held.keys()):
            line, record = lines[name], held[name]
            if "stub" in record:
                known = {
                    street
                    for part in record["stub"]["tracks"]
                    for street in [rails[part["track"]].get("street")]
                    + [street for run in rails[part["track"]].get("runs", []) for street in run["along"]]
                    if street
                }
                if known != {street for run in line["runs"] for street in run["streets"][1:-1]}:
                    wrong.append(
                        f"{folder}/{name}: the tracks it is known from are not in the streets network.json has"
                    )
                continue
            runs = (
                record["runs"]
                if folder == "tracks"
                else [run for routing in record["routings"] for run in routing["runs"]]
            )
            if streets_of(runs, rails) != [run["streets"] for run in line["runs"]]:
                wrong.append(f"{folder}/{name}: its runs do not name the streets network.json does")
            if (folder, name) in HAND:
                continue
            opened, closed = line.get("opened", []), line.get("closed", [])
            if folder == "tracks":
                theirs = sorted(moment["date"] for use in record.get("use", []) for moment in use["when"].values())
                if theirs != sorted(day(entry) for entry in opened + closed):
                    wrong.append(f"{folder}/{name}: its days are not the openings and closings network.json has")
                continue
            life = record.get("when", {})
            first = min((entry["date"] for entry in opened), default=None)
            last = max((entry["date"] for entry in closed), default=None)
            for end, ours in (("from", first), ("to", last)):
                theirs = life.get(end, {}).get("date", "").split(" ")[-1] or None
                if theirs != ours:
                    wrong.append(f"{folder}/{name}: its `{end}` is {theirs}, and network.json has {ours}")
    return wrong


if __name__ == "__main__":
    found = faults()
    for fault in found:
        print(fault)
    print(f"{len(found)} differences between network.json and data/rail/")
    sys.exit(1 if found else 0)
