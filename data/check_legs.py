"""Check that every track's ends mark a spot on its street, and that every leg lies on the track it names.

A track in `rail/tracks/` is rails in one `street`, `from` one cross street or place `to` another. A
service's leg names a track and the two cross streets it rode `between`, and so do a dated fact in a
track's `use`, a stretch of a track's `stretches` and a track of a stub. Nothing in the records' schemas holds
those names to the street:
a track once ended at a street that never meets its own, and five stopped short of where a route rode.

This checks them by name and order, not by drawing lines. It lays each street out as the address
files have it, block by block, and finds how far along it each cross street meets it. It refuses:

- a track end or a `between` that does not meet the track's street, or meets it at several spots
  with nothing to choose between them;
- a track whose two ends are one spot;
- a `between` that lies beyond its track's ends, or whose two names are one spot;
- a `between` of a track's `use` or `stretches` that runs against the track's `from` and `to`;
- two of a track's `stretches` that lie over each other;
- two tracks that lie over each other in one street and do not name each other in `beside`;
- two of a track's `use` entries that give one stretch of it two last days;
- a part of a track that no service's leg and no stub covers;
- a leg that begins far from where the leg before it ends, though the two name the same corner;
- a routing whose runs stand apart, where a piece has no `goes on` and the routing no `incomplete`;
- a historic name of a street, in `rail/streets/`, in a town the street does not run in, or `between` two
  names that do not both meet the street, or that are one spot on it.

Run it from anywhere after changing a track or a service:

    python3 check_legs.py

Standard library only. `scripts/lint.sh` runs it. `legs-accepted.json` lists the faults that are
known and let stand, each with a reason, and the check fails on an entry that no longer matches one.
Mend a record in preference to listing its fault, and list one only after looking at the corner: most of
those listed are streets since cut or rebuilt. A newer year of the Census in the address files can turn up
a fault that no record caused.

When this refuses something new, add a case to `test_check_legs.py`: the real records have almost no
faults, so they cannot show that the check still sees one.

It reads today's streets, from `maps/addresses/data/`, and the places, the ways off the streets and the
second names of streets from `maps/network/settings.json`. It cannot show that rails lay where a record
says: only that the record names a stretch of street that is there.
"""

import heapq
import json
import math
import sys
from collections import defaultdict
from itertools import combinations, pairwise
from pathlib import Path

HERE = Path(__file__).parent
ADDRESSES = HERE.parent / "maps/addresses/data"
SETTINGS = HERE.parent / "maps/network/settings.json"
ACCEPTED = HERE / "legs-accepted.json"

# All in metres.
# Two junctions of one street this near are joined: the two roadways of a divided street at a cross street.
ROADWAYS = 40
# Two pieces of one street whose ends come this near are one street with a gap: a freeway or a square lies between.
# The map build's own figure, GAP in maps/network/build.py.
GAP = 420
# A cross street that comes this near a street meets it, though the Census gives the two no junction in common.
MEETS = 35
# One cross street's junctions along a street within this of each other are one spot: a wide or divided corner.
CORNER = 120
# A place in words may lie this far from its street, which stops at its nearest point to the place.
PLACE = 400
# A `between` may lie this far beyond its track's end, and two legs may join this far apart: the Census draws
# some corners that wide. So a track cut short by less than this, a short block, is not caught.
SLACK = 70
# Two names closer along a street than this are one spot.
SPOT = 30

M_PER_DEG = 111_320
M_SQUASH = math.cos(math.radians(37.8))

FAULTS = ("apart", "one spot", "several spots", "beyond", "legs apart")


def metres(a, b):
    return math.hypot((a[0] - b[0]) * M_PER_DEG * M_SQUASH, (a[1] - b[1]) * M_PER_DEG)


def nearest_on(point, a, b):
    """The point of the block from a to b nearest to `point`, as its share of the way from a to b."""
    ax, ay = a[0] * M_SQUASH, a[1]
    dx, dy = b[0] * M_SQUASH - ax, b[1] - ay
    length = dx * dx + dy * dy
    if length == 0:
        return 0.0
    return max(0.0, min(1.0, ((point[0] * M_SQUASH - ax) * dx + (point[1] - ay) * dy) / length))


def along(a, b, share):
    return (a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share)


def read(path):
    return json.loads(path.read_text())


class Streets:
    """Today's streets, by the Census's name: each a set of blocks, and each block two junctions."""

    def __init__(self, blocks, also, places):
        """`blocks` is each name's set of (place, one end, other end), `also` each street's other names, and
        `places` each place's point."""
        self.blocks = blocks
        self.also = also
        self.places = places
        self.laid = {}

    @classmethod
    def read(cls):
        blocks = defaultdict(set)
        for place in read(ADDRESSES / "places.json"):
            file = read(ADDRESSES / place["file"])
            for name, its in file["streets"].items():
                for block in its:
                    blocks[name].add((file["place"], (block[0], block[1]), (block[2], block[3])))
        settings = read(SETTINGS)
        cls.add_own_ground(blocks, settings["own ground"])
        return cls(blocks, settings["also called"], settings["places"])

    @staticmethod
    def add_own_ground(blocks, ways):
        """Adds the ways that rails took off the streets, each point to the next as a block, in no town."""
        for name, pieces in ways.items():
            for piece in pieces:
                blocks[name].update((None, tuple(a), tuple(b)) for a, b in pairwise(piece["points"]))

    def of(self, name, town=None):
        """The blocks of a street, with those the Census files under its other names, in one town or in all."""
        return {
            (a, b)
            for each in [name, *self.also.get(name, [])]
            for place, a, b in self.blocks.get(each, ())
            if town is None or place == town
        }

    def lay(self, name, town):
        if (name, town) not in self.laid:
            self.laid[name, town] = Street(self.of(name, town))
        return self.laid[name, town]


class Street:
    """One street laid out: which piece each junction is in, and how far along its piece it is.

    A piece is all of the street that hangs together, gaps of up to GAP bridged. Streets of one name in
    two parts of a town, or in two towns, are two pieces. How far along is the shortest way, by the
    street's own blocks, from the end of the piece that is farthest from everything.
    """

    def __init__(self, blocks):
        self.blocks = sorted(blocks)
        nodes = sorted({node for block in self.blocks for node in block})
        links = defaultdict(dict)
        for a, b in self.blocks:
            links[a][b] = links[b][a] = metres(a, b)

        group = {node: node for node in nodes}

        def find(node):
            while group[node] != node:
                group[node] = group[group[node]]
                node = group[node]
            return node

        for a, b in self.blocks:
            group[find(a)] = find(b)
        # The nearest pairs first, so a gap is bridged once, at its narrowest.
        near = sorted(
            (metres(a, b), a, b)
            for at, a in enumerate(nodes)
            for b in nodes[at + 1 :]
            if b not in links[a] and metres(a, b) <= GAP
        )
        for far, a, b in near:
            if far <= ROADWAYS or find(a) != find(b):
                links[a][b] = links[b][a] = far
                group[find(a)] = find(b)

        self.piece = {node: find(node) for node in nodes}
        self.along = {}
        pieces = defaultdict(list)
        for node in nodes:
            pieces[self.piece[node]].append(node)
        for members in pieces.values():
            first = self.shortest(links, members[0])
            end = max(members, key=lambda node: (first[node], node))
            self.along.update(self.shortest(links, end))

    @staticmethod
    def shortest(links, start):
        far = {start: 0.0}
        heap = [(0.0, start)]
        while heap:
            so_far, node = heapq.heappop(heap)
            if so_far > far[node]:
                continue
            for other, length in links[node].items():
                if so_far + length < far.get(other, math.inf):
                    far[other] = so_far + length
                    heapq.heappush(heap, (so_far + length, other))
        return far

    def nearest(self, point):
        """The street's nearest point to `point`: how far off, its piece, how far along, and where."""
        best = None
        for a, b in self.blocks:
            share = nearest_on(point, a, b)
            at = along(a, b, share)
            off = metres(point, at)
            if best is None or off < best[0]:
                best = (off, self.piece[a], self.along[a] + (self.along[b] - self.along[a]) * share, at)
        return best


class Check:
    def __init__(self, streets, tracks, services, accepted, named=()):
        self.streets = streets
        self.named = named
        self.tracks = {track["id"]: track for track in tracks}
        self.services = services
        self.accepted = accepted
        self.used = set()
        self.wrong = []
        self.placed = {}

    @classmethod
    def read(cls):
        tracks = [read(path) for path in sorted((HERE / "rail/tracks").glob("*.json"))]
        services = [read(path) for path in sorted((HERE / "rail/services").glob("*.json"))]
        named = [read(path) for path in sorted((HERE / "rail/streets").glob("*.json"))]
        return cls(Streets.read(), tracks, services, read(ACCEPTED), named)

    def say(self, text):
        """Records what is wrong, once however many legs come upon it."""
        if text not in self.wrong:
            self.wrong.append(text)

    def fault(self, fault, track, name, text):
        """Records a fault, unless the list of those let stand has it. Says whether it is let stand.

        Two streets that stand apart are one entry for both, whichever track's street each is.
        """
        streets = sorted([self.tracks[track]["street"], name])
        for at, entry in enumerate(self.accepted):
            if entry.get("fault") != fault:
                continue
            if fault == "apart":
                same = sorted(entry.get("streets", [])) == streets
            else:
                same = (entry.get("track"), entry.get("name")) == (track, name)
            if same:
                self.used.add(at)
                return True
        self.say(text)
        return False

    def spots(self, track, name):
        """Where a cross street or place meets a track's street: a list of (piece, how far along, where, sure).

        `sure` is false where the spot is only the street's nearest point to a place or to a street that stands
        apart from it. None where it does not meet it, which is recorded.
        """
        street = self.streets.lay(track["street"], track.get("town"))
        where = f"`{track['street']}`" + (f" in {track['town']}" if "town" in track else "")
        if name in self.streets.places:
            off, piece, far, at = street.nearest(self.streets.places[name])
            if off > PLACE:
                self.say(f"track {track['id']}: the place `{name}` is {off:.0f} m from {where}")
                return None
            return [(piece, far, at, False)]
        cross = self.streets.of(name)
        if not cross:
            self.say(
                f"track {track['id']}: `{name}` is no street of maps/addresses/data/ and no place of "
                "maps/network/settings.json"
            )
            return None
        junctions = {node for block in cross for node in block}
        met = sorted((street.piece[node], street.along[node], node) for node in street.along if node in junctions)
        if not met:
            # The two streets share no junction. Take where they come nearest: an end of either, on the other.
            reaches = [street.nearest(node) for node in junctions]
            for node in street.along:
                for a, b in cross:
                    at = along(a, b, nearest_on(node, a, b))
                    reaches.append((metres(node, at), street.piece[node], street.along[node], node))
            off, piece, far, at = min(reaches)
            text = f"track {track['id']}: `{name}` does not meet {where}: they come no nearer than {off:.0f} m"
            if off > MEETS and not self.fault("apart", track["id"], name, text):
                return None
            return [(piece, far, at, off <= MEETS)]
        spots = []
        for piece, far, node in met:
            if spots and spots[-1][0] == piece and far - spots[-1][2] <= CORNER:
                spots[-1][2] = far
                spots[-1][3].append(node)
            else:
                spots.append([piece, far, far, [node]])
        return [
            (piece, (low + high) / 2, tuple(sum(node[axis] for node in nodes) / len(nodes) for axis in (0, 1)), True)
            for piece, low, high, nodes in spots
        ]

    def place_track(self, track):
        """Finds a track's two ends on its street, and keeps them for the legs."""
        street = self.streets.lay(track["street"], track.get("town"))
        if not street.blocks:
            town = f" in {track['town']}" if "town" in track else ""
            self.say(f"track {track['id']}: maps/addresses/data/ has no street `{track['street']}`{town}")
            return
        start, end = self.spots(track, track["from"]), self.spots(track, track["to"])
        if start is None or end is None:
            return
        ways = [(a, b) for a in start for b in end if a[0] == b[0]]
        ways.sort(key=lambda way: abs(way[0][1] - way[1][1]))
        several = track["from"] if len(start) > 1 else track["to"]
        if len(ways) != 1:
            text = self.several(track, start, end, ways)
            if not ways:
                self.say(text)
                return
            # Let stand, the nearer is taken, as the map build takes the shortest run.
            if not self.fault("several spots", track["id"], several, text):
                return
        (piece, a, *_), (_, b, *_) = ways[0]
        if abs(a - b) < SPOT:
            text = f"track {track['id']}: `{track['from']}` and `{track['to']}` meet `{track['street']}` at one spot"
            if not self.fault("one spot", track["id"], track["to"], text):
                return
        self.placed[track["id"]] = (piece, a, b)

    @staticmethod
    def several(track, start, end, ways):
        return (
            f"track {track['id']}: `{track['from']}` meets `{track['street']}` at {len(start)} "
            f"{'spot' if len(start) == 1 else 'spots'} and `{track['to']}` at {len(end)}, which mark "
            f"{len(ways)} stretches of it and not one"
            + ("" if "town" in track or not ways else ": a `town` may tell them apart")
        )

    def between(self, track_id, pair, whose):
        """Finds a `between` on its track. Returns how far along its two names are and where, or None."""
        if track_id not in self.placed:
            return None
        track = self.tracks[track_id]
        piece, start, end = self.placed[track_id]
        low, high = min(start, end) - SLACK, max(start, end) + SLACK
        ends = f"`{track['from']}` to `{track['to']}`"
        choices = []
        for name in pair:
            spots = self.spots(track, name)
            if spots is None:
                return None
            on_piece = [spot for spot in spots if spot[0] == piece]
            inside = [spot for spot in on_piece if low <= spot[1] <= high]
            if len(inside) > 1:
                text = (
                    f"{whose}: `{name}` meets `{track['street']}` at {len(inside)} spots between the ends of "
                    f"track {track_id}, {ends}"
                )
                if not self.fault("several spots", track_id, name, text):
                    return None
            if not inside:
                far = min((min(abs(spot[1] - start), abs(spot[1] - end)) for spot in on_piece), default=None)
                how = "meets another stretch of the street" if far is None else f"is {far:.0f} m beyond its end"
                text = f"{whose}: `{name}` is not on track {track_id}, {ends}: it {how}"
                if far is None or not self.fault("beyond", track_id, name, text):
                    return None
                inside = [min(on_piece, key=lambda spot: min(abs(spot[1] - start), abs(spot[1] - end)))]
            choices.append(inside)
        # Where a name let stand has several spots, the two that lie nearest each other, as a track's ends are taken.
        found = min(((a, b) for a in choices[0] for b in choices[1]), key=lambda two: abs(two[0][1] - two[1][1]))
        if abs(found[0][1] - found[1][1]) < SPOT:
            text = f"{whose}: `{pair[0]}` and `{pair[1]}` are one spot on track {track_id}"
            self.fault("one spot", track_id, pair[1], text)
        return found

    def overlaps(self):
        """Refuses two tracks that lie over each other in one street and do not name each other in `beside`.

        One company's rails in a street are one track, so two records over one stretch are one set of rails held
        twice, unless they are two companies' rails side by side, and then each says so.
        """
        lying = defaultdict(list)
        for name, (piece, start, end) in self.placed.items():
            track = self.tracks[name]
            lying[track["street"], track.get("town"), piece].append((min(start, end), max(start, end), name))
        for (street, *_), tracks in lying.items():
            for (low, high, one), (other_low, other_high, other) in combinations(sorted(tracks), 2):
                shared = min(high, other_high) - max(low, other_low)
                # `site/check-data.ts` refuses a `beside` that only one of the two has.
                beside = other in self.tracks[one].get("beside", []) or one in self.tracks[other].get("beside", [])
                if shared > SLACK and not beside:
                    self.say(
                        f"tracks {one} and {other}: {shared:.0f} m of `{street}` is in both, and neither names "
                        "the other in `beside`"
                    )

    def last_days(self, track):
        """Refuses two of a track's `use` entries that give one stretch of it two last days.

        Rails close once. A second day on the same stretch is another fact: a service's last day, which goes on the
        service, or a part of the track, which says `between` which streets. Two kinds of `power` each have
        their own last day, and an entry in `part` is not placed, so neither is held to this.
        """
        if track["id"] not in self.placed:
            return
        _, start, end = self.placed[track["id"]]
        ended = []
        for entry in track.get("use", []):
            if "to" not in entry.get("when", {}) or "part" in entry:
                continue
            span, where = sorted((start, end)), "the whole of it"
            if "between" in entry:
                found = self.between(track["id"], entry["between"], f"track {track['id']}: a `use` entry")
                if not found:
                    continue
                span = sorted((found[0][1], found[1][1]))
                where = f"`{entry['between'][0]}` to `{entry['between'][1]}`"
            day = entry["when"]["to"]["date"]
            for other_span, other_day, other_where, power in ended:
                shared = min(span[1], other_span[1]) - max(span[0], other_span[0])
                if power == entry.get("power") and other_day != day and shared > SLACK:
                    self.say(
                        f"track {track['id']}: its `use` ends {other_where} on {other_day} and {where} on {day}, "
                        f"and {shared:.0f} m is in both"
                    )
            ended.append((span, day, where, entry.get("power")))

    def names(self):
        """Holds each historic name of a street to today's streets: its towns, and the two names it lay between.

        No fault here is let stand by the list: leave a `between` out where a cross street is gone.
        """
        for record in self.named:
            street = self.streets.lay(record["street"], record.get("town"))
            where = f"`{record['street']}`" + (f" in {record['town']}" if "town" in record else "")
            for entry in record.get("today", []) + record["formerly"]:
                whose = f"street {record['id']}: its name `{entry.get('name') or entry['names'][0]}`"
                for town in entry["towns"]:
                    if not self.streets.of(record["street"], town):
                        self.say(f"{whose} is in {town}, where maps/addresses/data/ has no {where}")
                if "between" not in entry:
                    continue
                found = []
                for name in entry["between"]:
                    junctions = {node for block in self.streets.of(name) for node in block}
                    met = [(street.piece[node], street.along[node]) for node in street.along if node in junctions]
                    if not met:
                        self.say(f"{whose} lies between `{name}`, which does not meet {where}")
                    found.append(met)
                if all(found) and not any(
                    a[0] == b[0] and abs(a[1] - b[1]) >= SPOT for a in found[0] for b in found[1]
                ):
                    self.say(f"{whose} lies between two names that are one spot on {where}")

    def touches(self, one, other):
        """Whether an end of a leg of one run lies on a leg of the other: where a branch leaves, or two runs meet."""
        for _, ends in one:
            for _, _, point, _ in ends:
                for name, found in other:
                    track = self.tracks[name]
                    off, piece, far, _ = self.streets.lay(track["street"], track.get("town")).nearest(point)
                    low, high = sorted((found[0][1], found[1][1]))
                    if off <= SLACK and piece == found[0][0] and low - SLACK <= far <= high + SLACK:
                        return True
        return False

    def apart(self, service, routing, drawn):
        """Refuses a routing whose runs stand apart, unless each piece has a `goes on` or the routing is `incomplete`.

        A routing has several runs where the service branched, and a branch leaves the line it branches from.
        Runs that stand apart are one path with its middle left out: the map draws a line in pieces, and the
        page counts only the streets drawn. It cannot tell whether a piece's `goes on` is at the gap. A routing
        with a leg that could not be placed is left to that fault.
        """
        if (
            "incomplete" in routing
            or len(drawn) < 2
            or any(len(a) != len(b["legs"]) for a, b in zip(drawn, routing["runs"]))
        ):
            return
        group = list(range(len(drawn)))

        def find(at):
            while group[at] != at:
                at = group[at]
            return at

        for one, other in combinations(range(len(drawn)), 2):
            if self.touches(drawn[one], drawn[other]) or self.touches(drawn[other], drawn[one]):
                group[find(one)] = find(other)
        pieces = defaultdict(list)
        for at, run in enumerate(routing["runs"]):
            pieces[find(at)].append(run)
        if len(pieces) > 1 and any(not any("goes on" in run for run in runs) for runs in pieces.values()):
            self.say(
                f"service {service['id']}: the {len(drawn)} runs of a routing make {len(pieces)} pieces that do "
                "not meet. A piece has no `goes on` at the end it was left from, and the routing no `incomplete`"
            )

    def run(self):
        self.names()
        for track in self.tracks.values():
            self.place_track(track)
        self.overlaps()
        for track in self.tracks.values():
            self.last_days(track)
        ridden = {name: [] for name in self.placed}
        for track in self.tracks.values():
            grounds = []
            for field in ("use", "stretches"):
                for entry in track.get(field, []):
                    if "between" not in entry:
                        continue
                    found = self.between(track["id"], entry["between"], f"track {track['id']}: a `{field}` entry")
                    _, start, end = self.placed.get(track["id"], (None, 0, 0))
                    if found and field == "stretches":
                        span = sorted((found[0][1], found[1][1]))
                        if any(span[0] < other[1] - SLACK and other[0] < span[1] - SLACK for other in grounds):
                            self.say(
                                f"track {track['id']}: its `stretches` between `{entry['between'][0]}` and "
                                f"`{entry['between'][1]}` lies over another of its `stretches`"
                            )
                        grounds.append(span)
                    if found and (found[1][1] - found[0][1]) * (end - start) < 0:
                        self.say(
                            f"track {track['id']}: its `{field}` between `{entry['between'][0]}` and "
                            f"`{entry['between'][1]}` runs against its `from` and `to`"
                        )
        for service in self.services:
            for routing in service.get("routings", []):
                drawn = []
                for run in routing["runs"]:
                    before = None
                    drawn.append([])
                    for leg in run["legs"]:
                        whose = f"service {service['id']}: its leg on {leg['track']}"
                        found = (
                            self.between(leg["track"], leg["between"], whose) if leg["track"] in self.tracks else None
                        )
                        # A leg that turns a corner names the corner by the other street each time, so the two
                        # legs find it on two streets. Both should find one corner.
                        sure = found and before and before[1][3] and found[0][3]
                        if sure and (apart := metres(before[1][2], found[0][2])) > SLACK:
                            text = (
                                f"{whose} begins {apart:.0f} m from where the leg before it, on {before[0]}, "
                                f"ends: no track joins them"
                            )
                            self.fault("legs apart", leg["track"], leg["between"][0], text)
                        before = (leg["track"], found[1]) if found else None
                        if found:
                            ridden[leg["track"]].append(sorted((found[0][1], found[1][1])))
                            drawn[-1].append((leg["track"], found))
                self.apart(service, routing, drawn)
            for entry in service.get("stub", {}).get("tracks", []):
                if entry["track"] not in self.placed:
                    continue
                _, start, end = self.placed[entry["track"]]
                span = sorted((start, end))
                if "between" in entry:
                    whose = f"service {service['id']}: its stub on {entry['track']}"
                    found = self.between(entry["track"], entry["between"], whose)
                    span = sorted((found[0][1], found[1][1])) if found else None
                if span:
                    ridden[entry["track"]].append(span)
        # What ran on rails is a fact about a service, so a part of a track that no leg and no stub covers says
        # nothing of whether trams or trains used it, and the map cannot draw it.
        for name, spans in ridden.items():
            _, start, end = self.placed[name]
            at, last = min(start, end), max(start, end)
            for low, high in [*sorted(spans), [last, last]]:
                if low - at > SLACK:
                    self.say(f"track {name}: {low - at:.0f} m of it is ridden by no service's leg and no stub")
                at = max(at, high)
        for at, entry in enumerate(self.accepted):
            what = " and ".join(entry.get("streets", [])) or f"`{entry.get('name')}` on {entry.get('track')}"
            name = f"legs-accepted.json: the entry for {what}"
            if entry.get("fault") not in FAULTS:
                self.say(f"{name} has a `fault` that is none of: {', '.join(FAULTS)}")
            elif not str(entry.get("reason", "")).strip():
                self.say(f"{name} has no reason")
            elif at not in self.used:
                self.say(f"{name} matches no fault any more: take it out")
        return self.wrong


if __name__ == "__main__":
    check = Check.read()
    found = check.run()
    for line in found:
        print(line)
    if found:
        sys.exit(f"{len(found)} wrong between the tracks, the legs and today's streets")
    print(f"All {len(check.placed)} tracks mark a stretch of their street, and every leg lies on its track.")
