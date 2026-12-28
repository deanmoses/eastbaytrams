"""Make the content of network.json from the records in data/rail/ and data/evidence/.

A proof, and nothing runs it: the build still reads network.json. It shows how much of that file the records can
give, and compare_records.py measures the rest. Delete both with network.json.

`network()` returns a network in the shape build.py takes, and a list of what it could not make.

- **The routes layer** is every service with a routing dated to one day, and that day is the layer's.
- **The track layer** is the lines remade.json lists, each put together again from the tracks it names. A line
  that is a service with a routing rides what its legs say. Any other rides each of its tracks from end to end,
  or between the cross streets its stub gives.
- **Taken from network.json, unchanged,** is only what is no network data: `about`, `places`, `also called`,
  `names`, and each layer's `about` and `geometry`. The track layer's `date` is taken too, since no record holds it.
- **What the records do not hold is left out,** with no default: a line of track's `name` where it is no named
  service, its `caveat` where it is no service, `note`, and a dated entry's `note`, `from` and most of `part`.

How each field is made is in the function that makes it. Four readings are the adapter's own, since no field
holds them:

- a claim marked `unnamed`, or any claim of a basis marked `inferred`, is `inferred`, any other `read`, and a basis
  with no claim `guessed`; a track's `stretches` are not read yet;
- a train of the company `key-system` is kind `key`, and of `southern-pacific` kind `sp`;
- a day that rests on several claims is given the first, since the old data has one claim to a day;
- a dated fact holds for a whole street of a line when it has no `between` and no `part`, or its `between` is
  the two ends the line rides the track between, and the line rides that street on no other track.

    python3 from_records.py            # prints the network as JSON

Standard library only.
"""

import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
DATA = HERE.parents[1] / "data"

# What is taken from network.json unchanged, at the top and in each layer.
KEPT = ("about", "places", "also called", "names")
LAYER_KEPT = ("about", "geometry")
# The old data's word for a train, by the company that ran it.
TRAINS = {"key-system": "key", "southern-pacific": "sp"}


def folder(*parts: str) -> dict[str, dict]:
    """Every record under a folder of data/, by its id."""
    return {
        record["id"]: record
        for path in sorted(DATA.joinpath(*parts).rglob("*.json"))
        if (record := json.loads(path.read_text()))
    }


class Records:
    """The records, and what the adapter reads off them."""

    def __init__(self):
        self.tracks = folder("rail", "tracks")
        self.services = folder("rail", "services")
        self.companies = folder("rail", "companies")
        self.claims = folder("evidence", "claims")
        self.lacking: list[str] = []
        # Which services name each track, in a leg or a stub.
        self.riders: dict[str, set[str]] = {}
        for name, service in self.services.items():
            for track in self.named(service):
                self.riders.setdefault(track, set()).add(name)

    @staticmethod
    def named(service: dict) -> list[str]:
        """The tracks a service names, in its legs or its stub."""
        legs = [leg for routing in service.get("routings", []) for run in routing["runs"] for leg in run["legs"]]
        return [part["track"] for part in legs + service.get("stub", {}).get("tracks", [])]

    def kind(self, service: dict) -> str | None:
        """A service's kind as the old data writes it: `tram`, or the train's company."""
        if service["type"] == "tram":
            return "tram"
        return TRAINS.get(service["operators"][0]["company"])

    def company(self, holder: dict) -> str:
        """A company's name on the day an owner or operator entry is dated, or its plain name."""
        company = self.companies[holder["company"]]
        on = holder.get("when", {}).get("on", {}).get("date")
        for name in company.get("names", []) if on else []:
            when = {end: moment["date"].split(" ")[-1] for end, moment in name.get("when", {}).items()}
            if when.get("on") == on or (
                ("from" in when or "to" in when) and when.get("from", on) <= on <= when.get("to", on)
            ):
                return name["name"]
        return company["name"]

    def evidence(self, basis: dict) -> set[tuple[str, str | None]]:
        """A basis as the old data's evidence: (basis, source) for each source it names, or a guess."""
        found = set()
        for claim in basis.get("claims", []):
            unnamed = basis.get("inferred") or self.claims[claim].get("unnamed")
            found.add(("inferred" if unnamed else "read", self.claims[claim]["source"]))
        return found or {("guessed", None)}

    def entry(self, moment: dict, power: str | None = None) -> dict:
        """A dated fact as an entry of `opened` or `closed`, without its `part` and `streets`."""
        *when, date = moment["date"].split(" ")
        entry = {"date": date}
        if when:
            entry["when"] = when[0]
        if power:
            entry["as"] = power
        # The old data has one claim to a day. Where a record names several, the first is the one the day is read from.
        claims = moment["basis"].get("claims", [])
        if claims:
            claim = self.claims[claims[0]]
            entry |= {"claim": claim["id"], "source": claim["source"], "url": claim["url"]}
        return entry


def chained(rides: list[tuple[str, list[str]]]) -> list[tuple[list[str], list[str]]]:
    """Rides of one street each, as (track, [end, street, end]), joined into runs wherever one ends in the next
    one's street. Returns each run's names and its tracks.

    The records do not say which tracks of a line made one run, so this joins all that can be joined.
    """
    runs = [(names, [track]) for track, names in rides]
    while True:
        for i, j in ((i, j) for i in range(len(runs)) for j in range(len(runs)) if i != j):
            for first in (runs[i][0], runs[i][0][::-1]):
                for second in (runs[j][0], runs[j][0][::-1]):
                    if first[-1] == second[1] and second[0] == first[-2]:
                        new = first[:-1] + second[1:]
                    elif first[-2] == second[1] and first[-1] == second[0]:
                        new = first[:-1] + second[2:]
                    else:
                        continue
                    both = (new, runs[i][1] + runs[j][1])
                    runs = [run for at, run in enumerate(runs) if at not in (i, j)] + [both]
                    break
                else:
                    continue
                break
            else:
                continue
            break
        else:
            return runs


def grouped(found: dict[str, set[tuple[str, str | None]]], streets: list[str]) -> list[dict]:
    """A run's evidence, one entry for each basis and source with the streets it covers."""
    entries: dict[tuple[str, str | None], list[str]] = {}
    for street in dict.fromkeys(streets):
        for key in sorted(found[street], key=str):
            entries.setdefault(key, []).append(street)
    return [
        {"basis": basis, **({"source": source} if source else {}), "streets": covered}
        for (basis, source), covered in entries.items()
    ]


def line_of(records: Records, name: str, tracks: list[str] | None) -> dict:
    """One line. `tracks` is what remade.json names for a line of the track layer, and None for a route."""
    service = records.services.get(name)
    line: dict = {"id": name}
    runs, rides = [], []  # rides: (track, the two ends the line rides it between)
    goes_on: list[str] = []  # the ends that are no real end
    if service and "routings" in service:
        for run in (run for routing in service["routings"] for run in routing["runs"]):
            legs = run["legs"]
            streets = [records.tracks[leg["track"]]["street"] for leg in legs]
            once = [street for at, street in enumerate(streets) if at == 0 or street != streets[at - 1]]
            found: dict[str, set] = {}
            for leg, street in zip(legs, streets):
                found.setdefault(street, set()).update(records.evidence(leg.get("basis") or run["basis"]))
                rides.append((leg["track"], leg["between"]))
            runs.append(
                {"streets": [legs[0]["between"][0], *once, legs[-1]["between"][1]], "evidence": grouped(found, once)}
            )
            goes_on += [end["at"] for end in run.get("goes on", [])]
    else:
        given = {}
        for part in (service or {}).get("stub", {}).get("tracks", []):
            given.setdefault(part["track"], []).append(part.get("between"))
        for track in tracks or []:
            record = records.tracks[track]
            for between in given.get(track, [None]):
                rides.append((track, between or [record["from"], record["to"]]))
        joined = chained(
            [(track, [between[0], records.tracks[track]["street"], between[1]]) for track, between in rides]
        )
        for streets, parts in joined:
            found = {}
            for track in parts:
                record = records.tracks[track]
                found.setdefault(record["street"], set()).update(records.evidence(record["basis"]))
                # A track's end that the rails went on from is the line's where the run ends there too.
                goes_on += [end["at"] for end in record.get("goes on", []) if end["at"] in (streets[0], streets[-1])]
            runs.append({"streets": streets, "evidence": grouped(found, streets[1:-1])})

    # The name and number: a service's, where it has them.
    names = (service or {}).get("names", [])
    if names:
        line |= {"no": names[0]["number"]} if "number" in names[0] else {}
        line["name"] = names[0]["name"]
    else:
        records.lacking.append(f"{name}: no name")

    # The kind: the service's own, or that of the services that name the line's tracks.
    if service:
        kinds = {records.kind(service)}
    else:
        kinds = {records.kind(records.services[rider]) for track, _ in rides for rider in records.riders.get(track, ())}
    if len(kinds) == 1 and None not in kinds:
        line["kind"] = kinds.pop()
    else:
        records.lacking.append(f"{name}: no one kind, of {sorted(map(str, kinds))}")

    # The company: a route's operator, and for a line of track the first owner of its rails.
    if tracks is None:
        holders = {records.company(service["operators"][0])}
    else:
        holders = {records.company(records.tracks[track]["owners"][0]) for track, _ in rides}
    if len(holders) == 1:
        line["company"] = holders.pop()
    else:
        records.lacking.append(f"{name}: no one company, of {sorted(holders)}")

    # The days: every dated fact of every track it rides, and the service's own first and last day where no
    # track holds the same claim.
    ridden = [records.tracks[track]["street"] for track, _ in rides]
    dated: dict[str, list[dict]] = {"opened": [], "closed": []}
    for track, between in dict.fromkeys((track, tuple(between)) for track, between in rides):
        record = records.tracks[track]
        for use in record.get("use", []):
            whole = "part" not in use and set(use.get("between", between)) in (
                set(between),
                {record["from"], record["to"]},
            )
            for end, which in (("from", "opened"), ("to", "closed")):
                if end not in use["when"]:
                    continue
                entry = records.entry(use["when"][end], use.get("power") if end == "from" else None)
                if "part" in use:
                    entry["part"] = use["part"]
                if whole and ridden.count(record["street"]) == 1:
                    entry["streets"] = [record["street"]]
                dated[which].append(entry)
    for end, which in (("from", "opened"), ("to", "closed")):
        moment = (service or {}).get("when", {}).get(end)
        if moment and "routings" in service:
            entry = records.entry(moment)
            if entry.get("claim") not in {other.get("claim") for other in dated[which]}:
                dated[which].append(entry | {"streets": list(dict.fromkeys(ridden))})
    for which, entries in dated.items():
        # One claim's day on several streets is one entry of the old data, with its streets.
        merged: list[dict] = []
        for entry in entries:
            same = [
                m
                for m in merged
                if "streets" in m and "streets" in entry and {**m, "streets": 0} == {**entry, "streets": 0}
            ]
            if same:
                same[0]["streets"] += [street for street in entry["streets"] if street not in same[0]["streets"]]
            else:
                merged.append(entry)
        if merged:
            line[which] = merged
    # A route is drawn in part where its routing says it lacks something, or a run goes on from an end.
    if tracks is None:
        routings = service["routings"]
        partly = any(
            "incomplete" in routing or any("goes on" in run for run in routing["runs"]) for routing in routings
        )
        line["drawn"] = "part" if partly else "all"
    if "caveat" in (service or {}).get("page", {}):
        line["caveat"] = service["page"]["caveat"]
    if goes_on:
        line["goes on at"] = list(dict.fromkeys(goes_on))
    line["runs"] = runs
    return line


def network() -> tuple[dict, list[str]]:
    """The network as build.py takes it, and what could not be made."""
    old = json.loads((HERE / "network.json").read_text())
    remade = json.loads((HERE / "remade.json").read_text())["lines"]
    records = Records()
    made: dict = {key: old[key] for key in KEPT}
    for layer in ("track", "routes"):
        made[layer] = {key: old[layer][key] for key in LAYER_KEPT}
    made["track"]["date"] = old["track"]["date"]
    made["track"]["lines"] = [line_of(records, name, tracks) for name, tracks in sorted(remade.items())]
    days = {
        routing["when"]["on"]["date"]: None
        for service in records.services.values()
        for routing in service.get("routings", [])
        if "when" in routing
    }
    if len(days) != 1:
        raise SystemExit(f"the routings are dated to {len(days)} days, and the routes layer is one day's")
    made["routes"]["date"] = next(iter(days))
    routes = [
        name for name, service in records.services.items() if any("when" in r for r in service.get("routings", []))
    ]
    made["routes"]["lines"] = [line_of(records, name, None) for name in routes]
    return made, records.lacking


if __name__ == "__main__":
    made, lacking = network()
    json.dump(made, sys.stdout, ensure_ascii=False, indent=4)
    for message in lacking:
        print(message, file=sys.stderr)
